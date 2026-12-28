import { CORES_DA_EPOCA } from "@/lib/exemplos-tutoriais";
import { formatar } from "@/lib/rede";
import { cena, dia, TRILHO, type PassoParado, type Quadro, type Telas } from "../cena";
import { C, LUZES, camada, circ, controle, juntar, limitar, linha, pilula, ret, seta, texto, textoMeio, traco } from "../desenho";
import { PESOS_DA_CAMADA, CORES, interroga } from "../pecas";
import type { ReactNode, SVGProps } from "react";

// Tutorial 11 · A época (ADR-0044). Cada cena é igual aos quadros "11.x" do Figma.

const MOMENTOS = [
  ["forward pass", "a rede responde"],
  ["erro (loss)", "mede a distância"],
  ["backward pass", "acha os gradientes"],
  ["atualizar os pesos", "faz o ajuste"],
];
const fichas = (on: (i: number) => boolean) =>
  juntar(
    ...MOMENTOS.map(([a, b], i) => {
      const x = 32 + i * 202,
        l = on(i);
      return camada(
        `Momento ${i + 1}`,
        juntar(
          ret(x, 604, 190, 78, 18, l ? C.aquaF : "#FFFFFF", { stroke: l ? C.aqua : "#DEDEE1", strokeWidth: l ? 4 : 1 }),
          texto(x + 95, 637, a, { tamanho: 18, peso: 700, cor: l ? C.aquaT : C.texto, ancora: "middle" }),
          texto(x + 95, 663, b, { tamanho: 17, cor: C.mudo, ancora: "middle" }),
        ),
      );
    }),
  );
const PRIMEIRA = CORES_DA_EPOCA[0],
  azul1 = CORES.indexOf(PRIMEIRA) >= 6;
const redinha = (e: EstadoDaEpoca) => {
  const ex = 322,
    ey = [240, 296, 352],
    dx = 402,
    dy = [264, 328],
    fx = 476,
    w = [0, 0];
  w[azul1 ? 1 : 0] = limitar(e.w);
  const halo = (id: string, ls: number[][], o: number) => camada(id, juntar(...ls.map(([a, b, c, d]) => linha(a, b, c, d, C.aqua, 11))), 0.5 * o),
    fim = dy.map((y) => [dx, y, fx, 296]),
    ini = dy.flatMap((y) => ey.map((q) => [ex, q, dx, y])),
    bol = (id: string, ls: number[][], t: number) =>
      camada(id, juntar(...ls.map(([a, b, c, d]) => circ(+(a + (c - a) * t).toFixed(1), +(b + (d - b) * t).toFixed(1), 6, C.aquaT))));
  return juntar(
    halo("Halo do fim", fim, e.on === 2 ? limitar(e.v * 3) : 0),
    halo("Halo do começo", ini, e.on === 2 ? limitar(e.v * 3 - 1.5) : 0),
    juntar(...PESOS_DA_CAMADA.map((q, j) => juntar(...q.map((p, i) => linha(ex, ey[i], dx, dy[j], p > 0 ? C.verde : C.verm, 1.5 + Math.abs(p)))))),
    juntar(...dy.map((y, j) => linha(dx, y, fx, 296, w[j] > 0.5 ? (azul1 ? C.verm : C.verde) : C.cinza, w[j] > 0.5 ? 6 : 3))),
    linha(fx, 296, 520, 296, C.cinza, 3),
    bol("Sinais do começo", ini, limitar(e.s * 2)),
    bol("Sinais do fim", fim, limitar(e.s * 2 - 1)),
    juntar(...ey.map((y, i) => circ(ex, y, 15, "#FFFFFF", { stroke: LUZES[i][1], strokeWidth: 4 }))),
    juntar(...dy.map((y) => circ(dx, y, 17, "#FFFFFF", { stroke: C.aqua, strokeWidth: 4 }))),
    circ(fx, 296, 17, "#FFFFFF", { stroke: C.aqua, strokeWidth: 4 }),
    ret(514, 274, 60, 44, 12, "#FFFFFF", { stroke: e.er ? "#E5484D" : "#C7C7CC", strokeWidth: e.er ? 4 : 2 }),
    camada("Saída", texto(544, 303, "0,50", { tamanho: 19, peso: 700, ancora: "middle", mono: true }), e.s > 0.97 ? 1 : 0),
    camada("Erro", texto(572, 260, "erro 0,50", { tamanho: 18, peso: 700, cor: "#C2282D", ancora: "end" }), e.er),
    camada("Ida", seta(306, 400, +(306 + 250 * Math.max(0.12, limitar(e.s))).toFixed(1), 400, C.aquaT, 7), e.on === 0 && e.s > 0.02 ? 1 : 0),
    camada("Volta", seta(556, 400, +(556 - 250 * Math.max(0.12, limitar(e.v))).toFixed(1), 400, C.aquaT, 7), e.on === 2 && e.v > 0.02 ? 1 : 0),
    camada("1 ajuste", texto(430, 408, "1 ajuste", { tamanho: 24, peso: 700, cor: C.aquaT, ancora: "middle" }), e.on === 3 && e.w > 0.9 ? 1 : 0),
  );
};
const numero = (n: number) =>
  juntar(
    texto(430, 336, String(n), { tamanho: 96, peso: 700, ancora: "middle" }),
    texto(430, 382, "de 12 ajustes", { tamanho: 22, peso: 500, cor: C.mudo, ancora: "middle" }),
  );
const fimEpoca = (sub: string) =>
  juntar(
    texto(430, 324, "1 época", { tamanho: 60, peso: 700, cor: C.aquaT, ancora: "middle" }),
    texto(430, 368, sub, { tamanho: 22, peso: 500, cor: C.mudo, ancora: "middle" }),
  );
const posicaoNaRoda = (i: number, n: number, cx: number, cy: number, r: number) => {
  const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
  return [+(cx + r * Math.cos(a)).toFixed(1), +(cy + r * Math.sin(a)).toFixed(1)];
};
/** As cores em roda: as feitas acesas, a de agora com o anel. `agora` pode ser quebrado (o anel anda). */
function roda(cores: string[], feitas: number, agora: number | null) {
  const cx = 430;
  const cy = 316;
  const r = 226;
  const k = 72;
  const quadrado = (i: number, folga: number, raio: number, cor: string, extra?: SVGProps<SVGRectElement>) => {
    const [x, y] = posicaoNaRoda(i, cores.length, cx, cy, r);
    return ret(x - k / 2 - folga, y - k / 2 - folga, k + 2 * folga, k + 2 * folga, k * raio, cor, extra);
  };
  return juntar(
    circ(cx, cy, r, "none", { stroke: C.borda, strokeWidth: 10 }),
    ...cores.map((c, i) => juntar(quadrado(i, 4, 0.26, C.palco), camada(`Cor ${i + 1}`, quadrado(i, 0, 0.22, c), i < feitas || i === agora ? 1 : 0.28))),
    agora !== null && quadrado(agora, 9, 0.32, "none", { stroke: C.aquaT, strokeWidth: 6 }),
  );
}
const CURVA: [number, number][] = [
  [0, 0.5],
  [1, 0.49],
  [2, 0.476],
  [3, 0.453],
  [5, 0.368],
  [7, 0.249],
  [10, 0.138],
  [15, 0.079],
  [20, 0.058],
  [30, 0.04],
  [40, 0.031],
  [50, 0.027],
  [75, 0.02],
  [100, 0.017],
  [150, 0.013],
  [200, 0.011],
  [250, 0.009],
  [300, 0.008],
];
/** O erro médio na época n, seguindo a curva desenhada. */
function erroNaEpoca(n: number) {
  const i = Math.max(
    1,
    CURVA.findIndex(([ep]) => ep >= n),
  );
  const [a, ea] = CURVA[i - 1],
    [b, eb] = CURVA[i];
  return ea + ((eb - ea) * (n - a)) / (b - a);
}
const queda = (ep: number) => {
  const er = erroNaEpoca(ep);
  const X = (v: number) => 130 + v * 2.1,
    Y = (v: number) => 520 - v * 760;
  return juntar(
    texto(130, 84, "erro médio nas 12 cores", { tamanho: 20, peso: 600 }),
    juntar(
      ...[0, 0.25, 0.5].map((v) =>
        juntar(linha(130, Y(v), 780, Y(v), "#DADADF", 2), texto(114, Y(v) + 6, formatar(v), { tamanho: 17, cor: C.mudo, ancora: "end", mono: true })),
      ),
    ),
    traco(CURVA.map(([a, b], i) => `${i ? "L" : "M"}${X(a)} ${Y(b).toFixed(1)}`).join(" "), "#E5484D", 6),
    circ(X(ep), Y(er), 15, "#C2282D", { stroke: "#FFFFFF", strokeWidth: 4 }),
    // no começo da curva o rótulo fica ao lado do ponto; no fim, não passa da borda
    pilula(Y(er) < 200 ? X(ep) + 110 : Math.min(X(ep) + 50, 770), Y(er) < 200 ? Y(er) : Y(er) - 54, `erro ${formatar(er)}`, "#C2282D", 22),
    juntar(...[0, 100, 200, 300].map((v) => texto(X(v), 556, String(v), { tamanho: 17, cor: C.mudo, ancora: "middle", mono: true }))),
    texto(780, 590, "épocas →", { tamanho: 17, cor: C.mudo, ancora: "end" }),
  );
};
const fila = (x: number, y: number, k: number, camada: number) =>
  juntar(...CORES.map((c, i) => ret(x + (i % 6) * (k + camada), y + Math.floor(i / 6) * (k + camada), k, k, k * 0.2, c)));
type EstadoDaEpoca = { f: number; n: number; ag: number; on: number; s: number; er: number; v: number; w: number };
const passo1 = cena(
  { assunto: "Uma época", titulo: "Uma passada por tudo" },
  (e: EstadoDaEpoca) => {
    const n = Math.floor(e.n + 1e-6);
    return juntar(
      roda(CORES_DA_EPOCA, n, e.ag >= 0 ? e.ag : null),
      camada("Rede", redinha(e), e.f === 0 ? 1 : 0),
      camada("Conta", numero(n), e.f === 1 ? 1 : 0),
      camada("Época", fimEpoca("12 cores, 12 ajustes"), e.f === 2 ? 1 : 0),
      fichas((i) => (e.on === 9 ? (e.n - n > 0.01 ? Math.floor((e.n - n) * 4) === i : true) : e.on === i)),
    );
  },
  [
    ["uma rede só", "Agora é uma rede só para todas as cores. Cada cor passa por quatro momentos.", { f: 0, n: 0, ag: 0, on: -1, s: 0, er: 0, v: 0, w: 0 }, 3],
    ["forward pass", "No **forward pass**, a cor atravessa a rede, e ela responde.", { f: 0, n: 0, ag: 0, on: 0, s: 1, er: 0, v: 0, w: 0 }, 3.4, 1],
    ["erro", "O **erro (loss)** mede a distância entre a resposta e o certo.", { f: 0, n: 0, ag: 0, on: 1, s: 1, er: 1, v: 0, w: 0 }, 3.4, 0.5],
    ["backward pass", "O **backward pass** volta da Saída e acha o gradiente de cada peso.", { f: 0, n: 0, ag: 0, on: 2, s: 1, er: 1, v: 1, w: 0 }, 3.6, 1],
    [
      "atualizar os pesos",
      "Agora, **atualizar os pesos**: cada peso anda contra o gradiente dele. Com gradiente 0, fica parado. Isso é 1 ajuste.",
      { f: 0, n: 0, ag: 0, on: 3, s: 1, er: 1, v: 1, w: 1 },
      3.6,
      0.7,
    ],
    ...[2, 3, 6, 9, 12].map(
      (n) =>
        [
          `cor ${n}`,
          "Vem a próxima cor, e os quatro momentos de novo.",
          { f: 1, n, ag: n - 1, on: 9, s: 1, er: 1, v: 1, w: 1 },
          0.7,
          n > 3 ? 1.2 : 0.5,
        ] as Quadro<EstadoDaEpoca>,
    ),
    [
      "resumo",
      "Passou pelas 12. Uma **época** é passar uma vez por todos os exemplos de treino. Aqui, os exemplos são cores.",
      { f: 2, n: 12, ag: -1, on: -1, s: 1, er: 1, v: 1, w: 1 },
    ],
  ],
);
const BICHOS: Record<string, string[]> = {
  gato: [
    ".G........G.",
    ".GG......GG.",
    ".GRG....GRG.",
    ".GGGGGGGGGG.",
    ".GGGGGGGGGG.",
    ".GGOGGGGOGG.",
    "BGGOGGGGOGGB",
    ".GGGGRRGGGG.",
    "BGGGGGGGGGGB",
    "..GGGGGGGG..",
    "...GGGGGG...",
  ],
  cao: [
    "..MMMMMMMM..",
    ".MMMMMMMMMM.",
    "DDMMMMMMMMDD",
    "DDMMMMMMMMDD",
    "DDMOMMMMOMDD",
    "DDMOMMMMOMDD",
    "DDMMLLLLMMDD",
    "DDMLLNNLLMDD",
    ".DMLLNNLLMD.",
    "...LLLLLL...",
    "....LLLL....",
  ],
};
const CORES_DOS_BICHOS: Record<string, string> = { R: "#F4A3B5", B: "#6E6E73", O: "#06363A", N: "#06363A", D: "#5C3D22", L: "#F0E0CC" };
const bicho = (q: string, x: number, y: number, u: number, corpo: string) =>
  juntar(
    ...BICHOS[q].map((l, j) =>
      juntar(
        ...[...l.matchAll(/([A-Z])\1*/g)].map((m) =>
          ret(+(x + m.index! * u).toFixed(1), y + j * u, m[0].length * u + 0.4, u + 0.4, 0, CORES_DOS_BICHOS[m[1]] ?? corpo),
        ),
      ),
    ),
  );
const posicaoDe12 = (i: number) => {
  const a = -Math.PI / 2 + (i * 2 * Math.PI) / 12;
  return [430 + 226 * Math.cos(a), 316 + 226 * Math.sin(a)];
};
const PELOS = { gato: ["#8E8E93", "#B8B8BF", "#CDBFAE"], cao: ["#A67C52", "#C9B08A", "#A67C52"] };
const rodaFotos = (f: number, mil: number, v: number) =>
  juntar(
    camada("Pista", circ(430, 316, 226, "none", { stroke: C.borda, strokeWidth: 10 })),
    camada(
      "Mil fotos",
      juntar(
        ...Array.from({ length: 36 }, (_, q) => {
          const gr = 15 + 30 * Math.floor(q / 3) + ((q % 3) - 1) * 2.6,
            a = ((gr - 90) * Math.PI) / 180;
          return ret(+(427 + 226 * Math.cos(a)).toFixed(1), +(313 + 226 * Math.sin(a)).toFixed(1), 6, 6, 1, gr / 360 < v ? C.aquaT : "#A9A9B0");
        }),
      ),
      mil,
    ),
    juntar(
      ...CORES_DA_EPOCA.map((c, i) => {
        const [x, y] = posicaoDe12(i),
          azul = CORES.indexOf(c) >= 6,
          alt = 72 - 12 * limitar(mil),
          k = alt * Math.abs(1 - 2 * limitar(f)),
          q = azul ? "cao" : "gato";
        return camada(
          `Exemplo ${i + 1}`,
          juntar(
            ret(+(x - alt / 2 - 4).toFixed(1), +(y - alt / 2 - 4).toFixed(1), alt + 8, alt + 8, 19, C.palco),
            f < 0.5
              ? ret(+(x - k / 2).toFixed(1), +(y - 36).toFixed(1), +k.toFixed(1), 72, 16, c)
              : juntar(
                  ret(+(x - k / 2).toFixed(1), +(y - alt / 2).toFixed(1), +k.toFixed(1), alt, 16, "#FFFFFF", {
                    stroke: v > i / 12 || v >= 1 ? C.aqua : "#D9D9DC",
                    strokeWidth: v > i / 12 ? 4 : 2,
                  }),
                  f > 0.95 ? bicho(q, Math.round(x - 24), Math.round(y - 22), 4, PELOS[q][i % 3]) : null,
                ),
          ),
        );
      }),
    ),
  );
const passo2 = cena(
  {
    assunto: "Fora do laboratório",
    titulo: "E se não for cor?",
    apoio: {
      tipo: "quemQuiser",
      titulo: "Para quem quiser: o lote (batch)",
      linhas: [
        "Redes grandes juntam vários exemplos em cada ajuste: é o **lote** (batch).",
        "1.000 fotos em lotes de 10 = 100 ajustes por época. No laboratório, o lote é 1.",
      ],
    },
  },
  (e: { t: number; m: number; v: number; c: number; on: number }) =>
    juntar(
      rodaFotos(e.t, e.m, e.v),
      camada("Época das cores", fimEpoca("12 cores"), e.c === 0 ? 1 : 0),
      camada("Pergunta", juntar(textoMeio(430, 312, "gato ou", 30, C.texto, 700), textoMeio(430, 350, "cachorro?", 30, C.texto, 700)), e.c === 1 ? 1 : 0),
      camada("Mil", juntar(texto(430, 330, "1.000", { tamanho: 80, peso: 700, ancora: "middle" }), textoMeio(430, 372, "fotos", 24)), e.c === 2 ? 1 : 0),
      camada("Época das fotos", fimEpoca("1.000 fotos"), e.c === 3 ? 1 : 0),
      fichas(() => e.on === 9),
    ),
  [
    ["cores", "Aqui os exemplos eram cores. E fora do laboratório?", { t: 0, m: 0, v: 0, c: 0, on: -1 }, 3],
    ["fotos", "Podem ser fotos: a rede aprende a separar gato de cachorro.", { t: 1, m: 0, v: 0, c: 1, on: -1 }, 3, 0.8],
    [
      "1.000 fotos",
      "E são muitas: 1.000 fotos, por exemplo. É o **conjunto de dados** (dataset): a lista de todos os exemplos.",
      { t: 1, m: 1, v: 0, c: 2, on: -1 },
      3,
      0.6,
    ],
    ["1 época", "Os quatro momentos são os mesmos. Passou pelas 1.000 fotos: 1 época.", { t: 1, m: 1, v: 1, c: 3, on: 9 }, 3, 1.8],
    ["resumo", "Fotos, e-mails ou músicas: muda o exemplo. Uma **época** é sempre uma passada por todos.", { t: 1, m: 1, v: 1, c: 3, on: 9 }],
  ],
);
const mexe11 = ([n]: number[]) => juntar(queda(n), controle("Mexa nas épocas", `${n} épocas`, "0", "300", n / 300));
const passo4 = cena(
  { assunto: "Exemplo novo", titulo: "Para que tudo isso?" },
  (e: { k: number[] }) => {
    const bloco = (i: number, rot: string, treino: ReactNode, novo: ReactNode, resp: ReactNode, k: number) => {
      const y = 34 + i * 332,
        c = y + 190;
      return juntar(
        camada(`Treino ${i + 1}`, juntar(texto(60, y + 20, rot, { tamanho: 20, peso: 600 }), treino), i ? limitar(k + 1) : 1),
        k <= -1
          ? null
          : camada(
              `Novo ${i + 1}`,
              juntar(
                ret(60, c - 48, 96, 96, 24, "none", { stroke: C.aquaT, strokeWidth: 3, strokeDasharray: "8 7" }),
                novo,
                textoMeio(108, c + 76, "nunca viu", 18, C.aquaT, 600),
              ),
              limitar(k + 1),
            ),
        k <= 0
          ? null
          : camada(
              `Caminho ${i + 1}`,
              juntar(
                seta(176, c, 278, c, C.aquaT, 6),
                ret(290, c - 36, 220, 72, 36, C.aquaF, { stroke: C.aqua, strokeWidth: 3 }),
                textoMeio(400, c + 7, "rede treinada", 20, C.aquaT, 700),
                seta(524, c, 626, c, C.aquaT, 6),
                resp,
              ),
              limitar(k),
            ),
      );
    };
    const y1 = 34,
      c1y = y1 + 190,
      y2 = 366,
      c2y = y2 + 190;
    return juntar(
      bloco(
        0,
        "treinou com 12 cores",
        juntar(...CORES.map((c, i) => ret(60 + i * 62, y1 + 38, 48, 48, 12, c))),
        ret(68, c1y - 40, 80, 80, 18, "#003399"),
        juntar(ret(640, c1y - 44, 160, 88, 20, C.azul), texto(720, c1y + 9, "azul", { tamanho: 26, peso: 700, cor: "#FFFFFF", ancora: "middle" })),
        e.k[0],
      ),
      bloco(
        1,
        "treinou com 1.000 fotos",
        juntar(
          juntar(
            ...Array.from({ length: 11 }, (_, i) => {
              const q = i % 3 === 1 ? "gato" : i % 2 ? "gato" : "cao";
              return juntar(
                ret(60 + i * 62, y2 + 38, 48, 48, 12, "#FFFFFF", { stroke: "#D9D9DC", strokeWidth: 2 }),
                bicho(q, 66 + i * 62, y2 + 46, 3, PELOS[q][i % 3]),
              );
            }),
          ),
          texto(760, y2 + 68, "…", { tamanho: 28, peso: 700, cor: C.mudo, ancora: "middle" }),
        ),
        juntar(ret(68, c2y - 40, 80, 80, 18, "#FFFFFF", { stroke: "#D9D9DC", strokeWidth: 2 }), bicho("gato", 78, c2y - 28, 5, "#9A8574")),
        juntar(
          ret(640, c2y - 44, 160, 88, 20, "#FFFFFF", { stroke: C.aqua, strokeWidth: 4 }),
          texto(720, c2y + 9, "gato", { tamanho: 26, peso: 700, ancora: "middle" }),
        ),
        e.k[1],
      ),
    );
  },
  [
    ["o treino", "Para a rede acertar uma cor que ela nunca viu. Ela treinou só com estas 12.", { k: [-1, -1] }, 3],
    ["azul escuro", "Este azul escuro não está entre as 12.", { k: [0, -1] }, 2.6, 0.5],
    ["ela sabe", "Mesmo assim, ela responde azul, graças às 12 cores do treino. Ninguém escreveu essa regra.", { k: [1, -1] }, 3, 0.8],
    ["foto nova", "Com fotos é igual: outra rede treina com 1.000 fotos.", { k: [1, 0] }, 2.6, 0.5],
    ["o gato", "Depois, ela consegue reconhecer o gato de uma foto nova.", { k: [1, 1] }, 3, 0.8],
    ["resumo", "Isso se chama **generalização**: acertar um exemplo que nunca viu. É para isso que a rede treina. Às vezes ela ainda erra.", { k: [1, 1] }],
  ],
);
const teste11 = () => juntar(fila(145, 180, 80, 18), texto(430, 500, "3 épocas", { tamanho: 40, peso: 700, ancora: "middle" }), interroga(430, 600, 64));

const passo3: PassoParado = {
  assunto: "Mexa você",
  titulo: "De novo e de novo",
  frase: "Com só 12 cores, uma época melhora pouco. Treinar é repetir, e o erro vai caindo.",
  apoio: dia("Como refazer a lista de exercícios: uma vez ensina pouco, várias ensinam muito."),
  controles: [{ rotulo: "Mexa nas épocas", min: 0, max: 300, passo: 1, inicial: 50, trilho: TRILHO, leitura: (v) => `${v} épocas` }],
  desenhar: mexe11,
};

export const telas11: Telas = { passos: [passo1, passo2, passo3, passo4], teste: teste11 };
