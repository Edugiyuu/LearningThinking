"use client";

// Prévia das cenas de transição (ADR-0040): toca qualquer cena sem criar sala, para revisar as
// animações. Não tem link no site; abre em /quiz/cenas-teste/?cena=festa. Como no quiz, a cena para
// no fim (só o idle se mexe); "Próxima" (ou a barra de espaço) recomeça. A primeira cena espera um
// clique: o navegador só deixa a página tocar som depois que a pessoa clica nela (autoplay policy). A velocidade mais lenta ajuda a ver quadro a quadro.

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import gsap from "gsap";
import type { Cena } from "@/lib/quiz/cenas";
import type { NaFila } from "@/lib/quiz/quiz";
import { CenasDaPergunta, SequenciaDeCenas } from "@/components/quiz/cenas/CenasDaPergunta";
import { CutsceneDaFinal } from "@/components/quiz/cenas/CutsceneDaFinal";
import { roteiroDaFinal, roteiroDaTita, roteiroDoEmpurrao } from "@/components/quiz/cenas/cenas";
import type { Roteiro } from "@/components/quiz/cenas/roteiro";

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

/** `usou`: a cena de quem usou power-up (H3), que não sai do placar. */
const CENAS: Record<string, { nome: string; cenas: Cena[]; usou?: () => Roteiro }> = {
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
  // o exemplo do autor: empate no 3º e alguém passou para o 1º → contra-ataque, depois samurai (o professor passa de uma para a outra)
  duas: {
    nome: "Duas seguidas",
    cenas: [
      { tipo: "counter", quem: [aluno("Lu", "acertou", 3, 4), aluno("Kaká", "acertou", 3, 3)], posicao: 3 },
      { tipo: "samurai", quem: aluno("Theo", "acertou", 1, 2), passou: aluno("Mari", "errou", 2, 1), posicao: 1 },
    ],
  },
  titaDobro: { nome: "Titã · Dobro ou nada", cenas: [], usou: () => roteiroDaTita("Mari", ["Duda", "Lu", "Kaká", "Theo"]) },
  empurrao: { nome: "Sua vez! · empurrão", cenas: [], usou: () => roteiroDoEmpurrao("Mari", "Theo") },
  final: { nome: "Final disputada", cenas: [], usou: () => roteiroDaFinal({ apelido: "Mari", pontos: 12400 }, { apelido: "Theo", pontos: 11800 }) },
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
  // sem um clique antes, os efeitos sonoros da cena ficariam mudos
  const [clicou, setClicou] = useState(false);

  // a velocidade vale para todas as timelines do GSAP da página
  useEffect(() => {
    gsap.globalTimeline.timeScale(velocidade);
    return () => void gsap.globalTimeline.timeScale(1);
  }, [velocidade]);

  // estável: se mudasse a cada render, o Palco montaria a timeline de novo (ao trocar a velocidade, por exemplo)
  const deNovo = useCallback(() => setVez((v) => v + 1), []);
  // os roteiros de quem usou só mudam quando a cena recomeça (senão a timeline monta de novo a cada render)
  const usou = CENAS[qual].usou;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const titas = useMemo(() => (usou ? [usou()] : undefined), [qual, vez]);

  const escolher = (c: string) => {
    setClicou(true);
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
      {!clicou ? (
        <div className="mx-auto flex min-h-[60dvh] w-full max-w-[1440px] flex-col items-center justify-center gap-3 px-4">
          <button type="button" onClick={() => setClicou(true)} className="rounded-full bg-text px-8 py-4 text-xl font-bold text-white hover:opacity-90">
            ▶ Tocar {CENAS[qual].nome} com som
          </button>
          <p className="text-sm text-text-muted">O navegador só toca som depois de um clique na página.</p>
        </div>
      ) : qual === "final" && titas ? (
        // a cutscene da final ocupa a tela toda; quando acaba (ou Pular), recomeça
        <CutsceneDaFinal key={`${qual}-${vez}`} roteiro={titas[0]} onFim={deNovo} />
      ) : titas ? (
        <SequenciaDeCenas
          key={`${qual}-${vez}`}
          roteiros={titas}
          topo={`Prévia · ${CENAS[qual].nome} · Próxima recomeça`}
          rodape="Só toca quando alguém usou um power-up (uma cena por aluno que usou). Depois vem a contagem 3, 2, 1."
          onFim={deNovo}
        />
      ) : (
        <CenasDaPergunta key={`${qual}-${vez}`} cenas={CENAS[qual].cenas} topo={`Prévia · ${CENAS[qual].nome} · Próxima recomeça`} onFim={deNovo} />
      )}
    </>
  );
}
