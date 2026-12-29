"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Aqua } from "@/components/mascote";
import { useProgresso } from "@/lib/progresso-tutoriais";
import { grupos, historia, tutoriais } from "@/lib/tutoriais";
import { C, LUZES, circ, juntar, linha, mover, neuronio, ret, seta, traco } from "./desenho";
import { artificial } from "./pecas";

// A trilha de Redes neurais (quadro "00 · Lista de tutoriais", ADR-0044): três grupos de cartões,
// com o fio só dentro do grupo. O progresso vem do navegador; no servidor, nada está começado.

/** O desenho de cada cartão, numa área de 218 × 112. */
const MINIATURAS: Record<string, ReactNode> = {
  neuronio: mover(-10, -33, artificial(330), 0.27),
  entrada: juntar(
    ret(30, 28, 56, 56, 12, C.laranja),
    juntar(...[1, 0.55, 0].map((v, i) => juntar(ret(104, 34 + i * 18, 88, 8, 4, C.borda), ret(104, 34 + i * 18, 88 * v, 8, 4, LUZES[i][1])))),
  ),
  peso: juntar(linha(50, 56, 170, 56, C.verde, 8), circ(50, 56, 17, "#FFFFFF", { stroke: C.cinza, strokeWidth: 3 }), circ(170, 56, 17, C.verde)),
  "soma-ponderada": juntar(ret(36, 26, 90, 16, 4, C.verde), ret(126, 48, 30, 16, 4, C.verde), ret(76, 70, 80, 16, 4, C.verm)),
  relu: traco("M36 82 L110 82 L176 26", C.aqua, 6),
  camada: juntar(
    juntar(
      ...[26, 56, 86].map((y) =>
        juntar(linha(60, y, 156, 38, C.verde, 2), linha(60, y, 156, 76, C.verm, 2), circ(60, y, 8, "#FFFFFF", { stroke: C.cinza, strokeWidth: 2 })),
      ),
    ),
    neuronio(156, 38, 14, null, 3),
    neuronio(156, 76, 14, null, 3),
  ),
  sigmoide: traco("M36 88 C100 88 112 24 180 24", C.aqua, 6),
  erro: juntar(
    ret(36, 50, 146, 10, 5, C.aquaF, { stroke: C.aqua }),
    circ(44, 55, 8, "#FFFFFF", { stroke: C.azul, strokeWidth: 3 }),
    circ(116, 55, 8, C.texto),
    linha(44, 78, 116, 78, "#E5484D", 4),
  ),
  gradiente: seta(176, 56, 44, 56, C.aquaT, 6),
  "taxa-de-aprendizado": juntar(
    linha(50, 56, 170, 56, C.cinza, 6),
    circ(50, 56, 17, C.aqua),
    circ(170, 56, 17, "#FFFFFF", { stroke: C.aqua, strokeWidth: 4 }),
    seta(150, 88, 72, 88, C.aquaT, 5),
  ),
  epoca: traco("M40 24 C56 84 90 86 182 88", "#E5484D", 5),
};

export function ProgressoDaTrilha() {
  const progresso = useProgresso();
  const feitos = tutoriais.filter((t) => progresso[t.slug]?.concluido).length;
  return (
    <div className="w-full max-w-[200px]">
      <p className="text-right text-[13px] leading-4 font-medium text-text-muted">
        {feitos} de {tutoriais.length} concluídos
      </p>
      <div
        className="mt-2 h-1.5 rounded-full bg-[#E5E5EA]"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={tutoriais.length}
        aria-valuenow={feitos}
        aria-label="Tutoriais concluídos"
      >
        <div className="h-full rounded-full bg-aqua transition-[width] duration-500" style={{ width: `${(feitos / tutoriais.length) * 100}%` }} />
      </div>
    </div>
  );
}

export function Trilha() {
  const progresso = useProgresso();
  // o cartão "da vez" é o primeiro que ainda não foi concluído
  const daVez = tutoriais.find((t) => !progresso[t.slug]?.concluido)?.slug;
  return grupos.map((g, gi) => (
    <section key={g.nome} className={gi ? "mt-[27px]" : "mt-[37px]"} aria-labelledby={`grupo-${gi}`}>
      <h3 id={`grupo-${gi}`} className="text-[22px] leading-7 font-semibold">
        {g.nome}
      </h3>
      <p className="text-[15px] leading-6 text-text-muted">{g.resumo}</p>
      <ol className="mt-[15px] grid gap-[25px] sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5">
        {g.tutoriais.map((t, i) => {
          const p = progresso[t.slug];
          const concluido = Boolean(p?.concluido);
          const comecado = !concluido && (p?.passo ?? 1) > 1;
          const atual = t.slug === daVez;
          return (
            <li key={t.slug} className="relative">
              {/* fio até o próximo, só quando estão lado a lado */}
              {i < g.tutoriais.length - 1 && (
                <span aria-hidden className="absolute top-[69px] -right-[25px] hidden w-[25px] border-t-2 border-dashed border-[#8E8E93] xl:block" />
              )}
              <Link
                href={comecado ? `/tutoriais/${t.slug}?passo=${p!.passo}` : `/tutoriais/${t.slug}`}
                className={`flex h-[218px] flex-col rounded-[20px] p-[9px] -outline-offset-1 transition-colors focus-visible:outline-2 focus-visible:outline-focus ${
                  atual ? "bg-aqua-50 outline-2 outline-aqua" : "bg-bg-subtle outline-1 outline-[#EAEAED] hover:outline-black/20"
                }`}
              >
                <svg viewBox="0 0 218 112" className="h-28 w-full rounded-[14px] bg-white" aria-hidden>
                  {MINIATURAS[t.slug]}
                </svg>
                <h4 className="mt-[18px] px-[9px] text-[17px] leading-[22px] font-semibold">{t.titulo}</h4>
                <div className="mt-auto flex h-[27px] items-center justify-between pr-[7px] pb-1 pl-[9px] text-[13px]">
                  <span className="text-text-subtle">
                    {t.numero} · {t.minutos} min
                  </span>
                  {concluido ? (
                    <span className="pr-0.5 font-semibold text-[#0B8A5F]">✓ feito</span>
                  ) : atual ? (
                    <span className="flex h-[27px] items-center rounded-full bg-aqua px-3 text-xs font-semibold text-aqua-on">
                      {comecado ? "Continuar →" : "Começar →"}
                    </span>
                  ) : null}
                </div>
              </Link>
            </li>
          );
        })}
        {gi === grupos.length - 1 && (
          <li>
            <Link
              href={`/tutoriais/${historia.slug}`}
              className="flex h-[218px] flex-col rounded-[20px] border border-dashed border-[#C7C7CC] bg-white p-2 transition-colors hover:border-black/40"
            >
              <span className="flex h-28 items-center justify-center pt-4">
                <Aqua unidade={6} />
              </span>
              <h4 className="mt-[18px] px-[9px] text-[17px] leading-[22px] font-semibold">{historia.titulo}</h4>
              <p className="mt-auto h-[27px] px-[9px] pb-1 text-[13px] leading-[23px] text-text-subtle">extra · {historia.minutos} min</p>
            </Link>
          </li>
        )}
      </ol>
    </section>
  ));
}
