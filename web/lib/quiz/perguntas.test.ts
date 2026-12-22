import { corParaEntradas, retropropagar } from "../treino";
import { exato2, fmt, fmtPeso, lerNumero, sigmoide } from "./numeros";
import { CORES, REDE, corDasEntradas, linhaSaida, passar, sortearRede } from "./rede-quiz";
import {
  ASSUNTOS,
  IDS_DOS_MODELOS,
  TEMAS,
  corrigir,
  ehConta,
  erroDaResposta,
  maisGrossa,
  somaDoFim,
  gerarPergunta,
  modelosDoAssunto,
  somaDoArrasto,
  textoDaCerta,
  type Pergunta,
  type Resposta,
} from "./perguntas";
import { sorteador } from "../treino";

const SEMENTES = Array.from({ length: 300 }, (_, i) => i * 7919 + 13);

/** A resposta certa de uma pergunta, do jeito que o aluno mandaria. */
function respostaCerta(p: Pergunta): Resposta {
  const f = p.forma;
  if (f.tipo === "alternativas") return { tipo: "alternativa", indice: f.certa };
  if (f.tipo === "numero" || f.tipo === "arrastar") return { tipo: "numero", valor: f.certa };
  return { tipo: "linha", escolha: f.certa };
}

describe("números", () => {
  test("escreve como nas telas: vírgula e o sinal de menos de verdade", () => {
    expect(fmt(0.75)).toBe("0,75");
    expect(fmt(-1.2)).toBe("−1,20");
    expect(fmt(-0)).toBe("0,00");
    expect(fmt(-0.001)).toBe("0,00");
    expect(fmtPeso(1.5)).toBe("+1,50");
    expect(fmtPeso(-0.5)).toBe("−0,50");
  });

  test("lê o que o aluno digita", () => {
    expect(lerNumero("0,75")).toBe(0.75);
    expect(lerNumero("−1,5")).toBe(-1.5);
    expect(lerNumero("-2")).toBe(-2);
    expect(lerNumero(" 1.25 ")).toBe(1.25);
    expect(lerNumero(",5")).toBe(0.5);
    expect(lerNumero("")).toBeNull();
    expect(lerNumero("abc")).toBeNull();
    expect(lerNumero("1,2,3")).toBeNull();
  });

  test("as cores com nome voltam aos mesmos números na Entrada do lab", () => {
    for (const c of CORES) expect(corParaEntradas(corDasEntradas(c.rgb))).toEqual(c.rgb);
  });
});

describe("a rede do quiz usa a conta do lab", () => {
  test("o forward pass bate com o rodar e o backward com o retropropagar", () => {
    const rede = sortearRede(sorteador(5));
    const p = passar(rede);
    const lab = retropropagar(REDE, rede.pesos, rede.entradas, 1);
    expect(p.saida).toBeCloseTo(lab.saida, 12);
    expect(p.valores.n1).toBe(Math.max(0, p.somas.n1));
  });

  test("entradas e pesos sorteados têm 2 casas e não são sempre redondos", () => {
    const casas = new Set<string>();
    for (const s of SEMENTES) {
      const rede = sortearRede(sorteador(s));
      for (const e of rede.entradas) {
        expect(e).toBeGreaterThanOrEqual(0);
        expect(e).toBeLessThanOrEqual(1);
        expect(exato2(e)).toBe(true);
        casas.add(fmt(e).slice(-1));
      }
      for (const w of Object.values(rede.pesos)) {
        expect(Math.abs(w)).toBeGreaterThanOrEqual(0.1);
        expect(Math.abs(w)).toBeLessThanOrEqual(2);
        expect(exato2(w)).toBe(true);
      }
    }
    expect(casas.size).toBe(10); // aparecem números como 0,36 e 0,61, não só 0,20 e 0,50
  });
});

describe("cada modelo de pergunta", () => {
  test.each(IDS_DOS_MODELOS)("%s: a mesma semente gera a mesma pergunta", (modelo) => {
    expect(gerarPergunta(modelo, 42)).toEqual(gerarPergunta(modelo, 42));
  });

  test.each(IDS_DOS_MODELOS)("%s: os números mudam com a semente (sem decoreba)", (modelo) => {
    // o enunciado pode ser sempre igual (os números ficam no desenho); a pergunta inteira não
    const perguntas = new Set(SEMENTES.slice(0, 60).map((s) => JSON.stringify(gerarPergunta(modelo, s))));
    expect(perguntas.size).toBeGreaterThan(5);
  });

  test.each(IDS_DOS_MODELOS)("%s: a certa vale e as erradas não", (modelo) => {
    for (const s of SEMENTES) {
      const p = gerarPergunta(modelo, s);
      expect(corrigir(p, respostaCerta(p))).toBe(true);
      expect(corrigir(p, null)).toBe(false);
      const f = p.forma;
      if (f.tipo === "alternativas") {
        expect(f.opcoes.length).toBeGreaterThanOrEqual(2);
        expect(new Set(f.opcoes.map((o) => o.texto)).size).toBe(f.opcoes.length); // nenhum botão repetido
        f.opcoes.forEach((o, i) => {
          if (i !== f.certa) {
            expect(corrigir(p, { tipo: "alternativa", indice: i })).toBe(false);
            expect(o.erro).toBeTruthy(); // toda errada diz qual erro ela representa
          }
        });
      } else if (f.tipo === "numero") {
        expect(exato2(f.certa)).toBe(true); // dá exato em 2 casas
        for (const e of f.erros) {
          expect(corrigir(p, { tipo: "numero", valor: e.valor })).toBe(false);
          expect(erroDaResposta(p, { tipo: "numero", valor: e.valor })).toBe(e.erro);
        }
      } else if (f.tipo === "arrastar") {
        // soltar logo além da tolerância já é errado; a certa fica dentro da barra
        expect(f.certa).toBeGreaterThanOrEqual(f.min);
        expect(f.certa).toBeLessThanOrEqual(f.max);
        expect(corrigir(p, { tipo: "numero", valor: f.certa + f.tolerancia + f.passo })).toBe(false);
        expect(corrigir(p, { tipo: "numero", valor: f.certa - f.tolerancia - f.passo })).toBe(false);
        expect(corrigir(p, { tipo: "numero", valor: f.inicio })).toBe(false); // a barra não começa na resposta
      } else {
        const outra = f.certa === "sobe" ? "desce" : "sobe";
        expect(corrigir(p, { tipo: "linha", escolha: outra })).toBe(false);
      }
      expect(p.conta.length).toBeGreaterThan(0);
      expect(textoDaCerta(p)).toBeTruthy();
    }
  });

  test("a resposta digitada aceita até 0,02 de diferença (o aluno arredonda as partes da conta)", () => {
    const p = gerarPergunta("treino-passinho", 3);
    if (p.forma.tipo !== "numero") throw new Error("devia ser número");
    expect(corrigir(p, { tipo: "numero", valor: p.forma.certa + 0.02 })).toBe(true);
    expect(corrigir(p, { tipo: "numero", valor: p.forma.certa + 0.03 })).toBe(false);
  });
});

describe("regras de cada modelo", () => {
  test("a dica do verde: mesmo peso no G e pesos opostos dão soma 0 e resposta 0,50", () => {
    let vistas = 0;
    for (const s of SEMENTES) {
      const p = gerarPergunta("soma-saida", s);
      if (!p.enunciado.includes("mesmo peso")) continue;
      vistas++;
      expect(p.forma.tipo === "numero" && p.forma.certa).toBe(0);
      const d = p.desenho!;
      expect(d.pesos["e#1->n1"]).toBe(d.pesos["e#1->n2"]);
      expect(d.pesos["n1->s"]).toBe(-d.pesos["n2->s"]);
      const saida = passar({ entradas: d.entradas as [number, number, number], cor: d.cor, pesos: d.pesos }).saida;
      expect(saida).toBeCloseTo(0.5, 12);
    }
    expect(vistas).toBeGreaterThan(50);
  });

  test("a linha que vem da Entrada: os três casos aparecem e batem com o retropropagar", () => {
    const certas = new Set<string>();
    for (const s of SEMENTES) {
      const p = gerarPergunta("backward-linha-entrada", s);
      if (p.forma.tipo !== "alternativas") throw new Error("devia ser alternativas");
      const texto = p.forma.opcoes[p.forma.certa].texto;
      certas.add(texto.replace(/[RGB] era/, "_ era").replace(/neurônio \d/, "neurônio _"));
      const d = p.desenho!;
      const linha = d.destaque[0];
      const g = retropropagar(REDE, d.pesos, d.entradas, d.objetivo!).gradientes[linha];
      if (texto.startsWith("Não muda")) expect(g).toBe(0);
      if (texto === "Muda: sobe") expect(g).toBeLessThan(0);
      if (texto === "Muda: desce") expect(g).toBeGreaterThan(0);
    }
    expect(certas).toEqual(new Set(["Não muda: o _ era 0, essa linha não fez nada", "Não muda: o neurônio _ foi apagado pela ReLU", "Muda: sobe", "Muda: desce"]));
  });

  test("a linha até a Saída: sobe, desce e não muda aparecem", () => {
    const certas = new Set(SEMENTES.map((s) => gerarPergunta("backward-linha-saida", s).forma).map((f) => f.tipo === "linha" && f.certa));
    expect(certas).toEqual(new Set(["sobe", "desce", "nao-muda"]));
  });

  test("nenhuma pergunta oferece \"Fico em dúvida\": no quiz, abaixo de 0,50 é azul e acima é laranja", () => {
    for (const modelo of IDS_DOS_MODELOS)
      for (const s of SEMENTES.slice(0, 80)) {
        const f = gerarPergunta(modelo, s).forma;
        if (f.tipo === "alternativas") expect(f.opcoes.map((o) => o.texto)).not.toContain("Fico em dúvida");
      }
    for (const modelo of ["saida-fim-da-rede", "forward-resposta"])
      for (const s of SEMENTES) {
        const p = gerarPergunta(modelo, s);
        const f = p.fimDaRede;
        const saida = f ? sigmoide(somaDoFim(f)) : passar({ ...p.desenho!, entradas: p.desenho!.entradas as [number, number, number] }).saida;
        expect(textoDaCerta(p)).toBe(saida >= 0.5 ? "É laranja!" : "É azul!");
        expect(Math.abs(saida - 0.5)).toBeGreaterThanOrEqual(0.05);
      }
  });

  test("o forward pass inteiro ganha o tempo de conta, mesmo sendo alternativa", () => {
    expect(ehConta(gerarPergunta("forward-resposta", 1))).toBe(true);
    expect(ehConta(gerarPergunta("forward-qual-rede", 1))).toBe(true);
    expect(ehConta(gerarPergunta("saida-qual-numero", 1))).toBe(false);
  });

  test("a sigmoide é teórica: as três versões aparecem e a soma bate com a sigmoide de verdade", () => {
    const enunciados = new Set<string>();
    for (const s of SEMENTES) {
      const p = gerarPergunta("sigmoide-teoria", s);
      enunciados.add(p.enunciado.startsWith("A soma") ? "soma" : p.enunciado);
      const m = p.enunciado.match(/deu (.+)\. O que/);
      if (!m) continue;
      const soma = lerNumero(m[1])!;
      expect(textoDaCerta(p)).toBe(soma === 0 ? "0,50" : soma > 0 ? "Perto de 1" : "Perto de 0");
      if (soma !== 0) expect(Math.abs(1 / (1 + Math.exp(-soma)) - (soma > 0 ? 1 : 0))).toBeLessThan(0.05);
    }
    expect(enunciados).toEqual(new Set(["O que a sigmoide faz com a soma?", "Onde fica a sigmoide na rede do lab?", "soma"]));
  });

  test("nenhuma pergunta mostra o termômetro com a resposta: a bolinha entregava", () => {
    for (const modelo of IDS_DOS_MODELOS)
      for (const s of SEMENTES.slice(0, 40)) {
        const p = gerarPergunta(modelo, s);
        if (p.termometro && p.forma.tipo === "alternativas") throw new Error(`${modelo}: termômetro numa pergunta de alternativas`);
      }
  });

  test("qual número pode ter saído: só um fica entre 0 e 1 e do lado que a Aqua disse", () => {
    for (const s of SEMENTES) {
      const p = gerarPergunta("saida-qual-numero", s);
      if (p.forma.tipo !== "alternativas") throw new Error("devia ser alternativas");
      const laranja = p.fala === "É laranja!";
      const valem = p.forma.opcoes.map((o) => lerNumero(o.texto)!).filter((x) => x > 0 && x < 1 && (laranja ? x > 0.5 : x < 0.5));
      expect(valem).toHaveLength(1);
      expect(textoDaCerta(p)).toBe(fmt(valem[0]));
    }
  });

  test("qual rede dá perto de 0 ou 1: só uma vai para o lado pedido, e as pegadinhas aparecem", () => {
    for (const s of SEMENTES) {
      const p = gerarPergunta("forward-qual-rede", s);
      if (p.forma.tipo !== "alternativas") throw new Error("devia ser alternativas");
      const alvo = p.enunciado.endsWith("1?") ? 1 : 0;
      const somas = p.forma.opcoes.map((o) => (o.desenho?.tipo === "fim-da-rede" ? somaDoFim(o.desenho.rede) : NaN));
      const doLado = somas.filter((x) => (alvo === 1 ? x > 0.2 : x < -0.2));
      expect(doLado).toHaveLength(1);
      expect(Math.abs(somas[p.forma.certa])).toBeGreaterThanOrEqual(1);
      expect(somas).toContain(0); // a que se anula
      const comApagado = p.forma.opcoes.filter((o) => o.desenho?.tipo === "fim-da-rede" && o.desenho.rede.valores.includes(0));
      expect(comApagado).toHaveLength(1); // a pegadinha da ReLU
    }
  });

  test("decisão 40: no fim da rede a cor da linha não entrega a resposta", () => {
    let ganha = 0;
    let perde = 0;
    for (const s of SEMENTES) {
      const f = gerarPergunta("saida-fim-da-rede", s).fimDaRede!;
      expect(Math.sign(f.pesos[0])).not.toBe(Math.sign(f.pesos[1])); // uma verde e uma vermelha
      const g = maisGrossa(f);
      expect(g).not.toBe(-1);
      const apagado = f.valores.indexOf(0);
      if (apagado >= 0) expect(g).toBe(apagado); // a linha grossa é a do neurônio apagado
      else if (Math.sign(f.pesos[g as 0 | 1]) === Math.sign(somaDoFim(f))) ganha++;
      else perde++;
    }
    expect(ganha).toBeGreaterThan(SEMENTES.length / 5);
    expect(perde).toBeGreaterThan(SEMENTES.length / 5);
  });

  test("decisão 40: no forward pass inteiro as duas linhas até a Saída têm cores diferentes", () => {
    for (const s of SEMENTES) {
      const pesos = gerarPergunta("forward-resposta", s).desenho!.pesos;
      expect(Math.sign(pesos[linhaSaida("n1")])).not.toBe(Math.sign(pesos[linhaSaida("n2")]));
    }
  });

  test("decisão 40: qual rede dá perto de 0 ou 1: a que vai para o outro lado tem a linha grossa da cor pedida", () => {
    for (const s of SEMENTES) {
      const p = gerarPergunta("forward-qual-rede", s);
      if (p.forma.tipo !== "alternativas") throw new Error("devia ser alternativas");
      const lado = p.enunciado.endsWith("1?") ? 1 : -1;
      const redes = p.forma.opcoes.map((o) => (o.desenho?.tipo === "fim-da-rede" ? o.desenho.rede : null)!);
      const outro = redes.find((f) => !f.valores.includes(0) && -lado * somaDoFim(f) >= 0.6)!;
      expect(Math.sign(outro.pesos[maisGrossa(outro) as 0 | 1])).toBe(lado);
    }
  });

  test("qual rede errou menos: a certa tem o menor erro e não é nem o menor nem o maior número", () => {
    for (const s of SEMENTES) {
      const p = gerarPergunta("erro-qual-errou-menos", s);
      if (p.forma.tipo !== "alternativas") throw new Error("devia ser alternativas");
      const cs = p.forma.opcoes.map((o) => (o.desenho?.tipo === "erro" ? o.desenho : null)!);
      const erros = cs.map((c) => Math.abs(c.objetivo - c.saida));
      expect(Math.min(...erros)).toBe(erros[p.forma.certa]);
      const saidas = cs.map((c) => c.saida);
      expect([Math.min(...saidas), Math.max(...saidas)]).not.toContain(saidas[p.forma.certa]);
    }
  });

  test("a certa não fica sempre no mesmo botão", () => {
    const lugares = new Set(SEMENTES.map((s) => gerarPergunta("sigmoide-teoria", s).forma).map((f) => f.tipo === "alternativas" && f.certa));
    expect(lugares.size).toBe(4);
  });
});

describe("temas", () => {
  test("o Classificador tem os 10 assuntos; a Busca por significado ainda não tem perguntas", () => {
    expect(TEMAS.classificador).toEqual(ASSUNTOS.map((a) => a.id));
    expect(TEMAS.significado).toHaveLength(0);
  });

  test("todo assunto tem pelo menos um modelo", () => {
    for (const a of ASSUNTOS) expect(modelosDoAssunto(a.id).length).toBeGreaterThan(0);
  });
});

describe("revisão de coerência (2026-12-19)", () => {
  test("qual cor: as erradas são bem diferentes da certa, não dá para confundir só pelo nome", () => {
    const rgb = (nome: string) => CORES.find((c) => c.nome === nome)!.rgb;
    for (const s of SEMENTES) {
      const p = gerarPergunta("entrada-numeros", s);
      if (p.forma.tipo !== "alternativas") throw new Error("devia ser alternativas");
      const certa = rgb(p.forma.opcoes[p.forma.certa].texto);
      expect(p.forma.opcoes).toHaveLength(4);
      p.forma.opcoes.forEach((o, i) => {
        if (i === p.forma.certa) return;
        const distancia = rgb(o.texto).reduce((t, v, k) => t + Math.abs(v - certa[k]), 0);
        expect(distancia).toBeGreaterThanOrEqual(0.8);
      });
    }
  });

  test("soma da Saída: sem o erro da ReLU, porque os neurônios já mostram o que passaram", () => {
    for (const s of SEMENTES) {
      const f = gerarPergunta("soma-saida", s).forma;
      if (f.tipo !== "numero") throw new Error("devia ser número");
      expect(f.erros.map((e) => e.erro).join(" ")).not.toMatch(/ReLU/);
    }
  });
});

describe("perguntas de arrastar (revisão do Miguel e do Benicio, 2026-12-21)", () => {
  test("sigmoide: a cor troca na soma 0, que vira a saída 0,50", () => {
    for (const s of SEMENTES.slice(0, 60)) {
      const f = gerarPergunta("sigmoide-arrastar", s).forma;
      if (f.tipo !== "arrastar") throw new Error("devia ser arrastar");
      expect(f.certa).toBe(0);
      expect(sigmoide(f.certa)).toBe(0.5);
      expect(Math.abs(f.inicio)).toBeGreaterThanOrEqual(3); // a Aqua começa longe do meio
    }
  });

  test("ReLU: o neurônio começa a acender quando o vermelho empata com o verde (soma 0), com peso positivo", () => {
    for (const s of SEMENTES.slice(0, 60)) {
      const f = gerarPergunta("relu-arrastar", s).forma;
      if (f.tipo !== "arrastar" || f.grafico.tipo !== "relu") throw new Error("devia ser a ReLU de arrastar");
      expect(f.certa).toBeGreaterThan(0);
      expect(exato2(f.certa)).toBe(true);
      expect(Math.abs(somaDoArrasto(f.grafico, f.certa))).toBeLessThan(1e-9);
      expect(somaDoArrasto(f.grafico, f.certa + 0.1)).toBeGreaterThan(0); // acima, acende
      expect(somaDoArrasto(f.grafico, f.certa - 0.1)).toBeLessThan(0); // abaixo, passa 0
      expect(Math.round(f.certa / f.passo) * f.passo).toBeCloseTo(f.certa, 9); // a barra para na certa
    }
  });

  test("quem solta em +1,00 com o neurônio aceso não acerta: a pergunta é onde ele começa a acender", () => {
    const p = gerarPergunta("relu-arrastar", 1);
    if (p.forma.tipo !== "arrastar") throw new Error("devia ser arrastar");
    const longe = p.forma.certa + 0.5;
    expect(corrigir(p, { tipo: "numero", valor: longe })).toBe(false);
  });
});

describe("pergunta do treino com a reta do peso (Miguel e Benicio, 2026-12-21)", () => {
  test("a conta é exata, o passo anda pelo menos 0,05 e o peso novo fica longe do 0", () => {
    for (const s of SEMENTES) {
      const p = gerarPergunta("treino-passinho", s);
      if (p.forma.tipo !== "numero" || !p.retaDoPeso) throw new Error("devia ser número com a reta do peso");
      const { antes, depois } = p.retaDoPeso;
      expect(depois).toBe(p.forma.certa);
      expect(Math.abs(depois - antes)).toBeGreaterThanOrEqual(0.05 - 1e-9);
      expect(Math.abs(depois)).toBeGreaterThanOrEqual(0.05);
      expect(Math.abs(depois)).toBeLessThanOrEqual(2);
      const m = p.enunciado.match(/é (\S+), a culpa \(gradiente\) da linha é (\S+) e o peso é (\S+)\. /);
      if (!m) throw new Error(p.enunciado);
      const [taxa, culpa, peso] = m.slice(1).map((t) => lerNumero(t)!);
      expect(peso).toBe(antes);
      expect(Math.abs(peso - taxa * culpa - depois)).toBeLessThan(1e-9); // exata em 2 casas
    }
  });
});
