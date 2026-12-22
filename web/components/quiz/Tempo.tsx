"use client";

// O tempo da pergunta (Emily, 2026-12-21; HOST "tempo no topo" e ALUNO "tempo: a barra em pé" no Figma).
// Até os últimos 5 s nada pisca nem pula: no projetor só o número cinza troca; no aluno a barra desce.
// Aos 5 s o número cresce em vermelho e cinco pontinhos aparecem; a cada segundo um se apaga.
// Todo movimento é GSAP (timeline/tween), nunca transição de CSS.

import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";

const VERMELHO = "#E5736F";
const URGENTE = 5;

const semMovimento = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Os cinco pontinhos: aparecem aos 5 s e um se apaga a cada segundo (na ordem em que estão). */
function usePontinhos(restante: number, urgente: boolean) {
  const raiz = useRef<HTMLSpanElement>(null);
  const acesos = useRef(0);
  useLayoutEffect(() => {
    const pontos = [...(raiz.current?.children ?? [])] as HTMLElement[];
    if (!pontos.length) return;
    const alvo = urgente ? Math.max(0, Math.min(URGENTE, restante)) : 0;
    const antes = acesos.current;
    acesos.current = alvo;
    const ligado = (i: number) => i >= URGENTE - alvo; // os primeiros se apagam primeiro
    if (semMovimento() || antes === alvo) {
      pontos.forEach((p, i) => gsap.set(p, { scale: ligado(i) ? 1 : 0, opacity: ligado(i) ? 1 : 0 }));
      return;
    }
    if (antes === 0) {
      // entram juntos, com um pequeno atraso entre eles
      const entram = pontos.filter((_, i) => ligado(i));
      gsap.fromTo(entram, { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.25, ease: "power2.out", stagger: 0.04 });
      return;
    }
    const apagam = pontos.filter((_, i) => !ligado(i) && i >= URGENTE - antes);
    gsap.to(apagam, { scale: 0, opacity: 0, duration: 0.2, ease: "power1.in" });
  }, [restante, urgente]);
  return raiz;
}

/** Aos 5 s, o número cresce (de `de` até 1) em vermelho, uma vez só. */
function useCresce(urgente: boolean, de: number) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    if (!urgente || !ref.current || semMovimento()) return;
    const t = gsap.fromTo(ref.current, { scale: de }, { scale: 1, duration: 0.35, ease: "back.out(1.4)" });
    return () => {
      t.kill();
    };
  }, [urgente, de]);
  return ref;
}

/** Projetor: o tempo no topo, à direita (o número cinza de 28 px; nos últimos 5 s, 44 px vermelho e os pontinhos). */
export function TempoDoTopo({ restante }: { restante: number }) {
  const urgente = restante <= URGENTE && restante > 0;
  const pontos = usePontinhos(restante, urgente);
  const numero = useCresce(urgente, 28 / 44);
  return (
    <span className="flex items-center gap-4" role="timer" aria-label={`${restante} segundos`}>
      <span ref={pontos} className="flex w-[104px] items-center justify-between" aria-hidden>
        {Array.from({ length: URGENTE }, (_, i) => (
          <span key={i} className="size-4 rounded-full" style={{ background: VERMELHO, opacity: 0, transform: "scale(0)" }} />
        ))}
      </span>
      <span className="flex h-[53px] w-[140px] items-center justify-end">
        <span
          ref={numero}
          className={`origin-right tabular-nums ${urgente ? "text-[44px] font-bold" : "text-[28px] font-semibold text-text-muted"}`}
          style={urgente ? { color: VERMELHO } : undefined}
        >
          {restante} s
        </span>
      </span>
    </span>
  );
}

/**
 * Aluno: a barra em pé na beira do lado da Aqua (8 px), descendo de cima para baixo sem acelerar.
 * Nos últimos 5 s ela fica vermelha, e o número ("4", sem o "s") com os pontinhos em coluna aparece ao
 * lado da placa. Vai dentro do lado da Aqua (que é `relative`); só no computador.
 */
export function TempoDoLado({ restante, total }: { restante: number; total: number }) {
  const urgente = restante <= URGENTE && restante > 0;
  const barra = useRef<HTMLSpanElement>(null);
  const pontos = usePontinhos(restante, urgente);
  const numero = useCresce(urgente, 0.4);

  // a barra anda sem parar: em cada segundo, vai até onde estará no próximo
  useLayoutEffect(() => {
    if (!barra.current) return;
    const agora = total > 0 ? Math.min(1, restante / total) : 0;
    const proximo = total > 0 ? Math.max(0, (restante - 1) / total) : 0;
    if (semMovimento() || restante === 0) {
      gsap.set(barra.current, { height: `${agora * 100}%` });
      return;
    }
    const t = gsap.fromTo(barra.current, { height: `${agora * 100}%` }, { height: `${proximo * 100}%`, duration: 1, ease: "none" });
    return () => {
      t.kill();
    };
  }, [restante, total]);

  useLayoutEffect(() => {
    if (!barra.current) return;
    const cor = urgente || restante === 0 ? VERMELHO : "#0E7C86";
    if (semMovimento()) gsap.set(barra.current, { backgroundColor: cor });
    else gsap.to(barra.current, { backgroundColor: cor, duration: 0.3, ease: "power1.inOut" });
  }, [urgente, restante]);

  return (
    <>
      <span className="absolute inset-y-0 right-0 hidden w-2 bg-[#E5E5EA] lg:block" aria-hidden>
        <span ref={barra} className="absolute inset-x-0 bottom-0 block" style={{ background: "#0E7C86" }} />
      </span>
      <span className="absolute right-0.5 bottom-8 hidden w-20 flex-col items-center gap-2 lg:flex" role="timer" aria-label={`${restante} segundos`}>
        {urgente && (
          <span ref={numero} className="text-[48px] leading-none font-bold tabular-nums" style={{ color: VERMELHO }}>
            {restante}
          </span>
        )}
        <span ref={pontos} className="flex h-[86px] flex-col items-center justify-between" aria-hidden>
          {Array.from({ length: URGENTE }, (_, i) => (
            <span key={i} className="size-3.5 rounded-full" style={{ background: VERMELHO, opacity: 0, transform: "scale(0)" }} />
          ))}
        </span>
      </span>
    </>
  );
}
