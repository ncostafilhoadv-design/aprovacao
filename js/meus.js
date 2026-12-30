/* meus.js: os cadernos do próprio dono. Aqui moram o marcador no alto da questão e a pequena aba que ele abre (toque, clique ou tecla S): digitou, escolheu, fechou.
   A lista deles e cada um por dentro ficam em pag_cadernos.js. As contas, em nucleo.js (cadernosDele, procuraCaderno). */
import { A } from './estado.js';
import { N } from './navega.js';
import { $, $$, esc, pl, I, quadro, fechaQuadro, aviso, enumera } from './tela.js';
import { cadernosDele, procuraCaderno, nomeLimpo } from './nucleo.js';

export const meus = () => cadernosDele(A.S, A.B);
export const nomeia = (id, nome) => A.grava('cfg', { k: 'cad.' + id, val: nome });
export const poe = (id, q, dentro) => A.grava('cfg', { k: `cad.${id}.${q}`, val: dentro ? 1 : 0 });
const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5);

/* sempre no mesmo lugar, apagado; cheio quando a questão já está em algum. Questão guardada, fora do edital, não entra em caderno */
export function marcador(q) {
  if (!q || A.B.fora.has(q.q)) return ''; const l = meus().filter(c => c.qs.includes(q.q)).map(c => c.nome);
  return `<button type="button" class="ib marcador${l.length ? ' on' : ''}" data-a="caderno" aria-label="Pôr em um caderno meu${l.length ? `. Está em ${esc(enumera(l))}` : ''}" title="${l.length ? 'Está em ' + esc(enumera(l)) : 'Pôr em um caderno meu (S)'}">${I('marcador')}</button>`;
}

/* depois() redesenha o marcador da tela de baixo */
export function abaCaderno(q, depois) {
  const l = meus(), dentro = c => c.qs.includes(q.q); let ops = [], at = 0;
  const usa = o => {
    if (!o) return; const id = o.novo ? novoId() : o.c.id, nome = o.novo || o.c.nome, tira = !o.novo && dentro(o.c), ev = [...(o.novo ? [nomeia(id, nome)] : []), poe(id, q.q, !tira)];
    fechaQuadro(() => { depois(); aviso(o.novo ? `Caderno “${nome}” criado, com esta questão.` : tira ? `Tirada de “${nome}”.` : `Guardada em “${nome}”.`, 'Desfazer', () => { ev.forEach(e => A.desfaz(e.id)); depois() }) });
  };
  /* no celular, com cadernos já criados, o teclado não sobe sozinho: basta tocar em um deles */
  quadro('Pôr em um caderno', `<form class="busca" autocomplete="off">${I('lupa')}<input type="search" maxlength="60" placeholder="${l.length ? 'Procurar ou criar' : 'Nome do caderno novo'}" aria-label="Nome do caderno" autocapitalize="sentences" enterkeyhint="done" role="combobox" aria-expanded="true" aria-controls="cd-l" aria-autocomplete="list"${N.cel && l.length ? '' : ' autofocus'}></form><div class="cd-l" id="cd-l" role="listbox" aria-label="Meus cadernos" tabindex="-1"${N.cel && l.length ? ' autofocus' : ''}></div>`, c => {
    const campo = $('input', c), cx = $('.cd-l', c);
    const mostra = () => {
      const t = nomeLimpo(campo.value), { achados, igual } = procuraCaderno(l, t); ops = [...achados.map(x => ({ c: x })), ...(t && !igual ? [{ novo: t }] : [])]; at = Math.max(0, Math.min(at, ops.length - 1));
      cx.innerHTML = ops.map((o, i) => `<button type="button" class="cd${i === at ? ' at' : ''}" id="cd-${i}" role="option" aria-selected="${i === at}" tabindex="-1" data-i="${i}">${o.novo ? `${I('soma')}<b>Criar “${esc(o.novo)}”</b>` : `${dentro(o.c) ? I('ok') : I('marcador')}<b>${esc(o.c.nome)}</b><small>${dentro(o.c) ? 'tirar' : pl(o.c.qs.length, 'questão', 'questões')}</small>`}</button>`).join('') || '<p class="nota">Escreva um nome e aperte Enter. O caderno é criado na hora, já com esta questão.</p>'.replace('aperte Enter', N.cel ? 'confirme no teclado' : 'aperte Enter');
      campo.setAttribute('aria-activedescendant', ops.length ? 'cd-' + at : ''); const x = $('.cd.at', cx); if (x) x.scrollIntoView({ block: 'nearest' });
    };
    campo.addEventListener('input', () => { at = 0; mostra() });
    campo.addEventListener('keydown', e => { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!d || !ops.length) return; e.preventDefault(); at = (at + d + ops.length) % ops.length; mostra() });
    $('form', c).addEventListener('submit', e => { e.preventDefault(); if (nomeLimpo(campo.value) || l.length) usa(ops[at]) });
    cx.addEventListener('click', e => { const x = e.target.closest('[data-i]'); if (x) usa(ops[Number(x.dataset.i)]) }); mostra();
  }, 'aba');
}
/* clicar no marcador não tira o foco de onde estava: fechada a aba, o Enter e as letras continuam valendo na questão */
document.addEventListener('mousedown', e => { if (e.target.closest && e.target.closest('.marcador')) e.preventDefault() });
