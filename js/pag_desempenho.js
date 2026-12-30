/* pag_desempenho.js: como está indo, por período. Tudo sai das respostas; nada é digitado aqui. */
import { A } from './estado.js';
import { esc, nf, pl, I, opcoes, ligaOpcoes, rosca, legenda, colunas, acerto, dataBR, enumera } from './tela.js';
import { dura } from './relatorio.js';
import { artigo } from './painel.js';
import { resumo, porDia, porMateria, porAssunto, porArmadilha, porVolta, porHora, firmes, previsao, errosAbertos, placar, somaDias, difDias, diaSemana, pct, foraDoTempo, INICIO } from './nucleo.js';

const PER = [['hoje', 'Hoje'], ['7', '7 dias'], ['30', '30 dias'], ['valendo', `Desde ${dataBR(INICIO)}`], ['tudo', 'Tudo']], SEM3 = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
let per = 'valendo', ordem = 'cad';          // abre no que vale: do dia em que o estudo começou para cá. O que veio antes está em Tudo
const primeiro = () => [...A.S.resp, ...A.S.cont].reduce((m, x) => x.dia < m ? x.dia : m, A.hoje);
/* dias do período, sem passar de 60 colunas nem mostrar vazio antes do primeiro registro */
function dias() { const hoje = A.hoje, n = per === 'valendo' ? Math.max(1, Math.min(60, difDias(hoje, INICIO) + 1)) : Math.min(per === 'tudo' ? 60 : Number(per), Math.max(7, difDias(hoje, primeiro()) + 1)); return Array.from({ length: n }, (_, i) => somaDias(hoje, i - n + 1)) }

function quadroGeral(x) {
  const d = per === 'hoje' ? [] : dias(), H = porHora(A.S, per, A.hoje).filter(h => h.certas + h.erradas), meta = x.total - x.fora, sem = A.B.mats.filter(m => foraDoTempo(A.S).has(m.id)).map(m => m.nome);
  const rot = k => (o, longo) => longo ? dataBR(o.dia) : k <= 7 ? (o.dia === A.hoje ? 'hoje' : SEM3[diaSemana(o.dia)]) : dataBR(o.dia);
  return `<section class="ger"><div class="placar">${rosca(x, 150)}${legenda(x)}</div><dl class="nums"><div><dt>Na meta</dt><dd>${nf(meta)}</dd></div><div><dt>Por fora</dt><dd>${nf(x.fora)}</dd></div><div><dt>Tempo por questão${sem.length ? `<small>sem ${esc(enumera(sem))}</small>` : ''}</dt><dd>${x.comTempo ? dura(x.seg / x.comTempo, A.cfg('tempo.unidade', 'min')) : '–'}</dd></div><div><dt>Acertos no chute</dt><dd>${nf(x.chutes)}</dd></div></dl></section>
  ${d.length > 1 ? `<section><h2>Por dia</h2>${colunas(porDia(A.S, d), rot(d.length), 170)}</section>` : ''}
  ${H.length ? `<section><h2>Por horário</h2>${colunas(H, (h, longo) => longo ? `Das ${h.h}h às ${h.h + 1}h` : h.h + 'h', 120)}</section>` : ''}`;
}
function materias() {
  const F = firmes(A.S, A.B), er = errosAbertos(A.S), l = porMateria(A.S, A.B, per, A.hoje).map((x, i) => ({ ...x, fi: F[i], er: er.filter(f => f.m === x.m.id).length }));
  const com = l.filter(x => x.total), sem = l.filter(x => !x.total); if (ordem === 'pior') com.sort((a, b) => Number(!a.resp) - Number(!b.resp) || a.pct - b.pct);
  return `<section><header class="sec"><h2>Por matéria</h2>${opcoes('ordem', 'Ordem das matérias', [['cad', 'Na ordem dos cadernos'], ['pior', 'Do pior para o melhor']], ordem)}</header>
    ${com.length ? `<div class="rola"><table class="tb mat"><thead><tr><th>Matéria</th><th>Resolvidas</th><th class="lg">Acerto</th><th></th><th>Em erro</th><th>Firmes</th></tr></thead><tbody>${com.map(x => `<tr><td><a href="#/caderno/${x.m.id}">${esc(x.m.nome)}</a></td><td>${nf(x.total)}</td><td class="lg">${acerto(x)}</td><td><b>${x.resp ? x.pct + '%' : '–'}</b></td><td>${x.er}</td><td>${x.fi.firmes} <small>de ${x.fi.total}</small></td></tr>`).join('')}</tbody></table></div>` : ''}
    ${sem.length ? `<p class="nota">Sem nada no período: ${sem.map(x => esc(x.m.nome)).join(', ')}.</p>` : ''}</section>`;
}
function derruba() {
  const l = porAssunto(A.S, A.B, per, A.hoje).filter(x => x.erradas).slice(0, 10), t = porArmadilha(A.S, A.B, per, A.hoje), faltam = A.B.mats.filter(m => !m.tem).length;
  const tabela = (nome, x) => x.length ? `<section><h2>${nome}</h2><ol class="rank">${x.slice(0, 8).map(y => `<li><span>${esc(y.nome)}</span><b>${pl(y.n, 'erro', 'erros')}</b></li>`).join('')}</ol></section>` : '';
  return `<section><h2>Assuntos que mais derrubam</h2>${l.length ? `<ol class="rank">${l.map(x => `<li><span>${esc(x.nome)}<small>${esc(A.B.por[x.m].nome)}</small></span><b>${pl(x.erradas, 'erro', 'erros')}</b><em>em ${x.resp}</em></li>`).join('')}</ol>` : '<p class="vazio">Nenhum erro por assunto neste período.</p>'}${faltam ? `<p class="nota">Só entram os cadernos que já chegaram. Faltam ${faltam}.</p>` : ''}</section>${tabela('Armadilhas em que você cai', t.tec)}${tabela('Artigos que mais derrubam', t.art.map(y => ({ ...y, nome: artigo(y.nome) })))}`;
}
function voltas() {
  const l = A.B.mats.map(m => [m, porVolta(A.S, m.id)]).filter(([, v]) => v.length > 1);
  return l.length ? `<section><h2>De uma volta para a outra</h2><div class="rola"><table class="tb"><thead><tr><th>Matéria</th><th>Antes</th><th>Agora</th><th>Mudou</th></tr></thead><tbody>${l.map(([m, v]) => { const a = v[v.length - 2], b = v[v.length - 1], d = b.pct - a.pct; return `<tr><td>${esc(m.nome)}</td><td>${a.pct}% <small>na ${a.v}ª, em ${nf(a.resp)}</small></td><td>${b.pct}% <small>na ${b.v}ª, em ${nf(b.resp)}</small></td><td>${d > 0 ? 'subiu ' + d : d < 0 ? 'caiu ' + -d : 'igual'}</td></tr>` }).join('')}</tbody></table></div></section>` : '';
}
function semana() {
  const p = previsao(A.S, A.hoje); if (!p.some(d => d.sem)) return '';
  return `<section><h2>Próximos 7 dias</h2><p class="nota">Quantas chegam na hora boa de rever. É só um aviso: a Revisão não tem fila nem limite.</p>${colunas(p, (d, longo) => longo ? dataBR(d.dia) : SEM3[diaSemana(d.dia)], 110)}</section>`;
}
function diaADia() {
  const l = dias().reverse().map(d => [d, resumo({ ...A.S, resp: A.S.resp.filter(r => r.dia === d), cont: A.S.cont.filter(c => c.dia === d) }, 'tudo', A.hoje), placar(A.S, A.B, d)]).filter(([, x]) => x.total);
  return l.length ? `<section><h2>Dia a dia</h2><div class="rola"><table class="tb"><thead><tr><th>Dia</th><th>Questões</th><th>Certas</th><th>Erradas</th><th>Acerto</th><th>Meta de hoje no dia</th></tr></thead><tbody>${l.map(([d, x, p]) => `<tr><td>${SEM3[diaSemana(d)]}, ${dataBR(d)}</td><td>${nf(x.total)}</td><td>${x.resp ? nf(x.certas) : '–'}</td><td>${x.resp ? nf(x.erradas) : '–'}</td><td>${x.resp ? pct(x.certas, x.resp) + '%' : '–'}</td><td>${p.dia.f} de ${p.dia.t}</td></tr>`).join('')}</tbody></table></div></section>` : '';
}

export const pagina = {
  html() {
    const x = resumo(A.S, per, A.hoje);
    return `<header class="cab"><h1>Desempenho</h1><div class="rl-b">${opcoes('per', 'Período', PER, per)}<a class="bt2" href="#/relatorio/${per === 'valendo' || per === 'tudo' ? 'total' : per}">${I('pdf')}Relatório</a></div></header>${x.total ? `${quadroGeral(x)}${materias()}<div class="duas">${derruba()}${semana()}</div>${voltas()}${per === 'hoje' ? '' : diaADia()}` : `<p class="vazio">${per === 'hoje' ? 'Hoje ainda não tem nenhuma questão.' : 'Nada registrado neste período.'}</p>`}`;
  },
  liga(el) { ligaOpcoes(el, (n, v) => { n === 'per' ? per = v : ordem = v; A.desenha() }) }
};
