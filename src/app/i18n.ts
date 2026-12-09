import type { Gold, Threat } from "./coach/coach";

/** Textos de la app. El español define las claves: los otros idiomas no compilan si les falta alguna. */
const es = {
  ddragon: "es_MX",
  titles: { start: "Inicio", first: "Tu primer ítem", counter: "Considera" },
  reason: {
    physical: (w) => `${w} pega con daño físico`,
    magic: (w) => `${w} pega con daño mágico`,
    attackSpeed: (w) => `${w} pega con velocidad de ataque`,
    crit: (w) => `${w} pega con críticos`,
    healing: (w) => `${w} se cura mucho`,
    armor: (w) => `${w} acumula armadura`,
    mr: (w) => `${w} acumula resistencia mágica`,
    health: (w) => `${w} tiene mucha vida`,
    physicalBurst: (w) => `${w} te puede matar de un combo`,
    magicBurst: (w) => `${w} te puede matar de un combo`,
    squishy: (w) => `${w} es frágil: lo matas más rápido`,
  } as Record<Threat, (who: string) => string>,
  gold: (g: Gold) =>
    g.kind === "ready"
      ? `Ya te alcanza para ${g.item} (${g.gold} de oro)`
      : g.kind === "next"
        ? `Con tu oro (${g.gold}): ${g.part} → ${g.item}`
        : `Tienes ${g.gold} de ${g.need} de oro para ${g.item}`,
  share: (n: number) => `${Math.round(n * 100)} %`,
  noData: "L Coach no pudo bajar los datos de ítems. Revisa tu internet.",
};

export type Texts = typeof es;

const en: Texts = {
  ddragon: "en_US",
  titles: { start: "Start", first: "Your first item", counter: "Consider" },
  reason: {
    physical: (w) => `${w} deals physical damage`,
    magic: (w) => `${w} deals magic damage`,
    attackSpeed: (w) => `${w} hits with attack speed`,
    crit: (w) => `${w} hits with crits`,
    healing: (w) => `${w} heals a lot`,
    armor: (w) => `${w} stacks armor`,
    mr: (w) => `${w} stacks magic resist`,
    health: (w) => `${w} has a lot of health`,
    physicalBurst: (w) => `${w} can kill you in one combo`,
    magicBurst: (w) => `${w} can kill you in one combo`,
    squishy: (w) => `${w} is squishy: you kill them faster`,
  },
  gold: (g: Gold) =>
    g.kind === "ready"
      ? `You can afford ${g.item} (${g.gold} gold)`
      : g.kind === "next"
        ? `With your gold (${g.gold}): ${g.part} → ${g.item}`
        : `You have ${g.gold} of ${g.need} gold for ${g.item}`,
  share: (n: number) => `${Math.round(n * 100)}%`,
  noData: "L Coach couldn't download the item data. Check your internet.",
};

const pt: Texts = {
  ddragon: "pt_BR",
  titles: { start: "Início", first: "Seu primeiro item", counter: "Considere" },
  reason: {
    physical: (w) => `${w} causa dano físico`,
    magic: (w) => `${w} causa dano mágico`,
    attackSpeed: (w) => `${w} bate com velocidade de ataque`,
    crit: (w) => `${w} bate com críticos`,
    healing: (w) => `${w} se cura muito`,
    armor: (w) => `${w} acumula armadura`,
    mr: (w) => `${w} acumula resistência mágica`,
    health: (w) => `${w} tem muita vida`,
    physicalBurst: (w) => `${w} pode te matar num combo`,
    magicBurst: (w) => `${w} pode te matar num combo`,
    squishy: (w) => `${w} é frágil: você o mata mais rápido`,
  },
  gold: (g: Gold) =>
    g.kind === "ready"
      ? `Já dá para ${g.item} (${g.gold} de ouro)`
      : g.kind === "next"
        ? `Com seu ouro (${g.gold}): ${g.part} → ${g.item}`
        : `Você tem ${g.gold} de ${g.need} de ouro para ${g.item}`,
  share: (n: number) => `${Math.round(n * 100)}%`,
  noData: "O L Coach não conseguiu baixar os dados dos itens. Verifique sua internet.",
};

export const TEXTS: Record<string, Texts> = { es, en, pt };

export const LANGS = [
  { id: "es", name: "Español" },
  { id: "en", name: "English" },
  { id: "pt", name: "Português" },
];
