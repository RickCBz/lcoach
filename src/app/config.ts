import { invoke } from "@tauri-apps/api/core";

/** Igual que Config en lib.rs. */
export interface Config {
  lang: string;
  opacity: number;
  panel: [number, number] | null;
  /** Campeones por línea (top, jungle, middle, bottom, utility, any), el primero es el principal. */
  pool: Record<string, number[]>;
  /** Escribe la recomendación de la selección para que Listo la pueda seguir. */
  share_listo: boolean;
}

export const getConfig = () => invoke<Config>("get_config");
export const saveConfig = (cfg: Config) => invoke("set_config", { cfg });
