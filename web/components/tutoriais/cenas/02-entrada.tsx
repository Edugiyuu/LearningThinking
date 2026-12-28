import { formatar } from "@/lib/rede";
import { cena, dia, type PassoParado, type Telas } from "../cena";
import { hexDe, C, LUZES, camada, circ, juntar, ret, texto, textoMeio } from "../desenho";
import { interroga } from "../pecas";
import type { ReactNode } from "react";

// Tutorial 02 · A entrada (ADR-0044). Cada cena é igual aos quadros "02.x" do Figma.

/** Um desenho visível só dentro das luzes i (onde os círculos se encontram). */
const recorte = (luzes: number[], desenho: ReactNode): ReactNode => luzes.reduce<ReactNode>((d, i) => <g clipPath={`url(#luz-${i})`}>{d}</g>, desenho);
const recortes = () => (
  <defs>
    {CENTROS.map(([x, y], i) => (
      <clipPath key={i} id={`luz-${i}`}>
        <circle cx={x} cy={y} r={160} />
      </clipPath>
    ))}
  </defs>
);
const barras = (xs: number[], y0 = 200, passoY = 130, x = 400, w = 330) =>
  juntar(
    ...xs.map((v, i) =>
      juntar(
        texto(x, y0 + i * passoY, LUZES[i][0], { tamanho: 20, peso: 600 }),
        texto(x + w, y0 + i * passoY, formatar(v), { tamanho: 24, peso: 700, ancora: "end", mono: true }),
        ret(x, y0 + 18 + i * passoY, w, 18, 9, "#E0E0E4"),
        v > 0 ? ret(x, y0 + 18 + i * passoY, w * v, 18, 9, LUZES[i][1]) : null,
      ),
    ),
  );
const lista = (xs: number[], y: number) =>
  juntar(ret(110, y, 640, 90, 18, "#FFFFFF"), texto(430, y + 56, `(${xs.map(formatar).join("; ")})`, { tamanho: 32, peso: 700, ancora: "middle", mono: true }));
const tres = (xs: number[]) =>
  juntar(
    ret(32, 520, 796, 220, 16, "#FFFFFF", { stroke: "#EFEFF1" }),
    juntar(
      ...xs.map((v, i) => {
        const y = 562 + i * 62;
        return juntar(
          texto(64, y + 6, LUZES[i][0], { tamanho: 15, peso: 600 }),
          ret(170, y - 4, 530, 8, 4, "#E5E5EA"),
          ret(170, y - 4, 530 * v, 8, 4, LUZES[i][1]),
          circ(170 + 530 * v, y, 12, LUZES[i][1], { stroke: "#FFFFFF", strokeWidth: 3 }),
          texto(796, y + 6, formatar(v), { tamanho: 17, peso: 600, ancora: "end", mono: true }),
        );
      }),
    ),
  );
const canais = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const MISTURAS: Record<string, string> = {
  "000": "#111113",
  "100": "#FF2D2D",
  "010": "#22D65B",
  "001": "#2F6BFF",
  "110": "#FFE14A",
  "101": "#FF5CF0",
  "011": "#4FE9FF",
  "111": "#FFFFFF",
};
const luzMix = (v: number[]) =>
  hexDe(
    [0, 1, 2].map((ch) =>
      Object.entries(MISTURAS).reduce((s, [b, h]) => s + canais(h)[ch] * [...b].reduce((p, c, i) => p * (c === "1" ? v[i] : 1 - v[i]), 1), 0),
    ),
  );
const CENTROS = [
  [430, 290],
  [335, 455],
  [525, 455],
];
const passo1 = cena(
  { assunto: "Cor vira número", titulo: "Três luzes" },
  (e: { v: number[]; n?: string }) => {
    const v = e.v as number[],
      r = 160,
      ci = (i: number, f: string) => circ(CENTROS[i][0], CENTROS[i][1], r, f);
    const so = (...q: number[]) => luzMix(v.map((x, i) => (q.includes(i) ? x : 0)));
    return juntar(
      recortes(),
      ret(130, 70, 600, 600, 28, "#111113"),
      juntar(...[0, 1, 2].map((i) => camada(`Luz ${LUZES[i][0]}`, ci(i, so(i))))),
      juntar(
        ...[
          [0, 1],
          [0, 2],
          [1, 2],
        ].map(([a, b]) => recorte([a], ci(b, so(a, b)))),
      ),
      recorte([0, 1], ci(2, so(0, 1, 2))),
      juntar(...CENTROS.map((p) => circ(p[0], p[1], r, "none", { stroke: "#3A3A3E", strokeWidth: 2 }))),
      juntar(
        ...[
          [430, 190],
          [255, 520],
          [605, 520],
        ].map(([x, y], i) =>
          juntar(
            texto(x, y, LUZES[i][0], { tamanho: 20, peso: 700, cor: i === 1 && v[1] > 0.8 ? "#0B3B1B" : "#FFFFFF", ancora: "middle" }),
            texto(x, y + 28, formatar(v[i]), { tamanho: 20, peso: 700, cor: i === 1 && v[1] > 0.8 ? "#0B3B1B" : "#FFFFFF", ancora: "middle", mono: true }),
          ),
        ),
      ),
      juntar(
        ...(
          [
            ["laranja", 353, 350],
            ["amarelo", 353, 350],
            ["magenta", 511, 354],
            ["ciano", 430, 520],
            ["branco", 430, 400],
          ] as [string, number, number][]
        )
          .filter(([n]) => (e.n ?? "").includes(n))
          .map(([n, x, y]) => camada(`Nome ${n}`, texto(x, y, n, { tamanho: 17, peso: 600, ancora: "middle" }))),
      ),
    );
  },
  [
    ["tudo apagado", "Uma tela apagada: as três luzes estão em 0.", { v: [0, 0, 0] }, 1.6],
    ["vermelho", "Acende a vermelha no máximo: 1.", { v: [1, 0, 0] }, 1.6],
    ["laranja", "Mais cerca de metade da verde: onde as duas se encontram, nasce o laranja.", { v: [1, 0.55, 0], n: "laranja" }, 2.4, 1],
    ["amarelo", "Verde no máximo: o laranja vira amarelo.", { v: [1, 1, 0], n: "amarelo" }, 2],
    ["azul", "Com a azul, nascem o magenta e o ciano.", { v: [1, 1, 1], n: "magenta ciano" }, 2, 1],
    ["branco", "E no meio, as três juntas: branco.", { v: [1, 1, 1], n: "branco" }, 2, 0.3],
    ["resumo", "Toda cor da tela mistura três luzes: vermelho, verde e azul. Cada uma vai de 0 (apagada) a 1 (no máximo).", { v: [1, 1, 1] }],
  ],
);
const passo2 = cena(
  { assunto: "Cor vira número", titulo: "Cores em números", apoio: dia("Como uma receita: a cor é o prato, e os números dizem quanto vai de cada luz.") },
  (e: { x: number[] }) =>
    juntar(
      camada("Cor", ret(110, 140, 230, 310, 28, hexDe(e.x.map((v: number) => v * 255)))),
      camada("Luzes", barras(e.x, 160, 130, 400, 350)),
      camada("Lista", lista(e.x, 540)),
    ),
  [
    ["laranja", "Laranja: vermelho no máximo, cerca de metade de verde e nada de azul.", { x: [1, 0.55, 0] }, 2.8],
    ["amarelo", "Amarelo: vermelho e verde no máximo.", { x: [1, 1, 0] }, 2.2, 1],
    ["roxo", "Roxo: metade de vermelho, nada de verde e azul no máximo.", { x: [0.5, 0, 1] }, 2.6, 1],
    ["rosa", "Rosa: vermelho no máximo, bastante azul e menos verde.", { x: [1, 0.4, 0.7] }, 2.4, 1],
    ["resumo", "Toda cor vira uma lista de três números. Essa lista se chama **entrada**.", { x: [1, 0.55, 0] }, 0, 1],
  ],
);
const mexe02 = (xs: number[]) => juntar(ret(280, 60, 300, 260, 28, hexDe(xs.map((v) => v * 255))), lista(xs, 370), tres(xs));
const teste02 = () =>
  juntar(
    ret(300, 130, 260, 260, 28, "#FFFFFF", { stroke: C.cinza, strokeWidth: 3, strokeDasharray: "10 8" }),
    interroga(430, 260, 90),
    juntar(
      ...[0, 0.5, 1].map((v, i) =>
        juntar(
          textoMeio(230 + i * 200, 500, LUZES[i][0], 20, C.mudo, 600),
          ret(150 + i * 200, 522, 160, 84, 18, "#FFFFFF"),
          texto(230 + i * 200, 576, formatar(v), { tamanho: 32, peso: 700, ancora: "middle", mono: true }),
        ),
      ),
    ),
  );

const passo3: PassoParado = {
  assunto: "Mexa você",
  titulo: "Mexa na cor",
  frase: "Mude uma luz de cada vez. A cor e a lista de números mudam juntas.",
  controles: [1, 0.4, 0.7].map((inicial, i) => ({
    rotulo: LUZES[i][0],
    min: 0,
    max: 1,
    passo: 0.01,
    inicial,
    trilho: { x: 170, y: 562 + i * 62, largura: 530 },
    leitura: formatar,
  })),
  desenhar: mexe02,
};

export const telas02: Telas = { passos: [passo1, passo2, passo3], teste: teste02 };
