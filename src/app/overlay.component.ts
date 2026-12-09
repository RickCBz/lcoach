import { Component, OnDestroy, OnInit, signal } from "@angular/core";
import { listen, UnlistenFn } from "@tauri-apps/api/event";
import { Advice, advise, Catalog, LiveGame } from "./coach/coach";
import type { Builds } from "./coach/items";
import { loadBuilds, loadCatalog } from "./ddragon";
import { TEXTS } from "./i18n";

@Component({
  selector: "app-overlay",
  templateUrl: "./overlay.component.html",
})
export class OverlayComponent implements OnInit, OnDestroy {
  /** Solo se repinta cuando cambia el consejo, no en cada lectura de la partida. */
  advice = signal<Advice | null>(null, { equal: (a, b) => JSON.stringify(a) === JSON.stringify(b) });
  noData = signal(false);
  t = TEXTS["es"];
  private cat?: Catalog;
  private builds?: Builds;
  private unlisten?: UnlistenFn;

  async ngOnInit() {
    try {
      [this.cat, this.builds] = await Promise.all([loadCatalog(this.t.ddragon), loadBuilds()]);
    } catch {
      this.noData.set(true);
      return;
    }
    this.unlisten = await listen<LiveGame | null>("game", (e) => {
      this.advice.set(e.payload && this.cat ? advise(e.payload, this.cat, this.builds) : null);
    });
  }

  ngOnDestroy() {
    this.unlisten?.();
  }
}
