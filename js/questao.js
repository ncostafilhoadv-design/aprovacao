/* questao.js: a tela de responder. Cuida de um bloco de questões, do começo ao resultado.
   Bloco: {id,nome,modo,itens:[{m,q,n,v,f,av,por}],i,r:{i:{ev,alt,ok,seg}},sel,ris,t,total,marca,pausa,avulsa,fim,
           pulou:[códigos que saíram do bloco], pu:[em branco já anotadas como puladas]}
   O bloco fica lembrado no navegador; cada resposta já está gravada em arquivo na hora em que é dada. */
import { A, daTela, filtroDe } from './estado.js';
import { N, vai, anterior } from './navega.js';
import { lembra } from './dados.js';
import { $, $$, esc, nf, pl, mmss, I, oficial, pinta, quadro, fechaQuadro, aberto, aviso, zoom, rosca, legenda, opcoes, ligaOpcoes, chave, pergunta, enumera } from './tela.js';
import { pct, textoPuro, perguntaDe, textoDe, placar, substituta, feitaNaVolta, foraDoTempo } from './nucleo.js';
import { dura, total } from './relatorio.js';
import { foco, emFoco, saiuAgora, botaoFoco } from './foco.js';
import { marcador, abaCaderno } from './meus.js';
import { mapaDe, errosDoEnunciado, trechoDoTexto, prepara, html as htmlPainel, guarda as guardaPainel, aberto as painelAberto, abre as abrePainel, clique as cliquePainel, larga } from './painel.js';

let b = null, avulso = null, ultimo = 0, guardou = 0, desfazer = [];
const recolhidos = new Set(), abertos = new Set(), rolou = new Map(), LIMITE = 1200;      // segundos por questão: mais que isso é computador esquecido aberto

/* ---------------------------------------------------------------- começar, lembrar, continuar */
export function comeca(nome, itens, { modo = 'livre', i = 0, soVer = false, config = null, parte = '' } = {}) {
  if (!itens.length) return aviso('Não há questões com essa escolha.');
  const x = { id: Date.now(), nome, modo, itens, i, r: {}, sel: {}, ris: {}, t: {}, total: 0, marca: null, pausa: daTela('cronoSozinho') !== 'sim', avulsa: soVer, config, parte, fim: false, pulou: [], pu: [] };
  if (soVer) avulso = x; else { lembra.poe('bloco', x); avulso = null }
  desfazer = []; vai(soVer ? '#/avulsa' : '#/questao');
}
export function emAndamento() {
  const x = emDia(lembra.le('bloco')); if (!x || x.fim || !x.itens || !x.itens.length) return null;
  const n = Object.keys(x.r).length; return n < x.itens.length ? { nome: x.nome, modo: x.modo, feitas: n, total: x.itens.length } : null;
}
export const encerra = () => lembra.poe('bloco', null);
const guarda = () => { if (b && !b.avulsa) lembra.poe('bloco', b) };

/* ---------------------------------------------------------------- tela */
export const pagina = {
  cheia: true,
  html(_, rota) { b = rota === 'avulsa' ? avulso : emDia(lembra.le('bloco')); if (b && !b.itens.length) b = null; if (b) { b.pulou = b.pulou || []; b.pu = b.pu || [] } return b ? '<div id="qq"></div>' : '' },
  liga() { if (!b) { N.cel ? setTimeout(() => vai('#/inicio')) : location.replace('#/inicio'); return } ultimo = performance.now(); acesa(true); pinta1(); if (!b.avulsa && daTela('foco') === 'sim') foco(true, true) },
  /* o voltar do celular: fecha o painel; no meio de um bloco, pergunta antes. Falso: pode voltar uma tela */
  volta() {
    if (!b) return false; if (!b.fim && b.r[b.i] && painelAberto() && !larga()) { acoes.painel(); return true }
    if (b.fim || b.avulsa) return false; const n = Object.keys(b.r).length;
    pergunta('Parar por aqui?', `${n ? `Você respondeu ${n} de ${b.itens.length}, e está tudo guardado.` : 'Você ainda não respondeu nenhuma deste bloco.'} Para seguir de onde parou, toque em <b>Continuar</b>, no Início.`, 'Sair das questões', anterior, 'Continuar respondendo'); return true;
  },
  sai() { acesa(false); guardaPainel(); prepara(null); guarda(); b = null; foco(false, true) }
};
const item = () => b.itens[b.i], questao = it => A.B.acha(it.q);
const p2 = n => String(n).padStart(2, '0');

/* a matéria ao lado do número, com a sigla quando ela diz algo a mais: "CPC Processo Civil", mas só "Informática" */
const materia = m => (m.sigla && !m.nome.toLowerCase().includes(m.sigla.toLowerCase().slice(0, 7)) ? `<b>${esc(m.sigla)}</b> ` : '') + esc(m.nome);
function pinta1(abriu) {
  const c = $('#qq'); if (!c || !b) return; guardaPainel();      // o que ele estava escrevendo no painel não se perde
  { const t = $('.ap-t'); if (t) rolou.set(t.dataset.de, t.scrollTop) }          // marcar uma alternativa não pode voltar o texto para o começo
  if (b.fim) { prepara(null); return resultado(c) }
  const it = item(), q = questao(it), m = A.B.por[it.m], r = b.r[b.i], N = b.itens.length;
  const alto = `<header class="q-alto"><button type="button" class="ib" data-a="sair" aria-label="Sair das questões" title="Sair (Esc)">${I('esq')}</button><strong>${esc(m.nome)}</strong><span class="conta">${N > 1 ? `<b>${p2(b.i + 1)}</b> de ${N}` : ''}</span>${marcador(q)}<button type="button" class="ib" data-a="opcoes" aria-label="Opções da questão" title="Opções da questão">${I('mais')}</button>${N.cel ? `<button type="button" class="ib" data-a="cheia" aria-label="Tela cheia" title="Tela cheia">${I('cheia')}</button>` : botaoFoco()}</header>`;
  prepara(q || null, r, it); const lado = q && r && painelAberto();
  if (!q) { c.innerHTML = alto + `<article class="qs"><p class="vazio">Esta questão não está mais no banco. Passe para a próxima.</p>${barraQ()}</article>`; return }
  c.innerHTML = alto + `<article class="qs letra-${esc(daTela('letra'))}">
    <div class="q-id"><span class="qnum" title="Número no caderno">${it.n}</span><div class="q-mat"><p class="mat">${materia(m)}${b.modo === 'meta' && b.i && b.itens[b.i - 1].m !== it.m ? ' <i>nova matéria</i>' : ''}${A.B.fora.has(q.q) ? ' <i>não cai no edital</i>' : ''}</p><dl class="meta"><div><dt>Ano:</dt><dd>${esc(q.ano)}</dd></div><div><dt>Banca:</dt><dd>${esc(q.banca)}</dd></div><div><dt>Órgão:</dt><dd>${esc(q.orgao)}</dd></div><div><dt>${q.varias_provas ? 'Provas' : 'Prova'}:</dt><dd>${esc(q.prova || 'o site não diz')}</dd></div></dl></div></div>
    ${enunciado(q, r) + alternativas(q, r) + (r ? depois(q, r) : '') + barraQ(lado)}
  </article>` + (lado ? htmlPainel(abriu) : '');
  const t = $('.ap-t'); if (t) t.scrollTop = rolou.get(t.dataset.de) || 0;
}

/* o texto que está em outra questão do caderno: fica a um clique, numa caixa com rolagem própria, para ler com as alternativas à vista */
/* respiro entre os parágrafos: no texto, no enunciado curto e na pergunta. Linha em branco do site vira um respiro maior. Entra por último, depois de pintar os trechos */
const respira = h => h.replace(/(?:<br>\s*)+/g, m => `<br><i class="pg${m.indexOf('<br>', 4) > 0 ? ' g' : ''}"></i>`);
function apoio(d, marca = h => h) {
  const ver = abertos.has(d.q);
  return `<div class="ap"><button type="button" class="rec" data-ap="${esc(d.q)}" aria-expanded="${ver}">${I('baixo')}${ver ? 'Recolher' : 'Mostrar'} o texto da questão ${d.n_pdf}</button>${ver ? `<div class="ap-t" data-de="${esc(d.q)}" tabindex="0" role="region" aria-label="Texto da questão ${d.n_pdf}">${respira(marca(oficial(d.en.slice(0, d.apoio), d)))}</div>` : ''}</div>`;
}
function enunciado(q, r) {
  const er = r ? errosDoEnunciado(q) : [], tr = r ? trechoDoTexto(q) : [], prova = h => tr.length ? pinta(h, tr, 'prova') : h, of = h => er.length ? pinta(prova(h), er, 'terr') : prova(h);
  const dona = textoDe(q, A.B), topo = dona ? apoio(dona, prova) : ''; let texto = q.en, comando = '';
  if (q.apoio) { texto = q.en.slice(0, q.apoio); comando = q.en.slice(q.apoio).replace(/^(<br>)+/, '') }
  else {
    const p = q.en.split('<br>'); let k = p.length - 1; while (k > 0 && !p[k].trim()) k--;
    const fim = p.slice(k).join('<br>'); if (k > 0 && textoPuro(fim).length <= 320) { texto = p.slice(0, k).join('<br>'); comando = fim }          // último parágrafo comprido não é comando: é o próprio texto
  }
  if (textoPuro(q.en).length < (comando ? 700 : 1000)) return `<div class="en">${topo}${respira(of(oficial(q.en, q)))}</div>`;
  const ch = texto.slice(0, 240), fechado = recolhidos.has(ch);
  return `<div class="en">${topo}<button type="button" class="rec" data-rec="${esc(ch)}" aria-expanded="${!fechado}">${I('baixo')}${fechado ? 'Mostrar o texto' : 'Recolher o texto'}</button><div class="longo${fechado ? ' fechado' : ''}${comando ? '' : ' so'}"><div>${respira(of(oficial(texto, q)))}</div></div>${comando ? `<div class="comando${/<b>|<br>/.test(comando) ? ' leve' : ''}">${respira(of(oficial(comando, q)))}</div>` : ''}</div>`;
}

function alternativas(q, r) {
  const sel = b.sel[b.i], ris = b.ris[b.i] || [], mp = mapaDe(q), tab = sel || Object.keys(q.alt)[0];
  return `<div class="alts${r ? ' fim' : ''}" role="radiogroup" aria-label="Alternativas">` + Object.entries(q.alt).map(([l, t]) => {
    const x = r && mp && mp.alt && mp.alt[l], est = r ? (l === q.g ? 'certa' : l === r.alt ? 'errada' : '') : l === sel ? 'sel' : '';
    let h = oficial(t, q); if (x && x.ok === false) h = pinta(h, x.erro, 'terr');
    const motivo = x && x.ok === false && daTela('motivo') === 'sim' && (x.por || x.certo) ? `<small class="mot">${esc(x.por || x.certo)}</small>` : '';
    return `<div class="lin"><button type="button" class="tes" data-ris="${l}" aria-label="Riscar a alternativa ${l}" aria-pressed="${ris.includes(l)}" title="Riscar (Shift+${l})"${r ? ' disabled' : ''}>${I('tesoura')}</button><div class="alt ${est}${ris.includes(l) ? ' risc' : ''}" role="radio" tabindex="${!r && l === tab ? 0 : -1}" aria-checked="${r ? l === r.alt : l === sel}"${r ? ' aria-disabled="true"' : ''} data-l="${l}"><span class="let">${l}</span><div class="tx">${h}${motivo}</div>${est === 'certa' ? `<span class="sinal">${I('ok')}${l === r.alt ? 'Sua resposta, certa' : 'Resposta certa'}</span>` : est === 'errada' ? `<span class="sinal">${I('x')}Sua resposta</span>` : ''}</div></div>`;
  }).join('') + '</div>';
}

/* embaixo das alternativas fica só o resultado; comentário, anotação, dúvida e histórico vão no painel ao lado */
function depois(q, r) {
  return `<section class="res ${r.ok ? 'ok' : 'no'}" aria-live="polite"><p class="veredito">${I(r.ok ? 'ok' : 'x')}${r.ok ? 'Você acertou' : `Você errou. A certa é a ${q.g}`}</p>
    <div class="res-a">${N.cel ? `<button type="button" class="bt2 ver" data-a="painel">${I('fala')}${mapaDe(q) || A.escrito('com', q.q) ? 'Ver o comentário' : 'Anotar ou deixar uma dúvida'}</button>` : ''}${r.ok ? `<button type="button" class="lk" data-a="chute" aria-pressed="${!!r.chute}">${r.chute ? 'Marcada como chute' : 'Acertei no chute'}</button>` : ''}<button type="button" class="lk" data-a="anula">Desfazer a resposta</button></div></section>`;
}

/* os botões ficam dentro do cartão, logo abaixo das alternativas ou do resultado. Questão mais alta que a janela: ficam grudados embaixo até o fim aparecer */
function barraQ(lado) {
  const r = b.r[b.i], N = b.itens.length, ult = b.i === N - 1, falta = N - Object.keys(b.r).length;
  const meio = r ? `<button type="button" class="bt" data-a="prox">${falta === 0 ? (N > 1 ? 'Ver o resultado' : 'Concluir') : 'Próxima'}${falta ? I('dir') : ''}</button>` : `<button type="button" class="bt" data-a="resp"${b.sel[b.i] ? '' : ' disabled'}>Responder</button>`;
  return `<footer class="q-pe"><button type="button" class="nv" data-a="ant" aria-label="Anterior" title="Anterior"${b.i ? '' : ' disabled'}>${I('esq')}<span>Anterior</span></button>${N > 1 ? `<button type="button" class="nv" data-a="ir" aria-label="Ir para questão" title="Ir para questão">${I('grade')}<span>Ir para questão</span></button>` : ''}${crono()}<span class="vao"></span>${r && questao(item()) ? `<button type="button" class="nv${lado ? ' on' : ''}" data-a="painel" aria-label="Comentário" title="Comentário, anotação, dúvida e histórico" aria-expanded="${!!lado}">${I('fala')}<span>Comentário</span></button>` : ''}${!r && !b.avulsa ? '<button type="button" class="nv" data-a="pula" title="Não vou fazer esta: não conta na meta, e vem outra no lugar (P)"><span>Pular</span></button>' : ''}${!ult && (r ? !falta : b.avulsa) ? `<button type="button" class="nv" data-a="seg"><span>Próxima</span>${I('dir')}</button>` : ''}${meio}</footer>`;
}

/* ---------------------------------------------------------------- o que cada ação faz */
/* no computador, abrir ou fechar o comentário não tira o Enter do lugar: ele continua levando à próxima */
const foca = sel => { const f = larga() && $('[data-a="prox"]') || $(sel); if (f) f.focus({ preventScroll: true }) };
const acoes = {
  sair() { if (N.cel) return N.voltar(); const h = location.hash; history.back(); setTimeout(() => { if (location.hash === h) location.hash = '#/inicio' }, 300) },
  cheia() { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => { }) },
  ant() { if (b.i) { b.i--; muda() } },
  ir() { folha() },
  caderno() { const q = questao(item()); if (q && !A.B.fora.has(q.q)) abaCaderno(q, remarca) },
  resp() { responde() },
  prox() { avanca() },
  pula() { pula() },
  seg() { if (b.i < b.itens.length - 1) { b.i++; muda() } },
  chute() {
    const r = b.r[b.i]; if (r.chute) { A.desfaz(r.chute); r.chute = null } else r.chute = A.grava('chute', { de: r.ev }).id;
    guarda(); pinta1();
  },
  anula() {
    const r = b.r[b.i]; if (!r) return; A.desfaz(r.ev); delete b.r[b.i]; b.sel[b.i] = r.alt; guarda(); pinta1(); aviso('Resposta desfeita. Ela não conta mais.');
  },
  pausa() { b.pausa = !b.pausa; ultimo = performance.now(); guarda(); pinta1() },
  marca() { b.marca = { t: b.total, n: Object.keys(b.r).length }; guarda(); aviso('Momento marcado. O tempo continua contando.'); pinta1() },
  painel() { const ia = !painelAberto(); abrePainel(ia); pinta1(ia); foca(ia ? '.painel [aria-selected="true"]' : '[data-a="painel"]') },
  opcoes() {
    const q = questao(item()), comMapa = q && Object.keys(A.B.por[q.m].mapa).length;
    quadro('Opções da questão', `${q ? chave('data-ch="cartao"', 'Quero cartão desta', 'Entra na lista de Cartões, em Revisão.', A.S.cartoes.has(q.q)) : ''}<div class="op-l"><b>Tamanho da letra</b>${opcoes('letra', 'Tamanho da letra', LETRAS, daTela('letra'))}</div>${chave('data-ch="crono"', 'Mostrar o cronômetro', 'Fica no canto, apagado.', daTela('crono') === 'sim')}${comMapa ? chave('data-ch="motivo"', 'Motivo do erro em uma linha', 'Aparece na alternativa, depois de responder.', daTela('motivo') === 'sim') : ''}<p class="nota">${N.cel ? 'Para riscar uma alternativa, deslize o dedo sobre ela para o lado. Deslize de novo para desfazer.' : 'Teclado: A a E marca, Shift com a letra risca, Enter responde, P pula, T mostra ou recolhe o texto, Z desfaz, S põe em um caderno seu, F liga e desliga o modo foco e as setas mudam de questão.'}</p>`, c => {
      ligaOpcoes(c, (_, v) => { A.ajusta('tela.letra', v); $$('[data-op]', c).forEach(o => o.setAttribute('aria-checked', o.dataset.op === v)); pinta1() });
      c.addEventListener('click', e => { const k = e.target.closest('[data-ch]'); if (!k) return; const on = k.getAttribute('aria-checked') !== 'true', n = k.dataset.ch; k.setAttribute('aria-checked', on); n === 'cartao' ? A.querCartao(q, on) : A.ajusta('tela.' + n, on ? 'sim' : 'nao'); pinta1() });
    }, 'peq');
  },
  fim() { b.fim = true; guarda(); pinta1(); scrollTo(0, 0) }
};
const remarca = () => { const x = $('.marcador'); if (x && b && !b.fim) x.outerHTML = marcador(questao(item())) };          // só o marcador: o resto da tela fica como está
export const LETRAS = [['normal', 'Normal'], ['grande', 'Grande'], ['maior', 'Maior']];
function muda() { guarda(); pinta1(); scrollTo(0, 0); $('#principal').focus({ preventScroll: true }) }

function escolhe(l) {
  if (b.r[b.i] || !questao(item()).alt[l]) return;
  const antes = b.sel[b.i]; if (antes === l) return;
  const i = b.i, ris = b.ris[i] || [], tinha = ris.includes(l); desfazer.push(() => { b.i = i; antes ? b.sel[i] = antes : delete b.sel[i]; if (tinha) b.ris[i] = [...(b.ris[i] || []), l] });
  b.sel[i] = l; b.ris[i] = ris.filter(x => x !== l); guarda(); pinta1(); $(`.alt[data-l="${l}"]`).focus({ preventScroll: true });
}
function risca(l) {
  if (b.r[b.i] || !questao(item()).alt[l]) return;
  const i = b.i, ris = b.ris[i] || [], sel = b.sel[i], tem = ris.includes(l);
  desfazer.push(() => { b.i = i; b.ris[i] = ris; sel ? b.sel[i] = sel : delete b.sel[i] });
  b.ris[i] = tem ? ris.filter(x => x !== l) : [...ris, l]; if (!tem && sel === l) delete b.sel[i]; guarda(); pinta1();
}
function volta1() { const f = desfazer.pop(); if (!f) return; f(); guarda(); pinta1() }

function responde() {
  const it = item(), q = questao(it), alt = b.sel[b.i]; if (!alt || b.r[b.i]) return;
  if (!q.alt[q.g]) { aviso('Esta questão veio sem gabarito no PDF. Não dá para conferir a resposta.'); return }
  const ok = alt === q.g, seg = Math.round(b.t[b.i] || 0), x = { m: it.m, q: it.q, n: it.n, v: it.v || 1, alt, ok, modo: b.modo, b: b.id };
  if (seg) x.seg = seg; if (it.f) x.f = it.f;
  if (!b.avulsa) { ficaram(b.i); if (it.av && !passou(it)) x.av = 1; else if (it.av || it.pulada) x.g = 1 }        // respondida voltando: é do giro, só não anda o ponto
  b.r[b.i] = { ev: A.grava('r', x).id, alt, ok, seg }; b.agora = b.i; desfazer = []; abrePainel(false); guarda(); pinta1();          // o comentário só abre quando ele pede
  $('[data-a="prox"]').focus({ preventScroll: true });
  const s = $('.res'); if (s) s.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}
const proximaEmBranco = de => { const N = b.itens.length; for (let k = 1; k <= N; k++) { const j = (de + k) % N; if (!b.r[j]) return j } return -1 };
/* acabou de responder: vai para a próxima em branco (as que ele deixou para trás voltam no fim). Só revendo: segue a ordem */
function avanca() {
  if (!b.avulsa) emDia(b); const N = b.itens.length, j = proximaEmBranco(b.i);
  if (N === 1) return b.avulsa ? acoes.sair() : acoes.fim();
  if (b.avulsa) return b.i < N - 1 ? (b.i++, muda()) : acoes.fim();
  if (j < 0) return acoes.fim();
  if (j === b.i) return aviso('Esta é a única que ficou em branco.');
  if (b.agora === b.i || b.i === N - 1) { const voltou = j < b.i; b.i = j; muda(); return voltou && aviso('Agora, as que ficaram em branco.') }
  b.i++; muda();
}

/* ---------------------------------------------------------------- pular */
const mesmo = (x, it) => x.av && it.av && x.m === it.m && (x.f || '') === (it.f || '');          // do mesmo caderno em ordem
/* o ponto do caderno nunca volta: se já está nesta questão ou depois dela, responder não anda nada */
const passou = it => { const p = A.S.pos.get(it.m + '|' + (it.f || '')), v = it.v || 1; return !!p && (p.v > v || p.v === v && p.n >= it.n) };
const anotaPulo = (x, av) => A.grava('pulo', { m: x.m, q: x.q, n: x.n, v: x.v || 1, modo: b.modo, ...(x.f ? { f: x.f } : {}), ...(av ? { av: 1 } : {}) });
/* em branco que ficaram para trás quando ele respondeu ou pulou uma adiante: entram na lista de puladas, para não sumirem se o bloco parar aqui */
function ficaram(i) {
  const it = b.itens[i]; if (!it.av || b.avulsa) return [];
  return b.itens.filter((x, j) => j < i && mesmo(x, it) && !b.r[j] && !b.pu.includes(x.q)).map(x => { b.pu.push(x.q); return anotaPulo(x) });
}
/* tira e põe questões no meio do bloco, levando junto o que já foi feito em cada uma */
const PORI = ['r', 'sel', 'ris', 't'];
function mexe(fn, x = b) {
  const l = x.itens.map((it, j) => [it, ...PORI.map(k => x[k][j])]); fn(l); x.itens = l.map(y => y[0]);
  PORI.forEach((k, c) => { x[k] = {}; l.forEach((y, j) => { if (y[c + 1] !== undefined) x[k][j] = y[c + 1] }) }); x.agora = null;
}
/* O bloco do caderno em ordem ficou aberto e ele fez algumas por fora, na revisão ou no outro aparelho: elas saem daqui, para não repetir.
   Também saem, de qualquer bloco, as que deixaram os cadernos por não caírem no edital.
   Na meta, entra a seguinte no lugar só enquanto a cota da matéria ainda pedir. */
function emDia(x) {
  if (!x || x.fim || x.avulsa || !x.itens) return x;
  const repete = ([it, r]) => !r && (A.B.fora.has(it.q) || it.av && !it.f && A.B.por[it.m] && feitaNaVolta(A.S, A.B.por[it.m], it.n, it.v || 1)); if (!x.itens.some((it, j) => repete([it, x.r[j]]))) return x;
  const aqui = x.itens[x.i], era = x.agora === x.i, P = x.modo === 'meta' ? placar(A.S, A.B, A.hoje).por : null, d = x.i;
  mexe(l => {
    for (let j = 0; j < l.length; j++) if (repete(l[j])) {
      const it = l[j][0], c = P && P[it.m][x.parte], faltam = l.filter(y => !y[1] && y[0].m === it.m).length - 1, nova = c && it.av && !it.f && faltam < c.t - c.f ? substituta(A.B.por[it.m], l.map(y => y[0]), it, x.pulou || [], {}, A.S) : null;
      if (nova) { let p = j; l.forEach(([y], k) => { if (mesmo(y, it)) p = k + 1 }); l.splice(p, 0, [nova]) } l.splice(j--, 1);
    }
  }, x);
  const i = x.itens.indexOf(aqui), vaga = x.itens.findIndex((_, j) => j >= Math.min(d, x.itens.length - 1) && !x.r[j]); x.i = i >= 0 ? i : vaga >= 0 ? vaga : Math.max(0, x.itens.findIndex((_, j) => !x.r[j])); if (era && i >= 0) x.agora = x.i;
  if (x !== b) lembra.poe('bloco', x); return x;
}
/* Pular = não vou fazer esta. Ela sai do bloco sem contar na meta, o caderno passa por ela e a seguinte entra no fim, para fechar a quantidade */
function pula() {
  const i = b.i, it = item(), bloco = b.id; if (b.avulsa || b.r[i]) return;
  const nova = it.av ? substituta(A.B.por[it.m], b.itens, it, b.pulou, it.f && b.config ? filtroDe(b.config.s, it.m) : {}, A.S) : null, tras = ficaram(i), evs = [...tras, anotaPulo(it, it.av && !passou(it))];
  mexe(l => { l.splice(i, 1); if (!nova) return; let p = i; l.forEach(([x], j) => { if (mesmo(x, it)) p = j + 1 }); l.splice(p, 0, [nova]) }); b.pulou.push(it.q);
  let feito = false; const volta = () => {
    if (feito) return; feito = true; evs.forEach(e => A.desfaz(e.id)); if (!b || b.id !== bloco) return;
    mexe(l => { const j = nova ? l.findIndex(([x, r]) => !r && x.q === nova.q && x.v === nova.v) : -1; if (j >= 0) l.splice(j, 1); l.splice(Math.min(i, l.length), 0, [it]) });
    b.pulou = b.pulou.filter(q => q !== it.q); b.pu = b.pu.filter(q => !tras.some(e => e.q === q)); b.fim = false; b.i = Math.min(i, b.itens.length - 1); desfazer = [];
  };
  const onde = { lembrar: 'Hoje ela não volta na revisão.', erros: 'Ela continua nos seus erros.', teimosas: 'Ela continua nas teimosas.' }[b.modo];
  const diz = () => aviso(`Pulou a ${it.n}. ${onde || (nova ? `A ${nova.n} entra no lugar${nova.v > (it.v || 1) && nova.n < it.n ? `, já na ${nova.v}ª volta` : ''}, e a ${it.n} fica em Livre, Puladas.` : 'Ela fica em Livre, Puladas.')}`, 'Desfazer', () => { volta(); b && b.id === bloco ? muda() : A.desenha() });
  if (!b.itens.length) { guarda(); acoes.sair(); return diz() }
  desfazer = [volta]; if (b.i >= b.itens.length || b.r[b.i]) b.i = proximaEmBranco(b.i - 1);
  if (b.i < 0) { b.i = 0; acoes.fim() } else muda(); diz();
}

function folha() {
  const grupos = []; b.itens.forEach((it, i) => { const g = grupos[grupos.length - 1]; g && g.m === it.m ? g.l.push([it, i]) : grupos.push({ m: it.m, l: [[it, i]] }) });
  const cel = ([it, i]) => { const r = b.r[i], e = r ? (r.ok ? 'ok' : 'no') : b.sel[i] ? 'se' : ''; return `<button type="button" class="cel ${e}${i === b.i ? ' at' : ''}" data-i="${i}" aria-label="Questão ${it.n}${r ? (r.ok ? ', certa' : ', errada') : ', em branco'}"${i === b.i ? ' autofocus' : ''}>${it.n}${r ? I(r.ok ? 'ok' : 'x') : ''}</button>` };
  const N = b.itens.length, f = Object.keys(b.r).length;
  quadro('Ir para questão', grupos.map(g => `<h3>${esc(A.B.por[g.m].nome)}</h3><div class="cels">${g.l.map(cel).join('')}</div>`).join('') + `<p class="nota">${pl(f, 'respondida', 'respondidas')} de ${N}${b.pulou.length ? `, e ${pl(b.pulou.length, 'pulada', 'puladas')}` : ''}. O número é o do caderno.</p>${f && f < N && !b.avulsa ? '<div class="acoes"><button type="button" class="bt2" data-enc>Encerrar o bloco aqui</button></div>' : ''}`, c => c.addEventListener('click', e => {
    const x = e.target.closest('[data-i]'); if (x) fechaQuadro(() => { b.i = Number(x.dataset.i); muda() }); else if (e.target.closest('[data-enc]')) fechaQuadro(acoes.fim);
  }), 'media');
}

/* ---------------------------------------------------------------- resultado do bloco */
function resultado(c) {
  const R = Object.entries(b.r).map(([i, r]) => ({ ...r, i: Number(i), it: b.itens[i] })), certas = R.filter(r => r.ok).length, x = { total: R.length, resp: R.length, certas, erradas: R.length - certas, pct: pct(certas, R.length) }, falta = b.itens.length - R.length;
  const por = A.B.mats.map(m => ({ m, l: R.filter(r => r.it.m === m.id) })).filter(g => g.l.length), erradas = R.filter(r => !r.ok), fora = foraDoTempo(A.S), soma = l => l.reduce((s, r) => s + r.seg, 0), T = R.filter(r => r.seg && !fora.has(r.it.m)), F = R.filter(r => r.seg && fora.has(r.it.m));
  const P = b.modo === 'meta' && placar(A.S, A.B, A.hoje), feita = P && P[b.parte] && P[b.parte].f >= P[b.parte].t, bt = []; const bota = (a, t) => bt.push(`<button type="button" class="${bt.length ? 'bt2' : 'bt'}" data-a="${a}">${t}</button>`);
  if (feita) { bota('rel', 'Ver o relatório'); bota('lembrar', 'Revisar 20 para lembrar') } if (b.config) bota('mais', b.modo === 'lembrar' ? 'Mais ' + b.config.qtd + ' para lembrar' : 'Continuar daqui');
  if (!feita && R.length) bota('rel', 'Ver o relatório'); if (erradas.length) bota('refaz', `Refazer ${erradas.length === 1 ? 'a errada' : 'as ' + erradas.length + ' erradas'}`); if (falta) bota('falta', 'Responder as que faltam'); if (P) bota('meta', 'Voltar para a meta'); bota('ini', 'Ir para o início');
  c.innerHTML = `<header class="q-alto"><button type="button" class="ib" data-a="sair" aria-label="Voltar">${I('esq')}</button><strong>${esc(b.nome)}</strong></header>
  <article class="qs fimb"><h1>${feita ? 'Meta completa' : falta ? 'Bloco encerrado' : 'Bloco terminado'}</h1>${feita ? '<p class="txt">O que vier agora é por fora da meta: revisar misturado é o que mais segura o que você já estudou.</p>' : ''}
    <div class="placar">${rosca(x, 150)}${legenda(x)}</div>
    <p class="txt">${T.length ? `Tempo respondendo: ${total(soma(T))}, média de ${dura(soma(T) / T.length, A.cfg('tempo.unidade', 'min'))} por questão${F.length ? `, sem ${esc(enumera([...new Set(F.map(r => A.B.por[r.it.m].nome))]))}` : ''}. ` : F.length ? `Tempo respondendo: ${total(soma(F))}. ` : ''}${falta ? `${pl(falta, 'ficou', 'ficaram')} em branco. ` : ''}${b.pulou.length ? `Você pulou ${nf(b.pulou.length)}${b.modo === 'meta' || b.modo === 'livre' ? `: ${b.pulou.length === 1 ? 'está' : 'estão'} em Resolver, aba Livre, opção Puladas` : ''}.` : ''}</p>
    ${por.length > 1 ? `<table class="tb"><thead><tr><th>Caderno</th><th>Respondidas</th><th>Certas</th><th>Acerto</th></tr></thead><tbody>${por.map(g => { const k = g.l.filter(r => r.ok).length; return `<tr><td>${esc(g.m.nome)}</td><td>${g.l.length}</td><td>${k}</td><td>${pct(k, g.l.length)}%</td></tr>` }).join('')}</tbody></table>` : ''}
    ${erradas.length ? `<h2>As que você errou</h2><ul class="lista">${erradas.map(r => { const q = questao(r.it); return `<li><button type="button" data-i="${r.i}"><b>${r.it.n}</b><span>${esc(q ? perguntaDe(q).slice(0, 150) : '')}</span><small>${esc(A.B.por[r.it.m].sigla)}</small></button></li>` }).join('')}</ul>` : R.length ? '<p class="txt forte">Nenhum erro neste bloco.</p>' : ''}
    <div class="acoes esqd">${bt.join('')}</div></article>`;
}
Object.assign(acoes, {
  refaz() { const l = Object.entries(b.r).filter(([, r]) => !r.ok).map(([i]) => ({ ...b.itens[i], av: 0, por: 'erro' })); comeca('Refazer as erradas', l, { modo: 'erros' }); reabre() },
  mais() { const c = b.config; import(`./pag_${c.pag}.js`).then(p => { p.denovo(c); reabre() }) },
  lembrar() { import('./pag_revisao.js').then(p => { p.denovo({ qtd: 20 }); reabre() }) },
  falta() { b.fim = false; b.i = proximaEmBranco(b.itens.length - 1); muda() },
  meta() { vai('#/resolver') },
  /* a meta de hoje abre na parte que ele acabou de fazer; o resto, no bloco */
  rel() { const ev = new Set(Object.values(b.r).map(r => r.ev)), hoje = A.S.resp.some(r => r.dia === A.hoje && ev.has(r.id)); vai('#/relatorio/' + (b.modo === 'meta' && hoje ? { manha: 'manha', resto: 'resto' }[b.parte] || 'meta' : 'bloco')) },
  ini() { vai('#/inicio') }
});
const reabre = () => { if (location.hash === '#/questao') { b = lembra.le('bloco'); muda() } };

/* no celular a tela não apaga no meio de um texto comprido (Ajustes liga e desliga) */
let trava = null;
async function acesa(sim) {
  try { if (!sim) { if (trava) trava.release(); trava = null; return } if (N.cel && daTela('acesa') === 'sim' && 'wakeLock' in navigator && !document.hidden) trava = await navigator.wakeLock.request('screen') } catch { trava = null }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && b && !b.fim) { ultimo = performance.now(); acesa(true) } });

/* ---------------------------------------------------------------- cronômetro: no canto, apagado, só aqui */
function crono() {
  if (daTela('crono') !== 'sim') return '';
  const k = b.marca, n = Object.keys(b.r).length;
  return `<span class="crono${b.pausa ? ' par' : ''}"><button type="button" class="ib" data-a="pausa" aria-label="${b.pausa ? 'Continuar' : 'Pausar'} o cronômetro" title="${b.pausa ? 'Continuar' : 'Pausar'}">${I(b.pausa ? 'toca' : 'pausa')}</button><b id="crono">${mmss(b.total)}</b><button type="button" class="ib" data-a="marca" aria-label="Marcar este momento" title="Marcar este momento">${I('band')}</button>${k ? `<small id="marca">${pl(n - k.n, 'questão', 'questões')} em ${mmss(b.total - k.t)}</small>` : ''}</span>`;
}
setInterval(() => {
  const agora = performance.now(), d = Math.min(5, (agora - ultimo) / 1000); ultimo = agora;
  if (!b || b.fim || b.pausa || document.hidden) return;
  b.total += d; if (!b.r[b.i]) b.t[b.i] = Math.min(LIMITE, (b.t[b.i] || 0) + d);
  const e = $('#crono'); if (e) e.textContent = mmss(b.total); const k = $('#marca'); if (k) k.textContent = `${pl(Object.keys(b.r).length - b.marca.n, 'questão', 'questões')} em ${mmss(b.total - b.marca.t)}`;
  if (agora - guardou > 5000) { guardou = agora; guarda() }
}, 1000);
addEventListener('pagehide', () => guarda());

/* ---------------------------------------------------------------- mouse, toque e teclado */
document.addEventListener('click', e => {
  if (!b || !$('#qq') || !e.target.isConnected || e.target.closest('#quadro')) return;
  const z = e.target.closest('[data-zoom]'); if (z) { e.stopPropagation(); return zoom(z.dataset.zoom) }
  if (e.target.closest('[data-prox]')) { abrePainel(false); return avanca() }          // no celular o painel cobre a tela: dali mesmo ele segue
  if (e.target.closest('.painel')) { if (cliquePainel(e)) { pinta1(); foca('[data-a="painel"]') } return }
  const a = e.target.closest('[data-a]'); if (a && !a.disabled) return acoes[a.dataset.a]();
  const t = e.target.closest('[data-ris]'); if (t && !t.disabled) return risca(t.dataset.ris);
  const r = e.target.closest('[data-rec],[data-ap]'); if (r) { const l = r.dataset.ap ? abertos : recolhidos, k = r.dataset.ap || r.dataset.rec; l.has(k) ? l.delete(k) : l.add(k); pinta1(); return $(r.dataset.ap ? '[data-ap]' : '[data-rec]').focus({ preventScroll: true }) }
  const i = e.target.closest('.lista [data-i]'); if (i) { b.fim = false; b.i = Number(i.dataset.i); b.veio = 1; return muda() }
  const l = e.target.closest('.alt[data-l]'); if (l && !deslizou && !String(getSelection())) escolhe(l.dataset.l);
});
let toque = null, deslizou = false;
document.addEventListener('pointerdown', e => { deslizou = false; const l = e.pointerType !== 'mouse' && e.target.closest('.alts:not(.fim) .alt[data-l]'); toque = l ? { l, x: e.clientX, y: e.clientY } : null });
document.addEventListener('pointermove', e => { if (!toque) return; const dx = e.clientX - toque.x; if (Math.abs(dx) > 14 && Math.abs(dx) > 2 * Math.abs(e.clientY - toque.y)) { deslizou = true; toque.l.style.transform = `translateX(${Math.max(-70, Math.min(70, dx))}px)` } });
for (const t of ['pointerup', 'pointercancel']) document.addEventListener(t, e => {
  if (!toque) return; const { l, x } = toque; toque = null; l.style.transform = ''; if (deslizou && t === 'pointerup' && Math.abs(e.clientX - x) > 50) risca(l.dataset.l); setTimeout(() => deslizou = false, 60);
});
document.addEventListener('keydown', e => {
  if (N.cel && e.key === 'Escape') return;          // idem
  if (!b || !$('#qq') || aberto() || e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input,select,textarea,[contenteditable]')) return;
  const k = e.key.toUpperCase(), bot = e.target.closest('button');
  if (e.key === 'Escape' && painelAberto()) return acoes.painel();          // Esc fecha o comentário antes de sair das questões
  if (e.key === 'Escape') { if (emFoco()) { if (!document.fullscreenElement) aviso('Para sair da tela cheia, aperte F11 de novo.') } else if (!saiuAgora()) acoes.sair(); return }
  if (b.fim) return;
  if (k === 'Z') { e.preventDefault(); return volta1() }
  if (e.key === 'ArrowLeft') { e.preventDefault(); return acoes.ant() }
  if (e.key === 'ArrowRight') { e.preventDefault(); return b.itens.length < 2 ? undefined : b.i < b.itens.length - 1 ? acoes.seg() : avanca() }
  if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && e.target.closest('.alt') && !b.r[b.i]) {
    e.preventDefault(); const l = $$('.alt').map(x => x.dataset.l), j = l.indexOf(e.target.closest('.alt').dataset.l) + (e.key === 'ArrowDown' ? 1 : -1); return escolhe(l[(j + l.length) % l.length]);
  }
  if (e.key === ' ' && e.target.closest('.alt')) { e.preventDefault(); return escolhe(e.target.closest('.alt').dataset.l) }
  if (e.key === 'Enter') { if (bot && !bot.matches('[data-a="resp"],[data-a="prox"]')) return; e.preventDefault(); return b.r[b.i] ? avanca() : b.sel[b.i] ? responde() : undefined }
  if (k === 'P' && !b.r[b.i] && !b.avulsa) { e.preventDefault(); return pula() }
  if (k === 'S' && !e.shiftKey) { e.preventDefault(); return acoes.caderno() }
  if (k === 'T') { const t = $('[data-ap]') || $('[data-rec]'); if (t) { e.preventDefault(); t.click() } return }
  if (/^[A-E]$/.test(k) && !b.r[b.i]) { e.preventDefault(); e.shiftKey ? risca(k) : escolhe(k) }
});
