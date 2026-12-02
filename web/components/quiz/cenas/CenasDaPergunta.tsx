"use client";

// A tela das cenas no projetor: as de transição (C1 a C7 do Figma), entre "o tempo acabou" e o
// placar, e as de quem usou power-up (H3). Até duas cenas de transição seguidas, a mais importante
// por último (decisão 18). Cada cena toca uma vez, inteira, e fica parada no fim (só o idle se
// mexe) até o professor clicar em "Próxima" (ou apertar a barra de espaço): passa para a outra
// cena ou, na última, para a tela seguinte. Nada avança sozinho.

import { useCallback, useMemo, useState } from "react";
import type { Cena } from "@/lib/quiz/cenas";
import { TrocaDeTela } from "../TrocaDeTela";
import { useBarraDeEspaco } from "../comum";
import { roteiroDa } from "./cenas";
import { Palco } from "./Palco";
import type { Roteiro } from "./roteiro";

const pedeMenosMovimento = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function CenasDaPergunta({ cenas, topo, onFim }: { cenas: Cena[]; topo: string; onFim: () => void }) {
  const roteiros = useMemo(() => cenas.map(roteiroDa), [cenas]);
  return <SequenciaDeCenas roteiros={roteiros} topo={topo} rodape="Quando quiser, clique em Próxima para ver o placar." onFim={onFim} />;
}

/** Toca os roteiros um de cada vez; o professor passa de um para o outro. */
export function SequenciaDeCenas({ roteiros, topo, rodape, onFim }: { roteiros: Roteiro[]; topo: string; rodape: string; onFim: () => void }) {
  const [vez, setVez] = useState(0);
  const roteiro = roteiros[vez];
  const [parado] = useState(pedeMenosMovimento);

  const proxima = useCallback(() => {
    if (vez + 1 < roteiros.length) setVez(vez + 1);
    else onFim();
  }, [vez, roteiros.length, onFim]);
  useBarraDeEspaco(proxima);

  if (!roteiro) return null;
  return (
    <TrocaDeTela chave={String(vez)}>
      <UmaCena key={vez} roteiro={roteiro} parado={parado} topo={topo} rodape={roteiros.length === 1 ? rodape : `Cena ${vez + 1} de ${roteiros.length} · ${vez + 1 < roteiros.length ? "Quando quiser, clique em Próxima para ver a próxima cena." : rodape}`} onProxima={proxima} />
    </TrocaDeTela>
  );
}

function UmaCena({ roteiro, parado, topo, rodape, onProxima }: { roteiro: Roteiro; parado: boolean; topo: string; rodape: string; onProxima: () => void }) {
  const [texto, setTexto] = useState({ titulo: roteiro.titulo, subtitulo: roteiro.subtitulo });
  const mudarTexto = useCallback((titulo: string, subtitulo: string) => setTexto({ titulo, subtitulo }), []);
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[1440px] flex-col px-4 pt-[30px] pb-8 sm:px-20">
      <p className="text-[15px] font-bold text-text-muted">{topo}</p>
      <h1 className="mt-[50px] text-[clamp(36px,4.2vw,60px)] leading-tight font-bold" aria-live="polite">
        {texto.titulo}
      </h1>
      <p className="mt-2 min-h-[29px] text-2xl text-text-muted">{texto.subtitulo}</p>
      <div className="mt-[41px] overflow-hidden rounded-[24px]">
        <Palco roteiro={roteiro} parado={parado} onTexto={mudarTexto} />
      </div>
      <div className="mt-auto flex items-center pt-8">
        <p className="text-sm text-[#86868b]">{rodape}</p>
        <button type="button" onClick={onProxima} className="ml-auto px-5 py-2 text-base font-bold text-aqua-ink hover:underline">
          Próxima → (espaço)
        </button>
      </div>
    </div>
  );
}
