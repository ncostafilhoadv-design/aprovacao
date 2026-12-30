/* nucleo.js: as contas do aplicativo. Recebe eventos, banco e data; devolve números e listas.
   Não mexe em tela, arquivo nem relógio, por isso dá para testar sozinho (testes/nucleo.test.mjs).

   Nada se apaga: cada coisa que o dono faz é um evento, e tudo aqui é calculado deles.
   r      resposta   {id,t,ap,em,m,q,n,v,alt,ok,seg,modo,b,f,av,g}   b = em que bloco; av=1 faz o giro andar; g=1 é do caderno em ordem
                     sem andar o ponto (respondida voltando): conta na meta do mesmo jeito
   pos    onde parou {m,f,v,n}          cfg   ajuste {k,val}
   chute  acertou no chute {de}         anula desfaz outro evento {de}
   pulo   pulou: não vai fazer {m,q,n,v,modo,f,av}   av=1 faz o giro passar por ela; não conta na meta
   cont   contagem sem acerto nem erro {m,qtd}
   lido   leitura {x:'texto/parte',seg,ok}   ok=1 terminou a parte. Em papel, anotada à mão: {x:'papel',seg,pag,txt,d}   d = o dia, se não foi hoje
   diario linha antiga da planilha {dia,manha,metaManha,feitas,metaDia}
   De cada questão vale só o último destes (txt vazio = tirou):
   nota   anotação do dono {m,q,txt}  com    comentário na versão dele {m,q,txt}
   duv    dúvida para o Claude {m,q,txt}  dres resposta do Claude {de,txt}   cart quer cartão {m,q,val}
   Cadernos dele: cfg de k 'cad.<id>', val = o nome (vazio = excluído), e 'cad.<id>.<código Q>', val = 1 dentro, 0 fora. É cfg, e não um tipo novo,
   para que nenhuma versão, no computador ou no celular, recuse o evento. */
import { proxima, lembranca, intervalo } from './fsrs.js';

export const PROVA = '2027-03-14', INICIO = '2026-12-28';          // INICIO: o dia em que o estudo passou a valer (escolha do dono). Nada de antes se apaga; só o Desempenho conta daqui

/* ------------------------------------------------------------------ datas */
export const p2 = n => String(n).padStart(2, '0');
export function isoLocal(d = new Date()) {
  const o = -d.getTimezoneOffset(), a = Math.abs(o);
  return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + 'T' + p2(d.getHours()) + ':' + p2(d.getMinutes()) + ':' +
    p2(d.getSeconds()) + '.' + String(d.getMilliseconds()).padStart(3, '0') + (o < 0 ? '-' : '+') + p2(Math.floor(a / 60)) + ':' + p2(a % 60);
}
export const diaDe = iso => iso.slice(0, 10);
const utc = k => { const [y, m, d] = k.split('-').map(Number); return Date.UTC(y, m - 1, d) };
export const difDias = (a, b) => Math.round((utc(a) - utc(b)) / 864e5);
export const somaDias = (k, n) => new Date(utc(k) + n * 864e5).toISOString().slice(0, 10);
export const diaSemana = k => new Date(utc(k)).getUTCDay();      // 0 = domingo, 6 = sábado

/* ------------------------------------------------------------------ banco */
const serie = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);

/* O site cola palavras ("CódigoPenal"), perde o hífen ("valendose"), parte palavras ("traba lhista") e quebra a linha no meio da frase. banco/espacos.json diz, caso
   a caso, como fica, e isso entra só na tela: muda espaço, hífen ou quebra de linha, nunca uma letra nem outro sinal (par que mude é ignorado), e o
   texto oficial do banco fica como está. */
export const soLetras = s => s.replace(/<br>|[\s-]+/g, '');
function poeEspacos(q, pares, mapa, doTexto) {
  const bons = p => (p || []).filter(([de, para]) => soLetras(de) === soLetras(para)), troca = p => s => p.reduce((t, [de, para]) => t.split(de).join(para), s), l = bons(pares), f = troca(l), g = troca([...l, ...bons(doTexto)]);
  for (const a of mapa ? [mapa, ...Object.values(mapa.alt || {}), ...Object.values(mapa.itens || {})] : []) if (a.trecho) a.trecho = a.trecho.map(g);          // o trecho pode estar no texto da questão dona
  if (!l.length) return;
  if (q.apoio) q.apoio = f(q.en.slice(0, q.apoio)).length;                                              // onde acaba o texto de apoio anda junto
  q.en = f(q.en); for (const k in q.alt) q.alt[k] = f(q.alt[k]);
  for (const a of mapa ? [...Object.values(mapa.alt || {}), ...Object.values(mapa.itens || {}), mapa.afirma || {}] : []) { if (a.erro) a.erro = a.erro.map(f); if (a.t) a.t = f(a.t) }          // o trecho a pintar tem de continuar igual ao da tela
}

/* m.fora (em banco/materias.json) = as que ele mandou tirar porque não caem no edital {código: motivo}. Elas continuam no banco, mas não entram em caderno,
   volta, meta, revisão, filtro nem total: ficam em m.guardadas e em B.fora, só para ele olhar. A numeração segue a do PDF, com os vazios. Por isso
   m.ultimo (o último número) pode ser maior que m.total (quantas são). */
export function montaBanco(materias, questoes = {}, mapas = {}, espacos = {}, temas = {}) {
  const B = { mats: [], por: {}, q: new Map(), fora: new Map() }; B.acha = k => B.q.get(k) || B.fora.get(k);          // acha = também entre as guardadas
  for (const m of materias) {
    const saiu = q => Object.hasOwn(m.fora || {}, q.q), todas = (questoes[m.id] || []).slice().sort((a, b) => a.n_pdf - b.n_pdf), qs = todas.filter(q => !saiu(q)), guardadas = todas.filter(saiu), vazios = new Set(guardadas.map(q => q.n_pdf));
    /* nums é o caderno inteiro: se só parte dos PDFs chegou, o que falta continua na numeração e é marcado à mão */
    const nums = [...new Set([...serie(1, m.esperado || 0), ...qs.map(q => q.n_pdf)])].filter(n => !vazios.has(n)).sort((a, b) => a - b);
    const x = { ...m, qs, guardadas, tem: qs.length > 0, mapa: mapas[m.id] || {}, porN: new Map(qs.map(q => [q.n_pdf, q])), nums, total: nums.length, ultimo: nums[nums.length - 1] || 0 };
    x.deN = n => x.porN.get(n) || guardadas.find(q => q.n_pdf === n);
    for (const q of todas) { q.m = m.id; poeEspacos(q, espacos[q.q], x.mapa[q.q], espacos[q.texto_de]); const M = saiu(q) ? B.fora : B.q; if (!M.has(q.q)) M.set(q.q, q) }
    x.ass = indiceTemas(qs, (temas || {})[m.id], x.mapa, m.esperado) || indiceAssuntos(qs);
    B.mats.push(x); B.por[m.id] = x;
  }
  return B;
}

/* Texto de apoio: o site imprime o texto só na primeira questão da folha que o usa. No banco, apoio = onde o texto acaba dentro do
   enunciado da dona; texto_de = código da dona, nas outras que dependem dele. */
export const textoDe = (q, B) => { const d = q.texto_de && B.acha(q.texto_de); return d && d.apoio ? d : null };
/* a pergunta em si, sem o texto de apoio na frente: para as listas */
export const perguntaDe = q => textoPuro(q.apoio ? q.en.slice(q.apoio) : q.en).trim();

/* O QConcursos às vezes imprime dois assuntos colados ("Peculato Corrupção passiva").
   Aqui eles são separados, só para o filtro, quando o segundo existe sozinho em outra questão.
   O banco oficial não muda. */
export function separaAssunto(s, voc) {
  let melhor = null;
  for (const k of s.matchAll(/ (?=[A-ZÁÉÍÓÚÂÊÔÃÕÀÇ])/g)) {
    const a = s.slice(0, k.index), b = s.slice(k.index + 1);
    if (!voc.has(b) || /([,;.:]|(^|\s)(e|ou|de|da|do|das|dos|a|o|em|com|contra|por|para|no|na))$/.test(a)) continue;
    const nota = (voc.has(a) ? 1000 : 0) + b.length;
    if (!melhor || nota > melhor.nota) melhor = { nota, a, b };
  }
  return melhor ? [...separaAssunto(melhor.a, voc), melhor.b] : [s];
}

/* Árvore de dois níveis: o assunto que abre a lista da questão é o tema; os seguintes ficam dentro dele. */
export function indiceAssuntos(qs) {
  const voc = new Set(qs.flatMap(q => q.assuntos)), memo = new Map();
  for (const s of [...voc]) { const outros = new Set(voc); outros.delete(s); const p = separaAssunto(s, outros); if (p.length > 1) { voc.delete(s); memo.set(s, p) } }
  const partes = q => [...new Set(q.assuntos.flatMap(s => memo.get(s) || [s]))];
  const listas = qs.map(q => [q, partes(q)]), temas = new Set(listas.map(([, l]) => l[0]).filter(Boolean));
  const votos = new Map(), total = new Map(), deQ = new Map();
  for (const [q, l] of listas) {
    let pai = l[0]; const comFilho = new Set();
    for (const a of l) {
      total.set(a, (total.get(a) || 0) + 1);
      if (temas.has(a)) { pai = a; continue }
      comFilho.add(pai);
      const v = votos.get(a) || votos.set(a, new Map()).get(a); v.set(pai, (v.get(pai) || 0) + 1);
    }
    deQ.set(q.q, { todos: l, folhas: l.filter(a => !comFilho.has(a)) });
  }
  const pai = new Map([...votos].map(([a, v]) => [a, [...v].sort((x, y) => y[1] - x[1])[0][0]]));
  const ord = (a, b) => total.get(b) - total.get(a) || a.localeCompare(b, 'pt');
  const arvore = [...temas].sort(ord).map(t => ({ nome: t, total: total.get(t), filhos: [...pai].filter(([, p]) => p === t).map(([a]) => a).sort(ord).map(a => ({ nome: a, total: total.get(a) })) }));
  return { arvore, deQ, pai };
}

/* Caderno inteiro no mapa: no lugar dos assuntos do site valem os temas do edital (banco/temas.json), sozinho, sem mexer aqui.
   Tema de cima e, dentro dele, tudo o que está abaixo, na ordem da lei; tema sem nenhuma questão não aparece.
   todos e folhas = os temas da questão inteira, com os que só aparecem em alternativa; foco = os da questão em si, para o Desempenho.
   Questão acrescentada depois da última do caderno e ainda sem mapa fica em SEM_TEMA. Falta mapa em alguma das outras: devolve null. */
export const SEM_TEMA = 'Ainda sem tema';
export function indiceTemas(qs, temas, mapa, esperado = 0) {
  const lista = [], por = new Map(), vezes = new Map(), deQ = new Map();
  const desce = (l, raiz, pai) => { for (const t of l) { const x = { id: t.id, nome: t.nome, pai: pai && pai.nome, art: raiz && (t.arts || []).length === 1 ? t.arts[0].split(' ').pop() : '', total: 0, dentro: 0 }; x.raiz = raiz || x; lista.push(x); por.set(t.id, x); vezes.set(t.nome, (vezes.get(t.nome) || 0) + 1); desce(t.filhos || [], x.raiz, t) } };
  desce([...temas || [], { id: SEM_TEMA, nome: SEM_TEMA }]);
  const doMapa = q => ((mapa[q.q] || {}).temas || []).filter(i => por.has(i)), sem = qs.filter(q => !doMapa(q).length);
  if (sem.length === qs.length || sem.some(q => !(esperado && q.n_pdf > esperado))) return null;
  for (const x of lista) { if (vezes.get(x.nome) > 1 && x.pai) x.nome += ` (${x.pai})` }          // "Disposições gerais" existe em vários lugares
  for (const q of qs) {
    const ids = doMapa(q), ts = [...new Set(ids.length ? ids : [SEM_TEMA])].map(i => por.get(i)), todos = ts.map(t => t.nome);
    for (const t of ts) t.total++; for (const r of new Set(ts.map(t => t.raiz))) r.dentro++;
    deQ.set(q.q, { todos, folhas: todos, foco: todos.slice(0, (mapa[q.q] || {}).principal || todos.length) });
  }
  const arvore = lista.filter(t => t.raiz === t && t.dentro).map(r => ({ nome: r.nome, total: r.dentro, filhos: lista.filter(t => t.raiz === r && t !== r && t.total).map(t => ({ nome: t.nome, total: t.total, art: t.art })) }));
  return { arvore, deQ, doMapa: true };
}
/* a escolha guardada ainda serve? Quando a lista de um caderno muda (do site para os temas), a escolha antiga não quer dizer mais nada */
export const escolhaVale = (m, fc) => { const l = [...fc.fora || [], ...fc.assuntos || []], tem = new Set(m.ass.arvore.flatMap(t => [t.nome, ...t.filhos.map(f => f.nome)])); return l.length > 0 && l.every(n => tem.has(n)) };

/* ------------------------------------------------------------------ estado, a partir dos eventos */
export function monta(eventos, B) {
  const unicos = new Map(), fora = new Set(), chute = new Set();
  for (const e of eventos) if (e && e.id && !unicos.has(e.id)) { unicos.set(e.id, e); if (e.t === 'anula') fora.add(e.de) }
  const L = [...unicos.values()].filter(e => e.t !== 'anula' && !fora.has(e.id)).map((e, i) => [Date.parse(e.em) || 0, i, e]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]);
  for (const e of L) if (e.t === 'chute') chute.add(e.de);
  const S = { resp: [], fichas: new Map(), pos: new Map(), corte: new Map(), cfg: {}, cont: [], diario: [], pulos: new Map(), notas: new Map(), coms: new Map(), duvidas: new Map(), cartoes: new Map(), lidos: new Map(), leitura: new Map(), papel: [], cadernos: new Map() }, resposta = new Map();
  for (const e of L) {
    if (e.t === 'r') {
      const r = { ...e, dia: diaDe(e.em), k: chaveDe(e, B), chute: chute.has(e.id) };
      S.resp.push(r); anota(S.fichas, r); S.pulos.delete(r.k);
      if (e.av) S.pos.set(e.m + '|' + (e.f || ''), { v: e.v || 1, n: e.n });
    } else if (e.t === 'pos') { S.pos.set(e.m + '|' + (e.f || ''), { v: e.v || 1, n: e.n }); if (!e.f) S.corte.set(e.m, Date.parse(e.em) || 0) }
    else if (e.t === 'cfg') { if (/^cad\./.test(e.k)) noCaderno(S.cadernos, e); else S.cfg[e.k] = e.val }
    else if (e.t === 'cont') S.cont.push({ ...e, dia: diaDe(e.em) });
    else if (e.t === 'diario') S.diario.push(e);
    else if (e.t === 'pulo') {
      const k = chaveDe(e, B), antes = S.pulos.get(k); S.pulos.delete(k); S.pulos.set(k, { ...e, k, dia: diaDe(e.em), lista: !REVISAO.includes(e.modo) || !!(antes && antes.lista) });
      if (e.av) S.pos.set(e.m + '|' + (e.f || ''), { v: e.v || 1, n: e.n });
    }
    else if (e.t === 'dres') resposta.set(e.de, e);
    else if (e.t === 'lido') { const d = e.d || diaDe(e.em); S.leitura.set(d, (S.leitura.get(d) || 0) + (Number(e.seg) || 0)); if (e.x === 'papel') S.papel.push({ ...e, dia: d, seg: Number(e.seg) || 0, pag: Number(e.pag) || 0 }); if (e.ok) { S.lidos.delete(e.x); S.lidos.set(e.x, { ...e, dia: d }) } }
    else if (GUARDA[e.t]) { const M = S[GUARDA[e.t]], k = chaveDe(e, B); M.delete(k); if (e.t === 'cart' ? e.val : e.txt) M.set(k, { ...e, k, dia: diaDe(e.em) }) }
  }
  for (const k of B.fora.keys()) for (const M of [S.fichas, S.pulos, S.cartoes]) M.delete(k);          // guardada não volta em revisão, erro nem cartão; o que ele respondeu continua valendo no dia
  for (const d of S.duvidas.values()) { const x = resposta.get(d.id); if (x) d.resposta = { txt: x.txt, dia: diaDe(x.em) } }
  return S;
}
const REVISAO = ['lembrar', 'erros', 'teimosas'];
/* puladas: as que ele deixou para trás e ainda não respondeu. Pular uma na revisão não entra aqui: só dispensa por hoje */
export const puladas = (S, id) => [...S.pulos.values()].filter(p => p.lista && (!id || p.m === id));
const pulouHoje = (S, k, hoje) => { const p = S.pulos.get(k); return !!p && p.dia === hoje };
const GUARDA = { nota: 'notas', com: 'coms', duv: 'duvidas', cart: 'cartoes' };

/* a questão é o código Q; sem código, vale o número no caderno (marcadas à mão antes de o PDF chegar) */
export function chaveDe(e, B) {
  if (e.q) return e.q;
  const q = B.por[e.m] && B.por[e.m].deN(e.n);
  return q ? q.q : e.m + ':' + e.n;
}

/* ------------------------------------------------------------------ cadernos dele: um nome e as questões, na ordem em que entraram */
function noCaderno(M, e) {
  const [, id, q] = e.k.split('.'), c = M.get(id) || M.set(id, { id, nome: '', qs: [], em: '' }).get(id); c.em = e.em;
  if (!q) c.nome = String(e.val || ''); else { c.qs = c.qs.filter(x => x !== q); if (e.val) c.qs.push(q) }
}
/* os que existem, o mexido por último primeiro. Questão guardada (fora do edital) não aparece */
export const cadernosDele = (S, B) => [...S.cadernos.values()].filter(c => c.nome).map((c, i) => [c, i]).sort(([a, i], [b, j]) => (Date.parse(b.em) || 0) - (Date.parse(a.em) || 0) || j - i).map(([c]) => ({ ...c, qs: c.qs.filter(q => B.q.has(q)) }));
/* o que ele digitou vira nome: sem espaço sobrando e com no máximo 60 letras */
export const nomeLimpo = t => String(t || '').replace(/\s+/g, ' ').trim().slice(0, 60).trim();
/* a pequena pesquisa: primeiro o nome igual, depois os que começam com o que ele digitou, os que têm uma palavra que começa assim e os que só contêm.
   igual = já existe um com esse nome, com ou sem acento e maiúscula */
export function procuraCaderno(l, t) {
  const x = semAcento(nomeLimpo(t)); if (!x) return { achados: l, igual: null };
  const nota = c => { const n = semAcento(c.nome); return n === x ? 0 : n.startsWith(x) ? 1 : n.split(/[^a-z0-9]+/).some(p => p.startsWith(x)) ? 2 : n.includes(x) ? 3 : 9 };
  return { achados: l.map((c, i) => [nota(c), i, c]).filter(y => y[0] < 9).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(y => y[2]), igual: l.find(c => semAcento(c.nome) === x) || null };
}

/* ficha da questão. erro = dia do último erro; diasErro = em quantos dias diferentes errou;
   depois = em quantos dias diferentes acertou depois do último erro (no mesmo dia do erro não vale, no chute também não) */
function anota(F, r) {
  const f = F.get(r.k) || F.set(r.k, { k: r.k, m: r.m, n: r.n, vezes: 0, certas: 0, erradas: 0, mem: null, ult: null, hist: [], erro: '', diasErro: 0, certo: '', depois: 0 }).get(r.k), sabe = r.ok && !r.chute;
  f.vezes++; r.ok ? f.certas++ : f.erradas++; f.hist.push(r);
  if (!r.ok) { if (r.dia !== f.erro) f.diasErro++; f.erro = r.dia; f.certo = ''; f.depois = 0 }
  else if (sabe && f.erro && r.dia > f.erro && r.dia !== f.certo) { f.certo = r.dia; f.depois++ }
  f.mem = proxima(f.mem, sabe ? 3 : 1, f.ult ? difDias(r.dia, f.ult.dia) : 0);
  f.ult = r; f.vence = somaDias(r.dia, espalha(intervalo(f.mem.S), r.k));
}

/* número de 0 a 1, sempre o mesmo para o mesmo texto: dá igual no computador e no celular */
export function sorte(s) {
  let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return ((h ^ h >>> 16) >>> 0) / 4294967296;
}
/* espalha um pouco a data de volta, como o Anki: sem isso, as que foram feitas juntas voltariam todas no mesmo dia */
export function espalha(dias, k) {
  if (dias < 3) return dias;
  let d = 1; for (const [a, b, x] of [[2.5, 7, 0.15], [7, 20, 0.1], [20, Infinity, 0.05]]) d += x * Math.max(0, Math.min(dias, b) - a);
  const min = Math.max(2, Math.round(dias - d)), max = Math.round(dias + d); return min + Math.floor(sorte(k) * (max - min + 1));
}

export const emErro = f => !!f && !!f.erro && !f.depois;                       // só sai com acerto em outro dia
export const teimosa = f => !!f && f.diasErro >= 3 && f.depois < 2;              // errou em 3 dias diferentes; sai com 2 acertos em dias diferentes
export const firme = f => !!f && intervalo(f.mem.S) >= 21;                       // lembraria daqui a 3 semanas
export const paraRever = (f, hoje) => !!f && f.vence <= hoje;
/* a resposta é do caderno em ordem (ou marcada à mão na meta)? Só essa conta na meta. Recorte de assunto ou banca é parte livre */
export const naMeta = r => r.modo === 'mao' || !r.f && !!(r.av || r.g);

/* ------------------------------------------------------------------ giro */
const voltaDe = (S, m) => (comecar(S, m) || { v: 1 }).v;

/* Já respondida nesta volta do caderno, em qualquer aba ou aparelho? Então a meta passa por cima dela, e ela só volta na volta seguinte
   (pedido do dono em 28/12: na meta, nada repetido). Se ele mudou o "Começar na" à mão, só vale o que respondeu depois disso. */
export function feitaNaVolta(S, m, n, v = 1) {
  const q = m.porN.get(n), f = S.fichas.get(q ? q.q : m.id + ':' + n), corte = S.corte.get(m.id) || 0;
  return !!f && f.hist.some(r => (r.v || 1) === v && Date.parse(r.em) > corte);
}

/* onde começar: a questão seguinte à última respondida (ou pulada) no giro, sem as que ele já fez por fora nesta volta; no fim, volta para a primeira e conta mais uma volta.
   segue = recorte que tira assuntos do caderno: vale o ponto mais adiante, o dele ou o do caderno */
const maisAdiante = (a, b) => !a || b && (b.v > a.v || b.v === a.v && b.n > a.n) ? b : a;
export function comecar(S, m, f = '', nums = m.nums, segue = false) {
  if (!nums.length) return null;
  const seu = S.pos.get(m.id + '|' + f), p = (segue ? maisAdiante(seu, S.pos.get(m.id + '|')) : seu) || { v: 1, n: 0 };
  let i = nums.findIndex(n => n > p.n), v = p.v;
  if (i < 0) { i = 0; v++ }
  if (!f) for (let k = 0; k < nums.length && feitaNaVolta(S, m, nums[i], v); k++) if (++i >= nums.length) { i = 0; v++ }
  return { v, n: nums[i], i, total: nums.length, parou: p.n };
}

/* filtro de um caderno: {assuntos:[] ou fora:[], modo, banca:''|'vunesp'|'tjsp'}
   assuntos  só estes.        modo 'algum': basta tratar de um deles | 'so': tudo o que a questão trata está entre eles
   fora      tudo menos estes. modo 'so': sai toda questão que trate de um deles | 'algum': sai só a que não trata de mais nada */
export function filtra(m, fc = {}) {
  const abre = l => { if (!(l || []).length) return null; const s = new Set(l); for (const t of m.ass.arvore) if (s.has(t.nome)) for (const x of t.filhos) s.add(x.nome); return s };
  const fora = abre(fc.fora), aceita = fora ? null : abre(fc.assuntos);
  return m.qs.filter(q => {
    if (fc.banca === 'vunesp' && q.banca !== 'VUNESP') return false;
    if (fc.banca === 'tjsp' && !/TJ-SP - Escrevente/.test(q.prova)) return false;
    const a = m.ass.deQ.get(q.q);
    if (fora) return fc.modo === 'algum' ? !a.folhas.length || a.folhas.some(x => !fora.has(x)) : !a.todos.some(x => fora.has(x));
    if (!aceita) return true;
    return fc.modo === 'so' ? a.folhas.length > 0 && a.folhas.every(x => aceita.has(x)) : a.todos.some(x => aceita.has(x));
  });
}
/* cada recorte tem o seu próprio "começar na"; o giro do caderno inteiro é o recorte vazio */
export const assinatura = (fc = {}) => { const t = (fc.fora || []).length ? 'fora' : 'assuntos', l = fc[t] || [], so = fc.modo === 'so'; return [l.length ? (t === 'fora' ? (fc.modo === 'algum' ? 'menos-so:' : 'menos:') : so ? 'so:' : 'algum:') + l.slice().sort().join('|') : '', fc.banca || ''].filter(Boolean).join(';') };

/* Giro inteligente: 1º as que errou; depois, de cada três, duas que está para esquecer e uma que nunca
   respondeu; por fim as outras, da menos lembrada para a mais lembrada. As de hoje, feitas ou puladas, ficam por último. */
export function ordemInteligente(S, m, qs, hoje) {
  const erro = [], rever = [], nunca = [], resto = [], dehoje = [], fx = q => S.fichas.get(q.q);
  for (const q of qs) {
    const f = fx(q);
    if (!f) nunca.push(q); else if (f.ult.dia === hoje || pulouHoje(S, q.q, hoje)) dehoje.push(q); else if (emErro(f) || f.ult.chute) erro.push(q); else if (paraRever(f, hoje)) rever.push(q); else resto.push(q);
  }
  const R = q => lembranca(fx(q).mem.S, difDias(hoje, fx(q).ult.dia)), porR = (a, b) => R(a) - R(b) || a.n_pdf - b.n_pdf;
  erro.sort((a, b) => fx(b).erradas - fx(a).erradas || porR(a, b)); rever.sort(porR); resto.sort(porR);
  dehoje.sort((a, b) => Number(fx(a).ult.ok) - Number(fx(b).ult.ok) || porR(a, b));
  const p = (S.pos.get(m.id + '|') || { n: 0 }).n; nunca.sort((a, b) => Number(S.pulos.has(a.q)) - Number(S.pulos.has(b.q)) || Number(a.n_pdf <= p) - Number(b.n_pdf <= p) || a.n_pdf - b.n_pdf);
  const meio = []; let i = 0, j = 0;
  while (i < rever.length || j < nunca.length) { for (let k = 0; k < 2 && i < rever.length; k++) meio.push([rever[i++], 'rever']); if (j < nunca.length) meio.push([nunca[j++], 'nunca']) }
  return [...erro.map(q => [q, 'erro']), ...meio, ...resto.map(q => [q, 'firme']), ...dehoje.map(q => [q, 'hoje'])];
}

/* Escolhe as questões de UM caderno. qtd 0 = todas.
   que:   'giro' todas | 'erros' as em erro | 'novas' as nunca respondidas, com as que já pulou no fim | 'puladas' as que pulou
   ordem: 'ordem' de onde parou, e só esta anda o ponto (nos erros, nas novas e nas puladas, pela numeração)
          'inteligente' as que mais precisa acertar, mostradas pela numeração | 'misto' sorteadas, fora de ordem */
export function escolhe(S, m, { que = 'giro', ordem = 'ordem', fc = {}, qtd = 0, hoje }) {
  const qs = filtra(m, fc), f = assinatura(fc), lim = qtd > 0 ? qtd : Infinity, volta = voltaDe(S, m), fx = q => S.fichas.get(q.q), vez = hoje + S.resp.length;
  const item = (q, x) => ({ m: m.id, q: q.q, n: q.n_pdf, v: volta, f: '', av: 0, ...x }), porNum = l => l.sort((a, b) => a.n - b.n), sort = q => sorte(q.q + vez);
  const sai = l => ordem === 'misto' ? l.sort((a, b) => sort(a) - sort(b)) : porNum(l);
  const pu = q => S.pulos.get(q.q), hj = q => Number(pulouHoje(S, q.q, hoje));
  if (que === 'erros') return sai(qs.filter(q => emErro(fx(q))).sort((a, b) => hj(a) - hj(b) || fx(b).erradas - fx(a).erradas || a.n_pdf - b.n_pdf).slice(0, lim).map(q => item(q, { por: 'erro' })));
  if (que === 'novas' || que === 'puladas') {
    const nova = que === 'novas', l = qs.filter(q => nova ? !fx(q) : pu(q) && pu(q).lista);
    return sai(l.sort((a, b) => (nova ? Number(!!pu(a)) - Number(!!pu(b)) : 0) || (ordem === 'misto' ? sort(a) - sort(b) : a.n_pdf - b.n_pdf)).slice(0, lim).map(q => item(q, { por: nova ? 'nunca' : 'pulada' })));
  }
  if (ordem === 'misto') { const ja = q => Math.max(hj(q), Number(!!fx(q) && fx(q).ult.dia === hoje)); return qs.slice().sort((a, b) => ja(a) - ja(b) || sort(a) - sort(b)).slice(0, lim).map(q => item(q)) }
  if (ordem === 'inteligente') return porNum(ordemInteligente(S, m, qs, hoje).slice(0, lim).map(([q, por]) => item(q, { por })));
  const l = f ? qs.map(q => q.n_pdf) : m.nums, c = comecar(S, m, f, l, (fc.fora || []).length > 0); if (!c) return [];
  const itens = [];                                                              // para na primeira que ainda não veio em PDF
  for (let k = 0; k < l.length && itens.length < lim; k++) {
    const j = c.i + k, n = l[j % l.length], v = c.v + Math.floor(j / l.length); if (!f && feitaNaVolta(S, m, n, v)) continue;
    const q = m.porN.get(n); if (!q) break; itens.push(item(q, { v, f, av: 1 }));
  }
  return itens;
}
/* Pulou uma do caderno em ordem: entra no lugar dela a seguinte à última deste caderno no bloco, para fechar a quantidade pedida.
   Não traz o que já está no bloco, o que foi pulado nele nem o que ele já fez por fora nesta volta; se a próxima ainda não veio em PDF, não entra nada. */
export function substituta(m, itens, it, pulou = [], fc = {}, S = null) {
  const l = it.f ? filtra(m, fc).map(q => q.n_pdf) : m.nums, seus = itens.filter(x => x.m === it.m && x.av && (x.f || '') === (it.f || '')), u = seus[seus.length - 1], de = u ? l.findLastIndex(n => n <= u.n) : -1; if (de < 0) return null;
  let k = 1; const v = () => (u.v || 1) + Math.floor((de + k) / l.length); if (S && !it.f) while (k < l.length && feitaNaVolta(S, m, l[(de + k) % l.length], v())) k++;
  const q = m.porN.get(l[(de + k) % l.length]); return !q || pulou.includes(q.q) || seus.some(x => x.q === q.q) ? null : { ...u, q: q.q, n: q.n_pdf, v: v() };
}

/* Revisão, "Para lembrar": todas as matérias juntas, a de menor chance de lembrar primeiro. Não há limite:
   qtd só diz o tamanho do bloco. As respondidas hoje esperam (no mesmo dia, repetir quase não fixa), e as puladas hoje também. */
export function paraLembrar(S, B, hoje, qtd = 0) {
  const l = [], V = new Map(B.mats.map(m => [m.id, voltaDe(S, m)]));
  for (const f of S.fichas.values()) { const q = B.q.get(f.k); if (q && f.ult.dia !== hoje && !pulouHoje(S, f.k, hoje)) l.push([lembranca(f.mem.S, difDias(hoje, f.ult.dia)), { m: q.m, q: q.q, n: q.n_pdf, v: V.get(q.m), f: '', av: 0, por: 'lembrar' }]) }
  l.sort((a, b) => a[0] - b[0] || (a[1].q < b[1].q ? -1 : 1));
  return intercala((qtd > 0 ? l.slice(0, qtd) : l).map(x => x[1]));
}
/* fila sem duas seguidas da mesma matéria, quando der, mexendo o mínimo na ordem */
export function intercala(l) {
  const falta = new Map(), sai = []; l = l.slice(); for (const x of l) falta.set(x.m, (falta.get(x.m) || 0) + 1);
  for (let ant = ''; l.length;) {
    const muita = [...falta].find(([m, n]) => m !== ant && n > l.length / 2);     // ocupa mais da metade: sai agora, senão sobra junta no fim
    const x = l.splice(Math.max(0, l.findIndex(y => muita ? y.m === muita[0] : y.m !== ant)), 1)[0]; sai.push(x); ant = x.m; falta.set(ant, falta.get(ant) - 1);
  }
  return sai;
}

/* ------------------------------------------------------------------ metas */
export const METAS = {
  manha: { port: 10, info: 7, const: 4, pcivil: 4, ppenal: 4, penal: 5, normas: 5, estat: 3, impro: 2, mat: 2, rlm: 0, pcd: 1, jecrim: 1, jec: 1, jefaz: 1 },
  dia: { port: 40, info: 30, const: 15, pcivil: 18, ppenal: 18, penal: 20, normas: 20, estat: 12, impro: 10, mat: 8, rlm: 0, pcd: 5, jecrim: 2, jec: 1, jefaz: 1 },
  dia200: { port: 40, info: 30, const: 15, pcivil: 18, ppenal: 18, penal: 20, normas: 20, estat: 12, impro: 10, mat: 4, rlm: 4, pcd: 5, jecrim: 2, jec: 1, jefaz: 1 }
};
export const metasDe = S => ({ tipo: S.cfg.meta === 'dia200' ? 'dia200' : 'manha50', manha: { ...METAS.manha, ...S.cfg['metas.manha'] }, dia: { ...METAS.dia, ...S.cfg['metas.dia'] }, dia200: { ...METAS.dia200, ...S.cfg['metas.dia200'] } });

/* Em que ordem a meta passa pelas matérias. Pedido do dono em 20/12: as mais densas no começo, Português e Informática, e Matemática
   por último. Em "Mudar a ordem" ele monta a dele (cfg metas.ordem). Matéria fora da lista vai para o fim. */
export const ORDEM_META = ['port', 'info', 'penal', 'ppenal', 'pcivil', 'const', 'normas', 'estat', 'impro', 'pcd', 'jec', 'jefaz', 'jecrim', 'rlm', 'mat'];
export function naOrdem(S, B) {
  const sua = S.cfg['metas.ordem'], l = Array.isArray(sua) && sua.length ? sua : ORDEM_META, i = m => { const k = l.indexOf(m.id); return k < 0 ? l.length : k };
  return B.mats.slice().sort((a, b) => i(a) - i(b));
}

/* Cada matéria só conta até a sua cota; o que passar é extra. Manhã primeiro, depois o resto do dia.
   Só entra o caderno em ordem; revisão, erros e livre somam em "fora" (fora da meta). */
export function placar(S, B, dia) {
  const M = metasDe(S), direto = M.tipo === 'dia200', feitas = {}, P = { tipo: M.tipo, por: {}, manha: { f: 0, t: 0 }, resto: { f: 0, t: 0 }, dia: { f: 0, t: 0 }, extras: 0, total: 0, fora: 0 };
  for (const r of S.resp) if (r.dia === dia) { if (naMeta(r)) feitas[r.m] = (feitas[r.m] || 0) + 1; else P.fora++ }
  for (const c of S.cont) if (c.dia === dia) feitas[c.m] = (feitas[c.m] || 0) + c.qtd;
  for (const m of B.mats) {
    const f = feitas[m.id] || 0, tm = direto ? 0 : Math.max(0, M.manha[m.id] || 0), td = Math.max(tm, (direto ? M.dia200 : M.dia)[m.id] || 0);
    const x = P.por[m.id] = { f, manha: { f: Math.min(f, tm), t: tm }, resto: { f: Math.min(Math.max(0, f - tm), td - tm), t: td - tm }, dia: { f: Math.min(f, td), t: td }, extra: Math.max(0, f - td) };
    for (const k of ['manha', 'resto', 'dia']) { P[k].f += x[k].f; P[k].t += x[k].t }
    P.extras += x.extra; P.total += f;
  }
  return P;
}

/* das próximas do caderno, quantas já dá para responder aqui (as outras ainda são no QConcursos) */
export const seguidas = (S, m, qtd, hoje) => escolhe(S, m, { qtd, hoje }).length;

/* o bloco da meta: o que falta em cada matéria, na ordem da meta, e cada caderno sempre em ordem e de onde parou */
export function blocoMeta(S, B, hoje, parte, so) {
  const P = placar(S, B, hoje), itens = [], fora = [];
  for (const m of naOrdem(S, B)) {
    if (so && m.id !== so) continue;
    const falta = P.por[m.id][parte].t - P.por[m.id][parte].f; if (falta <= 0) continue;
    const aqui = seguidas(S, m, falta, hoje); itens.push(...escolhe(S, m, { qtd: falta, hoje })); if (aqui < falta) fora.push({ m: m.id, falta: falta - aqui });
  }
  return { itens, fora };
}

/* ------------------------------------------------------------------ desempenho */
/* matérias que não entram no tempo médio: o dono escolhe em Ajustes ou no Relatório. De fábrica, Matemática: ele não soma o tempo dela (pedido de 28/12) */
export const foraDoTempo = S => new Set(Array.isArray(S.cfg['tempo.fora']) ? S.cfg['tempo.fora'] : ['mat']);
export const noPeriodo = (dia, per, hoje) => per === 'tudo' || (per === 'hoje' ? dia === hoje : per === 'valendo' ? dia >= INICIO && dia <= hoje : dia <= hoje && difDias(hoje, dia) < Number(per));
export const pct = (a, t) => t ? Math.round(100 * a / t) : 0;

export function resumo(S, per, hoje, m) {
  const semRelogio = m ? new Set() : foraDoTempo(S), x = { certas: 0, erradas: 0, sem: 0, seg: 0, comTempo: 0, chutes: 0, fora: 0 };
  for (const r of S.resp) if ((!m || r.m === m) && noPeriodo(r.dia, per, hoje)) { r.ok ? x.certas++ : x.erradas++; if (!naMeta(r)) x.fora++; if (r.chute) x.chutes++; if (r.seg && !semRelogio.has(r.m)) { x.seg += r.seg; x.comTempo++ } }
  for (const c of S.cont) if ((!m || c.m === m) && noPeriodo(c.dia, per, hoje)) x.sem += c.qtd;
  x.resp = x.certas + x.erradas; x.total = x.resp + x.sem; x.pct = pct(x.certas, x.resp);
  return x;
}
export function porDia(S, dias, m) {
  const M = new Map(dias.map(d => [d, { dia: d, certas: 0, erradas: 0, sem: 0 }]));
  for (const r of S.resp) if (M.has(r.dia) && (!m || r.m === m)) M.get(r.dia)[r.ok ? 'certas' : 'erradas']++;
  for (const c of S.cont) if (M.has(c.dia) && (!m || c.m === m)) M.get(c.dia).sem += c.qtd;
  return [...M.values()];
}
export const porMateria = (S, B, per, hoje) => B.mats.map(m => ({ m, ...resumo(S, per, hoje, m.id) }));

export function porAssunto(S, B, per, hoje, id) {
  const M = new Map();
  for (const r of S.resp) {
    const q = B.q.get(r.k); if (!q || (id && q.m !== id) || !noPeriodo(r.dia, per, hoje)) continue;
    const d = B.por[q.m].ass.deQ.get(q.q);
    for (const a of d.foco || d.folhas) {                 // com o mapa, só o assunto da questão em si: o que só aparece em alternativa não conta
      const k = q.m + '|' + a, x = M.get(k) || M.set(k, { m: q.m, nome: a, certas: 0, erradas: 0 }).get(k);
      r.ok ? x.certas++ : x.erradas++;
    }
  }
  return [...M.values()].map(x => ({ ...x, resp: x.certas + x.erradas, pct: pct(x.certas, x.certas + x.erradas) })).sort((a, b) => b.erradas - a.erradas || a.pct - b.pct);
}
/* com o mapa (Etapa 2): que armadilha e que artigo mais derrubam, pela alternativa errada que foi marcada */
export const porArmadilha = (S, B, per, hoje) => armadilhas(S.resp.filter(r => noPeriodo(r.dia, per, hoje)), B);
export function armadilhas(l, B) {
  const tec = new Map(), art = new Map(), soma = (M, k, m) => { if (k) { const x = M.get(k) || M.set(k, { nome: k, m, n: 0 }).get(k); x.n++ } };
  for (const r of l) {
    const q = B.q.get(r.k); if (r.ok || !q || !r.alt) continue;
    const a = ((B.por[q.m].mapa[q.q] || {}).alt || {})[r.alt]; if (!a) continue;
    soma(tec, a.tec, q.m); for (const x of new Set((a.art || []).map(y => y.split(', ')[0]))) soma(art, x, q.m);
  }
  const o = M => [...M.values()].sort((a, b) => b.n - a.n);
  return { tec: o(tec), art: o(art) };
}
/* só o caderno em ordem: revisão e erros misturariam as voltas */
export function porVolta(S, id) {
  const M = new Map();
  for (const r of S.resp) if (r.m === id && naMeta(r)) { const v = r.v || 1, x = M.get(v) || M.set(v, { v, certas: 0, erradas: 0 }).get(v); r.ok ? x.certas++ : x.erradas++ }
  return [...M.values()].sort((a, b) => a.v - b.v).map(x => ({ ...x, resp: x.certas + x.erradas, pct: pct(x.certas, x.certas + x.erradas) }));
}
export function porHora(S, per, hoje) {
  const H = Array.from({ length: 24 }, (_, h) => ({ h, certas: 0, erradas: 0 }));
  for (const r of S.resp) if (noPeriodo(r.dia, per, hoje)) H[Number(r.em.slice(11, 13))][r.ok ? 'certas' : 'erradas']++;
  return H;
}
/* erros em aberto: só sai com acerto em outro dia; errou de novo, fica e sobe. "desde" olha o dia do último erro */
export const errosAbertos = (S, desde) => [...S.fichas.values()].filter(f => emErro(f) && (!desde || f.erro >= desde)).sort((a, b) => b.erradas - a.erradas || a.n - b.n);
export const teimosas = S => [...S.fichas.values()].filter(teimosa).sort((a, b) => b.diasErro - a.diasErro || a.depois - b.depois || b.erradas - a.erradas || a.n - b.n);
/* por matéria: quantas firmes, quantas já respondidas, de quantas */
export const firmes = (S, B) => B.mats.map(m => { const l = [...S.fichas.values()].filter(f => f.m === m.id); return { m, firmes: l.filter(firme).length, vistas: l.length, total: m.total } });
/* quantas questões chegam na hora de rever em cada um dos próximos dias (o que já passou não entra: não é dívida) */
export const previsao = (S, hoje, n = 7) => Array.from({ length: n }, (_, i) => { const dia = somaDias(hoje, i + 1); let q = 0; for (const f of S.fichas.values()) if (f.vence === dia) q++; return { dia, certas: 0, erradas: 0, sem: q } });
export const maisErradas = S => [...S.fichas.values()].filter(f => f.erradas >= 2).sort((a, b) => b.erradas - a.erradas || a.certas - b.certas || a.n - b.n);

/* aviso da revisão de erros: sábado, ou a cada 3 ou 15 dias, até ele dispensar */
export function avisoRevisao(S, hoje) {
  const c = S.cfg.avisoRevisao || 'sabado'; if (c === 'nunca') return null;
  const dias = c === 'sabado' ? 7 : Number(c), marco = c === 'sabado' ? somaDias(hoje, -((diaSemana(hoje) + 1) % 7)) : somaDias(hoje, -(((difDias(hoje, '2026-12-12') % dias) + dias) % dias));
  if ((S.cfg['avisoRevisao.visto'] || '') >= marco) return null;
  const l = errosAbertos(S, somaDias(hoje, -dias)); return l.length ? { dias, lista: l } : null;
}
/* aviso da prova: uma vez por semana, no sábado; no último mês, todo dia */
export function avisoProva(S, hoje) {
  const faltam = difDias(PROVA, hoje); if (faltam < 0) return null;
  const marco = faltam <= 31 ? hoje : somaDias(hoje, -((diaSemana(hoje) + 1) % 7));
  return (S.cfg['avisoProva.visto'] || '') >= marco ? null : { faltam };
}

/* ------------------------------------------------------------------ busca */
export const semAcento = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const textoPuro = s => s.replace(/<br>/g, ' ').replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
export function busca(qs, t) {
  t = semAcento(t.trim()); if (!t) return qs;
  if (/^\d+$/.test(t)) return qs.filter(q => String(q.n_pdf) === t || q.q === 'Q' + t);
  const ps = t.split(/\s+/);
  return qs.filter(q => { const x = q._t || (q._t = semAcento(textoPuro([q.q, q.en, ...Object.values(q.alt), ...q.assuntos, q.prova].join(' ')))); return ps.every(p => x.includes(p)) });
}
