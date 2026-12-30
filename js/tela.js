/* tela.js: peças usadas em todas as telas (ícones, avisos, quadros, roda do caderno, gráficos). */
import { pct, textoPuro } from './nucleo.js';
import { N } from './navega.js';

export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const nf = n => Number(n).toLocaleString('pt-BR');
export const pl = (n, um, varios) => nf(n) + ' ' + (n === 1 ? um : varios);
export const mmss = s => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s % 60).padStart(2, '0') };
export const enumera = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1] : l.join('');
export const dataBR = k => k.slice(8, 10) + '/' + k.slice(5, 7);

const P = {
  casa: 'M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z', alvo: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 12h.01', volta: 'M20 12a8 8 0 1 1-2.6-5.9M20 3v5h-5', barras: 'M5 20v-7M12 20V5M19 20v-11',
  livro: 'M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h12M9 8h6', ajuste: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4', esq: 'M15 5l-7 7 7 7', dir: 'M9 5l7 7-7 7', baixo: 'M6 9l6 6 6-6', ok: 'M5 12.5l4.5 4.5L19 7.5', x: 'M6 6l12 12M18 6L6 18',
  tesoura: 'M6.5 9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM6.5 20a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM8.5 8l11 9M8.5 16l11-9', lupa: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM20 20l-4.8-4.8', pausa: 'M9 6v12M15 6v12', toca: 'M8 5.5v13l11-6.5z', band: 'M6 21V4h11l-2.5 4L17 12H6',
  mais: 'M5.5 12h.01M12 12h.01M18.5 12h.01', lapis: 'M4 20h4L19.5 8.5l-4-4L4 16zM13 7l4 4', fala: 'M4 5h16v11H11l-5 4v-4H4z', cartao: 'M4 8h12v12H4zM8 8V4h12v12h-4', mistura: 'M4 7h4l8 10h4M4 17h4l2.4-3M13.6 10L16 7h4M18 5l2 2-2 2M18 15l2 2-2 2', sai: 'M14 4h5v16h-5M4 12h11M11 8l4 4-4 4',
  troca: 'M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4', folhas: 'M12 7c-2-1.6-4.6-2.2-8-2.2v13.4c3.4 0 6 .6 8 2.2 2-1.6 4.6-2.2 8-2.2V4.8c-3.4 0-6 .6-8 2.2zM12 7v13.4', grade: 'M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z',
  marcador: 'M7.5 4h9a1.5 1.5 0 0 1 1.5 1.5V20l-6-4.4L6 20V5.5A1.5 1.5 0 0 1 7.5 4z', soma: 'M12 5v14M5 12h14', cheia: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', menos: 'M9 7L4 12l5 5M4 12h11a5 5 0 0 1 0 10', copia: 'M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19h14', pdf: 'M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6', imagem: 'M4 5h16v14H4zM8.5 10.5h.01M4 17l5-4.5 3.5 3L16 11l4 4.5', relogio: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3.5 2', papel: 'M6 3h9l4 4v14H6zM9.5 9h3M9.5 13h6M9.5 17h6'
};
export const I = (n, c = '') => `<svg class="i ${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;

/* texto oficial: só passam as marcas que o leitor grava; a imagem entra no lugar exato */
export function oficial(s, q) {
  return s.split(/(<[^>]+>)/).map(t => {
    if (t[0] !== '<') return t;
    if (/^<(\/?(b|i|u|sup|sub)|br)>$/.test(t)) return t;
    const n = /^<img n="(\d+)">$/.exec(t), im = n && q.img[n[1] - 1];
    return im ? `<button type="button" class="fig" data-zoom="api/img/${q.m}/${im.arq}" aria-label="Ampliar a imagem"><img src="api/img/${q.m}/${im.arq}" style="width:${Math.round(im.w * 1.55)}px" alt="Imagem da questão"></button>` : esc(t);
  }).join('');
}

/* pinta um trecho exato do texto oficial, sem mexer nas marcas dele */
export function pinta(h, trechos, cls) {
  for (const x of trechos || []) {
    const alvo = textoPuro(x); if (!alvo) continue;
    const partes = h.split(/(<[^>]+>)/), mapa = []; let puro = '';
    partes.forEach((p, i) => {
      if (p[0] === '<') { if (p === '<br>') { puro += ' '; mapa.push([i, 0, 0]) } return }
      for (let j = 0; j < p.length;) { const e = /^&(lt|gt|amp|quot);/.exec(p.slice(j)), n = e ? e[0].length : 1; puro += e ? (e[1] === 'quot' ? '"' : textoPuro(e[0])) : p[j]; mapa.push([i, j, j + n]); j += n }
    });
    const k = puro.indexOf(alvo); if (k < 0) continue;
    const por = new Map(); for (let c = k; c < k + alvo.length; c++) { const [i, a, z] = mapa[c]; if (!z) continue; const r = por.get(i) || [a, z]; por.set(i, [Math.min(r[0], a), Math.max(r[1], z)]) }
    for (const [i, [a, z]] of por) partes[i] = partes[i].slice(0, a) + `<mark class="${cls}">` + partes[i].slice(a, z) + '</mark>' + partes[i].slice(z);
    h = partes.join('');
  }
  return h;
}

/* ---------------------------------------------------------------- avisos e quadros */
let tT = 0;
export function aviso(txt, acao, fn) {
  const e = $('#aviso'); e.innerHTML = `<span>${esc(txt)}</span>` + (acao ? `<button type="button">${esc(acao)}</button>` : ''); e.hidden = false;
  if (acao) $('button', e).onclick = () => { e.hidden = true; fn() }; clearTimeout(tT); tT = setTimeout(() => e.hidden = true, acao ? 7000 : 3600);
}

let fecha = null, volta = null, depois = null;
export const aberto = () => !!fecha;
/* quadro por cima da tela. O voltar do navegador ou do celular fecha o quadro, sem sair da tela */
export function quadro(titulo, html, liga, cls = '') {
  if (fecha) fecha(); else volta = document.activeElement;
  const q = $('#quadro');
  q.innerHTML = `<div class="q-fundo"></div><section class="q-cx ${cls}" role="dialog" aria-modal="true" aria-label="${esc(titulo)}"><header><h2>${esc(titulo)}</h2><button type="button" class="ib" data-fecha aria-label="Fechar">${I('x')}</button></header><div class="q-c">${html}</div></section>`;
  q.hidden = false; document.body.classList.add('com-quadro');
  if (!N.cel && !(history.state && history.state.quadro)) history.pushState({ quadro: 1 }, '');          // no celular o voltar já passa por navega.js
  fecha = () => { q.hidden = true; q.innerHTML = ''; document.body.classList.remove('com-quadro'); fecha = null };
  const cx = $('.q-cx', q); if (liga) liga(cx);
  ($('[autofocus]', cx) || $('.q-c button,.q-c input,.q-c select', cx) || $('[data-fecha]', cx)).focus({ preventScroll: true });
}
/* fecha e, só depois de o histórico voltar ao lugar, faz o que vem a seguir */
export function fechaQuadro(dep) {
  if (!fecha) return dep && dep();
  fecha(); if (volta && volta.isConnected) volta.focus({ preventScroll: true });
  if (!N.cel && history.state && history.state.quadro) { depois = dep || null; history.back() } else if (dep) dep();
}
if (history.state && history.state.quadro) history.replaceState(null, '');
addEventListener('popstate', () => { if (N.cel) return; if (fecha) fecha(); const d = depois; depois = null; if (d) setTimeout(d) });
document.addEventListener('click', e => { if (fecha && e.target.closest('#quadro .q-fundo,#quadro [data-fecha]')) fechaQuadro() });
document.addEventListener('keydown', e => {
  if (!fecha || N.cel && e.key === 'Escape') return;          // no celular quem ouve o voltar é navega.js
  if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); return fechaQuadro() }      // a tela de baixo não pode ouvir o mesmo Esc
  if (e.key !== 'Tab') return;
  const l = $$('#quadro button:not([disabled]),#quadro input,#quadro select,#quadro textarea,#quadro a[href]').filter(x => x.offsetParent); if (!l.length) return;
  const p = l[0], u = l[l.length - 1];
  if (e.shiftKey && document.activeElement === p) { e.preventDefault(); u.focus() } else if (!e.shiftKey && document.activeElement === u) { e.preventDefault(); p.focus() }
});
/* com o quinto texto, o botão forte é o de ficar: serve para perguntar antes de sair */
export const pergunta = (titulo, txt, sim, fn, nao = '') => quadro(titulo, `<p class="txt">${txt}</p><div class="acoes"><button type="button" class="${nao ? 'bt' : 'bt2'}" data-fecha>${esc(nao || 'Cancelar')}</button><button type="button" class="${nao ? 'bt2' : 'bt'}" id="sim">${esc(sim)}</button></div>`, c => $('#sim', c).onclick = () => fechaQuadro(fn), 'peq');

/* imagem ampliada: clique ou roda do mouse aproxima, arrastar move, Esc fecha */
export function zoom(src) {
  quadro('Imagem da questão', `<div class="zm"><img src="${esc(src)}" alt="Imagem da questão ampliada" draggable="false"></div><p class="nota">${N.cel ? 'Toque para aproximar, ou use dois dedos. Arraste para mover.' : 'Clique ou use a roda do mouse para aproximar. Arraste para mover.'}</p>`, c => {
    const cx = $('.zm', c), im = $('img', cx); let z = 1, x = 0, y = 0, p = null, andou = false;
    const poe = () => im.style.transform = `translate(${x}px,${y}px) scale(${z})`, vai = n => { z = Math.min(6, Math.max(1, n)); if (z === 1) x = y = 0; poe() };
    cx.onwheel = e => { e.preventDefault(); vai(z * (e.deltaY < 0 ? 1.2 : 1 / 1.2)) };
    const dedos = new Map(); let abertura = 0, z0 = 1; const vao = () => { const [a, b] = [...dedos.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]) };          // dois dedos: abre e fecha
    cx.onpointerdown = e => { dedos.set(e.pointerId, [e.clientX, e.clientY]); cx.setPointerCapture(e.pointerId); if (dedos.size === 2) { abertura = vao(); z0 = z; p = null; andou = true; return } p = [e.clientX - x, e.clientY - y, e.clientX, e.clientY]; andou = false };
    cx.onpointermove = e => { if (dedos.has(e.pointerId)) dedos.set(e.pointerId, [e.clientX, e.clientY]); if (dedos.size === 2 && abertura) return vai(z0 * vao() / abertura); if (!p) return; if (Math.abs(e.clientX - p[2]) + Math.abs(e.clientY - p[3]) > 4) andou = true; if (z > 1) { x = e.clientX - p[0]; y = e.clientY - p[1]; poe() } };
    cx.onpointercancel = e => { dedos.delete(e.pointerId); p = null };
    cx.onpointerup = e => { dedos.delete(e.pointerId); if (dedos.size) return; abertura = 0; if (p && !andou) vai(z >= 4 ? 1 : z * 1.8); p = null };
  }, 'larga');
}

/* escolha entre poucas opções, numa linha */
export const opcoes = (nome, rotulo, itens, atual) => `<div class="ops" role="radiogroup" aria-label="${esc(rotulo)}" data-ops="${nome}">${itens.map(([v, t]) => `<button type="button" role="radio" aria-checked="${String(v) === String(atual)}" data-op="${esc(v)}">${esc(t)}</button>`).join('')}</div>`;
/* botão de ligar e desligar */
export const chave = (attr, titulo, texto, ligada) => `<button type="button" class="chave" role="switch" aria-checked="${!!ligada}" ${attr}><span><b>${titulo}</b><small>${texto}</small></span><i></i></button>`;
/* liga as escolhas de uma tela: fn(nome, valor) */
export const ligaOpcoes = (el, fn) => el.addEventListener('click', e => { const o = e.target.closest('[data-op]'); if (o && el.contains(o)) fn(o.closest('[data-ops]').dataset.ops, o.dataset.op) });

/* ---------------------------------------------------------------- roda do caderno: um traço por questão */
export function roda(m, S, com, tam = 190, muda = false) {
  const N = m.nums.length, c = tam / 2, r0 = c - tam * 0.135, dif = 2 * Math.PI / N, cam = { ok: '', no: '', sem: '', nunca: '' }, ang = i => -Math.PI / 2 + i * dif;
  const pt = (i, r) => (c + r * Math.cos(ang(i))).toFixed(1) + ' ' + (c + r * Math.sin(ang(i))).toFixed(1);
  m.nums.forEach((n, i) => {
    const q = m.porN.get(n), f = S.fichas.get(q ? q.q : m.id + ':' + n), e = f ? (f.ult.ok ? 'ok' : 'no') : (com.v > 1 || n <= com.parou ? 'sem' : 'nunca');
    cam[e] += `M${pt(i, r0 + (e === 'nunca' ? tam * 0.028 : 0))}L${pt(i, r0 + tam * (e === 'no' ? 0.118 : e === 'ok' ? 0.075 : 0.05))}`;
  });
  const w = Math.max(1.1, Math.min(4, r0 * dif * 0.58)).toFixed(1), a = ang(com.i), px = r => (c + r * Math.cos(a)).toFixed(1), py = r => (c + r * Math.sin(a)).toFixed(1), fl = Math.max(12, tam * 0.062);
  const miolo = muda ? '' : `<text class="r-t" x="${c}" y="${c - tam * 0.13}" style="font-size:${fl}px">começar na</text><text class="r-n" x="${c}" y="${c + tam * 0.045}" style="font-size:${tam * 0.21}px">${com.n}</text><text class="r-t" x="${c}" y="${c + tam * 0.15}" style="font-size:${fl}px">${com.v}ª volta</text>`;
  return `<svg class="roda" data-roda="${m.id}" viewBox="0 0 ${tam} ${tam}" width="${tam}" height="${tam}" role="img" aria-label="${esc(m.nome)}: começar na questão ${com.n}, ${com.v}ª volta"><g stroke-width="${w}" stroke-linecap="round"><path class="t-nunca" d="${cam.nunca}"/><path class="t-sem" d="${cam.sem}"/><path class="t-ok" d="${cam.ok}"/><path class="t-no" d="${cam.no}"/></g><path class="t-pt" d="M${px(r0 - tam * 0.065)} ${py(r0 - tam * 0.065)}L${px(r0 + tam * 0.125)} ${py(r0 + tam * 0.125)}" stroke-width="${(tam * 0.019).toFixed(1)}"/><circle class="t-pb" cx="${px(r0 - tam * 0.065)}" cy="${py(r0 - tam * 0.065)}" r="${(tam * 0.026).toFixed(1)}"/>${miolo}</svg>`;
}
/* que questão está debaixo do mouse (o miolo não conta) */
export function naRoda(svg, e, m) {
  const r = svg.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2, d = Math.hypot(x, y);
  if (d < r.width * 0.31 || d > r.width * 0.52) return null;
  const N = m.nums.length, a = (Math.atan2(y, x) + Math.PI / 2 + 2 * Math.PI) % (2 * Math.PI); return m.nums[Math.round(a / (2 * Math.PI) * N) % N];
}

/* ---------------------------------------------------------------- gráficos */
export function rosca(x, tam = 132) {
  const r = tam / 2 - 9, C = 2 * Math.PI * r, f = x.resp ? x.certas / x.resp : 0, g = x.certas && x.erradas ? 3 : 0, a = Math.max(0, C * f - g), z = Math.max(0, C * (1 - f) - g);
  const arco = (cls, n, ini) => n > 0 ? `<circle class="${cls}" cx="${tam / 2}" cy="${tam / 2}" r="${r}" stroke-dasharray="${n.toFixed(1)} ${(C - n).toFixed(1)}" stroke-dashoffset="${(-ini).toFixed(1)}"/>` : '';
  return `<svg class="rosca" viewBox="0 0 ${tam} ${tam}" width="${tam}" height="${tam}" role="img" aria-label="${x.resp ? x.pct + '% de acerto' : 'sem respostas'}"><g transform="rotate(-90 ${tam / 2} ${tam / 2})"><circle class="r-b" cx="${tam / 2}" cy="${tam / 2}" r="${r}"/>${x.resp ? arco('r-ok', a, g / 2) + arco('r-no', z, C * f + g / 2) : ''}</g><text x="${tam / 2}" y="${tam / 2 + tam * 0.085}" style="font-size:${tam * 0.235}px">${x.resp ? x.pct + '%' : '–'}</text></svg>`;
}
export const legenda = x => `<dl class="leg"><div><dt>Resolvidas</dt><dd>${nf(x.total)}</dd></div><div><dt><i class="c-ok">${I('ok')}</i>Certas</dt><dd>${nf(x.certas)}</dd></div><div><dt><i class="c-no">${I('x')}</i>Erradas</dt><dd>${nf(x.erradas)}</dd></div>${x.sem ? `<div><dt><i class="c-sem"></i>Sem registro</dt><dd>${nf(x.sem)}</dd></div>` : ''}</dl>`;

/* colunas por dia: certas embaixo, erradas em cima, com o total no topo */
export function colunas(dias, rotulo, alt = 150) {
  const tot = d => d.certas + d.erradas + (d.sem || 0), max = Math.max(1, ...dias.map(tot)), ma = dias.findIndex(d => tot(d) === max), h = v => (v / max * 100).toFixed(2) + '%', poucas = dias.length <= 12, passo = Math.ceil(dias.length / 8);
  return `<div class="cols${poucas ? '' : ' finas'}" style="--alt:${alt}px" role="group" aria-label="Questões por dia">` + dias.map((d, i) => {
    const t = tot(d), r = d.certas + d.erradas, dica = `${rotulo(d, 1)}: ${t ? pl(t, 'questão', 'questões') + (r ? `. Certas ${d.certas}, erradas ${d.erradas} (${pct(d.certas, r)}% de acerto)` : '') + (d.sem ? `. ${nf(d.sem)} sem registro de acerto` : '') : 'nada registrado'}`;
    return `<div class="col" tabindex="0" role="img" aria-label="${esc(dica)}" data-dica="${esc(dica)}"><div class="pilha">${t && (poucas || i === ma) ? `<b>${t}</b>` : ''}${d.erradas ? `<i class="s-no" style="height:${h(d.erradas)}"></i>` : ''}${d.certas ? `<i class="s-ok" style="height:${h(d.certas)}"></i>` : ''}${d.sem ? `<i class="s-sem" style="height:${h(d.sem)}"></i>` : ''}</div><span>${poucas || i % passo === 0 ? esc(rotulo(d)) : ''}</span></div>`;
  }).join('') + '</div>';
}
export const barra = (a, t, cls = '') => `<div class="bar ${cls}${t > 0 && a >= t ? ' cheia' : ''}"><i style="width:${t ? Math.min(100, 100 * a / t).toFixed(1) : 0}%"></i></div>`;
/* barra de acerto de uma linha da tabela: verde até o que acertou, o resto é erro */
export const acerto = x => x.resp ? `<div class="ace"><i class="s-ok" style="width:${(100 * x.certas / x.resp).toFixed(1)}%"></i>${x.erradas ? '<i class="s-no"></i>' : ''}</div>` : '<div class="ace vaz"></div>';

/* dica que acompanha o mouse ou o foco nos gráficos */
export function ligaDicas(daRoda) {
  const d = $('#dica'), mostra = (t, x, y) => { d.textContent = t; d.hidden = false; const w = d.offsetWidth; d.style.left = Math.max(8, Math.min(innerWidth - w - 8, x - w / 2)) + 'px'; d.style.top = Math.max(8, y - d.offsetHeight - 14) + 'px' };
  addEventListener('pointermove', e => { const t = e.target.closest ? e.target : null, a = t && t.closest('[data-dica]'), r = t && t.closest('[data-roda]'), tx = a ? a.dataset.dica : r ? daRoda(r, e) : ''; tx ? mostra(tx, e.clientX, e.clientY) : d.hidden = true });
  addEventListener('focusin', e => { const a = e.target.closest('[data-dica]'); if (a && a.matches(':focus-visible')) { const r = a.getBoundingClientRect(); mostra(a.dataset.dica, r.left + r.width / 2, r.top) } else d.hidden = true });
  addEventListener('scroll', () => d.hidden = true, true); addEventListener('click', () => d.hidden = true);
}
