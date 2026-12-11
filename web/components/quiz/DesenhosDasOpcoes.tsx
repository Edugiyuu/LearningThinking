"use client";

import { AquaAnimada } from "@/components/aqua-animada";
import { fmt, fmtPeso } from "@/lib/quiz/numeros";
import type { DesenhoDaOpcao, FimDaRede } from "@/lib/quiz/perguntas";

// Quiz ao vivo, perguntas visuais (ADR-0040, decisão 39): as alternativas que são desenhos e o
// fim da rede com a Saída escondida. Medidas iguais às do Figma: R1/R2 (as 4 redes), E1 (o erro
// sem termômetro) e S2 (o fim da rede). Os cartões têm 590 × 225 e escalam com a tela.

const VERDE = "#3FAE79";
const VERMELHO = "#E5736F";
const TEAL = "#0E7C86";
const FONTE = "var(--font-inter)";

/** A espessura da linha pelo tamanho do peso, como no desenho da rede (mais grossa = peso maior). */
const espessura = (w: number) => 1.5 + Math.abs(w) * 2.5;

function Letra({ letra, x = 40, y = 40 }: { letra: string; x?: number; y?: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={22} fill="#E6F8FA" />
      <text x={x} y={y + 8} fontSize={22} fontWeight={700} fill={TEAL} textAnchor="middle">
        {letra}
      </text>
    </g>
  );
}

/** Um neurônio do meio com o que ele passou; o apagado pela ReLU (0,00) fica cinza. */
function Neuronio({ x, y, valor, r = 31, fonte = 18 }: { x: number; y: number; valor: number; r?: number; fonte?: number }) {
  const apagado = valor === 0;
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={apagado ? "#F2F2F4" : "#FFFFFF"} stroke={apagado ? "#AEAEB2" : "#1D1D1F"} strokeWidth={2} />
      <text x={x} y={y + fonte / 3} fontSize={fonte} fontWeight={700} fill={apagado ? "#8E8E93" : "#1D1D1F"} textAnchor="middle">
        {fmt(valor)}
      </text>
    </g>
  );
}

/** As duas linhas até a Saída, com o peso numa etiqueta no meio de cada uma. */
function Linhas({ rede, de, para }: { rede: FimDaRede; de: { x: number; y: number }[]; para: { x: number; y: number } }) {
  return (
    <g>
      {rede.pesos.map((w, i) => (
        <line key={i} x1={de[i].x} y1={de[i].y} x2={para.x} y2={para.y} stroke={w >= 0 ? VERDE : VERMELHO} strokeWidth={espessura(w)} strokeLinecap="round" />
      ))}
      {rede.pesos.map((w, i) => {
        const mx = (de[i].x + para.x) / 2;
        const my = (de[i].y + para.y) / 2;
        return (
          <g key={i}>
            <rect x={mx - 34} y={my - 13} width={68} height={26} rx={13} fill="#FFFFFF" stroke={w >= 0 ? VERDE : VERMELHO} strokeWidth={1.5} />
            <text x={mx} y={my + 6} fontSize={16} fontWeight={700} fill="#1D1D1F" textAnchor="middle">
              {fmtPeso(w)}
            </text>
          </g>
        );
      })}
    </g>
  );
}

function SaidaEscondida({ x, y, r = 38, fonte = 28 }: { x: number; y: number; r?: number; fonte?: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill="#E6F8FA" stroke={TEAL} strokeWidth={2.5} strokeDasharray="6 5" />
      <text x={x} y={y + fonte / 2.8} fontSize={fonte} fontWeight={700} fill={TEAL} textAnchor="middle">
        ?
      </text>
    </g>
  );
}

/** R1/R2: uma rede pequena (os dois neurônios do meio → a Saída escondida). */
function CartaoDaRede({ rede, letra }: { rede: FimDaRede; letra: string }) {
  const de = [
    { x: 177, y: 69.8 },
    { x: 177, y: 157.5 },
  ];
  const s = { x: 448.4, y: 112.5 };
  return (
    <svg viewBox="0 0 590 225" className="block h-auto w-full" fontFamily={FONTE} role="img" aria-label={`Rede ${letra}: ${fmt(rede.valores[0])} vezes ${fmtPeso(rede.pesos[0])}, mais ${fmt(rede.valores[1])} vezes ${fmtPeso(rede.pesos[1])}`}>
      <Letra letra={letra} />
      <Linhas rede={rede} de={de} para={s} />
      {rede.valores.map((v, i) => (
        <Neuronio key={i} x={de[i].x} y={de[i].y} valor={v} />
      ))}
      <SaidaEscondida x={s.x} y={s.y} />
      <text x={s.x} y={s.y + 60} fontSize={14} fontWeight={700} fill="#6E6E73" textAnchor="middle">
        Saída
      </text>
    </svg>
  );
}

/** E1: o certo (com a cor) e o que a rede deu, sem termômetro. */
function CartaoDoErro({ objetivo, saida, letra }: { objetivo: 0 | 1; saida: number; letra: string }) {
  return (
    <svg viewBox="0 0 590 225" className="block h-auto w-full" fontFamily={FONTE} role="img" aria-label={`${letra}: o certo é ${objetivo}, a rede deu ${fmt(saida)}`}>
      <Letra letra={letra} />
      <text x={90} y={86} fontSize={17} fill="#6E6E73">
        o certo
      </text>
      <rect x={90} y={104} width={52} height={52} rx={12} fill={objetivo === 1 ? "#E8853A" : "#378ADD"} />
      <text x={156} y={141} fontSize={28} fontWeight={700} fill="#1D1D1F">
        {objetivo === 1 ? "laranja (1)" : "azul (0)"}
      </text>
      <line x1={340} y1={60} x2={340} y2={170} stroke="#E5E5EA" strokeWidth={2} />
      <text x={378} y={86} fontSize={17} fill="#6E6E73">
        a rede deu
      </text>
      <text x={378} y={150} fontSize={56} fontWeight={700} fill="#1D1D1F">
        {fmt(saida)}
      </text>
    </svg>
  );
}

/** S2: o quadradinho da cor ao lado de "É azul!" e "É laranja!". */
export function QuadradoDaCor({ texto }: { texto: string }) {
  const cor = texto === "É azul!" ? "#378ADD" : texto === "É laranja!" ? "#E8853A" : null;
  if (!cor) return null;
  return <span aria-hidden className="mr-4 block size-10 shrink-0 rounded-lg" style={{ background: cor }} />;
}

/** O desenho de uma alternativa (o cartão em volta, a borda e o estado ficam com quem chama). */
export function OpcaoDesenhada({ desenho, letra }: { desenho: DesenhoDaOpcao; letra: string }) {
  if (desenho.tipo === "fim-da-rede") return <CartaoDaRede rede={desenho.rede} letra={letra} />;
  return <CartaoDoErro objetivo={desenho.objetivo} saida={desenho.saida} letra={letra} />;
}

/**
 * S2: o fim da rede com a Saída escondida, e a Aqua esperando com "?" no balão. O aluno faz as duas
 * multiplicações e olha o sinal da soma.
 */
export function FimDaRedeEscondido({ rede, projetado = false }: { rede: FimDaRede; projetado?: boolean }) {
  const de = [
    { x: 96, y: 130 },
    { x: 96, y: 300 },
  ];
  const s = { x: 330, y: 215 };
  return (
    <div className="flex items-center justify-center gap-2">
      <svg viewBox="0 0 430 400" className={`block h-auto ${projetado ? "w-[72%]" : "w-[66%]"}`} fontFamily={FONTE} role="img" aria-label="O fim da rede, com a Saída escondida">
        <g transform="translate(0,-15)">
          <Linhas rede={rede} de={de} para={s} />
          {rede.valores.map((v, i) => (
            <g key={i}>
              <Neuronio x={de[i].x} y={de[i].y} valor={v} r={36} fonte={22} />
              <text x={de[i].x} y={de[i].y + 60} fontSize={15} fill="#86868B" textAnchor="middle">
                neurônio {i + 1}
              </text>
            </g>
          ))}
          <SaidaEscondida x={s.x} y={s.y} r={46} fonte={34} />
          <text x={s.x} y={s.y + 69} fontSize={16} fontWeight={700} fill="#1D1D1F" textAnchor="middle">
            Saída
          </text>
          <text x={s.x} y={s.y + 89} fontSize={15} fill="#86868B" textAnchor="middle">
            sigmoide
          </text>
          <path d={`M${s.x + 54} ${s.y} L${s.x + 90} ${s.y}`} stroke="#AEAEB2" strokeWidth={2} />
          <path d={`M${s.x + 90} ${s.y - 6} L${s.x + 100} ${s.y} L${s.x + 90} ${s.y + 6} Z`} fill="#AEAEB2" />
        </g>
      </svg>
      <div className="flex flex-col items-center gap-3">
        <span className={`rounded-2xl border border-black/10 bg-white font-bold ${projetado ? "px-6 py-2 text-3xl" : "px-4 py-1 text-xl"}`}>?</span>
        <AquaAnimada momento="esperando" unidade={projetado ? 5 : 3} rotulo="A Aqua esperando a resposta" />
      </div>
    </div>
  );
}
