"use client";

// Uma Aqua das cenas tocando sozinha, fora do palco (a Aqua nervosa do "Sua vez!", SV2 e P3s no
// Figma). Os desenhos vêm de quadros.ts; o GSAP é só o relógio que troca o desenho a cada 1/30 s.

import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { corDoApelido } from "../comum";
import { ANIMACOES, FPS, type Animacao } from "./quadros";

/** O pedaço da grade 30 x 24 onde a Aqua aparece (do alto da gota de suor até o chão). */
const RECORTE = { x: 3, y: 7, larg: 24, alt: 16 };

export function AquaDaAnimacao({ anim, apelido, unidade = 4, rotulo }: { anim: Animacao; apelido: string; unidade?: number; rotulo?: string }) {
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
      viewBox={`${RECORTE.x} ${RECORTE.y} ${RECORTE.larg} ${RECORTE.alt}`}
      width={RECORTE.larg * unidade}
      height={RECORTE.alt * unidade}
      shapeRendering="crispEdges"
      role={rotulo ? "img" : undefined}
      aria-label={rotulo}
      aria-hidden={rotulo ? undefined : true}
      className="shrink-0"
    >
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
