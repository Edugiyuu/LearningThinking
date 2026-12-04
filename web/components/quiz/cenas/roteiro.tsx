// O roteiro de uma cena (ADR-0040, "Como as cenas são animadas"): quem está no palco, o que
// aparece e o que muda em cada instante. É só dado; o Palco transforma em uma timeline do GSAP.

import type { ReactNode } from "react";
import type { Celula } from "@/components/mascote";
import { corDoApelido } from "../comum";
import type { Efeito } from "../efeitos";
import { ANIMACOES, APAGADAS, FPS, type Animacao } from "./quadros";

/** O palco do Figma: 1280 x 440, pixel da cena = 7, chão na linha 57. */
export const U = 7;
export const LARG = 1280;
export const ALT = 440;
export const CHAO = 57;
/** Onde fica a grade 30 x 24 do quadro: o chão do quadro (linha 22) em cima do chão do palco. */
export const TOPO_DO_QUADRO = (CHAO - 22) * U;

export const AMARELO = "#F5B82E";
export const CINZA_PLAQUINHA = "#E5E5EA";

/** Um desenho: a animação e o número do desenho (do 0), como em quadros.ts. */
export type Quadro = `${Animacao}:${number}`;

/** O topo da Aqua vista de cima (o buraco): a cor dela 45% mais clara, como em animar-aqua-quiz.py. */
const AQUA_TOPO = "#A6E6EB";
export function clarear(cor: string, f = 0.45): string {
  const canal = (i: number) => {
    const v = parseInt(cor.slice(i, i + 2), 16);
    return Math.trunc(v + (255 - v) * f)
      .toString(16)
      .toUpperCase()
      .padStart(2, "0");
  };
  return `#${canal(1)}${canal(3)}${canal(5)}`;
}

/** A cor misturada com o fundo escuro da cena (#1D1D1F) nessa fração, como `misturar` em animar-aqua-quiz.py. */
export function apagar(cor: string, f: number): string {
  const canal = (i: number) =>
    Math.round(parseInt(cor.slice(i, i + 2), 16) * f + parseInt(ESCURO.slice(i, i + 2), 16) * (1 - f))
      .toString(16)
      .toUpperCase()
      .padStart(2, "0");
  return `#${canal(1)}${canal(3)}${canal(5)}`;
}
const ESCURO = "#1D1D1F";

export function celulasDo(q: Quadro, cor: string, espelhado = false): Celula[] {
  const [anim, i] = q.split(":") as [Animacao, string];
  const topo = clarear(cor);
  // a cor da Aqua, o topo dela (o buraco) e as cópias apagadas do 2º (a final disputada) viram a cor do aluno
  const daCor = (c: string) => (c === "#5ED3DB" ? cor : c === AQUA_TOPO ? topo : c in APAGADAS ? apagar(cor, APAGADAS[c]) : c);
  return ANIMACOES[anim].desenhos[Number(i)].map(([x, y, w, h, c]) => [espelhado ? 30 - x - w : x, y, w, h, daCor(c)]);
}

export type Ator = {
  id: string;
  apelido: string;
  cor: string;
  /** coluna do palco onde a grade do quadro começa */
  x: number;
  quadro: Quadro;
  espelhado?: boolean;
  /** desenha o palco inteiro (183 x 63, a titã e a muralha), não a grade 30 x 24 de uma Aqua */
  palco?: boolean;
  /** sem o apelido embaixo (a muralha) */
  semNome?: boolean;
  /** o apelido maior (a sorteada do "Sua vez!", debaixo do holofote) */
  nomeGrande?: boolean;
  /** onde fica o apelido de uma camada do palco (em px do palco): cada Aqua do buraco tem o seu lugar no piso */
  nome?: { x: number; y: number };
};

/** O que não é Aqua: plaquinhas, estrelas, o risco do samurai, o X de luz. */
export type Coisa = {
  id: string;
  desenho: ReactNode;
  /** começa escondida? */
  escondida?: boolean;
  /** desenhada dentro da Aqua (anda com ela), em coordenadas da grade do quadro × U */
  naAqua?: string;
  /** atrás das Aquas (o X de luz) ou na frente (o risco) */
  camada?: "atras" | "frente";
};

export type Passo =
  | { t: number; tipo: "quadro"; ator: string; q: Quadro }
  | { t: number; tipo: "mover"; alvo: string; x?: number; y?: number; giro?: number; dur: number; ease?: string }
  | { t: number; tipo: "mostrar" | "esconder"; alvo: string }
  | { t: number; tipo: "crescer"; alvo: string; origem: string; dur: number }
  | { t: number; tipo: "tremer"; dur: number }
  | { t: number; tipo: "escuro" | "zoom"; ligado: boolean }
  | { t: number; tipo: "texto"; titulo: string; subtitulo: string }
  | { t: number; tipo: "som"; efeito: Efeito };

/** O que um ator faz depois que a cena acaba, enquanto espera o professor: a animação em laço continua daqui. */
export type Idle = { anim: Animacao; k: number };

/**
 * Os sons do corpo (autor, 2026-12-04: "faltou os sons dos passos quando anda", "os efeitos deles
 * pulando"): em que posições da sequência o pé encosta no chão ou sai dele. Toca sozinho em toda
 * cena que usa a animação.
 * - anda: o pé que estava no ar desce (desenho 1 → 0 e 3 → 2), dois passos por volta;
 * - corridas: o corpo desce (desenhos 0 e 3);
 * - empurrada: os passos do tropeço (o corpo desce nos desenhos 1 e 3);
 * - comemora e festa: o quadro em que ela sai do chão (o pulo; a festa tem dois pulos por volta).
 */
const PASSOS: Partial<Record<Animacao, { efeito: Efeito; nos: number[] }>> = {
  anda: { efeito: "passo", nos: [3, 7] },
  chute_corre: { efeito: "passo_corrida", nos: [0, 3] },
  boxe_corre: { efeito: "passo_corrida", nos: [0, 3] },
  empurrada: { efeito: "passo_corrida", nos: [2, 4, 6, 8, 10, 12] },
  comemora: { efeito: "pulo", nos: [2] },
  festa: { efeito: "pulo", nos: [2, 18] },
};

/** Monta um roteiro com frases curtas: r.quadro(1.2, "mari", "chutar:2"). */
export class Roteiro {
  atores: Ator[] = [];
  coisas: Coisa[] = [];
  passos: Passo[] = [];
  /** a última animação de cada ator (a de t maior); null: um quadro parado */
  private ultima = new Map<string, { t: number; anim: Animacao; fim: number; fase: number } | null>();
  private ultimaT = new Map<string, number>();

  constructor(
    public duracao: number,
    public titulo: string,
    public subtitulo: string,
  ) {}

  /** quem entra: começa no primeiro quadro da animação (ou no quadro dado) */
  ator(id: string, apelido: string, x: number, inicio: Animacao | Quadro, espelhado = false, fase = 0) {
    const quadro = inicio.includes(":") ? (inicio as Quadro) : primeiroQuadro(inicio as Animacao, fase);
    this.atores.push({ id, apelido, cor: corDoApelido(apelido), x, quadro, espelhado });
    return id;
  }
  /**
   * Uma camada do tamanho do palco (a titã da muralha, o chão e as Aquas do buraco): os desenhos já vêm
   * nas coordenadas do palco. Quem entra antes fica atrás. `apelido` vazio: sem nome embaixo.
   * `nome`: onde fica o apelido (sem ele, no meio do palco, como o da titã; false: com a cor do aluno,
   * mas sem o apelido, como as Aquas da final disputada).
   */
  fundo(id: string, apelido: string, inicio: Animacao | Quadro, nome?: { x: number; y: number } | false) {
    const quadro = inicio.includes(":") ? (inicio as Quadro) : primeiroQuadro(inicio as Animacao);
    this.atores.push({ id, apelido, cor: corDoApelido(apelido), x: 0, quadro, palco: true, semNome: !apelido || nome === false, nome: nome || undefined });
    return id;
  }
  /** o apelido desse ator sai maior */
  destacarNome(id: string) {
    const a = this.atores.find((x) => x.id === id);
    if (a) a.nomeGrande = true;
  }
  coisa(c: Coisa) {
    this.coisas.push(c);
  }
  quadro(t: number, ator: string, q: Quadro) {
    this.passos.push({ t, tipo: "quadro", ator, q });
    this.marcar(ator, t, null);
  }
  private marcar(ator: string, t: number, anim: { t: number; anim: Animacao; fim: number; fase: number } | null) {
    if (t < (this.ultimaT.get(ator) ?? -1)) return;
    this.ultimaT.set(ator, t);
    this.ultima.set(ator, anim);
  }
  /** x em colunas do palco (absoluto); y em células (para cima é negativo); giro em graus */
  mover(t: number, alvo: string, para: { x?: number; y?: number; giro?: number }, dur: number, ease?: string) {
    this.passos.push({ t, tipo: "mover", alvo, ...para, dur, ease });
  }
  mostrar(t: number, alvo: string) {
    this.passos.push({ t, tipo: "mostrar", alvo });
  }
  esconder(t: number, alvo: string) {
    this.passos.push({ t, tipo: "esconder", alvo });
  }
  /** a coisa cresce a partir de um ponto (o risco do samurai) */
  crescer(t: number, alvo: string, origem: string, dur: number) {
    this.passos.push({ t, tipo: "crescer", alvo, origem, dur });
  }
  tremer(t: number, dur: number) {
    this.passos.push({ t, tipo: "tremer", dur });
  }
  palco(t: number, tipo: "escuro" | "zoom", ligado: boolean) {
    this.passos.push({ t, tipo, ligado });
  }
  texto(t: number, titulo: string, subtitulo: string) {
    this.passos.push({ t, tipo: "texto", titulo, subtitulo });
  }
  /** um efeito sonoro (o arquivo web/public/sons/<efeito>.mp3) */
  som(t: number, efeito: Efeito) {
    this.passos.push({ t, tipo: "som", efeito });
  }
  /**
   * Toca uma animação de quadros.ts a 30 quadros por segundo, a partir de t. Em laço, repete até
   * "ate" (sem "ate", até o fim da cena); sem laço, toca uma vez e fica no último quadro.
   * "fase" começa o laço adiantado, para as Aquas não se mexerem todas juntas.
   */
  animar(t: number, ator: string, anim: Animacao, ate?: number, fase = 0) {
    const { laco, sequencia } = ANIMACOES[anim];
    const fim = laco ? (ate ?? this.duracao) : t + sequencia.length / FPS;
    const pe = PASSOS[anim];
    let antes = -1;
    for (let k = 0; t + k / FPS < fim - 1e-6; k++) {
      const n = (k + fase) % sequencia.length;
      const i = sequencia[n];
      if (i !== antes) this.passos.push({ t: t + k / FPS, tipo: "quadro", ator, q: `${anim}:${i}` });
      antes = i;
      if (pe?.nos.includes(n)) this.somUmaVez(t + k / FPS, pe.efeito);
    }
    this.marcar(ator, t, laco ? { t, anim, fim, fase } : null);
  }
  /** o passo de duas Aquas que andam juntas toca uma vez só */
  private somUmaVez(t: number, efeito: Efeito) {
    if (this.passos.some((p) => p.tipo === "som" && p.efeito === efeito && Math.abs(p.t - t) < 1e-6)) return;
    this.som(t, efeito);
  }
  /**
   * Depois do fim da cena a tela fica parada esperando o professor: quem terminou numa animação em
   * laço (a festa, a tontura, o tchau) continua nela; quem terminou numa animação que toca uma vez fica
   * no último quadro. Nada mais se repete (o corte, o tremor, o texto).
   */
  idle(ator: string): Idle | null {
    const u = this.ultima.get(ator);
    if (!u) return null;
    return { anim: u.anim, k: Math.round((u.fim - u.t) * FPS) + u.fase };
  }
  /** a Aqua de quem não respondeu: dorme a cena toda (respira e solta os Z) */
  dormir(ator: string, fase = 0) {
    this.animar(0, ator, "dormindo", this.duracao, fase);
  }

  /** Todos os quadros que um ator usa (o Palco desenha todos e mostra um de cada vez). */
  quadrosDe(id: string): Quadro[] {
    const inicial = this.atores.find((a) => a.id === id)!.quadro;
    const usados = this.passos.filter((p): p is Extract<Passo, { tipo: "quadro" }> => p.tipo === "quadro" && p.ator === id).map((p) => p.q);
    // o laço do idle pode passar por desenhos que a cena não chegou a mostrar
    const idle = this.idle(id);
    const doIdle = idle ? ANIMACOES[idle.anim].sequencia.map((i): Quadro => `${idle.anim}:${i}`) : [];
    return [...new Set([inicial, ...usados, ...doIdle])];
  }
}

/** O desenho do primeiro quadro de uma animação (o de "fase", se ela começa adiantada). */
export function primeiroQuadro(anim: Animacao, fase = 0): Quadro {
  const { sequencia } = ANIMACOES[anim];
  return `${anim}:${sequencia[fase % sequencia.length]}`;
}

/* ---------- Desenhos que se repetem ---------- */

export function Estrela({ x, y, cor = AMARELO }: { x: number; y: number; cor?: string }) {
  const pts: [number, number][] = [
    [x + 1, y],
    [x, y + 1],
    [x + 1, y + 1],
    [x + 2, y + 1],
    [x + 1, y + 2],
  ];
  return (
    <>
      {pts.map(([a, b]) => (
        <rect key={`${a}-${b}`} x={a * U} y={b * U} width={U} height={U} fill={cor} />
      ))}
    </>
  );
}

/** Os dois tamanhos da plaquinha: a normal e a grande (nas cenas de ultrapassar, pedido do autor). */
const PLACA = {
  normal: { x: 10, y: 3, larg: 10, alt: 5, fonte: 22, canto: 6 },
  grande: { x: 8, y: 1, larg: 14, alt: 7, fonte: 32, canto: 8 },
};

/** A plaquinha da posição, em cima da cabeça (coordenadas da Aqua). */
export function Plaquinha({ texto, cor = AMARELO, dx = 0, grande = false }: { texto: string; cor?: string; dx?: number; grande?: boolean }) {
  const p = PLACA[grande ? "grande" : "normal"];
  return (
    <g transform={`translate(${(p.x + dx) * U} ${p.y * U})`}>
      <rect width={p.larg * U} height={p.alt * U} rx={p.canto} fill={cor} />
      <text x={(p.larg / 2) * U} y={(p.alt / 2) * U + p.fonte * 0.36} textAnchor="middle" fontWeight={800} fontSize={p.fonte} fill="#1D1D1F">
        {texto}
      </text>
    </g>
  );
}

/** Meia plaquinha (depois do corte do samurai). O GSAP gira a partir do centro dela. */
export function MeiaPlaquinha({ texto, lado, grande = false }: { texto: string; lado: "esq" | "dir"; grande?: boolean }) {
  const p = PLACA[grande ? "grande" : "normal"];
  const meia = p.larg / 2;
  return (
    <g transform={`translate(${(p.x + (lado === "esq" ? 0 : meia)) * U} ${p.y * U})`}>
      <rect width={meia * U} height={p.alt * U} rx={p.canto - 2} fill={AMARELO} />
      <text x={(meia / 2) * U} y={(p.alt / 2) * U + p.fonte * 0.36} textAnchor="middle" fontWeight={800} fontSize={p.fonte} fill="#1D1D1F">
        {texto}
      </text>
    </g>
  );
}
