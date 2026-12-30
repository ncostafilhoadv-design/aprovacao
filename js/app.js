/* app.js: o arranque. Carrega os dados, desenha o menu e a tela que o endereço pede (#/inicio, #/resolver/livre...).
   Cada tela exporta pagina = { html(arg, rota), liga(el), sai?(), cheia? }. Aqui não há conta nenhuma. */
import { A } from './estado.js';
import { N, vai, anterior, comecaCel, sai } from './navega.js';
import { D, carrega, canal, naFila, lembra } from './dados.js';
import { $, $$, esc, I, naRoda, ligaDicas, aberto, fechaQuadro, pergunta } from './tela.js';
import * as questao from './questao.js';
import * as inicio from './pag_inicio.js';
import * as resolver from './pag_resolver.js';
import * as revisao from './pag_revisao.js';
import * as desempenho from './pag_desempenho.js';
import * as cadernos from './pag_cadernos.js';
import * as leitura from './pag_leitura.js';
import * as relatorio from './pag_relatorio.js';
import * as ajustes from './pag_ajustes.js';
import { recupera } from './painel.js';
import { botaoFoco } from './foco.js';

const TELAS = { inicio, resolver, revisao, desempenho, cadernos, caderno: cadernos, leitura, relatorio, ajustes, questao, avulsa: questao };
const MENU = [['inicio', 'Início', 'casa'], ['resolver', 'Resolver', 'alvo'], ['revisao', 'Revisão', 'volta'], ['leitura', 'Leitura', 'folhas'], ['desempenho', 'Desempenho', 'barras'], ['relatorio', 'Relatório', 'pdf'], ['cadernos', 'Cadernos', 'livro'], ['ajustes', 'Ajustes', 'ajuste']];
let atual = null, rotaAtual = '', argAtual = '';

/* ---------------------------------------------------------------- desenhar */
const onde = () => { const [r, ...a] = location.hash.replace(/^#\/?/, '').split('/'); return [Object.hasOwn(TELAS, r) ? r : 'inicio', decodeURIComponent(a.join('/'))] };
function menu(rota) {
  const r = rota === 'caderno' ? 'cadernos' : rota;
  $('#menu').innerHTML = `<a class="marca" href="#/inicio" aria-label="Aprovação TJSP, início"><svg viewBox="0 0 40 40" width="34" height="34" aria-hidden="true"><circle cx="20" cy="20" r="14.5" pathLength="72"/><path d="M13.5 20.5l4.5 4.5 8.5-9.5"/></svg><span><b>Aprovação</b><small>TJSP, 14 de março</small></span></a><ul>${MENU.filter(([k]) => (D.leitura ? !(D.celular && k === 'desempenho') : k !== 'leitura') && !(D.celular && k === 'relatorio')).map(([k, t, i]) => `<li class="m-${k}"><a href="#/${k}"${k === r ? ' aria-current="page"' : ''}>${I(i)}<span>${t}</span></a></li>`).join('')}</ul>${botaoFoco()}`;
}
/* para achar o mesmo botão depois de redesenhar */
const quem = e => e && e !== document.body ? [e.tagName, JSON.stringify(e.dataset), e.getAttribute('href') || '', (e.closest('[data-ops]') || { dataset: {} }).dataset.ops || ''].join('|') : '';

export function desenha() {
  const [rota, arg] = onde(), p = TELAS[rota].pagina, mudou = rota !== rotaAtual || arg !== argAtual, antes = rotaAtual, y = scrollY, foco = mudou ? '' : quem($('#principal').contains(document.activeElement) && document.activeElement);
  if (atual && (atual !== p || mudou) && atual.sai) atual.sai();
  atual = p; rotaAtual = rota; argAtual = arg;
  document.body.classList.toggle('cheia', !!p.cheia); menu(rota);
  const el = document.createElement('div'); el.className = 'tela t-' + rota; el.innerHTML = p.html(arg, rota, antes); $('#principal').replaceChildren(el); p.liga(el, arg, rota);   // elemento novo a cada vez: os cliques não se repetem
  document.title = (MENU.find(m => m[0] === (rota === 'caderno' ? 'cadernos' : rota)) || [0, 'Questões'])[1] + ' · Aprovação TJSP';
  if (mudou) { scrollTo(0, N.cel ? N.y || 0 : p.altura ? p.altura(antes) : 0); N.y = null; if (!p.cheia) $('#principal').focus({ preventScroll: true }) }
  else { scrollTo(0, y); if (foco) { const f = $$('button,a,input,select,textarea', el).find(x => quem(x) === foco); if (f) f.focus({ preventScroll: true }) } }
}
A.desenha = desenha;
const naQuestao = () => !!(atual && atual.cheia);

/* ---------------------------------------------------------------- o voltar do celular: fecha o que está por cima, volta uma tela ou pergunta antes de sair */
N.desenha = desenha;
N.voltar = () => {
  if (aberto()) return fechaQuadro();
  if (atual && atual.volta && atual.volta() || anterior()) return;
  N.sair();
};
N.sair = () => {
  pergunta('Deseja sair?', D.sinc && D.sinc.falta ? 'Suas respostas estão guardadas neste celular. As últimas vão para o computador assim que houver internet.' : 'Está tudo guardado.', 'Sair', () => sai(fica => {
    document.body.classList.add('cheia'); $('#menu').innerHTML = ''; $('#principal').innerHTML = '<div class="vazio meio"><h1>Até já</h1><p>Toque mais uma vez no voltar do celular para fechar.</p><button type="button" class="bt2" id="fica">Continuar estudando</button></div>';
    $('#fica').onclick = () => { fica(); vai('#/inicio') };
  }), 'Não');
};

/* ---------------------------------------------------------------- faixa: o programa foi fechado */
let tF = 0;
function faixa() {
  const f = $('#faixa'), n = naFila(), mostra = !D.ligado; clearTimeout(tF); if (D.celular) return;
  if (!mostra && n) tF = setTimeout(() => { if (naFila()) poeFaixa(f, naFila()) }, 4000);
  if (mostra) poeFaixa(f, n); else f.hidden = true;
}
function poeFaixa(f, n) { f.innerHTML = `<b>O programa foi fechado.</b> ${n ? `${n === 1 ? '1 registro está guardado' : `${n} registros estão guardados`} aqui no navegador e ${n === 1 ? 'vai' : 'vão'} para a pasta` : 'Pode continuar: o que você responder fica guardado aqui e vai para a pasta'} quando você abrir pelo ícone.`; f.hidden = false }

/* a altura da faixa empurra o alto da questão e o painel, para nenhum botão ficar tapado */
new ResizeObserver(() => document.documentElement.style.setProperty('--fx', $('#faixa').offsetHeight + 'px')).observe($('#faixa'));

/* ---------------------------------------------------------------- começar */
const refaz = () => { A.refaz(); if (!naQuestao() && !aberto()) desenha() };
async function recarrega() { await carrega(); A.banco(); if (!naQuestao()) desenha(); faixa() }
(async () => {
  try { await carrega(faixa) } catch (e) {
    $('#principal').innerHTML = `<div class="vazio meio"><h1>Não consegui abrir as questões</h1><p>Feche esta janela e abra de novo pelo ícone <b>Aprovação TJSP</b>. Suas respostas estão guardadas na pasta do projeto.</p><p class="nota">${esc(e.message)}</p></div>`; return;
  }
  A.banco(); recupera(); if (D.celular) comecaCel(lembra); desenha(); faixa(); canal(refaz, recarrega);
  if (!D.celular) addEventListener('hashchange', desenha); else for (const t of ['nova', 'convite']) addEventListener(t, () => { if (!naQuestao() && !aberto()) desenha() });          // versão nova ou instalação à mão: o Início mostra
  const daRoda = (svg, e) => { const m = A.B.por[svg.dataset.roda], n = naRoda(svg, e, m); if (!n) return ''; const q = m.porN.get(n), k = q ? q.q : m.id + ':' + n, f = A.S.fichas.get(k); return `Questão ${n}: ${f ? `${f.ult.ok ? 'certa' : 'errada'} na última vez` : A.S.pulos.has(k) ? 'pulada' : 'nunca respondida aqui'}` };
  ligaDicas(daRoda);
  document.addEventListener('click', e => {
    const r = e.target.closest('[data-roda]'); if (!r || naQuestao() || aberto()) return;
    if (D.celular) return rotaAtual === 'inicio' && vai('#/caderno/' + r.dataset.roda);          // com o dedo não dá para acertar um traço
    const m = A.B.por[r.dataset.roda], n = naRoda(r, e, m), q = n && m.porN.get(n); if (!q) return; e.preventDefault(); cadernos.abreQuestao(m, q);
  });
  let dia = A.hoje; setInterval(() => { if (A.hoje !== dia && !naQuestao() && !aberto()) { dia = A.hoje; desenha() } }, 30000);       // virou o dia com a janela aberta
  if (!D.celular && 'serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => { });
})();
