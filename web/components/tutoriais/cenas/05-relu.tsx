import { formatar } from "@/lib/rede";
import { cena, dia, TRILHO, type PassoParado, type Telas } from "../cena";
import { C, bola, camada, circ, controle, juntar, limitar, linha, neuronio, pilula, ret, texto, textoMeio, traco } from "../desenho";
import { amostra, interroga } from "../pecas";

// Tutorial 05 · A ReLU (ADR-0044). Cada cena é igual aos quadros "05.x" do Figma.

const relu = (
  pts: {
    z: number;
    cor: string;
    nome: string;
  }[],
  y0 = 0,
) => {
  const X = (z: number) => 430 + z * 110,
    Y = (v: number) => 500 + y0 - v * 110;
  return juntar(
    linha(80, Y(0), 780, Y(0), "#C7C7CC", 2),
    linha(430, Y(3.3), 430, Y(0), "#C7C7CC", 2),
    juntar(
      ...[-3, -2, -1, 0, 1, 2, 3].map((v) => texto(X(v), Y(0) + 34, String(v).replace("-", "−"), { tamanho: 17, cor: C.mudo, ancora: "middle", mono: true })),
    ),
    traco(`M${X(-3)} ${Y(0)} L${X(0)} ${Y(0)} L${X(3)} ${Y(3)}`, C.aqua, 7),
    texto(416, Y(3.1), "o que passa ↑", { tamanho: 17, cor: C.mudo, ancora: "end" }),
    texto(780, Y(0) + 66, "soma (z) →", { tamanho: 17, cor: C.mudo, ancora: "end" }),
    juntar(
      ...pts.map((p) => {
        const v = Math.max(0, p.z);
        return juntar(
          v > 0
            ? juntar(
                linha(X(p.z), Y(0), X(p.z), Y(v), C.aquaT, 3, { strokeDasharray: "7 7" }),
                linha(X(p.z), Y(v), 430, Y(v), C.aquaT, 3, { strokeDasharray: "7 7" }),
              )
            : null,
          circ(X(p.z), Y(v), 17, p.cor, { stroke: "#FFFFFF", strokeWidth: 4 }),
          pilula(v > 0 ? X(p.z) - 105 : X(p.z), Y(v) - 48, `${formatar(p.z)} → ${v ? formatar(v) : "0"}`, C.texto, 20),
        );
      }),
    ),
  );
};
type PontoDaRelu = {
  z: number;
  cor: string;
  nome: string;
  dy?: number;
};
const cenaRelu = (ps: PontoDaRelu[]) => (e: { k: number[] }) => {
  const X = (z: number) => 430 + z * 110,
    Y = (v: number) => 560 - v * 110;
  return juntar(
    juntar(...ps.map((p, i) => camada(`Cor ${i + 1}`, amostra([60, 270, 540][i], 34, p.cor, p.nome, 48), 1 + Math.min(0, e.k[i])))),
    relu([], 60),
    juntar(
      ...ps.map((p, i) => {
        const z = p.z * limitar(e.k[i]),
          v = Math.max(0, z),
          fim = e.k[i] > 0.98;
        const px = v > 0 ? X(z) - 112 : X(z),
          py = v > 0 ? Y(v) - 34 : Y(0) - (p.dy ?? 48);
        return camada(
          `Soma ${i + 1}`,
          juntar(
            v > 0 ? linha(X(z), Y(0), X(z), Y(v), C.aquaT, 3, { strokeDasharray: "7 7" }) : p.dy ? linha(X(z), Y(0) - 18, X(z), py + 18, C.cinza, 2) : null,
            circ(+X(z).toFixed(1), +Y(v).toFixed(1), 17, p.cor, { stroke: "#FFFFFF", strokeWidth: 4 }),
            e.k[i] < 0.05
              ? null
              : pilula(+px.toFixed(1), +py.toFixed(1), fim ? `${formatar(p.z)} → ${p.z > 0 ? formatar(p.z) : "0"}` : formatar(z), C.texto, 20),
          ),
          e.k[i] <= 0 ? 1 + 4 * e.k[i] : 1,
        );
      }),
    ),
    (() => {
      const on = ps.some((p, i) => p.z > 0 && e.k[i] > 0.98);
      return camada(
        "Neurônio",
        juntar(
          neuronio(150, 330, 44),
          camada("Aceso", circ(150, 330, 28, C.aqua), on ? 1 : 0),
          textoMeio(150, 402, on ? "aceso" : "apagado", 17, C.aquaT, 600),
        ),
      );
    })(),
  );
};
const passo1 = cena(
  { assunto: "A regra", titulo: "Positivo passa igual" },
  cenaRelu([
    { z: 2.275, cor: C.laranja, nome: "laranja" },
    { z: 0.8, cor: "#FF66B3", nome: "rosa" },
    { z: 1.35, cor: "#FFB380", nome: "laranja claro" },
  ]),
  [
    ["antes", "Depois da soma vem uma regra. Embaixo fica a soma; a altura da linha é o que passa.", { k: [0, -1, -1] }, 2.6],
    ["laranja", "O laranja somou 2,28. É positivo: passa 2,28.", { k: [1, -1, -1] }, 2.2, 1.3],
    ["rosa", "O rosa somou 0,80. Passa 0,80.", { k: [1, 1, -1] }, 2, 1.1],
    ["laranja claro", "O laranja claro somou 1,35. Passa 1,35.", { k: [1, 1, 1] }, 2, 1.1],
    ["resumo", "Depois da soma vem uma regra: a **ReLU**. Se a soma é positiva, ela passa igual e o neurônio acende.", { k: [1, 1, 1] }],
  ],
);
const passo2 = cena(
  { assunto: "A regra", titulo: "Negativo vira 0", apoio: dia("Como a catraca do ônibus: num sentido ela deixa passar, no outro ela trava.") },
  cenaRelu([
    { z: -1.75, cor: C.azul, nome: "azul" },
    { z: -1.055, cor: "#4169E1", nome: "outro azul", dy: 108 },
    { z: -0.375, cor: "#87CEEB", nome: "azul claro", dy: 168 },
  ]),
  [
    ["antes", "Mesma regra, agora com somas negativas.", { k: [0, -1, -1] }, 1.4],
    ["azul", "O azul somou −1,75. Passa 0.", { k: [1, -1, -1] }, 2, 1.3],
    ["outro azul", "Outro azul somou −1,06. Também passa 0.", { k: [1, 1, -1] }, 2, 1.1],
    ["azul claro", "Este ficou quase no zero: −0,38. Passa 0 do mesmo jeito.", { k: [1, 1, 1] }, 2.4, 1.1],
    ["resumo", "Se a soma é negativa, passa 0. O neurônio fica apagado.", { k: [1, 1, 1] }],
  ],
);
const mexe05 = ([z]: number[]) =>
  juntar(relu([{ z, cor: C.aquaT, nome: "" }], 0), controle("Mexa na soma", `${formatar(z)} → ${formatar(Math.max(0, z))}`, "−3", "3", (z + 3) / 6));
const teste05 = () =>
  juntar(
    ...(
      [
        ["#8000FF", -1, 220],
        ["#FFFF00", 2.5, 540],
      ] as [string, number, number][]
    ).map(([c, z, y]) =>
      juntar(
        ret(90, y - 40, 80, 80, 16, c),
        linha(170, y, 700, y, C.cinza, 4),
        bola(300, y, z, { r: 48 }),
        neuronio(500, y, 66, texto(500, y + 8, "ReLU", { tamanho: 22, peso: 700, cor: C.aquaT, ancora: "middle" })),
        circ(720, y, 48, "#FFFFFF", { stroke: C.cinza, strokeWidth: 3, strokeDasharray: "8 7" }),
        interroga(720, y),
      ),
    ),
  );

const passo3: PassoParado = {
  assunto: "Mexa você",
  titulo: "Mexa na soma",
  frase: "Passe pelo zero bem devagar e ache a hora em que o neurônio acende.",
  controles: [{ rotulo: "Mexa na soma", min: -3, max: 3, passo: 0.05, inicial: 1.2, trilho: TRILHO, leitura: formatar }],
  desenhar: mexe05,
};

export const telas05: Telas = { passos: [passo1, passo2, passo3], teste: teste05 };
