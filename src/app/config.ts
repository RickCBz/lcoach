import { invoke } from "@tauri-apps/api/core";

/** Igual que Config en lib.rs. */
export interface Config {
  lang: string;
  opacity: number;
  panel: [number, number] | null;
}

export const getConfig = () => invoke<Config>("get_config");
export const saveConfig = (cfg: Config) => invoke("set_config", { cfg });
