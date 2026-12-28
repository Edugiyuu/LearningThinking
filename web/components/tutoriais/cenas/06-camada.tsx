import { formatar } from "@/lib/rede";
import { cena, dia, type Telas } from "../cena";
import {
  hexDe,
  C,
  LUZES,
  aqua,
  bola,
  camada,
  circ,
  corDoNumero,
  juntar,
  limitar,
  linha,
  linhaDoPeso,
  neuronio,
  pilula,
  ret,
  texto,
  textoMeio,
} from "../desenho";
import { PESOS_DA_CAMADA, Y_ENTRADAS, amostra, interroga, sinal } from "../pecas";

// Tutorial 06 · A camada (ADR-0044). Cada cena é igual aos quadros "06.x" do Figma.

const Y_NEURONIOS = [240, 530];
const bloco = (x: number, y: number, w: number, h: number, t: string) =>
  juntar(ret(x, y, w, h, 18, "#FFFFFF", { stroke: "#D9D9DC" }), textoMeio(x + w / 2, y + 36, t, 18, C.texto, 600));
const semFios = () =>
  juntar(
    bloco(50, 250, 160, 270, "Entrada"),
    juntar(
      ...[0, 0.5, 1].map((v, i) =>
        juntar(
          texto(64, 326 + i * 62, "RGB"[i], { tamanho: 20, peso: 700, cor: C.mudo }),
          texto(64, 345 + i * 62, LUZES[i][0], { tamanho: 16, cor: C.mudo }),
          texto(192, 332 + i * 62, formatar(v), { tamanho: 18, peso: 600, ancora: "end", mono: true }),
        ),
      ),
    ),
    bloco(276, 235, 150, 300, "Camada 1"),
    neuronio(351, 340, 38),
    neuronio(351, 452, 38),
    bloco(492, 290, 150, 190, "Camada 2"),
    neuronio(567, 394, 38),
  );
const passo1 = cena(
  { assunto: "Lado a lado", titulo: "Um ao lado do outro", apoio: dia("Como dois jurados no mesmo show: cada um dá valor a uma coisa e dá a sua nota.") },
  (e: { x: number[]; nome: string; q: number; o: number; s: number }) => {
    const xs = e.x as number[],
      z = PESOS_DA_CAMADA.map((w) => w.reduce((s, p, i) => s + p * xs[i], 0)),
      v = z.map((q) => Math.max(0, q));
    return juntar(
      ret(470, 130, 220, 540, 24, "#FFFFFF", { stroke: "#DEDEE1" }),
      amostra(60, 40, hexDe(xs.map((q) => q * 255)), e.nome),
      juntar(...PESOS_DA_CAMADA.map((w, j) => juntar(...w.map((p, i) => linhaDoPeso(160, Y_ENTRADAS[i], 560, Y_NEURONIOS[j], p, 0, false))))),
      juntar(
        ...PESOS_DA_CAMADA.map((w, j) =>
          juntar(
            ...w.map((_, i) =>
              sinal(
                `Sinal ${j * 3 + i + 1}`,
                160 + 400 * limitar(e.q),
                Y_ENTRADAS[i] + (Y_NEURONIOS[j] - Y_ENTRADAS[i]) * limitar(e.q),
                xs[i] > 0.02 ? 1 : 0,
                LUZES[i][1],
                12,
              ),
            ),
          ),
        ),
      ),
      juntar(
        ...xs.map((q, i) => juntar(bola(160, Y_ENTRADAS[i], q, { neutra: true, anel: LUZES[i][1], r: 42 }), textoMeio(160, Y_ENTRADAS[i] + 68, LUZES[i][0]))),
      ),
      juntar(
        ...Y_NEURONIOS.map((y, j) =>
          juntar(
            linha(620, y, 750, y, C.cinza, 4),
            neuronio(580, y, 62),
            camada(`Aceso ${j + 1}`, circ(580, y, 40, C.aqua), v[j] > 0.01 ? e.s : 0),
            camada(`Passa ${j + 1}`, bola(764, y, v[j], { r: 40 }), e.s),
            textoMeio(580, y + 98, j ? "detector de azul" : "detector de laranja", 17, C.aquaT, 600),
          ),
        ),
      ),
    );
  },
  [
    ["azul entra", "Entrou um azul. Os dois neurônios olham a mesma cor.", { x: [0, 0.5, 1], nome: "azul", q: 0, o: 1, s: 0 }, 1.6],
    ["azul chega", "Em cada linha, o número é multiplicado pelo peso dela.", { x: [0, 0.5, 1], nome: "azul", q: 0.5, o: 1, s: 0 }, 1.4, 0.9],
    ["azul, resultado", "O detector de azul acende com 1,75. O de laranja fica em 0.", { x: [0, 0.5, 1], nome: "azul", q: 1, o: 0, s: 1 }, 2.6, 0.5],
    ["laranja entra", "Agora um laranja, nos mesmos neurônios.", { novo: true, x: [1, 0.55, 0], nome: "laranja", q: 0, o: 0, s: 0 }, 1.4],
    ["laranja chega", "Os pesos não mudaram. Só a cor.", { x: [1, 0.55, 0], nome: "laranja", q: 0.5, o: 1, s: 0 }, 1.4, 0.9],
    ["laranja, resultado", "Virou: acende o detector de laranja, com 2,28.", { x: [1, 0.55, 0], nome: "laranja", q: 1, o: 0, s: 1 }, 2.6, 0.5],
    [
      "resumo",
      "Uma **camada** é um grupo de neurônios que olham a mesma entrada, cada um com os seus pesos.",
      { x: [1, 0.55, 0], nome: "laranja", q: 1, o: 0, s: 1 },
    ],
  ],
);
const passo2 = cena(
  { assunto: "As linhas", titulo: "Todos com todos" },
  (e: { n: number[]; c: number }) =>
    juntar(
      ret(470, 130, 220, 540, 24, "#FFFFFF", { stroke: "#DEDEE1" }),
      juntar(
        ...PESOS_DA_CAMADA.map((w, j) =>
          juntar(
            ...w.map((p, i) => {
              const t = limitar(e.n[i]);
              return camada(
                `Linha ${j * 3 + i + 1}`,
                linhaDoPeso(160, Y_ENTRADAS[i], +(160 + 400 * t).toFixed(1), +(Y_ENTRADAS[i] + (Y_NEURONIOS[j] - Y_ENTRADAS[i]) * t).toFixed(1), p, 0, false),
                t > 0 ? 1 : 0,
              );
            }),
          ),
        ),
      ),
      juntar(
        ...PESOS_DA_CAMADA.map((w, j) =>
          juntar(
            ...w.map((p, i) => {
              const k = j ? 0.64 : 0.27;
              return camada(
                `Peso ${j * 3 + i + 1}`,
                pilula(160 + 400 * k, Y_ENTRADAS[i] + (Y_NEURONIOS[j] - Y_ENTRADAS[i]) * k, formatar(p), corDoNumero(p), 17),
                e.n[i] > 0.95 ? 1 : 0,
              );
            }),
          ),
        ),
      ),
      juntar(...Y_ENTRADAS.map((y, i) => juntar(circ(160, y, 42, "#FFFFFF", { stroke: LUZES[i][1], strokeWidth: 4 }), textoMeio(160, y + 68, LUZES[i][0])))),
      juntar(
        ...Y_NEURONIOS.map((y, j) => juntar(neuronio(580, y, 62), textoMeio(580, y + 98, j ? "detector de azul" : "detector de laranja", 17, C.aquaT, 600))),
      ),
      camada(
        "Contador",
        juntar(
          ret(60, 46, 190, 52, 26, "#FFFFFF", { stroke: C.borda }),
          texto(155, 80, `${e.c} linhas`, { tamanho: 24, peso: 700, cor: C.aquaT, ancora: "middle" }),
        ),
      ),
    ),
  [
    ["sem linhas", "Três números de um lado, dois neurônios do outro. Falta ligar.", { n: [0, 0, 0], c: 0 }, 1.8],
    ["vermelho", "O vermelho vai para os dois neurônios.", { n: [1, 0, 0], c: 2 }, 1.6, 1.1],
    ["verde", "O verde também vai para os dois.", { n: [1, 1, 0], c: 4 }, 1.6, 1.1],
    ["azul", "E o azul também. Ninguém fica de fora.", { n: [1, 1, 1], c: 6 }, 1.8, 1.1],
    ["resumo", "Cada número da entrada vai para cada neurônio. São 3 × 2 = 6 linhas, cada uma com o seu peso.", { n: [1, 1, 1], c: 6 }],
  ],
);
const fioAte = (id: string, x1: number, x2: number, t: number) =>
  camada(
    id,
    juntar(
      linha(x1, 385, +(x1 + (x2 - x1) * limitar(t)).toFixed(1), 385, C.cinza, 3, { strokeDasharray: "9 7" }),
      circ(x1, 385, 9, C.aqua),
      circ(+(x1 + (x2 - x1) * limitar(t)).toFixed(1), 385, 9, C.aqua),
    ),
  );
const passo3 = cena(
  { assunto: "No laboratório", titulo: "Um fio liga tudo" },
  (e: { f: number[] }) =>
    juntar(
      semFios(),
      fioAte("Fio 1", 210, 276, e.f[0]),
      fioAte("Fio 2", 426, 492, e.f[1]),
      camada(
        "Fio 3",
        juntar(linha(642, 385, +(642 + 58 * limitar(e.f[2])).toFixed(1), 385, C.cinza, 3, { strokeDasharray: "9 7" }), circ(642, 385, 9, C.aqua)),
      ),
      aqua(700, 357, 11),
      textoMeio(755, 456, "Saída", 18, C.aquaT, 600),
      juntar(
        ...[
          [243, "6 linhas"],
          [459, "2 linhas"],
        ].map(([x, t], i) =>
          camada(
            `Linhas ${i + 1}`,
            juntar(pilula(x as number, 190, t as string, C.aquaT, 19), linha(x as number, 214, x as number, 368, C.aqua, 3, { strokeDasharray: "4 7" })),
            e.f[i] > 0.95 ? 1 : 0,
          ),
        ),
      ),
    ),
  [
    ["blocos soltos", "No laboratório, você liga os blocos com fios.", { f: [0, 0, 0] }, 1.6],
    ["primeiro fio", "Um fio da Entrada até a Camada 1 já cria as 6 linhas.", { f: [1, 0, 0] }, 2.4, 1],
    ["segundo fio", "Da Camada 1 até a Camada 2: 2 neurônios × 1 neurônio, 2 linhas.", { f: [1, 1, 0] }, 2.4, 1],
    ["terceiro fio", "A Camada 2 tem 1 neurônio: ele dá a resposta. Este fio só a leva até a Saída.", { f: [1, 1, 1] }, 1.8, 1],
    ["resumo", "Um fio entre a Entrada e uma camada, ou entre duas camadas, já cria todas as linhas.", { f: [1, 1, 1] }],
  ],
);
const teste06 = () =>
  juntar(
    ret(560, 110, 180, 560, 24, "#FFFFFF", { stroke: "#DEDEE1" }),
    juntar(...Y_ENTRADAS.map((y, i) => juntar(circ(200, y, 42, "#FFFFFF", { stroke: LUZES[i][1], strokeWidth: 4 }), neuronio(650, y, 52)))),
    interroga(400, 386, 110),
  );

export const telas06: Telas = { passos: [passo1, passo2, passo3], teste: teste06 };
