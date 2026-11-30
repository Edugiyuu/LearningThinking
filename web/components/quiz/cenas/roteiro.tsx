// O roteiro de uma cena (ADR-0040, "Como as cenas são animadas"): quem está no palco, o que
// aparece e o que muda em cada instante. É só dado; o Palco transforma em uma timeline do GSAP.

import type { ReactNode } from "react";
import type { Celula } from "@/components/mascote";
import { corDoApelido } from "../comum";
import { QUADROS, type GrupoDeQuadros } from "./quadros";

/** O palco do Figma: 1280 x 440, pixel da cena = 7, chão na linha 57. */
export const U = 7;
export const LARG = 1280;
export const ALT = 440;
export const CHAO = 57;
/** Onde fica a grade 30 x 24 do quadro: o chão do quadro (linha 22) em cima do chão do palco. */
export const TOPO_DO_QUADRO = (CHAO - 22) * U;

export const AMARELO = "#F5B82E";
export const CINZA_PLAQUINHA = "#E5E5EA";

/** Um quadro: o grupo e o número (do 0), como em quadros.ts. */
export type Quadro = `${GrupoDeQuadros}:${number}`;

export function celulasDo(q: Quadro, cor: string, espelhado = false): Celula[] {
  const [grupo, i] = q.split(":") as [GrupoDeQuadros, string];
  return QUADROS[grupo][Number(i)].map(([x, y, w, h, c]) => [espelhado ? 30 - x - w : x, y, w, h, c === "#5ED3DB" ? cor : c]);
}

export type Ator = {
  id: string;
  apelido: string;
  cor: string;
  /** coluna do palco onde a grade do quadro começa */
  x: number;
  quadro: Quadro;
  espelhado?: boolean;
};

/** O que não é Aqua: plaquinhas, estrelas, o risco do samurai, o X de luz. */
export type Coisa = {
  id: string;
  desenho: ReactNode;
  /** começa escondida? */
  escondida?: boolean;
  /** desenhada dentro da Aqua (anda com ela), em coordenadas da grade do quadro × U */
  naAqua?: string;
  /** atrás das Aquas (o X de luz) ou na frente (o risco) */
  camada?: "atras" | "frente";
};

export type Passo =
  | { t: number; tipo: "quadro"; ator: string; q: Quadro }
  | { t: number; tipo: "mover"; alvo: string; x?: number; y?: number; giro?: number; dur: number; ease?: string }
  | { t: number; tipo: "mostrar" | "esconder"; alvo: string }
  | { t: number; tipo: "tremer"; dur: number }
  | { t: number; tipo: "escuro" | "zoom" | "buraco"; ligado: boolean }
  | { t: number; tipo: "texto"; titulo: string; subtitulo: string };

/** Monta um roteiro com frases curtas: r.quadro(1.2, "mari", "chutar:2"). */
export class Roteiro {
  atores: Ator[] = [];
  coisas: Coisa[] = [];
  passos: Passo[] = [];
  /** a versão curta começa aqui (sem o tempo "em guarda"), para caber duas cenas em ~6 s */
  curto = 0;

  constructor(
    public duracao: number,
    public titulo: string,
    public subtitulo: string,
  ) {}

  ator(id: string, apelido: string, x: number, quadro: Quadro, espelhado = false) {
    this.atores.push({ id, apelido, cor: corDoApelido(apelido), x, quadro, espelhado });
    return id;
  }
  coisa(c: Coisa) {
    this.coisas.push(c);
  }
  quadro(t: number, ator: string, q: Quadro) {
    this.passos.push({ t, tipo: "quadro", ator, q });
  }
  /** x em colunas do palco (absoluto); y em células (para cima é negativo); giro em graus */
  mover(t: number, alvo: string, para: { x?: number; y?: number; giro?: number }, dur: number, ease?: string) {
    this.passos.push({ t, tipo: "mover", alvo, ...para, dur, ease });
  }
  mostrar(t: number, alvo: string) {
    this.passos.push({ t, tipo: "mostrar", alvo });
  }
  esconder(t: number, alvo: string) {
    this.passos.push({ t, tipo: "esconder", alvo });
  }
  tremer(t: number, dur: number) {
    this.passos.push({ t, tipo: "tremer", dur });
  }
  palco(t: number, tipo: "escuro" | "zoom" | "buraco", ligado: boolean) {
    this.passos.push({ t, tipo, ligado });
  }
  texto(t: number, titulo: string, subtitulo: string) {
    this.passos.push({ t, tipo: "texto", titulo, subtitulo });
  }
  /** a Aqua de quem não respondeu: dorme a cena toda (respira e solta o Z) */
  dormir(ator: string, desde = 0) {
    for (let t = desde, i = 0; t < this.duracao; t += 0.7, i++) this.quadro(t, ator, `dormindo:${i % 2}`);
  }
  /** pulinhos de comemoração, trocando entre dois quadros */
  comemorar(ator: string, desde: number, ate: number, quadros: [Quadro, Quadro], passo = 0.45) {
    for (let t = desde, i = 0; t < ate; t += passo, i++) this.quadro(t, ator, quadros[i % 2]);
  }

  /** Todos os quadros que um ator usa (o Palco desenha todos e mostra um de cada vez). */
  quadrosDe(id: string): Quadro[] {
    const inicial = this.atores.find((a) => a.id === id)!.quadro;
    const usados = this.passos.filter((p): p is Extract<Passo, { tipo: "quadro" }> => p.tipo === "quadro" && p.ator === id).map((p) => p.q);
    return [...new Set([inicial, ...usados])];
  }
}

/* ---------- Desenhos que se repetem ---------- */

export function Estrela({ x, y, cor = AMARELO }: { x: number; y: number; cor?: string }) {
  const pts: [number, number][] = [
    [x + 1, y],
    [x, y + 1],
    [x + 1, y + 1],
    [x + 2, y + 1],
    [x + 1, y + 2],
  ];
  return (
    <>
      {pts.map(([a, b]) => (
        <rect key={`${a}-${b}`} x={a * U} y={b * U} width={U} height={U} fill={cor} />
      ))}
    </>
  );
}

/** A plaquinha da posição, em cima da cabeça (coordenadas da Aqua). */
export function Plaquinha({ texto, cor = AMARELO, dx = 0 }: { texto: string; cor?: string; dx?: number }) {
  const x = (10 + dx) * U;
  const y = 3 * U;
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width={10 * U} height={5 * U} rx={6} fill={cor} />
      <text x={5 * U} y={2.5 * U + 8} textAnchor="middle" fontWeight={800} fontSize={22} fill="#1D1D1F">
        {texto}
      </text>
    </g>
  );
}

/** Meia plaquinha (depois do corte do samurai). O GSAP gira a partir do centro dela. */
export function MeiaPlaquinha({ texto, lado }: { texto: string; lado: "esq" | "dir" }) {
  const x = (10 + (lado === "esq" ? 0 : 5)) * U;
  return (
    <g transform={`translate(${x} ${3 * U})`}>
      <rect width={5 * U} height={5 * U} rx={4} fill={AMARELO} />
      <text x={2.5 * U} y={2.5 * U + 8} textAnchor="middle" fontWeight={800} fontSize={22} fill="#1D1D1F">
        {texto}
      </text>
    </g>
  );
}
