"use client";

// A barra do GSDevTools (plugin oficial do GSAP) para revisar as animações: tocar, pausar, arrastar o
// tempo, repetir e mudar a velocidade. Só existe no modo desenvolvedor (`next dev`) e só aparece com
// ?gsap=1 na URL. No site publicado (`next build`), NODE_ENV é "production": o layout nem monta este
// componente e o import do plugin não entra no pacote que vai para o navegador.
//
// A barra, sozinha, só pega as animações que já existem quando a página abre. Aqui quase todas nascem
// depois (a cena começa num clique, a Aqua reage a uma resposta), então a barra se liga sempre à
// última timeline que começou com pelo menos 1 segundo e fim (os laços infinitos, como o idle da
// Aqua, ficam de fora: não têm um fim para arrastar até ele).

import { useEffect } from "react";

const MINIMO = 1; // segundos: as animações de 0,35 s (um número que pula) não roubam a barra

export function FerramentasDoGsap() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "development") return;
    if (new URLSearchParams(window.location.search).get("gsap") !== "1") return;

    let saiu = false;
    let desligar = () => {};
    void Promise.all([import("gsap"), import("gsap/GSDevTools")]).then(([{ gsap }, { GSDevTools }]) => {
      if (saiu) return;
      gsap.registerPlugin(GSDevTools);

      type Animacao = ReturnType<typeof gsap.timeline>;
      let barra: { kill: () => void } | undefined;
      let ligada: Animacao | undefined;
      let quadro = 0;

      const procurar = () => {
        if (++quadro % 15) return; // duas vezes por segundo basta
        const novas = gsap.globalTimeline
          .getChildren(false, false, true)
          .filter((t) => t !== ligada && t.repeat() !== -1 && t.duration() >= MINIMO && t.isActive());
        const nova = novas.at(-1) as Animacao | undefined;
        if (!nova) return;
        barra?.kill();
        ligada = nova;
        // persist: false: senão a barra lembraria o trecho marcado da animação anterior
        barra = GSDevTools.create({ animation: nova, persist: false, id: "lt-dev" });
      };
      gsap.ticker.add(procurar);
      desligar = () => {
        gsap.ticker.remove(procurar);
        barra?.kill();
      };
    });
    return () => {
      saiu = true;
      desligar();
    };
  }, []);

  return null;
}
