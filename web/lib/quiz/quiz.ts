// Quiz ao vivo (ADR-0034): o plano do quiz (quais perguntas, em que ordem, com que semente),
// o código da sala e o placar (posições com empate e quem subiu ou desceu).

import { sorteador } from "../treino";
import { embaralhar, escolher, semearTexto } from "./numeros";
import { ASSUNTOS, ehConta, gerarPergunta, modelosDoAssunto, type Assunto } from "./perguntas";

/* ---------- Configuração da sala ---------- */

/**
 * Os temas (ADR-0040, decisão 5): um por aba do laboratório, mais o Customizado.
 * "significado" (a Busca por significado, ADR-0037) ainda não tem perguntas: aparece como "em breve".
 */
export type Tema = "classificador" | "significado" | "customizado";

export type Config = {
  tema: Tema;
  assuntos: Assunto[];
  quantidade: number; // de 3 a 20 (decisão 9)
  tempoAlternativas: number; // segundos
  tempoContas: number;
  /** power-ups (ADR-0040, seção 6): o professor liga e diz de quantas em quantas perguntas aparecem */
  powerUps: { ligados: boolean; aCada: number };
};

export const QUANTIDADE = { min: 3, max: 20 } as const;
export const POWERUPS_A_CADA = [2, 3, 4, 5] as const;

/** O nome do tema, para o resumo e a sala de espera. */
export const NOME_TEMA: Record<Tema, string> = {
  classificador: "Classificador",
  significado: "Busca por significado",
  customizado: "Customizado",
};

/**
 * Pontos pela rapidez (ADR-0040, decisão 7): acertar no primeiro instante vale 1000 e no último
 * segundo vale 500, de 10 em 10. Errar vale 0. Os segundos são os que a aba do professor mediu.
 */
export const PONTOS = { maximo: 1000, minimo: 500, passo: 10 } as const;

export function pontosDoAcerto(segundos: number, tempo: number): number {
  const fracao = tempo > 0 ? Math.min(1, Math.max(0, segundos / tempo)) : 0;
  const pontos = PONTOS.maximo - (PONTOS.maximo - PONTOS.minimo) * fracao;
  return Math.round(pontos / PONTOS.passo) * PONTOS.passo;
}
/** A contagem 3, 2, 1 antes de cada pergunta (P3c): um número por segundo e meio segundo de "já!". */
export const CONTAGEM_MS = 3500;

export const TEMPOS_ALTERNATIVAS = [10, 20, 30, 45] as const;
export const TEMPOS_CONTAS = [30, 45, 60, 90, 120] as const;

/* ---------- O plano ---------- */

export type ItemDoPlano = { modelo: string; assunto: Assunto };

/**
 * Escolhe as perguntas: os assuntos marcados se revezam (cada um com um modelo sorteado, sem
 * repetir modelo enquanto der) e a lista fica na ordem em que o lab ensina, do Entrada ao Treino.
 */
export function montarPlano(assuntos: Assunto[], quantidade: number, semente: number): ItemDoPlano[] {
  const r = sorteador(semente);
  const ordem = ASSUNTOS.map((a) => a.id).filter((a) => assuntos.includes(a));
  if (ordem.length === 0) return [];
  // se há mais assuntos do que perguntas, sorteia quais entram
  const escolhidos = quantidade < ordem.length ? embaralhar(r, ordem).slice(0, quantidade) : ordem;
  const vezes = new Map<Assunto, number>();
  for (let i = 0; i < quantidade; i++) {
    const a = escolhidos[i % escolhidos.length];
    vezes.set(a, (vezes.get(a) ?? 0) + 1);
  }
  const plano: ItemDoPlano[] = [];
  for (const a of ordem) {
    const n = vezes.get(a) ?? 0;
    let monte: string[] = [];
    for (let i = 0; i < n; i++) {
      if (monte.length === 0) monte = embaralhar(r, modelosDoAssunto(a));
      plano.push({ modelo: monte.pop() ?? escolher(r, modelosDoAssunto(a)), assunto: a });
    }
  }
  return plano;
}

/** A semente de uma pergunta: a mesma para a turma toda (todos respondem os mesmos números). */
export function sementeDaPergunta(sementeDaSala: number, indice: number): number {
  return semearTexto(`${sementeDaSala}:${indice}`);
}

/** Cerca de quanto tempo o quiz leva, para o resumo do Criar sala. */
export function minutosEstimados(plano: ItemDoPlano[], config: Pick<Config, "tempoAlternativas" | "tempoContas">): number {
  // o tempo de cada pergunta (quase todos respondem antes do fim) + o resultado projetado
  // + a contagem 3, 2, 1 e a cena de transição (ADR-0040: as cenas somam ~1 min em 10 perguntas)
  const extra = CONTAGEM_MS / 1000 + 6;
  const segundos = plano.reduce((s, p) => s + tempoDoModelo(p.modelo, config) * 0.8 + 25 + extra, 0);
  return Math.max(1, Math.round(segundos / 60));
}

/** Contas levam o tempo de contas; alternativas e clique na linha, o de alternativas. */
export function tempoDoModelo(modelo: string, config: Pick<Config, "tempoAlternativas" | "tempoContas">): number {
  return ehConta(gerarPergunta(modelo, 1)) ? config.tempoContas : config.tempoAlternativas;
}

/* ---------- O código da sala ---------- */

/** Sem as letras e números que confundem (O/0, I/1). */
export const ALFABETO_DO_CODIGO = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const TAMANHO_DO_CODIGO = 6;

export function gerarCodigo(aleatorio: () => number = Math.random): string {
  let codigo = "";
  for (let i = 0; i < TAMANHO_DO_CODIGO; i++) codigo += ALFABETO_DO_CODIGO[Math.floor(aleatorio() * ALFABETO_DO_CODIGO.length)];
  return codigo;
}

/** Arruma o que o aluno digitou: maiúsculas, sem espaço nem traço, no máximo 6. */
export function normalizarCodigo(texto: string): string {
  return texto.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, TAMANHO_DO_CODIGO);
}

export const codigoValido = (codigo: string) =>
  codigo.length === TAMANHO_DO_CODIGO && [...codigo].every((c) => ALFABETO_DO_CODIGO.includes(c));

/* ---------- O placar ---------- */

export type Pontuado = { id: string; apelido: string; pontos: number };

/**
 * A posição de cada um. Empate divide a posição (decisão 8): 3000, 3000, 2000 → 1º, 1º, 3º.
 * A lista volta em ordem de pontos e, no empate, de apelido.
 */
export function classificar<T extends Pontuado>(lista: T[]): (T & { posicao: number })[] {
  const ordenada = [...lista].sort((a, b) => b.pontos - a.pontos || a.apelido.localeCompare(b.apelido, "pt-BR"));
  return ordenada.map((x) => ({ ...x, posicao: 1 + ordenada.filter((o) => o.pontos > x.pontos).length }));
}

/** A final disputada (ADR-0040, decisão 31): até quantos pontos de diferença entre o 1º e o 2º (uma pergunta). */
export const DIFERENCA_DA_FINAL_DISPUTADA = 1000;

/**
 * O 1º e o 2º, quando a final foi disputada: cada um sozinho na sua posição e com até 1000 pontos de
 * diferença. Empate no 1º ou no 2º (não dá para dizer quem ganhou de quem) e menos de dois alunos: null.
 */
export function finalDisputada<T extends Pontuado>(lista: T[]): { primeiro: T; segundo: T } | null {
  const [primeiro, segundo, terceiro] = classificar(lista);
  if (!primeiro || !segundo || segundo.posicao !== 2 || terceiro?.posicao === 2) return null;
  if (primeiro.pontos - segundo.pontos > DIFERENCA_DA_FINAL_DISPUTADA) return null;
  return { primeiro, segundo };
}

export type Movimento = { id: string; apelido: string; antes: number; depois: number; pontos: number; ganhou: number };

/**
 * Quem se mexeu (decisão 13): quem subiu ou desceu de posição, os que mais mudaram primeiro.
 * Quem entrou agora (sem posição antes) não conta.
 */
export function quemSeMexeu(antes: Pontuado[], depois: Pontuado[], maximo = 3): Movimento[] {
  const posAntes = new Map(classificar(antes).map((x) => [x.id, x]));
  return classificar(depois)
    .filter((x) => posAntes.has(x.id) && posAntes.get(x.id)!.posicao !== x.posicao)
    .map((x) => ({
      id: x.id,
      apelido: x.apelido,
      antes: posAntes.get(x.id)!.posicao,
      depois: x.posicao,
      pontos: x.pontos,
      ganhou: x.pontos - posAntes.get(x.id)!.pontos,
    }))
    .sort((a, b) => Math.abs(b.antes - b.depois) - Math.abs(a.antes - a.depois) || a.depois - b.depois)
    .slice(0, maximo);
}

/** "empatada com Pedrão e Kaká" */
export function empatadosCom(lista: Pontuado[], id: string): string[] {
  const eu = lista.find((x) => x.id === id);
  if (!eu) return [];
  return lista.filter((x) => x.id !== id && x.pontos === eu.pontos).map((x) => x.apelido);
}

/** Quantos pontos faltaram para a posição de cima ("faltaram 60 pontos para o 4º"). null para quem está em 1º. */
export function faltaramParaSubir(lista: Pontuado[], id: string): number | null {
  const eu = lista.find((x) => x.id === id);
  if (!eu) return null;
  const acima = lista.filter((x) => x.pontos > eu.pontos).map((x) => x.pontos);
  return acima.length ? Math.min(...acima) - eu.pontos : null;
}

/** Uma linha do placar da pergunta (P4): posição antes e depois, quanto ganhou e como foi. */
export type NaFila = Pontuado & { posicao: number; antes: number | null; ganhou: number; como: "acertou" | "errou" | "sem-resposta" | "fora" };

/**
 * O placar da pergunta (P4, ADR-0040): todos em ordem de pontos, com a posição de antes.
 * `antes` é null para quem não tinha posição (entrou agora).
 */
export function filaDoPlacar(
  antes: Pontuado[],
  depois: Pontuado[],
  comoFoi: (id: string) => { ganhou: number; como: NaFila["como"] },
): NaFila[] {
  // ninguém tinha pontos (a 1ª pergunta): todos estavam "empatados em 1º", então não há quem subiu ou desceu
  const ninguemTinha = antes.every((x) => x.pontos === 0);
  const posAntes = new Map(ninguemTinha ? [] : classificar(antes).map((x) => [x.id, x.posicao]));
  return classificar(depois).map((x) => ({ ...x, antes: posAntes.get(x.id) ?? null, ...comoFoi(x.id) }));
}

/** "Pedrão e Kaká" · "Bia, Lu e Mari" */
export function juntarNomes(nomes: string[]): string {
  if (nomes.length <= 1) return nomes.join("");
  return `${nomes.slice(0, -1).join(", ")} e ${nomes[nomes.length - 1]}`;
}
