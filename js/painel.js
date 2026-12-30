/* painel.js: o painel ao lado da questão, depois de responder. Abas: Comentário, Minha anotação, Dúvida e Histórico.
   O comentário do Claude vem do mapa e nunca é alterado: a versão do dono fica guardada à parte e aparece no lugar. */
import { A } from './estado.js';
import { D, lembra } from './dados.js';
import { N } from './navega.js';
import { $, $$, esc, I, oficial, pinta, dataBR, aviso, pergunta, chave } from './tela.js';
import { difDias, firme, teimosa } from './nucleo.js';

const ABAS = [['com', 'Comentário'], ['nota', 'Minha anotação'], ['duv', 'Dúvida'], ['hist', 'Histórico']];
let q = null, r = null, it = null, aba = 'hist', edita = false, original = false, abertos = new Set();
export const mapaDe = x => (A.B.por[x.m].mapa || {})[x.q];

/* só abre quando ele pede (28/12/2026): questão nova, ou resposta dada agora, começa com o comentário fechado, no computador e no celular.
   No computador fica ao lado e a questão não sai do lugar (estilo.css, "painel ao lado da questão"); em tela estreita cobre tudo */
export const larga = () => matchMedia('(min-width: 1000px)').matches;
let pedido = false;
export const aberto = () => pedido;
export function abre(sim) { pedido = sim }

/* questão nova na tela: volta para a aba de sempre */
export function prepara(questao, resposta, item) {
  if (q !== questao) { aba = questao && (mapaDe(questao) || A.escrito('com', questao.q)) ? 'com' : N.cel ? 'nota' : 'hist'; edita = original = pedido = false; abertos = new Set() }
  q = questao; r = resposta; it = item;
}

/* ---------------------------------------------------------------- o que cada aba mostra */
export function html(entra) {
  const sinal = { com: 0, nota: A.S.notas.has(q.q), duv: A.S.duvidas.has(q.q), hist: 0 };
  const podeEditar = aba === 'com' && !edita && (A.escrito('com', q.q) ? !original : mapaDe(q));
  return `<aside class="painel${entra ? ' entra' : ''}" aria-label="Comentário, anotação, dúvida e histórico"><header><h2>Questão ${q.n_pdf}</h2>${podeEditar ? `<button type="button" class="bt2 p" data-p="edita">${I('lapis')}Editar</button>` : ''}<button type="button" class="ib" data-p="fecha" aria-label="Fechar o painel" title="Fechar o painel">${I('x')}</button></header>
    <div class="abas" role="tablist">${ABAS.map(([k, t]) => `<button type="button" role="tab" aria-selected="${k === aba}" data-p="aba" data-k="${k}">${t}${sinal[k] ? '<i class="pt" title="Tem texto seu"></i>' : ''}</button>`).join('')}</div>
    <div class="pn-c" role="tabpanel" tabindex="-1">${{ com: comentario, nota: anotacao, duv: duvida, hist: historico }[aba]()}</div>${N.cel ? `<footer class="pn-pe"><button type="button" class="bt2" data-p="fecha">Voltar à questão</button><button type="button" class="bt" data-prox>Seguir${I('dir')}</button></footer>` : ''}</aside>`;
}
function redesenha(foco) { const a = $('.painel'); if (!a) return; a.outerHTML = html(); if (foco) { const f = $(foco, $('.painel')); if (f) f.focus({ preventScroll: true }) } }

const temMapa = m => m.qs.filter(x => (m.mapa || {})[x.q]).length, comMapa = () => A.B.mats.filter(temMapa).map(m => esc(m.nome) + (temMapa(m) < m.qs.length ? `, ${temMapa(m)} de ${m.qs.length}` : ', inteira')).join('; ') || 'nenhuma ainda';
const semMapa = () => { const m = A.B.por[q.m]; return temMapa(m) ? 'Esta questão ainda não tem comentário.' : esc(m.nome) + ' ainda não tem comentários.' };
function comentario() {
  const meu = A.escrito('com', q.q), doMapa = original || !meu, txt = doMapa ? doClaude(q, r) : limpa(meu.txt);
  if (edita) return `<div class="ferr" role="toolbar" aria-label="Formato do texto"><button type="button" data-p="negrito" title="Negrito (Ctrl+B)"><b>N</b><span class="so-leitor">Negrito</span></button><button type="button" data-p="verm" title="Pintar de vermelho o trecho escolhido"><mark class="terr">Erro</mark></button><button type="button" data-p="lista" title="Lista">Lista</button></div>
    <div class="com ed" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Seu comentário">${txt || '<p><br></p>'}</div>
    <div class="acoes"><button type="button" class="bt2" data-p="cancela">Cancelar</button><button type="button" class="bt" data-p="guarda">Guardar</button></div>`;
  if (!txt) return `<div class="vazio"><p><b>${semMapa()}</b></p><p>Os comentários chegam matéria por matéria. Já têm: ${comMapa()}.</p></div><div class="acoes esqd"><button type="button" class="bt2" data-p="edita">${I('lapis')}Escrever o meu</button></div>`;
  return `${meu ? `<div class="pn-v"><span>${doMapa ? 'Comentário original' : `Sua versão, de ${dataBR(meu.dia)}`}</span>${mapaDe(q) ? `<button type="button" class="lk" data-p="troca">${doMapa ? 'Ver a minha versão' : 'Ver o original'}</button>` : ''}<button type="button" class="lk" data-p="tira">${mapaDe(q) ? 'Ficar com o original' : 'Apagar'}</button></div>` : ''}<div class="com">${ligaLeis(txt)}</div>`;
}

/* O comentário do mapa, nesta ordem: resumo; o que guardar; cada alternativa, item ou afirmação, com o trecho errado, como ficaria certo, o porquê e a lei.
   "CP 293, § 4º" aparece como "CP, art. 293, § 4º". Na lei, a palavra que decide vai em negrito e [...] diz que o artigo continua. */
export const artigo = a => { const [c, ...d] = a.split(', '), m = /^(.*\S) (\d[\w-]*)$/.exec(c); return [m ? `${m[1]}, art. ${m[2]}` : c, ...d].join(', ') };
const soArt = a => a.startsWith('LC 1111 Anexo') ? a : a.split(', ')[0];
function daLei(l) {
  if (typeof l === 'string') return [['', [esc(l)]]];
  const g = []; for (const x of l) {
    const k = soArt(x.art), [a, z] = x.corte || [], meio = g.length && g[g.length - 1][0] === k, t = (meio && x.art === k ? 'Caput: ' : a && x.art !== k ? esc(x.art.slice(k.length + 2)) + ': ' : '') + (a ? '[...] ' : '') + pinta(esc(x.t), x.chave, 'dec') + (z ? ' [...]' : '');
    meio ? g[g.length - 1][1].push(t) : g.push([k, [t]]);
  }
  return g;
}
/* a conta quebra a linha antes do sinal, nunca no meio: "85 / − 17 = 68", e não "85 − / 17" */
const cola = t => t.replace(/ ([×÷]) /g, '\u00a0$1\u00a0').replace(/([−+=]) (?=[\d(√x-z])/g, '$1\u00a0');
export function doClaude(q, r) {
  const mp = mapaDe(q); if (!mp) return '';
  const arts = x => [].concat(x.art || []).map(artigo).map(esc).join('; ');
  /* artigo citado na alternativa e sem caixa de lei aparece embaixo, só o nome, para também abrir inteiro */
  const lei = x => { if (!x.lei) return x.art ? `<p class="art">${arts(x)}</p>` : ''; const g = daLei(x.lei), visto = new Set(g.map(y => y[0])), resto = typeof x.lei === 'string' ? [] : [].concat(x.art || []).filter(a => !visto.has(soArt(a)));
    return g.map(([k, t]) => `<blockquote>${k ? `<cite>${esc(artigo(k))}</cite>` : x.art ? `<cite>${arts(x)}</cite>` : ''}${t.join('<br>')}</blockquote>`).join('') + (resto.length ? `<p class="art">${resto.map(artigo).map(esc).join('; ')}</p>` : '') };
  /* Português não tem artigo: a prova é o trecho do texto, copiado letra por letra (fazer_mapa.py confere) */
  const noTexto = l => l && l.length ? `<blockquote><cite>No texto</cite>${l.map(t => `“${esc(t)}”`).join('<br>')}</blockquote>` : '';
  const bloco = (nome, x, txt, vf, l) => `<li class="${x.ok ? 'v' : 'f'}"><h3>${esc(nome)}: ${x.ok ? vf[0] : vf[1]}${l && l === q.g ? ' <em>gabarito</em>' : l && r && l === r.alt ? ' <em>sua resposta</em>' : ''}</h3>${txt ? `<p class="ct">${pinta(oficial(txt, q), x.ok ? [] : x.erro, 'terr')}</p>` : ''}${x.certo ? `<p><b>Certo seria:</b> ${esc(x.certo)}${/[.!?]$/.test(x.certo) ? '' : '.'}</p>` : ''}${x.por ? `<p>${tx(x.por)}</p>` : ''}${noTexto(x.trecho)}${lei(x)}${!x.ok && x.tec ? `<p class="tec">Armadilha: ${esc(x.tec)}</p>` : ''}</li>`;
  const conta = mp.base === 'cálculo' && !!mp.passos;          // questão de conta: passo a passo, e só as erradas que saem de um engano conhecido
  const tx = t => esc(conta ? cola(t) : t);
  const semLei = ['gramática', 'texto', 'programa', 'lógica'].includes(mp.base), fem = semLei ? ['certa', 'errada'] : ['verdadeira', 'falsa'], masc = semLei ? ['certo', 'errado'] : ['verdadeiro', 'falso'];
  const lista = mp.afirma ? bloco('A afirmação', mp.afirma, '', fem) : mp.itens ? Object.entries(mp.itens).map(([k, x]) => bloco('Item ' + k, x, x.t, masc)).join('') : Object.entries(mp.alt || {}).filter(([, x]) => !conta || x.por).map(([l, x]) => bloco(q.tipo === 'CE' ? q.alt[l] : 'Alternativa ' + l, x, q.tipo === 'CE' ? '' : q.alt[l], fem, l)).join('');
  return `${mp.por ? `<p class="rsm"><b>${q.tipo === 'CE' ? esc(q.alt[q.g]) : 'Resposta ' + q.g}.</b> ${tx(mp.por)}</p>` : ''}${noTexto(mp.trecho)}${mp.guarde ? `<p class="gua"><b>Para guardar:</b> ${tx(mp.guarde)}</p>` : ''}${mp.passos ? `<h3>Passo a passo</h3><ol class="passos">${mp.passos.map(p => `<li>${tx(p)}</li>`).join('')}</ol>` : ''}${mp.rapido ? `<p><b>Caminho rápido:</b> ${tx(mp.rapido)}</p>` : ''}${lista ? `${conta ? '<h3>De onde saem as erradas</h3>' : ''}<ul>${lista}</ul>` : ''}`;
}
/* ---------------------------------------------------------------- o artigo inteiro, dentro do comentário (pedido de 20/12/2026)
   O nome do artigo ("CP, art. 317") vira botão quando o artigo está em D.leis, que o servidor monta com os artigos citados nos mapas.
   Lê o próprio nome escrito, então vale também na versão que ele editou. Abre logo abaixo, com parágrafos e penas, e marca o trecho citado. */
const acha = t => { const m = /^(.+?), art\. (\d[\w-]*)(?:, (.+))?$/.exec(t.trim()), l = m && D.leis && D.leis[m[1]]; return l && l.arts[m[2]] ? { s: m[1], n: m[2], d: m[3] || '', a: l.arts[m[2]], nome: l.nome } : null };
/* o que a caixa da lei já mostra, sem o nome, sem "Caput:" ou "§ 1º:" e sem os [...]: serve para marcar essas linhas no artigo inteiro */
const citados = bq => { const r = ['']; for (const n of bq.childNodes) n.nodeName === 'BR' ? r.push('') : n.nodeName !== 'CITE' && (r[r.length - 1] += n.textContent); return r.flatMap(s => s.replace(/^[^:[]{1,30}: /, '').split('[...]')).map(s => s.trim()).filter(s => s.length > 3) };
const ROMANO = /^[IVXLCDM]+(-[A-Z])?$/;
const titulo = t => t !== t.toUpperCase() ? t : t.split(' ').map((w, i, l) => ROMANO.test(w) ? w : i === 0 || l[i - 1] === '—' ? w.charAt(0) + w.slice(1).toLowerCase() : w.toLowerCase()).join(' ');
function inteiro(x, n, trechos) {
  const a = x.a, marca = y => !!(x.d && (y.r === x.d || y.r.startsWith(x.d + ', '))) || trechos.some(s => y.t.includes(s)), tit = (a.tit || []).at(-1);
  const linha = y => `${y.rub ? `<p class="li-sub">${esc(y.rub)}</p>` : ''}<p${marca(y) ? ' class="cit"' : ''}>${y.r === 'caput' ? `<b>Art. ${esc(x.n)}.</b> ` : ''}${esc(y.t)}${y.nota ? `${y.t ? ' ' : ''}<small>${esc(y.nota)}</small>` : ''}</p>`;
  return `<div class="lei-int" data-de="${n}" role="region" aria-label="${esc(artigo(x.s + ' ' + x.n))}, inteiro"><p class="li-cab">${a.rub ? `<b>${esc(a.rub)}</b>` : ''}<span>${esc(x.nome)}${tit ? ' · ' + esc(titulo(tit)) : ''}</span></p>${a.d.map(linha).join('')}${(a.antes || []).map(y => `<p class="li-antes">${esc(y.aviso || '')} ${esc(y.t || '')}</p>`).join('')}<button type="button" class="lk" data-p="lei" data-i="${n}">${I('x')}Fechar o artigo</button></div>`;
}
const botaoLei = (t, n, sim) => `<button type="button" class="lei-ab" data-p="lei" data-i="${n}" aria-expanded="${sim}" title="${sim ? 'Fechar o artigo' : 'Ver o artigo inteiro'}">${esc(t)}${I('baixo')}</button>`;
function ligaLeis(h) {
  if (!h || !Object.keys(D.leis || {}).length || !/<cite>|class="art"/.test(h)) return h;     // sem artigos carregados, fica como está
  const doc = new DOMParser().parseFromString(h, 'text/html'); let i = 0;
  for (const c of doc.body.querySelectorAll('cite, p.art')) {
    const partes = c.textContent.split('; '), x = partes.map(acha); if (!x.some(Boolean)) continue;
    const onde = c.closest('blockquote') || c, trechos = onde.tagName === 'BLOCKQUOTE' ? citados(onde) : [];
    let dentro = '', depois = '';
    partes.forEach((t, k) => { if (k) dentro += '; '; if (!x[k]) { dentro += esc(t); return } const n = i++, sim = abertos.has(n); dentro += botaoLei(t, n, sim); if (sim) depois += inteiro(x[k], n, trechos) });
    c.innerHTML = dentro; if (depois) onde.insertAdjacentHTML('afterend', depois);
  }
  return doc.body.innerHTML;
}
/* abre e fecha sem redesenhar o painel, para a rolagem não pular */
function lei(b) {
  const p = $('.painel'), n = Number(b.dataset.i), ab = $(`.lei-ab[data-i="${n}"]`, p), cx = $(`.lei-int[data-de="${n}"]`, p); if (!ab) return;
  if (cx) { cx.remove(); abertos.delete(n); ab.setAttribute('aria-expanded', 'false'); ab.title = 'Ver o artigo inteiro'; if (b !== ab) ab.focus({ preventScroll: true }); return }
  const x = acha(ab.textContent), onde = ab.closest('blockquote') || ab.closest('p.art'); if (!x || !onde) return;
  let ult = onde; while (ult.nextElementSibling && ult.nextElementSibling.classList.contains('lei-int')) ult = ult.nextElementSibling;
  ult.insertAdjacentHTML('afterend', inteiro(x, n, onde.tagName === 'BLOCKQUOTE' ? citados(onde) : []));
  abertos.add(n); ab.setAttribute('aria-expanded', 'true'); ab.title = 'Fechar o artigo'; ult.nextElementSibling.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}

/* itens e afirmação estão no enunciado: depois da resposta, o trecho errado é pintado lá */
export const errosDoEnunciado = q => { const mp = mapaDe(q); return mp ? [mp.afirma, ...Object.values(mp.itens || {})].flatMap(x => x && !x.ok ? x.erro || [] : []) : [] };

/* o trecho que decide também é marcado no texto de leitura, depois da resposta */
export const trechoDoTexto = q => (mapaDe(q) || {}).trecho || [];

const campo = (t, rotulo, dica) => { const x = A.escrito(t, q.q); return `<textarea class="nt" data-txt="${t}" rows="9" maxlength="15000" aria-label="${rotulo}" placeholder="${dica}">${esc(x ? x.txt : '')}</textarea>` };
function anotacao() {
  const x = A.escrito('nota', q.q);
  return `${campo('nota', 'Minha anotação', 'O que ajuda você a lembrar desta questão')}<div class="pn-l"><p class="nota" data-sit>${x ? `Guardada em ${dataBR(x.dia)}.` : 'Só você vê. Volta a aparecer sempre que esta questão voltar.'}</p><button type="button" class="bt2 p" data-p="guardaTxt">Guardar</button></div>`;
}
function duvida() {
  const x = A.escrito('duv', q.q);
  if (x && x.resposta) return `<div class="perg"><h3>Sua dúvida, de ${dataBR(x.dia)}</h3><p>${linhas(x.txt)}</p></div><div class="resp"><h3>Resposta do Claude, de ${dataBR(x.resposta.dia)}</h3><p>${linhas(x.resposta.txt)}</p></div><div class="acoes esqd"><button type="button" class="bt2" data-p="outra">Tenho outra dúvida</button></div>`;
  return `${campo('duv', 'Dúvida para o Claude', 'Escreva como perguntaria a um professor')}<div class="pn-l"><p class="nota" data-sit>${x ? `Guardada em ${dataBR(x.dia)}. A resposta vai aparecer aqui.` : 'Fica guardada com a questão. Na próxima conversa, o Claude lê e a resposta aparece aqui.'}</p><button type="button" class="bt2 p" data-p="guardaTxt">Guardar</button></div>`;
}
const linhas = s => esc(s).replace(/\n/g, '<br>');

export const MODO = { meta: 'meta do dia', livre: 'parte livre', lembrar: 'revisão', erros: 'refazendo erros', teimosas: 'teimosas', avulsa: 'aberta sozinha', mao: 'marcada à mão' };
const PORQUE = { erro: 'Voltou porque está nos erros.', rever: 'Voltou porque estava na hora de rever.', nunca: 'Você nunca tinha respondido esta.', lembrar: 'Voltou porque estava entre as mais perto de esquecer.', teimosa: 'Voltou porque é teimosa.', pulada: 'Voltou porque você tinha pulado.', firme: '', hoje: '' };
export const linhaHist = x => `<li class="${x.ok ? 'ok' : 'no'}"><b>${dataBR(x.dia)}</b>${I(x.ok ? 'ok' : 'x')}<span>${x.ok ? 'Certa' : 'Errada'}${x.chute ? ', no chute' : ''}${x.alt ? `, marcou ${x.alt}` : ''}</span><small>${MODO[x.modo] || 'giro'}</small></li>`;
function historico() {
  const f = A.S.fichas.get(q.q), dias = f ? difDias(f.vence, A.hoje) : 0, tem = A.S.cartoes.has(q.q);
  const as = A.B.por[q.m].ass.deQ.get(q.q) || { todos: [] }, foco = as.foco || as.todos, outros = as.todos.filter(x => !foco.includes(x)), lista = l => [...new Set(l)].map(esc).join('; ');
  return `<dl class="sobre"><div><dt>${A.B.fora.has(q.q) ? 'Por que está guardada' : 'Assuntos'}</dt><dd>${A.B.fora.has(q.q) ? esc(A.B.por[q.m].fora[q.q]) : lista(foco) || 'sem assunto no site'}</dd></div>${outros.length ? `<div><dt>Também aparecem nas alternativas</dt><dd>${lista(outros)}</dd></div>` : ''}
    ${it && PORQUE[it.por] ? `<div><dt>Nesta vez</dt><dd>${PORQUE[it.por]}</dd></div>` : ''}${f ? `<div><dt>Próxima revisão</dt><dd>${dias > 1 ? `em ${dias} dias, ${dataBR(f.vence)}` : dias === 1 ? 'amanhã' : 'já pode rever'}${teimosa(f) ? '. <b>Teimosa:</b> você errou em 3 dias diferentes' : firme(f) ? '. Esta já está firme' : ''}</dd></div>` : ''}<div><dt>Código</dt><dd>${esc(q.q)}</dd></div></dl>
    ${f ? `<h3>${f.vezes === 1 ? 'Primeira vez que você responde' : `Você respondeu ${f.vezes} vezes`}</h3><ul class="vezes">${f.hist.slice().reverse().map(linhaHist).join('')}</ul>` : ''}
    ${chave('data-p="cartao"', 'Quero cartão desta', 'Entra na lista de Cartões, em Revisão.', tem)}`;
}

/* ---------------------------------------------------------------- guardar o que ele escreveu */
/* só passam as marcas de texto do próprio comentário; qualquer outra coisa colada vira texto simples */
const PASSA = { P: ['ct', 'art', 'rsm', 'gua', 'tec'], BR: [], B: [], STRONG: [], I: [], EM: [], U: [], SUP: [], SUB: [], UL: [], OL: ['passos'], LI: ['v', 'f'], H3: [], BLOCKQUOTE: [], CITE: [], MARK: ['terr', 'dec'] };
export function limpa(h) {
  const d = new DOMParser().parseFromString(h, 'text/html');
  const anda = n => {
    for (const x of [...n.childNodes]) {
      if (x.nodeType === 3) continue;
      if (x.nodeType !== 1 || /^(SCRIPT|STYLE|TEMPLATE|IFRAME|OBJECT|SVG)$/i.test(x.tagName)) { x.remove(); continue }
      anda(x);
      if (x.tagName === 'IMG' && /^\/api\/img\/[a-z0-9]+\/[\w-]+\.png$/.test(x.getAttribute('src') || '')) { const w = parseInt(x.style.width); for (const a of [...x.attributes]) if (a.name !== 'src') x.removeAttribute(a.name); x.alt = 'Imagem da questão'; if (w) x.style.width = w + 'px'; continue }
      if (x.tagName === 'DIV') { const p = d.createElement('p'); p.append(...x.childNodes); x.replaceWith(p); continue }
      const c = PASSA[x.tagName]; if (!c) { x.replaceWith(...x.childNodes); continue }
      const cls = c.find(k => x.classList.contains(k)); for (const a of [...x.attributes]) x.removeAttribute(a.name); if (cls) x.className = cls;
    }
  };
  anda(d.body); return d.body.innerHTML.trim();
}
/* enquanto ele escreve, o texto fica também no navegador: se a janela fechar ou faltar luz, é guardado na próxima vez que abrir */
document.addEventListener('input', e => {
  const c = q && e.target.closest && e.target.closest('.painel [data-txt],.painel .ed');
  if (c) lembra.poe('rascunho', { t: c.dataset.txt || 'com', q: q.q, txt: c.dataset.txt ? c.value.trim() : limpa(c.innerHTML) });
});
export function recupera() {
  const x = lembra.le('rascunho'), y = x && A.B.acha(x.q); if (!x) return;
  lembra.poe('rascunho', null); if (y && A.escreve(x.t, y, x.txt)) aviso(`Recuperei o que você estava escrevendo na questão ${y.n_pdf} de ${A.B.por[y.m].nome}.`);
}
/* guarda o que estiver escrito e ainda não guardado. Chamado ao trocar de aba, de questão ou fechar */
export function guarda(avisar) {
  if (!q) return false; lembra.poe('rascunho', null);
  const t = $('.painel [data-txt]'), e = $('.painel .ed'); let mudou = false;
  if (t) mudou = A.escreve(t.dataset.txt, q, t.value.trim());
  else if (e && edita) { const h = limpa(e.innerHTML); mudou = h.replace(/<[^>]+>|\s/g, '') || /<img/.test(h) ? h !== doClaudeLimpo() && A.escreve('com', q, h) : false }
  if (mudou && avisar) aviso('Guardado.'); return mudou;
}
const doClaudeLimpo = () => A.escrito('com', q.q) ? '' : limpa(doClaude(q, r));

const acoes = {
  fecha() { guarda(true); edita = false; abre(false) },
  aba(b) { guarda(true); edita = false; aba = b.dataset.k; redesenha(aba === 'com' || aba === 'hist' ? `[data-k="${aba}"]` : '[data-txt]') },
  edita() { edita = true; original = false; abertos = new Set(); redesenha('.ed') },
  cancela() { edita = false; lembra.poe('rascunho', null); redesenha('[data-k="com"]') },
  guarda() { guarda(); edita = false; original = false; redesenha('[data-k="com"]'); aviso('Comentário guardado. O original continua aqui, é só pedir.') },
  guardaTxt() { const m = guarda(); redesenha('[data-txt]'); aviso(m ? 'Guardado.' : 'Nada mudou desde a última vez.') },
  troca() { original = !original; abertos = new Set(); redesenha('[data-p="troca"]') },
  lei,
  tira() { pergunta(mapaDe(q) ? 'Ficar com o original' : 'Apagar o comentário', 'A sua versão sai da tela. Ela continua na cópia de segurança.', mapaDe(q) ? 'Ficar com o original' : 'Apagar', () => { A.escreve('com', q, ''); original = false; redesenha('[data-k="com"]') }) },
  outra() { A.escreve('duv', q, ''); redesenha('[data-txt]') },
  cartao() { A.querCartao(q, !A.S.cartoes.has(q.q)); redesenha('[data-p="cartao"]') },
  negrito() { document.execCommand('bold') },
  lista() { document.execCommand('insertUnorderedList') },
  verm() {
    const s = getSelection(); if (!s.rangeCount || s.isCollapsed || !$('.ed').contains(s.anchorNode)) return aviso('Escolha antes o trecho, arrastando o mouse por cima dele.');
    const a = s.getRangeAt(0), pai = (a.commonAncestorContainer.nodeType === 1 ? a.commonAncestorContainer : a.commonAncestorContainer.parentElement).closest('mark');
    if (pai) return pai.replaceWith(...pai.childNodes); const m = document.createElement('mark'); m.className = 'terr'; m.append(a.extractContents()); $$('mark', m).forEach(x => x.replaceWith(...x.childNodes)); a.insertNode(m);
  }
};
/* devolve true quando a questão inteira precisa ser redesenhada (fechou o painel) */
export function clique(e) { const b = e.target.closest('[data-p]'); if (!b) return false; acoes[b.dataset.p](b); return b.dataset.p === 'fecha' }
/* apertar um botão do formato não pode tirar a seleção do texto */
document.addEventListener('mousedown', e => { if (e.target.closest && e.target.closest('.ferr')) e.preventDefault() });
