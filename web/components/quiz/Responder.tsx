"use client";

import { useEffect, useRef, useState } from "react";
import { AquaAnimada } from "@/components/aqua-animada";
import { lerNumero } from "@/lib/quiz/numeros";
import { NOME_DIRECAO, textoDaResposta, type Direcao, type Pergunta, type Resposta } from "@/lib/quiz/perguntas";
import { nomeLinha } from "@/lib/quiz/rede-quiz";
import { LETRAS } from "./comum";
import { MarcaDoErro } from "./PowerUps";
import { MiniRede, Termometro } from "./RedeDesenho";
import { FimDaRedeEscondido, OpcaoDesenhada, QuadradoDaCor } from "./DesenhosDasOpcoes";
import { ResponderArrastando } from "./Arrastar";
import { RetaDoPeso } from "./RetaDoPeso";

/** A cor, a Aqua com o que ela disse e o termômetro: o que a pergunta mostra no projetor. */
/** `projetado`: no projetor do professor o cartão ocupa a altura das alternativas, com a cor grande (ADR-0035, C6; P3a no Figma). */
export function VisualDaPergunta({ p, projetado = false }: { p: Pergunta; projetado?: boolean }) {
  if (!p.amostra && !p.termometro && !p.fala && !p.fimDaRede && !p.retaDoPeso) return null;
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
      {p.fimDaRede && <FimDaRedeEscondido rede={p.fimDaRede} projetado={projetado} />}
      {/* a pergunta do treino: só o "antes" e o "?"; o "depois" fica para o resultado */}
      {p.retaDoPeso && <RetaDoPeso antes={p.retaDoPeso.antes} />}
    </div>
  );
}

/** O rótulo da conta no meio de uma frase: "Soma da Saída" vira "a soma da Saída" (o nome da camada fica com maiúscula). */
export function oQueDigitar(rotulo: string): string {
  const r = rotulo.charAt(0).toLowerCase() + rotulo.slice(1);
  return rotulo.startsWith("Soma") ? `a ${r}` : r;
}

/** A frase curta da tela do aluno: o que ele faz aqui (a pergunta inteira está no projetor). */
export function oQueResponder(p: Pergunta): string {
  const f = p.forma;
  if (f.tipo === "linha") return `A linha ${nomeLinha(f.linha)} deve…`;
  if (f.tipo === "alternativas") return ""; // as letras dos botões já dizem tudo
  if (f.tipo === "arrastar") return ""; // o título da pergunta já está no gráfico do aluno
  return `Digite ${oQueDigitar(f.rotulo)}`;
}

const DIRECOES: Direcao[] = ["sobe", "desce", "nao-muda"];

/** No "Sua vez!", quem respondeu antes e errou: a resposta fica riscada e desligada (SV3). */
export type Riscada = { resposta: Resposta; apelido: string };

/** Quem marcou esta resposta (alternativa ou linha) e errou. */
function quemRiscou(riscadas: Riscada[], igual: (r: Resposta) => boolean) {
  return riscadas.filter((x) => igual(x.resposta)).map((x) => x.apelido);
}

const BOTAO_RISCADO = "border-black/10 bg-[#F2F2F5] text-text-subtle/60";

/**
 * Como o aluno responde, no computador dele (D3a, D3b e D3c do Figma): os botões A, B, C…; a
 * mini-rede com o lugar da resposta e o campo; ou a mini-rede com a linha e Subir, Descer, Não mudar.
 * Alternativa e linha mandam na hora; número tem o botão Enviar.
 * `riscadas`: no "Sua vez!", as respostas erradas de quem respondeu antes (riscadas e desligadas).
 * `dica`: a frase embaixo dos botões (no "Sua vez!", a de quem responde primeiro).
 */
export function Responder({
  p,
  desligado,
  onResponder,
  riscadas = [],
  dica,
}: {
  p: Pergunta;
  desligado: boolean;
  onResponder: (r: Resposta) => void;
  riscadas?: Riscada[];
  dica?: string;
}) {
  const [valor, setValor] = useState("");
  const [aviso, setAviso] = useState<string | null>(null);
  const campo = useRef<HTMLInputElement>(null);
  const f = p.forma;

  useEffect(() => {
    if (f.tipo === "numero" && !desligado) campo.current?.focus({ preventScroll: true });
  }, [f.tipo, desligado]);

  const enviarNumero = () => {
    const n = lerNumero(valor);
    if (n === null) return setAviso("Digite um número. Use vírgula; pode ser negativo (−).");
    onResponder({ tipo: "numero", valor: n });
  };

  // arrastar a barra (A2 e B2 no Figma): a Aqua anda no gráfico e o aluno manda o número da barra
  if (f.tipo === "arrastar")
    return (
      <ResponderArrastando
        f={f}
        desligado={desligado}
        onResponder={onResponder}
        riscadas={riscadas.flatMap((x) => (x.resposta.tipo === "numero" ? [{ valor: x.resposta.valor, apelido: x.apelido }] : []))}
        dica={dica}
      />
    );

  // alternativas desenhadas (R2 no Figma): as redes ou os cartões são os botões, em 2 colunas
  if (f.tipo === "alternativas" && f.opcoes.some((o) => o.desenho))
    return (
      <div className="flex flex-col gap-5">
        <div className="grid gap-5 sm:grid-cols-2">
          {f.opcoes.map((o, i) => {
            const erraram = quemRiscou(riscadas, (r) => r.tipo === "alternativa" && r.indice === i);
            const riscada = erraram.length > 0;
            return (
              <button
                key={i}
                type="button"
                aria-label={`${LETRAS[i]}: ${o.texto}`}
                disabled={desligado || riscada}
                onClick={() => onResponder({ tipo: "alternativa", indice: i })}
                className={`relative overflow-hidden rounded-[18px] border-2 bg-white text-left ${
                  riscada ? "border-black/10 opacity-40" : "border-[#D1D1D6] hover:border-aqua-ink hover:bg-aqua-50 disabled:opacity-50 disabled:hover:border-[#D1D1D6] disabled:hover:bg-white"
                }`}
              >
                {o.desenho && <OpcaoDesenhada desenho={o.desenho} letra={LETRAS[i]} />}
                {riscada && (
                  <span className="absolute right-3 bottom-3">
                    <MarcaDoErro apelidos={erraram} />
                  </span>
                )}
              </button>
            );
          })}
        </div>
        {dica && <p className="text-sm text-text-muted">{dica}</p>}
      </div>
    );

  if (f.tipo === "alternativas")
    return (
      <div className="flex flex-col gap-5">
        {f.opcoes.map((o, i) => {
          const erraram = quemRiscou(riscadas, (r) => r.tipo === "alternativa" && r.indice === i);
          const riscada = erraram.length > 0;
          return (
            <button
              key={i}
              type="button"
              disabled={desligado || riscada}
              onClick={() => onResponder({ tipo: "alternativa", indice: i })}
              className={`flex min-h-[104px] items-center rounded-[20px] border-2 px-9 py-4 text-left text-[clamp(20px,1.9vw,26px)] font-bold ${
                riscada ? BOTAO_RISCADO : "border-[#D1D1D6] bg-white hover:border-aqua-ink hover:bg-aqua-50 disabled:opacity-50 disabled:hover:border-[#D1D1D6] disabled:hover:bg-white"
              }`}
            >
              <span className={`w-[60px] shrink-0 text-[28px] font-bold ${riscada ? "text-[#C7C7CC]" : "text-aqua-ink"}`}>{LETRAS[i]}</span>
              {p.fimDaRede && <QuadradoDaCor texto={o.texto} />}
              <span className={riscada ? "line-through" : undefined}>{o.texto}</span>
              {riscada && <MarcaDoErro apelidos={erraram} />}
            </button>
          );
        })}
        {dica && <p className="text-sm text-text-muted">{dica}</p>}
      </div>
    );

  if (f.tipo === "linha")
    return (
      <div className="flex flex-col gap-5">
        <div className="rounded-[20px] border border-black/[.08] bg-[#FAFAFA] p-4">
          <MiniRede linha={f.linha} />
        </div>
        <div className="grid gap-3 sm:grid-cols-3" role="group" aria-label="O número do peso deve">
          {DIRECOES.map((dir) => {
            const erraram = quemRiscou(riscadas, (r) => r.tipo === "linha" && r.escolha === dir);
            const riscada = erraram.length > 0;
            return (
              <button
                key={dir}
                type="button"
                disabled={desligado || riscada}
                onClick={() => onResponder({ tipo: "linha", escolha: dir })}
                className={`flex h-20 items-center justify-center gap-3 rounded-[20px] border-2 px-3 text-[22px] font-bold ${
                  riscada ? BOTAO_RISCADO : "border-[#D1D1D6] bg-white hover:border-aqua-ink hover:bg-aqua-50 disabled:opacity-50 disabled:hover:border-[#D1D1D6] disabled:hover:bg-white"
                }`}
              >
                <span aria-hidden className="text-2xl">{dir === "sobe" ? "↑" : dir === "desce" ? "↓" : "="}</span>
                <span className={riscada ? "line-through" : undefined}>{NOME_DIRECAO[dir]}</span>
                {riscada && <span className="text-base font-bold text-[#B84040]">✗ {erraram.join(", ")}</span>}
              </button>
            );
          })}
        </div>
        {dica && <p className="text-sm text-text-muted">{dica}</p>}
      </div>
    );

  return (
    <div className="flex flex-col gap-5">
      {f.alvo && (
        <div className="rounded-[20px] border border-black/[.08] bg-[#FAFAFA] p-4">
          <MiniRede neuronio={f.alvo.id} />
        </div>
      )}
      {riscadas.length > 0 && (
        // numa conta, o número errado de quem respondeu antes aparece em cima do campo
        <ul className="flex flex-wrap gap-2">
          {riscadas.map((x) => (
            <li key={x.apelido} className="rounded-xl bg-[#F2F2F5] px-4 py-2 text-lg font-bold">
              <span className="text-text-subtle line-through">{textoDaResposta(p, x.resposta)}</span>
              <span className="ml-3 text-[#B84040]">✗ {x.apelido}</span>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="flex flex-1 flex-col gap-1.5 text-sm font-semibold text-text-muted">
          {/* o título da tela já diz o que digitar: o rótulo fica só para o leitor de tela */}
          <span className="sr-only">{f.rotulo}</span>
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
            placeholder="digite aqui"
            className="h-[72px] rounded-[18px] border-2 border-aqua-ink px-6 text-[32px] font-bold text-text tabular-nums outline-none focus:ring-4 focus:ring-aqua/30"
          />
        </label>
        <button
          type="button"
          disabled={desligado || valor.trim() === ""}
          onClick={enviarNumero}
          className="h-[72px] rounded-full bg-text px-12 text-lg font-bold text-white hover:opacity-90 disabled:opacity-30 sm:w-[188px]"
        >
          Enviar
        </button>
      </div>
      {dica && <p className="text-sm text-text-muted">{dica}</p>}
      {aviso && <p className="text-sm font-semibold text-[#B84040]">{aviso}</p>}
    </div>
  );
}
