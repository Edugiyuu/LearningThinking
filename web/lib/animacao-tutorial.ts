// As contas da animação dos tutoriais (ADR-0044). Uma cena é uma lista de quadros: cada quadro tem
// um estado (números) e o desenho sai do estado. Entre dois quadros, os números andam de um valor
// ao outro, e o desenho anda junto.

/**
 * O estado a uma fração f (0 a 1) do caminho entre a e b. Números andam; textos já são os do quadro
 * que chega. Três chaves não andam: "f" e "on" (qual peça mostrar) já são as do quadro que chega, e
 * "c" (o contador) só troca quando o movimento termina.
 */
export function misturar<T>(a: T, b: T, f: number): T {
  if (typeof a === "number" && typeof b === "number") return (a + (b - a) * f) as T;
  if (Array.isArray(a) && Array.isArray(b)) return b.map((x, i) => (i < a.length ? misturar(a[i], x, f) : x)) as T;
  if (!a || !b || typeof a !== "object" || typeof b !== "object") return b;
  const de = a as Record<string, unknown>;
  const para = b as Record<string, unknown>;
  return Object.fromEntries(
    Object.entries(para).map(([k, v]) => {
      if (!(k in de)) return [k, v];
      if (typeof v === "number" && (k === "f" || k === "on" || (k === "ag" && v < 0))) return [k, v];
      if (typeof v === "number" && k === "c") return [k, de[k]];
      return [k, misturar(de[k], v, f)];
    }),
  ) as T;
}

/**
 * Quantos segundos o quadro fica parado: 0,3 s por palavra + 0,6 s, para dar tempo de ler, ou o
 * mínimo da cena. Se a frase não mudou, o aluno já leu: vale o mínimo. Um mínimo negativo é um tempo fixo.
 */
export function tempoDeLeitura(frase: string, anterior: string | undefined, minimo: number): number {
  if (minimo < 0) return -minimo;
  if (frase === anterior) return minimo;
  return Math.max(minimo, Number((0.3 * frase.split(" ").length + 0.6).toFixed(1)));
}
