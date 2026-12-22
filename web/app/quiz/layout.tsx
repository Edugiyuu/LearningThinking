import type { Metadata } from "next";

export const metadata: Metadata = { title: "Quiz ao vivo · LearningThinking" };

/** O quiz em tamanho real: as telas são os quadros de 1440 px do Figma (ADR-0042, sem o zoom de 90% da ADR-0034). */
export default function Layout({ children }: LayoutProps<"/quiz">) {
  return <>{children}</>;
}
