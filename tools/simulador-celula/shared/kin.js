// A célula robotizada de solda MIG/MAG: a matemática. Uma entrada, o tempo t (s), dá a posição do carro com os dois
// gabaritos, a fase, as 6 juntas do robô (cinemática inversa sobre a geometria do CAD), o arco, os operadores
// (que saem da área antes do carro andar) e o estado das cortinas de luz.
// Geometria medida no CAD (STEP). Os tempos são só a cadência da animação: não são mostrados como tempo de ciclo.

export const CAD = {
  curso: 5.65, // m, distância entre os gabaritos = curso do carro
  trilho: 15.48,
  mesa: [4.1, 3.02],
  porticoAlt: 2.6,
  porticoVao: 4.03,
};
export const XC = -0.37; // centro da mesa na posição de solda (x)

// ------------------------------------------------------------ robô: juntas medidas no CAD (plano do braço = x-y, z = 0)
export const ROBO = {
  j1: [-0.31, 0.0], // eixo 1 vertical (x, z)
  ombro: [-0.53, 1.66], // eixo 2
  cotovelo: [0.235, 1.535], // eixo 3
  punho: [-0.835, 1.235], // eixo 5 (centro do punho)
  flange: [-0.82, 1.115], // eixo 6
  ponta: [-0.705, 0.738], // ponta da tocha na pose do CAD
};
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const len = (v) => Math.hypot(v[0], v[1]);
const ang = (v) => Math.atan2(v[1], v[0]);
const L1 = len(sub(ROBO.cotovelo, ROBO.ombro));
const L2 = len(sub(ROBO.punho, ROBO.cotovelo));
const A1 = ang(sub(ROBO.cotovelo, ROBO.ombro));
const A2 = ang(sub(ROBO.punho, ROBO.cotovelo));
const OFF = sub(ROBO.ponta, ROBO.punho);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** IK: polar (fi = giro do eixo 1, r = alcance a partir do eixo 1, y = altura da ponta) -> ângulos das juntas (rad) */
export function ik(fi, r, y) {
  const tip = [ROBO.j1[0] - r, y];
  const w = sub(tip, OFF);
  const d = sub(w, ROBO.ombro);
  const D = Math.min(L1 + L2 - 1e-3, Math.max(Math.abs(L1 - L2) + 1e-3, len(d)));
  const alfa = Math.acos((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D));
  const a1 = ang(d) + alfa;
  const e = [ROBO.ombro[0] + L1 * Math.cos(a1), ROBO.ombro[1] + L1 * Math.sin(a1)];
  const a2 = ang(sub(w, e));
  const j2 = wrap(a1 - A1);
  const j3 = wrap(a2 - a1 - (A2 - A1));
  return {j1: fi, j2, j3, j5: -(j2 + j3)};
}
const toPolar = (x, y, z, ref) => {
  const vx = x - ROBO.j1[0];
  const vz = z - ROBO.j1[1];
  return [ref + wrap(Math.atan2(vz, -vx) - ref), Math.hypot(vx, vz), y];
};

// ------------------------------------------------------------ tempos (cadência da animação)
export const T = {aprox: 1.5, solda: 12, recuo: 1.5, troca: 5};
export const MEIO = T.aprox + T.solda + T.recuo + T.troca; // 20 s por gabarito
export const CICLO = 2 * MEIO;
const ROBO_FIM = T.aprox + T.solda + T.recuo; // 15 s

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smoother = (x) => {
  const u = clamp(x);
  return u * u * u * (u * (u * 6 - 15) + 10);
};
const ss = (a, b, t) => smoother((t - a) / (b - a));
const lerp = (a, b, k) => a + (b - a) * k;

// ------------------------------------------------------------ programa de solda (gabarito 01; o 02 é espelhado)
const YW = 0.79; // altura da ponta soldando (topo da peça)
const YA = 1.06; // altura de voo
const CORDOES = [
  [[-1.45, -0.9], [-1.45, 0.9]],
  [[-1.05, 0.85], [-1.05, -0.85]],
  [[-1.6, -0.35], [-0.55, -0.35]],
];
const espelha = ([x, z]) => [2 * XC - x, -z];
// segmentos: [tipo, duração] montados sobre os cordões
function programa(gab) {
  const ref = gab === 1 ? 0 : Math.PI;
  const home = [ref, 0.31, 1.12];
  const C = CORDOES.map((c) => (gab === 1 ? c : c.map(espelha)));
  const P = (xz, y) => toPolar(xz[0], y, xz[1], ref);
  const seg = [];
  const voo = (a, b, d, cordao) => seg.push({tipo: 'voo', a, b, d, cordao});
  const desce = (a, b, d, cordao) => seg.push({tipo: 'desce', a, b, d, cordao});
  const solda = (xa, xb, d, cordao) => seg.push({tipo: 'solda', xa, xb, d, cordao, ref});
  // aproximação: 1,5 s
  voo(home, P(C[0][0], YA), 1.0, 0);
  desce(P(C[0][0], YA), P(C[0][0], YW), 0.5, 0);
  // três cordões: 12 s
  const dur = [3.2, 3.2, 2.4];
  C.forEach((c, i) => {
    solda(c[0], c[1], dur[i], i);
    if (i < C.length - 1) {
      desce(P(c[1], YW), P(c[1], YA), 0.4, i);
      voo(P(c[1], YA), P(C[i + 1][0], YA), 0.8, i + 1);
      desce(P(C[i + 1][0], YA), P(C[i + 1][0], YW), 0.4, i + 1);
    }
  });
  // recuo: 1,5 s
  const fim = C[C.length - 1][1];
  desce(P(fim, YW), P(fim, YA), 0.4, 2);
  voo(P(fim, YA), home, 1.1, 2);
  let t = 0;
  for (const s of seg) {
    s.t0 = t;
    t += s.d;
  }
  return {seg, home, total: t};
}
const PROG = {1: programa(1), 2: programa(2)};

function roboAt(gab, u) {
  const pr = PROG[gab];
  if (u >= pr.total) return {pol: pr.home, arco: 0, tipo: 'home', cordao: 2, k: 1, feitos: 3};
  const s = pr.seg.find((x) => u >= x.t0 && u < x.t0 + x.d) || pr.seg[pr.seg.length - 1];
  const k = (u - s.t0) / s.d;
  let pol;
  let arco = 0;
  if (s.tipo === 'solda') {
    const e = ss(0.04, 0.96, k);
    const x = lerp(s.xa[0], s.xb[0], e);
    const z = lerp(s.xa[1], s.xb[1], e);
    pol = toPolar(x, YW, z, s.ref);
    arco = k > 0.05 && k < 0.95 ? 1 : 0;
  } else {
    const e = smoother(k);
    pol = [lerp(s.a[0], s.b[0], e), lerp(s.a[1], s.b[1], e), lerp(s.a[2], s.b[2], e)];
  }
  const feitos = pr.seg.filter((x) => x.tipo === 'solda' && x.t0 + x.d <= u).length + (s.tipo === 'solda' ? k : 0);
  return {pol, arco, tipo: s.tipo, cordao: s.cordao, k, feitos};
}

export const FASE_NOME = {aprox: 'Robô aproxima', solda: 'Soldando', recuo: 'Robô recua', troca: 'Troca de gabarito'};

// ------------------------------------------------------------ o estado completo num instante
export function estado(t) {
  const c = ((t % CICLO) + CICLO) % CICLO;
  const meio = c < MEIO ? 0 : 1; // 0: gabarito 02 no robô, 01 na carga esquerda; 1: o inverso
  const u = c - meio * MEIO;
  const fase = u < T.aprox ? 'aprox' : u < T.aprox + T.solda ? 'solda' : u < ROBO_FIM ? 'recuo' : 'troca';
  const kt = fase === 'troca' ? clamp((u - ROBO_FIM) / T.troca) : 0;
  // carro: s = 0 com o gabarito 02 no centro, s = 1 com o 01 no centro; anda com folga no início e no fim da troca
  const kc = ss(0.12, 0.88, kt);
  const s = meio === 0 ? kc : 1 - kc;
  const movendo = fase === 'troca' && kt > 0.12 && kt < 0.88;
  const vel = movendo ? CAD.curso / (T.troca * 0.76) : 0;
  const soldando = meio === 0 ? 2 : 1;
  // robô
  let r = roboAt(soldando, u);
  let pol = r.pol;
  if (fase === 'troca') {
    // gira para o lado do próximo gabarito
    const prox = soldando === 2 ? 1 : 2;
    const h0 = PROG[soldando].home;
    const kk = ss(0.1, 0.9, kt);
    pol = [lerp(h0[0], soldando === 2 ? 2 * Math.PI : Math.PI, kk), h0[1], h0[2]];
    r = {...r, arco: 0, tipo: 'home'};
  }
  const J = ik(pol[0], pol[1], pol[2]);
  // eixos 4 e 6: só se mexem em voo (não mudam a ponta durante a solda)
  const voo = r.tipo === 'voo' ? Math.sin(Math.PI * r.k) : r.tipo === 'home' && fase === 'troca' ? Math.sin(Math.PI * kt) : 0;
  J.j4 = 0.32 * voo * Math.sin(Math.PI * 2 * r.k + soldando);
  J.j6 = 0.6 * voo;
  const progresso = clamp(r.feitos / 3);
  // operadores: na estação com o gabarito livre trabalham; saem da área antes da troca e voltam depois
  const ativo = meio === 0 ? 'esq' : 'dir';
  const fora = fase === 'troca' ? 1 : u < 1.4 ? 1 - ss(0, 1.4, u) : ss(13.0, 14.6, u);
  const etapa = (a) => {
    if (fase === 'troca') return ['Fora da área · carro em movimento', 1, 0];
    if (a < 1.4) return ['Entra na estação de carga', 1, 0];
    if (a < 2.4) return ['Abre os grampos', 1, 0];
    if (a < 6) return ['Retira a peça soldada', 1 - ss(2.6, 5.6, a), 0];
    if (a < 11) return ['Posiciona a próxima peça', 0, ss(6.4, 10.4, a)];
    if (a < 13) return ['Fecha os grampos · peça pronta', 0, 1];
    return ['Sai da área de movimentação', 0, 1];
  };
  const est = (lado) => {
    if (lado !== ativo) return {ativo: false, fora: 1, etapa: 'Aguardando fora da área', peca: 1, nova: 0};
    const [txt, peca, nova] = etapa(u);
    return {ativo: true, fora, etapa: txt, peca, nova, a: u};
  };
  const esq = est('esq');
  const dir = est('dir');
  // atividade de cada gabarito, para o painel
  const gab = (n) => {
    const centro = n === soldando;
    if (fase === 'troca') return {local: 'Em movimento nos trilhos', atividade: centro ? 'Vai para a estação de carga' : 'Vai para a posição de solda', quem: 'mov'};
    if (centro) {
      let at = 'Robô posiciona a tocha';
      if (fase === 'recuo') at = 'Solda concluída · robô recua';
      else if (r.tipo === 'solda') at = `Soldando cordão ${r.cordao + 1} de 3`;
      else if (fase === 'solda') at = `Reposiciona a tocha · cordão ${r.cordao + 1}`;
      return {local: 'Posição de solda · sob o pórtico', atividade: at, quem: 'robo'};
    }
    const e = n === 1 ? esq : dir;
    return {local: n === 1 ? 'Estação de carga esquerda' : 'Estação de carga direita', atividade: e.etapa, quem: 'operador'};
  };
  const etapaSeq = meio * 2 + (fase === 'troca' ? 1 : 0);
  const kEtapa = fase === 'troca' ? kt : u / ROBO_FIM;
  return {
    t: c, meio, u, fase, kt, s, x: s * CAD.curso, vel, movendo, soldando,
    J, j1deg: ((((pol[0] * 180) / Math.PI) % 360) + 360) % 360, arco: r.arco, cordao: r.cordao, progresso,
    esq, dir, g1: gab(1), g2: gab(2), etapa: etapaSeq, kEtapa,
    cortina: movendo || (fase === 'troca' && kt > 0.05 && kt < 0.95) ? 'muting' : 'ativa',
  };
}
