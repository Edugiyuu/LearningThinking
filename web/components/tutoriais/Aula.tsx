"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Aqua } from "@/components/mascote";
import { salvarProgresso } from "@/lib/progresso-tutoriais";
import { abrirProjeto, projetoBasico } from "@/lib/projetos";
import { proximoTutorial, type Teste, type Tutorial } from "@/lib/tutoriais";
import { ehAnimado, type Apoio } from "./cena";
import { TELAS } from "./cenas";
import { C, aquaComLampada, juntar, textoMeio } from "./desenho";
import { Moldura, PalcoAnimado, PalcoParado, type MovimentoDoPalco } from "./PalcoDoPasso";

// Uma aula (ADR-0044), igual aos quadros da página "Tutoriais · um conceito por vez" do Figma:
// o palco à esquerda; à direita, título, uma frase e no máximo um quadro de apoio.
// Num passo animado, cada clique em Próximo mostra uma parte da cena, no ritmo do aluno.
// As setas do teclado também avançam. O passo fica na URL (?passo=3) e o progresso, no navegador.

const BOTAO = "flex h-12 items-center justify-center rounded-full px-5 text-[15px] whitespace-nowrap transition-[opacity,background-color]";
const CLARO = `${BOTAO} border border-[#D9D9DC] bg-white font-medium hover:bg-black/[.03] disabled:pointer-events-none disabled:opacity-40`;
const ESCURO = `${BOTAO} bg-text font-semibold text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40`;
const AQUA = `${BOTAO} bg-aqua font-semibold text-aqua-on hover:opacity-90`;

export default function Aula({ tutorial, passoInicial }: { tutorial: Tutorial; passoInicial: number }) {
  const telas = TELAS[tutorial.slug];
  const total = telas.passos.length + (tutorial.teste ? 1 : 0);
  const [passo, setPasso] = useState(() => Math.min(Math.max(1, passoInicial), total));
  const [parte, setParte] = useState(0);
  const [voltando, setVoltando] = useState(false); // entrou no passo pelo Anterior
  const [escolha, setEscolha] = useState<number | null>(null);
  const atual = telas.passos[passo - 1]; // undefined = o teste
  const animado = atual && ehAnimado(atual) ? atual : undefined;
  const partes = animado?.partes.length ?? 1;
  const teste = atual ? undefined : tutorial.teste;
  const acertou = escolha !== null && Boolean(teste?.opcoes[escolha]?.certa);
  const proximo = proximoTutorial(tutorial.slug);
  const router = useRouter();

  function irPara(n: number, peloFim = false) {
    const novo = Math.min(Math.max(1, n), total);
    if (novo === passo) return;
    setPasso(novo);
    const p = telas.passos[novo - 1];
    setParte(peloFim && p && ehAnimado(p) ? p.partes.length - 1 : 0);
    setVoltando(peloFim);
    setEscolha(null);
  }

  const palcoAnimado = useRef<MovimentoDoPalco>(null);
  function avancar() {
    if (palcoAnimado.current?.terminar()) return; // clicou no meio do movimento: vai para o fim dele
    if (parte < partes - 1) setParte(parte + 1);
    else irPara(passo + 1);
  }
  function voltar() {
    if (parte > 0) setParte(parte - 1);
    else irPara(passo - 1, true);
  }

  // abre o projeto básico que já existe; sem ele, vai criar um (ADR-0035, B6)
  function abrirLaboratorio() {
    const basico = projetoBasico();
    if (!basico) return router.push("/novo-projeto");
    abrirProjeto(basico.id);
    router.push("/laboratorio");
  }

  // Guarda onde o aluno parou e deixa o passo na URL, para recarregar sem perder o lugar
  useEffect(() => {
    if (tutorial.teste) salvarProgresso(tutorial.slug, { passo, concluido: acertou });
    window.history.replaceState(null, "", `?passo=${passo}`);
  }, [tutorial, passo, acertou]);

  useEffect(() => {
    function tecla(e: KeyboardEvent) {
      if ((e.target as HTMLElement).closest("input, textarea, select, [contenteditable]")) return; // o controle usa as setas
      if (e.repeat) return; // tecla presa não atropela as partes
      if (e.key === "ArrowRight" && atual) avancar();
      if (e.key === "ArrowLeft") voltar();
    }
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  });

  // cada passo entra com uma fusão curta; o movimento que explica é o da cena
  const palco = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const entrada = gsap.from(palco.current!.children, { opacity: 0, duration: 0.35, ease: "power1.out", clearProps: "opacity" });
    return () => {
      entrada.revert();
    };
  }, [passo, acertou]);

  const frase = atual ? (ehAnimado(atual) ? atual.quadros[atual.partes[parte]].frase : atual.frase) : "";
  const mostraApoio = atual?.apoio && parte === partes - 1;

  return (
    <div className="flex min-h-screen flex-col lg:h-dvh lg:min-h-0">
      <header className="grid h-16 shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-4 border-b border-[#EFEFF1] px-4 sm:px-8">
        <Link href="/tutoriais" className="text-sm whitespace-nowrap text-text-muted hover:text-text" aria-label="Voltar para os tutoriais">
          ← <span className="hidden sm:inline">Tutoriais</span>
        </Link>
        <div className="flex min-w-0 flex-col items-center gap-[9px] pt-[3px]">
          <p className="max-w-full truncate text-[15px] leading-[18px] font-semibold">
            {tutorial.numero} · {tutorial.titulo}
          </p>
          <ol className="flex gap-1.5" aria-label={`Passo ${passo} de ${total}`}>
            {Array.from({ length: total }, (_, i) => (
              <li key={i} className="flex">
                <button
                  type="button"
                  onClick={() => irPara(i + 1)}
                  aria-label={`Ir para o passo ${i + 1}`}
                  aria-current={i + 1 === passo ? "step" : undefined}
                  className={`relative block h-1 w-6 rounded-full transition-colors after:absolute after:-inset-y-2.5 after:inset-x-0 sm:w-10 ${i < passo - 1 ? "bg-aqua" : "bg-[#E5E5EA] hover:bg-black/20"}`}
                >
                  {/* o traço do passo atual enche a cada parte */}
                  {i === passo - 1 && (
                    <span className="block h-full rounded-full bg-aqua transition-[width] duration-300" style={{ width: `${((parte + 1) / partes) * 100}%` }} />
                  )}
                </button>
              </li>
            ))}
          </ol>
        </div>
        <Link href="/" className="justify-self-end" aria-label="LearningThinking, início">
          <Aqua unidade={4} />
        </Link>
      </header>

      <main className="mx-auto grid w-full max-w-[1440px] flex-1 gap-6 px-4 py-4 sm:px-8 lg:min-h-0 lg:grid-cols-[minmax(0,1fr)_476px] lg:gap-10 lg:py-8">
        <section ref={palco} aria-label="Visualização" className="min-w-0 overflow-hidden rounded-[24px] bg-bg-subtle lg:min-h-0">
          {!atual ? (
            <Moldura
              key={acertou ? "certo" : "teste"}
              rotulo={acertou ? "A Aqua contente, com a lâmpada acesa" : "O desenho da pergunta"}
              desenho={acertou ? juntar(aquaComLampada(), textoMeio(430, 630, `Você entendeu ${artigo(tutorial.titulo)}.`, 28, C.texto, 600)) : telas.teste?.()}
            />
          ) : ehAnimado(atual) ? (
            <PalcoAnimado key={passo} ref={palcoAnimado} passo={atual} ate={atual.partes[parte]} prontoAoEntrar={voltando} onRecomecar={() => setParte(0)} />
          ) : (
            <PalcoParado key={passo} passo={atual} />
          )}
        </section>

        <section className="flex min-w-0 flex-col lg:min-h-0">
          <div className="flex flex-col lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
            <p className="text-[13px] leading-[16px] font-semibold text-aqua-ink">
              Passo {passo} de {total} · {atual ? atual.assunto : "Teste rápido"}
            </p>
            {atual ? (
              <>
                <h1 className="mt-3.5 text-[30px] leading-[1.22] font-semibold tracking-[-0.02em] sm:text-4xl sm:leading-[44px]">{atual.titulo}</h1>
                <p aria-live="polite" className="mt-[10px] min-h-32 pr-4 text-[21px] leading-8 text-text-muted">
                  <ComTermos texto={frase} />
                </p>
                {mostraApoio && <QuadroDeApoio apoio={atual.apoio!} />}
              </>
            ) : (
              teste && <TesteRapido teste={teste} escolha={escolha} onEscolha={setEscolha} />
            )}
          </div>

          <nav className={`mt-8 flex shrink-0 justify-between gap-2 lg:mt-0 lg:pt-4 lg:pb-2 ${acertou ? "max-sm:flex-col-reverse" : ""}`}>
            {acertou ? (
              <>
                <button type="button" className={CLARO} onClick={abrirLaboratorio}>
                  Abrir o laboratório
                </button>
                <Link className={`${AQUA} sm:min-w-[230px]`} href={proximo ? `/tutoriais/${proximo.slug}` : "/tutoriais"}>
                  {proximo ? `Próximo: ${proximo.titulo} →` : "Voltar aos tutoriais →"}
                </Link>
              </>
            ) : (
              <>
                {total > 1 && (
                  <button type="button" className={`${CLARO} min-w-32`} disabled={passo === 1 && parte === 0} onClick={voltar}>
                    ← Anterior
                  </button>
                )}
                {passo < total ? (
                  <button type="button" className={`${ESCURO} min-w-[127px]`} onClick={avancar}>
                    Próximo →
                  </button>
                ) : teste ? (
                  // só segue depois de acertar o teste
                  <button type="button" className={ESCURO} disabled title="Responda o teste primeiro">
                    {proximo ? "Próximo tutorial →" : "Concluir ✓"}
                  </button>
                ) : (
                  <Link className={`${ESCURO} ml-auto min-w-[127px]`} href="/tutoriais">
                    Concluir ✓
                  </Link>
                )}
              </>
            )}
          </nav>
        </section>
      </main>
    </div>
  );
}

/** Texto com o **termo novo** em destaque. */
function ComTermos({ texto }: { texto: string }) {
  return texto.split("**").map((t, i) =>
    i % 2 ? (
      <b key={i} className="font-semibold text-aqua-ink">
        {t}
      </b>
    ) : (
      t
    ),
  );
}

function QuadroDeApoio({ apoio }: { apoio: Apoio }) {
  if (apoio.tipo === "quemQuiser")
    return (
      <details className="group mt-8 rounded-2xl border border-[#E0E0E3] bg-white">
        <summary className="flex h-[60px] cursor-pointer list-none items-center gap-[11px] px-[21px] text-[15px] font-semibold [&::-webkit-details-marker]:hidden">
          <svg width={9} height={13} viewBox="0 0 9 13" className="transition-transform group-open:rotate-90" aria-hidden>
            <path d="M0 0 L9 6.5 L0 13 Z" fill="currentColor" />
          </svg>
          {apoio.titulo}
        </summary>
        <div className="space-y-2 px-[21px] pb-5 text-[17px] leading-[26px]">
          {apoio.linhas.map((l) => (
            <p key={l}>
              <ComTermos texto={l} />
            </p>
          ))}
        </div>
      </details>
    );
  const dia = apoio.tipo === "dia";
  return (
    <div className={`mt-8 rounded-2xl pt-[21px] pr-11 pb-[17px] pl-5 ${dia ? "bg-aqua-50" : "bg-[#FFF7E6]"}`}>
      <p className={`flex items-center gap-2.5 text-[13px] leading-4 font-semibold ${dia ? "text-aqua-ink" : "text-[#8A5A00]"}`}>
        {dia && (
          // laranja e azul: a tarefa do laboratório
          <svg width={20} height={12} viewBox="0 0 5 3" shapeRendering="crispEdges" aria-hidden>
            <rect width={2} height={3} fill="#FF8C00" />
            <rect x={3} width={2} height={3} fill="#378ADD" />
          </svg>
        )}
        {dia ? "No dia a dia" : apoio.titulo}
      </p>
      <p className={`mt-1.5 text-[17px] leading-[26px] ${dia ? "" : "text-[#5C3D00]"}`}>{apoio.texto}</p>
    </div>
  );
}

function TesteRapido({ teste, escolha, onEscolha }: { teste: Teste; escolha: number | null; onEscolha: (i: number) => void }) {
  const escolhida = escolha === null ? undefined : teste.opcoes[escolha];
  const acertou = Boolean(escolhida?.certa);
  return (
    <>
      <h1 className="mt-4 text-[24px] leading-[1.29] font-semibold sm:text-[28px] sm:leading-9">{teste.pergunta}</h1>
      <div className="mt-6 space-y-3" role="group" aria-label="Respostas">
        {teste.opcoes.map((o, i) => {
          const marcada = escolha === i;
          const estilo = !marcada
            ? "outline-1 outline-[#DEDEE1] hover:outline-black/30 font-medium"
            : o.certa
              ? "outline-2 outline-[#10B981] bg-[#ECFDF5] font-semibold"
              : "outline-2 outline-[#E5484D] bg-[#FEF2F2] font-semibold";
          return (
            <button
              key={o.texto}
              type="button"
              aria-pressed={marcada}
              disabled={acertou && !marcada}
              onClick={() => onEscolha(i)}
              className={`flex min-h-[60px] w-full items-center gap-4 rounded-[14px] px-6 py-3 text-left text-[17px] -outline-offset-1 transition-colors focus-visible:outline-2 focus-visible:outline-focus ${estilo}`}
            >
              {o.cor && <span className="size-8 shrink-0 rounded-lg" style={{ background: o.cor }} />}
              <span className="flex-1">{o.texto}</span>
              {marcada && (
                <span aria-hidden className={`text-lg font-bold ${o.certa ? "text-[#0B8A5F]" : "text-[#C2282D]"}`}>
                  {o.certa ? "✓" : "✕"}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <div aria-live="polite">
        {escolhida && (
          <div className={`mt-6 flex min-h-[104px] items-center gap-5 rounded-2xl px-5 py-4 ${acertou ? "bg-[#ECFDF5]" : "bg-[#FEF2F2]"}`}>
            <span className="shrink-0">
              <Aqua unidade={5} pose={acertou ? "contente" : "normal"} />
            </span>
            <div>
              <p className="text-[17px] leading-6 font-semibold">{escolhida.retorno}</p>
              {escolhida.conta && <p className="mt-1.5 text-base leading-6">{escolhida.conta}</p>}
            </div>
          </div>
        )}
        {acertou && (
          <div className="mt-4 rounded-2xl border-2 border-aqua bg-aqua-50 px-[18px] pt-[19px] pb-3.5">
            <p className="text-[13px] leading-4 font-semibold text-aqua-ink">Agora no laboratório</p>
            <p className="mt-2 text-[15px] leading-6">{teste.noLab}</p>
          </div>
        )}
      </div>
    </>
  );
}

/** "A ReLU" → "a ReLU", para entrar no meio da frase. */
function artigo(titulo: string) {
  return titulo.charAt(0).toLowerCase() + titulo.slice(1);
}
