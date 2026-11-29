// O palco: estúdio claro, piso com as áreas marcadas, a célula do CAD (cores originais e contorno nas arestas), o robô
// como cadeia de 6 juntas, os dois gabaritos (o 02 girado 180°, espelhado em relação ao 01), os operadores que saem
// da área antes da troca, o enclausuramento em chapa azul L.LIMA com cortinas de luz nas aberturas do carro.
// frame(st, cam) posa tudo pelo estado do ciclo e desenha um quadro.
import * as THREE from 'three';
import {CAD, ROBO, XC} from './kin.js';

const V3 = THREE.Vector3;
export const COR = {fundo: '#eef2f6', piso: '#e7ecf1', linha: '#d3dbe4', noite: '#061A3D', azul: '#0A3A7A', ciano: '#18B4E8', vermelho: '#C62828', amarelo: '#f2c200'};
export const POS = {esq: XC - CAD.curso, solda: XC, dir: XC + CAD.curso};
// enclausuramento da área de solda
export const ENC = {x0: XC - 2.5, x1: XC + 2.5, z: 2.3, dobra: 0.35, alt: 2.2, passo: 1.0};

const PISO_VERT = /* glsl */ `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const PISO_FRAG = /* glsl */ `uniform vec3 uP; uniform vec3 uL; uniform vec3 uC; uniform vec3 uBg; uniform float uXC; uniform float uCurso; uniform float uAtivoE; uniform float uAtivoD; varying vec3 vW;
  float rectLine(vec2 p, vec2 c, vec2 h, float w){ vec2 d = abs(p - c) - h; float o = max(d.x, d.y); return step(abs(o), w); }
  float dash(float v, float per){ return step(fract(v / per), 0.55); }
  void main(){
    vec2 p = vW.xz;
    vec3 col = uP;
    vec2 g = abs(fract(p) - 0.5);
    col = mix(col, uL, step(0.492, max(g.x, g.y)) * 0.6);
    float e = rectLine(p, vec2(uXC - uCurso, 0.0), vec2(2.35, 1.9), 0.03) * dash(p.x + p.y, 0.5);
    float d = rectLine(p, vec2(uXC + uCurso, 0.0), vec2(2.35, 1.9), 0.03) * dash(p.x + p.y, 0.5);
    col = mix(col, uC, e * (0.45 + 0.55 * uAtivoE));
    col = mix(col, uC, d * (0.45 + 0.55 * uAtivoD));
    float fade = smoothstep(10.0, 17.0, length(vW.xz - vec2(uXC, 0.0)));
    gl_FragColor = vec4(mix(col, uBg, fade), 1.0);
  }`;

// ------------------------------------------------------------ o arquivo do modelo (gzip: cabeçalho JSON + buffers)
async function lerModelo(src, passo) {
  passo('Descompactando o modelo 3D…', 0.15);
  let buf;
  try {
    const r = await fetch(src);
    if (!r.ok) throw new Error(`modelo não encontrado (${r.status})`);
    buf = await r.arrayBuffer();
  } catch (e) {
    const bin = atob(src.slice(src.indexOf(',') + 1));
    const u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    buf = u.buffer;
  }
  if (!('DecompressionStream' in window) && new Uint8Array(buf, 0, 1)[0] === 0x1f) throw new Error('Este navegador não abre o modelo. Use o Chrome, o Edge ou o Firefox atualizados.');
  // o servidor pode já ter descompactado: só passa pelo gzip se o arquivo começar com a assinatura 1f 8b
  const sig = new Uint8Array(buf, 0, 2);
  const raw = sig[0] === 0x1f && sig[1] === 0x8b ? await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : buf;
  const hl = new DataView(raw).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, hl)));
  const base = 4 + hl;
  passo('Montando as peças do projeto…', 0.45);
  await new Promise((r) => setTimeout(r, 30));
  const out = [];
  for (const m of head.meshes) {
    const q = new Int16Array(raw, base + m.p, m.nv * 3);
    const pos = new Float32Array(m.nv * 3);
    for (let i = 0; i < pos.length; i++) {
      const k = i % 3;
      pos[i] = head.lo[k] + ((q[i] + 32767) / 65534) * head.span[k];
    }
    const I = m.i32 ? Uint32Array : Uint16Array;
    const pa = new THREE.BufferAttribute(pos, 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', pa);
    g.setIndex(new THREE.BufferAttribute(new I(raw, base + m.i, m.ni), 1));
    g.computeBoundingSphere();
    const ge = new THREE.BufferGeometry();
    ge.setAttribute('position', pa);
    ge.setIndex(new THREE.BufferAttribute(new I(raw, base + m.e, m.ne), 1));
    out.push({grupo: m.g, hex: m.c, g, ge});
  }
  return out;
}

// as cores como na tela do CATIA: o cinza-lilás padrão (#d2d2ff) vira a cor do conjunto
const corDe = (grupo, hex) => {
  if (grupo === 'portico') return '#0b22e0';
  if (grupo === 'robo_t') return hex === 'd2d2ff' ? '#2b3038' : '#' + hex;
  if (grupo.startsWith('robo')) return '#3d8fdc';
  if (grupo === 'peca') return '#f39a1e';
  if (hex === 'd2d2ff') return grupo === 'gabarito' ? '#008000' : '#a9b1ba';
  return '#' + (hex || 'a9b1ba');
};

export async function createStage({canvas, modelo, passo = () => {}}) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance'});
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(COR.fundo);
  scene.fog = new THREE.Fog(COR.fundo, 28, 60);
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.05, 120);
  {
    const env = new THREE.Scene();
    env.background = new THREE.Color('#dfe6ee');
    const box = (w, h, pos, k) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({color: new THREE.Color(1, 1, 1).multiplyScalar(k), side: THREE.DoubleSide}));
      m.position.copy(pos);
      m.lookAt(0, 0, 0);
      env.add(m);
    };
    box(14, 14, new V3(0, 16, 3), 2.2);
    box(4, 14, new V3(-14, 5, 6), 2.6);
    box(4, 14, new V3(14, 5, -5), 1.8);
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(env, 0.02).texture;
    scene.environmentIntensity = 0.9;
    pm.dispose();
  }
  const SUN = new V3(-0.4, 0.85, 0.5).normalize();
  const sun = new THREE.DirectionalLight('#ffffff', 2.2);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {left: -11, right: 11, top: 6, bottom: -6, near: 1, far: 40});
  sun.shadow.mapSize.set(4096, 2048);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  sun.position.copy(SUN).multiplyScalar(20);
  scene.add(sun, sun.target);
  scene.add(new THREE.HemisphereLight('#ffffff', '#cdd6e0', 0.7));

  const Y0 = -0.46;
  const pisoMat = new THREE.ShaderMaterial({
    vertexShader: PISO_VERT,
    fragmentShader: PISO_FRAG,
    uniforms: {
      uP: {value: new THREE.Color(COR.piso)}, uL: {value: new THREE.Color(COR.linha)}, uC: {value: new THREE.Color(COR.ciano)},
      uBg: {value: new THREE.Color(COR.fundo)}, uXC: {value: XC}, uCurso: {value: CAD.curso}, uAtivoE: {value: 0}, uAtivoD: {value: 0},
    },
    toneMapped: false,
  });
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), pisoMat);
  piso.rotation.x = -Math.PI / 2;
  piso.position.y = Y0;
  scene.add(piso);
  const sombra = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.ShadowMaterial({color: '#0b2a5b', opacity: 0.18, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8}));
  sombra.rotation.x = -Math.PI / 2;
  sombra.position.y = Y0 + 0.001;
  sombra.receiveShadow = true;
  scene.add(sombra);

  // ------------------------------------------------------------ o modelo do CAD
  const dados = await lerModelo(modelo, passo);
  passo('Preparando a cena…', 0.75);
  await new Promise((r) => setTimeout(r, 30));
  const linhaMat = new THREE.LineBasicMaterial({color: '#11161f', transparent: true, opacity: 0.55});
  const SOMBRA = /^(portico|gabarito$|robo|operador)/;
  const parts = {};
  for (const d of dados) {
    const metal = /trilho|robo_t|fixo|batente/.test(d.grupo);
    const mat = new THREE.MeshStandardMaterial({color: new THREE.Color(corDe(d.grupo, d.hex)), roughness: 0.62, metalness: metal ? 0.35 : 0.08, envMapIntensity: 0.5, side: THREE.DoubleSide, flatShading: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1});
    mat.userData.cor = mat.color.clone();
    const m = new THREE.Mesh(d.g, mat);
    m.castShadow = SOMBRA.test(d.grupo);
    m.receiveShadow = true;
    if (!d.grupo.startsWith('operador')) m.add(new THREE.LineSegments(d.ge, linhaMat));
    (parts[d.grupo] ||= []).push(m);
  }
  const grupo = (k, alvo = new THREE.Group()) => {
    for (const m of parts[k] || []) alvo.add(m);
    return alvo;
  };
  const fixo = new THREE.Group();
  for (const k of ['trilho', 'batente', 'fixo_indexacao', 'robo_base']) grupo(k, fixo);
  const portico = grupo('portico');
  fixo.add(portico);
  scene.add(fixo);

  // ------------------------------------------------------------ o robô: cadeia de 6 juntas sobre os pivôs do CAD
  const junta = (pai, p, eixo) => {
    const no = new THREE.Group();
    no.position.copy(p);
    const conteudo = new THREE.Group();
    conteudo.position.copy(p).multiplyScalar(-1);
    no.add(conteudo);
    pai.add(no);
    const ax = eixo.clone().normalize();
    return {no, conteudo, set: (a) => no.quaternion.setFromAxisAngle(ax, a)};
  };
  const Z = new V3(0, 0, 1);
  const J1 = junta(scene, new V3(ROBO.j1[0], 0, ROBO.j1[1]), new V3(0, 1, 0));
  grupo('robo_j1', J1.conteudo);
  const J2 = junta(J1.conteudo, new V3(ROBO.ombro[0], ROBO.ombro[1], 0), Z);
  grupo('robo_l', J2.conteudo);
  const J3 = junta(J2.conteudo, new V3(ROBO.cotovelo[0], ROBO.cotovelo[1], 0), Z);
  grupo('robo_u', J3.conteudo);
  const J4 = junta(J3.conteudo, new V3(ROBO.punho[0], ROBO.punho[1], 0), new V3(ROBO.punho[0], ROBO.punho[1] - 1.3, 0));
  grupo('robo_r', J4.conteudo);
  const J5 = junta(J4.conteudo, new V3(ROBO.punho[0], ROBO.punho[1], 0), Z);
  grupo('robo_b', J5.conteudo);
  const J6 = junta(J5.conteudo, new V3(ROBO.flange[0], ROBO.flange[1], 0), new V3(ROBO.flange[0] - ROBO.punho[0], ROBO.flange[1] - ROBO.punho[1], 0));
  grupo('robo_t', J6.conteudo);
  const ponta = new THREE.Object3D();
  ponta.position.set(ROBO.ponta[0], ROBO.ponta[1], 0);
  J6.conteudo.add(ponta);

  // o arco: luz pontual e um brilho na ponta da tocha
  const arcoLuz = new THREE.PointLight('#9fe3ff', 0, 3.5, 2);
  scene.add(arcoLuz);
  const brilhoTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,255,255,1)');
    r.addColorStop(0.25, 'rgba(160,230,255,.9)');
    r.addColorStop(1, 'rgba(24,180,232,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  })();
  const brilho = new THREE.Sprite(new THREE.SpriteMaterial({map: brilhoTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false}));
  scene.add(brilho);

  // ------------------------------------------------------------ os dois gabaritos; o 02 girado 180° sobre o centro da mesa
  const mkGab = (girado) => {
    const g = new THREE.Group();
    const piv = new THREE.Group();
    piv.position.set(XC, 0, 0);
    if (girado) piv.rotation.y = Math.PI;
    const cont = new THREE.Group();
    cont.position.set(-XC, 0, 0);
    piv.add(cont);
    g.add(piv);
    const mats = {};
    const linha = linhaMat.clone();
    for (const k of ['gabarito', 'gabarito_det', 'grampo', 'peca']) {
      mats[k] = [];
      for (const src of parts[k] || []) {
        const m = src.clone();
        m.material = src.material.clone();
        m.material.userData.cor = src.material.userData.cor;
        m.material.transparent = true;
        m.children.forEach((l) => (l.material = linha));
        mats[k].push(m.material);
        cont.add(m);
      }
    }
    scene.add(g);
    return {g, cont, mats, linha};
  };
  const gab1 = mkGab(false);
  const gab2 = mkGab(true);

  // ------------------------------------------------------------ operadores: 2 na estação esquerda (do CAD) e 2 na direita
  // os da direita são os da esquerda girados 180° sobre o centro da estação, para olharem para a mesa
  const ops = [];
  const mkOp = (k, direita) => {
    const base = new THREE.Group();
    for (const src of parts[k] || []) {
      const m = src.clone();
      m.material = src.material.clone();
      m.material.transparent = true;
      base.add(m);
    }
    const M0 = new THREE.Matrix4();
    if (direita) M0.makeTranslation(POS.dir, 0, 0).multiply(new THREE.Matrix4().makeRotationY(Math.PI)).multiply(new THREE.Matrix4().makeTranslation(-POS.esq, 0, 0));
    base.updateMatrixWorld(true);
    const c = new THREE.Box3().setFromObject(base).applyMatrix4(M0).getCenter(new V3());
    base.matrixAutoUpdate = false;
    base.matrix.copy(M0);
    const yaw = new THREE.Group();
    const pre = new THREE.Group();
    pre.position.set(-c.x, 0, -c.z);
    pre.add(base);
    yaw.add(pre);
    scene.add(yaw);
    const est = direita ? POS.dir : POS.esq;
    const mats = [];
    base.traverse((o) => o.isMesh && mats.push(o.material));
    ops.push({yaw, c, direita, frente: Math.sign(est - c.x) || 1, mats});
  };
  mkOp('operador1', false);
  mkOp('operador2', false);
  mkOp('operador1', true);
  mkOp('operador2', true);

  // ------------------------------------------------------------ enclausuramento: chapas azul L.LIMA com abas dobradas + pés 40x40 a cada 1 m
  const linhaEnc = new THREE.LineBasicMaterial({color: '#03122b', transparent: true, opacity: 0.7});
  const caixa = (w, h, d, mat, pai, x, y, z) => {
    const g = new THREE.BoxGeometry(w, h, d);
    const m = new THREE.Mesh(g, mat);
    m.position.set(x, y, z);
    m.add(new THREE.LineSegments(new THREE.EdgesGeometry(g), linhaEnc));
    pai.add(m);
    return m;
  };
  const paredes = [];
  for (const lado of [1, -1]) {
    const p = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({color: COR.azul, roughness: 0.55, metalness: 0.15, transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false});
    const matPe = new THREE.MeshStandardMaterial({color: '#0b2a5b', roughness: 0.5, metalness: 0.3, transparent: true});
    const zf = lado * ENC.z;
    const yb = Y0 + 0.1;
    const h = ENC.alt - 0.1;
    const n = Math.round((ENC.x1 - ENC.x0) / ENC.passo);
    for (let i = 0; i < n; i++) {
      const xc = ENC.x0 + i * ENC.passo + ENC.passo / 2;
      caixa(ENC.passo - 0.05, h, 0.004, mat, p, xc, yb + h / 2, zf);
      for (const yy of [yb + 0.015, yb + h - 0.015]) caixa(ENC.passo - 0.05, 0.004, 0.03, mat, p, xc, yy, zf - lado * 0.015);
    }
    for (let i = 0; i <= n; i++) caixa(0.04, ENC.alt, 0.04, matPe, p, ENC.x0 + i * ENC.passo, Y0 + ENC.alt / 2, zf);
    for (const xe of [ENC.x0, ENC.x1]) {
      caixa(0.004, h, ENC.dobra, mat, p, xe, yb + h / 2, zf - lado * ENC.dobra / 2);
      caixa(0.04, ENC.alt, 0.04, matPe, p, xe, Y0 + ENC.alt / 2, zf - lado * ENC.dobra);
    }
    p.traverse((o) => o.isMesh && (o.castShadow = true));
    scene.add(p);
    paredes.push({p, lado, k: 0, mat, matPe});
  }

  // ------------------------------------------------------------ cortinas de luz (pares emissor/receptor) com proteção em chapa dobrada
  const amarelo = new THREE.MeshStandardMaterial({color: COR.amarelo, roughness: 0.45, metalness: 0.1});
  const preto = new THREE.MeshStandardMaterial({color: '#1b1d22', roughness: 0.5});
  const protMat = new THREE.MeshStandardMaterial({color: COR.azul, roughness: 0.55, metalness: 0.15, side: THREE.DoubleSide});
  const feixeMat = new THREE.LineBasicMaterial({color: '#ff2a2a', transparent: true, opacity: 0.55, toneMapped: false});
  const cortinas = new THREE.Group();
  const zc = ENC.z - ENC.dobra - 0.08;
  const yc0 = Y0 + 0.25;
  const yc1 = Y0 + 1.85;
  for (const xe of [ENC.x0, ENC.x1]) {
    for (const lado of [1, -1]) {
      const z = lado * zc;
      caixa(0.045, yc1 - yc0, 0.05, amarelo, cortinas, xe, (yc0 + yc1) / 2, z);
      caixa(0.05, 0.035, 0.055, preto, cortinas, xe, yc0 - 0.017, z);
      caixa(0.05, 0.035, 0.055, preto, cortinas, xe, yc1 + 0.017, z);
      const hp = yc1 - yc0 + 0.25;
      const yp = (yc0 + yc1) / 2;
      caixa(0.14, hp, 0.004, protMat, cortinas, xe, yp, z + lado * 0.06);
      for (const s of [-1, 1]) caixa(0.004, hp, 0.11, protMat, cortinas, xe + s * 0.07, yp, z + lado * 0.005);
      caixa(0.14, 0.006, 0.12, protMat, cortinas, xe, Y0 + 0.003, z);
    }
    const pts = [];
    for (let i = 0; i < 16; i++) {
      const y = yc0 + 0.05 + (i / 15) * (yc1 - yc0 - 0.1);
      pts.push(xe, y, -zc + 0.03, xe, y, zc - 0.03);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    cortinas.add(new THREE.LineSegments(g, feixeMat));
  }
  cortinas.traverse((o) => o.isMesh && (o.castShadow = true));
  scene.add(cortinas);

  const corSoldada = new THREE.Color('#6f5a48');
  const ciano = new THREE.Color(COR.ciano);
  const pretoC = new THREE.Color(0, 0, 0);
  const size = {w: 1600, h: 900};
  const resize = (w, h, pr) => {
    size.w = w;
    size.h = h;
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const tmp = new V3();

  // st: estado do ciclo + {raiox, operadores, portico, protecoes, instantaneo}; cam: {tx,ty,tz,az,el,d,sx,sy}
  const frame = (st, cam, tempo) => {
    gab1.g.position.x = st.x - CAD.curso;
    gab2.g.position.x = st.x;
    J1.set(st.J.j1);
    J2.set(st.J.j2);
    J3.set(st.J.j3);
    J4.set(st.J.j4 || 0);
    J5.set(st.J.j5);
    J6.set(st.J.j6 || 0);
    // peças: a do gabarito em solda escurece conforme os cordões; nas estações a peça sai e a nova entra
    const pecaEst = (gab, lado, emSolda) => {
      let op = 1;
      let soldada = 1;
      if (lado && lado.ativo) {
        op = lado.peca > 0.001 ? lado.peca : lado.nova;
        soldada = lado.peca > 0.001 ? 1 : 0;
      } else if (emSolda && st.fase !== 'troca') soldada = st.progresso;
      for (const m of gab.mats.peca) {
        m.color.copy(m.userData.cor).lerp(corSoldada, soldada * 0.45);
        m.opacity = op;
        m.visible = op > 0.01;
        m.depthWrite = op > 0.95;
      }
    };
    pecaEst(gab1, st.meio === 0 ? st.esq : null, st.soldando === 1);
    pecaEst(gab2, st.meio === 1 ? st.dir : null, st.soldando === 2);
    const rx = st.raiox ?? 0;
    for (const g of [gab1, gab2]) {
      for (const k of ['gabarito', 'gabarito_det'])
        for (const m of g.mats[k]) {
          m.opacity = 1 - 0.8 * rx;
          m.depthWrite = rx < 0.5;
        }
      g.linha.opacity = 0.55 * (1 - 0.6 * rx);
    }
    for (const [g, n] of [[gab1, 1], [gab2, 2]]) {
      const on = st.soldando === n && st.fase !== 'troca' ? 1 : 0;
      for (const m of g.mats.gabarito) m.emissive.copy(pretoC).lerp(ciano, 0.08 * on);
    }
    // operadores: andam para a lateral (-z) antes da troca, virados para onde andam, e voltam depois
    const opk = st.operadores ?? 1;
    for (const o of ops) {
      const e = o.direita ? st.dir : st.esq;
      const f = e.fora;
      const andando = Math.sin(Math.PI * Math.min(1, Math.max(0, f)));
      const saindo = st.fase !== 'troca' && st.u > 6;
      const yIda = o.frente > 0 ? -Math.PI / 2 : Math.PI / 2;
      o.yaw.position.set(o.c.x, Math.abs(Math.sin(tempo * 9)) * 0.025 * andando, o.c.z - 2.25 * f);
      o.yaw.rotation.y = (saindo ? yIda : -yIda) * Math.min(1, andando * 2.2);
      const alvo = opk * (e.ativo ? 1 : 0.35);
      for (const m of o.mats) m.opacity = alvo;
      o.yaw.visible = alvo > 0.01;
    }
    pisoMat.uniforms.uAtivoE.value = st.esq.ativo ? 1 : 0;
    pisoMat.uniforms.uAtivoD.value = st.dir.ativo ? 1 : 0;
    portico.visible = (st.portico ?? 1) > 0.5;
    // câmera
    camera.position.set(cam.tx + cam.d * Math.cos(cam.el) * Math.sin(cam.az), cam.ty + cam.d * Math.sin(cam.el), cam.tz + cam.d * Math.cos(cam.el) * Math.cos(cam.az));
    camera.lookAt(cam.tx, cam.ty, cam.tz);
    camera.setViewOffset(size.w, size.h, -(cam.sx ?? 0), -(cam.sy ?? 0), size.w, size.h);
    camera.updateMatrixWorld();
    // enclausuramento: a parede entre a câmera e a célula fica translúcida; vista de cima, as duas
    const prot = st.protecoes ?? 1;
    const cp = camera.position;
    for (const w of paredes) {
      let entre = 0;
      if (w.lado * cp.z > ENC.z - 0.4) {
        const t = (w.lado * ENC.z - cp.z) / (cam.tz - cp.z);
        const x = cp.x + (cam.tx - cp.x) * Math.max(0, Math.min(1, t));
        entre = 1 - Math.min(1, Math.max(0, (Math.max(ENC.x0 - x, x - ENC.x1) + 1.0) / 2.5));
      }
      const topo = Math.min(1, Math.max(0, (cam.el - 0.95) / 0.4));
      const alvo = Math.max(entre, topo * 0.7, rx);
      w.k += (alvo - w.k) * (st.instantaneo ? 1 : 0.12);
      const op = 0.92 - 0.78 * w.k;
      w.mat.opacity = op;
      w.matPe.opacity = Math.min(1, op + 0.1);
      w.matPe.depthWrite = op > 0.85;
      w.p.visible = prot > 0.5;
    }
    cortinas.visible = prot > 0.5;
    feixeMat.opacity = st.cortina === 'muting' ? 0.06 : 0.5 + 0.08 * Math.sin(tempo * 6);
    // o arco
    ponta.updateWorldMatrix(true, false);
    ponta.getWorldPosition(tmp);
    const fl = st.arco ? 0.75 + 0.25 * Math.abs(Math.sin(tempo * 61.3) * Math.sin(tempo * 23.7)) : 0;
    arcoLuz.position.copy(tmp).add(new V3(0, 0.05, 0));
    arcoLuz.intensity = 2.2 * fl;
    brilho.position.copy(tmp);
    brilho.material.opacity = fl;
    brilho.scale.setScalar(0.22 + 0.12 * fl);
    renderer.render(scene, camera);
  };
  const pv = new V3();
  const project = (x, y, z) => {
    pv.set(x, y, z).project(camera);
    if (pv.z > 1) return null;
    return [(pv.x * 0.5 + 0.5) * size.w, (-pv.y * 0.5 + 0.5) * size.h];
  };
  const setQuality = ({shadow}) => {
    if (shadow !== undefined) {
      sun.shadow.mapSize.set(shadow, shadow / 2);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    }
  };
  const noGab = (n, x, y, z) => (n === 1 ? gab1 : gab2).cont.localToWorld(new V3(x, y, z));
  const pontaMundo = () => ponta.getWorldPosition(new V3());
  const opPos = (direita) => ops.find((x) => x.direita === direita).yaw.position.clone().add(new V3(0, 1.25, 0));
  return {renderer, scene, camera, resize, frame, project, size, setQuality, noGab, pontaMundo, opPos, Y0};
}
