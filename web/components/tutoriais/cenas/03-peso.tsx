import { formatar } from "@/lib/rede";
import { cena, dia, TRILHO, type PassoParado, type Telas } from "../cena";
import { C, bola, camada, circ, controle, juntar, limitar, linha, linhaDoPeso, textoMeio } from "../desenho";
import { amostra, detector, interroga } from "../pecas";

// Tutorial 03 · O peso (ADR-0044). Cada cena é igual aos quadros "03.x" do Figma.

const umaLinha = (y: number, x: number, w: number) =>
  juntar(
    linhaDoPeso(190, y, 670, y, w),
    bola(190, y, x, { neutra: true, r: 56 }),
    bola(670, y, x * w, { r: 56 }),
    textoMeio(190, y + 90, "entra"),
    textoMeio(670, y + 90, "chega"),
  );
const viagem = (i: number, y: number, x: number, w: number, k: number) => {
  const t = limitar(k),
    X = 190 + 480 * t,
    passou = t > 0.5;
  const v = passou ? x * w : x;
  return camada(
    `Linha ${i + 1}`,
    juntar(
      linhaDoPeso(190, y, 670, y, w),
      bola(190, y, x, { neutra: true, r: 50 }),
      camada(`Lugar ${i + 1}`, circ(670, y, 50, "#FFFFFF", { stroke: C.cinza, strokeWidth: 3, strokeDasharray: "8 7" }), t > 0.98 ? 0 : 1),
      camada(`Número ${i + 1}`, bola(+X.toFixed(1), y, v, { neutra: !passou, r: 50 }), 1),
    ),
    1 + Math.min(0, k),
  );
};
const vaga = (i: number, y: number) =>
  camada(
    `Vaga ${i + 1}`,
    juntar(
      linha(240, y, 620, y, "#E5E5EA", 3),
      juntar(...[190, 670].map((x) => circ(x, y, 50, "none", { stroke: "#C7C7CC", strokeWidth: 3, strokeDasharray: "8 7" }))),
    ),
  );
const tresLinhas = (ex: [number, number][]) => (e: { k: number[] }) =>
  juntar(
    textoMeio(190, 76, "entra", 20),
    textoMeio(670, 76, "chega", 20),
    juntar(...ex.map(([x, w], i) => juntar(e.k[i] < 0 ? vaga(i, 170 + i * 200) : null, viagem(i, 170 + i * 200, x, w, e.k[i])))),
  );
const passo1 = cena(
  { assunto: "O número da linha", titulo: "O peso multiplica", apoio: dia("Como o volume do som: a mesma música sai mais alta ou mais baixa.") },
  tresLinhas([
    [1, 2],
    [1, 0.5],
    [0.5, 2],
  ]),
  [
    ["peso 2,00", "Entra 1,00. O peso desta linha é 2,00.", { k: [0, -1, -1] }, 1.6],
    ["chega 2,00", "1,00 × 2,00 = 2,00. O número dobrou.", { k: [1, -1, -1] }, 2, 1.3],
    ["peso 0,50", "Outro peso: 0,50. A linha é mais fina.", { k: [1, 0, -1] }, 1.4],
    ["chega 0,50", "1,00 × 0,50 = 0,50. Caiu pela metade.", { k: [1, 1, -1] }, 2, 1.3],
    ["entra 0,50", "Agora muda o que entra: 0,50, com peso 2,00.", { k: [1, 1, 0] }, 1.4],
    ["chega 1,00", "0,50 × 2,00 = 1,00.", { k: [1, 1, 1] }, 1.8, 1.3],
    ["resumo", "Cada linha tem um número: o **peso**. O que passa por ela é multiplicado por ele.", { k: [1, 1, 1] }],
  ],
);
const passo2 = cena(
  {
    assunto: "O número da linha",
    titulo: "Peso negativo é contra",
    apoio: { tipo: "quebra", titulo: "Onde o “volume” quebra", texto: "Volume não fica negativo. O peso fica, e troca o sinal do número." },
  },
  tresLinhas([
    [1, 2],
    [1, -2],
    [0.5, -2],
  ]),
  [
    ["positivo", "Peso positivo: a linha é verde.", { k: [0, -1, -1] }, 1.2],
    ["chega 2,00", "O número chega positivo e empurra a conta para cima.", { k: [1, -1, -1] }, 1.8, 1.3],
    ["negativo", "Peso negativo: a linha é vermelha.", { k: [1, 0, -1] }, 1.4],
    ["chega −2,00", "1,00 × −2,00 = −2,00. O sinal trocou: ele puxa a conta para baixo.", { k: [1, 1, -1] }, 2.6, 1.3],
    ["entra 0,50", "Entrou menos? Puxa menos: 0,50 × −2,00 = −1,00.", { k: [1, 1, 0] }, -0.6, 0.5],
    ["chega −1,00", "Entrou menos? Puxa menos: 0,50 × −2,00 = −1,00.", { k: [1, 1, 1] }, 3.2, 1.3],
    ["resumo", "Linha verde: peso positivo, empurra para cima. Linha vermelha: peso negativo, puxa para baixo.", { k: [1, 1, 1] }],
  ],
);
const mexe03 = ([w]: number[]) => juntar(umaLinha(300, 1, w), controle("Mexa no peso", `1,00 × ${formatar(w)} = ${formatar(w)}`, "−2", "2", (w + 2) / 4));
const teste03 = () => juntar(amostra(60, 40, C.azul, "azul"), detector([0, 0.5, 1], [2, 0.5, -2], interroga(660, 386), { nome: "neurônio" }));

const passo3: PassoParado = {
  assunto: "Mexa você",
  titulo: "Mexa no peso",
  frase: "Arraste e veja a linha engrossar, afinar e mudar de cor. Com peso 0, a entrada é ignorada.",
  controles: [{ rotulo: "Mexa no peso", min: -2, max: 2, passo: 0.05, inicial: 0.5, trilho: TRILHO, leitura: formatar }],
  desenhar: mexe03,
};

export const telas03: Telas = { passos: [passo1, passo2, passo3], teste: teste03 };
