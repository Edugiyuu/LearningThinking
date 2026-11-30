"use client";

// Prévia das cenas de transição (ADR-0040): toca qualquer cena sem criar sala, para revisar as
// animações. Não tem link no site; abre em /quiz/cenas-teste/?cena=festa. A cena repete sozinha
// quando acaba; "Pular" (ou a barra de espaço) recomeça. A velocidade mais lenta ajuda a ver quadro a quadro.

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import gsap from "gsap";
import type { Cena } from "@/lib/quiz/cenas";
import type { NaFila } from "@/lib/quiz/quiz";
import { CenasDaPergunta } from "@/components/quiz/cenas/CenasDaPergunta";

/** Um aluno de mentira na fila do placar. */
const aluno = (apelido: string, como: NaFila["como"], posicao = 1, antes: number | null = 2): NaFila => ({
  id: apelido,
  apelido,
  pontos: 1600,
  posicao,
  antes,
  ganhou: 880,
  como,
});
const SEIS = ["Mari", "Theo", "Lu", "Kaká", "Bia_07", "Gabi"];

const CENAS: Record<string, { nome: string; cenas: Cena[] }> = {
  chute: {
    nome: "Chute",
    cenas: [{ tipo: "chute", quem: aluno("Mari", "acertou"), erraram: [aluno("Theo", "errou"), aluno("Lu", "errou")], dormindo: [aluno("Kaká", "sem-resposta")], nErraram: 2, nDormindo: 1 }],
  },
  festa: { nome: "Festa", cenas: [{ tipo: "festa", quem: SEIS.map((x) => aluno(x, "acertou")), total: 6 }] },
  buraco: { nome: "Buraco", cenas: [{ tipo: "buraco", quem: SEIS.map((x) => aluno(x, "errou")), total: 6 }] },
  escorregar: {
    nome: "Escorregar",
    cenas: [
      {
        tipo: "escorregar",
        acertaram: [aluno("Mari", "acertou"), aluno("Theo", "acertou"), aluno("Lu", "acertou")],
        erraram: [aluno("Kaká", "errou"), aluno("Bia_07", "errou"), aluno("Gabi", "sem-resposta")],
        nAcertaram: 3,
        total: 6,
      },
    ],
  },
  samurai: { nome: "Samurai", cenas: [{ tipo: "samurai", quem: aluno("Theo", "acertou", 1, 2), passou: aluno("Mari", "errou", 2, 1), posicao: 1 }] },
  akuma: { nome: "Golpe com o símbolo", cenas: [{ tipo: "akuma", quem: aluno("Theo", "acertou", 1, 2), passou: aluno("Mari", "errou", 2, 1), posicao: 1 }] },
  counter: { nome: "Empate", cenas: [{ tipo: "counter", quem: [aluno("Lu", "acertou", 3, 4), aluno("Kaká", "acertou", 3, 3)], posicao: 3 }] },
  // o exemplo do autor: empate no 3º e alguém passou para o 1º → contra-ataque, depois samurai (a 1ª toca curta)
  duas: {
    nome: "Duas seguidas",
    cenas: [
      { tipo: "counter", quem: [aluno("Lu", "acertou", 3, 4), aluno("Kaká", "acertou", 3, 3)], posicao: 3 },
      { tipo: "samurai", quem: aluno("Theo", "acertou", 1, 2), passou: aluno("Mari", "errou", 2, 1), posicao: 1 },
    ],
  },
};
const VELOCIDADES = [1, 0.5, 0.25];

/** A cena vem da URL (?cena=festa), lida no navegador; por isso fica atrás de um Suspense. */
export default function PreviaDasCenas() {
  return (
    <Suspense>
      <Previa />
    </Suspense>
  );
}

function Previa() {
  const daUrl = useSearchParams().get("cena") ?? "";
  const [qual, setQual] = useState(daUrl in CENAS ? daUrl : "chute");
  const [vez, setVez] = useState(0);
  const [velocidade, setVelocidade] = useState(1);

  // a velocidade vale para todas as timelines do GSAP da página
  useEffect(() => {
    gsap.globalTimeline.timeScale(velocidade);
    return () => void gsap.globalTimeline.timeScale(1);
  }, [velocidade]);

  // estável: se mudasse a cada render, o Palco montaria a timeline de novo (ao trocar a velocidade, por exemplo)
  const deNovo = useCallback(() => setVez((v) => v + 1), []);

  const escolher = (c: string) => {
    setQual(c);
    setVez((v) => v + 1);
    history.replaceState(null, "", `?cena=${c}`);
  };

  return (
    <>
      <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center gap-2 px-4 pt-4 sm:px-20">
        <span className="mr-2 text-sm font-bold text-text-muted">Prévia das cenas</span>
        {Object.entries(CENAS).map(([c, { nome }]) => (
          <button
            key={c}
            type="button"
            aria-pressed={c === qual}
            onClick={() => escolher(c)}
            className={`rounded-full px-4 py-1.5 text-sm ${c === qual ? "bg-aqua-50 font-bold text-text" : "border border-black/10 text-text-subtle hover:ring-1 hover:ring-aqua-ink"}`}
          >
            {nome}
          </button>
        ))}
        <span className="ml-auto text-sm text-text-muted">Velocidade</span>
        {VELOCIDADES.map((v) => (
          <button
            key={v}
            type="button"
            aria-pressed={v === velocidade}
            onClick={() => setVelocidade(v)}
            className={`rounded-full px-3 py-1.5 text-sm ${v === velocidade ? "bg-aqua-50 font-bold text-text" : "border border-black/10 text-text-subtle"}`}
          >
            {v === 1 ? "1×" : v === 0.5 ? "½×" : "¼×"}
          </button>
        ))}
      </div>
      <CenasDaPergunta key={`${qual}-${vez}`} cenas={CENAS[qual].cenas} topo={`Prévia · ${CENAS[qual].nome} · repete sozinha`} onFim={deNovo} />
    </>
  );
}
