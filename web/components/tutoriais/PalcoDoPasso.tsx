"use client";

import gsap from "gsap";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { PassoAnimado, PassoParado } from "./cena";
import { C, PALCO } from "./desenho";

// O palco dos tutoriais (ADR-0044): o desenho em 860 × 772, do tamanho que couber, e por cima dele o
// que o aluno usa de verdade (o botão da animação e os controles), nas posições do Figma.

const pct = (v: number, total: number) => `${(v / total) * 100}%`;
const lugar = (x: number, y: number, w: number, h: number) => ({
  left: pct(x, PALCO.largura),
  top: pct(y, PALCO.altura),
  width: pct(w, PALCO.largura),
  height: pct(h, PALCO.altura),
});

/** A moldura: mantém a proporção do palco e serve de régua (1cqw = 1% da largura dele). */
export function Moldura({ rotulo, desenho, children }: { rotulo: string; desenho: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex h-full w-full items-center justify-center [container-type:size] max-lg:[container-type:inline-size]">
      <div
        className="relative [container-type:inline-size]"
        style={{ aspectRatio: `${PALCO.largura} / ${PALCO.altura}`, width: `min(100cqw, 100cqh * ${PALCO.largura / PALCO.altura})` }}
      >
        <svg viewBox={`0 0 ${PALCO.largura} ${PALCO.altura}`} className="absolute inset-0 h-full w-full" role="img" aria-label={rotulo}>
          {desenho}
        </svg>
        {children}
      </div>
    </div>
  );
}

/** A cena animada. O GSAP é só o relógio: ele anda com a posição, e o desenho sai da posição. */
export function PalcoAnimado({ passo, onQuadro }: { passo: PassoAnimado; onQuadro: (i: number) => void }) {
  const ultimo = passo.quadros.length - 1;
  const [posicao, setPosicao] = useState(0); // 2,4 = a 40% do caminho do quadro 2 ao 3
  const [situacao, setSituacao] = useState<"tocando" | "pausado" | "fim">("tocando");
  const tempo = useRef<gsap.core.Timeline | null>(null);
  const avisar = useRef(onQuadro);
  useEffect(() => {
    avisar.current = onQuadro;
  });

  useEffect(() => {
    const relogio = { posicao: 0 };
    const tl = gsap.timeline({
      onUpdate: () => {
        setPosicao(relogio.posicao);
        // a frase troca quando o movimento começa, junto com o desenho
        avisar.current(Math.ceil(relogio.posicao - 1e-6));
      },
      onComplete: () => setSituacao("fim"),
    });
    passo.quadros.slice(1).forEach((q, i) => {
      tl.to(relogio, { posicao: i + 1, duration: q.dura, ease: "power2.inOut" }, `+=${passo.quadros[i].espera}`);
    });
    tempo.current = tl;
    // quem pediu menos movimento no sistema vê direto o último quadro, que resume o passo
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) tl.progress(1);
    return () => {
      tl.kill();
    };
  }, [passo]);

  function apertar() {
    const tl = tempo.current;
    if (!tl) return;
    if (situacao === "tocando") tl.pause();
    else if (situacao === "pausado") tl.play();
    else tl.restart();
    setSituacao(situacao === "tocando" ? "pausado" : "tocando");
  }

  const i = Math.min(ultimo, Math.floor(posicao + 1e-6));
  const f = Math.max(0, posicao - i);
  const fusao = f > 0.001 && passo.quadros[i + 1].novo;
  return (
    <Moldura
      rotulo={passo.titulo}
      desenho={
        fusao ? (
          <>
            {passo.desenhar(i)}
            <g opacity={f}>
              <rect width={PALCO.largura} height={PALCO.altura} fill={C.palco} />
              {passo.desenhar(i + 1)}
            </g>
          </>
        ) : (
          passo.desenhar(i, f > 0.001 ? f : 0)
        )
      }
    >
      <button
        type="button"
        onClick={apertar}
        className="absolute flex min-h-8 min-w-24 -translate-1/2 items-center justify-center rounded-full border border-[#D9D9DC] bg-white text-[max(12px,1.744cqw)] font-semibold whitespace-nowrap transition-colors hover:bg-bg-subtle"
        // preso pelo centro, para caber no palco pequeno do celular
        style={lugar(430, 728, 156, 44)}
      >
        {situacao === "tocando" ? "Pausar" : situacao === "pausado" ? "Continuar" : "Ver de novo"}
      </button>
    </Moldura>
  );
}

/** O passo parado: quem move é o aluno. O controle do desenho é a cara; o input por cima é quem recebe o arrasto. */
export function PalcoParado({ passo }: { passo: PassoParado }) {
  const [valores, setValores] = useState(() => passo.controles.map((c) => c.inicial));
  return (
    <Moldura rotulo={passo.titulo} desenho={passo.desenhar(valores)}>
      {passo.controles.map((c, i) => (
        // 12 de folga de cada lado: a metade da bolinha
        <div
          key={c.rotulo}
          className="absolute rounded-full has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus"
          style={lugar(c.trilho.x - 12, c.trilho.y - 20, c.trilho.largura + 24, 40)}
        >
          <input
            type="range"
            aria-label={c.rotulo}
            aria-valuetext={c.leitura(valores[i])}
            min={c.min}
            max={c.max}
            step={c.passo}
            value={valores[i]}
            onChange={(e) => setValores((v) => v.map((x, j) => (j === i ? Number(e.target.value) : x)))}
            className="controle-do-palco h-full w-full cursor-pointer opacity-0"
          />
        </div>
      ))}
    </Moldura>
  );
}
