import { respostasComAjustes, treinarPorAjuste } from "@/lib/exemplos-tutoriais";
import { formatar } from "@/lib/rede";
import { cena, dia, type Telas } from "../cena";
import { C, camada, circ, corDoNumero, juntar, limitar, linha, linhaDoPeso, neuronio, pilula, ret, seta, sigmoide, texto, textoMeio } from "../desenho";
import { CORES, amostra, interroga } from "../pecas";
import type { ReactNode } from "react";
import { type Medida } from "@/lib/exemplos-tutoriais";
import { misturar } from "@/lib/animacao-tutorial";

// Tutorial 10 · A taxa de aprendizado (ADR-0044). Cada cena é igual aos quadros "10.x" do Figma.

const CORES10 = [
  ["azul", C.azul, 0],
  ["laranja", C.laranja, 1],
  ["outro azul", "#4169E1", 0],
  ["outro laranja", "#FFA500", 1],
].map(([nome, cor, obj]) => ({ nome: nome as string, cor: cor as string, obj: obj as number, r: respostasComAjustes(cor as string, obj as 0 | 1) }));
const X = (v: number) => 250 + v * 520;
const doisNeu = (y: number, entra: string, sai: ReactNode, peso: number, rot: string, de = "", para = "") =>
  juntar(
    linhaDoPeso(150, y, 700, y, peso, 0, false),
    circ(150, y, 46, C.aqua),
    texto(150, y + 9, entra, { tamanho: 25, peso: 700, cor: C.aquaOn, ancora: "middle", mono: true }),
    neuronio(700, y, 56, sai),
    rot ? pilula(425, y, rot, corDoNumero(peso), 20) : null,
    de ? textoMeio(150, y + 76, de, 18, C.texto, 600) : null,
    para ? textoMeio(700, y + 86, para, 18, C.aquaT, 600) : null,
  );
const passo1 = cena(
  { assunto: "Para que lado", titulo: "Contra o gradiente" },
  (e: { k: number[] }) =>
    juntar(
      juntar(
        ...(
          [
            ["azul: o certo é 0", C.azul, "1,75", 0.21875, "gradiente 0,219", "detector de azul"],
            ["laranja: o certo é 1", C.laranja, "2,28", -0.284375, "gradiente −0,284", "detector de laranja"],
          ] as [string, string, string, number, string, string][]
        ).map(([nome, cor, entra, gr, rot, det], i) => {
          const y = 190 + i * 340,
            k = e.k[i],
            q = limitar(k - 1),
            w = -0.5 * gr * q,
            t = limitar(k),
            x2 = 626 - 366 * Math.max(0.12, t);
          if (k < 0)
            return camada(
              `Espera ${i + 1}`,
              juntar(
                linha(196, y, 644, y, "#D5D5DA", 3),
                juntar(
                  ...[
                    [150, 46],
                    [700, 56],
                  ].map(([x, r]) => circ(x, y, r, C.palco, { stroke: "#C7C7CC", strokeWidth: 3, strokeDasharray: "8 8" })),
                ),
              ),
            );
          return camada(
            `Faixa ${i + 1}`,
            juntar(
              amostra(60, y - 162, cor, nome, 56),
              doisNeu(
                y,
                entra,
                texto(700, y + 9, formatar(sigmoide(w * (i ? 2.275 : 1.75))), { tamanho: 25, peso: 700, ancora: "middle", mono: true }),
                w,
                `peso ${formatar(w)}`,
                det,
                "último neurônio",
              ),
              camada(`Gradiente ${i + 1}`, seta(626, y + 56, +x2.toFixed(1), y + 56, C.aquaT, 7), t > 0.02 ? 1 : 0),
              camada(`Valor ${i + 1}`, pilula(425, y + 56, rot, C.aquaT, 20), t > 0.95 ? 1 : 0),
            ),
          );
        }),
      ),
      linha(60, 348, 800, 348, "#E5E5EA", 2),
    ),
  [
    ["azul, antes", "Azul: saiu 0,50 e o certo é 0. A resposta precisa descer.", { k: [0, -1] }, 2.4],
    ["azul, gradiente", "O **gradiente** (a culpa deste peso) é 0,219, positivo: subir o peso aumentaria o erro.", { k: [1, -1] }, 2, 1.1],
    ["azul, desce", "Então o peso desce, de 0,00 para −0,11. A resposta cai para 0,45, mais perto do 0.", { k: [2, -1] }, 2.4, 0.9],
    ["laranja, antes", "Laranja: saiu 0,50 e o certo é 1. A resposta precisa subir.", { novo: true, k: [2, 0] }, 2.2, 0.5],
    ["laranja, gradiente", "Aqui o **gradiente** é −0,284, negativo: subir o peso diminuiria o erro.", { k: [2, 1] }, 2, 1.1],
    ["laranja, sobe", "Então o peso sobe, de 0,00 para 0,14. A resposta vai para 0,58, mais perto do 1.", { k: [2, 2] }, 2.4, 0.9],
    ["resumo", "Isso é a **descida do gradiente**: o peso vai contra o gradiente. Quanto ele anda, quem decide é a taxa.", { k: [2, 2] }],
  ],
);
function palco10(ks: number[], conta: string) {
  let s: ReactNode = conta
    ? camada(
        "Ajustes",
        juntar(ret(330, 34, 200, 48, 24, "#FFFFFF", { stroke: C.borda }), texto(430, 65, conta, { tamanho: 20, peso: 700, cor: C.aquaT, ancora: "middle" })),
      )
    : null;
  s = juntar(
    s,
    camada("Régua", juntar(...[0, 0.5, 1].map((v) => texto(X(v), 660, formatar(v), { tamanho: 17, cor: C.mudo, ancora: "middle", peso: 700, mono: true })))),
  );
  CORES10.forEach((c, i) => {
    const y = 160 + i * 128,
      k = ks[i],
      q = Math.max(0, k),
      a0 = Math.floor(q),
      v = c.r[a0] + (c.r[Math.min(12, a0 + 1)] - c.r[a0]) * (q - a0);
    if (k < 0) s = juntar(s, camada(`Espera ${i + 1}`, juntar(ret(56, y - 36, 72, 72, 16, c.cor), linha(X(0), y, X(1), y, "#D5D5DA", 6)), 0.28));
    s = juntar(
      s,
      camada(
        `Cor ${i + 1}`,
        juntar(
          ret(56, y - 36, 72, 72, 16, c.cor),
          texto(92, y + 62, c.nome, { tamanho: 17, peso: 500, cor: C.mudo, ancora: "middle" }),
          linha(X(0), y, X(1), y, "#D5D5DA", 6),
          linha(X(0.5), y - 12, X(0.5), y + 12, "#C7C7CC", 3),
          circ(X(c.obj), y, 19, "#FFFFFF", { stroke: c.cor, strokeWidth: 5 }),
          texto(X(c.obj), y - 36, "certo", { tamanho: 17, peso: 600, cor: C.mudo, ancora: "middle" }),
          ret(Math.min(X(v), X(0.5)), y - 5, Math.max(1, Math.abs(X(v) - X(0.5))), 10, 0, c.cor),
          camada(
            `Resposta ${i + 1}`,
            juntar(
              circ(+X(v).toFixed(1), y, 18, C.texto),
              texto(+X(v).toFixed(1), y - 36, formatar(v), { tamanho: 24, peso: 700, ancora: "middle", mono: true }),
            ),
          ),
        ),
        k < 0 ? Math.max(0.001, 1 + k) : 1,
      ),
    );
  });
  return juntar(texto(92, 660, "resposta", { tamanho: 17, peso: 600, cor: C.mudo, ancora: "middle" }), s);
}
const passo2 = cena({ assunto: "Deu certo?", titulo: "A resposta melhora" }, (e: { k: number[]; rot: string }) => palco10(e.k, e.rot), [
  ["azul, antes", "Rede nova: para o azul, ela responde 0,50. O certo é 0.", { k: [0, -1, -1, -1], rot: "0 ajustes" }, 1.6, 0.4],
  ["azul, 1 ajuste", "Um ajuste no peso e a resposta desce para 0,45. Mais perto do 0.", { k: [1, -1, -1, -1], rot: "1 ajuste" }, 2, 0.8],
  ["laranja, antes", "Agora o laranja, em outra rede nova. O certo dele é 1.", { k: [1, 0, -1, -1], rot: "" }, 1.6, 0.4],
  ["laranja, 1 ajuste", "Um ajuste e a resposta sobe para 0,58. Mais perto do 1.", { k: [1, 1, -1, -1], rot: "1 ajuste" }, 2, 0.8],
  ["mais duas cores", "Mais duas cores. Cada uma também começa numa rede nova.", { k: [1, 1, 0, 0], rot: "" }, 1.2, 0.4],
  ["quatro cores, 1 ajuste", "Azul desce, laranja sobe. Cada uma vai para o seu lado.", { k: [1, 1, 1, 1], rot: "1 ajuste" }, 2, 0.8],
  ["5 ajustes", "E se ajustar de novo, com a mesma cor? Com 5 ajustes, mais perto ainda.", { k: [5, 5, 5, 5], rot: "5 ajustes" }, 1.8, 1.2],
  ["12 ajustes", "Depois de 12 ajustes na mesma cor, cada rede chegou bem mais perto do certo.", { k: [12, 12, 12, 12], rot: "12 ajustes" }, 0, 1.2],
]);
const TAXAS: [string, string, string, number, string][] = [
  ["Pequena", "taxa 0,10", "0,10 × 0,219 ≈ 0,02", 0.1, "−0,02"],
  ["Média", "taxa 0,50", "0,50 × 0,219 ≈ 0,11", 0.5, "−0,11"],
  ["Grande", "taxa 15", "15 × 0,219 ≈ 3,28", 15, "−3,28"],
];
const passo3 = cena(
  { assunto: "1 ajuste", titulo: "O tamanho do ajuste" },
  (e: { k: number[] }) =>
    juntar(
      pilula(430, 60, "gradiente 0,219", C.aquaT, 24),
      juntar(
        ...TAXAS.map(([nome, taxa, conta, x, peso], i) => {
          const y = 114 + i * 190,
            k = limitar(e.k[i]);
          return juntar(
            ret(24, y, 812, 160, 20, "#FFFFFF"),
            texto(48, y + 76, nome, { tamanho: 24, peso: 700 }),
            texto(48, y + 106, taxa, { tamanho: 18, peso: 500, cor: C.mudo }),
            camada(
              `Conta ${i + 1}`,
              juntar(
                texto(250, y + 58, conta, { tamanho: 22, peso: 700, mono: true }),
                texto(808, y + 58, `peso: 0,00 → ${peso}`, { tamanho: 19, peso: 600, cor: C.vermT, ancora: "end" }),
              ),
              k > 0.02 ? 1 : 0,
            ),
            linha(250, y + 78, 250, y + 126, "#C7C7CC", 3),
            k > 0.001 ? ret(250, y + 84, Math.max(1, x * 0.21875 * 170 * k), 36, i ? 5 : 1, C.aquaT) : null,
          );
        }),
      ),
    ),
  [
    ["o gradiente", "Mesmo peso, mesmo **gradiente**: 0,219. Muda só a taxa.", { k: [0, 0, 0] }, 2.4],
    ["pequena", "Taxa pequena: o ajuste é de 0,02. O peso quase não sai do lugar.", { k: [1, 0, 0] }, 2.4, 0.7],
    ["média", "Taxa média: o ajuste é de 0,11.", { k: [1, 1, 0] }, 2.4, 0.7],
    ["grande", "Taxa grande: 3,28. Em 1 ajuste, o peso dá um salto enorme.", { k: [1, 1, 1] }, 2.6, 1],
    ["resumo", "A **taxa de aprendizado** decide o tamanho do ajuste: peso novo = peso − taxa × gradiente.", { k: [1, 1, 1] }],
  ],
);
const LARANJAS = CORES.slice(0, 6),
  AZUIS = CORES.slice(6);
/** Os três treinos do 10.4, calculados só quando a cena aparece. */
let guardados: Medida[][] | undefined;
const treinos = () => (guardados ??= TAXAS.map((t) => treinarPorAjuste(t[3])));
function noAjuste(i: number, k: number): Medida {
  const a = Math.floor(k),
    b = Math.min(600, a + 1);
  return misturar(treinos()[i][a], treinos()[i][b], k - a);
}
const pilha = (id: string, cx: number, y: number, cs3: string[], pino: number) =>
  camada(
    id,
    juntar(
      linha(+cx.toFixed(1), pino, +cx.toFixed(1), y + (pino > y ? 35 : 0), C.texto, 3),
      juntar(...cs3.map((c, i) => ret(+(cx - 27 + (i % 3) * 19).toFixed(1), y + Math.floor(i / 3) * 19, 16, 16, 4, c))),
    ),
  );
const passo4 = cena(
  { assunto: "O treino inteiro", titulo: "Depois de 600 ajustes", apoio: dia("Como o chuveiro: girar pouco demora, girar demais passa do ponto.") },
  (e: { k: number[]; on: number }) => {
    const X = (v: number) => 236 + 354 * v;
    return juntar(
      camada(
        "Treino",
        juntar(
          ret(170, 34, 520, 52, 26, "#FFFFFF", { stroke: C.borda }),
          texto(430, 67, "12 cores × 50 passadas = 600 ajustes", { tamanho: 21, peso: 700, cor: C.aquaT, ancora: "middle" }),
        ),
      ),
      juntar(
        ...TAXAS.map(([nome, taxa], i) => {
          const y0 = 114 + i * 184,
            y = y0 + 80,
            k = e.k[i],
            r = noAjuste(i, k);
          return juntar(
            ret(24, y0, 812, 160, 20, "#FFFFFF", { stroke: e.on === i ? C.aqua : "#FFFFFF", strokeWidth: 4 }),
            texto(48, y - 16, nome, { tamanho: 24, peso: 700 }),
            texto(48, y + 12, taxa, { tamanho: 17, peso: 500, cor: C.mudo }),
            texto(48, y + 46, `${Math.round(k)} ${Math.round(k) === 1 ? "ajuste" : "ajustes"}`, { tamanho: 18, peso: 700, cor: C.aquaT }),
            linha(X(0), y, X(1), y, "#D5D5DA", 6),
            linha(X(0.5), y - 11, X(0.5), y + 11, "#C7C7CC", 3),
            textoMeio(X(0), y + 38, "certo", 17),
            textoMeio(X(1), y - 26, "certo", 17),
            pilha(`Azuis ${i + 1}`, X(r.azuis), y - 60, AZUIS, y),
            pilha(`Laranjas ${i + 1}`, X(r.laranjas), y + 25, LARANJAS, y),
            circ(X(0), y, 14, "#FFFFFF", { stroke: C.azul, strokeWidth: 5 }),
            circ(X(1), y, 14, "#FFFFFF", { stroke: C.laranja, strokeWidth: 5 }),
            camada(
              `Erro ${i + 1}`,
              juntar(
                texto(656, y - 22, `erro ${formatar(r.erro)}`, { tamanho: 22, peso: 700, cor: "#C2282D" }),
                ret(656, y - 8, 156, 18, 6, "#EFEFF1"),
                ret(656, y - 8, (156 * r.erro) / 0.5, 18, 5, "#E5484D"),
                texto(656, y + 38, "começou em 0,50", { tamanho: 17, cor: C.mudo }),
              ),
            ),
          );
        }),
      ),
      texto(48, 682, "resposta média", { tamanho: 17, peso: 600, cor: C.mudo }),
      juntar(...[0, 0.5, 1].map((v) => texto(X(v), 682, formatar(v), { tamanho: 17, peso: 700, cor: C.mudo, ancora: "middle", mono: true }))),
      texto(656, 682, "erro médio", { tamanho: 17, peso: 600, cor: C.mudo }),
    );
  },
  [
    [
      "antes",
      "Agora o treino inteiro, com 12 cores. São três redes iguais, cada uma com uma taxa. Todas começam respondendo 0,50.",
      { k: [0, 0, 0], on: -1 },
      3,
    ],
    ["pequena, 300", "Taxa pequena: vai para o lado certo, mas devagar.", { k: [300, 0, 0], on: 0 }, 2, 1.4],
    ["pequena, 600", "Depois de 600 ajustes, o erro médio ainda é 0,13.", { k: [600, 0, 0], on: 0 }, 2.4, 1.4],
    ["média, 120", "Taxa média: com só 120 ajustes, já chegou no mesmo 0,13.", { k: [600, 120, 0], on: 1 }, 2.4, 1.4],
    ["média, 600", "E com 600, o erro médio é só 0,03.", { k: [600, 600, 0], on: 1 }, 2.2, 1.2],
    ["grande, 3", "Taxa grande: em 3 ajustes, tudo salta. Os laranjas acertam, mas os azuis vão para o lado errado.", { k: [600, 600, 3], on: 2 }, 3, 1],
    [
      "grande, 4",
      "No 4º ajuste, o salto é tão grande que a soma dos dois neurônios do meio fica negativa em todas as cores. A **ReLU** passa 0.",
      { k: [600, 600, 4], on: 2 },
      3,
      0.8,
    ],
    [
      "grande, 600",
      "Entrou 0, gradiente 0: nenhum peso muda mais. A rede travou em 0,50, e o erro ficou igual ao do começo.",
      { k: [600, 600, 600], on: 2 },
      3,
      0.8,
    ],
    [
      "resumo",
      "A **taxa de aprendizado** pequena demora. Grande demais pode travar: em 20 treinos, 4 travaram em 0,50, como este.",
      { k: [600, 600, 600], on: -1 },
    ],
  ],
);
const teste10 = () =>
  juntar(
    pilula(270, 180, "gradiente −0,20", C.aquaT, 24),
    pilula(590, 180, "taxa 0,50", C.aquaT, 24),
    doisNeu(410, "", "", 1, "peso 1,00"),
    interroga(425, 510, 56),
  );

export const telas10: Telas = { passos: [passo1, passo2, passo3, passo4], teste: teste10 };
