"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { AQUA, OLHO, PORTA, Pixels, type Celula } from "@/components/mascote";
import { TopoSite } from "@/components/topo-site";
import { CaixasDoCodigo } from "@/components/quiz/CaixasDoCodigo";
import { codigoValido } from "@/lib/quiz/quiz";

// Quiz ao vivo (ADR-0034): uma aba própria, sem nada do laboratório ("quiz é quiz e lab é lab").
// P0 (quadro 284:919 do Figma, 1440 × 900): dois caminhos, Criar sala (professor) e Entrar numa sala (aluno).
// As medidas são as do quadro: cartões de 520 × 430, 40 px entre eles, o texto centralizado.

const QuizProfessor = dynamic(() => import("@/components/quiz/QuizProfessor"), { ssr: false, loading: () => <div className="min-h-dvh" /> });

// A Aqua do cartão do professor, como no quadro: olhando para o código, com a porta da direita levantada.
// Grade 20 × 14 em células de 6 px (o corpo tem 96 × 60).
const AQUA_DO_CARTAO: Celula[] = [
  [2, 2, 16, 10, AQUA], // corpo
  [7, 4, 2, 4, OLHO],
  [13, 4, 2, 4, OLHO],
  [0, 6, 2, 2, PORTA],
  [18, 0, 2, 2, PORTA],
  [4, 12, 2, 2, AQUA], // perninhas
  [14, 12, 2, 2, AQUA],
];

export default function Quiz() {
  const [professor, setProfessor] = useState(false);
  const [codigo, setCodigo] = useState("");
  const router = useRouter();
  const idDoRotulo = useId();

  if (professor) return <QuizProfessor onVoltar={() => setProfessor(false)} />;

  return (
    <>
      <TopoSite ativo="quiz" />
      <main className="mx-auto flex w-full max-w-[1080px] flex-1 flex-col items-center px-4 pt-10 pb-12 text-center sm:px-6 lg:px-0">
        <p className="flex h-8 w-[168px] items-center justify-center rounded-full border border-aqua/70 bg-aqua/16 text-[13px] text-aqua-ink">Quiz em sala</p>
        <h1 className="mt-1.5 text-[44px] leading-[56px] font-bold sm:text-[64px] sm:leading-[77px]">Quiz ao vivo</h1>
        <p className="mt-3 text-[19px] leading-[26px] text-text-muted">
          O professor projeta a sala e cada aluno responde no seu computador, todos ao mesmo tempo.
          <br className="hidden sm:inline" /> Os números e as cores mudam a cada quiz: não dá para decorar.
        </p>

        <div className="mt-[51px] grid w-full gap-10 text-left lg:grid-cols-2">
          <section className="flex flex-col rounded-[24px] border border-black/[.06] bg-bg-subtle px-6 pt-[37px] pb-[31px] sm:px-[39px] lg:h-[430px]">
            <Cabecalho rotulo="PROFESSOR" titulo="Criar sala" />
            <p className="mt-4 text-base leading-[22px] text-text-muted">
              Escolha o tema, quantas perguntas e o tempo.
              <br />A sala abre nesta aba, com o código bem
              <br className="hidden sm:inline" /> grande para projetar.
            </p>
            <div aria-hidden className="mt-[35px] mb-8 flex items-start justify-center gap-[22px] sm:justify-start sm:pl-[98px]">
              <Pixels celulas={AQUA_DO_CARTAO} colunas={20} linhas={14} unidade={6} />
              <span className="mt-3 flex h-[60px] w-[150px] flex-col rounded-[10px] border border-[#E5E5EA] bg-white pt-[13px] pl-[18px]">
                <span className="text-[13px] leading-4 font-bold text-text-muted">código da sala</span>
                <span className="text-lg leading-[22px] font-bold">K7M2QX</span>
              </span>
            </div>
            <button type="button" onClick={() => setProfessor(true)} className="mt-auto h-[52px] w-full shrink-0 rounded-full bg-text text-base font-bold text-white hover:opacity-90">
              Criar sala
            </button>
          </section>

          <section className="flex flex-col rounded-[24px] border border-aqua/70 bg-aqua/12 px-6 pt-[37px] pb-[31px] sm:px-[39px] lg:h-[430px]">
            <Cabecalho rotulo="ALUNO" titulo="Entrar numa sala" />
            <p className="mt-4 text-base leading-[22px] text-text-muted">
              Digite o código de 6 letras que está
              <br className="hidden sm:inline" /> na tela do professor.
            </p>
            <form
              className="flex flex-1 flex-col"
              onSubmit={(e) => {
                e.preventDefault();
                if (codigoValido(codigo)) router.push(`/quiz/entrar/?codigo=${codigo}`);
              }}
            >
              <p id={idDoRotulo} className="mt-12 text-[13px] leading-4 font-bold text-text-muted">
                Código da sala
              </p>
              <div className="mt-[11px] mb-10">
                <CaixasDoCodigo idDoRotulo={idDoRotulo} inicial={codigo} onChange={setCodigo} />
              </div>
              <button
                type="submit"
                disabled={!codigoValido(codigo)}
                className="mt-auto h-[52px] w-full shrink-0 rounded-full bg-aqua text-base font-bold text-aqua-on hover:opacity-90 disabled:opacity-50"
              >
                Entrar
              </button>
            </form>
          </section>
        </div>

        <p className="mt-[43px] text-[13px] leading-4 text-text-subtle">Nada fica guardado: quando a sala fecha, as respostas somem.</p>
      </main>
    </>
  );
}

function Cabecalho({ rotulo, titulo }: { rotulo: string; titulo: string }) {
  return (
    <>
      <p className="text-xs leading-[15px] font-bold text-aqua-ink">{rotulo}</p>
      <h2 className="mt-[9px] text-[32px] leading-[39px] font-bold">{titulo}</h2>
    </>
  );
}
