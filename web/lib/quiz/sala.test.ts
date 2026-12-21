// A sala inteira, sem rede: o professor e alguns alunos ligados por conexões de mentira.

import { SalaDoAluno } from "./aluno";
import { textoDaCerta, type Pergunta, type Resposta } from "./perguntas";
import { SalaDoProfessor, type Conexao } from "./professor";
import { montarPlano, tempoDoModelo, type Config } from "./quiz";
import { lerMsgAluno, type MsgProfessor } from "./sala";

const CONFIG: Config = {
  tema: "customizado",
  assuntos: ["soma", "relu", "erro"],
  quantidade: 3,
  tempoAlternativas: 20,
  tempoContas: 60,
  powerUps: { ligados: false, aCada: 3 },
};

/** `contagemMs` 0: a pergunta abre na hora (só o teste da contagem usa os 3 s de verdade). */
function montar(config: Config = CONFIG, contagemMs = 0) {
  let agora = 1_000_000;
  const relogio = () => agora;
  const prof = new SalaDoProfessor("K7M2QX", config, montarPlano(config.assuntos, config.quantidade, 3), 12345, relogio, contagemMs);
  const alunos = new Map<string, SalaDoAluno>();
  const caixas = new Map<string, MsgProfessor[]>();

  /** Liga um aluno: a conexão leva as mensagens dos dois lados (passando pela conferência do formato). */
  function entrar(id: string, apelido: string, conexaoId = `c-${id}`) {
    const caixa: MsgProfessor[] = [];
    caixas.set(id, caixa);
    const aluno = new SalaDoAluno(id, apelido, (m) => prof.recebeu(conexaoId, lerMsgAluno(JSON.parse(JSON.stringify(m)))!), relogio);
    const conexao: Conexao = {
      id: conexaoId,
      enviar: (m) => {
        caixa.push(m);
        aluno.recebeu(JSON.parse(JSON.stringify(m)));
      },
    };
    prof.conectou(conexao);
    aluno.conectou();
    alunos.set(id, aluno);
    return aluno;
  }
  return { prof, entrar, alunos, caixas, passar: (ms: number) => (agora += ms) };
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

test("os alunos entram e veem quem está na sala", () => {
  const { prof, entrar } = montar();
  const mari = entrar("m", "Mari");
  entrar("l", "Lu");
  expect(prof.estado().alunos.map((a) => a.apelido)).toEqual(["Mari", "Lu"]);
  expect(mari.estado().fase).toBe("espera");
  expect(mari.estado().turma).toEqual(["Mari", "Lu"]);
});

test("apelido repetido é recusado", () => {
  const { entrar } = montar();
  entrar("m", "Mari");
  const outra = entrar("x", "  mari ");
  expect(outra.estado().fase).toBe("recusado");
  expect(outra.estado().motivo).toMatch(/apelido/);
});

test("uma pergunta inteira: responde, corrige, soma os pontos e mostra quem se mexeu", () => {
  const { prof, entrar } = montar();
  const mari = entrar("m", "Mari");
  const lu = entrar("l", "Lu");
  const theo = entrar("t", "Theo");
  prof.comecar();
  expect(mari.estado().fase).toBe("pergunta");
  const p = mari.estado().pergunta!.pergunta;
  expect(lu.estado().pergunta!.pergunta).toEqual(p); // a turma toda responde a mesma pergunta

  mari.responder(certa(p));
  expect(mari.estado().fase).toBe("enviada");
  expect(prof.estado().responderam).toBe(1);
  lu.responder(errada(p));
  theo.responder(certa(p)); // o último a responder encerra a pergunta

  const e = prof.estado();
  expect(e.fase).toBe("resultado");
  expect(e.resultado!.acertaram).toBe(2);
  expect(e.resultado!.grupos[0]).toMatchObject({ texto: textoDaCerta(p), quantos: 2, certa: true });
  expect(e.resultado!.placar.map((x) => [x.apelido, x.pontos, x.posicao, x.ganhou])).toEqual([
    ["Mari", 1000, 1, 1000],
    ["Theo", 1000, 1, 1000],
    ["Lu", 0, 3, 0],
  ]);
  expect(e.resultado!.mexeu.map((m) => [m.apelido, m.antes, m.depois])).toEqual([["Lu", 1, 3]]);
  // responderam no primeiro instante (o relógio de mentira não andou): 1000 cada
  expect(mari.estado().resultado).toMatchObject({ certo: true, ganhou: 1000, pontos: 1000, posicao: 1, empatados: 1, segundos: 0 });
  expect(lu.estado().resultado).toMatchObject({ certo: false, ganhou: 0, posicao: 3 });
});

test("não dá para responder duas vezes nem depois do tempo", () => {
  const { prof, entrar, passar } = montar();
  const mari = entrar("m", "Mari");
  entrar("l", "Lu");
  prof.comecar();
  const p = mari.estado().pergunta!.pergunta;
  mari.responder(errada(p));
  prof.recebeu("c-m", { tipo: "resposta", indice: 0, resposta: certa(p), segundos: 3 });
  expect(prof.estado().alunos.find((a) => a.id === "m")!.respostas[0]!.certo).toBe(false);

  passar(120_000); // o tempo acabou
  prof.recebeu("c-l", { tipo: "resposta", indice: 0, resposta: certa(p), segundos: 3 });
  expect(prof.estado().responderam).toBe(1);
  prof.tique();
  expect(prof.estado().fase).toBe("resultado");
});

test("+15 s e Encerrar agora", () => {
  const { prof, entrar, passar } = montar();
  const mari = entrar("m", "Mari");
  entrar("l", "Lu");
  prof.comecar();
  const prazo = prof.estado().prazo!;
  prof.maisTempo();
  expect(prof.estado().prazo).toBe(prazo + 15_000);
  expect(mari.estado().pergunta!.prazo).toBe(prazo + 15_000);
  passar(1000);
  prof.encerrar();
  expect(prof.estado().fase).toBe("resultado");
  expect(prof.estado().resultado!.grupos.find((g) => g.texto === "sem resposta")!.quantos).toBe(2);
});

test("quem cai volta com o mesmo apelido e os mesmos pontos, e recebe a pergunta de novo", () => {
  const { prof, entrar } = montar();
  entrar("m", "Mari");
  entrar("l", "Lu");
  prof.comecar();
  prof.saiu("c-m");
  expect(prof.estado().alunos.find((a) => a.id === "m")!.conectado).toBe(false);
  const volta = entrar("m", "Mari", "c-m2"); // a página recarregou: mesmo id, conexão nova
  expect(prof.estado().alunos).toHaveLength(2);
  expect(volta.estado().fase).toBe("pergunta");
  expect(volta.estado().pergunta!.indice).toBe(0);
});

test("quem chega atrasado entra na próxima pergunta com zero nas que perdeu", () => {
  const { prof, entrar } = montar();
  const mari = entrar("m", "Mari");
  prof.comecar();
  const gabi = entrar("g", "Gabi");
  expect(gabi.estado().fase).toBe("espera");
  expect(gabi.estado().noMeio).toBe(true);
  mari.responder(certa(mari.estado().pergunta!.pergunta)); // Gabi não conta: a pergunta encerra
  expect(prof.estado().fase).toBe("resultado");
  prof.proxima();
  expect(gabi.estado().fase).toBe("pergunta");
  expect(gabi.estado().pergunta!.indice).toBe(1);
});

test("o pódio: cada um com os pontos de antes e de depois, e se acertou, errou ou não respondeu", () => {
  const { prof, entrar } = montar();
  const mari = entrar("m", "Mari");
  const lu = entrar("l", "Lu");
  entrar("g", "Gabi");
  prof.comecar();
  mari.responder(certa(mari.estado().pergunta!.pergunta));
  lu.responder(errada(lu.estado().pergunta!.pergunta));
  prof.encerrar(); // Gabi não respondeu
  const podio = prof.estado().resultado!.podio;
  expect(podio.map((x) => [x.apelido, x.antes, x.pontos, x.como])).toEqual([
    ["Mari", 0, 1000, "acertou"],
    ["Lu", 0, 0, "errou"],
    ["Gabi", 0, 0, "sem-resposta"],
  ]);
});

test("no fim, cada um recebe a posição, os acertos e com quem empatou", () => {
  const { prof, entrar } = montar();
  const mari = entrar("m", "Mari");
  const lu = entrar("l", "Lu");
  prof.comecar();
  for (let i = 0; i < 3; i++) {
    mari.responder(certa(mari.estado().pergunta!.pergunta));
    lu.responder(certa(lu.estado().pergunta!.pergunta));
    prof.proxima();
  }
  expect(prof.estado().fase).toBe("fim");
  expect(mari.estado().fim).toEqual({ pontos: 3000, acertos: 3, perguntas: 3, posicao: 1, empatadosCom: ["Lu"], faltaram: null });
});

test("pontos pela rapidez: quem mede o tempo é o professor, não o aluno (ADR-0040)", () => {
  const { prof, entrar, passar } = montar();
  const mari = entrar("m", "Mari");
  const lu = entrar("l", "Lu");
  const theo = entrar("t", "Theo");
  prof.comecar();
  const p = mari.estado().pergunta!.pergunta;
  const tempo = mari.estado().pergunta!.tempo;
  passar((tempo / 2) * 1000); // metade do tempo: 750
  // a Mari tenta mandar "0 s", mas conta o relógio do professor
  prof.recebeu("c-m", { tipo: "resposta", indice: 0, resposta: certa(p), segundos: 0 });
  passar((tempo / 2) * 1000); // no último segundo: 500
  lu.responder(certa(p));
  theo.responder(errada(p));
  const fila = prof.estado().resultado!.fila;
  expect(fila.map((x) => [x.apelido, x.ganhou, x.pontos, x.como])).toEqual([
    ["Mari", 750, 750, "acertou"],
    ["Lu", 500, 500, "acertou"],
    ["Theo", 0, 0, "errou"],
  ]);
  expect(mari.estado().resultado).toMatchObject({ ganhou: 750, segundos: tempo / 2 });
  // na 1ª pergunta ninguém tinha pontos: ninguém "subiu" nem "desceu"
  expect(fila.every((x) => x.antes === null)).toBe(true);
});

test("o placar da pergunta mostra a posição de antes e de depois", () => {
  const { prof, entrar, passar } = montar();
  const mari = entrar("m", "Mari");
  const lu = entrar("l", "Lu");
  prof.comecar();
  mari.responder(certa(mari.estado().pergunta!.pergunta));
  lu.responder(errada(lu.estado().pergunta!.pergunta));
  prof.proxima();
  passar(2000);
  lu.responder(certa(lu.estado().pergunta!.pergunta));
  mari.responder(errada(mari.estado().pergunta!.pergunta));
  const fila = prof.estado().resultado!.fila;
  // a Mari tinha 1000 e a Lu ganhou quase 1000: a Mari continua na frente, as duas ficam onde estavam
  expect(fila.map((x) => [x.apelido, x.antes, x.posicao])).toEqual([
    ["Mari", 1, 1],
    ["Lu", 2, 2],
  ]);
  expect(fila[1].ganhou).toBeLessThan(1000);
  expect(fila[1].ganhou).toBeGreaterThanOrEqual(500);
});

test("no fim, quem não ficou em 1º sabe quantos pontos faltaram", () => {
  const { prof, entrar, passar } = montar();
  const mari = entrar("m", "Mari");
  const lu = entrar("l", "Lu");
  prof.comecar();
  for (let i = 0; i < 3; i++) {
    mari.responder(certa(mari.estado().pergunta!.pergunta));
    passar(4000);
    lu.responder(certa(lu.estado().pergunta!.pergunta));
    prof.proxima();
  }
  const fim = lu.estado().fim!;
  expect(fim.posicao).toBe(2);
  expect(fim.faltaram).toBe(mari.estado().fim!.pontos - fim.pontos);
  expect(mari.estado().fim!.faltaram).toBeNull();
});

test("mensagens com formato errado são ignoradas", () => {
  expect(lerMsgAluno({ tipo: "entrar", id: "x" })).toBeNull();
  expect(lerMsgAluno({ tipo: "entrar", id: "x", apelido: "   " })).toBeNull();
  expect(lerMsgAluno({ tipo: "resposta", indice: 0, segundos: 1, resposta: { tipo: "linha", escolha: "pula" } })).toBeNull();
  expect(lerMsgAluno({ tipo: "entrar", id: "x", apelido: "Um apelido bem comprido demais" })).toEqual({ tipo: "entrar", id: "x", apelido: "Um apelido bem c" });
  expect(lerMsgAluno("oi")).toBeNull();
});

test("o professor tira um aluno da sala de espera, e aquele apelido não volta (ADR-0035, C7)", () => {
  const { prof, entrar } = montar();
  const bobo = entrar("b", "Apelido Feio");
  entrar("l", "Lu");
  prof.tirar("b");
  expect(bobo.estado().fase).toBe("recusado");
  expect(prof.estado().alunos.map((a) => a.apelido)).toEqual(["Lu"]);
  // o mesmo apelido não entra de novo, nem com outro aparelho
  const deNovo = entrar("b2", "apelido feio");
  expect(deNovo.estado().fase).toBe("recusado");
  // com outro apelido, entra
  const outro = entrar("b3", "Bruno");
  expect(outro.estado().fase).not.toBe("recusado");
});

test("a contagem 3, 2, 1 vem antes de cada pergunta, só no projetor", () => {
  const { prof, entrar, caixas, passar } = montar(CONFIG, 3500);
  entrar("m", "Mari");
  prof.comecar();
  expect(prof.estado().fase).toBe("contagem");
  expect(prof.estado().indice).toBe(0);
  expect(caixas.get("m")!.some((m) => m.tipo === "pergunta")).toBe(false); // o aluno ainda não recebeu
  // quem entra durante a contagem da 1ª ainda está "na espera"
  entrar("l", "Lu");
  expect(caixas.get("l")!.find((m) => m.tipo === "bem-vindo")).toMatchObject({ fase: "espera" });
  passar(3499);
  prof.tique();
  expect(prof.estado().fase).toBe("contagem");
  passar(1);
  prof.tique();
  expect(prof.estado().fase).toBe("pergunta");
  expect(caixas.get("m")!.filter((m) => m.tipo === "pergunta")).toHaveLength(1);
  expect(caixas.get("l")!.filter((m) => m.tipo === "pergunta")).toHaveLength(1);
  // o tempo da pergunta começa a contar depois da contagem
  const e = prof.estado();
  expect(e.prazo).toBe(1_003_500 + tempoDoModelo(e.plano[0].modelo, CONFIG) * 1000);
  prof.encerrar();
  prof.proxima();
  expect(prof.estado().fase).toBe("contagem");
  expect(prof.estado().indice).toBe(1);
});
