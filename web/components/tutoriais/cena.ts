import type { ReactNode } from "react";
import { misturar, tempoDeLeitura } from "@/lib/animacao-tutorial";

// O formato de um passo dos tutoriais (ADR-0044): animado (uma cena com quadros, tocada pelo
// GSAP em PalcoDoPasso) ou parado (quem mexe é o aluno, com o controle).

/** O quadro de apoio ao lado do palco: no máximo um por passo. */
export type Apoio =
  { tipo: "dia"; texto: string } | { tipo: "quebra"; titulo: string; texto: string } | { tipo: "quemQuiser"; titulo: string; linhas: string[] };

export const dia = (texto: string): Apoio => ({ tipo: "dia", texto });

type Cabecalho = { assunto: string; titulo: string; apoio?: Apoio };

/**
 * Um quadro da cena: nome (o do Figma), a frase ao lado, o estado do desenho, quanto espera parado
 * (segundos) e quanto dura a chegada até ele. Com `novo`, o quadro entra com fusão, sem andar para trás.
 */
export type Quadro<E> = [nome: string, frase: string, estado: E & { novo?: boolean }, espera?: number, dura?: number];

export type PassoAnimado = Cabecalho & {
  quadros: { nome: string; frase: string; espera: number; dura: number; novo: boolean }[];
  /** O desenho do quadro i, ou a fração f do caminho dele até o seguinte. */
  desenhar: (i: number, f?: number) => ReactNode;
};

/** Um controle do passo parado. `trilho` é onde ele aparece no desenho do palco. */
export type Controle = {
  rotulo: string;
  min: number;
  max: number;
  passo: number;
  inicial: number;
  trilho: { x: number; y: number; largura: number };
  /** O que o leitor de tela diz. */
  leitura: (v: number) => string;
};

export type PassoParado = Cabecalho & {
  frase: string;
  controles: Controle[];
  desenhar: (valores: number[]) => ReactNode;
};

export type Passo = PassoAnimado | PassoParado;
export const ehAnimado = (p: Passo): p is PassoAnimado => "quadros" in p;

/** As telas de um tutorial: os passos e o desenho do teste (o extra não tem teste). */
export type Telas = { passos: Passo[]; teste?: () => ReactNode };

export function cena<E extends object>(cabecalho: Cabecalho, desenha: (e: E) => ReactNode, quadros: Quadro<E>[]): PassoAnimado {
  return {
    ...cabecalho,
    quadros: quadros.map(([nome, frase, estado, espera = 2, dura = 0.7], i) => ({
      nome,
      frase,
      espera: tempoDeLeitura(frase, quadros[i - 1]?.[1], espera),
      dura,
      novo: Boolean(estado.novo),
    })),
    desenhar: (i, f = 0) => desenha(f > 0 ? misturar<E>(quadros[i][2], quadros[i + 1][2], f) : quadros[i][2]),
  };
}

/** O trilho do controle comum, no pé do palco (a função controle() de desenho.tsx). */
export const TRILHO = { x: 64, y: 694, largura: 732 };
