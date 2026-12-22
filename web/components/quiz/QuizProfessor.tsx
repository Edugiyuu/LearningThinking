"use client";

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import gsap from "gsap";
import { AQUA, Aqua, OLHO, PORTA, Pixels, type Celula } from "@/components/mascote";
import { escolherCenas, type TipoDeCena } from "@/lib/quiz/cenas";
import { abrirSala } from "@/lib/quiz/conexao";
import { ehConta, nomeAssunto, textoDaCerta, textoDaResposta, type Pergunta } from "@/lib/quiz/perguntas";
import { SalaDoProfessor, reveladas, type AlunoNaSala, type EstadoDoProfessor } from "@/lib/quiz/professor";
import { CONTAGEM_MS, NOME_TEMA, classificar, gerarCodigo, juntarNomes, montarPlano, tempoDoModelo, type Config, type NaFila } from "@/lib/quiz/quiz";
import { AquaDaCor, ChipAssunto, LETRAS, linkDoAluno, ordinal, segundosAte, useAgora, useBarraDeEspaco } from "./comum";
import { NOME_POWERUP, POWERUPS } from "@/lib/quiz/powerups";
import { AquaDaAnimacao } from "./cenas/AquaDaAnimacao";
import { CenasDaPergunta, SequenciaDeCenas } from "./cenas/CenasDaPergunta";
import { roteiroDaTita, roteiroDoEmpurrao } from "./cenas/cenas";
import { COR_DO_PODER, EFEITO_DO_PODER, MarcaDoErro, SeloDaVez, respostaCurta } from "./PowerUps";
import { CriarSala } from "./CriarSala";
import { oQueDigitar, VisualDaPergunta } from "./Responder";
import { TempoDoTopo } from "./Tempo";
import { CartaoDoArrasto, GraficoDaPergunta } from "./Arrastar";
import { fmtPeso } from "@/lib/quiz/numeros";
import { RetaDoPesoResultado } from "./RetaDoPeso";
import { RedeDesenho } from "./RedeDesenho";
import { OpcaoDesenhada, QuadradoDaCor } from "./DesenhosDasOpcoes";
import { silenciar, tocar } from "./efeitos";
import { TrocaDeTela } from "./TrocaDeTela";

// Quiz ao vivo (ADR-0034): a aba do professor, ligada ao projetor (telas P1–P6 do Figma).
// A sala vive na memória desta aba: fechou a aba, acabou a sala, e nada fica guardado.

type Aberta = { prof: SalaDoProfessor; fechar: () => void };

/** O botão de som (dos efeitos; não tem música) mora na barra de cima das telas projetadas (ADR-0035, A5), longe dos botões do professor. */
const SomDaSala = createContext<{ mudo: boolean; alternar: () => void } | null>(null);

export default function QuizProfessor({ onVoltar }: { onVoltar: () => void }) {
  const [sala, setSala] = useState<Aberta | null>(null);
  const [abrindo, setAbrindo] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [instavel, setInstavel] = useState(false);

  const abrir = async (config: Config) => {
    setAbrindo(true);
    setErro(null);
    const semente = Math.floor(Math.random() * 2 ** 31);
    const plano = montarPlano(config.assuntos, config.quantidade, semente);
    let prof: SalaDoProfessor | null = null;
    try {
      const aberta = await abrirSala(() => gerarCodigo(), {
        conectou: (c) => prof?.conectou(c),
        recebeu: (id, m) => prof?.recebeu(id, m),
        saiu: (id) => prof?.saiu(id),
        instavel: setInstavel,
      });
      prof = new SalaDoProfessor(aberta.codigo, config, plano, semente);
      setSala({ prof, fechar: aberta.fechar });
    } catch {
      setErro("Não deu para abrir a sala. Confira a internet: a sala usa um serviço público (PeerJS) para apresentar os aparelhos, e algumas redes de escola bloqueiam.");
    } finally {
      setAbrindo(false);
    }
  };

  if (!sala) return <CriarSala onAbrir={abrir} abrindo={abrindo} erro={erro} onVoltar={onVoltar} />;
  return (
    <SalaAberta
      prof={sala.prof}
      instavel={instavel}
      onFechar={() => {
        sala.prof.fechar();
        setTimeout(sala.fechar, 300); // dá tempo do aviso "fechada" chegar nos aparelhos
        setSala(null);
        onVoltar();
      }}
    />
  );
}

function SalaAberta({ prof, instavel, onFechar }: { prof: SalaDoProfessor; instavel: boolean; onFechar: () => void }) {
  const e = useSyncExternalStore(prof.assinar, prof.estado, prof.estado);
  const [mudo, setMudo] = useState(false);
  useEffect(() => silenciar(mudo), [mudo]); // os efeitos das cenas e da roleta (sem música de fundo)

  // as cenas de transição (ADR-0040): tocam uma vez por pergunta, antes do placar
  const [cenaVista, setCenaVista] = useState(-1); // a pergunta cuja cena já tocou (ou foi pulada)
  const [ultimasCenas, setUltimasCenas] = useState<TipoDeCena[]>([]); // para não repetir a mesma cena seguida
  const cenas = useMemo(() => (e.resultado ? escolherCenas(e.resultado.fila, ultimasCenas) : []), [e.resultado, ultimasCenas]);
  const indice = e.indice;
  const fimDasCenas = useCallback(() => {
    setUltimasCenas(cenas.map((c) => c.tipo));
    setCenaVista(indice);
  }, [cenas, indice]);

  // o relógio da sala: acabou o tempo, encerra a pergunta
  useEffect(() => {
    const id = setInterval(() => prof.tique(), 250);
    return () => clearInterval(id);
  }, [prof]);

  // fechar a aba fecha a sala para todos: o navegador pergunta antes
  useEffect(() => {
    const aviso = (ev: BeforeUnloadEvent) => {
      if (prof.estado().fase !== "fim") ev.preventDefault();
    };
    window.addEventListener("beforeunload", aviso);
    return () => window.removeEventListener("beforeunload", aviso);
  }, [prof]);

  const fechar = () => {
    if (e.fase === "fim" || window.confirm("A sala vai acabar para todos. Fechar?")) onFechar();
  };

  return (
    <SomDaSala.Provider value={e.fase === "espera" ? null : { mudo, alternar: () => setMudo((m) => !m) }}>
      {instavel && (
        <p className="bg-[#FFF4E8] px-4 py-2 text-center text-sm font-semibold text-[#CE6A1F]">
          A conexão com o serviço que apresenta os aparelhos caiu. Quem já está na sala continua; ninguém novo entra até voltar.
        </p>
      )}
      <TrocaDeTela chave={`${e.fase}|${e.indice}|${e.fase === "resultado" && cenaVista === e.indice ? "placar" : ""}`}>
      {e.fase === "espera" && <Espera e={e} onComecar={() => prof.comecar()} onFechar={fechar} onTirar={(a) => window.confirm(`Tirar ${a.apelido} da sala? Esse apelido não vai poder entrar de novo.`) && prof.tirar(a.id)} />}
      {e.fase === "contagem" && <Contagem e={e} prof={prof} />}
      {e.fase === "pergunta" && <PerguntaAoVivo e={e} prof={prof} />}
      {e.fase === "resultado" && cenaVista !== e.indice && (
        <CenasDaPergunta
          cenas={cenas}
          topo={`Pergunta ${e.indice + 1} de ${e.plano.length} · ${nomeAssunto(e.plano[e.indice].assunto)} · ${e.responderam >= e.participando ? "Todos responderam" : "Tempo esgotado"}`}
          onFim={fimDasCenas}
        />
      )}
      {e.fase === "resultado" && cenaVista === e.indice && <ResultadoDaPergunta e={e} prof={prof} />}
      {e.fase === "roleta" && e.roleta && <HoraDoPowerUp key={e.indice} e={e} prof={prof} />}
      {e.fase === "usaram" && <CenasDeQuemUsou key={e.indice} e={e} prof={prof} />}
      {e.fase === "fim" && <Fim e={e} prof={prof} onFechar={fechar} />}
      </TrocaDeTela>
    </SomDaSala.Provider>
  );
}

/* ---------- Topo das telas projetadas ---------- */

function Topo({ children, direita }: { children?: React.ReactNode; direita?: React.ReactNode }) {
  const som = useContext(SomDaSala);
  return (
    <header className="border-b border-black/[.06]">
      <div className="mx-auto flex h-[clamp(64px,9.8dvh,88px)] max-w-[1248px] items-center gap-6 px-6">
        {children}
        <span className="ml-auto flex items-center gap-4">
          {direita}
          {som && (
            <button
              type="button"
              onClick={som.alternar}
              aria-pressed={som.mudo}
              className="rounded-full border border-black/15 px-4 py-2 text-sm font-medium whitespace-nowrap hover:bg-black/[.03]"
            >
              {som.mudo ? "Som: desligado" : "Som: ligado"}
            </button>
          )}
        </span>
      </div>
    </header>
  );
}

/* ---------- P2 · Sala de espera ---------- */

function Espera({ e, onComecar, onFechar, onTirar }: { e: EstadoDoProfessor; onComecar: () => void; onFechar: () => void; onTirar: (a: AlunoNaSala) => void }) {
  const link = linkDoAluno(e.codigo);
  const enderecoCurto = link.replace(/^https?:\/\//, "").replace(/\/\?codigo=.*$/, "").replace(/\/entrar$/, "");
  const presentes = e.alunos.filter((a) => a.conectado);
  const ultimo = presentes[presentes.length - 1]?.id;
  // cabem 3 fileiras de 6 (P2): com mais gente, os primeiros, o último que entrou e "+N alunos"
  const CABEM = 18;
  const mostrados = presentes.length > CABEM ? [...presentes.slice(0, CABEM - 2), presentes[presentes.length - 1]] : presentes;
  const escondidos = presentes.length - mostrados.length;
  const lista = useRef<HTMLUListElement>(null);

  // quem entra aparece com um pulinho (GSAP)
  useLayoutEffect(() => {
    const novo = lista.current?.querySelector(`[data-id="${ultimo}"]`);
    if (!novo || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // context + revert: ao limpar, o GSAP devolve o estilo original (senão o item fica preso invisível)
    const ctx = gsap.context(() => {
      gsap.timeline().from(novo, { scale: 0.6, opacity: 0, duration: 0.35, ease: "back.out(2)" });
    });
    return () => ctx.revert();
  }, [ultimo]);

  return (
    <div className="flex min-h-dvh flex-col">
      <Topo
        direita={<span className="hidden text-[13px] text-text-subtle md:inline">Não feche esta aba: a sala acaba para todos.</span>}
      >
        <span className="flex items-center gap-2 rounded-full border border-aqua-ink bg-aqua-50 px-4 py-1.5 text-sm font-semibold text-aqua-on">
          <span className="size-2.5 rounded-full bg-[#1E9E5A]" /> Quiz ao vivo · sala aberta
        </span>
      </Topo>
      <main className="mx-auto w-full max-w-[1248px] flex-1 px-6 pt-[clamp(24px,5.3dvh,48px)] pb-8">
        {/* P2 no Figma: o endereço, o cartão do código (880 × 210), a turma em 6 colunas e o aviso do × */}
        <div className="flex flex-col items-center text-center">
          <p className="text-[clamp(18px,1.8vw,26px)] text-text-muted">
            Entre em {enderecoCurto} e digite o código da sala:
          </p>
          <p className="mt-8 grid h-[clamp(110px,min(14.6vw,23.3dvh),210px)] w-full max-w-[880px] place-items-center rounded-[36px] bg-aqua-50 font-mono text-[clamp(56px,min(10.8vw,17.3dvh),156px)] leading-none font-bold tracking-[0.12em] text-aqua-on ring-2 ring-aqua-ink">
            {e.codigo}
          </p>
        </div>
        <div className="mt-11 border-t border-black/[.08] pt-7">
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <Aqua unidade={3} />
            <span className="text-2xl font-bold">{presentes.length} na sala</span>
            <span className="text-[15px] text-text-subtle">os apelidos aparecem aqui quando cada um entra</span>
          </p>
          <ul ref={lista} className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-6">
            {mostrados.map((a) => (
              <li key={a.id} data-id={a.id} className={`flex h-[46px] items-center gap-2 rounded-full pr-2 pl-5 text-[17px] font-semibold ${a.id === ultimo ? "border border-aqua bg-aqua-50" : "bg-bg-subtle"}`}>
                <span className="min-w-0 flex-1 truncate">
                  {a.apelido}
                  {a.id === ultimo && presentes.length > 1 && " · entrou agora"}
                </span>
                <button type="button" onClick={() => onTirar(a)} aria-label={`Tirar ${a.apelido} da sala`} className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-xl font-medium text-text-subtle hover:bg-black/[.06] hover:text-text">
                  ×
                </button>
              </li>
            ))}
            {escondidos > 0 && <li className="flex h-[46px] items-center rounded-full border border-dashed border-[#C7C7CC] pl-5 text-[17px] text-text-muted">+{escondidos} alunos</li>}
          </ul>
          {presentes.length > 0 && <p className="mt-3 text-sm text-aqua-ink">O × em cada apelido tira o aluno da sala, depois de confirmar. Aquele apelido não entra de novo.</p>}
        </div>
      </main>
      <footer className="border-t border-black/[.08] bg-[#FAFAFA]">
        <div className="mx-auto flex max-w-[1248px] flex-col gap-4 px-4 py-6 sm:flex-row sm:items-center sm:px-6">
          <div className="flex-1">
            <p className="text-[17px] font-semibold">
              {NOME_TEMA[e.config.tema]} · {e.plano.length} perguntas
            </p>
            <p className="text-sm text-text-muted">
              A turma toda com os mesmos números · alternativas {e.config.tempoAlternativas} s · contas {e.config.tempoContas} s
              {e.config.powerUps.ligados && ` · power-ups a cada ${e.config.powerUps.aCada}`}
            </p>
          </div>
          <button type="button" onClick={onFechar} className="h-13 rounded-full border border-black/15 bg-white px-8 py-3 font-medium hover:bg-black/[.03]">
            Fechar sala
          </button>
          <button
            type="button"
            onClick={onComecar}
            disabled={presentes.length === 0}
            className="rounded-full bg-text px-10 py-3.5 font-semibold text-white hover:opacity-90 disabled:opacity-30"
          >
            Começar →
          </button>
        </div>
      </footer>
    </div>
  );
}

/* ---------- P3 · A pergunta ao vivo ---------- */

/** No projetor, o neurônio onde o aluno digita aparece com "?" (sem campo). */
function desenhoProjetado(p: Pergunta) {
  if (!p.desenho) return null;
  const f = p.forma;
  if (f.tipo === "numero" && f.alvo?.tipo === "neuronio") return { ...p.desenho, textos: { ...p.desenho.textos, [f.alvo.id]: "?" }, destaque: [...p.desenho.destaque, f.alvo.id] };
  return p.desenho;
}

/** O que o aluno faz no computador dele, no rodapé do projetor. `riscadas`: as alternativas que saíram ("Sua vez!"). */
function oQueFazer(p: Pergunta, riscadas: number[] = []): string {
  const f = p.forma;
  if (f.tipo === "alternativas") {
    const letras = LETRAS.slice(0, f.opcoes.length).filter((_, i) => !riscadas.includes(i));
    return letras.length === 1 ? letras[0] : `${letras.slice(0, -1).join(", ")} ou ${letras[letras.length - 1]}`;
  }
  if (f.tipo === "linha") return "subir, descer ou não mudar";
  if (f.tipo === "arrastar") return "arraste a barra";
  return `digite ${oQueDigitar(f.rotulo)}`;
}

/** Acertou: verde, com a Aqua de festa; errou: vermelho, com a Aqua triste (decisão 36, P3u e P3t). */
const TOM = {
  acertou: { cor: "#1E9E5A", fundo: "#E9F7EF", anim: "festa" },
  errou: { cor: "#C63434", fundo: "#FBECEC", anim: "aluno_triste" },
} as const;

/** O selo depois da vez de quem foi sorteado: "✓ Theo acertou: respondeu C · agora é a vez da turma". */
function SeloDoQueDeu({ texto, apelido, como }: { texto: string; apelido: string; como: "acertou" | "errou" }) {
  const t = TOM[como];
  return (
    <p className="flex w-fit items-center gap-3 rounded border px-4 py-2 text-xl font-bold" style={{ color: t.cor, borderColor: t.cor, background: t.fundo }}>
      <AquaDaAnimacao anim={t.anim} apelido={apelido} unidade={2} />
      {texto}
    </p>
  );
}

/** O momento (P3v): por 2 s, por cima da pergunta, se quem foi sorteado acertou ou errou. */
function MomentoDaVez({ apelido, como, depois }: { apelido: string; como: "acertou" | "errou"; depois: string }) {
  const t = TOM[como];
  return (
    <div className="fixed inset-0 z-20 grid place-items-center bg-white/80" role="status">
      <div className="flex h-[420px] w-[640px] max-w-[92vw] flex-col items-center justify-center rounded-[24px] border-2" style={{ borderColor: t.cor, background: t.fundo }}>
        <div className="w-[210px]">
          <AquaDaAnimacao anim={t.anim} apelido={apelido} rotulo={`A Aqua de ${apelido}`} inteira />
        </div>
        <p className="mt-2 text-[56px] leading-tight font-bold" style={{ color: t.cor }}>
          {como === "acertou" ? `${apelido} acertou!` : `${apelido} errou`}
        </p>
        <p className="mt-2 text-[22px] text-[#6E6E73]">{depois}</p>
      </div>
    </div>
  );
}

function PerguntaAoVivo({ e, prof }: { e: EstadoDoProfessor; prof: SalaDoProfessor }) {
  const agora = useAgora();
  const item = e.plano[e.indice];
  const p = prof.perguntaDe(e.indice); // a mesma de todos os alunos
  const total = ehConta(p) ? e.config.tempoContas : e.config.tempoAlternativas;
  // durante o momento (decisão 36) o relógio da vez seguinte ainda não começou: fica cheio, e não
  // com os 2 s do cartão a mais (mostrava 22 s numa pergunta de 20 s; revisão de 2026-12-18)
  const restante = e.momento ? total : segundosAte(e.prazo, agora);
  const desenho = desenhoProjetado(p);
  const temVisual = Boolean(p.amostra || p.termometro || p.fala || p.fimDaRede || p.retaDoPeso || desenho);
  const f = p.forma;
  // alternativas desenhadas (R1 e E1 no Figma): os 4 cartões em 2 colunas, na largura toda
  const desenhadas = f.tipo === "alternativas" && f.opcoes.some((o) => o.desenho);
  // o "Sua vez!" (decisão 24): de quem é a vez e o que a turma já sabe de quem respondeu antes
  const { fila, atual } = e.vez;
  const daVez = fila[atual]; // undefined: a vez da turma (ou pergunta sem "Sua vez!")
  const antes = reveladas(fila, atual);
  const erros = antes.flatMap((x) => (x.como === "errou" ? [x] : []));
  const errouNa = (i: number) => erros.filter((x) => x.resposta.tipo === "alternativa" && x.resposta.indice === i).map((x) => x.apelido);
  const riscadas = f.tipo === "alternativas" ? f.opcoes.map((_, i) => i).filter((i) => errouNa(i).length > 0) : [];
  // decisão 36: o projetor diz se cada sorteado acertou ou errou, e mostra o que ele respondeu
  const feitos = fila.slice(0, atual);
  const acertos = feitos.filter((v) => v.como === "acertou" && v.resposta);
  const acertouNa = (i: number) => acertos.filter((v) => v.resposta!.tipo === "alternativa" && v.resposta!.indice === i).map((v) => v.apelido);
  const ditos = feitos.map((v) =>
    v.como === "acertou" && v.resposta
      ? `✓ ${v.apelido} acertou: respondeu ${respostaCurta(p, v.resposta)}`
      : v.como === "errou" && v.resposta
        ? `✗ ${v.apelido} errou: respondeu ${respostaCurta(p, v.resposta)}`
        : `${v.apelido} não respondeu`,
  );
  const selo = daVez ? [...ditos, `! Sua vez · ${daVez.apelido} responde primeiro`].join(" · ") : fila.length > 0 ? `${ditos.join(" · ")} · agora é a vez da turma` : null;
  const ultimo = feitos[feitos.length - 1];
  const tomDoSelo = !daVez && (ultimo?.como === "acertou" || ultimo?.como === "errou") ? ultimo.como : null;
  // fora das alternativas, a resposta de quem respondeu antes aparece no rodapé ("Theo respondeu 0,42")
  const errosForaDasLetras = f.tipo === "alternativas" ? [] : erros;
  const acertosForaDasLetras = f.tipo === "alternativas" ? [] : acertos;
  const momento = e.momento;
  useEffect(() => {
    if (momento?.como === "acertou") tocar("vitoria");
  }, [momento?.ate, momento?.como]);

  // com o desenho da rede, ela ocupa toda a altura que sobra (a rede é o principal, não o texto)
  const estica = f.tipo === "arrastar" || (temVisual && !(f.tipo === "alternativas" && desenhadas));
  // V5 no Figma: com o desenho da rede, ela fica com ~900 px e as alternativas numa coluna estreita ao lado
  const redeGrande = f.tipo === "alternativas" && Boolean(desenho) && !desenhadas;
  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh">
      <Topo
        direita={
          <>
            {daVez ? (
              <span className="text-lg font-bold">Vez de {daVez.apelido}</span>
            ) : (
              <span className="hidden text-xl font-bold tabular-nums sm:inline">
                {e.responderam} de {e.participando} responderam
              </span>
            )}
            <TempoDoTopo restante={restante} />
          </>
        }
      >
        <span className="font-semibold">
          Pergunta {e.indice + 1} de {e.plano.length}
        </span>
        <ChipAssunto assunto={item.assunto} />
      </Topo>
      {momento && <MomentoDaVez apelido={momento.apelido} como={momento.como} depois={daVez ? `agora é a vez de ${daVez.apelido}` : "agora é a vez da turma"} />}
      <main className="mx-auto flex min-h-0 w-full max-w-[1248px] flex-1 flex-col gap-[clamp(12px,2.6dvh,24px)] px-4 py-[clamp(16px,3.5dvh,32px)] sm:px-6">
        <div className="flex flex-col gap-3">
          <h1 className={`${f.tipo === "alternativas" ? "text-[clamp(24px,min(3.1vw,4.9dvh),44px)]" : "text-[clamp(24px,min(2.8vw,4.4dvh),40px)]"} leading-[1.2] font-bold`}>{p.enunciado}</h1>
          {selo &&
            (tomDoSelo ? (
              <SeloDoQueDeu texto={selo} apelido={ultimo.apelido} como={tomDoSelo} />
            ) : (
              <SeloDaVez texto={selo} apelido={daVez?.apelido ?? fila[fila.length - 1]?.apelido} projetado />
            ))}
        </div>
        {/* sem desenho, as alternativas ocupam a largura toda; com desenho, metade cada (ADR-0035, C6) */}
        <div className={`grid min-h-0 flex-1 gap-6 ${estica ? "lg:grid-rows-[minmax(0,1fr)]" : "content-start"} ${redeGrande ? "lg:grid-cols-[minmax(0,900fr)_minmax(270px,300fr)] lg:gap-8" : f.tipo === "alternativas" && temVisual ? "lg:grid-cols-[560fr_600fr] lg:gap-10" : ""}`}>
          <div className={temVisual ? "flex min-h-0 flex-col gap-4" : "hidden"}>
            <VisualDaPergunta p={p} projetado />
            {desenho && (
              <div className="flex min-h-0 flex-1 flex-col justify-center rounded-[24px] border border-black/[.08] bg-[#FAFAFA] p-4">
                {/* a rede ocupa todo o espaço que sobra, na proporção do desenho (900 × 400), sem nunca fazer a página rolar */}
                <div className="grid min-h-[200px] flex-1 place-items-center [container-type:size]">
                  <RedeDesenho desenho={desenho} linhaDaPergunta={f.tipo === "linha" ? f.linha : undefined} className="mx-auto max-w-[min(100cqw,calc(100cqh*2.25))]" />
                </div>
                <p className="mt-2 text-center text-[13px] text-text-subtle">Linha verde: peso positivo · vermelha: negativo · mais grossa: peso maior.</p>
              </div>
            )}
          </div>
          {f.tipo === "arrastar" && (
            // A1 e B1 no Figma: o gráfico sem a Aqua (cada aluno arrasta no computador) e a dica ao lado
            // B1 no Figma: o gráfico na largura toda, sem cartão ao lado (o rodapé já diz "arraste a barra")
            <div className="grid min-h-0 place-items-center [container-type:size]">
              <div className={`w-full ${f.grafico.tipo === "sigmoide" ? "max-w-[min(100cqw,calc(100cqh*2.25))]" : "max-w-[min(100cqw,calc(100cqh*2.6))]"}`}>
                <GraficoDaPergunta f={f} />
              </div>
            </div>
          )}
          {f.tipo === "alternativas" && desenhadas && (
            // content-start: os cartões ficam do tamanho do desenho (590 × 225 no Figma), sem esticar
            // até o fim da tela com metade vazia (revisão de 2026-12-18)
            <ol className="grid content-start gap-5 lg:grid-cols-2">
              {f.opcoes.map((o, i) => {
                const erraram = errouNa(i);
                const acertaram = acertouNa(i);
                return (
                  <li
                    key={i}
                    className={`relative overflow-hidden rounded-[24px] bg-white ${
                      erraram.length ? "border-2 border-black/10 opacity-40" : acertaram.length ? "border-2 border-[#1E9E5A] bg-[#E9F7EF]" : "border-2 border-[#D2D2D7]"
                    }`}
                  >
                    {o.desenho && <OpcaoDesenhada desenho={o.desenho} letra={LETRAS[i]} />}
                    {erraram.length > 0 && (
                      <span className="absolute right-4 bottom-4">
                        <MarcaDoErro apelidos={erraram} />
                      </span>
                    )}
                    {acertaram.length > 0 && <span className="absolute top-4 right-5 text-lg font-bold text-[#1E9E5A]">✓ {acertaram.join(", ")}</span>}
                  </li>
                );
              })}
            </ol>
          )}
          {f.tipo === "alternativas" && !desenhadas && (
            <ol className={redeGrande ? "flex min-h-0 flex-col justify-center gap-4" : temVisual ? "flex min-h-0 flex-col gap-[clamp(10px,2.2dvh,20px)]" : "grid content-start gap-5 lg:grid-cols-2"}>
              {f.opcoes.map((o, i) => {
                const erraram = errouNa(i);
                const riscada = erraram.length > 0;
                const acertaram = acertouNa(i); // a certa, de quem foi sorteado e acertou (P3u)
                const certa = acertaram.length > 0;
                return (
                  <li
                    key={i}
                    className={`flex items-center ${redeGrande ? "min-h-[72px] gap-4 px-5 py-3 text-[clamp(18px,1.6vw,24px)]" : `flex-1 gap-5 px-6 py-3 text-[clamp(22px,2.2vw,32px)] ${temVisual ? "min-h-[56px]" : "min-h-[128px]"}`} rounded-[24px] border-2 font-bold ${
                      riscada ? "border-[#E5E5EA] bg-[#F2F2F5] text-text-subtle/60" : certa ? `border-[#1E9E5A] bg-[#E9F7EF]` : "border-[#D2D2D7] bg-white"
                    }`}
                  >
                    <span className={`grid ${redeGrande ? "size-10 text-xl" : "size-12 text-2xl"} shrink-0 place-items-center rounded-full font-bold ${riscada ? "bg-[#E5E5EA] text-[#A1A1A6]" : certa ? "bg-[#1E9E5A] text-white" : "bg-aqua-50 text-aqua-ink"}`}>{LETRAS[i]}</span>
                    {p.fimDaRede && <QuadradoDaCor texto={o.texto} />}
                    <span className={riscada ? "line-through" : undefined}>{o.texto}</span>
                    {riscada && <MarcaDoErro apelidos={erraram} />}
                    {certa && <span className={`ml-auto shrink-0 text-lg font-bold text-[#1E9E5A]`}>✓ {acertaram.join(", ")}</span>}
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      </main>
      <footer className="mx-auto flex w-full max-w-[1248px] flex-wrap items-center gap-3 px-6 pt-[clamp(8px,1.8dvh,16px)] pb-[clamp(16px,4.4dvh,40px)]">
        {/* discreto: o aluno já sabe que responde no computador; só lembra o que fazer (pedido do autor, 2026-12-21) */}
        <span className="flex items-center text-[15px] text-text-muted">
          {daVez ? (
            `Vez de ${daVez.apelido}`
          ) : (
            <span>
              No computador: <b className="font-semibold text-text">{oQueFazer(p, riscadas)}</b>
            </span>
          )}
        </span>
        {acertosForaDasLetras.map((v) => (
          <span key={v.apelido} className={`rounded-full border-2 border-[#1E9E5A] bg-[#E9F7EF] px-6 py-3 text-xl font-semibold`}>
            {respostaCurta(p, v.resposta!)} <span className={`text-[#1E9E5A]`}>✓ {v.apelido}</span>
          </span>
        ))}
        {errosForaDasLetras.map((x) => (
          <span key={x.apelido} className="rounded-full bg-[#F2F2F5] px-6 py-3 text-xl font-semibold">
            <span className="text-text-subtle line-through">{respostaCurta(p, x.resposta)}</span> <span className="text-[#B84040]">✗ {x.apelido}</span>
          </span>
        ))}
        <span className="ml-auto flex gap-3">
          <button type="button" onClick={() => prof.maisTempo(15)} className="h-[clamp(44px,6.7dvh,60px)] min-w-[120px] rounded-full border-2 border-[#D1D1D6] bg-white px-6 text-[clamp(15px,2dvh,18px)] font-bold hover:bg-black/[.03]">
            +15 s
          </button>
          <button type="button" onClick={() => prof.encerrar()} className="h-[clamp(44px,6.7dvh,60px)] min-w-[180px] rounded-full border-2 border-[#D1D1D6] bg-white px-6 text-[clamp(15px,2dvh,18px)] font-bold hover:bg-black/[.03]">
            Encerrar agora
          </button>
        </span>
      </footer>
    </div>
  );
}

/* ---------- P3c · A contagem 3, 2, 1 ---------- */

/** A Aqua olhando para o círculo da contagem (os olhos uma célula para a direita). */
const AQUA_OLHANDO: Celula[] = [
  [1, 0, 8, 5, AQUA],
  [4, 1, 1, 2, OLHO],
  [7, 1, 1, 2, OLHO],
  [0, 2, 1, 1, PORTA],
  [9, 2, 1, 1, PORTA],
  [2, 5, 1, 1, AQUA],
  [7, 5, 1, 1, AQUA],
];

const PASSOS_DA_CONTAGEM = ["3", "2", "1", "já!"] as const;

/** O que o círculo mostra: 3, 2 e 1 por um segundo cada, e "já!" no último meio segundo. */
function passoDaContagem(fimDaContagem: number | null, agora: number): number {
  const falta = fimDaContagem === null ? 0 : fimDaContagem - agora;
  const segundos = Math.ceil((falta - (CONTAGEM_MS - 3000)) / 1000); // 3, 2, 1, e 0 = "já!"
  return Math.min(3, Math.max(0, 3 - segundos));
}

function Contagem({ e, prof }: { e: EstadoDoProfessor; prof: SalaDoProfessor }) {
  const agora = useAgora(100);
  const passo = passoDaContagem(e.fimDaContagem, agora);
  const item = e.plano[e.indice];
  const f = prof.perguntaDe(e.indice).forma; // a pergunta que vem (o aluno ainda não recebeu)
  const tipo = f.tipo === "numero" ? "Conta" : f.tipo === "linha" ? "Subir, descer ou não mudar" : f.tipo === "arrastar" ? "Arrastar a barra" : "Alternativas";
  const numero = useRef<HTMLSpanElement>(null);

  // cada número entra com um pulinho (GSAP)
  useLayoutEffect(() => {
    if (!numero.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.timeline().from(numero.current, { scale: 0.4, opacity: 0, duration: 0.35, ease: "back.out(2.5)" });
    });
    return () => ctx.revert();
  }, [passo]);

  return (
    <div className="flex min-h-dvh flex-col px-4 py-8 sm:px-20">
      <p className="text-[15px] font-semibold text-text-muted">
        Pergunta {e.indice + 1} de {e.plano.length} · {nomeAssunto(item.assunto)}
      </p>
      <main className="flex flex-1 flex-col items-center justify-center">
        <div className="flex items-center gap-[120px]">
          <span className="hidden md:block">
            <Pixels celulas={AQUA_OLHANDO} colunas={10} linhas={6} unidade={16} />
          </span>
          <span className="grid size-[320px] place-items-center rounded-full border-[10px] border-aqua-ink bg-aqua-50" role="timer" aria-live="assertive">
            <span ref={numero} className={`leading-none font-bold text-aqua-ink ${passo === 3 ? "text-[120px]" : "text-[200px]"}`}>
              {PASSOS_DA_CONTAGEM[passo]}
            </span>
          </span>
          <span className="hidden w-[160px] md:block" aria-hidden />
        </div>
        <h1 className="mt-14 text-[44px] font-bold">Prepare-se!</h1>
        <p className="mt-2 text-2xl text-text-muted">
          {tipo} · {tempoDoModelo(item.modelo, e.config)} s
        </p>
      </main>
    </div>
  );
}

/* ---------- P4 · O resultado da pergunta ---------- */

function ResultadoDaPergunta({ e, prof }: { e: EstadoDoProfessor; prof: SalaDoProfessor }) {
  const r = e.resultado!;
  const item = e.plano[e.indice];
  const p = prof.perguntaDe(e.indice);
  const ultima = e.indice + 1 >= e.plano.length;

  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh">
      <Topo direita={<span className="text-[15px] text-text-muted">{r.podio.every((a) => a.como !== "sem-resposta") ? "Todos responderam" : "Tempo esgotado"}</span>}>
        <span className="font-semibold">
          Pergunta {e.indice + 1} de {e.plano.length}
        </span>
        <ChipAssunto assunto={item.assunto} />
      </Topo>
      <main className="mx-auto flex min-h-0 w-full max-w-[1248px] flex-1 flex-col px-4 py-[clamp(12px,3dvh,32px)] sm:px-6">
        <p className="text-[clamp(16px,2.2dvh,20px)] text-text-muted">{p.enunciado}</p>
        <h1 className="mt-1 text-[clamp(32px,min(4.5vw,6.7dvh),60px)] font-bold tracking-[-0.02em]">
          {r.acertaram} de {r.participaram} {r.acertaram === 1 ? "acertou" : "acertaram"}
        </h1>

        <div className="mt-[clamp(12px,2.6dvh,24px)] grid min-h-0 flex-1 content-start gap-5 lg:grid-cols-[1.7fr_1fr] lg:grid-rows-[minmax(0,1fr)] lg:content-stretch">
          <PlacarDaPergunta fila={r.fila} indice={e.indice} />

          {p.forma.tipo === "arrastar" ? (
            // A3 e B3 no Figma: um título, o desenho com onde cada aluno soltou e uma frase
            <section className="flex min-h-0 flex-col rounded-[24px] border border-aqua bg-aqua-50 p-[clamp(16px,2.6dvh,24px)]">
              <h2 className="text-xs font-semibold tracking-[0.1em] text-aqua-ink">
                POR QUE {p.forma.grafico.tipo === "sigmoide" ? "NO 0" : fmtPeso(p.forma.certa)}?
              </h2>
              {/* o desenho (384 × 380) encolhe com a altura: a frase de baixo não sai do cartão */}
              <div className="mt-3 grid min-h-0 flex-1 place-items-center [container-type:size]">
                <div className="w-full max-w-[min(100cqw,100cqh)]">
                <CartaoDoArrasto
                  f={p.forma}
                  pontos={e.alunos.flatMap((a) => {
                    const x = a.respostas[e.indice];
                    return x?.resposta?.tipo === "numero" ? [{ valor: x.resposta.valor, certo: x.certo }] : [];
                  })}
                />
                </div>
              </div>
            </section>
          ) : (
          /* a conta certa explicada (só aqui, decisão 10): a mesma para a turma toda */
          <section className="min-h-0 overflow-y-auto rounded-[24px] border border-aqua bg-aqua-50 p-[clamp(16px,2.6dvh,24px)]">
            <h2 className="text-xs font-semibold tracking-[0.1em] text-aqua-ink">A CONTA CERTA</h2>
            {/* T2 no Figma: no resultado do treino a seta aparece inteira, como no tutorial */}
            {p.retaDoPeso && (
              <div className="mt-3 rounded-2xl bg-white p-2">
                <RetaDoPesoResultado antes={p.retaDoPeso.antes} depois={p.retaDoPeso.depois} />
              </div>
            )}
            <ol className="mt-[clamp(10px,2.2dvh,20px)] flex flex-col gap-[clamp(8px,1.8dvh,16px)]">
              {p.conta.map((passo, i) => (
                <li key={i} className="flex gap-3">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-aqua-ink text-sm font-bold text-white">{i + 1}</span>
                  <span className="text-[17px] leading-snug">
                    {passo.rotulo}
                    <br />
                    <b className="text-lg">{passo.conta}</b>
                  </span>
                </li>
              ))}
            </ol>
            <p className="mt-[clamp(8px,1.8dvh,16px)] text-[17px]">
              A certa: <b>{textoDaCerta(p)}</b>
            </p>
            {p.porque && (
              <div className="mt-[clamp(10px,2.2dvh,20px)] border-t border-aqua pt-[clamp(8px,1.8dvh,16px)] text-[15px] text-aqua-on">
                <p className="font-semibold">Por quê?</p>
                <p className="mt-1">{p.porque}</p>
              </div>
            )}
          </section>
          )}
        </div>
      </main>
      {/* o botão fica sempre à vista: com a conta das 4 redes, ele caía abaixo da tela (revisão de 2026-12-18) */}
      <footer className="sticky bottom-0 mx-auto flex w-full max-w-[1248px] flex-col gap-4 bg-white/95 px-4 py-[clamp(8px,1.8dvh,16px)] sm:flex-row sm:items-center sm:px-6 sm:pb-[clamp(12px,3.5dvh,32px)]">
        <button type="button" onClick={() => prof.proxima()} className="ml-auto rounded-full bg-text px-8 py-3.5 font-semibold text-white hover:opacity-90">
          {ultima ? "Ver o resultado final →" : "Próxima pergunta →"}
        </button>
      </footer>
    </div>
  );
}

const NO_PLACAR = 10;

/**
 * O placar da pergunta (P4, ADR-0040): os 10 primeiros em duas colunas. Cada linha tem a posição,
 * a Aqua da cor do aluno, o apelido, quanto ganhou nesta pergunta, o total e quanto andou na fila.
 * Com pontos pela rapidez quase ninguém empata, por isso os degraus por pontos saíram.
 */
function PlacarDaPergunta({ fila, indice }: { fila: NaFila[]; indice: number }) {
  const raiz = useRef<HTMLElement>(null);
  const primeiros = fila.slice(0, NO_PLACAR);
  const resto = fila.length - primeiros.length;

  // as linhas entram uma depois da outra (GSAP)
  useLayoutEffect(() => {
    if (!raiz.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.from("[data-linha-placar]", { y: 14, opacity: 0, duration: 0.35, stagger: 0.05, ease: "power2.out" });
    }, raiz);
    return () => ctx.revert();
  }, [indice]);

  return (
    <section ref={raiz} className="rounded-[24px] border border-black/[.08] bg-white p-5">
      <h2 className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs font-semibold tracking-[0.1em] text-text-muted">
        PLACAR
      </h2>
      <ol className="mt-4 grid grid-flow-col grid-rows-5 gap-x-5 gap-y-2.5 max-lg:grid-flow-row max-lg:grid-rows-none">
        {primeiros.map((x) => (
          <LinhaDoPlacar key={x.id} x={x} />
        ))}
      </ol>
      {resto > 0 && <p className="mt-4 px-1 text-[13px] text-text-subtle">+{resto} {resto === 1 ? "aluno" : "alunos"} abaixo</p>}
    </section>
  );
}

function LinhaDoPlacar({ x }: { x: NaFila }) {
  const errou = x.como === "errou";
  const andou = x.antes === null ? 0 : x.antes - x.posicao;
  const como = x.como === "acertou" ? "acertou" : x.como === "errou" ? "errou" : "sem-resposta";
  return (
    <li data-linha-placar className={`flex h-[clamp(40px,calc((100dvh-500px)/5),62px)] items-center gap-3 rounded-xl px-3.5 ${errou ? "bg-[#FFEFEF]" : "bg-[#F5F5F7]"}`}>
      <span className="w-9 text-xl font-bold tabular-nums">{ordinal(x.posicao)}</span>
      <AquaDaCor apelido={x.apelido} como={como} unidade={4} />
      <span className="min-w-0 flex-1 truncate text-[17px] font-bold">{x.apelido}</span>
      <span className={`w-14 text-right text-[15px] font-bold tabular-nums ${x.ganhou > 0 ? "text-[#1E9E5A]" : "text-[#B84040]"}`}>
        {x.como === "fora" ? "" : x.ganhou < 0 ? `−${-x.ganhou}` : `+${x.ganhou}`}
      </span>
      <span className="w-14 text-right text-xl font-bold tabular-nums">{x.pontos}</span>
      <span className={`w-9 text-sm font-bold tabular-nums ${andou > 0 ? "text-[#1E9E5A]" : andou < 0 ? "text-[#B84040]" : "text-text-subtle"}`}>
        {x.antes === null ? "" : andou > 0 ? `▲${andou}` : andou < 0 ? `▼${-andou}` : "="}
      </span>
    </li>
  );
}

/* ---------- H1 e H2 · A hora do power-up (a roleta) ---------- */

/**
 * Os passos de uma roleta que para no cartão `alvo`: a luz vai e volta pelos cartões (como um
 * marcador deslizando, sem pular do último para o primeiro), dá umas voltas e vai ficando mais
 * devagar. `t`: quando ela chega em cada cartão (s).
 */
function passosDaRoleta(quantos: number, alvo: number, voltas: number, rapido: number, devagar: number) {
  if (quantos <= 1) return [{ t: 0, luz: 0 }];
  const periodo = 2 * quantos - 2;
  const onde = (k: number) => (k % periodo < quantos ? k % periodo : periodo - (k % periodo));
  let n = voltas * periodo + 1;
  while (onde(n - 1) !== alvo) n++;
  let t = 0;
  return Array.from({ length: n }, (_, k) => {
    const passo = { t, luz: onde(k) };
    t += rapido + (devagar - rapido) * (k / Math.max(1, n - 1)) ** 2;
    return passo;
  });
}

/**
 * O marcador da roleta (a borda e a seta) desliza de um cartão para o outro com o GSAP: em cada
 * passo ele fica parado um instante no cartão (a luz acende, tique) e vai até o próximo; no
 * último, para (som de parar). `cor`: a cor do marcador em cada cartão (o power-up tem a dele).
 */
function deslizarMarcador(
  tl: gsap.core.Timeline,
  marcador: HTMLElement,
  cartoes: HTMLElement[],
  luzes: { t: number; luz: number }[],
  acender: (i: number) => void,
  cor: (i: number) => string,
) {
  // medido na hora em que o marcador sai (funções do GSAP): os cartões mudam de tamanho com a tela
  const onde = (i: number) => ({
    x: () => cartoes[i].offsetLeft,
    y: () => cartoes[i].offsetTop,
    width: () => cartoes[i].offsetWidth,
    height: () => cartoes[i].offsetHeight,
    color: cor(i),
    borderColor: cor(i),
  });
  gsap.set(marcador, { ...onde(luzes[0].luz), autoAlpha: 1 });
  marcador.dataset.cartao = String(luzes[luzes.length - 1].luz);
  luzes.forEach((p, i) => {
    const ultimo = i === luzes.length - 1;
    tl.call(
      () => {
        acender(p.luz);
        tocar(ultimo ? "roleta_para" : "roleta_tique");
      },
      [],
      p.t,
    );
    if (ultimo) return;
    const proximo = luzes[i + 1];
    const intervalo = proximo.t - p.t;
    // fica 35% do intervalo no cartão e desliza no resto; a luz apaga quando ele sai
    tl.call(acender, [-1], p.t + intervalo * 0.35);
    tl.to(marcador, { ...onde(proximo.luz), duration: intervalo * 0.65, ease: i === luzes.length - 2 ? "power2.out" : "power1.inOut" }, p.t + intervalo * 0.35);
  });
}

/** A borda e a seta da roleta: um só, por cima dos cartões, que o GSAP move (x, y e a cor). */
function Marcador({ ref }: { ref: React.Ref<HTMLDivElement> }) {
  return (
    <div ref={ref} aria-hidden className="pointer-events-none invisible absolute top-0 left-0 z-10 rounded-[24px] border-[3px]">
      <span className="absolute -top-12 left-1/2 -translate-x-1/2 text-4xl">▼</span>
    </div>
  );
}

/**
 * H1 → H2 (decisões 8 e 15): uma luz passa pelos cartões do 1º, 2º e 3º, cada vez mais devagar,
 * e para em quem ganha; depois outra roleta sorteia qual power-up. Quando a segunda para, o
 * power-up vai para o inventário de quem ganhou (e a tela dele mostra). O sorteio já foi feito
 * pela aba do professor: a animação só mostra o resultado. A borda e a seta deslizam (GSAP).
 */
function HoraDoPowerUp({ e, prof }: { e: EstadoDoProfessor; prof: SalaDoProfessor }) {
  const roleta = e.roleta!;
  const alvo = Math.max(0, roleta.candidatos.findIndex((c) => c.id === roleta.ganhador));
  const ganhador = roleta.candidatos[alvo];
  const alvoDoPoder = POWERUPS.indexOf(roleta.poder);
  const [luz, setLuz] = useState(-1);
  const [etapa, setEtapa] = useState<"quem" | "qual" | "pronto">("quem");
  const [luzDoPoder, setLuzDoPoder] = useState(-1);
  const marcador = useRef<HTMLDivElement>(null);
  const cartoes = useRef<HTMLElement[]>([]);
  const marcadorDoPoder = useRef<HTMLDivElement>(null);
  const cartoesDoPoder = useRef<HTMLElement[]>([]);
  const menos = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // a tela mudou de tamanho (os cartões encolhem ou mudam de linha): o marcador volta para cima do
  // cartão onde a roleta para, sem esperar a próxima volta
  useEffect(() => {
    const ajustar = () =>
      [
        [marcador.current, cartoes.current],
        [marcadorDoPoder.current, cartoesDoPoder.current],
      ].forEach(([m, cs]) => {
        const el = m as HTMLDivElement | null;
        const c = el && (cs as HTMLElement[])[Number(el.dataset.cartao)];
        if (el && c && !gsap.isTweening(el)) gsap.set(el, { x: c.offsetLeft, y: c.offsetTop, width: c.offsetWidth, height: c.offsetHeight });
      });
    window.addEventListener("resize", ajustar);
    return () => window.removeEventListener("resize", ajustar);
  }, []);

  // 1ª roleta: quem ganha
  useLayoutEffect(() => {
    if (!marcador.current) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline();
      const quem = menos() ? [{ t: 0, luz: alvo }] : passosDaRoleta(roleta.candidatos.length, alvo, 2, 0.14, 0.6);
      deslizarMarcador(tl, marcador.current!, cartoes.current, quem, setLuz, () => "#0E7C86");
      tl.call(setEtapa, ["qual"], quem[quem.length - 1].t + 1.6);
    });
    return () => ctx.revert();
  }, [alvo, roleta.candidatos.length]);

  // 2ª roleta: qual power-up; quando para, vai para o inventário de quem ganhou
  const naSegunda = etapa !== "quem";
  useLayoutEffect(() => {
    if (!naSegunda || !marcadorDoPoder.current) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ delay: 0.5 });
      const qual = menos() ? [{ t: 0, luz: alvoDoPoder }] : passosDaRoleta(POWERUPS.length, alvoDoPoder, 2, 0.16, 0.55);
      deslizarMarcador(tl, marcadorDoPoder.current!, cartoesDoPoder.current, qual, setLuzDoPoder, (i) => COR_DO_PODER[POWERUPS[i]].borda);
      tl.call(() => {
        prof.entregar();
        setEtapa("pronto");
      }, [], qual[qual.length - 1].t + 0.3);
      // e fica parada no "Guardado com…" até o professor clicar em "Próxima"
    });
    return () => ctx.revert();
  }, [naSegunda, prof, alvoDoPoder]);

  const proxima = useCallback(() => prof.proxima(), [prof]);
  useBarraDeEspaco(proxima);

  const n = roleta.candidatos.length;
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[1440px] flex-col px-4 pt-[clamp(16px,3.3dvh,30px)] pb-[clamp(12px,3.5dvh,32px)] sm:px-20">
      <p className="text-[15px] font-bold text-text-muted">
        Depois da pergunta {e.indice + 1} de {e.plano.length} · power-ups a cada {e.config.powerUps.aCada} perguntas
      </p>
      {etapa === "quem" ? (
        <>
          <h1 className="mt-[clamp(16px,5.5dvh,50px)] text-[clamp(32px,min(4.2vw,6.7dvh),60px)] leading-tight font-bold">Hora do power-up!</h1>
          <p className="mt-2 text-2xl text-text-muted">
            {n === 3 ? "A roleta escolhe um dos 3 primeiros" : `A roleta escolhe entre ${juntarNomes(roleta.candidatos.map((c) => c.apelido))}`}
          </p>
          <ol className="relative mt-[clamp(20px,7dvh,64px)] flex flex-wrap justify-center gap-[clamp(16px,2.8vw,40px)]">
            <Marcador ref={marcador} />
            {roleta.candidatos.map((c, i) => {
              const acesa = luz === i;
              return (
                <li
                  key={c.id}
                  ref={(el) => {
                    if (el) cartoes.current[i] = el;
                  }}
                  className="relative"
                >
                  <div className={`flex h-[clamp(260px,calc(100dvh-400px),400px)] w-[min(340px,26vw)] min-w-[240px] flex-col items-center rounded-[24px] border-[3px] border-transparent p-6 ${acesa ? "bg-aqua-50" : "bg-[#F5F5F7]"}`}>
                    <span className={`self-start text-2xl font-bold ${acesa ? "text-aqua-ink" : "text-text-subtle"}`}>{ordinal(c.posicao)}</span>
                    <span className="mt-[clamp(16px,4.4dvh,40px)]">
                      <AquaDaCor apelido={c.apelido} como="acertou" unidade={10} />
                    </span>
                    <span className="mt-[clamp(16px,4.4dvh,40px)] text-[28px] font-bold">{c.apelido}</span>
                    <span className="text-lg text-text-muted">{c.pontos} pontos</span>
                  </div>
                </li>
              );
            })}
          </ol>
        </>
      ) : (
        <>
          <h1 className="mt-[clamp(16px,5.5dvh,50px)] text-[clamp(32px,min(4.2vw,6.7dvh),60px)] leading-tight font-bold">{ganhador.apelido} ganhou um power-up!</h1>
          <p className="mt-2 text-2xl text-text-muted">Agora a roleta sorteia qual</p>
          <div className="relative mt-[clamp(20px,7dvh,64px)] flex flex-wrap items-center justify-center gap-[clamp(16px,2.8vw,40px)]">
            <Marcador ref={marcadorDoPoder} />
            <div className="flex flex-col items-center gap-6">
              <AquaDaCor apelido={ganhador.apelido} como="acertou" unidade={10} />
              <span className="text-[28px] font-bold">{ganhador.apelido}</span>
            </div>
            {POWERUPS.map((poder, i) => {
              const acesa = luzDoPoder === i;
              const c = COR_DO_PODER[poder];
              return (
                <div
                  key={poder}
                  ref={(el) => {
                    if (el) cartoesDoPoder.current[i] = el;
                  }}
                  className="relative"
                >
                  <div
                    className="flex h-[clamp(200px,calc(100dvh-480px),300px)] w-[min(440px,30vw)] min-w-[260px] flex-col items-center justify-center gap-3 rounded-[24px] border-[3px] border-transparent px-4 text-center"
                    style={{ background: acesa ? c.fundo : "#F5F5F7" }}
                  >
                    <span className="text-[80px] leading-none font-bold" style={{ color: acesa ? c.borda : "#C7C7CC" }}>
                      {c.simbolo}
                    </span>
                    <span className={`text-[28px] font-bold ${acesa ? "" : "text-[#C7C7CC]"}`}>{NOME_POWERUP[poder]}</span>
                    <span className={`text-base ${acesa ? "text-text-muted" : "text-[#C7C7CC]"}`}>{EFEITO_DO_PODER[poder]}</span>
                  </div>
                </div>
              );
            })}
          </div>
          {etapa === "pronto" && (
            <p className="mx-auto mt-[clamp(16px,5dvh,48px)] w-full max-w-[920px] rounded-full bg-text px-8 py-[clamp(12px,2.2dvh,20px)] text-center text-xl font-bold text-white">
              Guardado com {ganhador.apelido}
            </p>
          )}
        </>
      )}
      <div className="mt-auto flex pt-8">
        <button type="button" onClick={proxima} className="ml-auto px-5 py-2 text-base font-bold text-aqua-ink hover:underline">
          Próxima → (espaço)
        </button>
      </div>
    </div>
  );
}

/* ---------- H3 · Quem usou power-up: a titã na muralha (Dobro ou nada) ou o empurrão (Sua vez!) ---------- */

/** As outras Aquas da cena: quem está na sala, menos quem usou, as de mais pontos primeiro. */
const NA_CENA_DA_TITA = 4;

function CenasDeQuemUsou({ e, prof }: { e: EstadoDoProfessor; prof: SalaDoProfessor }) {
  // os roteiros ficam fixos enquanto a tela existe (o estado muda quando alguém entra ou sai)
  const [roteiros] = useState(() =>
    e.usaram.map((u) =>
      // o "Sua vez!" tem a cena do empurrão (H3c); o Dobro ou nada, a titã na muralha (H3a v2)
      u.poder === "suavez" && u.sorteada
        ? roteiroDoEmpurrao(u.apelido, u.sorteada.apelido)
        : roteiroDaTita(
            u.apelido,
            classificar(e.alunos.filter((a) => a.conectado && a.id !== u.id))
              .slice(0, NA_CENA_DA_TITA)
              .map((a) => a.apelido),
          ),
    ),
  );
  const seguir = useCallback(() => prof.proxima(), [prof]);
  return (
    <SequenciaDeCenas
      roteiros={roteiros}
      topo={`Antes da pergunta ${e.indice + 2} de ${e.plano.length}`}
      onFim={seguir}
    />
  );
}

/* ---------- P5 e P6 · Fim: Pódio e Turma ---------- */

function Fim({ e, prof, onFechar }: { e: EstadoDoProfessor; prof: SalaDoProfessor; onFechar: () => void }) {
  const [aba, setAba] = useState<"podio" | "turma">("podio");
  return (
    <div className="flex min-h-dvh flex-col">
      <Topo direita={<button type="button" onClick={onFechar} className="rounded-full border border-black/15 px-5 py-2 text-sm font-medium hover:bg-black/[.03]">Fechar sala</button>}>
        <span className="font-semibold">
          Fim do quiz · {e.plano.length} perguntas
        </span>
      </Topo>
      <div className="mx-auto mt-6 flex rounded-full bg-bg-subtle p-1" role="tablist">
        {(["podio", "turma"] as const).map((a) => (
          <button
            key={a}
            role="tab"
            aria-selected={aba === a}
            type="button"
            onClick={() => setAba(a)}
            className={`rounded-full px-8 py-2 text-[15px] ${aba === a ? "border border-black/10 bg-white font-semibold" : "text-text-muted"}`}
          >
            {a === "podio" ? "Pódio" : "Turma"}
          </button>
        ))}
      </div>
      {aba === "podio" ? <Podio e={e} prof={prof} /> : <Turma e={e} prof={prof} />}
    </div>
  );
}

const acertosDe = (a: AlunoNaSala) => a.respostas.filter((r) => r?.certo).length;

/** O pódio do Figma (P5 com as Aquas, K4): degraus de 260 px; a Aqua em cima, na grade 30 x 24 a 7 px. */
const DEGRAU = {
  1: { altura: 280, numero: "text-[64px] text-aqua-ink", fundo: "border-2 border-b-0 border-aqua-ink bg-[#E6F8FA]", nome: "text-[32px]" },
  2: { altura: 200, numero: "text-[56px] text-[#737378]", fundo: "bg-[#F2F2F5]", nome: "text-[28px]" },
  3: { altura: 140, numero: "text-[48px] text-[#737378]", fundo: "bg-[#F2F2F5]", nome: "text-[28px]" },
} as const;

function Podio({ e, prof }: { e: EstadoDoProfessor; prof: SalaDoProfessor }) {
  const lista = classificar(e.alunos.map((a) => ({ ...a, acertos: acertosDe(a) })));
  // até 3 degraus: cada posição diferente vira um degrau, com todos os empatados nele
  const posicoes = [...new Set(lista.map((x) => x.posicao))].filter((p) => p <= 3).slice(0, 3);
  const degraus = posicoes.map((pos, i) => ({ pos, degrau: (i + 1) as 1 | 2 | 3, quem: lista.filter((x) => x.posicao === pos) }));
  // com menos de 3 alunos (ou posições), só os degraus que têm alguém, centralizados: o lugar vazio
  // do 3º deixava o pódio torto (decisão 40)
  const ordemVisual = [degraus[1], degraus[0], degraus[2]].filter(Boolean);
  const raiz = useRef<HTMLDivElement>(null);
  // decisão 34: cada degrau sobe e a Aqua cai em cima (do 3º ao 1º); quando a 1ª pousa, festa
  const [pousou, setPousou] = useState<number[]>([]);
  // movimento reduzido: o pódio aparece pronto, já na festa (parada: a AquaDaAnimacao não anima)
  const [festa, setFesta] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  useLayoutEffect(() => {
    if (!raiz.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline();
      let t = 0;
      [3, 2, 1].forEach((n) => {
        if (!raiz.current!.querySelector(`[data-degrau="${n}"]`)) return;
        const degrau = `[data-degrau="${n}"]`;
        const aquas = `[data-aquas="${n}"]`;
        const queda = n === 1 ? 0.4 : 0.32;
        if (n === 1 && t > 0) t += 0.3; // a pausa antes do 1º (suspense)
        gsap.set(degrau, { scaleY: 0, transformOrigin: "bottom" });
        gsap.set(aquas, { autoAlpha: 0, y: n === 1 ? -380 : -280 });
        tl.to(degrau, { scaleY: 1, duration: 0.35, ease: "power2.out" }, t);
        tl.set(aquas, { autoAlpha: 1 }, t + 0.35);
        tl.to(aquas, { y: 0, duration: queda, ease: "power2.in" }, t + 0.35);
        tl.call(() => {
          setPousou((p) => [...p, n]);
          tocar("pulo");
        }, [], t + 0.35 + queda);
        t += 0.35 + queda + 0.05;
      });
      tl.call(() => {
        setFesta(true);
        tocar("festa");
      }, [], t + 0.25);
    }, raiz);
    return () => ctx.revert();
  }, []);

  const maisErradas = useMemo(
    () =>
      e.plano
        .map((item, i) => {
          const vieram = e.alunos.filter((a) => a.respostas[i]);
          return { i, item, acertos: vieram.filter((a) => a.respostas[i]!.certo).length, de: vieram.length };
        })
        .filter((x) => x.de > 0)
        .sort((a, b) => a.acertos / a.de - b.acertos / b.de)
        .slice(0, 3),
    [e],
  );

  return (
    <main className="mx-auto w-full max-w-[1100px] flex-1 px-4 py-8 sm:px-6">
      <div ref={raiz} className="mx-auto max-w-[1100px] pt-[clamp(16px,7dvh,64px)]">
        <div className="flex items-end justify-center gap-6">
          {ordemVisual.map((d) => {
            const estilo = DEGRAU[d.degrau];
            const largura = Math.min(210, Math.floor(250 / d.quem.length)); // empatados dividem o degrau
            return (
              <div key={`degrau-${d.pos}`} className="flex w-[260px] flex-col items-center">
                <div data-aquas={d.degrau} className="flex justify-center" style={{ marginBottom: -Math.round(largura / 15) }}>
                  {d.quem.map((x) => (
                    <div key={x.id} style={{ width: largura }}>
                      <AquaDaAnimacao
                        key={festa ? "festa" : pousou.includes(d.degrau) ? "pousa" : "cai"}
                        anim={festa ? (d.degrau === 1 ? "festa" : "comemora") : pousou.includes(d.degrau) ? "podio_pousa" : "podio_cai"}
                        apelido={x.apelido}
                        rotulo={`A Aqua de ${x.apelido}, em ${ordinal(d.pos)}`}
                        inteira
                      />
                    </div>
                  ))}
                </div>
                <div data-degrau={d.degrau} className={`flex w-full justify-center rounded-t-[20px] pt-6 ${estilo.fundo}`} style={{ height: `min(${estilo.altura}px, ${((estilo.altura / 900) * 100).toFixed(2)}dvh)` }}>
                  <span className={`font-bold leading-none ${estilo.numero}`}>{ordinal(d.pos)}</span>
                </div>
              </div>
            );
          })}
        </div>
        <div className="h-[2px] bg-[#D2D2D7]" />
        <div className="flex justify-center gap-6">
          {ordemVisual.map((d, i) =>
            d ? (
              <div key={`nome-${d.pos}`} className="mt-4 w-[260px] text-center">
                <p className={`font-bold break-words ${DEGRAU[d.degrau].nome}`}>
                  {juntarNomes(d.quem.slice(0, 3).map((x) => x.apelido))}
                  {d.quem.length > 3 ? ` e mais ${d.quem.length - 3}` : ""}
                </p>
                <p className="mt-1 text-xl text-[#6E6E73]">{d.quem[0].pontos} pontos</p>
              </div>
            ) : (
              <div key={`sem-nome-${i}`} className="w-[260px]" />
            ),
          )}
        </div>
      </div>
      <section className="mx-auto mt-12 max-w-[1100px]">
        <h2 className="text-[13px] font-semibold tracking-[0.1em] text-text-muted">AS PERGUNTAS QUE A TURMA MAIS ERROU ↓</h2>
        <ul className="mt-4 grid gap-3 md:grid-cols-3">
          {maisErradas.map(({ i, item, acertos, de }) => (
            <li key={i} className="rounded-2xl border border-black/[.08] bg-[#FAFAFA] p-4">
              <p className="text-sm font-semibold text-aqua-ink">
                {i + 1} · {nomeAssunto(item.assunto)}
              </p>
              <p className="mt-1 text-[15px]">{prof.perguntaDe(i).enunciado}</p>
              <p className="mt-2 text-sm text-text-muted">
                {acertos} de {de} {acertos === 1 ? "acertou" : "acertaram"}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}

function Turma({ e, prof }: { e: EstadoDoProfessor; prof: SalaDoProfessor }) {
  const [ordem, setOrdem] = useState<"acertos" | "erros" | "apelido">("acertos");
  const [aberto, setAberto] = useState<string | null>(null);
  const alunos = [...e.alunos].sort((a, b) =>
    ordem === "apelido" ? a.apelido.localeCompare(b.apelido, "pt-BR") : ordem === "acertos" ? acertosDe(b) - acertosDe(a) : acertosDe(a) - acertosDe(b),
  );
  const piores = [...e.alunos].sort((a, b) => acertosDe(a) - acertosDe(b)).slice(0, 2).filter((a) => acertosDe(a) < e.plano.length);
  const escolhido = e.alunos.find((a) => a.id === aberto) ?? null;

  return (
    <main className="mx-auto grid w-full max-w-[1248px] flex-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[1fr_380px]">
      <div>
        <p className="rounded-xl bg-[#FFF4E8] px-5 py-3 text-[15px] font-semibold text-[#CE6A1F]">⚠ Esta aba mostra os erros de cada aluno. Cuidado ao projetar.</p>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          {piores.length > 0 && <span className="text-[15px] font-semibold">Quem errou mais:</span>}
          {piores.map((a) => (
            <span key={a.id} className="rounded-full bg-[#FDECEC] px-4 py-1.5 text-sm font-semibold text-[#B84040]">
              {a.apelido} · {acertosDe(a)} de {e.plano.length}
            </span>
          ))}
          <label className="ml-auto text-sm text-text-muted">
            Ordem:{" "}
            <select value={ordem} onChange={(ev) => setOrdem(ev.target.value as typeof ordem)} className="rounded-lg border border-black/10 bg-white px-2 py-1">
              <option value="acertos">mais acertos</option>
              <option value="erros">mais erros</option>
              <option value="apelido">apelido</option>
            </select>
          </label>
        </div>
        <ul className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {alunos.map((a) => (
            <li key={a.id}>
              <button
                type="button"
                onClick={() => setAberto(a.id === aberto ? null : a.id)}
                className={`w-full rounded-2xl border p-5 text-left ${a.id === aberto ? "border-2 border-aqua-ink bg-aqua-50" : "border-black/[.08] bg-[#FAFAFA] hover:bg-black/[.02]"}`}
              >
                <span className="block truncate text-lg font-bold">{a.apelido}</span>
                <span className="block text-[13px] text-text-muted">
                  {acertosDe(a)} de {e.plano.length} · {a.pontos}
                </span>
                <span className="mt-4 flex flex-wrap gap-1" aria-label="Cada quadradinho é uma pergunta: verde acertou, vermelho errou, cinza não respondeu">
                  {e.plano.map((_, i) => {
                    const r = a.respostas[i];
                    return <span key={i} className={`size-4 rounded ${!r ? "bg-black/[.08]" : r.certo ? "bg-[#1E9E5A]" : "bg-[#E5736F]"}`} />;
                  })}
                </span>
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-[13px] text-text-subtle">Cada quadradinho é uma pergunta, da 1 à {e.plano.length}: verde acertou, vermelho errou, cinza não estava. Clique no card para ver as respostas.</p>
      </div>
      {escolhido && <DetalheDoAluno aluno={escolhido} e={e} prof={prof} onFechar={() => setAberto(null)} />}
    </main>
  );
}

function DetalheDoAluno({ aluno, e, prof, onFechar }: { aluno: AlunoNaSala; e: EstadoDoProfessor; prof: SalaDoProfessor; onFechar: () => void }) {
  const primeiroErro = aluno.respostas.findIndex((r) => r && !r.certo);
  const [aberta, setAberta] = useState<number | null>(primeiroErro >= 0 ? primeiroErro : null);
  return (
    <aside className="h-fit rounded-[24px] border border-black/[.08] bg-white p-6 lg:sticky lg:top-6">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-2xl font-bold">{aluno.apelido}</h2>
          <p className="text-sm text-text-muted">
            {acertosDe(aluno)} de {e.plano.length} · {aluno.pontos}
          </p>
        </div>
        <button type="button" onClick={onFechar} aria-label="Fechar" className="text-xl text-text-subtle hover:text-text">
          ×
        </button>
      </div>
      <ul className="mt-4 flex flex-col border-t border-black/[.08] pt-3">
        {e.plano.map((item, i) => {
          const r = aluno.respostas[i];
          const p = r ? prof.perguntaDe(i) : null;
          return (
            <li key={i}>
              <button type="button" disabled={!r} onClick={() => setAberta(aberta === i ? null : i)} className="flex w-full items-center gap-2 py-2 text-left text-sm disabled:text-text-subtle">
                <span className={`flex-1 ${aberta === i ? "font-bold" : ""}`}>
                  {i + 1} · {nomeAssunto(item.assunto)}
                </span>
                <span className={`font-bold ${!r ? "" : r.certo ? "text-[#1E9E5A]" : "text-[#E5736F]"}`}>{!r ? "—" : r.certo ? "✓" : "✗"}</span>
                <span className="w-12 text-right text-text-subtle">{r?.segundos != null ? `${Math.round(r.segundos)} s` : ""}</span>
              </button>
              {aberta === i && r && p && (
                <div className="mb-2 rounded-xl border border-black/[.08] bg-[#FAFAFA] p-4 text-[13px]">
                  <p className="text-text-muted">{p.enunciado}</p>
                  <p className={`mt-3 font-semibold ${r.certo ? "text-[#1E7A47]" : "text-[#B84040]"}`}>Respondeu: {textoDaResposta(p, r.resposta)}</p>
                  {!r.certo && <p className="mt-1 font-semibold text-[#1E7A47]">A certa: {textoDaCerta(p)}</p>}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-xs text-text-subtle">Quanto mais rápido, mais pontos: o tempo de cada resposta conta.</p>
    </aside>
  );
}
