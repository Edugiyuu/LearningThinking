"use client";

// A tela do aluno "de jogo" (ADR-0040, decisão 35; ALUNO v3 no Figma, J1 a J9): à esquerda, num
// fundo claro na cor do aluno, os power-ups em cima, a Aqua dele grande num palco redondo e a placa
// com o lugar, o apelido e os pontos. A direita (as respostas ou o resultado) fica com quem usa.

import type { ReactNode } from "react";
import type { Poderes } from "@/lib/quiz/aluno";
import { AquaDaAnimacao } from "./cenas/AquaDaAnimacao";
import type { Animacao } from "./cenas/quadros";
import { clarear, corDoApelido, ordinal } from "./comum";
import { COR_DO_PODER, Inventario } from "./PowerUps";

/** Onde fica o palco, a sombra e o resto, em % da grade 30 x 24 da Aqua (os pés na linha 22). */
const PE = (22 / 24) * 100;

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
}) {
  const cor = corDoApelido(apelido);
  const anel = palco === "dobro" ? COR_DO_PODER.dobro : { fundo: clarear(cor, 0.8), borda: cor };
  return (
    /* no celular em pé (decisão 40): as caixas em cima e, embaixo, a Aqua pequena ao lado da placa,
       para as respostas caberem na primeira tela; no computador, uma coisa embaixo da outra */
    <aside className="flex flex-row flex-wrap items-center gap-2 py-3 lg:flex-col lg:flex-nowrap lg:items-stretch lg:gap-4 lg:py-8" style={{ background: clarear(cor, 0.9) }}>
      <div className="w-full px-6 lg:px-16">
        <Inventario poderes={poderes} cor={cor} onUsar={onUsar} nova={nova} />
      </div>
      {/* a Aqua usa a largura toda do lado (no Figma ela passa do recuo da placa e das caixas) */}
      <div className="flex items-end justify-center px-2 lg:flex-1">
        {/* a Aqua no tamanho que couber: até 600 px de largura e sem passar da altura da tela. No
            celular em pé ela fica em cima das respostas, menor (decisões 35 e 40) */}
        <div className="relative aspect-[5/4] w-[120px] lg:w-[min(100%,600px,calc((100dvh-330px)*1.25))]">
          {palco === "holofote" ? null : (
            <>
              <span className="absolute rounded-[50%] border-4" style={{ left: "13.33%", width: "73.33%", top: `${PE - 12.5}%`, height: "25%", background: anel.fundo, borderColor: anel.borda }} />
              <span className="absolute rounded-[50%] bg-[#1C3366]/15" style={{ left: "23.33%", width: "53.33%", top: `${PE - 3.33}%`, height: "6.67%" }} />
            </>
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
    </aside>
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
