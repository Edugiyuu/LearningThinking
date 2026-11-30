// As cenas de transição do quiz (ADR-0040, seção 4): qual cena toca depois de cada pergunta.
// Só escolhe e junta os dados; o desenho e a animação ficam em components/quiz/cenas/.

import type { NaFila } from "./quiz";

export type TipoDeCena = "festa" | "buraco" | "samurai" | "akuma" | "counter" | "chute" | "escorregar";

export type Cena =
  /** todos acertaram: festa */
  | { tipo: "festa"; quem: NaFila[]; total: number }
  /** ninguém acertou: o buraco gigante */
  | { tipo: "buraco"; quem: NaFila[]; total: number }
  /** só um acertou: chuta os outros para fora da tela */
  | { tipo: "chute"; quem: NaFila; erraram: NaFila[]; dormindo: NaFila[]; nErraram: number; nDormindo: number }
  /** a maioria (ou parte) acertou: quem errou escorrega */
  | { tipo: "escorregar"; acertaram: NaFila[]; erraram: NaFila[]; nAcertaram: number; total: number }
  /**
   * `quem` passou `passou` no placar e agora está em `posicao`. Duas cenas contam isso: o samurai e
   * o golpe com o símbolo nas costas ("akuma", pedido do autor); `escolherCenas` decide qual.
   */
  | { tipo: "samurai" | "akuma"; quem: NaFila; passou: NaFila; posicao: number }
  /** empate novo: as duas Aquas socam ao mesmo tempo (contra-ataque cruzado) */
  | { tipo: "counter"; quem: [NaFila, NaFila]; posicao: number };

/** No palco cabem 6 Aquas lado a lado (decidido no Figma). */
export const AQUAS_NO_PALCO = 6;

/** Até duas cenas seguidas (decisão 18). */
export const CENAS_SEGUIDAS = 2;

/**
 * A importância de cada cena (menor = mais importante), na ordem da ADR:
 * 1. a turma toda (festa ou buraco); 2. o 1º lugar (samurai, depois contra-ataque);
 * 3. só um acertou (chute); 4. ultrapassagem ou empate mais para baixo (o mais alto primeiro);
 * 5. as outras (escorregar).
 */
function importancia(c: Cena): number {
  switch (c.tipo) {
    case "festa":
    case "buraco":
      return 0;
    case "samurai":
    case "akuma":
      return c.posicao === 1 ? 1 : 4 + c.posicao / 1000;
    case "counter":
      return c.posicao === 1 ? 1.5 : 4 + c.posicao / 1000 + 0.0005;
    case "chute":
      return 3;
    case "escorregar":
      return 5;
  }
}

const maisRapido = (a: NaFila, b: NaFila) => b.ganhou - a.ganhou || a.posicao - b.posicao;
const maisAlto = (a: NaFila, b: NaFila) => a.posicao - b.posicao;

/** Todas as cenas que cabem no que aconteceu nesta pergunta (sem ordem). */
export function cenasPossiveis(fila: NaFila[]): Cena[] {
  const turma = fila.filter((x) => x.como !== "fora");
  if (turma.length === 0) return [];
  const acertaram = turma.filter((x) => x.como === "acertou").sort(maisRapido);
  const naoAcertaram = turma.filter((x) => x.como !== "acertou");
  const erraram = naoAcertaram.filter((x) => x.como === "errou").sort(maisAlto);
  const dormindo = naoAcertaram.filter((x) => x.como === "sem-resposta").sort(maisAlto);
  const cenas: Cena[] = [];

  if (naoAcertaram.length === 0) cenas.push({ tipo: "festa", quem: acertaram.slice(0, AQUAS_NO_PALCO), total: turma.length });
  else if (acertaram.length === 0) cenas.push({ tipo: "buraco", quem: [...turma].sort(maisAlto).slice(0, AQUAS_NO_PALCO), total: turma.length });
  else if (acertaram.length === 1 && turma.length >= 2) {
    // quem errou (os mais altos no placar primeiro) e, se sobrar lugar, quem dormiu
    const vitimas = erraram.slice(0, AQUAS_NO_PALCO - 2);
    cenas.push({ tipo: "chute", quem: acertaram[0], erraram: vitimas, dormindo: dormindo.slice(0, AQUAS_NO_PALCO - 1 - vitimas.length), nErraram: erraram.length, nDormindo: dormindo.length });
  } else {
    // quem acertou mais rápido comemora; quem não acertou (os mais altos primeiro) escorrega
    const nErraram = Math.min(naoAcertaram.length, Math.max(2, AQUAS_NO_PALCO - acertaram.length));
    const deles = [...erraram, ...dormindo].slice(0, nErraram);
    cenas.push({ tipo: "escorregar", acertaram: acertaram.slice(0, AQUAS_NO_PALCO - deles.length), erraram: deles, nAcertaram: acertaram.length, total: turma.length });
  }

  // samurai: quem estava atrás de alguém e agora está na frente (fica o que chegou mais alto)
  let duelo: Extract<Cena, { tipo: "samurai" | "akuma" }> | null = null;
  for (const x of turma) {
    if (x.antes === null || x.posicao >= x.antes) continue;
    const passados = turma.filter((y) => y.id !== x.id && y.antes !== null && y.antes < x.antes! && y.posicao > x.posicao);
    if (passados.length === 0) continue;
    const passou = passados.sort((a, b) => a.antes! - b.antes!)[0]; // o mais alto que ele passou
    if (!duelo || x.posicao < duelo.posicao || (x.posicao === duelo.posicao && x.antes! - x.posicao > duelo.quem.antes! - duelo.quem.posicao))
      duelo = { tipo: "samurai", quem: x, passou, posicao: x.posicao };
  }
  if (duelo) cenas.push(duelo);

  // contra-ataque: um empate que não existia antes da pergunta (fica o mais alto)
  const porPontos = new Map<number, NaFila[]>();
  for (const x of turma) if (x.pontos > 0) porPontos.set(x.pontos, [...(porPontos.get(x.pontos) ?? []), x]);
  const empates = [...porPontos.values()]
    .filter((g) => g.length >= 2 && new Set(g.map((x) => x.pontos - x.ganhou)).size > 1)
    .sort((a, b) => a[0].posicao - b[0].posicao);
  if (empates.length) {
    const [a, b] = [...empates[0]].sort(maisRapido);
    cenas.push({ tipo: "counter", quem: [a, b], posicao: a.posicao });
  }
  return cenas;
}

/**
 * Qual das duas cenas de ultrapassar toca: a que não tocou na pergunta anterior; se nenhuma tocou,
 * sorteia (`sorteio` < 0,5 → samurai).
 */
function cenaDoDuelo(anteriores: TipoDeCena[], sorteio: () => number): "samurai" | "akuma" {
  if (anteriores.includes("samurai")) return "akuma";
  if (anteriores.includes("akuma")) return "samurai";
  return sorteio() < 0.5 ? "samurai" : "akuma";
}

/**
 * As cenas que tocam depois desta pergunta: até duas, de tipos diferentes, as mais importantes.
 * Uma cena que tocou na pergunta anterior dá a vez à próxima da lista (se não houver outra, toca assim mesmo).
 * A ultrapassagem não precisa dar a vez: ela troca de samurai para o golpe com o símbolo (ou o contrário).
 * Volta na ordem de tocar: **a mais importante por último**, como o fechamento.
 */
export function escolherCenas(fila: NaFila[], anteriores: TipoDeCena[] = [], sorteio: () => number = Math.random): Cena[] {
  const todas = cenasPossiveis(fila)
    .map((c) => (c.tipo === "samurai" ? { ...c, tipo: cenaDoDuelo(anteriores, sorteio) } : c))
    .sort((a, b) => importancia(a) - importancia(b));
  const novas = todas.filter((c) => !anteriores.includes(c.tipo));
  const escolhidas = (novas.length ? novas : todas).slice(0, CENAS_SEGUIDAS);
  return escolhidas.reverse();
}
