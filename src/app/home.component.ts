import { Component, computed, OnDestroy, OnInit, signal } from "@angular/core";
import { getVersion } from "@tauri-apps/api/app";
import { invoke } from "@tauri-apps/api/core";
import { listen, UnlistenFn } from "@tauri-apps/api/event";
import { openUrl } from "@tauri-apps/plugin-opener";
import { Config, getConfig, saveConfig } from "./config";
import { LANGS, TEXTS } from "./i18n";

/** Enlace de donación (Ko-fi), el mismo de Listo. */
const DONATE_URL = "https://ko-fi.com/rickcb";

@Component({
  selector: "app-home",
  templateUrl: "./home.component.html",
})
export class HomeComponent implements OnInit, OnDestroy {
  /** Mismo atajo que hotkey() en lib.rs. */
  readonly hotkey = "Ctrl+Shift+B";
  readonly year = new Date().getFullYear();
  readonly langs = LANGS;
  inGame = signal(false);
  version = signal("");
  cfg = signal<Config>({ lang: "es", opacity: 1, panel: null });
  moving = signal(false);
  t = computed(() => (TEXTS[this.cfg().lang] ?? TEXTS["es"]).home);
  private unlisten?: UnlistenFn;

  async ngOnInit() {
    this.cfg.set(await getConfig());
    this.inGame.set(await invoke<boolean>("in_game"));
    this.unlisten = await listen<boolean>("in_game", (e) => this.inGame.set(e.payload));
    getVersion().then((v) => this.version.set(v));
  }

  ngOnDestroy() {
    this.unlisten?.();
    // Si se cierra la ventana con el ejemplo abierto, que no quede flotando.
    if (this.moving()) invoke("move_panel", { on: false });
  }

  donate() {
    openUrl(DONATE_URL);
  }

  /** Cambia un ajuste; `save` en false solo lo muestra (mientras se arrastra la opacidad). */
  set(patch: Partial<Config>, save = true) {
    this.cfg.update((c) => ({ ...c, ...patch }));
    if (save) saveConfig(this.cfg());
  }

  async toggleMove() {
    const on = !this.moving();
    await invoke("move_panel", { on });
    this.moving.set(on);
    // Al guardar, Rust escribió la posición nueva: se relee para no pisarla al cambiar otro ajuste.
    if (!on) this.cfg.set(await getConfig());
  }
}
