import { Component, OnDestroy, OnInit, signal } from "@angular/core";
import { listen, UnlistenFn } from "@tauri-apps/api/event";
import { Advice, advise, Catalog, LiveGame } from "./coach/coach";
import { loadCatalog } from "./ddragon";

@Component({
  selector: "app-overlay",
  templateUrl: "./overlay.component.html",
})
export class OverlayComponent implements OnInit, OnDestroy {
  /** Solo se repinta cuando cambia el consejo, no en cada lectura de la partida. */
  advice = signal<Advice | null>(null, { equal: (a, b) => JSON.stringify(a) === JSON.stringify(b) });
  noData = signal(false);
  private cat?: Catalog;
  private unlisten?: UnlistenFn;

  async ngOnInit() {
    try {
      this.cat = await loadCatalog();
    } catch {
      this.noData.set(true);
      return;
    }
    this.unlisten = await listen<LiveGame | null>("game", (e) => {
      this.advice.set(e.payload && this.cat ? advise(e.payload, this.cat) : null);
    });
  }

  ngOnDestroy() {
    this.unlisten?.();
  }
}
