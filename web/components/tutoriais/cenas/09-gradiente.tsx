import { formatar } from "@/lib/rede";
import { cena, dia, type Telas } from "../cena";
import {
  C,
  LUZES,
  bola,
  camada,
  circ,
  corDoNumero,
  forma,
  juntar,
  limitar,
  linha,
  linhaDoPeso,
  mover,
  neuronio,
  pilula,
  ret,
  seta,
  texto,
  textoMeio,
  traco,
} from "../desenho";
import { PESOS_DA_CAMADA, Y_ENTRADAS, amostra, cubica, interroga } from "../pecas";
import type { ReactNode } from "react";

// Tutorial 09 · O gradiente (ADR-0044). Cada cena é igual aos quadros "09.x" do Figma.

const fundoDaRede = () => juntar(ret(265, 170, 130, 440, 22, "#FFFFFF", { stroke: "#DEDEE1" }), ret(475, 285, 130, 200, 22, "#FFFFFF", { stroke: "#DEDEE1" }));
const redeSemTreino = () => {
  const xs = [110, 330, 540],
    ny = [270, 500];
  return juntar(
    juntar(...PESOS_DA_CAMADA.map((w, j) => juntar(...w.map((p, i) => linhaDoPeso(xs[0], Y_ENTRADAS[i], xs[1], ny[j], p, 0, false))))),
    juntar(...ny.map((y) => linhaDoPeso(xs[1], y, xs[2], 385, 0, 0, false))),
    juntar(...ny.map((y) => pilula(438, y + (385 - y) * 0.51, "0,00", corDoNumero(0), 17))),
    linha(xs[2], 385, 740, 385, C.cinza, 4),
    juntar(...[0, 0.5, 1].map((v, i) => bola(xs[0], Y_ENTRADAS[i], v, { neutra: true, anel: LUZES[i][1], r: 36 }))),
    neuronio(xs[1], ny[0], 40, texto(xs[1], ny[0] + 7, "0,00", { tamanho: 18, peso: 700, ancora: "middle", mono: true })),
    circ(xs[1], ny[1], 40, C.aqua),
    texto(xs[1], ny[1] + 7, "1,75", { tamanho: 18, peso: 700, cor: C.aquaOn, ancora: "middle", mono: true }),
    neuronio(xs[2], 385, 40),
  );
};
const CAMINHO_DA_VOLTA = [
  [
    [755, 480],
    [755, 662],
    [640, 672],
    [430, 672],
  ],
  [
    [430, 672],
    [230, 672],
    [150, 666],
    [116, 634],
  ],
];
const setaDaVolta = (t: number) => {
  const N = 40,
    m = Math.max(2, Math.round(N * t));
  const pt = (u: number) => (u < 0.5 ? cubica(CAMINHO_DA_VOLTA[0], u * 2) : cubica(CAMINHO_DA_VOLTA[1], (u - 0.5) * 2));
  const ps = Array.from({ length: m + 1 }, (_, i) => pt((i / m) * t));
  const [x, y] = ps.at(-1)!,
    [u, w] = ps.at(-2)!;
  const an = Math.atan2(y - w, x - u),
    q = (d: number, r: number) => `${(x + r * Math.cos(an + d)).toFixed(1)} ${(y + r * Math.sin(an + d)).toFixed(1)}`;
  return juntar(
    traco(ps.map(([c, d], i) => `${i ? "L" : "M"}${c.toFixed(1)} ${d.toFixed(1)}`).join(" "), C.aquaT, 7),
    mover(0, 0, forma(`M${q(0, 26)} L${q(Math.PI / 2, 15)} L${q(-Math.PI / 2, 15)} Z`, C.aquaT)),
  );
};
type LinhaDaRede = {
  y: number;
  de?: string;
  linha?: string;
  entrou: number;
  peso: number;
  culpa?: string;
  seta?: boolean;
};
const duasLinhas = (l: LinhaDaRede[], fim: ReactNode) =>
  juntar(
    juntar(
      ...l.map((q) => {
        const Y = (x: number) => q.y + ((386 - q.y) * (x - 190)) / 470,
          fora = q.y < 386 ? -1 : 1;
        return juntar(
          linhaDoPeso(190, q.y, 660, 386, q.peso, 0, false),
          pilula(425, Y(425), `peso ${formatar(q.peso)}`, corDoNumero(q.peso), 17),
          bola(190, q.y, q.entrou, { r: 50, neutra: true, anel: C.aqua }),
          textoMeio(190, q.y + 82, "entrou", 17),
          q.de ? textoMeio(190, q.y - 70, q.de, 18, C.texto, 600) : null,
          q.linha ? texto(425, Y(425) + fora * 62 + 8, q.linha, { tamanho: 22, peso: 700, ancora: "middle" }) : null,
          q.seta ? seta(590, Y(590) + 52, 275, Y(275) + 52, C.aquaT, 10) : null,
          q.culpa
            ? texto(q.seta ? 470 : 440, Y(q.seta ? 470 : 440) + (q.seta ? 118 : -52), q.culpa, { tamanho: 24, peso: 700, cor: C.aquaT, ancora: "middle" })
            : null,
        );
      }),
    ),
    neuronio(670, 386, 66, fim),
    textoMeio(670, 488, "último neurônio", 18, C.aquaT, 600),
  );
const passo1 = cena(
  { assunto: "O caminho de volta", titulo: "O erro volta", apoio: dia("Como conferir uma conta errada: você volta do fim para o começo.") },
  (e: { t: number; h: number[]; nome: number }) => {
    const H = (id: string, ls: number[][], o: number) => camada(id, juntar(...ls.map(([p, q, r, w]) => linha(p, q, r, w, "#5ED3DB", 18))), 0.45 * o);
    return mover(
      0,
      -40,
      juntar(
        fundoDaRede(),
        H(
          "Halo dos 2 pesos",
          [
            [330, 270, 540, 385],
            [330, 500, 540, 385],
          ],
          e.h[0],
        ),
        H(
          "Halo dos 6 pesos",
          [270, 500].flatMap((n) => Y_ENTRADAS.map((y) => [110, y, 330, n])),
          e.h[1],
        ),
        redeSemTreino(),
        ret(700, 345, 110, 80, 18, "#FFFFFF", { stroke: "#E5484D", strokeWidth: 4 }),
        texto(755, 394, "0,50", { tamanho: 24, peso: 700, ancora: "middle", mono: true }),
        textoMeio(755, 458, "Saída", 18, C.aquaT, 600),
        textoMeio(755, 322, "erro 0,50", 18, "#C2282D", 700),
        camada("Seta", setaDaVolta(Math.max(0.02, e.t)), e.t > 0.02 ? 1 : 0),
        camada("2 pesos", pilula(462, 240, "2 pesos", C.aquaT, 19), e.h[0]),
        camada("6 pesos", pilula(216, 146, "6 pesos", C.aquaT, 19), e.h[1]),
        camada("Nome", pilula(430, 672, "backward pass", C.aquaT, 20), e.nome),
      ),
    );
  },
  [
    ["o erro", "Rede nova: os 2 últimos pesos são 0. Saiu 0,50, e o certo era 0. Quais pesos precisam mudar?", { t: 0, h: [0, 0], nome: 0 }, 2],
    ["últimos pesos", "A rede volta da Saída. Primeiro, olha os 2 pesos do fim.", { t: 0.5, h: [1, 0], nome: 0 }, 2, 1.4],
    ["primeiros pesos", "Depois, os 6 pesos do começo.", { t: 1, h: [0, 1], nome: 0 }, 2, 1.4],
    [
      "resumo",
      "A rede volta da Saída até a Entrada e mede a parte de cada peso no erro. Esse caminho de volta é o **backward pass**.",
      { t: 1, h: [0, 0], nome: 1 },
    ],
  ],
);
const passo2 = cena(
  {
    assunto: "O gradiente",
    titulo: "Qual peso muda o erro?",
    apoio: {
      tipo: "quemQuiser",
      titulo: "Para quem quiser: a conta do 0,219",
      linhas: [
        "O gradiente da Saída é a resposta menos o certo, vezes a inclinação da **sigmoide**: quanto a resposta muda quando a soma muda um pouco.",
        "resposta − certo: 0,50 − 0 = 0,50",
        "inclinação: 0,50 × (1 − 0,50) = 0,25",
        "gradiente da Saída: 0,50 × 0,25 = 0,125",
        "vezes o que entrou: 0,125 × 1,75 = 0,219",
        "Esta conta usa ½ × erro², como o Treinar do laboratório.",
      ],
    },
  },
  (e: { cor: string; nome: string; v: number; w: number; p: number; t: number; z: number; c: string }) => {
    const Y = (x: number) => 540 + ((386 - 540) * (x - 190)) / 470,
      gr = e.v * 0.125 * 55,
      x2 = 566 - 291 * Math.max(0.12, limitar(e.t));
    return juntar(
      amostra(60, 40, e.cor, e.nome),
      duasLinhas(
        [
          { y: 210, de: "detector de laranja", entrou: 0, peso: e.w },
          { y: 540, de: "detector de azul", entrou: e.v, peso: e.w },
        ],
        "",
      ),
      camada("Teste de cima", pilula(480, 214, `0 × ${formatar(e.w)} = 0`, C.mudo, 20), e.p),
      camada("Teste de baixo", pilula(480, 612, `1,75 × ${formatar(e.w)} = ${formatar(1.75 * e.w)}`, C.verdeT, 20), e.p),
      camada("Gradiente 0", texto(480, 224, "gradiente 0", { tamanho: 24, peso: 700, cor: C.aquaT, ancora: "middle" }), e.z),
      camada("Gradiente voltando", seta(566, Y(566) + 52, +x2.toFixed(1), +(Y(x2) + 52).toFixed(1), C.aquaT, +gr.toFixed(1)), e.t > 0.02 ? 1 : 0),
      camada("Gradiente do azul", texto(480, 624, `gradiente ${e.c}`, { tamanho: 28, peso: 700, cor: C.aquaT, ancora: "middle" }), e.t > 0.95 ? 1 : 0),
    );
  },
  [
    [
      "azul",
      "Rede nova: os dois pesos são 0. Numa linha entrou 1,75. Na outra, 0.",
      { cor: C.azul, nome: "azul", v: 1.75, w: 0, p: 0, t: 0, z: 0, c: "0,219" },
      2.6,
    ],
    [
      "mexe nos pesos",
      "E se a gente mexer nos dois pesos, de 0 para 0,10?",
      { cor: C.azul, nome: "azul", v: 1.75, w: 0.1, p: 0, t: 0, z: 0, c: "0,219" },
      2.2,
      0.8,
    ],
    [
      "só uma muda",
      "Só a linha do 1,75 muda alguma coisa. Na outra, 0 vezes qualquer peso dá 0.",
      { cor: C.azul, nome: "azul", v: 1.75, w: 0.1, p: 1, t: 0, z: 0, c: "0,219" },
      3,
      0.5,
    ],
    [
      "gradiente 0,219",
      "Por isso o **gradiente** dela é 0,219. O da outra é 0.",
      { cor: C.azul, nome: "azul", v: 1.75, w: 0, p: 0, t: 1, z: 1, c: "0,219" },
      2.6,
      1.3,
    ],
    [
      "outro azul",
      "Agora outro azul, com o mesmo erro. Entrou 1,28.",
      { novo: true, cor: "#4169E1", nome: "outro azul", v: 1.275, w: 0, p: 0, t: 0, z: 0, c: "0,159" },
      1.8,
      0.5,
    ],
    [
      "gradiente 0,159",
      "Mexer no peso muda menos a resposta: o **gradiente** é menor, 0,159.",
      { cor: "#4169E1", nome: "outro azul", v: 1.275, w: 0, p: 0, t: 1, z: 1, c: "0,159" },
      2.4,
      1.3,
    ],
    [
      "resumo",
      "O **gradiente** é a culpa de cada peso: diz se subir o peso aumenta ou diminui o erro, e com que força. Com o mesmo erro, conta o que entrou na linha.",
      { novo: true, cor: C.azul, nome: "azul", v: 1.75, w: 0, p: 0, t: 1, z: 1, c: "0,219" },
      0,
      0.8,
    ],
  ],
);
const teste09 = () =>
  duasLinhas(
    [
      { y: 210, linha: "linha A", entrou: 0.5, peso: 3 },
      { y: 562, linha: "linha B", entrou: 2, peso: 0.1 },
    ],
    interroga(670, 386),
  );

export const telas09: Telas = { passos: [passo1, passo2], teste: teste09 };
