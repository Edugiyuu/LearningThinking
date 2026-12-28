import { Fragment, createElement, type ReactNode, type SVGProps } from "react";
import { formatar } from "@/lib/rede";

// As peças de desenho dos tutoriais (ADR-0044): funções que devolvem pedaços de SVG no palco de
// 860 × 772, com as mesmas posições e tamanhos dos quadros do Figma. As cenas de cenas/ são feitas
// só com elas: uma cena recebe um estado e devolve o desenho daquele instante.

export const PALCO = { largura: 860, altura: 772 };

export const C = {
  texto: "#1D1D1F",
  mudo: "#6E6E73",
  aqua: "#5ED3DB",
  aquaT: "#0E7C86",
  aquaF: "#E8FAFB",
  aquaOn: "#06363A",
  verde: "#16A34A",
  verdeT: "#15803D",
  verm: "#DC2626",
  vermT: "#B91C1C",
  cinza: "#8E8E93",
  palco: "#F5F5F7",
  borda: "#E5E5EA",
  laranja: "#FF8C00",
  azul: "#0080FF",
};

/** As três luzes de uma cor, com o tom de cada uma. */
export const LUZES = [
  ["vermelho", "#E5484D"],
  ["verde", "#2E9E5B"],
  ["azul", "#378ADD"],
];

export const limitar = (v: number, min = 0, max = 1) => Math.max(min, Math.min(max, v));
/** [255, 140, 0] vira "#FF8C00". */
export const hexDe = (v: number[]) =>
  "#" +
  v
    .map((x) =>
      Math.round(limitar(x, 0, 255))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")
    .toUpperCase();
export const sigmoide = (x: number) => 1 / (1 + Math.exp(-x));

/** Junta vários desenhos num só, na ordem (o último fica por cima). */
export const juntar = (...partes: ReactNode[]): ReactNode => createElement(Fragment, null, ...partes);

/** Uma camada com nome (o mesmo do Figma) e opacidade. */
export const camada = (nome: string, desenho: ReactNode, opacidade = 1) => (
  <g data-camada={nome} opacity={opacidade < 1 ? limitar(opacidade) : undefined}>
    {desenho}
  </g>
);

export const mover = (x: number, y: number, desenho: ReactNode, escala = 1) => (
  <g transform={`translate(${x} ${y})${escala === 1 ? "" : ` scale(${escala})`}`}>{desenho}</g>
);

type OpcoesDoTexto = { tamanho?: number; peso?: number; cor?: string; ancora?: "start" | "middle" | "end"; mono?: boolean };

/** Texto na linha de base (x, y). A fonte mono só serve para números e contas em negrito. */
export function texto(x: number, y: number, t: string, { tamanho = 17, peso = 400, cor = C.texto, ancora = "start", mono = false }: OpcoesDoTexto = {}) {
  const w = mono && peso === 600 ? 700 : peso;
  const usaMono = mono && w >= 700 && !/[→?a-zà-ú]/i.test(t);
  return (
    <text
      x={x}
      y={y}
      fontFamily={usaMono ? "var(--font-geist-mono), monospace" : "var(--font-inter), sans-serif"}
      fontSize={tamanho}
      fontWeight={w}
      fill={cor}
      textAnchor={ancora}
      letterSpacing={tamanho >= 32 ? -0.02 * tamanho : undefined}
    >
      {t}
    </text>
  );
}

/** Texto centrado em x. */
export const textoMeio = (x: number, y: number, t: string, tamanho = 17, cor: string = C.mudo, peso = 500) =>
  texto(x, y, t, { tamanho, cor, peso, ancora: "middle" });

export const ret = (x: number, y: number, w: number, h: number, raio: number, cor: string, extra?: SVGProps<SVGRectElement>) => (
  <rect x={x} y={y} width={w} height={h} rx={raio} fill={cor} {...extra} />
);
export const circ = (x: number, y: number, raio: number, cor: string, extra?: SVGProps<SVGCircleElement>) => (
  <circle cx={x} cy={y} r={raio} fill={cor} {...extra} />
);
export const linha = (x1: number, y1: number, x2: number, y2: number, cor: string, espessura = 2, extra?: SVGProps<SVGLineElement>) => (
  <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={cor} strokeWidth={espessura} strokeLinecap="round" {...extra} />
);
export const traco = (d: string, cor: string, espessura = 2, extra?: SVGProps<SVGPathElement>) => (
  <path d={d} fill="none" stroke={cor} strokeWidth={espessura} strokeLinecap="round" strokeLinejoin="round" {...extra} />
);
export const forma = (d: string, cor: string) => <path d={d} fill={cor} />;

export function seta(x1: number, y1: number, x2: number, y2: number, cor: string, espessura = 4) {
  const angulo = Math.atan2(y2 - y1, x2 - x1);
  const ponta = espessura * 3.4;
  const lado = (d: number) => `${x2 - ponta * Math.cos(angulo + d)} ${y2 - ponta * Math.sin(angulo + d)}`;
  return juntar(
    linha(x1, y1, x2 - ponta * 0.7 * Math.cos(angulo), y2 - ponta * 0.7 * Math.sin(angulo), cor, espessura),
    forma(`M${x2} ${y2} L${lado(0.5)} L${lado(-0.5)} Z`, cor),
  );
}

const corDoSinal = (n: number) => (Math.abs(n) < 0.005 ? C.cinza : n > 0 ? C.verde : C.verm);
/** Cor do texto de um número: verde se positivo, vermelho se negativo, cinza se 0. */
export const corDoNumero = (n: number) => (Math.abs(n) < 0.005 ? C.mudo : n > 0 ? C.verdeT : C.vermT);

/** Bolinha com o número: neutra (o que entra) ou na cor do sinal (o que chega). */
export function bola(x: number, y: number, v: number, { r = 38, neutra = false, anel = C.cinza } = {}) {
  const t = formatar(v);
  return juntar(
    circ(x, y, r, neutra ? "#FFFFFF" : corDoSinal(v), neutra ? { stroke: anel, strokeWidth: 4 } : undefined),
    texto(x, y + r * 0.2, t, {
      tamanho: Math.round(r * (t.startsWith("−") ? 0.48 : 0.56)),
      peso: 700,
      cor: neutra ? C.texto : "#FFFFFF",
      ancora: "middle",
      mono: true,
    }),
  );
}

export function pilula(x: number, y: number, t: string, cor = C.texto, tamanho = 20) {
  const w = t.length * tamanho * 0.62 + 28;
  return juntar(
    ret(x - w / 2, y - tamanho * 0.95, w, tamanho * 1.9, tamanho * 0.95, "#FFFFFF", { stroke: C.borda }),
    texto(x, y + tamanho * 0.35, t, { tamanho, peso: 700, cor, ancora: "middle", mono: true }),
  );
}

/** A linha de um peso: verde ou vermelha, mais grossa quando o peso é maior. */
export const linhaDoPeso = (x1: number, y1: number, x2: number, y2: number, w: number, em = 0.5, rotulo = true) =>
  juntar(
    linha(x1, y1, x2, y2, corDoSinal(w), 3 + Math.abs(w) * 3.5),
    rotulo && pilula(x1 + (x2 - x1) * em, y1 + (y2 - y1) * em, `× ${formatar(w)}`, corDoNumero(w), 18),
  );

export const neuronio = (x: number, y: number, r = 60, dentro: ReactNode = null, borda = 6) =>
  juntar(circ(x, y, r, "#FFFFFF", { stroke: C.aqua, strokeWidth: borda }), dentro);

type Celula = [x: number, y: number, w: number, h: number, cor: string];
const pixels = (x: number, y: number, u: number, celulas: Celula[]) => (
  <g>
    {celulas.map(([a, b, w, h, cor], i) => (
      <rect key={i} x={x + a * u} y={y + b * u} width={w * u} height={h * u} fill={cor} />
    ))}
  </g>
);

/** A Aqua desenhada dentro do palco (o mesmo corpo de components/mascote.tsx). */
export function aqua(x: number, y: number, u: number, contente = false) {
  const bochechas: Celula[] = contente
    ? [
        [2, 3, 1, 1, "#F4A3B5"],
        [7, 3, 1, 1, "#F4A3B5"],
      ]
    : [];
  return pixels(x, y, u, [
    [1, 0, 8, 5, C.aqua],
    [3, 1, 1, 2, C.aquaOn],
    [6, 1, 1, 2, C.aquaOn],
    ...bochechas,
    [0, 2, 1, 1, C.aquaT],
    [9, 2, 1, 1, C.aquaT],
    [2, 5, 1, 1, C.aqua],
    [7, 5, 1, 1, C.aqua],
  ]);
}

/** O fim do teste: a Aqua contente com a lâmpada acesa (posições do quadro "teste, acertou"). */
export function aquaComLampada() {
  const amarelo = "#FFD54A";
  const raio = "#F59E0B";
  return juntar(
    circ(430, 258, 132, amarelo, { fillOpacity: 0.18 }),
    pixels(280, 90, 3, [
      [38, 24, 24, 8, amarelo],
      [30, 32, 40, 24, amarelo],
      [38, 56, 24, 8, amarelo],
      [38, 32, 8, 8, "#FFF3C4"],
      [38, 64, 24, 8, C.cinza],
      [46, 72, 8, 8, C.mudo],
      [14, 40, 8, 8, raio],
      [78, 40, 8, 8, raio],
      [46, 8, 8, 8, raio],
      [22, 16, 8, 8, raio],
      [70, 16, 8, 8, raio],
    ]),
    aqua(310, 378, 24, true),
  );
}

/** O trilho do controle, no pé do palco. Quem recebe o arrasto é um input por cima (PalcoDoPasso). */
export const controle = (titulo: string, saida: string, min: string, max: string, fracao: number) =>
  juntar(
    ret(32, 634, 796, 105, 16, "#FFFFFF", { stroke: "#EFEFF1" }),
    texto(64, 668, titulo, { tamanho: 15, peso: 600 }),
    texto(796, 668, saida, { tamanho: 17, peso: 600, ancora: "end", mono: true }),
    ret(64, 690, 732, 8, 4, C.borda),
    ret(64, 690, 732 * fracao, 8, 4, C.aquaT),
    circ(64 + 732 * fracao, 694, 12, C.aquaT, { stroke: "#FFFFFF", strokeWidth: 3 }),
    texto(64, 724, min, { tamanho: 13, cor: "#737378", mono: true }),
    texto(796, 724, max, { tamanho: 13, cor: "#737378", ancora: "end", mono: true }),
  );
