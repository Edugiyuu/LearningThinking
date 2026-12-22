"use client";

// Os pedaços de tela dos power-ups (ADR-0040, decisões 19 a 24; PU1, PU1b v2, PU2, os estados das
// caixas e os selos do "Sua vez!" no Figma). Só desenham: quem decide é a aba do professor.

import { useLayoutEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import type { Poderes } from "@/lib/quiz/aluno";
import { NOME_DIRECAO, textoDaResposta, type Pergunta, type Resposta } from "@/lib/quiz/perguntas";
import { CAIXAS, NOME_POWERUP, PERDE_NO_DOBRO, type PowerUp } from "@/lib/quiz/powerups";
import type { Revelada } from "@/lib/quiz/sala";
import { AquaDaAnimacao } from "./cenas/AquaDaAnimacao";
import { LETRAS } from "./comum";

export const COR_DO_PODER: Record<PowerUp, { fundo: string; borda: string; simbolo: string }> = {
  dobro: { fundo: "#FFF4E8", borda: "#CE6A1F", simbolo: "×2" },
  suavez: { fundo: "#E6F8FA", borda: "#0E7C86", simbolo: "!" },
};

export const EFEITO_DO_PODER: Record<PowerUp, string> = {
  dobro: `acertou ×2 · errou −${PERDE_NO_DOBRO}`,
  suavez: "um colega sorteado responde antes da turma",
};

/** O cartão do power-up que acabou de cair (J6 do ALUNO v3). */
export function CartaoDoPoder({ poder }: { poder: PowerUp }) {
  const c = COR_DO_PODER[poder];
  return (
    <div className="flex w-[320px] max-w-full flex-col items-center rounded-3xl border-[3px] px-6 pt-4 pb-5 text-center" style={{ background: c.fundo, borderColor: c.borda }}>
      <span className="text-[72px] leading-[1.2] font-bold" style={{ color: c.borda }}>
        {c.simbolo}
      </span>
      <span className="text-[26px] font-bold">{NOME_POWERUP[poder]}</span>
      <span className="mt-1 text-base text-text-muted">{EFEITO_DO_PODER[poder]}</span>
    </div>
  );
}

/**
 * As 3 caixas de power-up em cima da Aqua (ALUNO v3, decisão 35). Apagadas durante a pergunta;
 * nas transições, quando dá para usar, ficam numa bandeja com borda em gradiente e um brilho
 * suave na cor do aluno, pulsando devagar. Clicar numa cheia pede ao professor para usar na
 * próxima pergunta (quem decide é a aba do professor). `nova`: a caixa que acabou de ganhar (J6).
 */
export function Inventario({ poderes, cor, onUsar, nova }: { poderes: Poderes; cor: string; onUsar?: (caixa: number) => void; nova?: number }) {
  const { caixas, escolhida, podeUsar } = poderes;
  const destaque = podeUsar && escolhida === null && caixas.length > 0 && !!onUsar;
  const bandeja = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = bandeja.current;
    if (!el || !destaque || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(el, { boxShadow: `0 0 10px 0 ${cor}33` }, { boxShadow: `0 0 22px 2px ${cor}66`, duration: 1.4, ease: "sine.inOut", repeat: -1, yoyo: true });
    });
    return () => ctx.revert();
  }, [destaque, cor]);

  return (
    <section aria-label="Seus power-ups" className="w-fit">
      <div
        ref={bandeja}
        className="flex gap-4 rounded-3xl border-[3px] p-[13px]"
        style={
          destaque
            ? { borderColor: "transparent", background: `linear-gradient(#FAFCFF, #FAFCFF) padding-box, linear-gradient(120deg, ${cor}, #5ED3DB 55%, #8E7CF0) border-box`, boxShadow: `0 0 18px 0 ${cor}47` }
            : { borderColor: "transparent" }
        }
      >
        {Array.from({ length: CAIXAS }, (_, i) => {
          const poder = caixas[i];
          const usada = escolhida === i;
          const apagada = !usada && (escolhida !== null || !podeUsar);
          if (!poder)
            return <span key={i} className={`size-[88px] rounded-2xl border-2 border-[#D2D2D7] bg-white ${apagada ? "opacity-40" : ""}`} aria-label="caixa vazia" />;
          const c = COR_DO_PODER[poder];
          return (
            <button
              key={i}
              type="button"
              disabled={!podeUsar || !onUsar}
              onClick={() => onUsar?.(i)}
              aria-label={usada ? `${NOME_POWERUP[poder]}: vale na próxima pergunta` : `Usar ${NOME_POWERUP[poder]} na próxima pergunta`}
              className={`relative flex size-[88px] flex-col items-center justify-center rounded-2xl enabled:hover:-translate-y-0.5 ${apagada ? "opacity-40" : ""}`}
              style={{ background: c.fundo, border: `${usada ? 3 : nova === i ? 4 : 2}px solid ${usada ? "#1E9E5A" : c.borda}` }}
            >
              {usada && <span className="absolute -top-3 rounded-full bg-[#1E9E5A] px-3 py-0.5 text-xs font-bold text-white">usado</span>}
              {nova === i && <Brilhos />}
              <span className="text-[34px] leading-none font-bold" style={{ color: c.borda }}>
                {c.simbolo}
              </span>
              <span className="mt-2 text-[11px] font-bold">{NOME_POWERUP[poder]}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

/** Os brilhinhos em volta da caixa nova (J6): quadradinhos, como os pixels da Aqua. */
function Brilhos() {
  const pontos: [number, number, number, string][] = [
    [-22, -18, 10, "#F5B82E"],
    [100, -24, 12, "#F5B82E"],
    [106, 32, 10, "#F08A3C"],
    [94, 88, 10, "#F5B82E"],
    [38, -24, 8, "#F08A3C"],
  ];
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0">
      {pontos.map(([x, y, t, c], i) => (
        <span key={i} className="absolute" style={{ left: x - 2, top: y - 2, width: t, height: t, background: c }} />
      ))}
    </span>
  );
}

/** O selo largo em cima das respostas (ALUNO v3): o Dobro ou nada (J2) ou o "Sua vez!" (J9, a turma). */
export function SeloLargo({ poder, children }: { poder: PowerUp; children: ReactNode }) {
  const c = COR_DO_PODER[poder];
  return (
    <p className="w-full rounded-full border-2 px-5 py-2.5 text-center text-[17px] font-bold" style={{ color: c.borda, borderColor: c.borda, background: c.fundo }}>
      {children}
    </p>
  );
}

/** O texto do selo do Dobro ou nada (J2). */
export const TEXTO_DO_DOBRO = `×2 Dobro ou nada · acertou ×2 · errou −${PERDE_NO_DOBRO}`;

/* ---------- O "Sua vez!" (decisão 24; SV1 a SV4, P3s, P3t e P3u no Figma) ---------- */

const TEAL = "#0E7C86";

/** A resposta como aparece para a turma: a letra da alternativa, o número ou Subir/Descer/Não mudar. */
export function respostaCurta(p: Pergunta, r: Resposta): string {
  if (r.tipo === "alternativa") return LETRAS[r.indice] ?? "?";
  if (r.tipo === "linha") return NOME_DIRECAO[r.escolha];
  return textoDaResposta(p, r);
}

/** "Theo respondeu B e errou", "Theo respondeu" (acertou: só isso) ou "Theo não respondeu". */
export function textoDaRevelada(p: Pergunta, x: Revelada): string {
  if (x.como === "errou") return `${x.apelido} respondeu ${respostaCurta(p, x.resposta)} e errou`;
  if (x.como === "respondeu") return `${x.apelido} respondeu`;
  return `${x.apelido} não respondeu`;
}

/** O selo teal do "Sua vez!" na pergunta (tela do aluno e projetor). `apelido`: a Aqua nervosa de quem responde. */
export function SeloDaVez({ texto, apelido, projetado = false }: { texto: string; apelido?: string; projetado?: boolean }) {
  return (
    <p
      className={`flex w-fit items-center gap-3 rounded border font-bold ${projetado ? "px-4 py-2 text-xl" : "px-4 py-1.5 text-[15px]"}`}
      style={{ color: TEAL, borderColor: TEAL, background: COR_DO_PODER.suavez.fundo }}
    >
      {apelido && <AquaDaAnimacao anim="nervosa" apelido={apelido} unidade={2} />}
      {texto}
    </p>
  );
}

/** "✗ Theo": quem marcou essa resposta e errou, do lado do botão riscado. */
export function MarcaDoErro({ apelidos }: { apelidos: string[] }) {
  return <span className="ml-auto shrink-0 text-lg font-bold text-[#B84040]">✗ {apelidos.join(", ")}</span>;
}
