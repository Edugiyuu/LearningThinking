# ADR-0044 · Tutoriais: um conceito por vez

- **Status:** Aceita (o autor pediu o código em 2026-12-28: "passa os tutoriais pro código igual ao Figma"). Em código na branch `feat/tutoriais-um-conceito`.
- **Data:** 2026-12-27
- **Decisores:** autor do projeto (pediu para refazer); a divisão abaixo é *proposta da IA*, com os pareceres do Benicio, do Miguel, da Emily, da Grace e do Toby

> O número 0043 é do polimento do quiz, que está em outra branch (`feat/quiz-polimento`).

## Contexto

O autor achou que um tutorial só explica conceitos demais e pediu para refazer a aba. Os cinco subagentes olharam as 38 telas de hoje:

- **O 01 · O neurônio é um curso inteiro em 11 telas.** Cérebro, história, entradas, pesos, soma ponderada e ReLU (soma negativa vira 0), com cerca de 16 termos antes da primeira conta. O Benicio (aluno leigo) desistiria no passo 3 ou 4.
- **O 02 repete o peso**, que o 01 já ensinou.
- **O 05 junta** erro, backward pass (o caminho de volta do erro), gradiente (a culpa de cada peso), taxa de aprendizado (o tamanho do ajuste) e época (uma passada por todas as cores).
- **Do 02 ao 04 o desenho é pequeno** num palco vazio; no 01 e no 05 há até 5 blocos de texto ao lado.

## Opções consideradas

1. Cortar texto e manter os 5 tutoriais.
2. Dividir só o 01 e o 05.
3. **Refazer a trilha: 11 tutoriais curtos, um conceito em cada, em 3 grupos.**

## Decisão

*Proposta:* **opção 3**. Página no Figma: **"Tutoriais · um conceito por vez (ADR-0044)"**, com 50 telas e os quadros das animações.

| # | Tutorial | A frase que o aluno leva | Telas |
|---|---|---|---|
| | **Um neurônio** | | |
| 01 | O neurônio | Recebe, junta e passa adiante. | 2 + teste |
| 02 | A entrada | Para a rede, cor é uma lista de números. | 3 + teste |
| 03 | O peso | Diz quanto e para que lado cada entrada conta. | 3 + teste |
| 04 | A soma ponderada | Multiplico cada uma e somo tudo: é o z. | 3 + teste |
| 05 | A ReLU | Positivo passa igual, negativo vira 0. | 3 + teste |
| | **A rede** | | |
| 06 | A camada | Vários neurônios olham a mesma entrada, cada um com os seus pesos. | 3 + teste |
| 07 | A sigmoide | No último neurônio, a soma vira um número entre 0 e 1, por uma conta que dá para refazer. | 5 + teste |
| | **Aprender** | | |
| 08 | O erro | É a distância entre a resposta e o certo. | 3 + teste |
| 09 | O gradiente | Diz se subir o peso aumenta ou diminui o erro, e com que força. | 2 + teste |
| 10 | A taxa de aprendizado | Decide o tamanho do ajuste do peso; grande demais pode travar. | 4 + teste |
| 11 | A época | Uma passada por todos os exemplos; treinar é repetir, para acertar um exemplo novo. | 4 + teste |

**A tela de passo:** assunto, título de uma linha, uma frase curta e **no máximo um** quadro de apoio ("No dia a dia", "Onde quebra" ou "Para quem quiser", fechado). O bloco "Termos deste passo" sai; o termo novo aparece destacado na frase. A conta fica no palco.

**O teste:** uma pergunta por tutorial. O desenho não entrega a resposta (o "Lembrete: a regra" do 01 entregava). "Agora no laboratório" só aparece **depois** de acertar. Os quadros de acertar e errar estão desenhados no 04 e valem de modelo.

**A lista:** três grupos, com cartões menores e o fio só dentro do grupo.

**Cores:** a culpa é aqua, como no laboratório; o erro é vermelho, como no design system. O 05 de hoje usa âmbar nos dois.

**Números:** conferidos com `web/lib/rede.ts`, `treino.ts` e `backward.ts`.
- No detector de laranja: laranja `#FF8C00` 2,28; roxo `#8000FF` −1,00; amarelo `#FFFF00` 2,50; azul `#0080FF` −1,75. O azul é sempre este, em todos os tutoriais.
- O mesmo azul na rede inteira: detector de azul 1,75, soma do último neurônio −2,63, resposta 0,07.
- Do 08 ao 10, o mesmo azul com os dois últimos pesos em 0, como o Treinar começa: resposta 0,50, culpa 0,125 × 1,75 = 0,219, peso de 0,00 para −0,11 (taxa 0,5) e resposta 0,45.
- Curva do 11: erro médio de 0,50 no início, 0,03 em 50 épocas e 0,01 em 300.

**O que sai:** a tabela Cérebro × IA × laboratório, "Tudo junto", os nomes das partes do neurônio do cérebro, a camada solta (o laboratório já avisa) e os passos "Onde fica no laboratório". A **história** vira um extra opcional, porque o autor gosta dela (ADR-0022).

## Revisão 1 (2026-12-27): o Benicio e o Miguel nas telas novas

Os dois olharam os 46 quadros; 20 foram corrigidos no Figma. O Benicio seguiria em 10 dos 11 tutoriais e desistiria no 09. As telas corrigidas ainda não voltaram para ele.

- **09 · A culpa:** "quem trouxe mais" confundia com entrada × peso (o "chega" do 03), e o aluno errava o teste tendo aprendido certo. Agora a culpa depende do número que **entrou** na linha, antes do peso. Ela aparece na linha, com uma seta de volta, e a conta do 0,125 foi para "Para quem quiser".
- **Um azul só:** o 04 e o 05 usavam dois azuis com o mesmo nome (−1,03 e −1,75).
- **07 · A sigmoide:** o −2,63 agora aparece com a conta; o último neurônio mostra 0,07, como os outros mostram o que passam.
- **03, 04 e 06:** "detector de laranja" só aparece quando é explicado (04.1), o quadro do laboratório não fala mais em "Camada 1" antes do 06, e R, G e B ganharam o nome da cor.
- **05, teste:** roxo e amarelo, para medir o lado negativo e o positivo.
- **08:** avisa que é uma rede nova, sem treino, porque o mesmo azul tinha dado 0,07.
- **10:** explica por que o peso foge da culpa; o chuveiro avisa que o passo grande só atrapalha com muitas cores.
- **Não seguido:** pôr a rede inteira (07.4) no começo do 07. A frase e a conta novas já dizem de onde vem a soma.

**Textos de "Para quem quiser"** (o quadro aberto ainda não foi desenhado):

- **07.2 · a fórmula com o e:** resposta = 1 ÷ (1 + e⁻ˢᵒᵐᵃ). O *e* é um número fixo, como o π: cerca de 2,718.
  1. Troca o sinal da soma: −2,625 vira 2,625 (na tela, arredondado: −2,63).
  2. *e* elevado a 2,625 ≈ 13,80.
  3. 1 ÷ (1 + 13,80) = **0,07**.
- **09.2 · a conta do 0,219:** a culpa da Saída é o erro com sinal vezes a **inclinação** da sigmoide (quanto a resposta muda quando a soma muda um pouco).
  1. resposta − certo: 0,50 − 0 = 0,50.
  2. inclinação = resposta × (1 − resposta): 0,50 × 0,50 = 0,25.
  3. culpa da Saída: 0,50 × 0,25 = 0,125.
  4. culpa da linha: 0,125 × o que entrou, 1,75 = **0,219**.

## Revisão 2 (2026-12-27): passos como slides animados, com mais exemplos

Pedido do autor: um exemplo só é pouco (10.2 e 11.1), e os passos devem parecer slides com animação. Os dois serviram de modelo. Depois ele pediu para levar aos outros, **só onde o movimento ajuda a entender**.

- **Como funciona:** o passo continua sendo uma tela. O palco toca uma sequência de quadros, a frase ao lado troca junto e, no fim, aparece "Ver de novo". O último quadro resume tudo e é a tela parada do passo.
- **10.2 · A resposta melhora (8 quadros):** quatro cores, cada uma numa rede nova, com taxa 0,5. Cada resposta anda para o certo dela:

  | Cor | Certo | 0 ajustes | 1 | 5 | 12 |
  | --- | --- | --- | --- | --- | --- |
  | azul `#0080FF` | 0 | 0,50 | 0,45 | 0,31 | 0,19 |
  | laranja `#FF8C00` | 1 | 0,50 | 0,58 | 0,76 | 0,85 |
  | outro azul `#4169E1` | 0 | 0,50 | 0,47 | 0,38 | 0,27 |
  | outro laranja `#FFA500` | 1 | 0,50 | 0,58 | 0,76 | 0,86 |

- **11.1 · Uma volta por tudo (17 quadros; refeito na Revisão 4):** as cores ficam em roda. A primeira mostra os quatro passos (responde, mede o erro, acha a culpa, ajusta), as outras passam depressa e o contador vai até 12. Depois, a mesma volta com 4 cores: a **época** é passar por toda a lista, não o número 12.
- **No código:** uma timeline do GSAP por passo, com os tempos dos quadros. Com "reduzir movimento" ligado, aparece direto o último quadro.

### Quais passos animam

Dos 31 passos (fora os testes), **24 animam** e 7 ficam parados. Os testes também ficam parados. A tabela mostra a Revisão 3; a [Revisão 4](#revisão-4-2026-12-27-a-mesa-dos-cinco-sobre-o-07-o-10-e-o-11) muda o 07, o 10 e o 11.

| Passo | O que acontece | Exemplos |
|---|---|---|
| 01.1 | Os sinais entram, juntam e saem. | três sinais (forte, passa) e um só (fraco, não passa) |
| 01.2 | O neurônio do cérebro vira o da IA. | os mesmos três passos |
| 02.1 | As luzes acendem uma a uma. | vermelho, laranja, amarelo, branco |
| 02.2 | As barras mudam com a cor. | laranja, amarelo, roxo, rosa |
| 03.1 | O número anda pela linha e muda. | 1,00 × 2,00; 1,00 × 0,50; 0,50 × 2,00 |
| 03.2 | O número troca de sinal no caminho. | 1,00 × 2,00; 1,00 × −2,00; 0,50 × −2,00 |
| 04.1 | Uma conta de cada vez. | laranja |
| 04.2 e 04.3 | As barras somam uma a uma. | laranja 2,28 e azul −1,75 |
| 05.1 | A bolinha sobe pela ReLU. | laranja 2,28; rosa 0,80; laranja claro 1,35 |
| 05.2 | A bolinha anda e fica no 0. | azul −1,75; outro azul −1,06; azul claro −0,38 |
| 06.1 | A mesma cor chega aos dois neurônios. | azul (0 e 1,75) e laranja (2,28 e 0) |
| 06.2 | As linhas nascem, com contador. | 2, 4 e 6 linhas |
| 06.3 | Os fios ligam os blocos. | 6 linhas e 2 linhas |
| 07.1 | A soma desce para a faixa de 0 a 1. | azul 0,07; laranja 0,97; rosa 0,70; cinza 0,41 |
| 07.3 | O ponteiro cai de um lado. | 0,07; 0,97; 0,13; 0,92 |
| 07.4 | O sinal atravessa a rede. | azul e laranja |
| 08.2 | A distância até o certo cresce. | rede nova (0,50 e 0,50) e rede pronta (0,07 e 0,03) |
| 09.1 | A seta volta da Saída. | os 2 pesos do fim, depois os 6 do começo |
| 09.2 | Mexe nos dois pesos: só uma linha muda a resposta, e a culpa volta por ela. | entrou 1,75 → 0,219; 1,28 → 0,159; 0 → 0 |
| 10.1 | O peso anda contra a culpa. | 0,219 desce; −0,284 sobe |
| 10.2 e 11.1 | Descritos acima. | quatro cores; 12 e 4 cores |
| 10.3 | O mesmo treino com três taxas. | 0,1 → erro 0,13; 0,5 → 0,03; 15 → 0,50 (travou) |

- **Parados porque quem move é o aluno (controle):** 02.3, 03.3, 05.3, 07.2, 08.3 e 11.2.
- **Parado porque já mostra os dois exemplos:** 08.1.
- **Nenhuma animação entrega o teste do tutorial.** O azul (0,00; 0,50; 1,00) não aparece no 02.2, nem o roxo e o amarelo no 05, nem o roxo no 04 e no 07.
- **Mudanças nas telas:** o 02.2 agora se chama "Cores em números", porque mostra quatro cores. O 07.1 trocou dois números sem cor (0,33 e 1,20) por cores de verdade: rosa `#FF66B3` e cinza `#808080`.
- **Outras cores usadas:** `#FFB380` (laranja claro), `#4169E1` (outro azul), `#87CEEB` (azul claro) e `#E8853A` (outro laranja), todas calculadas com a montagem básica.

## Revisão 3 (2026-12-27): Benicio, Miguel e Emily nas animações

O **Miguel** refez as contas e não achou número errado. O **Benicio** foi bem do 01 ao 08, mas acertou os testes do 09 e do 10 sem entender. A **Emily** cuidou do visual e do movimento. Os três não viram a versão final.

**Conteúdo**
- **09.2:** com os dois pesos em 0, só uma linha tinha culpa, e o 03 ensina que peso 0 ignora a entrada. Agora a tela muda os dois pesos para 0,10: 1,75 × 0,10 = 0,18 e 0 × 0,10 = 0. A culpa (gradiente) é quanto o erro muda quando se mexe no peso. O título "Entrou mais, mais culpa" entregava o teste e virou "De quem é a culpa?".
- **10.1:** diz por que a culpa do laranja é negativa (a resposta precisa subir) e de qual linha é cada peso.
- **10.3:** o controle dava a entender que taxa maior é sempre melhor. Agora compara as taxas do laboratório, 0,1, 0,5 e 15, com as 12 cores e 600 ajustes (50 épocas, sorteio 2): erro 0,13, 0,03 e 0,50. Em 20 sorteios, a taxa grande travou em 9 (erro de 0,25 ou mais).
- **11.1:** "agora é uma rede só", porque no 10.2 cada cor tem a sua. "No laboratório, cada cor faz um ajuste": em redes grandes, cada ajuste junta vários exemplos.
- **Testes:** o do 08 se acertava com "resposta maior = erro maior" (agora 0,80 e 0,40; a certa é a azul). O do 10 se acertava sem a taxa (agora 0,90, 1,20 e 1,10).

**Visual e movimento (regras para todas)**
- Cada quadro fica 0,3 s por palavra + 0,6 s. O quadro de apoio só entra no fim. Há um botão **Pausar**, que vira "Ver de novo".
- O que viaja nunca some: fica atrás das bolinhas. Ao recomeçar com outra cor, a peça é nova e entra com fusão, sem andar para trás.
- Texto não perde opacidade; o que espera fica cinza. O lugar dos próximos exemplos aparece desde o começo.
- Amostra de cor única: 64 × 64 em (60, 40). Texto mínimo no palco: 17 px (16 no R, G, B do 06.3).

**Não seguido:** no teste do 03, a linha do vermelho é verde e a do azul é vermelha, como no laboratório; só as opções mudaram ("A que sai do vermelho"). *Backward pass* e *gradiente* ficam, porque são os nomes técnicos.

**Para o código**
- O painel do laboratório mostra a culpa **sem sinal**, e lá o "+" quer dizer que o peso ficou mais forte. O Modo Foco mostra com sinal. O "Agora no laboratório" do 10 precisa avisar.
- A viagem usa `power2.inOut`; o resultado aparece depois que a peça chega. As curvas do 07.1 e do 09.1 seguem o caminho, e o anel do 11.1 passa por todas as cores.

## Revisão 4 (2026-12-27): a mesa dos cinco sobre o 07, o 10 e o 11

O autor achou confusos três pontos: o 07 não mostrava **como** −2,63 vira 0,07; no 10, "culpa" no lugar de gradiente, o peso desenhado como régua e o 10.3 sem informação; no 11, a época só valia para cores e faltavam os nomes técnicos. Os cinco subagentes deram o parecer, responderam uns aos outros e conferiram as telas prontas. Todos deram razão ao autor nos três pontos.

**Uma correção à ideia do autor:** "mede o erro" não é o *backward pass*. Medir o erro fecha a ida; o *backward pass* começa ali e volta, achando o gradiente de cada peso.

### O que mudou

- **07 · A sigmoide (agora 5 passos + teste).**
  - 07.1: mostra a conta que dá −2,625 e a passagem pela faixa "sigmoide".
  - **07.2, novo:** a conta aberta, em fichas. Azul: −2,625 → 2,625 → 13,80 → 14,80 → 0,07. Laranja: 3,41 → −3,41 → 0,03 → 1,03 → 0,97. Uma barra mostra a resposta como 1 parte do todo. A fórmula com letras, `resposta = 1 ÷ (1 + e^−soma)`, só aparece no fim, porque o Benicio travaria se ela viesse antes.
  - O 07 usa −2,625, e não −2,63: quem refaz com 2,63 acha 13,87. O laboratório continua mostrando 2,63.
  - 07.5: apresenta o nome **forward pass**.
- **08:** apresenta o nome **erro (loss)**.
- **09 · O gradiente:** *gradiente* é o nome principal. "Culpa" vira explicação e aparece uma vez no 09 e uma no 10. A definição não promete mais "quanto o erro muda": com o erro do 08 (distância) isso daria 0,4375. O 0,219 vem de ½ × erro², e o "Para quem quiser" precisa dizer isso.
- **10 · A taxa de aprendizado (agora 4 passos + teste).**
  - 10.1: o peso é a linha entre dois neurônios. O gradiente volta por baixo, o peso muda e a resposta vai a 0,45 ou 0,58. A régua com bolinha preta fica só para resposta e erro.
  - 10.3, "O tamanho do ajuste": um ajuste só, com a conta das três taxas (0,02; 0,11; 3,28).
  - **10.4, novo, "Depois de 600 ajustes":** 12 cores × 50 passadas, uma taxa por vez, começando em 0,50. Com a taxa 15 (sorteio 2), as respostas saltam até o 3º ajuste. No 4º, a soma dos dois neurônios do meio fica negativa nas 12 cores, a ReLU passa 0, o gradiente vira 0 e a rede trava em 0,50.
  - Em 20 sorteios com a taxa 15, 4 travam em 0,50, 5 param em 0,25 e 11 chegam a 0,00. É o "9 de 20" da Revisão 3, agora separado.
- **11 · A época (agora 3 passos + teste).**
  - 11.1: os quatro momentos com o nome técnico: **forward pass** (a rede responde), **erro (loss)** (mede a distância), **backward pass** (acha os gradientes) e **atualizar os pesos** (faz o ajuste). Uma rede pequena mostra cada um na primeira cor.
  - **11.2, novo, "E se não for cor?":** as cores da roda viram fotos de gato e cachorro, e depois 1.000 fotos. Apresenta o **conjunto de dados** (*dataset*). O lote (*batch*) fica no "Para quem quiser".
  - A volta com 4 cores saiu. O pênalti virou "refazer a lista de exercícios".
  - É uma exceção à regra 2 do [guia de conteúdo](../07-guia-de-conteudo.md) (só o que o laboratório tem), pedida pelo autor.

Agora são 34 passos: **27 animam** e 7 ficam parados.

### Uma palavra para cada coisa

| Palavra | Só quer dizer |
|---|---|
| passo | a tela do tutorial |
| ajuste | quanto o peso anda |
| volta | o *backward pass* |
| passada | explicação de época |
| momento | cada parte do ciclo no 11 |

### Em que discordaram

- **Fórmula no começo ou no fim:** Miguel e Emily queriam no topo desde o início; ficou no fim, com o Benicio.
- **600 ajustes:** 12 bolinhas, um ponto só ou uma barra. Ficaram duas pilhas, na média de cada grupo, mais a barra de erro.
- **Rede no centro da roda:** o Benicio pediu para tirar. Ficou só na primeira cor, sem o contador junto.

### Para o código

- O laboratório e o quiz ainda dizem "culpa" primeiro (`ContasDaVolta.tsx`, `QuadroFoco.tsx`, `foco.ts`, `perguntas.ts`, `RetaDoPeso.tsx`). O teste `perguntas.test.ts` lê a frase "a culpa (gradiente) da linha é". Falta o autor decidir se a ordem muda lá também.
- O laboratório diz "Repetições (épocas)": o "Agora no laboratório" do 11 precisa avisar.
- 10.4: `treinar()` grava um quadro por passada, e o 3º e o 4º ajuste não ficam gravados. Fixar o sorteio 2.
- 11.1: da segunda cor em diante, os quatro momentos acendem em ordem, depressa. No Figma eles aparecem juntos.

**Texto de "Para quem quiser: o lote (batch)":** Redes grandes juntam vários exemplos em cada ajuste: é o **lote** (*batch*). 1.000 fotos em lotes de 10 = 100 ajustes por época. No laboratório, o lote é 1.

## Revisão 5 (2026-12-27): "Para que tudo isso?"

O autor leu o 11 e perguntou "mas pra que?". O tutorial ensinava a contar épocas e não dizia para que a rede treina. A ficha dele só caiu com esta ideia: a rede treina com umas cores para **acertar uma que ela nunca viu**. Ele pediu para o tutorial dizer só isso.

- **11.4, novo, "Para que tudo isso?" (6 quadros):** a rede treina com as 12 cores, e um azul escuro (`#003399`) que não está entre elas dá azul. Com fotos é igual: ela reconhece o gato de uma foto nova. O nome é **generalização**.
- **Número conferido:** com taxa 0,5, 50 épocas e sorteio 7, o azul escuro dá **0,06**. Nos sorteios de 1 a 20 ele fica entre 0,05 e 0,11.
- **Dá para repetir no laboratório:** treinar e depois rodar com o azul escuro na Entrada.
- **Benicio e Miguel olharam só este passo (2026-12-27).** A ideia está certa, e o Benicio entendeu no quadro 3. O que mudou:
  - O fim dizia "Treinar é isso... O nome disso é generalização", e parecia que generalização era outro nome para treinar. Agora: "Isso se chama **generalização**: acertar um exemplo que nunca viu. É para isso que a rede treina. Às vezes ela ainda erra."
  - O Benicio saiu achando que a rede nunca erra. Por isso entraram "às vezes ela ainda erra" e "consegue reconhecer".
  - "Outra rede treina com 1.000 fotos": não é a mesma rede das cores.
  - O **0,06** saiu da tela. O Miguel manteria; o Benicio não soube ler, e o gato também não tem número.
- **Ficou de fora:** *overfitting* (decorar o treino e errar o exemplo novo). É outro conceito e está no [currículo](../02-curriculo.md), item 1.6.
- **Tentado e retirado:** uma 2ª época no 11.1, com caixinhas de contagem. O autor não pediu, e a dúvida dele não era essa.

São 35 passos: **28 animam** e 7 ficam parados.

## Em código (2026-12-28)

O site tem os 11 tutoriais, a lista em três grupos e a história.

- **Como a cena funciona:** cada passo animado é uma lista de quadros. O quadro tem um **estado** (números) e uma função desenha o palco a partir dele. O GSAP é só o relógio: leva os números de um quadro ao outro, e o desenho acompanha. Assim, os meios do caminho são os mesmos que geraram os GIFs.
- **Onde está:** as cenas em `web/components/tutoriais/cenas/` (um arquivo por tutorial), as peças de desenho em `desenho.tsx` e `pecas.tsx`, o tocador em `PalcoDoPasso.tsx`. A lista e os testes ficam em `web/lib/tutoriais.ts`.
- **Conferido:** 478 imagens (os quadros, dois meios de caminho entre eles, os passos parados e os testes) comparadas pixel a pixel com os SVGs que geraram o Figma. Só sobraram diferenças no desenho de letras (→ e ≈). As durações dos movimentos são iguais.

### O que o Figma não tinha e foi escrito agora (falta o autor revisar)

- **O retorno de cada resposta do teste** e o "Agora no laboratório" dos outros 10 tutoriais. O modelo é o 04. O retorno de quem erra não entrega a certa.
- **"Para quem quiser" aberto** (09.2 e 11.2), com os textos desta ADR.
- **07.3 e 11.3:** o rótulo muda de lado quando a bolinha chega perto da borda ou da fórmula.
- **Celular:** a mesma tela em uma coluna. O texto do palco fica pequeno (cerca de 7 px), e falta um desenho próprio.

### O que mudou no comportamento

- O próximo tutorial só abre depois de **acertar** o teste, como no Figma. Antes bastava responder (ADR-0035, C2).
- **Endereços antigos** levam ao tutorial novo: `pesos` → `peso`, `camadas-e-fios` → `camada`, `como-a-rede-aprende` → `erro`.
- **Progresso:** quem concluiu um tutorial antigo fica com os equivalentes concluídos (o 01 antigo vale do 01 ao 05; o 05 antigo, do 08 ao 11). O passo do meio não é aproveitado.
- **Saíram da lista** os cartões "Também feitos com redes neurais" (Busca por significado e RAG), que não estão no quadro do Figma.
- **"Menos movimento"** no sistema: cada parte aparece já pronta, sem o movimento.

## Revisão 6 (2026-12-28): o aluno manda no ritmo

O autor testou o site: "eu meio que sou obrigado a esperar a animação acontecer". O passo 03.1 levava 23 s e o 10.4, uns 50 s, quase tudo espera para ler. Das três saídas (no clique; toca sozinha com atalho; só mais rápida), ele escolheu **no clique**.

- **Cada clique em Próximo (ou →) mostra uma parte** da cena, e ela para. Uma parte é uma frase: quadros seguidos com a mesma frase tocam juntos (a volta das cores no 11.1 é um clique).
- **Clicar no meio do movimento** leva ao fim daquela parte, sem pular nada.
- **Anterior (ou ←)** volta uma parte. No começo do passo, volta ao fim do passo anterior.
- **O traço do passo**, em cima, enche a cada parte: mostra quanto falta.
- **"Ver de novo"** só aparece no fim e volta à primeira parte. **"Pausar" saiu**, e a regra de 0,3 s por palavra (Revisão 3) deixou de valer.
- Os desenhos são os mesmos. O botão "Pausar" saiu dos 151 quadros do Figma em 2026-12-29.

## Revisão 7 (2026-12-29): "gradiente" também no lab e no quiz

Os tutoriais usam **gradiente** como nome principal, mas o lab e o quiz falavam "culpa". O autor pediu para acertar.

- **Lab:** painel da volta, Modo Foco, legenda, Treinar e bloco Backward pass dizem "gradiente". A explicação curta fica no primeiro cartão da volta: "o gradiente (quanto cada parte pesou no erro)".
- **Quiz:** as perguntas do backward pass dizem "gradiente". Isso troca a decisão de 2026-12 de escrever "culpa (gradiente)" (docs/09).
- **Falta:** a pergunta do peso novo (`treino-passinho`) e o desenho dela (`RetaDoPeso`). Estão sendo reescritos na branch `feat/quiz-polimento`, então a troca é feita lá.
- **"Culpa" continua** só como explicação do gradiente nos tutoriais 09.2 e 10.1, e nos nomes internos do código.

## Consequências

**Positivas**
- Cada tutorial tem uma ideia, e a ordem não usa nada antes de ensinar.
- O exemplo do 05 passa a fechar: 4,00 × −0,50 daria 0,12, não 0,50, e a montagem básica nunca chega a 4,00.

**Negativas / custos**
- Muda a [ADR-0022](0022-tutoriais-com-a-aqua.md) (formato e lista) e a [ADR-0023](0023-sigmoide-em-passos-e-tutorial-01-com-o-lab.md): a conta com o *e* fica recolhida.
- O tutorial deixa de usar os mesmos números do Modo Foco ([ADR-0026](0026-modo-foco.md)).
- O laboratório tem um link para `/tutoriais/sigmoide`: esse endereço continua.

**Riscos e mitigação**
- 11 cartões podem assustar: por isso os grupos e as 3 a 6 telas em cada.
- O 07 tem 6 telas e o 10 tem 5. O 10 ainda tem duas ideias (para que lado e quanto): se pesar no teste com aluno, "para que lado" vai para o fim do 09.

## Defeitos do site antigo (achados na revisão)

Existem na `main` e saem com o código novo, menos o do celular:
- **Tutorial 04:** fios, linhas e neurônios somem ao avançar. Causa provável: o GSAP e a transição CSS `ANIMA` (`visuais.tsx`) disputam a opacidade. Visto no modo dev; falta testar o build.
- **Tutorial 04:** desenha 2 neurônios ligados direto à Saída, e o laboratório recusa essa montagem.
- **Tutorial 03:** diz que a sigmoide é o último passo do Rodar; é o 11 de 12.
- **Tutorial 05:** a conta não acompanha o controle da taxa.
- **Celular:** textos dos desenhos com 4 a 8 px. As telas novas têm o mesmo problema.

## Em aberto (autor)

- Uma analogia **ou** uma conta de apoio por tela serve? A regra 4 do [guia de conteúdo](../07-guia-de-conteudo.md) pede as duas em todo passo técnico; aqui a conta está no palco, e alguns passos ficaram sem analogia.
- A história fica como extra?
- "Gradiente" vira o nome principal também no laboratório e no quiz?

## Quando revisitar

Depois do teste com alunos e quando houver o desenho para celular.
