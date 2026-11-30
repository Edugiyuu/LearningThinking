// Os power-ups (ADR-0040, decisões 8, 12, 15, 20 a 23): a regra, e a sala inteira sem rede.

import { SalaDoAluno } from "./aluno";
import type { Pergunta, Resposta } from "./perguntas";
import { CAIXAS, ordemBagunceira, pontosComPoder, somar, sortearRoleta, temRoleta } from "./powerups";
import { SalaDoProfessor, type Conexao } from "./professor";
import { montarPlano, type Config } from "./quiz";
import { lerMsgAluno } from "./sala";

const CONFIG: Config = {
  tema: "customizado",
  assuntos: ["soma", "relu", "erro"],
  quantidade: 6,
  tempoAlternativas: 20,
  tempoContas: 60,
  powerUps: { ligados: true, aCada: 2 },
};

/** `sorteio`: o que a roleta tira (0 = o 1º da lista e o Dobro ou nada). */
function montar(config: Config = CONFIG, sorteio = () => 0) {
  let agora = 1_000_000;
  const relogio = () => agora;
  const prof = new SalaDoProfessor("K7M2QX", config, montarPlano(config.assuntos, config.quantidade, 3), 12345, relogio, 0, sorteio);
  const conexoes = new Map<string, string>();
  function entrar(id: string, apelido: string) {
    const conexaoId = `c-${id}`;
    conexoes.set(id, conexaoId);
    const aluno = new SalaDoAluno(id, apelido, (m) => prof.recebeu(conexaoId, lerMsgAluno(JSON.parse(JSON.stringify(m)))!), relogio);
    const conexao: Conexao = { id: conexaoId, enviar: (m) => aluno.recebeu(JSON.parse(JSON.stringify(m))) };
    prof.conectou(conexao);
    aluno.conectou();
    return aluno;
  }
  /** manda direto para o professor, como quem mexe no DevTools */
  const forjar = (id: string, msg: unknown) => {
    const m = lerMsgAluno(msg);
    if (m) prof.recebeu(conexoes.get(id)!, m);
  };
  return { prof, entrar, forjar, passar: (ms: number) => (agora += ms) };
}

function certa(p: Pergunta): Resposta {
  const f = p.forma;
  if (f.tipo === "alternativas") return { tipo: "alternativa", indice: f.certa };
  if (f.tipo === "numero") return { tipo: "numero", valor: f.certa };
  return { tipo: "linha", escolha: f.certa };
}
function errada(p: Pergunta): Resposta {
  const f = p.forma;
  if (f.tipo === "alternativas") return { tipo: "alternativa", indice: (f.certa + 1) % f.opcoes.length };
  if (f.tipo === "numero") return { tipo: "numero", valor: f.certa + 5 };
  return { tipo: "linha", escolha: f.certa === "sobe" ? "desce" : "sobe" };
}

test("o Dobro ou nada: 2× no acerto, −500 no erro (e sem resposta), e o total nunca abaixo de 0", () => {
  expect(pontosComPoder(true, 900, "dobro")).toBe(1800);
  expect(pontosComPoder(false, 0, "dobro")).toBe(-500);
  expect(pontosComPoder(false, 0, null)).toBe(0);
  expect(pontosComPoder(true, 900, "bagunca")).toBe(900);
  expect(somar(1200, -500)).toEqual({ total: 700, ganhou: -500 });
  expect(somar(300, -500)).toEqual({ total: 0, ganhou: -300 });
});

test("a roleta: só a cada N perguntas, e não depois da última", () => {
  const c = { powerUps: { ligados: true, aCada: 3 } };
  expect([0, 1, 2, 3, 4, 5].map((i) => temRoleta(i, c, 6))).toEqual([false, false, true, false, false, false]);
  expect(temRoleta(2, { powerUps: { ligados: false, aCada: 3 } }, 6)).toBe(false);
});

test("a roleta sorteia entre os 3 primeiros e pula quem está com as 3 caixas cheias", () => {
  const lista = [
    { id: "a", apelido: "Ana", pontos: 3000 },
    { id: "b", apelido: "Bia", pontos: 2000 },
    { id: "c", apelido: "Caio", pontos: 1000 },
    { id: "d", apelido: "Duda", pontos: 500 },
  ];
  const cheio = (id: string) => (id === "a" ? CAIXAS : 0);
  const r = sortearRoleta(lista, cheio, () => 0)!;
  expect(r.candidatos.map((x) => x.id)).toEqual(["b", "c"]); // a Duda (4ª) não entra no lugar da Ana
  expect(r.ganhador).toBe("b");
  expect(r.poder).toBe("dobro");
  expect(sortearRoleta(lista, cheio, () => 0.99)!).toMatchObject({ ganhador: "c", poder: "bagunca" });
  expect(sortearRoleta(lista.slice(0, 1), cheio)).toBeNull();
});

test("a Aqua bagunceira troca as alternativas de lugar, sem perder nenhuma", () => {
  expect(ordemBagunceira(4, 7, 0)).toEqual([0, 1, 2, 3]);
  for (let passos = 1; passos <= 3; passos++) expect([...ordemBagunceira(4, 7, passos)].sort()).toEqual([0, 1, 2, 3]);
  expect(ordemBagunceira(4, 7, 1)).not.toEqual([0, 1, 2, 3]);
  expect(ordemBagunceira(4, 7, 9)).toEqual(ordemBagunceira(4, 7, 3)); // depois de 15 s para de trocar
});

test("a sala inteira: roleta, guardar, pedir para usar, a cena de quem usou e o Dobro ou nada valendo", () => {
  const { prof, entrar, forjar } = montar();
  const mari = entrar("m", "Mari");
  const theo = entrar("t", "Theo");
  prof.comecar();

  // pergunta 1: a Mari acerta e fica em 1º
  mari.responder(certa(prof.perguntaDe(0)));
  theo.responder(errada(prof.perguntaDe(0)));
  expect(prof.estado().fase).toBe("resultado");
  prof.proxima(); // a pergunta 1 não tem roleta (a cada 2): vai direto para a 2
  expect(prof.estado().indice).toBe(1);

  // pergunta 2: depois dela, a roleta
  mari.responder(certa(prof.perguntaDe(1)));
  theo.responder(certa(prof.perguntaDe(1)));
  prof.proxima();
  expect(prof.estado().fase).toBe("roleta");
  expect(prof.estado().roleta).toMatchObject({ ganhador: "m", poder: "dobro", entregue: false });
  expect(mari.estado().ganhou).toBeNull(); // a tela dela só mostra depois que a roleta para no projetor

  // quem não tem power-up pede para usar (DevTools): não acontece nada
  forjar("t", { tipo: "usar", caixa: 0 });
  expect(prof.estado().alunos.find((a) => a.id === "t")!.escolhida).toBeNull();

  prof.entregar(); // a roleta parou
  expect(mari.estado().ganhou).toBe("dobro");
  expect(mari.estado().poderes).toEqual({ caixas: ["dobro"], escolhida: null, podeUsar: true });

  // a Mari clica em "Usar na próxima pergunta": é um pedido, e o professor confirma
  mari.usar(0);
  expect(mari.estado().poderes).toEqual({ caixas: ["dobro"], escolhida: 0, podeUsar: false });
  forjar("m", { tipo: "usar", caixa: 0 }); // de novo: só 1 por pergunta
  expect(prof.estado().alunos.find((a) => a.id === "m")!.escolhida).toBe(0);

  // depois da roleta, a cena de quem usou (H3), e só então a contagem
  prof.proxima();
  expect(prof.estado().fase).toBe("usaram");
  expect(prof.estado().usaram).toEqual([{ id: "m", apelido: "Mari", poder: "dobro" }]);
  forjar("m", { tipo: "usar", caixa: 0 });
  prof.proxima();
  expect(prof.estado().fase).toBe("pergunta");
  expect(prof.estado().indice).toBe(2);

  // na pergunta 3 o Dobro ou nada vale: saiu da caixa, e a tela dela sabe (PU2)
  expect(mari.estado().pergunta!.poder).toBe("dobro");
  expect(mari.estado().poderes.caixas).toEqual([]);
  expect(theo.estado().pergunta!.poder).toBeNull();
  const antes = prof.estado().alunos.find((a) => a.id === "m")!.pontos;
  mari.responder(errada(prof.perguntaDe(2)));
  theo.responder(certa(prof.perguntaDe(2)));
  const depois = prof.estado().alunos.find((a) => a.id === "m")!;
  expect(depois.pontos).toBe(Math.max(0, antes - 500));
  expect(mari.estado().resultado).toMatchObject({ certo: false, poder: "dobro", ganhou: depois.pontos - antes });
});

test("a Aqua bagunceira bagunça a tela dos outros, não a de quem usou", () => {
  const { prof, entrar } = montar(CONFIG, () => 0.99); // a roleta cai no último candidato, com a bagunceira
  const mari = entrar("m", "Mari");
  const theo = entrar("t", "Theo");
  prof.comecar();
  mari.responder(certa(prof.perguntaDe(0)));
  theo.responder(certa(prof.perguntaDe(0)));
  prof.proxima();
  mari.responder(certa(prof.perguntaDe(1)));
  theo.responder(errada(prof.perguntaDe(1)));
  prof.proxima();
  expect(prof.estado().roleta).toMatchObject({ ganhador: "t", poder: "bagunca" });
  prof.entregar();
  theo.usar(0);
  prof.proxima(); // a cena do Theo
  prof.proxima(); // a pergunta 3
  expect(mari.estado().pergunta!.bagunca).toBe("Theo");
  expect(theo.estado().pergunta!.bagunca).toBeNull();
  expect(theo.estado().pergunta!.poder).toBe("bagunca");
});

test("sem power-up ligado, a roleta nunca gira e ninguém usa nada", () => {
  const { prof, entrar, forjar } = montar({ ...CONFIG, powerUps: { ligados: false, aCada: 2 } });
  const mari = entrar("m", "Mari");
  prof.comecar();
  mari.responder(certa(prof.perguntaDe(0)));
  prof.proxima();
  mari.responder(certa(prof.perguntaDe(1)));
  prof.proxima();
  expect(prof.estado().fase).toBe("pergunta");
  forjar("m", { tipo: "usar", caixa: 0 });
  expect(mari.estado().poderes.caixas).toEqual([]);
});
