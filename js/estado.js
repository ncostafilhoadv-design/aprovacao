/* estado.js: o que todas as telas usam: o banco (A.B), as contas (A.S), o dia de hoje e os ajustes.
   Gravar qualquer coisa refaz as contas na hora. */
import { D, grava as escreve } from './dados.js';
import { montaBanco, monta, isoLocal, diaDe, comecar, escolhe, intercala, sorte, naOrdem, escolhaVale } from './nucleo.js';

export const A = {
  B: null, S: null, desenha() { },
  get hoje() { return diaDe(isoLocal()) },
  banco() { A.B = montaBanco(D.materias, D.questoes, D.mapas, D.espacos, D.temas); A.refaz() },
  refaz() { A.S = monta(D.eventos, A.B); A.B.mats = naOrdem(A.S, A.B) },          // em todas as telas, as matérias na ordem da meta
  grava(t, x) { const e = escreve(t, x); A.refaz(); return e },
  cfg(k, falta) { const v = A.S.cfg[k]; return v === undefined ? falta : v },
  ajusta(k, val) { return A.grava('cfg', { k, val }) },
  desfaz(de) { return A.grava('anula', { de }) },
  com(m, f, nums) { return comecar(A.S, m, f, nums) },
  /* anotação ('nota'), comentário na versão dele ('com') e dúvida ('duv'): só grava se mudou */
  escrito: (t, k) => ({ nota: A.S.notas, com: A.S.coms, duv: A.S.duvidas })[t].get(k),
  escreve(t, q, txt) { const x = A.escrito(t, q.q); if ((x ? x.txt : '') === txt) return false; A.grava(t, { m: q.m, q: q.q, n: q.n_pdf, txt }); return true },
  querCartao(q, val) { A.grava('cart', { m: q.m, q: q.q, n: q.n_pdf, val }) },
  comPdf() { return A.B.mats.filter(m => m.tem) }
};

/* ajustes da tela, com o valor de fábrica */
export const TELA = { letra: 'normal', foco: 'nao', crono: 'sim', cronoSozinho: 'sim', motivo: 'nao', acesa: 'sim' };
export const daTela = k => A.cfg('tela.' + k, TELA[k]);

/* última seleção da aba Livre: cadernos, o que resolver, em que ordem, banca, quantidade e assuntos de cada um */
export function selecao() {
  const tem = new Set(A.comPdf().map(m => m.id)), s = { cads: [], que: 'giro', ordem: 'ordem', banca: '', qtd: 20, ass: {}, ...A.cfg('giro.ultimo', {}) };
  s.cads = s.cads.filter(id => tem.has(id)); if (!s.cads.length && tem.size) s.cads = [[...tem][0]];
  s.ass = Object.fromEntries(Object.entries(s.ass || {}).filter(([id, fc]) => tem.has(id) && escolhaVale(A.B.por[id], fc)));
  return JSON.parse(JSON.stringify(s));
}
export const filtroDe = (s, id) => ({ ...(s.ass[id] || {}), banca: s.banca });
export function itensDe(s) {
  return A.B.mats.filter(m => s.cads.includes(m.id)).map(m => {
    const op = { que: s.que, ordem: ordemDe(s), fc: filtroDe(s, m.id), hoje: A.hoje };
    return { m, itens: escolhe(A.S, m, { ...op, qtd: s.qtd }), cabem: s.qtd ? escolhe(A.S, m, { ...op, qtd: 0 }).length : 0 };
  });
}
/* o inteligente só existe para o caderno todo: nos erros e nas novas ele não muda nada */
export const ordemDe = s => s.que !== 'giro' && s.ordem === 'inteligente' ? 'ordem' : s.ordem;
/* um caderno depois do outro; em "misturado", todos embaralhados, sem duas seguidas do mesmo quando der */
export function juntos(g, s) {
  const l = g.flatMap(x => x.itens); if (ordemDe(s) !== 'misto') return l;
  const vez = 'junto' + A.hoje + A.S.resp.length; return intercala(l.sort((a, b) => sorte(a.q + vez) - sorte(b.q + vez)));
}
