// As cenas de transição (ADR-0040, seção 4; quadros C1 a C7 do Figma) como roteiros.
// Cada função recebe o que aconteceu (lib/quiz/cenas.ts) e diz quem entra, onde e quando.
// Os textos não usam "o"/"a" antes do apelido: o quiz não sabe o gênero de ninguém.

import type { Cena } from "@/lib/quiz/cenas";
import { PERDE_NO_DOBRO } from "@/lib/quiz/powerups";
import { ordinal } from "../comum";
import { ANIMACOES, FPS } from "./quadros";
import { CINZA_PLAQUINHA, Estrela, LARG, MeiaPlaquinha, Plaquinha, Roteiro, TOPO_DO_QUADRO, U, primeiroQuadro } from "./roteiro";

export function roteiroDa(cena: Cena): Roteiro {
  switch (cena.tipo) {
    case "chute":
      return chute(cena);
    case "festa":
      return festa(cena);
    case "buraco":
      return buraco(cena);
    case "escorregar":
      return escorregar(cena);
    case "samurai":
      return samurai(cena);
    case "akuma":
      return akuma(cena);
    case "counter":
      return counter(cena);
  }
}

/** Seis lugares no chão, lado a lado (C2, C3); o último ainda tem espaço para o "Z" de quem dorme. */
const lugar = (i: number) => 3 + i * 29;

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/* ---------- C1 · Só um acertou: chuta os outros para fora da tela ---------- */

function chute(c: Extract<Cena, { tipo: "chute" }>): Roteiro {
  const partes = [c.nErraram && plural(c.nErraram, "errou", "erraram"), c.nDormindo && plural(c.nDormindo, "não respondeu", "não responderam")].filter(Boolean);
  const r = new Roteiro(4.2, `Só ${c.quem.apelido} acertou!`, partes.join(" · "));
  const v = r.ator("v", c.quem.apelido, 8, "chute_preparo");
  // quem errou fica perto (é chutado); quem dormiu fica no fim da fila
  const vitimas = c.erraram.map((x, i) => r.ator(`e${i}`, x.apelido, 46 + i * 27, "parada"));
  c.dormindo.forEach((x, i) => {
    const id = r.ator(`d${i}`, x.apelido, 46 + (vitimas.length + i) * 27, "dormindo", false, i * 13);
    r.dormir(id, i * 13);
  });
  const alvo = vitimas.length ? 46 - 24 : 8;
  vitimas.forEach((e, i) => r.animar(0.5 + i * 0.06, e, "susto")); // o susto, um depois do outro
  r.animar(1.1, v, "chute_preparo"); // vai para trás e puxa a perna
  r.mover(1.4, v, { x: alvo }, 0.25, "power2.in");
  r.animar(1.4, v, "chute_corre", 1.65);
  r.animar(1.65, v, "chute_chute"); // o chute, com o borrão da perna
  r.tremer(1.65, 0.25);
  r.som(1.65, "chute");
  if (vitimas.length) r.som(1.75, "voando");
  vitimas.forEach((e, i) => {
    r.animar(1.65, e, "chutada");
    r.animar(1.75, e, "voando"); // voando de lado, se debatendo, até sair da tela
    r.esconder(1.75, `${e}-nome`);
    r.mover(1.75 + i * 0.05, e, { x: 190 + i * 10, y: -40 - i * 8 }, 0.8, "power1.in");
  });
  r.texto(1.85, `Só ${c.quem.apelido} acertou!`, "…e chuta quem errou para fora da tela");
  r.mover(2.7, v, { x: 68 }, 0.35, "power2.out");
  r.texto(2.7, `+${c.quem.ganhou} para ${c.quem.apelido}`, "Ninguém mais acertou");
  r.som(2.7, "vitoria");
  r.animar(2.7, v, "comemora");
  return r;
}

/* ---------- C2 · Todos acertaram: festa ---------- */

function festa(c: Extract<Cena, { tipo: "festa" }>): Roteiro {
  const r = new Roteiro(3, "Todo mundo acertou!", `${c.total} de ${c.total} · festa`);
  r.som(0, "festa");
  c.quem.forEach((x, i) => {
    const fase = (i * 11) % 32; // cada uma num ponto do pulo
    const id = r.ator(`f${i}`, x.apelido, lugar(i), "festa", false, fase);
    r.animar(0, id, "festa", r.duracao, fase);
  });
  return r;
}

/* ---------- C3 · Ninguém acertou: o buraco gigante ---------- */

function buraco(c: Extract<Cena, { tipo: "buraco" }>): Roteiro {
  const r = new Roteiro(3.2, "Ninguém acertou…", "O chão some e todo mundo cai junto");
  const ids = c.quem.map((x, i) => r.ator(`b${i}`, x.apelido, lugar(i), "parada"));
  ids.forEach((id) => r.animar(0.6, id, "buraco_racha")); // o chão racha, ela olha para baixo e treme
  r.tremer(0.6, 0.3);
  r.som(0.6, "buraco_racha");
  // o buraco abre do meio para as pontas; cada uma cai quando ele chega embaixo dela
  const abre = 1.3;
  const abrindo = 0.3;
  r.buraco(abre, abrindo);
  r.som(abre, "buraco_queda");
  ids.forEach((id, i) => {
    const meio = (lugar(i) + 15) * U;
    const cai = abre + (abrindo * Math.abs(meio - LARG / 2)) / (LARG / 2) + 1 / FPS;
    r.animar(cai, id, "buraco_cai"); // um instante no ar, estica e cai
    r.animar(cai + 16 / FPS, id, "buraco_tchau"); // só os bracinhos para fora, acenando
  });
  return r;
}

/* ---------- C4 · A maioria acertou: quem errou escorrega ---------- */

function escorregar(c: Extract<Cena, { tipo: "escorregar" }>): Roteiro {
  const r = new Roteiro(3.4, `${c.nAcertaram} de ${c.total} acertaram`, "Quem errou escorrega");
  c.acertaram.forEach((x, i) => {
    const fase = (i * 7) % 16;
    const id = r.ator(`a${i}`, x.apelido, lugar(i), "comemora", false, fase);
    r.animar(0, id, "comemora", r.duracao, fase);
  });
  if (c.erraram.some((x) => x.como !== "sem-resposta")) {
    r.som(0.9, "escorrega"); // todas escorregam juntas: um som só
    r.som(0.9 + 13 / FPS, "tombo");
  }
  c.erraram.forEach((x, j) => {
    const onde = lugar(c.acertaram.length + j);
    if (x.como === "sem-resposta") {
      // quem não respondeu dorme e fica para trás
      const id = r.ator(`e${j}`, x.apelido, onde, "dormindo", false, j * 13);
      return r.dormir(id, j * 13);
    }
    const id = r.ator(`e${j}`, x.apelido, onde, "anda");
    // a poça fica no chão (não anda com a Aqua)
    r.coisa({
      id: `poca-${j}`,
      camada: "atras",
      desenho: (
        <g transform={`translate(${onde * U} ${TOPO_DO_QUADRO})`} fill="#BFE9F5">
          <rect x={21 * U} y={21 * U} width={7 * U} height={U} />
          <rect x={22 * U} y={20 * U} width={5 * U} height={U} />
        </g>
      ),
    });
    r.mover(0, id, { x: onde + 4 }, 0.9, "none"); // anda até a poça
    r.animar(0, id, "anda", 0.9);
    r.animar(0.9, id, "escorrega"); // o pé desliza, pés para cima, cai
    r.tremer(0.9 + 13 / FPS, 0.15); // o quadro em que bate no chão
    r.animar(0.9 + 20 / FPS, id, "tonta"); // estrelinhas girando
  });
  return r;
}

/* ---------- C6 · Samurai: quem passa alguém some, corta a plaquinha e aparece do outro lado ---------- */

function samurai(c: Extract<Cena, { tipo: "samurai" | "akuma" }>): Roteiro {
  const { quem, passou, posicao } = c;
  const lugarDele = ordinal(posicao);
  const r = new Roteiro(3, `Duelo pelo ${lugarDele} lugar!`, `${quem.apelido} vai passar ${passou.apelido}…`);
  const a = r.ator("a", quem.apelido, 40, "samurai_guarda");
  const b = r.ator("b", passou.apelido, 110, "parada");
  r.animar(0, a, "samurai_guarda", 0.9); // parada, firme; o brilho passa pela lâmina
  // a plaquinha de antes de cada um; quem leva o corte é a plaquinha, nunca a Aqua
  // plaquinhas grandes (pedido do autor: as posições estavam pequenas)
  r.coisa({ id: "placa-a", naAqua: a, desenho: <Plaquinha grande texto={ordinal(quem.antes ?? posicao)} cor={CINZA_PLAQUINHA} /> });
  r.coisa({ id: "placa-a-nova", naAqua: a, escondida: true, desenho: <Plaquinha grande texto={lugarDele} /> });
  r.coisa({ id: "placa-b", naAqua: b, desenho: <Plaquinha grande texto={ordinal(passou.antes ?? posicao)} /> });
  const numero = String(passou.antes ?? posicao);
  r.coisa({ id: "meia-esq", naAqua: b, escondida: true, desenho: <MeiaPlaquinha grande texto={numero} lado="esq" /> });
  r.coisa({ id: "meia-dir", naAqua: b, escondida: true, desenho: <MeiaPlaquinha grande texto="º" lado="dir" /> });
  // o risco branco atravessa a tela na diagonal, passando pela plaquinha de quem foi passado
  r.coisa({ id: "corte", camada: "frente", escondida: true, desenho: <polygon points="200 60 230 52 1240 392 1210 400" fill="#FFFFFF" /> });
  r.coisa({
    id: "tchin",
    camada: "frente",
    escondida: true,
    desenho: (
      <text x={150 * U} y={TOPO_DO_QUADRO + 9 * U} fontWeight={700} fontSize={20} fill="#6E6E73">
        tchin!
      </text>
    ),
  });

  // o corte: a tela escurece, dele sobra o rastro e o risco cresce
  r.palco(0.9, "escuro", true);
  r.animar(0.9, a, "samurai_some"); // agacha, vira um borrão e some; fica o contorno
  r.mostrar(0.9, "corte");
  r.crescer(0.9, "corte", "200 56", 0.1); // o risco atravessa a tela
  r.som(0.9, "corte");
  r.tremer(0.95, 0.3);
  r.texto(0.9, `Duelo pelo ${lugarDele} lugar!`, `${quem.apelido} some e corta a plaquinha de ${passou.apelido}`);
  // do outro lado, de costas, guardando a espada
  r.palco(1.25, "escuro", false);
  r.esconder(1.25, "corte");
  r.mover(1.25, a, { x: 150 }, 0); // teleporte: muda de lugar de uma vez, sem caminho
  r.animar(1.25, a, "samurai_volta"); // chega de costas e guarda a espada devagar
  r.esconder(1.25, "placa-a");
  r.mostrar(1.25, "placa-a-nova");
  r.animar(1.25, b, "susto");
  r.esconder(1.25, "placa-b");
  r.mostrar(1.25, "meia-esq");
  r.mostrar(1.25, "meia-dir");
  r.mover(1.3, "meia-esq", { x: -9, y: 13, giro: -24 }, 0.5, "bounce.out");
  r.mover(1.3, "meia-dir", { x: 9, y: 14, giro: 30 }, 0.5, "bounce.out");
  r.texto(1.25, `${quem.apelido} passou na frente de ${passou.apelido}!`, `Agora o ${lugarDele} lugar é de ${quem.apelido}`);
  r.mostrar(1.25 + 17 / FPS, "tchin"); // quando a espada entra toda na bainha
  r.som(1.25 + 17 / FPS, "tchin");
  return r;
}

/* ---------- C8 · O golpe com o símbolo: a outra cena de ultrapassar (pedido do autor) ---------- */
// Referência ao golpe especial dos jogos de luta: desliza sem andar, a tela apaga, só se veem os
// golpes no escuro e, quando a luz volta, quem passou está de costas com o símbolo nas costas.

function akuma(c: Extract<Cena, { tipo: "samurai" | "akuma" }>): Roteiro {
  const { quem, passou, posicao } = c;
  const lugarDele = ordinal(posicao);
  const r = new Roteiro(3.4, `Duelo pelo ${lugarDele} lugar!`, `${quem.apelido} vai passar ${passou.apelido}…`);
  const a = r.ator("a", quem.apelido, 40, "akuma_guarda");
  const b = r.ator("b", passou.apelido, 110, "parada");
  r.coisa({ id: "placa-a", naAqua: a, desenho: <Plaquinha grande texto={ordinal(quem.antes ?? posicao)} cor={CINZA_PLAQUINHA} /> });
  r.coisa({ id: "placa-a-nova", naAqua: a, escondida: true, desenho: <Plaquinha grande texto={lugarDele} /> });
  r.coisa({ id: "placa-b", naAqua: b, desenho: <Plaquinha grande texto={ordinal(passou.antes ?? posicao)} /> });

  // a aura sobe; depois ela desliza até a outra, sem mexer as pernas
  r.animar(0, a, "akuma_guarda", 0.6);
  r.animar(0.6, a, "akuma_desliza", 1.0);
  r.mover(0.6, a, { x: 110 - 22 }, 0.4, "power1.inOut");
  r.som(0.6, "akuma_desliza");
  r.animar(0.65, b, "susto");
  // a tela apaga: só os golpes no escuro, em cima de quem vai ser passado
  r.palco(1.0, "escuro", true);
  r.esconder(1.0, a);
  r.esconder(1.0, `${b}-nome`);
  r.esconder(1.0, "placa-b");
  r.animar(1.0, b, "akuma_golpe");
  r.tremer(1.05, 0.2);
  r.som(1.0, "akuma_golpes");
  r.tremer(1.4, 0.2);
  r.texto(1.0, `Duelo pelo ${lugarDele} lugar!`, "…");
  // a luz volta: quem passou está do outro lado, de costas, e o símbolo acende
  const volta = 1.0 + 24 / FPS;
  r.palco(volta, "escuro", false);
  r.mover(volta, a, { x: 140 }, 0);
  r.mostrar(volta, a);
  r.esconder(volta, "placa-a");
  r.mostrar(volta, "placa-a-nova");
  r.animar(volta, a, "akuma_costas");
  r.animar(volta + 12 / FPS, a, "akuma_simbolo");
  r.som(volta + 12 / FPS, "akuma_simbolo");
  r.animar(volta, b, "caida");
  r.mostrar(volta, `${b}-nome`);
  r.mostrar(volta, "placa-b");
  r.mover(volta + 0.1, "placa-b", { x: -17, y: 13, giro: -14 }, 0.5, "bounce.out"); // a plaquinha cai no chão, ao lado dela
  r.texto(volta, `${quem.apelido} passou na frente de ${passou.apelido}!`, `Agora o ${lugarDele} lugar é de ${quem.apelido}`);
  return r;
}

/* ---------- C7 · Empate: o contra-ataque cruzado ---------- */

/** Onde ficam as duas no golpe: centradas no palco, quase encostadas. */
const GOLPE_L = 67;
const GOLPE_K = 86;

function counter(c: Extract<Cena, { tipo: "counter" }>): Roteiro {
  const [l, k] = c.quem;
  const pos = ordinal(c.posicao);
  const r = new Roteiro(3.2, `Empate no ${pos} lugar!`, `${l.apelido} e ${k.apelido}, com ${l.pontos} cada`);
  const a = r.ator("l", l.apelido, 45, "boxe_guarda");
  const b = r.ator("k", k.apelido, 105, "boxe_guarda", true, 8);
  // o gingado de boxe, cada uma no seu tempo
  r.animar(0, a, "boxe_guarda", 0.8);
  r.animar(0, b, "boxe_guarda", 0.8, 8);
  r.coisa({ id: "placa-l", naAqua: a, desenho: <Plaquinha texto={pos} cor={CINZA_PLAQUINHA} /> });
  r.coisa({ id: "placa-k", naAqua: b, desenho: <Plaquinha texto={pos} cor={CINZA_PLAQUINHA} /> });
  // o X de luz atrás do golpe e as estrelinhas do impacto
  const cx = 635;
  const cy = 343;
  r.coisa({
    id: "raios",
    camada: "atras",
    escondida: true,
    desenho: (
      <>
        <polygon points={`${cx - 260} ${cy - 85} ${cx - 250} ${cy - 91} ${cx + 260} ${cy + 85} ${cx + 250} ${cy + 91}`} fill="#FFFFFF" opacity={0.9} />
        <polygon points={`${cx - 260} ${cy + 85} ${cx - 250} ${cy + 91} ${cx + 260} ${cy - 85} ${cx + 250} ${cy - 91}`} fill="#FFFFFF" opacity={0.9} />
      </>
    ),
  });
  r.coisa({
    id: "impacto",
    camada: "frente",
    escondida: true,
    desenho: (
      <g transform={`translate(0 ${TOPO_DO_QUADRO})`}>
        <Estrela x={GOLPE_L + 26} y={8} />
        <Estrela x={GOLPE_K + 2} y={8} />
      </g>
    ),
  });
  r.coisa({
    id: "placa-empate",
    camada: "frente",
    escondida: true,
    desenho: (
      <g transform={`translate(${75 * U} ${TOPO_DO_QUADRO})`}>
        <Plaquinha texto={`${pos} =`} cor={CINZA_PLAQUINHA} />
      </g>
    ),
  });

  // correm uma para a outra
  r.mover(0.8, a, { x: GOLPE_L }, 0.2, "power2.in");
  r.mover(0.8, b, { x: GOLPE_K }, 0.2, "power2.in");
  for (const id of [a, b]) {
    r.animar(0.8, id, "boxe_corre", 1.0 - 2 / FPS);
    r.animar(1.0 - 2 / FPS, id, "boxe_soco"); // puxa o braço, o borrão do soco e o golpe (congela no zoom)
  }
  // o golpe: quadro congelado com zoom, fundo escuro e o X de luz
  r.esconder(1.0, "placa-l");
  r.esconder(1.0, "placa-k");
  r.esconder(1.0, `${a}-nome`); // no zoom os apelidos sairiam cortados embaixo
  r.esconder(1.0, `${b}-nome`);
  r.palco(1.0, "escuro", true);
  r.palco(1.0, "zoom", true);
  r.mostrar(1.0, "raios");
  r.mostrar(1.0, "impacto");
  r.tremer(1.0, 0.5);
  r.som(1.0, "soco_cruzado");
  r.texto(1.0, "Contra-ataque cruzado!", "Socam ao mesmo tempo");
  // as duas tontas, sentadas, dividindo a posição
  r.palco(1.6, "escuro", false);
  r.palco(1.6, "zoom", false);
  r.esconder(1.6, "raios");
  r.esconder(1.6, "impacto");
  r.mostrar(1.6, `${a}-nome`);
  r.mostrar(1.6, `${b}-nome`);
  for (const id of [a, b]) {
    r.animar(1.6, id, "boxe_nocaute"); // vai para trás num pulinho e cai sentada
    r.animar(1.6 + 9 / FPS, id, "boxe_tonta");
  }
  r.mover(1.6, a, { x: 52 }, 0.3, "power2.out");
  r.mover(1.6, b, { x: 98 }, 0.3, "power2.out");
  r.mostrar(1.75, "placa-empate");
  r.som(1.6, "nocaute");
  r.texto(1.6, "Continua empatado!", `${l.apelido} e ${k.apelido} dividem o ${pos} lugar`);
  return r;
}

/* ---------- H3 · Quem usou o power-up: a titã na muralha (decisão 19) ---------- */
// O Dobro ou nada. Quem usou aparece gigante atrás da muralha, só a cabeça e as mãos por cima (titan_sobe →
// titan_olha). As outras, no chão na frente da muralha, olham para cima, levam o susto quando as
// mãos batem e ficam com medo. Três camadas: atrás da muralha, a muralha parada, na frente dela.

/** As colunas das outras Aquas: as mais perto da titã primeiro; as da direita olham para a esquerda. */
const COLUNAS_COM_MEDO = [26, 131, 2, 153];
/** O quadro em que as mãos da titã batem na muralha (titan_sobe). */
const BATE = 23 / FPS;

export function roteiroDaTita(quem: string, outros: string[]): Roteiro {
  const r = new Roteiro(2.6, `${quem} usou o Dobro ou nada!`, `Na próxima pergunta: se acertar, 2× os pontos · se errar, −${PERDE_NO_DOBRO}`);
  const atras = r.fundo("tita", quem, "titan_sobe_dobro_atras");
  r.fundo("muralha", "", "muralha");
  const frente = r.fundo("tita-frente", "", "titan_sobe_dobro_frente");
  const medrosas = outros.slice(0, COLUNAS_COM_MEDO.length).map((apelido, i) => r.ator(`o${i}`, apelido, COLUNAS_COM_MEDO[i], "parada", COLUNAS_COM_MEDO[i] > 91));

  // a titã sobe de trás da muralha e bate as mãos nela; depois fica olhando (em laço)
  const sobe = ANIMACOES.titan_sobe_dobro_atras.sequencia.length / FPS;
  r.animar(0, atras, "titan_sobe_dobro_atras");
  r.animar(0, frente, "titan_sobe_dobro_frente");
  r.animar(sobe, atras, "titan_olha_dobro_atras");
  r.animar(sobe, frente, "titan_olha_dobro_frente");
  r.tremer(0.1, 0.4); // o chão treme antes de ela aparecer
  r.tremer(BATE, 0.25); // as mãos batem
  r.som(0, "powerup_usou");
  r.som(0.1, "tita_tremor");
  r.som(BATE, "tita_batida");

  // as outras: olham para cima quando ela aparece, levam o susto na batida e ficam com medo
  medrosas.forEach((m, i) => {
    r.quadro(0.3 + i * 0.04, m, primeiroQuadro("olhando_cima"));
    r.animar(BATE, m, "susto");
    r.animar(BATE + ANIMACOES.susto.sequencia.length / FPS, m, "medo", undefined, i * 5);
  });
  return r;
}

/* ---------- H3c · "Sua vez!": quem usou empurra a sorteada para a frente (decisão 24) ---------- */
// A sorteada está parada no meio do palco; quem usou entra correndo pela esquerda e empurra. A
// sorteada sai tropeçando até debaixo do holofote, que acende quando ela freia, e fica nervosa,
// olhando para os lados. Quem usou fica para trás, dando tchau.

/** Onde a sorteada para: o meio dela fica no centro do holofote (coluna 120 do palco). */
const DEBAIXO_DO_HOLOFOTE = 105;
/** O quadro de "empurra" em que o corpo encosta na sorteada (o borrão). */
const ENCOSTA = 4 / FPS;

export function roteiroDoEmpurrao(quem: string, sorteada: string): Roteiro {
  const r = new Roteiro(2.6, `${quem} usou o Sua vez!`, `${sorteada} responde a próxima pergunta primeiro, antes da turma`);
  const luz = r.fundo("holofote", "", "holofote"); // atrás das Aquas
  const s = r.ator("s", sorteada, 62, "parada");
  const q = r.ator("q", quem, -30, "chute_corre");

  // quem usou chega correndo e para encostada atrás da sorteada
  const chega = 0.6;
  r.animar(0, q, "chute_corre", chega);
  r.mover(0, q, { x: 39 }, chega, "none");
  r.animar(chega, q, "empurra"); // antecipação, o empurrão fazendo força e comemora
  r.animar(chega + ANIMACOES.empurra.sequencia.length / FPS, q, "empurra_acena"); // fica dando tchau

  // a sorteada leva o empurrão, sai tropeçando para a frente e freia debaixo do holofote
  const empurrao = chega + ENCOSTA;
  r.tremer(empurrao, 0.15);
  r.som(0, "powerup_usou");
  r.som(empurrao, "empurrao");
  r.animar(empurrao, s, "empurrada");
  r.mover(empurrao + 2 / FPS, s, { x: DEBAIXO_DO_HOLOFOTE }, 0.45, "power2.out");
  r.animar(empurrao + ANIMACOES.empurrada.sequencia.length / FPS, s, "nervosa");
  // o holofote acende piscando quando ela freia (o quadro 14 de "empurrada")
  r.animar(empurrao + 14 / FPS, luz, "holofote");
  r.som(empurrao + 14 / FPS, "holofote");
  r.destacarNome(s);
  return r;
}
