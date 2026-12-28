import { formatar } from "@/lib/rede";
import { cena, dia, TRILHO, type PassoParado, type Telas } from "../cena";
import {
  hexDe,
  C,
  LUZES,
  aqua,
  bola,
  camada,
  circ,
  controle,
  corDoNumero,
  juntar,
  limitar,
  linha,
  linhaDoPeso,
  neuronio,
  pilula,
  ret,
  seta,
  sigmoide,
  texto,
  textoMeio,
  traco,
} from "../desenho";
import { PESOS_DA_CAMADA, Y_ENTRADAS, amostra, cubica, formatarSoma, sinal } from "../pecas";

// Tutorial 07 · A sigmoide (ADR-0044). Cada cena é igual aos quadros "07.x" do Figma.

const formula = (y: number) =>
  juntar(
    ret(200, y, 460, 64, 20, "#FFFFFF", { stroke: C.borda }),
    texto(261, y + 42, "resposta = 1 ÷ (1 + e", { tamanho: 27, peso: 700, cor: C.aquaT }),
    texto(523, y + 28, "−soma", { tamanho: 18, peso: 700, cor: C.aquaT }),
    texto(589, y + 42, ")", { tamanho: 27, peso: 700, cor: C.aquaT }),
  );
const curva = (z: number | null, y0 = 0, rotulo = true) => {
  const X = (v: number) => 440 + v * 56,
    Y = (v: number) => 560 + y0 - v * 400;
  const pts = Array.from({ length: 61 }, (_, i) => -6 + i * 0.2)
    .map((v, i) => `${i ? "L" : "M"}${X(v).toFixed(1)} ${Y(sigmoide(v)).toFixed(1)}`)
    .join(" ");
  return juntar(
    juntar(
      ...[0, 0.5, 1].map((v) =>
        juntar(
          linha(104, Y(v), 776, Y(v), "#D5D5DA", 2, v ? { strokeDasharray: "7 7" } : undefined),
          texto(90, Y(v) + 6, v === 0.5 ? "0,50" : String(v), { tamanho: 17, cor: C.mudo, ancora: "end", mono: true }),
        ),
      ),
    ),
    traco(pts, C.aqua, 7),
    juntar(...[-6, -3, 0, 3, 6].map((v) => texto(X(v), Y(0) + 32, String(v).replace("-", "−"), { tamanho: 17, cor: C.mudo, ancora: "middle", mono: true }))),
    rotulo ? texto(776, Y(0) + 62, "soma (z) →", { tamanho: 17, cor: C.mudo, ancora: "end" }) : null,
    z === null
      ? null
      : juntar(
          linha(X(z), Y(0), X(z), Y(sigmoide(z)), C.aquaT, 3),
          circ(X(z), Y(sigmoide(z)), 15, C.aquaT, { stroke: "#FFFFFF", strokeWidth: 4 }),
          aqua(X(z) - 64, Y(sigmoide(z)) - 66, 8),
          // à esquerda o rótulo fica em cima da Aqua; à direita ele desce, para não cobrir a fórmula
          pilula(
            ...(z > 0.5 ? ([Math.min(X(z) + 116, 745), Y(sigmoide(z)) + 52] as const) : ([Math.max(X(z) - 31, 104), Y(sigmoide(z)) - 100] as const)),
            `${formatarSoma(z)} → ${formatar(sigmoide(z))}`,
            C.texto,
            20,
          ),
        ),
  );
};
const passo1 = cena(
  { assunto: "O último neurônio", titulo: "Tudo entre 0 e 1" },
  (e: { c: number; b: number[]; k: number[] }) => {
    const X = (v: number) => 430 + v * 85,
      F = (v: number) => 180 + v * 500;
    const cs2: [number, string][] = [
      [-2.625, C.azul],
      [3.4125, C.laranja],
    ];
    const P4 = (z: number) => [
      [X(z), 196],
      [X(z), 345],
      [F(sigmoide(z)), 360],
      [F(sigmoide(z)), 543],
    ];
    return juntar(
      texto(60, 40, "a soma: sem limite", { tamanho: 20, peso: 600 }),
      camada(
        "Conta",
        juntar(ret(60, 65, 36, 36, 9, C.azul), texto(112, 92, "0,00 × 1,50 + 1,75 × −1,50 = −2,625", { tamanho: 26, peso: 700, mono: true })),
        e.c,
      ),
      seta(430, 196, 800, 196, "#C7C7CC", 3),
      seta(430, 196, 60, 196, "#C7C7CC", 3),
      linha(430, 184, 430, 208, "#C7C7CC", 3),
      texto(430, 238, "0", { tamanho: 18, peso: 700, cor: C.mudo, ancora: "middle", mono: true }),
      ret(180, 530, 500, 26, 13, C.aquaF, { stroke: C.aqua, strokeWidth: 3 }),
      texto(156, 550, "0", { tamanho: 20, peso: 700, ancora: "end", mono: true }),
      texto(704, 550, "1", { tamanho: 20, peso: 700, mono: true }),
      texto(60, 650, "a resposta: de 0 a 1", { tamanho: 20, peso: 600 }),
      juntar(
        ...cs2.map(([z, c], i) => {
          const p = P4(z),
            t = limitar(e.k[i]),
            pts = Array.from({ length: 25 }, (_, q) => cubica(p, (q / 24) * Math.max(0.02, t)));
          return camada(
            `Caminho ${i + 1}`,
            traco(pts.map(([a, b], q) => `${q ? "L" : "M"}${a.toFixed(1)} ${b.toFixed(1)}`).join(" "), c, 3, { strokeDasharray: "7 7" }),
            t > 0.02 ? 1 : 0,
          );
        }),
      ),
      camada(
        "Faixa da sigmoide",
        juntar(
          ret(60, 326, 740, 60, 30, C.aquaF, { stroke: C.aqua, strokeWidth: 3 }),
          texto(430, 365, "sigmoide", { tamanho: 26, peso: 700, cor: C.aquaT, ancora: "middle" }),
        ),
      ),
      juntar(
        ...cs2.map(([z, c], i) => {
          const [x, y] = cubica(P4(z), limitar(e.k[i]));
          return juntar(
            camada(
              `Soma ${i + 1}`,
              juntar(circ(X(z), 196, 14, c), texto(X(z), 164, formatarSoma(z), { tamanho: 21, peso: 700, ancora: "middle", mono: true })),
              e.b[i],
            ),
            camada(`Bolinha ${i + 1}`, circ(+x.toFixed(1), +y.toFixed(1), 14, c, { stroke: "#FFFFFF", strokeWidth: 3 }), e.b[i]),
            camada(
              `Resposta ${i + 1}`,
              texto(F(sigmoide(z)), 598, formatar(sigmoide(z)), { tamanho: 24, peso: 700, ancora: "middle", mono: true }),
              e.k[i] > 0.97 ? 1 : 0,
            ),
          );
        }),
      ),
    );
  },
  [
    ["a conta", "O último neurônio também multiplica e soma. Para o azul, deu −2,625.", { c: 1, b: [0, 0], k: [0, 0] }, 2.8],
    ["a soma", "Essa soma pode dar qualquer número: não tem limite.", { c: 1, b: [1, 0], k: [0, 0] }, 2, 0.5],
    ["azul atravessa", "A **sigmoide** transforma a soma em um número entre 0 e 1. Aqui, 0,07.", { c: 1, b: [1, 0], k: [1, 0] }, 2, 1.4],
    ["laranja, antes", "O laranja deu 3,41. Vira 0,97, pertinho do 1.", { c: 0, b: [1, 1], k: [1, 0] }, -0.5, 0.4],
    ["laranja atravessa", "O laranja deu 3,41. Vira 0,97, pertinho do 1.", { c: 0, b: [1, 1], k: [1, 1] }, 3, 1.4],
    ["resumo", "A soma não tem limite; a resposta vai de 0 a 1. Quem faz a troca é a **sigmoide**. A conta dela vem agora.", { c: 0, b: [1, 1], k: [1, 1] }],
  ],
);
const passo2 = cena(
  { assunto: "A conta", titulo: "A conta da sigmoide" },
  (e: { f: number; a: number; l: number; b: number[]; on: number }) => {
    const fx = [112, 262, 412, 562, 712],
      W = 708,
      op = ["troca o sinal", "e elevado a isso", "soma 1", "1 ÷ isso"];
    const lin: [string, string, string[], number, string, number, number, number][] = [
      ["azul", C.azul, ["−2,625", "2,625", "13,80", "14,80", "0,07"], 162, "13,80", 1 / 14.8, 356, e.a],
      ["laranja", C.laranja, ["3,41", "−3,41", "0,03", "1,03", "0,97"], 240, "0,03", 0.968, 486, e.l],
    ];
    return juntar(
      ret(120, 28, 620, 76, 20, "#FFFFFF", { stroke: C.borda }),
      camada("Pergunta", texto(430, 77, "Como −2,625 vira 0,07?", { tamanho: 28, peso: 700, ancora: "middle" }), e.f === 0 ? 1 : 0),
      camada("Pergunta do laranja", texto(430, 77, "Como 3,41 vira 0,97?", { tamanho: 28, peso: 700, ancora: "middle" }), e.f === 4 ? 1 : 0),
      camada("Conta azul", texto(430, 77, "1 ÷ (1 + 13,80) = 0,07", { tamanho: 28, peso: 700, ancora: "middle", mono: true }), e.f === 1 ? 1 : 0),
      camada("Conta laranja", texto(430, 77, "1 ÷ (1 + 0,03) = 0,97", { tamanho: 28, peso: 700, ancora: "middle", mono: true }), e.f === 2 ? 1 : 0),
      camada(
        "Fórmula",
        juntar(
          texto(238, 80, "resposta = 1 ÷ (1 + e", { tamanho: 31, peso: 700, cor: C.aquaT }),
          texto(539, 63, "−soma", { tamanho: 20, peso: 700, cor: C.aquaT }),
          texto(614, 80, ")", { tamanho: 31, peso: 700, cor: C.aquaT }),
        ),
        e.f === 3 ? 1 : 0,
      ),
      juntar(...op.map((t, i) => textoMeio(241 + i * 150, 146, t, 17, i + 1 === e.on ? C.aquaT : C.mudo, 600))),
      juntar(
        ...lin.map(([nome, cor, vs, y, , , , q]) =>
          juntar(
            camada(`Amostra ${nome}`, ret(48, y + 6, 48, 48, 12, cor)),
            juntar(
              ...vs.map((v, i) =>
                juntar(
                  ret(
                    fx[i],
                    y,
                    108,
                    60,
                    14,
                    q > i + 0.02 ? "#FFFFFF" : C.palco,
                    q > i + 0.02
                      ? { stroke: i === 4 ? C.aqua : "#D9D9DC", strokeWidth: i === 4 ? 4 : 2 }
                      : { stroke: "#C7C7CC", strokeWidth: 2, strokeDasharray: "6 6" },
                  ),
                  camada(
                    `${nome} ${i + 1}`,
                    texto(+(fx[i] + 54 - 40 * (1 - limitar(q - i))).toFixed(1), y + 39, v, {
                      tamanho: 24,
                      peso: 700,
                      cor: i === 4 ? C.aquaT : C.texto,
                      ancora: "middle",
                      mono: true,
                    }),
                    i ? limitar((q - i) * 2 - 1) : limitar(q),
                  ),
                  i ? seta(fx[i] - 34, y + 30, fx[i] - 8, y + 30, q > i ? C.aquaT : "#C7C7CC", 4) : null,
                ),
              ),
            ),
          ),
        ),
      ),
      juntar(
        ...lin.map(([nome, cor, vs, , resto, fr, y], i) => {
          const k = limitar(e.b[i]),
            ww = W * fr * k;
          return juntar(
            camada(`Quadradinho ${nome}`, ret(48, y, 48, 48, 12, cor), k > 0 ? 1 : 0),
            ret(112, y, W, 48, 10, k > 0 ? "#E2E2E7" : C.palco, k > 0 ? undefined : { stroke: "#C7C7CC", strokeWidth: 2, strokeDasharray: "6 6" }),
            k > 0 ? ret(112, y, Math.max(2, ww), 48, 10, C.aqua) : null,
            camada(
              `Partes ${nome}`,
              juntar(
                texto(i ? 300 : 136, y - 12, "1", { tamanho: 21, peso: 700, cor: C.aquaT, ancora: "middle", mono: true }),
                i
                  ? texto(820, y - 12, resto, { tamanho: 21, peso: 700, cor: C.mudo, ancora: "end", mono: true })
                  : texto(640, y - 12, resto, { tamanho: 21, peso: 700, cor: C.mudo, ancora: "middle", mono: true }),
                texto(i ? 797 : 160, y + 78, vs[4], { tamanho: 25, peso: 700, cor: C.aquaT, ancora: "middle", mono: true }),
              ),
              k > 0.97 ? 1 : 0,
            ),
          );
        }),
      ),
      camada(
        "Escala",
        juntar(
          linha(466, 356, 466, 590, "#B9B9C0", 2, { strokeDasharray: "6 6" }),
          juntar(
            ...(
              [
                ["0,00", 112],
                ["0,50", 466],
                ["1,00", 820],
              ] as [string, number][]
            ).map(([t, x]) => texto(x, 618, t, { tamanho: 18, peso: 700, cor: C.mudo, ancora: "middle", mono: true })),
          ),
        ),
        e.b[0] > 0 ? 1 : 0,
      ),
    );
  },
  [
    ["a soma", "Vamos fazer a conta da **sigmoide** com a soma do azul: −2,625.", { f: 0, a: 1, l: 0, b: [0, 0], on: 0 }, 2],
    ["troca o sinal", "Primeiro, troca o sinal: 2,625.", { f: 0, a: 2, l: 0, b: [0, 0], on: 1 }, 2.4, 0.8],
    [
      "e elevado",
      "O **e** é um número fixo, como o π: cerca de 2,718. Elevado a 2,625, dá 13,80. A calculadora faz essa parte.",
      { f: 0, a: 3, l: 0, b: [0, 0], on: 2 },
      3,
      0.8,
    ],
    ["soma 1", "Soma 1: dá 14,80.", { f: 0, a: 4, l: 0, b: [0, 0], on: 3 }, 2.2, 0.8],
    ["1 dividido por isso", "E divide 1 por isso: 1 ÷ 14,80 = 0,07.", { f: 1, a: 5, l: 0, b: [0, 0], on: 4 }, 3, 0.8],
    ["a barra do azul", "Na barra, 0,07 é 1 parte de 14,80: um pedacinho, perto do 0.", { f: 1, a: 5, l: 0, b: [1, 0], on: 0 }, 3, 0.8],
    [
      "laranja, as contas",
      "Laranja: a soma é 3,41, e trocando o sinal fica −3,41. Elevado a um número negativo, o **e** dá menos que 1: 0,03.",
      { f: 4, a: 5, l: 3, b: [1, 0], on: 2 },
      3,
      1.6,
    ],
    ["a barra do laranja", "Soma 1 e divide: 1 ÷ 1,03 = 0,97. A parte enche quase a barra toda.", { f: 2, a: 5, l: 5, b: [1, 1], on: 4 }, 3, 0.9],
    [
      "a fórmula",
      "Essa é a fórmula da **sigmoide**. A parte nunca passa do todo: com qualquer soma, a resposta fica entre 0 e 1.",
      { f: 3, a: 5, l: 5, b: [1, 1], on: 0 },
    ],
  ],
);
const RESPOSTAS: [string, string, number][] = [
  [C.azul, "azul", 0.068],
  [C.laranja, "laranja", 0.968],
  ["#4169E1", "outro azul", 0.129],
  ["#E8853A", "laranja escuro", 0.919],
];
const passo4 = cena(
  { assunto: "A resposta", titulo: "Azul ou laranja?", apoio: dia("Como a previsão do tempo: com 7% de chance de chuva, você sai sem guarda-chuva.") },
  (e: { v: number; i: number; k: number[]; q: number[] }) => {
    const x = 110 + 640 * e.v;
    return juntar(
      ret(110, 270, 320, 90, 0, C.azul),
      ret(430, 270, 320, 90, 0, C.laranja),
      texto(270, 325, "azul", { tamanho: 28, peso: 700, cor: "#FFFFFF", ancora: "middle" }),
      texto(590, 325, "laranja", { tamanho: 28, peso: 700, cor: C.texto, ancora: "middle" }),
      linha(430, 250, 430, 390, C.texto, 4),
      juntar(
        ...[
          ["0", 110],
          ["0,50", 430],
          ["1", 750],
        ].map(([t, q]) => texto(q as number, 424, t as string, { tamanho: 22, peso: 700, ancora: "middle", mono: true })),
      ),
      camada(
        "Ponteiro",
        juntar(
          linha(+x.toFixed(1), 240, +x.toFixed(1), 360, C.texto, 4),
          pilula(+x.toFixed(1), 210, formatar(e.v), C.texto, 24),
          aqua(+(x - 40).toFixed(1), 120, 8, true),
        ),
      ),
      juntar(
        ...RESPOSTAS.map(([c, nome, v], i) =>
          camada(
            `Cor ${i + 1}`,
            juntar(
              ret(76 + i * 182, 480, 162, 180, 20, "#FFFFFF", { stroke: i === e.i ? C.aquaT : "#E5E5EA", strokeWidth: i === e.i ? 4 : 2 }),
              camada(`Amostra ${i + 1}`, ret(76 + 51 + i * 182, 498, 60, 60, 14, c), 0.3 + 0.7 * limitar(e.q[i])),
              textoMeio(157 + i * 182, 590, nome, 17, C.mudo, 500),
              camada(`Resposta ${i + 1}`, texto(157 + i * 182, 634, formatar(v), { tamanho: 26, peso: 700, ancora: "middle", mono: true }), e.k[i]),
            ),
          ),
        ),
      ),
    );
  },
  [
    ["azul", "O azul deu 0,07. Está abaixo de 0,50: a resposta é azul.", { v: 0.068, i: 0, k: [1, 0, 0, 0], q: [1, 0, 0, 0] }, 2.4],
    ["laranja", "O laranja deu 0,97. Está acima de 0,50: a resposta é laranja.", { v: 0.968, i: 1, k: [1, 1, 0, 0], q: [1, 1, 0, 0] }, 2.4, 1.3],
    ["outro azul", "Outro azul: 0,13. Também cai no lado azul.", { v: 0.129, i: 2, k: [1, 1, 1, 0], q: [1, 1, 1, 0] }, 2, 1.3],
    ["laranja escuro", "Um laranja mais escuro: 0,92. Lado laranja.", { v: 0.919, i: 3, k: [1, 1, 1, 1], q: [1, 1, 1, 1] }, 2, 1.3],
    ["resumo", "Abaixo de 0,50 a resposta é azul. Acima, é laranja.", { v: 0.068, i: 0, k: [1, 1, 1, 1], q: [1, 1, 1, 1] }, 0, 1.3],
  ],
);
const passo5 = cena(
  { assunto: "A rede inteira", titulo: "Cada uma no seu lugar" },
  (e: { x: number[]; nome: string; p: number }) => {
    const X3 = [110, 330, 540],
      ny = [270, 500],
      xs = e.x as number[],
      z = PESOS_DA_CAMADA.map((w) => w.reduce((s, p, i) => s + p * xs[i], 0)),
      v = z.map((q) => Math.max(0, q)),
      fz = v[0] * 1.5 - v[1] * 1.5,
      r = sigmoide(fz),
      somaDoLaranja = r > 0.5;
    const pil1 = juntar(
      ...[0, 1].map((j) =>
        (() => {
          const tx = j ? "−1,50" : "1,50",
            w = tx.length * 17 * 0.62 + 20,
            y = ny[j] + (385 - ny[j]) * 0.5;
          return juntar(
            ret(+(435 - w / 2).toFixed(1), y - 16, +w.toFixed(1), 32, 16, "#FFFFFF", { stroke: C.borda }),
            texto(435, y + 6, tx, { tamanho: 17, peso: 700, cor: corDoNumero(j ? -1 : 1), ancora: "middle", mono: true }),
          );
        })(),
      ),
    );
    return juntar(
      ret(265, 170, 130, 440, 22, "#FFFFFF", { stroke: "#DEDEE1" }),
      ret(475, 285, 130, 200, 22, "#FFFFFF", { stroke: "#DEDEE1" }),
      juntar(...PESOS_DA_CAMADA.map((w, j) => juntar(...w.map((p, i) => linhaDoPeso(X3[0], Y_ENTRADAS[i], X3[1], ny[j], p, 0, false))))),
      juntar(...[1.5, -1.5].map((p, j) => linhaDoPeso(X3[1], ny[j], X3[2], 385, p, 0, false))),
      linha(X3[2], 385, 740, 385, C.cinza, 4),
      juntar(
        ...PESOS_DA_CAMADA.map((_, j) =>
          juntar(
            ...xs.map((_, i) =>
              sinal(
                `Sinal ${j * 3 + i + 1}`,
                X3[0] + 220 * limitar(e.p),
                Y_ENTRADAS[i] + (ny[j] - Y_ENTRADAS[i]) * limitar(e.p),
                xs[i] > 0 ? 1 : 0,
                LUZES[i][1],
                10,
              ),
            ),
          ),
        ),
      ),
      juntar(
        ...[0, 1].map((j) => sinal(`Segue ${j + 1}`, X3[1] + 210 * limitar(e.p - 1), ny[j] + (385 - ny[j]) * limitar(e.p - 1), v[j] > 0 ? 1 : 0, C.aquaT, 10)),
      ),
      sinal(`Resposta andando`, 540 + 200 * limitar(e.p - 2), 385, 1, C.aquaT, 10),
      pil1,
      juntar(...xs.map((q, i) => bola(X3[0], Y_ENTRADAS[i], q, { neutra: true, anel: LUZES[i][1], r: 36 }))),
      juntar(
        ...ny.map((y, j) =>
          juntar(
            neuronio(X3[1], y, 40),
            camada(
              `Neurônio ${j + 1}`,
              juntar(
                v[j] > 0 ? circ(X3[1], y, 40, C.aqua) : null,
                texto(X3[1], y + 7, formatar(v[j]), { tamanho: 18, peso: 700, cor: v[j] > 0 ? C.aquaOn : C.texto, ancora: "middle", mono: true }),
              ),
              e.p >= 0.98 ? 1 : 0,
            ),
          ),
        ),
      ),
      neuronio(X3[2], 385, 40),
      camada(
        "Último",
        juntar(
          texto(540, 392, formatar(r), { tamanho: 18, peso: 700, ancora: "middle", mono: true }),
          pilula(540, 520, `${formatarSoma(fz)} → ${formatar(r)}`, C.texto, 18),
        ),
        e.p >= 1.98 ? 1 : 0,
      ),
      textoMeio(330, 150, "ReLU", 24, C.aquaT, 700),
      textoMeio(540, 265, "sigmoide", 24, C.aquaT, 700),
      ret(700, 345, 110, 80, 18, "#FFFFFF", { stroke: "#DEDEE1", strokeWidth: 2 }),
      camada(
        "Saída",
        juntar(
          ret(700, 345, 110, 80, 18, somaDoLaranja ? C.laranja : C.azul),
          texto(755, 394, formatar(r), { tamanho: 24, peso: 700, cor: somaDoLaranja ? C.texto : "#FFFFFF", ancora: "middle", mono: true }),
        ),
        e.p >= 2.98 ? 1 : 0,
      ),
      textoMeio(755, 458, "Saída", 18, C.aquaT, 600),
      camada(`Seta da ida`, seta(110, 660, +(110 + 645 * limitar(Math.max(0.06, e.p / 3))).toFixed(1), 660, C.aquaT, 7), e.p > 0.05 ? 1 : 0),
      camada("Nome", pilula(430, 660, "forward pass", C.aquaT, 20), e.p >= 2.98 ? 1 : 0),
      amostra(60, 40, hexDe(xs.map((q) => q * 255)), e.nome),
    );
  },
  [
    ["azul entra", "Um azul atravessa a rede inteira.", { x: [0, 0.5, 1], nome: "azul", p: 0 }, 1.4],
    ["azul, ReLU", "No meio, a ReLU: passa 0,00 em cima e 1,75 embaixo.", { x: [0, 0.5, 1], nome: "azul", p: 1 }, 2.4, 1.2],
    ["azul, sigmoide", "No último, a sigmoide: −2,625 vira 0,07.", { x: [0, 0.5, 1], nome: "azul", p: 2 }, 2, 1.1],
    ["azul, Saída", "A Saída recebe 0,07: azul.", { x: [0, 0.5, 1], nome: "azul", p: 3 }, 1.8, 0.9],
    ["laranja entra", "Agora um laranja, na mesma rede.", { novo: true, x: [1, 0.55, 0], nome: "laranja", p: 0 }, 1.4, 0.5],
    ["laranja, ReLU", "Na ReLU, troca: passa 2,28 em cima e 0,00 embaixo.", { x: [1, 0.55, 0], nome: "laranja", p: 1 }, 2.2, 1.2],
    ["laranja, sigmoide", "Na sigmoide, 3,41 vira 0,97.", { x: [1, 0.55, 0], nome: "laranja", p: 2 }, 1.8, 1.1],
    ["laranja, Saída", "A Saída recebe 0,97: laranja.", { x: [1, 0.55, 0], nome: "laranja", p: 3 }, 1.8, 0.9],
    [
      "resumo",
      "Da Entrada até a Saída: esse caminho se chama **forward pass**. ReLU nos neurônios do meio, sigmoide no último.",
      { x: [1, 0.55, 0], nome: "laranja", p: 3 },
    ],
  ],
);
const mexe07 = ([z]: number[]) =>
  juntar(formula(16), curva(z, -8), controle("Mexa na soma", `${formatarSoma(z)} → ${formatar(sigmoide(z))}`, "−6", "6", (z + 6) / 12));
const teste07 = () => juntar(curva(null, 40), pilula(430, 74, "−1,50 → ?", C.texto, 26));

const passo3: PassoParado = {
  assunto: "A curva",
  titulo: "A curva em S",
  frase: "A mesma conta da **sigmoide**, feita para todas as somas, desenha esta curva. Soma 0 dá 0,50, bem no meio.",
  controles: [{ rotulo: "Mexa na soma", min: -6, max: 6, passo: 0.125, inicial: -2.625, trilho: TRILHO, leitura: formatarSoma }],
  desenhar: mexe07,
};

export const telas07: Telas = { passos: [passo1, passo2, passo3, passo4, passo5], teste: teste07 };
