import { formatar } from "@/lib/rede";
import { cena, dia, TRILHO, type PassoParado, type Telas } from "../cena";
import { C, camada, circ, controle, juntar, limitar, linha, ret, texto } from "../desenho";
import { amostra } from "../pecas";

// Tutorial 08 · O erro (ADR-0044). Cada cena é igual aos quadros "08.x" do Figma.

const regua = (y: number, resp: number, certoV: number, { erro = true, cor = C.azul } = {}) => {
  const X = (v: number) => 130 + v * 600;
  const a = X(certoV),
    b = X(resp);
  return juntar(
    ret(130, y - 13, 600, 26, 13, C.aquaF, { stroke: C.aqua, strokeWidth: 3 }),
    texto(106, y + 8, "0", { tamanho: 20, peso: 700, ancora: "end", mono: true }),
    texto(754, y + 8, "1", { tamanho: 20, peso: 700, mono: true }),
    erro && Math.abs(a - b) > 1
      ? juntar(
          linha(a, y + 48, b, y + 48, "#E5484D", 6),
          linha(a, y + 34, a, y + 62, "#E5484D", 4),
          linha(b, y + 34, b, y + 62, "#E5484D", 4),
          texto((a + b) / 2, y + 96, `erro ${formatar(Math.abs(resp - certoV))}`, { tamanho: 24, peso: 700, cor: "#C2282D", ancora: "middle", mono: true }),
        )
      : null,
    circ(a, y, 17, "#FFFFFF", { stroke: cor, strokeWidth: 6 }),
    circ(b, y, 17, C.texto, { stroke: "#FFFFFF", strokeWidth: 3 }),
    texto(a, y - 40, "certo", { tamanho: 18, peso: 600, cor: C.mudo, ancora: "middle" }),
    Math.abs(a - b) > 70 ? texto(b, y - 40, `resposta ${formatar(resp)}`, { tamanho: 18, peso: 600, ancora: "middle" }) : null,
  );
};
const gabarito = () =>
  juntar(
    ...[
      ["#FF8C00", 1],
      [C.azul, 0],
    ].map(([c, v], i) => {
      const y = 170 + i * 230;
      return juntar(
        ret(90, y, 680, 180, 24, "#FFFFFF"),
        ret(120, y + 30, 120, 120, 20, c as string),
        juntar(
          ...[
            ["azul", 0],
            ["laranja", 1],
          ].map(([t, k]) => {
            const m = k === v,
              x = 290 + (k as number) * 235;
            return juntar(
              ret(x, y + 55, 210, 70, 35, m ? C.aquaF : "#FFFFFF", { stroke: m ? C.aqua : "#DEDEE1", strokeWidth: m ? 4 : 2 }),
              texto(x + 105, y + 98, `${t} = ${k}${m ? "  ✓" : ""}`, { tamanho: 21, peso: m ? 700 : 500, cor: m ? C.aquaT : C.mudo, ancora: "middle" }),
            );
          }),
        ),
      );
    }),
  );
const passo2 = cena(
  { assunto: "A distância", titulo: "O erro é a distância", apoio: dia("Como no jogo de dardos: o erro é a distância até o centro.") },
  (e: { nome: string; r: number; m: number; rede: string }) => {
    const X = (v: number) => 130 + v * 600,
      y = 430,
      somaDoLaranja = e.nome === "laranja",
      certo = somaDoLaranja ? 1 : 0,
      a = X(certo),
      b = X(e.r),
      bb = a + (b - a) * limitar(e.m);
    return juntar(
      amostra(130, 150, somaDoLaranja ? C.laranja : C.azul, `${e.nome}: o certo é ${certo}`, 64),
      camada(
        "Rede",
        juntar(ret(530, 154, 200, 56, 28, "#FFFFFF", { stroke: C.borda }), texto(630, 189, e.rede, { tamanho: 19, peso: 600, cor: C.aquaT, ancora: "middle" })),
      ),
      ret(130, y - 13, 600, 26, 13, C.aquaF, { stroke: C.aqua, strokeWidth: 3 }),
      texto(90, y + 8, "0", { tamanho: 20, peso: 700, ancora: "end", mono: true }),
      texto(770, y + 8, "1", { tamanho: 20, peso: 700, mono: true }),
      camada(
        `Erro ${e.nome}`,
        juntar(
          linha(a, y + 48, +bb.toFixed(1), y + 48, "#E5484D", 6),
          linha(a, y + 34, a, y + 62, "#E5484D", 4),
          linha(+bb.toFixed(1), y + 34, +bb.toFixed(1), y + 62, "#E5484D", 4),
          texto(+limitar((a + b) / 2, 190, 670).toFixed(1), y + 106, `erro ${formatar(Math.abs(e.r - certo) * limitar(e.m))}`, {
            tamanho: 30,
            peso: 700,
            cor: "#C2282D",
            ancora: "middle",
          }),
        ),
        e.m > 0.01 ? 1 : 0,
      ),
      juntar(
        ...(
          [
            ["azul", 130, C.azul, "end", 126],
            ["laranja", 730, C.laranja, "start", 734],
          ] as [string, number, string, "end" | "start", number][]
        ).map(([n, x, c, an, tx]) =>
          camada(
            `Certo ${n}`,
            juntar(circ(x, y, 17, "#FFFFFF", { stroke: c, strokeWidth: 6 }), texto(tx, y - 32, "certo", { tamanho: 18, peso: 600, cor: C.mudo, ancora: an })),
            n === e.nome ? 1 : 0,
          ),
        ),
      ),
      camada(
        `Resposta ${e.nome}`,
        juntar(
          linha(+b.toFixed(1), y - 60, +b.toFixed(1), y, C.texto, 3),
          circ(+b.toFixed(1), y, 17, C.texto, { stroke: "#FFFFFF", strokeWidth: 3 }),
          texto(+limitar(b, 190, 670).toFixed(1), y - 72, `resposta ${formatar(e.r)}`, { tamanho: 19, peso: 600, ancora: "middle" }),
        ),
      ),
    );
  },
  [
    ["azul, resposta", "Rede nova, sem treino: para o azul, ela responde 0,50.", { nome: "azul", r: 0.5, m: 0, rede: "rede nova" }, 2],
    ["azul, erro", "O certo era 0. De 0 até 0,50: erro 0,50.", { nome: "azul", r: 0.5, m: 1, rede: "rede nova" }, 2.2, 1.1],
    [
      "laranja, resposta",
      "Laranja: o certo é 1. De 1 até 0,50, erro 0,50 também.",
      { novo: true, nome: "laranja", r: 0.5, m: 0, rede: "rede nova" },
      -0.5,
      0.4,
    ],
    ["laranja, erro", "Laranja: o certo é 1. De 1 até 0,50, erro 0,50 também.", { nome: "laranja", r: 0.5, m: 1, rede: "rede nova" }, 3.4, 1.1],
    [
      "azul, rede pronta",
      "Agora a rede pronta do tutorial 07. O azul dá 0,07: erro de só 0,07.",
      { novo: true, nome: "azul", r: 0.068, m: 1, rede: "rede pronta" },
      2.4,
      0.4,
    ],
    ["laranja, rede pronta", "E o laranja dá 0,97: faltou só 0,03.", { novo: true, nome: "laranja", r: 0.968, m: 1, rede: "rede pronta" }, 2.4, 0.4],
    [
      "resumo",
      "O **erro (loss)** é a distância entre a resposta da rede e o certo. Quanto mais perto, menor o erro.",
      { nome: "laranja", r: 0.968, m: 1, rede: "rede pronta" },
      0,
      0.4,
    ],
  ],
);
const mexe08 = ([r]: number[]) =>
  juntar(amostra(130, 100, C.azul, "azul: o certo é 0", 64), regua(370, r, 0), controle("Mexa na resposta", `erro ${formatar(r)}`, "0", "1", r));
const teste08 = () =>
  juntar(
    ret(130, 110, 80, 80, 16, C.laranja),
    regua(290, 0.8, 1, { erro: false, cor: C.laranja }),
    ret(130, 430, 80, 80, 16, C.azul),
    regua(610, 0.4, 0, { erro: false }),
  );

const passo3: PassoParado = {
  assunto: "Mexa você",
  titulo: "Mexa na resposta",
  frase: "Leve a resposta até o certo e veja o erro sumir. Aprender é fazer esse número diminuir.",
  controles: [{ rotulo: "Mexa na resposta", min: 0, max: 1, passo: 0.01, inicial: 0.2, trilho: TRILHO, leitura: formatar }],
  desenhar: mexe08,
};
const passo1: PassoParado = {
  assunto: "O gabarito",
  titulo: "Você marca o certo",
  frase: "Para aprender, a rede precisa de um gabarito. Nos Dados do laboratório, você diz qual é a resposta de cada cor.",
  apoio: dia("Como a professora corrigindo a prova: ela precisa saber a resposta certa."),
  controles: [],
  desenhar: gabarito,
};

export const telas08: Telas = { passos: [passo1, passo2, passo3], teste: teste08 };
