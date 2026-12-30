/* sinc.js: deixa celular e computador com as mesmas respostas, por um repositório privado do GitHub. Vale para os dois lados.
   Cada aparelho escreve só nos seus arquivos, um por dia ("celular/2026-12-28.bin"), trancados com a chave do cofre, e lê os dos outros.
   Resposta nunca se apaga, então juntar é só somar o que falta: não existe conflito. Antes de gravar um arquivo, ele já leu o que havia lá.
   o = { acesso: {dono, repo, token, api?}, chave, meu(ap), eventos(), recebe(lista), le(), guarda(estado), avisa(situacao) } */
import { tranca, abre, texto, b64, deB64 } from './cofre.js';
const aparelho = e => String(e.ap || 'computador').toLowerCase().replace(/[^a-z0-9-]/g, '') || 'computador';
export const arquivoDe = e => aparelho(e) + '/' + e.em.slice(0, 10) + '.bin';
const VALE = /^[a-z0-9-]+\/\d{4}-\d\d-\d\d\.bin$/;

export function sincroniza(o) {
  const base = `${o.acesso.api || 'https://api.github.com'}/repos/${o.acesso.dono}/${o.acesso.repo}`, sit = { em: 0, erro: '', cod: 0, indo: false, falta: 0 };
  let est = null, vez = null, rel = 0, desde = 0, parou = false; const diz = () => { if (!parou) o.avisa(sit) };
  async function pede(cam, corpo) {
    const r = await fetch(base + cam, { cache: 'no-cache', ...(corpo ? { method: 'PUT', body: JSON.stringify(corpo) } : {}), headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + o.acesso.token, 'X-GitHub-Api-Version': '2022-11-28' } });
    if (r.ok) return r.json(); const e = new Error('GitHub ' + r.status); e.cod = r.status; throw e;
  }
  const grupos = () => { const g = new Map(); for (const e of o.eventos()) { if (!o.meu(aparelho(e))) continue; const k = arquivoDe(e); (g.get(k) || g.set(k, []).get(k)).push(e) } return g };
  const conta = () => { let n = 0; if (est) for (const [k, l] of grupos()) n += Math.max(0, l.length - ((est[k] || {}).n || 0)); return n };

  async function ciclo() {
    if (!est) est = await o.le() || {};
    const la = new Map((await pede('/git/trees/main?recursive=1')).tree.filter(x => x.type === 'blob' && VALE.test(x.path)).map(x => [x.path, x.sha])), novos = []; sit.outro = [...la.keys()].some(k => !o.meu(k.split('/')[0]));          // já chegou algo do outro aparelho? Sem isso, a tela não diz "iguais"
    for (const [k, sha] of la) {
      if (est[k] && est[k].sha === sha) continue;
      let l = []; try { l = JSON.parse(texto(await abre(o.chave, k, deB64((await pede('/git/blobs/' + sha)).content)))) } catch (e) { if (e.cod) throw e }      // estragado: fica como vazio e o dono regrava
      novos.push(...l); est[k] = { sha, n: l.length };
    }
    if (novos.length) await o.recebe(novos);
    for (const [k, l] of grupos()) {
      if (l.length <= ((la.has(k) && est[k]) || { n: 0 }).n) continue;
      const r = await pede('/contents/' + k, { message: 'respostas', branch: 'main', content: b64(await tranca(o.chave, k, JSON.stringify(l))), ...(la.has(k) ? { sha: la.get(k) } : {}) });
      est[k] = { sha: r.content.sha, n: l.length };
    }
    await o.guarda(est);
  }
  async function roda() {
    if (parou) return false; clearTimeout(rel); rel = desde = 0; if (vez) return vez; sit.indo = true; diz();
    return vez = (async () => {
      for (let i = 0; ; i++) try { await ciclo(); Object.assign(sit, { em: Date.now(), erro: '', cod: 0 }); break } catch (e) {
        if ((e.cod === 409 || e.cod === 422) && i < 4) { await new Promise(r => setTimeout(r, 300 * (i + 1))); continue }          // o outro aparelho gravou no mesmo instante: lê de novo e repete
        Object.assign(sit, { cod: e.cod || 0, erro: e.cod === 401 ? 'A chave do GitHub venceu ou foi apagada.' : e.cod === 403 || e.cod === 404 ? 'A chave do GitHub não abre o repositório das respostas.' : e.cod ? e.message : 'Sem internet.' }); break;
      }
      vez = null; sit.indo = false; sit.falta = conta(); diz(); return !sit.erro;
    })();
  }
  /* pede uma rodada daqui a pouco: junta várias respostas numa só, sem esperar mais que 45 segundos */
  function logo(ms = 12000) { if (parou) return; const agora = Date.now(); if (!desde) desde = agora; clearTimeout(rel); rel = setTimeout(roda, Math.max(0, Math.min(ms, desde + 45000 - agora))); sit.falta = conta() }
  if (typeof document === 'undefined') return { sit, roda, logo };          // no programa sem tela, só quando ele manda
  const vive = new AbortController(), ate = { signal: vive.signal }; document.addEventListener('visibilitychange', () => { if (document.hidden ? conta() : Date.now() - sit.em > 20000) roda() }, ate);
  addEventListener('online', () => logo(1500), ate); const passo = setInterval(() => { if (!document.hidden && Date.now() - sit.em > 60000) roda() }, 30000);
  const para = () => { parou = true; clearTimeout(rel); clearInterval(passo); vive.abort() };          // trocou a chave: esta se cala, para não dizer "a chave venceu" por cima da nova
  roda(); return { sit, roda, logo, para };
}
