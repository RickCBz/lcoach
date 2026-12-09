import { Component, OnDestroy, OnInit, signal } from "@angular/core";
import { listen, UnlistenFn } from "@tauri-apps/api/event";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { Advice, advise, Catalog, LiveGame } from "./coach/coach";
import type { Builds } from "./coach/items";
import { Config, getConfig } from "./config";
import { loadBuilds, loadCatalog } from "./ddragon";
import { TEXTS } from "./i18n";

/** Lo que muestra el panel de ejemplo al moverlo. */
const SAMPLE = [
  { id: "3110", threat: "attackSpeed", champ: "Jinx", kda: "8/1/2" },
  { id: "3143", threat: "crit", champ: "Jinx", kda: "8/1/2" },
  { id: "3075", threat: "healing", champ: "Aatrox", kda: "5/2/1" },
] as const;

@Component({
  selector: "app-overlay",
  templateUrl: "./overlay.component.html",
})
export class OverlayComponent implements OnInit, OnDestroy {
  /** Ventana «mover»: el mismo panel con un ejemplo, para arrastrarlo adonde se quiera. */
  readonly moving = getCurrentWindow().label === "mover";
  /** Solo se repinta cuando cambia el consejo, no en cada lectura de la partida. */
  advice = signal<Advice | null>(null, { equal: (a, b) => JSON.stringify(a) === JSON.stringify(b) });
  noData = signal(false);
  opacity = signal(1);
  t = TEXTS["es"];
  private lang = "";
  private cat?: Catalog;
  private builds?: Builds;
  private last: LiveGame | null = null;
  private unlisten: UnlistenFn[] = [];

  async ngOnInit() {
    const [cfg, builds] = await Promise.all([getConfig(), loadBuilds()]);
    this.builds = builds;
    await this.apply(cfg);
    this.unlisten.push(await listen<Config>("config", (e) => this.apply(e.payload)));
    if (!this.moving)
      this.unlisten.push(
        await listen<LiveGame | null>("game", (e) => {
          this.last = e.payload;
          this.refresh();
        }),
      );
  }

  ngOnDestroy() {
    this.unlisten.forEach((u) => u());
  }

  drag() {
    if (this.moving) getCurrentWindow().startDragging();
  }

  private async apply(cfg: Config) {
    this.opacity.set(cfg.opacity);
    if (cfg.lang === this.lang && this.cat) return;
    this.lang = cfg.lang;
    this.t = TEXTS[cfg.lang] ?? TEXTS["es"];
    try {
      this.cat = await loadCatalog(this.t.ddragon);
      this.noData.set(false);
    } catch {
      this.noData.set(true);
    }
    this.refresh();
  }

  private refresh() {
    const cat = this.cat;
    if (!cat) return this.advice.set(null);
    if (this.moving) {
      const ref = (id: string) => ({ id, name: cat.items[id]?.name ?? id, icon: `https://ddragon.leagueoflegends.com/cdn/${cat.version}/img/item/${id}.png` });
      return this.advice.set({
        title: "counter",
        start: [],
        tips: SAMPLE.map((s) => ({ ...ref(s.id), reason: { threat: s.threat, champ: s.champ, kda: s.kda } })),
        gold: null,
      });
    }
    this.advice.set(this.last ? advise(this.last, cat, this.builds) : null);
  }
}
