/* pag_ajustes.js: metas, tela, avisos, cópia de segurança e fechar o programa. */
import { A, daTela } from './estado.js';
import { D, pede, carrega, naFila, copia as arquivoCopia, restaura as doArquivo, procura } from './dados.js';
import { N, vai } from './navega.js';
import { quadroAparelhos, ligaAparelhos } from './aparelhos.js';
import { $, $$, esc, nf, pl, I, opcoes, ligaOpcoes, chave, pergunta, aviso } from './tela.js';
import { metasDe, METAS } from './nucleo.js';
import { LETRAS } from './questao.js';
import { mudaOrdem } from './pag_resolver.js';
import { ajusteTempo, ligaMaterias } from './pag_relatorio.js';

const AVISO = [['sabado', 'Todo sábado'], ['3', 'A cada 3 dias'], ['15', 'A cada 15 dias'], ['nunca', 'Nunca']];
const kb = n => n < 1048576 ? Math.max(1, Math.round(n / 1024)) + ' KB' : (n / 1048576).toFixed(1).replace('.', ',') + ' MB';
const quando = s => { const d = new Date(s * 1000); return d.toLocaleDateString('pt-BR') + ' às ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) };
let abertas = false;

function metas() {
  const M = metasDe(A.S), cols = M.tipo === 'dia200' ? [['dia200', 'No dia']] : [['manha', 'Manhã'], ['dia', 'Dia todo']], soma = k => A.B.mats.reduce((s, m) => s + (M[k][m.id] || 0), 0), mudou = cols.some(([k]) => A.S.cfg['metas.' + k] && Object.keys(A.S.cfg['metas.' + k]).length);
  return `<section class="aj"><h2>Meta do dia</h2>${opcoes('meta', 'Meta do dia', [['manha50', '50 de manhã e 150 depois'], ['dia200', '200 no dia']], M.tipo)}
    <details${abertas ? ' open' : ''}><summary>Quantas de cada matéria</summary><div class="rola"><table class="tb cotas"><thead><tr><th>Matéria</th>${cols.map(c => `<th>${c[1]}</th>`).join('')}</tr></thead><tbody>${A.B.mats.map(m => `<tr><td>${esc(m.nome)}</td>${cols.map(([k, t]) => `<td><input type="number" inputmode="numeric" min="0" max="200" value="${M[k][m.id] || 0}" data-cota="${k}" data-m="${m.id}" aria-label="${esc(m.nome)}, ${t}"></td>`).join('')}</tr>`).join('')}</tbody><tfoot><tr><th>Total</th>${cols.map(([k]) => `<th>${soma(k)}</th>`).join('')}</tr></tfoot></table></div>${mudou ? '<button type="button" class="bt2 p" data-j="padrao">Voltar às quantidades combinadas</button>' : ''}</details><button type="button" class="bt2" data-j="ordem">Mudar a ordem das matérias</button></section>`;
}
function tela() {
  return `<section class="aj"><h2>Questão na tela</h2><div class="op-l"><b>Tamanho da letra</b>${opcoes('letra', 'Tamanho da letra', LETRAS, daTela('letra'))}</div>
    ${D.celular ? '' : chave('data-ch="foco"', 'Responder sempre no modo foco', 'A tela cheia liga sozinha quando você começa um bloco e desliga quando sai das questões. A qualquer hora, a tecla F liga e desliga.', daTela('foco') === 'sim')}${chave('data-ch="crono"', 'Cronômetro', 'No canto de baixo, apagado.', daTela('crono') === 'sim')}${chave('data-ch="cronoSozinho"', 'Começar a contar sozinho', 'Desligado, ele espera você apertar.', daTela('cronoSozinho') === 'sim')}${chave('data-ch="motivo"', 'Motivo do erro em uma linha', 'Aparece na alternativa, depois de responder. Vale quando o mapa do caderno estiver pronto.', daTela('motivo') === 'sim')}${D.celular ? chave('data-ch="acesa"', 'Não deixar a tela apagar', 'Só enquanto você responde.', daTela('acesa') === 'sim') : ''}</section>`;
}
function copias() {
  if (D.celular) return `<section class="aj"><h2>Cópia de segurança</h2><p class="txt">Um arquivo com todas as suas respostas. Dá para mandar para o Drive e abrir no computador, em Ajustes, Restaurar de um arquivo.</p><div class="acoes esqd"><button type="button" class="bt2" data-j="manda">${I('copia')}Mandar uma cópia</button><button type="button" class="bt2" data-j="arquivo">Restaurar de um arquivo</button><input type="file" accept=".zip,application/zip" hidden></div></section>`;
  const c = D.copias, li = c.slice(0, 8).map(x => `<li><span>${/ às /.test(x.nome) ? 'Feita por você' : 'Automática'}, ${quando(x.em)}<small>${kb(x.tam)}</small></span><a class="lk" href="/api/copia/${encodeURIComponent(x.nome)}" download>Baixar</a><button type="button" class="lk" data-volta="${esc(x.nome)}">Restaurar</button></li>`).join('');
  return `<section class="aj"><h2>Cópia de segurança</h2><p class="txt">Cada resposta vai para a pasta do projeto na hora em que você responde. Além disso, uma cópia é feita por dia.</p>
    <div class="acoes esqd"><button type="button" class="bt" data-j="copia">${I('copia')}Fazer uma cópia agora</button><button type="button" class="bt2" data-j="arquivo">Restaurar de um arquivo</button><input type="file" accept=".zip" hidden></div>${li ? `<ul class="cops">${li}</ul>` : '<p class="nota">A primeira cópia automática sai hoje.</p>'}${D.ruins ? `<p class="nota">${pl(D.ruins, 'linha veio partida', 'linhas vieram partidas')} e ficou de fora das contas. Avise o Claude.</p>` : ''}</section>`;
}

const semBarra = () => matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
function aplicativo() {
  return `<section class="aj"><h2>Aplicativo</h2><p class="txt">${nf(A.S.resp.length)} respostas guardadas. Questões atualizadas em ${esc(D.versao)}.</p><div class="acoes esqd">${D.nova ? '<button type="button" class="bt" data-j="troca">Usar a versão nova</button>' : '<button type="button" class="bt2" data-j="procura">Procurar atualização</button>'}${semBarra() ? '' : '<button type="button" class="bt2" data-j="instala">Instalar no celular</button>'}<button type="button" class="bt2" data-j="fecha">${I('sai')}Sair</button></div><p class="nota">Comentários e materiais novos chegam sozinhos, quando há internet.</p></section>`;
}

async function restaura(corpo, tipo, nome) {
  try { const r = D.celular ? await doArquivo(corpo) : await pede('/api/restaurar', corpo, tipo); if (!D.celular) await carrega(); A.banco(); A.desenha(); aviso(r.voltaram ? `${pl(r.voltaram, 'registro voltou', 'registros voltaram')}.` : `Tudo o que está ${nome} já estava aqui.`) } catch (e) { aviso('Não deu certo: ' + e.message) }
}
const junta = fn => pergunta('Restaurar a cópia', 'O que está na cópia é juntado ao que você já tem. Nada do que você fez depois se perde.', 'Restaurar', fn);
const acoes = {
  async copia() { try { const r = await pede('/api/copia', {}); D.copias = r.copias; A.desenha(); aviso('Cópia feita.') } catch (e) { aviso('Não deu certo: ' + e.message) } },
  arquivo(el) { $('input[type=file]', el).click() },
  async manda() {
    const f = arquivoCopia(); if (navigator.canShare && navigator.canShare({ files: [f] })) return navigator.share({ files: [f], title: f.name }).catch(() => { });
    const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); aviso('Cópia guardada em Downloads.');
  },
  async procura(el) { const b = $('[data-j=procura]', el); b.disabled = true; b.textContent = 'Procurando'; const r = await procura(); A.desenha(); aviso(r === null ? 'Sem internet agora.' : r.length ? 'Chegou coisa nova, e já está valendo.' : D.nova ? 'Há uma versão nova do programa.' : 'Você já tem tudo o que há de novo.') },
  async troca() { (await import('./abertura.js')).trocaVersao() },
  async instala() { if (!await (await import('./abertura.js')).instala()) aviso('No Chrome, toque nos três pontinhos e em Instalar aplicativo.') },
  fecha() { N.sair() }, guia() { vai('#/leitura/guia') },
  ordem() { mudaOrdem() },
  padrao() { for (const k of ['manha', 'dia', 'dia200']) if (A.S.cfg['metas.' + k]) A.ajusta('metas.' + k, {}); A.desenha() },
  sair() {
    pergunta('Fechar o programa', naFila() ? 'Ainda há respostas indo para a pasta. Espere um instante e tente de novo.' : 'Suas respostas já estão na pasta. Para voltar, abra pelo ícone.', 'Fechar', async () => {
      try { await pede('/api/sair', {}) } catch { /* já estava fechado */ } $('#menu').innerHTML = ''; $('#principal').innerHTML = '<div class="vazio meio"><h1>Programa fechado</h1><p>Pode fechar esta janela. Até a próxima.</p></div>'; window.close();
    });
  }
};

export const pagina = {
  html() {
    return `<header class="cab"><h1>Ajustes</h1></header><div class="ajs">${D.leitura ? `<button type="button" class="bt2 guia" data-j="guia">${I('folhas')}Como usar o aplicativo</button>` : ''}${metas()}${tela()}<section class="aj"><h2>Tempo por questão</h2>${ajusteTempo()}</section><section class="aj"><h2>Aviso para rever os erros</h2>${opcoes('avisoRevisao', 'Aviso para rever os erros', AVISO, A.cfg('avisoRevisao', 'sabado'))}<p class="nota">Aparece no Início quando há erro em aberto.</p></section>${quadroAparelhos()}${copias()}
    ${D.celular ? aplicativo() : `<section class="aj"><h2>Programa</h2><p class="txt">Ele fecha sozinho dois minutos depois que você fecha a janela.</p><p class="nota">Pasta do projeto: ${esc(D.raiz)}. ${nf(A.S.resp.length)} respostas guardadas.</p><button type="button" class="bt2" data-j="sair">${I('sai')}Fechar o programa agora</button></section>`}</div>`;
  },
  liga(el) {
    ligaAparelhos(el); ligaMaterias(el, () => A.desenha()); const d = $('details', el); if (d) d.addEventListener('toggle', () => abertas = d.open);
    ligaOpcoes(el, (n, v) => { A.ajusta(n === 'letra' ? 'tela.letra' : n, v); A.desenha() });
    el.addEventListener('change', e => {
      const x = e.target, k = x.dataset.cota; if (x.type === 'file') { const f = x.files[0]; if (f) junta(() => restaura(f, 'application/zip', 'neste arquivo')); x.value = ''; return }
      if (!k) return; const n = Math.max(0, Math.min(200, Math.round(Number(x.value) || 0))), novo = { ...(A.S.cfg['metas.' + k] || {}) }; n === METAS[k][x.dataset.m] ? delete novo[x.dataset.m] : novo[x.dataset.m] = n; A.ajusta('metas.' + k, novo); A.desenha();
    });
    el.addEventListener('click', e => {
      const c = e.target.closest('[data-ch]'), j = e.target.closest('[data-j]'), v = e.target.closest('[data-volta]');
      if (c) { A.ajusta('tela.' + c.dataset.ch, c.getAttribute('aria-checked') === 'true' ? 'nao' : 'sim'); return A.desenha() }
      if (v) return junta(() => restaura({ nome: v.dataset.volta }, undefined, 'nesta cópia')); if (j) acoes[j.dataset.j](el);
    });
  }
};
