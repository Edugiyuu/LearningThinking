"use client";

import { useRef, useState } from "react";
import { TAMANHO_DO_CODIGO, normalizarCodigo } from "@/lib/quiz/quiz";

/**
 * P0 · o código da sala em 6 caixas, uma letra por caixa (quadro 284:919 do Figma).
 * - colar o código inteiro (ou um pedaço) preenche as caixas a partir dali;
 * - Backspace numa caixa vazia volta para a anterior e apaga a letra dela;
 * - as setas andam entre as caixas.
 * Quem usa recebe o código já arrumado por `normalizarCodigo` (com buraco, fica mais curto que 6 e não vale).
 */
export function CaixasDoCodigo({ idDoRotulo, inicial, onChange }: { idDoRotulo: string; inicial: string; onChange: (codigo: string) => void }) {
  // `inicial`: o que já estava digitado (voltando do "Criar sala", as caixas mostram o mesmo código de antes)
  const [letras, setLetras] = useState<string[]>(() => Array.from({ length: TAMANHO_DO_CODIGO }, (_, i) => inicial[i] ?? ""));
  const caixas = useRef<(HTMLInputElement | null)[]>([]);

  const focar = (i: number) => {
    const caixa = caixas.current[Math.max(0, Math.min(TAMANHO_DO_CODIGO - 1, i))];
    caixa?.focus();
    caixa?.select();
  };

  const trocar = (novas: string[]) => {
    setLetras(novas);
    onChange(novas.join(""));
  };

  /** Escreve `texto` (já arrumado) a partir da caixa `i` e vai para a caixa depois da última letra. */
  const escrever = (i: number, texto: string) => {
    const novas = [...letras];
    const inicio = texto.length === TAMANHO_DO_CODIGO ? 0 : i; // o código inteiro sempre começa na primeira caixa
    [...texto].slice(0, TAMANHO_DO_CODIGO - inicio).forEach((letra, k) => (novas[inicio + k] = letra));
    trocar(novas);
    focar(inicio + texto.length);
  };

  return (
    <div role="group" aria-labelledby={idDoRotulo} className="grid grid-cols-6 gap-2 sm:flex sm:gap-[10px]">
      {letras.map((letra, i) => (
        <input
          key={i}
          ref={(el) => {
            caixas.current[i] = el;
          }}
          value={letra}
          aria-label={`Letra ${i + 1} de ${TAMANHO_DO_CODIGO}`}
          autoCapitalize="characters"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          onFocus={(e) => e.target.select()}
          onChange={(e) => {
            const texto = normalizarCodigo(e.target.value);
            if (texto.length === 0) {
              if (e.target.value) return; // um traço ou espaço não apaga a letra que estava ali
              const novas = [...letras];
              novas[i] = "";
              trocar(novas);
              return;
            }
            // digitou numa caixa que já tinha letra: fica a letra nova
            if (letra && texto.length === 2) escrever(i, texto[0] === letra ? texto[1] : texto[0]);
            else escrever(i, texto);
          }}
          onPaste={(e) => {
            e.preventDefault();
            const texto = normalizarCodigo(e.clipboardData.getData("text"));
            if (texto) escrever(i, texto);
          }}
          onKeyDown={(e) => {
            if (e.key === "Backspace" && !letra && i > 0) {
              e.preventDefault();
              const novas = [...letras];
              novas[i - 1] = "";
              trocar(novas);
              focar(i - 1);
            } else if (e.key === "ArrowLeft") {
              e.preventDefault();
              focar(i - 1);
            } else if (e.key === "ArrowRight") {
              e.preventDefault();
              focar(i + 1);
            }
          }}
          className="h-14 w-full min-w-0 rounded-xl border border-[#D2D2D7] bg-white text-center text-[28px] font-bold text-text caret-aqua-ink outline-none focus:border-2 focus:border-aqua-ink sm:h-[70px] sm:w-[62px]"
        />
      ))}
    </div>
  );
}
