/* fsrs.js: quando rever cada questão. Método FSRS-6, o mesmo do Anki atual.
   Fórmulas e parâmetros públicos do projeto open-spaced-repetition; conferido em testes/nucleo.test.mjs
   com os valores de teste publicados por eles. Notas: 1 errou, 2 difícil, 3 acertou, 4 fácil. */
const W = [0.212, 1.2931, 2.3065, 8.2956, 6.4133, 0.8334, 3.0194, 0.001, 1.8722, 0.1666, 0.796,
  1.4835, 0.0614, 0.2629, 1.6483, 0.6014, 1.8729, 0.5425, 0.0912, 0.0658, 0.1542];
const DEC = -W[20], FAT = Math.pow(0.9, 1 / DEC) - 1, ALVO = 0.9;
const estab = x => Math.max(0.001, x), dific = x => Math.min(10, Math.max(1, x));
const d0 = g => W[4] - Math.exp(W[5] * (g - 1)) + 1;

/* chance de lembrar, de 0 a 1, tantos dias depois da última resposta */
export const lembranca = (S, dias) => Math.pow(1 + FAT * Math.max(0, dias) / S, DEC);

/* dias até a chance de lembrar cair para 90% */
export const intervalo = S => Math.min(36500, Math.max(1, Math.round(S / FAT * (Math.pow(ALVO, 1 / DEC) - 1))));

/* memória depois de responder. mem = {S, D} ou null na primeira vez; dias = dias inteiros desde a última */
export function proxima(mem, g, dias) {
  if (!mem) return { S: estab(W[g - 1]), D: dific(d0(g)) };
  const { S, D } = mem;
  const D2 = dific(W[7] * d0(4) + (1 - W[7]) * (D + (10 - D) * (-W[6] * (g - 3)) / 9));
  let S2;
  if (dias < 1) {
    let a = Math.exp(W[17] * (g - 3 + W[18])) * Math.pow(S, -W[19]);
    if (g > 1) a = Math.max(a, 1);
    S2 = S * a;
  } else {
    const R = lembranca(S, dias);
    S2 = g === 1
      ? Math.min(W[11] * Math.pow(D, -W[12]) * (Math.pow(S + 1, W[13]) - 1) * Math.exp((1 - R) * W[14]), S / Math.exp(W[17] * W[18]))
      : S * (1 + Math.exp(W[8]) * (11 - D) * Math.pow(S, -W[9]) * (Math.exp((1 - R) * W[10]) - 1) * (g === 2 ? W[15] : 1) * (g === 4 ? W[16] : 1));
  }
  return { S: estab(S2), D: D2 };
}
