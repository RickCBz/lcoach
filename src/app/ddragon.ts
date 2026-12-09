import { Catalog, DDRAGON } from "./coach/coach";
import type { Builds, Matchups } from "./coach/items";

const KEY = "ddragon";

const get = async (url: string) => {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.json();
};

/**
 * Ítems y campeones del parche actual en el idioma pedido. Se guarda uno solo (versión e idioma)
 * para no bajarlos en cada partida ni depender de internet, sin llenar el almacenamiento.
 */
export async function loadCatalog(locale: string): Promise<Catalog> {
  const saved = localStorage.getItem(KEY);
  const cached: (Catalog & { locale?: string }) | null = saved ? JSON.parse(saved) : null;
  const fits = (v: string) => cached && cached.version === v && cached.locale === locale;
  try {
    const [version] = await get(`${DDRAGON}/api/versions.json`);
    if (fits(version)) return cached!;
    const [items, champs] = await Promise.all([
      get(`${DDRAGON}/cdn/${version}/data/${locale}/item.json`),
      get(`${DDRAGON}/cdn/${version}/data/${locale}/champion.json`),
    ]);
    const cat: Catalog = { version, items: items.data, champs: champs.data };
    try {
      localStorage.setItem(KEY, JSON.stringify({ ...cat, locale }));
    } catch {
      // Sin espacio: se usa igual, solo que se vuelve a bajar la próxima vez.
    }
    return cat;
  } catch (e) {
    // Sin internet: mejor el catálogo guardado, aunque sea de otro idioma, que nada.
    if (cached) return cached;
    throw e;
  }
}

/** Builds del parche que trae la app (las genera `npm run stats`). Sin ellas, solo hay consejos situacionales. */
export async function loadBuilds(): Promise<Builds | undefined> {
  try {
    return await get("assets/builds.json");
  } catch {
    return undefined;
  }
}

/** Los últimos parches de matchups.json en uno solo: más partidas pesan más que un parche nuevo con pocas. */
export function sumPatches(file: { patches: Record<string, Matchups> }): Matchups {
  const out: Matchups = {};
  for (const m of Object.values(file.patches))
    for (const [role, champs] of Object.entries(m))
      for (const [champ, vs] of Object.entries(champs))
        for (const [enemy, [games, wins]] of Object.entries(vs)) {
          const g = (((out[role] ??= {})[champ] ??= {})[enemy] ??= [0, 0]);
          g[0] += games;
          g[1] += wins;
        }
  return out;
}

/** Enfrentamientos de los últimos parches (los genera `npm run stats`). */
export async function loadMatchups(): Promise<Matchups | undefined> {
  try {
    return sumPatches(await get("assets/matchups.json"));
  } catch {
    return undefined;
  }
}
