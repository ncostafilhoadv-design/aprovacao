/* pag_inicio.js: a primeira tela. A meta de hoje, onde começar, os atalhos por fora da meta e os últimos 7 dias. */
import { A } from './estado.js';
import { D } from './dados.js';
import { situacao } from './aparelhos.js';
import { vai } from './navega.js';
import { $, esc, nf, pl, I, enumera, roda, rosca, legenda, colunas, barra, quadro, fechaQuadro, dataBR, aviso } from './tela.js';
import { placar, resumo, porDia, somaDias, diaSemana, avisoProva, avisoRevisao, errosAbertos, blocoMeta, seguidas } from './nucleo.js';
import { emAndamento } from './questao.js';
import { comecaMeta, comecaCaderno, listaMetas, ligaMetas, parteDe } from './pag_resolver.js';
import { comecaLembrar } from './pag_revisao.js';
import { tempo } from './pag_leitura.js';

const SEM = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'], MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export const extenso = k => `${SEM[diaSemana(k)]}, ${Number(k.slice(8))} de ${MES[Number(k.slice(5, 7)) - 1]}`;
export const SEM3 = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

/* caderno da roda: o que ele escolheu em "Trocar"; senão, o último que respondeu pelo aplicativo; senão, o primeiro com PDF */
function caderno() {
  const tem = A.comPdf(); if (!tem.length) return A.B.mats[0];
  const c = A.B.por[A.cfg('inicio.caderno')]; if (c && c.tem) return c;
  for (let i = A.S.resp.length - 1; i >= 0; i--) { const r = A.S.resp[i], m = A.B.por[r.m]; if (r.av && m && m.tem) return m }
  return tem[0];
}

const semBarra = () => matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
function avisos(hoje) {
  const p = avisoProva(A.S, hoje), r = avisoRevisao(A.S, hoje), l = [], g = D.leitura && D.leitura.textos.find(t => t.id === 'guia');
  if (D.celular && D.nova) l.push(`<li><p><b>Há uma versão nova do aplicativo.</b> Trocar leva um segundo.</p><button type="button" class="lk" data-v="troca">Atualizar</button></li>`);
  if (D.celular && !semBarra() && A.S.cfg['avisoInstala.visto'] !== hoje) l.push(`<li><p><b>Falta instalar</b> na tela do celular.</p><button type="button" class="lk" data-v="instala">Instalar</button><button type="button" class="ib" data-visto="avisoInstala" aria-label="Fechar este aviso">${I('x')}</button></li>`);
  if (g && !A.S.cfg['avisoGuia.visto'] && !g.partes.some(x => A.S.lidos.has('guia/' + x.id))) l.push(`<li><p><b>Como usar no dia a dia.</b> Leitura de ${tempo(g)} minutos.</p><a class="lk" href="#/leitura/guia">Ler</a><button type="button" class="ib" data-visto="avisoGuia" aria-label="Fechar este aviso">${I('x')}</button></li>`);
  const da = p && `<li><p>${p.faltam === 0 ? '<b>A prova é hoje.</b> Boa prova!' : `<b>${p.faltam === 1 ? 'Falta 1 dia' : `Faltam ${p.faltam} dias`} para a prova</b>, em 14 de março.`}</p><button type="button" class="ib" data-visto="avisoProva" aria-label="Fechar este aviso">${I('x')}</button></li>`;
  if (r) l.push(`<li><p><b>Hora de rever os erros.</b> ${r.lista.length === 1 ? 'Há 1 questão que você errou' : `São ${nf(r.lista.length)} questões que você errou`} nos últimos ${r.dias} dias.</p><a class="lk" href="#/revisao/erros">Rever agora</a><button type="button" class="ib" data-visto="avisoRevisao" aria-label="Fechar este aviso">${I('x')}</button></li>`);
  if (da) l.push(da); return l.length ? `<ul class="avisos">${l.slice(0, D.celular ? 2 : 9).join('')}</ul>` : '';          // no celular, dois por vez: o botão da meta fica na primeira tela
}

/* uma linha, só quando há dois aparelhos ligados: as respostas estão iguais? */
const CURTO = { ok: 'Igual nos dois aparelhos', indo: 'Conferindo com o outro aparelho' };
function situ() {
  const s = situacao(); if (!s) return D.celular ? `<a class="cab-s" href="#/ajustes">${I('ajuste')}<span>Ainda não ligado ao computador</span></a>` : '';
  return `<a class="cab-s ${s[0]}" href="#/ajustes">${I(s[0] === 'ok' ? 'ok' : s[0] === 'mal' ? 'x' : 'volta')}<span>${esc(CURTO[s[0]] && !(D.sinc && D.sinc.falta) ? CURTO[s[0]] : s[2] || s[1])}</span></a>`;
}

export const pagina = {
  html() {
    const hoje = A.hoje, m = caderno(), c = A.com(m), b = emAndamento(), dias = Array.from({ length: 7 }, (_, i) => somaDias(hoje, i - 6)), R = resumo(A.S, '7', hoje), P = placar(A.S, A.B, hoje);
    const abertos = errosAbertos(A.S), err = abertos.filter(f => f.m === m.id).length, direto = P.tipo === 'dia200', parte = parteDe(P), acabou = P.dia.f >= P.dia.t, itens = acabou ? [] : blocoMeta(A.S, A.B, hoje, parte).itens, por = A.B.mats.map(x => [x, itens.filter(i => i.m === x.id).length]).filter(x => x[1]);
    const bt = []; const bota = (v, t, p) => bt.push(`<button type="button" class="${bt.length ? 'bt-c' : 'bt-b'}" data-v="${v}">${t}${p ? `<small>${p}</small>` : ''}</button>`);
    /* cada botão diz sozinho o que faz: o verbo em cima; embaixo, quais questões e de onde */
    if (b) bota('continua', 'Continuar o que você começou', `${esc(b.nome)}: ${b.feitas} de ${b.total} respondidas`);
    if (acabou) bota('lembrar', 'Revisar 20 para lembrar', 'a meta de hoje está completa');
    else if (itens.length && !(b && b.modo === 'meta')) bota('meta', { manha: 'Fazer a meta da manhã', resto: 'Fazer o resto da meta', dia: 'Fazer a meta do dia' }[parte], `${por.length > 3 ? `${nf(itens.length)} questões de ${por.length} cadernos, a começar por ${esc(por[0][0].nome)}` : `${enumera(por.map(([x, k]) => `${k} de ${esc(x.nome)}`))}, de onde você parou`}`);
    if (m.porN.has(c.n)) { const k = seguidas(A.S, m, 20, hoje); bota('resolver', `Resolver ${k} de ${esc(m.nome)}`, `só este caderno, da ${c.n} em diante`) }
    return `<header class="cab"><div><h1>Olá${D.nome ? ', ' + esc(D.nome) : ''}</h1><p>${extenso(hoje)}</p><div data-situ>${situ()}</div></div><a class="ib so-cel" href="#/ajustes" aria-label="Ajustes">${I('ajuste')}</a></header>${avisos(hoje)}
    <div class="ini"><div class="ini-a">
      <section class="capa"><div class="disco">${roda(m, A.S, c, D.celular ? 128 : 232)}</div><div class="capa-t">
        <h2>${esc(m.nome)}</h2><p>${m.tem ? `${err ? pl(err, 'erro em aberto', 'erros em aberto') : 'Nenhum erro em aberto'}. Um traço por questão.` : 'O PDF deste caderno ainda não chegou.'}</p>
        <div class="capa-b">${bt.join('')}</div><div class="capa-l"><button type="button" data-v="trocar">${I('troca')}Trocar de caderno</button><a href="#/caderno/${m.id}">Abrir o caderno</a></div></div></section>
      <nav class="porfora" aria-label="Por fora da meta"><h2>Por fora da meta${P.fora ? `<small>${nf(P.fora)} hoje</small>` : ''}</h2><a href="#/revisao">${I('volta')}<span><b>Revisão</b><small>para não esquecer</small></span></a><a href="#/revisao/erros">${I('x')}<span><b>Erros</b><small>${abertos.length ? nf(abertos.length) + ' em aberto' : 'nenhum em aberto'}</small></span></a><a href="#/resolver/livre">${I('mistura')}<span><b>Livre</b><small>você escolhe tudo</small></span></a></nav>
      <section class="sete"><header><h2>Últimos 7 dias</h2><a class="lk" href="#/desempenho">Ver tudo</a></header>
        <div class="sete-c"><div class="placar">${rosca(R)}${legenda(R)}</div>${colunas(porDia(A.S, dias), (d, longo) => longo ? `${SEM[diaSemana(d.dia)]}, ${dataBR(d.dia)}` : d.dia === hoje ? 'hoje' : SEM3[diaSemana(d.dia)])}</div></section>
    </div>
    <section class="metas"><header><h2>Metas de hoje</h2><a class="lk" href="#/resolver">Resolver</a></header>
      ${direto ? '' : `<div class="mg"><span>Manhã</span><b>${P.manha.f} de ${P.manha.t}</b>${barra(P.manha.f, P.manha.t)}</div>`}<div class="mg"><span>Dia</span><b>${P.dia.f} de ${P.dia.t}</b>${barra(P.dia.f, P.dia.t)}</div>
      ${P.extras ? `<p class="nota">Mais ${pl(P.extras, 'questão', 'questões')} além da meta.</p>` : ''}${listaMetas(P, parte, true)}${P.total + P.fora ? `<a class="bt2 rl-i" href="#/relatorio/hoje">${I('pdf')}Relatório de hoje</a>` : ''}</section></div>`;
  },
  liga(el) {
    ligaMetas(el);
    const pinta = () => { const s = $('[data-situ]', el); if (!el.isConnected) return removeEventListener('sinc', pinta); if (s) s.innerHTML = situ() }; addEventListener('sinc', pinta);
    el.addEventListener('click', e => {
      const v = e.target.closest('[data-visto]'); if (v) { A.ajusta(v.dataset.visto + '.visto', A.hoje); return A.desenha() }
      const a = e.target.closest('[data-v]'); if (!a) return; const m = caderno();
      if (a.dataset.v === 'continua') vai('#/questao');
      else if (a.dataset.v === 'troca') import('./abertura.js').then(x => x.trocaVersao());
      else if (a.dataset.v === 'instala') import('./abertura.js').then(async x => { if (!await x.instala()) aviso('No Chrome, toque nos três pontinhos, no alto, e em Instalar aplicativo.') });
      else if (a.dataset.v === 'resolver') comecaCaderno(m.id);
      else if (a.dataset.v === 'meta') comecaMeta(parteDe(placar(A.S, A.B, A.hoje)));
      else if (a.dataset.v === 'lembrar') comecaLembrar();
      else quadro('Trocar de caderno', `<ul class="esc">${A.B.mats.map(x => { const c = A.com(x); return `<li><button type="button" data-m="${x.id}"${x.tem ? '' : ' disabled'}${x.id === m.id ? ' aria-current="true" autofocus' : ''}><b>${esc(x.nome)}</b><small>${x.tem ? `começar na ${c.n} de ${x.ultimo}` : 'falta o PDF'}</small></button></li>` }).join('')}</ul>`, c => c.addEventListener('click', ev => { const x = ev.target.closest('[data-m]'); if (x) fechaQuadro(() => { A.ajusta('inicio.caderno', x.dataset.m); A.desenha() }) }));
    });
  }
};
