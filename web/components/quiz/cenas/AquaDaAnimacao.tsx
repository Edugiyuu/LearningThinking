"use client";

// Uma Aqua das cenas tocando sozinha, fora do palco (a Aqua nervosa do "Sua vez!", SV2 e P3s no
// Figma). Os desenhos vêm de quadros.ts; o GSAP é só o relógio que troca o desenho a cada 1/30 s.

import { useLayoutEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { corDoApelido } from "../comum";
import { ANIMACOES, FPS, type Animacao } from "./quadros";

/** O pedaço da grade 30 x 24 onde a Aqua aparece (do alto da gota de suor até o chão). */
const RECORTE = { x: 3, y: 7, larg: 24, alt: 16 };
/** A grade inteira (a tela do aluno, ALUNO v3: o pulo da festa e o confete saem do recorte). */
const INTEIRA = { x: 0, y: 0, larg: 30, alt: 24 };

/**
 * `inteira`: desenha a grade 30 x 24 toda e ocupa a largura de quem a contém (o tamanho vem do CSS,
 * em vez de `unidade`). `fundo`: o que fica atrás da Aqua, na mesma grade (o holofote da sorteada).
 */
export function AquaDaAnimacao({
  anim,
  apelido,
  unidade = 4,
  rotulo,
  inteira = false,
  fundo,
}: {
  anim: Animacao;
  apelido: string;
  unidade?: number;
  rotulo?: string;
  inteira?: boolean;
  fundo?: ReactNode;
}) {
  const area = inteira ? INTEIRA : RECORTE;
  const svg = useRef<SVGSVGElement>(null);
  const { sequencia, desenhos, laco } = ANIMACOES[anim];
  const cor = corDoApelido(apelido);

  useLayoutEffect(() => {
    const raiz = svg.current;
    if (!raiz || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const grupos = [...raiz.querySelectorAll<SVGGElement>("[data-desenho]")];
    const mostrar = (d: number) => grupos.forEach((g, i) => (g.style.visibility = i === d ? "visible" : "hidden"));
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ repeat: laco ? -1 : 0 });
      sequencia.forEach((d, k) => tl.call(mostrar, [d], k / FPS));
      tl.to({}, { duration: 1 / FPS }, (sequencia.length - 1) / FPS); // o último quadro também dura 1/30 s
    });
    return () => ctx.revert();
  }, [sequencia, laco]);

  return (
    <svg
      ref={svg}
      viewBox={`${area.x} ${area.y} ${area.larg} ${area.alt}`}
      width={inteira ? undefined : area.larg * unidade}
      height={inteira ? undefined : area.alt * unidade}
      shapeRendering="crispEdges"
      role={rotulo ? "img" : undefined}
      aria-label={rotulo}
      aria-hidden={rotulo ? undefined : true}
      className={inteira ? "block h-auto w-full overflow-visible" : "shrink-0"}
    >
      {fundo}
      {desenhos.map((d, i) => (
        <g key={i} data-desenho style={{ visibility: i === sequencia[0] ? "visible" : "hidden" }}>
          {d.map(([x, y, w, h, c], j) => (
            <rect key={j} x={x} y={y} width={w} height={h} fill={c === "#5ED3DB" ? cor : c} />
          ))}
        </g>
      ))}
    </svg>
  );
}
