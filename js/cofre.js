/* cofre.js: tranca e destranca (AES-256-GCM). A chave é sorteada uma vez e fica guardada, ela também trancada, pela senha (PBKDF2).
   O mesmo arquivo serve ao computador, ao celular e ao programa que publica. Pacote = 1 byte (1: comprimido) + 12 do iv + o resto. */
const enc = new TextEncoder(), C = globalThis.crypto.subtle, VOLTAS = 600000;
/* a senha vale com ou sem acento, maiúscula, traço ou espaço a mais */
export const limpaSenha = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
export function b64(u) { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s) }
export const deB64 = t => Uint8Array.from(atob(t.replace(/\s/g, '')), c => c.charCodeAt(0));
export const resumo = async (...p) => new Uint8Array(await C.digest('SHA-256', await new Blob(p).arrayBuffer()));
export const chaveDe = bruta => C.importKey('raw', bruta, 'AES-GCM', false, ['encrypt', 'decrypt']);
const passa = async (u, t) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(t)).arrayBuffer());

export async function tranca(chave, nome, dados, { comprime = true, iv = crypto.getRandomValues(new Uint8Array(12)) } = {}) {
  const u = typeof dados === 'string' ? enc.encode(dados) : dados, x = comprime ? await passa(u, new CompressionStream('gzip')) : u;
  const c = new Uint8Array(await C.encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(nome) }, chave, x)), r = new Uint8Array(13 + c.length);
  r[0] = comprime ? 1 : 0; r.set(iv, 1); r.set(c, 13); return r;
}
export async function abre(chave, nome, p) {
  const x = new Uint8Array(await C.decrypt({ name: 'AES-GCM', iv: p.slice(1, 13), additionalData: enc.encode(nome) }, chave, p.slice(13)));
  return p[0] === 1 ? passa(x, new DecompressionStream('gzip')) : x;
}
export const texto = u => new TextDecoder().decode(u);

const daSenha = async (senha, sal, voltas) => C.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: sal, iterations: voltas }, await C.importKey('raw', enc.encode(limpaSenha(senha)), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
export async function fazCofre(bruta, senha, sal = crypto.getRandomValues(new Uint8Array(16)), iv) {
  return { sal: b64(sal), voltas: VOLTAS, chave: b64(await tranca(await daSenha(senha, sal, VOLTAS), 'cofre', bruta, { comprime: false, ...(iv ? { iv } : {}) })) };
}
/* senha errada: o próprio AES-GCM recusa */
export const abreCofre = async (c, senha) => abre(await daSenha(senha, deB64(c.sal), c.voltas), 'cofre', deB64(c.chave));
