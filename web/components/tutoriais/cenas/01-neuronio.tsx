import { cena, type Telas } from "../cena";
import { C, camada, circ, juntar, limitar, mover, pilula, texto, textoMeio } from "../desenho";
import { artificial, etapa, interroga, quadratica, sinal, sinalC } from "../pecas";
import { NeuronioDoCerebro } from "../pecas";

// Tutorial 01 · O neurônio (ADR-0044). Cada cena é igual aos quadros "01.x" do Figma.

/** O neurônio do cérebro, com o corpo celular em (cx, cy). */
const cel = (cx: number, cy: number, k: number) => mover(cx, cy, <NeuronioDoCerebro />, k);
const tresEtapas = (y: number, xs: number[], ts: string[], ss: string[], on: number[], c: string) =>
  juntar(
    ...xs.map((x, i) =>
      camada(
        `Etapa ${i + 1}`,
        on[i] > 0.5
          ? etapa(x, y, String(i + 1), ts[i], ss[i], c)
          : juntar(
              circ(x, y - 6, 17, "#FFFFFF", { stroke: "#C7C7CC", strokeWidth: 2 }),
              texto(x, y + 1, String(i + 1), { tamanho: 17, peso: 700, cor: C.mudo, ancora: "middle" }),
              textoMeio(x, y + 40, ts[i], 22, C.mudo, 600),
              textoMeio(x, y + 68, ss[i], 17),
            ),
      ),
    ),
  );
const DENDRITOS = [
  [
    [-150, -100],
    [-90, -60],
    [-38, -24],
  ],
  [
    [-180, 0],
    [-110, 4],
    [-50, 0],
  ],
  [
    [-150, 100],
    [-90, 60],
    [-38, 24],
  ],
];
const AMARELO = "#FFD54A",
  VINHO = "#A3435C";
const passo1 = cena(
  { assunto: "No cérebro", titulo: "Recebe, junta e passa" },
  (e: { d: number[]; o: number[]; luz: number; sai: number; os: number; ot: number; total: string; on: number[] }) => {
    const cx = 330,
      cy = 320,
      k = 1.2;
    return juntar(
      cel(cx, cy, k),
      camada("Brilho", circ(cx, cy, 56, AMARELO), e.luz),
      juntar(
        ...DENDRITOS.map((p, i) => {
          const [x, y] = quadratica(p, limitar(e.d[i]));
          return sinalC(`Sinal ${i + 1}`, cx + x * k, cy + y * k, e.o[i]);
        }),
      ),
      sinalC(`Sinal que sai`, cx + (50 + 285 * limitar(e.sai)) * k, cy, e.os, 18),
      camada("Total", pilula(cx, cy - 120, e.total || "forte", e.total === "fraco" ? C.mudo : VINHO, 22), e.ot),
      tresEtapas(600, [150, 330, 690], ["recebe", "junta", "passa adiante"], ["vários sinais", "tudo num só", "um sinal"], e.on, VINHO),
    );
  },
  [
    [
      "três sinais",
      "Três sinais chegam a um neurônio do seu cérebro.",
      { d: [0, 0, 0], o: [1, 1, 1], luz: 0, sai: 0, os: 0, ot: 0, total: "forte", on: [1, 0, 0] },
      1.6,
    ],
    ["recebe", "Ele recebe os três.", { d: [1, 1, 1], o: [1, 1, 1], luz: 0, sai: 0, os: 0, ot: 0, total: "forte", on: [1, 0, 0] }, 1, 1.1],
    ["junta", "E junta tudo num só. O total é forte.", { d: [1, 1, 1], o: [0, 0, 0], luz: 0.75, sai: 0, os: 0, ot: 1, total: "forte", on: [0, 1, 0] }, 1.8],
    [
      "passa adiante",
      "Total forte: ele passa um sinal adiante.",
      { d: [0, 0, 0], o: [0, 0, 0], luz: 0.3, sai: 1, os: 1, ot: 1, total: "forte", on: [0, 0, 1] },
      1.8,
      1.2,
    ],
    ["só um sinal", "E se chegar só um sinal?", { novo: true, d: [0, 0, 0], o: [0, 1, 0], luz: 0, sai: 1, os: 0, ot: 0, total: "forte", on: [1, 0, 0] }, 1.6],
    [
      "total fraco",
      "O total fica fraco, e ele não passa nada adiante.",
      { d: [1, 1, 1], o: [0, 0, 0], luz: 0.2, sai: 0, os: 0, ot: 1, total: "fraco", on: [0, 1, 0] },
      2.4,
      1.1,
    ],
    [
      "resumo",
      "Um neurônio do seu cérebro recebe vários sinais e junta tudo. Se o total for forte, ele passa um sinal adiante.",
      { novo: true, d: [0, 0, 0], o: [1, 1, 1], luz: 0.3, sai: 0.8, os: 1, ot: 1, total: "forte", on: [1, 1, 1] },
    ],
  ],
);
const passo2 = cena(
  {
    assunto: "Na IA",
    titulo: "A IA copiou a ideia",
    apoio: { tipo: "quebra", titulo: "Onde a comparação quebra", texto: "O neurônio da IA não é vivo. Ele é só uma conta." },
  },
  (e: { b: number; p: number; o: number; luz: number; sai: number; os: number; on: number[] }) => {
    const y = 320;
    return juntar(
      camada("Cérebro", cel(430, y, 1.05), e.b),
      camada("Neurônio artificial", artificial(y), 1 - e.b),
      camada("Aceso", circ(430, y, 58, C.aqua), e.luz),
      juntar(...[-130, 0, 130].map((d, i) => sinal(`Número ${i + 1}`, 190 + 240 * limitar(e.p), y + d * (1 - limitar(e.p)), e.o))),
      sinal("Número que sai", 430 + 260 * limitar(e.sai), y, e.os, C.aquaT, 18),
      tresEtapas(
        600,
        [190, 430, 690],
        ["recebe", "junta", "passa adiante"],
        e.b > 0.5 ? ["vários sinais", "tudo num só", "um sinal"] : ["números", "numa conta", "um número"],
        e.on,
        e.b > 0.5 ? VINHO : C.aquaT,
      ),
    );
  },
  [
    ["o do cérebro", "Este é o neurônio do cérebro: recebe, junta e passa adiante.", { b: 1, p: 0, o: 0, luz: 0, sai: 0, os: 0, on: [1, 1, 1] }, 2],
    ["o da IA", "A IA copiou a ideia: bolinhas e linhas no lugar da célula.", { b: 0, p: 0, o: 0, luz: 0, sai: 0, os: 0, on: [0, 0, 0] }, 1.6, 1],
    ["recebe", "Ele recebe números...", { b: 0, p: 0, o: 1, luz: 0, sai: 0, os: 0, on: [1, 0, 0] }, 1, 0.5],
    ["junta", "...junta tudo numa conta...", { b: 0, p: 1, o: 0.6, luz: 1, sai: 0, os: 0, on: [0, 1, 0] }, 1.2, 1.1],
    ["passa adiante", "...e passa um número adiante.", { b: 0, p: 1, o: 0, luz: 0.3, sai: 1, os: 1, on: [0, 0, 1] }, 1.6, 1.1],
    [
      "resumo",
      "O **neurônio artificial** faz as mesmas três etapas, só que com números.",
      { novo: true, b: 0, p: 0, o: 1, luz: 0.3, sai: 1, os: 1, on: [1, 1, 1] },
    ],
  ],
);
const teste01 = () => mover(110, 0, artificial(386, interroga(430, 386), false));

export const telas01: Telas = { passos: [passo1, passo2], teste: teste01 };
