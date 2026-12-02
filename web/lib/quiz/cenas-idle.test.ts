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
});
