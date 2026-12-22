"use client";

// A tela do aluno "de jogo" (ADR-0040, decisão 35; ALUNO v3 no Figma, J1 a J9): à esquerda, num
// fundo claro na cor do aluno, os power-ups em cima, a Aqua dele grande num palco redondo e a placa
// com o lugar, o apelido e os pontos. A direita (as respostas ou o resultado) fica com quem usa.

import { useId, type ReactNode } from "react";
import type { Poderes } from "@/lib/quiz/aluno";
import { AquaDaAnimacao } from "./cenas/AquaDaAnimacao";
import type { Animacao } from "./cenas/quadros";
import { clarear, corDoApelido, escurecer, ordinal } from "./comum";
import { COR_DO_PODER, Inventario } from "./PowerUps";
import { TempoDoLado } from "./Tempo";

export type Palco = "normal" | "dobro" | "holofote";

export function LadoDaAqua({
  apelido,
  anim,
  rotulo,
  poderes,
  onUsar,
  nova,
  placa,
  palco = "normal",
  sobre,
  tempo,
}: {
  apelido: string;
  anim: Animacao;
  rotulo: string;
  poderes: Poderes;
  onUsar?: (caixa: number) => void;
  nova?: number;
  placa: { posicao: number | null; pontos: number };
  palco?: Palco;
  /** o que fica em volta da Aqua, na mesma caixa (o ×2 do Dobro, as bolinhas de pensamento) */
  sobre?: ReactNode;
  /** o tempo da pergunta: a barra em pé na beira do lado (só no computador) */
  tempo?: { restante: number; total: number };
}) {
  const cor = corDoApelido(apelido);
  const corDoPalco = palco === "dobro" ? COR_DO_PODER.dobro.borda : cor;
  return (
    /* no celular em pé (decisão 40): as caixas em cima e, embaixo, a Aqua pequena ao lado da placa,
       para as respostas caberem na primeira tela; no computador, uma coisa embaixo da outra */
    <aside className="relative flex flex-row flex-wrap items-center gap-2 py-3 lg:flex-col lg:flex-nowrap lg:items-stretch lg:gap-4 lg:py-8" style={{ background: clarear(cor, 0.9) }}>
      <div className="w-full px-6 lg:px-16">
        <Inventario poderes={poderes} cor={cor} onUsar={onUsar} nova={nova} />
      </div>
      {/* a Aqua usa a largura toda do lado (no Figma ela passa do recuo da placa e das caixas) */}
      <div className="flex items-end justify-center px-2 lg:flex-1">
        {/* a Aqua no tamanho que couber: até 600 px de largura e sem passar da altura da tela. No
            celular em pé ela fica em cima das respostas, menor (decisões 35 e 40) */}
        <div className="relative aspect-[5/4] w-[120px] lg:mb-[calc(min(100%,600px,calc((100dvh-400px)*1.25))*0.06)] lg:w-[min(100%,600px,calc((100dvh-400px)*1.25))]">
          {/* o palco 3D (P3 no Figma, 438:571): a ilha flutuante. A ponta passa ~9% da caixa para baixo; a
              margem de baixo da caixa (6% da largura, mais o gap) deixa o respiro do Figma até a placa */}
          {palco === "holofote" ? null : (
            <div className="absolute" style={{ left: "13.33%", width: "73.33%", top: "78.75%" }}>
              <IlhaFlutuante cor={corDoPalco} />
            </div>
          )}
          <div className="absolute inset-0">
            <AquaDaAnimacao key={anim} anim={anim} apelido={apelido} rotulo={rotulo} inteira fundo={palco === "holofote" ? <Holofote /> : undefined} />
          </div>
          {sobre}
        </div>
      </div>
      <div className="min-w-0 flex-1 pr-4 lg:flex-none lg:px-20">
        <Placa apelido={apelido} cor={cor} placa={placa} />
      </div>
      {tempo && <TempoDoLado restante={tempo.restante} total={tempo.total} />}
    </aside>
  );
}

/**
 * A ilha flutuante (P3, Emily, 2026-12-21): o topo claro com luz de cima, a borda na cor, a lateral em
 * degradê e a base de pedra em facetas nos tons escuros. Todos os tons saem de uma cor só (a do aluno, ou
 * o laranja do Dobro), clareando ou escurecendo como no Figma (lá, com o azul #4F8EF7 da Bia_07).
 */
export function IlhaFlutuante({ cor }: { cor: string }) {
  const id = useId().replace(/:/g, "");
  const e = (f: number) => escurecer(cor, f);
  const facetas: [string, string][] = [
    ["M5 62L33.8 84L90 112Z", e(0.26)],
    ["M33.8 84L112.5 100.1L90 112Z", e(0.11)],
    ["M112.5 100.1L170 128L90 112Z", e(0.16)],
    ["M112.5 100.1L220 106L170 128Z", cor],
    ["M220 106L280 130L170 128Z", e(0.07)],
    ["M220 106L327.5 100.1L280 130Z", e(0.03)],
    ["M327.5 100.1L370 110L280 130Z", e(0.16)],
    ["M327.5 100.1L406.2 84L370 110Z", e(0.11)],
    ["M406.2 84L435 62L370 110Z", e(0.26)],
    ["M90 112L170 128L228 143Z", e(0.39)],
    ["M170 128L280 130L228 143Z", e(0.26)],
    ["M280 130L370 110L228 143Z", e(0.45)],
  ];
  return (
    <svg viewBox="0 0 440 146" className="block h-auto w-full overflow-visible" aria-hidden>
      <defs>
        <linearGradient id={`${id}l`} x1="5" y1="50" x2="435" y2="50" gradientUnits="userSpaceOnUse">
          <stop stopColor={e(0.11)} />
          <stop offset="0.35" stopColor={clarear(cor, 0.07)} />
          <stop offset="0.5" stopColor={clarear(cor, 0.18)} />
          <stop offset="1" stopColor={e(0.11)} />
        </linearGradient>
        <radialGradient id={`${id}t`} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(198.5 34.16) scale(309.6 63.36)">
          <stop stopColor="#FFFFFF" />
          <stop offset="0.5" stopColor={clarear(cor, 0.86)} />
          <stop offset="1" stopColor={clarear(cor, 0.65)} />
        </radialGradient>
        <radialGradient id={`${id}s`} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(220 63) scale(150 14)">
          <stop stopColor="#1C3366" stopOpacity="0.26" />
          <stop offset="0.7" stopColor="#1C3366" stopOpacity="0.08" />
          <stop offset="1" stopColor="#1C3366" stopOpacity="0" />
        </radialGradient>
      </defs>
      {facetas.map(([d, c]) => (
        <path key={d} d={d} fill={c} stroke={c} strokeLinejoin="round" />
      ))}
      <path
        d="M5 50V62C5 73.67 27.65 84.86 67.97 93.11C108.29 101.36 162.98 106 220 106C277.02 106 331.71 101.36 372.03 93.11C412.35 84.86 435 73.67 435 62V50C435 61.67 412.35 72.86 372.03 81.11C331.71 89.36 277.02 94 220 94C162.98 94 108.29 89.36 67.97 81.11C27.65 72.86 5 61.67 5 50Z"
        fill={`url(#${id}l)`}
      />
      <ellipse cx="220" cy="50" rx="215" ry="44" fill={`url(#${id}t)`} />
      <path d="M5 50C5 61.67 27.65 72.86 67.97 81.11C108.29 89.36 162.98 94 220 94C277.02 94 331.71 89.36 372.03 81.11C412.35 72.86 435 61.67 435 50" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" fill="none" />
      <ellipse cx="220" cy="63" rx="150" ry="14" fill={`url(#${id}s)`} />
    </svg>
  );
}

/** O holofote da sorteada no "Sua vez!" (J9): o cone em degraus até o chão e a poça de luz, na grade 30 x 24. */
export function Holofote() {
  const cone = Array.from({ length: 11 }, (_, i) => {
    const y = i * 2;
    const meia = 3 + Math.round((y * 9) / 22);
    return <rect key={y} x={15 - meia} y={y} width={2 * meia} height={2} fill="#FFF4CC" />;
  });
  const poca = [10, 13, 12].map((meia, i) => <rect key={`p${i}`} x={15 - meia} y={21 + i} width={2 * meia} height={1} fill="#FFE38A" />);
  return (
    <g>
      {cone}
      {poca}
    </g>
  );
}

function Placa({ apelido, cor, placa }: { apelido: string; cor: string; placa: { posicao: number | null; pontos: number } }) {
  return (
    <div className="flex h-[72px] w-full max-w-[460px] items-center gap-5 rounded-full border border-[#D2D2D7] bg-white px-7">
      {placa.posicao !== null && (
        <span className="text-[36px] font-bold" style={{ color: cor }}>
          {ordinal(placa.posicao)}
        </span>
      )}
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-[22px] leading-tight font-bold">{apelido}</span>
        <span className="text-[15px] text-text-muted">{placa.pontos} pontos</span>
      </span>
    </div>
  );
}

/** As bolinhas de pensamento da J3 (resposta enviada), em cima e à direita da Aqua. */
export function Pensando() {
  const bolas: [number, number, number][] = [
    [79, 32.9, 2.67],
    [82.67, 23.3, 4],
    [87.67, 11.25, 6],
  ];
  return (
    <>
      {bolas.map(([x, y, t]) => (
        <span key={x} aria-hidden className="absolute aspect-square rounded-full bg-[#D1D1D6]" style={{ left: `${x}%`, top: `${y}%`, width: `${t}%` }} />
      ))}
    </>
  );
}

/** O ×2 em cima da cabeça da Aqua com o Dobro ou nada ativo (J2). */
export function DobroNaCabeca() {
  return (
    <span aria-hidden className="absolute left-1/2 -translate-x-1/2 text-[clamp(32px,4.4vw,64px)] leading-none font-bold text-[#CE6A1F]" style={{ top: "20.8%" }}>
      ×2
    </span>
  );
}
