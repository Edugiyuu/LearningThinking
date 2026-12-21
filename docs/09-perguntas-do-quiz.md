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

**Ainda sem decisão:** as perguntas de cor (problemas 6 e 7; a 5, `saida-acertou`, já saiu). Elas ficam até as novas chegarem, porque cada assunto precisa ter pelo menos uma pergunta. Na revisão de 2026-12-19 a `entrada-numeros` deixou de pedir nome parecido (veja abaixo).

## Revisão de coerência (2026-12-19)

Pedido do autor: "analise as perguntas para ver se estão coerentes ou não; pare só quando todas fizerem sentido". Como foi feita:

- **Lendo exemplos:** 3 sorteios de cada um dos 20 modelos (e 12 dos casos raros: a dica do verde, o neurônio apagado, o canal 0), conferindo a conta, a certa e o motivo de cada errada.
- **Com um verificador:** 2.000 sorteios de cada modelo (40 mil perguntas), procurando sorteio que quebra, texto estranho (`NaN`, `−0,00`), alternativa repetida, errada sem explicação e número errado colado na certa (a até 0,02, a tolerância de quando o aluno digita). Não achou nenhum.

O que estava incoerente e foi corrigido em `web/lib/quiz/perguntas.ts` (com teste em `perguntas.test.ts`):

| Modelo | O problema | A correção |
|---|---|---|
| `soma-saida` (Quanto dá a soma da Saída?) | Uma das erradas era "Esqueceram a ReLU". Mas os neurônios do meio já aparecem com o que passaram, **depois** da ReLU (o apagado mostra 0,00, cinza): o aluno nem vê a soma negativa para esquecer de zerar. | Essa errada saiu. Ficam a sigmoide antes da hora e "somaram sem os pesos". |
| `entrada-numeros` (R 0,5 · G 0,2 · B 0 é qual cor?) | As erradas podiam ser cores quase iguais à certa: marrom × vinho, rosa × lilás, ciano × azul-claro, que mudam 0,2 ou 0,5 em um ou dois canais. Separar as duas era decorar o nome da cor, não ler os números. | Só entram como erradas as cores bem diferentes da certa: somando a diferença dos três canais, pelo menos 0,8. Lendo os números (muito R, nada de B...) já dá para achar. |

O resto ficou como está: as contas batem com a rede desenhada e cada errada é um engano que dá para cometer olhando a tela.

## Discussão com o Toby, a Grace e o Bento (2026-12-19)

O autor jogou o quiz e achou coisas sem sentido: "o que é passinho? como o aluno sabe o sigmoide? arredonda pra cima ou pra baixo? pq deu 0,30 mas subiu? [...] MOSTRE DE FORMA VISUAL". A revisão de coerência de antes só conferiu se **a conta batia**, não se **o aluno entende a tela**. Os três revisores discutiram em duas rodadas: primeiro cada um do seu lado (Toby: o desenho; Grace: o que o lab já ensina; Bento: o aluno na sala), depois cada um respondendo aos outros dois.

**A causa do "deu 0,30 mas subiu":** existem duas réguas e a tela não separa uma da outra. A **soma** tem o meio no 0; a **saída** (depois da sigmoide) tem o meio no 0,50. Na `saida-qual-numero`, 0,30 é uma saída, e é azul. Na `saida-fim-da-rede`, 0,30 é uma soma, e é laranja (sigmoide de 0,30 = 0,57). O resultado mostra "a sigmoide 0,57" sem desenho, como se o aluno tivesse que calcular *e*ˣ.

### Os três concordaram

| # | O quê | Por quê |
|---|---|---|
| 1 | **"Passinho" e "culpa" ficam**, sempre com o nome técnico ao lado: "passinho (taxa de aprendizado)" e "culpa (gradiente)". O selo do assunto "Treino: o passinho" ganha "(taxa de aprendizado)". | São palavras do lab (`Treinar.tsx:242`, `ContasDaVolta.tsx:187`) e do tutorial 05; tirar só no quiz faria o aluno não reconhecer o que viu. O que confundia era o número (0,1), que o lab nunca escreve. |
| 2 | **O desenho da sigmoide aparece só no resultado**, nunca na pergunta. | Na pergunta, ler o lado na curva entrega a resposta. |
| 3 | **A conta mostrada tem que fechar.** Hoje aparece "0,26 − 0,09 + 0,08 = 0,24": as partes são arredondadas e o total não. A soma passa a ser feita com as partes que aparecem na tela. | Erro de verdade (`soma-neuronio`, `soma-saida`). |
| 4 | **Sem números que caem no meio no sorteio** (terceira casa 5, como 0,375). A tolerância de 0,02 continua, só por segurança. | Tira a dúvida "arredonda para cima ou para baixo?" sem pôr texto na tela (a decisão 33 da ADR-0040 tirou a dica de arredondar). |
| 5 | **`treino-passinho` vira pergunta de direção:** "o gradiente é negativo: o peso sobe ou desce?", com a reta do peso do tutorial (`PassinhoNaReta`). A fórmula (peso novo = peso − passinho × culpa) vai para o resultado, num cartão. | A conta de 4 passos com sinal duplo e taxa 0,1 nunca foi ensinada; com o relógio correndo vira sorteio. "Para que lado anda o peso" é o que o tutorial ensina. |
| 6 | **`backward-linha-entrada`: a linha neurônio → Saída fica à vista**, verde ou vermelha como no lab. Hoje ela fica apagada (25%) porque só a linha perguntada ganha destaque. O "porquê" passa a citar o peso negativo: "desce porque o peso até a Saída é negativo". | Era o "por que subiu? nem eu sei". A cor é a convenção do lab e não entrega: o aluno ainda junta o sinal com o certo. |

### Ainda dividido (decisão do autor)

| # | O quê | As posições |
|---|---|---|
| A | O desenho da sigmoide no resultado | **Toby e Bento:** a curva S do lab (`CurvaS`, `PainelContas.tsx:173`) com a linha do 0,50 e azul embaixo / laranja em cima. **Grace:** basta uma régua com a soma 0 alinhada à saída 0,50, nas mesmas cores. |
| B | `forward-resposta` (a rede inteira de cabeça) | **Toby e Bento:** muda; a rede aparece com as somas dos dois neurônios já prontas, o aluno só aplica a ReLU e olha o sinal. **Grace:** sai do quiz (o próprio doc já a marcava como chute). |
| C | Se a conta do peso novo continua em algum lugar | **Bento e Grace:** se continuar, só com passinho 0,5 e culpa positiva, como no tutorial. **Toby:** só no cartão do resultado. |

Os itens 2, 5 e 6 e as decisões A e B mudam telas: passam pelo Figma antes do código.

### As telas no Figma (2026-12-19)

Autor: "o passinho eu já queria tirar do lab mas ok, faça no figma, se eu não gostar, vamos refazer, pode aprovar". Aprovou os 6 consensos. Nas 3 decisões divididas a IA seguiu a maioria (**a confirmar pelo autor**): **A** a curva S do lab; **B** `forward-resposta` muda (as somas do meio prontas); **C** a conta do peso novo sai da pergunta e fica só no resultado, com passinho **0,5** (o valor que o tutorial mostra) e a culpa com o sinal escrito.

**"Passinho" no lab:** o autor já queria tirar a palavra do lab. Por enquanto fica, sempre com "(taxa de aprendizado)"; tirar do lab e do quiz juntos é uma decisão para depois (ADR nova).

Página Quiz, seção **"REVISÃO 2026-12-19 · perguntas visuais"** (à direita das telas do professor). Os três trabalharam juntos: a Grace passou antes as medidas dos desenhos do lab (curva, reta do peso, rede, cores), a IA desenhou, e os três revisaram ao mesmo tempo (Toby: o desenho; Grace: contas e cores contra o lab; Bento: lendo como aluno). As correções que eles apontaram já foram feitas.

| Quadro | O que mostra |
|---|---|
| **V1** resultado de "O que a Aqua responde?" | A conta em 3 passos e, no 4º, a curva S: a soma +0,30 no eixo "soma" (à direita do 0), a curva leva a 0,57 no eixo "saída", acima da linha do 0,50, na faixa laranja. Responde ao "deu 0,30 mas subiu": 0,30 é a soma, não a resposta. |
| **V2** pergunta do treino | "A culpa (gradiente) desta linha é negativa. No treino, o peso sobe ou desce?", a reta do peso com o ponto em +0,16 (sem seta, para não entregar) e o cartão da culpa −0,78. A ou B. |
| **V3** resultado do treino | O peso anda contra a culpa; quanto anda: 0,5 × (−0,78) = −0,39; peso novo +0,16 − (−0,39) = +0,55. A fórmula numa pílula e a reta ampliada (0 a +0,6) com a seta "sobe 0,39". Conta exata, sem arredondar. |
| **V4** pergunta do backward | A linha R → neurônio 2 em destaque e, agora, a linha neurônio 2 → Saída **à vista** (−0,89). O porquê dentro das alternativas: "Sobe: o neurônio 2 puxa a Saída para baixo" × "Desce: a Saída tem que cair". |
| **V4b** resultado do backward | A corrente de volta em setas: Saída tem que cair ← neurônio 2 acende mais ← a linha sobe; "o peso −0,89 inverte". |
| **V5** forward pass | As somas do meio prontas (+0,39 e −0,29). O aluno aplica a ReLU (−0,29 vira 0, a linha verde grossa não pesa) e olha o sinal: 0,39 × −0,80 < 0 → azul. |

**Para o código, quando aprovado:** passinho só 0,5 e culpa com 2 casas pares (a conta dá exata); a `forward-resposta` passa a mostrar as somas; a `backward-linha-entrada` mostra a linha até a Saída e ganha o porquê nas alternativas; a conta mostrada fecha (partes arredondadas); sem números terminando em 5 na 3ª casa. Animações do resultado (ideia do Toby, com GSAP): na V1 o ponto anda até +0,30, sobe até a curva e acende a faixa laranja; na V3 a seta cresce e o peso desliza de +0,16 a +0,55.

**Achados da Grace para decidir (não mexidos):**
- O quiz usa duas famílias de verde e vermelho: a rede (`#3FAE79` / `#E5736F`, do `RedeDesenho`) e o tutorial e o design system (`#16A34A` / `#DC2626`). O laranja do quiz é `#E8853A` e o do design system, `#FF8C00`. Falta escolher uma família.
- O cinza das legendas (`#86868B`) dá 3,6:1 de contraste no branco; o mínimo para texto pequeno é 4,5:1. Vale para o site inteiro.
- O topo da pergunta de alternativas (P3a) e o da pergunta de digitar (P3b) já eram diferentes no Figma (tamanhos de fonte, cor do "18 de 24"); a V2 herdou isso.

**Cartão de resultado: um desenho e uma frase (2026-12-19).** O autor olhou V1 e V4b e disse "to entendendo nada..! agora tem muita informação em um unico lugar". Os cartões com 4 passos numerados mais um desenho foram trocados por: um título com a pergunta do aluno ("POR QUE LARANJA?", "POR QUE SOBE?"), uma linha curta no topo, **um desenho só** e **uma frase** embaixo. Saíram a lista de passos, a fórmula escrita, o 0,57, a taxa 0,5 e os números da régua que não ajudam a ver o porquê.
- **V1:** "soma da Saída = +0,30" e a curva (com o nome "sigmoide") só com "laranja" em cima, "azul" embaixo, a linha do 0,5, o 0 e o ponto em +0,30. Frase: "passou do 0 → acima de 0,5 → laranja".
- **V3:** a seta vermelha da culpa para a esquerda, a seta verde do peso para a direita, e a reta com "antes +0,16" → "depois +0,55". Frase: "culpa para um lado, peso para o outro".
- **V4b:** o caminho R → neurônio 2 → Saída, com as setas ↑ sobe, ↑ acende, ↓ cai e a linha vermelha −0,89. Frase: "peso negativo (linha vermelha): neurônio 2 sobe → Saída cai".
- O Bento conferiu como aluno e pediu os rótulos que entraram depois: o 0,5 na linha do meio, "antes" e "depois" na reta, "neurônio 2" por extenso e "peso negativo" no lugar de "inverte".

## Resposta de arrastar a barra (2026-12-19)

**O pedido do autor:** "mexer na barra e ele mostrar o que a sigmoid me mostraria, isso poderia ser um input de resposta [...] eles mesmos veem o gráfico e colocam arrastando a barra". O modelo é a tela do tutorial "A sigmoide" (passo 3: a curva, a Aqua no ponto e a barra "Mexa na soma"). O autor também **apagou as telas de backward pass** do Figma ("confusas demais") e pediu para **tirar o "passinho"**: o nome agora é **taxa de aprendizado** no site inteiro (lab, tutoriais e quiz). No código, o nome interno (`Passinho`, `PASSINHOS`) ficou; só o texto que aparece na tela mudou.

**Discussão do Toby, da Grace e do Bento, em duas rodadas:**
- **Rodada 1, todos concordam:** as perguntas de hoje (`relu-passa`, `sigmoide-teoria`, "A Aqua disse X") dão para acertar decorando ("negativo vira 0", "positivo é laranja"). Quem entendeu sabe a **forma** da curva: a sigmoide é em pé no meio e achatada nas pontas (soma 1 dá 0,73, não "quase 1"), e a ReLU joga todas as somas negativas no mesmo 0.
- **Rodada 1, onde divergiram:** o Toby e o Bento queriam esconder a curva e pedir que o aluno arraste a saída. A Grace queria a curva à vista, com uma linha de meta.
- **Rodada 2:** os três aceitaram a curva **à vista**, porque é o pedido do autor. Também concordaram que uma linha de meta vira "arrastar até encostar". A pergunta tem que pedir algo que o aluno precisa montar na cabeça, e durante o arraste **não aparece o número da saída**.

**As duas perguntas no Figma** (seção "REVISÃO 2026-12-19", segunda fileira):

| Quadros | Pergunta | O aluno arrasta | Resposta |
|---|---|---|---|
| A1 projetor · A2 aluno · A3 resultado | "Onde a resposta troca de azul para laranja? Arraste a Aqua até lá." | a soma (a Aqua anda na curva) | soma **0**, que vira saída 0,50: é ali que a cor troca |
| B1 projetor · B2 aluno · B3 resultado | "Qual o MAIOR peso R que ainda dá 0?" | o peso R (o ponto anda na ReLU; uma rede pequena mostra R 0,80 → peso R → ReLU, com o +0,40 entrando por cima) | peso **−0,50**, porque 0,80 × (−0,50) + 0,40 = 0 |

O resultado no projetor mostra **um pontinho por aluno** onde ele soltou a barra: verde dentro da faixa aceita, cinza fora. O cartão segue a regra de um desenho e uma frase. A animação sugerida pelo Toby, com GSAP: a curva se desenha, os pontinhos caem em fila, a faixa aparece e os pontos ficam verdes ou cinza; depois tudo fica parado.

**A confirmar pelo autor (regra do jogo):**
- **A pergunta da sigmoide:** cada um propôs uma. A escolhida foi a do Toby (onde +1 muda mais), por ser a que mais pergunta pela forma da curva. Ficaram de fora a da Grace (arrastar a soma até a saída 0,95, resposta soma 2,94) e a do Bento (duas metas, 0,88 e 0,98: os mesmos +2 dão +0,38 e depois +0,10).
- **A tolerância:** sugestões de ±0,5 na soma para a sigmoide, e de −0,60 a −0,50 no peso para a ReLU. Também há a ideia de meio ponto até o dobro da faixa.

**Ajuste do autor (2026-12-20):** "muito texto, use figuras; na tela do aluno foque mais no desenho". O autor mudou a A2: um painel só, com a pergunta em cima e sem as frases de apoio. A partir disso:
- **A2:** o desenho ocupa a tela inteira. Um **degrau "+1"** anda junto com a Aqua: um passo de 1 para a direita e quanto a curva sobe ali, sem número.
- **B1 e B2:** a frase "R = 0,80 e o resto da soma dá +0,40" e a pílula com a conta viraram uma **rede pequena desenhada**: a bolinha R 0,80, a linha "peso R" e o neurônio ReLU, com o +0,40 ("o resto") entrando por cima. A pergunta ficou curta.
- **O que o Bento apontou, já corrigido:**
  - Na A2, o eixo no 0 e o tracejado do 0,5 se cruzavam bem no lugar da resposta, como um alvo desenhado. Agora os eixos ficam só na borda.
  - O degrau "+1" ficou mais grosso.
  - Na ReLU, o "+0,40" virou uma segunda bolinha de entrada, igual à do R, sem a palavra "o resto".
- **Texto da sigmoide (2026-12-20):** o autor achou "Onde um +1 faz a saída subir mais?" mal explicado. Virou "Onde a curva sobe mais rápido?", com a linha "Arraste a Aqua até lá." embaixo, e a pílula do degrau agora diz "+1 na soma".
- **Texto da sigmoide, de novo (2026-12-20):** "mais rápido" também confundiu, porque soa como tempo. O autor escolheu **"Onde a curva é mais inclinada?"**: inclinação é a palavra que o aluno já conhece da reta, na matemática da escola.
- **O que o aluno aprende com a pergunta da sigmoide (2026-12-20).** O autor perguntou "blz ele sabe ver onde a curva é mais inclinada, mas e aí?". A resposta vem do próprio lab: entre 0,30 e 0,70 a Aqua fica **em dúvida** (`web/lib/aqua.ts`), e isso corresponde à soma de **−0,85 a +0,85**, exatamente a parte inclinada da curva. A lição é: *onde a curva é inclinada, a Aqua está em dúvida, e um empurrão pequeno na soma (ou num peso) já muda a resposta; nas pontas achatadas ela tem certeza, e é preciso muito para mudar.* É por isso que o treino mexe mais nas cores em que a Aqua está em dúvida.
  - O degrau "+1" saiu da tela do aluno, porque confundia.
  - O cartão A3 agora pinta a curva em três partes: certeza azul, dúvida e certeza laranja. A frase é "um empurrão pequeno na soma já muda a resposta dela".
  - **Sugestão de tolerância (a confirmar):** acerta quem soltar dentro da faixa de dúvida (soma de −0,85 a +0,85). A régua da nota fica sendo a mesma faixa que o cartão mostra.
- **A dúvida não volta (2026-12-20).** A lição da "curva inclinada" usava a dúvida da Aqua (de 0,30 a 0,70). O autor lembrou: "ensinamos que é azul ou laranja, então não faz sentido a dúvida". Isso já estava decidido aqui em 2026-12-11 ("A dúvida da Aqua sai do quiz"), e a IA não conferiu. Sem a dúvida, a inclinação não serve para mais nada no quiz, então a pergunta mudou.
  - **A pergunta nova (escolha do autor):** "Onde a resposta troca de azul para laranja? Arraste a Aqua até lá." A resposta é a soma 0, que vira a saída 0,50.
  - **O que ensina:** as duas réguas. O meio da soma é o 0, e o meio da saída é o 0,50, que era justamente a confusão do "deu 0,30 mas subiu". O eixo da saída mostra a marca 0,5, sem linha atravessando o gráfico.
  - **O cartão A3:** o fundo azul à esquerda do 0 e laranja à direita, o tracejado da soma 0 até a saída 0,50, e os pontinhos da turma. A frase é "soma 0 vira saída 0,50: é ali que a cor troca".
  - **Sugestão de tolerância (a confirmar):** ±0,30 na soma, o que dá uma saída de 0,43 a 0,57.
- **Revisão do Miguel e do Benicio (2026-12-21).** O autor achou as telas "muito esquisitas" e criou dois revisores: o **Miguel** (neurocientista computacional, `.claude/agents/miguel.md`) e o **Benicio** (aluno leigo, `.claude/agents/benicio.md`).
  - **Benicio:** a pergunta fala de azul e laranja, mas o gráfico não tem cor, e nenhum tutorial diz que abaixo de 0,50 é azul (conferido: está só no painel do lab). Na B ele não sabia se "R" era a entrada ou o peso, nem de onde vinha o "+0,40". O "MAIOR" parecia pegadinha.
  - **Miguel:** na A, o eixo no 0 e o tracejado do 0,5 entregavam a resposta. Na B, o "+0,40" solto parece *bias* (o lab não tem), e "o maior peso que ainda dá 0" é pegadinha de lógica, não de ReLU. O "e daí?" da A: quem decide a cor é o sinal da soma; a sigmoide só põe a soma entre 0 e 1. O da B: o neurônio só acende quando o que empurra para cima vence o que empurra para baixo.
  - **A (sigmoide), o que mudou:** o eixo da saída ganhou a régua da cor (uma faixa azul até 0,50 e laranja acima), que é a regra que faltava ensinar. Saíram a linha no 0 e o tracejado. O cartão diz "o sinal da soma decide: soma negativa, azul; soma positiva, laranja".
  - **B (ReLU), pergunta nova:** "Onde o neurônio começa a acender? Arraste o peso do vermelho até lá." São duas entradas de verdade: o verde 0,50 com peso fixo −0,80, e o vermelho 0,80 com o peso que o aluno arrasta (de −2 a +2). A resposta é **+0,50**, porque 0,80 × 0,50 + 0,50 × (−0,80) = 0,40 − 0,40 = 0. "Acender" é a palavra do tutorial 01 ("o detector nem acende: passa 0"). O cartão diz "0,80 × 0,50 − 0,40 = 0: o vermelho empata com o verde".
  - **Tolerância sugerida (a confirmar):** ±0,05 no peso da B, com a barra andando de 0,05 em 0,05.
- **Segunda rodada do Miguel e do Benicio (2026-12-21).** O Benicio acertou as duas perguntas (soma 0 e peso +0,50) e disse que os 4 problemas da primeira rodada sumiram. O Miguel confirmou que as contas e os nomes estão certos e que a régua de cor não entrega a resposta: ela é a regra do quiz que o aluno já precisa ter.
  - **B2:** ganhou a etiqueta **"soma −1,20"** embaixo do neurônio, que muda junto com a barra. Assim o aluno vê a soma, e não só a Aqua andando no eixo dela.
  - **B3:** a conta mostra de onde vem o −0,40: "0,80 × 0,50 + 0,50 × (−0,80) = 0".
  - **Mantido:** a linha do verde é vermelha porque o peso é negativo, a mesma regra do lab.
  - **Regra da nota da B (a confirmar):** a nota cai com a distância até +0,50. "Acendeu" não basta para acertar: quem solta em +1,00 vê o neurônio aceso, mas passou do ponto. Alternativa do Miguel, se quiserem evitar discussão: "Onde o neurônio deixa de passar 0?".

## Revisão de todas as telas do quiz com o Miguel e o Benicio (2026-12-21)

O autor pediu que o Miguel (neurocientista computacional) e o Benicio (aluno leigo) revisassem as três seções do Figma: HOST, ALUNO e REVISÃO. O que eles acharam e o que foi feito:

| Onde | Problema | O que mudou |
|---|---|---|
| P4 (Figma) | "0,50 → a Aqua fica em dúvida": no quiz não tem dúvida | "0,50: bem no meio do azul e do laranja", igual ao código |
| P3b, J1b e `soma-saida` (código) | "O verde deu 0,50 cravado" e o rótulo "→ sigmoide → 0,50" entregavam a resposta (soma 0). "o G" sem explicação | O enunciado agora é "Os dois neurônios da Camada 1 ouvem o verde (G) com o mesmo peso. Quanto dá a soma da Saída?". O rótulo saiu |
| Campo de digitar (J1b e `Responder.tsx`) | O texto de exemplo "0,00" era a resposta dessa pergunta | Agora o exemplo é "digite aqui" |
| P3a e J1 (Figma) | "A Aqua viu o amarelo… Ela acertou?" não tem resposta certa no lab e não existe no código | Virou a S1: "A Aqua disse 'É laranja!'. Qual número pode ter saído?" |
| P1, P5 e P6 (Figma) | "Treino: o passinho" | "Treino: a taxa de aprendizado" |
| V1 (Figma) | Mostrava a soma +0,30, mas a S2 dá 0,20 × −2,00 + 0,90 × 1,00 = +0,50 | +0,50, com a saída 0,62 |
| V2 (Figma) | Etiqueta "Treino: a taxa de aprendizado" numa pergunta sobre a direção do peso | Etiqueta "Backward pass" |
| R1 (código) | "Qual rede dá perto de 0?" confundia soma e saída: a rede que se anula tem soma 0 | "Qual rede dá a saída perto de 0?" |
| P2 (Figma) | "(ADR-0035, C7)" aparecia no projetor | A referência saiu |

**Mantido:** a V5. O Miguel avisou que quem esquece a ReLU também acerta, mas a pergunta ainda pega quem responde pela linha grossa, que vem do neurônio apagado.

**Perguntas de arrastar no código.** Elas seguem os quadros A1–A3 e B1–B3:
- `Forma` ganhou o tipo `arrastar`. O aluno manda o número da barra (uma resposta `numero`).
- Os modelos novos são `sigmoide-arrastar` e `relu-arrastar`.
- Na ReLU, as entradas e os pesos são sorteados de uma lista. A certa é sempre redonda e positiva, e o vermelho empata com o verde.
- Os desenhos estão em `components/quiz/Arrastar.tsx`.
- Tolerâncias (a confirmar): ±0,30 na soma da sigmoide e ±0,05 no peso da ReLU. Soltar em +1,00 com o neurônio aceso não acerta.

**Para o autor decidir (regra do jogo):**
- **"Sua vez!" com 2 alternativas (P3t e P3u):** quando o sorteado erra, só sobra uma, e o projetor escreve "Responda no seu computador: B". Quando ele acerta, a turma vê a letra e copia. O Benicio: "ponto de graça, e eu não aprendi nada".
- **J5 (errado):** a tela do aluno não diz qual era a certa. Ele tem que olhar o projetor.
- **V2:** o Miguel propõe trocar "o peso sobe ou desce?" (dá para acertar decorando "negativo → sobe") por "Taxa 0,5. Onde o peso vai parar?". O aluno marcaria um de 4 pontos na régua: +0,50 certa, −0,10, +0,80 e +0,20.
- **"Forward pass":** o nome aparece no selo do quiz, mas nenhum tutorial o usa (o lab fala em "ida"). O Benicio não sabia o que era.

## Uma figura para a pergunta do treino (2026-12-21)

O autor viu a pergunta 10 ("A taxa de aprendizado é 0,5, a culpa (gradiente) da linha é −0,89 e o peso é −0,44. Qual é o peso novo?") só com texto: "fica mais difícil pro aluno sem ter nenhuma figura pra ele relacionar". O Miguel e o Benicio propuseram a figura:

- **A reta do peso do tutorial** ("Como a rede aprende", `PassinhoNaReta`). Ela tem a bolinha vazia "antes" no lugar do peso e um "?" âmbar em cima (T1 no Figma).
- **Sem a seta (Miguel):** o tamanho dela daria o número na reta, e o lado entregaria "o peso anda contra a culpa", que é o erro mais comum ("somaram").
- **A regra embaixo da reta:** "peso novo = peso − taxa × culpa". O "peso" tem a cor da bolinha e o "−" é grande e âmbar. É onde o Benicio travaria: "o menos com menos".
- **No resultado (T2):** a seta aparece inteira, do "antes" até a bolinha cheia "depois", como no tutorial.
- **Sorteio novo (Miguel):** com −0,44 e −0,89 o peso novo dava 0,005, e quem fazia certo ficava entre 0,00 e 0,01. Agora:
  - taxa 0,5 com culpa de centésimo par (0,10 a 1,00), ou taxa 0,1 com culpa de 0,5 a 1,0;
  - a conta dá exata em 2 casas;
  - o passo anda pelo menos 0,05;
  - o peso novo fica entre 0,05 e 2, sem o sinal.
- **Código:** `retaDoPeso` na `Pergunta`, desenhada por `components/quiz/RetaDoPeso.tsx` no projetor e no cartão da conta certa.
- **Conferida do Benicio:** ele acertou (−0,14) e disse que a figura não entregou a resposta. A fórmula colorida foi o que mais ajudou. No resultado a reta estava pequena demais, então ela ganhou zoom no trecho do peso (`RetaDoPesoResultado`), e a regra ficou só no passo 1 da conta.

## As telas aprovadas saem da seção REVISÃO (2026-12-21)

O autor aprovou as telas da seção "REVISÃO 2026-12-19 · perguntas visuais" e pediu que elas fossem para as seções de sempre. A seção REVISÃO foi apagada.
- **HOST**, no fim da fileira "1 · Abrir a sala e perguntar", depois da E1: V1, A1, A3, B1, B3, V5, V2, T1 e T2. Cada nome começa com "HOST ·".
- **ALUNO**, no fim da fileira "2 · Responder", depois da R2: A2 e B2. Cada nome começa com "ALUNO ·".

**Agentes:** o Bento (testador no navegador) saiu. Entrou a Emily (`.claude/agents/emily.md`), motion designer e artista de UI/UX, que desenha e redesenha as telas no Figma e não mexe no código. Os revisores agora são o Toby, a Grace, o Miguel e o Benicio.
