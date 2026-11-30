"use client";

// A tela das cenas no projetor: as de transição (C1 a C7 do Figma), entre "o tempo acabou" e o
// placar, e a da titã na muralha (H3), quando alguém usou power-up. Até duas cenas de transição
// seguidas, a mais importante por último (decisão 18); se as duas passam de ~6 s, a primeira toca
// na versão curta. "Pular" (ou a barra de espaço) pula todas.

import { useCallback, useEffect, useMemo, useState } from "react";
import type { Cena } from "@/lib/quiz/cenas";
import { roteiroDa } from "./cenas";
import { Palco } from "./Palco";
import type { Roteiro } from "./roteiro";

/** No máximo isso, somando as cenas (decisão 18). */
const SEGUNDOS_NO_MAXIMO = 6;

const pedeMenosMovimento = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function CenasDaPergunta({ cenas, topo, onFim }: { cenas: Cena[]; topo: string; onFim: () => void }) {
  const roteiros = useMemo(() => cenas.map(roteiroDa), [cenas]);
  return <SequenciaDeCenas roteiros={roteiros} topo={topo} rodape="A cena dura uns 5 s e depois vem o placar." encurtar onFim={onFim} />;
}

/** Toca os roteiros um depois do outro. `encurtar`: a primeira de duas toca curta se passarem do máximo. */
export function SequenciaDeCenas({ roteiros, topo, rodape, encurtar = false, onFim }: { roteiros: Roteiro[]; topo: string; rodape: string; encurtar?: boolean; onFim: () => void }) {
  const [vez, setVez] = useState(0);
  const roteiro = roteiros[vez];
  const [texto, setTexto] = useState({ titulo: roteiros[0]?.titulo ?? "", subtitulo: roteiros[0]?.subtitulo ?? "" });
  const [parado] = useState(pedeMenosMovimento);

  const total = roteiros.reduce((s, r) => s + r.duracao, 0);
  const inicio = encurtar && vez === 0 && roteiros.length > 1 && total > SEGUNDOS_NO_MAXIMO ? roteiros[0].curto : 0;

  const mudarTexto = useCallback((titulo: string, subtitulo: string) => setTexto({ titulo, subtitulo }), []);
  const acabou = useCallback(() => {
    if (vez + 1 < roteiros.length) {
      setTexto({ titulo: roteiros[vez + 1].titulo, subtitulo: roteiros[vez + 1].subtitulo });
      setVez(vez + 1);
    } else onFim();
  }, [vez, roteiros, onFim]);

  // sem cena (ninguém na sala), segue direto
  useEffect(() => {
    if (roteiros.length === 0) onFim();
  }, [roteiros.length, onFim]);

  // a barra de espaço pula (todas as cenas)
  useEffect(() => {
    const tecla = (ev: KeyboardEvent) => {
      if (ev.code !== "Space" || ev.repeat) return;
      ev.preventDefault();
      onFim();
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [onFim]);

  if (!roteiro) return null;
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[1440px] flex-col px-4 pt-[30px] pb-8 sm:px-20">
      <p className="text-[15px] font-bold text-text-muted">{topo}</p>
      <h1 className="mt-[50px] text-[clamp(36px,4.2vw,60px)] leading-tight font-bold" aria-live="polite">
        {texto.titulo}
      </h1>
      <p className="mt-2 min-h-[29px] text-2xl text-text-muted">{texto.subtitulo}</p>
      <div className="mt-[41px] overflow-hidden rounded-[24px]">
        <Palco key={vez} roteiro={roteiro} inicio={inicio} parado={parado} onTexto={mudarTexto} onFim={acabou} />
      </div>
      <div className="mt-auto flex items-center pt-8">
        <p className="text-sm text-[#86868b]">{rodape}</p>
        <button type="button" onClick={onFim} className="ml-auto px-5 py-2 text-base font-bold text-aqua-ink hover:underline">
          Pular → (espaço)
        </button>
      </div>
    </div>
  );
}
