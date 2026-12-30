/* pag_leitura.js: a aba Leitura. #/leitura mostra os textos; #/leitura/<texto>, as partes; #/leitura/<texto>/<parte>, a página de ler.
   Os textos vêm de banco/leitura.json, feito por programas/leitura/fazer_leitura.py. Tempo de leitura e "Terminei" viram evento 'lido' {x,seg,ok}. */
import { A, daTela } from './estado.js';
import { D } from './dados.js';
import { esc, pl, I, barra, dataBR } from './tela.js';
import { vai } from './navega.js';
import { comeca } from './questao.js';
import { abreQuestao } from './pag_cadernos.js';
import { botaoFoco } from './foco.js';
import { anotaLeitura } from './pag_relatorio.js';

const textos = () => D.leitura ? D.leitura.textos : [], acha = id => textos().find(t => t.id === id), chave = (t, p) => t.id + '/' + p.id;
export const tempo = t => minutos(t.partes);
const lida = (t, p) => A.S.lidos.get(chave(t, p)), feitas = t => t.partes.filter(p => lida(t, p)).length, minutos = l => Math.max(1, Math.round(l.reduce((s, p) => s + p.pal, 0) / 170));          // 170 palavras por minuto: leitura de estudo
/* a próxima a ler: segue o texto em que ele leu por último; acabou, o primeiro que ainda tem parte por ler */
export function seguinte() {
  const ult = [...A.S.lidos.values()].pop(), l = textos(), t0 = ult && acha(ult.x.split('/')[0]), falta = t => t.partes.find(p => !lida(t, p)); for (const t of [t0, ...l]) if (t && falta(t)) return { t, p: falta(t) }; return null;
}
const hoje = () => Math.round((A.S.leitura.get(A.hoje) || 0) / 60);

function lista() {
  const s = seguinte(), m = hoje(), pag = A.S.papel.filter(x => x.dia === A.hoje).reduce((k, x) => k + x.pag, 0);
  return `<header class="cab"><div><h1>Leitura</h1><p>${m ? `Hoje: ${pl(m, 'minuto', 'minutos')} de 30${pag ? `, com ${pl(pag, 'página', 'páginas')} no papel` : ''}` : 'A ideia é ler 30 minutos por dia'}</p></div><div class="rl-b"><button type="button" class="bt2" data-l="papel">${I('papel')}Anotar leitura em papel</button>${A.S.leitura.size ? '<a class="bt2" href="#/relatorio/leitura">Relatório</a>' : ''}</div></header>
    ${s ? `<section class="seg-l"><p>${A.S.lidos.size ? 'Continue de onde parou' : 'Comece por aqui'}</p><h2>${esc(s.p.nome)}</h2><small>${esc(s.t.nome)}, ${pl(minutos([s.p]), 'minuto', 'minutos')}</small><a class="bt" href="#/leitura/${chave(s.t, s.p)}">Ler agora</a></section>` : ''}
    <ul class="txs">${textos().map(t => { const f = feitas(t), n = t.partes.length; return `<li><a href="#/leitura/${t.id}"><h2>${esc(t.nome)}</h2><p>${esc(t.resumo)}</p>${barra(f, n)}<small>${f === n ? 'Lido inteiro' : f ? `${f} de ${pl(n, 'parte lida', 'partes lidas')}` : pl(n, 'parte', 'partes')}, ${pl(minutos(t.partes), 'minuto', 'minutos')}</small></a></li>` }).join('')}</ul>`;
}
const indice = t => `<header class="cab"><a class="volta" href="#/leitura">${I('esq')}Leitura</a><h1>${esc(t.nome)}</h1><p>${esc(t.resumo)}</p></header>
  <ol class="pts">${t.partes.map((p, i) => { const l = lida(t, p); return `<li><a href="#/leitura/${chave(t, p)}"${l ? ' class="ok"' : ''}><b>${l ? I('ok') : i + 1}</b><span>${esc(p.nome)}<small>${pl(minutos([p]), 'minuto', 'minutos')}${l ? `, lida em ${dataBR(l.dia)}` : ''}</small></span>${I('dir')}</a></li>` }).join('')}</ol>`;
function pagina1(t, p) {
  const i = t.partes.indexOf(p), prox = t.partes[i + 1];
  return `<header class="cab"><a class="volta" href="#/leitura/${t.id}">${I('esq')}${esc(t.nome)}</a><h1>${esc(p.nome)}</h1><p>Parte ${i + 1} de ${t.partes.length}, ${pl(minutos([p]), 'minuto', 'minutos')}</p>${botaoFoco()}</header>
    <article class="ler letra-${esc(daTela('letra'))}">${p.h}</article>
    <div class="acoes ler-f"><button type="button" class="bt" data-l="fim">${prox ? `<span>Terminei<small>A seguir: ${esc(prox.nome)}</small></span>` : 'Terminei'}${I(prox ? 'dir' : 'ok')}</button></div>`;
}

/* conta só o tempo com a tela à vista e com sinal de vida: dois minutos sem tocar nem rolar param o relógio */
let rel = null, atual = '';
function conta(x) {
  para(); atual = x; let seg = 0, vivo = Date.now(); const viu = () => { vivo = Date.now() }, some = () => { if (document.hidden) guarda() };
  const guarda = ok => { const s = Math.round(seg); if (!ok && s < 15) return; seg = 0; A.grava('lido', { x, seg: s, ok: ok ? 1 : 0 }) };
  const t = setInterval(() => { if (!document.hidden && Date.now() - vivo < 12e4) seg++ }, 1000); for (const e of ['scroll', 'pointerdown', 'keydown']) addEventListener(e, viu, { passive: true }); document.addEventListener('visibilitychange', some);
  rel = { guarda, fim() { clearInterval(t); for (const e of ['scroll', 'pointerdown', 'keydown']) removeEventListener(e, viu); document.removeEventListener('visibilitychange', some) } };
}
function para() { if (!rel) return; const r = rel; rel = null; atual = ''; r.guarda(); r.fim() }

export const pagina = {
  html(arg) { const [a, b] = arg.split('/'), t = acha(a), p = t && t.partes.find(x => x.id === b); return !textos().length ? '<div class="vazio meio"><h1>Leitura</h1><p>Os textos ainda não chegaram.</p></div>' : p ? pagina1(t, p) : t ? indice(t) : lista() },
  liga(el, arg) {
    const [a, b] = arg.split('/'), t = acha(a), p = t && t.partes.find(x => x.id === b); if (!p) { const k = el.querySelector('[data-l="papel"]'); if (k) k.onclick = () => anotaLeitura(); return para() } if (atual !== chave(t, p)) conta(chave(t, p));
    el.addEventListener('click', e => {
      const q = e.target.closest('[data-q]'), tr = e.target.closest('[data-treino]');
      if (q) { const [m, n] = q.dataset.q.split(':'), M = A.B.por[m], x = M && M.deN(+n); if (x) abreQuestao(M, x) }
      else if (tr) { const [m, l] = tr.dataset.treino.split(':'), M = A.B.por[m], v = A.com(M).v; comeca('Treino: ' + p.nome, l.split(',').map(n => M.porN.get(+n)).filter(Boolean).map(x => ({ m, q: x.q, n: x.n_pdf, v, f: '', av: 0, por: '' }))) }
      else if (e.target.closest('[data-l="fim"]')) { rel.guarda(1); const n = t.partes[t.partes.indexOf(p) + 1]; vai('#/leitura/' + (n ? chave(t, n) : t.id)) }
    });
  },
  /* o voltar do celular sobe um degrau: da parte para o texto, do texto para a lista */
  volta() { const [a, b] = (location.hash.split('/leitura/')[1] || '').split('/'); if (!a) return false; vai('#/leitura' + (b ? '/' + a : '')); return true },
  sai: para
};
