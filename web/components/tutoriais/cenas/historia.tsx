import { Aqua, AquaFantasia, type FantasiaAqua } from "@/components/mascote";
import type { Telas } from "../cena";
import { C, mover } from "../desenho";

// Extra · A história (ADR-0044): opcional, fora da trilha e sem teste.

function Em({ x, y, children }: { x: number; y: number; children: React.ReactNode }) {
  return <g transform={`translate(${x}, ${y})`}>{children}</g>;
}

const MARCOS: { ano: string; x: number; em: "cima" | "baixo"; linhas: string[]; aquas: { quem: FantasiaAqua | null; x: number }[]; atual?: boolean }[] = [
  {
    ano: "1943",
    x: 60,
    em: "cima",
    linhas: ["neurônio de", "McCulloch-Pitts"],
    aquas: [
      { quem: "mcculloch", x: 16 },
      { quem: "pitts", x: 62 },
    ],
  },
  { ano: "1958", x: 160, em: "baixo", linhas: ["perceptron", "(Rosenblatt)"], aquas: [{ quem: "rosenblatt", x: 140 }] },
  { ano: "1986", x: 270, em: "cima", linhas: ["retropropagação", "(backpropagation)"], aquas: [{ quem: "anos80", x: 250 }] },
  { ano: "hoje", x: 370, em: "baixo", linhas: ["redes profundas"], aquas: [{ quem: null, x: 350 }], atual: true },
];

const NOME_FANTASIA: Record<FantasiaAqua, string> = {
  mcculloch: "Aqua de McCulloch, com laterais grisalhas e barba",
  pitts: "Aqua de Pitts, com cabelo escuro repartido de lado",
  rosenblatt: "Aqua de Rosenblatt, com topete e óculos de armação grossa",
  anos80: "Aqua dos anos 80, com cabelo volumoso e suéter",
};

function LinhaDoTempo() {
  return (
    <>
      <line x1={18} y1={190} x2={402} y2={190} stroke="#D2D2D7" strokeWidth={2} />
      {MARCOS.map((m) => {
        const cima = m.em === "cima";
        return (
          <g key={m.ano}>
            <circle cx={m.x} cy={190} r={7} fill={m.atual ? C.aqua : C.aquaT} />
            <text x={m.x} y={cima ? 167 : 217} textAnchor="middle" fontSize={13} fontWeight={700} fill={C.texto}>
              {m.ano}
            </text>
            {m.linhas.map((l, i) => (
              <text key={l} x={m.x} y={(cima ? 127 : 235) + i * 16} textAnchor="middle" fontSize={11} fill={C.mudo}>
                {l}
              </text>
            ))}
            {m.aquas.map((a) => (
              <Em key={a.x} x={a.x} y={cima ? 75 : 258}>
                {a.quem ? (
                  <AquaFantasia quem={a.quem} rotulo={NOME_FANTASIA[a.quem]} />
                ) : (
                  <g transform="translate(0 12)">
                    <Aqua unidade={4} rotulo="A Aqua de hoje" />
                  </g>
                )}
              </Em>
            ))}
          </g>
        );
      })}
    </>
  );
}

export const telasHistoria: Telas = {
  passos: [
    {
      assunto: "Extra",
      titulo: "De onde veio a ideia",
      frase:
        "Em 1943 o neurônio virou conta. Em 1958, uma máquina aprendeu os próprios pesos. Em 1986, a retropropagação ficou famosa por treinar redes com várias camadas.",
      controles: [],
      desenhar: () => mover(0, 10, <LinhaDoTempo />, 2.04),
    },
  ],
};
