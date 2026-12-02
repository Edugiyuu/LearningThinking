"use client";

// A troca de tela do quiz ao vivo (ADR-0040): em vez de a tela nova aparecer do nada, a tela velha
// some num branco aos poucos e a nova aparece saindo do branco (dip to white). Um véu branco, do
// tamanho da janela, que o GSAP acende e apaga. A tela velha fica na frente até o véu cobrir tudo.

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import gsap from "gsap";

const SOME = 0.3;
const ESPERA = 0.08;
const APARECE = 0.45;

export function TrocaDeTela({ chave, children }: { chave: string; children: ReactNode }) {
  // a última tela de cada chave: quando a chave muda, a velha continua aqui até o branco cobrir
  // com movimento reduzido, troca direto, sem o branco
  const [direto] = useState(() => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [tela, setTela] = useState({ chave, conteudo: children });
  const trocando = !direto && tela.chave !== chave;
  if (!trocando && (tela.chave !== chave || tela.conteudo !== children)) setTela({ chave, conteudo: children });

  const veu = useRef<HTMLDivElement>(null);
  const naTela = useRef(chave);
  useLayoutEffect(() => {
    if (direto || naTela.current === chave) return; // a primeira tela (e a segunda volta do StrictMode) entra sem véu
    naTela.current = chave;
    const tl = gsap
      .timeline()
      .to(veu.current, { autoAlpha: 1, duration: SOME, ease: "power1.in" })
      .call(() => setTela({ chave, conteudo: null }))
      .to(veu.current, { autoAlpha: 0, duration: APARECE, ease: "power1.out" }, `+=${ESPERA}`);
    // aba escondida (o GSAP não anda sem a tela à vista): troca direto, sem o branco
    if (document.visibilityState === "hidden") tl.progress(1);
    // trocou de novo no meio: o véu continua de onde estava
    return () => void tl.kill();
  }, [chave, direto]);

  return (
    <>
      {trocando ? tela.conteudo : children}
      <div ref={veu} aria-hidden className="pointer-events-none fixed inset-0 z-50 bg-bg" style={{ visibility: "hidden", opacity: 0 }} />
    </>
  );
}
