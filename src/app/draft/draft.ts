// Recomendación en la selección de campeones: qué elegir de tu pool y qué banear.
// Solo usa lo que el cliente muestra: picks fijados, bans y lo que marcan tus aliados.
import { Catalog, DDRAGON, DdChamp } from "../coach/coach";
import type { Builds, Matchups } from "../coach/items";
import { COUNTERS, type Text } from "./counters";
import { SYNERGIES } from "./synergies";

export type { Text } from "./counters";

/** Lo que manda el cliente en /lol-champ-select/v1/session (solo lo que se usa). */
export interface Seat {
  cellId: number;
  assignedPosition?: string;
  championId: number;
  championPickIntent?: number;
}
export interface Action {
  actorCellId: number;
  type: string;
  championId: number;
  completed: boolean;
}
export interface Session {
  localPlayerCellId: number;
  myTeam: Seat[];
  theirTeam: Seat[];
  actions: Action[][];
}
/** Lo que emite Rust en `select`: la sesión y los campeones que tengo (null si no se pudo saber). */
export interface SelectData {
  session: Session;
  pickable: number[] | null;
}

export type Why =
  | { kind: "counter"; enemy: string; text: Text }
  | { kind: "stats"; enemy: string; winrate: number; games: number }
  | { kind: "synergy"; ally: string; text: Text }
  | { kind: "balance"; need: "ap" | "ad" }
  | { kind: "threat"; mine: string; text: Text | null }
  | { kind: "popular" }
  | { kind: "main" };
export interface Suggestion {
  id: number;
  name: string;
  icon: string;
  why: Why | null;
}
export interface Draft {
  mode: "ban" | "pick";
  role: string;
  options: Suggestion[];
}

/**
 * Qué pesa más al elegir (Opciones): equilibrado, hacer counter, sinergia con tu equipo,
 * o tu principal salvo que el rival lo contrarreste.
 */
export type Priority = "balanced" | "counter" | "synergy" | "comfort";
/** Multiplicadores: ganarle al rival, que el rival te gane, sinergia y equilibrio de daño. */
const WEIGHTS: Record<Priority, { beats: number; beaten: number; team: number }> = {
  balanced: { beats: 1, beaten: 1, team: 1 },
  counter: { beats: 2, beaten: 2, team: 0.25 },
  synergy: { beats: 0.5, beaten: 0.5, team: 3 },
  comfort: { beats: 0, beaten: 1, team: 0.5 },
};

/** Rol del cliente → rol de Match-V5 (el de builds.json y matchups.json). */
const ROLES: Record<string, string> = { top: "TOP", jungle: "JUNGLE", middle: "MIDDLE", bottom: "BOTTOM", utility: "UTILITY" };
/** Peso de un rival sin datos de dónde juega. */
const UNKNOWN = 0.2;
/** Partidas mínimas para creerle a un enfrentamiento. */
const MIN_VS = 30;
const MAX = 3;

/** Busca sin distinguir mayúsculas: Match-V5 escribe "FiddleSticks" y Data Dragon "Fiddlesticks". */
function pick<T>(o: Record<string, T> | undefined, k: string): T | undefined {
  if (!o) return undefined;
  if (k in o) return o[k];
  const low = k.toLowerCase();
  const found = Object.keys(o).find((x) => x.toLowerCase() === low);
  return found ? o[found] : undefined;
}

/**
 * Qué parte de sus partidas juega `champ` en `role`, o null sin datos. builds.json solo guarda las líneas
 * con suficientes partidas: un campeón con pocas no tiene ninguna, y eso no dice dónde juega.
 */
function share(builds: Builds | undefined, champ: string, role: string | undefined): number | null {
  const roles = pick(builds?.champs, champ);
  const all = roles?.["ALL"]?.games;
  if (!roles || !all || !role || Object.keys(roles).every((r) => r === "ALL")) return null;
  return (roles[role]?.games ?? 0) / all;
}

/** Ventaja de `a` contra `b` según las partidas: 2·(winrate − 0.5), o null con pocas partidas. */
function vs(m: Matchups | undefined, role: string | undefined, a: string, b: string) {
  const g = role ? pick(pick(m?.[role], a), b) : undefined;
  return g && g[0] >= MIN_VS ? { value: 2 * (g[1] / g[0] - 0.5), winrate: g[1] / g[0], games: g[0] } : null;
}

/** AD o AP según los ítems que más arma en las estadísticas; null sin datos. */
function damage(builds: Builds | undefined, cat: Catalog, champ: string): "ad" | "ap" | null {
  const items = pick(builds?.champs, champ)?.["ALL"]?.items.slice(0, 10) ?? [];
  let ad = 0;
  let ap = 0;
  for (const o of items) {
    const st = cat.items[String(o.items[0])]?.stats ?? {};
    ad += st["FlatPhysicalDamageMod"] ?? 0;
    ap += st["FlatMagicDamageMod"] ?? 0;
  }
  return ad > ap ? "ad" : ap > ad ? "ap" : null;
}

export function recommend(
  data: SelectData,
  pool: Record<string, number[]>,
  cat: Catalog,
  builds?: Builds,
  matchups?: Matchups,
  priority: Priority = "balanced",
): Draft | null {
  const k = WEIGHTS[priority] ?? WEIGHTS.balanced;
  const s = data.session;
  const mine = s.actions.flat().filter((a) => a.actorCellId === s.localPlayerCellId);
  if (mine.some((a) => a.type === "pick" && a.completed)) return null;
  const mode = mine.some((a) => a.type === "ban" && !a.completed) ? "ban" : "pick";
  const role = s.myTeam.find((p) => p.cellId === s.localPlayerCellId)?.assignedPosition || "any";
  const R = ROLES[role];
  const list = (pool[role]?.length ? pool[role] : pool["any"]) ?? [];

  const byKey = new Map(Object.values(cat.champs).map((c) => [Number(c.key), c]));
  const champ = (id: number) => byKey.get(id);
  const sug = (c: DdChamp, why: Why | null): Suggestion => ({
    id: Number(c.key),
    name: c.name,
    icon: `${DDRAGON}/cdn/${cat.version}/img/champion/${c.image.full}`,
    why,
  });
  const allies = s.myTeam.filter((p) => p.cellId !== s.localPlayerCellId);
  const taken = new Set(
    [
      ...allies.flatMap((p) => [p.championId, p.championPickIntent ?? 0]),
      ...s.theirTeam.map((p) => p.championId),
      ...s.actions.flat().filter((a) => a.type === "ban" && a.completed).map((a) => a.championId),
    ].filter((id) => id > 0),
  );
  const enemies = s.theirTeam.map((p) => champ(p.championId)).filter((c): c is DdChamp => !!c);
  const weight = (e: DdChamp) => (R ? (share(builds, e.id, R) ?? UNKNOWN) : UNKNOWN);

  if (mode === "ban") {
    const top = list.map(champ).filter((c): c is DdChamp => !!c).slice(0, MAX);
    const scored = Object.values(cat.champs)
      .filter((x) => !taken.has(Number(x.key)) && !list.includes(Number(x.key)))
      .map((x) => {
        let threat = 0;
        let worst: { c: DdChamp; v: number; text: Text | null } | null = null;
        top.forEach((c, i) => {
          const text = COUNTERS[c.id]?.find((t) => t.by === x.id)?.why ?? null;
          const v = (1 - i / MAX) * ((text ? 1 : 0) + Math.max(0, vs(matchups, R, x.id, c.id)?.value ?? 0));
          threat += v;
          if (v > 0 && (!worst || v > worst.v)) worst = { c, v, text };
        });
        return { x, threat, score: threat + 0.3 * (share(builds, x.id, R) ?? 0), worst: worst as { c: DdChamp; text: Text | null } | null };
      });
    if (scored.some((o) => o.threat > 0))
      return {
        mode,
        role,
        options: scored
          .filter((o) => o.threat > 0)
          .sort((a, b) => b.score - a.score)
          .slice(0, MAX)
          .map((o) => sug(o.x, { kind: "threat", mine: o.worst!.c.name, text: o.worst!.text })),
      };
    // Nada de mi pool tiene counters conocidos: los más jugados de mi línea.
    const games = (x: DdChamp) => pick(builds?.champs, x.id)?.[R ?? "ALL"]?.games ?? 0;
    return {
      mode,
      role,
      options: scored
        .filter((o) => games(o.x) > 0)
        .sort((a, b) => games(b.x) - games(a.x))
        .slice(0, MAX)
        .map((o) => sug(o.x, { kind: "popular" })),
    };
  }

  // Tipo de daño de mi equipo: si va casi todo con uno, suma el que aporta el otro.
  const types = allies.map((p) => champ(p.championId)).flatMap((c) => (c ? [damage(builds, cat, c.id)] : [])).filter((t) => t);
  const lean = types.length >= 2 ? (["ad", "ap"] as const).find((t) => types.filter((x) => x === t).length / types.length >= 0.75) : undefined;
  const lockedAllies = allies.map((p) => champ(p.championId)).filter((c): c is DdChamp => !!c);

  const options = list
    .map((id, i) => ({ c: champ(id), i, id }))
    .filter((o): o is { c: DdChamp; i: number; id: number } => !!o.c && !taken.has(o.id) && (!data.pickable || data.pickable.includes(o.id)))
    .map(({ c, i }) => {
      const parts: { v: number; why: Why }[] = [];
      for (const e of enemies) {
        const w = weight(e);
        const wins = COUNTERS[e.id]?.find((t) => t.by === c.id);
        if (wins) parts.push({ v: k.beats * w, why: { kind: "counter", enemy: e.name, text: wins.why } });
        if (COUNTERS[c.id]?.some((x) => x.by === e.id)) parts.push({ v: -k.beaten * w, why: { kind: "main" } });
        const st = vs(matchups, R, c.id, e.id);
        if (st) parts.push({ v: (st.value > 0 ? k.beats : k.beaten) * w * st.value, why: { kind: "stats", enemy: e.name, winrate: st.winrate, games: st.games } });
      }
      for (const a of lockedAllies) {
        const syn = SYNERGIES.find((x) => (x.a === c.id && x.b === a.id) || (x.b === c.id && x.a === a.id));
        if (syn) parts.push({ v: k.team * 0.5, why: { kind: "synergy", ally: a.name, text: syn.why } });
      }
      const mineType = damage(builds, cat, c.id);
      if (lean && mineType && mineType !== lean) parts.push({ v: k.team * 0.3, why: { kind: "balance", need: mineType } });
      const score = parts.reduce((t, p) => t + p.v, 0) + 0.05 * (1 - i / 10);
      const best = parts.filter((p) => p.v > 0).sort((a, b) => b.v - a.v)[0];
      return { c, score, why: best?.why ?? (i === 0 ? ({ kind: "main" } as Why) : null) };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX)
    .map((o) => sug(o.c, o.why));
  return { mode, role, options };
}
