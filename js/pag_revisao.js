/* pag_revisao.js: o que fica por fora da meta, sem limite. Abas: Para lembrar, Erros, Teimosas e Cartões. */
import { A } from './estado.js';
import { lembra } from './dados.js';
import { esc, nf, pl, I, opcoes, ligaOpcoes, quadro, fechaQuadro, aviso, dataBR, oficial } from './tela.js';
import { paraLembrar, errosAbertos, maisErradas, teimosas, somaDias, perguntaDe, emErro } from './nucleo.js';
import { comeca } from './questao.js';
import { mapaDe, linhaHist, artigo } from './painel.js';

const ABAS = [['', 'Para lembrar'], ['erros', 'Erros'], ['teimosas', 'Teimosas'], ['cartoes', 'Cartões']], QTD = [[10, '10'], [20, '20'], [30, '30'], [50, '50']];
let qtd = 20, quais = 'semana', naTela = [];
const item = (f, por) => { const q = A.B.q.get(f.k); return { m: q.m, q: q.q, n: q.n_pdf, v: A.com(A.B.por[q.m]).v, f: '', av: 0, por } };
const tem = f => A.B.q.has(f.k), nomes = l => A.B.mats.map(m => [m, l.filter(i => i.m === m.id).length]).filter(x => x[1]);

/* ---------------------------------------------------------------- começar um bloco de revisão */
export function comecaLembrar(n = 20) {
  const l = paraLembrar(A.S, A.B, A.hoje, n); if (!l.length) return aviso('Ainda não há o que rever aqui: as que você respondeu foram hoje ou são de cadernos que não chegaram.');
  comeca('Para lembrar', l, { modo: 'lembrar', config: { pag: 'revisao', qtd: n } });
}
export const denovo = c => comecaLembrar(c.qtd);
function refaz(l, nome, modo, por) {
  const ids = A.B.mats.map(m => m.id), x = l.filter(tem).map(f => item(f, por)).sort((a, b) => ids.indexOf(a.m) - ids.indexOf(b.m) || a.n - b.n); comeca(nome, x, { modo });
}

/* ---------------------------------------------------------------- abas */
function lembrar() {
  const l = paraLembrar(A.S, A.B, A.hoje, qtd), ja = A.S.resp.filter(r => r.dia === A.hoje && r.modo === 'lembrar').length, faltam = A.B.mats.filter(m => !m.tem).length;
  return `<section class="destaque"><h2>As mais perto de esquecer, com as matérias misturadas</h2><p class="txt">Fica por fora da meta e não tem limite. Umas 20 por dia já bastam para segurar o que você estudou.</p>
    <div class="linha">${opcoes('qtd', 'Quantas', QTD, qtd)}<button type="button" class="bt" data-g="lembrar"${l.length ? '' : ' disabled'}>${l.length ? `Revisar ${pl(l.length, 'questão', 'questões')}` : 'Nada para rever agora'}</button></div>
    <p class="nota">${l.length ? `Vêm de ${nomes(l).map(([m, n]) => `${esc(m.nome)} (${n})`).join(' e ')}. ` : ''}${ja ? `Hoje você já reviu ${nf(ja)}. ` : ''}${faltam ? `Os outros ${faltam} cadernos entram aqui quando os PDFs chegarem.` : ''}</p></section>`;
}

const VER = [['semana', 'Desta semana'], ['todos', 'Todos'], ['mais', 'As que mais errei']];
function erros() {
  const l = quais === 'mais' ? maisErradas(A.S) : errosAbertos(A.S, quais === 'semana' ? somaDias(A.hoje, -6) : ''), aqui = l.filter(tem).length; naTela = l;
  const grupo = m => {
    const x = l.filter(f => f.m === m.id).sort((a, b) => a.n - b.n); if (!x.length) return '';
    return `<section class="cad-e"><header><h2>${esc(m.nome)}</h2><span>${pl(x.length, 'questão', 'questões')}</span>${m.tem ? `<button type="button" class="bt2 p" data-refaz="${m.id}">Refazer ${x.length}</button>` : '<small>ainda no QConcursos: refaça lá e toque no número</small>'}</header>
      <div class="cels">${x.map(f => `<button type="button" class="cel${f.depois ? ' feita' : ''}" data-k="${esc(f.k)}" title="${pl(f.erradas, 'erro', 'erros')}, o último em ${dataBR(f.erro)}">${f.n}${f.erradas > 1 ? `<sup>${f.erradas}×</sup>` : ''}</button>`).join('')}</div></section>`;
  };
  return `<div class="linha">${opcoes('quais', 'Quais erros', VER, quais)}${aqui ? `<button type="button" class="bt" data-g="erros">Refazer ${aqui === 1 ? 'a que está aqui' : `as ${aqui} que estão aqui`}</button>` : ''}</div>
    <p class="nota">${quais === 'mais' ? 'Erradas duas vezes ou mais. As de borda verde você já acertou depois.' : 'Uma questão só sai daqui quando você acerta em outro dia. Acertar no mesmo dia, ou no chute, não tira.'}</p>
    ${l.length ? A.B.mats.map(grupo).join('') : `<p class="vazio">${quais === 'semana' ? 'Nenhum erro em aberto nos últimos 7 dias.' : 'Nenhuma questão aqui.'}</p>`}`;
}

/* enunciado comprido: mostra o fim, que é onde está a pergunta, sem cortar frase nem palavra */
function trecho(q) {
  const t = perguntaDe(q); if (t.length <= 420) return t;
  const c = t.slice(-380), i = c.search(/[.;:?!] (?=[A-ZÀ-Ú“"])/); return '… ' + (i >= 0 && i < 200 ? c.slice(i + 2) : c.slice(c.indexOf(' ') + 1));
}
function teima() {
  const l = teimosas(A.S), perto = [...A.S.fichas.values()].filter(f => f.diasErro === 2 && emErro(f)).length; naTela = l; const aqui = l.filter(tem).length;
  if (!l.length) return `<div class="vazio"><p><b>Nenhuma teimosa por enquanto.</b></p><p>A questão vira teimosa quando você erra em 3 dias diferentes, e sai com 2 acertos em dias diferentes.${perto ? ` ${perto === 1 ? 'Uma está' : `${nf(perto)} estão`} a um erro de entrar.` : ''}</p></div>`;
  const alt = (q, x) => { const y = ((mapaDe(q) || {}).alt || {})[x]; return (q.alt[x] ? `<p>${oficial(q.alt[x], q)}</p>` : '') + (y && y.art ? `<p class="art">${esc([].concat(y.art).map(artigo).join('; '))}</p>` : '') };
  return `<div class="linha"><p class="txt">Erradas em 3 dias diferentes. Saem com 2 acertos em dias diferentes.</p>${aqui ? `<button type="button" class="bt" data-g="teimosas">Refazer ${aqui === 1 ? 'a teimosa' : `as ${aqui}`}</button>` : ''}</div>` + l.map(f => {
    const q = A.B.q.get(f.k), m = A.B.por[f.m], ult = f.hist.filter(h => !h.ok && h.alt).pop(), nota = A.S.notas.get(f.k);
    return `<section class="teim"><header><span class="qnum">${f.n}</span><h2>${esc(m.nome)}</h2><span class="nota">${f.depois ? 'falta 1 acerto em outro dia' : 'faltam 2 acertos em dias diferentes'}</span></header>${q ? `<p class="txt">${esc(trecho(q))}</p>` : ''}
      ${q && ult ? `<div class="lado"><div class="no"><b>${I('x')}Você marcou ${ult.alt}</b>${alt(q, ult.alt)}</div><div class="ok"><b>${I('ok')}A certa é ${q.g}</b>${alt(q, q.g)}</div></div>` : ''}
      <ul class="vezes">${f.hist.slice().reverse().map(linhaHist).join('')}</ul>${q ? `<label class="porq">Por que eu erro esta?<textarea class="nt" rows="2" maxlength="15000" data-porq="${esc(f.k)}" placeholder="Uma linha, com as suas palavras">${esc(nota ? nota.txt : '')}</textarea></label>` : ''}</section>`;
  }).join('');
}

function cartoes() {
  const l = [...A.S.cartoes.values()].reverse();
  return `<p class="txt">Cartão é para o que você erra mais de uma vez: a frase da lei com a palavra que a banca trocou escondida. Eles ficam prontos junto com o mapa de cada caderno. Até lá, esta é a lista do que você pediu.</p>
    ${l.length ? `<ul class="lista">${l.map(c => { const q = A.B.q.get(c.k); return `<li><button type="button" data-ver="${esc(c.k)}"><b>${c.n}</b><span>${q ? esc(perguntaDe(q).slice(0, 150)) : ''}</span><small>${esc(A.B.por[c.m].sigla)}</small></button><button type="button" class="ib" data-tira="${esc(c.k)}" aria-label="Tirar o cartão da questão ${c.n}" title="Tirar da lista">${I('x')}</button></li>` }).join('')}</ul>` : '<p class="vazio">Nenhum pedido ainda. Depois de responder uma questão, marque <b>Quero cartão desta</b> na aba Histórico ou nos três pontinhos.</p>'}`;
}

/* questão de caderno que ainda está no QConcursos: ele refaz lá e conta aqui. Não conta na meta nem anda o ponto */
function aMao(f) {
  const m = A.B.por[f.m], marca = ok => fechaQuadro(() => { const e = A.grava('r', { m: f.m, n: f.n, v: A.com(m).v, ok, modo: 'erros' }); A.desenha(); aviso(`${m.nome}, questão ${f.n}: ${ok ? (f.erro === A.hoje ? 'certa, mas errou hoje: continua na lista' : 'certa') : 'errada'}.`, 'Desfazer', () => { A.desfaz(e.id); A.desenha() }) });
  quadro(`${m.nome}, questão ${f.n}`, `<p class="txt">Refez no QConcursos? Conte aqui como foi.</p><div class="acoes"><button type="button" class="bt2 mk-g no" data-r="0">${I('x')}Errei de novo</button><button type="button" class="bt2 mk-g ok" data-r="1">${I('ok')}Acertei</button></div>`, c => c.addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (b) marca(b.dataset.r === '1') }), 'peq');
}

export const pagina = {
  html(arg) {
    const aba = ABAS.some(a => a[0] === arg) ? arg : '', n = { erros: errosAbertos(A.S).length, teimosas: teimosas(A.S).length, cartoes: A.S.cartoes.size };
    return `<header class="cab"><h1>Revisão</h1></header><div class="abas" role="tablist">${ABAS.map(([k, t]) => `<a role="tab" aria-selected="${k === aba}" href="#/revisao${k ? '/' + k : ''}">${t}${n[k] ? `<small>${nf(n[k])}</small>` : ''}</a>`).join('')}</div><div class="aba-c">${{ '': lembrar, erros, teimosas: teima, cartoes }[aba]()}</div>`;
  },
  liga(el) {
    ligaOpcoes(el, (n, v) => { n === 'qtd' ? qtd = Number(v) : quais = v; A.desenha() });
    el.addEventListener('input', e => { const k = e.target.dataset.porq; if (k) lembra.poe('rascunho', { t: 'nota', q: k, txt: e.target.value.trim() }) });
    el.addEventListener('change', e => { const k = e.target.dataset.porq; if (!k) return; lembra.poe('rascunho', null); if (A.escreve('nota', A.B.q.get(k), e.target.value.trim())) aviso('Guardado na anotação da questão.') });
    el.addEventListener('click', e => {
      const a = s => e.target.closest(s), g = a('[data-g]'), r = a('[data-refaz]'), c = a('.cel[data-k]'), v = a('[data-ver]'), t = a('[data-tira]');
      if (g) return g.dataset.g === 'lembrar' ? comecaLembrar(qtd) : g.dataset.g === 'teimosas' ? refaz(naTela, 'Teimosas', 'teimosas', 'teimosa') : refaz(naTela, 'Refazer os erros', 'erros', 'erro');
      if (r) return refaz(naTela.filter(f => f.m === r.dataset.refaz), `Erros: ${A.B.por[r.dataset.refaz].nome}`, 'erros', 'erro');
      if (c) { const f = A.S.fichas.get(c.dataset.k); return tem(f) ? refaz([f], `Questão ${f.n}`, 'erros', 'erro') : aMao(f) }
      if (v) { const q = A.B.q.get(v.dataset.ver); return q && comeca('Pedida para cartão', [{ m: q.m, q: q.q, n: q.n_pdf, v: A.com(A.B.por[q.m]).v, f: '', av: 0 }], { modo: 'avulsa', soVer: true }) }
      if (t) { const q = A.B.q.get(t.dataset.tira); A.querCartao(q, false); A.desenha(); aviso('Tirado da lista.', 'Desfazer', () => { A.querCartao(q, true); A.desenha() }) }
    });
  }
};
