import { describe, expect, it } from "vitest";
import type { Catalog } from "../coach/coach";
import type { Builds, Matchups, RoleBuild } from "../coach/items";
import champs from "../coach/fixtures/champion.json";
import items from "../coach/fixtures/item.json";
import { recommend, type Priority, type Session } from "./draft";

const cat = { version: "16.24.1", items: items.data, champs: champs.data } as unknown as Catalog;
const key = (id: string) => Number((champs.data as Record<string, { key: string }>)[id].key);
const ME = 2;

interface Setup {
  role?: string;
  allies?: string[];
  intents?: string[];
  enemies?: string[];
  bans?: string[];
  banning?: boolean;
  picked?: boolean;
}
function session({ role = "middle", allies = [], intents = [], enemies = [], bans = [], banning = false, picked = false }: Setup): Session {
  const ally = (cellId: number, i: number) => ({ cellId, assignedPosition: "", championId: allies[i] ? key(allies[i]) : 0, championPickIntent: intents[i] ? key(intents[i]) : 0 });
  return {
    localPlayerCellId: ME,
    myTeam: [ally(0, 0), ally(1, 1), { cellId: ME, assignedPosition: role, championId: 0 }, ally(3, 2), ally(4, 3)],
    theirTeam: [5, 6, 7, 8, 9].map((cellId, i) => ({ cellId, championId: enemies[i] ? key(enemies[i]) : 0 })),
    actions: [
      [...bans.map((id) => ({ actorCellId: 7, type: "ban", championId: key(id), completed: true })), { actorCellId: ME, type: "ban", championId: 0, completed: !banning }],
      [{ actorCellId: ME, type: "pick", championId: 0, completed: picked }],
    ],
  };
}
const pool = (mid: string[], extra: Record<string, string[]> = {}) => ({
  middle: mid.map(key),
  ...Object.fromEntries(Object.entries(extra).map(([r, l]) => [r, l.map(key)])),
});
const run = (s: Setup, p: Record<string, number[]>, builds?: Builds, m?: Matchups, pickable: number[] | null = null) => recommend({ session: session(s), pickable }, p, cat, builds, m);
const names = (s: Setup, p: Record<string, number[]>, builds?: Builds, m?: Matchups, pickable: number[] | null = null) =>
  run(s, p, builds, m, pickable)!.options.map((o) => o.name);

const rb = (games: number, ids: number[] = []): RoleBuild => ({ games, start: [], first: [], boots: [], items: ids.map((i) => ({ items: [i], games, wins: 0 })) });
const AD = [3071, 3031, 6692];
const AP = [6655, 3089, 3157];

describe("recommend: pick", () => {
  it("rival de mid Veigar y pool [Ahri, Katarina]: Katarina con el motivo de la tabla", () => {
    const d = run({ enemies: ["Veigar"] }, pool(["Ahri", "Katarina"]))!;
    expect(d.mode).toBe("pick");
    expect(d.options[0].name).toBe("Katarina");
    expect(d.options[0].why).toMatchObject({ kind: "counter", enemy: "Veigar" });
    expect((d.options[0].why as { text: { es: string } }).text.es).toContain("jaula");
  });

  it("sin rivales: el principal de la línea", () => {
    const d = run({}, pool(["Ahri", "Katarina"]))!;
    expect(d.options[0].name).toBe("Ahri");
    expect(d.options[0].why).toEqual({ kind: "main" });
  });

  it("no recomienda lo baneado, lo que eligió o marcó un aliado, ni lo que no tengo", () => {
    expect(names({ enemies: ["Veigar"], bans: ["Katarina"] }, pool(["Ahri", "Katarina"]))).not.toContain("Katarina");
    expect(names({ enemies: ["Veigar"], allies: ["Katarina"] }, pool(["Ahri", "Katarina"]))).not.toContain("Katarina");
    expect(names({ enemies: ["Veigar"], intents: ["Katarina"] }, pool(["Ahri", "Katarina"]))).not.toContain("Katarina");
    expect(names({ enemies: ["Veigar"] }, pool(["Ahri", "Katarina"]), undefined, undefined, [key("Ahri")])).toEqual(["Ahri"]);
  });

  it("un rival que casi solo juega jungla no cuenta como rival de mid", () => {
    const builds: Builds = { patch: "16.24", champs: { LeeSin: { ALL: rb(100), JUNGLE: rb(97) } } };
    expect(names({ enemies: ["LeeSin"] }, pool(["Ahri", "Poppy"]), builds)[0]).toBe("Ahri");
    // Sin datos, el rival pesa poco pero cuenta: Poppy le corta la segunda Q.
    expect(names({ enemies: ["LeeSin"] }, pool(["Ahri", "Poppy"]))[0]).toBe("Poppy");
  });

  it("un rival con pocas partidas, sin líneas en las estadísticas, cuenta como posible rival", () => {
    const builds: Builds = { patch: "16.24", champs: { Veigar: { ALL: rb(24) } } };
    expect(names({ enemies: ["Veigar"] }, pool(["Ahri", "Katarina"]), builds)[0]).toBe("Katarina");
  });

  it("si el rival contrarresta a mi principal, lo pasa detrás", () => {
    expect(names({ enemies: ["Katarina"] }, pool(["Veigar", "Zed"]))).toEqual(["Zed", "Veigar"]);
  });

  it("estadística de enfrentamiento con 30 partidas o más", () => {
    const m: Matchups = { MIDDLE: { Ahri: { Veigar: [40, 26] } } };
    const d = run({ enemies: ["Veigar"] }, pool(["Zed", "Ahri"]), undefined, m)!;
    expect(d.options[0].name).toBe("Ahri");
    expect(d.options[0].why).toEqual({ kind: "stats", enemy: "Veigar", winrate: 0.65, games: 40 });
    // Con menos partidas no cuenta.
    expect(names({ enemies: ["Veigar"] }, pool(["Zed", "Ahri"]), undefined, { MIDDLE: { Ahri: { Veigar: [20, 20] } } })[0]).toBe("Zed");
  });

  it("sinergia con un aliado fijado", () => {
    const d = run({ allies: ["Malphite"] }, pool(["Ahri", "Yasuo"]))!;
    expect(d.options[0].name).toBe("Yasuo");
    expect(d.options[0].why).toMatchObject({ kind: "synergy", ally: "Malphite" });
  });

  it("equipo casi todo físico: el de daño mágico", () => {
    const builds: Builds = {
      patch: "16.24",
      champs: { Darius: { ALL: rb(50, AD) }, Jinx: { ALL: rb(50, AD) }, LeeSin: { ALL: rb(50, AD) }, Zed: { ALL: rb(50, AD) }, Ahri: { ALL: rb(50, AP) } },
    };
    const d = run({ allies: ["Darius", "Jinx", "LeeSin"] }, pool(["Zed", "Ahri"]), builds)!;
    expect(d.options[0].name).toBe("Ahri");
    expect(d.options[0].why).toEqual({ kind: "balance", need: "ap" });
  });

  it("sin línea asignada usa Todos", () => {
    expect(names({ role: "" }, { any: [key("Lux")] })).toEqual(["Lux"]);
  });

  it("ya fijé mi campeón: no recomienda nada", () => {
    expect(run({ picked: true }, pool(["Ahri"]))).toBeNull();
  });

  it("pool vacío: sin opciones y sin fallar", () => {
    expect(run({}, {})!.options).toEqual([]);
  });

  it("un rival que el catálogo no conoce no rompe nada", () => {
    const s = session({});
    s.theirTeam[0].championId = 99999;
    expect(recommend({ session: s, pickable: null }, pool(["Ahri"]), cat)!.options[0].name).toBe("Ahri");
  });
});

describe("recommend: ban", () => {
  it("me toca banear: los que contrarrestan a mi principal, con el motivo", () => {
    const d = run({ banning: true }, pool(["Katarina"]))!;
    expect(d.mode).toBe("ban");
    expect(d.options.map((o) => o.name).sort()).toEqual(["Galio", "Lissandra", "Malzahar"]);
    expect(d.options[0].why).toMatchObject({ kind: "threat", mine: "Katarina" });
  });

  it("nunca banea a un campeón de mi pool", () => {
    expect(names({ banning: true }, pool(["Katarina", "Lissandra"]))).not.toContain("Lissandra");
  });

  it("sin counters conocidos: los más jugados de mi línea", () => {
    const builds: Builds = { patch: "16.24", champs: { Ahri: { ALL: rb(90), MIDDLE: rb(80) }, Syndra: { ALL: rb(70), MIDDLE: rb(60) }, Zed: { ALL: rb(50), MIDDLE: rb(40) }, Lux: { ALL: rb(90), UTILITY: rb(80) } } };
    const d = run({ banning: true }, pool(["Locke"]), builds)!;
    expect(d.options.map((o) => o.name)).toEqual(["Ahri", "Syndra", "Zed"]);
    expect(d.options[0].why).toEqual({ kind: "popular" });
  });
});

describe("recommend: prioridad", () => {
  // Veigar juega siempre mid: pesa 1 como rival de línea.
  const builds: Builds = { patch: "16.24", champs: { Veigar: { ALL: rb(50), MIDDLE: rb(50) } } };
  const first = (s: Setup, p: Record<string, number[]>, priority: Priority) =>
    recommend({ session: session(s), pickable: null }, p, cat, builds, undefined, priority)!.options[0];

  it("counter contra sinergia: Katarina contrarresta a Veigar, Yasuo combina con Malphite", () => {
    const s = { enemies: ["Veigar"], allies: ["Malphite"] };
    const p = pool(["Yasuo", "Katarina"]);
    expect(first(s, p, "balanced").name).toBe("Katarina");
    expect(first(s, p, "counter").name).toBe("Katarina");
    expect(first(s, p, "synergy")).toMatchObject({ name: "Yasuo", why: { kind: "synergy", ally: "Malphite" } });
  });

  it("counter gana aunque haya sinergia pareja", () => {
    // Sin estadísticas de Veigar pesa 0.2: en equilibrado manda la sinergia, en counter no.
    const s = { enemies: ["Veigar"], allies: ["Malphite"] };
    const p = pool(["Yasuo", "Katarina"]);
    const noStats = (priority: Priority) => recommend({ session: session(s), pickable: null }, p, cat, undefined, undefined, priority)!.options[0].name;
    expect(noStats("balanced")).toBe("Yasuo");
    expect(noStats("counter")).toBe("Katarina");
  });

  it("tu principal: no busca counters, pero lo cambia si el rival lo contrarresta", () => {
    expect(first({ enemies: ["Veigar"] }, pool(["Ahri", "Katarina"]), "comfort")).toMatchObject({ name: "Ahri", why: { kind: "main" } });
    // Galio contrarresta a Ahri.
    expect(first({ enemies: ["Galio"] }, pool(["Ahri", "Zed"]), "comfort").name).toBe("Zed");
  });

  it("los bans no dependen de la prioridad", () => {
    const names = (priority: Priority) =>
      recommend({ session: session({ banning: true }), pickable: null }, pool(["Katarina"]), cat, undefined, undefined, priority)!.options.map((o) => o.name);
    expect(names("synergy")).toEqual(names("balanced"));
  });
});
