# 09 · Perguntas do quiz

O banco de perguntas do quiz ao vivo ([ADR-0034](adr/0034-quiz-ao-vivo.md), seção C) e o que muda nele. As perguntas moram em `web/lib/quiz/perguntas.ts`: cada uma é um **modelo** (*template*: uma pergunta com partes sorteadas, a mesma semente dá sempre a mesma pergunta).

## Varredura das perguntas atuais (2026-12-11)

Pedido do autor: achar o que deixa as perguntas confusas e as respostas pouco diretas. Os 16 modelos foram lidos um por um, com a conta e as alternativas erradas de cada um.

### Problemas que confundem

| # | Modelo | O problema | Por que confunde |
|---|---|---|---|
| 1 | `saida-diz` (A Saída deu este número. O que a Aqua diz?) | "Fico em dúvida" aparece sempre como alternativa, e a faixa da dúvida (de 0,30 a 0,70, da [ADR-0028](adr/0028-aba-da-aqua.md)) **não aparece no termômetro**: a barra vai do azul ao laranja passando por um cinza contínuo. | Com 0,20 o aluno vê a bolinha perto do azul e não tem como saber onde começa a dúvida. A pergunta passa a cobrar um número decorado do site (0,30), e não uma ideia de rede neural. Exemplo do autor. |
| 2 | `forward-resposta` (a cor atravessa a rede inteira. O que a Aqua responde?) | Mesmo problema da dúvida, só que pior: para saber se a resposta cai entre 0,30 e 0,70, o aluno teria que saber que isso é uma **soma** entre −0,85 e +0,85, e a sigmoide (a função que leva qualquer soma para entre 0 e 1) não se calcula de cabeça. | A alternativa certa depende de uma conta que ninguém faz sem calculadora. |
| 3 | `forward-resposta` | É a rede inteira (6 multiplicações, a ReLU, mais 2 multiplicações), mas vale como alternativa e recebe **20 s**. Só as perguntas de digitar ganham 60 s. | Não dá tempo de fazer a conta: a turma chuta. |
| 4 | `sigmoide-valor` (a soma deu X. Depois da sigmoide, fica perto de quanto?) | Duas alternativas erradas são a sigmoide de outro número, do mesmo lado. Com soma 0,20, as opções ficam 0,55 · 0,52 · 0,50 · 0,45. | Separar 0,55 de 0,52 exige calcular *e*ˣ. A ADR-0034 diz que "ninguém calcula eˣ de cabeça", e essas duas erradas contradizem isso. |
| 5 | `saida-acertou` (a Aqua viu esta cor. Ela acertou?) | Nas cores que ela "não conhece" entram o ciano, o roxo, o lilás, o marrom e o vinho, que puxam para azul ou para laranja. | Vira discussão de cor (ciano é azul?), não de rede neural. |
| 6 | `entrada-numeros` (R 1 · G 0,5 · B 0,8 é qual cor?) | Rosa × lilás, marrom × vinho: só a ordem dos números muda. | Cobra saber nome de cor. Nada de rede neural. |
| 7 | `entrada-cor` (esta cor vira quais números?) | A amostra mostra a cor **com o nome**. Saber que o lilás é 0,8 · 0,5 · 1 é decoreba de cor. | Mesmo problema do 6. O que vale do conceito (cada canal de 0 a 1, na ordem R, G, B) se perde. |

### Erros no texto

| # | Modelo | O erro |
|---|---|---|
| 8 | `backward-forca` (a linha vai subir ou descer um passinho: fica mais forte ou mais fraca?) | Num peso negativo, o "porquê" sempre escreve "subir (…)", mesmo quando a linha **desce** (−1,00 → −1,10). O texto fala o contrário do que aconteceu. |
| 9 | `treino-passinho` e os de backward | "Culpa" aparece sozinha. O nome técnico é **gradiente** (quanto a resposta muda quando aquele peso muda). Pela regra dos nomes reais, deveria vir "culpa (gradiente)" pelo menos uma vez. |

### O que está bom e fica como está

`peso-chega`, `peso-empurra`, `soma-neuronio`, `soma-saida` (inclusive a dica do verde, a da imagem do autor), `relu-passa`, `forward-meio`, `erro-maior-menor`, `erro-quanto` (o erro é a distância até o certo, a mesma conta do lab em `lib/treino.ts`), `backward-linha-saida` e `backward-linha-entrada`. Neles a resposta sai da rede desenhada, com conta que se faz de cabeça.

### Desenhos que entregam a resposta (achado do autor, 2026-12-11)

Depois de tirar a dúvida, o autor viu que **o termômetro entrega a resposta**: a bolinha fica perto do lado laranja, e o aluno responde sem ler o número. Procurando o mesmo problema nas outras:

| Modelo | O desenho entrega? | O que acontece |
|---|---|---|
| `saida-diz` | **Sim** | A bolinha no termômetro já é a resposta. A pergunta não ensina nada. |
| `erro-maior-menor` | **Sim** | O termômetro mostra a bolinha e "o certo" na ponta: é só ver para que lado fica o certo. |
| `forward-resposta` | Confunde | A Entrada aparece com a cor. A rede é sorteada (não foi treinada), então uma cor com cara de laranja pode dar azul. O aluno chuta pela cara da cor, e a cor engana. |
| `peso-empurra` | Não | A linha verde ou vermelha mostra o sinal do peso, mas o aluno ainda precisa saber que peso positivo empurra a soma para cima. |
| `saida-acertou` | Não | A bolinha e a fala aparecem, mas a pergunta é se ela acertou. |

As telas do conserto foram **aprovadas pelo autor (2026-12-11) e estão no código** (ADR-0040, decisão 39). No Figma, S1, S2, R1 e E1 estão na seção HOST (fileira 1) e a R2 na ALUNO (fileira 2), cada uma com uma nota embaixo dizendo qual é a certa e o porquê de cada errada. O autor não escolheu entre S1 e S2, então as duas entraram, no lugar do `saida-diz`:

- **S1 · Saída, opção 1:** "A Aqua disse 'É laranja!'. Qual número pode ter saído?", com 0,12 · 0,81 · 1,40 · −0,30. Cobra os dois lados da Saída e o limite da sigmoide (nunca sai de entre 0 e 1), sem bolinha. No código: `saida-qual-numero`.
- **S2 · Saída, opção 2:** "O que a Aqua responde?", com o fim da rede (dois neurônios, os pesos até a Saída, a Saída com "?"). O aluno faz 2 multiplicações de cabeça e olha o sinal da soma. No código: `saida-fim-da-rede`.
- **E1 · Erro:** "Qual rede errou menos?", com 4 cartões (o certo e o que a rede deu), sem termômetro. Tem pegadinha para quem escolhe pelo número menor ou maior. Substitui o `erro-maior-menor`. No código: `erro-qual-errou-menos`.
- **Forward pass inteiro:** a proposta é tirar o quadradinho da cor da Entrada nessa pergunta (só os números). Ainda sem tela e sem resposta do autor.

## Decisões do autor (2026-12-11)

- **A dúvida da Aqua sai do quiz.** As perguntas só têm "É azul!" e "É laranja!": abaixo de 0,50 é azul, acima é laranja ("0,20 continua mais perto de 0 do que de 1"). A aba da Aqua no lab continua com a faixa da dúvida; só o quiz deixa de cobrar.
- **O forward pass inteiro ganha o tempo de conta** (60 s), mesmo sendo alternativa.
- **"Culpa" vem com o nome técnico:** "culpa (gradiente)".
- **A sigmoide vira pergunta teórica:** o que ela é e o que ela faz, sem pedir o valor de *e*ˣ.
- **Perguntas dissertativas ficam para depois** (feature futura, incompleta por enquanto). A regra da ADR-0034 continua valendo até lá: o "por quê?" é alternativa com o motivo.
- **O jeito das perguntas novas:** mais visual e direto, pouco texto. Exemplo do autor: "Qual destas 4 redes dá um número perto de 0?", com 4 redes desenhadas e a resposta escondida; o aluno escolhe uma. Ele pediu ideias nessa linha.

## Ideias de perguntas visuais (propostas da IA, a escolher)

Cada uma é uma tela de alternativas em que **as alternativas são desenhos** (redes, gráficos, termômetros), e não frases. Todas se respondem de cabeça, com a rede do lab (3 entradas → 2 neurônios com ReLU → Saída com sigmoide).

| # | Assunto | Enunciado | O que aparece | A certa |
|---|---|---|---|---|
| A | Forward pass | Qual rede dá perto de 0? *(ideia do autor; R1 projetor e R2 aluno aprovadas e no código: `forward-qual-rede`)* | 4 redes pequenas com os números do meio e os pesos até a Saída; a Saída escondida | a de soma bem negativa. Pegadinha: uma rede com o neurônio negativo, que a ReLU apaga |
| B | Soma ponderada | Qual rede dá 0,50 cravado? | 4 redes pequenas, como na A | a que os dois neurônios se anulam (a dica do verde, sem texto) |
| C | Sigmoide / ReLU | Qual destes gráficos é a sigmoide? (ou a ReLU) | 4 curvas: o S de 0 a 1, a rampa, a reta e o degrau | o S (ou a rampa) |
| D | ReLU | Qual neurônio a ReLU apaga? | 4 neurônios com as linhas chegando, cada um com 2 números | o de soma negativa |
| E | Pesos | Qual linha puxa a Saída para baixo com mais força? | 1 rede sem números, só cor e espessura das linhas (verde +, vermelha −, grossa = forte), linhas marcadas A a D | a vermelha mais grossa |
| F | Erro | Qual rede errou menos? | 4 termômetros, cada um com a resposta e o certo | o de menor distância até o certo |
| G | Backward pass | Qual linha não muda no treino? | 1 rede com um neurônio apagado (cinza) e um canal 0, linhas marcadas A a D | a linha do neurônio apagado ou do canal 0 |
| H | Treino | Qual treino usou a taxa de aprendizado grande demais? | 3 gráficos do erro ao longo do treino: desce devagar, desce bem, pula de um lado para o outro | o que pula. *Conferir antes se o lab mostra isso; senão fica adiado.* |

As telas novas (alternativas com desenho) passam pelo Figma antes do código.

**Ainda sem decisão:** as 3 perguntas que são decoreba de cor (problemas 5, 6 e 7). Elas ficam até as novas chegarem, porque cada assunto precisa ter pelo menos uma pergunta.
