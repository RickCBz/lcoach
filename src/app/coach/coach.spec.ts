import { describe, expect, it } from "vitest";
import { advise, Catalog, LiveGame, LivePlayer } from "./coach";
import { CONQUEROR, RULES } from "./rules";
import champs from "./fixtures/champion.json";
import items from "./fixtures/item.json";
import belveth22 from "./fixtures/belveth-min22.json";

const cat = { version: "16.24.1", items: items.data, champs: champs.data } as unknown as Catalog;

interface Spec {
  champ: string;
  items?: number[];
  k?: number;
  d?: number;
  a?: number;
  keystone?: number;
}

/** Arma una respuesta de allgamedata con lo justo. Yo soy el primero del equipo ORDER. */
function game(me: Spec, allies: Spec[], enemies: Spec[], gold = 0): LiveGame {
  const player = (s: Spec, team: string, i: number): LivePlayer => ({
    riotId: `${team}${i}#T`,
    championName: s.champ,
    rawChampionName: `game_character_displayname_${s.champ}`,
    team,
    items: (s.items ?? []).map((itemID) => ({ itemID })),
    scores: { kills: s.k ?? 0, deaths: s.d ?? 0, assists: s.a ?? 0 },
    runes: s.keystone ? { keystone: { id: s.keystone } } : undefined,
  });
  return {
    activePlayer: { riotId: "ORDER0#T", currentGold: gold },
    allPlayers: [
      player(me, "ORDER", 0),
      ...allies.map((s, i) => player(s, "ORDER", i + 1)),
      ...enemies.map((s, i) => player(s, "CHAOS", i)),
    ],
    gameData: { mapNumber: 11 },
  };
}

const tipIds = (g: LiveGame) => advise(g, cat)?.tips.map((t) => t.id) ?? [];
const allies: Spec[] = [{ champ: "LeeSin" }, { champ: "Ahri" }, { champ: "Ezreal" }, { champ: "Thresh" }];
/** Enemigos parejos, sin nada especial. */
const quiet: Spec[] = [
  { champ: "Garen", items: [3047], k: 1, d: 2, a: 1 },
  { champ: "Viktor", items: [6655], k: 2, d: 2, a: 1 },
  { champ: "Vi", items: [3071], k: 1, d: 2, a: 2 },
  { champ: "Leona", items: [3068], k: 0, d: 3, a: 3 },
];

describe("advise", () => {
  it("tanque contra un ADC de velocidad de ataque fedeado: Corazón de Hielo, Randuin o Punteras", () => {
    const jinx = { champ: "Jinx", items: [3031, 3006, 3094, 3046], k: 8, d: 1, a: 2 };
    const ids = tipIds(game({ champ: "Malphite", items: [1001, 3068] }, allies, [jinx, ...quiet]));
    expect(ids.some((id) => ["3110", "3143", "3047"].includes(id))).toBe(true);
    const heart = advise(game({ champ: "Malphite", items: [1001, 3068] }, allies, [jinx, ...quiet]), cat)!.tips.find((t) => t.id === "3110");
    // El motivo es lo que hace especial al ítem, no su armadura.
    expect(heart?.reason).toBe("Jinx (8/1/2) pega con velocidad de ataque");
  });

  it("partida real: yo 10/4 con Bel'Veth y nadie me supera, no pide Ángel Guardián", () => {
    expect(tipIds(belveth22 as unknown as LiveGame)).not.toContain("3026");
  });

  it("enemigos muy por detrás de mí: ningún ítem defensivo", () => {
    const behind = quiet.map((s) => ({ ...s, k: 0, d: 6 }));
    const me = { champ: "Darius", items: [3071, 3053, 6333, 3047], k: 12, d: 1, a: 4 };
    const ids = tipIds(game(me, allies, [{ champ: "Zed", items: [3142], k: 1, d: 5, a: 0 }, ...behind]));
    expect(ids.filter((id) => ["3026", "3156", "3053", "3814", "3157", "3102"].includes(id))).toEqual([]);
  });

  it("campeón sin maná: nunca ítems con maná (Bel'Veth contra Varus de velocidad de ataque)", () => {
    const varus = { champ: "Varus", items: [3153, 3124, 3006], k: 7, d: 2, a: 3 };
    const tips = advise(game({ champ: "Belveth", items: [6672] }, allies, [varus, ...quiet]), cat)!.tips;
    expect(tips.length).toBeGreaterThan(0);
    for (const t of tips) expect(cat.items[t.id].stats["FlatMPPoolMod"] ?? 0, t.name).toBe(0);
    // Un tanque con maná sí lo puede usar.
    expect(tipIds(game({ champ: "Malphite", items: [1001, 3068] }, allies, [varus, ...quiet]))).toContain("3110");
  });

  it("asesino físico fedeado contra mí: protección física, no contra daño mágico", () => {
    const zed = { champ: "Zed", items: [3142, 6692, 3814], k: 9, d: 1, a: 1 };
    const ids = tipIds(game({ champ: "Jinx", items: [3031] }, allies, [zed, ...quiet]));
    expect(ids).toContain("3026");
    expect(ids).not.toContain("3156");
    expect(ids).not.toContain("3102");
  });

  it("mago en mid contra un carry fedeado y frágil: Rabadon", () => {
    const jinx = { champ: "Jinx", items: [3031, 3006, 3094], k: 8, d: 1, a: 2 };
    const ids = tipIds(game({ champ: "Lux", items: [6655] }, allies, [jinx, ...quiet]));
    expect(ids).toContain("3089");
  });

  it("enemigos que se curan: anticuración de mi clase", () => {
    const healers: Spec[] = [
      { champ: "Aatrox", items: [6610], k: 5, d: 1, a: 1, keystone: CONQUEROR },
      { champ: "Vladimir", items: [3152], k: 3, d: 1, a: 2 },
      { champ: "Warwick", items: [3153], k: 2, d: 2, a: 3, keystone: CONQUEROR },
      { champ: "Soraka", items: [], k: 0, d: 2, a: 6 },
      { champ: "Jinx", items: [3031], k: 2, d: 2, a: 2 },
    ];
    expect(tipIds(game({ champ: "Darius", items: [3071] }, allies, healers))).toContain("6609");
    expect(tipIds(game({ champ: "Lux", items: [6655] }, allies, healers))).toContain("3165");
    expect(tipIds(game({ champ: "Jinx", items: [3031] }, allies, healers))).toContain("3033");
  });

  it("enemigos que acumulan armadura y yo ADC: Lord Dominik", () => {
    const tanks: Spec[] = [
      { champ: "Malphite", items: [3075, 3110, 3143], k: 3, d: 2, a: 5 },
      { champ: "Rammus", items: [3075, 3068], k: 2, d: 2, a: 6 },
      { champ: "Ornn", items: [3068, 3143], k: 1, d: 2, a: 4 },
      { champ: "Leona", items: [3110], k: 0, d: 3, a: 7 },
      { champ: "Ahri", items: [6655], k: 3, d: 3, a: 3 },
    ];
    expect(tipIds(game({ champ: "Jinx", items: [3031, 3006] }, allies, tanks))).toContain("3036");
  });

  it("nunca sugiere lo que ya tengo, unas segundas botas ni ítems de otro mapa", () => {
    const jinx = { champ: "Jinx", items: [3031, 3006, 3094], k: 8, d: 1, a: 2 };
    const mine = [3047, 3110, 3068];
    const g = game({ champ: "Malphite", items: mine }, allies, [jinx, ...quiet]);
    for (const id of tipIds(g)) {
      const it = cat.items[id];
      expect(mine.map(String)).not.toContain(id);
      expect(it.tags).not.toContain("Boots");
      expect(it.maps["11"]).toBe(true);
    }
  });

  it("con oro suficiente para un componente lo dice", () => {
    const jinx = { champ: "Jinx", items: [3031, 3006, 3094, 3046], k: 8, d: 1, a: 2 };
    const a = advise(game({ champ: "Malphite", items: [3047, 3068] }, allies, [jinx, ...quiet], 1100), cat)!;
    expect(a.gold).toMatch(/^Con tu oro \(1100\): .+ → /);
  });

  it("sin jugador activo o fuera de la Grieta no aconseja", () => {
    const g = game({ champ: "Lux" }, allies, quiet);
    expect(advise({ ...g, activePlayer: undefined }, cat)).toBeNull();
    expect(advise({ ...g, gameData: { mapNumber: 12 } }, cat)).toBeNull();
  });

  it("todos los ítems de las reglas existen en el parche y se pueden comprar en la Grieta", () => {
    for (const id of Object.keys(RULES)) {
      const it = cat.items[id];
      expect(it, `ítem ${id}`).toBeDefined();
      expect(it.maps["11"] && it.gold.purchasable, `ítem ${id} (${it.name})`).toBe(true);
    }
  });
});
