// As cenas de transição (ADR-0040, seção 4; quadros C1 a C7 do Figma) como roteiros.
// Cada função recebe o que aconteceu (lib/quiz/cenas.ts) e diz quem entra, onde e quando.
// Os textos não usam "o"/"a" antes do apelido: o quiz não sabe o gênero de ninguém.

import type { Cena } from "@/lib/quiz/cenas";
import { ordinal } from "../comum";
import { CINZA_PLAQUINHA, Estrela, MeiaPlaquinha, Plaquinha, Roteiro, TOPO_DO_QUADRO, U } from "./roteiro";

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
  r.curto = 1.1;
  const v = r.ator("v", c.quem.apelido, 8, "chutar:0");
  // quem errou fica perto (é chutado); quem dormiu fica no fim da fila
  const vitimas = c.erraram.map((x, i) => r.ator(`e${i}`, x.apelido, 46 + i * 27, "parada:0"));
  c.dormindo.forEach((x, i) => {
    const id = r.ator(`d${i}`, x.apelido, 46 + (vitimas.length + i) * 27, "dormindo:0");
    r.dormir(id);
  });
  const alvo = vitimas.length ? 46 - 24 : 8;
  vitimas.forEach((e) => r.quadro(0.5, e, "chutada:0")); // o susto
  r.quadro(1.1, v, "chutar:1"); // o preparo
  r.mover(1.4, v, { x: alvo }, 0.25, "power2.in");
  r.quadro(1.65, v, "chutar:2"); // o chute
  r.tremer(1.65, 0.25);
  vitimas.forEach((e, i) => {
    r.quadro(1.65, e, "chutada:1");
    r.quadro(1.85, e, "chutada:2"); // voando
    r.esconder(1.85, `${e}-nome`);
    r.mover(1.85 + i * 0.05, e, { x: 190 + i * 10, y: -40 - i * 8 }, 0.8, "power1.in");
  });
  r.texto(1.85, `Só ${c.quem.apelido} acertou!`, "…e chuta quem errou para fora da tela");
  r.quadro(2.7, v, "chutar:3"); // comemora
  r.mover(2.7, v, { x: 68 }, 0.35, "power2.out");
  r.texto(2.7, `+${c.quem.ganhou} para ${c.quem.apelido}`, "Ninguém mais acertou");
  r.comemorar(v, 3.1, r.duracao, ["parada:0", "chutar:3"]);
  return r;
}

/* ---------- C2 · Todos acertaram: festa ---------- */

function festa(c: Extract<Cena, { tipo: "festa" }>): Roteiro {
  const r = new Roteiro(3, "Todo mundo acertou!", `${c.total} de ${c.total} · festa`);
  c.quem.forEach((x, i) => {
    const id = r.ator(`f${i}`, x.apelido, lugar(i), i % 2 ? "festa:1" : "festa:0");
    r.comemorar(id, 0.4, r.duracao, i % 2 ? ["festa:0", "festa:1"] : ["festa:1", "festa:0"], 0.4);
  });
  return r;
}

/* ---------- C3 · Ninguém acertou: o buraco gigante ---------- */

function buraco(c: Extract<Cena, { tipo: "buraco" }>): Roteiro {
  const r = new Roteiro(3.2, "Ninguém acertou…", "O chão some e todo mundo cai junto");
  r.curto = 0.5;
  const ids = c.quem.map((x, i) => r.ator(`b${i}`, x.apelido, lugar(i), "parada:0"));
  ids.forEach((id) => r.quadro(0.6, id, "buraco:0")); // o chão racha, olhos para baixo
  r.tremer(0.6, 0.3);
  r.palco(1.3, "buraco", true);
  ids.forEach((id, i) => {
    r.quadro(1.3, id, "buraco:1"); // metade dentro
    r.quadro(1.8 + i * 0.05, id, "buraco:2"); // só os bracinhos
  });
  return r;
}

/* ---------- C4 · A maioria acertou: quem errou escorrega ---------- */

function escorregar(c: Extract<Cena, { tipo: "escorregar" }>): Roteiro {
  const r = new Roteiro(3.4, `${c.nAcertaram} de ${c.total} acertaram`, "Quem errou escorrega");
  r.curto = 0.6;
  c.acertaram.forEach((x, i) => {
    const id = r.ator(`a${i}`, x.apelido, lugar(i), "parada:0");
    r.comemorar(id, 0.2 + (i % 2) * 0.2, r.duracao, ["chutar:3", "festa:0"]);
  });
  c.erraram.forEach((x, j) => {
    const id = r.ator(`e${j}`, x.apelido, lugar(c.acertaram.length + j), x.como === "sem-resposta" ? "dormindo:0" : "escorregar:0");
    if (x.como === "sem-resposta") return r.dormir(id); // quem não respondeu dorme e fica para trás
    r.mover(0, id, { x: lugar(c.acertaram.length + j) + 4 }, 0.9, "none"); // anda até a poça
    r.quadro(0.9, id, "escorregar:1"); // pés para cima
    r.quadro(1.4, id, "escorregar:2"); // no chão
    r.tremer(1.4, 0.15);
  });
  return r;
}

/* ---------- C6 · Samurai: quem passa alguém some, corta a plaquinha e aparece do outro lado ---------- */

function samurai(c: Extract<Cena, { tipo: "samurai" }>): Roteiro {
  const { quem, passou, posicao } = c;
  const lugarDele = ordinal(posicao);
  const r = new Roteiro(3, `Duelo pelo ${lugarDele} lugar!`, `${quem.apelido} vai passar ${passou.apelido}…`);
  r.curto = 0.6;
  const a = r.ator("a", quem.apelido, 40, "samurai:0");
  const b = r.ator("b", passou.apelido, 110, "parada:0");
  // a plaquinha de antes de cada um; quem leva o corte é a plaquinha, nunca a Aqua
  r.coisa({ id: "placa-a", naAqua: a, desenho: <Plaquinha texto={ordinal(quem.antes ?? posicao)} cor={CINZA_PLAQUINHA} /> });
  r.coisa({ id: "placa-a-nova", naAqua: a, escondida: true, desenho: <Plaquinha texto={lugarDele} /> });
  r.coisa({ id: "placa-b", naAqua: b, desenho: <Plaquinha texto={ordinal(passou.antes ?? posicao)} /> });
  const numero = String(passou.antes ?? posicao);
  r.coisa({ id: "meia-esq", naAqua: b, escondida: true, desenho: <MeiaPlaquinha texto={numero} lado="esq" /> });
  r.coisa({ id: "meia-dir", naAqua: b, escondida: true, desenho: <MeiaPlaquinha texto="º" lado="dir" /> });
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
  r.quadro(0.9, a, "samurai:1");
  r.mostrar(0.9, "corte");
  r.tremer(0.95, 0.3);
  r.texto(0.9, `Duelo pelo ${lugarDele} lugar!`, `${quem.apelido} some e corta a plaquinha de ${passou.apelido}`);
  // do outro lado, de costas, guardando a espada
  r.palco(1.25, "escuro", false);
  r.esconder(1.25, "corte");
  r.mover(1.25, a, { x: 150 }, 0); // teleporte: muda de lugar de uma vez, sem caminho
  r.quadro(1.25, a, "samurai:2");
  r.esconder(1.25, "placa-a");
  r.mostrar(1.25, "placa-a-nova");
  r.quadro(1.25, b, "chutada:0"); // o susto
  r.esconder(1.25, "placa-b");
  r.mostrar(1.25, "meia-esq");
  r.mostrar(1.25, "meia-dir");
  r.mover(1.3, "meia-esq", { x: -9, y: 13, giro: -24 }, 0.5, "bounce.out");
  r.mover(1.3, "meia-dir", { x: 9, y: 14, giro: 30 }, 0.5, "bounce.out");
  r.texto(1.25, `${quem.apelido} passou na frente de ${passou.apelido}!`, `Agora o ${lugarDele} lugar é de ${quem.apelido}`);
  r.mostrar(1.6, "tchin");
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
  r.curto = 0.8;
  const a = r.ator("l", l.apelido, 45, "counter:0");
  const b = r.ator("k", k.apelido, 105, "counter:0", true);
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
  // o golpe: quadro congelado com zoom, fundo escuro e o X de luz
  r.quadro(1.0, a, "counter:1");
  r.quadro(1.0, b, "counter:1");
  r.esconder(1.0, "placa-l");
  r.esconder(1.0, "placa-k");
  r.esconder(1.0, `${a}-nome`); // no zoom os apelidos sairiam cortados embaixo
  r.esconder(1.0, `${b}-nome`);
  r.palco(1.0, "escuro", true);
  r.palco(1.0, "zoom", true);
  r.mostrar(1.0, "raios");
  r.mostrar(1.0, "impacto");
  r.tremer(1.0, 0.5);
  r.texto(1.0, "Contra-ataque cruzado!", "Socam ao mesmo tempo");
  // as duas tontas, sentadas, dividindo a posição
  r.palco(1.6, "escuro", false);
  r.palco(1.6, "zoom", false);
  r.esconder(1.6, "raios");
  r.esconder(1.6, "impacto");
  r.mostrar(1.6, `${a}-nome`);
  r.mostrar(1.6, `${b}-nome`);
  r.quadro(1.6, a, "counter:2");
  r.quadro(1.6, b, "counter:2");
  r.mover(1.6, a, { x: 52 }, 0.3, "power2.out");
  r.mover(1.6, b, { x: 98 }, 0.3, "power2.out");
  r.mostrar(1.75, "placa-empate");
  r.texto(1.6, "Continua empatado!", `${l.apelido} e ${k.apelido} dividem o ${pos} lugar`);
  return r;
}
