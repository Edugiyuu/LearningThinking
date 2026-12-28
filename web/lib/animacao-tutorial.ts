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
 * As partes de um passo: cada clique em Próximo mostra uma. Quadros seguidos com a mesma frase são
 * uma parte só e tocam juntos. Devolve o quadro em que cada parte termina.
 */
export function fimDasPartes(frases: string[]): number[] {
  return frases.flatMap((f, i) => (f === frases[i + 1] ? [] : [i]));
}
