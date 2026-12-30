/* navega.js: ir de uma tela para outra e voltar.
   No computador nada muda: quem manda é o histórico do navegador.
   No celular (N.cel) o histórico não cresce: as telas ficam numa pilha aqui dentro, e a tecla ou o gesto de voltar do aparelho cai sempre em
   N.voltar(), que fecha o que está por cima, volta uma tela ou pergunta antes de sair. São duas formas de ouvir o voltar, porque nem todo
   Chrome tem a primeira: CloseWatcher, a oficial, e uma entrada a mais no histórico. Se a primeira falhar, o aviso do próprio Android segura
   a saída (beforeunload) e o aplicativo passa a usar a segunda. */
export const N = { cel: false, y: null, voltar() { }, desenha() { } };
const RAIZ = ['inicio', 'resolver', 'revisao', 'leitura', 'desempenho', 'cadernos'], INI = '#/inicio';
let pilha = [{ h: INI, y: 0 }], cw = null, semCW = false, saindo = false, avancando = false;
const tela = h => h.replace(/^#\/?/, '').split('/')[0] || 'inicio', topo = () => pilha[pilha.length - 1];
const mostra = t => { N.y = t.y; history.replaceState(history.state, '', t.h); N.desenha() };

export function vai(h) {
  if (!N.cel) { location.hash = h; return }
  const t = topo(), r = tela(h); t.y = scrollY;
  if (r === 'inicio') pilha = [{ h: INI, y: 0 }];
  else if (r === tela(t.h)) pilha[pilha.length - 1] = { h, y: 0 };          // aba da mesma tela: não vira mais um voltar
  else if (RAIZ.includes(r)) pilha = [{ h: INI, y: 0 }, { h, y: 0 }];
  else pilha.push({ h, y: 0 });
  mostra(topo());
}
/* volta uma tela, na altura em que ela estava. Falso: já está no Início */
export function anterior() { if (pilha.length < 2) return false; pilha.pop(); mostra(topo()); return true }

/* ---------------------------------------------------------------- o voltar do aparelho */
const instalado = () => matchMedia('(display-mode: standalone), (display-mode: fullscreen), (display-mode: minimal-ui)').matches;
function arma() {
  if (!semCW && 'CloseWatcher' in window) try { cw = new CloseWatcher(); cw.onclose = () => { cw = null; if (saindo) return; arma(); N.voltar() }; return } catch { semCW = true }
  if (!(history.state && history.state.guarda)) history.pushState({ guarda: 1 }, '');
}
export function comecaCel(lembra) {
  N.cel = true; history.scrollRestoration = 'manual'; semCW = !!lembra.le('semCW', 0); if (tela(location.hash) === 'inicio') history.replaceState(history.state, '', INI); else pilha = [{ h: INI, y: 0 }, { h: location.hash, y: 0 }]; arma();
  addEventListener('popstate', () => {
    if (saindo) return; const g = !!(history.state && history.state.guarda);
    if (!g && (semCW || !('CloseWatcher' in window))) { avancando = true; return history.go(1) }          // caiu na entrada de baixo: volta para a de cima e só então age
    if (g && avancando) { avancando = false; N.voltar() }
  });
  addEventListener('beforeunload', e => {
    if (saindo || !instalado()) return; e.preventDefault(); e.returnValue = '';
    if (!semCW) setTimeout(() => { semCW = true; lembra.poe('semCW', 1); if (cw) cw.destroy(); cw = null; arma() });      // o voltar escapou da primeira forma: daqui em diante, a segunda
  });
  document.addEventListener('click', e => { const a = e.target.closest('a[href^="#/"]'); if (a) { e.preventDefault(); vai(a.getAttribute('href')) } });
}
/* recarregar por conta própria (versão nova): sem perguntar nada */
export const recarregaApp = () => { saindo = true; location.reload() };
/* sair de verdade. Se o Android não deixar o programa se fechar, resta a ele um toque no voltar, e a tela diz isso */
export function sai(naoFechou) {
  saindo = true; if (cw) cw.destroy(); cw = null; if (history.state && history.state.guarda) history.back(); window.close();
  setTimeout(() => { naoFechou(() => { saindo = false; arma() }) }, 450);
}
