import { Component, OnDestroy, OnInit, signal } from "@angular/core";
import { getVersion } from "@tauri-apps/api/app";
import { invoke } from "@tauri-apps/api/core";
import { listen, UnlistenFn } from "@tauri-apps/api/event";
import { openUrl } from "@tauri-apps/plugin-opener";

/** Enlace de donación (Ko-fi), el mismo de Listo. */
const DONATE_URL = "https://ko-fi.com/rickcb";

@Component({
  selector: "app-home",
  templateUrl: "./home.component.html",
})
export class HomeComponent implements OnInit, OnDestroy {
  /** Mismo atajo que HOTKEY en lib.rs. */
  readonly hotkey = "Ctrl+Shift+B";
  readonly year = new Date().getFullYear();
  inGame = signal(false);
  version = signal("");
  private unlisten?: UnlistenFn;

  async ngOnInit() {
    this.inGame.set(await invoke<boolean>("in_game"));
    this.unlisten = await listen<boolean>("in_game", (e) => this.inGame.set(e.payload));
    getVersion().then((v) => this.version.set(v));
  }

  ngOnDestroy() {
    this.unlisten?.();
  }

  donate() {
    openUrl(DONATE_URL);
  }
}
