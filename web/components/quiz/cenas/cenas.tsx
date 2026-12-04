// As cenas de transição (ADR-0040, seção 4; quadros C1 a C7 do Figma) como roteiros.
// Cada função recebe o que aconteceu (lib/quiz/cenas.ts) e diz quem entra, onde e quando.
// Os textos não usam "o"/"a" antes do apelido: o quiz não sabe o gênero de ninguém.

import type { Cena } from "@/lib/quiz/cenas";
import { PERDE_NO_DOBRO } from "@/lib/quiz/powerups";
import { ordinal } from "../comum";
import { ANIMACOES, FPS, LUGARES_DO_BURACO, type Animacao } from "./quadros";
import { CINZA_PLAQUINHA, Estrela, MeiaPlaquinha, Plaquinha, Roteiro, TOPO_DO_QUADRO, U, primeiroQuadro } from "./roteiro";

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

/**
 * O suspense (autor, 2026-12-02: "as animações ainda são curtas"): cada cena ganha ~2 s antes do
 * golpe, com os laços que já existem (a guarda, a aura, a nervosa). Os desenhos não mudam.
 */
const SUSPENSE = 2;

/** Seis lugares no chão, lado a lado (C2, C3); o último ainda tem espaço para o "Z" de quem dorme. */
const lugar = (i: number) => 3 + i * 29;

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/* ---------- C1 · Só um acertou: chuta os outros para fora da tela ---------- */

function chute(c: Extract<Cena, { tipo: "chute" }>): Roteiro {
  const partes = [c.nErraram && plural(c.nErraram, "errou", "erraram"), c.nDormindo && plural(c.nDormindo, "não respondeu", "não responderam")].filter(Boolean);
  const r = new Roteiro(4.2 + SUSPENSE, `Só ${c.quem.apelido} acertou!`, partes.join(" · "));
  const E = SUSPENSE;
  const v = r.ator("v", c.quem.apelido, -30, "anda");
  // quem errou fica perto (é chutado); quem dormiu fica no fim da fila
  const vitimas = c.erraram.map((x, i) => r.ator(`e${i}`, x.apelido, 46 + i * 27, "parada"));
  c.dormindo.forEach((x, i) => {
    const id = r.ator(`d${i}`, x.apelido, 46 + (vitimas.length + i) * 27, "dormindo", false, i * 13);
    r.dormir(id, i * 13);
  });
  const alvo = vitimas.length ? 46 - 24 : 8;
  // quem acertou entra andando pela esquerda; quem errou leva o susto quando ela aparece e fica nervosa
  r.animar(0, v, "anda", 1.1 + E - 0.1);
  r.mover(0, v, { x: 8 }, 1.1 + E - 0.1, "none");
  r.quadro(1.1 + E - 0.1, v, primeiroQuadro("chute_preparo"));
  vitimas.forEach((e, i) => {
    r.animar(0.9 + i * 0.06, e, "susto"); // o susto, um depois do outro
    r.animar(0.9 + i * 0.06 + ANIMACOES.susto.sequencia.length / FPS, e, "nervosa", 1.65 + E, i * 7);
  });
  r.animar(1.1 + E, v, "chute_preparo"); // vai para trás e puxa a perna
  r.mover(1.4 + E, v, { x: alvo }, 0.25, "power2.in");
  r.animar(1.4 + E, v, "chute_corre", 1.65 + E);
  r.animar(1.65 + E, v, "chute_chute"); // o chute, com o borrão da perna
  r.tremer(1.65 + E, 0.25);
  r.som(1.65 + E, "chute");
  if (vitimas.length) r.som(1.75 + E, "voando");
  vitimas.forEach((e, i) => {
    r.animar(1.65 + E, e, "chutada");
    r.animar(1.75 + E, e, "voando"); // voando de lado, se debatendo, até sair da tela
    r.esconder(1.75 + E, `${e}-nome`);
    r.mover(1.75 + E + i * 0.05, e, { x: 190 + i * 10, y: -40 - i * 8 }, 0.8, "power1.in");
  });
  r.texto(1.85 + E, `Só ${c.quem.apelido} acertou!`, "…e chuta quem errou para fora da tela");
  r.mover(2.7 + E, v, { x: 68 }, 0.35, "power2.out");
  r.texto(2.7 + E, `+${c.quem.ganhou} para ${c.quem.apelido}`, "Ninguém mais acertou");
  r.som(2.7 + E, "vitoria");
  r.animar(2.7 + E, v, "comemora");
  return r;
}

/* ---------- C2 · Todos acertaram: festa ---------- */

function festa(c: Extract<Cena, { tipo: "festa" }>): Roteiro {
  const r = new Roteiro(3 + SUSPENSE, "Todo mundo acertou!", `${c.total} de ${c.total} · festa`);
  r.som(0, "festa");
  c.quem.forEach((x, i) => {
    const fase = (i * 11) % 32; // cada uma num ponto do pulo
    const id = r.ator(`f${i}`, x.apelido, lugar(i), "festa", false, fase);
    r.animar(0, id, "festa", r.duracao, fase);
  });
  return r;
}

/* ---------- C3 · Ninguém acertou: o buraco gigante ---------- */
// Vista de cima, meio de lado (decisão 30; quadros-chave K1 a K7 no Figma). O chão e cada Aqua são
// camadas do palco inteiro: a queda é desenhada quadro a quadro (a Aqua diminui e vai para o meio do buraco).

/** Em que lugar do piso fica cada uma, pela ordem da fila: as primeiras no meio, para o palco não ficar torto. */
const LUGAR_NO_BURACO = [1, 4, 3, 5, 0, 2];
const BURACO = {
  racha: 0.6, // o chão racha (K2) e todo mundo olha para baixo, com medo
  rachaDeNovo: 0.6 + SUSPENSE / 2, // racha mais um pouco (as rachadinhas)
  abre: 3.3, // o chão some (K3) e elas caem (K4, K5)
  fundo: 5.0, // chegam no fundo (K6): poeira e tremor
  corte: 5.3, // o corte para perto (K7): amontoadas e tontas, até o professor clicar em "Próxima"
};

function buraco(c: Extract<Cena, { tipo: "buraco" }>): Roteiro {
  const r = new Roteiro(BURACO.corte + 1, "Ninguém acertou…", "O chão some e todo mundo cai junto");
  const chao = r.fundo("chao", "", "buraco34_chao");
  const aquas = c.quem.map((x, k) => {
    const s = LUGAR_NO_BURACO[k];
    const [lx, ly] = LUGARES_DO_BURACO[s];
    const id = r.fundo(`b${k}`, x.apelido, `buraco34_parada${s}` as Animacao, { x: (lx + 8) * U, y: (ly + 14) * U + 18 });
    return { id, s, k };
  });

  r.animar(BURACO.racha, chao, "buraco34_racha");
  r.tremer(BURACO.racha, 0.3);
  r.som(BURACO.racha, "buraco_racha");
  aquas.forEach(({ id, s }) => r.animar(BURACO.racha, id, `buraco34_medo${s}` as Animacao, BURACO.abre));
  r.quadro(BURACO.rachaDeNovo, chao, primeiroQuadro("buraco34_rachado"));
  r.tremer(BURACO.rachaDeNovo, 0.2);
  r.som(BURACO.rachaDeNovo, "buraco_racha");

  // o piso afunda por 2 quadros e vira buraco exatamente quando elas ficam no ar
  r.animar(BURACO.abre - 2 / FPS, chao, "buraco34_abre");
  r.tremer(BURACO.abre, 0.2);
  r.som(BURACO.abre - 2 / FPS, "buraco_desaba"); // o piso cedendo e se partindo (autor: "falta o som do chão desabando")
  r.som(BURACO.abre, "buraco_queda");
  aquas.forEach(({ id, s }) => {
    r.animar(BURACO.abre, id, `buraco34_cai${s}` as Animacao);
    r.esconder(BURACO.abre, `${id}-nome`); // os apelidos não aparecem na queda
  });

  r.animar(BURACO.fundo, chao, "buraco34_pouso");
  r.tremer(BURACO.fundo, 0.25);
  r.som(BURACO.fundo, "tombo");

  r.animar(BURACO.corte, chao, "buraco34_fundo"); // as estrelinhas girando ficam no idle
  aquas.forEach(({ id, k }) => r.quadro(BURACO.corte, id, primeiroQuadro(`buraco34_pilha${k}` as Animacao)));
  return r;
}

/* ---------- C4 · A maioria acertou: quem errou escorrega ---------- */

function escorregar(c: Extract<Cena, { tipo: "escorregar" }>): Roteiro {
  const r = new Roteiro(3.4 + SUSPENSE, `${c.nAcertaram} de ${c.total} acertaram`, "Quem errou escorrega");
  const E = SUSPENSE;
  c.acertaram.forEach((x, i) => {
    const fase = (i * 7) % 16;
    const id = r.ator(`a${i}`, x.apelido, lugar(i), "comemora", false, fase);
    r.animar(0, id, "comemora", r.duracao, fase);
  });
  if (c.erraram.some((x) => x.como !== "sem-resposta")) {
    r.som(0.9 + E, "escorrega"); // todas escorregam juntas: um som só
    r.som(0.9 + E + 13 / FPS, "tombo");
  }
  c.erraram.forEach((x, j) => {
    const onde = lugar(c.acertaram.length + j);
    if (x.como === "sem-resposta") {
      // quem não respondeu dorme e fica para trás
      const id = r.ator(`e${j}`, x.apelido, onde, "dormindo", false, j * 13);
      return r.dormir(id, j * 13);
    }
    const id = r.ator(`e${j}`, x.apelido, onde, "comemora", false, (j * 5) % 16);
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
    // o suspense: comemora junto, achando que acertou; depois anda até a poça
    r.animar(0, id, "comemora", E, (j * 5) % 16);
    r.mover(E, id, { x: onde + 4 }, 0.9, "none");
    r.animar(E, id, "anda", 0.9 + E);
    r.animar(0.9 + E, id, "escorrega"); // o pé desliza, pés para cima, cai
    r.tremer(0.9 + E + 13 / FPS, 0.15); // o quadro em que bate no chão
    r.animar(0.9 + E + 20 / FPS, id, "tonta"); // estrelinhas girando
  });
  return r;
}

/* ---------- C6 · Samurai: quem passa alguém some, corta a plaquinha e aparece do outro lado ---------- */

function samurai(c: Extract<Cena, { tipo: "samurai" | "akuma" }>): Roteiro {
  const { quem, passou, posicao } = c;
  const lugarDele = ordinal(posicao);
  const r = new Roteiro(3 + SUSPENSE, `Duelo pelo ${lugarDele} lugar!`, `${quem.apelido} vai passar ${passou.apelido}…`);
  const E = SUSPENSE;
  const a = r.ator("a", quem.apelido, 40, "samurai_guarda");
  const b = r.ator("b", passou.apelido, 110, "parada");
  r.animar(0, a, "samurai_guarda", 0.9 + E); // parada, firme; o brilho passa pela lâmina
  r.animar(0.9, b, "nervosa", 0.9 + E); // quem vai ser passado percebe e fica olhando para os lados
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
  r.palco(0.9 + E, "escuro", true);
  r.quadro(0.9 + E, b, "parada:0");
  r.animar(0.9 + E, a, "samurai_some"); // agacha, vira um borrão e some; fica o contorno
  r.mostrar(0.9 + E, "corte");
  r.crescer(0.9 + E, "corte", "200 56", 0.1); // o risco atravessa a tela
  r.som(0.9 + E, "corte");
  r.tremer(0.95 + E, 0.3);
  r.texto(0.9 + E, `Duelo pelo ${lugarDele} lugar!`, `${quem.apelido} some e corta a plaquinha de ${passou.apelido}`);
  // do outro lado, de costas, guardando a espada
  r.palco(1.25 + E, "escuro", false);
  r.esconder(1.25 + E, "corte");
  r.mover(1.25 + E, a, { x: 150 }, 0); // teleporte: muda de lugar de uma vez, sem caminho
  r.animar(1.25 + E, a, "samurai_volta"); // chega de costas e guarda a espada devagar
  r.esconder(1.25 + E, "placa-a");
  r.mostrar(1.25 + E, "placa-a-nova");
  r.animar(1.25 + E, b, "susto");
  r.esconder(1.25 + E, "placa-b");
  r.mostrar(1.25 + E, "meia-esq");
  r.mostrar(1.25 + E, "meia-dir");
  r.mover(1.3 + E, "meia-esq", { x: -9, y: 13, giro: -24 }, 0.5, "bounce.out");
  r.mover(1.3 + E, "meia-dir", { x: 9, y: 14, giro: 30 }, 0.5, "bounce.out");
  r.texto(1.25 + E, `${quem.apelido} passou na frente de ${passou.apelido}!`, `Agora o ${lugarDele} lugar é de ${quem.apelido}`);
  r.mostrar(1.25 + E + 17 / FPS, "tchin"); // quando a espada entra toda na bainha
  r.som(1.25 + E + 17 / FPS, "tchin");
  return r;
}

/* ---------- C8 · O golpe com o símbolo: a outra cena de ultrapassar (pedido do autor) ---------- */
// Referência ao golpe especial dos jogos de luta: desliza sem andar, a tela apaga, só se veem os
// golpes no escuro e, quando a luz volta, quem passou está de costas com o símbolo nas costas.

function akuma(c: Extract<Cena, { tipo: "samurai" | "akuma" }>): Roteiro {
  const { quem, passou, posicao } = c;
  const lugarDele = ordinal(posicao);
  const r = new Roteiro(3.4 + SUSPENSE, `Duelo pelo ${lugarDele} lugar!`, `${quem.apelido} vai passar ${passou.apelido}…`);
  const E = SUSPENSE;
  const a = r.ator("a", quem.apelido, 40, "akuma_guarda");
  const b = r.ator("b", passou.apelido, 110, "parada");
  r.coisa({ id: "placa-a", naAqua: a, desenho: <Plaquinha grande texto={ordinal(quem.antes ?? posicao)} cor={CINZA_PLAQUINHA} /> });
  r.coisa({ id: "placa-a-nova", naAqua: a, escondida: true, desenho: <Plaquinha grande texto={lugarDele} /> });
  r.coisa({ id: "placa-b", naAqua: b, desenho: <Plaquinha grande texto={ordinal(passou.antes ?? posicao)} /> });

  // a aura sobe; depois ela desliza até a outra, sem mexer as pernas
  r.animar(0, a, "akuma_guarda", 0.6 + E);
  r.animar(0.8, b, "nervosa", 0.65 + E); // quem vai ser passado sente a aura e olha para os lados
  r.animar(0.6 + E, a, "akuma_desliza", 1.0 + E);
  r.mover(0.6 + E, a, { x: 110 - 22 }, 0.4, "power1.inOut");
  r.som(0.6 + E, "akuma_desliza");
  r.animar(0.65 + E, b, "susto");
  // a tela apaga: só os golpes no escuro, em cima de quem vai ser passado
  r.palco(1.0 + E, "escuro", true);
  r.esconder(1.0 + E, a);
  r.esconder(1.0 + E, `${b}-nome`);
  r.esconder(1.0 + E, "placa-b");
  r.animar(1.0 + E, b, "akuma_golpe");
  r.tremer(1.05 + E, 0.2);
  r.som(1.0 + E, "akuma_golpes");
  r.tremer(1.4 + E, 0.2);
  r.texto(1.0 + E, `Duelo pelo ${lugarDele} lugar!`, "…");
  // a luz volta: quem passou está do outro lado, de costas, e o símbolo acende
  const volta = 1.0 + E + 24 / FPS;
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
  const r = new Roteiro(3.2 + SUSPENSE, `Empate no ${pos} lugar!`, `${l.apelido} e ${k.apelido}, com ${l.pontos} cada`);
  const E = SUSPENSE;
  const a = r.ator("l", l.apelido, 45, "boxe_guarda");
  const b = r.ator("k", k.apelido, 105, "boxe_guarda", true, 8);
  // o gingado de boxe, cada uma no seu tempo, se encarando
  r.animar(0, a, "boxe_guarda", 0.8 + E);
  r.animar(0, b, "boxe_guarda", 0.8 + E, 8);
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
  r.mover(0.8 + E, a, { x: GOLPE_L }, 0.2, "power2.in");
  r.mover(0.8 + E, b, { x: GOLPE_K }, 0.2, "power2.in");
  for (const id of [a, b]) {
    r.animar(0.8 + E, id, "boxe_corre", 1.0 + E - 2 / FPS);
    r.animar(1.0 + E - 2 / FPS, id, "boxe_soco"); // puxa o braço, o borrão do soco e o golpe (congela no zoom)
  }
  // o golpe: quadro congelado com zoom, fundo escuro e o X de luz
  r.esconder(1.0 + E, "placa-l");
  r.esconder(1.0 + E, "placa-k");
  r.esconder(1.0 + E, `${a}-nome`); // no zoom os apelidos sairiam cortados embaixo
  r.esconder(1.0 + E, `${b}-nome`);
  r.palco(1.0 + E, "escuro", true);
  r.palco(1.0 + E, "zoom", true);
  r.mostrar(1.0 + E, "raios");
  r.mostrar(1.0 + E, "impacto");
  r.tremer(1.0 + E, 0.5);
  r.som(1.0 + E, "soco_cruzado");
  r.texto(1.0 + E, "Contra-ataque cruzado!", "Socam ao mesmo tempo");
  // as duas tontas, sentadas, dividindo a posição
  r.palco(1.6 + E, "escuro", false);
  r.palco(1.6 + E, "zoom", false);
  r.esconder(1.6 + E, "raios");
  r.esconder(1.6 + E, "impacto");
  r.mostrar(1.6 + E, `${a}-nome`);
  r.mostrar(1.6 + E, `${b}-nome`);
  for (const id of [a, b]) {
    r.animar(1.6 + E, id, "boxe_nocaute"); // vai para trás num pulinho e cai sentada
    r.animar(1.6 + E + 9 / FPS, id, "boxe_tonta");
  }
  r.mover(1.6 + E, a, { x: 52 }, 0.3, "power2.out");
  r.mover(1.6 + E, b, { x: 98 }, 0.3, "power2.out");
  r.mostrar(1.75 + E, "placa-empate");
  r.som(1.6 + E, "nocaute");
  r.texto(1.6 + E, "Continua empatado!", `${l.apelido} e ${k.apelido} dividem o ${pos} lugar`);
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
  const r = new Roteiro(2.6 + SUSPENSE, `${quem} usou o Dobro ou nada!`, `Na próxima pergunta: se acertar, 2× os pontos · se errar, −${PERDE_NO_DOBRO}`);
  const atras = r.fundo("tita", quem, "titan_sobe_dobro_atras");
  r.fundo("muralha", "", "muralha");
  const frente = r.fundo("tita-frente", "", "titan_sobe_dobro_frente");
  const medrosas = outros.slice(0, COLUNAS_COM_MEDO.length).map((apelido, i) => r.ator(`o${i}`, apelido, COLUNAS_COM_MEDO[i], "parada", COLUNAS_COM_MEDO[i] > 91));

  // o suspense: o chão treme algumas vezes e as outras olham para os lados, sem saber de onde vem
  const E = SUSPENSE;
  r.som(0, "powerup_usou");
  for (const t of [0.3, 0.3 + E / 2, E - 0.1]) {
    r.tremer(t, 0.3);
    r.som(t, "tita_tremor");
  }
  // a titã sobe de trás da muralha e bate as mãos nela; depois fica olhando (em laço)
  const sobe = E + ANIMACOES.titan_sobe_dobro_atras.sequencia.length / FPS;
  r.animar(E, atras, "titan_sobe_dobro_atras");
  r.animar(E, frente, "titan_sobe_dobro_frente");
  r.animar(sobe, atras, "titan_olha_dobro_atras");
  r.animar(sobe, frente, "titan_olha_dobro_frente");
  r.tremer(E + 0.1, 0.4); // o chão treme quando ela aparece
  r.tremer(E + BATE, 0.25); // as mãos batem
  r.som(E + BATE, "tita_batida");

  // as outras: olham para os lados no tremor, para cima quando ela aparece, levam o susto na batida e ficam com medo
  medrosas.forEach((m, i) => {
    r.animar(0.4 + i * 0.1, m, "nervosa", E + 0.3 + i * 0.04, i * 6);
    r.quadro(E + 0.3 + i * 0.04, m, primeiroQuadro("olhando_cima"));
    r.animar(E + BATE, m, "susto");
    r.animar(E + BATE + ANIMACOES.susto.sequencia.length / FPS, m, "medo", undefined, i * 5);
  });
  return r;
}

/* ---------- H3c · "Sua vez!": quem usou empurra a sorteada para a frente (decisão 24) ---------- */
// A sorteada está parada no meio do palco e ouve alguém vindo; quem usou entra correndo de longe, pela esquerda, e empurra. A
// sorteada sai tropeçando até debaixo do holofote, que acende quando ela freia, e fica nervosa,
// olhando para os lados. Quem usou fica para trás, dando tchau.

/** Onde a sorteada para: o meio dela fica no centro do holofote (coluna 120 do palco). */
const DEBAIXO_DO_HOLOFOTE = 105;
/** O quadro de "empurra" em que o corpo encosta na sorteada (o borrão). */
const ENCOSTA = 4 / FPS;

export function roteiroDoEmpurrao(quem: string, sorteada: string): Roteiro {
  const r = new Roteiro(2.6 + SUSPENSE, `${quem} usou o Sua vez!`, `${sorteada} responde a próxima pergunta primeiro, antes da turma`);
  const luz = r.fundo("holofote", "", "holofote"); // atrás das Aquas
  const s = r.ator("s", sorteada, 62, "parada");
  const q = r.ator("q", quem, -110, "chute_corre");

  // o suspense: a sorteada parada, sem saber; ouve alguém vindo e olha para os lados
  const sai = 0.8;
  r.animar(0.5, s, "nervosa", 0.6 + SUSPENSE, 0);
  // quem usou vem correndo de longe (fora da tela) e para encostada atrás da sorteada
  const chega = 0.6 + SUSPENSE;
  r.animar(sai, q, "chute_corre", chega);
  r.mover(sai, q, { x: 39 }, chega - sai, "none");
  r.animar(chega, q, "empurra"); // antecipação, o empurrão fazendo força e comemora
  r.animar(chega + ANIMACOES.empurra.sequencia.length / FPS, q, "empurra_acena"); // fica dando tchau

  // a sorteada leva o empurrão, sai tropeçando para a frente e freia debaixo do holofote
  const empurrao = chega + ENCOSTA;
  r.quadro(chega, s, "parada:0");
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

/* ---------- C9 · A final disputada: a cutscene antes do pódio (decisão 31) ---------- */
// Só toca quando o 1º e o 2º terminam com até 1000 pontos de diferença (finalDisputada, lib/quiz/quiz.ts),
// em tela cheia (CutsceneDaFinal), e depois vai sozinha para o pódio. O 2º ataca veloz, pulando de pose
// congelada em pose congelada (cada uma numa moldura de filme); o 1º espera parado, de olhos fechados,
// abre os olhos no último instante e finaliza com um soco. Quem ganha a luta é sempre quem ficou em 1º.
// Fluida: o desenho muda a cada 1/30 s (o vento, a poeira e o grão do filme ficam na camada do ar).
// Seis camadas do palco: o clarão, o ar, as cópias do 2º, o 2º, o 1º e as faixas pretas da câmera lenta.

type NaFinal = { apelido: string; pontos: number };

/** Os planos da cutscene, em segundos (quadros-chave K1 a K8 do Figma). */
export const FINAL = {
  perto2: 2.0, // K2: corte para perto do 2º
  perto1: 3.5, // K3: corte para perto do 1º
  quadros: 5.0, // K4: o 2º avança em quadros congelados
  lento: 9.0, // K5: câmera lenta; o 1º abre os olhos em 10,3 s
  soco: 11.0, // K6: o soco (o clarão) e os pontos aparecem
  voa: 12.0, // K7: o 2º voa e cai (o tombo em 13,33 s)
  fim: 13.5, // K8: o 2º tonto, o 1º de pé na luz
  duracao: 15,
};
/** Quando cada pose nova do 2º aparece (os quadros 0, 36, 66 e 90 de final_b_quadros). */
const POSES = [0, 36, 66, 90].map((q) => FINAL.quadros + q / FPS);

const pontosDe = (x: NaFinal) => `${x.apelido} ${x.pontos.toLocaleString("pt-BR")} pontos`;

export function roteiroDaFinal(primeiro: NaFinal, segundo: NaFinal): Roteiro {
  const r = new Roteiro(FINAL.duracao, "A final", `${primeiro.apelido} e ${segundo.apelido} disputam o 1º lugar`);
  const luz = r.fundo("luz", "", "final_vazio");
  const ar = r.fundo("ar", "", "final_ar_longe");
  const copias = r.fundo("copias", segundo.apelido, "final_vazio", false);
  const b = r.fundo("segundo", segundo.apelido, "final_b_longe", false);
  const a = r.fundo("primeiro", primeiro.apelido, "final_a_longe", false);
  const faixas = r.fundo("faixas", "", "final_vazio");
  const vazio = primeiroQuadro("final_vazio");
  r.palco(0, "escuro", true);

  // K1 · escuro: os dois de longe, só a silhueta, respirando; o "?" dos pontos escondidos cai e quica
  r.som(0, "final_suspense");
  r.animar(0, ar, "final_ar_longe");
  r.animar(0, b, "final_b_longe");
  r.animar(0, a, "final_a_longe");

  // K2 e K3 · um corte para cada um: o 2º em guarda, tremendo; o 1º parado, de olhos fechados
  r.som(FINAL.perto2, "final_corte");
  r.quadro(FINAL.perto2, ar, vazio);
  r.animar(FINAL.perto2, b, "final_b_perto", FINAL.perto1);
  r.quadro(FINAL.perto2, a, vazio);
  r.som(FINAL.perto1, "final_corte");
  r.animar(FINAL.perto1, ar, "final_ar_perto1");
  r.quadro(FINAL.perto1, b, vazio);
  r.animar(FINAL.perto1, a, "final_a_perto");

  // K4 · o 2º avança em quadros congelados; cada pose nova faz o clique do quadro de filme
  r.animar(FINAL.quadros, ar, "final_ar_quadros");
  r.animar(FINAL.quadros, copias, "final_copias");
  r.animar(FINAL.quadros, b, "final_b_quadros");
  r.animar(FINAL.quadros, a, "final_a_espera");
  for (const t of POSES) r.som(t, "final_quadro");

  // K5 · câmera lenta: as faixas pretas entram, o 2º chega devagar e o 1º abre os olhos (o brilho)
  r.som(FINAL.lento, "final_lento");
  r.quadro(FINAL.lento, copias, vazio);
  r.animar(FINAL.lento, ar, "final_ar_lento");
  r.animar(FINAL.lento, faixas, "final_faixas");
  r.animar(FINAL.lento, b, "final_b_lento");
  r.animar(FINAL.lento, a, "final_a_lento");
  r.som(FINAL.lento + 39 / FPS, "final_brilho");

  // K6 · o soco: 3 quadros de impacto, a cor volta, a tela treme e os pontos aparecem
  r.som(FINAL.soco, "final_soco");
  r.quadro(FINAL.soco, ar, vazio);
  r.quadro(FINAL.soco, faixas, vazio);
  r.animar(FINAL.soco, luz, "final_clarao");
  r.animar(FINAL.soco, b, "final_b_soco");
  r.animar(FINAL.soco, a, "final_a_soco");
  r.tremer(FINAL.soco + 3 / FPS, 0.4);
  r.texto(FINAL.soco, `1º lugar: ${primeiro.apelido}!`, `${pontosDe(primeiro)} · ${pontosDe(segundo)}`);

  // K7 · de longe: o 2º voa, as molduras se quebram, e ele cai lá atrás
  r.som(FINAL.voa, "voando");
  r.som(FINAL.voa, "final_quebra");
  r.animar(FINAL.voa, b, "final_b_voa");
  r.animar(FINAL.voa, a, "final_a_fim_soco");
  r.tremer(FINAL.voa + 40 / FPS, 0.2);
  r.som(FINAL.voa + 40 / FPS, "tombo");

  // K8 · o fim: o 2º tonto (as estrelinhas giram), a luz acende piscando em cima do 1º e os brilhinhos caem
  r.som(FINAL.fim, "final_vencedor");
  r.animar(FINAL.fim, b, "final_b_tonta");
  r.animar(FINAL.fim, a, "final_a_vence");
  r.animar(FINAL.fim + ANIMACOES.final_a_vence.sequencia.length / FPS, a, "final_a_brilho");
  return r;
}
