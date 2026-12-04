// A final disputada (ADR-0040, decisão 31): a regra do jogo e a cutscene antes do pódio.

import { FINAL, roteiroDaFinal } from "@/components/quiz/cenas/cenas";
import { ANIMACOES, APAGADAS, FPS } from "@/components/quiz/cenas/quadros";
import { apagar, celulasDo } from "@/components/quiz/cenas/roteiro";
import { finalDisputada } from "./quiz";

const aluno = (apelido: string, pontos: number) => ({ id: apelido, apelido, pontos });

describe("a regra da final disputada", () => {
  it("toca quando o 1º e o 2º terminam com até 1000 pontos de diferença", () => {
    const d = finalDisputada([aluno("Theo", 11800), aluno("Mari", 12400), aluno("Lia", 3000)]);
    expect(d?.primeiro.apelido).toBe("Mari");
    expect(d?.segundo.apelido).toBe("Theo");
    expect(finalDisputada([aluno("Mari", 5000), aluno("Theo", 4000)])).not.toBeNull();
  });

  it("não toca com mais de 1000 de diferença, com empate no 1º ou no 2º, nem com um aluno só", () => {
    expect(finalDisputada([aluno("Mari", 5001), aluno("Theo", 4000)])).toBeNull();
    expect(finalDisputada([aluno("Mari", 5000), aluno("Theo", 5000)])).toBeNull();
    expect(finalDisputada([aluno("Mari", 5000), aluno("Theo", 4500), aluno("Lia", 4500)])).toBeNull();
    expect(finalDisputada([aluno("Mari", 5000)])).toBeNull();
  });
});

describe("a cutscene da final", () => {
  const r = roteiroDaFinal({ apelido: "Mari", pontos: 12400 }, { apelido: "Theo", pontos: 11800 });
  const sons = r.passos.filter((p) => p.tipo === "som").sort((a, b) => a.t - b.t);

  it("dura 15 s e os sons seguem os planos do Figma", () => {
    expect(r.duracao).toBe(15);
    const em = (efeito: string) => sons.filter((p) => "efeito" in p && p.efeito === efeito).map((p) => p.t);
    expect(em("final_suspense")).toEqual([0]);
    expect(em("final_corte")).toEqual([FINAL.perto2, FINAL.perto1]);
    expect(em("final_quadro")).toHaveLength(4);
    expect(em("final_soco")).toEqual([FINAL.soco]);
    expect(em("tombo")[0]).toBeCloseTo(FINAL.voa + 40 / 30);
    expect(em("final_vencedor")).toEqual([FINAL.fim]);
  });

  it("os pontos ficam escondidos até o soco", () => {
    expect(r.subtitulo).not.toMatch(/pontos|\d{3}/);
    const textos = r.passos.filter((p) => p.tipo === "texto");
    expect(textos).toHaveLength(1);
    expect(textos[0]).toMatchObject({ t: FINAL.soco, titulo: "1º lugar: Mari!", subtitulo: "Mari 12.400 pontos · Theo 11.800 pontos" });
  });

  it("no fim o 2º fica tonto e os brilhinhos caem na luz do 1º, em laço; ninguém tem apelido embaixo", () => {
    expect(r.idle("segundo")?.anim).toBe("final_b_tonta");
    expect(r.idle("primeiro")?.anim).toBe("final_a_brilho");
    expect(r.atores.every((a) => a.semNome)).toBe(true);
  });

  it("as cópias apagadas do 2º viram a cor dele, apagada como no gerador", () => {
    for (const [hex, f] of Object.entries(APAGADAS)) expect(apagar("#5ED3DB", f)).toBe(hex);
    const theo = r.atores.find((a) => a.id === "copias")!.cor;
    const cores = new Set(celulasDo("final_copias:3", theo).map((c) => c[4]));
    for (const f of Object.values(APAGADAS)) expect(cores.has(apagar(theo, f))).toBe(true);
  });
});

describe("a cutscene é fluida", () => {
  const r = roteiroDaFinal({ apelido: "Mari", pontos: 12400 }, { apelido: "Theo", pontos: 11800 });
  it("a cada 1/30 s alguma camada troca de desenho, do começo ao fim (como a festa)", () => {
    const camadas = r.atores.map((a) => a.id);
    // o desenho de cada camada em cada quadro: o último passo "quadro" até ali
    const trocas = r.passos.filter((p) => p.tipo === "quadro").sort((a, b) => a.t - b.t);
    const naHora = (f: number) =>
      camadas.map((id) => {
        let q = r.atores.find((a) => a.id === id)!.quadro as string;
        for (const p of trocas) if (p.ator === id && p.t <= f / FPS + 1e-6 && "q" in p) q = p.q;
        return q;
      }).join(" ");
    const ultimo = Math.round(FINAL.duracao * FPS);
    const parados: number[] = [];
    for (let f = 1; f < ultimo; f++) if (naHora(f) === naHora(f - 1)) parados.push(f);
    expect(parados).toEqual([]);
    expect(ANIMACOES.final_a_brilho.laco && ANIMACOES.final_b_tonta.laco).toBe(true);
  });
});
