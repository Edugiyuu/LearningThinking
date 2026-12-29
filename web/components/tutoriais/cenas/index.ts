import type { Telas } from "../cena";
import { telas01 } from "./01-neuronio";
import { telas02 } from "./02-entrada";
import { telas03 } from "./03-peso";
import { telas04 } from "./04-soma-ponderada";
import { telas05 } from "./05-relu";
import { telas06 } from "./06-camada";
import { telas07 } from "./07-sigmoide";
import { telas08 } from "./08-erro";
import { telas09 } from "./09-gradiente";
import { telas10 } from "./10-taxa-de-aprendizado";
import { telas11 } from "./11-epoca";
import { telasHistoria } from "./historia";

/** As telas de cada tutorial, pelo endereço dele (lib/tutoriais.ts). */
export const TELAS: Record<string, Telas> = {
  neuronio: telas01,
  entrada: telas02,
  peso: telas03,
  "soma-ponderada": telas04,
  relu: telas05,
  camada: telas06,
  sigmoide: telas07,
  erro: telas08,
  gradiente: telas09,
  "taxa-de-aprendizado": telas10,
  epoca: telas11,
  historia: telasHistoria,
};
