/* aparelhos.js: o quadro "Celular", em Ajustes. No computador: o código para instalar, a senha e a chave que liga os dois aparelhos.
   No celular: se as respostas já foram e vieram. */
import { A } from './estado.js';
import { D, sincAgora, guardaChave, procura } from './dados.js';
import { $, esc, pl, I, aviso } from './tela.js';

const hora = ms => { const d = new Date(ms), t = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); return d.toDateString() === new Date().toDateString() ? 'às ' + t : `em ${d.toLocaleDateString('pt-BR')}, às ${t}` };
const outro = D.celular ? 'computador' : 'celular';
/* uma frase só, que serve para Ajustes e para o alto do Início (a terceira parte, quando há, é a versão curta do Início) */
export function situacao() {
  const s = D.sinc; if (!s) return null;
  if (s.indo && !s.em) return ['indo', 'Conferindo com o outro aparelho']; if (s.erro) return [s.cod ? 'mal' : 'espera', s.cod ? s.erro : `Sem internet. ${s.falta ? `${pl(s.falta, 'registro vai', 'registros vão')} para o ${outro} quando ela voltar.` : 'Está tudo guardado aqui.'}`];
  return s.falta ? ['indo', `${pl(s.falta, 'registro indo', 'registros indo')} para o ${outro}.`] : s.outro ? ['ok', `Celular e computador iguais. Conferido ${hora(s.em)}.`] : ['espera', `Este ${D.celular ? 'celular' : 'computador'} está ligado, mas ainda não chegou nada do ${outro}. Responda uma questão nele, com internet, e toque em Conferir agora.`, `Ligado. Ainda não chegou nada do ${outro}`];
}
const linha = () => { const s = situacao(); return s ? `<p class="sinc ${s[0]}" data-sinc>${I(s[0] === 'ok' ? 'ok' : s[0] === 'mal' ? 'x' : 'volta')}<span>${esc(s[1])}</span></p>` : '' };

const NOVA = c => `https://github.com/settings/personal-access-tokens/new?name=Aprovacao+TJSP&description=Respostas+do+celular+e+do+computador&target_name=${encodeURIComponent(c.dono)}&expires_in=120&contents=write`;
function noComputador() {
  const c = D.acesso; if (!c || !c.endereco) return '';
  const chave = `<ol class="passos"><li><a class="lk" href="${esc(NOVA(c))}" target="_blank" rel="noreferrer">Abrir a página do GitHub</a>. Quase tudo já vem preenchido.</li><li>Em <b>Repository access</b>, marque <b>Only select repositories</b> e escolha <b>${esc(c.repo)}</b>.</li><li>Desça até o fim, toque em <b>Generate token</b> e copie o código que aparece, que começa com github_pat_.</li><li>Cole aqui:</li></ol><form class="cola" data-chave><input type="password" autocomplete="off" spellcheck="false" aria-label="Chave do GitHub" placeholder="github_pat_"><button class="bt">Guardar</button></form><p class="nota">Ela só abre esse repositório, onde ficam as respostas trancadas. Vale 120 dias, até depois da prova. É como uma senha: cole só aqui, nunca numa conversa.</p>`;
  return `<section class="aj cel-aj" id="celular"><h2>Celular</h2><div class="cel-i"><img src="/api/celular/qr" width="168" height="168" alt="Código para abrir o aplicativo no celular"><div><h3>Instalar</h3><ol class="passos"><li>Aponte a câmera do celular para o código e abra o endereço no Chrome.</li><li>Digite a senha: <b class="senha">${esc(c.senha)}</b></li><li>Espere baixar e toque em <b>Instalar no celular</b>.</li></ol><p class="nota">${esc(c.endereco)}</p></div></div>
    <h3>Deixar os dois iguais</h3>${c.token ? `${D.faltaCelular ? '<p class="txt"><b>Falta o celular.</b> Este computador já está ligado com a chave nova. Para ela chegar lá, abra uma conversa com o Claude e peça: publique no celular. A chave você nunca copia para a conversa.</p>' : linha() || '<p class="sinc indo">Ligando</p>'}<div class="acoes esqd"><button type="button" class="bt2 p" data-sinca>Conferir agora</button></div><details><summary>Trocar a chave</summary>${chave}</details>` : `<p class="txt">Falta uma chave, uma vez só. Com ela, o que você responde em um aparece no outro sozinho, de qualquer lugar.</p>${chave}`}</section>`;
}
const noCelular = () => `<section class="aj" id="celular"><h2>Celular e computador</h2>${linha() || '<p class="txt">Ainda não estão ligados. No computador, abra Ajustes e siga o quadro <b>Celular</b>: é uma vez só. Até lá, suas respostas ficam guardadas aqui.</p>'}<div class="acoes esqd"><button type="button" class="bt2 p" data-sinca>${D.sinc ? 'Conferir agora' : 'Já fiz isso, conferir'}</button></div></section>`;
export const quadroAparelhos = () => D.celular ? noCelular() : noComputador();

export function ligaAparelhos(el) {
  const pinta = () => { const a = $('[data-sinc]', el); if (!el.isConnected) return removeEventListener('sinc', pinta); if (a) a.outerHTML = linha() }; addEventListener('sinc', pinta);
  el.addEventListener('click', async e => { const b = e.target.closest('[data-sinca]'); if (!b) return; b.disabled = true; if (D.celular && !D.sinc) await procura(); const ok = await sincAgora(); b.disabled = false; if (!D.sinc) aviso('A chave ainda não chegou aqui. Confira no computador.'); else if (ok) aviso(D.sinc.outro ? 'Celular e computador iguais.' : `Ainda não chegou nada do ${outro}.`); if (el.isConnected) A.desenha() });
  const f = $('[data-chave]', el); if (f) f.addEventListener('submit', async e => {
    e.preventDefault(); const t = $('input', f).value.trim(), b = $('button', f); if (!/^github_pat_\w{30,}$/.test(t)) return aviso('A chave começa com github_pat_ e é bem comprida. Copie de novo, inteira.');
    b.disabled = true; b.textContent = 'Conferindo'; try { const foi = await guardaChave(t); aviso(foi ? 'Pronto. O celular recebe a chave sozinho, na próxima vez que abrir com internet.' : 'Este computador já está ligado. Falta o celular: veja no quadro.'); if (el.isConnected) A.desenha() } catch (x) { aviso('Não deu certo: ' + x.message); b.disabled = false; b.textContent = 'Guardar' }
  });
}
