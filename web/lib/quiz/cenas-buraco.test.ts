// O buraco visto de cima, meio de lado (ADR-0040, decisão 30): o chão e cada Aqua são camadas do palco.

import { roteiroDa } from "@/components/quiz/cenas/cenas";
import { clarear } from "@/components/quiz/cenas/roteiro";

const aluno = (apelido: string) => ({ id: apelido, apelido, pontos: 0, posicao: 1, antes: 1, ganhou: 0, como: "errou" as const });
const buraco = (...apelidos: string[]) => roteiroDa({ tipo: "buraco", quem: apelidos.map(aluno), total: apelidos.length });
const ultimoQuadro = (r: ReturnType<typeof buraco>, ator: string) =>
  r.passos
    .filter((p) => p.tipo === "quadro" && p.ator === ator)
    .sort((a, b) => a.t - b.t)
    .map((p) => ("q" in p ? p.q : ""))
    .at(-1);

describe("o buraco de cima, meio de lado", () => {
  it("o topo da Aqua é a cor dela mais clara, igual ao gerador", () => {
    expect(clarear("#5ED3DB")).toBe("#A6E6EB");
  });

  it("o chão racha, desaba, some, a poeira sobe no fundo e no fim fica o fundo do buraco girando as estrelinhas", () => {
    const r = buraco("Mari", "Theo", "Lia");
    expect(r.idle("chao")?.anim).toBe("buraco34_fundo");
    const sons = r.passos
      .filter((p) => p.tipo === "som")
      .sort((a, b) => a.t - b.t)
      .map((p) => ("efeito" in p ? p.efeito : ""));
    expect(sons).toEqual(["buraco_racha", "buraco_racha", "buraco_desaba", "buraco_queda", "tombo"]);
  });

  it("cada uma cai do lugar dela e termina na pilha, sem apelido na queda", () => {
    const r = buraco("Mari", "Theo");
    // a primeira da fila fica no meio de trás (lugar 1); a segunda, na frente (lugar 4)
    expect(r.atores.find((a) => a.id === "b0")?.quadro).toBe("buraco34_parada1:0");
    expect(r.quadrosDe("b1")).toContain("buraco34_cai4:0");
    expect(ultimoQuadro(r, "b0")).toBe("buraco34_pilha0:0");
    expect(ultimoQuadro(r, "b1")).toBe("buraco34_pilha1:0");
    expect(r.idle("b0")).toBeNull();
    const somem = r.passos.filter((p) => p.tipo === "esconder").map((p) => ("alvo" in p ? p.alvo : ""));
    expect(somem).toEqual(["b0-nome", "b1-nome"]);
  });
});
