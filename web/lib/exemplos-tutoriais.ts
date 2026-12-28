import { PESO_LIMITE, montagemBasica } from "./rede";
import { EXEMPLOS_PRONTOS, corParaEntradas, lerRede, retropropagar, rodar, sorteador, sortearPesos } from "./treino";

// Os números dos tutoriais 10 e 11 (ADR-0044), calculados com o mesmo código do laboratório.

const basica = montagemBasica();
const { rede, pesos: pesosProntos } = lerRede(basica.nodes, basica.fios, basica.pesos)!;

/** 10.2: a resposta para uma cor depois de 0 a 12 ajustes nela, com taxa 0,5 e os 2 últimos pesos em 0. */
export function respostasComAjustes(cor: string, objetivo: 0 | 1, ajustes = 12): number[] {
  const pesos = { ...pesosProntos };
  for (const l of rede.neuronios.find((n) => n.final)!.linhas) pesos[l.id] = 0;
  const entradas = corParaEntradas(cor);
  return Array.from({ length: ajustes + 1 }, () => {
    const { saida, gradientes } = retropropagar(rede, pesos, entradas, objetivo);
    for (const [id, g] of Object.entries(gradientes)) pesos[id] -= 0.5 * g;
    return saida;
  });
}

function embaralhar(ordem: number[], aleatorio: () => number) {
  for (let i = ordem.length - 1; i > 0; i--) {
    const j = Math.floor(aleatorio() * (i + 1));
    [ordem[i], ordem[j]] = [ordem[j], ordem[i]];
  }
  return ordem;
}

export type Medida = { laranjas: number; azuis: number; erro: number };

/** 10.4: o treino do laboratório ajuste por ajuste (lá só fica gravado o fim de cada época). */
export function treinarPorAjuste(taxa: number, semente = 2, ajustes = 600): Medida[] {
  const entradas = EXEMPLOS_PRONTOS.map((e) => corParaEntradas(e.cor));
  const pesos = { ...sortearPesos(rede, EXEMPLOS_PRONTOS, semente) };
  const aleatorio = sorteador(semente);
  const ordem = EXEMPLOS_PRONTOS.map((_, i) => i);
  const medir = (): Medida => {
    const respostas = entradas.map((x) => rodar(rede, pesos, x).saida);
    const media = (objetivo: 0 | 1) => {
      const grupo = respostas.filter((_, i) => EXEMPLOS_PRONTOS[i].objetivo === objetivo);
      return grupo.reduce((s, r) => s + r, 0) / grupo.length;
    };
    return { laranjas: media(1), azuis: media(0), erro: respostas.reduce((s, r, i) => s + Math.abs(r - EXEMPLOS_PRONTOS[i].objetivo), 0) / respostas.length };
  };
  const medidas = [medir()];
  while (medidas.length <= ajustes) {
    for (const i of embaralhar(ordem, aleatorio)) {
      const { gradientes } = retropropagar(rede, pesos, entradas[i], EXEMPLOS_PRONTOS[i].objetivo);
      for (const [id, g] of Object.entries(gradientes)) pesos[id] = Math.max(-PESO_LIMITE, Math.min(PESO_LIMITE, pesos[id] - taxa * g));
      medidas.push(medir());
    }
  }
  return medidas;
}

/** 11.1: as 12 cores na ordem da 1ª época do laboratório (sorteio 7). */
export const CORES_DA_EPOCA = embaralhar(
  EXEMPLOS_PRONTOS.map((_, i) => i),
  sorteador(7),
).map((i) => EXEMPLOS_PRONTOS[i].cor);
