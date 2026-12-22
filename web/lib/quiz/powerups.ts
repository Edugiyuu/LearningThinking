// Os power-ups do quiz ao vivo (ADR-0040, seção 6 e decisões 8, 12, 15, 17, 19 a 24): as regras,
// sem rede e sem tela. Quem guarda o inventário de cada aluno é a aba do professor (a "fonte da
// verdade"); o computador do aluno só pede "usar a caixa N" e mostra o que o professor manda.

import { classificar, type Config, type Pontuado } from "./quiz";

/** "suavez": outro aluno, sorteado, responde a próxima pergunta antes da turma (decisão 24). */
export type PowerUp = "dobro" | "suavez";

export const POWERUPS: PowerUp[] = ["dobro", "suavez"];

export const NOME_POWERUP: Record<PowerUp, string> = { dobro: "Dobro ou nada", suavez: "Sua vez!" };

/** Quantas caixas o inventário tem (decisão 20). */
export const CAIXAS = 3;

/** Quem erra com o Dobro ou nada perde isso, sem o total ficar abaixo de 0 (decisão 12). */
export const PERDE_NO_DOBRO = 500;

/**
 * Quanto a resposta vale com o power-up de quem respondeu. Sem resposta conta como erro no Dobro
 * ou nada: quem ativou não escapa do risco deixando de responder (proposta da IA, na ADR).
 */
export function pontosComPoder(certo: boolean, pontosDoAcerto: number, poder: PowerUp | null): number {
  if (poder === "dobro") return certo ? 2 * pontosDoAcerto : -PERDE_NO_DOBRO;
  return certo ? pontosDoAcerto : 0;
}

/** Soma os pontos da pergunta sem o total ficar abaixo de 0. Devolve o total e quanto mudou de fato. */
export function somar(total: number, ganhou: number): { total: number; ganhou: number } {
  const novo = Math.max(0, total + ganhou);
  return { total: novo, ganhou: novo - total };
}

/** Tem roleta depois da pergunta `indice`? A cada N perguntas, e só se ainda vem pergunta para usar. */
export function temRoleta(indice: number, config: Pick<Config, "powerUps">, perguntas: number): boolean {
  return config.powerUps.ligados && (indice + 1) % config.powerUps.aCada === 0 && indice + 1 < perguntas;
}

export type Roleta = {
  /** os 3 primeiros, menos quem já está com as 3 caixas cheias (decisão 21) */
  candidatos: (Pontuado & { posicao: number })[];
  ganhador: string;
  poder: PowerUp;
};

/**
 * A roleta (decisões 8 e 15): sorteia quem ganha entre os 3 primeiros do placar e qual power-up
 * leva. Quem está com o inventário cheio fica de fora. Sem ninguém para sortear, não tem roleta.
 */
export function sortearRoleta(lista: Pontuado[], caixasDe: (id: string) => number, aleatorio: () => number = Math.random): Roleta | null {
  const candidatos = classificar(lista)
    .slice(0, 3)
    .filter((x) => caixasDe(x.id) < CAIXAS);
  if (candidatos.length === 0) return null;
  const ganhador = candidatos[Math.min(candidatos.length - 1, Math.floor(aleatorio() * candidatos.length))].id;
  const poder = POWERUPS[Math.min(POWERUPS.length - 1, Math.floor(aleatorio() * POWERUPS.length))];
  return { candidatos, ganhador, poder };
}

/**
 * O sorteio do "Sua vez!" (decisão 24): quem responde primeiro, entre quem está na sala, menos quem
 * usou e quem já foi sorteado para a mesma pergunta. Sem ninguém para sortear, null (o power-up
 * volta para a caixa).
 */
export function sortearVez(naSala: string[], quemUsou: string, jaSorteados: string[], aleatorio: () => number = Math.random): string | null {
  const podem = naSala.filter((id) => id !== quemUsou && !jaSorteados.includes(id));
  if (podem.length === 0) return null;
  return podem[Math.min(podem.length - 1, Math.floor(aleatorio() * podem.length))];
}
