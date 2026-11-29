// O console da célula, em 1600 x 900, na identidade do site L.LIMA: cards brancos, títulos em Libre Franklin azul,
// texto em Lato, a barra vermelho + azul do logo, ciano para o que está trabalhando agora.
// Painéis: 01 ciclo, 02 estações (vista de cima ao vivo), 03 números do projeto (CAD), 04 produtividade,
// 05 vistas, 06 exibição, a linha do tempo do ciclo embaixo e os rótulos com linhas até as peças.
import {CAD} from './kin.js';

export const C = {
  noite: '#061A3D', azul: '#0A3A7A', ciano: '#18B4E8', cianoTxt: '#0679A8', vermelho: '#C62828', texto: '#1B2430', mute: '#5f6873',
  faint: '#d6dde5', linha: '#e3e8ee', painel: 'rgba(255,255,255,.96)', fundo: '#f1f4f6',
};
export const VIEWS = ['geral', 'solda', 'estacao', 'topo', 'frente'];
export const VIEW_LABEL = {geral: 'GERAL', solda: 'SOLDA', estacao: 'ESTAÇÃO', topo: 'TOPO', frente: 'FRENTE'};
export const DISPLAY = ['rotulos', 'raiox', 'operadores', 'protecoes', 'portico', 'girar'];
export const DISPLAY_LABEL = {rotulos: 'RÓTULOS', raiox: 'RAIO-X', operadores: 'OPERADORES', protecoes: 'PROTEÇÕES', portico: 'PÓRTICO', girar: 'GIRAR'};
const QUEM = {robo: ['#18B4E8', 'ROBÔ'], operador: ['#0A3A7A', 'OPERADOR'], mov: ['#C62828', 'TRILHOS']};
const ETAPAS = ['Solda do gabarito 02', 'Troca de lado', 'Solda do gabarito 01', 'Troca de lado'];

const CSS = `
#app{font-family:Lato,'Segoe UI',system-ui,sans-serif;color:${C.texto};-webkit-font-smoothing:antialiased;font-variant-numeric:tabular-nums}
.ui{position:absolute;inset:0;pointer-events:none}
.tt{font-family:'Libre Franklin',Lato,sans-serif}
.cp{position:absolute;background:${C.painel};border:1px solid ${C.linha};border-radius:6px;box-shadow:0 1px 2px rgba(10,58,122,.06),0 6px 18px rgba(10,58,122,.06)}
.ph{position:absolute;display:flex;align-items:center;gap:9px;font:700 11px 'Libre Franklin',sans-serif;letter-spacing:1.6px;color:${C.azul}}
.ph i{display:flex;width:22px;height:3px}
.ph i:before{content:"";flex:1;background:${C.vermelho}}
.ph i:after{content:"";flex:2;background:${C.azul}}
.pn{position:absolute;font:700 10px Lato,sans-serif;color:${C.faint};letter-spacing:1px}
.sm{font:700 9.5px Lato,sans-serif;letter-spacing:1.4px;color:${C.mute};text-transform:uppercase;white-space:nowrap}
.bt{position:absolute;height:24px;padding:0 10px;display:flex;align-items:center;justify-content:center;border:1px solid ${C.faint};border-radius:4px;background:#fff;font:700 10px 'Libre Franklin',sans-serif;letter-spacing:1.2px;color:${C.azul};white-space:nowrap}
.call{position:absolute;white-space:nowrap;background:rgba(255,255,255,.88);padding:3px 7px 4px;border-radius:3px;box-shadow:0 1px 4px rgba(10,58,122,.12)}
.call b{display:flex;align-items:center;gap:6px;font:700 11px 'Libre Franklin',sans-serif;letter-spacing:.4px;color:${C.noite}}
.call b i{display:block;width:7px;height:7px;background:${C.ciano}}
.call span{display:block;font:700 8.5px Lato,sans-serif;letter-spacing:1.1px;color:${C.mute};margin-top:2px;text-transform:uppercase}
.cur{position:absolute;left:0;top:0;z-index:50;filter:drop-shadow(0 1px 2px rgba(0,0,0,.3))}
.ring{position:absolute;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;border:1.5px solid ${C.ciano};opacity:0;z-index:49}
`;
const el = (h) => {
  const d = document.createElement('div');
  d.innerHTML = h.trim();
  return d.firstElementChild;
};
const f1 = (n, d = 1) => n.toFixed(d).replace('.', ',');

export function createConsole(app) {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const ui = el(`<div class="ui"></div>`);
  app.appendChild(ui);
  const add = (h) => {
    const n = el(h);
    ui.appendChild(n);
    return n;
  };
  const panel = (x, y, w, h, title, n) => {
    add(`<div class="cp" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"></div>`);
    add(`<div class="ph" style="left:${x + 16}px;top:${y + 15}px"><i></i>${title}</div>`);
    add(`<div class="pn" style="right:${1600 - x - w + 16}px;top:${y + 15}px">${n}</div>`);
  };

  // ------------------------------------------------------------ cabeçalho
  add(`<div class="cp" style="left:16px;top:14px;width:800px;height:100px;border-color:transparent"></div>`);
  add(`<div style="position:absolute;left:28px;top:26px;width:46px;height:46px;border-radius:6px;background:${C.noite}"></div>`);
  add(`<svg style="position:absolute;left:36px;top:34px" width="30" height="30" viewBox="0 0 30 30"><path d="M5 4h6v16h14v6H5z" fill="#fff"/><path d="M14 4h4v12h-4z" fill="${C.ciano}"/><path d="M3 26l4 0-4 3z" fill="${C.vermelho}"/></svg>`);
  add(`<div class="sm" style="position:absolute;left:88px;top:24px;color:${C.cianoTxt};letter-spacing:2px">PROJETO L.LIMA · ENGENHARIA E AUTOMAÇÃO</div>`);
  add(`<div class="tt" style="position:absolute;left:87px;top:40px;font-size:28px;font-weight:700;color:${C.azul};letter-spacing:-.4px;line-height:1">Célula robotizada de solda MIG/MAG</div>`);
  add(`<div style="position:absolute;left:88px;top:76px;font-size:13px;color:${C.mute}">Pórtico com robô suspenso e gabarito duplo sobre trilhos: o robô solda de um lado enquanto o operador carrega o outro.</div>`);
  add(`<div style="position:absolute;left:88px;top:100px;display:flex;width:90px;height:4px"><span style="flex:1;background:${C.vermelho}"></span><span style="flex:2;background:${C.azul}"></span></div>`);

  // ------------------------------------------------------------ 01 gabaritos: o que cada um está fazendo agora
  panel(28, 126, 300, 262, 'GABARITOS', '01');
  const gabUi = [1, 2].map((n, i) => {
    const y = 160 + i * 98;
    if (i) add(`<div style="position:absolute;left:44px;top:${y - 12}px;width:268px;height:1px;background:${C.linha}"></div>`);
    add(`<div class="tt" style="position:absolute;left:44px;top:${y}px;font-size:12px;font-weight:700;color:${C.azul};letter-spacing:1px">GABARITO 0${n}</div>`);
    const tag = add(`<div style="position:absolute;right:${1600 - 312}px;top:${y - 2}px;padding:2px 7px;border-radius:3px;font:700 9px Lato,sans-serif;letter-spacing:1.2px;color:#fff"></div>`);
    const chip = add(`<div style="position:absolute;left:44px;top:${y + 22}px;width:5px;height:42px;border-radius:2px"></div>`);
    const at = add(`<div class="tt" style="position:absolute;left:58px;top:${y + 20}px;width:254px;font-size:16px;font-weight:700;color:${C.noite};line-height:1.2"></div>`);
    const loc = add(`<div class="sm" style="position:absolute;left:58px;top:${y + 48}px"></div>`);
    return {tag, chip, at, loc};
  });
  const carro = add(`<div class="sm" style="position:absolute;left:44px;top:360px;width:268px"></div>`);

  // ------------------------------------------------------------ 02 estações, vista de cima
  panel(28, 402, 300, 178, 'VISTA DE CIMA', '02');
  const mapa = add(`<svg style="position:absolute;left:44px;top:436px" width="268" height="120"></svg>`);

  // ------------------------------------------------------------ 03 números do projeto (CAD)
  panel(1272, 126, 300, 190, 'DO PROJETO', '03');
  add(`<div style="position:absolute;left:1288px;top:156px;width:268px;font-size:11.5px;line-height:1.5;color:${C.mute}">Medidas da montagem geral do CAD.</div>`);
  [[f1(CAD.curso, 2) + ' m', 'CURSO DO CARRO'], [f1(CAD.trilho, 1) + ' m', 'TRILHOS'], [`${f1(CAD.mesa[0])} × ${f1(CAD.mesa[1])} m`, 'MESA DO GABARITO'], [f1(CAD.porticoAlt) + ' m', 'ALTURA DO PÓRTICO']].forEach(([v, n], i) => {
    const x = 1288 + (i % 2) * 140;
    const y = 186 + Math.floor(i / 2) * 60;
    add(`<div class="tt" style="position:absolute;left:${x}px;top:${y}px;font-size:21px;font-weight:700;color:${C.azul}">${v}</div>`);
    add(`<div class="sm" style="position:absolute;left:${x}px;top:${y + 28}px">${n}</div>`);
  });

  // ------------------------------------------------------------ 04 como funciona
  panel(1272, 330, 300, 200, 'COMO FUNCIONA', '04');
  [['1', 'O robô solda o gabarito que está sob o pórtico.'], ['2', 'Ao mesmo tempo, o operador descarrega e carrega o outro gabarito.'], ['3', 'O operador sai da área e o carro troca os gabaritos de lado.'], ['4', 'Enclausuramento e cortinas de luz protegem a área do robô.']].forEach(([n, t], i) => {
    const y = 362 + i * 40;
    add(`<div class="tt" style="position:absolute;left:1288px;top:${y}px;width:20px;height:20px;border-radius:50%;background:${C.noite};color:${C.ciano};font-size:11px;font-weight:700;display:flex;align-items:center;justify-content:center">${n}</div>`);
    add(`<div style="position:absolute;left:1316px;top:${y + 1}px;width:240px;font-size:11.5px;line-height:1.35;color:${C.texto}">${t}</div>`);
  });

  // ------------------------------------------------------------ 05 vistas, 06 exibição
  const btn = {};
  const btnRow = (keys, labels, x0, y, wmax = 268) => {
    let x = x0;
    let yy = y;
    for (const k of keys) {
      const w = Math.round(labels[k].length * 7.6 + 22);
      if (x + w > x0 + wmax) {
        x = x0;
        yy += 32;
      }
      btn[k] = add(`<div class="bt" style="left:${x}px;top:${yy}px;width:${w}px">${labels[k]}</div>`);
      x += w + 6;
    }
  };
  panel(1272, 544, 300, 104, 'VISTAS', '05');
  btnRow(VIEWS, VIEW_LABEL, 1288, 580);
  panel(1272, 662, 300, 104, 'EXIBIÇÃO', '06');
  btnRow(DISPLAY, DISPLAY_LABEL, 1288, 698);

  // ------------------------------------------------------------ 07 sequência de operação (sem tempos)
  panel(400, 770, 800, 100, 'SEQUÊNCIA DE OPERAÇÃO', '07');
  btn.play = add(`<div class="bt" style="left:418px;top:808px;width:44px;height:44px;border-radius:50%;border:none;background:${C.azul};color:#fff;font-size:15px"></div>`);
  const TL = {x: 482, w: 600};
  {
    let h = '';
    const sw = TL.w / 4;
    ETAPAS.forEach((n, i) => {
      const cor = i % 2 ? C.vermelho : C.ciano;
      h += `<rect x="${(i * sw).toFixed(1)}" y="0" width="${(sw - 3).toFixed(1)}" height="8" rx="2" fill="${cor}"/>`;
      h += `<text x="${(i * sw + sw / 2).toFixed(1)}" y="22" text-anchor="middle" font-size="9" font-weight="700" letter-spacing="1" fill="${i % 2 ? C.vermelho : C.mute}" font-family="Lato">${i + 1} · ${n.toUpperCase()}</text>`;
    });
    add(`<svg style="position:absolute;left:${TL.x}px;top:812px" width="${TL.w}" height="26">${h}</svg>`);
  }
  const tlKnob = add(`<div style="position:absolute;top:808px;width:16px;height:16px;margin-left:-8px;border-radius:50%;background:#fff;border:2.5px solid ${C.noite};box-sizing:border-box"></div>`);
  const tlTime = add(`<div class="sm" style="position:absolute;left:482px;top:842px"></div>`);
  add(`<div class="sm" style="position:absolute;left:1100px;top:808px">VELOCIDADE</div>`);
  const SP = {x: 1100, w: 80};
  add(`<div style="position:absolute;left:${SP.x}px;top:830px;width:${SP.w}px;height:4px;background:#e8edf2;border-radius:2px"></div>`);
  const spFill = add(`<div style="position:absolute;left:${SP.x}px;top:830px;height:4px;background:${C.azul};border-radius:2px"></div>`);
  const spKnob = add(`<div style="position:absolute;top:824px;width:15px;height:15px;margin-left:-7.5px;border-radius:50%;background:#fff;border:2px solid ${C.azul};box-sizing:border-box"></div>`);
  const spVal = add(`<div class="tt" style="position:absolute;left:1100px;top:842px;font-size:10px;font-weight:700"></div>`);

  // ------------------------------------------------------------ rodapé
  add(`<div class="sm" style="position:absolute;left:28px;top:880px">GEOMETRIA E CORES DO PROJETO (CAD)</div>`);
  add(`<div class="sm" style="position:absolute;right:28px;top:880px">llimasolucoes.com.br</div>`);

  // ------------------------------------------------------------ rótulos, cursor
  const callSvg = add(`<svg style="position:absolute;inset:0;overflow:visible" width="1600" height="900"></svg>`);
  const callG = add(`<div style="position:absolute;inset:0"></div>`);
  const ring = add(`<div class="ring"></div>`);
  const cur = add(`<div class="cur"><svg width="22" height="22" viewBox="0 0 34 34"><path d="M4 3 L30 13.5 L17.5 17.5 L13.5 30 Z" fill="#111" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/></svg></div>`);
  const centre = (n) => {
    const r = n.getBoundingClientRect();
    const a = app.getBoundingClientRect();
    const s = a.width / 1600 || 1;
    return [(r.left - a.left + r.width / 2) / s, (r.top - a.top + r.height / 2) / s];
  };
  const spots = () => Object.fromEntries(Object.entries(btn).map(([k, n]) => [k, centre(n)]));
  const pointer = (c) => {
    cur.style.display = c.x < 0 ? 'none' : 'block';
    cur.style.transform = `translate(${(c.x - 3).toFixed(2)}px, ${(c.y - 2).toFixed(2)}px) scale(${c.press ? 0.88 : 1})`;
    ring.style.left = `${c.ringX}px`;
    ring.style.top = `${c.ringY}px`;
    ring.style.opacity = String(c.ring * 0.85);
    ring.style.transform = `scale(${(0.35 + 0.9 * (1 - c.ring)).toFixed(3)})`;
  };

  return {
    spots,
    btn,
    root: ui,
    TL,
    SP,
    update(s) {
      const e = s.e;
      // 01 gabaritos
      [e.g1, e.g2].forEach((g, i) => {
        const [cor, nome] = QUEM[g.quem];
        const u = gabUi[i];
        u.tag.textContent = nome;
        u.tag.style.background = cor;
        u.chip.style.background = cor;
        u.at.textContent = g.atividade;
        u.loc.textContent = g.local;
      });
      carro.innerHTML = e.fase === 'troca' ? `<span style="color:${C.vermelho}">CARRO EM MOVIMENTO · CORTINAS EM MUTING</span>` : 'CARRO TRAVADO · CORTINAS DE LUZ ATIVAS';
      // 02 estações, vista de cima: trilhos, as três posições, os dois gabaritos, o robô
      {
        const X = (x) => 134 + (x / 16.5) * 268; // metros (relativo ao centro) para px
        let h = '';
        h += `<line x1="${X(-7.7)}" x2="${X(7.7)}" y1="44" y2="44" stroke="${C.faint}" stroke-width="2"/><line x1="${X(-7.7)}" x2="${X(7.7)}" y1="76" y2="76" stroke="${C.faint}" stroke-width="2"/>`;
        const zona = (x, cor, dash, nome) =>
          `<rect x="${X(x - 2.3).toFixed(1)}" y="22" width="${((4.6 / 16.5) * 268).toFixed(1)}" height="76" fill="none" stroke="${cor}" stroke-width="1.2" ${dash ? 'stroke-dasharray="4 3"' : ''}/><text x="${X(x).toFixed(1)}" y="114" text-anchor="middle" font-size="8.5" font-weight="700" letter-spacing="1" fill="${C.mute}" font-family="Lato">${nome}</text>`;
        h += zona(-CAD.curso, C.ciano, true, 'CARGA ESQ.') + zona(0, C.vermelho, false, 'SOLDA') + zona(CAD.curso, C.ciano, true, 'CARGA DIR.');
        const gab = (x, n, on) =>
          `<rect x="${X(x - 2.05).toFixed(1)}" y="30" width="${((4.1 / 16.5) * 268).toFixed(1)}" height="60" rx="2" fill="${on ? C.ciano : C.azul}" opacity="${on ? 0.9 : 0.85}"/><text x="${X(x).toFixed(1)}" y="64" text-anchor="middle" font-size="11" font-weight="700" fill="#fff" font-family="Libre Franklin">${n}</text>`;
        h += gab(e.x, '02', e.soldando === 2 && e.fase !== 'troca') + gab(e.x - CAD.curso, '01', e.soldando === 1 && e.fase !== 'troca');
        h += `<circle cx="${X(0)}" cy="60" r="9" fill="${C.noite}"/><circle cx="${X(0)}" cy="60" r="3.5" fill="${e.arco ? '#fff' : C.ciano}"/>`;
        if (e.arco) h += `<circle cx="${X(0)}" cy="60" r="${(12 + 3 * Math.sin(s.tempo * 20)).toFixed(1)}" fill="none" stroke="${C.ciano}" stroke-width="1.2" opacity=".7"/>`;
        const op = (x, on) => `<circle cx="${X(x).toFixed(1)}" cy="12" r="4.5" fill="${on ? C.ciano : C.faint}"/>`;
        h += op(-CAD.curso - 2.1, e.esq.ativo) + op(-CAD.curso + 2.1, e.esq.ativo) + op(CAD.curso - 2.1, e.dir.ativo) + op(CAD.curso + 2.1, e.dir.ativo);
        mapa.innerHTML = h;
      }
      // vistas, exibição
      const onBtn = (k, on) => {
        btn[k].style.background = on ? C.azul : '#fff';
        btn[k].style.color = on ? '#fff' : C.azul;
        btn[k].style.borderColor = on ? C.azul : C.faint;
      };
      for (const k of VIEWS) onBtn(k, s.view === k);
      for (const k of DISPLAY) onBtn(k, !!s.display[k]);
      // linha do tempo
      btn.play.innerHTML = s.paused ? '▶' : '❚❚';
      tlKnob.style.left = `${(TL.x + ((e.etapa + Math.min(1, e.kEtapa)) / 4) * TL.w).toFixed(1)}px`;
      tlTime.textContent = `ETAPA ${e.etapa + 1} DE 4 · ${ETAPAS[e.etapa].toUpperCase()}`;
      spFill.style.width = `${(s.speedK * SP.w).toFixed(1)}px`;
      spKnob.style.left = `${(SP.x + s.speedK * SP.w).toFixed(1)}px`;
      spVal.textContent = `${f1(s.speed, 1)}×`;
      // rótulos
      let lh = '';
      let ch = '';
      for (const c of s.callouts) {
        if (c.o < 0.02 || !c.at) continue;
        const [ax, ay] = c.at;
        const [lx, ly] = c.label;
        const right = lx > ax;
        const ex = right ? lx - 6 : lx + c.w + 6;
        lh += `<polyline points="${ax.toFixed(1)},${ay.toFixed(1)} ${ex.toFixed(1)},${(ly + 7).toFixed(1)}" fill="none" stroke="${C.noite}" stroke-width=".9" opacity="${(c.o * 0.7).toFixed(2)}"/><circle cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="2.6" fill="${C.ciano}" stroke="${C.noite}" stroke-width=".8" opacity="${c.o.toFixed(2)}"/>`;
        ch += `<div class="call" style="left:${lx.toFixed(1)}px;top:${(ly - 1).toFixed(1)}px;opacity:${c.o.toFixed(2)};${right ? '' : `width:${c.w}px;text-align:right`}"><b style="${right ? '' : 'justify-content:flex-end'}"><i></i>${c.name}</b><span>${c.sub}</span></div>`;
      }
      callSvg.innerHTML = lh;
      callG.innerHTML = ch;
      pointer(s.cursor);
    },
    pointer,
  };
}
