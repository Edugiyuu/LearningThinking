// O fim das cenas (ADR-0040, etapa 6): a cena para e só o idle se mexe até o professor clicar em "Próxima".

import { roteiroDa, roteiroDoEmpurrao } from "@/components/quiz/cenas/cenas";
import { ANIMACOES } from "@/components/quiz/cenas/quadros";

const aluno = (apelido: string, posicao = 1, antes: number | null = 2) => ({ id: apelido, apelido, pontos: 1000, posicao, antes, ganhou: 800, como: "acertou" as const });

describe("o idle no fim da cena", () => {
  it("quem termina numa animação em laço continua nela; o resto fica parado", () => {
    const r = roteiroDoEmpurrao("Mari", "Theo");
    expect(r.idle("q")?.anim).toBe("empurra_acena");
    expect(r.idle("s")?.anim).toBe("nervosa");
    expect(r.idle("holofote")).toBeNull(); // acende uma vez e fica aceso
  });

  it("o samurai corta uma vez e fica no último quadro", () => {
    const r = roteiroDa({ tipo: "samurai", quem: aluno("Theo", 1, 2), passou: aluno("Mari", 2, 1), posicao: 1 });
    expect(r.idle("a")).toBeNull();
    expect(r.idle("b")).toBeNull();
  });

  it("o laço do idle tem todos os desenhos no palco, e continua de onde a cena parou", () => {
    const r = roteiroDoEmpurrao("Mari", "Theo");
    const { sequencia } = ANIMACOES.nervosa;
    for (const i of sequencia) expect(r.quadrosDe("s")).toContain(`nervosa:${i}`);
    // o último quadro da cena e o primeiro do idle são vizinhos na sequência
    const ultimo = r.passos.filter((p) => p.tipo === "quadro" && p.ator === "s").sort((a, b) => a.t - b.t).at(-1);
    const idle = r.idle("s")!;
    expect(ultimo && "q" in ultimo && ultimo.q).toBe(`nervosa:${sequencia[(idle.k - 1) % sequencia.length]}`);
  });

  it("cada cena toca os seus sons", () => {
    const r = roteiroDa({ tipo: "samurai", quem: aluno("Theo", 1, 2), passou: aluno("Mari", 2, 1), posicao: 1 });
    const sons = r.passos.flatMap((p) => (p.tipo === "som" ? [p.efeito] : []));
    expect(sons).toEqual(["corte", "tchin"]);
  });

  it("quem anda ou corre faz barulho de passo quando o pé encosta no chão", () => {
    const passos = (r: ReturnType<typeof roteiroDa>, efeito: string) => r.passos.filter((p) => p.tipo === "som" && p.efeito === efeito).map((p) => p.t);
    // o chute: entra andando (dois passos a cada 8 quadros) e depois corre
    const chute = roteiroDa({ tipo: "chute", quem: aluno("Theo"), erraram: [aluno("Mari")], dormindo: [], nErraram: 1, nDormindo: 0 });
    const andando = passos(chute, "passo");
    expect(andando.length).toBeGreaterThan(10);
    expect(andando[1] - andando[0]).toBeCloseTo(4 / 30);
    expect(passos(chute, "passo_corrida").length).toBeGreaterThan(0);
    // o empate: as duas correm juntas, e cada passo toca uma vez só
    const empate = roteiroDa({ tipo: "counter", quem: [aluno("Theo"), aluno("Mari")], posicao: 1 });
    const corrida = passos(empate, "passo_corrida");
    expect(new Set(corrida).size).toBe(corrida.length);
  });

  it("quem comemora faz o barulho do pulo quando sai do chão", () => {
    const festa = roteiroDa({ tipo: "festa", quem: [aluno("Mari")], total: 1 });
    const pulos = festa.passos.filter((p) => p.tipo === "som" && p.efeito === "pulo").map((p) => p.t);
    // dois pulos a cada 32 quadros; o primeiro sai do chão no quadro 2
    expect(pulos[0]).toBeCloseTo(2 / 30);
    expect(pulos[1] - pulos[0]).toBeCloseTo(16 / 30);
  });
});
