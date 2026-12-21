# ADR-0041 · Barra do GSDevTools para revisar as animações, só no modo desenvolvedor

- **Status:** Aceita (autor, 2026-12-18: "pode usar esse GSDevTools SÓ NO MODO DESENVOLVEDOR, não ao público").
- **Data:** 2026-12-18
- **Decisores:** Eduardo (autor), com proposta da IA
- **Usa:** a regra de animar só com timelines do GSAP; [ADR-0040](0040-quiz-com-cara-de-jogo.md) (a prévia das cenas em `/quiz/cenas-teste`)

## Contexto

O autor quer um jeito de testar as animações. A `/quiz/cenas-teste` já toca as cenas do quiz com velocidade 1×, ½× e ¼×, mas as outras animações (o hero, as partículas da Home, a Aqua, a roleta, o pódio) não têm nada parecido. E o Bento (o agente que testa no navegador) não conseguia ver as animações: com o painel do navegador escondido, o relógio do GSAP fica lento ou parado.

A IA propôs primeiro uma página inteira, uma "bancada de animações". O autor perguntou se não havia outro jeito. Havia: o próprio GSAP traz o **GSDevTools**, um plugin oficial (vem no pacote `gsap` 3.15, gratuito) que põe uma barra de controle no rodapé de **qualquer página**.

## Decisão

1. **A barra só existe no modo desenvolvedor.** O layout (`app/layout.tsx`) monta o componente `FerramentasDoGsap` só quando `NODE_ENV` (a variável que diz se o site roda em desenvolvimento ou em produção) é `development`, ou seja, com `next dev`. No `next build`, que gera o site publicado, o Next troca essa conta por "falso" e o plugin não entra no pacote que vai para o navegador. Conferido no build: nenhum arquivo de `.next/static` tem o GSDevTools, e o componente virou uma casca vazia.
2. **Ela só aparece quando pedida:** com `?gsap=1` no fim da URL (por exemplo `localhost:3100/quiz/cenas-teste/?cena=festa&gsap=1`). Sem isso, nem no modo dev ela aparece.
3. **Ela se liga sozinha à animação que acabou de começar.** O GSDevTools, sozinho, só grava as animações que já existem quando a página abre. Aqui quase todas nascem depois: a cena começa num clique, a Aqua reage a uma resposta. Então o componente olha, duas vezes por segundo, as timelines do relógio global do GSAP (`globalTimeline`) e liga a barra à última que começou, desde que dure pelo menos 1 segundo e tenha fim. Ficam de fora os **laços infinitos** (`repeat: -1`, como o idle da Aqua, que não têm um fim até onde arrastar) e os pulinhos de 0,35 s (um número que aparece), que roubariam a barra.
4. **O que a barra faz:** tocar, pausar, arrastar o tempo (a animação para no quadro escolhido), marcar um trecho para repetir e mudar a velocidade. Com `persist: false`, ela não lembra o trecho marcado da animação anterior.

## Consequências

**Positivas**
- Dá para revisar qualquer animação parando no quadro exato, sem criar uma página por animação.
- Os agentes (Grace, Toby) podem usar a mesma barra: pausar, arrastar até um ponto e fotografar. (O Bento, citado acima, saiu em 2026-12-21; quem testa no navegador agora é a Grace.)

**Negativas / custos**
- A barra aparece com o nome "[no id]", porque as timelines do site não têm nome. Dar um `id` a cada uma ficou para depois.
- Ela pega só a **última** animação que começou. Com duas ao mesmo tempo (a cena e um número pulando de 1 s), a mais nova ganha.
- **O painel do navegador precisa estar à vista.** Escondido, o navegador para o relógio do GSAP e a barra não acha nada. Isso vale também para os agentes.

## Quando revisitar

- Se o autor quiser escolher a animação pelo nome: dar `id` às timelines e passar o nome na URL (`?gsap=festa`).
- Testes automáticos de timeline com o jest (duração, ordem dos passos, onde cada uma termina, movimento reduzido) foram propostos e ficaram para outra tarefa.
