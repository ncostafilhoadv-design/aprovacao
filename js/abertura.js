/* abertura.js: o arranque do celular. Na primeira vez pede a senha, baixa tudo e oferece a instalação; depois abre direto, com ou sem internet.
   A versão nova do programa é baixada por trás (programa, em dados.js) e entra quando ele abre de novo ou toca em Atualizar. */
import { D, comeca, destranca, atualiza, recuperaReserva } from './dados.js';
import { recarregaApp } from './navega.js';

const tela = h => { document.getElementById('principal').innerHTML = `<div class="porta">${h}</div>`; return s => document.querySelector('.porta ' + s) };
const MARCA = '<svg viewBox="0 0 40 40" width="64" height="64" aria-hidden="true"><circle cx="20" cy="20" r="14.5" pathLength="72"/><path d="M13.5 20.5l4.5 4.5 8.5-9.5"/></svg>';
export const instalado = () => matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
let convite = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); convite = e; dispatchEvent(new Event('convite')) });
/* pede ao Chrome para instalar. Falso: o Chrome não ofereceu, e a tela ensina pelo menu */
export async function instala() { if (!convite) return false; const c = convite; convite = null; c.prompt(); await c.userChoice; return true }
export const temConvite = () => !!convite;

/* quem responde sem internet é sw.js; na primeira vez, espera ele assumir */
async function guarda() { if (!('serviceWorker' in navigator)) return; await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }) }
export const trocaVersao = () => recarregaApp();

/* ---------------------------------------------------------------- primeira vez */
const semRede = e => navigator.onLine === false || e instanceof TypeError;
const pedeSenha = () => new Promise(ok => {
  const q = tela(`${MARCA}<h1>Aprovação TJSP</h1><p>Digite a senha que está no computador, em Ajustes, no quadro Celular. É só desta vez.</p><form><input type="text" id="senha" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="go" aria-label="Senha" placeholder="as cinco palavras"><p class="mal" role="alert" hidden></p><button class="bt">Abrir</button></form>`);
  q('form').onsubmit = async e => {
    e.preventDefault(); const b = q('button'), mal = q('.mal'), s = q('input').value; if (!s.trim()) return q('input').focus(); b.disabled = true; b.textContent = 'Conferindo'; mal.hidden = true;
    try { if (await destranca(s)) return ok(); mal.textContent = 'Não é essa senha. Confira as cinco palavras.' } catch (x) { mal.textContent = semRede(x) ? 'Sem internet. Só na primeira vez ele precisa dela, para baixar as questões.' : 'Não deu certo: ' + x.message }
    mal.hidden = false; b.disabled = false; b.textContent = 'Abrir';
  };
});
async function baixa() {
  for (; ;) {
    const q = tela(`${MARCA}<h1>Baixando as questões</h1><p>São as questões, os comentários e as imagens. Depois disso ele abre sem internet.</p><div class="bar g"><i style="width:0%"></i></div><p class="nota" aria-live="polite">Começando</p>`), mb = n => (n / 1048576).toFixed(1).replace('.', ',');
    try { await atualiza((a, t) => { q('i').style.width = (100 * a / t).toFixed(1) + '%'; q('.nota').textContent = `${mb(a)} de ${mb(t)} MB` }); return } catch (x) {
      const r = tela(`${MARCA}<h1>A internet caiu no meio</h1><p>${semRede(x) ? 'O que já baixou está guardado. Quando ela voltar, ele segue de onde parou.' : 'Não deu certo: ' + String(x.message).replace(/[<&]/g, '')}</p><button type="button" class="bt">Tentar de novo</button>`); await new Promise(ok => { r('button').onclick = ok; addEventListener('online', ok, { once: true }) });
    }
  }
}
const ofereceInstalar = () => new Promise(ok => {
  const q = tela(`${MARCA}<h1>Falta instalar</h1><p>Assim ele vira um aplicativo do celular, com ícone, sem a barra do navegador e com o botão voltar funcionando.</p><button type="button" class="bt" id="inst">Instalar no celular</button><div class="como" hidden><p>No Chrome, toque nos <b>três pontinhos</b>, no alto à direita, e depois em <b>Adicionar à tela inicial</b> ou <b>Instalar aplicativo</b>.</p></div><button type="button" class="lk" id="sem">Agora não, usar pelo navegador</button>`);
  const pronto = () => tela(`${MARCA}<h1>Instalado</h1><p>Feche o Chrome e abra pelo ícone <b>Aprovação</b>, na tela do celular. Pode levar alguns segundos para o ícone aparecer.</p>`);
  addEventListener('appinstalled', pronto, { once: true }); q('#sem').onclick = () => { removeEventListener('appinstalled', pronto); ok() };
  q('#inst').onclick = async () => { if (!await instala()) { q('.como').hidden = false; q('#inst').hidden = true } };
});

(async () => {
  try {
    if (!window.isSecureContext || !('DecompressionStream' in window) || !('indexedDB' in window)) return tela(`${MARCA}<h1>Abra no Chrome</h1><p>Este navegador não consegue guardar o aplicativo. Abra o mesmo endereço no Chrome, atualizado.</p>`);
    guarda().catch(() => { }); const s = await comeca(), novo = !s.chave;
    if (!s.chave) await pedeSenha(); if (!s.banco) await baixa(); await recuperaReserva();
    if (novo && !instalado()) await ofereceInstalar();
    await import('./app.js');
  } catch (e) { tela(`${MARCA}<h1>Não consegui abrir</h1><p>Feche e abra de novo. Suas respostas estão guardadas neste celular.</p><p class="nota">${String(e && e.message || e).replace(/[<&]/g, '')}</p>`) }
})();
