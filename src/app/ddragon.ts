import { Catalog } from "./coach/coach";

const DDRAGON = "https://ddragon.leagueoflegends.com";
const LOCALE = "es_MX";
const KEY = "ddragon";

const get = async (url: string) => {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.json();
};

/** Ítems y campeones del parche actual. Se guardan por versión para no bajarlos en cada partida ni depender de internet. */
export async function loadCatalog(): Promise<Catalog> {
  const saved = localStorage.getItem(KEY);
  const cached: Catalog | null = saved ? JSON.parse(saved) : null;
  try {
    const [version] = await get(`${DDRAGON}/api/versions.json`);
    if (cached && cached.version === version) return cached;
    const [items, champs] = await Promise.all([
      get(`${DDRAGON}/cdn/${version}/data/${LOCALE}/item.json`),
      get(`${DDRAGON}/cdn/${version}/data/${LOCALE}/champion.json`),
    ]);
    const cat: Catalog = { version, items: items.data, champs: champs.data };
    try {
      localStorage.setItem(KEY, JSON.stringify(cat));
    } catch {
      // Sin espacio: se usa igual, solo que se vuelve a bajar la próxima vez.
    }
    return cat;
  } catch (e) {
    if (cached) return cached;
    throw e;
  }
}
