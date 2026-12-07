// Quiz ao vivo (ADR-0034): a aba do professor é a dona de tudo. Guarda a lista de alunos, manda as
// perguntas, mede o tempo, corrige e soma os pontos. Esta classe não sabe nada de PeerJS: recebe
// "conexões" que só sabem enviar, e por isso dá para testar sem rede.

import {
  chaveDaResposta,
  corrigir,
  erroDaResposta,
  gerarPergunta,
  textoDaCerta,
  type Pergunta,
  type Resposta,
} from "./perguntas";
import {
  CONTAGEM_MS,
  classificar,
  empatadosCom,
  faltaramParaSubir,
  filaDoPlacar,
  pontosDoAcerto,
  quemSeMexeu,
  sementeDaPergunta,
  tempoDoModelo,
  type Config,
  type ItemDoPlano,
  type Movimento,
  type NaFila,
  type Pontuado,
} from "./quiz";
import { CAIXAS, pontosComPoder, somar, sortearRoleta, sortearVez, temRoleta, type PowerUp, type Roleta } from "./powerups";
import { ALUNOS_MAX, type MsgAluno, type MsgProfessor, type Revelada, type VezDoAluno } from "./sala";

/** Uma conexão com o aparelho de um aluno: só sabe mandar mensagens. */
export type Conexao = { id: string; enviar: (msg: MsgProfessor) => void };

/** `segundos`: medidos pela aba do professor, da pergunta abrir até a resposta chegar. `ganhou`: os pontos dela (ADR-0040). */
export type RespostaRegistrada = { resposta: Resposta | null; segundos: number | null; certo: boolean; ganhou: number; semente: number; poder: PowerUp | null };

export type AlunoNaSala = {
  id: string;
  apelido: string;
  conectado: boolean;
  pontos: number;
  /** uma por pergunta; undefined = não estava na sala quando ela começou */
  respostas: (RespostaRegistrada | undefined)[];
  /** o inventário (decisão 20): até 3 power-ups guardados. Quem guarda é esta aba, não o aluno */
  caixas: PowerUp[];
  /** a caixa separada para a próxima pergunta (decisão 22: uma por pergunta) */
  escolhida: number | null;
};

/**
 * "contagem": o 3, 2, 1 antes de cada pergunta (P3c, ADR-0040); o `indice` já é o da pergunta que vem.
 * "roleta": a hora do power-up (H1, H2); "usaram": a cena de quem usou (H3: a titã ou o empurrão). As duas vêm
 * depois do placar, com o `indice` ainda o da pergunta que acabou.
 */
export type Fase = "espera" | "contagem" | "pergunta" | "resultado" | "roleta" | "usaram" | "fim";

/** Quem usou power-up para a próxima pergunta (H3). `sorteada`: no "Sua vez!", quem vai responder primeiro. */
export type QuemUsou = { id: string; apelido: string; poder: PowerUp; sorteada?: { id: string; apelido: string } };

/**
 * Quem foi sorteado no "Sua vez!" (decisão 24) e como foi a vez dele: "esperando" (vem depois de
 * outro sorteado), "respondendo" (é a vez dele agora), "acertou", "errou" ou "nao-respondeu".
 */
export type NaVez = {
  id: string;
  apelido: string;
  /** quem usou o power-up */
  deQuem: string;
  como: "esperando" | "respondendo" | "acertou" | "errou" | "nao-respondeu";
  resposta: Resposta | null;
};

export type GrupoDeResposta = { texto: string; quantos: number; certa: boolean; erro?: string };

/** Como cada Aqua aparece no pódio (P4): acertou e subiu, errou e ficou, ou não respondeu. */
export type ComoFoi = "acertou" | "errou" | "sem-resposta";

export type NoPodio = Pontuado & { antes: number; como: ComoFoi };

export type ResultadoDaPergunta = {
  indice: number;
  participaram: number;
  acertaram: number;
  grupos: GrupoDeResposta[];
  erroMaisComum: GrupoDeResposta | null;
  placar: (Pontuado & { posicao: number; ganhou: number })[];
  mexeu: Movimento[];
  /** todos que estavam na pergunta, com os pontos de antes e de depois */
  podio: NoPodio[];
  /** o placar da pergunta (P4): todos, em ordem, com a posição de antes e quanto ganharam */
  fila: NaFila[];
};

export type EstadoDoProfessor = {
  fase: Fase;
  codigo: string;
  config: Config;
  plano: ItemDoPlano[];
  indice: number;
  alunos: AlunoNaSala[];
  /** quando a pergunta acaba (ms, no relógio do professor) */
  prazo: number | null;
  /** quando a contagem 3, 2, 1 acaba e a pergunta abre (ms) */
  fimDaContagem: number | null;
  responderam: number;
  participando: number;
  resultado: ResultadoDaPergunta | null;
  /** a roleta da vez (fase "roleta"); `entregue`: o power-up já foi para o inventário do ganhador */
  roleta: (Roleta & { entregue: boolean }) | null;
  /** fase "usaram": quem usou power-up, na ordem em que as cenas tocam */
  usaram: QuemUsou[];
  /**
   * O "Sua vez!" na pergunta da vez: quem responde antes da turma, na ordem, e de quem é a vez
   * agora (`atual` = fila.length: a vez da turma). Fila vazia: todos respondem juntos.
   */
  vez: { fila: NaVez[]; atual: number };
  /**
   * O momento do "Sua vez!" (decisão 36, P3v): quem foi sorteado acabou de responder e o projetor
   * mostra se acertou ou errou, por cima da pergunta, até `ate` (ms). O relógio da vez seguinte só
   * começa depois dele.
   */
  momento: Momento | null;
};

export type Momento = { apelido: string; como: "acertou" | "errou"; ate: number };

/** Quanto dura o momento do acertou/errou no projetor (decisão 36). */
export const MOMENTO_MS = 2000;

/** O que a turma sabe de quem já respondeu antes no "Sua vez!": errou, a resposta; acertou, só que respondeu. */
export function reveladas(fila: NaVez[], atual: number): Revelada[] {
  return fila.slice(0, atual).map((v): Revelada => {
    if (v.como === "errou" && v.resposta) return { apelido: v.apelido, como: "errou", resposta: v.resposta };
    if (v.como === "acertou") return { apelido: v.apelido, como: "respondeu" };
    return { apelido: v.apelido, como: "nao-respondeu" };
  });
}

/** Folga para a resposta que saiu no último segundo e demorou a chegar. */
const FOLGA_MS = 1500;

export class SalaDoProfessor {
  private fase: Fase = "espera";
  private indice = -1;
  private prazo: number | null = null;
  private fimDaContagem: number | null = null;
  /** quando a pergunta da vez abriu (ms): daqui saem os segundos de cada resposta */
  private abriu: number | null = null;
  private alunos = new Map<string, AlunoNaSala>();
  private conexoes = new Map<string, Conexao>(); // id da conexão → conexão
  private alunoDaConexao = new Map<string, string>(); // id da conexão → id do aluno
  private resultado: ResultadoDaPergunta | null = null;
  private pontosAntes: Pontuado[] = [];
  private perguntas = new Map<string, Pergunta>();
  private ouvintes = new Set<() => void>();
  /** apelidos que o professor tirou da sala: não entram de novo (ADR-0035, C7) */
  private tirados = new Set<string>();
  private roleta: (Roleta & { entregue: boolean }) | null = null;
  /** a pergunta depois da qual a roleta já girou (não gira duas vezes) */
  private roletaDe = -1;
  private usaram: QuemUsou[] = [];
  /** o "Sua vez!" da pergunta aberta: quem responde antes da turma e de quem é a vez */
  private fila: NaVez[] = [];
  private vez = 0;
  private momento: Momento | null = null;
  /** os sorteados da cena (fase "usaram"), que viram a fila quando a pergunta abre */
  private proximaFila: Omit<NaVez, "como" | "resposta">[] = [];
  private foto: EstadoDoProfessor;

  constructor(
    readonly codigo: string,
    readonly config: Config,
    readonly plano: ItemDoPlano[],
    readonly semente: number,
    private agora: () => number = Date.now,
    /** quanto dura a contagem 3, 2, 1 (0 = a pergunta abre na hora) */
    private contagemMs = CONTAGEM_MS,
    /** o sorteio da roleta (os testes passam um fixo) */
    private aleatorio: () => number = Math.random,
  ) {
    this.foto = this.fotografar();
  }

  /* ---------- Para a tela (React) ---------- */

  estado = (): EstadoDoProfessor => this.foto;

  assinar = (ouvinte: () => void) => {
    this.ouvintes.add(ouvinte);
    return () => this.ouvintes.delete(ouvinte);
  };

  private mudou() {
    this.foto = this.fotografar();
    this.ouvintes.forEach((o) => o());
  }

  private fotografar(): EstadoDoProfessor {
    const alunos = [...this.alunos.values()].map((a) => ({ ...a, respostas: [...a.respostas], caixas: [...a.caixas] }));
    // durante a pergunta, quem foi sorteado no "Sua vez!" não conta na turma ("3 de 23 responderam")
    const participantes = alunos.filter((a) => a.respostas[this.indice] && !(this.fase === "pergunta" && this.foiSorteado(a.id)));
    return {
      fase: this.fase,
      codigo: this.codigo,
      config: this.config,
      plano: this.plano,
      indice: this.indice,
      alunos,
      prazo: this.prazo,
      fimDaContagem: this.fimDaContagem,
      responderam: participantes.filter((a) => a.respostas[this.indice]!.segundos !== null).length,
      participando: participantes.length,
      resultado: this.resultado,
      roleta: this.roleta && { ...this.roleta },
      usaram: [...this.usaram],
      vez: { fila: this.fila.map((v) => ({ ...v })), atual: this.vez },
      momento: this.momento,
    };
  }

  /* ---------- As perguntas ---------- */

  /** A pergunta de número `indice`: a mesma para a turma toda. */
  perguntaDe(indice: number): Pergunta {
    const semente = sementeDaPergunta(this.semente, indice);
    const chave = `${this.plano[indice].modelo}:${semente}`;
    let p = this.perguntas.get(chave);
    if (!p) {
      p = gerarPergunta(this.plano[indice].modelo, semente);
      this.perguntas.set(chave, p);
    }
    return p;
  }

  private tempoDa(indice: number) {
    return tempoDoModelo(this.plano[indice].modelo, this.config);
  }

  /* ---------- Conexões ---------- */

  conectou(conexao: Conexao) {
    this.conexoes.set(conexao.id, conexao);
  }

  saiu(conexaoId: string) {
    this.conexoes.delete(conexaoId);
    const alunoId = this.alunoDaConexao.get(conexaoId);
    this.alunoDaConexao.delete(conexaoId);
    const aluno = alunoId ? this.alunos.get(alunoId) : undefined;
    // só marca como fora se não voltou por outra conexão
    if (aluno && ![...this.alunoDaConexao.values()].includes(aluno.id)) {
      aluno.conectado = false;
      this.mandarTurma();
      // saiu na vez dela, no "Sua vez!": não dá para esperar, passa a vez
      if (this.fase === "pergunta" && this.fila[this.vez]?.id === aluno.id) return this.passarVez();
      this.mudou();
    }
  }

  recebeu(conexaoId: string, msg: MsgAluno) {
    if (msg.tipo === "entrar") this.entrar(conexaoId, msg.id, msg.apelido);
    else if (msg.tipo === "usar") this.usar(conexaoId, msg.caixa);
    else this.responder(conexaoId, msg.indice, msg.resposta);
  }

  private enviar(alunoId: string, msg: MsgProfessor) {
    for (const [conexaoId, id] of this.alunoDaConexao) if (id === alunoId) this.conexoes.get(conexaoId)?.enviar(msg);
  }

  private paraTodos(msg: MsgProfessor | ((a: AlunoNaSala) => MsgProfessor | null)) {
    for (const a of this.alunos.values()) {
      const m = typeof msg === "function" ? msg(a) : msg;
      if (m) this.enviar(a.id, m);
    }
  }

  private mandarTurma() {
    const apelidos = [...this.alunos.values()].filter((a) => a.conectado).map((a) => a.apelido);
    this.paraTodos({ tipo: "turma", apelidos });
  }

  private entrar(conexaoId: string, id: string, apelido: string) {
    const conexao = this.conexoes.get(conexaoId);
    if (!conexao) return;
    const recusar = (motivo: string) => conexao.enviar({ tipo: "recusado", motivo });
    if (this.fase === "fim") return recusar("Este quiz já acabou.");
    let aluno = this.alunos.get(id);
    if (!aluno) {
      if (this.tirados.has(apelido.toLocaleLowerCase("pt-BR"))) return recusar("O professor tirou esse apelido da sala.");
      const repetido = [...this.alunos.values()].some((a) => a.apelido.toLocaleLowerCase("pt-BR") === apelido.toLocaleLowerCase("pt-BR"));
      if (repetido) return recusar("Esse apelido já está na sala. Escolha outro.");
      if (this.alunos.size >= ALUNOS_MAX) return recusar("A sala está cheia.");
      // quem chega atrasado entra com zero nas perguntas que perdeu
      aluno = { id, apelido, conectado: true, pontos: 0, respostas: [], caixas: [], escolhida: null };
      this.alunos.set(id, aluno);
    }
    aluno.conectado = true;
    this.alunoDaConexao.set(conexaoId, id);
    conexao.enviar({ tipo: "bem-vindo", apelido: aluno.apelido, pontos: aluno.pontos, fase: this.antesDaPrimeira() ? "espera" : "no-meio" });
    this.mandarTurma();
    this.reenviar(aluno);
    this.mudou();
  }

  /** Quem volta (tela apagou, página recarregou) recebe de novo o que estava na tela dele. */
  private reenviar(aluno: AlunoNaSala) {
    const r = aluno.respostas[this.indice];
    this.mandarPoderes(aluno);
    if (this.fase === "pergunta" && r) {
      if (r.segundos === null) this.enviar(aluno.id, this.msgDaPergunta(aluno));
      else if (r.resposta) this.enviar(aluno.id, { tipo: "recebida", indice: this.indice, resposta: r.resposta });
    } else if ((this.fase === "resultado" || this.fase === "roleta" || this.fase === "usaram") && r) {
      this.enviar(aluno.id, { tipo: "resultado", resultado: this.resultadoDo(aluno) });
    }
  }

  private msgDaPergunta(aluno: AlunoNaSala): MsgProfessor {
    const restante = this.prazo === null ? 0 : Math.max(0, Math.ceil((this.prazo - this.agora()) / 1000));
    return {
      tipo: "pergunta",
      indice: this.indice,
      perguntas: this.plano.length,
      modelo: this.plano[this.indice].modelo,
      semente: sementeDaPergunta(this.semente, this.indice),
      tempo: this.tempoDa(this.indice),
      restante,
      poder: aluno.respostas[this.indice]?.poder ?? null,
      vez: this.vezDe(aluno),
    };
  }

  /* ---------- O "Sua vez!" (decisão 24) ---------- */

  private foiSorteado(id: string) {
    return this.fila.some((v) => v.id === id);
  }

  /** É a vez de quem foi sorteado (e não da turma)? */
  private naVezDeSorteado() {
    return this.vez < this.fila.length;
  }

  private reveladas(): Revelada[] {
    return reveladas(this.fila, this.vez);
  }

  /** De quem é a vez, do ponto de vista deste aluno (null: pergunta sem "Sua vez!"). */
  private vezDe(aluno: AlunoNaSala): VezDoAluno | null {
    if (this.fila.length === 0) return null;
    const antes = this.reveladas();
    const minha = this.fila.findIndex((v) => v.id === aluno.id);
    if (this.naVezDeSorteado()) {
      if (minha === this.vez) return { tipo: "sua", antes };
      if (minha >= 0 && minha < this.vez) return { tipo: "feita" };
      return { tipo: "esperando", de: this.fila[this.vez].apelido, antes };
    }
    return minha >= 0 ? { tipo: "feita" } : { tipo: "turma", antes };
  }

  /** Pode responder agora? Na vez de um sorteado, só ele; na vez da turma, todos menos os sorteados. */
  private podeResponder(aluno: AlunoNaSala) {
    return this.naVezDeSorteado() ? this.fila[this.vez].id === aluno.id : !this.foiSorteado(aluno.id);
  }

  /** Quantos da turma ainda não responderam (os sorteados não respondem de novo). */
  private faltamNaTurma() {
    return [...this.alunos.values()].filter((a) => a.conectado && a.respostas[this.indice]?.segundos === null && !this.foiSorteado(a.id)).length;
  }

  /**
   * Acabou a vez de quem foi sorteado (respondeu, o tempo acabou ou saiu): vem o próximo sorteado
   * ou a turma, com o tempo inteiro de novo. Os pontos contam a rapidez a partir do começo da vez.
   */
  private passarVez() {
    const atual = this.fila[this.vez];
    if (atual?.como === "respondendo") atual.como = "nao-respondeu";
    this.vez++;
    if (this.naVezDeSorteado()) this.fila[this.vez].como = "respondendo";
    // respondeu: o projetor mostra se acertou ou errou (decisão 36) e a vez seguinte espera o momento
    const respondeu = atual?.como === "acertou" || atual?.como === "errou";
    this.momento = respondeu ? { apelido: atual.apelido, como: atual.como as Momento["como"], ate: this.agora() + MOMENTO_MS } : null;
    this.abriu = this.agora() + (respondeu ? MOMENTO_MS : 0);
    this.prazo = this.abriu + this.tempoDa(this.indice) * 1000;
    if (this.momento) return this.mudou(); // os alunos ficam sabendo da vez nova quando o momento acaba (tique)
    this.comecarVez();
  }

  /** Manda a vez nova para os alunos (o relógio deles recomeça) e, na vez da turma vazia, fecha. */
  private comecarVez() {
    this.momento = null;
    const restante = this.tempoDa(this.indice);
    for (const a of this.alunos.values()) {
      if (a.respostas[this.indice]) this.enviar(a.id, { tipo: "vez", indice: this.indice, vez: this.vezDe(a)!, restante });
    }
    // a vez da turma, sem ninguém da turma na sala: não precisa esperar
    if (!this.naVezDeSorteado() && this.faltamNaTurma() === 0) return this.fecharPergunta();
    this.mudou();
  }

  /* ---------- O andamento do quiz ---------- */

  comecar() {
    if (this.fase === "espera" && this.plano.length > 0) this.contar(0);
  }

  /** Ninguém viu pergunta ainda (a sala de espera, ou a contagem da 1ª). */
  private antesDaPrimeira() {
    return this.indice < 0 || (this.fase === "contagem" && this.indice === 0);
  }

  /** A contagem 3, 2, 1 (P3c): só na tela projetada; quando acaba, o `tique` abre a pergunta. */
  private contar(indice: number) {
    if (this.contagemMs <= 0) return this.abrirPergunta(indice);
    this.indice = indice;
    this.fase = "contagem";
    this.resultado = null;
    this.roleta = null;
    this.usaram = [];
    this.fimDaContagem = this.agora() + this.contagemMs;
    this.mandarPoderesATodos(); // a contagem começou: não dá mais para usar
    this.mudou();
  }

  private abrirPergunta(indice: number) {
    this.indice = indice;
    this.fase = "pergunta";
    this.fimDaContagem = null;
    this.resultado = null;
    this.abriu = this.agora();
    this.prazo = this.abriu + this.tempoDa(indice) * 1000;
    this.pontosAntes = this.pontuados();
    this.roleta = null;
    this.usaram = [];
    const presentes = [...this.alunos.values()].filter((a) => a.conectado);
    // o "Sua vez!": os sorteados na cena respondem primeiro, um de cada vez (quem saiu perde a vez)
    this.fila = this.proximaFila.filter((v) => this.alunos.get(v.id)?.conectado).map((v) => ({ ...v, como: "esperando", resposta: null }));
    this.proximaFila = [];
    this.vez = 0;
    this.momento = null;
    if (this.fila.length > 0) this.fila[0].como = "respondendo";
    for (const a of presentes) {
      // o power-up separado sai do inventário e vale nesta pergunta
      const poder = a.escolhida === null ? null : (a.caixas.splice(a.escolhida, 1)[0] ?? null);
      a.escolhida = null;
      a.respostas[indice] = { resposta: null, segundos: null, certo: false, ganhou: 0, semente: sementeDaPergunta(this.semente, indice), poder };
    }
    for (const a of presentes) {
      this.enviar(a.id, this.msgDaPergunta(a));
      this.mandarPoderes(a);
    }
    this.mudou();
  }

  // os segundos que o aluno manda não contam: quem mede é a aba do professor (ADR-0040, seção 3)
  private responder(conexaoId: string, indice: number, resposta: Resposta) {
    const aluno = this.alunos.get(this.alunoDaConexao.get(conexaoId) ?? "");
    if (!aluno || this.fase !== "pergunta" || indice !== this.indice || this.prazo === null) return;
    const r = aluno.respostas[indice];
    if (!r || r.segundos !== null) return; // não estava na pergunta, ou já respondeu (não dá para mudar)
    if (!this.podeResponder(aluno) || this.momento) return; // no "Sua vez!", não é a vez dele (ou o momento ainda está no projetor)
    if (this.agora() > this.prazo + FOLGA_MS) return;
    const tempo = this.tempoDa(indice);
    const segundos = Math.round(((this.agora() - (this.abriu ?? this.agora())) / 1000) * 10) / 10;
    r.resposta = resposta;
    r.segundos = Math.min(Math.max(0, segundos), tempo);
    r.certo = corrigir(this.perguntaDe(indice), resposta);
    r.ganhou = pontosComPoder(r.certo, pontosDoAcerto(r.segundos, tempo), r.poder);
    this.enviar(aluno.id, { tipo: "recebida", indice, resposta });
    if (this.naVezDeSorteado()) {
      const v = this.fila[this.vez];
      v.como = r.certo ? "acertou" : "errou";
      v.resposta = resposta;
      return this.passarVez();
    }
    const f = this.fotografar();
    this.paraTodos((a) => (a.respostas[indice]?.segundos != null ? { tipo: "progresso", indice, responderam: f.responderam, de: f.participando } : null));
    // todo mundo que está na sala já respondeu: não precisa esperar o tempo acabar
    if (this.faltamNaTurma() === 0) this.fecharPergunta();
    else this.mudou();
  }

  /** O relógio da tela chama de tempos em tempos: acabou a contagem, abre a pergunta; acabou o tempo, encerra (ou passa a vez). */
  tique() {
    if (this.fase === "contagem" && this.fimDaContagem !== null && this.agora() >= this.fimDaContagem) return this.abrirPergunta(this.indice);
    if (this.fase === "pergunta" && this.momento && this.agora() >= this.momento.ate) return this.comecarVez();
    if (this.fase === "pergunta" && this.prazo !== null && this.agora() >= this.prazo) this.encerrar();
  }

  maisTempo(segundos = 15) {
    if (this.fase !== "pergunta" || this.prazo === null) return;
    this.prazo = Math.max(this.prazo, this.agora()) + segundos * 1000;
    const restante = Math.ceil((this.prazo - this.agora()) / 1000);
    this.paraTodos((a) => (a.respostas[this.indice]?.segundos === null ? { tipo: "tempo", indice: this.indice, restante } : null));
    this.mudou();
  }

  /**
   * O tempo acabou ou o professor clicou em "Encerrar agora": na vez de quem foi sorteado no "Sua
   * vez!", acaba só a vez dele; na vez da turma, a pergunta.
   */
  encerrar() {
    if (this.fase !== "pergunta") return;
    if (this.naVezDeSorteado()) return this.passarVez();
    this.fecharPergunta();
  }

  /** Fecha a pergunta e mostra o resultado. */
  private fecharPergunta() {
    if (this.fase !== "pergunta") return;
    const indice = this.indice;
    this.fase = "resultado";
    this.prazo = null;
    this.momento = null;
    for (const a of this.alunos.values()) {
      const r = a.respostas[indice];
      if (!r) continue;
      // quem não respondeu com o Dobro ou nada também perde (sem resposta conta como erro)
      if (r.segundos === null) r.ganhou = pontosComPoder(false, 0, r.poder);
      const soma = somar(a.pontos, r.ganhou); // o total nunca fica abaixo de 0
      a.pontos = soma.total;
      r.ganhou = soma.ganhou;
    }
    this.resultado = this.calcularResultado(indice);
    this.paraTodos((a) => (a.respostas[indice] ? { tipo: "resultado", resultado: this.resultadoDo(a) } : null));
    this.mandarPoderesATodos(); // o placar abriu: dá para usar
    this.mudou();
  }

  /**
   * O botão "Próxima" (e o fim das telas da roleta e da cena de quem usou). Depois do placar:
   * a cada N perguntas, a roleta (H1, H2) → se alguém usou power-up, a cena de quem usou (H3) →
   * a contagem da próxima pergunta.
   */
  proxima() {
    if (this.fase === "resultado") {
      if (this.indice + 1 >= this.plano.length) return this.terminar();
      if (this.roletaDe !== this.indice && temRoleta(this.indice, this.config, this.plano.length)) {
        this.roletaDe = this.indice;
        const presentes = [...this.alunos.values()].filter((a) => a.conectado);
        const sorteio = sortearRoleta(
          presentes.map((a) => ({ id: a.id, apelido: a.apelido, pontos: a.pontos })),
          (id) => this.alunos.get(id)?.caixas.length ?? CAIXAS,
          this.aleatorio,
        );
        if (sorteio) {
          this.roleta = { ...sorteio, entregue: false };
          this.fase = "roleta";
          this.mandarPoderesATodos();
          return this.mudou();
        }
      }
      return this.depoisDaRoleta();
    }
    if (this.fase === "roleta") {
      this.entregar();
      return this.depoisDaRoleta();
    }
    if (this.fase === "usaram") this.contar(this.indice + 1);
  }

  /** A roleta parou (H2): o power-up vai para o inventário de quem ganhou, e a tela dele mostra (PU1). */
  entregar() {
    const roleta = this.roleta;
    if (this.fase !== "roleta" || !roleta || roleta.entregue) return;
    roleta.entregue = true;
    const aluno = this.alunos.get(roleta.ganhador);
    if (aluno && aluno.caixas.length < CAIXAS) {
      aluno.caixas.push(roleta.poder);
      this.enviar(aluno.id, { tipo: "ganhou", poder: roleta.poder });
      this.mandarPoderes(aluno);
    }
    this.mudou();
  }

  private depoisDaRoleta() {
    // quem separou um power-up: a cena de cada um (H3), antes da contagem
    const usaram: QuemUsou[] = [];
    const naSala = [...this.alunos.values()].filter((a) => a.conectado).map((a) => a.id);
    this.proximaFila = [];
    for (const a of this.alunos.values()) {
      if (!a.conectado || a.escolhida === null || !a.caixas[a.escolhida]) continue;
      const poder = a.caixas[a.escolhida];
      if (poder !== "suavez") {
        usaram.push({ id: a.id, apelido: a.apelido, poder });
        continue;
      }
      // o "Sua vez!": sorteia agora, para a cena já mostrar quem vai ser empurrado (decisão 24)
      const id = sortearVez(naSala, a.id, this.proximaFila.map((v) => v.id), this.aleatorio);
      if (!id) {
        a.escolhida = null; // ninguém para sortear: o power-up volta para a caixa
        continue;
      }
      const sorteada = { id, apelido: this.alunos.get(id)!.apelido };
      this.proximaFila.push({ ...sorteada, deQuem: a.apelido });
      usaram.push({ id: a.id, apelido: a.apelido, poder, sorteada });
    }
    if (usaram.length === 0) return this.contar(this.indice + 1);
    this.fase = "usaram";
    this.roleta = null;
    this.usaram = usaram;
    this.mandarPoderesATodos(); // a cena começou: não dá mais para usar
    this.mudou();
  }

  /* ---------- Os power-ups de cada aluno ---------- */

  /** Dá para usar agora? Só entre as perguntas (placar e roleta), com algo na caixa, um por pergunta. */
  private podeUsar(aluno: AlunoNaSala) {
    return (
      this.config.powerUps.ligados &&
      (this.fase === "resultado" || this.fase === "roleta") &&
      this.indice + 1 < this.plano.length &&
      aluno.escolhida === null &&
      aluno.caixas.length > 0
    );
  }

  private mandarPoderes(aluno: AlunoNaSala) {
    this.enviar(aluno.id, { tipo: "poderes", caixas: [...aluno.caixas], escolhida: aluno.escolhida, podeUsar: this.podeUsar(aluno) });
  }

  private mandarPoderesATodos() {
    for (const a of this.alunos.values()) if (a.caixas.length > 0 || a.escolhida !== null) this.mandarPoderes(a);
  }

  /**
   * O aluno clicou numa caixa: é um pedido, não uma ordem. Só vale se a caixa tem um power-up e é
   * hora de usar (quem mexe no DevTools e manda "usar" sem ter ganho, não ganha nada).
   */
  private usar(conexaoId: string, caixa: number) {
    const aluno = this.alunos.get(this.alunoDaConexao.get(conexaoId) ?? "");
    if (!aluno || !this.podeUsar(aluno) || !aluno.caixas[caixa]) return;
    aluno.escolhida = caixa;
    this.mandarPoderes(aluno);
    this.mudou();
  }

  private terminar() {
    this.fase = "fim";
    this.prazo = null;
    const lista = this.pontuados();
    const classificados = classificar(lista);
    for (const a of this.alunos.values()) {
      const c = classificados.find((x) => x.id === a.id)!;
      this.enviar(a.id, {
        tipo: "fim",
        fim: {
          pontos: a.pontos,
          acertos: a.respostas.filter((r) => r?.certo).length,
          perguntas: this.plano.length,
          posicao: c.posicao,
          empatadosCom: empatadosCom(lista, a.id),
          faltaram: faltaramParaSubir(lista, a.id),
        },
      });
    }
    this.mudou();
  }

  /** Tira um aluno da sala de espera (ex.: apelido impróprio). Aquele apelido não entra de novo (ADR-0035, C7). */
  tirar(alunoId: string) {
    const aluno = this.alunos.get(alunoId);
    if (!aluno || this.fase !== "espera") return;
    this.enviar(alunoId, { tipo: "recusado", motivo: "O professor tirou você da sala. Fale com ele para entrar de novo com outro apelido." });
    this.tirados.add(aluno.apelido.toLocaleLowerCase("pt-BR"));
    for (const [conexaoId, id] of this.alunoDaConexao) if (id === alunoId) this.alunoDaConexao.delete(conexaoId);
    this.alunos.delete(alunoId);
    this.mandarTurma();
    this.mudou();
  }

  /** Fecha a sala: avisa todo mundo. Nada fica guardado (seção F). */
  fechar() {
    this.paraTodos({ tipo: "fechada" });
  }

  /* ---------- Contas do resultado ---------- */

  private pontuados(): Pontuado[] {
    return [...this.alunos.values()].map((a) => ({ id: a.id, apelido: a.apelido, pontos: a.pontos }));
  }

  private resultadoDo(aluno: AlunoNaSala) {
    const lista = this.pontuados();
    const r = aluno.respostas[this.indice];
    return {
      indice: this.indice,
      perguntas: this.plano.length,
      certo: !!r?.certo,
      ganhou: r?.ganhou ?? 0,
      pontos: aluno.pontos,
      posicao: classificar(lista).find((x) => x.id === aluno.id)!.posicao,
      empatados: empatadosCom(lista, aluno.id).length,
      segundos: r?.segundos ?? null,
      poder: r?.poder ?? null,
    };
  }

  private calcularResultado(indice: number): ResultadoDaPergunta {
    const participantes = [...this.alunos.values()].filter((a) => a.respostas[indice]);
    const grupos = new Map<string, GrupoDeResposta>();
    const somar = (texto: string, certa: boolean, erro?: string) => {
      const g = grupos.get(texto) ?? { texto, quantos: 0, certa, erro };
      g.quantos++;
      grupos.set(texto, g);
    };
    for (const a of participantes) {
      const r = a.respostas[indice]!;
      const p = this.perguntaDe(indice);
      if (!r.resposta) somar("sem resposta", false);
      else somar(chaveDaResposta(p, r.resposta), r.certo, r.certo ? undefined : erroDaResposta(p, r.resposta));
    }
    // a certa sempre aparece, mesmo se ninguém marcou
    const certaTexto = textoDaCerta(this.perguntaDe(indice));
    if (!grupos.has(certaTexto)) grupos.set(certaTexto, { texto: certaTexto, quantos: 0, certa: true });
    const lista = [...grupos.values()].sort((a, b) => Number(b.certa) - Number(a.certa) || Number(a.texto === "sem resposta") - Number(b.texto === "sem resposta") || b.quantos - a.quantos);
    const erradas = lista.filter((g) => !g.certa && g.texto !== "sem resposta" && g.quantos > 0);
    const depois = this.pontuados();
    const ganhou = new Map(participantes.map((a) => [a.id, a.respostas[indice]!.ganhou]));
    return {
      indice,
      participaram: participantes.length,
      acertaram: participantes.filter((a) => a.respostas[indice]!.certo).length,
      grupos: lista,
      erroMaisComum: erradas[0] ?? null,
      placar: classificar(depois).map((x) => ({ ...x, ganhou: ganhou.get(x.id) ?? 0 })),
      mexeu: quemSeMexeu(this.pontosAntes, depois),
      podio: participantes.map((a) => {
        const r = a.respostas[indice]!;
        const antes = this.pontosAntes.find((x) => x.id === a.id)?.pontos ?? 0;
        return { id: a.id, apelido: a.apelido, pontos: a.pontos, antes, como: r.certo ? "acertou" : r.resposta ? "errou" : "sem-resposta" };
      }),
      fila: filaDoPlacar(this.pontosAntes, depois, (id) => {
        const r = this.alunos.get(id)?.respostas[indice];
        if (!r) return { ganhou: 0, como: "fora" };
        return { ganhou: r.ganhou, como: r.certo ? "acertou" : r.resposta ? "errou" : "sem-resposta" };
      }),
    };
  }
}
