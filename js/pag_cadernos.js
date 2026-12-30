/* pag_cadernos.js: os 15 cadernos, cada caderno por dentro (roda, ponto, busca, lista), os cadernos dele e a entrada de PDF. */
import { A } from './estado.js';
import { D, pede, tarefa, carrega } from './dados.js';
import { $, $$, esc, nf, pl, I, roda, opcoes, ligaOpcoes, quadro, fechaQuadro, aviso, pergunta, barra, dataBR, enumera } from './tela.js';
import { busca, perguntaDe, emErro, teimosa, firme, firmes, errosAbertos, porVolta, nomeLimpo, semAcento, sorte, intercala } from './nucleo.js';
import { comeca } from './questao.js';
import { vai } from './navega.js';
import { meus, nomeia, poe } from './meus.js';
import { comecaCaderno, escolheLivre } from './pag_resolver.js';

const item = (m, q, v) => ({ m: m.id, q: q.q, n: q.n_pdf, v, f: '', av: 0 });
export const abreQuestao = (m, q) => comeca(m.nome, [item(m, q, A.com(m).v)], { modo: 'avulsa', soVer: true });
let filtro = 'todas', texto = '', dono = '';

/* ---------------------------------------------------------------- lista dos 15 */
function lista() {
  const F = firmes(A.S, A.B), abertos = errosAbertos(A.S);
  return `<header class="cab"><h1>Cadernos</h1></header>
  ${D.novos.length ? `<section class="chegou"><div><b>Chegou caderno novo</b><p>${D.novos.map(n => `${esc(A.B.por[n.id].nome)}: ${pl(n.pdfs, 'PDF', 'PDFs')}`).join('; ')}.</p></div><button type="button" class="bt" data-c="ler">Ler e conferir</button></section>` : ''}
  ${listaMeus()}
  <ul class="cad-l">${A.B.mats.map((m, i) => {
    const c = A.com(m), f = F[i], e = abertos.filter(x => x.m === m.id).length;
    return `<li><a href="#/caderno/${m.id}">${roda(m, A.S, c, 64, true)}<span class="cad-n"><strong>${esc(m.nome)}</strong><small>Começar na <b>${c.n}</b> de ${m.ultimo}${c.v > 1 ? `, ${c.v}ª volta` : ''}</small></span><span class="cad-f"><b>${f.firmes}</b><small>${f.firmes === 1 ? 'firme' : 'firmes'}</small></span><span class="cad-f"><b>${e}</b><small>${e === 1 ? 'erro' : 'erros'}</small></span></a>${m.porN.has(c.n) ? `<button type="button" class="bt2 p" data-ir="${m.id}">Resolver</button>` : `<span class="falta">${m.tem ? 'PDF incompleto' : 'falta o PDF'}</span>`}</li>`;
  }).join('')}</ul>
  <p class="nota">Firmes são as que você lembraria daqui a 3 semanas.</p>
  ${D.celular ? '' : `<section class="solta" data-solta><span class="solta-i">${I('pdf')}</span><div><b>Incluir questões</b><p>Arraste para cá um PDF do QConcursos. Você vê o que veio antes de aceitar.</p></div><button type="button" class="bt2" data-c="escolhe">Escolher arquivo</button><input type="file" accept="application/pdf,.pdf" multiple hidden></section>`}`;
}

/* ---------------------------------------------------------------- um caderno por dentro */
const FIL = [['todas', 'Todas'], ['erros', 'Erros'], ['teimosas', 'Teimosas'], ['firmes', 'Firmes'], ['nunca', 'Nunca respondidas'], ['escritas', 'Com anotação ou dúvida']];
const PASSA = { todas: () => true, erros: f => emErro(f), teimosas: f => teimosa(f), firmes: f => firme(f), nunca: f => !f, escritas: (f, q) => A.S.notas.has(q.q) || A.S.duvidas.has(q.q) || A.S.coms.has(q.q) };
const achadas = m => busca(m.qs, texto).filter(q => PASSA[filtro](A.S.fichas.get(q.q), q));
function linha(q) {
  const f = A.S.fichas.get(q.q), [cls, ic, t] = !f ? ['nu', '', A.S.pulos.has(q.q) ? 'pulada' : 'nunca respondida'] : teimosa(f) ? ['no', 'x', 'teimosa'] : emErro(f) ? ['no', 'x', f.ult.ok ? 'acertou no mesmo dia' : 'errou'] : firme(f) ? ['fi', 'ok', 'firme'] : ['ok', 'ok', 'acertou'];
  return `<li><button type="button" data-q="${esc(q.q)}"><b>${q.n_pdf}</b><span>${esc(perguntaDe(q).slice(0, 170))}</span><small class="sit ${cls}">${ic ? I(ic) : ''}${t}${f ? `, ${dataBR(f.ult.dia)}` : ''}</small></button></li>`;
}
const corpoLista = m => { const l = achadas(m); return `<p class="nota">${pl(l.length, 'questão', 'questões')}${texto || filtro !== 'todas' ? ` de ${m.total}` : ''}</p>${l.length ? `<ul class="lista qsl">${l.map(linha).join('')}</ul>` : `<p class="vazio">${m.guardadas.some(q => String(q.n_pdf) === texto.trim()) ? `A ${texto.trim()} não cai no edital. Está guardada, fora do caderno.` : 'Nenhuma questão assim neste caderno.'}</p>`}` };
function dentro(m) {
  if (dono !== m.id) { dono = m.id; filtro = 'todas'; texto = '' }
  const c = A.com(m), e = errosAbertos(A.S).filter(x => x.m === m.id), f = firmes(A.S, A.B).find(x => x.m === m), V = porVolta(A.S, m.id).filter(x => x.resp);
  return `<header class="cab"><a class="volta" href="#/cadernos">${I('esq')}Cadernos</a><h1>${esc(m.nome)}</h1></header>
  <section class="cad-d">${roda(m, A.S, c, 232)}<div class="cad-dt"><dl class="nums"><div><dt>Começar na</dt><dd>${c.n} <small>de ${m.ultimo}</small></dd></div><div><dt>Volta</dt><dd>${c.v}ª</dd></div><div><dt>Firmes</dt><dd>${f.firmes}</dd></div><div><dt>Erros em aberto</dt><dd>${e.length}</dd></div></dl>
    ${barra(c.i, m.total, 'g')}${V.length ? `<p class="nota">${V.map(v => `${v.v}ª volta: ${v.pct}% de acerto em ${nf(v.resp)}`).join('. ')}.</p>` : ''}
    <div class="acoes esqd">${m.qs.length < m.total ? `<p class="txt">${m.tem ? `Chegaram em PDF ${m.qs.length} das ${m.total} questões. As outras, marque à mão na Meta do dia.` : 'O PDF deste caderno ainda não chegou. Enquanto isso, marque à mão na Meta do dia.'}</p>` : ''}${m.porN.has(c.n) ? `<button type="button" class="bt" data-ir="${m.id}">Resolver 20 em ordem</button>` : ''}${m.tem ? '<button type="button" class="bt2" data-c="intel">Giro inteligente</button>' : ''}<button type="button" class="bt2" data-c="pos">Começar em outra questão</button></div>${m.guardadas.length ? `<p class="nota gua-l">${m.guardadas.length === 1 ? 'Uma questão não cai no edital e está guardada' : `${m.guardadas.length} questões não caem no edital e estão guardadas`}, fora do caderno. <button type="button" class="lk" data-c="fora">Ver</button></p>` : ''}</div></section>
  ${m.tem ? `<section class="cad-q"><div class="busca">${I('lupa')}<input type="search" placeholder="Procurar por número, código ou palavra" aria-label="Procurar neste caderno" value="${esc(texto)}"></div>${opcoes('fil', 'Quais questões', FIL, filtro)}<div data-lista>${corpoLista(m)}</div></section>`
    : e.length ? `<section><h2>Erros em aberto</h2><p class="txt">${e.map(x => x.n).sort((a, b) => a - b).join(', ')}</p></section>` : ''}`;
}
function outroPonto(m) {
  const c = A.com(m);
  quadro('Começar em outra questão', `<div class="campos"><label>Questão<input type="number" inputmode="numeric" min="1" max="${m.nums[m.nums.length - 1]}" value="${c.n}" data-n autofocus></label><label>Volta<input type="number" inputmode="numeric" min="1" max="99" value="${c.v}" data-v></label></div><p class="nota">Nada do que você já respondeu se perde. Só muda de onde a meta segue.</p><div class="acoes"><button type="button" class="bt2" data-um>Recomeçar da 1, como ${c.v + 1}ª volta</button><button type="button" class="bt" data-ok>Começar daqui</button></div>`, cx => {
    const vai = (n, v) => fechaQuadro(() => { A.grava('pos', { m: m.id, v, n: n - 1 }); A.desenha(); aviso(`${m.nome}: começar na ${n}, ${v}ª volta.`) });
    $('[data-um]', cx).onclick = () => vai(1, c.v + 1);
    $('[data-ok]', cx).onclick = () => { const n = Number($('[data-n]', cx).value), v = Number($('[data-v]', cx).value); m.nums.includes(n) && v >= 1 && v < 100 ? vai(n, v) : aviso(m.guardadas.some(q => q.n_pdf === n) ? `A ${n} não cai no edital e está guardada. Escolha outra.` : `Escolha uma questão de ${m.nums[0]} a ${m.nums[m.nums.length - 1]}.`) };
  }, 'peq');
}
/* as que saíram do caderno porque não caem no edital: ficam aqui, com o motivo, só para olhar */
function guardadas(m) {
  quadro('Guardadas, fora do edital', `<ul class="lista gua-q">${m.guardadas.map(q => `<li><button type="button" data-g="${esc(q.q)}"><b>${q.n_pdf}</b><span>${esc(m.fora[q.q])}</span></button></li>`).join('')}</ul><p class="nota">Não entram na meta, na revisão nem nos erros. O que você já respondeu nelas continua no seu histórico.</p>`, c => {
    c.addEventListener('click', e => { const x = e.target.closest('[data-g]'); if (x) fechaQuadro(() => abreQuestao(m, A.B.fora.get(x.dataset.g))) });
  }, 'media');
}

/* ---------------------------------------------------------------- os cadernos dele. Resolver um deles é por fora da meta, como a parte Livre */
const naOrdemDele = c => { const pos = new Map(A.B.mats.map((m, i) => [m.id, i])); return c.qs.map(k => A.B.q.get(k)).sort((a, b) => pos.get(a.m) - pos.get(b.m) || a.n_pdf - b.n_pdf) };
const itensDele = l => { const v = new Map(A.B.mats.map(m => [m.id, A.com(m).v])); return l.map(q => item(A.B.por[q.m], q, v.get(q.m))) };
const deQue = c => { const l = A.B.mats.filter(m => c.qs.some(k => A.B.q.get(k).m === m.id)).map(m => m.sigla); return !l.length ? 'vazio' : `${pl(c.qs.length, 'questão', 'questões')}, de ${l.length > 3 ? `${l.length} matérias` : enumera(l)}` };
function listaMeus() {
  const l = meus(); if (!l.length) return '';
  return `<section class="cad-m"><h2>Meus cadernos</h2><ul>${l.map(c => `<li><a href="#/caderno/meu-${c.id}"><strong>${esc(c.nome)}</strong><small>${esc(deQue(c))}</small></a>${c.qs.length ? `<button type="button" class="bt2 p" data-meu="${c.id}">Resolver</button>` : ''}</li>`).join('')}</ul></section><h2 class="cad-t">Cadernos do edital</h2>`;
}
function dentroMeu(c) {
  const l = naOrdemDele(c);
  return `<header class="cab"><div><a class="volta" href="#/cadernos">${I('esq')}Cadernos</a><h1>${esc(c.nome)}</h1><p>${esc(deQue(c))}</p></div></header>
  <div class="acoes esqd">${l.length ? '<button type="button" class="bt" data-d="ordem">Resolver em ordem</button><button type="button" class="bt2" data-d="misto">Resolver misturadas</button>' : ''}<button type="button" class="bt2" data-d="nome">Mudar o nome</button><button type="button" class="bt2" data-d="exclui">Excluir o caderno</button></div>
  ${l.length ? `<p class="nota">O que você responder aqui é por fora da meta.</p><ul class="lista qsm">${l.map(q => `<li><button type="button" data-q="${esc(q.q)}"><b>${q.n_pdf}</b><span>${esc(perguntaDe(q).slice(0, 170))}</span><small>${esc(A.B.por[q.m].sigla)}</small></button><button type="button" class="ib" data-tira="${esc(q.q)}" aria-label="Tirar a ${q.n_pdf} deste caderno" title="Tirar deste caderno">${I('x')}</button></li>`).join('')}</ul>` : '<p class="vazio">Este caderno está vazio. Em qualquer questão, toque no marcador, no alto da tela, e escolha este nome.</p>'}`;
}
const meuDe = (arg, rota) => rota === 'caderno' && /^meu-/.test(arg) ? meus().find(c => 'meu-' + c.id === arg) : null;
function mudaNome(c) {
  quadro('Mudar o nome', `<form class="busca" autocomplete="off">${I('lapis')}<input type="search" maxlength="60" value="${esc(c.nome)}" aria-label="Nome do caderno" enterkeyhint="done" autofocus></form><div class="acoes"><button type="button" class="bt2" data-fecha>Cancelar</button><button type="button" class="bt" data-ok>Guardar</button></div>`, cx => {
    const campo = $('input', cx), ok = () => { const t = nomeLimpo(campo.value); if (!t || t === c.nome) return fechaQuadro(); if (meus().some(x => x.id !== c.id && semAcento(x.nome) === semAcento(t))) return aviso('Você já tem um caderno com esse nome.'); fechaQuadro(() => { nomeia(c.id, t); A.desenha() }) };
    campo.select(); $('form', cx).addEventListener('submit', e => { e.preventDefault(); ok() }); $('[data-ok]', cx).onclick = ok;
  }, 'peq');
}
const dele = {
  ordem: c => comeca(c.nome, itensDele(naOrdemDele(c))),
  misto: c => { const vez = 'meu' + A.hoje + A.S.resp.length; comeca(c.nome, intercala(itensDele(naOrdemDele(c)).sort((a, b) => sorte(a.q + vez) - sorte(b.q + vez)))) },
  nome: mudaNome,
  exclui: c => pergunta('Excluir este caderno?', 'As questões continuam nos cadernos do edital, e as suas respostas também.', 'Excluir', () => { const e = nomeia(c.id, ''); vai('#/cadernos'); aviso(`Caderno “${c.nome}” excluído.`, 'Desfazer', () => { A.desfaz(e.id); A.desenha() }) })
};

/* ---------------------------------------------------------------- incluir PDF: lê, mostra, e só então inclui */
const ultima = t => JSON.parse(t.linhas[t.linhas.length - 1]);
async function atualiza() { await carrega(); A.banco(); A.desenha() }
async function recebe(arquivos) {
  const pdfs = [...arquivos].filter(f => /\.pdf$/i.test(f.name)); if (!pdfs.length) return aviso('Isto não é um PDF.');
  if (!D.ligado) return aviso('O programa está fechado. Abra pelo ícone para incluir questões.');
  const lote = Date.now().toString(36) + Math.random().toString(36).slice(2, 6); let cx = null, aceitou = false;
  quadro('Incluir questões', '<p class="txt" data-diz>Enviando para a pasta do projeto…</p><div class="anda"><i></i></div>', c => cx = $('.q-c', c), 'media');
  const diz = t => { const d = $('[data-diz]', cx); if (d) d.textContent = t }, larga = () => { if (!aceitou) pede('/api/importar/cancelar', { lote }).catch(() => { }) };
  const falha = e => { if (cx.isConnected) cx.innerHTML = `<p class="txt"><b>Não deu certo.</b> ${esc(e)}</p><p class="nota">Nada foi incluído. O PDF original continua onde estava.</p><div class="acoes"><button type="button" class="bt" data-fecha>Entendi</button></div>`; larga() };
  try {
    for (const f of pdfs) await pede(`/api/importar/arquivo?lote=${lote}&nome=${encodeURIComponent(f.name)}`, f, 'application/pdf');
    diz('Lendo as questões. Pode levar um minuto.'); const t = await tarefa(await pede('/api/importar/ler', { lote }), l => l.length && diz(l[l.length - 1].slice(0, 120))), r = ultima(t);
    if (!r.ok) return falha(r.erro); if (!cx.isConnected) return larga(); if (!r.novas) return falha(r.repetidas ? `${r.repetidas === 1 ? 'A questão deste PDF já está' : `As ${r.repetidas} questões deste PDF já estão`} no banco.` : 'Não encontrei questões do QConcursos neste PDF.');
    const prob = r.arquivos.flatMap(a => a.problemas.map(p => `${a.arq}: ${p}`)), vale = r.novas - r.sem_gabarito.length;
    const plano = id => { const p = r.planos[id]; return p.cabe ? 'Completam o caderno, com a numeração do próprio PDF.' : `Entram no fim do caderno, da ${p.fim[0]} à ${p.fim[0] + vale - 1}.` };
    cx.innerHTML = `<p class="txt"><b>${pl(r.novas, 'questão nova', 'questões novas')}</b>${r.repetidas ? `. Outras ${r.repetidas} já estão no banco` : ''}.</p><ul class="amostra">${r.amostra.map(a => `<li><b>${a.n}</b>${esc(a.en)}${a.en.length >= 160 ? '…' : ''}</li>`).join('')}</ul>${prob.length ? `<div class="alerta"><b>Atenção</b><ul>${prob.slice(0, 8).map(p => `<li>${esc(p)}</li>`).join('')}</ul></div>` : ''}${r.sem_gabarito.length ? `<p class="alerta">Sem gabarito no PDF, ficam de fora: ${r.sem_gabarito.join(', ')}.</p>` : ''}
      <label class="campo">Em que caderno?<select data-mat><option value="">Escolha</option>${A.B.mats.map(m => `<option value="${m.id}"${m.id === r.sugere ? ' selected' : ''}>${esc(m.nome)}</option>`).join('')}</select></label><p class="nota" data-plano></p><div class="acoes"><button type="button" class="bt2" data-fecha>Cancelar</button><button type="button" class="bt" data-inclui>Incluir ${vale}</button></div>`;
    const sel = $('[data-mat]', cx), bt = $('[data-inclui]', cx), poe = () => { $('[data-plano]', cx).textContent = sel.value ? plano(sel.value) : ''; bt.disabled = !sel.value || !vale }; sel.onchange = poe; poe(); sel.focus();
    const vigia = setInterval(() => { if (!cx.isConnected) { clearInterval(vigia); larga() } }, 700);
    bt.onclick = async () => {
      aceitou = true; const materia = sel.value, modo = r.planos[materia].cabe ? 'caderno' : 'fim'; cx.innerHTML = '<p class="txt" data-diz>Incluindo e conferindo…</p><div class="anda"><i></i></div>';
      try { const x = ultima(await tarefa(await pede('/api/importar/incluir', { lote, materia, modo }), l => l.length && diz(l[l.length - 1].slice(0, 120)))); if (!x.ok) return falha(x.erro); fechaQuadro(async () => { await atualiza(); aviso(`${pl(x.incluidas, 'questão incluída', 'questões incluídas')} em ${A.B.por[materia].nome}, da ${x.de} à ${x.ate}.`) }) } catch (e) { falha(e.message) }
    };
  } catch (e) { falha(e.message) }
}
/* cadernos que o dono pôs em "3. Cadernos PDF" */
function leNovos() {
  quadro('Ler os cadernos que chegaram', '<p class="txt" data-diz>Lendo e conferindo cada questão. Um caderno grande leva uns minutos.</p><div class="anda"><i></i></div><pre class="saida"></pre>', async c => {
    const s = $('.saida', c), mostra = l => { s.textContent = l.slice(-12).join('\n') };
    try { const t = await tarefa(await pede('/api/ler-cadernos', {}), mostra); mostra(t.linhas); $('.anda', c)?.remove(); const d = $('[data-diz]', c); if (d) d.textContent = t.codigo ? 'Terminou com avisos. Mostre esta lista ao Claude.' : 'Pronto. Os cadernos já estão no aplicativo.'; await atualiza() } catch (e) { const d = $('[data-diz]', c); if (d) d.textContent = 'Não deu certo: ' + e.message }
  }, 'media');
}

/* ---------------------------------------------------------------- tela */
export const pagina = {
  html(arg, rota) { const m = rota === 'caderno' && A.B.por[arg], c = meuDe(arg, rota); return m ? dentro(m) : c ? dentroMeu(c) : lista() },
  liga(el, arg, rota) {
    const meu = meuDe(arg, rota);
    if (meu) return el.addEventListener('click', e => {
      const d = e.target.closest('[data-d]'), t = e.target.closest('[data-tira]'), q = e.target.closest('[data-q]'); if (d) return dele[d.dataset.d](meu);
      if (t) { const k = t.dataset.tira, n = A.B.q.get(k).n_pdf, ev = poe(meu.id, k, false); A.desenha(); return aviso(`A ${n} saiu de “${meu.nome}”.`, 'Desfazer', () => { A.desfaz(ev.id); A.desenha() }) }
      if (q) { const l = naOrdemDele(meu); comeca(meu.nome, itensDele(l), { modo: 'avulsa', soVer: true, i: l.findIndex(x => x.q === q.dataset.q) }) }
    });
    const m = rota === 'caderno' && A.B.por[arg], arq = $('input[type=file]', el), solta = $('[data-solta]', el), refaz = () => $('[data-lista]', el).innerHTML = corpoLista(m);
    ligaOpcoes(el, (_, v) => { filtro = v; $$('[data-op]', el).forEach(o => o.setAttribute('aria-checked', o.dataset.op === v)); refaz() });
    const b = $('input[type=search]', el); if (b) b.addEventListener('input', () => { texto = b.value; refaz() });
    el.addEventListener('click', e => {
      const ir = e.target.closest('[data-ir]'), c = e.target.closest('[data-c]'), q = e.target.closest('[data-q]'), dl = e.target.closest('[data-meu]');
      if (dl) return dele.ordem(meus().find(x => x.id === dl.dataset.meu));
      if (ir) return comecaCaderno(ir.dataset.ir);
      if (q) { const l = achadas(m), v = A.com(m).v; return comeca(m.nome, l.map(x => item(m, x, v)), { modo: 'avulsa', soVer: true, i: l.findIndex(x => x.q === q.dataset.q) }) }
      if (c) ({ ler: leNovos, escolhe: () => arq.click(), pos: () => outroPonto(m), fora: () => guardadas(m), intel: () => escolheLivre([m.id], 'inteligente') })[c.dataset.c]();
    });
    if (!solta) return;
    arq.onchange = () => { if (arq.files.length) recebe(arq.files); arq.value = '' };
    for (const t of ['dragover', 'dragleave', 'drop']) el.addEventListener(t, e => { e.preventDefault(); solta.classList.toggle('em', t === 'dragover'); if (t === 'drop') recebe(e.dataTransfer.files) });
  }
};
/* soltar um arquivo fora do lugar não pode tirar o aplicativo da tela */
for (const t of ['dragover', 'drop']) addEventListener(t, e => e.preventDefault());
