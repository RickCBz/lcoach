import { CONQUEROR, Effect, GROUPS, HEALERS, LETHAL_TEMPO, RULES } from "./rules";

// --- Datos de entrada: Data Dragon y la API del juego (solo los campos que se usan) ---

export interface DdItem {
  name: string;
  image: { full: string };
  gold: { total: number; purchasable: boolean };
  tags: string[];
  maps: Record<string, boolean>;
  stats: Record<string, number>;
  from?: string[];
  into?: string[];
  requiredChampion?: string;
  requiredAlly?: string;
}
export interface DdChamp {
  id: string;
  name: string;
  /** Recurso del campeón, traducido ("Maná", "Energía", "Ninguno"…; vacío en algunos como Bel'Veth). */
  partype: string;
  tags: string[];
  info: { attack: number; defense: number; magic: number };
}
export interface Catalog {
  version: string;
  items: Record<string, DdItem>;
  champs: Record<string, DdChamp>;
}

export interface LivePlayer {
  riotId?: string;
  summonerName?: string;
  championName: string;
  rawChampionName?: string;
  team: string;
  items: { itemID: number }[];
  scores: { kills: number; deaths: number; assists: number };
  runes?: { keystone?: { id: number } };
}
export interface LiveGame {
  activePlayer?: { riotId?: string; summonerName?: string; currentGold: number };
  allPlayers: LivePlayer[];
  gameData?: { mapNumber: number };
}

export interface Tip {
  id: string;
  name: string;
  icon: string;
  reason: string;
}
export interface Advice {
  tips: Tip[];
  /** Qué hacer con el oro de ahora para el primer consejo. */
  gold: string;
}

// --- Motor ---

const THREATS = [
  "physical",
  "magic",
  "attackSpeed",
  "crit",
  "healing",
  "armor",
  "mr",
  "health",
  "physicalBurst",
  "magicBurst",
  "squishy",
] as const;
type Threat = (typeof THREATS)[number];
type Profile = Record<Threat, number>;
type Style = "ad" | "ap" | "tank" | "bruiser";

const DDRAGON = "https://ddragon.leagueoflegends.com";
/** Puntaje mínimo para mostrar un ítem; por debajo, la partida no pide nada especial. */
const MIN_SCORE = 0.25;
const MAX_TIPS = 3;

const EFFECT_THREAT: Record<Exclude<Effect, "antiBurst">, Threat> = {
  antiAttackSpeed: "attackSpeed",
  antiCrit: "crit",
  antiHeal: "healing",
  armorPen: "armor",
  magicPen: "mr",
  maxHealth: "health",
  burst: "squishy",
};
/** Peso de cada efecto: el burst pesa más porque matar rápido al carry fedeado decide peleas. */
const EFFECT_VALUE: Partial<Record<Effect, number>> = { burst: 1.5 };

const REASON: Record<Threat, (who: string) => string> = {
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
};

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const zero = (): Profile => Object.fromEntries(THREATS.map((t) => [t, 0])) as Profile;

const ids = (p: LivePlayer) => p.items.map((i) => String(i.itemID));

function sumStats(itemIds: string[], cat: Catalog) {
  const s: Record<string, number> = {};
  for (const id of itemIds) {
    for (const [k, v] of Object.entries(cat.items[id]?.stats ?? {})) s[k] = (s[k] ?? 0) + v;
  }
  return (k: string) => s[k] ?? 0;
}

function countTag(itemIds: string[], cat: Catalog, tag: string) {
  return itemIds.filter((id) => cat.items[id]?.tags.includes(tag)).length;
}

/** El juego da el nombre interno en rawChampionName ("game_character_displayname_MissFortune"). */
function champIndex(cat: Catalog) {
  const byKey = new Map<string, DdChamp>();
  for (const c of Object.values(cat.champs)) {
    byKey.set(c.id.toLowerCase(), c);
    byKey.set(c.name.toLowerCase(), c);
  }
  return (p: LivePlayer) =>
    byKey.get((p.rawChampionName ?? "").replace("game_character_displayname_", "").toLowerCase()) ??
    byKey.get(p.championName.toLowerCase());
}

/** Poder visible en el marcador: oro en ítems y K/D/A. */
function power(p: LivePlayer, cat: Catalog) {
  const gold = ids(p).reduce((sum, id) => sum + (cat.items[id]?.gold.total ?? 0), 0);
  const { kills, deaths, assists } = p.scores;
  return Math.max(500, gold + 300 * kills + 150 * assists - 150 * deaths);
}

function profile(p: LivePlayer, champ: DdChamp | undefined, cat: Catalog): Profile {
  const items = ids(p);
  const s = sumStats(items, cat);
  const info = champ?.info ?? { attack: 5, defense: 5, magic: 5 };
  const tags = champ?.tags ?? [];
  const tank = tags.includes("Tank") ? 0.3 : 0;
  const keystone = p.runes?.keystone?.id;
  // Con pocos ítems manda el campeón; luego mandan los ítems.
  const ad = s("FlatPhysicalDamageMod") + info.attack * 15;
  const ap = s("FlatMagicDamageMod") + info.magic * 15;
  const physical = ad + ap > 0 ? ad / (ad + ap) : 0.5;
  const burst = clamp(
    (tags.includes("Assassin") ? 0.7 : 0) +
      countTag(items, cat, "ArmorPenetration") * 0.2 +
      countTag(items, cat, "MagicPenetration") * 0.2,
  );
  return {
    physical,
    magic: 1 - physical,
    attackSpeed: clamp(s("PercentAttackSpeedMod") / 0.8 + (keystone === LETHAL_TEMPO ? 0.5 : 0) + (tags.includes("Marksman") ? 0.3 : 0)),
    crit: clamp(s("FlatCritChanceMod") / 0.5),
    healing: clamp(
      s("PercentLifeStealMod") / 0.15 +
        countTag(items, cat, "SpellVamp") * 0.3 +
        (keystone === CONQUEROR ? 0.4 : 0) +
        (HEALERS.has(champ?.id.toLowerCase() ?? "") ? 0.6 : 0),
    ),
    armor: clamp(s("FlatArmorMod") / 150 + tank),
    mr: clamp(s("FlatSpellBlockMod") / 120 + tank),
    health: clamp(s("FlatHPPoolMod") / 1500 + tank),
    physicalBurst: burst * physical,
    magicBurst: burst * (1 - physical),
    squishy: clamp(
      1 - (s("FlatArmorMod") + s("FlatSpellBlockMod")) / 120 - tank * 2 - (tags.includes("Fighter") ? 0.3 : 0),
    ),
  };
}

function myStyle(me: LivePlayer, champ: DdChamp | undefined, cat: Catalog): Style {
  const tags = champ?.tags ?? [];
  const info = champ?.info ?? { attack: 5, defense: 5, magic: 5 };
  const base: Style =
    tags[0] === "Tank" || (tags[0] === "Support" && tags.includes("Tank"))
      ? "tank"
      : tags[0] === "Fighter"
        ? "bruiser"
        : tags[0] === "Mage" || info.magic > info.attack
          ? "ap"
          : "ad";
  if (base === "tank") return base;
  // Los ítems ya comprados dicen si va AP o AD (Kai'Sa AP, Ezreal, etc.).
  const s = sumStats(ids(me), cat);
  const ad = s("FlatPhysicalDamageMod");
  const ap = s("FlatMagicDamageMod");
  if (ap > 2 * ad && ap > 0) return "ap";
  if (ad > 2 * ap && base === "ap") return "ad";
  return base;
}

/** Qué tanto encaja un ítem con mi forma de jugar (0 = nada). */
function fit(item: DdItem, style: Style, usesMana: boolean) {
  const st = (k: string) => item.stats[k] ?? 0;
  const has = (...t: string[]) => t.some((x) => item.tags.includes(x));
  if (!usesMana && (st("FlatMPPoolMod") > 0 || has("Mana", "ManaRegen"))) return 0;
  if (has("Boots")) return 1;
  const ad = st("FlatPhysicalDamageMod") > 0 || has("Damage", "CriticalStrike", "AttackSpeed");
  const ap = st("FlatMagicDamageMod") > 0 || has("SpellDamage");
  const def = st("FlatArmorMod") > 0 || st("FlatSpellBlockMod") > 0 || st("FlatHPPoolMod") > 0 || has("Armor", "SpellBlock", "Health");
  const pureDef = def && !ad && !ap;
  switch (style) {
    case "ad":
      return ad && !ap ? 1 : pureDef ? 0.2 : 0;
    case "ap":
      return ap ? 1 : pureDef ? 0.2 : 0;
    case "tank":
      return pureDef ? 1 : def ? 0.4 : 0;
    case "bruiser":
      return ad && !ap ? (def ? 1 : 0.8) : pureDef ? 0.6 : 0;
  }
}

/** Contra qué amenazas sirve un ítem y cuánto: `stats` sale de la armadura y la RM, `special` de RULES. */
function counters(id: string, item: DdItem, covered: Set<Effect>) {
  const armor = item.stats["FlatArmorMod"] ?? 0;
  const mr = item.stats["FlatSpellBlockMod"] ?? 0;
  const stats: Partial<Profile> = { physical: armor / 60, magic: mr / 50 };
  const special: Partial<Profile> = {};
  const add = (t: Threat, n: number) => (special[t] = (special[t] ?? 0) + n);
  for (const e of RULES[id] ?? []) {
    if (covered.has(e)) continue; // ya tengo un ítem que hace eso
    if (e !== "antiBurst") add(EFFECT_THREAT[e], EFFECT_VALUE[e] ?? 1);
    // Contra burst: la RM protege del mágico, la armadura del físico; sin ninguna (Sterak, Filo de la Noche), de los dos.
    else {
      if (mr > 0 || !armor) add("magicBurst", 1);
      if (armor > 0 || !mr) add("physicalBurst", 1);
    }
  }
  return { stats, special };
}

const isBoots = (item: DdItem | undefined) => !!item?.tags.includes("Boots");

function candidates(cat: Catalog, owned: Set<string>) {
  const hasBoots = [...owned].some((id) => isBoots(cat.items[id]) && id !== "1001");
  const blocked = new Set(GROUPS.filter((g) => g.some((id) => owned.has(String(id)))).flat().map(String));
  return Object.entries(cat.items).filter(([id, it]) => {
    if (owned.has(id) || blocked.has(id) || Number(id) >= 10000 || !it.maps["11"] || !it.gold.purchasable) return false;
    if (it.requiredChampion || it.requiredAlly || it.tags.includes("Consumable") || it.tags.includes("Trinket")) return false;
    // Botas: solo las de nivel 2 (se hacen de las botas básicas) y si aún no tengo unas.
    if (isBoots(it)) return !hasBoots && !!it.from?.includes("1001");
    return !it.into?.length && it.gold.total >= 2000;
  });
}

function goldLine(id: string, cat: Catalog, owned: Set<string>, gold: number) {
  const item = cat.items[id];
  const parts = (item.from ?? []).filter((c) => !owned.has(c)).map((c) => ({ id: c, it: cat.items[c] }));
  const have = (item.from ?? []).filter((c) => owned.has(c)).reduce((sum, c) => sum + (cat.items[c]?.gold.total ?? 0), 0);
  const need = item.gold.total - have;
  const g = Math.floor(gold);
  if (g >= need) return `Ya te alcanza para ${item.name} (${g} de oro)`;
  const next = parts.filter((p) => p.it && p.it.gold.total <= g).sort((a, b) => b.it.gold.total - a.it.gold.total)[0];
  return next ? `Con tu oro (${g}): ${next.it.name} → ${item.name}` : `Tienes ${g} de ${need} de oro para ${item.name}`;
}

export function advise(game: LiveGame, cat: Catalog): Advice | null {
  const ap = game.activePlayer;
  if (!ap || (game.gameData && game.gameData.mapNumber !== 11)) return null;
  const me = game.allPlayers.find(
    (p) => (ap.riotId && p.riotId === ap.riotId) || (ap.summonerName && p.summonerName === ap.summonerName),
  );
  if (!me) return null;
  const champOf = champIndex(cat);
  const enemies = game.allPlayers.filter((p) => p.team !== me.team);
  if (!enemies.length) return null;

  // Amenaza del equipo enemigo: cada perfil pesa según qué tan fuerte va ese jugador comparado conmigo.
  // Si todos van parejos conmigo suma 1; si van detrás, las amenazas bajan y no se sugiere nada.
  const powers = enemies.map((p) => power(p, cat));
  const mine = power(me, cat);
  const profiles = enemies.map((p, i) => {
    const pr = profile(p, champOf(p), cat);
    // Solo cuenta como «frágil para matar» el que va fedeado.
    pr.squishy *= clamp(powers[i] / mine - 1);
    // Un combo solo es peligro si va por delante de mí: pleno desde un 25 % más de poder.
    const ahead = clamp((powers[i] / mine - 1) * 4);
    pr.physicalBurst *= ahead;
    pr.magicBurst *= ahead;
    return pr;
  });
  const weights = powers.map((pw) => pw / (5 * mine));
  const team = zero();
  profiles.forEach((pr, i) => THREATS.forEach((t) => (team[t] += weights[i] * pr[t])));

  const owned = new Set(ids(me));
  const covered = new Set([...owned].flatMap((id) => RULES[id] ?? []));
  // Cortacuras: no hace falta si en mi equipo ya hay uno armándose por cada curador enemigo.
  const healers = profiles.filter((pr) => pr.healing >= 0.5).length;
  const cutsHealing = (id: string) => !!RULES[id]?.includes("antiHeal");
  const arming = game.allPlayers.filter((p) => p.team === me.team && p !== me && ids(p).some(cutsHealing)).length;
  if (arming && healers <= arming) covered.add("antiHeal");
  const myChamp = champOf(me);
  const style = myStyle(me, myChamp, cat);
  const usesMana = /^man[aá]$/i.test(myChamp?.partype ?? "Maná");

  const scored = candidates(cat, owned)
    .map(([id, item]) => {
      const { stats, special } = counters(id, item, covered);
      const part = (v: Partial<Profile>, t: Threat) => (v[t] ?? 0) * team[t];
      const top = (v: Partial<Profile>) => THREATS.reduce((a, t) => (part(v, t) > part(v, a) ? t : a));
      const score = THREATS.reduce((sum, t) => sum + part(stats, t) + part(special, t), 0) * fit(item, style, usesMana);
      // El motivo es el efecto especial del ítem si pesa algo (Corazón de Hielo: velocidad de ataque, no armadura).
      const s = top(special);
      const best = part(special, s) >= 0.1 ? s : top(stats);
      return { id, item, score, best };
    })
    .filter((x) => x.score >= MIN_SCORE)
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_TIPS);

  const tips = scored.map(({ id, item, best }) => {
    const i = profiles.reduce((top, pr, j) => (weights[j] * pr[best] > weights[top] * profiles[top][best] ? j : top), 0);
    const e = enemies[i];
    const who = `${champOf(e)?.name ?? e.championName} (${e.scores.kills}/${e.scores.deaths}/${e.scores.assists})`;
    return {
      id,
      name: item.name,
      icon: `${DDRAGON}/cdn/${cat.version}/img/item/${item.image.full}`,
      reason: REASON[best](who),
    };
  });
  return { tips, gold: tips.length ? goldLine(tips[0].id, cat, owned, ap.currentGold) : "" };
}
