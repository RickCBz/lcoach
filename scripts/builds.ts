// Funciones puras del script de estadísticas: de una partida de Match-V5 a lo que compró cada jugador.
import type { BuildOption, Builds, DdItem, RoleBuild } from "../src/app/coach/items.ts";
import { isCompleted, isTier2Boots } from "../src/app/coach/items.ts";

export interface Picks {
  champ: string;
  role: string;
  win: boolean;
  start: number[];
  first: number | null;
  boots: number | null;
  items: number[];
}

/** El inicio son las compras hasta el segundo 90. */
const START_MS = 90_000;

export function picksFromMatch(match: any, timeline: any, items: Record<string, DdItem>): Picks[] {
  const bought = new Map<number, { id: number; t: number }[]>();
  for (const frame of timeline.info.frames)
    for (const e of frame.events ?? []) {
      const list = bought.get(e.participantId) ?? [];
      bought.set(e.participantId, list);
      if (e.type === "ITEM_PURCHASED") list.push({ id: e.itemId, t: e.timestamp });
      // Deshacer una compra quita la última de ese ítem.
      else if (e.type === "ITEM_UNDO" && e.beforeId) {
        const i = list.map((b) => b.id).lastIndexOf(e.beforeId);
        if (i >= 0) list.splice(i, 1);
      }
    }
  return match.info.participants.map((p: any) => {
    const list = bought.get(p.participantId) ?? [];
    const done = list.filter((b) => isCompleted(String(b.id), items[String(b.id)])).map((b) => b.id);
    return {
      champ: p.championName,
      role: p.teamPosition || "",
      win: !!p.win,
      start: list
        .filter((b) => b.t <= START_MS && !items[String(b.id)]?.tags.includes("Trinket"))
        .map((b) => b.id)
        .sort((a, b) => a - b),
      first: done[0] ?? null,
      boots: list.find((b) => isTier2Boots(items[String(b.id)]))?.id ?? null,
      items: [...new Set(done)],
    };
  });
}

function top(picks: Picks[], key: (p: Picks) => number[][], n: number): BuildOption[] {
  const count = new Map<string, BuildOption>();
  for (const p of picks)
    for (const items of key(p)) {
      const k = items.join(",");
      const o = count.get(k) ?? { items, games: 0, wins: 0 };
      o.games++;
      if (p.win) o.wins++;
      count.set(k, o);
    }
  return [...count.values()].sort((a, b) => b.games - a.games).slice(0, n);
}

function role(picks: Picks[], n: number): RoleBuild {
  return {
    games: picks.length,
    start: top(picks, (p) => (p.start.length ? [p.start] : []), n),
    first: top(picks, (p) => (p.first ? [[p.first]] : []), n),
    boots: top(picks, (p) => (p.boots ? [[p.boots]] : []), n),
    items: top(picks, (p) => p.items.map((i) => [i]), 30),
  };
}

export function aggregate(picks: Picks[], patch: string, minGames = 20, n = 3): Builds {
  const champs: Builds["champs"] = {};
  const groups = new Map<string, Picks[]>();
  for (const p of picks)
    for (const k of [`${p.champ}|ALL`, ...(p.role ? [`${p.champ}|${p.role}`] : [])]) groups.set(k, [...(groups.get(k) ?? []), p]);
  for (const [k, list] of groups) {
    if (list.length < minGames) continue;
    const [champ, r] = k.split("|");
    (champs[champ] ??= {})[r] = role(list, n);
  }
  return { patch, champs };
}
