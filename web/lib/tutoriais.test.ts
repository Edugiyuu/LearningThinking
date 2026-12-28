import { misturar, tempoDeLeitura } from "./animacao-tutorial";
import { CORES_DA_EPOCA, respostasComAjustes, treinarPorAjuste } from "./exemplos-tutoriais";
import { interpretar } from "./progresso-tutoriais";
import { formatar } from "./rede";
import { ANTIGOS, REDIRECIONA, buscarTutorial, proximoTutorial, tutoriais } from "./tutoriais";

describe("a trilha (ADR-0044)", () => {
  it("tem 11 tutoriais, numerados na ordem e com endereços diferentes", () => {
    expect(tutoriais.map((t) => t.numero)).toEqual(Array.from({ length: 11 }, (_, i) => String(i + 1).padStart(2, "0")));
    expect(new Set(tutoriais.map((t) => t.slug)).size).toBe(11);
  });
  it.each(tutoriais.map((t) => [t.titulo, t] as const))("%s: o teste tem uma resposta certa só, e toda opção tem retorno", (_, t) => {
    expect(t.teste!.opcoes.filter((o) => o.certa)).toHaveLength(1);
    expect(t.teste!.opcoes.every((o) => o.retorno)).toBe(true);
  });
  it("leva de um ao seguinte e para no último", () => {
    expect(proximoTutorial("soma-ponderada")?.slug).toBe("relu");
    expect(proximoTutorial("epoca")).toBeUndefined();
    expect(proximoTutorial("historia")).toBeUndefined();
  });
  it("todo endereço antigo leva a um tutorial que existe", () => {
    expect(Object.keys(REDIRECIONA)).toEqual(["pesos", "camadas-e-fios", "como-a-rede-aprende"]);
    for (const slug of Object.values(ANTIGOS).flat()) expect(buscarTutorial(slug)).toBeDefined();
  });
});

describe("o progresso salvo", () => {
  it("quem concluiu um tutorial antigo continua com os novos equivalentes concluídos", () => {
    const antigo = JSON.stringify({ versao: 1, tutoriais: { pesos: { passo: 6, concluido: true }, neuronio: { passo: 4, concluido: false } } });
    expect(interpretar(antigo)).toEqual({ peso: { passo: 1, concluido: true } });
  });
  it("lê a versão nova como está e ignora o que não entende", () => {
    expect(interpretar(JSON.stringify({ versao: 2, tutoriais: { relu: { passo: 2, concluido: false } } }))).toEqual({ relu: { passo: 2, concluido: false } });
    expect(interpretar("{quebrado")).toEqual({});
    expect(interpretar(null)).toEqual({});
  });
});

describe("o estado entre dois quadros", () => {
  it("anda com os números, também dentro de listas", () => {
    expect(misturar({ x: 0, k: [0, 2] }, { x: 1, k: [1, 4] }, 0.5)).toEqual({ x: 0.5, k: [0.5, 3] });
  });
  it("mostra a peça do quadro que chega e só troca o contador no fim", () => {
    expect(misturar({ f: 0, on: 1, c: 2, nome: "azul" }, { f: 1, on: 2, c: 4, nome: "laranja" }, 0.3)).toEqual({ f: 1, on: 2, c: 2, nome: "laranja" });
  });
  it("dá tempo de ler a frase, e não espera de novo se ela não mudou", () => {
    expect(tempoDeLeitura("uma frase de cinco palavras", undefined, 1)).toBe(2.1);
    expect(tempoDeLeitura("igual", "igual", 0.7)).toBe(0.7);
    expect(tempoDeLeitura("uma frase de cinco palavras", undefined, -0.5)).toBe(0.5);
  });
});

describe("os números das telas são os do laboratório", () => {
  it("10.2: cada cor chega mais perto do certo dela", () => {
    const em = (r: number[]) => [0, 1, 5, 12].map((k) => formatar(r[k]));
    expect(em(respostasComAjustes("#0080FF", 0))).toEqual(["0,50", "0,45", "0,31", "0,19"]);
    expect(em(respostasComAjustes("#FF8C00", 1))).toEqual(["0,50", "0,58", "0,76", "0,85"]);
  });
  it("10.4: a taxa pequena demora, a média aprende e a grande trava em 0,50", () => {
    const erro = (taxa: number, k: number) => formatar(treinarPorAjuste(taxa)[k].erro);
    expect([erro(0.1, 600), erro(0.5, 120), erro(0.5, 600), erro(15, 600)]).toEqual(["0,13", "0,13", "0,03", "0,50"]);
  });
  it("11.1: a época passa uma vez por cada uma das 12 cores", () => {
    expect(new Set(CORES_DA_EPOCA).size).toBe(12);
  });
});
