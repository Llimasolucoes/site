// A célula como página interativa: o ciclo roda em tempo real, o play pausa, a linha do tempo navega, VELOCIDADE
// muda o ritmo; cinco vistas, cinco modos de exibição, arrastar para girar e a roda para aproximar. Sozinha, a página
// faz um passeio automático com cursor; um clique, arraste, roda ou tecla passa o controle ao visitante, e 25 s
// sem mexer devolvem o passeio.
import * as THREE from 'three';
import {CAD, CICLO, MEIO, T as TEMPOS, estado} from './kin.js';
import {createConsole, DISPLAY, VIEWS} from './console.js';
import {createStage, POS} from './stage.js';
import {XC} from './kin.js';

const W = 1600;
const H = 900;
const IDLE = 25;
const D2R = Math.PI / 180;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smoother = (x) => {
  const u = clamp(x, 0, 1);
  return u * u * u * (u * (u * 6 - 15) + 10);
};
const ss = (a, b, t) => smoother((t - a) / (b - a));
const wrap = (d) => ((((d + 180) % 360) + 360) % 360) - 180;
const SPEED = [0.25, 3];
const speedK = (v) => (v - SPEED[0]) / (SPEED[1] - SPEED[0]);

// ------------------------------------------------------------ o passeio automático (tempo de ciclo)
export const SCRIPT = [
  {t: 0, view: 'geral'},
  {t: 1.6, display: 'rotulos'},
  {t: 6.4, display: 'rotulos'},
  {t: 6.8, view: 'solda'},
  {t: 11.5, view: 'estacao'},
  {t: 14.6, view: 'frente'},
  {t: 21.0, view: 'solda'},
  {t: 23.0, display: 'raiox'},
  {t: 28.0, display: 'raiox'},
  {t: 28.6, view: 'estacao'},
  {t: 33.6, view: 'topo'},
  {t: 39.0, view: 'geral'},
]
const viewAt = (t) => SCRIPT.filter((e) => e.view && e.t <= t).pop();
const displayAt = (t) => {
  const out = Object.fromEntries(DISPLAY.map((k) => [k, 0]));
  out.operadores = 1;
  out.portico = 1;
  out.protecoes = 1;
  for (const e of SCRIPT) if (e.display && e.t <= t) out[e.display] = out[e.display] ? 0 : 1;
  return out;
};

// ------------------------------------------------------------ vistas: alvo, azimute, elevação (graus), distância
const estacaoX = (e) => (e.esq.ativo ? POS.esq : e.dir.ativo ? POS.dir : XC);
export const VIEW_FN = {
  geral: (u) => ({tx: -0.6, ty: 0.2, tz: 0, az: 24 + 1.0 * u, el: 24, d: 21, sx: 0, sy: -14}),
  solda: (u) => ({tx: -0.3, ty: 0.75, tz: 0.1, az: 62 + 1.4 * u, el: 34, d: 9.2, sx: 0, sy: -12}),
  estacao: (u, e) => {
    const x = estacaoX(e);
    return {tx: x, ty: 0.45, tz: -0.6, az: (x < XC ? -145 : 145) + 1.5 * u, el: 28, d: 11.5, sx: 0, sy: -12};
  },
  topo: (u) => ({tx: -0.4, ty: 0, tz: 0, az: 0.5 * u, el: 80, d: 21, sx: 0, sy: -10}),
  frente: (u) => ({tx: -0.4, ty: 0.4, tz: 0, az: 0.8 * u, el: 11, d: 15.5, sx: 0, sy: -14}),
};

// ------------------------------------------------------------ rótulos das peças
const V3 = THREE.Vector3;
function makeLabels(st) {
  return (e, o) => {
    if (o < 0.02) return [];
    const gS = e.soldando;
    const gC = gS === 1 ? 2 : 1;
    const opAtivo = e.esq.ativo ? st.opPos(false) : e.dir.ativo ? st.opPos(true) : null;
    const P = [
      {name: 'Robô de 6 eixos', sub: 'suspenso no pórtico', at: new V3(-0.31, 1.95, 0)},
      {name: 'Tocha MIG/MAG', sub: e.arco ? `arco aberto · cordão ${e.cordao + 1}` : 'em posicionamento', at: st.pontaMundo()},
      {name: 'Pórtico', sub: 'vão 4,0 m · altura 2,6 m', at: new V3(-0.37, 2.45, -1.7)},
      {name: `Gabarito 0${gS}`, sub: e.fase !== 'troca' ? 'em solda' : 'em movimento', at: st.noGab(gS, 1.4, 0.45, 1.45)},
      {name: `Gabarito 0${gC}`, sub: e.fase !== 'troca' ? 'na estação de carga' : 'em movimento', at: st.noGab(gC, 1.4, 0.45, 1.45)},
      {name: 'Grampos de fixação', sub: 'travam a peça no gabarito', at: st.noGab(gS, -1.6, 0.5, -0.5)},
      {name: 'Enclausuramento', sub: 'chapa dobrada · pés 40 x 40 a cada 1 m', at: new V3(XC + 1.5, 1.2, -2.3)},
      {name: 'Cortina de luz', sub: e.cortina === 'muting' ? 'em muting · carro passando' : 'ativa · protege a abertura', at: new V3(XC + 2.5, 0.6, -1.87)},
      {name: 'Trilhos lineares', sub: `curso de ${CAD.curso.toFixed(2).replace('.', ',')} m`, at: new V3(XC + 3.6, -0.28, 0.97)},
      ...(opAtivo ? [{name: 'Operador', sub: 'carrega o outro gabarito', at: opAtivo}] : []),
    ];
    const pts = P.map((p) => ({p, at: st.project(p.at.x, p.at.y, p.at.z)})).filter((x) => x.at && x.at[0] > 340 && x.at[0] < 1260 && x.at[1] > 130 && x.at[1] < 750);
    const L = pts.filter((x) => x.at[0] < 800).sort((a, b) => a.at[1] - b.at[1]);
    const R = pts.filter((x) => x.at[0] >= 800).sort((a, b) => a.at[1] - b.at[1]);
    const out = [];
    const stack = (col, x, w) => {
      let y = 140;
      for (const c of col) {
        y = Math.max(y, Math.min(720, c.at[1] - 12));
        out.push({name: c.p.name, sub: c.p.sub, at: c.at, label: [x, y], w, o});
        y += 38;
      }
    };
    stack(L, 346, 180);
    stack(R, 1090, 170);
    return out;
  };
}

const CSS = `
html,body{background:#eef2f6;overflow:hidden;margin:0}
#app{position:fixed!important;inset:auto!important;left:0;top:0;width:${W}px;height:${H}px;transform-origin:0 0}
#gl{position:absolute;left:0;top:0;width:${W}px;height:${H}px;touch-action:none;cursor:grab}
#gl.drag{cursor:grabbing}
.bt{pointer-events:auto;cursor:pointer}
.bt:hover{filter:brightness(.95)}
.hit{position:absolute;pointer-events:auto;cursor:ew-resize}
.tourchip{position:absolute;left:800px;top:126px;transform:translateX(-50%);display:flex;align-items:center;gap:8px;height:26px;padding:0 13px;border:1px solid #e3e8ee;border-radius:4px;background:rgba(255,255,255,.96);color:#0A3A7A;font:700 10px 'Libre Franklin',sans-serif;letter-spacing:1.2px;white-space:nowrap;cursor:pointer;pointer-events:auto}
.tourchip i{display:block;width:7px;height:7px;border-radius:50%;background:#18B4E8}
.tourchip.on i{animation:blink 1.2s steps(2) infinite}
@keyframes blink{50%{opacity:.15}}
.load{position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;background:#eef2f6;z-index:99;font-family:Lato,sans-serif;transition:opacity .5s}
.load img{width:min(320px,60vw);height:auto}
.load .bar{width:min(320px,60vw);height:4px;background:#dce3ea;border-radius:2px;overflow:hidden}
.load .bar i{display:block;height:100%;width:5%;background:linear-gradient(90deg,#C62828 0 33%,#0A3A7A 33% 100%);transition:width .4s}
.load .tx{font:700 12px 'Libre Franklin',sans-serif;letter-spacing:1.6px;color:#0A3A7A;text-transform:uppercase}
.load .sub{font-size:13px;color:#5f6873;max-width:420px;text-align:center;line-height:1.5}
.load .err{color:#C62828}
.vire{position:fixed;inset:0;z-index:80;display:none;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:28px;background:rgba(6,26,61,.94);color:#fff;text-align:center;font-family:Lato,sans-serif}
.vire.on{display:flex}
.vire__cel{width:58px;height:96px;border:4px solid #18B4E8;border-radius:12px;position:relative;animation:girar 2.4s ease-in-out infinite}
.vire__cel:after{content:"";position:absolute;left:50%;bottom:6px;width:14px;height:4px;margin-left:-7px;border-radius:2px;background:#18B4E8}
@keyframes girar{0%,20%{transform:rotate(0)}50%,80%{transform:rotate(90deg)}100%{transform:rotate(0)}}
.vire h2{margin:8px 0 0;font:700 24px 'Libre Franklin',sans-serif}
.vire p{margin:0;max-width:300px;font-size:15px;line-height:1.5;color:#B9C8DD}
.vire button{min-height:48px;padding:0 22px;border-radius:6px;border:0;font:700 16px 'Libre Franklin',sans-serif;cursor:pointer}
.vire .cheia{background:#18B4E8;color:#061A3D}
.vire .seguir{background:transparent;color:#fff;border:2px solid rgba(255,255,255,.6)}
.sair{position:fixed;right:12px;top:12px;z-index:90;display:flex;align-items:center;gap:6px;height:44px;padding:0 16px;border:0;border-radius:22px;background:rgba(6,26,61,.88);color:#fff;font:700 15px 'Libre Franklin',sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.3);cursor:pointer}
.sair span{font-size:20px;line-height:1}
.girado .sair{top:auto;right:12px;bottom:12px;transform-origin:100% 100%;transform:translateX(-44px) rotate(90deg)}
`;

export async function runLive({modelo, logo}) {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const load = document.createElement('div');
  load.className = 'load';
  load.innerHTML = `<img src="${logo}" alt="L.LIMA Projetos e Soluções Industriais"><div class="bar"><i></i></div><div class="tx">Carregando o modelo 3D do projeto…</div><div class="sub">Célula robotizada de solda MIG/MAG</div>`;
  document.body.appendChild(load);
  const passo = (txt, k) => {
    console.info(`[carga] ${(performance.now() / 1000).toFixed(2)} s · ${txt}`);
    load.querySelector('.tx').textContent = txt;
    load.querySelector('.bar i').style.width = `${Math.round(k * 100)}%`;
  };
  const app = document.getElementById('app');
  const canvas = document.createElement('canvas');
  canvas.id = 'gl';
  app.appendChild(canvas);
  let st;
  try {
    const t = document.createElement('canvas');
    if (!(t.getContext('webgl2') || t.getContext('webgl'))) throw new Error('O navegador ou a placa de vídeo está com o 3D (WebGL) desativado.');
    st = await createStage({canvas, modelo, passo});
  } catch (err) {
    load.querySelector('.tx').textContent = 'Não foi possível abrir o modelo 3D';
    load.querySelector('.tx').classList.add('err');
    load.querySelector('.sub').textContent = `${err.message || err}. Abra o arquivo no Chrome ou no Edge atualizados.`;
    console.error(err);
    return;
  }
  passo('Pronto', 1);
  requestAnimationFrame(() => requestAnimationFrame(() => console.info(`[carga] ${(performance.now() / 1000).toFixed(2)} s · primeiro quadro`)));
  const ui = createConsole(app);
  const labels = makeLabels(st);

  // ------------------------------------------------------------ níveis de qualidade
  const TIERS = [{shadow: 4096, pr: 2}, {shadow: 2048, pr: 1.5}, {shadow: 1024, pr: 1}];
  const leve = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 700;
  let tier = leve || /[?&]revisao/.test(location.search) ? 2 : 0;
  let scale = 1;
  // celular em pé: o painel gira 90° e ocupa a tela inteira (basta virar o celular para ler)
  let girado = false;
  let ox = 0;
  let oy = 0;
  const fit = () => {
    girado = innerHeight > innerWidth && innerWidth < 820;
    if (girado) {
      scale = Math.min(innerHeight / W, innerWidth / H);
      ox = (innerWidth - H * scale) / 2;
      oy = (innerHeight - W * scale) / 2;
      app.style.transform = `translate(${ox + H * scale}px, ${oy}px) rotate(90deg) scale(${scale})`;
    } else {
      scale = Math.min(innerWidth / W, innerHeight / H);
      ox = (innerWidth - W * scale) / 2;
      oy = (innerHeight - H * scale) / 2;
      app.style.transform = `translate(${ox}px, ${oy}px) scale(${scale})`;
    }
    document.body.classList.toggle('girado', girado);
    st.resize(W, H, clamp((devicePixelRatio || 1) * scale, 0.75, TIERS[tier].pr));
  };
  const applyTier = () => {
    st.setQuality({shadow: TIERS[tier].shadow});
    fit();
  };
  applyTier();
  addEventListener('resize', fit);
  addEventListener('orientationchange', () => setTimeout(fit, 250));
  // tela -> coordenadas do painel (1600 x 900), com ou sem o giro
  const toStage = (cx, cy) => (girado ? [(cy - oy) / scale, (ox + H * scale - cx) / scale] : [(cx - ox) / scale, (cy - oy) / scale]);
  const tourChip = document.createElement('div');
  tourChip.className = 'tourchip';
  ui.root.appendChild(tourChip);
  // ------------------------------------------------------------ celular: aviso para virar a tela, tela cheia e botão Sair
  const toque = matchMedia('(pointer: coarse)').matches || Math.min(screen.width, screen.height) < 820;
  const noIframe = window.top !== window;
  const podeCheia = !!(document.fullscreenEnabled && document.documentElement.requestFullscreen) && !noIframe;
  const vire = document.createElement('div');
  vire.className = 'vire';
  vire.innerHTML = `<div class="vire__cel" aria-hidden="true"></div><h2>Vire o celular</h2><p>O simulador foi feito para a tela na horizontal. Vire o celular para usar com a tela inteira.</p>${podeCheia ? '<button class="cheia" type="button">Abrir em tela cheia</button>' : ''}<button class="seguir" type="button">Continuar assim</button>`;
  document.body.appendChild(vire);
  let vireFechado = false;
  const cheia = async () => {
    try {
      await document.documentElement.requestFullscreen({navigationUI: 'hide'});
      await screen.orientation?.lock?.('landscape');
    } catch (e) {
      /* o aparelho não permite: segue com o aviso de virar */
    }
  };
  vire.querySelector('.cheia')?.addEventListener('click', () => {
    vireFechado = true;
    cheia();
    vire.classList.remove('on');
  });
  vire.querySelector('.seguir').addEventListener('click', () => {
    vireFechado = true;
    vire.classList.remove('on');
  });
  const avisoVire = () => vire.classList.toggle('on', toque && !vireFechado && innerHeight > innerWidth);
  addEventListener('resize', avisoVire);
  avisoVire();
  // Sair: no celular sempre; no computador quando o simulador é aberto sozinho (fora da página do projeto)
  if (location.protocol !== 'file:' && (toque || !noIframe)) {
    const sair = document.createElement('button');
    sair.className = 'sair';
    sair.type = 'button';
    sair.innerHTML = '<span aria-hidden="true">✕</span> Sair';
    sair.addEventListener('click', async () => {
      if (document.fullscreenElement) await document.exitFullscreen().catch(() => {});
      if (noIframe) {
        window.parent.postMessage('sair-simulador', location.origin);
        return;
      }
      const ref = document.referrer;
      if (ref && ref.startsWith(location.origin) && !ref.includes('/simuladores/') && history.length > 1) history.back();
      else location.href = '/projetos/celula-robotizada-solda-mig-mag/';
    });
    document.body.appendChild(sair);
  }

  // ------------------------------------------------------------ estado
  let T = 0; // relógio da página
  let tc = 0; // tempo de ciclo
  let speed = 1;
  let paused = false;
  let view = 'geral';
  let viewAt0 = 0;
  const disp = Object.fromEntries(DISPLAY.map((k) => [k, {on: ['operadores', 'portico', 'protecoes'].includes(k) ? 1 : 0, t: -9}]));
  const off = {az: 0, el: 0, k: 1};
  const cam = {...VIEW_FN.geral(0)};
  let ring = {t: -9, x: 0, y: 0};
  const eased = (k, dur = 0.6) => {
    const d = disp[k];
    const x = ss(d.t, d.t + dur, T);
    return d.on ? x : 1 - x;
  };
  const spots = ui.spots();
  const pulse = (k) => (ring = {t: T, x: spots[k][0], y: spots[k][1]});

  // cursor do passeio: vai até cada botão do roteiro, clica, descansa sobre a cena
  const REST = [[860, 470], [760, 420], [940, 520], [820, 380]];
  const EV = SCRIPT.filter((e) => e.t > 0).map((e) => ({t: e.t, spot: spots[e.view || e.display]}));
  const WP = [[0, 900, 600]];
  EV.forEach((e, i) => WP.push([e.t - 0.16, ...e.spot], [e.t + 0.22, ...e.spot], [e.t + 1.4, ...REST[i % REST.length]]));
  WP.sort((a, b) => a[0] - b[0]);
  const tourCursor = (t) => {
    let i = 0;
    while (i < WP.length - 2 && t > WP[i + 1][0]) i++;
    const [t0, x0, y0] = WP[i];
    const [t1, x1, y1] = WP[i + 1];
    const k = ss(t0, t1, t);
    let press = false;
    let rk = 0;
    let rx = 0;
    let ry = 0;
    for (const e of EV) {
      if (t >= e.t - 0.07 && t < e.t + 0.09) press = true;
      if (t >= e.t && t < e.t + 0.55) {
        rk = 1 - (t - e.t) / 0.55;
        [rx, ry] = e.spot;
      }
    }
    return {x: x0 + (x1 - x0) * k, y: y0 + (y1 - y0) * k, press, ring: rk, ringX: rx, ringY: ry};
  };

  const AP = {on: true, t0: 0};
  let lastInput = 0;
  const startTour = () => {
    AP.on = true;
    AP.t0 = T;
    paused = false;
    speed = 1;
    Object.assign(off, {az: 0, el: 0, k: 1});
  };
  const takeOver = () => {
    lastInput = T;
    if (!AP.on) return;
    AP.on = false;
    viewAt0 = T - (tc - viewAt(tc).t);
  };
  tourChip.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    lastInput = T;
    if (AP.on) takeOver();
    else startTour();
  });
  addEventListener('pointerdown', (e) => {
    if (e.target !== tourChip) takeOver();
  });
  const syncDisplay = (cyc) => {
    const want = displayAt(cyc);
    for (const k of DISPLAY)
      if (disp[k].on !== want[k]) {
        disp[k].on = want[k];
        disp[k].t = T;
      }
  };

  // ------------------------------------------------------------ controles
  for (const v of VIEWS)
    ui.btn[v].addEventListener('click', () => {
      takeOver();
      pulse(v);
      view = v;
      viewAt0 = T;
      Object.assign(off, {az: 0, el: 0, k: 1});
    });
  for (const k of DISPLAY)
    ui.btn[k].addEventListener('click', () => {
      takeOver();
      pulse(k);
      disp[k].on = disp[k].on ? 0 : 1;
      disp[k].t = T;
    });
  ui.btn.play.addEventListener('click', () => {
    takeOver();
    pulse('play');
    paused = !paused;
  });
  const slider = (x0, w, y, apply) => {
    const d = document.createElement('div');
    d.className = 'hit';
    Object.assign(d.style, {left: `${x0 - 8}px`, top: `${y - 12}px`, width: `${w + 16}px`, height: '24px'});
    const move = (e) => {
      const [x] = toStage(e.clientX, e.clientY);
      apply(clamp((x - x0) / w, 0, 1));
      lastInput = T;
    };
    d.addEventListener('pointerdown', (e) => {
      takeOver();
      d.setPointerCapture(e.pointerId);
      const up = () => {
        removeEventListener('pointermove', move);
        removeEventListener('pointerup', up);
      };
      addEventListener('pointermove', move);
      addEventListener('pointerup', up);
      move(e);
    });
    ui.root.appendChild(d);
  };
  // a sequência tem 4 etapas de largura igual: solda do 02, troca, solda do 01, troca
  slider(ui.TL.x, ui.TL.w, 816, (k) => {
    const i = Math.min(3, Math.floor(k * 4));
    const f = k * 4 - i;
    const sold = MEIO - TEMPOS.troca;
    tc = (i >= 2 ? MEIO : 0) + (i % 2 ? sold + f * TEMPOS.troca : f * sold);
    paused = true;
  });
  slider(ui.SP.x, ui.SP.w, 832, (k) => (speed = SPEED[0] + k * (SPEED[1] - SPEED[0])));
  addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const key = e.key.toLowerCase();
    const v = {1: 'geral', 2: 'solda', 3: 'estacao', 4: 'topo', 5: 'frente'}[key];
    if (v) ui.btn[v].click();
    else if (key === ' ') ui.btn.play.click();
    else if (key === 'x') ui.btn.raiox.click();
    else if (key === 'r') ui.btn.rotulos.click();
    else return;
    e.preventDefault();
  });
  let drag = null;
  canvas.addEventListener('pointerdown', (e) => {
    const [x, y] = toStage(e.clientX, e.clientY);
    drag = {x, y};
    canvas.setPointerCapture(e.pointerId);
    canvas.classList.add('drag');
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const [x, y] = toStage(e.clientX, e.clientY);
    off.az += (x - drag.x) * 0.3;
    off.el = clamp(off.el + (y - drag.y) * 0.2, -20, 60);
    drag = {x, y};
    lastInput = T;
  });
  const endDrag = () => {
    drag = null;
    canvas.classList.remove('drag');
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      takeOver();
      off.k = clamp(off.k * Math.exp(e.deltaY * 0.0012), 0.35, 2.2);
    },
    {passive: false},
  );

  // ------------------------------------------------------------ o quadro
  startTour();
  let last = performance.now();
  const perf = {n: 0, sum: 0, slow: 0, age: 0};
  let snap = false;
  const draw = (dt) => {
    T += dt;
    let tgt;
    let cursor;
    let e;
    if (AP.on) {
      tc = (T - AP.t0) % CICLO;
      e = estado(tc);
      syncDisplay(tc);
      const ev = viewAt(tc);
      view = window.LIVE?.forceView || ev.view;
      tgt = VIEW_FN[view](tc - ev.t, e);
      cursor = tourCursor(tc);
    } else {
      if (T - lastInput > IDLE) startTour();
      if (!paused) tc = (tc + dt * speed) % CICLO;
      e = estado(tc);
      tgt = VIEW_FN[view](T - viewAt0, e);
      tgt.az += off.az + (disp.girar.on ? 12 * (T - disp.girar.t) : 0);
      tgt.el = clamp(tgt.el + off.el, -10, 85);
      tgt.d *= off.k;
      const rk = Math.max(0, 1 - (T - ring.t) / 0.55);
      cursor = {x: -99, y: -99, press: false, ring: rk, ringX: ring.x, ringY: ring.y};
    }
    const k = snap ? 1 : 1 - Math.exp(-dt / (AP.on ? 0.35 : 0.3));
    cam.az += wrap(tgt.az - cam.az) * k;
    for (const key of ['tx', 'ty', 'tz', 'el', 'd', 'sx', 'sy']) cam[key] += (tgt[key] - cam[key]) * k;
    st.frame({...e, raiox: eased('raiox'), operadores: eased('operadores'), portico: disp.portico.on, protecoes: disp.protecoes.on, instantaneo: snap}, {...cam, az: cam.az * D2R, el: cam.el * D2R}, T);
    const display = Object.fromEntries(DISPLAY.map((x) => [x, disp[x].on]));
    ui.update({e, tempo: T, view, display, paused: AP.on ? false : paused, speed: AP.on ? 1 : speed, speedK: speedK(AP.on ? 1 : speed), callouts: labels(e, eased('rotulos', 0.5)), cursor});
    if (tourChip.classList.contains('on') !== AP.on || !tourChip.firstChild) {
      tourChip.classList.toggle('on', AP.on);
      tourChip.innerHTML = AP.on ? '<i></i>PASSEIO AUTOMÁTICO · CLIQUE PARA ASSUMIR' : '▶ RETOMAR O PASSEIO';
    }
  };
  const frame = (now) => {
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    if (tier < TIERS.length - 1) {
      perf.age += dt;
      if (perf.age > 0.6) {
        perf.sum += dt;
        perf.n++;
        if (perf.sum >= 0.5 && perf.n >= 6) {
          perf.slow = perf.sum / perf.n > 0.022 ? perf.slow + 1 : 0;
          perf.sum = 0;
          perf.n = 0;
          if (perf.slow >= (perf.age < 6 ? 1 : 2)) {
            tier++;
            applyTier();
            Object.assign(perf, {age: 0, slow: 0});
          }
        }
      }
    }
    if (!window.LIVE?.frozen) draw(dt);
    requestAnimationFrame(frame);
  };
  setTimeout(() => {
    load.style.opacity = '0';
    setTimeout(() => load.remove(), 500);
  }, 150);
  requestAnimationFrame(frame);
  // para revisão por capturas: posiciona o passeio num instante e assenta a câmera
  window.LIVE = {
    st,
    seek(t) {
      this.frozen = true;
      AP.on = true;
      AP.t0 = T - t;
      snap = true;
      draw(0);
      for (const k of DISPLAY) disp[k].t = T - 10;
      draw(0);
      snap = false;
    },
    get tier() {
      return tier;
    },
  };
  window.LIVE_READY = true;
}
