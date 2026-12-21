import { fmtPeso } from "@/lib/quiz/numeros";

/*
 * A reta do peso da pergunta do treino (T1 e T2 na seção REVISÃO do Figma). É o mesmo desenho do
 * tutorial "Como a rede aprende" (PassinhoNaReta): a reta, a bolinha vazia "antes" e, no resultado, a
 * seta âmbar até a bolinha cheia "depois". Na pergunta não tem seta (Miguel, 2026-12-21): o lado para
 * onde o peso anda é o que a pergunta mede. Embaixo, a regra do tutorial com o "−" em destaque, porque
 * o "menos com menos" é onde o aluno trava (Benicio).
 */

const AMBAR = "#D97706";
const MUDO = "#6E6E73";
const corDoPeso = (p: number) => (p < 0 ? "#DC2626" : "#16A34A");

/** Uma etiqueta branca de canto redondo, centrada em x. */
function Etiqueta({ x, y, texto, cor, largura }: { x: number; y: number; texto: string; cor: string; largura: number }) {
  return (
    <g>
      <rect x={x - largura / 2} y={y - 20} width={largura} height={32} rx={16} fill="#fff" stroke={cor} strokeWidth={2} />
      <text x={x} y={y + 2} textAnchor="middle" fontSize={17} fontWeight={700} fill={cor}>
        {texto}
      </text>
    </g>
  );
}

export function RetaDoPeso({ antes, depois }: { antes: number; depois?: number }) {
  const x = (p: number) => 90 + ((p + 2) / 4) * 720;
  const Y = 190;
  const cor = corDoPeso(antes);
  return (
    <svg viewBox="0 0 900 400" className="h-auto w-full" role="img" aria-label={depois === undefined ? `O peso está em ${fmtPeso(antes)}. Para onde ele vai?` : `O peso anda de ${fmtPeso(antes)} para ${fmtPeso(depois)}.`}>
      <defs>
        <marker id="seta-do-peso" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10 z" fill={AMBAR} />
        </marker>
      </defs>
      <text x={90} y={60} fontSize={16} fontWeight={700} fill={MUDO}>
        o peso da linha
      </text>
      <line x1={x(-2)} y1={Y} x2={x(2)} y2={Y} stroke="#000" strokeOpacity={0.2} strokeWidth={2} />
      {[-2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2].map((t) => (
        <g key={t}>
          <line x1={x(t)} y1={Y - 8} x2={x(t)} y2={Y + 8} stroke="#000" strokeOpacity={t === 0 ? 0.45 : 0.2} strokeWidth={t === 0 ? 2 : 1} />
          {Number.isInteger(t) && (
            <text x={x(t)} y={Y + 34} textAnchor="middle" fontSize={15} fill={MUDO}>
              {t === 0 ? "0" : fmtPeso(t).replace(",00", "")}
            </text>
          )}
        </g>
      ))}
      {depois !== undefined && <line x1={x(antes)} y1={Y - 30} x2={x(depois)} y2={Y - 30} stroke={AMBAR} strokeWidth={4} markerEnd="url(#seta-do-peso)" />}
      <circle cx={x(antes)} cy={Y} r={11} fill="#fff" stroke={cor} strokeWidth={3} />
      {depois !== undefined && <circle cx={x(depois)} cy={Y} r={12} fill={corDoPeso(depois)} />}
      {depois === undefined ? (
        <>
          <Etiqueta x={x(antes)} y={Y + 74} texto={`antes ${fmtPeso(antes)}`} cor={cor} largura={150} />
          <text x={x(antes)} y={Y - 34} textAnchor="middle" fontSize={44} fontWeight={800} fill={AMBAR}>
            ?
          </text>
        </>
      ) : (
        <>
          <Etiqueta x={x(antes)} y={Y + 74} texto={`antes ${fmtPeso(antes)}`} cor={MUDO} largura={150} />
          <Etiqueta x={x(depois)} y={Y - 64} texto={`depois ${fmtPeso(depois)}`} cor={corDoPeso(depois)} largura={160} />
        </>
      )}
      {/* a regra do tutorial: o "−" grande e âmbar, porque o peso anda contra a culpa */}
      <text x={392} y={345} textAnchor="end" fontSize={22} fontWeight={700} fill="#1D1D1F">
        peso novo =
      </text>
      <text x={400} y={345} fontSize={22} fontWeight={700} fill={cor}>
        peso
      </text>
      <text x={470} y={349} textAnchor="middle" fontSize={34} fontWeight={800} fill={AMBAR}>
        −
      </text>
      <text x={488} y={345} fontSize={22} fontWeight={700} fill="#1D1D1F">
        taxa × culpa
      </text>
    </svg>
  );
}

/**
 * O resultado (T2): a reta com zoom no trecho do peso, para a seta e o "depois" aparecerem no cartão
 * estreito da conta certa (o Benicio quase não via a seta). A regra fica no passo 1 da conta.
 */
export function RetaDoPesoResultado({ antes, depois }: { antes: number; depois: number }) {
  const lo = Math.floor(Math.min(antes, depois) * 2) / 2 - 0.5;
  const hi = Math.ceil(Math.max(antes, depois) * 2) / 2 + 0.5;
  const x = (p: number) => 30 + ((p - lo) / (hi - lo)) * 360;
  const Y = 110;
  const marcas = Array.from({ length: Math.round((hi - lo) * 2) + 1 }, (_, i) => lo + i / 2);
  const dir = depois > antes ? 1 : -1;
  return (
    <svg viewBox="0 0 420 190" className="h-auto w-full" role="img" aria-label={`O peso anda de ${fmtPeso(antes)} para ${fmtPeso(depois)}.`}>
      <line x1={30} y1={Y} x2={390} y2={Y} stroke="#000" strokeOpacity={0.2} strokeWidth={2} />
      {marcas.map((t) => (
        <g key={t}>
          <line x1={x(t)} y1={Y - 7} x2={x(t)} y2={Y + 7} stroke="#000" strokeOpacity={t === 0 ? 0.45 : 0.2} strokeWidth={t === 0 ? 2 : 1} />
          <text x={x(t)} y={Y + 28} textAnchor="middle" fontSize={14} fill={MUDO}>
            {t === 0 ? "0" : fmtPeso(t)}
          </text>
        </g>
      ))}
      <line x1={x(antes)} y1={Y - 26} x2={x(depois) - dir * 10} y2={Y - 26} stroke={AMBAR} strokeWidth={4} />
      <path d={`M${x(depois) - dir * 12},${Y - 34} L${x(depois) + dir * 2},${Y - 26} L${x(depois) - dir * 12},${Y - 18} Z`} fill={AMBAR} />
      <circle cx={x(antes)} cy={Y} r={9} fill="#fff" stroke={corDoPeso(antes)} strokeWidth={3} />
      <circle cx={x(depois)} cy={Y} r={10} fill={corDoPeso(depois)} />
      <Etiqueta x={x(antes)} y={Y + 58} texto={`antes ${fmtPeso(antes)}`} cor={MUDO} largura={140} />
      <Etiqueta x={x(depois)} y={Y - 58} texto={`depois ${fmtPeso(depois)}`} cor={corDoPeso(depois)} largura={150} />
    </svg>
  );
}
