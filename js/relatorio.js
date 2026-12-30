/* relatorio.js: as contas do relatório. Recebe as contas do aplicativo (S), o banco (B) e a escolha do dono; devolve números, listas e as frases de
   "O que olhar primeiro". Não mexe em tela (quem desenha é folhas.js), por isso dá para testar sozinho (testes/relatorio.test.mjs).
   Tempo: só entra resposta com relógio e de matéria que conta no tempo médio (foraDoTempo, em nucleo.js; o dono escolhe quais). Guarda-se sempre em
   segundos; minuto só aparece na hora de escrever, em minutos e segundos (83 segundos = 1min 23s), nunca com vírgula. */
import { pct, p2, naMeta, metasDe, placar, maisErradas, errosAbertos, teimosas, puladas, foraDoTempo, armadilhas, perguntaDe, somaDias, difDias, INICIO, SEM_TEMA } from './nucleo.js';

const nf = n => Math.round(n).toLocaleString('pt-BR');
/* tempo de uma questão ou de uma página: "1min 23s" ou, se ele preferir, "83s" */
export function dura(s, un = 'min') {
  s = Math.round(s); if (un === 'seg') return nf(s) + 's';
  const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, r = s % 60; return h ? `${h}h ${p2(m)}min` : m ? `${m}min${r ? ` ${p2(r)}s` : ''}` : `${r}s`;
}
/* tempo somado: sempre em horas e minutos, com os segundos só até dez minutos */
export function total(s) { s = Math.round(s); if (s < 600) return dura(s); const m = Math.round(s / 60); return m < 60 ? m + 'min' : `${Math.floor(m / 60)}h ${p2(m % 60)}min` }

/* ------------------------------------------------------------------ a escolha: que dias, que questões */
export function limites({ per, de, ate, hoje }) {
  if (per === 'dias') { const a = de || hoje, b = ate || hoje; return a <= b ? [a, b] : [b, a] }
  if (per === 'total') return [INICIO < hoje ? INICIO : hoje, hoje];
  const n = Number(per) || 1, d = somaDias(hoje, 1 - n); return [n > 1 && d < INICIO && INICIO <= hoje ? INICIO : d, hoje];          // o que veio antes do começo só entra em "Escolher dias"
}
/* o primeiro dia com alguma coisa registrada: antes dele não há o que mostrar */
export const primeiro = (S, fim) => [S.resp.length ? S.resp[0].dia : fim, ...S.leitura.keys(), fim].sort()[0];
/* a parte do dia de cada resposta, pela mesma regra do placar: em cada matéria, as primeiras até a cota da manhã são da manhã; depois, até a cota do dia, do
   resto; o que passa é além da meta. Fora do caderno em ordem, vale de onde ele respondeu */
export function comParte(S, de, ate) {
  const M = metasDe(S), direto = M.tipo === 'dia200', feitas = new Map(), sai = [];
  for (const r of S.resp) if (r.dia >= de && r.dia <= ate) {
    let parte = ['lembrar', 'erros', 'teimosas'].includes(r.modo) ? r.modo : 'livre';
    if (naMeta(r)) { const k = r.dia + r.m, n = (feitas.get(k) || 0) + 1, tm = direto ? 0 : Math.max(0, M.manha[r.m] || 0), td = Math.max(tm, (direto ? M.dia200 : M.dia)[r.m] || 0); feitas.set(k, n); parte = n <= tm ? 'manha' : n <= td ? (direto ? 'dia' : 'resto') : 'extra' }
    sai.push({ ...r, parte });
  }
  return sai;
}
const DA_META = new Set(['manha', 'resto', 'dia']), serve = (r, que) => que === 'tudo' || (que === 'meta' ? DA_META.has(r.parte) : que === 'fora' ? !DA_META.has(r.parte) : r.parte === que);

/* certas, erradas e tempo de uma lista de respostas */
export function agrega(l, fora = new Set()) {
  const x = { n: l.length, certas: 0, erradas: 0, chutes: 0, seg: 0, tempos: 0, segFora: 0, semRelogio: 0 };
  for (const r of l) { r.ok ? x.certas++ : x.erradas++; if (r.chute) x.chutes++; if (!r.seg) x.semRelogio++; else if (fora.has(r.m)) x.segFora += r.seg; else { x.seg += r.seg; x.tempos++ } }
  x.pct = pct(x.certas, x.n); x.media = x.tempos ? x.seg / x.tempos : 0; x.porHora = x.seg ? 3600 * x.tempos / x.seg : 0; return x;
}

/* faixas de tempo: o último número é o fim da faixa, em segundos */
export const FAIXAS = [[0, 30], [30, 60], [60, 90], [90, 120], [120, 180], [180, Infinity]];
export const PROVA_Q = 70, PROVA_H = 5;          // Edital 02/2026: 70 questões; cinco horas, com a redação junto

/* ------------------------------------------------------------------ o relatório inteiro */
export function relatorio(S, B, { per = 'hoje', de = '', ate = '', que = 'tudo', hoje, ids = null, nome = '' }) {
  const fora = foraDoTempo(S), bloco = per === 'bloco'; let [ini, fim] = limites({ per: bloco ? 'hoje' : per, de, ate, hoje }), L; if (fim > hoje) fim = hoje; const um0 = primeiro(S, fim); if (ini < um0) ini = um0;
  if (bloco) { const tem = new Set(ids || []), l = S.resp.filter(r => tem.has(r.id)); if (l.length) { ini = l[0].dia; fim = l[l.length - 1].dia } L = comParte(S, ini, fim).filter(r => tem.has(r.id)) }
  else L = comParte(S, ini, fim).filter(r => serve(r, que));
  const um = ini === fim, R = { per, que, bloco, um, ini, fim, hoje, nome, fora: B.mats.filter(m => fora.has(m.id)), geral: agrega(L, fora), das: L.length ? L[0].em.slice(11, 16) : '', as: L.length ? L[L.length - 1].em.slice(11, 16) : '' };
  const T = L.filter(r => r.seg && !fora.has(r.m)), soma = l => agrega(l, fora), junta = (l, chave) => { const M = new Map(); for (const r of l) { const k = chave(r); (M.get(k) || M.set(k, []).get(k)).push(r) } return M };
  /* uma linha das listas de questões */
  const linha = r => { const q = B.acha(r.k), m = B.por[r.m], f = S.fichas.get(r.k), d = q && m.ass.deQ.get(q.q); return { m, n: r.n, k: r.k, tema: d ? (d.foco || d.folhas)[0] || '' : '', txt: q ? perguntaDe(q).replace(/\s+/g, ' ') : '', alt: r.alt || '', g: q ? q.g : '', ok: r.ok, chute: r.chute, seg: r.seg || 0, conta: !fora.has(r.m), erros: f ? f.erradas : 0, vezes: f ? f.vezes : 0, dia: r.dia } };

  /* a meta e as partes do dia */
  const datas = Array.from({ length: difDias(fim, ini) + 1 }, (_, i) => somaDias(ini, i)), P = datas.map(d => placar(S, B, d));
  R.meta = um ? P[0] : null; R.completas = P.filter(p => p.dia.t && p.dia.f >= p.dia.t).length; R.comResposta = 0;
  const partes = junta(L, r => r.parte); R.partes = ['manha', 'resto', 'dia', 'extra', 'lembrar', 'erros', 'teimosas', 'livre'].filter(k => partes.has(k)).map(k => { const l = partes.get(k); return { k, ...soma(l), das: l[0].em.slice(11, 16), as: l[l.length - 1].em.slice(11, 16), t: DA_META.has(k) && um ? P[0][k].t : 0 } });
  const dias = junta(L, r => r.dia); R.dias = datas.map((dia, i) => ({ dia, ...soma(dias.get(dia) || []), meta: P[i].dia })); R.comResposta = dias.size;

  /* por matéria: a que está fora do tempo mostra o tempo dela, mas não entra na média */
  const mats = junta(L, r => r.m); R.mats = B.mats.filter(m => mats.has(m.id)).map(m => ({ m, ...agrega(mats.get(m.id)), foraTempo: fora.has(m.id) }));

  /* tempo */
  R.faixas = FAIXAS.map(([a, z]) => ({ a, z, ...soma(T.filter(r => r.seg > a && r.seg <= z)) }));
  const ordem = T.slice().sort((a, b) => b.seg - a.seg), k = Math.min(10, Math.floor(ordem.length / 2)); R.lentas = ordem.slice(0, k).map(linha); R.rapidas = ordem.slice(ordem.length - k).reverse().map(linha);
  R.nasCertas = soma(T.filter(r => r.ok)); R.nasErradas = soma(T.filter(r => !r.ok)); R.naProva = R.geral.media * PROVA_Q;
  /* de 10 em 10, na ordem em que respondeu; com vários dias, junta a mesma altura de cada dia. Sobra pequena no fim entra no grupo anterior */
  const porDia = [...junta(T, r => r.dia).values()], maior = Math.max(0, ...porDia.map(l => l.length)), passo = maior > 220 ? 20 : 10, G = [];
  for (const l of porDia) l.forEach((r, i) => { const g = Math.floor(i / passo); (G[g] = G[g] || []).push(r) });
  if (G.length > 1 && G[G.length - 1].length < passo / 2) G[G.length - 2].push(...G.pop());
  R.ritmo = G.map((l, g) => ({ de: g * passo + 1, ate: g === G.length - 1 ? maior : (g + 1) * passo, ...soma(l) }));
  const H = junta(L, r => Number(r.em.slice(11, 13))); R.horas = [...H.keys()].sort((a, b) => a - b).map(h => ({ h, ...soma(H.get(h)) }));
  const ap = junta(L, r => r.ap || 'computador'); R.aparelhos = ['computador', 'celular'].filter(a => ap.has(a)).map(a => ({ a, ...soma(ap.get(a)) }));

  /* erros: cada questão uma vez, na ordem das matérias e do caderno */
  const er = junta(L.filter(r => !r.ok), r => r.k), onde = new Map(B.mats.map((m, i) => [m.id, i])); R.erros = [...er.values()].map(l => ({ ...linha(l[l.length - 1]), agora: l.length })).sort((a, b) => onde.get(a.m.id) - onde.get(b.m.id) || a.n - b.n);
  R.mais = maisErradas(S).filter(f => B.por[f.m]).slice(0, 15).map(f => ({ ...linha(f.ult), aberto: !f.depois }));

  /* conteúdos: com o mapa pronto, só o assunto da questão em si */
  const C = new Map(); for (const r of L) { const q = B.q.get(r.k); if (!q) continue; const d = B.por[q.m].ass.deQ.get(q.q); for (const a of d.foco || d.folhas) if (a !== SEM_TEMA) { const c = q.m + '|' + a; (C.get(c) || C.set(c, { m: B.por[q.m], nome: a, l: [] }).get(c)).l.push(r) } }
  const temas = [...C.values()].map(({ l, ...x }) => ({ ...x, ...soma(l) })), piso = um ? 3 : 5;
  R.piores = temas.filter(x => x.erradas).sort((a, b) => b.erradas - a.erradas || a.pct - b.pct || b.n - a.n); R.bons = temas.filter(x => x.n >= piso && x.pct >= 80).sort((a, b) => b.pct - a.pct || b.n - a.n);
  const arm = armadilhas(L, B); R.tec = arm.tec; R.art = arm.art;
  R.rever = { abertos: errosAbertos(S).length, teimosas: teimosas(S).length, puladas: puladas(S).length }; R.puladas = puladas(S).filter(p => p.dia >= ini && p.dia <= fim).length;

  /* leitura: a do aplicativo e a do papel, que ele anota em páginas e minutos */
  const papel = S.papel.filter(x => x.dia >= ini && x.dia <= fim), LD = datas.map(dia => { const l = papel.filter(x => x.dia === dia), seg = l.reduce((s, x) => s + x.seg, 0); return { dia, papel: seg, pag: l.reduce((s, x) => s + x.pag, 0), tela: Math.max(0, (S.leitura.get(dia) || 0) - seg) } }), ld = c => LD.reduce((s, x) => s + x[c], 0);
  const segP = ld('papel'), pag = ld('pag'), tela = ld('tela'); R.leitura = { papel: segP, pag, tela, total: segP + tela, media: pag ? segP / pag : 0, porHora: segP ? 3600 * pag / segP : 0, dias: LD, lista: papel.slice().reverse() };

  /* o período anterior, do mesmo tamanho, só depois do começo e com pelo menos 10 respostas */
  R.antes = null; if (!bloco && per !== 'total') {
    let a, z; if (um) { const u = S.resp.filter(r => r.dia < ini && r.dia >= INICIO).pop(); a = z = u && u.dia } else { z = somaDias(ini, -1); a = somaDias(ini, -datas.length); if (a < INICIO) a = INICIO }
    if (z && z >= INICIO) { const x = soma(comParte(S, a, z).filter(r => serve(r, que))); if (x.n >= 10) R.antes = { ...x, de: a, ate: z } }
  }
  return R;
}

/* ------------------------------------------------------------------ o que olhar primeiro: fatos, tirados dos números. **negrito** é marcado assim */
export function frases(R, un = 'min') {
  const g = R.geral, l = [], d = s => dura(s, un), vezes = (n, um, varios) => `${nf(n)} ${n === 1 ? um : varios}`, poe = (i, t) => l.push({ i, t }); if (!g.n) return l;
  const errou = R.mats.filter(x => x.erradas >= 2).sort((a, b) => b.erradas - a.erradas || a.pct - b.pct)[0], pior = R.mats.filter(x => x.n >= 3 && x.pct <= g.pct - 10).sort((a, b) => a.pct - b.pct || b.n - a.n)[0];
  if (errou) poe('x', `**${errou.m.nome}** foi onde você mais errou: ${errou.erradas} de ${errou.n}.`);
  if (pior && pior !== errou) poe('barras', `O acerto mais baixo foi em **${pior.m.nome}**: ${pior.pct}%, ${pior.certas} de ${pior.n}.`);
  const t = R.piores.find(x => x.erradas >= 2); if (t) poe('livro', `O conteúdo que mais derrubou: **${t.nome}** (${t.m.nome}), ${t.erradas} erros em ${t.n}.`);
  if (R.tec[0] && R.tec[0].n >= 2) poe('alvo', `A armadilha que mais pegou você: **${R.tec[0].nome}**, ${R.tec[0].n} vezes.`);
  const denovo = R.erros.filter(x => x.erros > x.agora).length; if (denovo) poe('volta', `**${denovo} das questões que você errou** já ${denovo === 1 ? 'tinha sido errada' : 'tinham sido erradas'} antes.`);
  if (g.chutes) poe('fala', `**${vezes(g.chutes, 'acerto foi', 'acertos foram')} no chute.** Sem ${g.chutes === 1 ? 'ele' : 'eles'}, seriam ${pct(g.certas - g.chutes, g.n)}% de acerto.`);
  const [m, r] = ['manha', 'resto'].map(k => R.partes.find(p => p.k === k)); if (m && r && m.n >= 10 && r.n >= 10) poe('troca', `Da manhã para o resto do dia, o acerto foi de **${m.pct}% para ${r.pct}%**${m.media && r.media ? `, e o tempo por questão, de ${d(m.media)} para ${d(r.media)}` : ''}.`);
  const c = R.nasCertas, e = R.nasErradas; if (c.tempos >= 3 && e.tempos >= 3 && Math.abs(e.media / c.media - 1) >= 0.15) poe('relogio', `Nas erradas você levou **${d(e.media)}** por questão; nas certas, **${d(c.media)}**.`);
  const cinco = R.lentas.slice(0, 5).reduce((s, x) => s + x.seg, 0); if (g.tempos >= 20 && cinco / g.seg >= 0.2) poe('relogio', `As **5 mais demoradas** levaram ${total(cinco)}, ${pct(cinco, g.seg)}% do tempo.`);
  const meia = g.media / 2, rap = R.erros.filter(x => x.conta && x.seg && x.seg < meia).length; if (g.tempos >= 10 && rap >= 2) poe('alvo', `**${rap} erros** vieram de respostas rápidas, em menos de ${d(meia)}.`);
  if (!R.um && R.completas) poe('ok', `Meta do dia completa em **${R.completas} de ${vezes(R.comResposta, 'dia', 'dias')}** de estudo.`);
  return l;
}
