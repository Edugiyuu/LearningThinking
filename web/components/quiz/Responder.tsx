"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { AquaAnimada } from "@/components/aqua-animada";
import { AQUA, OLHO, PORTA, Pixels, type Celula } from "@/components/mascote";
import { lerNumero, semearTexto } from "@/lib/quiz/numeros";
import { NOME_DIRECAO, type Direcao, type Pergunta, type Resposta } from "@/lib/quiz/perguntas";
import { BAGUNCA, ordemBagunceira } from "@/lib/quiz/powerups";
import { nomeLinha } from "@/lib/quiz/rede-quiz";
import { LETRAS, useAgora } from "./comum";
import { MiniRede, Termometro } from "./RedeDesenho";

/** A cor, a Aqua com o que ela disse e o termômetro: o que a pergunta mostra no projetor. */
/** `projetado`: no projetor do professor o cartão ocupa a altura das alternativas, com a cor grande (ADR-0035, C6; P3a no Figma). */
export function VisualDaPergunta({ p, projetado = false }: { p: Pergunta; projetado?: boolean }) {
  if (!p.amostra && !p.termometro && !p.fala) return null;
  return (
    <div
      className={`flex flex-col rounded-[20px] border border-black/[.08] bg-[#FAFAFA] ${
        projetado ? "h-full justify-center gap-10 p-8 lg:p-10" : "gap-4 p-4 sm:p-6"
      }`}
    >
      {(p.amostra || p.fala) && (
        <div className={`flex items-center ${projetado ? `gap-8 ${p.fala ? "" : "justify-center"}` : "gap-4"}`}>
          {p.amostra && (
            <div className="flex flex-col items-center gap-1">
              <span className={`block rounded-xl border border-black/10 ${projetado ? (p.fala ? "size-32 rounded-2xl" : "size-48 rounded-3xl") : "size-20"}`} style={{ background: p.amostra.cor }} />
              {p.amostra.nome && <span className={projetado ? "mt-1 text-lg text-text-muted" : "text-xs text-text-muted"}>{p.amostra.nome}</span>}
            </div>
          )}
          {p.fala && (
            <>
              <AquaAnimada momento="esperando" unidade={projetado ? 6 : 4} rotulo="A Aqua" className="shrink-0" />
              <span className={`rounded-2xl border border-black/10 bg-white font-bold ${projetado ? "px-6 py-4 text-3xl" : "px-4 py-3 text-xl"}`}>{p.fala}</span>
            </>
          )}
        </div>
      )}
      {p.termometro && <Termometro saida={p.termometro.saida} objetivo={p.termometro.objetivo} />}
    </div>
  );
}

/** A frase curta da tela do aluno: o que ele faz aqui (a pergunta inteira está no projetor). */
export function oQueResponder(p: Pergunta): string {
  const f = p.forma;
  if (f.tipo === "linha") return `A linha ${nomeLinha(f.linha)} deve…`;
  if (f.tipo === "alternativas") return `Escolha ${LETRAS.slice(0, f.opcoes.length - 1).join(", ")} ou ${LETRAS[f.opcoes.length - 1]}: as mesmas letras do projetor.`;
  const r = f.rotulo.startsWith("Soma") ? `a ${f.rotulo.toLowerCase()}` : f.rotulo.charAt(0).toLowerCase() + f.rotulo.slice(1);
  return `Digite ${r}`;
}

const DIRECOES: Direcao[] = ["sobe", "desce", "nao-muda"];

/** A Aqua bagunceira de outro aluno nesta tela (PU3): de quem é e quando a pergunta apareceu aqui. */
export type Bagunca = { de: string; chave: string; apareceu: number };

/** Quanto falta (s) para a Aqua bagunceira parar de trocar. */
export function faltaDaBagunca(b: Bagunca, agora: number) {
  return Math.max(0, Math.ceil((BAGUNCA.aCadaMs * BAGUNCA.trocas - (agora - b.apareceu)) / 1000));
}

/**
 * A ordem dos botões com a Aqua bagunceira (PU3): a cada 5 s duas trocam de lugar, por 15 s.
 * As letras ficam no lugar; o que muda é o texto (e o que o clique manda continua sendo a alternativa).
 */
function useOrdem(quantas: number, bagunca: Bagunca | undefined) {
  const agora = useAgora(250);
  if (!bagunca) return { ordem: Array.from({ length: quantas }, (_, i) => i), passo: 0 };
  const passo = Math.max(0, Math.min(BAGUNCA.trocas, Math.floor((agora - bagunca.apareceu) / BAGUNCA.aCadaMs)));
  return { ordem: ordemBagunceira(quantas, semearTexto(bagunca.chave), passo), passo };
}

/** A Aqua bagunceira empurrando (10 x 6, olhando para os botões), com os riscos de velocidade. */
const AQUA_EMPURRANDO: Celula[] = [
  [1, 0, 8, 5, AQUA],
  [4, 1, 1, 2, OLHO],
  [7, 1, 1, 2, OLHO],
  [0, 2, 1, 1, PORTA],
  [9, 2, 1, 1, PORTA],
  [2, 5, 1, 1, AQUA],
  [7, 5, 1, 1, AQUA],
];

/**
 * Quando a ordem muda, os botões que trocaram entram de lado e a Aqua aparece empurrando ao lado
 * do primeiro deles, com ⇅ do outro lado (GSAP; some sozinha).
 */
function useEmpurrao(passo: number, ordem: number[]) {
  const lista = useRef<HTMLDivElement>(null);
  const antes = useRef(ordem);
  useLayoutEffect(() => {
    const anterior = antes.current;
    antes.current = ordem;
    const raiz = lista.current;
    if (!raiz || passo === 0 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const mudaram = ordem.map((o, i) => (o !== anterior[i] ? i : -1)).filter((i) => i >= 0);
    if (mudaram.length === 0) return;
    const linhas = mudaram.map((i) => raiz.querySelector<HTMLElement>(`[data-pos="${i}"]`)).filter((x): x is HTMLElement => !!x);
    const aqua = raiz.querySelector("[data-empurra]");
    const ctx = gsap.context(() => {
      const tl = gsap.timeline();
      tl.from(linhas, { x: -28, duration: 0.35, ease: "back.out(2)", stagger: 0.06 }, 0);
      if (aqua && linhas[0]) {
        tl.set(aqua, { autoAlpha: 1, y: linhas[0].offsetTop + linhas[0].offsetHeight / 2 }, 0);
        tl.from(aqua, { x: -40, duration: 0.3, ease: "power2.out" }, 0);
        tl.to(aqua, { autoAlpha: 0, duration: 0.2 }, 1.2);
      }
    }, raiz);
    return () => ctx.revert();
    // só quando a ordem muda (o passo)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [passo]);
  return lista;
}

function Empurrando() {
  return (
    <span data-empurra aria-hidden className="pointer-events-none invisible absolute top-0 -left-16 hidden -translate-y-1/2 items-center gap-1 opacity-0 sm:flex">
      <Pixels celulas={AQUA_EMPURRANDO} colunas={10} linhas={6} unidade={5} />
    </span>
  );
}

const DICA_DA_BAGUNCA = "As alternativas trocam de lugar. A letra do projetor pode não bater: leia o texto.";

/**
 * Como o aluno responde, no computador dele (D3a, D3b e D3c do Figma): os botões A, B, C…; a
 * mini-rede com o lugar da resposta e o campo; ou a mini-rede com a linha e Subir, Descer, Não mudar.
 * Alternativa e linha mandam na hora; número tem o botão Enviar.
 * `bagunca`: a Aqua bagunceira de outro aluno troca os botões de lugar (PU3).
 */
export function Responder({ p, desligado, onResponder, bagunca }: { p: Pergunta; desligado: boolean; onResponder: (r: Resposta) => void; bagunca?: Bagunca }) {
  const [valor, setValor] = useState("");
  const [aviso, setAviso] = useState<string | null>(null);
  const campo = useRef<HTMLInputElement>(null);
  const f = p.forma;
  const quantas = f.tipo === "alternativas" ? f.opcoes.length : f.tipo === "linha" ? 3 : 0;
  const { ordem, passo } = useOrdem(quantas, f.tipo === "numero" ? undefined : bagunca);
  const lista = useEmpurrao(passo, ordem);

  useEffect(() => {
    if (f.tipo === "numero" && !desligado) campo.current?.focus({ preventScroll: true });
  }, [f.tipo, desligado]);

  const enviarNumero = () => {
    const n = lerNumero(valor);
    if (n === null) return setAviso("Digite um número. Use vírgula; pode ser negativo (−).");
    onResponder({ tipo: "numero", valor: n });
  };

  if (f.tipo === "alternativas")
    return (
      <div ref={lista} className="relative flex flex-col gap-3">
        {bagunca && <Empurrando />}
        {ordem.map((qual, i) => (
          <button
            key={i}
            data-pos={i}
            type="button"
            disabled={desligado}
            onClick={() => onResponder({ tipo: "alternativa", indice: qual })}
            className="flex min-h-20 items-center gap-5 rounded-2xl border-2 border-black/10 bg-white px-5 py-4 text-left text-xl font-semibold hover:border-aqua-ink hover:bg-aqua-50 disabled:opacity-50 disabled:hover:border-black/10 disabled:hover:bg-white"
          >
            <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-text text-2xl font-bold text-white">{LETRAS[i]}</span>
            {f.opcoes[qual].texto}
          </button>
        ))}
        <p className="text-sm text-text-muted">{bagunca ? DICA_DA_BAGUNCA : "Clique numa resposta. Não dá para mudar depois."}</p>
      </div>
    );

  if (f.tipo === "linha")
    return (
      <div className="flex flex-col gap-5">
        <div className="rounded-[20px] border border-black/[.08] bg-[#FAFAFA] p-4">
          <MiniRede linha={f.linha} />
        </div>
        <div ref={lista} className="relative grid gap-3 sm:grid-cols-3" role="group" aria-label="O número do peso deve">
          {bagunca && <Empurrando />}
          {ordem.map((qual, i) => [i, DIRECOES[qual]] as const).map(([i, dir]) => (
            <button
              key={i}
              data-pos={i}
              type="button"
              disabled={desligado}
              onClick={() => onResponder({ tipo: "linha", escolha: dir })}
              className="flex h-20 items-center justify-center gap-3 rounded-2xl border-2 border-black/10 bg-white text-xl font-bold hover:border-aqua-ink hover:bg-aqua-50 disabled:opacity-50 disabled:hover:border-black/10 disabled:hover:bg-white"
            >
              <span aria-hidden className="text-2xl">{dir === "sobe" ? "↑" : dir === "desce" ? "↓" : "="}</span>
              {NOME_DIRECAO[dir]}
            </button>
          ))}
        </div>
        {bagunca && <p className="text-sm text-text-muted">{DICA_DA_BAGUNCA}</p>}
      </div>
    );

  return (
    <div className="flex flex-col gap-5">
      {f.alvo && (
        <div className="rounded-[20px] border border-black/[.08] bg-[#FAFAFA] p-4">
          <MiniRede neuronio={f.alvo.id} />
        </div>
      )}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="flex flex-1 flex-col gap-1.5 text-sm font-semibold text-text-muted">
          {f.rotulo}
          <input
            ref={campo}
            inputMode="decimal"
            autoComplete="off"
            value={valor}
            disabled={desligado}
            onChange={(e) => {
              setValor(e.target.value.replace(/[^0-9,.\-−]/g, "").slice(0, 8));
              setAviso(null);
            }}
            onKeyDown={(e) => e.key === "Enter" && enviarNumero()}
            placeholder="0,00"
            className="h-16 rounded-2xl border-2 border-aqua-ink px-5 text-3xl font-bold text-text tabular-nums outline-none focus:ring-4 focus:ring-aqua/30"
          />
        </label>
        <button
          type="button"
          disabled={desligado || valor.trim() === ""}
          onClick={enviarNumero}
          className="h-16 rounded-full bg-text px-12 text-lg font-bold text-white hover:opacity-90 disabled:opacity-30"
        >
          Enviar
        </button>
      </div>
      <p className="text-[15px] text-text-muted">Use vírgula e arredonde em 2 casas (0,36); pode ser negativo (−). Enter também envia.</p>
      {aviso && <p className="text-sm font-semibold text-[#B84040]">{aviso}</p>}
    </div>
  );
}
