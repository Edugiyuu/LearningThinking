"use client";

import { useState } from "react";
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

const TEMAS_UI: { id: Tema; texto: string; emBreve?: boolean }[] = [
  { id: "classificador", texto: "O classificador de cores do lab: forward, erro, backward e treino." },
  { id: "significado", texto: "Em breve: chega junto com a aba no laboratório.", emBreve: true },
  { id: "customizado", texto: "Você marca os assuntos, de qualquer tema." },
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

  return (
    <div className="mx-auto grid w-full max-w-[1200px] gap-10 px-4 py-8 sm:px-6 lg:grid-cols-[1fr_340px]">
      <div className="flex flex-col gap-10">
        <div>
          <button type="button" onClick={onVoltar} className="text-sm text-aqua-ink hover:underline">
            ← Quiz ao vivo
          </button>
          <h1 className="mt-2 text-4xl font-semibold tracking-[-0.02em]">Criar sala</h1>
        </div>

        <Secao numero={1} titulo="Tema">
          <div className="grid gap-4 sm:grid-cols-3" role="radiogroup" aria-label="Tema">
            {TEMAS_UI.map((t) => (
              <CartaoDoTema
                key={t.id}
                ativo={c.tema === t.id}
                titulo={NOME_TEMA[t.id]}
                texto={t.texto}
                desligado={t.emBreve}
                // trocar para o Customizado mantém o que estava marcado; o Classificador marca os 10
                onClick={() => mudar({ tema: t.id, assuntos: t.id === "customizado" ? c.assuntos : TEMAS[t.id] })}
              />
            ))}
          </div>
          <p className="mt-6 text-sm text-text-muted">
            Assuntos do Classificador ({c.assuntos.length} de {ASSUNTOS.length}):
          </p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {ASSUNTOS.map((a) => {
              const marcado = c.assuntos.includes(a.id);
              return (
                <li key={a.id}>
                  <button
                    type="button"
                    aria-pressed={marcado}
                    disabled={!customizado}
                    onClick={() => mudar({ assuntos: ASSUNTOS.map((x) => x.id).filter((x) => (x === a.id ? !marcado : c.assuntos.includes(x))) })}
                    className={`rounded-full px-4 py-1.5 text-sm ${marcado ? "bg-aqua-50 text-text" : "border border-black/10 text-text-subtle"} ${customizado ? "hover:ring-1 hover:ring-aqua-ink" : ""}`}
                  >
                    {marcado && <span aria-hidden>✓ </span>}
                    {a.longo}
                  </button>
                </li>
              );
            })}
          </ul>
        </Secao>

        <Secao numero={2} titulo="Quantas perguntas">
          <div className="flex items-center gap-4">
            <div className="flex h-12 items-center rounded-xl border border-black/15">
              <Botao onClick={() => mudar({ quantidade: Math.max(QUANTIDADE.min, c.quantidade - 1) })} rotulo="Menos uma pergunta">
                −
              </Botao>
              <span className="w-14 text-center text-2xl font-bold tabular-nums">{c.quantidade}</span>
              <Botao onClick={() => mudar({ quantidade: Math.min(QUANTIDADE.max, c.quantidade + 1) })} rotulo="Mais uma pergunta">
                +
              </Botao>
            </div>
            <span className="text-sm text-text-muted">
              de {QUANTIDADE.min} a {QUANTIDADE.max}
            </span>
          </div>
        </Secao>

        <Secao numero={3} titulo="Tempo por pergunta">
          <div className="flex flex-wrap items-center gap-x-10 gap-y-3">
            <Escolha rotulo="Alternativas" valor={c.tempoAlternativas} opcoes={TEMPOS_ALTERNATIVAS} sufixo=" s" onChange={(v) => mudar({ tempoAlternativas: v })} />
            <Escolha rotulo="Contas" valor={c.tempoContas} opcoes={TEMPOS_CONTAS} sufixo=" s" onChange={(v) => mudar({ tempoContas: v })} />
            <p className="text-sm text-text-muted">Acertou: de 500 a 1000 pontos. Quanto mais rápido, mais pontos.</p>
          </div>
        </Secao>

        <Secao numero={4} titulo="Power-ups">
          <div className="flex flex-wrap items-center gap-x-12 gap-y-3">
            <Chave ligada={c.powerUps.ligados} onChange={(ligados) => mudar({ powerUps: { ...c.powerUps, ligados } })} />
            <div className={`flex items-center gap-4 ${c.powerUps.ligados ? "" : "opacity-40"}`}>
              <Escolha
                rotulo="Aparecem a cada"
                valor={c.powerUps.aCada}
                opcoes={POWERUPS_A_CADA}
                desligado={!c.powerUps.ligados}
                onChange={(aCada) => mudar({ powerUps: { ...c.powerUps, aCada } })}
              />
              <span className="text-[17px]">perguntas (de 2 a 5)</span>
            </div>
          </div>
          <div className={`mt-6 flex flex-wrap items-center gap-4 ${c.powerUps.ligados ? "" : "opacity-40"}`}>
            <CartaoDoPowerUp icone="×2" cor="laranja" titulo="Dobro ou nada" texto="Acertou: 2× os pontos. Errou: −500." />
            <CartaoDoPowerUp icone="⇄" cor="aqua" titulo="Aqua bagunceira" texto="Troca as alternativas dos outros por 15 s." />
            <p className="max-w-[180px] text-[13px] text-text-subtle">A roleta sorteia um dos 3 primeiros e qual power-up ele leva.</p>
          </div>
        </Secao>
      </div>

      <aside className="h-fit rounded-[24px] border border-black/[.08] bg-[#F5F5F7] p-8 lg:sticky lg:top-6">
        <p className="text-xs font-semibold tracking-[0.1em] text-text-muted">RESUMO</p>
        <p className="mt-4 text-xl font-semibold">
          {c.quantidade} perguntas · {NOME_TEMA[c.tema]}
        </p>
        <p className="mt-3 text-[15px] leading-relaxed text-text-muted">
          {c.powerUps.ligados ? `Power-ups a cada ${c.powerUps.aCada} perguntas` : "Sem power-ups"}
          <br />
          Cerca de {minutos} minutos
        </p>
        <p className="mt-6 border-t border-black/[.08] pt-6 text-[13px] leading-relaxed text-text-muted">
          A sala abre nesta aba.
          <br />
          Se ela fechar, o quiz acaba para todos.
        </p>
        {erro && <p className="mt-4 rounded-xl bg-[#FDECEC] px-4 py-3 text-sm font-semibold text-[#B84040]">{erro}</p>}
        <button
          type="button"
          disabled={!pronto || abrindo}
          onClick={() => onAbrir(c)}
          className="mt-12 h-14 w-full rounded-full bg-text text-[17px] font-bold text-white hover:opacity-90 disabled:opacity-30"
        >
          {abrindo ? "Abrindo…" : "Abrir sala"}
        </button>
        {!pronto && <p className="mt-2 text-sm text-text-muted">Marque pelo menos um assunto.</p>}
      </aside>
    </div>
  );
}

function Secao({ numero, titulo, children }: { numero: number; titulo: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-4 text-[13px] font-semibold tracking-[0.02em] text-text-muted">
        {numero} · {titulo.toUpperCase()}
      </h2>
      {children}
    </section>
  );
}

function CartaoDoTema({ ativo, titulo, texto, desligado, onClick }: { ativo: boolean; titulo: string; texto: string; desligado?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={ativo}
      aria-label={desligado ? `${titulo} (em breve)` : titulo}
      disabled={desligado}
      onClick={onClick}
      className={`rounded-2xl border p-4 text-left ${ativo ? "border-2 border-aqua-ink bg-aqua-50" : "border-black/10 hover:bg-black/[.02]"} disabled:hover:bg-transparent`}
    >
      <span className={`flex items-center gap-2 text-[17px] font-semibold ${desligado ? "text-text-subtle" : ""}`}>
        <span className={`grid size-4 place-items-center rounded-full border-2 ${ativo ? "border-aqua-ink" : "border-black/25"}`}>
          {ativo && <span className="size-2 rounded-full bg-aqua-ink" />}
        </span>
        {titulo}
      </span>
      <span className={`mt-2 block text-[13px] leading-snug ${desligado ? "text-text-subtle" : "text-text-muted"}`}>{texto}</span>
    </button>
  );
}

function CartaoDoPowerUp({ icone, cor, titulo, texto }: { icone: string; cor: "laranja" | "aqua"; titulo: string; texto: string }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-black/10 bg-white px-4 py-3.5">
      <span className={`grid size-10 shrink-0 place-items-center rounded-xl text-lg font-bold ${cor === "laranja" ? "bg-[#FFF4E8] text-[#CE6A1F]" : "bg-aqua-50 text-aqua-ink"}`}>{icone}</span>
      <span>
        <span className="block text-[15px] font-semibold">{titulo}</span>
        <span className="block text-[13px] text-text-muted">{texto}</span>
      </span>
    </div>
  );
}

function Chave({ ligada, onChange }: { ligada: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={ligada} onClick={() => onChange(!ligada)} className="flex items-center gap-3 text-[15px] font-semibold">
      <span className={`flex h-6 w-11 items-center rounded-full p-0.5 transition-colors ${ligada ? "bg-aqua-ink" : "bg-black/20"}`}>
        <span className={`size-5 rounded-full bg-white shadow transition-transform ${ligada ? "translate-x-5" : ""}`} />
      </span>
      {ligada ? "Ligados" : "Desligados"}
    </button>
  );
}

function Botao({ onClick, rotulo, children }: { onClick: () => void; rotulo: string; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-label={rotulo} className="grid h-full w-11 place-items-center text-xl font-medium hover:bg-black/[.03]">
      {children}
    </button>
  );
}

function Escolha({
  rotulo,
  valor,
  opcoes,
  sufixo = "",
  desligado,
  onChange,
}: {
  rotulo: string;
  valor: number;
  opcoes: readonly number[];
  sufixo?: string;
  desligado?: boolean;
  onChange: (v: number) => void;
}) {
  return (
    <label className="flex items-center gap-4 text-[17px]">
      {rotulo}
      <select
        value={valor}
        disabled={desligado}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-11 rounded-xl border border-black/15 bg-white px-3 text-[17px] font-semibold"
      >
        {opcoes.map((o) => (
          <option key={o} value={o}>
            {o}
            {sufixo}
          </option>
        ))}
      </select>
    </label>
  );
}
