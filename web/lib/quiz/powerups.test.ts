// Os power-ups (ADR-0040, decisões 8, 12, 15, 20 a 24): a regra, e a sala inteira sem rede.

import { SalaDoAluno } from "./aluno";
import type { Pergunta, Resposta } from "./perguntas";
import { CAIXAS, pontosComPoder, somar, sortearRoleta, sortearVez, temRoleta } from "./powerups";
import { MOMENTO_MS, SalaDoProfessor, type Conexao } from "./professor";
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
  if (f.tipo === "numero" || f.tipo === "arrastar") return { tipo: "numero", valor: f.certa };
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
  expect(pontosComPoder(true, 900, "suavez")).toBe(900);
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
  expect(sortearRoleta(lista, cheio, () => 0.99)!).toMatchObject({ ganhador: "c", poder: "suavez" });
  expect(sortearRoleta(lista.slice(0, 1), cheio)).toBeNull();
});

test("o sorteio do Sua vez!: nunca quem usou, nem quem já foi sorteado; sem ninguém, null", () => {
  expect(sortearVez(["m", "t", "l"], "m", [], () => 0)).toBe("t");
  expect(sortearVez(["m", "t", "l"], "m", ["t"], () => 0)).toBe("l");
  expect(sortearVez(["m", "t", "l"], "t", [], () => 0.99)).toBe("l");
  expect(sortearVez(["m"], "m", [])).toBeNull();
  expect(sortearVez(["m", "t"], "m", ["t"])).toBeNull();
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

/** Um sorteio na ordem dada (a roleta e o "Sua vez!" usam o mesmo). */
const naOrdem = (...valores: number[]) => () => valores.shift() ?? 0;

/** Mari, Theo e Lu; a roleta depois da pergunta 2 dá o "Sua vez!" para a Mari, que usa. */
function comSuaVez(sorteioDaVez: number) {
  const s = montar(CONFIG, naOrdem(0, 0.99, sorteioDaVez));
  const mari = s.entrar("m", "Mari");
  const theo = s.entrar("t", "Theo");
  const lu = s.entrar("l", "Lu");
  const { prof } = s;
  prof.comecar();
  for (const i of [0, 1]) {
    mari.responder(certa(prof.perguntaDe(i)));
    (i === 0 ? theo : lu).responder(certa(prof.perguntaDe(i)));
    (i === 0 ? lu : theo).responder(errada(prof.perguntaDe(i)));
    prof.proxima();
  }
  expect(prof.estado().roleta).toMatchObject({ ganhador: "m", poder: "suavez" });
  prof.entregar();
  mari.usar(0);
  prof.proxima(); // a cena do empurrão
  return { ...s, mari, theo, lu };
}

test("o Sua vez!: quem foi sorteado responde sozinho; errou, a turma vê; a turma responde depois", () => {
  const { prof, mari, theo, lu, forjar, passar } = comSuaVez(0); // o sorteio cai no Theo
  expect(prof.estado().fase).toBe("usaram");
  expect(prof.estado().usaram).toEqual([{ id: "m", apelido: "Mari", poder: "suavez", sorteada: { id: "t", apelido: "Theo" } }]);
  prof.proxima(); // a pergunta 3

  // a vez do Theo: só ele responde; a turma espera, sem botões
  const p = prof.perguntaDe(2);
  expect(theo.estado().pergunta!.vez).toEqual({ tipo: "sua", antes: [] });
  expect(mari.estado().pergunta!.vez).toEqual({ tipo: "esperando", de: "Theo", antes: [] });
  expect(lu.estado().pergunta!.vez).toEqual({ tipo: "esperando", de: "Theo", antes: [] });
  mari.responder(certa(p)); // a tela não deixa
  forjar("l", { tipo: "resposta", indice: 2, resposta: certa(p), segundos: 1 }); // nem pelo DevTools
  expect(prof.estado().alunos.every((a) => a.respostas[2]!.segundos === null)).toBe(true);
  expect(prof.estado().vez.atual).toBe(0);

  // o Theo erra: a turma vê a resposta dele e agora responde; ele não responde de novo
  theo.responder(errada(p));
  // o momento (decisão 36): por 2 s o projetor mostra que ele errou; a turma ainda espera
  expect(prof.estado().momento).toMatchObject({ apelido: "Theo", como: "errou" });
  expect(mari.estado().pergunta!.vez).toEqual({ tipo: "esperando", de: "Theo", antes: [] });
  mari.responder(certa(p)); // ainda não dá
  expect(prof.estado().alunos.find((a) => a.id === "m")!.respostas[2]!.segundos).toBeNull();
  passar(MOMENTO_MS);
  prof.tique();
  expect(prof.estado().momento).toBeNull();
  const erro = { apelido: "Theo", como: "errou", resposta: errada(p) };
  expect(mari.estado().pergunta!.vez).toEqual({ tipo: "turma", antes: [erro] });
  expect(theo.estado().pergunta!.vez).toEqual({ tipo: "feita" });
  expect(theo.estado().fase).toBe("enviada");
  expect(prof.estado().vez.fila[0]).toMatchObject({ id: "t", como: "errou" });
  expect(prof.estado()).toMatchObject({ responderam: 0, participando: 2 }); // a turma, sem o Theo
  forjar("t", { tipo: "resposta", indice: 2, resposta: certa(p), segundos: 1 });
  mari.responder(certa(p));
  lu.responder(certa(p));
  expect(prof.estado().fase).toBe("resultado");
  expect(theo.estado().resultado).toMatchObject({ certo: false, ganhou: 0 });
  expect(mari.estado().resultado!.certo).toBe(true);
  expect(mari.estado().resultado!.ganhou).toBe(1000); // o relógio da turma começou depois do momento
});

test("o Sua vez!: se acertar, a turma só sabe que respondeu; se o tempo da vez acabar, a turma segue", () => {
  const a = comSuaVez(0);
  a.prof.proxima();
  a.theo.responder(certa(a.prof.perguntaDe(2)));
  expect(a.prof.estado().momento).toMatchObject({ apelido: "Theo", como: "acertou" });
  a.passar(MOMENTO_MS);
  a.prof.tique();
  expect(a.mari.estado().pergunta!.vez).toEqual({ tipo: "turma", antes: [{ apelido: "Theo", como: "respondeu" }] });
  expect(JSON.stringify(a.lu.estado().pergunta)).not.toContain("resposta\":{"); // a resposta certa não vai para a turma

  const b = comSuaVez(0.99); // o sorteio cai na Lu
  b.prof.proxima();
  expect(b.lu.estado().pergunta!.vez).toEqual({ tipo: "sua", antes: [] });
  b.passar(60_000);
  b.prof.tique(); // o tempo da vez acabou: passa para a turma, com o tempo inteiro de novo
  expect(b.prof.estado().fase).toBe("pergunta");
  expect(b.mari.estado().pergunta!.vez).toEqual({ tipo: "turma", antes: [{ apelido: "Lu", como: "nao-respondeu" }] });
  expect(b.lu.estado().fase).toBe("enviada");
  b.mari.responder(certa(b.prof.perguntaDe(2)));
  b.theo.responder(certa(b.prof.perguntaDe(2)));
  expect(b.prof.estado().fase).toBe("resultado");
  expect(b.mari.estado().resultado!.ganhou).toBe(1000); // a rapidez conta do começo da vez da turma
});

test("o Sua vez! sem ninguém para sortear volta para a caixa", () => {
  const { prof, entrar } = montar(CONFIG, naOrdem(0, 0.99));
  const mari = entrar("m", "Mari");
  prof.comecar();
  mari.responder(certa(prof.perguntaDe(0)));
  prof.proxima();
  mari.responder(certa(prof.perguntaDe(1)));
  prof.proxima();
  prof.entregar();
  mari.usar(0);
  prof.proxima(); // sem cena: direto para a pergunta 3, e o power-up continua na caixa
  expect(prof.estado().fase).toBe("pergunta");
  expect(mari.estado().poderes.caixas).toEqual(["suavez"]);
  expect(mari.estado().pergunta!.vez).toBeNull();
});

test("dois Sua vez! antes da mesma pergunta: duas pessoas sorteadas, uma depois da outra", () => {
  // roleta 1: Mari ganha o Sua vez! e guarda; roleta 2: Theo ganha outro; os dois usam
  const { prof, entrar, passar } = montar(CONFIG, naOrdem(0, 0.99, 0.5, 0.99, 0.99, 0));
  const mari = entrar("m", "Mari");
  const theo = entrar("t", "Theo");
  const lu = entrar("l", "Lu");
  prof.comecar();
  for (const i of [0, 1, 2, 3]) {
    mari.responder(certa(prof.perguntaDe(i)));
    theo.responder(i === 1 ? errada(prof.perguntaDe(i)) : certa(prof.perguntaDe(i)));
    lu.responder(errada(prof.perguntaDe(i)));
    if (i === 3) break;
    prof.proxima();
    if (prof.estado().fase === "roleta") prof.proxima(); // entrega e segue
  }
  expect(prof.estado().fase).toBe("resultado"); // a pergunta 4 acabou; a roleta 2 ainda não girou
  prof.proxima();
  expect(prof.estado().roleta).toMatchObject({ ganhador: "t", poder: "suavez" });
  prof.entregar();
  mari.usar(0);
  theo.usar(0);
  prof.proxima();
  // a Mari sorteia a Lu; o Theo sorteia entre quem sobrou (não a Lu de novo, nem ele): a Mari
  expect(prof.estado().usaram.map((u) => [u.apelido, u.sorteada?.apelido])).toEqual([
    ["Mari", "Lu"],
    ["Theo", "Mari"],
  ]);
  prof.proxima();
  const p = prof.perguntaDe(4);
  expect(lu.estado().pergunta!.vez).toEqual({ tipo: "sua", antes: [] });
  expect(mari.estado().pergunta!.vez).toEqual({ tipo: "esperando", de: "Lu", antes: [] });
  lu.responder(errada(p));
  passar(MOMENTO_MS);
  prof.tique();
  // a segunda sorteada já vê o erro da primeira
  const erro = { apelido: "Lu", como: "errou", resposta: errada(p) };
  expect(mari.estado().pergunta!.vez).toEqual({ tipo: "sua", antes: [erro] });
  expect(theo.estado().pergunta!.vez).toEqual({ tipo: "esperando", de: "Mari", antes: [erro] });
  mari.responder(certa(p));
  passar(MOMENTO_MS);
  prof.tique();
  expect(theo.estado().pergunta!.vez).toEqual({ tipo: "turma", antes: [erro, { apelido: "Mari", como: "respondeu" }] });
  theo.responder(certa(p));
  expect(prof.estado().fase).toBe("resultado");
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
