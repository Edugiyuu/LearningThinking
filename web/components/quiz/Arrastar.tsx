"use client";

import { useState } from "react";
import { fmt, fmtPeso, sigmoide } from "@/lib/quiz/numeros";
import { somaDoArrasto, type Forma, type GraficoArrastar, type Resposta } from "@/lib/quiz/perguntas";

/*
 * As perguntas de arrastar (seção REVISÃO do Figma: A1, A2 e A3 da sigmoide; B1, B2 e B3 da ReLU).
 * O aluno arrasta a barra e a Aqua anda no gráfico; ele manda o número da barra. Os desenhos seguem
 * os quadros aprovados: eixos só nas bordas (nada marca a resposta por dentro), a régua da cor no eixo
 * da saída da sigmoide e, na ReLU, as duas entradas com os pesos e a soma ao vivo embaixo do neurônio.
 */

type Arrastar = Extract<Forma, { tipo: "arrastar" }>;

const CURVA = "#2BB3BF";
const TINTA = "#0E7C86";
const CINZA = "#6E6E73";
const EIXO = { stroke: "#000", strokeOpacity: 0.25, strokeWidth: 1.5 };
const AZUL = "#378ADD";
const LARANJA = "#E8853A";
const CERTO = "#16A34A";

/** A Aqua de pixel (sem boca, bracinhos curtos), de pé sobre o ponto (cx, cy). */
function AquaNoPonto({ cx, cy, p = 4.5 }: { cx: number; cy: number; p?: number }) {
  const w = 12 * p;
  const h = 7 * p;
  const x = cx - w / 2;
  const y = cy - h - 8;
  return (
    <g aria-hidden>
      <rect x={x - p} y={y + 3 * p} width={p} height={p} fill={CURVA} />
      <rect x={x + w} y={y + 3 * p} width={p} height={p} fill={CURVA} />
      <rect x={x} y={y} width={w} height={h} fill="#5ED3DB" />
      <rect x={x + 3 * p} y={y + 2 * p} width={p} height={2 * p} fill="#0B2A2E" />
      <rect x={x + 8 * p} y={y + 2 * p} width={p} height={2 * p} fill="#0B2A2E" />
    </g>
  );
}

const sinal = (v: number) => fmt(v).replace(",00", "");
const curvaSigmoide = (x: (s: number) => number, y: (v: number) => number) =>
  Array.from({ length: 81 }, (_, i) => -6 + i * 0.15)
    .map((s) => `${x(s).toFixed(1)},${y(sigmoide(s)).toFixed(1)}`)
    .join(" ");

export type PontoDaTurma = { valor: number; certo: boolean };

/* ---------- Sigmoide ---------- */

/**
 * A curva da sigmoide com a régua da cor no eixo da saída (azul até 0,50, laranja acima). `aqua`: a
 * soma onde a Aqua está (tela do aluno). Sem linha no 0 nem no 0,50 por dentro: isso entregava.
 */
export function GraficoSigmoide({ aqua, aluno = false }: { aqua?: number; aluno?: boolean }) {
  // no aluno a coluna tem ~650 px: recorte justo (sem a margem vazia) e textos 1,25× maiores
  const k = aluno ? 1.25 : 1;
  const [X0, X1, Y0, Y1] = [150, 850, 50, 320];
  const x = (s: number) => X0 + ((s + 6) / 12) * (X1 - X0);
  const y = (v: number) => Y1 - v * (Y1 - Y0);
  const meio = (Y0 + Y1) / 2;
  return (
    <svg viewBox={aluno ? "64 22 806 368" : "0 0 900 380"} className="h-auto w-full" role="img" aria-label="A curva da sigmoide: a soma embaixo, a saída de 0 a 1 do lado, azul até 0,50 e laranja acima">
      <line x1={X0} y1={Y0} x2={X0} y2={Y1} {...EIXO} />
      <line x1={X0} y1={Y1} x2={X1} y2={Y1} {...EIXO} />
      <rect x={X0 - 14} y={Y0} width={10} height={meio - Y0} rx={3} fill={LARANJA} />
      <rect x={X0 - 14} y={meio} width={10} height={Y1 - meio} rx={3} fill={AZUL} />
      <text x={X0 - 22 * k} y={Y0 + 5} textAnchor="end" fontSize={14 * k} fill={CINZA}>1</text>
      <text x={X0 - 22 * k} y={meio + 5} textAnchor="end" fontSize={14 * k} fontWeight={700} fill="#1D1D1F">0,50</text>
      <text x={X0 - 22 * k} y={Y1 + 5} textAnchor="end" fontSize={14 * k} fill={CINZA}>0</text>
      <text x={X0 - 14} y={Y0 - 14} fontSize={15 * k} fontWeight={700} fill={CINZA}>saída</text>
      <text x={X0 + 8} y={Y0 + 22} fontSize={14 * k} fontWeight={700} fill="#B45309">laranja</text>
      <text x={X0 + 8} y={Y1 - 10} fontSize={14 * k} fontWeight={700} fill="#1F5A99">azul</text>
      {[-6, -3, 0, 3, 6].map((s) => (
        <text key={s} x={x(s)} y={Y1 + 26 * k} textAnchor="middle" fontSize={14 * k} fill={CINZA}>
          {sinal(s)}
        </text>
      ))}
      <text x={X1} y={Y1 + 50 * k} textAnchor="end" fontSize={14 * k} fontWeight={700} fill={CINZA}>soma →</text>
      <polyline points={curvaSigmoide(x, y)} fill="none" stroke={CURVA} strokeWidth={5} strokeLinejoin="round" strokeLinecap="round" />
      {aqua !== undefined && (
        <>
          <circle cx={x(aqua)} cy={y(sigmoide(aqua))} r={8} fill={TINTA} stroke="#fff" strokeWidth={2} />
          <AquaNoPonto cx={x(aqua)} cy={y(sigmoide(aqua))} p={4.5 * k} />
        </>
      )}
    </svg>
  );
}

/** O cartão do resultado (A3): azul à esquerda do 0, laranja à direita, e onde a turma soltou. */
function CartaoSigmoide({ pontos }: { pontos: PontoDaTurma[] }) {
  const [X0, X1, Y0, Y1] = [56, 360, 84, 262];
  const x = (s: number) => X0 + ((s + 6) / 12) * (X1 - X0);
  const y = (v: number) => Y1 - v * (Y1 - Y0);
  return (
    <svg viewBox="0 0 384 380" className="h-auto w-full" role="img" aria-label="O sinal da soma decide: soma negativa, azul; soma positiva, laranja">
      <text x={192} y={40} textAnchor="middle" fontSize={22} fontWeight={700} fill="#1D1D1F">o sinal da soma decide</text>
      <rect x={8} y={64} width={368} height={250} rx={14} fill="#fff" />
      <rect x={X0} y={Y0} width={x(0) - X0} height={Y1 - Y0} fill="#DCEAF8" />
      <rect x={x(0)} y={Y0} width={X1 - x(0)} height={Y1 - Y0} fill="#FCE7D6" />
      <text x={(X0 + x(0)) / 2} y={Y0 + 24} textAnchor="middle" fontSize={15} fontWeight={700} fill="#1F5A99">azul</text>
      <text x={(x(0) + X1) / 2} y={Y1 - 14} textAnchor="middle" fontSize={15} fontWeight={700} fill="#8A4512">laranja</text>
      <line x1={X0} y1={Y1} x2={X1} y2={Y1} {...EIXO} />
      <line x1={X0} y1={Y0} x2={X0} y2={Y1} {...EIXO} />
      <line x1={x(0)} y1={Y1} x2={x(0)} y2={y(0.5)} stroke="#1D1D1F" strokeWidth={2} strokeDasharray="5 4" />
      <line x1={X0} y1={y(0.5)} x2={x(0)} y2={y(0.5)} stroke="#1D1D1F" strokeWidth={2} strokeDasharray="5 4" />
      <text x={X0 - 6} y={y(0.5) + 5} textAnchor="end" fontSize={13} fontWeight={700} fill="#1D1D1F">0,50</text>
      <text x={X0} y={Y1 + 22} textAnchor="middle" fontSize={13} fill={CINZA}>−6</text>
      <text x={X1} y={Y1 + 22} textAnchor="middle" fontSize={13} fill={CINZA}>6</text>
      <text x={x(0)} y={Y1 + 22} textAnchor="middle" fontSize={15} fontWeight={700} fill="#1D1D1F">0</text>
      <text x={X1} y={Y1 + 44} textAnchor="end" fontSize={13} fontWeight={700} fill={CINZA}>soma →</text>
      <polyline points={curvaSigmoide(x, y)} fill="none" stroke={CURVA} strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" />
      {[...pontos].sort((a, b) => Number(a.certo) - Number(b.certo)).map((pt, i) => (
        <circle key={i} cx={x(pt.valor)} cy={y(sigmoide(pt.valor))} r={6.5} fill={pt.certo ? CERTO : "#AEAEB2"} stroke="#fff" strokeWidth={2} />
      ))}
      <text x={192} y={342} textAnchor="middle" fontSize={17} fontWeight={700} fill="#1D1D1F">soma negativa: azul.</text>
      <text x={192} y={366} textAnchor="middle" fontSize={17} fontWeight={700} fill="#1D1D1F">soma positiva: laranja.</text>
    </svg>
  );
}

/* ---------- ReLU ---------- */

type Relu = Extract<GraficoArrastar, { tipo: "relu" }>;

/** As duas entradas, os pesos e o neurônio da ReLU (B1 e B2). `peso`: o do vermelho (undefined: "?"). */
function RedeDaRelu({ g, peso, ox = 40, oy = 80, k = 1 }: { g: Relu; peso?: number; ox?: number; oy?: number; k?: number }) {
  const V = [ox + 90, oy + 60];
  const R = [ox + 90, oy + 210];
  const N = [ox + 360, oy + 135];
  const r = k; // os círculos crescem junto com os textos ("vermelho" cabe dentro)
  const desce = (k - 1) * 75; // a pílula da soma desce para não encostar na do peso
  const negativo = peso !== undefined && peso < 0;
  const corPeso = peso === undefined ? "#AEAEB2" : negativo ? "#E5736F" : "#3FAE79";
  const soma = peso === undefined ? null : somaDoArrasto(g, peso);
  const pilula = (a: number[], b: number[], t: string, borda: string, fundo: string, dy = 0) => {
    const cx = (a[0] + b[0]) / 2;
    const cy = (a[1] + b[1]) / 2 - 17 + dy;
    return (
      <g>
        <rect x={cx - 57 * k} y={cy - 22 * k} width={114 * k} height={32 * k} rx={16 * k} fill={fundo} stroke={borda} strokeWidth={2} />
        <text x={cx} y={cy} textAnchor="middle" fontSize={16 * k} fontWeight={700} fill="#1D1D1F">{t}</text>
      </g>
    );
  };
  return (
    <g>
      <line x1={V[0]} y1={V[1]} x2={N[0]} y2={N[1]} stroke="#E5736F" strokeWidth={5} strokeLinecap="round" />
      <line x1={R[0]} y1={R[1]} x2={N[0]} y2={N[1]} stroke={corPeso} strokeWidth={6} strokeLinecap="round" />
      {pilula(V, N, fmt(g.pesoVerde), "#E5736F", "#fff")}
      {pilula(R, [N[0], N[1] + 90], peso === undefined ? "peso ?" : `peso ${fmtPeso(peso)}`, TINTA, "#E6F8FA")}
      <circle cx={V[0]} cy={V[1]} r={42 * r} fill="#fff" stroke="#1D1D1F" strokeWidth={2} />
      <text x={V[0]} y={V[1] - 8 * k} textAnchor="middle" fontSize={14 * k} fontWeight={700} fill="#3FAE79">verde</text>
      <text x={V[0]} y={V[1] + 16 * k} textAnchor="middle" fontSize={20 * k} fontWeight={700} fill="#1D1D1F">{fmt(g.verde)}</text>
      <circle cx={R[0]} cy={R[1]} r={42 * r} fill="#fff" stroke="#1D1D1F" strokeWidth={2} />
      <text x={R[0]} y={R[1] - 8 * k} textAnchor="middle" fontSize={13 * k} fontWeight={700} fill="#DC2626">vermelho</text>
      <text x={R[0]} y={R[1] + 16 * k} textAnchor="middle" fontSize={20 * k} fontWeight={700} fill="#1D1D1F">{fmt(g.vermelho)}</text>
      <circle cx={N[0]} cy={N[1]} r={48 * r} fill={soma !== null && soma > 0 ? "#5ED3DB" : "#fff"} stroke="#1D1D1F" strokeWidth={2} />
      <text x={N[0]} y={N[1] + 6} textAnchor="middle" fontSize={16 * k} fontWeight={700} fill={soma !== null && soma > 0 ? "#06363A" : TINTA}>ReLU</text>
      <line x1={N[0] + 48 * r} y1={N[1]} x2={N[0] + 140} y2={N[1]} stroke="#AEAEB2" strokeWidth={4} strokeLinecap="round" />
      <path d={`M${N[0] + 134},${N[1] - 9} L${N[0] + 148},${N[1]} L${N[0] + 134},${N[1] + 9} Z`} fill="#AEAEB2" />
      {soma !== null && (
        // a soma ao vivo (pedido do Miguel): o aluno vê a conta andar junto com a barra
        <g>
          <rect x={N[0] - 60 * k} y={N[1] + 59 + desce} width={120 * k} height={32 * k} rx={16 * k} fill="#fff" stroke="#AEAEB2" strokeWidth={2} />
          <text x={N[0]} y={N[1] + 59 + desce + 22 * k} textAnchor="middle" fontSize={16 * k} fontWeight={700} fill="#1D1D1F">soma {fmt(soma)}</text>
        </g>
      )}
    </g>
  );
}

/** O gráfico da ReLU: o que o neurônio passa para cada soma. */
function PlanoDaRelu({ X0, X1, Y0, Y1, aqua, pontos, titulo = "o que o neurônio passa", zeroForte = false, k = 1 }: { X0: number; X1: number; Y0: number; Y1: number; aqua?: number; pontos?: PontoDaTurma[]; titulo?: string; zeroForte?: boolean; k?: number }) {
  const x = (s: number) => X0 + ((s + 2) / 4) * (X1 - X0);
  const y = (v: number) => Y1 - (v / 2) * (Y1 - Y0);
  const no = (s: number) => [x(Math.max(-2, Math.min(2, s))), y(Math.max(0, Math.min(2, s)))];
  return (
    <g>
      <line x1={X0} y1={Y0} x2={X0} y2={Y1} {...EIXO} />
      <line x1={X0} y1={Y1} x2={X1} y2={Y1} {...EIXO} />
      <text x={X0 - 14} y={Y0 - 14} fontSize={15 * k} fontWeight={700} fill={CINZA}>{titulo}</text>
      {[0, 1, 2].map((v) => (
        <text key={v} x={X0 - 10} y={y(v) + 5} textAnchor="end" fontSize={14 * k} fill={CINZA}>{v}</text>
      ))}
      {[-2, -1, 0, 1, 2].map((s) => (
        <text key={s} x={x(s)} y={Y1 + 26 * k} textAnchor="middle" fontSize={(s === 0 && zeroForte ? 15 : 14) * k} fontWeight={s === 0 && zeroForte ? 700 : 400} fill={s === 0 && zeroForte ? "#1D1D1F" : CINZA}>
          {sinal(s)}
        </text>
      ))}
      <text x={X1} y={Y1 + 50 * k} textAnchor="end" fontSize={14 * k} fontWeight={700} fill={CINZA}>soma →</text>
      <polyline points={`${x(-2)},${y(0)} ${x(0)},${y(0)} ${x(2)},${y(2)}`} fill="none" stroke={CURVA} strokeWidth={5} strokeLinejoin="round" strokeLinecap="round" />
      {pontos &&
        [...pontos].sort((a, b) => Number(a.certo) - Number(b.certo)).map((pt, i) => {
          const [cx, cy] = no(pt.valor);
          return <circle key={i} cx={cx} cy={cy} r={pt.certo ? 7.5 : 6.5} fill={pt.certo ? CERTO : "#AEAEB2"} stroke="#fff" strokeWidth={2} />;
        })}
      {aqua !== undefined && (() => {
        const [cx, cy] = no(aqua);
        return (
          <>
            <circle cx={cx} cy={cy} r={8} fill={TINTA} stroke="#fff" strokeWidth={2} />
            <AquaNoPonto cx={cx} cy={cy} p={4.5 * k} />
          </>
        );
      })()}
    </g>
  );
}

/** B1 (projetor) e B2 (aluno): a rede pequena à esquerda e a ReLU à direita. */
export function GraficoRelu({ g, peso, aluno = false }: { g: Relu; peso?: number; aluno?: boolean }) {
  const aqua = peso === undefined ? undefined : somaDoArrasto(g, peso);
  // no aluno a coluna tem ~650 px: a rede e o gráfico ficam juntos, sem o vazio entre eles, e os textos 1,3× maiores
  if (aluno)
    return (
      <svg viewBox="0 30 900 400" className="h-auto w-full" role="img" aria-label="O verde e o vermelho entram no neurônio da ReLU; ao lado, o que o neurônio passa para cada soma">
        <RedeDaRelu g={g} peso={peso} ox={-18} oy={70} k={1.3} />
        <PlanoDaRelu X0={590} X1={880} Y0={90} Y1={340} aqua={aqua} k={1.3} />
      </svg>
    );
  return (
    <svg viewBox="0 0 1200 440" className="h-auto w-full" role="img" aria-label="O verde e o vermelho entram no neurônio da ReLU; ao lado, o que o neurônio passa para cada soma">
      <RedeDaRelu g={g} peso={peso} />
      <PlanoDaRelu X0={720} X1={1140} Y0={70} Y1={360} aqua={aqua} />
    </svg>
  );
}

/** O cartão do resultado (B3): onde cada aluno soltou na ReLU; o certo é onde a soma chega a 0. */
function CartaoRelu({ g, certa, pontos }: { g: Relu; certa: number; pontos: PontoDaTurma[] }) {
  const certos = pontos.filter((p) => p.certo).length;
  const somas = pontos.map((p) => ({ ...p, valor: somaDoArrasto(g, p.valor) }));
  const X0 = 56;
  const X1 = 360;
  return (
    <svg viewBox="0 0 384 380" className="h-auto w-full" role="img" aria-label="Ali o neurônio acende: o vermelho empata com o verde">
      <text x={192} y={40} textAnchor="middle" fontSize={22} fontWeight={700} fill="#1D1D1F">ali o neurônio acende</text>
      <rect x={8} y={64} width={368} height={250} rx={14} fill="#fff" />
      <PlanoDaRelu X0={X0} X1={X1} Y0={90} Y1={262} pontos={somas} titulo="passa" zeroForte />
      {certos > 0 && (
        <text x={(X0 + X1) / 2} y={244} textAnchor="middle" fontSize={14} fontWeight={700} fill="#15803D">{certos}</text>
      )}
      <text x={192} y={342} textAnchor="middle" fontSize={17} fontWeight={700} fill="#1D1D1F">
        {fmt(g.vermelho)} × {fmt(certa)} + {fmt(g.verde)} × ({fmt(g.pesoVerde)}) = 0
      </text>
      <text x={192} y={366} textAnchor="middle" fontSize={15} fill={CINZA}>o vermelho empata com o verde</text>
    </svg>
  );
}

/* ---------- Telas ---------- */

/** O gráfico da pergunta no projetor (A1 e B1): sem a Aqua, cada aluno arrasta no computador. */
export function GraficoDaPergunta({ f }: { f: Arrastar }) {
  return (
    <div className="rounded-[20px] border border-black/[.08] bg-[#F7F7FA] p-4">
      {f.grafico.tipo === "sigmoide" ? <GraficoSigmoide /> : <GraficoRelu g={f.grafico} />}
    </div>
  );
}

/** O cartão "POR QUE …?" do resultado (A3 e B3): um título, o desenho com a turma e uma frase. */
export function CartaoDoArrasto({ f, pontos }: { f: Arrastar; pontos: PontoDaTurma[] }) {
  return f.grafico.tipo === "sigmoide" ? <CartaoSigmoide pontos={pontos} /> : <CartaoRelu g={f.grafico} certa={f.certa} pontos={pontos} />;
}

/** Arredonda para o passo da barra (0,1 ou 0,05) sem sujeira de vírgula. */
const noPasso = (v: number, passo: number) => Math.round(Math.round(v / passo) * passo * 100) / 100;

/**
 * A tela do aluno (A2 e B2): o gráfico com a Aqua, a barra e o Enviar. A Aqua anda junto com a barra.
 * `riscadas`: no "Sua vez!", o que quem respondeu antes soltou e errou.
 */
export function ResponderArrastando({
  f,
  desligado,
  onResponder,
  riscadas = [],
  dica,
}: {
  f: Arrastar;
  desligado: boolean;
  onResponder: (r: Resposta) => void;
  riscadas?: { valor: number; apelido: string }[];
  dica?: string;
}) {
  const [valor, setValor] = useState(f.inicio);
  const ehPeso = f.grafico.tipo === "relu";
  return (
    <div className="flex flex-col gap-5">
      <div className="rounded-[20px] border border-black/[.08] bg-[#F4F4F6] p-4">
        {f.grafico.tipo === "sigmoide" ? <GraficoSigmoide aqua={valor} aluno /> : <GraficoRelu g={f.grafico} peso={valor} aluno />}
      </div>
      {riscadas.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {riscadas.map((x) => (
            <li key={x.apelido} className="rounded-xl bg-[#F2F2F5] px-4 py-2 text-lg font-bold">
              <span className="text-text-subtle line-through">{ehPeso ? fmtPeso(x.valor) : fmt(x.valor)}</span>
              <span className="ml-3 text-[#B84040]">✗ {x.apelido}</span>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <label className="flex flex-1 flex-col gap-3 rounded-[22px] border border-[#E5E5EA] bg-white px-6 py-5 sm:px-10">
          <span className="flex items-center justify-between text-lg font-bold">
            {f.rotulo}
            <span className="text-xl tabular-nums">{ehPeso ? fmtPeso(valor) : fmt(valor)}</span>
          </span>
          <input
            type="range"
            min={f.min}
            max={f.max}
            step={f.passo}
            value={valor}
            disabled={desligado}
            onChange={(e) => setValor(noPasso(Number(e.target.value), f.passo))}
            className="w-full accent-[#0E7C86]"
          />
          <span className="flex justify-between text-sm text-text-muted">
            <span>{sinal(f.min)}</span>
            <span>+{sinal(f.max)}</span>
          </span>
        </label>
        <button
          type="button"
          disabled={desligado}
          onClick={() => onResponder({ tipo: "numero", valor })}
          className="h-16 rounded-full bg-text px-12 text-lg font-bold text-white hover:opacity-90 disabled:opacity-30 sm:w-[250px]"
        >
          Enviar →
        </button>
      </div>
      {dica && <p className="text-sm text-text-muted">{dica}</p>}
    </div>
  );
}
