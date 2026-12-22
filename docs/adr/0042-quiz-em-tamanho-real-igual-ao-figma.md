# ADR-0042 · Quiz em tamanho real, igual ao Figma, sem logo no projetor

- **Status:** Aceita. Palavras do autor em 2026-12-21:
  - sobre o zoom: "é pra ficar igual ao do Figma, tira o zoom";
  - sobre a logo e o nome no projetor: "sim, é pra tirar isso".
- **Data:** 2026-12-21
- **Decisores:** Eduardo (autor), com a comparação da Grace
- **Substitui:** o zoom de 90% da [ADR-0034](0034-quiz-ao-vivo.md) (linha "O quiz fica em 90% no computador e no projetor")
- **Usa:** a regra "quadro aprovado vira código exato"

## Contexto

A Grace comparou o site com o Figma, quadro por quadro. A maior parte das diferenças de tamanho vinha de duas regras que brigavam:
- **A ADR-0034** encolhia o quiz para 90% com o CSS `zoom`. O `zoom` diminui tudo de uma vez: texto, espaços e desenho.
- **Os quadros do Figma** são desenhados em 1440 × 900 a 100%: o conteúdo tem 1200 px e começa em x = 120.

O autor também viu, no projetor, a logo da Aqua com o nome "LearningThinking", e uma barra de rolagem lateral. O Figma não tem logo nem nome no topo das telas do professor, embora os quadros não fossem iguais entre si.

## Decisão

1. **Sem zoom.** O `.quiz-menor` sai do `globals.css`, e o `app/quiz/layout.tsx` não encolhe mais nada. 1 px do Figma é 1 px na tela.
2. **Sem logo e sem nome no topo do projetor nem nas telas do aluno.** O autor, ao ver que a logo ainda aparecia: "mas por que ainda tem o LearningThinking e o logo no quiz?". Em 2026-12-21 a logo também saiu das telas do aluno de entrar, esperar e fim (`Moldura` em `QuizAluno.tsx`) e dos quadros D1, D2 e D6 no Figma.
   - Não aparecem em nenhuma tela do professor: espera, pergunta, resultado e fim.
   - O topo do site continua nas páginas que não são projetadas: a aba do quiz (P0) e criar sala (P1).
   - O Figma ficou igual: o nome e a Aqua saíram de todos os quadros do HOST.
3. **Medidas do Figma no projetor.**
   - O topo tem 72 px.
   - O conteúdo tem 1200 px, a partir de x = 120.
   - O título tem 44 px bold nas alternativas e 40 px nas contas.
   - As alternativas usam o círculo aqua-50 com a letra aqua-ink. Os cartões têm borda #D2D2D7 de 2 px e raio de 24.
   - O desenho fica numa coluna de 560 px, com 40 px de espaço até as alternativas, que têm 600 px. As duas colunas têm 440 px de altura.
   - No rodapé, a pílula tem 60 px de altura, e os botões têm 120 e 180 px.
4. **A tela não rola.**
   - O desenho da rede tem no máximo 852 px, como no P3b, e nunca é mais alto que a janela permite.
   - As colunas com o desenho e as alternativas encolhem quando a janela é baixa: `min(440px, 100dvh − 400px)`.
5. **Contraste.** O `--text-subtle` passa de #86868B (3,6:1) para **#737378** (4,7:1), no site e no Figma.

## Consequências

- Em notebooks com a tela em 125% (cerca de 1536 × 730), o projetor fica maior que antes. Por isso a altura das colunas depende da janela.
- Telas do quiz que ainda não têm quadro no Figma ficam em 100% e podem parecer grandes. Elas vão para o Figma antes de ganhar medida.
- No celular nada muda: o zoom já não valia abaixo de 640 px.

## Adendo (2026-12-21): janelas mais baixas que 900 px

O Figma é desenhado em 1440 × 900. Num notebook com a janela útil de uns 1530 × 730, o topo, o título e o rodapé ficavam com o tamanho do Figma, e quem perdia espaço era a rede. As telas de resultado e a roleta passavam da altura e a página rolava. O autor reclamou: "AINDA TEM A BARRA" e "os textos ficaram muito grandes e os neurônios e camadas ficaram pequenos".

Decisões:
- **A página do jogo nunca rola.** Margens, o topo (88 px), o título, o rodapé e os botões encolhem com a altura da janela (`clamp(…, N dvh, …)`). Em 900 px de altura, tudo fica exatamente como no Figma.
- **A rede é o principal.** Nas perguntas com o desenho, ela ocupa toda a altura que sobra, na proporção do desenho (900 × 400). Isso usa container query (`container-type: size`, `min(100cqw, 100cqh × 2,25)`), e por isso a rede pode passar dos 852 px do P3b.
- **O lembrete do rodapé fica pequeno.** "Responda no seu computador: **A, B, C ou D**" virou "No computador: **A, B, C ou D**", em 15 px, sem pílula. O autor: "o aluno já sabe que é pra ele responder".
- **As cenas de resultado** encolhem o palco (1280 × 440) com a altura. **O placar** tem linhas de 40 a 62 px e, se a conta for longa numa janela baixa, só o cartão da conta rola. **A roleta do power-up** tem cartões de 260 a 400 px. **O pódio** tem degraus na proporção de 900 px; a lista "as perguntas que a turma mais errou ↓" continua abaixo, de propósito.
- **Fica de fora:** a página inicial do quiz e a de criar sala são páginas do site, com o menu, e ainda rolam em janelas baixas.

