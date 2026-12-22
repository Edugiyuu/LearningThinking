"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { AquaAnimada } from "@/components/aqua-animada";
import { Aqua } from "@/components/mascote";
import { SalaDoAluno, type EstadoDoAluno } from "@/lib/quiz/aluno";
import { entrarNaSala, type LigacaoDoAluno } from "@/lib/quiz/conexao";
import type { Assunto, Resposta } from "@/lib/quiz/perguntas";
import { TAMANHO_DO_CODIGO, codigoValido, juntarNomes, normalizarCodigo } from "@/lib/quiz/quiz";
import { APELIDO_MAX, limparApelido } from "@/lib/quiz/sala";
import { BarraDeTempo, ChipAssunto, ordinal, segundosAte, useAgora } from "./comum";
import { AquaDaAnimacao } from "./cenas/AquaDaAnimacao";
import type { Animacao } from "./cenas/quadros";
import { DobroNaCabeca, Holofote, LadoDaAqua, Pensando } from "./LadoDaAqua";
import { CartaoDoPoder, SeloLargo, TEXTO_DO_DOBRO, textoDaRevelada } from "./PowerUps";
import { Responder, oQueResponder, type Riscada } from "./Responder";
import { TrocaDeTela } from "./TrocaDeTela";

// Quiz ao vivo (ADR-0034): o aluno, no computador (telas D1–D6 do Figma). A pergunta fica no
// projetor; aqui ele só responde, vendo onde a resposta entra.

type Entrada = { codigo: string; apelido: string; id: string };
const CHAVE = "quiz-aluno";

/** Guardado só nesta aba (sessionStorage): se a página recarregar, o aluno volta com o mesmo id. */
function lerGuardado(): Entrada | null {
  try {
    const x = JSON.parse(sessionStorage.getItem(CHAVE) ?? "null");
    return x && typeof x.codigo === "string" && typeof x.apelido === "string" && typeof x.id === "string" ? x : null;
  } catch {
    return null;
  }
}
const novoId = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);

export default function QuizAluno() {
  // esta tela só roda no navegador (dynamic sem SSR): dá para ler o endereço e o sessionStorage aqui
  const [inicio] = useState(() => {
    const codigo = normalizarCodigo(new URLSearchParams(window.location.search).get("codigo") ?? "");
    const guardado = lerGuardado();
    // a página recarregou no meio do quiz: entra de novo sozinho (mesma sala)
    return { codigo, entrada: guardado && (!codigo || codigo === guardado.codigo) ? guardado : null };
  });
  const [entrada, setEntrada] = useState<Entrada | null>(inicio.entrada);
  const codigoDaUrl = inicio.codigo;

  const sair = useCallback(() => {
    sessionStorage.removeItem(CHAVE);
    setEntrada(null);
  }, []);

  if (!entrada)
    return (
      <FormEntrar
        codigoInicial={codigoDaUrl}
        onEntrar={(codigo, apelido) => {
          const guardado = lerGuardado();
          // mesmo aparelho e mesmo apelido: mantém o id (volta com os mesmos pontos)
          const e = { codigo, apelido, id: guardado?.codigo === codigo && guardado.apelido === apelido ? guardado.id : novoId() };
          sessionStorage.setItem(CHAVE, JSON.stringify(e));
          setEntrada(e);
        }}
      />
    );
  return <NaSala key={entrada.id + entrada.codigo} entrada={entrada} onSair={sair} />;
}

/* ---------- D1 · Entrar ---------- */

function FormEntrar({ codigoInicial, onEntrar }: { codigoInicial: string; onEntrar: (codigo: string, apelido: string) => void }) {
  const [codigo, setCodigo] = useState(codigoInicial);
  const [apelido, setApelido] = useState("");
  const ok = codigoValido(codigo) && limparApelido(apelido).length > 0;
  return (
    <Moldura>
      <form
        className="mx-auto flex w-full max-w-xl flex-col gap-6 px-4 py-10"
        onSubmit={(e) => {
          e.preventDefault();
          if (ok) onEntrar(codigo, limparApelido(apelido));
        }}
      >
        <div className="flex flex-col items-center gap-3 text-center">
          <Aqua unidade={6} />
          <p className="text-sm font-semibold text-aqua-ink">Quiz ao vivo</p>
          <h1 className="text-[32px] leading-tight font-semibold tracking-[-0.02em]">Entrar numa sala</h1>
        </div>
        <CaixasDoCodigo codigo={codigo} onCodigo={setCodigo} />
        <label className="flex flex-col gap-2 text-sm font-semibold text-text-muted">
          Seu apelido
          <input
            value={apelido}
            onChange={(e) => setApelido(e.target.value.slice(0, APELIDO_MAX))}
            autoFocus={!!codigoInicial}
            autoComplete="off"
            placeholder="Mari"
            className="h-14 rounded-2xl border-[1.5px] border-black/15 px-4 text-xl font-semibold text-text outline-none focus:border-aqua-ink focus:ring-4 focus:ring-aqua/30"
          />
          <span className="text-[13px] font-normal text-text-subtle">Use um apelido. Nada de nome completo. Ele aparece na tela do professor.</span>
        </label>
        <button type="submit" disabled={!ok} className="h-14 rounded-full bg-text text-[17px] font-bold text-white hover:opacity-90 disabled:opacity-30">
          Entrar
        </button>
      </form>
    </Moldura>
  );
}

/**
 * O código da sala em 6 caixas grandes, uma por letra (D1). É um campo só, por baixo das caixas:
 * colar o código inteiro e apagar funcionam como num campo comum.
 */
function CaixasDoCodigo({ codigo, onCodigo }: { codigo: string; onCodigo: (c: string) => void }) {
  const [foco, setFoco] = useState(false);
  return (
    <label className="flex flex-col gap-2 text-sm font-semibold text-text-muted">
      Código da sala (está no projetor)
      <span className="relative block">
        <input
          value={codigo}
          onChange={(e) => onCodigo(normalizarCodigo(e.target.value))}
          onFocus={() => setFoco(true)}
          onBlur={() => setFoco(false)}
          autoFocus={!codigo}
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          aria-label="Código da sala, 6 letras e números"
          className="absolute inset-0 z-10 w-full cursor-text opacity-0"
        />
        <span className="grid grid-cols-6 gap-2 sm:gap-3" aria-hidden>
          {Array.from({ length: TAMANHO_DO_CODIGO }, (_, i) => {
            const atual = foco && i === Math.min(codigo.length, TAMANHO_DO_CODIGO - 1);
            return (
              <span
                key={i}
                className={`grid h-20 place-items-center rounded-2xl border-2 bg-white font-mono text-4xl font-bold text-text ${
                  atual ? "border-aqua-ink ring-4 ring-aqua/30" : codigo[i] ? "border-aqua" : "border-black/15"
                }`}
              >
                {codigo[i] ?? ""}
              </span>
            );
          })}
        </span>
      </span>
    </label>
  );
}

/* ---------- Na sala ---------- */

type Problema = "nao-achou" | "sem-rede" | null;

function useSalaDoAluno(entrada: Entrada) {
  // a sala e a ligação com o PeerJS (que chega depois) vivem juntas enquanto a tela existe
  const [{ sala, ligacao }] = useState(() => {
    const ligacao: { atual: LigacaoDoAluno | null } = { atual: null };
    return { ligacao, sala: new SalaDoAluno(entrada.id, entrada.apelido, (m) => ligacao.atual?.enviar(m)) };
  });
  const [problema, setProblema] = useState<Problema>(null);
  const estado = useSyncExternalStore(sala.assinar, sala.estado, sala.estado);

  useEffect(() => {
    let cancelado = false;
    entrarNaSala(entrada.codigo, {
      abriu: () => {
        setProblema(null);
        sala.conectou();
      },
      recebeu: (m) => sala.recebeu(m),
      caiu: () => sala.caiu(),
      naoAchou: () => setProblema("nao-achou"),
      semRede: () => setProblema("sem-rede"),
    })
      .then((l) => {
        if (cancelado) l.fechar();
        else ligacao.atual = l;
      })
      .catch(() => setProblema("sem-rede"));
    return () => {
      cancelado = true;
      ligacao.atual?.fechar();
      ligacao.atual = null;
    };
  }, [entrada.codigo, sala, ligacao]);

  return { estado, problema, responder: (r: Resposta) => sala.responder(r), usar: (caixa: number) => sala.usar(caixa), guardar: () => sala.guardar() };
}

function NaSala({ entrada, onSair }: { entrada: Entrada; onSair: () => void }) {
  const { estado, problema, responder, usar, guardar } = useSalaDoAluno(entrada);
  // cada tela nova sai de um branco aos poucos, em vez de aparecer do nada
  return (
    <TrocaDeTela chave={problema && estado.fase !== "fim" ? `problema|${problema}` : estado.fase}>
      <TelaDaSala e={estado} problema={problema} entrada={entrada} onSair={onSair} responder={responder} usar={usar} guardar={guardar} />
    </TrocaDeTela>
  );
}

function TelaDaSala({
  e,
  problema,
  entrada,
  onSair,
  responder,
  usar,
  guardar,
}: { e: EstadoDoAluno; entrada: Entrada; onSair: () => void } & Pick<ReturnType<typeof useSalaDoAluno>, "problema" | "responder" | "usar" | "guardar">) {
  if (problema && e.fase !== "fim")
    return (
      <Aviso
        titulo={problema === "nao-achou" ? "Não achei essa sala" : "Sem conexão"}
        texto={
          problema === "nao-achou"
            ? `Confira o código (${entrada.codigo}) na tela do professor. Se a sala fechou, peça um código novo.`
            : "Não deu para falar com o serviço que liga você ao professor. Confira a internet e tente de novo."
        }
        botao="Voltar"
        onBotao={onSair}
      />
    );

  switch (e.fase) {
    case "conectando":
      return <Aviso titulo="Procurando a sala…" texto={`Código ${entrada.codigo}`} momento="pensando" />;
    case "caiu":
      return <Aviso titulo="A conexão caiu" texto="Tentando voltar… Você continua com os seus pontos." momento="pensando" />;
    case "recusado":
      return <Aviso titulo="Não deu para entrar" texto={e.motivo ?? ""} botao="Voltar" onBotao={onSair} />;
    case "fechada":
      return <Aviso titulo="O professor fechou a sala" texto="Nada ficou guardado. Até o próximo quiz!" botao="Sair" onBotao={onSair} />;
    case "espera":
      return <Espera e={e} />;
    case "pergunta":
    case "enviada":
      return <NaPergunta e={e} onResponder={responder} />;
    case "resultado":
      return e.ganhou ? <GanhouPoder e={e} onUsar={usar} onGuardar={guardar} /> : <Resultado e={e} onUsar={usar} />;
    case "fim":
      return <Fim e={e} onSair={onSair} />;
  }
}

/* ---------- D2 · Esperando (com quem está na sala, decisão 14) ---------- */

const MOSTRAR_NA_ESPERA = 19;

function Espera({ e }: { e: EstadoDoAluno }) {
  // o próprio apelido sempre aparece, destacado
  const outros = e.turma.filter((a) => a !== e.apelido);
  const visiveis = outros.slice(0, MOSTRAR_NA_ESPERA - 1);
  const resto = outros.length - visiveis.length;
  return (
    <Moldura apelido={e.apelido}>
      <div className="mx-auto flex w-full max-w-[800px] flex-col items-center px-4 py-10 text-center sm:py-14">
        <AquaAnimada momento="esperando" unidade={9} rotulo="A Aqua acenando" />
        <h1 className="mt-6 text-[28px] font-bold tracking-[-0.02em] sm:text-4xl">Você entrou, {e.apelido}!</h1>
        <p className="mt-2 text-lg text-text-muted">{e.noMeio ? "O quiz já começou: você entra na próxima pergunta." : "Espere o professor começar."}</p>
        <div className="mt-10 w-full border-t border-black/[.08] pt-6 text-left">
          <p className="flex flex-wrap items-baseline gap-x-3">
            <span className="text-xl font-semibold">{e.turma.length} na sala</span>
          </p>
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
            <li className="truncate rounded-full border border-aqua bg-aqua-50 px-5 py-2.5 text-[15px] font-semibold text-aqua-on">{e.apelido} · você</li>
            {visiveis.map((a) => (
              <li key={a} className="truncate rounded-full bg-bg-subtle px-5 py-2.5 text-[15px] font-semibold">
                {a}
              </li>
            ))}
            {resto > 0 && <li className="rounded-full border border-dashed border-black/20 px-5 py-2.5 text-[15px] text-text-muted">+{resto} alunos</li>}
          </ul>
        </div>
      </div>
    </Moldura>
  );
}

/* ---------- A tela "de jogo" (ALUNO v3, decisão 35): a Aqua do aluno à esquerda, o resto à direita ---------- */

function Topo({ contador, assunto, restante, total }: { contador: string; assunto?: Assunto; restante?: number; total?: number }) {
  return (
    <header className="sticky top-0 z-10 bg-white">
      <div className="flex h-16 items-center gap-3 px-6 lg:h-[70px] lg:px-20">
        <span className="font-bold tabular-nums">{contador}</span>
        {assunto && <ChipAssunto assunto={assunto} />}
        {/* no computador o tempo fica na barra em pé ao lado da Aqua (TempoDoLado); no celular, aqui */}
        {restante !== undefined && <span className={`ml-auto text-2xl font-bold tabular-nums lg:hidden ${restante <= 5 ? "text-[#E5736F]" : ""}`}>{restante} s</span>}
      </div>
      {restante !== undefined && total !== undefined && (
        <div className="lg:hidden">
          <BarraDeTempo restante={restante} total={total} />
        </div>
      )}
    </header>
  );
}

function TelaDeJogo({ topo, lado, fundo = "", children }: { topo: React.ReactNode; lado: React.ReactNode; fundo?: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      {topo}
      <div className="grid flex-1 lg:grid-cols-[43fr_57fr]">
        {lado}
        <section className={`flex flex-col items-center justify-center px-6 py-8 lg:px-[60px] ${fundo}`}>
          <div className="flex w-full max-w-[680px] flex-col gap-5">{children}</div>
        </section>
      </div>
    </div>
  );
}

/* ---------- J1 a J3, J7 a J9 · Responder, resposta enviada e o "Sua vez!" ---------- */

function NaPergunta({ e, onResponder }: { e: EstadoDoAluno; onResponder: (r: Resposta) => void }) {
  const agora = useAgora();
  const pt = e.pergunta!;
  const restante = segundosAte(pt.prazo, agora);
  const acabou = restante === 0;
  const p = pt.pergunta;
  const vez = pt.vez;
  // o "Sua vez!" (decisão 24): quem respondeu antes e errou fica riscado
  const antes = vez && vez.tipo !== "feita" ? vez.antes : [];
  const riscadas: Riscada[] = antes.flatMap((x) => (x.como === "errou" ? [{ resposta: x.resposta, apelido: x.apelido }] : []));
  const ditos = antes.map((x) => textoDaRevelada(p, x));
  const seloDaVez = vez?.tipo === "sua" ? [...ditos, "! Sua vez: você responde primeiro"].join(" · ") : vez?.tipo === "turma" ? `${ditos.join(" · ")} · agora é a sua vez` : null;
  const dobro = pt.poder === "dobro";

  const topo = <Topo contador={`${pt.indice + 1} de ${pt.perguntas}`} assunto={p.assunto} restante={restante} total={pt.tempo} />;
  const lado = (anim: Animacao, rotulo: string, extra: Partial<React.ComponentProps<typeof LadoDaAqua>> = {}) => (
    <LadoDaAqua apelido={e.apelido} anim={anim} rotulo={rotulo} poderes={e.poderes} placa={e.placa} palco={dobro ? "dobro" : "normal"} sobre={dobro ? <DobroNaCabeca /> : undefined} tempo={{ restante, total: pt.tempo }} {...extra} />
  );

  // J3 (e SV4: quem foi sorteado no "Sua vez!" e já teve a vez dele)
  const foiAVez = vez?.tipo === "sua" || vez?.tipo === "feita";
  if (e.fase === "enviada")
    return (
      <TelaDeJogo topo={topo} lado={lado("aluno_espera", "A sua Aqua esperando", { sobre: <Pensando /> })}>
        <div className="flex flex-col items-center gap-3 text-center">
          <h1 className="text-[clamp(32px,3.4vw,48px)] font-bold">{foiAVez && !e.resposta ? "O tempo da sua vez acabou" : "Resposta enviada ✓"}</h1>
          {/* a resposta não aparece aqui: o colega do lado não copia (ADR-0040, seção 2) */}
          {foiAVez && <p className="text-lg text-text-muted">Agora a turma responde…</p>}
          {e.progresso && (
            <p className="text-lg text-text-muted">
              {e.progresso.responderam} de {e.progresso.de} já responderam
            </p>
          )}
        </div>
      </TelaDeJogo>
    );

  // J7 (quem usou o "Sua vez!") e J8 (a turma): espere a sorteada responder
  if (vez?.tipo === "esperando") {
    const usou = pt.poder === "suavez";
    return (
      <TelaDeJogo topo={topo} lado={lado(usou ? "empurra_acena" : "aluno_olha", usou ? "A sua Aqua dando tchau" : "A sua Aqua olhando")}>
        <div className="flex flex-col items-center gap-4 text-center">
          {usou && <p className="rounded-full border-[1.5px] border-aqua-ink bg-aqua-50 px-5 py-1.5 text-[15px] font-bold text-aqua-ink">! Você usou o Sua vez!</p>}
          {ditos.length > 0 && <p className="text-lg text-text-muted">{ditos.join(" · ")}</p>}
          <h1 className="text-[clamp(28px,2.8vw,40px)] font-bold">Espere {vez.de} responder</h1>
          <div className="w-[300px] max-w-full">
            <AquaDaAnimacao anim="nervosa" apelido={vez.de} rotulo={`A Aqua de ${vez.de}, nervosa debaixo do holofote`} inteira fundo={<Holofote />} />
          </div>
          <span className="text-[26px] font-bold">{vez.de}</span>
        </div>
      </TelaDeJogo>
    );
  }

  // J1, J1b, J1c, J2 (Dobro ou nada) e J9 (a sorteada, debaixo do holofote)
  const sorteada = vez?.tipo === "sua";
  return (
    <TelaDeJogo
      topo={topo}
      lado={sorteada ? lado("nervosa", "A sua Aqua, nervosa debaixo do holofote", { palco: "holofote", sobre: undefined }) : lado("aluno_olha", "A sua Aqua olhando as respostas")}
    >
      {oQueResponder(p) && <h1 className="text-center text-[clamp(26px,2.4vw,34px)] leading-snug font-bold">{oQueResponder(p)}</h1>}
      {dobro && <SeloLargo poder="dobro">{TEXTO_DO_DOBRO}</SeloLargo>}
      {seloDaVez && <SeloLargo poder="suavez">{seloDaVez}</SeloLargo>}
      {acabou && <p className="rounded-xl bg-[#FFF4E8] px-4 py-3 font-semibold text-[#CE6A1F]">O tempo acabou.</p>}
      {/* key por pergunta: o campo de digitar começa vazio em cada pergunta (achado da Grace) */}
      <Responder key={pt.indice} p={p} desligado={acabou} onResponder={onResponder} riscadas={riscadas} />
    </TelaDeJogo>
  );
}

/* ---------- J4 · Certo · J5 · Errado (sem a explicação: ela fica no projetor, decisão 10) ---------- */

function Resultado({ e, onUsar }: { e: EstadoDoAluno; onUsar: (caixa: number) => void }) {
  const r = e.resultado!;
  const dobro = r.poder === "dobro";
  // só o essencial (decisão 33): certo ou não e os pontos; o lugar e o total estão na placa
  return (
    <TelaDeJogo
      topo={<Topo contador={`${r.indice + 1} de ${r.perguntas}`} />}
      lado={
        <LadoDaAqua
          apelido={e.apelido}
          anim={r.certo ? "festa" : "aluno_triste"}
          rotulo={r.certo ? "A sua Aqua pulando de festa" : "A sua Aqua cabisbaixa"}
          poderes={e.poderes}
          onUsar={onUsar}
          placa={e.placa}
        />
      }
      fundo={r.certo ? "bg-[#E7F6EC]" : "bg-[#FBECEC]"}
    >
      <div className="flex flex-col items-center gap-2 text-center">
        <h1 className={`font-bold ${r.certo ? "text-[clamp(48px,5.6vw,80px)] text-[#1E9E5A]" : "text-[clamp(36px,4.4vw,64px)] text-[#C63434]"}`}>{r.certo ? "Certo!" : "Não foi dessa vez"}</h1>
        <p className={`text-[clamp(28px,3vw,44px)] font-bold ${r.ganhou < 0 ? "text-[#B84040]" : ""}`}>
          {r.certo ? `+${r.ganhou}` : r.ganhou < 0 ? `−${-r.ganhou}` : "0 pontos"}
        </p>
        {dobro && <p className="text-lg font-bold text-[#CE6A1F]">{r.certo ? "×2 Dobro ou nada" : "Dobro ou nada"}</p>}
      </div>
    </TelaDeJogo>
  );
}

/* ---------- J6 · A roleta caiu aqui ---------- */

function GanhouPoder({ e, onUsar, onGuardar }: { e: EstadoDoAluno; onUsar: (caixa: number) => void; onGuardar: () => void }) {
  const poder = e.ganhou!;
  const r = e.resultado;
  // o que acabou de ganhar é a última caixa: ela brilha em cima da Aqua
  const caixa = e.poderes.caixas.lastIndexOf(poder);
  return (
    <TelaDeJogo
      topo={<Topo contador={r ? `${r.indice + 1} de ${r.perguntas}` : ""} />}
      lado={<LadoDaAqua apelido={e.apelido} anim="aluno_ganhou" rotulo="A sua Aqua olhando o power-up novo" poderes={e.poderes} onUsar={onUsar} nova={caixa} placa={e.placa} />}
    >
      <div className="flex flex-col items-center gap-6 text-center">
        <h1 className="text-[clamp(28px,2.8vw,40px)] font-bold tracking-[-0.02em]">Você ganhou um power-up!</h1>
        <CartaoDoPoder poder={poder} />
        <div className="flex flex-wrap justify-center gap-4">
          <button type="button" onClick={onGuardar} className="h-16 w-[228px] rounded-full border border-[#D1D1D6] bg-white font-bold hover:bg-black/[.03]">
            Guardar
          </button>
          <button
            type="button"
            disabled={!e.poderes.podeUsar || caixa < 0}
            onClick={() => onUsar(caixa)}
            className="h-16 w-[228px] rounded-full bg-text font-bold text-white hover:opacity-90 disabled:opacity-30"
          >
            Usar na próxima pergunta
          </button>
        </div>
      </div>
    </TelaDeJogo>
  );
}

/* ---------- D6 · Fim ---------- */

function Fim({ e, onSair }: { e: EstadoDoAluno; onSair: () => void }) {
  const f = e.fim!;
  return (
    <Moldura apelido={e.apelido} contador="Fim do quiz">
      <div className="flex flex-1 flex-col items-center justify-center gap-3 px-4 py-12 text-center">
        <AquaDaAnimacao anim="festa" apelido={e.apelido} unidade={10} rotulo="A sua Aqua comemorando" />
        <h1 className="mt-4 text-4xl font-bold">Fim!</h1>
        <p className="text-lg text-text-muted">Você ficou em</p>
        <p className="text-6xl font-bold text-aqua-ink">{ordinal(f.posicao)}</p>
        {f.empatadosCom.length > 0 ? (
          <p className="text-text-muted">
            empate com {juntarNomes(f.empatadosCom.slice(0, 3))}
            {f.empatadosCom.length > 3 ? ` e mais ${f.empatadosCom.length - 3}` : ""}
          </p>
        ) : (
          f.faltaram !== null && (
            <p className="text-text-muted">
              faltaram {f.faltaram} pontos para o {ordinal(f.posicao - 1)}
            </p>
          )
        )}
        <p className="mt-2 text-lg font-semibold">
          {f.acertos} de {f.perguntas} certas · {f.pontos}
        </p>
        <button type="button" onClick={onSair} className="mt-8 rounded-full border border-black/15 px-10 py-3 font-semibold hover:bg-black/[.03]">
          Sair
        </button>
      </div>
    </Moldura>
  );
}

/* ---------- Moldura e avisos ---------- */

function Moldura({ children, apelido, contador }: { children: React.ReactNode; apelido?: string; contador?: string }) {
  return (
    <div className="flex min-h-dvh flex-col">
      {/* sem logo e sem nome no quiz (ADR-0042): o topo só existe quando tem o contador ou o apelido */}
      {(contador || apelido) && (
        <header className="border-b border-black/[.06]">
          <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
            {contador && <span className="font-bold">{contador}</span>}
            {apelido && <span className="ml-auto text-[15px] font-semibold">{apelido}</span>}
          </div>
        </header>
      )}
      <main className="flex flex-1 flex-col">{children}</main>
    </div>
  );
}

function Aviso({ titulo, texto, botao, onBotao, momento = "duvida" }: { titulo: string; texto: string; botao?: string; onBotao?: () => void; momento?: "pensando" | "duvida" }) {
  return (
    <Moldura>
      <div className="flex flex-1 flex-col items-center justify-center gap-3 px-4 py-12 text-center">
        <AquaAnimada momento={momento} unidade={8} rotulo="A Aqua" />
        <h1 className="mt-4 text-3xl font-bold">{titulo}</h1>
        <p className="max-w-md text-text-muted">{texto}</p>
        {botao && (
          <button type="button" onClick={onBotao} className="mt-6 rounded-full bg-text px-10 py-3 font-semibold text-white hover:opacity-90">
            {botao}
          </button>
        )}
      </div>
    </Moldura>
  );
}
