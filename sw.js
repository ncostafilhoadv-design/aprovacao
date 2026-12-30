/* sw.js do celular: responde com o programa guardado no aparelho, com ou sem internet. Quem baixa e guarda as versões é a página (programa, em dados.js):
   cada versão fica numa caixa só dela, inteira e conferida, e "aprovacao-geral" diz qual vale. Assim a troca é só abrir de novo, sem depender de o
   Chrome aceitar trocar este arquivo, coisa que ele adia sem avisar. Uma janela aberta segue até o fim na versão em que começou. */
const GERAL = 'aprovacao-geral', IMAGENS = 'aprovacao-imagens', RAIZ = new URL(self.registration.scope).pathname, janela = new Map();
const vale = async () => { const r = await (await caches.open(GERAL)).match('programa'); return r ? (await r.json()).v : '' };
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(RAIZ) || u.search && e.request.mode !== 'navigate') return;          // com "?v=" é a página baixando a versão nova
  const p = u.pathname.slice(RAIZ.length), abre = e.request.mode === 'navigate';
  if (p.startsWith('api/img/')) return e.respondWith(caches.open(IMAGENS).then(c => c.match(u.origin + u.pathname)).then(r => r || new Response('', { status: 404 })));
  if (!abre && !/^(js\/|fontes\/|estilo\.css$)/.test(p)) return;          // ícone, lista de versões e pacotes: direto da internet
  e.respondWith((async () => {
    let v = abre ? '' : janela.get(e.clientId); if (!v) { v = await vale(); if (v) janela.set(abre ? e.resultingClientId : e.clientId, v) }
    const r = v && await (await caches.open('aprovacao-app-' + v)).match(abre ? './' : p); return r || fetch(e.request);
  })());
});
