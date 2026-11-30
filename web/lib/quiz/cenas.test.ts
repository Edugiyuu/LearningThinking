import { AQUAS_NO_PALCO, cenasPossiveis, escolherCenas } from "./cenas";
import { filaDoPlacar, type NaFila, type Pontuado } from "./quiz";

type Linha = [apelido: string, antes: number, ganhou: number, como?: NaFila["como"]];

/** Monta o placar de uma pergunta: pontos antes, quanto ganhou e como foi. */
function fila(linhas: Linha[]): NaFila[] {
  const antes: Pontuado[] = linhas.map(([a, p]) => ({ id: a, apelido: a, pontos: p }));
  const depois: Pontuado[] = linhas.map(([a, p, g]) => ({ id: a, apelido: a, pontos: p + g }));
  const como = new Map(linhas.map(([a, , g, c]) => [a, { ganhou: g, como: c ?? (g > 0 ? "acertou" : "errou") }] as const));
  return filaDoPlacar(antes, depois, (id) => como.get(id)!);
}

// sorteio 0: a ultrapassagem sai como samurai (os testes de ultrapassar com o golpe estão no fim)
const tipos = (f: NaFila[], anteriores = [] as Parameters<typeof escolherCenas>[1]) => escolherCenas(f, anteriores, () => 0).map((c) => c.tipo);

describe("qual cena toca", () => {
  test("todos acertaram: festa; ninguém acertou: buraco", () => {
    expect(tipos(fila([["Mari", 0, 900], ["Theo", 0, 800]]))).toContain("festa");
    expect(tipos(fila([["Mari", 0, 0], ["Theo", 0, 0, "sem-resposta"]]))).toEqual(["buraco"]);
  });

  test("só um acertou: o chute, com quem errou e quem dormiu", () => {
    const [c] = escolherCenas(fila([["Mari", 0, 900], ["Theo", 0, 0], ["Lu", 0, 0], ["Malu", 0, 0, "sem-resposta"]]));
    expect(c.tipo).toBe("chute");
    if (c.tipo !== "chute") return;
    expect(c.quem.apelido).toBe("Mari");
    expect(c.erraram.map((x) => x.apelido)).toEqual(["Lu", "Theo"]);
    expect(c.dormindo.map((x) => x.apelido)).toEqual(["Malu"]);
  });

  test("a maioria acertou: escorregar, com no máximo 6 Aquas no palco", () => {
    const linhas: Linha[] = Array.from({ length: 10 }, (_, i) => [`A${i}`, 0, i < 7 ? 500 + i * 10 : 0]);
    const c = cenasPossiveis(fila(linhas)).find((x) => x.tipo === "escorregar");
    expect(c).toBeDefined();
    if (c?.tipo !== "escorregar") return;
    expect(c.nAcertaram).toBe(7);
    expect(c.acertaram.length + c.erraram.length).toBe(AQUAS_NO_PALCO);
    expect(c.erraram.length).toBeGreaterThanOrEqual(2);
    expect(c.acertaram[0].apelido).toBe("A6"); // o mais rápido (ganhou mais) primeiro
  });

  test("samurai: quem passa alguém, com o mais alto que ele passou", () => {
    // antes: Mari 1º (2000), Lu 2º (1800), Theo 3º (1700). Theo acerta rápido e Mari e Lu erram.
    const c = cenasPossiveis(fila([["Mari", 2000, 0], ["Lu", 1800, 0], ["Theo", 1700, 900]])).find((x) => x.tipo === "samurai");
    expect(c).toMatchObject({ tipo: "samurai", posicao: 1, quem: { apelido: "Theo" }, passou: { apelido: "Mari" } });
  });

  test("na 1ª pergunta ninguém tinha posição: sem samurai", () => {
    expect(cenasPossiveis(fila([["Mari", 0, 900], ["Theo", 0, 600]])).map((c) => c.tipo)).not.toContain("samurai");
  });

  test("contra-ataque: só empate novo (quem já estava empatado e errou junto não conta)", () => {
    const novo = cenasPossiveis(fila([["Lu", 1000, 800], ["Kaká", 1200, 600], ["Mari", 3000, 0]]));
    expect(novo.find((c) => c.tipo === "counter")).toMatchObject({ posicao: 2 });
    const velho = cenasPossiveis(fila([["Lu", 1000, 0], ["Kaká", 1000, 0], ["Mari", 3000, 900]]));
    expect(velho.map((c) => c.tipo)).not.toContain("counter");
  });

  test("o exemplo do autor: alguém passou para o 1º e dois empataram em 3º → contra-ataque, depois o samurai", () => {
    const f = fila([
      ["Mari", 3000, 0], // era 1º, errou
      ["Theo", 2900, 950], // passa a Mari: 1º
      ["Lu", 1500, 600], // empata com a Kaká em 3º
      ["Kaká", 1300, 800],
    ]);
    // até duas, de tipos diferentes; a mais importante (o 1º lugar) por último
    expect(tipos(f)).toEqual(["counter", "samurai"]);
  });

  test("o contrário: empate no 1º e alguém passou mais para baixo → samurai, depois o contra-ataque", () => {
    const f = fila([
      ["Mari", 3000, 0],
      ["Theo", 2500, 500], // empata com a Mari em 1º
      ["Lu", 1000, 0],
      ["Kaká", 900, 600], // passa a Lu (3º)
    ]);
    expect(tipos(f)).toEqual(["samurai", "counter"]);
  });

  test("a turma toda vem antes de tudo: festa fecha, mesmo com samurai", () => {
    expect(tipos(fila([["Mari", 2000, 500], ["Theo", 1900, 1000]]))).toEqual(["samurai", "festa"]);
  });

  test("a mesma cena não toca duas perguntas seguidas, se tiver outra", () => {
    const f = fila([["Mari", 2000, 500], ["Theo", 1900, 1000]]);
    expect(tipos(f, ["festa"])).toEqual(["samurai"]);
    // sem outra opção, toca assim mesmo
    expect(tipos(fila([["Mari", 0, 900], ["Theo", 0, 900]]), ["festa", "counter"])).toContain("festa");
  });

  test("quem saiu da sala não entra na cena", () => {
    const [c] = escolherCenas(fila([["Mari", 0, 900], ["Theo", 0, 0, "fora"]]));
    expect(c).toMatchObject({ tipo: "festa", total: 1 });
  });

  test("ultrapassar: samurai ou o golpe com o símbolo, sem repetir o da pergunta anterior", () => {
    const f = fila([["Mari", 2000, 0], ["Lu", 1800, 0], ["Theo", 1700, 900]]);
    const duelo = (anteriores: Parameters<typeof escolherCenas>[1], sorteio: number) =>
      escolherCenas(f, anteriores, () => sorteio).find((c) => c.tipo === "samurai" || c.tipo === "akuma");
    expect(duelo([], 0.2)).toMatchObject({ tipo: "samurai", quem: { apelido: "Theo" }, passou: { apelido: "Mari" } });
    expect(duelo([], 0.7)).toMatchObject({ tipo: "akuma", quem: { apelido: "Theo" }, passou: { apelido: "Mari" } });
    // tocou um na pergunta anterior: agora toca o outro (e não dá a vez para outra cena)
    expect(duelo(["samurai"], 0.2)?.tipo).toBe("akuma");
    expect(duelo(["akuma"], 0.7)?.tipo).toBe("samurai");
  });
});
