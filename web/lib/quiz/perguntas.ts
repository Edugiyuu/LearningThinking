// Quiz ao vivo (ADR-0034, seções B e C): cada pergunta é um modelo (template) com partes sorteadas.
// A mesma semente gera sempre a mesma pergunta: o computador do aluno e a aba do professor geram a
// pergunta cada um do seu lado, e os dois concordam. As respostas certas saem da conta do lab.

import { sorteador } from "../treino";
import {
  TOLERANCIA,
  embaralhar,
  escolher,
  fmt,
  fmtCurto,
  fmtPeso,
  r2,
  sigmoide,
  sortear2,
  sortearPeso,
  type Aleatorio,
} from "./numeros";
import {
  CANAIS,
  CORES,
  MEIO,
  corDasEntradas,
  culpas,
  linhaEntrada,
  linhaSaida,
  nomeLinha,
  nomeNeuronio,
  passar,
  sortearEntradas,
  sortearRede,
  type NeuronioId,
  type CorNomeada,
  type RedeQuiz,
} from "./rede-quiz";

/* ---------- Tipos ---------- */

/** Os 10 assuntos, na ordem em que o lab ensina (seção C). */
export const ASSUNTOS = [
  { id: "entrada", nome: "Entrada", longo: "Entrada: cor → R G B" },
  { id: "saida", nome: "Saída", longo: "Saída: azul / laranja" },
  { id: "pesos", nome: "Pesos", longo: "Pesos" },
  { id: "soma", nome: "Soma ponderada", longo: "Soma ponderada" },
  { id: "relu", nome: "ReLU", longo: "ReLU" },
  { id: "sigmoide", nome: "Sigmoide", longo: "Sigmoide" },
  { id: "forward", nome: "Forward pass", longo: "Forward pass" },
  { id: "erro", nome: "Erro", longo: "Erro" },
  { id: "backward", nome: "Backward pass", longo: "Backward pass" },
  { id: "treino", nome: "Treino: a taxa", longo: "Treino: a taxa de aprendizado" },
] as const;
export type Assunto = (typeof ASSUNTOS)[number]["id"];
export const nomeAssunto = (a: Assunto) => ASSUNTOS.find((x) => x.id === a)?.nome ?? a;

/**
 * Os assuntos de cada tema (ADR-0040, decisão 5). O Classificador tem os 10; a Busca por
 * significado ainda não tem perguntas. O antigo "Só forward" vira um Customizado com os 7 primeiros.
 */
export const TEMAS = {
  classificador: ASSUNTOS.map((a) => a.id) as Assunto[],
  significado: [] as Assunto[],
};

export type Direcao = "sobe" | "desce" | "nao-muda";
export const NOME_DIRECAO: Record<Direcao, string> = { sobe: "Subir", desce: "Descer", "nao-muda": "Não mudar" };

/** O fim da rede: o que os dois neurônios do meio passaram (depois da ReLU) e os pesos até a Saída. */
export type FimDaRede = { valores: [number, number]; pesos: [number, number] };

/**
 * Uma alternativa desenhada (ADR-0040, decisão 39; R1, R2 e E1 no Figma): no lugar da frase, o
 * aluno escolhe uma rede pequena ou um cartão com o certo e o que a rede deu.
 */
export type DesenhoDaOpcao = { tipo: "fim-da-rede"; rede: FimDaRede } | { tipo: "erro"; objetivo: 0 | 1; saida: number };

/** Uma alternativa. As erradas dizem qual erro comum elas representam (aparece no projetor). */
export type Opcao = { texto: string; erro?: string; desenho?: DesenhoDaOpcao };

/** Onde o aluno digita o número: dentro de um neurônio (ou num campo solto, quando não tem desenho). */
export type Alvo = { tipo: "neuronio"; id: NeuronioId };

/**
 * O gráfico de uma pergunta de arrastar (A e B na seção REVISÃO do Figma). Na sigmoide o aluno mexe
 * na soma; na ReLU ele mexe no peso do vermelho, e a soma é vermelho × peso + verde × pesoVerde.
 */
export type GraficoArrastar = { tipo: "sigmoide" } | { tipo: "relu"; vermelho: number; verde: number; pesoVerde: number };

export type Forma =
  | { tipo: "alternativas"; opcoes: Opcao[]; certa: number }
  /** O aluno arrasta a barra e a Aqua anda no gráfico; manda o número da barra (uma resposta "numero"). */
  | {
      tipo: "arrastar";
      grafico: GraficoArrastar;
      rotulo: string;
      min: number;
      max: number;
      passo: number;
      inicio: number;
      certa: number;
      /** acerta quem solta a até esta distância da certa (a confirmar pelo autor) */
      tolerancia: number;
    }
  | { tipo: "numero"; alvo: Alvo | null; rotulo: string; certa: number; erros: { valor: number; erro: string }[] }
  | { tipo: "linha"; linha: string; certa: Direcao };

/** O que o desenho da rede mostra. */
export type Desenho = {
  entradas: number[];
  cor: string;
  pesos: Record<string, number>;
  /** o número escrito dentro de cada neurônio (sem texto = vazio) */
  textos: Partial<Record<NeuronioId, string>>;
  /** neurônios que a ReLU apagou (passaram 0): ficam cinza */
  apagados: NeuronioId[];
  /** linhas ou neurônios em destaque */
  destaque: string[];
  /** o certo, quando a pergunta fala dele (1 = laranja, 0 = azul) */
  objetivo?: 0 | 1;
};

export type PassoDaConta = { rotulo: string; conta: string };

export type Pergunta = {
  modelo: string;
  assunto: Assunto;
  enunciado: string;
  amostra?: { cor: string; nome?: string };
  /** o que a Aqua disse, no balão ao lado dela */
  fala?: string;
  /** a barra de 0 (azul) a 1 (laranja) com a resposta marcada, e o certo quando a pergunta fala dele */
  termometro?: { saida: number; objetivo?: 0 | 1 };
  desenho?: Desenho;
  forma: Forma;
  /**
   * A reta do peso do tutorial (pergunta do treino; revisão do Miguel e do Benicio, 2026-12-21):
   * a bolinha "antes" e um "?". Sem a seta: o lado para onde o peso anda é o que a pergunta mede.
   * No resultado, `depois` traz o peso novo e a seta aparece inteira.
   */
  retaDoPeso?: { antes: number; depois: number };
  /** o fim da rede com a Saída escondida e a Aqua com "?" (S2 no Figma) */
  fimDaRede?: FimDaRede;
  /** conta grande escondida atrás de alternativas (o forward pass inteiro): ganha o tempo de conta */
  tempoDeConta?: boolean;
  /** a conta certa explicada, só na tela projetada (decisão 10) */
  conta: PassoDaConta[];
  porque?: string;
};

export type Resposta =
  | { tipo: "alternativa"; indice: number }
  | { tipo: "numero"; valor: number }
  | { tipo: "linha"; escolha: Direcao };

type Gerada = Omit<Pergunta, "modelo" | "assunto">;
type Modelo = { id: string; assunto: Assunto; gerar: (r: Aleatorio) => Gerada };

/* ---------- Ajudantes ---------- */

// Regra (autor): o enunciado não repete o que o desenho, a amostra ou o termômetro já mostram
// (as entradas, os pesos, a resposta da Saída, o certo). Só entra no texto o que não aparece na tela.

const rgbTexto = (e: readonly number[]) => `R ${fmtCurto(e[0])} · G ${fmtCurto(e[1])} · B ${fmtCurto(e[2])}`;
const certoTexto = (objetivo: 0 | 1) => (objetivo === 1 ? "laranja (1)" : "azul (0)");

/** Dois números contam como o mesmo se ficam a até 0,01 (a conta com vírgula erra no último dígito). */
const perto = (a: number, b: number) => Math.abs(a - b) <= TOLERANCIA + 1e-9;

/** Junta a certa com as erradas (sem repetir texto), corta em `n` e sorteia a ordem dos botões. */
function alternativas(r: Aleatorio, certa: Opcao, erradas: Opcao[], n = 4): Extract<Forma, { tipo: "alternativas" }> {
  const vistas = new Set([certa.texto]);
  const unicas = erradas.filter((o) => !vistas.has(o.texto) && vistas.add(o.texto));
  const todas = embaralhar(r, [certa, ...unicas.slice(0, n - 1)]);
  return { tipo: "alternativas", opcoes: todas, certa: todas.indexOf(certa) };
}

function numero(certa: number, alvo: Alvo | null, rotulo: string, erros: { valor: number; erro: string }[]): Forma {
  // a certa guardada tem 2 casas; as erradas que caem perto dela (ou uma da outra) saem
  const c = r2(certa);
  const vistos: number[] = [c];
  const unicos = erros
    .map((e) => ({ ...e, valor: r2(e.valor) }))
    .filter((e) => !vistos.some((v) => perto(v, e.valor)) && vistos.push(e.valor));
  return { tipo: "numero", alvo, rotulo, certa: c, erros: unicos };
}

/** Tenta de novo até a regra do modelo valer. As regras são fáceis, então sempre acha logo. */
function ate<T>(r: Aleatorio, sortear: (r: Aleatorio) => T, regra: (x: T) => boolean): T {
  for (let i = 0; i < 1000; i++) {
    const x = sortear(r);
    if (regra(x)) return x;
  }
  throw new Error("sorteio sem saída: a regra do modelo nunca vale");
}

/** O desenho com as entradas e os pesos, e nada escrito nos neurônios. */
function desenhoBase(rede: RedeQuiz, extra: Partial<Desenho> = {}): Desenho {
  return { entradas: rede.entradas, cor: rede.cor, pesos: rede.pesos, textos: {}, apagados: [], destaque: [], ...extra };
}

/** Os neurônios do meio com o que passaram adiante e os apagados pela ReLU. */
function meioPreenchido(rede: RedeQuiz) {
  const p = passar(rede);
  return {
    p,
    textos: { n1: fmt(p.valores.n1), n2: fmt(p.valores.n2) } as Partial<Record<NeuronioId, string>>,
    apagados: MEIO.filter((n) => p.somas[n] <= 0) as NeuronioId[],
  };
}

/** "R: 0,8 × +1,50 = 1,20" para cada canal, e a soma no fim. */
function contaDoNeuronio(rede: RedeQuiz, n: "n1" | "n2"): PassoDaConta[] {
  const partes = [0, 1, 2].map((c) => rede.entradas[c] * rede.pesos[linhaEntrada(c, n)]);
  return [
    ...[0, 1, 2].map((c) => ({
      rotulo: `${CANAIS[c]} → ${nomeNeuronio(n)}`,
      conta: `${fmt(rede.entradas[c])} × ${fmtPeso(rede.pesos[linhaEntrada(c, n)])} = ${fmt(partes[c])}`,
    })),
    { rotulo: `a soma do ${nomeNeuronio(n)}`, conta: `${partes.map((x) => fmt(x)).join(" + ").replace(/\+ −/g, "− ")} = ${fmt(partes.reduce((a, b) => a + b, 0))}` },
  ];
}

function contaDaSaida(rede: RedeQuiz, valores: Record<NeuronioId, number>): PassoDaConta[] {
  const partes = MEIO.map((n) => r2(valores[n]) * rede.pesos[linhaSaida(n)]);
  return [
    ...MEIO.map((n, i) => ({ rotulo: `${nomeNeuronio(n)} passa`, conta: `${fmt(valores[n])} × ${fmtPeso(rede.pesos[linhaSaida(n)])} = ${fmtPeso(partes[i])}` })),
    { rotulo: "a soma da Saída", conta: `${fmtPeso(partes[0])} ${partes[1] < 0 ? "−" : "+"} ${fmt(Math.abs(partes[1]))} = ${fmt(partes[0] + partes[1])}` },
  ];
}

/**
 * O que a Aqua diz para uma saída. No quiz não tem "Fico em dúvida" (decisão do autor, 2026-12-11):
 * abaixo de 0,50 está mais perto do 0 (azul), acima, mais perto do 1 (laranja). A faixa da dúvida
 * continua só na aba da Aqua do lab (ADR-0028).
 */
function falaDaAqua(saida: number): "É azul!" | "É laranja!" {
  return saida >= 0.5 ? "É laranja!" : "É azul!";
}
const FALAS = ["É azul!", "É laranja!"] as const;
/** As letras dos botões (as mesmas do projetor). */
const LETRAS = "ABCDEF";

/** A soma da Saída no fim da rede, e a conta escrita ("0,90 × −2,00 + 0,20 × +0,50"). */
export const somaDoFim = (f: FimDaRede) => r2(f.valores[0] * f.pesos[0] + f.valores[1] * f.pesos[1]);
const contaDoFim = (f: FimDaRede) => `${fmt(f.valores[0])} × ${fmtPeso(f.pesos[0])} + ${fmt(f.valores[1])} × ${fmtPeso(f.pesos[1])}`;
/** Números fáceis de multiplicar de cabeça: o que passou de 0,2 a 1,0 (de 0,1 em 0,1) e pesos de meio em meio. */
const valorRedondo = (r: Aleatorio) => Math.round((0.2 + r() * 0.8) * 10) / 10;
const pesoRedondo = (r: Aleatorio) => escolher(r, [0.5, 1, 1.5, 2]);
const pesoComSinal = (r: Aleatorio) => pesoRedondo(r) * (r() < 0.5 ? -1 : 1);
/** Qual das duas linhas do fim da rede é a mais grossa (o peso maior, sem o sinal); -1 se são iguais. */
export const maisGrossa = (f: FimDaRede) =>
  Math.abs(f.pesos[0]) === Math.abs(f.pesos[1]) ? -1 : Math.abs(f.pesos[0]) > Math.abs(f.pesos[1]) ? 0 : 1;
/**
 * A linha mais grossa puxa para o lado que ganhou? Revisão de 2026-12-18 (ADR-0040, decisão 40): se a
 * linha grossa sempre ganha, o aluno responde olhando o desenho, sem fazer a conta.
 */
const grossaGanha = (f: FimDaRede) => {
  const g = maisGrossa(f);
  return g !== -1 && Math.sign(f.pesos[g]) === Math.sign(somaDoFim(f));
};

/** Longe do 0,50, para a certa não depender de um centésimo. */
const longeDoMeio = (saida: number) => Math.abs(saida - 0.5) >= 0.05;

/** A soma que o gráfico mostra para um valor da barra. */
export function somaDoArrasto(g: GraficoArrastar, valor: number): number {
  return g.tipo === "sigmoide" ? valor : g.vermelho * valor + g.verde * g.pesoVerde;
}

/**
 * Os números da pergunta de arrastar da ReLU: o vermelho com o peso que o aluno arrasta e o verde com
 * um peso negativo fixo. A certa (o peso em que a soma dá 0) é redonda e positiva, sem pegadinha.
 */
const RELU_ARRASTAR = [
  { vermelho: 0.8, verde: 0.5, pesoVerde: -0.8 }, // certa 0,50 (o exemplo do Figma)
  { vermelho: 0.8, verde: 0.4, pesoVerde: -1 }, // 0,50
  { vermelho: 0.4, verde: 0.6, pesoVerde: -1 }, // 1,50
  { vermelho: 0.5, verde: 0.5, pesoVerde: -1.2 }, // 1,20
  { vermelho: 1, verde: 0.5, pesoVerde: -1.4 }, // 0,70
  { vermelho: 0.6, verde: 0.3, pesoVerde: -2 }, // 1,00
] as const;

/* ---------- Os modelos ---------- */

const MODELOS: Modelo[] = [
  /* 1 · Entrada */
  {
    id: "entrada-cor",
    assunto: "entrada",
    gerar: (r) => {
      const cor = escolher(r, CORES);
      const [R, G, B] = cor.rgb;
      const t = (e: number[]) => rgbTexto(e);
      return {
        enunciado: "Esta cor vira quais números na Entrada?",
        amostra: { cor: corDasEntradas(cor.rgb), nome: cor.nome },
        forma: alternativas(r, { texto: t(cor.rgb) }, [
          { texto: `R ${Math.round(R * 255)} · G ${Math.round(G * 255)} · B ${Math.round(B * 255)}`, erro: "Usaram 0 a 255. No lab, cada canal vai de 0 a 1." },
          { texto: t([B, G, R]), erro: "Trocaram a ordem: a Entrada é R, G, B." },
          { texto: t([1 - R, 1 - G, 1 - B]), erro: "Inverteram: 1 é o canal todo aceso, 0 é apagado." },
          { texto: t([G, R, B]), erro: "Trocaram a ordem: a Entrada é R, G, B." },
          { texto: t(sortearEntradas(r)), erro: "Chute: os números não batem com a cor." },
          { texto: t(sortearEntradas(r)), erro: "Chute: os números não batem com a cor." },
        ]),
        conta: [
          { rotulo: "cada canal", conta: "vai de 0 (apagado) a 1 (todo aceso)" },
          { rotulo: `o ${cor.nome}`, conta: t(cor.rgb) },
        ],
      };
    },
  },
  {
    id: "entrada-numeros",
    assunto: "entrada",
    gerar: (r) => {
      const cor = escolher(r, CORES);
      /* Revisão de 2026-12-19: só entram cores bem diferentes da certa (os três canais somam pelo
         menos 0,8 de diferença). Marrom × vinho ou rosa × lilás mudam 0,2 em dois canais: separar as
         duas era decorar o nome da cor, não ler os números. */
      const distancia = (c: CorNomeada) => c.rgb.reduce((s, v, i) => s + Math.abs(v - cor.rgb[i]), 0);
      const outras = embaralhar(r, CORES.filter((c) => c.nome !== cor.nome && distancia(c) >= 0.8));
      return {
        enunciado: `${rgbTexto(cor.rgb)} é qual cor?`,
        forma: alternativas(r, { texto: `${cor.nome}` }, outras.map((c) => ({ texto: c.nome, erro: `O ${c.nome} é ${rgbTexto(c.rgb)}.` }))),
        conta: [
          { rotulo: "R, G e B", conta: "quanto de vermelho, de verde e de azul a cor tem" },
          { rotulo: rgbTexto(cor.rgb), conta: `o ${cor.nome}` },
        ],
      };
    },
  },

  /* 2 · Saída */
  /* S1 no Figma: a Aqua disse um lado; qual número pode ter saído? Sem termômetro (a bolinha
     entregava a resposta). Cobra os dois lados da Saída e o limite da sigmoide (de 0 a 1). */
  {
    id: "saida-qual-numero",
    assunto: "saida",
    gerar: (r) => {
      const laranja = r() < 0.5;
      const disse = laranja ? "É laranja!" : "É azul!";
      const certa = laranja ? sortear2(r, 0.6, 0.97) : sortear2(r, 0.03, 0.4);
      const outroLado = laranja ? sortear2(r, 0.03, 0.4) : sortear2(r, 0.6, 0.97);
      return {
        enunciado: `A Aqua disse “${disse}”. Qual número pode ter saído?`,
        fala: disse,
        forma: alternativas(r, { texto: fmt(certa) }, [
          { texto: fmt(outroLado), erro: laranja ? "Esse fica abaixo de 0,50, mais perto do 0: é azul." : "Esse fica acima de 0,50, mais perto do 1: é laranja." },
          { texto: fmt(sortear2(r, 1.1, 1.9)), erro: "A sigmoide nunca passa de 1: a Saída fica sempre entre 0 e 1." },
          { texto: fmt(-sortear2(r, 0.1, 0.9)), erro: "A sigmoide nunca fica abaixo de 0: a Saída fica sempre entre 0 e 1." },
        ]),
        conta: [
          { rotulo: "a sigmoide", conta: "a Saída fica sempre entre 0 e 1" },
          { rotulo: "0 = azul, 1 = laranja", conta: "abaixo de 0,50: azul · acima de 0,50: laranja" },
          { rotulo: `“${disse}”`, conta: fmt(certa) },
        ],
      };
    },
  },
  /* S2 no Figma: o fim da rede com a Saída escondida. O aluno faz duas multiplicações de cabeça e
     olha o sinal da soma: negativa fica abaixo de 0,50 (azul), positiva acima (laranja). */
  {
    id: "saida-fim-da-rede",
    assunto: "saida",
    gerar: (r) => {
      /* Decisão 40: o que passa é sempre 0 ou mais, então duas linhas da mesma cor já davam a
         resposta. Agora uma é verde e a outra vermelha, com grossuras diferentes. Sem a ReLU, metade
         das vezes a linha grossa perde (a fina vem de um valor maior); com a ReLU, a linha grossa é a
         do neurônio apagado, que não pesa. */
      const grossaPerde = r() < 0.5;
      const apagado = r() < 0.25 ? Math.floor(r() * 2) : -1; // às vezes a ReLU apagou um deles
      const fim = ate(
        r,
        (rr): FimDaRede => ({
          valores: [0, 1].map((i) => (i === apagado ? 0 : valorRedondo(rr))) as [number, number],
          pesos: [pesoComSinal(rr), pesoComSinal(rr)],
        }),
        (f) => {
          if (Math.abs(somaDoFim(f)) < 0.25 || Math.sign(f.pesos[0]) === Math.sign(f.pesos[1]) || maisGrossa(f) === -1) return false;
          return apagado >= 0 ? maisGrossa(f) === apagado : grossaGanha(f) !== grossaPerde;
        },
      );
      const soma = somaDoFim(fim);
      const saida = sigmoide(soma);
      const certa = falaDaAqua(saida);
      const lado = soma < 0 ? "negativa → abaixo de 0,50 → azul" : "positiva → acima de 0,50 → laranja";
      // a ordem fica fixa, como no Figma: A azul, B laranja
      return {
        enunciado: "O que a Aqua responde?",
        fimDaRede: fim,
        forma: {
          tipo: "alternativas",
          opcoes: FALAS.map((f) => (f === certa ? { texto: f } : { texto: f, erro: `${contaDoFim(fim)} = ${fmt(soma)}: soma ${lado}.` })),
          certa: FALAS.indexOf(certa),
        },
        conta: [
          ...MEIO.map((n, i) => ({ rotulo: `${nomeNeuronio(n)} passa`, conta: `${fmt(fim.valores[i])} × ${fmtPeso(fim.pesos[i])} = ${fmtPeso(r2(fim.valores[i] * fim.pesos[i]))}` })),
          { rotulo: "a soma da Saída", conta: fmt(soma) },
          { rotulo: "a sigmoide", conta: `${fmt(saida)} → ${certa}` },
        ],
        porque: fim.valores.includes(0) ? `A ReLU apagou o ${nomeNeuronio(MEIO[fim.valores.indexOf(0)])} (0,00): a linha dele não pesa na soma.` : undefined,
      };
    },
  },

  /* 3 · Pesos */
  {
    id: "peso-chega",
    assunto: "pesos",
    gerar: (r) => {
      const c = Math.floor(r() * 3);
      const n = escolher(r, MEIO);
      const entradas = sortearEntradas(r);
      entradas[c] = sortear2(r, 0.05, 1);
      const rede: RedeQuiz = { ...sortearRede(r), entradas, cor: corDasEntradas(entradas), nome: undefined };
      const linha = linhaEntrada(c, n);
      const x = entradas[c];
      const w = rede.pesos[linha];
      return {
        enunciado: `Quanto chega no ${nomeNeuronio(n)} pela linha ${CANAIS[c]} → ${nomeNeuronio(n)}?`,
        desenho: desenhoBase(rede, { destaque: [linha] }),
        // o aluno digita dentro do neurônio: é nele que chega o que vem pela linha
        forma: numero(x * w, { tipo: "neuronio", id: n }, `O que chega no ${nomeNeuronio(n)}`, [
          { valor: x + w, erro: "Somaram o valor e o peso: é vezes." },
          { valor: w, erro: "Usaram só o peso, sem multiplicar pelo valor." },
          { valor: -x * w, erro: "Trocaram o sinal do peso." },
        ]),
        conta: [{ rotulo: "valor × peso", conta: `${fmt(x)} × ${fmtPeso(w)} = ${fmt(x * w)}` }],
      };
    },
  },
  {
    id: "peso-empurra",
    assunto: "pesos",
    gerar: (r) => {
      const rede = sortearRede(r);
      const c = Math.floor(r() * 3);
      const n = escolher(r, MEIO);
      if (r() < 0.3) rede.entradas[c] = 0; // às vezes o canal está apagado
      rede.cor = corDasEntradas(rede.entradas);
      rede.nome = undefined;
      const linha = linhaEntrada(c, n);
      const x = rede.entradas[c];
      const w = rede.pesos[linha];
      const opcoes: Opcao[] = [
        { texto: "Sobe" },
        { texto: "Desce" },
        { texto: `Fica igual: o ${CANAIS[c]} é 0` },
      ];
      const certa = x === 0 ? 2 : w > 0 ? 0 : 1;
      const erros = [
        x === 0 ? `O ${CANAIS[c]} é 0: 0 × qualquer peso dá 0.` : "Peso negativo puxa a soma para baixo.",
        x === 0 ? `O ${CANAIS[c]} é 0: 0 × qualquer peso dá 0.` : "Peso positivo empurra a soma para cima.",
        `O ${CANAIS[c]} não é 0: a linha conta na soma.`,
      ];
      const ordem = embaralhar(r, [0, 1, 2]);
      return {
        enunciado: `Por causa da linha ${CANAIS[c]} → ${nomeNeuronio(n)}, a soma do ${nomeNeuronio(n)} sobe, desce ou fica igual?`,
        desenho: desenhoBase(rede, { destaque: [linha] }),
        forma: { tipo: "alternativas", opcoes: ordem.map((i) => (i === certa ? opcoes[i] : { ...opcoes[i], erro: erros[i] })), certa: ordem.indexOf(certa) },
        conta: [
          { rotulo: "valor × peso", conta: `${fmt(x)} × ${fmtPeso(w)} = ${fmt(x * w)}` },
          { rotulo: "então", conta: x === 0 ? "a soma fica igual" : w > 0 ? "a soma sobe" : "a soma desce" },
        ],
      };
    },
  },

  /* 4 · Soma ponderada */
  {
    id: "soma-neuronio",
    assunto: "soma",
    gerar: (r) => {
      const rede = ate(r, sortearRede, (x) => x.entradas.filter((v) => v > 0).length >= 2);
      const n = escolher(r, MEIO);
      const { somas } = passar(rede);
      const soma = somas[n];
      const linhas = [0, 1, 2].map((c) => linhaEntrada(c, n));
      return {
        enunciado: `Qual é a soma do ${nomeNeuronio(n)}?`,
        desenho: desenhoBase(rede, { destaque: linhas }),
        forma: numero(soma, { tipo: "neuronio", id: n }, `Soma do ${nomeNeuronio(n)}`, [
          { valor: rede.entradas.reduce((a, b) => a + b, 0), erro: "Somaram as entradas sem multiplicar pelos pesos." },
          { valor: linhas.reduce((a, l, c) => a + (rede.entradas[c] ? rede.pesos[l] : 0), 0), erro: "Somaram só os pesos, sem multiplicar pelas entradas." },
          ...(soma < 0 ? [{ valor: 0, erro: "Passaram a ReLU antes da hora: a pergunta é a soma, que vem antes dela." }] : []),
        ]),
        conta: contaDoNeuronio(rede, n),
      };
    },
  },
  {
    id: "soma-saida",
    assunto: "soma",
    gerar: (r) => {
      if (r() < 0.4) {
        // a dica do verde (exemplo do autor): os dois neurônios ouvem o G com o mesmo peso e os
        // pesos até a Saída são opostos, então eles se anulam e a resposta dá 0,50 cravado
        const g = sortear2(r, 0.4, 1);
        const rede = sortearRede(r, { nome: "verde", rgb: [0, g, 0] });
        const wG = sortear2(r, 0.3, 2);
        rede.pesos[linhaEntrada(1, "n1")] = wG;
        rede.pesos[linhaEntrada(1, "n2")] = wG;
        const a = sortear2(r, 0.3, 2);
        const positivo = escolher(r, MEIO);
        for (const n of MEIO) rede.pesos[linhaSaida(n)] = n === positivo ? a : -a;
        const { p, textos, apagados } = meioPreenchido(rede);
        const h = r2(p.valores.n1);
        return {
          enunciado: `Os dois neurônios da Camada 1 ouvem o verde (G) com o mesmo peso. Quanto dá a soma da Saída?`,
          desenho: desenhoBase(rede, { textos, apagados, destaque: [linhaEntrada(1, "n1"), linhaEntrada(1, "n2")] }),
          forma: numero(0, { tipo: "neuronio", id: "s" }, "Soma da Saída", [
            { valor: h * a, erro: "Contaram só um dos neurônios." },
            { valor: 2 * h * a, erro: "Esqueceram o sinal do peso negativo." },
            { valor: 0.5, erro: "0,50 é a resposta depois da sigmoide; a soma vem antes." },
          ]),
          conta: [...contaDaSaida(rede, p.valores), { rotulo: "a sigmoide de 0 é", conta: "0,50: bem no meio do azul e do laranja" }],
          porque: "O verde (G) chega igual nos dois neurônios, então eles acendem igual. Até a Saída os pesos são opostos: um empurra para laranja, o outro para azul. Eles se anulam.",
        };
      }
      const rede = ate(r, sortearRede, (x) => {
        const p = passar(x);
        return p.valores.n1 > 0 || p.valores.n2 > 0;
      });
      const { p, textos, apagados } = meioPreenchido(rede);
      // a conta certa usa os números escritos nos neurônios (2 casas), os mesmos que o aluno vê
      const somaS = MEIO.reduce((s, n) => s + r2(p.valores[n]) * rede.pesos[linhaSaida(n)], 0);
      // sem o erro "esqueceram a ReLU" (revisão de 2026-12-19): os neurônios já aparecem com o que
      // passaram, depois da ReLU (o apagado mostra 0,00), então a soma negativa nem está na tela
      return {
        enunciado: "Quanto dá a soma da Saída?",
        desenho: desenhoBase(rede, { textos, apagados, destaque: MEIO.map(linhaSaida) }),
        forma: numero(somaS, { tipo: "neuronio", id: "s" }, "Soma da Saída", [
          { valor: sigmoide(somaS), erro: "Já passaram a sigmoide: a pergunta é a soma, que vem antes." },
          { valor: r2(p.valores.n1) + r2(p.valores.n2), erro: "Somaram sem multiplicar pelos pesos." },
        ]),
        conta: contaDaSaida(rede, p.valores),
      };
    },
  },

  /* 5 · ReLU */
  {
    id: "relu-passa",
    assunto: "relu",
    gerar: (r) => {
      const soma = sortear2(r, 0.1, 2.9) * (r() < 0.6 ? -1 : 1);
      const n = escolher(r, MEIO);
      const certa = Math.max(0, soma);
      return {
        enunciado: `A soma do ${nomeNeuronio(n)} deu ${fmt(soma)}. O que ele passa adiante?`,
        forma: alternativas(r, { texto: fmt(certa) }, [
          soma < 0 ? { texto: fmt(soma), erro: "Esqueceram a ReLU: negativo vira 0." } : { texto: fmt(0), erro: "A ReLU só zera o negativo; o positivo passa igual." },
          { texto: fmt(-soma), erro: soma < 0 ? "A ReLU não troca o sinal: negativo vira 0." : "A ReLU não troca o sinal." },
          { texto: fmt(sigmoide(soma)), erro: "Essa é a sigmoide, que fica na Saída. No meio é a ReLU." },
          { texto: fmt(0.5), erro: "0,50 é a sigmoide de 0, não a ReLU." },
        ]),
        conta: [
          { rotulo: "ReLU", conta: "negativo vira 0; positivo passa igual" },
          { rotulo: `ReLU(${fmt(soma)})`, conta: fmt(certa) },
        ],
      };
    },
  },

  /* 6 · Sigmoide: pergunta teórica (decisão do autor, 2026-12-11). Ninguém calcula eˣ de cabeça,
     então ela pergunta o que a sigmoide faz, onde fica e o que sai nos casos que se sabe de cabeça. */
  {
    id: "sigmoide-teoria",
    assunto: "sigmoide",
    gerar: (r) => {
      const versao = escolher(r, ["faz", "onde", "soma", "soma"] as const);
      const regra = [
        { rotulo: "a sigmoide", conta: "leva qualquer soma para entre 0 e 1" },
        { rotulo: "soma 0", conta: "0,50 · bem positiva: perto de 1 · bem negativa: perto de 0" },
      ];
      if (versao === "faz") {
        return {
          enunciado: "O que a sigmoide faz com a soma?",
          forma: alternativas(r, { texto: "Leva qualquer número para entre 0 e 1" }, [
            { texto: "Troca negativo por 0", erro: "Essa é a ReLU, dos neurônios do meio." },
            { texto: "Arredonda para 0 ou 1", erro: "Ela dá números quebrados, como 0,73: quanto mais perto de 1, mais laranja." },
            { texto: "Multiplica a soma pelo peso", erro: "Valor × peso vem antes, na soma ponderada." },
          ]),
          conta: regra,
        };
      }
      if (versao === "onde") {
        return {
          enunciado: "Onde fica a sigmoide na rede do lab?",
          forma: alternativas(r, { texto: "Na Saída" }, [
            { texto: "Nos neurônios do meio", erro: "No meio é a ReLU." },
            { texto: "Na Entrada", erro: "A Entrada só recebe os números R, G e B." },
            { texto: "Em cada linha", erro: "Na linha só acontece valor × peso." },
          ]),
          conta: [{ rotulo: "a sigmoide fica", conta: "na Saída; no meio é a ReLU" }, regra[0]],
        };
      }
      const lado = escolher(r, [0, 1, -1] as const);
      const soma = lado === 0 ? 0 : lado * sortear2(r, 3, 6);
      const certa = lado === 0 ? "0,50" : lado > 0 ? "Perto de 1" : "Perto de 0";
      const erradas: Opcao[] = [
        { texto: "Perto de 0", erro: "Só soma negativa dá perto de 0." },
        { texto: "0,50", erro: "0,50 é só quando a soma é 0." },
        { texto: "Perto de 1", erro: "Só soma positiva dá perto de 1." },
      ].filter((o) => o.texto !== certa);
      // a ReLU como pegadinha: na soma negativa ela não entra, porque 0,00 confundiria com "perto de 0"
      if (lado > 0) erradas.push({ texto: fmt(soma), erro: "Passar a soma igual é a ReLU. A sigmoide leva para entre 0 e 1." });
      if (lado === 0) erradas.push({ texto: fmt(0), erro: "A sigmoide de 0 não é 0: é 0,50, bem no meio." });
      return {
        enunciado: `A soma da Saída deu ${fmt(soma)}. O que sai da sigmoide?`,
        forma: alternativas(r, { texto: certa }, erradas),
        conta: [...regra, { rotulo: `sigmoide(${fmt(soma)})`, conta: lado === 0 ? "0,50" : `≈ ${fmt(sigmoide(soma))}: ${certa.toLowerCase()}` }],
      };
    },
  },

  /* 6b · Sigmoide de arrastar (A1, A2 e A3 no Figma; revisão do Miguel e do Benicio, 2026-12-21):
     o eixo da saída tem a régua da cor (azul até 0,50, laranja acima), e o aluno leva a Aqua até
     onde a cor troca. A lição: quem decide a cor é o sinal da soma. */
  {
    id: "sigmoide-arrastar",
    assunto: "sigmoide",
    gerar: (r) => {
      const inicio = escolher(r, [-5, -4.5, -4, -3.5, -3, 3, 3.5, 4, 4.5, 5]);
      return {
        enunciado: "Onde a resposta troca de azul para laranja? Arraste a Aqua até lá.",
        forma: { tipo: "arrastar", grafico: { tipo: "sigmoide" }, rotulo: "Mexa na soma", min: -6, max: 6, passo: 0.1, inicio, certa: 0, tolerancia: 0.3 },
        conta: [
          { rotulo: "a sigmoide de 0 é", conta: "0,50: ali a cor troca" },
          { rotulo: "o sinal da soma decide", conta: "soma negativa: azul · soma positiva: laranja" },
        ],
      };
    },
  },

  /* 5b · ReLU de arrastar (B1, B2 e B3 no Figma): o verde com peso negativo fixo e o vermelho com o
     peso que o aluno arrasta. O neurônio começa a acender quando o vermelho empata com o verde. */
  {
    id: "relu-arrastar",
    assunto: "relu",
    gerar: (r) => {
      const g = escolher(r, RELU_ARRASTAR);
      const parteVerde = r2(g.verde * g.pesoVerde);
      const certa = r2(-parteVerde / g.vermelho);
      const inicio = escolher(r, [-1.5, -1, -0.5]);
      return {
        enunciado: "Onde o neurônio começa a acender? Arraste o peso do vermelho até lá.",
        forma: { tipo: "arrastar", grafico: { tipo: "relu", ...g }, rotulo: "Mexa no peso do vermelho", min: -2, max: 2, passo: 0.05, inicio, certa, tolerancia: 0.05 },
        conta: [
          { rotulo: "a soma", conta: `${fmt(g.vermelho)} × peso + ${fmt(g.verde)} × (${fmt(g.pesoVerde)})` },
          { rotulo: "o vermelho empata com o verde", conta: `${fmt(g.vermelho)} × ${fmt(certa)} + ${fmt(g.verde)} × (${fmt(g.pesoVerde)}) = 0` },
          { rotulo: "a ReLU", conta: "soma até 0 passa 0; acima de 0, o neurônio acende" },
        ],
      };
    },
  },

  /* 7 · Forward pass */
  {
    id: "forward-meio",
    assunto: "forward",
    gerar: (r) => {
      const negativo = r() < 0.5;
      const n = escolher(r, MEIO);
      const rede = ate(r, sortearRede, (x) => {
        const s = passar(x).somas[n];
        return x.entradas.some((v) => v > 0) && s !== 0 && s < 0 === negativo;
      });
      const { somas, valores } = passar(rede);
      return {
        enunciado: `O que o ${nomeNeuronio(n)} passa adiante?`,
        desenho: desenhoBase(rede, { destaque: [0, 1, 2].map((c) => linhaEntrada(c, n)) }),
        forma: numero(valores[n], { tipo: "neuronio", id: n }, `O que o ${nomeNeuronio(n)} passa`, [
          ...(somas[n] < 0 ? [{ valor: somas[n], erro: "Esqueceram a ReLU: soma negativa passa 0." }] : []),
          { valor: sigmoide(somas[n]), erro: "Usaram a sigmoide. No meio da rede é a ReLU." },
          { valor: rede.entradas.reduce((a, b) => a + b, 0), erro: "Somaram as entradas sem os pesos." },
        ]),
        conta: [...contaDoNeuronio(rede, n), { rotulo: "depois da ReLU", conta: `${fmt(somas[n])} → ${fmt(valores[n])}` }],
      };
    },
  },
  {
    id: "forward-resposta",
    assunto: "forward",
    gerar: (r) => {
      // longe do 0,50, para a certa não depender de um centésimo
      /* Decisão 40: o que o meio passa é sempre 0 ou mais, então duas linhas da mesma cor até a Saída
         já davam a resposta. Uma é verde e a outra vermelha: só fazendo a conta. */
      const rede = ate(
        r,
        sortearRede,
        (x) =>
          x.entradas.some((v) => v > 0) &&
          longeDoMeio(passar(x).saida) &&
          Math.sign(x.pesos[linhaSaida("n1")]) !== Math.sign(x.pesos[linhaSaida("n2")]),
      );
      // o desenho mostra só a cor e os pesos: o aluno faz a conta inteira
      const { p, apagados } = meioPreenchido(rede);
      const certa = falaDaAqua(p.saida);
      const semRelu = sigmoide(MEIO.reduce((s, n) => s + p.somas[n] * rede.pesos[linhaSaida(n)], 0));
      const erroDe = (f: string) =>
        f === falaDaAqua(semRelu) && f !== certa
          ? "Esqueceram a ReLU: o neurônio com soma negativa passa 0."
          : "Trocaram: soma positiva dá acima de 0,50 (laranja), negativa dá abaixo (azul).";
      return {
        enunciado: "A cor atravessa a rede inteira (forward pass). O que a Aqua responde?",
        desenho: desenhoBase(rede),
        tempoDeConta: true,
        forma: alternativas(r, { texto: certa }, FALAS.filter((f) => f !== certa).map((f) => ({ texto: f, erro: erroDe(f) }))),
        conta: [
          ...MEIO.map((n) => ({ rotulo: `${nomeNeuronio(n)}`, conta: `soma ${fmt(p.somas[n])} → ReLU → ${fmt(p.valores[n])}` })),
          { rotulo: "a soma da Saída", conta: fmt(p.somas.s) },
          { rotulo: "a sigmoide", conta: `${fmt(p.saida)} → ${certa}` },
        ],
        porque: apagados.length ? `A ReLU apagou o ${apagados.map((n) => nomeNeuronio(n)).join(" e o ")}: ele passou 0 e não pesou na resposta.` : undefined,
      };
    },
  },

  /* R1 e R2 no Figma (ideia do autor): qual destas 4 redes dá perto de 0 (ou de 1)? A Saída fica
     escondida. Uma rede vai bem para o lado pedido; a pegadinha da ReLU tem a linha forte saindo de
     um neurônio apagado (0,00); uma se anula (0,50 cravado); e uma vai para o outro lado. */
  {
    id: "forward-qual-rede",
    assunto: "forward",
    gerar: (r) => {
      const alvo = escolher(r, [0, 1] as const);
      const lado = alvo === 1 ? 1 : -1;
      const troca = (rr: Aleatorio, f: FimDaRede): FimDaRede => (rr() < 0.5 ? f : { valores: [f.valores[1], f.valores[0]], pesos: [f.pesos[1], f.pesos[0]] });
      const dois = (rr: Aleatorio): [number, number] => [valorRedondo(rr), valorRedondo(rr)];
      const certa = ate(r, (rr) => troca(rr, { valores: dois(rr), pesos: [lado * pesoRedondo(rr), -lado * pesoRedondo(rr)] }), (f) => lado * somaDoFim(f) >= 1);
      const relu = ate(r, (rr) => troca(rr, { valores: [0, valorRedondo(rr)], pesos: [lado * 2, -lado * pesoRedondo(rr)] }), (f) => -lado * somaDoFim(f) >= 0.3);
      const x = valorRedondo(r);
      const w = pesoRedondo(r);
      const anula = troca(r, { valores: [x, x], pesos: [w, -w] });
      /* Decisão 40: "a linha mais grossa da cor pedida" acertava quase sempre, porque a certa precisa
         de soma 1. Agora a que vai para o outro lado também tem a linha grossa da cor pedida, e perde:
         ela sai de um valor pequeno. Pelo desenho, a certa e essa ficam iguais; só a conta separa. */
      const outro = ate(
        r,
        (rr) => {
          const fina = escolher(rr, [1, 1.5]);
          const grossa = escolher(rr, [1.5, 2].filter((p) => p > fina));
          return troca(rr, { valores: dois(rr), pesos: [-lado * fina, lado * grossa] });
        },
        (f) => -lado * somaDoFim(f) >= 0.6,
      );
      const opcao = (f: FimDaRede, erro?: string): Opcao => ({ texto: contaDoFim(f), erro, desenho: { tipo: "fim-da-rede", rede: f } });
      const forma = alternativas(r, opcao(certa), [
        opcao(relu, `A linha forte sai de um neurônio apagado pela ReLU (0,00): ela não pesa. A soma dá ${fmt(somaDoFim(relu))}: perto de ${1 - alvo}.`),
        opcao(anula, "Os dois se anulam: a soma dá 0 e a resposta fica em 0,50 cravado."),
        opcao(outro, `A soma dá ${fmt(somaDoFim(outro))}: perto de ${1 - alvo}.`),
      ]);
      return {
        enunciado: `Qual rede dá a saída perto de ${alvo}?`,
        tempoDeConta: true,
        forma,
        conta: forma.opcoes.map((o, i) => {
          const f = (o.desenho as Extract<DesenhoDaOpcao, { tipo: "fim-da-rede" }>).rede;
          return { rotulo: LETRAS[i], conta: `${contaDoFim(f)} = ${fmt(somaDoFim(f))} → ${fmt(sigmoide(somaDoFim(f)))}` };
        }),
        porque: "A pegadinha: uma linha forte que sai de um neurônio apagado pela ReLU (0,00) não pesa na soma.",
      };
    },
  },

  /* 8 · Erro */
  /* E1 no Figma: qual rede errou menos? Sem termômetro (a bolinha entregava). A certa não é nem o
     menor nem o maior número: quem escolhe pelo número, e não pela distância até o certo, erra. */
  {
    id: "erro-qual-errou-menos",
    assunto: "erro",
    gerar: (r) => {
      type Cartao = { objetivo: 0 | 1; saida: number };
      const erroDe = (c: Cartao) => r2(Math.abs(c.objetivo - c.saida));
      const cartoes = ate(
        r,
        (rr): Cartao[] => {
          const objetivo = escolher(rr, [0, 1] as const);
          const e0 = sortear2(rr, 0.05, 0.15);
          // a isca: certo do outro lado, com o número "melhor" que o da certa para quem só olha o número
          const isca: Cartao = { objetivo: objetivo === 1 ? 0 : 1, saida: objetivo === 0 ? sortear2(rr, 0.01, e0 - 0.02) : sortear2(rr, 1.02 - e0, 0.99) };
          const outros = [0, 1].map((): Cartao => {
            const o = escolher(rr, [0, 1] as const);
            const e = sortear2(rr, e0 + 0.08, 0.6);
            return { objetivo: o, saida: o === 1 ? r2(1 - e) : e };
          });
          return [{ objetivo, saida: objetivo === 1 ? r2(1 - e0) : e0 }, isca, ...outros];
        },
        (cs) => {
          const saidas = cs.map((c) => c.saida);
          const erros = cs.map(erroDe);
          const outros = erros.slice(1);
          return (
            outros.every((e) => e - erros[0] >= 0.05) &&
            new Set(outros).size === 3 &&
            new Set(saidas).size === 4 &&
            Math.min(...saidas) !== cs[0].saida &&
            Math.max(...saidas) !== cs[0].saida
          );
        },
      );
      const [certa, ...erradas] = cartoes;
      const opcao = (c: Cartao, erro?: string): Opcao => ({ texto: `certo ${certoTexto(c.objetivo)} · deu ${fmt(c.saida)}`, erro, desenho: { tipo: "erro", ...c } });
      const forma = alternativas(
        r,
        opcao(certa),
        erradas.map((c) => opcao(c, `O certo é ${c.objetivo}: de ${fmt(c.saida)} até ${c.objetivo} o erro é ${fmt(erroDe(c))}. A certa erra só ${fmt(erroDe(certa))}.`)),
      );
      return {
        enunciado: "Qual rede errou menos?",
        forma,
        conta: [
          { rotulo: "erro", conta: "a distância entre o que a rede deu e o certo" },
          ...forma.opcoes.map((o, i) => {
            const c = o.desenho as Extract<DesenhoDaOpcao, { tipo: "erro" }>;
            return { rotulo: `${LETRAS[i]} · certo ${c.objetivo}, deu ${fmt(c.saida)}`, conta: `erro ${fmt(erroDe(c))}` };
          }),
        ],
        porque: "Um número pequeno só é bom quando o certo é 0 (azul). Quando o certo é 1, quanto menor o número, maior o erro.",
      };
    },
  },
  {
    id: "erro-quanto",
    assunto: "erro",
    gerar: (r) => {
      const objetivo = escolher(r, [0, 1] as const);
      const saida = sortear2(r, 0.03, 0.97);
      const erro = Math.abs(objetivo - saida);
      return {
        enunciado: "Qual é o erro da rede?",
        termometro: { saida, objetivo },
        forma: numero(erro, null, "O erro", [
          { valor: saida, erro: "Usaram a resposta. O erro é a distância até o certo." },
          { valor: 1 - erro, erro: objetivo === 1 ? "O certo era 1 (laranja)." : "O certo era 0 (azul)." },
          { valor: objetivo - saida, erro: "O erro é a distância: sem sinal." },
        ]),
        conta: [
          { rotulo: "erro", conta: "a distância entre a resposta e o certo" },
          { rotulo: `entre ${fmt(saida)} e ${objetivo}`, conta: fmt(erro) },
        ],
      };
    },
  },

  /* 9 · Backward pass */
  {
    id: "backward-linha-saida",
    assunto: "backward",
    gerar: (r) => {
      const apagado = r() < 0.3; // às vezes o neurônio da linha foi apagado pela ReLU: a linha não muda
      const n = escolher(r, MEIO);
      const objetivo = escolher(r, [0, 1] as const);
      const rede = ate(r, sortearRede, (x) => {
        const p = passar(x);
        return x.entradas.some((v) => v > 0) && Math.abs(p.saida - objetivo) >= 0.2 && p.valores[n] > 0 !== apagado && (p.valores.n1 > 0 || p.valores.n2 > 0);
      });
      const linha = linhaSaida(n);
      const g = culpas(rede, objetivo)[linha] ?? 0;
      const certa: Direcao = g === 0 ? "nao-muda" : g > 0 ? "desce" : "sobe";
      const { p, textos, apagados } = meioPreenchido(rede);
      const devia = objetivo === 1 ? "maior" : "menor";
      return {
        enunciado: `Olhe a Saída e o certo. A linha ${nomeLinha(linha)} deve…`,
        desenho: desenhoBase(rede, { textos: { ...textos, s: fmt(p.saida) }, apagados, destaque: [linha], objetivo }),
        forma: { tipo: "linha", linha, certa },
        conta: [
          { rotulo: "a resposta devia ser", conta: `${devia} (o certo é ${objetivo})` },
          { rotulo: `o ${nomeNeuronio(n)} passou`, conta: fmt(p.valores[n]) },
          {
            rotulo: "então a linha",
            conta: certa === "nao-muda" ? "não muda: ela não fez nada nesta resposta" : `${certa === "sobe" ? "sobe" : "desce"}, para a resposta ficar ${devia}`,
          },
        ],
        porque:
          certa === "nao-muda"
            ? `A ReLU apagou o ${nomeNeuronio(n)} (ele passou 0). Essa linha não fez nada na resposta, então não tem culpa (o gradiente dela é 0).`
            : `O ${nomeNeuronio(n)} passou um número positivo. Peso maior empurra a resposta para cima, peso menor para baixo.`,
      };
    },
  },
  {
    id: "backward-linha-entrada",
    assunto: "backward",
    gerar: (r) => {
      // três casos, para a certa não ser sempre a mesma: o canal era 0, o neurônio foi apagado, ou muda de verdade
      const caso = escolher(r, ["canal-zero", "apagado", "muda", "muda"] as const);
      const n = escolher(r, MEIO);
      const objetivo = escolher(r, [0, 1] as const);
      let c = 0;
      const rede = ate(
        r,
        (rr) => {
          const x = sortearRede(rr);
          c = Math.floor(rr() * 3);
          if (caso === "canal-zero") x.entradas[c] = 0;
          else if (x.entradas[c] === 0) x.entradas[c] = sortear2(rr, 0.2, 1);
          x.cor = corDasEntradas(x.entradas);
          x.nome = CORES.find((k) => k.rgb.every((v, i) => v === x.entradas[i]))?.nome;
          return x;
        },
        (x) => {
          const p = passar(x);
          const aceso = p.somas[n] > 0;
          return Math.abs(p.saida - objetivo) >= 0.2 && (caso === "apagado" ? !aceso : aceso);
        },
      );
      const linha = linhaEntrada(c, n);
      const g = culpas(rede, objetivo)[linha] ?? 0;
      const opcoes: Opcao[] = [
        { texto: `Não muda: o ${CANAIS[c]} era 0, essa linha não fez nada` },
        { texto: `Não muda: o ${nomeNeuronio(n)} foi apagado pela ReLU` },
        { texto: "Muda: sobe" },
        { texto: "Muda: desce" },
      ];
      const certa = caso === "canal-zero" ? 0 : caso === "apagado" ? 1 : g < 0 ? 2 : 3;
      const erros = [
        `O ${CANAIS[c]} não era 0.`,
        `O ${nomeNeuronio(n)} estava aceso: a ReLU não apagou.`,
        certa < 2 ? "A linha não fez nada nesta resposta, então não tem culpa (gradiente 0) e não muda." : "O lado está trocado: a linha anda contra a culpa (o gradiente).",
        certa < 2 ? "A linha não fez nada nesta resposta, então não tem culpa (gradiente 0) e não muda." : "O lado está trocado: a linha anda contra a culpa (o gradiente).",
      ];
      const ordem = embaralhar(r, [0, 1, 2, 3]);
      const { p, textos, apagados } = meioPreenchido(rede);
      return {
        enunciado: `Olhe a Saída e o certo. A linha ${nomeLinha(linha)} muda? Por quê?`,
        desenho: desenhoBase(rede, { textos: { ...textos, s: fmt(p.saida) }, apagados, destaque: [linha], objetivo }),
        forma: { tipo: "alternativas", opcoes: ordem.map((i) => (i === certa ? opcoes[i] : { ...opcoes[i], erro: erros[i] })), certa: ordem.indexOf(certa) },
        conta: [
          { rotulo: `o ${CANAIS[c]}`, conta: fmt(rede.entradas[c]) },
          { rotulo: `o ${nomeNeuronio(n)}`, conta: p.somas[n] > 0 ? `aceso (passou ${fmt(p.valores[n])})` : "apagado pela ReLU (passou 0)" },
          { rotulo: "então", conta: opcoes[certa].texto },
        ],
        porque:
          caso === "canal-zero"
            ? `O ${CANAIS[c]} era 0: 0 × o peso dá 0. A linha não fez nada na resposta, então não tem culpa (gradiente 0).`
            : caso === "apagado"
              ? `O ${nomeNeuronio(n)} foi apagado pela ReLU: nada do que entrou nele chegou na Saída. As linhas dele não têm culpa (gradiente 0).`
              : `A culpa (o gradiente) volta da Saída pelo ${nomeNeuronio(n)}, que estava aceso, até a linha. Ela ${certa === 2 ? "sobe" : "desce"} para a resposta ficar ${objetivo === 1 ? "maior" : "menor"}.`,
      };
    },
  },
  {
    id: "backward-forca",
    assunto: "backward",
    gerar: (r) => {
      const rede = sortearRede(r);
      const n = escolher(r, MEIO);
      const linha = linhaSaida(n);
      const v = rede.pesos[linha];
      const sobe = r() < 0.5;
      const novo = r2(v + (sobe ? 0.1 : -0.1));
      const certa = Math.abs(novo) > Math.abs(v) ? 0 : 1;
      const opcoes: Opcao[] = [{ texto: "+ mais forte" }, { texto: "− mais fraca" }, { texto: "= igual" }];
      const erros = [
        "Força é o tamanho do número, sem o sinal: ele ficou mais perto de 0.",
        "Força é o tamanho do número, sem o sinal: ele ficou mais longe de 0.",
        "O número mudou, então a força mudou.",
      ];
      const ordem = embaralhar(r, [0, 1, 2]);
      return {
        enunciado: `A linha ${nomeLinha(linha)} vai ${sobe ? "SUBIR" : "DESCER"} um pouco, até ${fmtPeso(novo)}. Ela fica mais forte, mais fraca ou igual?`,
        desenho: desenhoBase(rede, { destaque: [linha] }),
        forma: { tipo: "alternativas", opcoes: ordem.map((i) => (i === certa ? opcoes[i] : { ...opcoes[i], erro: erros[i] })), certa: ordem.indexOf(certa) },
        conta: [
          { rotulo: "força", conta: "o tamanho do número, sem o sinal" },
          { rotulo: `${fmt(Math.abs(v))} → ${fmt(Math.abs(novo))}`, conta: certa === 0 ? "+ mais forte" : "− mais fraca" },
        ],
        porque:
          v < 0
            ? `Num peso negativo, ${sobe ? "subir" : "descer"} (${fmtPeso(v)} → ${fmtPeso(novo)}) é ficar ${certa === 0 ? "mais forte" : "mais fraca"}: subir/descer e mais forte/mais fraca não são a mesma coisa.`
            : undefined,
      };
    },
  },

  /* 10 · Treino: o passinho */
  {
    id: "treino-passinho",
    assunto: "treino",
    gerar: (r) => {
      /* Sorteio (Miguel, 2026-12-21): taxa × culpa dá no máximo 2 casas, então a conta é exata; o passo
         tem pelo menos 0,05, para andar de verdade; e o peso novo fica longe do 0 (com −0,44 e −0,89
         dava 0,005: quem fazia certo ficava entre 0,00 e 0,01). */
      const { passinho, culpa, peso, novo } = ate(
        r,
        (rr) => {
          const passinho = escolher(rr, [0.1, 0.5]);
          const tamanho = passinho === 0.5 ? escolher(rr, Array.from({ length: 46 }, (_, i) => r2((i + 5) * 0.02))) : escolher(rr, [0.5, 0.6, 0.7, 0.8, 0.9, 1]);
          const culpa = tamanho * (rr() < 0.5 ? -1 : 1);
          const peso = sortearPeso(rr);
          return { passinho, culpa, peso, novo: r2(peso - passinho * culpa) };
        },
        (x) => Math.abs(x.novo) >= 0.05 && Math.abs(x.novo) <= 2,
      );
      return {
        retaDoPeso: { antes: peso, depois: novo },
        enunciado: `A taxa de aprendizado é ${fmtCurto(passinho)}, a culpa (gradiente) da linha é ${fmt(culpa)} e o peso é ${fmtPeso(peso)}. Qual é o peso novo?`,
        forma: numero(novo, null, "O peso novo", [
          { valor: peso + passinho * culpa, erro: "Somaram: o peso anda contra a culpa (peso − taxa × culpa)." },
          { valor: peso - culpa, erro: "Esqueceram a taxa de aprendizado: a culpa é multiplicada por ela." },
          { valor: passinho * culpa, erro: "Esse é só o tamanho do passo, não o peso novo." },
        ]),
        conta: [
          { rotulo: "peso novo", conta: "peso − taxa de aprendizado × culpa (gradiente)" },
          { rotulo: "a conta", conta: `${fmtPeso(peso)} − ${fmtCurto(passinho)} × ${fmt(culpa)} = ${fmtPeso(r2(novo))}` },
        ],
      };
    },
  },
];

/* ---------- Gerar e corrigir ---------- */

export const IDS_DOS_MODELOS = MODELOS.map((m) => m.id);
export const modelosDoAssunto = (a: Assunto) => MODELOS.filter((m) => m.assunto === a).map((m) => m.id);

/** A pergunta de um modelo com uma semente. A mesma semente dá sempre a mesma pergunta. */
export function gerarPergunta(modelo: string, semente: number): Pergunta {
  const m = MODELOS.find((x) => x.id === modelo);
  if (!m) throw new Error(`modelo desconhecido: ${modelo}`);
  return { modelo: m.id, assunto: m.assunto, ...m.gerar(sorteador(semente)) };
}

export function corrigir(p: Pergunta, resposta: Resposta | null): boolean {
  if (!resposta) return false;
  const f = p.forma;
  if (f.tipo === "alternativas") return resposta.tipo === "alternativa" && resposta.indice === f.certa;
  if (f.tipo === "numero") return resposta.tipo === "numero" && perto(resposta.valor, f.certa);
  if (f.tipo === "arrastar") return resposta.tipo === "numero" && Math.abs(resposta.valor - f.certa) <= f.tolerancia + 1e-9;
  return resposta.tipo === "linha" && resposta.escolha === f.certa;
}

/** A resposta do aluno escrita, para os cards e o "Você respondeu". */
export function textoDaResposta(p: Pergunta, resposta: Resposta | null): string {
  if (!resposta) return "sem resposta";
  if (resposta.tipo === "alternativa" && p.forma.tipo === "alternativas") {
    const o = p.forma.opcoes[resposta.indice];
    if (!o) return "?";
    return o.desenho ? `${LETRAS[resposta.indice]} (${o.texto})` : o.texto;
  }
  if (resposta.tipo === "numero") return fmt(resposta.valor);
  if (resposta.tipo === "linha") return NOME_DIRECAO[resposta.escolha];
  return "?";
}

export function textoDaCerta(p: Pergunta): string {
  const f = p.forma;
  if (f.tipo === "alternativas") return f.opcoes[f.certa].desenho ? `${LETRAS[f.certa]} (${f.opcoes[f.certa].texto})` : f.opcoes[f.certa].texto;
  if (f.tipo === "numero" || f.tipo === "arrastar") return fmt(f.certa);
  return NOME_DIRECAO[f.certa];
}

/** Uma chave para agrupar respostas iguais no resultado ("o que a turma respondeu"). */
export function chaveDaResposta(p: Pergunta, resposta: Resposta | null): string {
  return textoDaResposta(p, resposta);
}

/** O erro comum que uma resposta errada representa, se a gente conhece. */
export function erroDaResposta(p: Pergunta, resposta: Resposta | null): string | undefined {
  if (!resposta) return undefined;
  const f = p.forma;
  if (f.tipo === "alternativas" && resposta.tipo === "alternativa") return f.opcoes[resposta.indice]?.erro;
  if (f.tipo === "numero" && resposta.tipo === "numero") return f.erros.find((e) => perto(e.valor, resposta.valor))?.erro;
  return undefined;
}

/** Contas levam mais tempo (60 s) que alternativas e cliques na linha (20 s). O forward pass inteiro também. */
export const ehConta = (p: Pergunta) => p.forma.tipo === "numero" || p.tempoDeConta === true;
