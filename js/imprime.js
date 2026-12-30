/* imprime.js: transforma o relatório em PDF ou em imagem, aqui mesmo, sem internet e sem outro programa.
   folheia  reparte os cartões em folhas A4. Mede cada um escondido, numa sombra em que só vale o estilo do relatório; tabela comprida é cortada entre duas linhas.
   pinta    cada folha vira um SVG com o estilo e a letra dentro, e o navegador desenha esse SVG com mais pontos do que a tela, para sair nítido.
   pdf      uma página por folha; a figura entra sem perda (Flate, com o mesmo filtro do PNG).      imagem   uma figura só, de cima a baixo. */
import { CSS, cartao, fileira } from './folhas.js';
import { esc } from './tela.js';

const LARG = 794, ALT = 1123, UTIL = ALT - 34 - 44, LETRA = 12.6, VAO = LETRA;          // A4 a 96 pontos por polegada

/* ---------------------------------------------------------------- medir e repartir */
function banca(cls) {
  const d = document.createElement('div'); d.setAttribute('aria-hidden', 'true'); d.style.cssText = `position:absolute;left:-10000px;top:0;width:${LARG}px;visibility:hidden`;
  const s = d.attachShadow({ mode: 'open' }); s.innerHTML = `<style>${CSS}</style><div class="rel folha ${cls}"></div>`; document.body.append(d); const f = s.querySelector('.folha');
  return { f, mede(h) { f.innerHTML = h; return f.firstElementChild.getBoundingClientRect().height }, fim() { d.remove() } };
}
const gr = l => /class="gr"/.test(l);          // a linha que diz a matéria
/* uma: tem de caber numa folha só; a letra diminui aos poucos até caber. Devolve as folhas e o tamanho da letra */
export function folheia(l, uma = false) {
  const B = banca(''), F = [], fila = l.slice(); let atual = [], resta = UTIL;
  if (uma) { const h = fila.map(fileira).join(''); for (let t = LETRA; t > 9; t -= 0.2) { B.f.style.fontSize = t + 'px'; if (B.mede(`<div>${h}</div>`) <= UTIL) { B.fim(); return { F: [h], letra: t } } } B.f.style.fontSize = '' }
  const vira = () => { if (atual.length) F.push(atual.join('')); atual = []; resta = UTIL }, poe = (h, a) => { atual.push(h); resta -= a + VAO }, corta = f => f.length === 1 && f[0].lin && B.mede(fileira(f)) > UTIL * 0.62;
  while (fila.length) {
    const f = fila.shift(), h = fileira(f), a = B.mede(h); if (a <= resta) { poe(h, a); continue }
    if (!corta(f)) {          // não coube: uma das quatro seguintes pode ocupar o fim desta folha
      const k = atual.length ? fila.slice(0, 4).findIndex(g => !corta(g) && B.mede(fileira(g)) <= resta) : -1; if (k >= 0) { const g = fila.splice(k, 1)[0]; fila.unshift(g, f); continue }
      vira(); poe(h, a); continue;
    }
    const c = f[0]; B.mede(h); const alt = [...B.f.querySelectorAll('tbody tr')].map(t => t.getBoundingClientRect().height), alto = a - alt.reduce((s, x) => s + x, 0); let i = 0, resto = false;
    while (i < c.lin.length) {
      const g = i && !gr(c.lin[i]) ? c.lin.slice(0, i).findLastIndex(gr) : -1;          // continua no meio de uma matéria: o nome dela vem de novo
      let k = i, s = alto + (g < 0 ? 0 : alt[g]); while (k < c.lin.length && s + alt[k] <= resta) s += alt[k++];
      if (c.lin.length - k === 1 && k - i > 4) s -= alt[--k];          // uma linha só na folha seguinte: leva mais uma junto
      while (k > i && k < c.lin.length && gr(c.lin[k - 1])) s -= alt[--k];          // nome da matéria não fica sozinho no pé da folha
      if (k < c.lin.length && k - i < 4 && atual.length) { vira(); continue }
      if (k === i) k++; poe(`<div class="r-g">${cartao(c, true, [...(g < 0 ? [] : [c.lin[g]]), ...c.lin.slice(i, k)], resto)}</div>`, s); i = k; resto = true; if (i < c.lin.length) vira();
    }
  }
  vira(); B.fim(); return { F, letra: LETRA };
}

/* ---------------------------------------------------------------- pintar */
let fonte = null;
async function figtree() {
  if (fonte === null) { const u = new Uint8Array(await (await fetch('fontes/Figtree.ttf')).arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); fonte = `@font-face{font-family:'Figtree';src:url(data:font/ttf;base64,${btoa(s)}) format('truetype');font-weight:300 900}` }
  return fonte;
}
async function pinta(html, h, x) {
  const no = new DOMParser().parseFromString(html, 'text/html').body.firstElementChild, W = Math.round(LARG * x), H = Math.round(h * x);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${LARG} ${h}"><foreignObject width="${LARG}" height="${h}"><style xmlns="http://www.w3.org/1999/xhtml">${await figtree()}${CSS.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</style>${new XMLSerializer().serializeToString(no)}</foreignObject></svg>`;
  const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); await im.decode();
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { alpha: false, willReadFrequently: true }); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.drawImage(im, 0, 0, W, H); return [c, g];
}
const pe = (nome, i, n) => `<footer class="r-pe"><span>Aprovação TJSP. ${esc(nome)}</span><span>${n > 1 ? `${i} de ${n}` : ''}</span></footer>`;

/* ---------------------------------------------------------------- PDF */
/* tira a transparência e aplica, linha a linha, o filtro do PNG que deixar os números menores (Sub ou Up); o desenho fica igual, e o arquivo, pequeno */
async function aperta(d, W, H) {
  const l = W * 3, u = new Uint8Array((l + 1) * H), cor = new Uint8Array(l), sub = new Uint8Array(l), up = new Uint8Array(l); let ant = new Uint8Array(l), p = 0, o = 0;
  for (let y = 0; y < H; y++) {
    for (let i = 0; i < l; i += 3, p += 4) { cor[i] = d[p]; cor[i + 1] = d[p + 1]; cor[i + 2] = d[p + 2] }
    let a = 0, b = 0; for (let i = 0; i < l; i++) { const s = sub[i] = cor[i] - (i > 2 ? cor[i - 3] : 0), t = up[i] = cor[i] - ant[i]; a += (s << 24 >> 24) ** 2; b += (t << 24 >> 24) ** 2 }
    u[o] = a < b ? 1 : 2; u.set(a < b ? sub : up, o + 1); o += l + 1; ant.set(cor);
  }
  return new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
}
const hex = s => '<FEFF' + [...s].map(c => c.charCodeAt(0).toString(16).padStart(4, '0')).join('') + '>';
export async function pdf(l, nome, passo = () => { }, uma = false) {
  const { F, letra } = folheia(l, uma), x = 2.5, partes = [], onde = []; let tam = 0; const escreve = b => { const u = typeof b === 'string' ? new TextEncoder().encode(b) : b; partes.push(u); tam += u.length }, obj = (n, b) => { onde[n] = tam; escreve(`${n} 0 obj\n${b}`) };
  escreve('%PDF-1.5\n%'); escreve(new Uint8Array([0xe2, 0xe3, 0xcf, 0xd3, 10])); obj(1, '<< /Type /Catalog /Pages 2 0 R >>\nendobj\n'); obj(2, `<< /Type /Pages /Count ${F.length} /Kids [${F.map((_, i) => 4 + 3 * i + ' 0 R').join(' ')}] >>\nendobj\n`);
  obj(3, `<< /Title ${hex(nome)} /Creator ${hex('Aprovação TJSP')} >>\nendobj\n`);
  for (let i = 0; i < F.length; i++) {
    passo(i + 1, F.length); await new Promise(r => setTimeout(r)); const [c, g] = await pinta(`<div class="rel folha" style="height:${ALT}px;font-size:${letra}px">${F[i]}${pe(nome, i + 1, F.length)}</div>`, ALT, x), z = await aperta(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height), n = 4 + 3 * i, t = 'q 595.28 0 0 841.89 0 0 cm /F Do Q';
    obj(n, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /F ${n + 1} 0 R >> >> /Contents ${n + 2} 0 R >>\nendobj\n`);
    obj(n + 1, `<< /Type /XObject /Subtype /Image /Width ${c.width} /Height ${c.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode /DecodeParms << /Predictor 15 /Colors 3 /BitsPerComponent 8 /Columns ${c.width} >> /Length ${z.length} >>\nstream\n`); escreve(z); escreve('\nendstream\nendobj\n');
    obj(n + 2, `<< /Length ${t.length} >>\nstream\n${t}\nendstream\nendobj\n`); c.width = c.height = 0;
  }
  const x0 = tam; escreve(`xref\n0 ${onde.length}\n0000000000 65535 f \n${onde.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${onde.length} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${x0}\n%%EOF\n`);
  return new File(partes, nomeArq(nome) + '.pdf', { type: 'application/pdf' });
}

/* ---------------------------------------------------------------- imagem: tudo numa figura só. Muito comprida, perde um pouco de pontos para caber no que o celular aguenta */
export async function imagem(l, nome, passo = () => { }) {
  passo(1, 1); await new Promise(r => setTimeout(r)); const B = banca('imagem'), tudo = l.map(fileira).join('') + pe(nome, 1, 1); B.f.innerHTML = tudo; const h = Math.ceil(B.f.getBoundingClientRect().height); B.fim();
  const [c] = await pinta(`<div class="rel folha imagem" style="height:${h}px">${tudo}</div>`, h, Math.min(2, 16000 / h, Math.sqrt(36e6 / (LARG * h)))), b = await new Promise(r => c.toBlob(r, 'image/png')); c.width = c.height = 0;
  if (!b) throw new Error('o relatório ficou comprido demais para uma imagem; em PDF ele sai inteiro'); return new File([b], nomeArq(nome) + '.png', { type: 'image/png' });
}
const nomeArq = n => n.replace(/[\\/:*?"<>|]+/g, '-');
