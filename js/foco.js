/* foco.js: tela cheia no computador, o "modo foco". Liga e desliga pelo botão, pela tecla F ou por F11; Esc também sai.
   Ligada, a página ganha a classe "foco", e o estilo tira da tela o que não é preciso para responder ou para ler (estilo.css, "modo foco").
   No celular não muda nada: lá o aplicativo já abre sem a barra do navegador. */
import { N } from './navega.js';
import { I, aberto, aviso } from './tela.js';

const F11 = matchMedia('(display-mode: fullscreen)');          // tela cheia ligada pelo próprio navegador
let sozinho = false, saiu = -1e9;
export const emFoco = () => !!document.fullscreenElement || !N.cel && F11.matches;
/* o Esc que tira da tela cheia não pode, no mesmo toque, sair das questões */
export const saiuAgora = () => performance.now() - saiu < 500;
export const botaoFoco = () => N.cel ? '' : `<button type="button" class="bt2 p b-foco" data-foco title="Tela cheia, sem distração (tecla F)">${I('cheia')}<span class="liga">Modo foco</span><span class="desl">Sair do foco</span></button>`;

/* auto: ligado sozinho ao começar a responder (Ajustes). Só esse se desliga sozinho ao sair das questões */
export async function foco(liga = !emFoco(), auto = false) {
  if (N.cel) return; if (liga === emFoco()) return;
  if (!liga) { if (auto && !sozinho) return; if (document.fullscreenElement) return document.exitFullscreen().catch(() => { }); return auto ? undefined : aviso('Para sair da tela cheia, aperte F11 de novo.') }
  try { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); sozinho = auto } catch { if (!auto) aviso('Não consegui abrir a tela cheia. Tente a tecla F11.') }
}
function marca() { const on = !N.cel && emFoco(); if (!on && document.body.classList.contains('foco')) { saiu = performance.now(); sozinho = false } document.body.classList.toggle('foco', on) }

document.addEventListener('fullscreenchange', marca); F11.addEventListener('change', marca);
document.addEventListener('click', e => { if (e.target.closest('[data-foco]')) foco() });
document.addEventListener('keydown', e => {
  if (N.cel || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'F11') { if (!emFoco()) { e.preventDefault(); foco(true) } return }
  if (e.key.toUpperCase() !== 'F' || e.shiftKey || aberto() || e.target.closest('input,select,textarea,[contenteditable]')) return;
  e.preventDefault(); foco();
});
