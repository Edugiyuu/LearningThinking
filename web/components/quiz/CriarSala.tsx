"use client";

import { useState } from "react";
import { TopoSite } from "@/components/topo-site";
import { ASSUNTOS, TEMAS } from "@/lib/quiz/perguntas";
import {
  NOME_TEMA,
  POWERUPS_A_CADA,
  QUANTIDADE,
  TEMPOS_ALTERNATIVAS,
  TEMPOS_CONTAS,
  minutosEstimados,
  montarPlano,
  type Config,
  type Tema,
} from "@/lib/quiz/quiz";

// P1 v2 · Criar sala (ADR-0040): tema, quantas perguntas, o tempo e os power-ups.
// A turma toda responde os mesmos números.

// O texto de cada tema já vem quebrado nas duas linhas do quadro.
const TEMAS_UI: { id: Tema; linhas: [string, string]; emBreve?: boolean }[] = [
  { id: "classificador", linhas: ["O classificador de cores do lab:", "forward, erro, backward e treino."] },
  { id: "significado", linhas: ["Em breve: chega junto com", "a aba no laboratório."], emBreve: true },
  { id: "customizado", linhas: ["Você marca os assuntos,", "de qualquer tema."] },
];

export const CONFIG_INICIAL: Config = {
  tema: "classificador",
  assuntos: TEMAS.classificador,
  quantidade: 10,
  tempoAlternativas: 20,
  tempoContas: 60,
  powerUps: { ligados: true, aCada: 3 },
};

export function CriarSala({ onAbrir, abrindo, erro, onVoltar }: { onAbrir: (c: Config) => void; abrindo: boolean; erro: string | null; onVoltar: () => void }) {
  const [c, setC] = useState<Config>(CONFIG_INICIAL);
  const mudar = (parte: Partial<Config>) => setC((x) => ({ ...x, ...parte }));
  const minutos = minutosEstimados(montarPlano(c.assuntos, c.quantidade, 1), c);
  const pronto = c.assuntos.length > 0;
  const customizado = c.tema === "customizado";

  // Medidas do quadro 289:2416 (1440 × 900): a coluna começa em x = 120 e o resumo (340 px) termina em x = 1320.
  return (
    <>
      <TopoSite ativo="quiz" />
      <div className="mx-auto grid w-full max-w-[1200px] gap-10 px-4 pt-[18px] pb-10 sm:px-6 lg:grid-cols-[1fr_340px] lg:gap-x-2 lg:pb-0 xl:px-0">
        <div className="min-w-0">
          <button type="button" onClick={onVoltar} className="block text-sm leading-[17px] text-aqua-ink hover:underline">
            ← Quiz ao vivo
          </button>
          <h1 className="mt-[9px] text-4xl leading-[44px] font-bold">Criar sala</h1>

          <Secao numero={1} titulo="Tema" className="mt-[41px]" espaco="mb-[11px]">
            <div className="grid gap-4 sm:grid-cols-3 xl:grid-cols-[repeat(3,248px)]" role="radiogroup" aria-label="Tema">
              {TEMAS_UI.map((t) => (
                <CartaoDoTema
                  key={t.id}
                  ativo={c.tema === t.id}
                  titulo={NOME_TEMA[t.id]}
                  linhas={t.linhas}
                  desligado={t.emBreve}
                  // trocar para o Customizado mantém o que estava marcado; o Classificador marca os 10
                  onClick={() => mudar({ tema: t.id, assuntos: t.id === "customizado" ? c.assuntos : TEMAS[t.id] })}
                />
              ))}
            </div>
            <p className="mt-[21px] text-[13px] leading-4 text-text-muted">
              Assuntos do Classificador ({c.assuntos.length} de {ASSUNTOS.length}):
            </p>
            {/* 700 px: as 10 bolinhas quebram em 5, 4 e 1, como no quadro */}
            <ul className="mt-[9px] flex flex-wrap gap-x-[10px] gap-y-2 xl:max-w-[700px]">
              {ASSUNTOS.map((a) => {
                const marcado = c.assuntos.includes(a.id);
                return (
                  <li key={a.id}>
                    <button
                      type="button"
                      aria-pressed={marcado}
                      disabled={!customizado}
                      onClick={() => mudar({ assuntos: ASSUNTOS.map((x) => x.id).filter((x) => (x === a.id ? !marcado : c.assuntos.includes(x))) })}
                      className={`h-8 rounded-full px-4 text-[13px] ${marcado ? "bg-aqua/18 text-aqua-on" : "border border-black/10 text-text-subtle"} ${customizado ? "hover:ring-1 hover:ring-aqua-ink" : ""}`}
                    >
                      {marcado && <span aria-hidden>✓ </span>}
                      {a.longo}
                    </button>
                  </li>
                );
              })}
            </ul>
          </Secao>

          <Secao numero={2} titulo="Quantas perguntas" className="mt-[31px]" espaco="mb-[11px]">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-[168px] items-center rounded-xl border border-[#D2D2D7]">
                <Botao onClick={() => mudar({ quantidade: Math.max(QUANTIDADE.min, c.quantidade - 1) })} rotulo="Menos uma pergunta">
                  −
                </Botao>
                <span className="w-[60px] text-center text-[22px] font-bold tabular-nums">{c.quantidade}</span>
                <Botao onClick={() => mudar({ quantidade: Math.min(QUANTIDADE.max, c.quantidade + 1) })} rotulo="Mais uma pergunta">
                  +
                </Botao>
              </div>
              <span className="text-[13px] text-text-subtle">
                de {QUANTIDADE.min} a {QUANTIDADE.max}
              </span>
            </div>
          </Secao>

          <Secao numero={3} titulo="Tempo por pergunta" className="mt-[27px]" espaco="mb-[9px]">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-3 sm:gap-x-0">
              <Escolha rotulo="Alternativas" valor={c.tempoAlternativas} opcoes={TEMPOS_ALTERNATIVAS} sufixo=" s" onChange={(v) => mudar({ tempoAlternativas: v })} />
              <span className="sm:ml-10">
                <Escolha rotulo="Contas" valor={c.tempoContas} opcoes={TEMPOS_CONTAS} sufixo=" s" onChange={(v) => mudar({ tempoContas: v })} />
              </span>
              <p className="text-[13px] text-text-subtle sm:ml-5">Acertou: de 500 a 1000 pontos. Quanto mais rápido, mais pontos.</p>
            </div>
          </Secao>

          <Secao numero={4} titulo="Power-ups" className="mt-6" espaco="mb-2.5">
            <div className="flex flex-wrap items-center gap-y-3">
              <Chave ligada={c.powerUps.ligados} onChange={(ligados) => mudar({ powerUps: { ...c.powerUps, ligados } })} />
              <div className={`flex flex-wrap items-center gap-y-2 ${c.powerUps.ligados ? "" : "opacity-40"}`}>
                <Escolha
                  rotulo="Aparecem a cada"
                  valor={c.powerUps.aCada}
                  opcoes={POWERUPS_A_CADA}
                  pequena
                  desligado={!c.powerUps.ligados}
                  onChange={(aCada) => mudar({ powerUps: { ...c.powerUps, aCada } })}
                />
                <span className="ml-3 text-[15px]">perguntas (de 2 a 5)</span>
              </div>
            </div>
            <div className={`mt-4 flex flex-col gap-[14px] xl:flex-row xl:items-start ${c.powerUps.ligados ? "" : "opacity-40"}`}>
              <CartaoDoPowerUp icone="×2" cor="laranja" titulo="Dobro ou nada" texto="Acertou: 2× os pontos. Errou: −500." className="xl:w-[320px]" />
              <CartaoDoPowerUp icone="!" cor="aqua" titulo="Sua vez!" texto="Outro aluno, sorteado, responde antes da turma." className="xl:w-[330px]" />
              <p className="text-[13px] leading-4 text-text-subtle xl:mt-[14px] xl:ml-1 xl:w-[170px]">A roleta sorteia um dos 3 primeiros e qual power-up ele leva.</p>
            </div>
          </Secao>
        </div>

        <aside className="h-fit rounded-[24px] border border-black/[.06] bg-bg-subtle px-[31px] pt-[30px] pb-[35px] lg:sticky lg:top-6 lg:mt-[138px]">
          <p className="text-[13px] leading-4 font-bold text-text-muted">RESUMO</p>
          <p className="mt-[15px] text-xl leading-6 font-bold">
            {c.quantidade} perguntas · {NOME_TEMA[c.tema]}
          </p>
          <p className="mt-2.5 text-[15px] leading-6 text-text-muted">
            {c.powerUps.ligados ? `Power-ups a cada ${c.powerUps.aCada} perguntas` : "Sem power-ups"}
            <br />
            Cerca de {minutos} minutos
          </p>
          <p className="mt-5 border-t border-[#E5E5EA] pt-[14px] text-[13px] leading-5 text-text-muted">
            A sala abre nesta aba.
            <br />
            Se ela fechar, o quiz acaba para todos.
          </p>
          {erro && <p className="mt-4 rounded-xl bg-[#FDECEC] px-4 py-3 text-sm font-semibold text-[#B84040]">{erro}</p>}
          <button
            type="button"
            disabled={!pronto || abrindo}
            onClick={() => onAbrir(c)}
            className="mt-[45px] h-14 w-full rounded-full bg-text text-[17px] font-bold text-white hover:opacity-90 disabled:opacity-30"
          >
            {abrindo ? "Abrindo…" : "Abrir sala"}
          </button>
          {!pronto && <p className="mt-2 text-sm text-text-muted">Marque pelo menos um assunto.</p>}
        </aside>
      </div>
    </>
  );
}

function Secao({ numero, titulo, className, espaco, children }: { numero: number; titulo: string; className: string; espaco: string; children: React.ReactNode }) {
  return (
    <section className={className}>
      <h2 className={`${espaco} text-[13px] leading-4 font-bold text-text-muted`}>
        {numero} · {titulo.toUpperCase()}
      </h2>
      {children}
    </section>
  );
}

function CartaoDoTema({ ativo, titulo, linhas, desligado, onClick }: { ativo: boolean; titulo: string; linhas: [string, string]; desligado?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={ativo}
      aria-label={desligado ? `${titulo} (em breve)` : titulo}
      disabled={desligado}
      onClick={onClick}
      className={`min-h-24 rounded-2xl border px-[17px] pt-[14px] pb-[13px] text-left ${ativo ? "border-aqua-ink bg-aqua-50 ring-1 ring-aqua-ink ring-inset" : "border-[#D2D2D7] bg-white hover:bg-black/[.02]"} disabled:hover:bg-white`}
    >
      <span className="flex items-center gap-2.5 text-[17px] leading-[21px] font-bold">
        <span className={`grid size-4 shrink-0 place-items-center rounded-full border-2 bg-white ${ativo ? "border-aqua-ink" : "border-[#AEAEB2]"}`}>
          {ativo && <span className="size-2 rounded-full bg-aqua-ink" />}
        </span>
        <span className={desligado ? "opacity-45" : ""}>{titulo}</span>
      </span>
      <span className={`mt-2.5 block text-[13px] leading-[18px] text-text-muted ${desligado ? "opacity-60" : ""}`}>
        {linhas[0]}
        <br className="hidden sm:inline" /> {linhas[1]}
      </span>
    </button>
  );
}

function CartaoDoPowerUp({ icone, cor, titulo, texto, className }: { icone: string; cor: "laranja" | "aqua"; titulo: string; texto: string; className: string }) {
  return (
    <div className={`flex min-h-[68px] shrink-0 items-start gap-3 rounded-[14px] border border-[#E5E5EA] bg-white p-[13px] ${className}`}>
      <span
        className={`grid size-10 shrink-0 place-items-center rounded-[10px] font-bold ${cor === "laranja" ? "bg-[#FFF4E8] text-lg text-[#CE6A1F]" : "bg-aqua-50 text-xl text-aqua-ink"}`}
      >
        {icone}
      </span>
      <span>
        <span className="block text-[15px] leading-[18px] font-bold">{titulo}</span>
        <span className="mt-1 block text-[13px] leading-4 text-text-muted">{texto}</span>
      </span>
    </div>
  );
}

// A chave tem largura fixa: "Ligados" ou "Desligados", o "Aparecem a cada" não sai do lugar (x = 280 no quadro).
function Chave({ ligada, onChange }: { ligada: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={ligada} onClick={() => onChange(!ligada)} className="flex w-[160px] items-center gap-3 text-[15px] font-bold">
      <span className={`flex h-[26px] w-11 shrink-0 items-center rounded-full p-[3px] ${ligada ? "bg-aqua-ink" : "bg-black/20"}`}>
        <span className={`size-5 rounded-full bg-white shadow ${ligada ? "translate-x-[18px]" : ""}`} />
      </span>
      {ligada ? "Ligados" : "Desligados"}
    </button>
  );
}

function Botao({ onClick, rotulo, children }: { onClick: () => void; rotulo: string; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-label={rotulo} className="grid h-full w-[54px] place-items-center text-[22px] text-text-muted hover:bg-black/[.03]">
      {children}
    </button>
  );
}

/** O seletor do quadro: o valor em negrito e um "▾" desenhado (o do navegador muda de sistema para sistema). */
function Escolha({
  rotulo,
  valor,
  opcoes,
  sufixo = "",
  pequena,
  desligado,
  onChange,
}: {
  rotulo: string;
  valor: number;
  opcoes: readonly number[];
  sufixo?: string;
  pequena?: boolean;
  desligado?: boolean;
  onChange: (v: number) => void;
}) {
  return (
    <label className={`flex items-center text-[15px] whitespace-nowrap ${pequena ? "gap-2.5" : "gap-3"}`}>
      {rotulo}
      <span className="relative">
        <select
          value={valor}
          disabled={desligado}
          onChange={(e) => onChange(Number(e.target.value))}
          className={`appearance-none rounded-[10px] border bg-white text-base font-bold ${pequena ? "h-[38px] w-[66px] border-[#E5E5EA] pl-[15px]" : "h-10 w-24 border-[#D2D2D7] pl-6"}`}
        >
          {opcoes.map((o) => (
            <option key={o} value={o}>
              {o}
              {sufixo}
            </option>
          ))}
        </select>
        <span aria-hidden className={`pointer-events-none absolute top-1/2 -translate-y-1/2 text-base font-bold ${pequena ? "left-[26px]" : "right-[25px]"}`}>
          ▾
        </span>
      </span>
    </label>
  );
}
