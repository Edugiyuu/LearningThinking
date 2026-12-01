"use client";

// Os pedaços de tela dos power-ups (ADR-0040, decisões 19 a 24; PU1, PU1b v2, PU2, os estados das
// caixas e os selos do "Sua vez!" no Figma). Só desenham: quem decide é a aba do professor.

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
  dobro: `Acertou: 2× os pontos. Errou: −${PERDE_NO_DOBRO}.`,
  suavez: "Outro aluno, sorteado, responde a próxima pergunta antes da turma. Se errar, todo mundo vê a resposta.",
};

/** O cartão grande do power-up (PU1). */
export function CartaoDoPoder({ poder }: { poder: PowerUp }) {
  const c = COR_DO_PODER[poder];
  return (
    <div className="flex w-full max-w-[500px] flex-col items-center gap-2 rounded-[20px] border-2 px-8 py-7 text-center" style={{ background: c.fundo, borderColor: c.borda }}>
      <span className="text-[80px] leading-none font-bold" style={{ color: c.borda }}>
        {c.simbolo}
      </span>
      <span className="mt-2 text-[28px] font-bold">{NOME_POWERUP[poder]}</span>
      <span className="text-lg text-text-muted">{EFEITO_DO_PODER[poder]} Fica guardado: use numa transição e ele vale para a pergunta seguinte.</span>
    </div>
  );
}

/**
 * O inventário (PU1b v2): 3 caixas no canto da tela de resultado. Clicar numa cheia pede ao
 * professor para usar na próxima pergunta. Os estados: pode usar; usada (selo "usado", as outras
 * apagadas); travado (todas apagadas); cheio (fora da roleta).
 */
export function Inventario({ poderes, onUsar }: { poderes: Poderes; onUsar: (caixa: number) => void }) {
  const { caixas, escolhida, podeUsar } = poderes;
  if (caixas.length === 0 && escolhida === null) return null;
  const dica =
    escolhida !== null ? "Vale na próxima pergunta" : podeUsar ? "Clique num para usar na próxima pergunta" : "Só dá para usar entre as perguntas";
  return (
    <section aria-label="Seus power-ups" className="mx-auto mt-6 w-fit sm:fixed sm:right-20 sm:bottom-12 sm:mt-0">
      <h2 className="text-[15px] font-bold">Seus power-ups</h2>
      <p className="mt-0.5 text-[13px] text-text-muted">{dica}</p>
      <div className="mt-4 flex items-center gap-4">
        {Array.from({ length: CAIXAS }, (_, i) => {
          const poder = caixas[i];
          const usada = escolhida === i;
          const apagada = !usada && (escolhida !== null || !podeUsar);
          if (!poder)
            return <span key={i} className={`size-24 rounded-2xl border-2 border-[#D2D2D7] bg-[#F5F5F7] ${apagada ? "opacity-35" : ""}`} aria-label="caixa vazia" />;
          const c = COR_DO_PODER[poder];
          return (
            <button
              key={i}
              type="button"
              disabled={!podeUsar}
              onClick={() => onUsar(i)}
              aria-label={usada ? `${NOME_POWERUP[poder]}: vale na próxima pergunta` : `Usar ${NOME_POWERUP[poder]} na próxima pergunta`}
              className={`relative flex size-24 flex-col items-center justify-center rounded-2xl enabled:hover:-translate-y-0.5 ${apagada ? "opacity-35" : ""}`}
              style={{ background: c.fundo, border: `${usada ? 3 : 2}px solid ${usada ? "#1E9E5A" : c.borda}` }}
            >
              {usada && <span className="absolute -top-3 rounded-full bg-[#1E9E5A] px-3 py-0.5 text-xs font-bold text-white">usado</span>}
              <span className="text-4xl leading-none font-bold" style={{ color: c.borda }}>
                {c.simbolo}
              </span>
              <span className="mt-2 text-[11px] font-bold">{NOME_POWERUP[poder]}</span>
            </button>
          );
        })}
        {caixas.length >= CAIXAS && escolhida === null && <span className="max-w-24 text-sm font-bold text-text-muted">Cheio: fora da roleta</span>}
      </div>
    </section>
  );
}

/** PU2: o selo do Dobro ou nada na pergunta. */
export function SeloDoDobro() {
  return (
    <p className="w-fit rounded border border-[#CE6A1F] bg-[#FFF4E8] px-4 py-1.5 text-[15px] font-bold text-[#CE6A1F]">
      ×2 Dobro ou nada ativo · acertou: 2× · errou: −{PERDE_NO_DOBRO}
    </p>
  );
}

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
