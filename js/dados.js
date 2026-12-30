/* dados.js do celular: entra no lugar do dados.js do computador, com os mesmos nomes. Aqui não há programa ligado atrás: as questões e as
   respostas moram no próprio aparelho (IndexedDB) e as imagens, no Cache. Tudo chega trancado, do endereço em que o aplicativo foi publicado.
   Cada resposta é gravada na hora. A ida e volta com o computador fica por conta de sinc.js, quando houver a chave do GitHub. */
import { isoLocal } from './nucleo.js';
import { abreCofre, chaveDe, abre as destrancaPacote, texto } from './cofre.js';
import { sincroniza } from './sinc.js';
import { fazZip, leZip } from './zip.js';

let bd = null, avisa = () => { }, chegou = () => { }, voltou = () => { }, ultimoMs = 0, ponte = null, chave = null;
export const D = { nome: '', eventos: [], materias: [], questoes: {}, mapas: {}, temas: {}, leis: {}, espacos: {}, leitura: null, novos: [], copias: [], ruins: 0, raiz: '', ligado: true, guardado: false, celular: true, versao: '', sinc: null, nova: false, pende: 0 };
const IMAGENS = 'aprovacao-imagens', GERAL = 'aprovacao-geral', BASE = location.href.split(/[?#]/)[0], TIPOS = new Set(['r', 'pos', 'cfg', 'chute', 'anula', 'pulo', 'cont', 'diario', 'cart', 'nota', 'com', 'duv', 'dres', 'lido']);

/* ---------------------------------------------------------------- o banco do aparelho */
const abreBd = () => new Promise((ok, no) => {
  const r = indexedDB.open('aprovacao-celular', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('eventos', { keyPath: 'id' }); r.result.createObjectStore('geral') };
  r.onsuccess = () => { r.result.onversionchange = () => r.result.close(); ok(r.result) }; r.onerror = () => no(r.error);
});
const usa = (loja, modo, fn) => new Promise((ok, no) => { const t = bd.transaction(loja, modo, modo === 'readwrite' ? { durability: 'strict' } : {}), r = fn(t.objectStore(loja)); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => no(t.error) });
const le = k => usa('geral', 'readonly', s => s.get(k)), poe = (k, v) => usa('geral', 'readwrite', s => s.put(v, k));
const poeEventos = l => usa('eventos', 'readwrite', s => { for (const e of l) s.put(e) });
const vale = e => e && TIPOS.has(e.t) && typeof e.id === 'string' && e.id && e.id.length <= 80 && typeof e.em === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d/.test(e.em);

/* ---------------------------------------------------------------- primeira vez: senha e questões */
export async function comeca() { bd = await abreBd(); chave = await le('chave'); await arruma().catch(() => { }); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { }); return { chave: !!chave, banco: !!await le('banco') } }
const busca = async (cam, modo = 'no-store') => { const r = await fetch(cam, { cache: modo }); if (!r.ok) throw new Error('não achei ' + cam + ' (' + r.status + ')'); return r };
export async function destranca(senha) {
  const c = await (await busca('cofre.json')).json(); let bruta; try { bruta = await abreCofre(c, senha) } catch { return false }
  chave = await chaveDe(bruta); await poe('chave', chave); return true;
}
/* baixa só o que mudou. passo(baixado, total) serve para a barra. Devolve a lista do que chegou */
export async function atualiza(passo) {
  const v = await (await busca('versao.json')).json(), tem = await le('pacotes') || {}, faltam = Object.entries(v.pacotes).filter(([n, p]) => tem[n] !== p.arq), total = faltam.reduce((s, [, p]) => s + p.tam, 0), feito = []; let baixou = 0;
  for (const [n, p] of faltam) {
    const r = await busca(p.arq, 'default'), pedacos = [], leitor = r.body.getReader(); for (; ;) { const { done, value } = await leitor.read(); if (done) break; pedacos.push(value); baixou += value.length; if (passo) passo(baixou, total) }
    const x = await destrancaPacote(chave, n, new Uint8Array(await new Blob(pedacos).arrayBuffer()));
    if (n.startsWith('img-')) await guardaImagens(x); else if (n === 'historico') { const l = JSON.parse(texto(x)); await junta(l) } else await poe(n, JSON.parse(texto(x)));
    tem[n] = p.arq; await poe('pacotes', tem); feito.push(n);
  }
  for (const n of Object.keys(tem)) if (!v.pacotes[n]) delete tem[n]; await poe('pacotes', tem); await poe('versao', v.data); D.versao = v.data; await programa(v.programa); return feito;
}
/* o programa: baixa os arquivos que mudaram para uma caixa nova, confere um por um e só então ela passa a valer, na próxima vez que ele abrir.
   Arquivo que veio diferente do anunciado (o site ainda trocando): larga tudo e tenta outra hora */
let minha = null;
const digital = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 24);
export async function programa(p) {
  const geral = await caches.open(GERAL), g = await geral.match(BASE + 'programa'), tem = g ? await g.json() : { v: '', arqs: {} }; if (!minha) minha = tem.v || p.v; if (tem.v === p.v) return D.nova = tem.v !== minha;
  const velha = tem.v && await caches.open('aprovacao-app-' + tem.v), nova = await caches.open('aprovacao-app-' + p.v);
  await Promise.all(Object.entries(p.arqs).map(async ([k, d]) => {
    const u = new URL(k, BASE).href; let r = velha && tem.arqs[k] === d && await velha.match(u); if (!r) { const x = await busca(u + '?v=' + d), b = await x.arrayBuffer(); if (await digital(b) !== d) throw new Error('versão nova ainda incompleta no site'); r = new Response(b, { headers: { 'Content-Type': x.headers.get('Content-Type') } }) }
    await nova.put(u, r);
  }));
  await geral.put(BASE + 'programa', new Response(JSON.stringify(p), { headers: { 'Content-Type': 'application/json' } })); D.nova = p.v !== minha; if (D.nova) dispatchEvent(new Event('nova')); return D.nova;
}
/* ao abrir: guarda em que versão está e joga fora as antigas */
async function arruma() { const g = await (await caches.open(GERAL)).match(BASE + 'programa'); if (!g) return; minha = (await g.json()).v; for (const k of await caches.keys()) if (k.startsWith('aprovacao-app-') && k !== 'aprovacao-app-' + minha) await caches.delete(k) }
/* pacote de imagens: tamanho da lista (4 bytes), a lista [[nome, bytes]...] e as imagens em seguida */
async function guardaImagens(x) {
  const n = new DataView(x.buffer, x.byteOffset).getUint32(0), lista = JSON.parse(texto(x.subarray(4, 4 + n))), c = await caches.open(IMAGENS); let i = 4 + n;
  for (const [nome, tam] of lista) { await c.put(BASE + 'api/img/' + nome, new Response(x.slice(i, i + tam), { headers: { 'Content-Type': 'image/png' } })); i += tam }
}
const tenho = new Set();
/* soma ao aparelho o que ainda não está nele. Devolve quantas entraram */
async function junta(l) { const n = l.filter(e => vale(e) && !tenho.has(e.id)); for (const e of n) tenho.add(e.id); if (n.length) { await poeEventos(n); D.eventos.push(...n) } return n.length }

export async function carrega(aoMudar) {
  if (aoMudar) avisa = aoMudar;
  const ev = await usa('eventos', 'readonly', s => s.getAll()); D.eventos = ev; tenho.clear(); for (const e of ev) tenho.add(e.id);
  Object.assign(D, await le('banco'), { leitura: await le('leitura') || null, versao: await le('versao') || '' }); return D;
}

/* ---------------------------------------------------------------- gravar */
let conta = 0;
export function grava(t, x) {
  const agora = new Date(); if (agora.getTime() <= ultimoMs) agora.setTime(ultimoMs + 1); ultimoMs = agora.getTime();
  const e = { id: 'a' + agora.getTime().toString(36) + (conta++ % 1296).toString(36) + Math.random().toString(36).slice(2, 7), t, ap: 'celular', em: isoLocal(agora), ...x };
  D.eventos.push(e); tenho.add(e.id); D.pende++;
  const tenta = n => poeEventos([e]).then(() => { D.pende--; reserva(e.id) }, () => n < 6 ? setTimeout(tenta, 400 * (n + 1), n + 1) : avisa());
  reserva(null, e); tenta(0); if (janelas) janelas.postMessage(e); if (ponte) ponte.logo(); return e;
}
/* cinto de segurança: a resposta fica também no localStorage até o IndexedDB confirmar */
function reserva(tira, poe) { try { const l = JSON.parse(localStorage.getItem('aprov.reserva') || '[]').filter(e => e.id !== tira); if (poe) l.push(poe); l.length ? localStorage.setItem('aprov.reserva', JSON.stringify(l)) : localStorage.removeItem('aprov.reserva') } catch { /* cheio */ } }
export async function recuperaReserva() { try { const l = JSON.parse(localStorage.getItem('aprov.reserva') || '[]'); if (l.length) { await junta(l); localStorage.removeItem('aprov.reserva') } } catch { /* nada a recuperar */ } }
export const naFila = () => 0, envia = () => { };
export const pede = async () => { throw new Error('isto só existe no computador') }, tarefa = pede;

/* ---------------------------------------------------------------- outras janelas, computador e versões novas */
let janelas = null;
export function canal(aoChegar, aoVoltar) {
  chegou = aoChegar; voltou = aoVoltar;
  try { janelas = new BroadcastChannel('aprovacao'); janelas.onmessage = m => { const e = m.data; if (vale(e) && !tenho.has(e.id)) { tenho.add(e.id); D.eventos.push(e); chegou(e) } } } catch { /* sem isso, cada janela por si */ }
  liga(); setTimeout(procura, 1500); addEventListener('online', () => setTimeout(procura, 3000)); let viu = Date.now(); document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - viu > 6e5) { viu = Date.now(); procura() } });
}
async function liga() {
  const acesso = await le('acesso'); if (!acesso || !acesso.token || ponte) return;
  ponte = sincroniza({ acesso, chave, meu: ap => ap === 'celular', eventos: () => D.eventos, le: () => le('sinc'), guarda: e => poe('sinc', e), recebe: async l => { if (await junta(l)) chegou() }, avisa: s => { D.sinc = s; avisa(); dispatchEvent(new Event('sinc')) } });
  D.sinc = ponte.sit;
}
export const sincAgora = () => ponte ? ponte.roda() : Promise.resolve(false);
/* questões, comentários e materiais novos: chegam sozinhos, quando há internet. Devolve o que chegou, ou null se não deu */
export async function procura() {
  if (!navigator.onLine) return null;
  try {
    const f = await atualiza(); if (f.includes('acesso')) { if (ponte) ponte.para(); ponte = null; await liga() } if (f.some(n => n === 'banco' || n === 'leitura')) await voltou(); else if (f.includes('historico')) chegou();
    return f;
  } catch { return null }
}

/* ---------------------------------------------------------------- cópia de segurança em arquivo, igual à do computador */
export function copia() {
  const por = new Map(); for (const e of D.eventos) { const k = `respostas/${e.em.slice(0, 10)}.${e.ap || 'computador'}.jsonl`; (por.get(k) || por.set(k, []).get(k)).push(JSON.stringify(e)) }
  const d = isoLocal(), nome = `aprovacao celular ${d.slice(0, 10)} às ${d.slice(11, 13)}h${d.slice(14, 16)}.zip`; return new File([fazZip([...por].map(([k, l]) => [k, l.join('\n') + '\n']))], nome, { type: 'application/zip' });
}
export async function restaura(arq) {
  let n = 0, voltaram = 0; for (const [nome, u] of await leZip(new Uint8Array(await arq.arrayBuffer()))) { if (!/^respostas\/[^/]+\.jsonl$/.test(nome)) continue; const l = texto(u).split('\n').filter(x => x.trim()).map(x => { try { return JSON.parse(x) } catch { return null } }).filter(vale); n += l.length; voltaram += await junta(l) }
  if (!n) throw new Error('não encontrei respostas neste arquivo'); if (ponte) ponte.logo(500); return { voltaram };
}
export const lembra = { le(k, falta) { try { return JSON.parse(localStorage.getItem('aprov.' + k)) ?? falta } catch { return falta } }, poe(k, v) { try { v == null ? localStorage.removeItem('aprov.' + k) : localStorage.setItem('aprov.' + k, JSON.stringify(v)) } catch { /* cheio ou bloqueado */ } } };
export const guardaChave = pede;
