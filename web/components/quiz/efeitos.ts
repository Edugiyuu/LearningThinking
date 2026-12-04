// Os efeitos sonoros do quiz ao vivo (ADR-0040): só na aba do professor, que está no projetor.
// Cada efeito é um arquivo web/public/sons/<efeito>.mp3 (feitos pelo autor no ElevenLabs). Enquanto
// o arquivo não existe, o efeito fica mudo (tenta uma vez e desiste). Não tem música de fundo.

const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export type Efeito =
  | "roleta_tique"
  | "roleta_para"
  | "powerup_usou"
  | "tita_tremor"
  | "tita_batida"
  | "empurrao"
  | "holofote"
  | "chute"
  | "voando"
  | "vitoria"
  | "festa"
  | "buraco_racha"
  | "buraco_queda"
  | "escorrega"
  | "tombo"
  | "corte"
  | "tchin"
  | "akuma_desliza"
  | "akuma_golpes"
  | "akuma_simbolo"
  | "soco_cruzado"
  | "nocaute"
  | "passo"
  | "passo_corrida"
  | "pulo"
  | "buraco_desaba"
  | "final_suspense"
  | "final_corte"
  | "final_quadro"
  | "final_lento"
  | "final_brilho"
  | "final_soco"
  | "final_quebra"
  | "final_vencedor";

const VOLUME = 0.8;
/** Os passos e os pulos tocam muitas vezes seguidas: mais baixo, para não cobrir os golpes. */
const VOLUME_DE: Partial<Record<Efeito, number>> = { passo: 0.45, passo_corrida: 0.5, pulo: 0.35 };
let mudo = false;
const arquivos = new Map<Efeito, HTMLAudioElement>();
const faltando = new Set<Efeito>();

/** O botão de som do topo (Som: ligado/desligado). */
export function silenciar(m: boolean) {
  mudo = m;
}

/** Toca o efeito por cima do que já está tocando (os tiques da roleta se encostam). */
export function tocar(efeito: Efeito) {
  if (mudo || faltando.has(efeito) || typeof window === "undefined") return;
  let a = arquivos.get(efeito);
  if (!a) {
    a = new Audio(`${base}/sons/${efeito}.mp3`);
    a.preload = "auto";
    a.addEventListener("error", () => faltando.add(efeito), { once: true });
    arquivos.set(efeito, a);
  }
  const copia = a.cloneNode() as HTMLAudioElement;
  copia.volume = VOLUME_DE[efeito] ?? VOLUME;
  copia.play().catch(() => {});
}
