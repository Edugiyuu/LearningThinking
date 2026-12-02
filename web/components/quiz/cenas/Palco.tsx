"use client";

// O palco das cenas (ADR-0040): desenha as Aquas e as coisas do roteiro e monta a timeline do GSAP.
// O GSAP é só o relógio: troca qual quadro aparece, muda as Aquas de lugar, liga o fundo escuro,
// o zoom e o tremor. O desenho em si muda quadro a quadro (todos os quadros de cada Aqua ficam no
// SVG e só um aparece por vez). A cena toca uma vez e para no fim: quem terminou numa animação em
// laço fica nela (o idle), até o professor clicar em "Próxima".

import { memo, useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { tocar } from "../efeitos";
import { ANIMACOES, FPS } from "./quadros";
import { ALT, CHAO, LARG, TOPO_DO_QUADRO, U, celulasDo, type Roteiro } from "./roteiro";

const ESCONDIDO = { visibility: "hidden", opacity: 0 } as const;
/** Onde a câmera aproxima no zoom do contra-ataque (o pixel da cena dobra). */
const CENTRO_DO_ZOOM = `${LARG / 2} 406`;
const NOME_CLARO = "#1D1D1F";
const NOME_ESCURO = "#FFFFFF";

export const Palco = memo(function Palco({
  roteiro,
  parado = false,
  onTexto,
}: {
  roteiro: Roteiro;
  /** movimento reduzido: mostra o fim da cena parado (sem som) */
  parado?: boolean;
  onTexto: (titulo: string, subtitulo: string) => void;
}) {
  const raiz = useRef<SVGSVGElement>(null);

  useLayoutEffect(() => {
    const svg = raiz.current;
    if (!svg) return;
    const ctx = gsap.context(() => {
      const um = (sel: string) => svg.querySelector(sel);
      const todos = (sel: string) => svg.querySelectorAll(sel);
      const ehAtor = (id: string) => roteiro.atores.some((a) => a.id === id);
      const tl = gsap.timeline({ paused: true });
      const tremor = um("[data-tremor]");
      const camera = um("[data-camera]");
      // qual quadro de cada Aqua está aparecendo: a cada troca, só ele some (são 30 trocas por segundo)
      const aparecendo = new Map(roteiro.atores.map((a) => [a.id, a.quadro as string]));

      for (const p of [...roteiro.passos].sort((a, b) => a.t - b.t)) {
        switch (p.tipo) {
          case "quadro": {
            const antes = aparecendo.get(p.ator);
            if (antes === p.q) break;
            tl.set(um(`[data-quadro="${p.ator}|${antes}"]`), { autoAlpha: 0 }, p.t);
            tl.set(um(`[data-quadro="${p.ator}|${p.q}"]`), { autoAlpha: 1 }, p.t);
            aparecendo.set(p.ator, p.q);
            break;
          }
          case "mover": {
            // Aqua: x é a coluna do palco e y sobe/desce (o "pulo"); coisa: x e y andam a partir de onde ela está
            const fora = um(`[data-alvo="${p.alvo}"]`);
            const dentro = ehAtor(p.alvo) ? um(`[data-pulo="${p.alvo}"]`) : fora;
            const vaiX = p.x === undefined ? null : { x: p.x * U };
            const vaiY = { ...(p.y === undefined ? {} : { y: p.y * U }), ...(p.giro === undefined ? {} : { rotation: p.giro, transformOrigin: "50% 50%" }) };
            for (const [el, vars] of [
              [fora, vaiX],
              [dentro, Object.keys(vaiY).length ? vaiY : null],
            ] as const) {
              if (!el || !vars) continue;
              if (p.dur === 0) tl.set(el, vars, p.t);
              else tl.to(el, { ...vars, duration: p.dur, ease: p.ease ?? "power1.inOut" }, p.t);
            }
            break;
          }
          case "mostrar":
          case "esconder":
            tl.set(um(`[data-alvo="${p.alvo}"]`), { autoAlpha: p.tipo === "mostrar" ? 1 : 0 }, p.t);
            break;
          case "crescer":
            tl.fromTo(um(`[data-alvo="${p.alvo}"]`), { scale: 0, svgOrigin: p.origem }, { scale: 1, svgOrigin: p.origem, duration: p.dur, ease: "power3.out", immediateRender: false }, p.t);
            break;
          case "tremer":
            // a câmera treme 4 px (screen shake)
            tl.to(tremor, { x: 4, duration: 0.04, repeat: Math.max(1, Math.round(p.dur / 0.04)), yoyo: true, ease: "none" }, p.t);
            tl.set(tremor, { x: 0 }, p.t + p.dur);
            break;
          case "escuro":
            tl.set(todos("[data-escuro]"), { autoAlpha: p.ligado ? 1 : 0 }, p.t);
            tl.set(svg, { "--nome": p.ligado ? NOME_ESCURO : NOME_CLARO }, p.t);
            break;
          case "buraco": {
            // o buraco abre do meio para as pontas, aos pulinhos (steps), como o resto em pixel
            const buraco = um("[data-buraco]");
            tl.set(buraco, { autoAlpha: 1, scaleX: 0, svgOrigin: `${LARG / 2} 0` }, p.t);
            tl.to(buraco, { scaleX: 1, duration: p.dur, ease: `steps(${Math.max(1, Math.round(p.dur * 30))})` }, p.t);
            tl.set(svg, { "--nome": NOME_ESCURO }, p.t + p.dur / 2);
            tl.set(um("[data-chao]"), { autoAlpha: 0 }, p.t + p.dur);
            break;
          }
          case "zoom":
            tl.set(camera, { scale: p.ligado ? 2 : 1, svgOrigin: CENTRO_DO_ZOOM }, p.t);
            break;
          case "texto":
            tl.call(onTexto, [p.titulo, p.subtitulo], p.t);
            break;
          case "som":
            if (!parado) tl.call(tocar, [p.efeito], p.t);
            break;
        }
      }
      tl.set({}, {}, roteiro.duracao); // a cena dura isso, mesmo que o último passo venha antes

      if (parado) {
        tl.progress(1, false); // os textos do roteiro passam todos, e fica o do fim
        return;
      }
      // o idle: um laço por ator (cada um no seu tamanho), que começa quando a cena acaba e só para
      // quando a tela troca. Com tl.call, como na AquaDaAnimacao: um set dentro de um repeat voltaria
      // ao valor de antes a cada volta.
      const idles = roteiro.atores.flatMap((a) => {
        const ocioso = roteiro.idle(a.id);
        if (!ocioso) return [];
        const { sequencia } = ANIMACOES[ocioso.anim];
        const desenho = (q: string) => um(`[data-quadro="${a.id}|${q}"]`);
        let atual = aparecendo.get(a.id)!;
        const trocar = (q: string) => {
          if (q === atual) return;
          gsap.set(desenho(atual), { autoAlpha: 0 });
          gsap.set(desenho(q), { autoAlpha: 1 });
          atual = q;
        };
        const laco = gsap.timeline({ paused: true, repeat: -1 });
        sequencia.forEach((_, k) => laco.call(trocar, [`${ocioso.anim}:${sequencia[(ocioso.k + k) % sequencia.length]}`], k / FPS));
        laco.to({}, { duration: 1 / FPS }, (sequencia.length - 1) / FPS); // o último desenho também dura 1/30 s
        return [laco];
      });
      tl.eventCallback("onComplete", () => idles.forEach((l) => l.play()));
      tl.play();
    }, svg);
    return () => ctx.revert();
  }, [roteiro, parado, onTexto]);

  const naAqua = (id: string) => roteiro.coisas.filter((c) => c.naAqua === id);
  const daCamada = (camada: "atras" | "frente") => roteiro.coisas.filter((c) => !c.naAqua && (c.camada ?? "frente") === camada);
  const coisa = (c: Roteiro["coisas"][number]) => (
    <g key={c.id} data-alvo={c.id} style={c.escondida ? ESCONDIDO : undefined}>
      {c.desenho}
    </g>
  );

  return (
    <svg
      ref={raiz}
      viewBox={`0 0 ${LARG} ${ALT}`}
      shapeRendering="crispEdges"
      className="block h-auto w-full"
      style={{ "--nome": NOME_CLARO } as React.CSSProperties}
      role="img"
      aria-label={`${roteiro.titulo} ${roteiro.subtitulo}`}
    >
      <defs>
        <clipPath id="palco-recorte">
          <rect width={LARG} height={ALT} rx={24} />
        </clipPath>
      </defs>
      <g clipPath="url(#palco-recorte)">
        <rect width={LARG} height={ALT} fill="#F7F7FA" />
        <rect data-escuro width={LARG} height={ALT} fill="#1D1D1F" style={ESCONDIDO} />
        <g data-tremor>
          <g data-camera>
            <rect data-chao x={0} y={CHAO * U} width={LARG} height={U} fill="#C7C7CC" />
            <rect data-escuro x={0} y={CHAO * U} width={LARG} height={U} fill="#3A3A3C" style={ESCONDIDO} />
            <rect data-buraco x={0} y={(CHAO - 2) * U} width={LARG} height={ALT - (CHAO - 2) * U} fill="#1D1D1F" style={ESCONDIDO} />
            {daCamada("atras").map(coisa)}
            {roteiro.atores.map((a) => (
              <g key={a.id} data-alvo={a.id} transform={`translate(${a.x * U} ${a.palco ? 0 : TOPO_DO_QUADRO})`}>
                <g data-pulo={a.id}>
                  <g data-quadros={a.id}>
                    {roteiro.quadrosDe(a.id).map((q) => (
                      <g key={q} data-quadro={`${a.id}|${q}`} style={q === a.quadro ? undefined : ESCONDIDO}>
                        {celulasDo(q, a.cor, a.espelhado).map(([x, y, w, h, cor], i) => (
                          <rect key={i} x={x * U} y={y * U} width={w * U} height={h * U} fill={cor} />
                        ))}
                      </g>
                    ))}
                  </g>
                  {naAqua(a.id).map(coisa)}
                </g>
                {!a.semNome && (
                  // a titã (palco inteiro) tem o nome no meio, um pouco maior, na mesma linha dos outros;
                  // a sorteada do "Sua vez!" também tem o nome maior, debaixo do holofote
                  <text
                    data-alvo={`${a.id}-nome`}
                    x={a.palco ? LARG / 2 : 15 * U}
                    y={(a.palco ? TOPO_DO_QUADRO : 0) + Math.min(25 * U + 14, ALT - 10 - TOPO_DO_QUADRO)}
                    textAnchor="middle"
                    fontWeight={700}
                    fontSize={a.palco || a.nomeGrande ? 24 : 18}
                    style={{ fill: "var(--nome)" }}
                  >
                    {a.apelido}
                  </text>
                )}
              </g>
            ))}
            {daCamada("frente").map(coisa)}
          </g>
        </g>
      </g>
    </svg>
  );
});
