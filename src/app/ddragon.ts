import { Catalog } from "./coach/coach";
import type { Builds } from "./coach/items";

const DDRAGON = "https://ddragon.leagueoflegends.com";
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
