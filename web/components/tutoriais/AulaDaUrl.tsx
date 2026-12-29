"use client";

import { useSearchParams } from "next/navigation";
import Aula from "@/components/tutoriais/Aula";
import type { Tutorial } from "@/lib/tutoriais";

/** Lê o passo da URL (?passo=3) no navegador e abre a aula nele. Fica atrás de um Suspense. */
export default function AulaDaUrl({ tutorial }: { tutorial: Tutorial }) {
  const bruto = Number(useSearchParams().get("passo"));
  return <Aula key={tutorial.slug} tutorial={tutorial} passoInicial={Number.isInteger(bruto) ? bruto : 1} />;
}
