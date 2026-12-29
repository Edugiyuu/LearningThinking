# Architecture Decision Records (ADRs)

Registro das decisões de arquitetura do projeto. Formato baseado em [MADR](https://adr.github.io/madr/), escrito em português.

## Como usar

1. Copie [`0000-template.md`](0000-template.md) para `NNNN-titulo-curto.md` (próximo número livre).
2. Preencha com status **Proposta**.
3. Discuta (PR ou conversa) → mude para **Aceita** ou **Rejeitada**.
4. Nunca apague um ADR. Se a decisão mudar, crie um novo e marque o antigo como **Substituída por ADR-XXXX**.

## Índice

| # | Decisão | Status |
|---|---|---|
| [0001](0001-registrar-decisoes-com-adrs.md) | Registrar decisões de arquitetura com ADRs | Proposta (IA) |
| [0002](0002-stack-nextjs-typescript.md) | Next.js + TypeScript, estático-primeiro | Substituída por 0017 |
| [0003](0003-conteudo-em-mdx.md) | Conteúdo das aulas em MDX versionado no Git | Proposta (IA) |
| [0004](0004-nucleo-de-simulacao-compartilhado.md) | Núcleo de simulação compartilhado entre aula e laboratório | Substituída por 0013 |
| [0005](0005-ml-no-navegador.md) | ML roda no navegador: mini-engine própria + Transformers.js em Web Workers | Proposta (IA) |
| [0006](0006-llm-replay-e-ao-vivo.md) | LLM em modo replay por padrão, ao vivo opcional via proxy | Proposta (IA) |
| [0007](0007-estilo-tailwind-radix-tokens.md) | Estilo com Tailwind CSS + Radix + design tokens | Proposta (IA) |
| [0008](0008-animacao-e-visualizacao.md) | Animação com Motion; visualização em SVG/Canvas/WebGL conforme volume | Proposta (IA) |
| [0009](0009-sem-backend-no-mvp.md) | Sem contas nem banco de dados no MVP | Proposta (IA) |
| [0010](0010-i18n-pt-br-primeiro.md) | Português (pt-BR) primeiro, preparado para i18n | Proposta (IA) |
| [0011](0011-acessibilidade-e-movimento.md) | Acessibilidade e *reduced motion* como requisitos | Proposta (IA) |
| [0012](0012-hospedagem-e-ci.md) | Hospedagem na Vercel e CI no GitHub Actions | Hospedagem substituída por 0033 |
| [0013](0013-formato-tutoriais-e-laboratorio.md) | Laboratório estilo Tinkercad + tutoriais em páginas separadas | **Aceita** (autor) |
| [0014](0014-laboratorio-abas-projetos-e-erros.md) | Laboratório: abas por tema, projetos e erros visíveis | **Aceita** (autor) |
| [0015](0015-aba-redes-neurais-montagem.md) | Aba Redes neurais: camadas, neurônios, exemplos e treino | **Aceita** (autor) |
| [0016](0016-modo-debug-backward-pass.md) | Modo "debug": backward pass passo a passo | **Aceita** (autor), adiada |
| [0017](0017-stack.md) | Stack (Next.js, GSAP, React Flow, sem backend na v1) | **Aceita** (autor) |
| [0018](0018-primeira-entrega-design.md) | Primeira entrega: telas no Figma (Home, Novo projeto, Laboratório), tema claro, aqua, logo, fios, contas passo a passo | **Aceita** (autor) |
| [0019](0019-projeto-real-home.md) | Início do projeto real em `web/` e a Home em código | **Aceita** (autor), detalhes propostos pela IA |
| [0020](0020-laboratorio-em-codigo.md) | Laboratório em código a partir do teste técnico, salvando no navegador | **Aceita** (autor), detalhes propostos pela IA |
| [0021](0021-bolinhas-cores-e-espremer.md) | Bolinhas nas linhas (GSAP), verde/vermelho para o sinal, passo do espremer explicado | **Aceita** (autor), detalhes propostos pela IA |
| [0022](0022-tutoriais-com-a-aqua.md) | Tutoriais: trilha com a Aqua e aulas passo a passo com teste rápido | **Aceita** (autor) a aba; formato proposto pela IA, em revisão; formato e lista trocados pela 0044 |
| [0023](0023-sigmoide-em-passos-e-tutorial-01-com-o-lab.md) | Sigmoide em passos (lab e tutorial 03) e tutorial 01 com o exemplo do laboratório | **Aceita** (autor) |
| [0024](0024-treinar-com-backpropagation.md) | Treinar: backpropagation no laboratório (exemplos editáveis, erro ao vivo, gráfico + tabela, passinho em 3 opções) | **Aceita** (autor), detalhes técnicos propostos pela IA |
| [0025](0025-bloco-backward-pass.md) | Bloco Backward pass: a culpa voltando passo a passo (Mostrar/Salvar, termômetro, bolinha de culpa, sinais + − =, lupa) | **Aceita** (autor) |
| [0026](0026-modo-foco.md) | Modo Foco no Rodar: zoom no passo da vez, culpa com sinal e de onde ela vem | **Aceita** (autor), falta Figma |
| [0027](0027-testes-com-jest.md) | Testes automatizados com Jest (tipos conferidos no `npm test`, `expect` no lugar do `assert`) | **Aceita** (autor) |
| [0028](0028-aba-da-aqua.md) | Aba da Aqua: perguntar uma cor para a rede treinada (resposta do forward pass, Aqua com poses, zoom na cabeça para ver como ela pensou) | **Aceita** (autor), telas no Figma e código feito |
| [0029](0029-saida-com-varias-cores.md) | Saída com várias cores: o aluno escolhe as cores nos Dados, um neurônio por cor, softmax no fim | Proposta, adiada (depois da aba da Aqua) |
| [0030](0030-entradas-alem-de-cor.md) | Entradas além de cor no tema Redes neurais: grade de pixels, ponto no plano ou ficha com características | Proposta, adiada (até o autor escolher a próxima entrada) |
| [0031](0031-paineis-recolhiveis.md) | Painéis Blocos e Contas recolhíveis: setinha fina no meio da borda, abre e fecha com timeline do GSAP | **Aceita** (autor), telas no Figma e código feito |
| [0032](0032-salvar-sem-travar-e-blocos-animados.md) | Salvar sem travar (assinatura + debounce, nada salva no meio do arraste), arrastar sem redesenhar o que está parado, topo responsivo e blocos que entram e saem com GSAP | **Aceita** (autor), código feito |
| [0033](0033-publicar-no-github-pages.md) | Publicar no GitHub Pages: export estático do Next.js, deploy pelo GitHub Actions a cada push na `main` (testes e lint antes) | **Aceita** (autor), código feito |
| [0034](0034-quiz-ao-vivo.md) | Quiz ao vivo estilo Kahoot: a aba do professor vira a sala (WebRTC + PeerJS, sem servidor, qualquer rede), código de entrada, perguntas por modelo com números sorteados (por aluno ou por turma), resposta em alternativas ou no desenho da rede, temas Geral / Só forward | **Aceita** (autor): aba própria "Quiz ao vivo" + botão na Home, código + QR, 1000 por acerto sem bônus de rapidez, 3 a 20 perguntas, explicação só no projetor, placar com +1000 e quem subiu/desceu, colegas na espera, pódio e aba Turma, aluno no celular ou no PC; Figma revisado e código feito |
| [0035](0035-revisao-de-ui-ux.md) | Revisão de UI/UX: falhas achadas no site (laboratório, tutoriais, quiz), comparação com o Figma e correções propostas | Aplicada; falta o teste na escola e a revisão do autor nas telas novas |
| [0036](0036-cena-animada-no-hero.md) | Hero da Home: cena em SVG + GSAP. v2: a Aqua no meio de neurônios espalhados (disco de Poisson, 3 vizinhos), onda de ativação pelo caminho mais curto (Dijkstra) enquanto a câmera afasta, sem quadro (bordas somem no branco), toca sozinha com botão de pausa | **Aceita** (autor): v2 aprovada no Figma e implementada; desempenho no celular a medir |
| [0037](0037-aba-busca-por-significado.md) | Aba Busca por significado: como seria (blocos Frases, Embedding, Pergunta, Comparar, Resultado; mapa 2D; de onde vêm os números do embedding) | Proposta, rascunho para discussão |
| [0038](0038-home-com-rolagem-de-particulas.md) | Home com rolagem: uma nuvem de partículas (canvas 2D + GSAP) presa atrás das seções muda de forma a cada seção, igual aos quadros do Figma (campo com a Aqua → neurônio com cometas → bancada → lupa na rede → o Claude pensando na Aqua → nuvem em volta do card do hover → Explore se montando → Aqua no fim); rolagem suave com o ScrollSmoother, viagem fluida em S, o mouse afasta os pontos, menu fixo | **Aceita** (autor): implementada; falta testar no celular |
| [0040](0040-quiz-com-cara-de-jogo.md) | Quiz com cara de jogo: efeitos sonoros, resposta escondida no computador do aluno, pontos por rapidez (500 a 1000), cenas de transição com as mini-Aquas (estilo Mario Party), temas Classificador / Busca por significado / Customizado, power-ups ligados pelo professor (Dobro ou nada, a Aqua bagunceira) | Proposta: pontos de 500 a 1000, roleta entre os 3 primeiros e power-up sorteado, entregue na transição, som só no projetor (.mp3 do autor), só o Dobro ou nada tira pontos (500 fixos), melhorar as perguntas atuais (por último); falta a P4 no Figma e outros power-ups |
| [0041](0041-barra-do-gsap-so-no-modo-dev.md) | Barra do GSDevTools (plugin oficial do GSAP) para revisar as animações: tocar, pausar, arrastar o tempo e mudar a velocidade em qualquer página, com `?gsap=1`; liga-se sozinha à última animação que começou | **Aceita** (autor): só no modo desenvolvedor, fora do site publicado (conferido no build) |
| [0042](0042-quiz-em-tamanho-real-igual-ao-figma.md) | Quiz em tamanho real (sai o zoom de 90% da 0034), igual aos quadros do Figma de 1440 px; sem logo e sem nome no topo do projetor; a tela não rola (o desenho da rede e as colunas encolhem com a janela); `--text-subtle` vira #737378 | **Aceita** (autor) |
| [0044](0044-tutoriais-um-conceito-por-vez.md) | Tutoriais: um conceito por vez. 11 tutoriais curtos em 3 grupos (Um neurônio, A rede, Aprender), tela de passo com uma frase e um só quadro de apoio, história como extra | **Aceita** (autor); em código na branch `feat/tutoriais-um-conceito` |
