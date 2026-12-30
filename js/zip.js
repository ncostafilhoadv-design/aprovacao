/* zip.js: faz e lê um .zip simples, para a cópia de segurança do celular abrir no computador e a do computador abrir no celular. */
const enc = new TextEncoder(), T = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ n >>> 1 : n >>> 1; return n });
const crc = u => { let c = ~0; for (const b of u) c = T[(c ^ b) & 255] ^ c >>> 8; return ~c >>> 0 };
export function fazZip(arqs) {
  const partes = [], indice = []; let pos = 0;
  for (const [nome, txt] of arqs) {
    const n = enc.encode(nome), d = enc.encode(txt), c = crc(d), cab = new DataView(new ArrayBuffer(30)), ind = new DataView(new ArrayBuffer(46));
    const poe = (v, i) => { v.setUint16(i, 20, true); v.setUint16(i + 2, 0x800, true); v.setUint16(i + 6, 0, true); v.setUint16(i + 8, 0x5d9b, true); v.setUint32(i + 10, c, true); v.setUint32(i + 14, d.length, true); v.setUint32(i + 18, d.length, true); v.setUint16(i + 22, n.length, true) };
    cab.setUint32(0, 0x04034b50, true); poe(cab, 4); ind.setUint32(0, 0x02014b50, true); ind.setUint16(4, 20, true); poe(ind, 6); ind.setUint32(42, pos, true);
    partes.push(cab.buffer, n, d); indice.push(ind.buffer, n); pos += 30 + n.length + d.length;
  }
  const tam = indice.reduce((s, x) => s + x.byteLength, 0), f = new DataView(new ArrayBuffer(22)); f.setUint32(0, 0x06054b50, true); f.setUint16(8, arqs.length, true); f.setUint16(10, arqs.length, true); f.setUint32(12, tam, true); f.setUint32(16, pos, true);
  return new Blob([...partes, ...indice, f.buffer], { type: 'application/zip' });
}
export async function leZip(u) {
  const v = new DataView(u.buffer, u.byteOffset, u.byteLength); let f = u.length - 22; while (f >= 0 && v.getUint32(f, true) !== 0x06054b50) f--; if (f < 0) throw new Error('este arquivo não é uma cópia do aplicativo');
  const r = []; let i = v.getUint32(f + 16, true);
  for (let k = v.getUint16(f + 10, true); k > 0; k--) {
    const modo = v.getUint16(i + 10, true), tam = v.getUint32(i + 20, true), ln = v.getUint16(i + 28, true), le = v.getUint16(i + 30, true), lc = v.getUint16(i + 32, true), p = v.getUint32(i + 42, true), nome = new TextDecoder().decode(u.subarray(i + 46, i + 46 + ln));
    const a = p + 30 + v.getUint16(p + 26, true) + v.getUint16(p + 28, true), d = u.slice(a, a + tam); r.push([nome, modo === 8 ? new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()) : d]); i += 46 + ln + le + lc;
  }
  return r;
}
