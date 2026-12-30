/* folhas.js: o desenho do relatório, o mesmo na tela, no PDF e na imagem. Recebe os números de relatorio.js e devolve cartões:
     { t: título, s: explicação, h: html }      ou, na tabela comprida,      { ..., cab: linha do alto, lin: [linhas] }, para o PDF poder cortar entre duas linhas e repetir o alto na folha seguinte.
   O estilo mora aqui (CSS), e não em estilo.css, porque vai dentro do PDF e da imagem: tudo debaixo de .rel e com medidas em "em". */
import { dura, total, frases, PROVA_Q, PROVA_H } from './relatorio.js';
import { esc, nf, pl, I, rosca, dataBR, enumera } from './tela.js';
import { artigo } from './painel.js';
import { difDias, diaSemana, pct, PROVA } from './nucleo.js';

export const TIPOS = [['completo', 'Completo'], ['resumo', 'Resumo em 1 página'], ['acertos', 'Acertos e erros'], ['tempo', 'Tempo'], ['materias', 'Matérias e conteúdos'], ['leitura', 'Leitura']];
const PARTES = { manha: 'Manhã', resto: 'Resto do dia', dia: 'Meta do dia', extra: 'Além da meta', lembrar: 'Revisão', erros: 'Erros', teimosas: 'Teimosas', livre: 'Livre' }, SEM3 = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const hora = h => h.replace(/^0/, '').replace(':', 'h'), extenso = k => new Date(k + 'T12:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), dataLonga = k => dataBR(k) + '/' + k.slice(0, 4), nomes = l => enumera(l.map(m => m.nome));
const forte = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>'), maiusc = s => s[0].toUpperCase() + s.slice(1), corta = (s, n) => s.length > n ? s.slice(0, n).replace(/\s+\S*$/, '') + '…' : s;

/* título e linha de baixo: o que é e de quando */
export function titulo(R) {
  if (R.bloco) return ['Relatório do bloco', `${R.nome ? R.nome + ', ' : ''}${R.um ? extenso(R.ini) : `de ${dataLonga(R.ini)} a ${dataLonga(R.fim)}`}`];
  if (R.um) return [{ tudo: 'Relatório do dia', meta: 'Relatório da meta', manha: 'Relatório da manhã', resto: 'Relatório do resto do dia', fora: 'Por fora da meta' }[R.que], maiusc(extenso(R.ini))];
  return [{ total: 'Desde o começo', dias: 'Relatório do período' }[R.per] || `Últimos ${R.per} dias`, `De ${dataLonga(R.ini)} a ${dataLonga(R.fim)}${{ meta: ', só a meta', manha: ', só a manhã', resto: ', só o resto do dia', fora: ', só o que foi por fora da meta' }[R.que] || ''}`];
}

/* ------------------------------------------------------------------ peças */
const bola = ok => `<i class="${ok ? 'c-ok' : 'c-no'}">${I(ok ? 'ok' : 'x')}</i>`, bar = x => `<div class="r-bar">${x.certas ? `<i class="s-ok" style="flex:${x.certas}"></i>` : ''}${x.erradas ? `<i class="s-no" style="flex:${x.erradas}"></i>` : ''}</div>`;
const peca = (v, t, p = '', cls = '') => `<div${cls ? ` class="${cls}"` : ''}><b>${v}</b><span>${t}</span>${p ? `<small>${p}</small>` : ''}</div>`;
const pecas = l => `<div class="r-ps" style="--n:${l.length}">${l.join('')}</div>`;
/* colunas em pé. v = [altura, rótulo de baixo, número no topo, dica, partes [[classe, valor]]] */
function colunas(l, { alt = 8, topo = 'todos', cada = 1 } = {}) {
  const max = Math.max(1e-9, ...l.map(x => x.v)), maior = l.findIndex(x => x.v === max);
  return `<div class="r-cols${l.length > 16 ? ' r-finas' : ''}" style="--alt:${alt}em">${l.map((x, i) => `<div class="r-col" data-dica="${esc(x.d)}"><div><span style="height:${(100 * x.v / max).toFixed(1)}%">${x.v && (topo === 'todos' || i === maior) ? `<b>${x.n}</b>` : ''}${(x.p || [['s-lar', 1]]).filter(p => p[1]).map(([c, v]) => `<i class="${c}" style="flex:${v}"></i>`).join('')}</span></div><small>${i % cada === 0 ? x.t : ''}</small></div>`).join('')}</div>`;
}
const deAte = (l, k, f) => { const v = l.map(x => x[k]).filter(Boolean), a = Math.min(...v), b = Math.max(...v); return a === b ? '' : `De ${f(a)} a ${f(b)}.` };
const LEG = '<p class="r-leg"><span><i class="s-ok"></i>certas</span><span><i class="s-no"></i>erradas</span></p>';
const qual = x => `<span class="r-u">${esc(x.tema || x.txt || 'Questão ' + x.n)}</span>`, liga = (x, op, h, tag = 'span') => op.tela ? `<button type="button" data-q="${x.m.id}:${x.n}">${h}</button>` : `<${tag}>${h}</${tag}>`;

/* ------------------------------------------------------------------ a capa: o principal, de uma olhada */
function capa(R, op) {
  const g = R.geral, [t, s] = titulo(R), faltam = difDias(PROVA, R.hoje), M = R.meta, k = [], L = R.leitura; const poe = (v, r, p = '') => k.push(`<div><b>${v}</b><span>${r}</span>${p ? `<small>${p}</small>` : ''}</div>`);
  let disco = '', comp = '';
  if (op.tipo === 'leitura') {
    poe(nf(L.pag), L.pag === 1 ? 'página no papel' : 'páginas no papel'); poe(L.pag ? dura(L.media, op.un) : '–', 'por página'); poe(L.papel ? nf(Math.round(L.porHora)) : '–', 'páginas por hora'); poe(L.total ? total(L.total) : '0min', 'lendo', L.tela && L.papel ? `${total(L.papel)} no papel e ${total(L.tela)} no aplicativo` : L.tela ? 'no aplicativo' : L.papel ? 'no papel' : '');
  } else {
    const parte = { manha: 'manha', resto: 'resto' }[R.que] || 'dia', meta = R.bloco || R.que === 'fora' ? '' : M ? `${M[parte].f} de ${M[parte].t} da ${parte === 'manha' ? 'manhã' : parte === 'resto' ? 'parte do dia' : 'meta do dia'}` : R.comResposta ? `meta completa em ${R.completas} de ${pl(R.comResposta, 'dia', 'dias')}` : '';
    poe(nf(g.n), g.n === 1 ? 'questão' : 'questões', meta); poe(g.tempos ? dura(g.media, op.un) : '–', 'por questão', !g.tempos ? 'sem relógio' : R.fora.length && g.segFora ? `sem ${esc(nomes(R.fora))}` : '');
    poe(g.seg ? nf(Math.round(g.porHora)) : '–', 'questões por hora', g.seg ? `${(g.porHora / 60).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} por minuto` : ''); poe(g.seg ? total(g.seg) : '–', 'respondendo', g.segFora ? `mais ${total(g.segFora)} de ${esc(nomes(R.fora))}` : '');
    disco = `<div class="r-disco">${rosca({ resp: g.n, certas: g.certas, erradas: g.erradas, pct: g.pct }, 140)}<p>de acerto</p></div>`;
    const a = R.antes; if (a) { const dp = g.pct - a.pct, dt = a.media && g.media ? Math.round(g.media - a.media) : 0, q = R.um ? `a ${dataBR(a.de)}` : 'ao período anterior'; comp = `<p class="r-comp">Em relação ${q}: ${dp ? `acerto ${Math.abs(dp)} ${Math.abs(dp) === 1 ? 'ponto' : 'pontos'} ${dp > 0 ? 'maior' : 'menor'}` : 'mesmo acerto'}${dt ? ` e ${dura(Math.abs(dt), op.un)} ${dt > 0 ? 'a mais' : 'a menos'} por questão` : ''}.</p>` }
  }
  return `<section class="r-capa"><header><div><h1>${esc(t)}</h1><p>${esc(s)}${R.um && R.das && op.tipo !== 'leitura' ? `, das ${hora(R.das)} às ${hora(R.as)}` : ''}</p></div><div class="r-marca"><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="14.5" pathLength="72"/><path d="M13.5 20.5l4.5 4.5 8.5-9.5"/></svg><p><b>Aprovação TJSP</b>${faltam > 0 ? `<small>${faltam === 1 ? 'falta 1 dia' : `faltam ${faltam} dias`}</small>` : ''}</p></div></header><div class="r-num${disco ? '' : ' r-sem'}">${disco}<div class="r-ks">${k.join('')}</div></div>${comp}</section>`;
}
function resumo(R, op) {
  const g = R.geral, L = R.leitura, l = [peca(nf(g.certas), 'certas', '', 'ok'), peca(nf(g.erradas), 'erradas', '', 'no')].map((h, i) => h.replace('<span>', `<span>${bola(!i)}`));
  l.push(peca(nf(g.chutes), g.chutes === 1 ? 'acerto no chute' : 'acertos no chute')); if (R.puladas && !R.bloco) l.push(peca(nf(R.puladas), R.puladas === 1 ? 'pulada' : 'puladas'));
  if (!R.bloco) l.push(peca(L.total ? total(L.total) : '0min', L.pag ? `lendo, ${pl(L.pag, 'página', 'páginas')}` : 'lendo')); l.push(peca(nf(R.rever.abertos), R.rever.abertos === 1 ? 'erro em aberto' : 'erros em aberto')); return `<div class="r-ps r-solto" style="--n:${l.length}">${l.join('')}</div>`;
}

/* ------------------------------------------------------------------ os cartões */
const C = {
  partes(R, op) {
    if (R.bloco || R.partes.length < 2 || op.tipo === 'resumo' && !R.um) return null; const p = x => `<div class="r-pt"><h3>${PARTES[x.k]}</h3><small>${x.t ? `${nf(x.n)} de ${nf(x.t)}` : pl(x.n, 'questão', 'questões')}</small>${R.um ? `<small>das ${hora(x.das)} às ${hora(x.as)}</small>` : ''}<p><b>${x.pct}%</b> de acerto</p>${bar(x)}<dl><div><dt>Por questão</dt><dd>${x.tempos ? dura(x.media, op.un) : '–'}</dd></div><div><dt>Por hora</dt><dd>${x.seg ? nf(Math.round(x.porHora)) : '–'}</dd></div><div><dt>Tempo</dt><dd>${x.seg ? total(x.seg) : '–'}</dd></div></dl></div>`;
    return { t: 'Cada parte do dia', h: `<div class="r-pts" style="--n:${Math.min(4, R.partes.length)}">${R.partes.map(p).join('')}</div>` };
  },
  frases(R, op) { const l = frases(R, op.un).slice(0, op.tipo === 'resumo' ? 6 : 8); return l.length ? { t: 'O que olhar primeiro', h: `<ul class="r-fr${l.length > 3 ? ' r-duas' : ''}">${l.map(x => `<li>${I(x.i)}<span>${forte(x.t)}</span></li>`).join('')}</ul>` } : null },
  materias(R, op) {
    if (!R.mats.length) return null; const soT = op.tipo === 'tempo', l = soT ? R.mats.slice().sort((a, b) => b.media - a.media) : R.mats;
    return { t: 'Por matéria', s: R.mats.some(x => x.foraTempo && x.seg) ? `O tempo em cinza é o de ${esc(nomes(R.fora.filter(m => R.mats.some(x => x.m === m))))}, que não entra na média.` : '', cls: 'r-mt', cab: '<tr><th>Matéria</th><th>Questões</th><th class="g r-so">Certas e erradas</th><th>Acerto</th><th class="r-so">Erradas</th><th>Por questão</th><th class="r-so">Tempo</th></tr>',
      lin: l.map(x => `<tr><td>${esc(x.m.nome)}</td><td>${nf(x.n)}</td><td class="g r-so">${bar(x)}</td><td><b>${x.pct}%</b></td><td class="r-so">${x.erradas || '–'}</td><td${x.foraTempo ? ' class="cz"' : ''}>${x.tempos ? dura(x.media, op.un) : '–'}</td><td class="r-so${x.foraTempo ? ' cz' : ''}">${x.seg ? total(x.seg) : '–'}</td></tr>`) };
  },
  materiasCurta(R, op) { return R.mats.length ? { t: 'Por matéria', h: `<ul class="r-mc">${R.mats.map(x => `<li><span>${esc(x.m.nome)}</span><small>${x.certas} de ${x.n}</small><b>${x.pct}%</b><em${x.foraTempo ? ' class="cz"' : ''}>${x.tempos ? dura(x.media, op.un) : '–'}</em>${bar(x)}</li>`).join('')}</ul>` } : null },
  /* tempo */
  tempos(R, op) {
    if (!R.geral.tempos) return null; const l = [], a = R.lentas[0], b = R.rapidas[0]; if (R.nasCertas.tempos) l.push(peca(dura(R.nasCertas.media, op.un), 'nas certas')); if (R.nasErradas.tempos) l.push(peca(dura(R.nasErradas.media, op.un), 'nas erradas'));
    if (a) l.push(peca(dura(a.seg, op.un), 'a mais demorada', `${esc(a.m.sigla)} ${a.n}`)); if (b) l.push(peca(dura(b.seg, op.un), 'a mais rápida', `${esc(b.m.sigla)} ${b.n}`));
    l.push(peca(total(R.naProva), `as ${PROVA_Q} da prova`, `ela tem ${PROVA_H} horas, com a redação`)); return { t: 'Seu tempo', s: R.fora.length && R.geral.segFora ? `Sem contar ${esc(nomes(R.fora))}.` : '', h: pecas(l) };
  },
  faixas(R, op) {
    if (R.geral.tempos < 5) return null; const max = Math.max(1, ...R.faixas.map(x => x.n)), nome = x => op.un === 'seg' ? (x.a === 0 ? `até ${x.z}s` : x.z === Infinity ? `mais de ${x.a}s` : `${x.a + 1} a ${x.z}s`) : x.a === 0 ? `até ${dura(x.z)}` : x.z === Infinity ? `mais de ${dura(x.a)}` : `${dura(x.a)} a ${dura(x.z)}`;
    return { t: 'Quanto você leva em cada uma', s: 'Quantas questões em cada faixa e o acerto nela.', h: `<div class="r-fx">${R.faixas.map(x => `<div data-dica="${esc(`${nome(x)}: ${pl(x.n, 'questão', 'questões')}${x.n ? `, ${x.certas} certas e ${x.erradas} erradas` : ''}`)}"><span>${nome(x)}</span><div><div style="width:${(100 * x.n / max).toFixed(1)}%">${x.n ? bar(x) : ''}</div><b>${x.n}</b></div><em>${x.n ? x.pct + '%' : ''}</em></div>`).join('')}</div>${LEG}` };
  },
  ritmo(R, op) {
    if (R.ritmo.length < 3) return null; const p = R.ritmo[0].ate - R.ritmo[0].de + 1, n = R.ritmo.length;
    return { t: 'Seu ritmo', s: `Tempo por questão, de ${p} em ${p}${R.um ? '' : ', na média dos dias'}, e o acerto embaixo.${n > 6 ? ' ' + deAte(R.ritmo, 'media', v => dura(v, op.un)) : ''}`, h: colunas(R.ritmo.map(x => ({ v: x.media, n: dura(x.media, op.un), t: `<em>${x.ate}ª</em>${x.pct}%`, d: `Da ${x.de}ª à ${x.ate}ª: ${dura(x.media, op.un)} por questão, ${x.pct}% de acerto` })), { alt: 7.4, topo: n > 6 ? 'pontas' : 'todos', cada: Math.ceil(n / 8) }) };
  },
  lentas(R, op) { return listaT(R.lentas, 'As mais demoradas', op) },
  rapidas(R, op) { return listaT(R.rapidas, 'As mais rápidas', op) },
  horas(R, op) {
    if (R.horas.length < 2) return null;
    return { t: 'Por horário', s: 'Questões em cada hora.', h: colunas(R.horas.map(x => ({ v: x.n, n: x.n, t: x.h + 'h', p: [['s-no', x.erradas], ['s-ok', x.certas]], d: `Das ${x.h}h às ${x.h + 1}h: ${pl(x.n, 'questão', 'questões')}, ${x.pct}% de acerto${x.tempos ? `, ${dura(x.media, op.un)} por questão` : ''}` })), { topo: R.horas.length > 10 ? 'pontas' : 'todos' }) + LEG };
  },
  aparelhos(R, op) {
    if (R.aparelhos.length < 2) return null;
    return { t: 'Computador e celular', h: `<table class="r-tb"><thead><tr><th></th><th>Questões</th><th>Acerto</th><th>Por questão</th></tr></thead><tbody>${R.aparelhos.map(x => `<tr><td>${maiusc(x.a)}</td><td>${nf(x.n)}</td><td><b>${x.pct}%</b></td><td>${x.tempos ? dura(x.media, op.un) : '–'}</td></tr>`).join('')}</tbody></table>` };
  },
  /* vários dias */
  dias(R) {
    if (R.um) return null; const n = R.dias.length;
    return { t: 'Questões por dia', h: colunas(R.dias.map(x => ({ v: x.n, n: x.n, t: rotulo(x.dia, n), p: [['s-no', x.erradas], ['s-ok', x.certas]], d: `${dataBR(x.dia)}: ${x.n ? `${pl(x.n, 'questão', 'questões')}, ${x.certas} certas e ${x.erradas} erradas. Meta: ${x.meta.f} de ${x.meta.t}` : 'nada registrado'}` })), { alt: 8.4, topo: n > 16 ? 'pontas' : 'todos', cada: Math.ceil(n / 12) }) + LEG };
  },
  diasAcerto(R) { return R.um || R.comResposta < 2 ? null : { t: 'Acerto por dia', s: deAte(R.dias, 'pct', v => v + '%'), h: colunas(R.dias.map(x => ({ v: x.pct, n: x.pct + '%', t: rotulo(x.dia, R.dias.length), p: [['s-ok', 1]], d: `${dataBR(x.dia)}: ${x.n ? x.pct + '% de acerto' : 'nada registrado'}` })), { alt: 6.6, topo: R.dias.length > 10 ? 'pontas' : 'todos', cada: Math.ceil(R.dias.length / 7) }) } },
  diasTempo(R, op) { return R.um || R.dias.filter(x => x.tempos).length < 2 ? null : { t: 'Tempo por questão, por dia', s: deAte(R.dias, 'media', v => dura(v, op.un)), h: colunas(R.dias.map(x => ({ v: x.media, n: dura(x.media, op.un), t: rotulo(x.dia, R.dias.length), d: `${dataBR(x.dia)}: ${x.tempos ? dura(x.media, op.un) + ' por questão' : 'sem tempo registrado'}` })), { alt: 6.6, topo: R.dias.length > (op.un === 'seg' ? 10 : 5) ? 'pontas' : 'todos', cada: Math.ceil(R.dias.length / 7) }) } },
  /* conteúdos e erros */
  piores(R, op) { const l = R.piores.slice(0, op.tipo === 'materias' ? 14 : R.um ? 8 : 12); return l.length ? { t: 'Conteúdos que mais derrubam', h: ranque(l.map(x => [x.nome, x.m.nome, x.erradas, `${x.erradas} de ${x.n}`])) } : null },
  bons(R, op) { const l = R.bons.slice(0, op.tipo === 'materias' ? 14 : R.um ? 8 : 12); return l.length ? { t: 'Onde você está firme', s: `Conteúdos com ${R.um ? 3 : 5} questões ou mais e 80% de acerto ou mais.`, h: ranque(l.map(x => [x.nome, x.m.nome, x.pct, x.pct + '%']), 's-ok', 100) } : null },
  tec(R) { const l = R.tec.slice(0, 8); return l.length ? { t: 'Armadilhas em que você caiu', h: ranque(l.map(x => [maiusc(x.nome), '', x.n, pl(x.n, 'vez', 'vezes')])) } : null },
  art(R) { const l = R.art.slice(0, 10); return l.length ? { t: 'Artigos que mais derrubam', h: ranque(l.map(x => [artigo(x.nome), '', x.n, pl(x.n, 'erro', 'erros')])) } : null },
  erros(R, op) {
    if (!R.erros.length) return R.geral.n ? { t: 'As que você errou', h: '<p class="r-vz">Nenhum erro. Tudo certo.</p>' } : null; const lin = [];
    const max = R.um ? Infinity : op.tipo === 'acertos' ? 10 : 5, por = new Map(); let corte = false; for (const x of R.erros) (por.get(x.m) || por.set(x.m, []).get(x.m)).push(x);
    for (const [m, l] of por) {
      const y = R.mats.find(y => y.m === m); if (l.length > max) { corte = true; l.sort((a, b) => b.erros - a.erros || a.n - b.n).splice(max) } lin.push(`<tr class="gr"><th colspan="6">${esc(m.nome)}<small>${y.erradas} de ${y.n}</small></th></tr>`);
      for (const x of l) lin.push(`<tr><td>${x.n}</td><td>${liga(x, op, `${qual(x)}${x.tema && x.txt ? `<small class="r-u">${esc(corta(x.txt, 170))}</small>` : ''}`)}</td><td class="no">${esc(x.alt) || '–'}</td><td class="ok">${esc(x.g) || '–'}</td><td class="r-so${x.conta ? '' : ' cz'}">${x.seg ? dura(x.seg, op.un) : '–'}</td><td>${x.erros > 1 ? x.erros + ' vezes' : '1ª vez'}</td></tr>`);
    }
    return { t: 'As que você errou', s: corte ? `Até ${max} por matéria, começando pelas que você mais errou. A lista inteira está em Revisão, Erros.` : '', cls: 'r-er', cab: '<tr><th>Nº</th><th>Conteúdo</th><th>Marcou</th><th>Certa</th><th class="r-so">Tempo</th><th>Errou</th></tr>', lin };
  },
  mais(R, op) {
    if (!R.mais.length) return null;
    return { t: 'As que você mais errou até hoje', s: 'Duas vezes ou mais, contando tudo o que já respondeu.', cls: 'r-ms', cab: '<tr><th>Nº</th><th>Conteúdo</th><th>Errou</th><th>Agora</th></tr>', lin: R.mais.map(x => `<tr><td>${x.n}</td><td>${liga(x, op, `${qual(x)}<small class="r-u">${esc(x.m.nome)}${x.tema && x.txt ? '. ' + esc(corta(x.txt, 150)) : ''}</small>`)}</td><td><b>${x.erros}</b> de ${x.vezes}</td><td>${x.aberto ? 'em aberto' : 'já acertou'}</td></tr>`) };
  },
  /* leitura */
  leitura(R, op) {
    const L = R.leitura; if (R.bloco) return null; if (op.tipo === 'leitura') return L.total ? null : { t: 'Leitura', h: '<p class="r-vz">Nenhuma leitura neste período. A do papel você anota em páginas e minutos, no botão "Anotar leitura".</p>' };
    return L.pag ? { t: 'Leitura', h: pecas([peca(nf(L.pag), L.pag === 1 ? 'página no papel' : 'páginas no papel'), peca(total(L.papel), 'lendo no papel'), peca(dura(L.media, op.un), 'por página'), peca(nf(Math.round(L.porHora)), 'páginas por hora'), ...(L.tela ? [peca(total(L.tela), 'lendo no aplicativo')] : [])]) } : null;
  },
  leituraDias(R) {
    const L = R.leitura, n = L.dias.length; if (R.um || !L.total) return null;
    return { t: 'Minutos de leitura por dia', h: colunas(L.dias.map(x => ({ v: x.papel + x.tela, n: Math.round((x.papel + x.tela) / 60), t: rotulo(x.dia, n), p: [['s-esc', x.tela], ['s-lar', x.papel]], d: `${dataBR(x.dia)}: ${x.papel + x.tela ? `${total(x.papel + x.tela)}${x.pag ? `, ${pl(x.pag, 'página', 'páginas')}` : ''}` : 'nada registrado'}` })), { alt: 7, topo: n > 16 ? 'pontas' : 'todos', cada: Math.ceil(n / 12) }) + '<p class="r-leg"><span><i class="s-lar"></i>papel</span><span><i class="s-esc"></i>aplicativo</span></p>' };
  },
  leituraLista(R, op) {
    const l = R.leitura.lista; if (!l.length) return null;
    return { t: 'Leituras em papel', cls: 'r-lp', cab: `<tr><th>Dia</th><th>O que leu</th><th>Páginas</th><th>Tempo</th><th>Por página</th>${op.tela ? '<th></th>' : ''}</tr>`, lin: l.map(x => `<tr><td>${dataBR(x.dia)}</td><td>${esc(x.txt || '–')}</td><td>${nf(x.pag)}</td><td>${total(x.seg)}</td><td><b>${x.pag ? dura(x.seg / x.pag, op.un) : '–'}</b></td>${op.tela ? `<td><button type="button" class="lk" data-apaga="${esc(x.id)}">Apagar</button></td>` : ''}</tr>`) };
  }
};
const rotulo = (dia, n) => n <= 7 ? SEM3[diaSemana(dia)] : dataBR(dia);
function listaT(l, t, op) { return l.length ? { t, h: `<ol class="r-lt">${l.map(x => `<li><b>${x.n}</b>${liga(x, op, `${qual(x)}<small>${esc(x.m.nome)}</small>`)}<em>${dura(x.seg, op.un)}</em>${bola(x.ok)}</li>`).join('')}</ol>` } : null }
const ranque = (l, cor = 's-no', max = Math.max(1, ...l.map(x => x[2]))) => `<ol class="r-rk">${l.map(([n, m, v, t]) => `<li><span>${esc(n)}${m ? `<small>${esc(m)}</small>` : ''}</span><b>${t}</b><div class="r-bar"><i class="${cor}" style="width:${(100 * v / max).toFixed(1)}%"></i></div></li>`).join('')}</ol>`;

/* cada linha é uma fileira: um cartão inteiro ou um par lado a lado. Faltou um do par, o outro ocupa a largura toda */
const MONTA = {
  completo: ['resumo', 'partes', 'frases', 'dias', ['diasAcerto', 'diasTempo'], 'materias', 'tempos', ['faixas', 'ritmo'], ['lentas', 'rapidas'], ['horas', 'aparelhos'], ['piores', 'bons'], ['tec', 'art'], 'erros', 'mais', 'leitura', 'leituraDias', 'leituraLista'],
  resumo: ['resumo', 'dias', 'partes', 'frases', 'materiasCurta'], acertos: ['resumo', 'frases', 'dias', 'diasAcerto', 'materias', 'piores', ['tec', 'art'], 'erros', 'mais'], tempo: ['partes', 'tempos', ['faixas', 'ritmo'], 'diasTempo', ['horas', 'aparelhos'], ['lentas', 'rapidas'], 'materias'],
  materias: ['resumo', 'materias', ['piores', 'bons'], ['tec', 'art']], leitura: ['leitura', 'leituraDias', 'leituraLista']
};
/* op = { tipo, un: 'min' | 'seg', tela: dá para tocar }. Devolve as fileiras: [[cartão], [cartão, cartão], ...] */
export function fileiras(R, op) {
  const f = [[{ solto: 1, h: capa(R, op) }]], faz = k => !R.geral.n && !k.startsWith('leitura') ? null : k === 'resumo' ? { solto: 1, h: resumo(R, op) } : C[k](R, op);
  for (const x of MONTA[op.tipo]) { const l = [x].flat().map(faz).filter(Boolean); if (l.length) f.push(l) } return f;
}
/* um cartão em html. lin e resto servem ao PDF: só um pedaço da tabela, e a continuação */
export function cartao(c, inteiro = true, lin = c.lin, resto = false) {
  if (c.solto) return c.h; const tab = c.lin ? `<table class="r-tb ${c.cls}"><thead>${c.cab}</thead><tbody>${lin.join('')}</tbody></table>` : '';
  return `<section class="r-c${inteiro ? ' r-2' : ''}"><h2>${c.t}${resto ? '<small>, continuação</small>' : ''}</h2>${c.s && !resto ? `<p class="r-s">${c.s}</p>` : ''}${tab || c.h}</section>`;
}
export const fileira = f => `<div class="r-g">${f.map(c => cartao(c, f.length === 1)).join('')}</div>`;

export const CSS = `
.rel { --lar: #ef6a1f; --lar-t: #a9430a; --lar-c: #fff1e6; --lar-b: #ffd9bf; --ok: #1d9a60; --ok-t: #157a4b; --no: #d65a4f; --no-t: #b8433a; --papel: #fff; --tx: #2a2e35; --tx2: #5f636d; --lin: #eee5dc; --tri: #f3ebe3; --esc: #4b5261; container: rel / inline-size; color: var(--tx); font: 15px/1.4 'Figtree', 'Segoe UI', system-ui, sans-serif; font-variant-numeric: tabular-nums; text-align: left; -webkit-text-size-adjust: 100% }
.rel, .rel *, .rel *::before, .rel *::after { box-sizing: border-box } .rel :where(h1, h2, h3, p, ul, ol, dl, dd, dt) { margin: 0; padding: 0; text-wrap: wrap } .rel :where(ul, ol) { list-style: none } .rel small { font-size: .86em } .rel b { font-weight: 700 } .rel em, .rel i { font-style: normal } .rel button { font: inherit; color: inherit; background: none; border: 0; padding: 0; text-align: left; cursor: pointer }
.rel .i { width: 1.2em; height: 1.2em; flex: none; fill: none; stroke: currentColor; stroke-width: 1.9; stroke-linecap: round; stroke-linejoin: round }
.r-g { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1em } .r-g + .r-g { margin-top: 1em }
.r-c { min-width: 0; background: var(--papel); border: 1px solid var(--lin); border-radius: 1.15em; padding: 1.05em 1.25em 1.15em } .r-c.r-2, .r-capa, .r-ps.r-solto { grid-column: 1 / -1 } .r-c > h2 { font-size: 1.16em; line-height: 1.3; font-weight: 750; letter-spacing: -.01em; margin-bottom: .55em } .r-c > h2 small { font-weight: 500; color: var(--tx2) } .r-c > .r-s { color: var(--tx2); font-size: .92em; margin: -.45em 0 .8em } .r-vz { color: var(--tx2) }
.r-capa { background: linear-gradient(118deg, #ff8b3d, #f26b21 52%, #e6560f); border-radius: 1.5em; padding: 1.35em 1.6em 1.5em; color: #2f1203 } .r-capa header { display: flex; align-items: flex-start; justify-content: space-between; gap: 1em } .r-capa h1 { font-size: 2.05em; line-height: 1.08; font-weight: 800; letter-spacing: -.025em; color: #fff } .r-capa header > div > p { font-weight: 600; margin-top: .3em }
.r-marca { display: flex; align-items: center; gap: .6em; white-space: nowrap; line-height: 1.25 } .r-capa .r-marca p { margin: 0 } .r-marca small { display: block } .r-marca svg { width: 2.5em; height: 2.5em; background: #fff; border-radius: 50% } .r-marca circle { fill: none; stroke: var(--lar); stroke-width: 6; stroke-dasharray: 1.15 .85 } .r-marca path { fill: none; stroke: var(--ok-t); stroke-width: 3.6; stroke-linecap: round; stroke-linejoin: round }
.r-num { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 2em; align-items: center; margin-top: 1.15em } .r-num.r-sem { grid-template-columns: minmax(0, 1fr) } .r-disco { width: 11em; height: 11em; border-radius: 50%; background: #fff; position: relative; display: grid; place-items: center } .r-disco p { position: absolute; left: 0; right: 0; top: 60.5%; text-align: center; font-size: .82em; font-weight: 600; color: var(--tx2) }
.r-disco .rosca { width: 10em; height: 10em } .rel .rosca circle { fill: none; stroke-width: 13 } .rel .r-b { stroke: var(--tri) } .rel .r-ok { stroke: var(--ok) } .rel .r-no { stroke: var(--no) } .rel .rosca text { text-anchor: middle; font-weight: 800; fill: var(--tx); letter-spacing: -.02em }
.r-ks { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1em 1.4em; align-items: start } .r-num.r-sem .r-ks { grid-template-columns: repeat(4, minmax(0, 1fr)) } .r-ks b { display: block; font-size: 2.3em; line-height: 1; font-weight: 800; letter-spacing: -.03em; color: #fff; white-space: nowrap } .r-ks span { display: block; font-weight: 650; margin-top: .3em; line-height: 1.25 } .r-ks small { display: block; line-height: 1.3 } .r-comp { margin-top: 1.1em; padding-top: .8em; border-top: 1px solid #ffffff66; font-weight: 600 }
.r-ps { display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); gap: .8em } .r-ps > div { min-width: 0; background: #fbf7f2; border-radius: .9em; padding: .7em .85em } .r-ps.r-solto > div { background: var(--papel); border: 1px solid var(--lin) } .r-ps b { display: block; font-size: 1.5em; line-height: 1.15; font-weight: 800; letter-spacing: -.02em; white-space: nowrap } .r-ps span { display: flex; align-items: center; gap: .4em; line-height: 1.25; color: var(--tx2); font-size: .92em } .r-ps small { display: block; color: var(--tx2); line-height: 1.25; margin-top: .1em }
.rel :is(.c-ok, .c-no) { flex: none; width: 1.25em; height: 1.25em; border-radius: .38em; display: inline-grid; place-items: center; color: #fff } .rel .c-ok { background: var(--ok-t) } .rel .c-no { background: var(--no-t) } .rel :is(.c-ok, .c-no) .i { width: .85em; height: .85em; stroke-width: 3.6 }
.r-bar { display: flex; gap: 2px; height: .8em } .r-bar i { border-radius: 3px; min-width: 2px } .rel .s-ok { background: var(--ok) } .rel .s-no { background: repeating-linear-gradient(135deg, #ffffff59 0 2px, transparent 2px 6px) var(--no) } .rel .s-lar { background: var(--lar) } .rel .s-esc { background: var(--esc) }
.r-leg { display: flex; gap: 1.2em; color: var(--tx2); font-size: .88em; margin-top: .7em } .r-leg span { display: flex; align-items: center; gap: .45em } .r-leg i { width: .95em; height: .95em; border-radius: .25em }
.r-pts { display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); gap: 1.1em 1.9em } .r-pt h3 { font-size: 1.04em; font-weight: 700; line-height: 1.3 } .r-pt > small { color: var(--tx2); display: block; line-height: 1.3 } .r-pt > p { color: var(--tx2); margin: .35em 0 .3em } .r-pt > p b { color: var(--tx); font-size: 1.7em; font-weight: 800; letter-spacing: -.02em; line-height: 1.1 } .r-pt dl { margin-top: .6em } .r-pt dl div { display: flex; justify-content: space-between; gap: .6em; padding: .22em 0 } .r-pt dl div + div { border-top: 1px solid var(--lin) } .r-pt dt { color: var(--tx2) } .r-pt dd { font-weight: 700; white-space: nowrap }
.r-fr { display: grid; gap: .6em 1.9em } .r-fr.r-duas { grid-template-columns: repeat(2, minmax(0, 1fr)) } .r-fr li { display: grid; grid-template-columns: 1.9em minmax(0, 1fr); gap: .65em; align-items: start; line-height: 1.38 } .r-fr li > .i { width: 1.9em; height: 1.9em; padding: .38em; border-radius: .55em; background: var(--lar-c); color: var(--lar-t); stroke-width: 2.1 } .r-fr span { padding-top: .2em }
.r-tb { width: 100%; border-collapse: collapse; line-height: 1.3 } .r-tb th { font-size: .87em; font-weight: 600; color: var(--tx2); text-align: right; padding: 0 0 .45em .8em; white-space: nowrap } .r-tb td { text-align: right; padding: .42em 0 .42em .8em; border-top: 1px solid var(--lin); white-space: nowrap; vertical-align: middle } .r-tb :is(th, td):first-child { text-align: left; padding-left: 0 } .r-tb td small { display: block; color: var(--tx2) } .rel .cz { color: #8a857e } .r-mt td:first-child { white-space: normal } .r-mt .g { width: 26% } .r-mt th.g { text-align: left } .r-mt .r-bar { min-width: 6em }
.rel :is(.r-er, .r-ms, .r-lp) :is(th, td):nth-child(2) { text-align: left; white-space: normal; width: 99% } .r-er td:first-child, .r-ms td:first-child { font-weight: 700; vertical-align: top } .r-er td, .r-ms td { vertical-align: top } .r-er .gr th { text-align: left; font-size: .96em; font-weight: 700; color: var(--lar-t); border-top: 1px solid var(--lin); padding: .75em 0 .3em } .r-er .gr small { font-weight: 600; color: var(--tx2); margin-left: .6em } .r-er tbody tr:first-child th { padding-top: .35em } .r-er :is(td.ok, td.no) { font-weight: 800; text-align: center } .r-er td.ok { color: var(--ok-t) } .r-er td.no { color: var(--no-t) }
.r-cols { display: flex; gap: .55em } .r-col { flex: 1; min-width: 0; text-align: center } .r-col > div { height: var(--alt); display: flex; flex-direction: column; justify-content: flex-end; align-items: center; padding-top: 1.35em } .r-col span { position: relative; width: min(24px, 100%); display: flex; flex-direction: column; gap: 2px; flex: none } .r-col b { position: absolute; bottom: 100%; left: 50%; transform: translateX(-50%); font-size: .86em; line-height: 1.5; white-space: nowrap } .r-col i { display: block; min-height: 2px; border-radius: 2px } .r-col :is(i:first-child, b + i) { border-radius: 4px 4px 2px 2px } .r-col > small { display: block; color: var(--tx2); margin-top: .4em; min-height: 1.3em; line-height: 1.3; white-space: nowrap } .r-col em { display: block } .r-finas { gap: 3px }
.r-fx { display: grid; gap: .42em } .r-fx > div { display: grid; grid-template-columns: 8.6em minmax(0, 1fr) 2.8em; gap: .7em; align-items: center } .r-fx > div > span { color: var(--tx2); font-size: .93em; white-space: nowrap } .r-fx > div > div { display: flex; align-items: center; gap: .5em; padding-right: 2em } .r-fx > div > div > div { flex: none } .r-fx > div > div > b { margin-right: -2em; width: 1.6em; font-size: .95em } .r-fx .r-bar { height: 1.05em } .r-fx em { text-align: right; font-weight: 700 }
.r-lt li { display: grid; grid-template-columns: 2.4em minmax(0, 1fr) auto 1.3em; gap: .6em; align-items: center; padding: .38em 0; border-top: 1px solid var(--lin); line-height: 1.28 } .r-lt li:first-child, .r-rk li:first-child { border-top: 0; padding-top: 0 } .r-lt li > b { text-align: right } .r-lt :is(span, button) { min-width: 0 } .r-lt small { display: block; color: var(--tx2) } .r-lt em { font-weight: 800; white-space: nowrap } .rel .r-u { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 1; overflow: hidden }
.r-rk li { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: .15em .9em; align-items: baseline; padding: .42em 0 .5em; border-top: 1px solid var(--lin); line-height: 1.3 } .r-rk small { color: var(--tx2); display: block } .r-rk b { white-space: nowrap } .r-rk .r-bar { grid-column: 1 / -1; height: .42em } .r-2 > :is(.r-rk, .r-lt) { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 2.4em } .r-2 > :is(.r-rk, .r-lt) li:nth-child(2) { border-top: 0; padding-top: 0 }
.r-mc { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .75em 2.4em } .r-mc li { display: grid; grid-template-columns: minmax(0, 1fr) auto 2.9em 5em; gap: .2em .6em; align-items: baseline; line-height: 1.25 } .r-mc small { color: var(--tx2) } .r-mc :is(b, em) { text-align: right; white-space: nowrap } .r-mc .r-bar { grid-column: 1 / -1; height: .36em }
.rel button:hover { color: var(--lar-t) } .rel .lk { color: var(--lar-t); font-weight: 600 }
@container rel (max-width: 40em) {
  .r-g { grid-template-columns: minmax(0, 1fr) } .r-c, .r-capa { padding-inline: 1.1em } .r-marca { display: none } .r-capa h1 { font-size: 1.75em } .r-num { grid-template-columns: minmax(0, 1fr); justify-items: center; gap: 1.2em } .r-ks { width: 100% } .r-num.r-sem .r-ks { grid-template-columns: repeat(2, minmax(0, 1fr)) } .r-ks b { font-size: 1.95em } .r-ps { grid-template-columns: repeat(2, minmax(0, 1fr)) } .r-ps.r-solto { grid-template-columns: repeat(3, minmax(0, 1fr)) }
  .r-2 > :is(.r-rk, .r-lt) { grid-template-columns: minmax(0, 1fr) } .r-2 > :is(.r-rk, .r-lt) li:nth-child(2) { border-top: 1px solid var(--lin); padding-top: .4em } .r-pts { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.4em } .r-fr.r-duas { grid-template-columns: minmax(0, 1fr) } .r-mc { grid-template-columns: minmax(0, 1fr) } .rel .r-so { display: none } .rel .r-u { -webkit-line-clamp: 2 } .r-tb td, .r-tb th { padding-left: .6em } .r-cols:not(.r-finas) { gap: .35em }
}
/* a folha do PDF e da imagem */
.rel.folha { width: 794px; font-size: 12.6px; background: #fff; padding: 34px 36px 0; position: relative; overflow: hidden } .rel.folha.imagem { background: #fbf7f2; padding-bottom: 16px } .r-pe { display: flex; justify-content: space-between; color: var(--tx2); font-size: .92em } .rel.folha:not(.imagem) .r-pe { position: absolute; left: 36px; right: 36px; bottom: 20px } .imagem .r-pe { margin-top: 1.1em }
`;
