# ADR-0040 · Quiz com cara de jogo: sons, resposta escondida, pontos por rapidez, cenas entre as perguntas, temas por aba do lab e power-ups

- **Status:** Proposta (autor pediu em 2026-11-27). Os pedidos e as respostas do autor estão em "O que o autor pediu" e "Decisões do autor"; o resto é proposta da IA. Faltam: a forma do resultado da pergunta (P4, no Figma) e outros power-ups (conversa à parte). Nada no Figma nem no código ainda.
- **Data:** 2026-11-27
- **Decisores:** Eduardo (autor), com propostas da IA
- **Muda:** [ADR-0034](0034-quiz-ao-vivo.md), decisão 8 (1000 por acerto, sem bônus de rapidez), a seção C (temas Geral / Só forward / Escolher assuntos) e o resultado da pergunta (pódio de Aquas com um degrau por quantidade de pontos).
- **Usa:** [ADR-0028](0028-aba-da-aqua.md) (as poses da Aqua), [ADR-0037](0037-aba-busca-por-significado.md) (a aba Busca por significado, ainda fora da `main`)
- **Número:** a ADR-0039 existe na branch `feat/busca-por-significado` e ainda não está na `main`; por isso esta é a 0040.

## Contexto

O quiz ao vivo ([ADR-0034](0034-quiz-ao-vivo.md)) funciona, mas ainda parece uma prova e não um jogo. O autor apontou seis coisas:

1. **Quase não tem som.** Hoje só o projetor toca música: `quiz.mp3` em loop durante as perguntas e `results.mp3` no pódio (`web/components/quiz/trilha.ts`). Clicar, entrar na sala, acertar e errar não fazem barulho nenhum.
2. **A resposta fica na tela do aluno.** Depois de enviar, a tela mostra "Você respondeu:" e a resposta em letra grande (`QuizAluno.tsx`, tela D4). O colega do lado olha e copia.
3. **Os pontos fixos tiram a competição.** Acertar vale sempre 1000, rápido ou devagar. O autor quer **voltar atrás na decisão 8** da ADR-0034: quem responde mais rápido ganha mais.
4. **Falta animação entre uma pergunta e outra.** O autor quer cenas de transição no estilo Mario Party. Exemplo dele: 3 erraram e 1 acertou, e a mini-Aqua de quem acertou chuta as Aquas dos 3.
5. **Os temas são fracos.** "Geral" e "Só forward" dividem só o conteúdo do classificador de cores. O autor quer um tema por assunto do laboratório: **Classificador** (a aba Redes neurais, o classificador de cores), **Busca por significado** (a aba da [ADR-0037](0037-aba-busca-por-significado.md), em desenvolvimento) e **Customizado**, em que o professor escolhe o que entra.
6. **Power-ups**, como os dados especiais do Mario Party (dado triplo, dado azarado). A cada N perguntas, o aluno com mais pontos ganha um power-up. O professor decide se tem power-up e de quantas em quantas perguntas eles aparecem.

## O que o autor pediu (2026-11-27)

1. **Efeitos sonoros** além da música: clique, entrar na sala e efeitos em geral.
2. **A tela do aluno não mostra a resposta dele** depois de responder.
3. **Pontos por rapidez:** acertar mais rápido vale mais. (Substitui a decisão 8 da ADR-0034.)
4. **Cenas de transição** entre a pergunta e o resultado, com as mini-Aquas dos alunos. Exemplo: quem acertou chuta quem errou.
5. **Três temas:** Classificador · Busca por significado · Customizado. Saem "Geral" e "Só forward".
6. **Power-ups, ligados ou desligados pelo professor**, que também escolhe de quantas em quantas perguntas eles aparecem. Quem ganha é o aluno com mais pontos. Os dois exemplos do autor:
   - **Dobro ou nada:** se acertar, ganha 2× os pontos; se errar, perde pontos. *(Continua assim: decisão 12.)*
   - ~~**A Aqua bagunceira (atrapalha os outros):** uma Aqua anda pela tela dos outros alunos e troca a ordem das alternativas a cada 5 s, durante 15 s, sem bagunçar demais.~~ *(Trocada pelo "Sua vez!" em 2026-11-30: decisão 24.)*

## Decisões do autor (2026-11-27, segunda conversa)

7. **Pontos: de 500 a 1000.** Responder no primeiro instante vale 1000, no último segundo vale 500, errar vale 0 (a conta do Kahoot, seção 3).
8. **Quem ganha o power-up: uma roleta entre os 3 primeiros.** Muda o pedido 6 ("o aluno com mais pontos"): a roleta sorteia quem ganha entre o 1º, o 2º e o 3º.
9. ~~O power-up é entregue durante a cena de transição e vale para a próxima pergunta. O aluno não guarda nem escolhe a hora.~~ *(Mudou em 2026-11-28: ver a decisão 17.)*
10. **Nenhum som no computador do aluno.** Todos os sons tocam só no projetor; o aluno não ganha botão de mudo.
11. ~~**A Aqua bagunceira age em todos os outros** (todo mundo, menos quem ganhou).~~ *(A bagunceira saiu: decisão 24.)*
12. **Sem power-up, errar não tira pontos; com o Dobro ou nada, tira.** Numa pergunta normal, quem erra fica com 0 naquela pergunta: só deixa de ganhar. O Dobro ou nada é o único jeito de perder pontos: acertou = 2× os pontos, errou = perde pontos. É esse risco que faz dele um power-up de "ou nada". Quem erra com ele perde **500 fixos** (autor, 2026-11-27), e o total nunca fica abaixo de 0. *(Corrigido em 2026-11-27: antes estava escrito que ninguém perde ponto nunca.)*
13. **Os sons são arquivos .mp3 que o autor vai escolher.** Ele cria uma pasta com os arquivos e a IA coloca cada um no seu lugar (em `web/public/sons/`, onde já estão `quiz.mp3` e `results.mp3`).
14. **Outros power-ups (Relógio apressado, Escudo, Espiada) ficam para uma conversa à parte.** Por enquanto, só os dois do autor.
15. **O power-up também é sorteado** (autor: "pra ficar equilibrado, é melhor sortear o power-up"). Quem ganha não escolhe: pode vir um arriscado (Dobro ou nada) ou um de atrapalhar (Aqua bagunceira). Como o Dobro ou nada pode tirar pontos, é a sorte que decide se quem ganhou leva o risco ou a vantagem.
16. **Melhorar as perguntas atuais** (autor: "tá mais pra uma refatoração, isso é o de menos"). Revisar os 18 modelos de pergunta da [ADR-0034](0034-quiz-ao-vivo.md) (texto, alternativas, regras de sorteio). É a parte menos urgente; o que muda em cada uma ainda vai ser conversado.
17. **O power-up fica guardado e o aluno escolhe quando usar** (autor, 2026-11-28; substitui a 9). Ele aparece guardado na tela do aluno, que pode usar ou não. **Só dá para usar durante as transições** (entre o tempo acabar e a próxima pergunta começar); quando ele usa, o power-up vale para a pergunta seguinte. **Antes da pergunta, a tela do professor mostra quem usou** (e qual).
18. **Até duas cenas seguidas** (autor, 2026-11-28). Quando acontecem duas coisas na mesma pergunta (ex.: alguém passou para o 1º e outros dois empataram), tocam as duas cenas, uma depois da outra, com no máximo ~6 s no total.
19. **A tela de quem usou vira uma cena** (autor, 2026-11-30, muda o H3). O power-up guardado fica numa **caixinha no canto da tela do aluno**; ele clica nela para usar na próxima pergunta. No projetor, em vez de só os cartões, toca uma transição: "Mari usou o Dobro ou nada na próxima pergunta!", com a **Aqua de quem usou gigante ao fundo** e as Aquas dos outros alunos olhando para ela **com medo**. Só toca se alguém usou. Desenhado no Figma no passo 12 (PU1b v2, H3a/H3b v2). **Refeito no mesmo dia** (autor: "não curti"): quem usou fica **como um titã na muralha**, gigante atrás de uma muralha com só a cabeça e as mãos por cima, e as outras olham para cima. O autor também cobrou as **animações quadro a quadro** da cena.
20. **A caixinha é um inventário com 3 caixas** (autor, 2026-11-30). Cada aluno guarda até 3 power-ups; as caixas vazias aparecem vazias. Substitui a proposta "no máximo 1" da seção 6.
21. **Com as 3 caixas cheias, a roleta pula o aluno** (autor, 2026-11-30): ela sorteia entre os outros do top 3.
22. **Só 1 power-up por pergunta** (autor, 2026-11-30): depois de usar um, as outras caixas ficam travadas até a próxima transição.
23. **Sem power-up, não usa nada** (autor, 2026-11-30). Para isso valer mesmo com alguém mexendo no DevTools, quem guarda o inventário é a aba do professor (ela já faz a roleta), como já acontece com a correção (`corrigir()` em `professor.ts`). O clique na caixinha só pede "usar a caixa N"; o professor confere e devolve o inventário atualizado. A caixinha na tela do aluno é o espelho dessa lista.
24. **A Aqua bagunceira sai; entra o "Sua vez!"** (autor, 2026-11-30: "ao invés de todo mundo responder a questão, só um vai responder"). Substitui o segundo power-up do pedido 6 e a decisão 11. Quem usa faz **outro aluno, sorteado, responder a próxima pergunta sozinho, antes da turma**:
    - **Quem pode cair:** qualquer aluno na sala, **menos quem usou**.
    - **A pessoa sorteada responde primeiro**; a turma vê a pergunta e espera.
    - **Se ela errar, a turma inteira vê a resposta dela** (no projetor e na tela de cada um). **Se acertar, a turma só fica sabendo que ela respondeu**, sem saber se acertou.
    - **Depois a turma responde.** A pessoa sorteada **não responde de novo**: os pontos dela saem da resposta que deu sozinha.
    - **Dois "Sua vez!" antes da mesma pergunta = duas pessoas sorteadas**, diferentes, uma depois da outra.
    - **A cena no projetor** (no lugar da titã, só para esse power-up): a Aqua de quem usou **empurra a Aqua sorteada para a frente**, para responder. O Dobro ou nada continua com a titã na muralha.
    - Isso também resolve a dúvida da bagunceira em pergunta de conta: o "Sua vez!" vale em qualquer tipo de pergunta (numa de conta, a turma vê o número errado).
25. **Sem música** (autor, 2026-12-02: "temos que tirar a música que toca, tanto no quiz quanto no final"). Sai o `quiz.mp3` (em loop nas perguntas) e o `results.mp3` (no pódio). Ficam só os **efeitos sonoros** das cenas e da roleta. Muda a decisão 13: os arquivos de música foram apagados.
26. **Quem passa a cena é o professor** (autor, 2026-12-02: "quem pula é o host pra ir pra próxima, não é pra ir automático"). A cena toca **uma vez** e para no fim ("o samurai corta e fica no frame final, não fica se repetindo"); **só o idle continua** (quem terminou numa animação em laço, como a festa, a tontura ou o tchau, continua nela). Nada avança sozinho: as cenas de transição, as de quem usou power-up e a roleta esperam o "Próxima" (ou a barra de espaço). Muda a decisão 18: sem o limite de ~6 s e sem a versão curta, cada cena toca inteira.
27. **As telas trocam por um branco** (autor, 2026-12-02: "um fade in pras telas antes de trocar, uma tela branca aos poucos ao invés de aparecer do nada as coisas"). No projetor e no aparelho do aluno.
28. **Os efeitos sonoros são feitos pelo autor no ElevenLabs** (2026-12-02). A IA escreve o texto (*prompt*) de cada som e deixa o código pronto para tocar `web/public/sons/<nome>.mp3` no momento certo. **Estilo** (autor, 2026-12-02): "mais no estilo Animal Crossing, meio nintendista": fofo, aconchegante, com marimba, xilofone, kalimba e apitos de desenho, sem impacto pesado. Os textos descrevem o estilo sem citar o jogo. **Depois de ouvir** (autor, 2026-12-02): ficaram bons só 6 (`roleta_tique`, `roleta_para`, `tita_tremor`, `tita_batida`, `chute`, `akuma_desliza`); no resto, "o cute tá estragando muito, sons muito family friendly". Os textos dos outros 16 passaram a pedir **golpe com peso e acabamento de jogo de console japonês** (*punchy*, *crisp*), sem "cute", "cozy" nem "harmless". **Segunda rodada:** ficaram bons mais 8 (`akuma_golpes`, `tchin`, `corte`, `buraco_racha`, `vitoria`, `voando`, `empurrao`, `akuma_simbolo`). O soco e o nocaute saíram "muito realistas": os textos agora pedem impacto de fliperama, exagerado, de desenho (*cartoon, not realistic*). **Terceira rodada:** mais 6 (`festa`, `powerup_usou`, `buraco_queda`, `escorrega`, `soco_cruzado`, `nocaute`). Faltam 2: `holofote` e `tombo`. O autor pediu o holofote **brilhante, "como se ele fosse a estrela"**, e o tombo **mais de jogo de console** ("tá muito realista ainda"): textos refeitos. Conferido na prévia das cenas (o `play` espiado, com o relógio do GSAP andando à mão): cada cena dispara os seus sons na ordem do roteiro (samurai: corte, tchin; chute: chute, voando, vitória; empurrão: empurrão, holofote; escorregar: escorrega, tombo; empate: soco, nocaute). O `tombo` chegou (21 de 22). O holofote "tá muito mágico": o texto agora pede o refletor de show com um ataque de metais, sem brilho mágico. **A prévia ficava muda:** ela começava a cena sozinha ao abrir, e o navegador só deixa tocar som depois de um clique na página (*autoplay policy*). Agora a prévia espera um clique ("▶ Tocar … com som"); conferido no navegador, o chute, o voando e a vitória tocaram. No quiz de verdade isso não acontece: o professor clica em "Abrir sala" e em "Começar" antes de qualquer som.
29. **As cenas ficam ~2 s mais longas** (autor, 2026-12-02: "se for pra deixar uns 2 segundos mais longo, beleza"). Os desenhos não mudam: o tempo a mais é **suspense antes do golpe**, com os laços que já existem. O fim já não precisa de tempo, porque a cena fica parada esperando o professor (decisão 26).
30. **O buraco (C3) de outra perspectiva** (autor, 2026-12-04: "refaz a animação do buraco de outra perspectiva.. tá ruim.."). **Primeira tentativa, recusada:** a câmera descendo junto, de lado, pelo poço ("não curti"). **Agora: vista de cima, meio de lado** (autor: "quero uma visão mais dinâmica, vista mais de cima, meio de lado"), a **vista de três quartos** (*three-quarter view*) dos RPGs em pixel: o piso aparece como chão liso, com a parede de trás em cima; cada Aqua mostra o topo (a cor mais clara) e a frente com os olhos, com uma sombra embaixo. A rachadura nasce no meio da frente e corre pelos dois lados **no formato do buraco que vai abrir**, até se fechar atrás, com umas rachadinhas curtas saindo dela; todo mundo olha para baixo com medo. O piso some e fica a boca do buraco, com o mesmo contorno da rachadura (preta, com a parede de dentro do lado de lá em camadas); elas ficam um instante no ar e caem **para longe**: caem retas, sem girar, ficam menores e vão para o meio do buraco, se debatendo (um bracinho mais alto que o outro). A profundidade vem de **desenhos menores com o mesmo pixel** (regra da Aqua: um tamanho de pixel só), não de zoom. Quando chegam lá embaixo, um puf de poeira e a tela treme; no fim, **um corte para perto** (*cut*): o fundo do buraco, elas amontoadas, de olhos em X, com estrelinhas girando, e a luz lá de cima no chão. ~6,3 s. Os apelidos não aparecem na queda. **Figma:** seção "ADR-0040 · Buraco v3 · vista de cima, meio de lado (a aprovar)", quadros-chave K1 a K7. **Revisão do autor (2026-12-04):** não gostou do K4 (girando, com riscos) nem da rachadura em zigue-zague do K2, e pediu o piso liso, sem as linhas das lajotas ("acho que não acrescenta profundidade"). Refeito: piso liso, a rachadura no contorno do buraco, a queda reta sem giro e sem riscos (no K5 também). **Aprovado pelo autor (2026-12-04) e feito no código.** Como ficou: o chão e cada Aqua são **camadas do palco inteiro** (183 x 63, como a titã da muralha), desenhadas quadro a quadro em `animar-aqua-quiz.py` (`buraco34_*`): o chão (parado, racha em 16 quadros, as rachadinhas, afunda 2 quadros e vira buraco, o puf no fundo, e o fundo do buraco com as estrelinhas em laço); cada lugar do piso tem a sua Aqua (parada, com medo tremendo, caindo em 52 quadros) e cada uma tem o seu lugar na pilha. Os tempos: racha em 0,6 s, as rachadinhas em 1,6 s, o chão some em 3,3 s, chegam no fundo em 5,0 s (tremor e o som do tombo), o corte em 5,3 s; a cena dura 6,3 s e depois só as estrelinhas giram, até o professor clicar em Próxima. Os apelidos ficam embaixo de cada Aqua, no piso, e somem quando o chão some. O topo da Aqua vista de cima é a cor do aluno 45% mais clara. A primeira da fila fica no meio de trás e as outras se espalham, para o palco não ficar torto com poucos alunos. Os quadros-chave do código foram conferidos pixel a pixel com os do Figma; no K5 saíram os pedacinhos do piso (para ficar igual ao K4, sem eles) e no K7 as estrelinhas estão no lugar do primeiro quadro do laço (os dois quadros foram atualizados no Figma). A faixa quadro a quadro (83 quadros, um a cada 1/30 s, sem os repetidos e sem o tremor do medo) está no Figma em vetor, na seção do buraco v3, embaixo dos quadros-chave: o plugin só aceita imagem de alguns sites, então cada quadro vai como desenho (svg), com o fundo repetido copiado e só o que muda por cima. A faixa antiga do buraco ("Quadros · C3 · ninguém acertou (buraco)") foi apagada da seção CENAS. Ela ficou como arquivo PNG, para o autor arrastar para a seção se quiser.
31. **A cutscene da final disputada: descartada** (autor, 2026-12-04: "não curti, desfaz essa cena final.. tanto no Figma quanto no projeto, descarta essa ideia"). Era uma cena de transição de ~15 s antes do pódio, só quando o 1º e o 2º terminassem com até 1000 pontos de diferença: o 2º avançava pulando de pose congelada em pose congelada e o 1º esperava parado e finalizava com um soco, em tela cheia. Chegou a ter quadros-chave no Figma e código, e saiu tudo: os quadros-chave foram apagados do Figma, e a cena, a regra (`finalDisputada`) e os sons `final_*` saíram do código. O fim do quiz continua indo direto para o pódio. Do mesmo pedido ficou só o som do chão desabando no buraco (`buraco_desaba`, decisão 30).
32. **Só dois power-ups, e o Dobro sem resposta conta como erro** (autor, 2026-12-04: "deixa só esses 2 power-ups"; "sim, ainda é −500"). O jogo fica com o **Dobro ou nada** e o **"Sua vez!"**; não entram outros. Quem está no Dobro ou nada e **não responde** a tempo perde os mesmos 500 de quem erra (o total nunca fica abaixo de 0). O código já fazia assim (`professor.ts`, quem não respondeu passa por `pontosComPoder` como erro).
33. **Menos texto nas telas** (autor, 2026-12-04, depois do teste completo: "nossa SIM! concordo, tem muito texto, arruma isso no figma no código"). Regra: cada tela fica com o essencial; o que a tela já mostra (os botões, a cena, o número) não ganha frase explicando. **Aluno:** sai "A pergunta está no projetor. Aqui você responde."; nas alternativas não há título (as letras dos botões bastam); saem "Clique numa resposta. Não dá para mudar depois." e a dica da conta ("Use vírgula e arredonde…"; o campo já mostra 0,00); o rótulo do campo fica só para o leitor de tela (*sr-only*, escondido na tela) porque o título já diz o que digitar; o resultado fica "Certo!", os pontos e "1º lugar · 560 pontos" (saem "Você respondeu… quanto mais rápido, mais pontos", "a certa era…" e "Olhe o projetor para ver a conta": a conta fica no projetor, decisão 10); "Resposta enviada ✓" sem os parágrafos; no "Sua vez!", os selos ficam "! Sua vez: você responde primeiro" e "Vez de Theo", sem a explicação da regra; o cartão do power-up diz só o efeito ("acertou ×2 · errou −500" / "um colega sorteado responde antes da turma"); a tela "Você ganhou um power-up!" ficou menor para os botões caberem sem rolar num notebook pequeno (982 × 682). **Projetor:** saem os rodapés ("Quando quiser, clique em Próxima…", "No computador, cada aluno vê só…"); o placar fica "PLACAR", sem a legenda e sem "Acertar vale de 500 a 1000"; a contagem fica "Prepare-se!" e "Alternativas · 20 s", sem "3 · 2 · 1 · já!"; as cenas perdem o subtítulo que narra o que se vê ("O chão some…", "Quem errou escorrega", "… festa", "vai passar…", "Agora o 1º lugar é de…", "Socam ao mesmo tempo") e ficam só os que trazem número ou nome que a cena não mostra ("3 erraram · 1 não respondeu", "Lu e Kaká, com 6350 cada"); o power-up usado vira "Acertou ×2 · errou −500" e "Theo responde primeiro"; na roleta, "Guardado com Theo"; na vez do sorteado, "Vez de Theo". **Figma:** as telas das seções HOST v2 e ALUNO v2 foram atualizadas do mesmo jeito (e os "a Mari", "o Theo" antigos dos títulos saíram).
34. **O pódio com as Aquas (aprovado e no código em 2026-12-06: "depois vc pode fazer o pódio, no código")** (autor, 2026-12-04: "Pódio com as Aquas", o 1º item da lista de polimento). O pódio era só três blocos com nome e número, sem as Aquas: é o fim do jogo e não tinha festa. **Proposta, no Figma** (seção HOST v2, fileira nova embaixo, "HOST · P5 v3 pódio com as Aquas", quadros-chave K1 a K4): quando o quiz acaba, o pódio toca sozinho uma vez (~2,4 s), como as cenas, e depois fica em laço. K1: o degrau do 3º sobe do chão e a Aqua dele cai em cima (som `pulo`); K2: o do 2º, igual, e a Aqua pousa amassando; K3: uma pausa curta (suspense) e o degrau do 1º, o mais alto, sobe, e a Aqua cai lá do alto; K4: ela pousa e começa a **festa** com confete (som `festa`), em laço, e o 2º e o 3º pulam **comemorando**, em laço. Cada Aqua tem a cor do aluno (a mesma das cenas). No degrau, só a posição; embaixo de cada degrau, só o apelido e os pontos (decisão 33: sai o "9 de 10"). As perguntas que a turma mais errou ficam embaixo, rolando a página. Empate (raro): as Aquas empatadas dividem o degrau, lado a lado. Movimento reduzido: o pódio aparece pronto, parado. As animações são as que já existem (`comemora`, `festa`); o degrau subindo e a queda são do GSAP. **No código** (`Podio` em `QuizProfessor.tsx`, medidas do K4: degraus de 260 px com 280, 200 e 140 de altura, a Aqua com 210 px, os pés no alto do degrau): a timeline do GSAP sobe cada degrau (0,35 s), a Aqua cai (`podio_cai`, esticada com os bracinhos para cima) e, ao pousar, toca `pulo` e troca para `podio_pousa` (amassa e volta, 9 quadros); quando a 1ª pousa, `festa` para ela e `comemora` para as outras, com o som `festa`. As duas animações novas estão no gerador (`animar-aqua-quiz.py`). Saiu a frase sobre empate, que não está no Figma.
35. **A tela do aluno com a Aqua dele ao lado (aprovada pelo autor em 2026-12-06)** (autor, 2026-12-06, com um print de jogo de tabuleiro como referência: o personagem de um lado, as perguntas do outro e os itens em cima). O pódio fica para depois. **Proposta, no Figma** (seção nova "ADR-0040 · ALUNO v3", embaixo da ALUNO v2, telas J1 a J6, 1440 × 900, no computador): a tela é dividida em duas. **À esquerda**, num fundo claro na cor do aluno, fica a **Aqua do aluno, grande e na cor dele** (a mesma do projetor; resolve a Aqua teal no aluno e colorida no projetor), num palco redondo. Embaixo dela vai a **placa** com lugar, apelido e pontos. **Em cima**, acima da Aqua, ficam as **3 caixas de power-up**: apagadas durante a pergunta e acesas nas transições (é quando dá para usar). **Quando dá para usar, as caixas ganham um destaque** (autor, 2026-12-06: "deixa um highlight quando o aluno puder usar"): de leve e combinando, com **borda em gradiente** (3ª versão: a 1ª, amarela e forte, foi demais; a 2ª, contorno fino translúcido, ficou leve demais). É uma bandeja clara em volta das 3 caixas (J4, J5, J6) com borda de 3 px em gradiente: a cor do aluno, depois o teal da Aqua e depois o roxo, com um brilho suave na cor do aluno. No código: `border` transparente com `background` em duas camadas (miolo claro em `padding-box` e o `linear-gradient` em `border-box`), e o brilho pulsando bem devagar com o GSAP. Com movimento reduzido, fica parado. Durante a pergunta (J1–J3) não há destaque. **À direita** ficam as alternativas grandes, ou o resultado. A Aqua reage a cada momento: J1 olha para as alternativas; J2 com o Dobro ativo, o palco fica laranja, aparece um ×2 em cima da Aqua e o selo fica em cima das alternativas; J3 resposta enviada, ela espera olhando para cima, com bolinhas de pensamento, e a resposta não aparece; J4 certo, fundo verde e a Aqua pulando de **festa** com confete; J5 errado, fundo rosado e a Aqua cabisbaixa (amassada, olhos para baixo, bracinhos baixos); J6 ganhou power-up, a caixa vazia acende com o novo power-up e brilhinhos, e a Aqua olha para cima com o bracinho levantado. Os textos são os mesmos da decisão 33 (no certo, só "Certo!" e "+960": o lugar e os pontos já estão na placa). Num celular em pé, a Aqua sobe para cima das perguntas, menor. As três formas de responder usam o mesmo molde; só o lado direito muda (autor, 2026-12-06: "e se for pra digitar um número?"). **J1** tem as alternativas. **J1b, digitar um número** (era a D3b): o título ("Digite a soma da Saída"), o cartão da mini-rede com a Saída tracejada e "?" ("a sua resposta entra aqui") e, embaixo, o campo grande e o Enviar lado a lado. **J1c, escolher na linha** (era a D3c): o título ("A linha neurônio 1 → Saída deve…"), a mini-rede com a linha destacada em teal ("esta linha") e os 3 botões lado a lado: ↑ Subir, ↓ Descer, = Não mudar. Saem as frases "A pergunta está no projetor…", "Use vírgula…" e "Clique numa opção…" (decisão 33). **Sua vez!** (autor, 2026-12-06: "faltou a tela de quem usou o Sua vez e na tela do aluno mostre espere tal tal responder"), segunda fileira da seção: **J7, quem usou** — a caixa do Sua vez! fica vazia (foi usada), a Aqua dele dá tchau (a animação `empurra_acena` da cena), um selo pequeno "! Você usou o Sua vez!" e, à direita, **"Espere Malu responder"** com a Aqua da sorteada pequena, na cor dela, nervosa debaixo do holofote (`nervosa` + o holofote da cena), e o nome embaixo. **J8, a turma** — igual, sem o selo e com a Aqua do aluno parada olhando para o lado: "Espere Malu responder" troca o "Vez de Malu" (SV2). **J9, a sorteada** — o lado esquerdo vira o palco dela: a Aqua da sorteada, grande, nervosa debaixo do holofote (sem o palco redondo; o chão é a poça de luz), fundo no tom da cor dela, e à direita o selo "! Sua vez: você responde primeiro" em cima das respostas. As telas do erro dela (SV3, a resposta riscada) e do fim seguem o mesmo molde depois da aprovação. **No código (2026-12-06):** `LadoDaAqua.tsx` (as caixas, a Aqua na grade 30 x 24 inteira, o palco, o holofote e a placa), `Inventario` novo em `PowerUps.tsx` (a bandeja com a borda em gradiente pulsa com o GSAP) e as telas em `QuizAluno.tsx`. As animações novas da Aqua (`aluno_olha`, `aluno_espera`, `aluno_triste`, `aluno_ganhou`) são quadro a quadro, geradas por `animar-aqua-quiz.py`; a festa, o tchau (`empurra_acena`) e a nervosa são as das cenas. A placa guarda o lugar e os pontos do último resultado (`placa` no estado do aluno). Testado no navegador com o professor e 2 alunos (J1, J1b, J2, J3, J4, J5, J6, J7, J9 e a vez da turma depois do erro), em 1440 × 900 e 1156 × 682. **Aqua fluida (autor, 2026-12-06: "tem só uns 3 a 4 frames dela piscando… quero FLUIDO"):** os laços do aluno (`aluno_olha`, `aluno_espera`, `aluno_triste`, `aluno_ganhou`) foram refeitos com várias partes mexendo em tempos diferentes: a respiração em 3 etapas (estica, normal, amassa), cada bracinho balançando no seu ritmo (senoides com fases diferentes, o laço fecha sem pulo), os olhos olhando em volta e a piscada em etapas (aberto, meio, fechado, meio, aberto). Antes: 3 a 4 desenhos por volta; agora 18 a 21 (o triste, mais parado de propósito, 7). Prévias em GIF mandadas ao autor (a aprovar).
36. **O projetor mostra se quem foi sorteado no "Sua vez!" acertou ou errou** (autor, 2026-12-06, junto com a aprovação da 35: "se a pessoa que está sob efeito do sua vez! errar ou acertar tem que mostrar na tela do professor"). Muda a decisão 24, em que no acerto a turma só sabia que ela "respondeu". **No Figma** (seção HOST v2, fileira nova embaixo do pódio): **P3v, o momento** — quando a sorteada responde, um cartão grande aparece por cima da pergunta (com um véu branco) por 2 s: a Aqua dela de **festa** e "Theo acertou!" em verde, ou a Aqua **triste** e "Theo errou" em vermelho, com "agora é a vez da turma" embaixo. Depois o cartão some e vira o selo. **P3u v2, acertou** — o selo fica verde: "✓ Theo acertou: respondeu C · agora é a vez da turma", com a Aqua de festa, e **a alternativa que ela escolheu fica verde com "✓ Theo"** (autor, 2026-12-06: "mesmo se ele acertar mostrar qual ele escolheu"). A turma vê a resposta certa e pode copiar: o autor escolheu assim de propósito (o Sua vez! vira uma dica para a sala quando a sorteada acerta). **P3t v2, errou** — o selo fica vermelho: "✗ Theo errou: respondeu B · agora é a vez da turma", com a Aqua triste, e a resposta dela continua riscada. Como o projetor fica coberto por 2 s, **o relógio da turma só começa depois do momento** (os pontos pela rapidez contam a partir daí). Som: `vitoria` no acerto (o mesmo da cena); no erro, sem som novo. **Aprovado e no código (2026-12-06):** `SalaDoProfessor.passarVez` abre o `momento` (quem, acertou ou errou, até quando: `MOMENTO_MS` = 2 s); o relógio da vez seguinte começa depois dele e os alunos só recebem a vez nova quando ele acaba (no `tique`); ninguém responde durante o momento. No projetor (`PerguntaAoVivo`): `MomentoDaVez` (o cartão de 640 × 420 com a Aqua de festa ou triste, por cima de um véu branco), `SeloDoQueDeu` (verde ou vermelho) e a alternativa de quem acertou em verde com "✓ Mari" (fora das alternativas, um selo verde no rodapé); som `vitoria` no acerto. A tela dos alunos continua dizendo só "Mari respondeu" no acerto: quem vê a resposta é o projetor. Testado no navegador com 3 alunos (o caso do acerto); o erro, só nos testes.
37. **A roleta desliza** (autor, 2026-12-06: "a seta e a border selecionada só está teleportando, faça ela se movendo usando gsap"). Nas duas roletas (H1 quem ganha, H2 qual power-up) a borda e a seta viraram um **marcador** só, por cima dos cartões, que a timeline do GSAP move de um cartão para o outro: fica parado um instante no cartão (o fundo acende, tique), desliza até o próximo e, no último passo, desacelera e para (som de parar). A luz agora **vai e volta** pelos cartões (1º, 2º, 3º, 2º, 1º…), para o marcador não atravessar a tela do último para o primeiro; na roleta do power-up ele também muda de cor no caminho (a cor de cada power-up). Movimento reduzido: o marcador já aparece no cartão sorteado. **Ajustes (2026-12-07):** a tela do autor tinha ~1190 px e os cartões quebravam de linha, com o marcador fora do lugar. Agora os cartões encolhem com a tela (1ª roleta `min(340px, 26vw)`, 2ª `min(440px, 30vw)`, com um mínimo), o marcador mede o cartão na hora de ir para ele (largura e altura também) e, se a janela muda de tamanho, volta para cima do cartão sorteado.
38. **Chute sem ninguém que errou** (autor, 2026-12-07: "quando a turma não responde e só um acerta"; escolheu "não chuta, comemora"). Antes, só um acertou e o resto não respondeu: ela chutava o ar e parava em cima de quem dormia, com os apelidos um em cima do outro. Agora, sem ninguém que errou, ela entra andando e comemora ao lado de quem está dormindo (`soDormiram` em `cenas.tsx`, 3,4 s). E no chute normal, com quem dormiu na fila, ela comemora onde estava quem errou, sem passar por cima de quem dormiu. O som `passo` foi trocado pelo arquivo novo do autor.
39. **As perguntas revistas** (autor, 2026-12-11, depois da varredura em [docs/09-perguntas-do-quiz.md](../09-perguntas-do-quiz.md)). **A dúvida da Aqua sai do quiz** ("definitivamente sai"): só "É azul!" e "É laranja!", abaixo de 0,50 é azul e acima é laranja; o sorteio fica a pelo menos 0,05 do meio. A faixa da dúvida continua na aba da Aqua do lab ([ADR-0028](0028-aba-da-aqua.md)). **O forward pass inteiro ganha o tempo de conta** (60 s), mesmo sendo alternativa. **A sigmoide virou pergunta teórica** (`sigmoide-teoria`, no lugar de `sigmoide-valor`, que pedia separar 0,55 de 0,52): o que ela faz, onde fica e o que sai com soma 0, bem positiva ou bem negativa. **"Culpa" vem com o nome técnico:** "culpa (gradiente)". Consertado o "porquê" do mais forte/mais fraca, que dizia "subir" quando a linha descia, e a dica do verde, que falava em dúvida. **Perguntas dissertativas ficam para uma feature futura**; até lá vale a ADR-0034 (o "por quê?" é alternativa com o motivo). **Próximo:** perguntas mais visuais, em que as alternativas são desenhos (exemplo do autor: "qual destas 4 redes dá perto de 0?"); as ideias A a H estão no doc 09, esperando a escolha do autor e o Figma. As 3 perguntas de decoreba de cor saem quando elas chegarem. **Depois (autor, mesmo dia):** sem a dúvida, o termômetro passou a **entregar a resposta** ("a bolinha fica mais perto do laranja, o aluno nem precisa ver o número"). A IA procurou o mesmo problema nas outras: o "maior ou menor?" também entrega, e a cor da Entrada engana no forward pass inteiro (a rede sorteada não foi treinada). Desenhado no Figma, seção "PERGUNTAS VISUAIS" (381:113): duas opções para a Saída (S1 "qual número pode ter saído?", S2 "o fim da rede, a resposta escondida"), a tela das 4 redes (R1 projetor, R2 aluno) e o erro sem termômetro (E1 "qual rede errou menos?"). **Aprovado pelo autor (2026-12-11: "boa melhorou!") e feito no código.** As telas foram para as seções certas: S1, S2, R1 e E1 na HOST (fileira 1, depois da P3u) e a R2 na ALUNO (fileira 2, depois da J1c); a seção "PERGUNTAS VISUAIS" foi apagada. O autor não escolheu entre S1 e S2: **as duas entraram**, no lugar do `saida-diz`. **No código:** quatro modelos novos em `perguntas.ts`. `saida-qual-numero` (S1): a Aqua disse um lado; as alternativas são um número do lado certo, um do outro lado, um acima de 1 e um abaixo de 0 (a sigmoide nunca sai de 0 a 1). `saida-fim-da-rede` (S2): os dois neurônios do meio com o que passaram e os pesos até a Saída escondida; com números redondos (de 0,2 a 1,0 e pesos de meio em meio) para a conta sair de cabeça; a soma fica a pelo menos 0,25 do zero (a resposta fica longe de 0,50); às vezes a ReLU apagou um deles (0,00); A é sempre "É azul!" e B "É laranja!", com o quadradinho da cor. `forward-qual-rede` (R1 e R2): "Qual rede dá perto de 0?" (ou de 1); a certa tem soma de pelo menos 1 para o lado pedido; as erradas são a pegadinha da ReLU (a linha forte, de peso 2, sai de um neurônio apagado), a que se anula (soma 0, 0,50 cravado) e a que vai para o outro lado; ganha o tempo de conta (60 s). `erro-qual-errou-menos` (E1, no lugar do `erro-maior-menor`): 4 cartões com o certo (a cor e "laranja (1)"/"azul (0)") e o que a rede deu; a certa tem o menor erro com 0,05 de folga, e **não é nem o menor nem o maior número** (há sempre uma isca com o certo trocado e o número "melhor"). As alternativas ganharam um campo `desenho` (`fim-da-rede` ou `erro`); quando há desenho, o projetor mostra os 4 cartões em 2 colunas na largura toda (R1, E1) e o aluno toca no cartão (R2). Os desenhos estão em `DesenhosDasOpcoes.tsx`, com as medidas do Figma (cartão 590 × 225, neurônios r 31 em 30% da largura e 31%/70% da altura, Saída r 38 tracejada em 76%, linha de 1,5 + 2,5 × |peso|). Na correção e no "Sua vez!", a resposta desenhada aparece como a letra com a conta ("C (0,90 × −2,00 + 0,20 × +0,50)"). As 3 perguntas de decoreba de cor continuam até chegarem mais perguntas visuais para os mesmos assuntos.

## Proposta da IA (a alinhar)

### 1. Sons

| Momento | Onde toca | Som |
|---|---|---|
| Aluno entra na sala | projetor | "plim" curto (um por aluno, com intervalo mínimo para 30 entradas seguidas não virarem barulho) |
| Contagem 3, 2, 1 antes da pergunta | projetor | três bipes e um mais agudo no "já" |
| Últimos 5 segundos | projetor | tique-taque |
| Todos responderam / tempo acabou | projetor | gongo |
| Cena de transição | projetor | os efeitos da cena (chute, queda, festa) |
| Revelar quem acertou e quem errou | projetor, junto da cena | "acertou" alegre / "errou" grave, curtos |
| Power-up sorteado | projetor | roleta e "ding" |

- **Todos os sons tocam só no projetor** (decisão 10). Numa sala com 30 computadores, um som em cada um vira bagunça. O projetor continua com o botão de mudo que já tem.
- **Os sons são .mp3 escolhidos pelo autor** (decisão 13), em `web/public/sons/`.
- **O navegador só deixa tocar som depois de um clique** (*autoplay policy*). O professor clica em "Começar", então o projetor já libera o som.

### 2. Resposta escondida no computador do aluno

- **Na hora do clique**, todos os botões ficam iguais (cinza, desligados). O escolhido **não** ganha destaque.
- **A tela "Resposta enviada"** mostra só "Resposta enviada ✓" e a Aqua pensando. Sai o "Você respondeu: X".
- **Nas perguntas de digitar**, o número aparece no campo enquanto o aluno digita (não tem como evitar), mas some assim que ele envia.
- **A resposta dele volta na tela do resultado** (D5), quando o tempo já acabou e não dá mais para copiar: "Você respondeu B · a certa era C".
- **Sobra uma brecha:** o colega pode olhar **enquanto** o aluno escolhe. A Aqua bagunceira (seção 6) e as alternativas numa ordem diferente em cada computador ajudariam, mas a ADR-0034 decidiu a **mesma ordem em todos**, porque o aluno responde pelas letras do projetor. Isso continua; quem muda a ordem é só o power-up.

### 3. Pontos por rapidez

- **Proposta: a conta do Kahoot.** Acertou = de **500 a 1000**, conforme o tempo. Quem responde no primeiro instante leva 1000; quem responde no último segundo leva 500. Errou = 0.
  - `pontos = round(1000 × (1 − (tempo gasto ÷ tempo da pergunta) ÷ 2))`
  - Ex.: pergunta de 20 s, respondeu em 4 s → 1000 × (1 − 0,2 ÷ 2) = **900**.
- **Quem mede o tempo passa a ser a aba do professor.** Hoje o computador do aluno conta os segundos e manda junto. Com pontos valendo, quem abrir as ferramentas do navegador pode mandar "0 s". A aba do professor marca a hora em que mandou a pergunta e a hora em que a resposta chegou. O atraso da rede (*latência*) fica em décimos de segundo, pouco perto de 20 s.
- **O resultado da pergunta (P4) precisa mudar.** Hoje o pódio tem um degrau por quantidade de pontos (3000, 2000, 1000, 0) e quem empata fica no mesmo degrau. Com pontos quebrados (900, 1640, 2780…) quase ninguém empata e os degraus não funcionam mais. Ideia: as Aquas viram uma **fila por posição** (1º na frente) e a cena de transição (seção 4) mostra quem passou quem. A forma vai para o Figma.
- O "+1000" do placar vira "+900", "+640"…

### 4. Cenas de transição (estilo Mario Party)

Entre "o tempo acabou" e o resultado, o projetor mostra uma cena curta com as mini-Aquas de todos os alunos (cada uma com a sua cor e o apelido em cima, como no pódio de hoje).

```mermaid
flowchart LR
    A[Contagem 3, 2, 1] --> B[Pergunta]
    B --> C[Tempo acabou]
    C --> D[Cena: quem acertou x quem errou]
    D --> E[Resultado e a conta certa]
    E -->|a cada N perguntas, se ligado| F[Hora do power-up]
    E --> A
    F --> A
```

**A cena muda conforme o que aconteceu** (é o que deixa ela divertida de ver de novo):

| Situação | Cena |
|---|---|
| Só 1 acertou, os outros erraram | o exemplo do autor: a Aqua de quem acertou chuta as dos outros para fora da tela |
| A maioria acertou, poucos erraram | as Aquas que acertaram pulam, e as que erraram escorregam e caem |
| Todos acertaram | festa: todas pulam juntas, confete |
| Ninguém acertou | um buraco se abre e todas caem |
| Quem não respondeu | a Aqua dele está dormindo e fica para trás |
| O 1º lugar mudou | a Aqua nova passa a antiga, que fica com os olhos > < |

- **Dura uns 4 a 6 segundos**, e o professor pode pular (botão "Pular" ou a barra de espaço).
- **Com muitos alunos** (30 Aquas não cabem com o chute bem visível): a cena mostra até ~12 Aquas, priorizando quem acertou mais rápido e quem errou estando no topo; o resto vira "+18".
- **Só no projetor.** O computador do aluno mostra o resultado dele (seção 2).
- **Desenho:** a Aqua precisa de **quadros novos**: chute, ser chutada (voando e girando), escorregar, cair, comemorar em grupo. Seguem as regras de sempre: sem boca, olhos mudam com a reação, bracinhos curtos, um tamanho de pixel só, animada quadro a quadro, com o GSAP só como relógio. Os quadros e as cenas vão para o **Figma antes do código**.
- **Movimento reduzido** ([ADR-0011](0011-acessibilidade-e-movimento.md)): se o sistema pede menos movimento (*prefers-reduced-motion*), a cena vira um quadro parado com "3 acertaram, 1 errou".

#### Mais cenas (pedido do autor em 2026-11-28; as ideias da IA estão a escolher)

- **Samurai (pedido do autor):** quando alguém **ultrapassa** outro no placar. As duas Aquas ficam paradas, uma de frente para a outra; a de trás some (fica só um contorno, o "rastro"), um risco branco corta a tela na diagonal e a tela pisca; ela aparece do outro lado, de costas, guardando a espada ("tchin"). A plaquinha de posição da que foi ultrapassada ("1º") se parte ao meio e cai. **Nada acontece com a Aqua:** quem leva o corte é a plaquinha (a turma é de escola).
- **Ideias da IA (o autor escolhe quais entram):**

| Cena | Quando toca | O que acontece |
|---|---|---|
| **Corrida** | quase todos acertaram | as Aquas correm numa pista; quem ganhou mais pontos anda mais e passa as outras |
| **Em chamas** | alguém acertou 3 seguidas | a Aqua ganha chamas de pixel em volta: "Theo está em chamas!" |
| **Nuvem de chuva** | um aluno errou sozinho (todos os outros acertaram) | uma nuvenzinha chove só em cima dele; mais leve que o chute |
| **Cabo de guerra** | empate no 1º lugar | as duas puxam uma corda; ninguém ganha, a corda arrebenta no meio |
| **Catapulta** | quem mais subiu de posição | a Aqua é lançada de baixo do placar até o lugar novo |
| **Moeda do Dobro** | resultado do Dobro ou nada | uma moeda gira: "×2" se acertou, "−500" se errou |
| **Foguete** | a resposta mais rápida da pergunta | a Aqua sai num foguetinho com o tempo dela ("1,2 s!") |

- **Empate (pedido do autor, 2026-11-28): o contra-ataque cruzado** (*cross counter*, o golpe clássico dos animes de boxe). Quando dois alunos ficam com o **mesmo total**, as duas Aquas, de luvas, socam ao mesmo tempo e cada luva acerta a outra; ninguém ganha e as duas continuam dividindo a posição. Os pontos andam de 10 em 10 (500, 510 … 1000), então empate é raro, mas acontece.
- **Qual cena toca quando acontecem duas coisas na mesma pergunta** (pergunta do autor: "4 alunos, um passou para o 1º e outros 2 empataram, qual usar?"). **Proposta da IA: toca uma cena só, a do acontecimento mais perto do 1º lugar.** A ordem:
  1. o que acontece com a turma toda: festa (todos acertaram) ou buraco (ninguém acertou);
  2. o 1º lugar: samurai (alguém passou para o 1º) ou contra-ataque (empate no 1º);
  3. só 1 acertou: chute;
  4. ultrapassagem ou empate mais para baixo no placar (samurai ou contra-ataque, com a posição de quem está mais alto);
  5. as outras (escorregar e as ideias que entrarem).
  - **No exemplo do autor:** alguém passou para o 1º e dois empataram em 3º → o **samurai** é o mais importante (envolve o 1º). Se fosse o contrário (empate no 1º e alguém passou o 3º), o mais importante seria o **contra-ataque**.
  - Uma cena não repete duas perguntas seguidas; se repetiria, toca a próxima da lista.
  - **Decidido pelo autor (decisão 18): até duas cenas seguidas**, no máximo ~6 s no total. Entram as duas mais altas da lista acima, de tipos diferentes.
  - **Proposta da IA para os detalhes:** a mais importante toca **por último**, como o fechamento (no exemplo: primeiro o contra-ataque do 3º, depois o samurai do 1º). Se as duas passarem de 6 s, a primeira toca na versão curta (só o golpe, sem o tempo "em guarda"). O botão "Pular" pula as duas.

#### Como as cenas são animadas (e quanto dá de trabalho)

- **Cada pose é uma lista de quadradinhos** (as células da grade 30 × 24), como a Aqua do site já é hoje (`aqua-animada.tsx`). Desenhar no SVG é só pintar retângulos.
- **O GSAP é só o relógio** (regra do autor): uma *timeline* troca qual quadro aparece, move a Aqua de um lugar para outro (`x`, `y`) e faz os efeitos simples: o risco do samurai cresce de 0 até a largura toda (`scaleX`), a tela pisca de branco por 0,1 s, a câmera treme alguns pixels (*screen shake*), o teleporte é a Aqua mudar de lugar de uma vez, sem caminho.
- **O trabalho grande é uma vez só:** um componente de palco que recebe "atores" (uma Aqua, a cor, a sequência de quadros e o caminho) e monta a *timeline*. Depois disso, **cada cena nova é só dados**: quais quadros, para onde cada Aqua vai e quando. O que custa mais é **pose nova** (desenhar no Figma e virar células); o samurai pede umas 4 (parada com a espada, sumindo, de costas guardando a espada, a plaquinha partida).
- **Movimento reduzido:** toda cena tem um quadro parado que resume o que aconteceu ([ADR-0011](0011-acessibilidade-e-movimento.md)).

### 5. Temas por aba do laboratório

A tela "Criar sala" passa a ter três cartões:

| Tema | O que entra | Quando aparece |
|---|---|---|
| **Classificador** | os 10 assuntos de hoje (Entrada, Saída, Pesos, Soma ponderada, ReLU, Sigmoide, Forward pass, Erro, Backward pass, Treino) | já |
| **Busca por significado** | os assuntos da aba da [ADR-0037](0037-aba-busca-por-significado.md) | só quando a aba estiver na `main` (até lá o cartão aparece apagado, com "Em breve", como no lab) |
| **Customizado** | o professor marca os assuntos que quer, de qualquer tema, agrupados por aba ("Classificador: ☑ ReLU ☑ Sigmoide…", "Busca por significado: ☑ Tokens…") | já, só com o Classificador |

- **"Só forward" vira um Customizado** com os assuntos 1 a 7 marcados. Ninguém perde nada.
- **As perguntas de Busca por significado ficam adiadas**, porque a aba ainda não está pronta (o quiz só cobra o que o lab tem). Ideias de assunto, para quando chegar a hora: *tokens* (em que pedaços o modelo corta *keybaord*), *embedding* (a palavra vira 384 números), *similaridade de cosseno* (qual categoria fica mais perto), o mapa (*PCA*). Problema a resolver: o modelo pesa ~38 MB e cada computador teria que baixar. Saída provável: usar números **já medidos** (como os de `web/scripts/medir-significado.mjs`, na branch `feat/busca-por-significado`) em vez de rodar o modelo durante o quiz.

### 6. Power-ups

**Como funciona (proposta):**

- **Na tela "Criar sala"**, uma seção nova: "Power-ups: ligado/desligado" e "a cada [3] perguntas" (de 2 a 5).
- **A cada N perguntas**, na cena de transição, o projetor mostra **"Hora do power-up!"**: uma roleta gira entre as Aquas do 1º, do 2º e do 3º lugar e para numa delas (decisão 8), e uma segunda roleta sorteia qual power-up ela leva (decisão 15).
- **O aluno que ganhou** vê no computador dele (sem som): "Você ganhou: Dobro ou nada!", com o efeito explicado numa frase.
- **Fica guardado** (decisão 17): o aluno vê o power-up na tela dele e aperta "Usar na próxima pergunta" quando quiser, mas só durante as transições. Se não usar, continua guardado.
- **Antes da pergunta**, o projetor mostra "Power-ups nesta pergunta": quem usou e qual. Só aparece se alguém usou.
- ~~**Proposta da IA (a confirmar):** cada aluno guarda **no máximo 1** power-up; se a roleta cair em quem já tem um, ele escolhe qual fica.~~ *(Mudou: inventário com 3 caixas, decisão 20.)* Power-up não usado até o fim do quiz se perde.
- **O projetor mostra quem está com power-up** ("Theo está no Dobro ou nada!"). Isso faz a turma torcer contra.

**Os dois do autor:**

| Power-up | Efeito | Detalhes propostos |
|---|---|---|
| **Dobro ou nada** | acertou: 2× os pontos (de 1000 a 2000); errou: **perde pontos** (decisão 12) | é o único jeito de perder pontos no quiz. perde **500 fixos** (autor), e o total nunca fica abaixo de 0 |
| ~~**A Aqua bagunceira**~~ *(saiu, decisão 24)* | nos computadores **de todos os outros** (decisão 11), uma Aqua anda pela tela e troca a ordem das alternativas a cada 5 s, durante 15 s | a troca é uma animação curta: a Aqua empurra dois botões e eles trocam de lugar (não embaralha tudo de uma vez). A resposta enviada é a **alternativa**, não a letra, então clicar no meio da troca vale o botão que estava embaixo do mouse. Só vale em pergunta de **alternativas**; se a próxima for de digitar, espera a próxima de alternativas |

**Outras ideias (ficam para uma conversa à parte, decisão 14):**

- **Relógio apressado:** os outros têm 5 s a menos na próxima pergunta.
- **Escudo:** se errar na próxima, não perde a posição (os pontos de quem está logo atrás não passam os dele nessa pergunta).
- **Espiada da Aqua:** uma das alternativas erradas some da tela de quem tem o power-up (o "50/50" de programa de auditório).

**Um alerta de equilíbrio (resolvido em parte pela roleta entre os 3 primeiros, decisão 8):** dar power-up sempre para **quem está em 1º** aumenta a distância entre ele e o resto, e a disputa pode acabar cedo. No Mario Party e no Mario Kart o costume é o contrário: os itens melhores vão para quem está **atrás**. O nome técnico disso é *mecânica de recuperação* (*catch-up mechanic*, ou *rubber banding*). Algumas saídas: o 1º ganha só power-ups **arriscados** (Dobro ou nada) e o último ganha os de **atrapalhar**; ou a roleta sorteia entre os 3 primeiros.

### 7. No código (quando chegar a hora, depois do Figma)

- `web/lib/quiz/quiz.ts`: `pontosDoAcerto(tempoGasto, tempoTotal)` no lugar de `PONTOS_POR_ACERTO`; o tema vira `"classificador" | "significado" | "customizado"`.
- `web/lib/quiz/professor.ts`: mede o tempo na chegada da resposta; guarda e aplica os power-ups.
- `web/lib/quiz/sala.ts`: mensagens novas, como `powerup` (quem ganhou e qual) e `bagunca` (a nova ordem das alternativas, para cada aluno atingido).
- `web/components/quiz/`: `efeitos.ts` (os .mp3 do autor, só na aba do professor, ao lado de `trilha.ts`), as cenas de transição (timelines do GSAP com os quadros da Aqua) e a seção de power-ups no `CriarSala.tsx`.
- **Testes com Jest:** a conta dos pontos (1000 no instante zero, 500 no fim, 0 se errar), o Dobro ou nada (2× no acerto; no erro perde, sem o total ficar abaixo de 0), a roleta (só cai no 1º, 2º ou 3º e o power-up sai sorteado), a Aqua bagunceira (só em alternativas, a resposta continua sendo a alternativa certa depois da troca) e a escolha da cena pela situação (1 acertou, todos, ninguém…).

**Ordem sugerida** (do mais simples para o mais trabalhoso): 1. resposta escondida e sons (quando chegarem os .mp3) → 2. pontos por rapidez e o resultado novo → 3. os temas → 4. as cenas de transição (pedem quadros novos da Aqua no Figma) → 5. os power-ups → 6. a melhoria das perguntas atuais (decisão 16).

## Pontos para alinhar

Respondidos em 2026-11-27 (decisões 7 a 14). Faltam:

1. **O resultado da pergunta (P4):** desenhado no Figma como o placar dos 10 primeiros (ver "Figma", passo 3); falta a revisão do autor.
2. **Outros power-ups:** conversa à parte (decisão 14).
3. **Os .mp3:** o autor manda a pasta; aí se decide qual arquivo toca em cada momento da tabela da seção 1.
4. **O que melhorar nas perguntas atuais** (decisão 16).

## Figma (2026-11-28)

**Arrumação (2026-12-06, pedido do autor):** a página Quiz ficou com 4 seções e só as telas que valem: **HOST** (em fileiras: abrir a sala e perguntar; cenas de transição; power-ups e Sua vez!; fim, com o pódio com as Aquas a aprovar), **ALUNO** (entrar e esperar; responder; resultado e power-up; Sua vez!; fim) e duas de **QUADROS** lado a lado (as animações da Aqua a 30 por segundo, e os quadros-chave do buraco e das luvas do empate). As telas antigas (HOST e ALUNO do ADR-0034 que já tinham versão nova, a ALUNO v2 inteira, a H3 antiga e as notas soltas) foram apagadas; o "v2/v3" saiu dos nomes. A P3s (o projetor na vez da sorteada) foi refeita a partir da P3u. O histórico abaixo conta como cada tela chegou lá.

Página **Quiz**, abaixo das seções antigas, em **duas seções novas, sem misturar** (pedido do autor): **"ADR-0040 · HOST v2 (professor, tela projetada)"** e **"ADR-0040 · ALUNO v2 (no computador)"**. As telas antigas ficam como estão, para comparar. As telas novas são cópias com "v2" no nome.

**Passo 1, feito (à espera da revisão do autor):**
- **ALUNO · D4 v2:** sai a caixa "Você respondeu: 0,00". Fica a Aqua pensando, "Resposta enviada ✓", "Esperando o tempo acabar…" e uma linha curta: a resposta não aparece aqui e volta quando o tempo acabar.
- **ALUNO · D5a v2:** "+900" no lugar de "+1000", com "Você respondeu 0,00 em 12 s · quanto mais rápido, mais pontos" (12 s de 60: 1000 × (1 − 0,2 ÷ 2) = 900). O total perde o "empatada com 5".
- **ALUNO · D5b v2:** "Você respondeu: Muda: desce · a certa era: Não muda, o B era 0".

**Passo 2, feito (à espera da revisão do autor):**
- **HOST · P1 v2 criar sala:** os cartões viraram **Classificador** · **Busca por significado** · **Customizado**. O assunto marcado mostra "Assuntos do Classificador (10 de 10)". No tempo: "Acertou: de 500 a 1000 pontos. Quanto mais rápido, mais pontos." Seção nova **4 · Power-ups**: chave "Ligados", "Aparecem a cada [3] perguntas (de 2 a 5)", um cartão para cada power-up (Dobro ou nada: "Acertou: 2× os pontos. Errou: −500."; Aqua bagunceira: "Troca as alternativas dos outros por 15 s.") e a frase da roleta. O resumo diz "Power-ups a cada 3 perguntas" e "Cerca de 9 minutos" (as cenas somam ~1 min em 10 perguntas).
- **Mudou em relação à seção 5 (proposta da IA, a confirmar):** o cartão Busca por significado **aparece apagado, com "Em breve"**, em vez de sumir. É o mesmo jeito do laboratório e dos tutoriais, que já mostram "Busca por significado (em breve)".
- **Não desenhado:** a P1 com o Customizado marcado (os assuntos agrupados por aba). Fica para depois, se o autor quiser ver.

**Passo 3, feito (à espera da revisão do autor):**
- **HOST · P4 v2 resultado da pergunta:** o pódio de degraus por pontos virou o **placar dos 10 primeiros, em duas colunas**. Cada linha tem a posição, a Aqua da cor do aluno, o apelido, quanto ganhou nesta pergunta (verde, ex.: +900; vermelho +0 para quem errou), o total e quanto subiu (▲ verde), desceu (▼ vermelho) ou ficou (=). A linha de quem errou fica rosada. Embaixo: "+14 alunos abaixo" e a regra dos pontos. "A conta certa" continua à direita. Os números batem com a D5a (Mari em 1º, 2740, +900).
- **Decidido pela IA:** mostrar só os 10 primeiros (com 24 alunos a lista inteira não cabe legível no projetor) e não mostrar quem não respondeu no placar (isso aparece na cena de transição, com a Aqua dormindo).

**Passo 4, feito (à espera da revisão do autor):** quadro "Aqua · quadros novos para as cenas (ADR-0040)", na seção HOST v2. Mesma grade do código (`web/components/aqua-animada.tsx`: 30 × 24, corpo 16 × 10, um tamanho de pixel só), sem boca, bracinhos = as portas 2 × 2, mesmas cores (`#5ED3DB`, `#0E7C86`, `#06363A`).
- **Chutar** (quem acertou): 1 mira (olhos de lado) · 2 preparo (amassa, perna recolhida) · 3 chute (perna curta à frente, estrelinha do impacto, olhos > <) · 4 comemora (pulinho, bracinhos para cima, olhos ^ ^, confete).
- **Ser chutada** (quem errou): 1 susto ("!" vermelho, olhos para cima) · 2 o chute (amassada, olhos × ×, estrelinhas) · 3 voando (a Aqua de lado, linhas de velocidade) · 4 fora da tela (só a estrelinha).
- **Escorregar** (a maioria acertou): 1 andando até a poça · 2 escorregou (pés para cima) · 3 no chão (amassada, × ×).
- **Buraco gigante** (ninguém acertou): o chão some **de ponta a ponta, embaixo de todas as Aquas de uma vez** (autor: "seria todo mundo, um buraco gigante"). 1 o chão racha · 2 caindo (só a parte de cima e os bracinhos) · 3 sumiu (só os bracinhos afundando).
- **Não respondeu** (autor: faltava): a Aqua dormindo, igual à do site (`dormindo` em `aqua-animada.tsx`): 1 respira · 2 solta o Z. Na cena, ela fica dormindo enquanto as outras se mexem.
- **Festa** (todos acertaram): 1 pulo · 2 aterrissa (> <, confete).
- **Olhos novos:** × × (tonta) e > < (força ou festa, como o Clawd).
- **Cor de cada aluno:** na cena, cada Aqua usa a cor do aluno; nos quadros todas estão na cor da Aqua. O autor vai decidir isso mais para frente.
- Os quadros saem de `web/scripts/gerar-quadros-aqua-quiz.py`, com a mesma conta do componente (corpo, olhos, portas, perninhas), para o código depois só copiar as células.

**Passo 5, feito (à espera da revisão do autor):** as cenas de transição, na segunda fileira da seção HOST v2. Cada uma é uma tela do projetor (1440 × 900): o topo ("Pergunta 3 de 10 · Soma ponderada · Tempo esgotado"), um título grande, uma linha de apoio, o palco com as mini-Aquas (cada aluno na sua cor, apelido embaixo) e, no rodapé, "A cena dura uns 5 s e depois vem o placar" e "Pular → (espaço)".
- **C1a, C1b, C1c · só 1 acertou** ("Só a Mari acertou!"): a mira (quem errou leva o susto, quem não respondeu dorme) → o chute (as três voam em diagonal para fora) → "+900 para a Mari" (ela comemora sozinha; a Malu continua dormindo).
- **C2 · todos acertaram** ("Todo mundo acertou!"): festa, todas pulando com confete.
- **C3 · ninguém acertou** ("Ninguém acertou…"): o chão vira um buraco gigante de ponta a ponta e todas caem juntas.
- **C4 · a maioria acertou** ("17 de 24 acertaram"): quem acertou comemora, quem errou escorrega.
- **C5 · o 1º lugar mudou** ("O Theo passou a Mari!"): o Theo comemora com uma coroa, a Mari leva o susto.
- As cenas saem de `web/scripts/gerar-cenas-quiz.py`, que monta o palco com os quadros do passo 4.
- **Decidido pela IA:** com muitos alunos, a cena mostra até ~6 Aquas por vez (a seção 4 falava em ~12; com o tamanho que dá para ver no projetor, cabem 6 lado a lado). Quais aparecem: quem acertou mais rápido e quem errou estando no topo.

**Passo 6, feito (à espera da revisão do autor):** na primeira fileira da seção HOST v2, depois dos quadros da Aqua.
- **HOST · P3c contagem 3, 2, 1:** antes de cada pergunta. Um círculo teal com o número grande, a Aqua olhando para ele, "Prepare-se!", o tipo e o tempo da pergunta ("Alternativas · 20 s · quanto mais rápido, mais pontos") e a sequência "3 · 2 · 1 · já!". Cada número dura 1 s, com um bipe; o "já!" é mais agudo.
- **HOST · H1 Hora do power-up (quem ganha):** três cartões, o 1º, o 2º e o 3º, cada um com a Aqua, o apelido e os pontos. Uma luz passa de cartão em cartão, cada vez mais devagar, e para num deles (≈ 3 s, com o som da roleta). O escolhido fica com a borda teal, uma seta ▼ em cima e a Aqua comemorando.
- **HOST · H2 Hora do power-up (qual):** "A Bia_07 ganhou um power-up!", a Aqua dela e os dois cartões de power-up; o sorteado fica aceso (laranja, com a seta) e o outro apagado. Embaixo, a faixa "Fica guardado com a Bia_07: ela usa quando quiser, numa transição" (mudou com a decisão 17).
- Nas duas, "Pular → (espaço)". As Aquas soltas saem de `web/scripts/gerar-cenas-quiz.py`.

**Passo 7, feito (à espera da revisão do autor): o samurai.** Três telas no fim da fileira das cenas e três poses novas no quadro da Aqua (linha "SAMURAI").
- **C6a · em guarda** ("Duelo pelo 1º lugar!"): o Theo, com a plaquinha "2º", segura a espada para cima; a Mari tem a plaquinha amarela "1º".
- **C6b · o corte** ("Ele some e corta a plaquinha da Mari"): o palco fica escuro por um instante (o *flash* invertido), do Theo sobra só o contorno com linhas de velocidade, e um risco branco atravessa a tela na diagonal, passando pela plaquinha "1º".
- **C6c · do outro lado** ("O Theo passou a Mari!"): o Theo aparece à direita, de costas, guardando a espada na bainha ("tchin!"), já com a plaquinha "1º"; a da Mari se partiu em "1" e "º", que caem no chão, e ela leva o susto. A Aqua da Mari não sofre nada.
- **Poses novas** (em `web/scripts/gerar-quadros-aqua-quiz.py`): em guarda (espada na porta direita: cabo preto, guarda amarela, lâmina fina cinza), sumiu (só o contorno) e de costas (sem olhos, porque é a parte de trás, com a bainha preta). A espada é um objeto ao lado do bracinho; o bracinho continua 2 × 2.
- **Animação proposta:** C6a parado ~0,8 s → C6b dura ~0,3 s (o risco cresce com `scaleX`, a tela treme 4 px) → C6c, as metades caem com um pulinho e o "tchin!" aparece. ~2,5 s no total.

**Passo 8, feito (à espera da revisão do autor): os power-ups na tela do aluno** (seção ALUNO v2).
- **ALUNO · PU1 você ganhou um power-up:** aparece para quem a roleta escolheu, durante a transição. A Aqua do aluno comemorando, "Você ganhou um power-up!", o cartão laranja (×2, "Dobro ou nada", "Vale na próxima pergunta. Acertou: 2× os pontos. Errou: −500.") e "Olhe a tela do professor". Sem som (decisão 10).
- **ALUNO · PU2 pergunta com o Dobro ativo:** a tela de alternativas de sempre com um selo laranja embaixo da pergunta: "×2 Dobro ou nada ativo · acertou: 2× · errou: −500".
- **ALUNO · PU3 a Aqua bagunceira na tela dos outros:** um aviso teal ("A Aqua bagunceira da Bia_07 troca as alternativas a cada 5 s · faltam 10 s"), a Aqua empurrando os botões pelo lado e a seta ⇅ entre os dois que trocaram. **Decidido pela IA:** as letras A, B, C ficam no lugar e **só os textos trocam**; por isso o rodapé diz "A letra do projetor pode não bater: leia o texto".

**Passo 9, feito (à espera da revisão do autor): guardar e usar o power-up** (decisão 17).
- **ALUNO · PU1** ganhou os botões **Guardar** e **Usar na próxima pergunta**, e o texto "Dá para usar agora ou guardar para depois. Durante a pergunta, não dá."
- **ALUNO · PU1b resultado com o power-up guardado:** a tela de resultado de sempre (aqui, Bia_07 +960) com uma faixa laranja "Guardado: Dobro ou nada · Só dá para usar agora, entre as perguntas" e o botão **Usar na próxima**. Ela aparece em toda transição enquanto o aluno tiver um power-up guardado.
- **HOST · H3 Power-ups nesta pergunta:** antes da contagem 3, 2, 1, um cartão por aluno que usou ("Bia_07 usou o Dobro ou nada", "Theo soltou a Aqua bagunceira"), com a Aqua dele e o efeito. Só aparece se alguém usou.
- **A ordem entre duas perguntas fica:** tempo acabou → cena de transição → placar (P4) → *(a cada N perguntas)* Hora do power-up (H1, H2) → *(se alguém usou)* H3 → contagem (P3c) → pergunta. O aluno pode apertar "Usar" do placar até a contagem começar.

**Passo 10, feito (à espera da revisão do autor): os ajustes nas telas que já existiam.**
- **HOST · P2 v2 sala de espera:** "Classificador · 10 perguntas" e "… · power-ups a cada 3".
- **HOST · P5 v2 fim, aba Pódio:** "Fim do quiz · Classificador"; pontos quebrados (Bia_07 9 de 10 · 8310, Lu 8 de 10 · 7420, Pedrão 7 de 10 · 6480); sai o empate triplo no 3º; a nota diz que, com pontos pela rapidez, empate é raro e, se acontecer, os empatados dividem o degrau.
- **HOST · P6 v2 fim, aba Turma:** os mesmos pontos nos cards e, no detalhe, "Quanto mais rápido, mais pontos: o tempo de cada resposta conta" (antes: "o tempo não muda os pontos").
- **ALUNO · D6 v2 fim:** a Mari em 5º, "faltaram 60 pontos para o 4º", "7 de 10 certas · 6290" (sai o "empatada com…").

**Passo 11, feito (à espera da revisão do autor): o empate (contra-ataque cruzado)**, numa terceira fileira da seção HOST v2.
- **Poses novas** (linha "EMPATE (luvas)", em `gerar-quadros-aqua-quiz.py`): em guarda (luvas vermelhas na altura do rosto), o soco (o corpo vai para a frente, a luva da direita sai, olhos > <) e tonta (sentada, olhos × ×, luvas no chão, estrelinhas). As luvas são objetos ao lado dos bracinhos, que continuam 2 × 2; na cena, a outra Aqua é a mesma pose espelhada.
- **C7a · em guarda** ("Empate no 2º lugar!", "Lu e Kaká, as duas com 6350"): uma de frente para a outra, cada uma com a plaquinha "2º".
- **C7b · o golpe** ("Contra-ataque cruzado!"): quadro congelado com **zoom** (o pixel da cena dobra só neste tempo), fundo escuro, um X de luz atrás, cada luva no rosto da outra e as estrelinhas do impacto.
- **C7c · as duas tontas** ("Continua empatado!"): sentadas, com uma plaquinha só, "2º =", entre elas.
- **Animação proposta:** C7a ~0,8 s → as duas correm uma para a outra (0,2 s) → C7b congela ~0,6 s com a tela tremendo → C7c, as duas caem sentadas com um pulinho. ~2,5 s.

**Notado ao olhar as telas atuais** (não estava na lista da ADR, também muda com os pontos por rapidez): a P5 (pódio final) e a D6 (fim do aluno) falam em "9 de 10 · 9000" e "empate divide a posição"; a P6 (aba Turma) diz "O tempo é só para o professor ver; não muda os pontos"; a P2 (sala de espera) mostra "Geral · 10 perguntas". Entram como ajustes no fim.

**Próximos:** a revisão do autor em todas as telas; depois, mais cenas de transição (o autor quer mais) e o código.

**Passo 12 (2026-11-30), feito (à espera da revisão do autor): o inventário e a cena de quem usou** (decisões 19 a 23). As telas antigas (PU1b, H3) ficam para comparar.
- **ALUNO · PU1b v2** (seção ALUNO v2, à direita do D6): a tela de resultado sem a faixa laranja. No canto de baixo, à direita, "Seus power-ups", "Clique num para usar na próxima pergunta" e **3 caixas de 96 × 96**: cheia de Dobro ou nada (laranja, ×2), cheia de Aqua bagunceira (teal, ⇄) e vazia (cinza).
- **ALUNO · inventário · estados das caixas** (ao lado): 1. na transição, pode usar; 2. usou uma: selo verde "usado" e as outras apagadas até a próxima transição; 3. durante a pergunta, todas apagadas; 4. as 3 cheias: fora da roleta.
- ~~**HOST · H3a v2 e H3b v2**, primeira versão: a gigante em pé atrás, com raios.~~ O autor não gostou; refeita assim:
- **HOST · H3a v2 e H3b v2, a titã na muralha** (seção HOST v2, terceira fileira, depois do empate): título "Mari usou o Dobro ou nada!" / "Theo soltou a Aqua bagunceira!", com o efeito embaixo. No palco:
  - **o céu** em três faixas na cor do power-up (laranja claro no Dobro ou nada, teal claro na bagunceira);
  - **a muralha** de pedra da linha 31 até o chão (ameias, topo, fileiras de pedra);
  - **a titã**: a Aqua de quem usou com o pixel **4 vezes maior** (4 × 4 células), centrada, com a cabeça quase saindo pelo alto e escondida da muralha para baixo. As **mãos** (os bracinhos 2 × 2 dela) seguram o topo da muralha, por cima dela. Olhos: pálpebra caída no Dobro ou nada, > < na bagunceira;
  - **o símbolo** (×2 ou ⇄) em pixel, no céu à esquerda, que acende quando as mãos batem;
  - **rachaduras** embaixo das mãos, **vapor** subindo dos lados e **pedrinhas** caídas no chão;
  - **as outras Aquas**, duas de cada lado, no chão na frente da muralha, **com medo**: os olhos de sempre olhando para cima (o autor tirou o olho arregalado com o pixel branco de brilho), bracinhos no alto, gota de suor. As da direita estão espelhadas.
- **Quadro a quadro** (seção CENAS, segunda fileira, gerado por `animar-aqua-quiz.py`, cena "titan"):
  - `titan_sobe_dobro` / `titan_sobe_bagunca` (36 quadros, 1,2 s): vapor começa (quadros 1–6) → a titã sobe de trás da muralha, esticada no começo e devagar no fim (ease out, 7–20) → **antecipação**: levanta as mãos (21–22) → desce rápido com riscos de velocidade (23) → **bate**: amassa, poeira, rachaduras, o símbolo acende e as pedrinhas caem com gravidade (24–36).
  - `titan_olha_dobro` / `titan_olha_bagunca` (24 quadros, em laço): vapor continua; no Dobro ou nada ela pisca e tamborila os dedos na muralha, uma mão de cada vez; na bagunceira ela balança de um lado para o outro.
  - As outras: `olhando_cima` (1 quadro), o `susto` de sempre e `medo` (24 quadros, 0,8 s, em laço). O primeiro `medo` (12 quadros, tremendo a cada 2 quadros e uma gota escorrendo) o autor achou "meh"; o novo: **arrepiada** (esticada, dura), **tremor rápido** de 1 pixel a cada quadro, **joelhos batendo** (as pernas juntam e abrem), bracinhos tremendo na altura do rosto (um sobe quando o outro desce), os **olhos de sempre** (2 × 3, olhando para cima) presos na titã com uma **olhadinha nervosa** para o lado no meio, **engole seco** (desce 1 linha por 2 quadros), **gotas de suor** pulando da cabeça em arco para os dois lados e riscos de tremor.
  - **Ordem proposta:** titan_sobe a partir de 0 (a cabeça aparece em 0,2 s, as mãos batem em 0,77 s, com a tela tremendo) → titan_olha a partir de 1,2 s. As outras: parada → olhando_cima em 0,3 s → susto na batida → medo. ~2,6 s por aluno que usou, antes da contagem.
  - **No código** a titã desenha o palco inteiro (grade 183 × 63), não a grade 30 × 24 da Aqua: o gerador marca isso em `grade`, e o Palco vai precisar de uma camada de fundo animada. O `quadros.ts` ainda não foi gerado de novo.

**Passo 13 (2026-11-30), feito e aprovado pelo autor em 2026-12-01: o "Sua vez!"** (decisão 24, no lugar da Aqua bagunceira). Com a aprovação, o autor pediu para **tirar a bagunceira do Figma**: a H3b v2, o PU3 e as tiras `titan_sobe_bagunca` e `titan_olha_bagunca` foram apagados; nos cartões que ficaram (P1 v2, H2, H3 antiga, PU1b v2 e os estados das caixas) o ⇄ "Aqua bagunceira" virou **!** "Sua vez!", e as notas foram corrigidas.
- **HOST · H3c, a cena** (seção HOST v2, quarta fileira): "Mari usou o Sua vez!" / "Theo responde a próxima pergunta primeiro, antes da turma". No palco, a Aqua de quem usou (Mari) acenando e a Aqua sorteada (Theo) **debaixo de um holofote**, com o apelido maior. O holofote é um cone de luz amarelo-claro em degraus de 3 linhas (pixel), do alto até o chão, com uma poça mais forte no chão.
- **Quadro a quadro** (seção CENAS, fileira nova, gerado por `animar-aqua-quiz.py`, cena "empurrao"):
  - quem usou: `chute_corre` (chega correndo; a mesma corrida do chute) → `empurra` (18 quadros: **antecipação** para trás e amassada, **borrão** indo para a frente, encostada **fazendo força** com olhos fechados, a perna de trás esticada e uma estrela no ponto do empurrão; depois volta comemorando com os bracinhos para cima) → `empurra_acena` (16 quadros, em laço: dá tchau com o bracinho da frente);
  - quem foi sorteado: `empurrada` (24 quadros: o "!" e amassa com o empurrão, sai **tropeçando** com as perninhas trocando a cada quadro, riscos e poeira atrás, **freia** com os pés na frente, estica e olha para cima) → `nervosa` (24 quadros, em laço: olha para um lado e para o outro, treme 1 pixel a cada 2 quadros, joelhos juntos, bracinhos baixos, engole seco e solta uma gota de suor);
  - `holofote` (9 quadros, o palco inteiro): acende piscando, como lâmpada de palco, e fica aceso.
  - **Ordem proposta:** a sorteada parada no meio do palco; quem usou entra correndo pela esquerda (0–0,6 s) e empurra; a sorteada sai tropeçando até a coluna 105 (ease out) enquanto quem usou fica acenando; quando ela freia, o holofote acende. ~2,6 s, como a titã.
- **HOST · P3s, a vez de quem foi sorteado:** a pergunta igual à P3a, com um selo teal "! Sua vez · Theo responde primeiro" (com a Aqua do Theo nervosa), "Vez de Theo" no lugar de "18 de 24 responderam" e, no rodapé, "Só Theo responde agora. Depois é a vez da turma."
- **HOST · P3t, errou:** o selo diz "Theo respondeu B e errou · agora é a vez da turma"; a alternativa B fica **cinza e riscada**, com "✗ Theo" do lado; o rodapé diz "Responda no seu computador: A ou C" e o contador volta ("3 de 23 responderam", sem contar o Theo).
- **HOST · P3u, acertou:** o selo diz só "Theo respondeu · agora é a vez da turma"; nada riscado.
- **ALUNO · SV1, quem foi sorteado:** a pergunta de sempre com o selo teal "! Sua vez · você responde primeiro, antes da turma" e a dica "A turma espera a sua resposta. Se errar, todo mundo vê o que você escolheu; se acertar, ninguém fica sabendo."
- **ALUNO · SV2, a turma esperando:** sem botões; o selo "Theo responde primeiro · espere a sua vez", a Aqua do Theo nervosa grande com o apelido, e "Se Theo errar, você vê a resposta antes de responder. Se acertar, você só fica sabendo que respondeu."
- **ALUNO · SV3, a turma depois do erro:** o selo "Theo respondeu B e errou · agora é a sua vez"; o botão B cinza, riscado e desligado, com "✗ Theo".
- **ALUNO · SV4, quem foi sorteado depois de responder:** a D4 ("Resposta enviada ✓") com "Agora a turma responde…" e "Os seus pontos saem dessa resposta; você não responde de novo."
- **ALUNO · PU1 Sua vez!:** o cartão do power-up em teal, com o símbolo **!** e "Outro aluno, sorteado, responde a próxima pergunta antes da turma. Se errar, todo mundo vê a resposta."
- **Não desenhado ainda:** a pergunta de digitar com o número errado em cima do campo (o código fez como a proposta: o número riscado com "✗ Theo" em cima do campo, e no rodapé do projetor). As caixas do inventário e a roleta (H2) já mostram o cartão novo (2026-12-01).

## Em código

**Etapa 1 (2026-11-28): pontos pela rapidez, resposta escondida e o placar novo.** Branch `feat/quiz-cara-de-jogo`.
- `lib/quiz/quiz.ts`: `PONTOS` (1000 a 500, de 10 em 10) e `pontosDoAcerto(segundos, tempo)` no lugar do `PONTOS_POR_ACERTO`; `faltaramParaSubir` (para o "faltaram 60 pontos para o 4º") e `filaDoPlacar` (o placar com a posição de antes e de depois).
- `lib/quiz/professor.ts`: **a aba do professor mede o tempo** (de a pergunta abrir até a resposta chegar). Os segundos que o aluno manda são ignorados, então ninguém ganha mandando "0 s". Cada resposta guarda quanto ganhou (`ganhou`); o resultado ganhou a `fila`.
- `lib/quiz/sala.ts`: o resultado do aluno leva os `segundos`; o fim leva o `faltaram`.
- **Telas:** D4 sem a resposta (com o aviso); D5 com "+950", "Você respondeu 0,00 em 6 s · quanto mais rápido, mais pontos" ou "Você respondeu: 9,00 · a certa era: 0,33"; D6 com "faltaram N pontos para o Nº"; P4 com o placar dos 10 primeiros (as linhas entram com GSAP); P1, P5 e P6 com os textos novos.
- **Decidido pela IA no código:** na 1ª pergunta ninguém tinha pontos (todos "empatados em 1º"), então o placar não mostra ▲, ▼ nem "=". Se acontecer um empate de verdade, o D5 e o D6 ainda dizem com quem.
- **Testes:** 139 no total (novos: a conta dos pontos, o aluno mandando "0 s" e valendo o relógio do professor, a posição de antes e de depois no placar, o "faltaram"). Testado no navegador com uma sala de verdade e duas alunas: +950 em 6 s e +810 em 22 s numa pergunta de 60 s, o placar, o D5 certo e errado, e o fim.

**Etapa 2 (2026-11-28): os temas, os power-ups no Criar sala e a contagem 3, 2, 1.**
- `lib/quiz/quiz.ts`: `Config.tema` agora é `"classificador" | "significado" | "customizado"` (saem "geral", "forward" e "escolher") e a `Config` ganhou `powerUps: { ligados, aCada }` (de 2 a 5). `NOME_TEMA` dá o nome de cada tema. `CONTAGEM_MS` = 3,5 s. O "cerca de N minutos" soma a contagem e uns 6 s de cena por pergunta.
- `lib/quiz/perguntas.ts`: `TEMAS.classificador` (os 10 assuntos) e `TEMAS.significado` (vazio, até a aba da ADR-0037 ter perguntas). O antigo "Só forward" é um Customizado com os 7 primeiros.
- `lib/quiz/professor.ts`: **fase nova `contagem`** entre o "Começar" (ou o "Próxima") e a pergunta. Durante a contagem o `indice` já é o da pergunta que vem; quando o tempo acaba, o `tique` abre a pergunta e só então ela vai para os alunos. Por isso **o tempo da pergunta (e os pontos) só começa a contar depois do "já!"**. Quem entra durante a contagem da 1ª ainda recebe "espera".
- **Telas:** P1 v2 igual ao Figma (os três cartões, a Busca por significado desligada com "Em breve", os assuntos como pílulas que só se clicam no Customizado, a seção 4 · Power-ups com a chave, o "a cada [3]" e os dois cartões, e o resumo "Power-ups a cada 3 perguntas" ou "Sem power-ups"); P2 com "Classificador · 10 perguntas" e "… · power-ups a cada 3"; P3c, a contagem: o círculo com 3, 2, 1 e "já!", cada um entrando com um pulinho (timeline do GSAP), a Aqua olhando para o círculo, "Prepare-se!" e o tipo e o tempo da pergunta.
- **Decidido pela IA no código:**
  - o "já!" fica meio segundo no círculo (3 s de números + 0,5 s);
  - a Aqua "olhando para o círculo" tem os olhos uma célula para a direita (no Figma eles estão meia célula, e o desenho só usa um tamanho de pixel);
  - **a contagem só aparece no projetor**; o computador do aluno continua no resultado até a pergunta chegar (não há tela de contagem do aluno no Figma);
  - a música de fundo continua tocando na contagem; os bipes esperam os .mp3;
  - a chave dos power-ups vem **ligada**, como no Figma, mas ainda não faz nada: a roleta entra numa próxima etapa.
- **Testes:** 140 (novo: a contagem vem antes da pergunta, o aluno só recebe a pergunta depois dela e o prazo começa no "já!"; os testes antigos usam contagem 0). No navegador: Customizado com um assunto desmarcado, power-ups desligados e ligados, a sala de espera com o texto novo e a contagem 3 → "já!" → pergunta, que chega à aluna com os 20 s inteiros.
- **Falta (próximas etapas):** as cenas de transição (o palco com as Aquas); os power-ups (roleta, guardar, usar, H3); os sons (esperando os .mp3).

**Etapa 3 (2026-11-30): as cenas de transição.** Entre "o tempo acabou" e o placar (P4), só no projetor.
- **Os quadros:** `web/scripts/gerar-quadros-aqua-quiz.py` agora também escreve `web/components/quiz/cenas/quadros.ts` (`python web/scripts/gerar-quadros-aqua-quiz.py web/components/quiz/cenas/quadros.ts`). São as **mesmas células** dos quadros do Figma, sem o chão (o palco tem o dele). Entrou o grupo `parada` (a Aqua olhando para a frente, o começo das cenas).
- `lib/quiz/cenas.ts`: `cenasPossiveis(fila)` vê o que aconteceu na pergunta e `escolherCenas(fila, anteriores)` escolhe **até duas, de tipos diferentes, a mais importante por último**, na ordem da seção 4: turma toda (festa ou buraco) → 1º lugar (samurai, depois contra-ataque) → só um acertou (chute) → ultrapassagem ou empate mais para baixo → escorregar. A cena que tocou na pergunta anterior dá a vez à próxima (se não houver outra, toca assim mesmo).
  - **Samurai:** quem estava atrás de alguém e agora está na frente; fica o que chegou mais alto, e ele "corta" a plaquinha do mais alto que passou. Na 1ª pergunta ninguém tinha posição, então não há samurai.
  - **Contra-ataque:** só um **empate novo** (quem já estava empatado e errou junto não conta).
  - Quem saiu da sala não entra na cena; com muitos alunos, ficam 6 Aquas no palco (quem acertou mais rápido; quem errou estando mais alto).
- `components/quiz/cenas/`: `roteiro.tsx` (o roteiro: atores, coisas como plaquinhas e o risco, e os passos no tempo), `cenas.tsx` (um roteiro por cena: chute, festa, buraco, escorregar, samurai e contra-ataque, com as posições e tempos do Figma), `Palco.tsx` (desenha e monta **uma timeline do GSAP**: troca o quadro de cada Aqua, move, liga o fundo escuro, o buraco, o zoom e o tremor) e `CenasDaPergunta.tsx` (a tela: topo, título, subtítulo, "Pular → (espaço)").
- **Como fica cada cena** (C1 a C7): chute (mira, susto, o chute com tremor, quem errou voa para fora, "+880 para Mari"); festa (todas pulando com confete); buraco (o chão racha, abre de ponta a ponta e todas caem); escorregar (quem acertou comemora, quem errou anda até a poça e cai, quem não respondeu dorme); samurai (em guarda, a tela escurece, o risco, o teleporte, "tchin!", a plaquinha partida cai); contra-ataque (correm, o golpe congelado com zoom e o X de luz, as duas tontas com "2º =").
- **Decidido pela IA no código:**
  - **os textos não usam "o"/"a" antes do apelido** ("Só Mari acertou!", "Theo passou na frente de Mari!", "Agora o 1º lugar é de Theo"), porque o quiz não sabe o gênero de ninguém; no Figma estava "Só a Mari", "ela", "dele";
  - o topo diz "Todos responderam" quando ninguém ficou faltando e "Tempo esgotado" nos outros casos;
  - o fim do chute diz "Ninguém mais acertou" (o Figma não tinha subtítulo nesse tempo);
  - os 6 lugares do palco ficaram um pouco mais juntos (29 colunas em vez de 30), para o "Z" de quem dorme no último lugar não sair do palco;
  - no zoom do contra-ataque os apelidos somem por 0,6 s (sairiam cortados embaixo);
  - duração: chute ~4,2 s, festa 3 s, buraco ~3,2 s, escorregar ~3,4 s, samurai 3 s, contra-ataque ~3,2 s. Com duas cenas que passam de 6 s, a primeira começa na versão curta (sem o tempo "em guarda");
  - **movimento reduzido:** a cena vai direto para o quadro final, parada, por 2,5 s.
- **Testes:** 151 (novos: qual cena toca em cada caso, os dois exemplos do autor "passou para o 1º + empate no 3º → contra-ataque, depois samurai" e o contrário, a festa fechando depois do samurai, não repetir a cena, quem saiu da sala). No navegador: cada cena parada em vários instantes (página de teste temporária, apagada antes do commit) e uma sala de verdade com duas alunas: "Só Mari acertou!" tocou e a barra de espaço pulou para o placar.
- **Falta (próximas etapas):** os power-ups (roleta, guardar, usar, H3); os sons (esperando os .mp3); a cena C5 ("o 1º lugar mudou", com a coroa) não entrou, porque o samurai já cobre quem passa para o 1º.

**Etapa 3b (2026-11-30): as cenas quadro a quadro, a 30 por segundo.** O autor viu as cenas e achou que tinham **poucos quadros** (o buraco tinha 3 desenhos; "dá para contar os quadros só de ver"). Pediu 30 quadros, ou alguma técnica de animação, e uma seção no Figma com cada transição quadro a quadro.
- **Figma:** seção nova **"ADR-0040 · CENAS quadro a quadro (30 por segundo)"**, embaixo da ALUNO v2: uma tira por transição (todas, C1 chute, C2 festa, C3 buraco, C4 escorregar, C6 samurai, C7 empate), cada animação numa fileira, quadro por quadro, com o número do quadro e quanto tempo dura.
- **O gerador:** `web/scripts/animar-aqua-quiz.py` usa as poses-chave de `gerar-quadros-aqua-quiz.py` (que agora só gera as poses para o Figma) e desenha os **quadros do meio** (*in-betweens*). Ele escreve o `quadros.ts` do código e as tiras do Figma, então os dois são sempre o mesmo desenho. Uso: `python web/scripts/animar-aqua-quiz.py web/components/quiz/cenas/quadros.ts`.
- **As técnicas** (os princípios da animação, da Disney):
  - **antecipação** (*anticipation*): a Aqua agacha antes de pular, vai para trás antes do chute, puxa o braço antes do soco;
  - **amassa e estica** (*squash and stretch*): estica quando sai do chão e quando cai, amassa quando aterrissa ou bate no chão. O corpo continua no mesmo pixel; esticar é ficar 2 colunas mais estreita e 1 linha mais alta;
  - **ease** (aceleração): a distância entre um quadro e o outro muda, devagar no alto do pulo e rápida na queda, em vez do mesmo passo o tempo todo;
  - **borrão de movimento** (*smear frame*): um quadro esticado na perna do chute, no soco e no samurai sumindo;
  - **ação secundária** (*secondary action*): confete caindo e balançando, os Z subindo, estrelinhas girando em volta da cabeça (passam por trás e pela frente), respingos da poça, poeira na batida, o brilho passando pela lâmina;
  - **ciclos em laço** (*loop*): pulo de comemoração (16 quadros), festa (32, com confete), corrida (6), caminhada (8), gingado de boxe (16), dormindo (42), tonta (24).
- **O que mudou em cada cena:** chute (susto com pulo e "!", preparo, corrida, o chute com borrão e faíscas, quem é chutado sai **girando de 90° em 90°**); festa (pulo completo, cada Aqua num ponto do pulo); buraco (o chão racha do meio para fora, **o buraco abre do meio para as pontas** e cada uma cai quando ele chega embaixo dela: um instante parada no ar, estica, cai acelerando, e ficam só os bracinhos acenando); escorregar (caminhada até a poça, que agora fica parada no chão, o pé desliza, pés para cima, a batida e as estrelinhas); samurai (em guarda com o brilho na lâmina e uma piscada, some num borrão, volta de costas e guarda a espada devagar, o "tchin!" quando ela entra toda); empate (gingado, corrida, o soco com borrão, o pulinho para trás e as estrelinhas).
- **No código:** `quadros.ts` guarda, por animação, os desenhos sem repetir, a sequência (qual desenho em cada 1/30 s) e se é laço. O roteiro ganhou `animar(t, ator, animação, até, fase)`; o Palco esconde **só o quadro anterior** a cada troca (são 30 por segundo) e abre o buraco com `steps` do GSAP, para ele abrir aos pulinhos como o resto em pixel. As durações das cenas não mudaram.
- **Prévia das cenas** (pedido do autor: "faz com que testamos as animações sem ficar criando a sala toda hora"): a página **`/quiz/cenas-teste/?cena=festa`** toca qualquer cena com alunos de mentira. Tem um botão por cena (chute, festa, buraco, escorregar, samurai, empate e "duas seguidas", o exemplo do autor com a primeira na versão curta) e a velocidade 1×, ½× ou ¼×, para ver quadro a quadro. A cena repete sozinha; "Pular" (ou espaço) recomeça. Não tem link no site.
- **Decidido pela IA:** 30 quadros por segundo em todas as animações; repetir um desenho quando nada muda (por exemplo, no alto do pulo) em vez de inventar movimento; a Aqua chutada gira em passos de 90° (girar pixel por outro ângulo quebraria a grade); os quadros-chave aprovados (C1 a C7) continuam lá, agora com os quadros do meio entre eles.

**Etapa 3c (2026-11-30): ajustes do autor depois de ver na prévia.**
- **Samurai:** as plaquinhas de posição (1º, 2º) estavam pequenas. Agora são **grandes** (14 × 7 pixels da cena, letra 32, em vez de 10 × 5 e letra 22), inclusive as duas metades depois do corte. As outras cenas continuam com a plaquinha normal.
- **Empate:** as luvas pareciam tomates; **saíram**. O soco agora é o próprio bracinho (2 × 2), que sai para a frente com o borrão, e no fim os bracinhos ficam caídos. A pose `counter` de `gerar-quadros-aqua-quiz.py` também ficou sem luvas. Os quadros C7a a C7c da seção HOST v2 ainda mostram as luvas; quem vale agora é a tira C7 da seção quadro a quadro.
- **Chute:** quem é chutado girava de 90° em 90° e parecia um ventilador. Agora **voa de lado sem girar** (a pose "voando" do Figma), se debatendo, com os riscos de velocidade.
- **Cena nova, C8 · o golpe com o símbolo** (pedido do autor: uma referência ao golpe especial do Akuma, de Street Fighter, além do samurai). Conta a mesma coisa que o samurai (alguém passou alguém no placar) e **toca no lugar dele**:
  - a Aqua que vai passar fica parada com olhos semicerrados e brasas escuras subindo (a aura); **desliza** até a outra sem mexer as pernas, deixando dois rastros de si; a outra leva um susto;
  - **a tela apaga**: só se veem os golpes no escuro (estrelas brancas, riscos, faíscas vermelhas), com o tremor, por 0,8 s, e um instante de silêncio no fim;
  - **a luz volta**: quem passou está do outro lado, **de costas**, e o símbolo **天** (o ideograma "céu", desenhado em 7 × 7 pixels) acende branco com raios e fica vermelho, pulsando devagar; quem foi passada está deitada, olhos × ×, com fumacinha, e a plaquinha dela cai no chão ao lado. Ganha a plaquinha nova, grande;
  - textos iguais aos do samurai ("Duelo pelo 1º lugar!", "Theo passou na frente de Mari!"). Os textos da tela não citam o jogo; só o código e esta ADR chamam a cena de "akuma". Dura ~3,4 s; a versão curta começa em 0,5 s.
- **Qual das duas toca** (`escolherCenas`): se uma delas tocou na pergunta anterior, agora toca a outra; se nenhuma tocou, **sorteia**, meio a meio. Por isso a ultrapassagem não "dá a vez" para outra cena quando se repete: ela só troca de samurai para o golpe (ou o contrário). Teste novo: os quatro casos.
- Na seção quadro a quadro do Figma entraram a tira **C8** e as tiras novas de C1 e C7. Na prévia, o botão "Golpe com o símbolo".

**Etapa 4 (2026-11-30): os power-ups.** A roleta, o inventário, pedir para usar, a cena da titã e os dois efeitos (decisões 8, 12, 15, 17, 19 a 23; telas H1, H2, H3a/H3b v2, PU1, PU1b v2, estados das caixas, PU2 e PU3 do Figma).
- **A regra, sem tela** (`web/lib/quiz/powerups.ts`): `pontosComPoder` (o Dobro ou nada: 2× no acerto, −500 no erro), `somar` (o total nunca abaixo de 0), `temRoleta` (a cada N perguntas, e nunca depois da última, porque não teria onde usar), `sortearRoleta` (os 3 primeiros do placar, menos quem está com as 3 caixas cheias; quem ganha e qual power-up saem sorteados) e `ordemBagunceira` (a ordem dos botões depois de cada troca).
- **Quem guarda é a aba do professor** (decisão 23, `professor.ts`): cada aluno tem `caixas` (até 3) e `escolhida` (a caixa separada para a próxima pergunta). O computador do aluno manda só **`{ tipo: "usar", caixa }`**, um pedido. O professor confere: power-ups ligados, é hora de usar (placar ou roleta), ainda vem pergunta, a caixa tem power-up e o aluno ainda não separou outro (1 por pergunta). Se não passa, ignora. A resposta é a mensagem **`poderes`** (caixas, escolhida, pode usar), que a tela do aluno só desenha. Quando a pergunta abre, o power-up separado **sai da caixa** e fica gravado na resposta daquela pergunta (`poder`).
- **A ordem entre duas perguntas** (fases novas `roleta` e `usaram`): placar (P4) → "Próxima" → *(a cada N)* **roleta** → *(se alguém separou um power-up)* **cena da titã** → contagem 3, 2, 1. Dá para usar no placar e na roleta; quando a cena começa, não dá mais.
- **A roleta (H1 → H2)**: o sorteio é feito pela aba do professor assim que a roleta abre; a tela só anima o resultado. Uma luz passa pelos cartões, cada vez mais devagar (os passos ficam mais longos ao quadrado), e para em quem ganhou; depois a segunda roleta, nos dois cartões de power-up. Quando ela para, o power-up **vai para o inventário** de quem ganhou (`entregar`), e só então a tela dele mostra o PU1 (antes, ia estragar a surpresa do projetor). 3 s depois a tela segue sozinha; "Pular" (ou espaço) entrega e segue na hora.
- **A cena da titã (H3a/H3b v2)**: uma cena por aluno que usou, em sequência, com o roteiro `roteiroDaTita` (`cenas.tsx`). A titã tem três camadas no palco: atrás da muralha (céu, símbolo, o corpo, o vapor), **a muralha parada** (um desenho só) e na frente (rachaduras, mãos, poeira, pedrinhas). Separar as camadas foi por tamanho: com a muralha em todo quadro, o `quadros.ts` ia repetir as pedras ~120 vezes. O gerador continua montando a cena inteira para a tira do Figma (`codigo=False`), e o Palco ganhou atores do tamanho do palco (`fundo`). As outras Aquas: até 4, quem está na sala com mais pontos, as mais perto da titã primeiro.
- **Na pergunta**: com o Dobro ou nada, o selo laranja (PU2); com a Aqua bagunceira de outro aluno, o aviso teal com quanto falta e os botões trocando de lugar a cada 5 s, por 15 s (PU3). As letras ficam paradas e o clique manda a alternativa de verdade. Quando dois trocam, eles entram de lado e a Aqua aparece empurrando (GSAP). Quem soltou a bagunceira não é bagunçado.
- **No resultado**: o placar mostra "−500" em vermelho quando o Dobro ou nada tira pontos; a tela do aluno mostra "×2 Dobro ou nada" ou "−500 · Dobro ou nada".
- **Propostas da IA (a confirmar com o autor):**
  - **Sem resposta com o Dobro ou nada conta como erro** (−500): senão daria para fugir do risco deixando de responder.
  - **A Aqua bagunceira só mexe em alternativas e em subir/descer/não mudar.** Numa pergunta de conta (digitar o número) não tem o que trocar, e o power-up é gasto sem efeito. No teste no navegador isso aconteceu (a pergunta 4 era de conta). Alternativas: guardar o efeito para a próxima pergunta com alternativas, ou devolver o power-up para a caixa.
  - Os textos da roleta sem "o/a" antes do apelido: "Bia_07 ganhou um power-up!" e "Fica guardado com Bia_07, que usa quando quiser, numa transição" (o Figma diz "A Bia_07…, ela usa…").
  - Cheio: ao lado das 3 caixas, "Cheio: fora da roleta".
- **Testes:** 159 (7 novos em `powerups.test.ts`: a conta do Dobro ou nada, quando tem roleta, quem entra na roleta, a bagunceira sem perder alternativa, a sala inteira com roleta → guardar → pedir para usar → cena → Dobro valendo, o pedido falso de quem não tem power-up, e a bagunceira só nos outros). **No navegador** (professor e dois alunos de verdade, pelo PeerJS): a roleta parou na Mari com a Aqua bagunceira, a tela dela mostrou o PU1, o inventário no canto, o clique virou "usado" depois da confirmação, e o projetor tocou a cena da titã com o Theo com medo. A troca dos botões foi conferida numa página temporária (apagada depois): os textos trocam, as letras ficam, e o clique mandou a alternativa certa. A prévia `/quiz/cenas-teste` ganhou "Titã · Dobro ou nada" e "Titã · bagunceira".
- **Falta:** os sons (os .mp3).
- **Mudou depois (decisão 24):** a Aqua bagunceira saiu do jogo e entrou o "Sua vez!" (etapa 5, abaixo). O `ordemBagunceira`, o PU3 e a troca dos botões no `Responder.tsx` foram apagados.

**Propostas da IA para o "Sua vez!"** (o autor aprovou o Figma em 2026-12-01 com "sim pode trocar"; a etapa 5 segue todas):
- **O tempo:** a pessoa sorteada tem o tempo inteiro da pergunta; quando ela responde (ou o tempo acaba), a turma ganha outro tempo inteiro. Os pontos dela contam a rapidez a partir do começo da vez dela.
- **Como a turma vê o erro:** a alternativa errada aparece **riscada e desligada** no projetor e na tela de cada um, com "Theo respondeu B". Numa pergunta de conta, o número errado aparece em cima do campo. Subir/descer/não mudar: o botão escolhido fica riscado.
- **Se ela não responder a tempo:** a turma vê "Theo não respondeu" (não dá dica nenhuma) e segue.
- **Quando sai o sorteio:** a aba do professor sorteia quando a cena começa, para a cena já mostrar quem foi empurrado. Com dois usos, a segunda pessoa sorteada já vê o erro da primeira, se houver.
- **Se não sobrar ninguém para sortear** (só quem usou está na sala), o power-up volta para a caixa.
- **Cor e símbolo:** continua o teal da bagunceira; o símbolo vira **!**.
- **Textos sem "o/a" antes do apelido:** "Mari usou o Sua vez!", "Theo responde primeiro", "Vez de Theo".

**Etapa 5 (2026-12-01): o "Sua vez!" no lugar da Aqua bagunceira** (decisão 24; telas H3c, P3s, P3t, P3u, SV1 a SV4 e PU1 do passo 13).
- **A regra** (`powerups.ts`): o power-up agora é `"suavez"` ("Sua vez!", teal, símbolo !). `sortearVez` sorteia entre quem está na sala, **menos quem usou e quem já foi sorteado** para a mesma pergunta; sem ninguém, devolve `null`.
- **Quando sai o sorteio** (`professor.ts`, `depoisDaRoleta`): quando a cena de quem usou começa. Cada "Sua vez!" usado sorteia uma pessoa; se não sobrou ninguém, o power-up **volta para a caixa** e não tem cena. Os sorteados ficam guardados (`proximaFila`) até a pergunta abrir.
- **A fila de turnos** (*turn order*): a pergunta ganha uma `fila` de sorteados e um `vez` (de quem é a vez agora; `vez = fila.length` é a vez da turma). Na vez de um sorteado, **só ele pode responder**: o professor ignora a resposta de qualquer outro (mesmo vinda do DevTools). Quando ele responde, o tempo da vez acaba, ele sai ou o professor clica em "Encerrar agora", a vez passa (`passarVez`): o relógio recomeça com o **tempo inteiro** e a rapidez conta do começo da nova vez. Na vez da turma, os sorteados **não respondem de novo**, e a pergunta fecha quando todos da turma responderam.
- **O que cada um fica sabendo** (`Revelada`): errou, a resposta; acertou, só "respondeu"; não respondeu, "não respondeu". A resposta certa de um sorteado nunca sai da aba do professor.
- **As mensagens** (`sala.ts`): a pergunta leva `vez` (do ponto de vista de cada aluno: `sua`, `esperando`, `turma` ou `feita`, com quem respondeu antes), no lugar de `bagunca`; e a mensagem nova **`vez`** avisa quando a vez muda, com o tempo novo. Quem volta depois de cair recebe a vez certa.
- **As telas do aluno** (`QuizAluno.tsx`, `Responder.tsx`, `PowerUps.tsx`): SV1 com o selo "! Sua vez · você responde primeiro, antes da turma" e a dica embaixo; SV2 sem botões, com a Aqua nervosa grande de quem responde; SV3 com o selo "Theo respondeu B e errou · agora é a sua vez" e o botão B **cinza, riscado e desligado** com "✗ Theo" (em subir/descer/não mudar, o botão escolhido; numa conta, o número riscado em cima do campo); SV4 com "Agora a turma responde…" e "Os seus pontos saem dessa resposta; você não responde de novo" (ou "O tempo da sua vez acabou").
- **O projetor** (`QuizProfessor.tsx`): P3s com o selo "! Sua vez · Theo responde primeiro" (com a Aqua nervosa), "Vez de Theo" no lugar do contador e "Só Theo responde agora. Depois é a vez da turma."; P3t/P3u com o selo do que deu e "agora é a vez da turma", a alternativa errada riscada com "✗ Theo", o rodapé só com as letras que sobraram ("A ou C") e o contador sem os sorteados ("3 de 23 responderam").
- **A Aqua nervosa fora do palco** (`cenas/AquaDaAnimacao.tsx`): toca uma animação de `quadros.ts` sozinha (o GSAP é só o relógio que troca o desenho), recortada em volta da Aqua. Usada no selo e na SV2.
- **A cena do empurrão (H3c)** (`roteiroDoEmpurrao`, `cenas.tsx`): a sorteada parada no meio; quem usou entra correndo pela esquerda (0–0,6 s) e empurra (`empurra`); a sorteada leva o empurrão (a tela treme), sai tropeçando até debaixo do holofote (coluna 105, ease out) e o **holofote** acende piscando quando ela freia; depois ela fica nervosa e quem usou dá tchau. 2,6 s, como a titã. O apelido da sorteada sai maior (`destacarNome`). A titã ficou só para o Dobro ou nada (`roteiroDaTita(quem, outros)`), e o gerador não faz mais a titã da bagunceira. O `quadros.ts` foi gerado de novo.
- **Conferido:** 162 testes (os 2 da bagunceira saíram; 5 novos em `powerups.test.ts`: o sorteio; a vez do sorteado com a turma esperando, o erro visto pela turma e ele sem responder de novo; o acerto que só diz "respondeu" e o tempo da vez acabando; sem ninguém para sortear, volta para a caixa; dois "Sua vez!" com duas pessoas sorteadas e a segunda vendo o erro da primeira). `tsc` e `eslint` sem erros. A composição da cena foi conferida desenhando o roteiro em 8 instantes (a aba do navegador estava escondida, e nela a animação não anda). **No navegador (2026-12-02)**, com o professor e dois alunos de verdade pelo PeerJS: a roleta deu o "Sua vez!" ao Theo, que guardou e usou na transição seguinte (a caixa virou "usado"); o projetor tocou a cena do empurrão ("Theo usou o Sua vez!", Mari sorteada) e ela seguiu sozinha para a contagem. Na pergunta 4, que era de conta: a Mari viu a SV1 e a dica; o Theo viu a SV2 sem campo; o projetor mostrou o selo com a Aqua nervosa e "Vez de Mari". A Mari errou (0,50) e viu a SV4. O Theo passou a ver "Mari respondeu 0,50 e errou · agora é a sua vez", com o 0,50 riscado e "✗ Mari" em cima do campo. O projetor mostrou "0 de 1 responderam" (sem a Mari), o relógio de volta em 60 s e "0,50 ✗ Mari" no rodapé. Quando o Theo respondeu, a pergunta fechou. Com a aba escondida, a animação da cena anda devagar; só a composição foi conferida, desenhando o roteiro.

**Etapa 6 (2026-12-02): sem música, o professor passa as cenas, a troca pelo branco e os lugares dos sons** (decisões 25 a 28).
- **Sem música:** `trilha.ts`, `quiz.mp3` e `results.mp3` foram apagados. O botão "Som: ligado/desligado" do topo continua, agora para os efeitos.
- **A cena para no fim** (`Palco.tsx`, `roteiro.tsx`): a timeline toca uma vez e não chama mais nada no fim. O roteiro guarda a última animação de cada ator (`idle(ator)`). Quando a cena acaba, cada ator que terminou numa animação em laço ganha um laço só seu (`repeat: -1`, com `tl.call`, porque um `set` dentro de um `repeat` volta ao valor de antes a cada volta), que continua do quadro seguinte ao último da cena. Quem terminou numa animação que toca uma vez fica no último quadro. O corte, o tremor e os textos não se repetem.
- **O professor passa** (`CenasDaPergunta.tsx`): o botão virou **"Próxima → (espaço)"**. Com duas cenas, a Próxima leva da primeira à segunda ("Cena 1 de 2") e, da última, ao placar ou à contagem. A versão curta (`curto`, `encurtar`) foi apagada. **A roleta** também para em "Fica guardado com…" (antes seguia sozinha em 3 s). A barra de espaço virou um hook em comum (`useBarraDeEspaco`).
- **A troca pelo branco** (`TrocaDeTela.tsx`, *dip to white*): um véu branco do tamanho da janela, animado pelo GSAP. A tela velha some no branco (0,3 s), a nova entra e o branco some (0,45 s). A tela velha continua na frente até o branco cobrir tudo. Vale para as fases do projetor, as cenas seguidas e as fases do aluno. Com movimento reduzido, ou com a aba escondida (onde o GSAP não anda), a troca é direta.
- **Os lugares dos sons** (`efeitos.ts`, passo `som` do roteiro): 22 efeitos. Cada um toca `web/public/sons/<nome>.mp3` no instante certo da timeline (o corte do samurai em 0,9 s, o "tchin" quando a espada entra na bainha…). Enquanto o arquivo não existe, fica mudo. Com movimento reduzido, a cena aparece parada e sem som. Os textos para o ElevenLabs estão na tabela abaixo.
- **Conferido:** 166 testes (4 novos em `cenas-idle.test.ts`: o laço do idle e quem fica parado, o samurai sem idle, os desenhos do laço no palco e o laço continuando do último quadro da cena, os sons do samurai). `tsc` e `eslint` sem erros. **No navegador**, com a aba escondida e o relógio do GSAP andando à mão: o samurai parou no último quadro; o empurrão ficou com o tchau e a nervosa em laço; em "Duas seguidas", a Próxima passou pelo branco (véu 0 → 0,44 → 0) para a segunda cena. Numa sala de verdade (professor e um aluno): a sala de espera trocou pelo branco para a contagem; a cena do buraco parou esperando; o espaço levou ao placar; as telas do aluno trocaram pelo branco; a roleta ficou mais de 12 s parada em "Fica guardado com Theo" esperando a Próxima. **Não ouvido:** os sons, porque os arquivos ainda não existem.

**Etapa 6b (2026-12-02): as cenas mais longas** (decisão 29; `SUSPENSE = 2` em `cenas.tsx`). O que acontece nos 2 s a mais:
- **chute:** quem acertou entra andando pela esquerda; quem errou leva o susto quando ela aparece e fica nervosa, olhando para os lados, até o chute.
- **buraco:** depois da rachadura, todo mundo treme de medo; o chão racha mais uma vez antes de abrir.
- **escorregar:** quem errou comemora junto, achando que acertou, e só depois anda até a poça.
- **samurai, golpe com o símbolo e empate:** a guarda (o brilho na lâmina, a aura, o gingado de boxe) dura mais; quem vai ser passado fica nervosa.
- **titã:** o chão treme três vezes e as outras olham para os lados antes de ela subir.
- **empurrão:** a sorteada ouve alguém vindo e fica nervosa; quem usou vem correndo de mais longe.
- **Conferido:** 166 testes, `tsc` e `eslint`. A composição de cada cena foi conferida desenhando o roteiro em 8 instantes (chute, empurrão, samurai e titã).

**Os passos (2026-12-04).** O autor: "faltou os sons dos passos quando anda". Os passos não são marcados cena por cena: ficam presos às animações de andar e correr (`PASSOS` em `roteiro.tsx`), no quadro em que o pé encosta no chão. Em `anda` são dois passos por volta (o pé que estava no ar desce, desenhos 1→0 e 3→2); em `chute_corre` e `boxe_corre`, quando o corpo desce (desenhos 0 e 3); na `empurrada`, os passos do tropeço. Quando duas Aquas andam juntas (o escorregar, o empate), o passo do mesmo instante toca uma vez só. Os passos tocam mais baixo que os golpes. Conferido com um teste novo (o intervalo dos passos e nada repetido), `tsc` e `eslint`. **O pulo (2026-12-04).** O autor: "os efeitos deles pulando?". Do mesmo jeito: o som `pulo` fica preso às animações `comemora` e `festa`, no quadro em que a Aqua sai do chão (a festa tem dois pulos por volta), mais baixo que os passos (volume 0,35), porque na festa as seis pulam fora de compasso.

**Os efeitos sonoros para o ElevenLabs** (decisões 28 e 29). Salvar cada um como `web/public/sons/<arquivo>.mp3`. Os tempos são do roteiro da cena.

| Arquivo | Quando toca | Duração | Texto (*prompt*) |
|---|---|---|---|
| `roleta_tique` | cada vez que a luz da roleta pula | 0,1 s | ✓ pronto (arquivo do autor, 2026-12-02) |
| `roleta_para` | a luz para em quem ganhou e no power-up | 0,8 s | ✓ pronto (arquivo do autor, 2026-12-02) |
| `powerup_usou` | começo das cenas de quem usou power-up | 1,2 s | ✓ pronto (arquivo do autor, 2026-12-02) |
| `tita_tremor` | o chão treme antes da titã aparecer | 0,6 s | ✓ pronto (arquivo do autor, 2026-12-02) |
| `tita_batida` | as mãos da titã batem na muralha | 0,6 s | ✓ pronto (arquivo do autor, 2026-12-02) |
| `empurrao` | quem usou o "Sua vez!" empurra a sorteada | 0,5 s | ✓ pronto (arquivo do autor, 2026-12-02) |
| `holofote` | o holofote acende em cima da sorteada | 1 s | ✓ pronto (arquivo do autor, 2026-12-06) |
| `chute` | o chute que tira quem errou da tela | 0,4 s | ✓ pronto (arquivo do autor, 2026-12-02) |
| `voando` | quem levou o chute sai voando | 1 s | ✓ pronto (arquivo do autor, 2026-12-02) |
| `vitoria` | quem chutou comemora ("+880 para Mari") | 1,5 s | ✓ pronto (arquivo do autor, 2026-12-02) |
| `festa` | todo mundo acertou | 2,5 s | ✓ pronto (arquivo do autor, 2026-12-02) |
| `buraco_racha` | o chão racha | 0,7 s | ✓ pronto (arquivo do autor, 2026-12-02) |
| `buraco_queda` | o buraco abre e todo mundo cai | 1,5 s | ✓ pronto (arquivo do autor, 2026-12-02) |
| `buraco_desaba` | o piso cede e se parte, 2 quadros antes de virar buraco (autor, 2026-12-04: "falta o som do chão desabando") | 1,2 s | ✓ pronto (arquivo do autor, 2026-12-06) |
| `escorrega` | quem errou escorrega na poça | 0,5 s | ✓ pronto (arquivo do autor, 2026-12-02) |
| `tombo` | bate no chão depois de escorregar | 0,5 s | ✓ pronto (arquivo do autor, 2026-12-02) |
| `corte` | o risco do samurai atravessa a tela | 0,6 s | ✓ pronto (arquivo do autor, 2026-12-02) |
| `tchin` | a espada entra toda na bainha | 0,8 s | ✓ pronto (arquivo do autor, 2026-12-02) |
| `akuma_desliza` | a aura sobe e ela desliza até a outra | 0,5 s | ✓ pronto (arquivo do autor, 2026-12-02) |
| `akuma_golpes` | os golpes no escuro | 0,8 s | ✓ pronto (arquivo do autor, 2026-12-02) |
| `akuma_simbolo` | o símbolo acende nas costas | 1,2 s | ✓ pronto (arquivo do autor, 2026-12-02) |
| `soco_cruzado` | as duas se socam ao mesmo tempo (quadro congelado) | 0,8 s | ✓ pronto (arquivo do autor, 2026-12-02) |
| `nocaute` | as duas caem sentadas, tontas | 1 s | ✓ pronto (arquivo do autor, 2026-12-02) |
| `passo` | cada passo de quem anda (o chute, o escorregar); toca a cada 4 quadros, mais baixo (volume 0,45) | 0,5 s | ✓ pronto (arquivo do autor, 2026-12-06) |
| `passo_corrida` | cada passo de quem corre (o chute, o empate, o empurrão) e os passos do tropeço da sorteada; a cada 3 quadros, volume 0,5 | 0,5 s | ✓ pronto (arquivo do autor, 2026-12-06) |
| `pulo` | cada pulo de quem comemora (o escorregar, o chute) e da festa, quando sai do chão; volume 0,35 | 0,4 s | ✓ pronto (arquivo do autor, 2026-12-06) |

Dica: no ElevenLabs (Sound Effects), escrever o texto em inglês, marcar a duração da tabela e gerar algumas versões de cada para escolher. Para os sons combinarem entre si, os textos repetem "Japanese console … game".

## Nomes técnicos

| Nome | O que é |
|---|---|
| **Efeito sonoro** (*SFX*, *sound effect*) | som curto ligado a uma ação (clique, acerto), diferente da música de fundo (*BGM*, *background music*) |
| **Política de autoplay** (*autoplay policy*) | regra do navegador: a página só toca som depois que a pessoa clica em algo |
| **Vista de três quartos** (*three-quarter view*) | a câmera alta e meio de lado dos RPGs em pixel: vê o chão como piso e, de cada personagem, o topo e a frente |
| **Corte** (*cut*) | troca direta de um enquadramento para outro, sem a câmera andar (no buraco: de longe para o fundo, de perto) |
| **Latência** | o atraso para uma mensagem ir de um computador ao outro |
| **Cena de transição** (*cutscene*) | animação curta entre duas partes do jogo, em que o jogador só assiste |
| **Sprite / quadro** (*frame*) | cada desenho parado de uma animação; trocar os quadros rápido dá o movimento |
| **Quadros por segundo** (*FPS*, *frames per second*) | quantos desenhos aparecem em 1 s; as cenas usam 30 |
| **Quadro-chave e quadros do meio** (*keyframe*, *in-between*) | o quadro-chave é a pose importante (o chute); os do meio ligam uma pose à outra para o movimento não pular |
| **Amassa e estica** (*squash and stretch*) | o corpo fica mais baixo e largo ao bater, mais alto e fino ao sair do chão; dá peso ao movimento |
| **Antecipação** (*anticipation*) | um movimento pequeno para o lado contrário antes do principal (agachar antes de pular) |
| **Borrão de movimento** (*smear frame*) | um quadro esticado num movimento muito rápido, que o olho lê como velocidade |
| **Power-up** | item que dá uma vantagem (ou atrapalha os outros) por um tempo curto |
| **Pedido × ordem** (*request*, *command*) | o aluno pede ("usar a caixa 2") e quem decide é o professor; numa ordem, quem manda decide sozinho, e aí qualquer um com o DevTools mandaria |
| **Fila de turnos** (*turn order*) | quem joga em que ordem; no "Sua vez!", a pergunta ganha uma vez só da pessoa sorteada antes da vez da turma |
| **Inventário** (*inventory*) | as caixas onde o jogador guarda os itens que ganhou até usar |
| **Fonte da verdade** (*source of truth*) | o único lugar com a versão oficial de uma informação; as outras telas mostram uma cópia. Aqui, a aba do professor |
| **Servidor autoritativo** (*authoritative server*) | o computador que decide o que vale; os outros só pedem. "Nunca confie no cliente": o que roda no computador do aluno ele pode mudar no DevTools |
| **Mecânica de recuperação** (*catch-up mechanic*, *rubber banding*) | regra que ajuda quem está atrás a alcançar quem está na frente, para o jogo não acabar cedo |
| **Estado ocioso** (*idle*) | a animação de quem está parado esperando (respirar, balançar, acenar), em laço; no fim das cenas, só ela se mexe |
| **Troca pelo branco** (*dip to white*, um tipo de *fade*) | a tela velha some num branco e a nova sai dele, em vez de trocar de uma vez (*hard cut*) |
| **Texto de pedido** (*prompt*) | a frase que se escreve para uma IA gerar algo; aqui, o som no ElevenLabs |
| **Movimento reduzido** (*prefers-reduced-motion*) | opção do sistema para quem passa mal com animação; o site troca a animação por algo parado |

## Consequências

**Positivas**
- O quiz vira um jogo: som, disputa por tempo e cenas que a turma quer ver.
- Fica mais difícil copiar do vizinho.
- Os temas seguem as abas do lab, então cada aba nova ganha o seu tema no quiz.
- O professor escolhe quanto "caos" quer: power-ups desligados deixam o quiz mais sério.

**Negativas / custos**
- Muito desenho novo: quadros da Aqua (chute, voo, queda, festa), as cenas e a roleta, tudo no Figma antes.
- Pontos por rapidez premiam quem é rápido e não só quem entende. Um aluno que pensa devagar e acerta tudo pode ficar atrás.
- As cenas somam uns 5 s por pergunta: num quiz de 20 perguntas, quase 2 minutos a mais.
- ~~A Aqua bagunceira desfaz a regra da mesma ordem em todo lugar ([ADR-0034](0034-quiz-ao-vivo.md)): enquanto ela age, a letra do projetor não bate com a do aluno.~~ Com o "Sua vez!" (decisão 24) a ordem volta a ser a mesma em todo lugar.
- O "Sua vez!" deixa a pergunta mais longa: a vez da pessoa sorteada e depois a vez da turma.

**Riscos e mitigação**
- *Trapaça no tempo:* com pontos por rapidez, mandar um tempo falso passa a valer a pena. **Mitigação:** a aba do professor mede o tempo (seção 3).
- *Barulho na sala:* 30 computadores tocando ao mesmo tempo. **Resolvido:** todo som toca só no projetor (decisão 10).
- *Muitas Aquas na cena:* não cabem 30 com a ação visível. **Mitigação:** a cena mostra até ~12 e resume o resto.
- *Power-up desequilibrando:* a roleta entre os 3 primeiros (decisão 8) ajuda; se o líder ainda disparar, revisitar depois da primeira aula.

## Quando revisitar

- Depois de usar numa aula: se a turma reclamar de pontos por rapidez, voltar a pensar num acerto lento que vale mais.
- Quando a aba Busca por significado chegar na `main`: escrever os modelos de pergunta do tema.
- Quando o lab ganhar outras abas ou recursos ([ADR-0029](0029-saida-com-varias-cores.md), [ADR-0030](0030-entradas-alem-de-cor.md)): cada uma vira tema ou assunto no Customizado.
