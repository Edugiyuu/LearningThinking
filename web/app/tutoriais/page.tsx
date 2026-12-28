import { Aqua } from "@/components/mascote";
import { TopoSite } from "@/components/topo-site";
import { ProgressoDaTrilha, Trilha } from "@/components/tutoriais/Trilha";

// Lista de tutoriais, igual ao quadro "00 · Lista de tutoriais" do Figma (ADR-0044).

export default function Tutoriais() {
  return (
    <>
      <TopoSite ativo="tutoriais" />

      <main className="flex-1">
        <section className="flex flex-col items-center px-4 pt-10 text-center sm:px-6 sm:pt-[42px]">
          <h1 className="text-[clamp(36px,6vw,56px)] leading-[1.07] font-semibold tracking-[-0.02em]">Entenda antes de montar.</h1>
          <p className="mt-3 text-lg text-text-muted sm:text-[21px] sm:leading-8">Uma ideia por tutorial. Cada um leva uns 3 minutos.</p>
        </section>

        <section className="mx-auto mt-12 max-w-[1280px] px-4 sm:px-6 xl:px-0" aria-labelledby="trilha-redes">
          <div className="flex flex-wrap items-center justify-between gap-6">
            <h2 id="trilha-redes" className="text-[32px] leading-10 font-semibold tracking-[-0.02em]">
              Redes neurais
            </h2>
            <ProgressoDaTrilha />
          </div>
          <Trilha />
        </section>
      </main>

      <footer className="mx-auto mt-20 mb-14 flex w-full max-w-[1280px] items-center justify-between border-t border-black/[.06] px-4 pt-8 text-[13px] text-text-subtle sm:px-6 xl:px-0">
        <p className="flex items-center gap-2">
          <Aqua unidade={2} />
          LearningThinking · feito para quem quer entender a IA de verdade.
        </p>
        <p>© 2026</p>
      </footer>
    </>
  );
}
