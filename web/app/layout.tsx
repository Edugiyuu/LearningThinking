import type { Metadata } from "next";
import { Geist_Mono, Inter } from "next/font/google";
import "./globals.css";
import { FerramentasDoGsap } from "@/components/dev/FerramentasDoGsap";

// As telas no Figma usam Inter; Geist Mono fica para números e código.
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "LearningThinking · Veja a IA aprender",
  description:
    "Um laboratório visual para montar e rodar uma rede neural e ver cada conta acontecer, sem precisar programar.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      className={`${inter.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans">
        {children}
        {/* só no modo desenvolvedor, com ?gsap=1 (ADR-0041) */}
        {process.env.NODE_ENV === "development" && <FerramentasDoGsap />}
      </body>
    </html>
  );
}
