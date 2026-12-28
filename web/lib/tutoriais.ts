// Os tutoriais (ADR-0044): um conceito por tutorial, em três grupos, e um teste de uma pergunta no
// fim. Aqui ficam a lista e os testes; os passos e os desenhos ficam em components/tutoriais/cenas/.

export type Opcao = {
  texto: string;
  /** Amostra ao lado do texto, quando a opção é uma cor. */
  cor?: string;
  certa?: boolean;
  /** O que a Aqua diz quando o aluno escolhe esta opção, e a conta embaixo. */
  retorno: string;
  conta?: string;
};

export type Teste = {
  pergunta: string;
  opcoes: Opcao[];
  /** Só aparece depois de acertar, para não entregar a resposta. */
  noLab: string;
};

export type Tutorial = {
  slug: string;
  numero: string;
  titulo: string;
  minutos: number;
  /** O extra não tem teste nem conta no progresso. */
  teste?: Teste;
};

export type Grupo = { nome: string; resumo: string; tutoriais: Tutorial[] };

export const grupos: Grupo[] = [
  {
    nome: "Um neurônio",
    resumo: "Uma cor entra, uma conta sai.",
    tutoriais: [
      {
        slug: "neuronio",
        numero: "01",
        titulo: "O neurônio",
        minutos: 3,
        teste: {
          pergunta: "Chegaram três sinais. O que o neurônio faz antes de passar adiante?",
          opcoes: [
            { texto: "Passa os três, um por um", retorno: "Quase. Dele sai um sinal só." },
            { texto: "Junta os três num só", certa: true, retorno: "Isso! Ele junta tudo e depois passa um sinal." },
            { texto: "Escolhe só o primeiro", retorno: "Quase. Ele usa todos os sinais que chegam." },
          ],
          noLab: "Abra a montagem básica e clique em Rodar. Cada círculo dentro de uma Camada é um neurônio artificial.",
        },
      },
      {
        slug: "entrada",
        numero: "02",
        titulo: "A entrada",
        minutos: 3,
        teste: {
          pergunta: "Que cor é (0,00; 0,50; 1,00)?",
          opcoes: [
            { texto: "laranja", cor: "#FF8000", retorno: "Quase. O laranja tem muito vermelho:", conta: "vermelho = 0,00" },
            { texto: "azul", cor: "#0080FF", certa: true, retorno: "Isso! A luz azul está no máximo.", conta: "azul = 1,00" },
            { texto: "verde", cor: "#00E060", retorno: "Quase. A luz verde está só na metade:", conta: "verde = 0,50" },
          ],
          noLab: "Abra a montagem básica, troque a cor no bloco Entrada e clique em Rodar. Os três números dela atravessam a rede.",
        },
      },
      {
        slug: "peso",
        numero: "03",
        titulo: "O peso",
        minutos: 3,
        teste: {
          pergunta: "Entrou um azul. Qual linha mais mexe na conta?",
          opcoes: [
            { texto: "A que sai do vermelho", retorno: "Quase. Não entrou vermelho:", conta: "0,00 × 2,00 = 0,00" },
            { texto: "A que sai do verde", retorno: "Quase. O verde mexe só um pouco:", conta: "0,50 × 0,50 = 0,25" },
            { texto: "A que sai do azul", certa: true, retorno: "Isso! Ela puxa a conta para baixo.", conta: "1,00 × −2,00 = −2,00" },
          ],
          noLab: "Na montagem básica, dê dois cliques num peso, troque o sinal dele e clique em Rodar. Veja a resposta mudar.",
        },
      },
      {
        slug: "soma-ponderada",
        numero: "04",
        titulo: "A soma ponderada",
        minutos: 3,
        teste: {
          pergunta: "Quanto dá a soma do roxo?",
          opcoes: [
            { texto: "3,00", retorno: "Quase. Olhe o sinal do azul:", conta: "1,00 × −2,00 = −2,00" },
            { texto: "−1,00", certa: true, retorno: "Isso! O azul puxou para trás.", conta: "1,00 + 0,00 − 2,00 = −1,00" },
            { texto: "1,00", retorno: "Quase. Falta o azul, que puxa:", conta: "1,00 × −2,00 = −2,00" },
          ],
          noLab: "Abra a montagem básica, ponha o roxo (código #8000FF) na Entrada e clique em Rodar. O neurônio de cima dá −1,00.",
        },
      },
      {
        slug: "relu",
        numero: "05",
        titulo: "A ReLU",
        minutos: 3,
        teste: {
          pergunta: "Roxo deu −1,00 e amarelo deu 2,50. O que passa em cada um?",
          opcoes: [
            { texto: "−1,00 e 2,50", retorno: "Quase. Negativo não passa pela ReLU." },
            { texto: "0 e 2,50", certa: true, retorno: "Isso! Negativo vira 0, positivo passa igual." },
            { texto: "1,00 e 2,50", retorno: "Quase. A ReLU não troca o sinal." },
          ],
          noLab: "Abra a montagem básica, ponha o azul (código #0080FF) na Entrada e clique em Rodar. O neurônio de cima soma −1,75 e passa 0.",
        },
      },
    ],
  },
  {
    nome: "A rede",
    resumo: "Vários neurônios dão uma resposta.",
    tutoriais: [
      {
        slug: "camada",
        numero: "06",
        titulo: "A camada",
        minutos: 3,
        teste: {
          pergunta: "3 entradas e 3 neurônios na camada. Quantas linhas?",
          opcoes: [
            { texto: "3", retorno: "Quase. Cada entrada vai para todos os neurônios." },
            { texto: "6", retorno: "Quase. Agora são 3 neurônios, não 2." },
            { texto: "9", certa: true, retorno: "Isso! Todos com todos.", conta: "3 × 3 = 9" },
          ],
          noLab: "Crie um projeto Vazio e ligue Entrada, Camada e Saída com dois fios. As linhas aparecem sozinhas.",
        },
      },
      {
        slug: "sigmoide",
        numero: "07",
        titulo: "A sigmoide",
        minutos: 3,
        teste: {
          pergunta: "A soma do roxo no último neurônio deu −1,50. O que sai?",
          opcoes: [
            { texto: "−1,50 · azul", retorno: "Quase. A resposta fica sempre entre 0 e 1." },
            { texto: "0,18 · azul", certa: true, retorno: "Isso! Soma negativa fica abaixo de 0,50.", conta: "1 ÷ (1 + 4,48) = 0,18" },
            { texto: "0,82 · laranja", retorno: "Quase. Soma negativa cai do lado azul." },
          ],
          noLab: "Abra a montagem básica, ponha o azul (código #0080FF) na Entrada e clique em Rodar. No último neurônio, −2,63 vira 0,07.",
        },
      },
    ],
  },
  {
    nome: "Aprender",
    resumo: "A rede erra e se ajusta.",
    tutoriais: [
      {
        slug: "erro",
        numero: "08",
        titulo: "O erro",
        minutos: 3,
        teste: {
          pergunta: "Qual das duas cores teve o erro maior?",
          opcoes: [
            { texto: "A laranja", cor: "#FF8C00", retorno: "Quase. O certo dela é 1, e faltou pouco:", conta: "1 − 0,80 = 0,20" },
            { texto: "A azul", cor: "#0080FF", certa: true, retorno: "Isso! Ela ficou mais longe do certo.", conta: "0,40 − 0 = 0,40" },
            { texto: "Erraram igual", retorno: "Quase. Meça a distância de cada resposta até o certo dela." },
          ],
          noLab: "Na montagem básica, ligue a Saída no bloco Backward pass e clique em Rodar. Quando a ida termina, o painel mostra o erro.",
        },
      },
      {
        slug: "gradiente",
        numero: "09",
        titulo: "O gradiente",
        minutos: 3,
        teste: {
          pergunta: "Entrou 0,50 na linha A e 2,00 na linha B. Com o mesmo erro, qual tem o gradiente maior?",
          opcoes: [
            { texto: "A linha A", retorno: "Quase. Não olhe o peso: olhe o que entrou." },
            { texto: "A linha B", certa: true, retorno: "Isso! Nela entrou mais: 2,00." },
            { texto: "As duas, igual", retorno: "Quase. O erro é o mesmo, mas o que entrou é diferente." },
          ],
          noLab:
            "Na montagem básica, ligue a Saída no bloco Backward pass, deixe em Mostrar e clique em Rodar. O painel mostra a culpa (gradiente) de cada linha.",
        },
      },
      {
        slug: "taxa-de-aprendizado",
        numero: "10",
        titulo: "A taxa de aprendizado",
        minutos: 3,
        teste: {
          pergunta: "Peso 1,00, gradiente −0,20 e taxa 0,50. Para onde o peso vai?",
          opcoes: [
            { texto: "0,90", retorno: "Quase. O peso vai contra o gradiente." },
            { texto: "1,20", retorno: "Quase. Falta multiplicar pela taxa:", conta: "0,50 × 0,20 = 0,10" },
            { texto: "1,10", certa: true, retorno: "Isso! Gradiente negativo: o peso sobe.", conta: "1,00 + 0,10 = 1,10" },
          ],
          noLab:
            "No bloco Backward pass, treine com a taxa Pequena, a Média e a Grande e compare o erro. No painel, a culpa aparece sem sinal, e o + quer dizer que o peso ficou mais forte.",
        },
      },
      {
        slug: "epoca",
        numero: "11",
        titulo: "A época",
        minutos: 3,
        teste: {
          pergunta: "No laboratório, com 12 cores e 3 épocas, quantos ajustes a rede faz?",
          opcoes: [
            { texto: "12", retorno: "Quase. 12 ajustes é uma época só." },
            { texto: "15", retorno: "Quase. Cada época passa pelas 12 cores de novo." },
            { texto: "36", certa: true, retorno: "Isso! São 12 ajustes em cada época.", conta: "12 × 3 = 36" },
          ],
          noLab:
            "No bloco Backward pass, clique em Treinar. Lá, época se chama repetição. Depois, ponha um azul escuro (código #003399) na Entrada e clique em Rodar.",
        },
      },
    ],
  },
];

/** Os 11 da trilha, na ordem. */
export const tutoriais: Tutorial[] = grupos.flatMap((g) => g.tutoriais);

/** De onde veio a ideia: opcional, fora da trilha. */
export const historia: Tutorial = { slug: "historia", numero: "Extra", titulo: "A história", minutos: 1 };

export function buscarTutorial(slug: string): Tutorial | undefined {
  return [...tutoriais, historia].find((t) => t.slug === slug);
}

export function proximoTutorial(slug: string): Tutorial | undefined {
  const i = tutoriais.findIndex((t) => t.slug === slug);
  return i < 0 ? undefined : tutoriais[i + 1];
}

/**
 * Os 5 tutoriais de antes da ADR-0044 e os de agora que ensinam a mesma coisa. Serve para o link
 * antigo abrir no lugar certo e para quem já tinha concluído não perder o progresso.
 */
export const ANTIGOS: Record<string, string[]> = {
  neuronio: ["neuronio", "entrada", "peso", "soma-ponderada", "relu"],
  pesos: ["peso"],
  sigmoide: ["sigmoide"],
  "camadas-e-fios": ["camada"],
  "como-a-rede-aprende": ["erro", "gradiente", "taxa-de-aprendizado", "epoca"],
};

/** Endereços que não existem mais e para onde levam. */
export const REDIRECIONA: Record<string, string> = Object.fromEntries(
  Object.entries(ANTIGOS)
    .filter(([antigo]) => !buscarTutorial(antigo))
    .map(([antigo, novos]) => [antigo, novos[0]]),
);
