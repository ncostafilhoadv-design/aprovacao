/* pag_resolver.js: a Meta do dia (o caderno em ordem, de onde parou) e a parte Livre (ele escolhe tudo). */
import { vai } from './navega.js';
import { A, selecao, itensDe, juntos, ordemDe } from './estado.js';
import { $, $$, esc, nf, pl, I, enumera, opcoes, ligaOpcoes, barra, quadro, fechaQuadro, aviso } from './tela.js';
import { placar, blocoMeta, seguidas, puladas, filtra, semAcento, ORDEM_META } from './nucleo.js';
import { comeca } from './questao.js';
import { comecaLembrar } from './pag_revisao.js';

/* ---------------------------------------------------------------- começar um bloco */
export function comecaLivre(s, semGuardar) {
  const g = itensDe(s), itens = juntos(g, s); if (!itens.length) return aviso('Não há questões com essa escolha.');
  if (!semGuardar) A.ajusta('giro.ultimo', s);
  const cads = g.filter(x => x.itens.length), como = { giro: { ordem: 'em ordem', misto: 'misturado', inteligente: 'giro inteligente' }[ordemDe(s)], erros: 'só as que errou', novas: 'nunca respondidas', puladas: 'as que pulou' }[s.que];
  comeca(`${cads.length > 2 ? cads.length + ' cadernos' : cads.map(x => x.m.nome).join(' e ')}, ${como}`, itens, { modo: s.que === 'erros' ? 'erros' : 'livre', config: { pag: 'resolver', s } });
}
export const denovo = c => comecaLivre(c.s, true);
/* só um caderno, em ordem, de onde parou: questão a mais, que anda o ponto */
export const comecaCaderno = (id, qtd = 20) => comecaLivre({ ...selecao(), cads: [id], que: 'giro', ordem: 'ordem', banca: '', ass: {}, qtd }, true);
/* o bloco da meta: parte 'manha', 'resto' ou 'dia'; so = uma matéria */
export function comecaMeta(p, so) { comeca(NOME[p] + (so ? ': ' + A.B.por[so].nome : ''), blocoMeta(A.S, A.B, A.hoje, p, so).itens, { modo: 'meta', parte: p }) }
export const parteDe = P => P.tipo === 'dia200' ? 'dia' : P.manha.f < P.manha.t ? 'manha' : 'resto';

/* ---------------------------------------------------------------- metas */
/* linhas das matérias. No Início vai curta; em Resolver, com os botões */
export function listaMetas(P, parte, curta) {
  const l = A.B.mats.filter(m => P.por[m.id][parte].t > 0 || P.por[m.id].extra > 0);
  return `<ul class="mets${curta ? ' curta' : ''}">${l.map((m, i) => {
    const x = P.por[m.id], a = x[parte], n = a.f + (parte !== 'manha' ? x.extra : 0), feita = a.f >= a.t, c = A.com(m), falta = a.t - a.f;
    const num = `<b class="${feita ? 'ft' : ''}">${feita ? I('ok') : ''}${n}/${a.t}</b>`;
    if (curta) return `<li><span>${esc(m.sigla)}</span>${barra(a.f, a.t)}${num}</li>`;
    const aqui = m.porN.has(c.n), ag = aqui ? `<button type="button" class="bt2 p" data-so="${m.id}"${falta > 0 ? '' : ' disabled'}>${falta > 0 ? 'Resolver ' + seguidas(A.S, m, falta, A.hoje) : 'Completa'}</button>`
      : `<button type="button" class="mk no" data-mao="${m.id}" data-ok="0" aria-label="${esc(m.nome)}, questão ${c.n}: errei" title="Errei a ${c.n}">${I('x')}</button><button type="button" class="mk ok" data-mao="${m.id}" data-ok="1" aria-label="${esc(m.nome)}, questão ${c.n}: acertei" title="Acertei a ${c.n}">${I('ok')}</button>`;
    return `<li class="${aqui ? 'tem' : ''}"><div class="mn"><strong>${i + 1}. ${esc(m.nome)}</strong><small>Começar na <b>${c.n}</b> de ${m.ultimo}${c.v > 1 ? `, ${c.v}ª volta` : ''}${aqui ? '' : `<button type="button" class="lk" data-pulo="${m.id}" title="Não vai fazer a ${c.n}? Ela não conta na meta, e o caderno segue na próxima">Pular a ${c.n}</button>`}</small></div>${barra(a.f, a.t)}${num}<div class="ma">${ag}</div></li>`;
  }).join('')}</ul>`;
}
/* marcação à mão, para os cadernos que ainda são resolvidos no QConcursos: conta, anda o ponto e entra nos erros. Pular só anda o ponto */
export function ligaMetas(el) {
  el.addEventListener('click', e => {
    const k = e.target.closest('[data-mao]'), p = e.target.closest('[data-pulo]');
    if (p) {
      const m = A.B.por[p.dataset.pulo], c = A.com(m), ev = A.grava('pulo', { m: m.id, n: c.n, v: c.v, modo: 'mao', av: 1 }), d = A.com(m);
      A.desenha(); return aviso(`${m.nome}: pulou a ${c.n}. Agora é a ${d.n}${d.v > c.v ? `, na ${d.v}ª volta` : ''}.`, 'Desfazer', () => { A.desfaz(ev.id); A.desenha() });
    }
    if (!k) return;
    const m = A.B.por[k.dataset.mao], c = A.com(m), ok = k.dataset.ok === '1', ev = A.grava('r', { m: m.id, n: c.n, v: c.v, ok, modo: 'mao', av: 1 });
    A.desenha(); aviso(`${m.nome}, questão ${c.n}: ${ok ? 'certa' : 'errada'}.`, 'Desfazer', () => { A.desfaz(ev.id); A.desenha() });
  });
}

/* a ordem das matérias na meta: ele escolhe o lugar de cada uma, e a lista se arruma na hora. Só vale quando aperta Usar */
export function mudaOrdem() {
  let l = A.B.mats.map(m => m.id);
  quadro('Ordem das matérias', `<p class="txt">A meta começa pela primeira e segue até a última. Para mudar uma matéria de lugar, escolha o número dela.</p><ol class="ord"></ol><div class="acoes"><button type="button" class="bt2" data-comb>Ordem combinada</button><button type="button" class="bt" data-usa>Usar esta ordem</button></div>`, c => {
    const pinta = id => {
      $('.ord', c).innerHTML = l.map((x, i) => `<li><select data-id="${x}" aria-label="Lugar de ${esc(A.B.por[x].nome)}">${l.map((_, j) => `<option${j === i ? ' selected' : ''}>${j + 1}</option>`).join('')}</select><span>${esc(A.B.por[x].nome)}</span></li>`).join('');
      $('[data-comb]', c).disabled = l.join() === ORDEM_META.join(); if (id) $(`[data-id="${id}"]`, c).focus();
    };
    pinta(); c.addEventListener('change', e => { const id = e.target.dataset.id; if (!id) return; const j = e.target.selectedIndex; l = l.filter(x => x !== id); l.splice(j, 0, id); pinta(id) });
    c.addEventListener('click', e => { if (e.target.closest('[data-comb]')) { l = ORDEM_META.slice(); pinta(); $('[data-usa]', c).focus() } else if (e.target.closest('[data-usa]')) fechaQuadro(() => { A.ajusta('metas.ordem', l); A.desenha(); aviso(`A meta agora começa por ${A.B.mats[0].nome}.`) }) });
  }, 'peq');
}

let parte = '', s = null;
export const NOME = { manha: 'Meta da manhã', resto: 'Resto do dia', dia: 'Meta do dia' };
function htmlMeta() {
  const P = placar(A.S, A.B, A.hoje), direto = P.tipo === 'dia200';
  if (direto || !parte || parte === 'dia') parte = parteDe(P);
  const x = P[parte], b = blocoMeta(A.S, A.B, A.hoje, parte), n = b.itens.length, fora = b.fora.reduce((a, f) => a + f.falta, 0), acabou = x.f >= x.t;
  const por = A.B.mats.map(m => [m, b.itens.filter(i => i.m === m.id).length]).filter(y => y[1]);
  return `<div class="linha">${opcoes('meta', 'Meta do dia', [['manha50', '50 de manhã'], ['dia200', '200 no dia']], P.tipo)}${direto ? '' : opcoes('parte', 'Parte do dia', [['manha', 'Manhã'], ['resto', 'Resto do dia']], parte)}</div>
  <section class="alvo"><div class="alvo-n"><b>${x.f}</b><span>de ${x.t}${P.extras && parte !== 'manha' ? ` e mais ${P.extras}` : ''}</span></div><div class="alvo-t"><h2>${acabou ? NOME[parte] + ' completa' : NOME[parte]}</h2>${barra(x.f, x.t, 'g')}
    <p>${acabou ? (parte === 'manha' ? 'O que fizer agora, em ordem, já conta no resto do dia.' : 'Agora é por fora: revisar misturado é o que mais segura o que você estudou.') : fora ? `${n ? `${enumera(por.map(([m, k]) => `${esc(m.nome)} ${k}`))} estão aqui. ` : ''}As outras ${fora} ainda são no QConcursos: marque nos botões ao lado de cada matéria.` : `Começa por ${esc(por[0][0].nome)} e segue a ordem da lista. Quer outra antes? Use o botão ao lado dela.`}</p></div>
    ${n ? `<button type="button" class="bt" data-g="meta">Resolver ${fora ? (n === 1 ? 'a que está aqui' : `as ${n} que estão aqui`) : n === 1 ? 'a que falta' : `as ${n}`}</button>` : acabou ? '<button type="button" class="bt" data-g="lembrar">Revisar 20 para lembrar</button>' : ''}</section>
  <p class="nota">Sempre o caderno em ordem, de onde parou.${P.fora ? ` Por fora da meta, hoje você fez mais ${nf(P.fora)}.` : ''} <button type="button" class="lk" data-g="ordem">Mudar a ordem das matérias</button></p>${listaMetas(P, parte)}`;
}

/* ---------------------------------------------------------------- parte livre */
const QUE = [['giro', 'Todas'], ['erros', 'Só as que errei'], ['novas', 'Nunca respondidas'], ['puladas', 'Puladas']], ORDEM = [['ordem', 'Em ordem'], ['misto', 'Misturado'], ['inteligente', 'Giro inteligente']], BANCA = [['', 'Todas'], ['vunesp', 'Só VUNESP'], ['tjsp', 'Só Escrevente do TJ-SP']], QTD = [[5, '5'], [10, '10'], [20, '20'], [30, '30'], [50, '50'], [0, 'Todas']];
const nomeAss = fc => { const tira = (fc.fora || []).length > 0, l = (tira ? fc.fora : fc.assuntos) || [], t = l.length === 1 ? l[0] : l.length + ' assuntos'; return !l.length ? 'Todos os assuntos' : tira ? 'Tudo menos ' + t : t + (fc.modo === 'so' ? ', somente' : '') };
const MOT = [['erro', 'que você errou', 'que você errou'], ['rever', 'para rever', 'para rever'], ['nunca', 'nunca respondida', 'nunca respondidas'], ['firme', 'que você já sabe', 'que você já sabe'], ['hoje', 'já vista hoje', 'já vistas hoje']];

function conta(g) {
  const { m, itens, cabem } = g; if (!itens.length) return `<li><strong>${esc(m.nome)}</strong><span>nenhuma questão com essa escolha</span></li>`;
  const ordem = ordemDe(s), a = itens[0], z = itens[itens.length - 1]; let t;
  if (s.que === 'giro' && ordem === 'ordem') t = `${a === z ? `a ${a.n}` : `da ${a.n} à ${z.n}`}${a.v !== z.v ? ', virando a volta' : ''}`;
  else if (s.que === 'giro' && ordem === 'inteligente') t = MOT.map(([k, um, v]) => [itens.filter(i => i.por === k).length, um, v]).filter(x => x[0]).map(x => pl(...x)).join(', ');
  else t = cabem > itens.length ? `de ${cabem} que cabem na escolha` : 'todas as que cabem na escolha';
  return `<li><strong>${esc(m.nome)}</strong><b>${itens.length}</b><span>${t}</span></li>`;
}
const EXPLICA = { ordem: 'Segue de onde você parou no caderno, que é o mesmo ponto da meta, e anda esse ponto.', tirou: 'Segue de onde você parou, sem os assuntos que tirou. Caderno com assunto tirado não conta na meta nem anda o ponto dela.', recorte: 'De onde parou nesta escolha. Com assunto ou banca, cada escolha guarda o seu ponto, e o do caderno não anda.', misto: 'Sorteadas, com os cadernos misturados. O ponto do caderno não anda.', inteligente: 'Primeiro as que você errou, depois as que está para esquecer, com novas no meio. O ponto do caderno não anda.' };
function htmlLivre() {
  s = s || selecao(); const g = itensDe(s), tot = g.reduce((a, x) => a + x.itens.length, 0), dos = k => s.cads.some(id => ((s.ass[id] || {})[k] || []).length), ordem = ordemDe(s), np = puladas(A.S).filter(p => s.cads.includes(p.m) && A.B.q.has(p.k)).length;
  const nota = s.que === 'giro' ? EXPLICA[ordem !== 'ordem' ? ordem : s.banca || dos('assuntos') ? 'recorte' : dos('fora') ? 'tirou' : 'ordem'] : { erros: 'As que você errou e ainda não acertou em outro dia.', novas: 'As que ainda não têm nenhuma resposta sua. As que você pulou só entram quando acabarem as outras.', puladas: 'As que você pulou e ainda não respondeu. Elas também voltam na próxima volta do caderno.' }[s.que];
  return `<div class="giro"><div class="giro-a">
    <section><h2>Cadernos</h2><ul class="cads">${A.comPdf().map(m => {
      const on = s.cads.includes(m.id), fc = s.ass[m.id] || {}, c = A.com(m);
      return `<li class="${on ? 'on' : ''}"><label><input type="checkbox" data-cad="${m.id}"${on ? ' checked' : ''}><span><strong>${esc(m.nome)}</strong><small>Começar na <b>${c.n}</b> de ${m.ultimo}${c.v > 1 ? `, ${c.v}ª volta` : ''}</small></span></label>${on ? `<div class="cad-o"><button type="button" class="bt2 p" data-ass="${m.id}">${esc(nomeAss(fc))}${I('baixo')}</button></div>` : ''}</li>`;
    }).join('')}</ul>${A.comPdf().length < A.B.mats.length ? `<p class="nota">Os outros ${A.B.mats.length - A.comPdf().length} cadernos aparecem aqui quando os PDFs chegarem.</p>` : ''}</section>
    <section class="dois"><div><h2>O que resolver</h2>${opcoes('que', 'O que resolver', QUE.map(([k, t]) => [k, k === 'puladas' && np ? `${t} (${np})` : t]), s.que)}</div><div><h2>Em que ordem</h2>${opcoes('ordem', 'Em que ordem', s.que === 'giro' ? ORDEM : ORDEM.slice(0, 2), ordem)}</div></section>
    <p class="nota">${nota}</p>
    <section class="dois"><div><h2>Banca</h2>${opcoes('banca', 'Banca', BANCA, s.banca)}</div><div><h2>Quantas por caderno</h2>${opcoes('qtd', 'Quantas por caderno', QTD, s.qtd)}</div></section>
  </div><aside class="resumo"><h2>Sua escolha</h2><ul>${g.map(conta).join('')}</ul><button type="button" class="bt" data-g="giro"${tot ? '' : ' disabled'}>${tot ? `Começar com ${pl(tot, 'questão', 'questões')}` : 'Nada para resolver'}</button></aside></div>`;
}

/* Quadro dos assuntos. Abre com tudo marcado, e ele desmarca o que não quer (fc.fora: o caderno todo menos estes). Se desmarcar
   todos, escolhe do zero (fc.assuntos: só estes). O tema acompanha o que está dentro dele: cheio, vazio ou pela metade. */
function assuntos(id) {
  const m = A.B.por[id], fc = s.ass[id] || {}, arv = m.ass.arvore, filhos = t => t.filhos.length ? t.filhos.map(f => f.nome) : [t.nome], linhas = arv.flatMap(filhos), on = new Set();
  let tudo = !(fc.assuntos || []).length, modo = fc.modo || (tudo ? 'so' : 'algum');
  { const l = (tudo ? fc.fora : fc.assuntos) || [], x = new Set(arv.flatMap(t => l.includes(t.nome) ? filhos(t) : filhos(t).filter(n => l.includes(n)))); for (const n of linhas) if (x.has(n) !== tudo) on.add(n) }
  const junta = quer => arv.flatMap(t => { const f = filhos(t), l = f.filter(n => on.has(n) === quer); return l.length === f.length ? [t.nome] : l });
  const escolha = () => on.size === linhas.length ? {} : tudo ? { fora: junta(false), modo } : { assuntos: junta(true), modo };
  const caixa = (attr, nome, n, cls = '', art = '') => `<label${cls}><input type="checkbox" ${attr}><span>${esc(nome)}${art ? ` <em>art. ${esc(art)}</em>` : ''}</span><small>${n}</small></label>`, proc = m.ass.doMapa ? 'Procurar assunto ou artigo' : 'Procurar assunto';
  quadro(`Assuntos de ${m.nome}`, `<div class="busca">${I('lupa')}<input type="search" placeholder="${proc}" aria-label="${proc}"></div><div class="arv">${caixa('data-todos', 'Todos os assuntos', m.qs.length, ' class="pai todos"')}${arv.map((t, i) => `<fieldset>${caixa(`data-tema="${i}"`, t.nome, t.total, ' class="pai"')}${t.filhos.map(f => caixa(`data-ass="${esc(f.nome)}"`, f.nome, f.total, '', f.art)).join('')}</fieldset>`).join('')}</div><div class="arv-m" aria-live="polite"></div><div class="acoes"><button type="button" class="bt" data-usa></button></div>`, c => {
    const poe = (x, l) => { const n = l.filter(y => on.has(y)).length; x.checked = n === l.length; x.indeterminate = n > 0 && n < l.length };
    const pinta = () => {
      poe($('[data-todos]', c), linhas); $$('[data-tema]', c).forEach(x => poe(x, filhos(arv[x.dataset.tema]))); $$('[data-ass]', c).forEach(x => x.checked = on.has(x.dataset.ass));
      const parte = on.size > 0 && on.size < linhas.length, n = on.size ? filtra(m, { ...escolha(), banca: s.banca }).length : 0, bt = $('[data-usa]', c);
      $('.arv-m', c).innerHTML = !parte ? `<p class="nota">${on.size ? 'Tudo marcado: vem o caderno inteiro. Desmarque o que você não quer.' : 'Marque o que você quer estudar.'}</p>`
        : tudo ? `<p class="nota">E a questão que mistura um assunto tirado com outro marcado?</p>${opcoes('modo', 'Questão que mistura assunto tirado com outro marcado', [['so', 'Fica de fora'], ['algum', 'Pode vir']], modo)}`
          : `<p class="nota">Trazer as questões com:</p>${opcoes('modo', 'Como filtrar', [['algum', 'Pelo menos uma alternativa sobre'], ['so', 'Somente estes assuntos']], modo)}`;
      bt.disabled = !n; bt.textContent = !on.size ? 'Nada marcado' : !n ? 'Nenhuma questão assim' : `${parte ? 'Usar' : 'Usar o caderno todo'}: ${pl(n, 'questão', 'questões')}`;
    };
    pinta(); ligaOpcoes(c, (_, v) => { modo = v; pinta(); $(`[data-op="${v}"]`, c).focus() });
    c.addEventListener('change', e => {
      const x = e.target; if (x.type !== 'checkbox') return;
      for (const n of 'todos' in x.dataset ? linhas : 'tema' in x.dataset ? filhos(arv[x.dataset.tema]) : [x.dataset.ass]) x.checked ? on.add(n) : on.delete(n);
      if (on.size === linhas.length) { tudo = true; modo = 'so' } else if (!on.size) { tudo = false; modo = 'algum' }          // cheio: daqui ele tira; vazio: daqui ele escolhe
      pinta();
    });
    $('input[type=search]', c).addEventListener('input', e => { const t = semAcento(e.target.value.trim()).replace(/^art(igo|\.)? *(?=\d)/, 'art. '); $('.todos', c).hidden = !!t; $$('fieldset', c).forEach(f => { let algum = false; const l = $$('label', f), pai = semAcento($('span', l[0]).textContent).includes(t); l.forEach((x, i) => { const v = !t || pai || semAcento($('span', x).textContent).includes(t); if (i) x.hidden = !v; algum = algum || v }); f.hidden = !algum }) });
    c.addEventListener('click', e => { if (e.target.closest('[data-usa]')) fechaQuadro(() => { const x = escolha(); x.fora || x.assuntos ? s.ass[id] = x : delete s.ass[id]; A.ajusta('giro.ultimo', JSON.parse(JSON.stringify(s))); A.desenha() }) });
  }, 'media');
}

/* ---------------------------------------------------------------- tela */
export const pagina = {
  html(arg) {
    const livre = arg === 'livre';
    return `<header class="cab"><h1>Resolver</h1></header><div class="abas" role="tablist"><a role="tab" aria-selected="${!livre}" href="#/resolver">Meta do dia</a><a role="tab" aria-selected="${livre}" href="#/resolver/livre">Livre</a></div><div class="aba-c">${livre ? htmlLivre() : htmlMeta()}</div>`;
  },
  liga(el) {
    ligaMetas(el);
    ligaOpcoes(el, (n, v) => {
      if (n === 'meta') { if (v !== A.cfg('meta', 'manha50')) A.ajusta('meta', v); parte = '' } else if (n === 'parte') parte = v;
      else s[n] = n === 'qtd' ? Number(v) : v;
      A.desenha();
    });
    el.addEventListener('change', e => { const id = e.target.dataset.cad; if (!id) return; s.cads = e.target.checked ? [...s.cads, id] : s.cads.filter(x => x !== id); A.desenha() });
    el.addEventListener('click', e => {
      const a = e.target.closest('[data-ass]'); if (a) return assuntos(a.dataset.ass);
      const so = e.target.closest('[data-so]'), g = e.target.closest('[data-g]');
      if (so) return comecaMeta(parte, so.dataset.so);
      if (g) ({ meta: () => comecaMeta(parte), lembrar: () => comecaLembrar(), ordem: mudaOrdem, giro: () => comecaLivre(s) })[g.dataset.g]();
    });
  },
  sai() { parte = '' }
};
export const escolheLivre = (cads, ordem = 'ordem') => { s = { ...selecao(), cads, que: 'giro', ordem }; vai('#/resolver/livre') };
