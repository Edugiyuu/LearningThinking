"use client";

// A final disputada em tela cheia (ADR-0040, decisão 31; autor, 2026-12-04: "quero que ocupe a tela
// toda, aí quando acabar mostra o placar"). O palco ocupa a largura inteira, num fundo escuro igual
// ao da cena; o título fica na faixa de cima e o subtítulo na de baixo. Quando a cena acaba, espera
// um pouco e segue sozinha para o pódio. O professor pode pular a qualquer hora (botão ou espaço).

import { useCallback, useEffect, useRef, useState } from "react";
import { useBarraDeEspaco } from "../comum";
import { Palco } from "./Palco";
import { ALT, LARG, type Roteiro } from "./roteiro";

/** Depois do último quadro, a cena fica parada esse tempo (s) antes de ir para o pódio. */
export const ESPERA_NO_FIM = 1.5;

const pedeMenosMovimento = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function CutsceneDaFinal({ roteiro, onFim }: { roteiro: Roteiro; onFim: () => void }) {
  const [parado] = useState(pedeMenosMovimento);
  const [texto, setTexto] = useState({ titulo: roteiro.titulo, subtitulo: roteiro.subtitulo });
  const mudarTexto = useCallback((titulo: string, subtitulo: string) => setTexto({ titulo, subtitulo }), []);
  // quem chama pode mandar uma função nova a cada render; o relógio do fim não recomeça por isso
  const fim = useRef(onFim);
  useEffect(() => {
    fim.current = onFim;
  }, [onFim]);
  const sair = useCallback(() => fim.current(), []);
  useBarraDeEspaco(sair);

  useEffect(() => {
    const id = setTimeout(sair, ((parado ? 0 : roteiro.duracao) + ESPERA_NO_FIM) * 1000);
    return () => clearTimeout(id);
  }, [roteiro, parado, sair]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1D1D1F] text-white">
      <div style={{ width: `min(100vw, calc(100dvh * ${LARG} / ${ALT}))` }}>
        <Palco roteiro={roteiro} parado={parado} onTexto={mudarTexto} arredondado={false} />
      </div>
      <h1 className="absolute inset-x-0 top-[7dvh] text-center text-[clamp(32px,4.5vw,72px)] leading-tight font-bold" aria-live="polite">
        {texto.titulo}
      </h1>
      <p className="absolute inset-x-0 bottom-[8dvh] text-center text-[clamp(20px,2.4vw,36px)] text-white/75">{texto.subtitulo}</p>
      <button type="button" onClick={sair} className="absolute top-4 right-6 px-4 py-2 text-sm font-bold text-white/50 hover:text-white">
        Pular → (espaço)
      </button>
    </div>
  );
}
