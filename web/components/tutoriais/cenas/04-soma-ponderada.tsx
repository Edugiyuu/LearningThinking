import { formatar } from "@/lib/rede";
import { cena, dia, type Telas } from "../cena";
import { C, LUZES, bola, camada, circ, corDoNumero, juntar, limitar, linha, linhaDoPeso, neuronio, ret, texto, textoMeio } from "../desenho";
import { PESOS_LARANJA, Y_ENTRADAS, amostra, detector } from "../pecas";
import type { ReactNode } from "react";

// Tutorial 04 · A soma ponderada (ADR-0044). Cada cena é igual aos quadros "04.x" do Figma.

const somaAos = (xs: number[], esc: number, zero: number) => (e: { k: number[]; t: number }) => {
  let z = 0,
    s: ReactNode = juntar(linha(zero, 130, zero, 600, "#C7C7CC", 2), texto(zero, 632, "0", { tamanho: 17, cor: C.mudo, ancora: "middle", mono: true }));
  xs.forEach((x, i) => {
    const p = x * PESOS_LARANJA[i],
      y = 170 + i * 110,
      q = limitar(e.k[i]),
      a = zero + z * esc,
      b = a + p * esc * q;
    s = juntar(
      s,
      texto(60, y + 18, LUZES[i][0], { tamanho: 18, peso: 600 }),
      texto(60, y + 44, `${formatar(x)} × ${formatar(PESOS_LARANJA[i])}`, { tamanho: 17, peso: 700, cor: C.mudo, mono: true }),
      camada(
        `Parcela ${i + 1}`,
        juntar(
          Math.abs(p) < 0.005 ? circ(a, y + 21, 7, C.cinza) : ret(Math.min(a, b), y, Math.max(2, Math.abs(b - a)), 42, 8, p > 0 ? C.verde : C.verm),
          texto(+(Math.max(a, a + p * esc) + 16).toFixed(1), y + 29, (p > 0.004 ? "+" : "") + formatar(p), {
            tamanho: 22,
            peso: 700,
            cor: corDoNumero(p),
            mono: true,
          }),
        ),
        q,
      ),
    );
    z += p;
    const f = zero + z * esc;
    s = juntar(
      s,
      camada(`Guia ${i + 1}`, linha(f, y + 42, f, i < 2 ? y + 110 : 520, C.cinza, 2, { strokeDasharray: "5 6" }), limitar(i < 2 ? e.k[i + 1] : e.t)),
    );
  });
  const f = zero + z * esc;
  return juntar(
    s,
    texto(60, 560, "total", { tamanho: 18, peso: 600 }),
    camada("Total", juntar(bola(f, 556, z, { r: 42 }), texto(f + 62, 564, "= z", { tamanho: 22, peso: 700, cor: corDoNumero(z), mono: true })), e.t),
  );
};
const somaDoLaranja = somaAos([1, 0.55, 0], 170, 280),
  somaDoAzul = somaAos([0, 0.5, 1], 170, 620);
const passo1 = cena(
  { assunto: "Multiplicar", titulo: "Três contas pequenas" },
  (e: { k: number[]; nome?: string }) => {
    const xs = [1, 0.55, 0],
      N = [660, 386];
    const fim = (i: number) => [N[0] - 40, N[1] + (i - 1) * 24];
    return juntar(
      amostra(60, 40, C.laranja, "laranja"),
      juntar(...xs.map((_, i) => linhaDoPeso(170, Y_ENTRADAS[i], fim(i)[0], fim(i)[1], PESOS_LARANJA[i], 0.3))),
      juntar(
        ...xs.map((x, i) => {
          const t = 0.64 * limitar(e.k[i]),
            ja = t > 0.32;
          return camada(
            `Conta ${i + 1}`,
            bola(+(170 + (fim(i)[0] - 170) * t).toFixed(1), +(Y_ENTRADAS[i] + (fim(i)[1] - Y_ENTRADAS[i]) * t).toFixed(1), ja ? x * PESOS_LARANJA[i] : x, {
              r: 34,
              neutra: !ja,
              anel: LUZES[i][1],
            }),
            1,
          );
        }),
      ),
      juntar(
        ...xs.map((x, i) => juntar(bola(170, Y_ENTRADAS[i], x, { neutra: true, anel: LUZES[i][1], r: 42 }), textoMeio(170, Y_ENTRADAS[i] + 70, LUZES[i][0]))),
      ),
      neuronio(N[0], N[1], 70),
      textoMeio(N[0], N[1] + 108, e.nome ?? "neurônio", 17, C.aquaT, 600),
    );
  },
  [
    ["laranja entra", "Entrou um laranja. Cada número segue pela sua linha.", { k: [0, 0, 0] }, 1.8],
    ["vermelho", "Vermelho: 1,00 × 2,00 = 2,00.", { k: [1, 0, 0] }, 1.6, 1.1],
    ["verde", "Verde: 0,55 × 0,50 = 0,28.", { k: [1, 1, 0] }, 1.6, 1.1],
    ["azul", "Azul: 0,00 × −2,00 = 0,00. Não entrou azul, então não puxa nada.", { k: [1, 1, 1] }, 2.4, 1.1],
    [
      "resumo",
      "Este neurônio é um **detector de laranja**: a soma sobe quando a cor é laranja. Primeiro, cada número é multiplicado pelo seu peso.",
      { k: [1, 1, 1], nome: "detector de laranja" },
    ],
  ],
);
const passo2 = cena(
  { assunto: "Somar", titulo: "Agora soma tudo", apoio: dia("Como a nota da escola: a prova vale mais que o trabalho, e no fim soma tudo.") },
  (e: { k: number[]; t: number }) => juntar(amostra(60, 40, C.laranja, "laranja"), somaDoLaranja(e)),
  [
    ["começa no 0", "A soma começa no 0.", { k: [0, 0, 0], t: 0 }, 1.2],
    ["vermelho", "O vermelho empurra 2,00 para a frente.", { k: [1, 0, 0], t: 0 }, 1.6, 1],
    ["verde", "O verde continua de onde ele parou: mais 0,28.", { k: [1, 1, 0], t: 0 }, 1.8, 1],
    ["azul", "O azul não mexe: 0,00.", { k: [1, 1, 1], t: 0 }, 1.4],
    ["resumo", "As três contas juntas dão 2,28. O nome disso é **soma ponderada**. A IA chama o total de **z**.", { k: [1, 1, 1], t: 1 }],
  ],
);
const passo3 = cena(
  { assunto: "Somar", titulo: "E se a cor for azul?" },
  (e: { k: number[]; t: number }) => juntar(amostra(60, 40, C.azul, "azul"), somaDoAzul(e)),
  [
    ["começa no 0", "Mesmo neurônio, mesmos pesos. Agora entra um azul.", { k: [0, 0, 0], t: 0 }, 1.8],
    ["vermelho", "Não tem vermelho: 0,00.", { k: [1, 0, 0], t: 0 }, 1.4],
    ["verde", "O verde empurra só 0,25.", { k: [1, 1, 0], t: 0 }, 1.6, 1],
    ["azul", "E o azul, com peso negativo, puxa 2,00 para trás.", { k: [1, 1, 1], t: 0 }, 2.2, 1.3],
    ["resumo", "O azul passa por um peso negativo e puxa a soma para trás. O total fica abaixo de zero.", { k: [1, 1, 1], t: 1 }],
  ],
);
const teste04 = () =>
  juntar(
    amostra(60, 40, "#8000FF", "roxo"),
    detector([0.5, 0, 1], PESOS_LARANJA, texto(660, 394, "z = ?", { tamanho: 24, peso: 700, cor: C.aquaT, ancora: "middle", mono: true })),
  );

export const telas04: Telas = { passos: [passo1, passo2, passo3], teste: teste04 };
