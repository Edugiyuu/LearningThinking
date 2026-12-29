import { formatar } from "@/lib/rede";
import { C, LUZES, bola, camada, circ, juntar, linha, linhaDoPeso, neuronio, ret, texto, textoMeio } from "./desenho";
import type { ReactNode } from "react";

// Peças que mais de um tutorial usa (ADR-0044).

export const Y_ENTRADAS = [200, 386, 572];
export function detector(xs: number[], ws: number[], dentro: ReactNode, { produtos = false, nome = "detector de laranja" } = {}) {
  const N: [number, number] = [660, 386];
  let s: ReactNode = null;
  xs.forEach((_, i) => (s = juntar(s, linhaDoPeso(170, Y_ENTRADAS[i], N[0] - 40, N[1] + (i - 1) * 24, ws[i], produtos ? 0.3 : 0.45))));
  xs.forEach((x, i) => {
    s = juntar(s, bola(170, Y_ENTRADAS[i], x, { neutra: true, anel: LUZES[i][1], r: 42 }), textoMeio(170, Y_ENTRADAS[i] + 70, LUZES[i][0]));
    if (produtos) {
      const k = 0.64;
      s = juntar(s, bola(170 + (N[0] - 40 - 170) * k, Y_ENTRADAS[i] + (N[1] + (i - 1) * 24 - Y_ENTRADAS[i]) * k, x * ws[i], { r: 34 }));
    }
  });
  return juntar(s, neuronio(N[0], N[1], 70, dentro), textoMeio(N[0], N[1] + 108, nome, 17, C.aquaT, 600));
}
export const interroga = (x: number, y: number, s = 44) => texto(x, y + s * 0.35, "?", { tamanho: s, peso: 700, cor: C.aquaT, ancora: "middle" });
export const amostra = (x: number, y: number, cor: string, nome: string, l = 64) =>
  juntar(ret(x, y, l, l, 14, cor), texto(x + l + 16, y + l / 2 + 7, nome, { tamanho: 20, peso: 600 }));
export const etapa = (x: number, y: number, n: string, t: string, s2: string, c: string) =>
  juntar(
    circ(x, y - 6, 17, c),
    texto(x, y + 1, n, { tamanho: 17, peso: 700, cor: "#FFFFFF", ancora: "middle" }),
    textoMeio(x, y + 40, t, 22, C.texto, 600),
    textoMeio(x, y + 68, s2, 17),
  );
export const artificial = (y: number, dentro: ReactNode = null, saida = true) =>
  juntar(
    juntar(...[-130, 0, 130].map((d) => linha(190, y + d, 430, y, C.cinza, 5))),
    saida ? linha(430, y, 690, y, C.cinza, 5) : null,
    juntar(...[-130, 0, 130].map((d) => circ(190, y + d, 32, "#FFFFFF", { stroke: C.cinza, strokeWidth: 4 }))),
    neuronio(430, y, 74, dentro),
    saida ? circ(690, y, 32, "#FFFFFF", { stroke: C.aqua, strokeWidth: 5 }) : null,
  );
export const PESOS_LARANJA = [2, 0.5, -2];
export const CORES = ["#FF8C00", "#FFA500", "#FF7F27", "#E8853A", "#F28C28", "#FF9933", "#378ADD", "#1E90FF", "#4169E1", "#0077CC", "#5B9BD5", "#2A6FDB"];
export const sinal = (id: string, x: number, y: number, o = 1, c: string = C.aquaT, r = 14) =>
  camada(id, circ(+x.toFixed(1), +y.toFixed(1), r, c, { stroke: "#FFFFFF", strokeWidth: 4 }), o);
export const sinalC = (id: string, x: number, y: number, o: number, r = 14) =>
  camada(id, circ(+x.toFixed(1), +y.toFixed(1), r, "#FFD54A", { stroke: "#F59E0B", strokeWidth: 4 }), o);
export const quadratica = (p: number[][], t: number) => [0, 1].map((k) => (1 - t) ** 2 * p[0][k] + 2 * t * (1 - t) * p[1][k] + t * t * p[2][k]);
export const cubica = (p: number[][], t: number) =>
  [0, 1].map((k) => (1 - t) ** 3 * p[0][k] + 3 * t * (1 - t) ** 2 * p[1][k] + 3 * t * t * (1 - t) * p[2][k] + t ** 3 * p[3][k]);
export const PESOS_DA_CAMADA = [
  [2, 0.5, -2],
  [-1, 0.5, 1.5],
];
export const formatarSoma = (z: number) => (Math.abs(z + 2.625) < 1e-6 ? "−2,625" : formatar(z));

/** O neurônio do cérebro: dendritos à esquerda, corpo celular em (0, 0) e axônio à direita. */
export function NeuronioDoCerebro() {
  return (
    <g>
      <g fill="none" stroke="#D9708A" strokeWidth="6" strokeLinecap="round">
        <path d="M-38 -24 Q-90 -60 -150 -100" />
        <path d="M-110 -74 Q-130 -100 -128 -130" />
        <path d="M-130 -86 Q-170 -80 -190 -70" />
        <path d="M-50 0 Q-110 4 -180 0" />
        <path d="M-130 2 Q-150 -20 -175 -30" />
        <path d="M-140 2 Q-160 26 -185 34" />
        <path d="M-38 24 Q-90 60 -150 100" />
        <path d="M-110 74 Q-130 100 -128 130" />
        <path d="M-130 86 Q-170 80 -190 70" />
        <line x1="50" y1="0" x2="300" y2="0" />
        <path d="M300 0 Q330 -10 350 -40 M300 0 L355 0 M300 0 Q330 10 350 40" />
      </g>
      <rect x="70" y="-9" width="44" height="18" rx="9" fill="#FDEEF1" stroke="#D9708A" strokeWidth="2" />
      <rect x="130" y="-9" width="44" height="18" rx="9" fill="#FDEEF1" stroke="#D9708A" strokeWidth="2" />
      <rect x="190" y="-9" width="44" height="18" rx="9" fill="#FDEEF1" stroke="#D9708A" strokeWidth="2" />
      <rect x="250" y="-9" width="44" height="18" rx="9" fill="#FDEEF1" stroke="#D9708A" strokeWidth="2" />
      <circle cx="350" cy="-40" r="8" fill="#FBD5DE" stroke="#D9708A" strokeWidth="2" />
      <circle cx="355" cy="0" r="8" fill="#FBD5DE" stroke="#D9708A" strokeWidth="2" />
      <circle cx="350" cy="40" r="8" fill="#FBD5DE" stroke="#D9708A" strokeWidth="2" />
      <circle r="50" fill="#FBD5DE" stroke="#D9708A" strokeWidth="3" />
      <circle r="16" fill="#D9708A" fillOpacity="0.35" />
    </g>
  );
}
