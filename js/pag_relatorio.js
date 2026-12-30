/* pag_relatorio.js: a tela do relatório. #/relatorio abre no dia; #/relatorio/<bloco|manha|resto|meta|fora|7|15|30|total|leitura> já abre na escolha.
   As contas são de relatorio.js, o desenho é de folhas.js e o arquivo é de imprime.js. Aqui ficam as escolhas, a leitura em papel e o que conta no tempo. */
import { A } from './estado.js';
import { D, lembra } from './dados.js';
import { vai } from './navega.js';
import { $, $$, esc, nf, pl, I, opcoes, ligaOpcoes, quadro, fechaQuadro, aviso, enumera, dataBR } from './tela.js';
import { relatorio, primeiro, dura, total } from './relatorio.js';
import { TIPOS, CSS, fileiras, fileira, titulo } from './folhas.js';
import { foraDoTempo, somaDias, metasDe, INICIO } from './nucleo.js';
import { abreQuestao } from './pag_cadernos.js';

const PER = [['hoje', 'Hoje'], ['7', '7 dias'], ['15', '15 dias'], ['30', '30 dias'], ['dias', 'Escolher dias'], ['total', 'Total']], UNID = [['min', 'Minutos e segundos (1min 23s)'], ['seg', 'Só segundos (83s)']];
const E = { per: 'hoje', que: 'tudo', tipo: 'completo', de: '', ate: '' }; let y = 0, veio = null, ocupado = false;
export const unidade = () => A.cfg('tempo.unidade', 'min');
/* o último bloco: as respostas dele, pelo código de cada uma */
const bloco = () => { const b = lembra.le('bloco'), ids = b && b.r ? Object.values(b.r).map(r => r.ev) : [], ok = new Set(ids); return ids.length && A.S.resp.some(r => ok.has(r.id)) ? { ids, nome: b.nome } : null };

function aplica(arg) {
  if (arg === 'leitura') return Object.assign(E, { per: E.per === 'bloco' ? 'hoje' : E.per, tipo: 'leitura' });
  if (arg === 'bloco') return Object.assign(E, { per: bloco() ? 'bloco' : 'hoje', que: 'tudo', tipo: 'completo' });
  if (['manha', 'resto', 'meta', 'fora'].includes(arg)) return Object.assign(E, { per: 'hoje', que: arg, tipo: 'completo' });
  if (PER.some(p => p[0] === arg)) return Object.assign(E, { per: arg, que: 'tudo', tipo: 'completo' });
  if (E.per === 'bloco' && !bloco()) E.per = 'hoje';
}
const dados = () => { const b = E.per === 'bloco' && bloco(); return relatorio(A.S, A.B, { ...E, hoje: A.hoje, ids: b && b.ids, nome: b && b.nome }) };

function filtros() {
  const M = metasDe(A.S), soma = k => Object.values(M[k]).reduce((s, n) => s + n, 0), dia200 = M.tipo === 'dia200', ha = soma('manha'), todo = soma(dia200 ? 'dia200' : 'dia');
  const que = [['tudo', 'Tudo'], ['meta', `Meta do dia, ${todo}`], ...(dia200 ? [] : [['manha', `Manhã, ${ha}`], ['resto', `Resto do dia, ${todo - ha}`]]), ['fora', 'Por fora da meta']]; if (!que.some(q => q[0] === E.que)) E.que = 'tudo';
  const fora = A.B.mats.filter(m => foraDoTempo(A.S).has(m.id)).map(m => m.nome);
  return `<section class="rl-f"><div><b>Quando</b>${opcoes('per', 'Quando', [...(bloco() ? [['bloco', 'Último bloco']] : []), ...PER], E.per)}</div>
    ${E.per === 'dias' ? `<div class="rl-d"><b>Dias</b><label>De <input type="date" data-d="de" value="${E.de || INICIO}" min="${primeiro(A.S, A.hoje)}" max="${A.hoje}"></label><label>até <input type="date" data-d="ate" value="${E.ate || A.hoje}" min="${primeiro(A.S, A.hoje)}" max="${A.hoje}"></label></div>` : ''}
    ${E.per === 'bloco' || E.tipo === 'leitura' ? '' : `<div><b>Questões</b>${opcoes('que', 'Quais questões', que, E.que)}</div>`}
    <div><b>Mostrar</b>${opcoes('tipo', 'O que mostrar', TIPOS.filter(t => E.per !== 'bloco' || t[0] !== 'leitura'), E.tipo)}</div>
    <div class="rl-x"><button type="button" class="bt2 p" data-r="tempo">${I('relogio')}Tempo médio ${fora.length ? 'sem ' + esc(enumera(fora)) : 'com todas as matérias'}</button><button type="button" class="bt2 p" data-r="papel">${I('papel')}Anotar leitura</button></div></section>`;
}
const op = () => ({ tipo: E.tipo, un: unidade() }), tem = R => E.tipo === 'leitura' ? R.leitura.total > 0 : R.geral.n > 0;
const corpo = R => tem(R) ? `<div class="rel">${fileiras(R, { ...op(), tela: true }).map(fileira).join('')}</div>` : `<p class="vazio">${E.tipo === 'leitura' ? '<b>Nenhuma leitura neste período.</b> A do papel você anota em páginas e minutos, em "Anotar leitura".' : '<b>Nada respondido com essa escolha.</b> Mude o dia ou as questões ali em cima.'}</p>`;

export const pagina = {
  /* veio de um botão: vale a escolha do botão. Voltou de uma questão aberta aqui: fica tudo como estava, na mesma altura */
  html(arg, rota, antes) {
    if (antes !== 'avulsa' && (antes !== rota || arg !== veio)) aplica(arg); veio = arg; if (E.per === 'bloco' && E.tipo === 'leitura') E.tipo = 'completo';
    const R = dados(), sim = tem(R);
    return `<style>${CSS}</style><header class="cab"><h1>Relatório</h1><div class="rl-b"><button type="button" class="bt" data-r="pdf"${sim ? '' : ' disabled'}>${I('pdf')}Gerar PDF</button><button type="button" class="bt2" data-r="imagem"${sim ? '' : ' disabled'}>${I('imagem')}Gerar imagem</button></div></header>${filtros()}<div class="rl-r">${corpo(R)}</div>`;
  },
  liga(el) {
    ligaOpcoes(el, (n, v) => { E[n] = v; if (n === 'per' && v === 'dias') { E.de = E.de || INICIO; E.ate = E.ate || A.hoje } A.desenha() });
    el.addEventListener('change', e => { const k = e.target.dataset.d; if (!k || !/^\d{4}-\d\d-\d\d$/.test(e.target.value)) return; E[k] = e.target.value; const R = dados(); $('.rl-r', el).innerHTML = corpo(R); $$('.rl-b button', el).forEach(b => b.disabled = !tem(R)) });          // só o relatório muda: o cursor fica na data
    el.addEventListener('click', e => {
      const r = e.target.closest('[data-r]'), q = e.target.closest('[data-q]'), a = e.target.closest('[data-apaga]');
      if (r) return r.dataset.r === 'tempo' ? quadroTempo() : r.dataset.r === 'papel' ? anotaLeitura() : gera(r.dataset.r, el);
      if (q) { const [m, n] = q.dataset.q.split(':'), M = A.B.por[m], x = M && M.deN(+n); if (x) { y = scrollY; abreQuestao(M, x) } return }
      if (a) { A.desfaz(a.dataset.apaga); A.desenha(); aviso('Leitura apagada.') }
    });
  },
  altura: antes => antes === 'avulsa' ? y : 0
};

/* ---------------------------------------------------------------- o arquivo */
async function gera(tipo, el) {
  if (ocupado) return; ocupado = true; const b = $(`[data-r=${tipo}]`, el), era = b.innerHTML; $$('.rl-b button', el).forEach(x => x.disabled = true); b.textContent = 'Preparando';
  try {
    const R = dados(), [t, s] = titulo(R), nome = `${t}${E.tipo === 'completo' ? '' : ', ' + TIPOS.find(x => x[0] === E.tipo)[1].toLowerCase()} ${R.um ? dia(R.ini) : `${dia(R.ini)} a ${dia(R.fim)}`}`, m = await import('./imprime.js');
    const f = await m[tipo](fileiras(R, op()), nome, (i, n) => { b.textContent = n > 1 ? `Folha ${i} de ${n}` : 'Desenhando' }, E.tipo === 'resumo'); pronto(f, tipo);
  } catch (e) { aviso('Não deu certo: ' + e.message) } finally { ocupado = false; b.innerHTML = era; $$('.rl-b button', el).forEach(x => x.disabled = false) }
}
const dia = k => k.split('-').reverse().join('-');
function guarda(f) { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e5); return a.href }
/* no computador vai direto para Downloads; no celular ele escolhe entre mandar e guardar, porque compartilhar só funciona logo depois de um toque */
function pronto(f, tipo) {
  const oq = tipo === 'pdf' ? 'PDF' : 'Imagem', pronta = tipo === 'pdf' ? 'guardado' : 'guardada'; if (!D.celular) { const u = guarda(f); return aviso(`${oq} ${pronta} em Downloads.`, 'Abrir', () => window.open(u, '_blank')) }
  const da = navigator.canShare && navigator.canShare({ files: [f] });
  quadro(tipo === 'pdf' ? 'PDF pronto' : 'Imagem pronta', `<p class="txt">${esc(f.name)}</p><div class="acoes">${da ? '<button type="button" class="bt" data-p="manda">Compartilhar</button>' : ''}<button type="button" class="${da ? 'bt2' : 'bt'}" data-p="guarda">Guardar no celular</button></div>`, c => c.addEventListener('click', e => {
    const p = e.target.closest('[data-p]'); if (!p) return; if (p.dataset.p === 'manda') return navigator.share({ files: [f], title: f.name }).catch(() => { }); fechaQuadro(() => { guarda(f); aviso(`${oq} ${pronta} em Downloads.`) });
  }), 'peq');
}

/* ---------------------------------------------------------------- o que conta no tempo médio, e em que unidade ele aparece. Serve aqui e em Ajustes */
export const ajusteTempo = () => { const f = foraDoTempo(A.S); return `<div class="op-l"><b>Mostrar o tempo em</b>${opcoes('tempo.unidade', 'Mostrar o tempo em', UNID, unidade())}</div><div class="op-t"><b>Matérias no tempo médio</b><p class="nota">Toque para tirar ou voltar a contar. O tempo da que sair aparece à parte, em cinza.</p><div class="ops">${A.B.mats.map(m => `<button type="button" role="checkbox" aria-checked="${!f.has(m.id)}" data-tm="${m.id}">${f.has(m.id) ? '' : I('ok')}${esc(m.nome)}</button>`).join('')}</div></div>` };
/* depois(matéria): o que redesenhar quando ele muda alguma */
export const ligaMaterias = (el, depois) => el.addEventListener('click', e => { const b = e.target.closest('[data-tm]'); if (!b) return; const f = foraDoTempo(A.S), id = b.dataset.tm; f.has(id) ? f.delete(id) : f.add(id); A.ajusta('tempo.fora', [...f]); depois(id) });
function quadroTempo() {
  quadro('Tempo por questão', `<div class="aj-t">${ajusteTempo()}</div>`, c => {
    const x = $('.aj-t', c), depois = id => { x.innerHTML = ajusteTempo(); const f = $(id ? `[data-tm="${id}"]` : '[data-op][aria-checked="true"]', x); if (f) f.focus({ preventScroll: true }); A.desenha() };
    ligaMaterias(x, depois); ligaOpcoes(x, (n, v) => { A.ajusta(n, v); depois() });
  }, 'media');
}

/* ---------------------------------------------------------------- leitura em papel: páginas e minutos; a conta sai sozinha */
export function anotaLeitura(depois = () => A.desenha()) {
  let dia = A.hoje; const num = s => Number(String(s).trim().replace(',', '.'));
  quadro('Anotar leitura em papel', `<form class="lp-f"><div class="lp-n"><label>Páginas<input type="text" inputmode="decimal" id="lp-p" autocomplete="off" autofocus></label><label>Minutos<input type="text" inputmode="decimal" id="lp-m" autocomplete="off"></label></div><p class="lp-r" aria-live="polite">Digite as duas, e a média aparece aqui.</p>
    <label>O que leu, se quiser anotar<input type="text" id="lp-t" maxlength="120" autocomplete="off" placeholder="Código Penal, crases, resumo de CPC"></label><div class="op-l"><b>Quando</b>${opcoes('lp', 'Quando leu', [[A.hoje, 'Hoje'], [somaDias(A.hoje, -1), 'Ontem']], dia)}<input type="date" id="lp-d" aria-label="Outro dia" value="${dia}" max="${A.hoje}"></div><div class="acoes"><button type="button" class="bt2" data-fecha>Cancelar</button><button class="bt" disabled>Guardar</button></div></form>`, c => {
    const p = $('#lp-p', c), m = $('#lp-m', c), r = $('.lp-r', c), ok = $('.bt', c), v = () => [num(p.value), num(m.value)];
    const conta = () => { const [a, b] = v(), bom = a > 0 && a <= 2000 && b > 0 && b <= 1440; ok.disabled = !bom; r.innerHTML = bom ? `<b>${dura(b * 60 / a, unidade())}</b> por página, <b>${nf(Math.round(60 * a / b))}</b> por hora` : 'Digite as duas, e a média aparece aqui.' };
    const poeDia = d => { dia = d; $('#lp-d', c).value = d; $$('[data-op]', c).forEach(o => o.setAttribute('aria-checked', o.dataset.op === d)) };
    c.addEventListener('input', e => { if (e.target.id === 'lp-d') { if (/^\d{4}-\d\d-\d\d$/.test(e.target.value) && e.target.value <= A.hoje) poeDia(e.target.value) } else conta() }); ligaOpcoes(c, (_, d) => poeDia(d));
    $('form', c).onsubmit = e => {
      e.preventDefault(); if (ok.disabled) return; const [a, b] = v(), txt = $('#lp-t', c).value.trim();
      fechaQuadro(() => { const ev = A.grava('lido', { x: 'papel', seg: Math.round(b * 60), pag: a, ...(txt ? { txt } : {}), ...(dia !== A.hoje ? { d: dia } : {}) }); depois(); aviso(`Guardei ${pl(a, 'página', 'páginas')} em ${total(b * 60)}${dia !== A.hoje ? `, no dia ${dataBR(dia)}` : ''}.`, 'Desfazer', () => { A.desfaz(ev.id); depois() }) });
    };
  }, 'peq');
}
