import { Component } from "@angular/core";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { HomeComponent } from "./home.component";
import { OverlayComponent } from "./overlay.component";

/** Las dos ventanas cargan la misma app; la etiqueta de la ventana decide qué se ve. */
@Component({
  selector: "app-root",
  imports: [HomeComponent, OverlayComponent],
  template: `@if (overlay) {
      <app-overlay />
    } @else {
      <app-home />
    }`,
})
export class AppComponent {
  readonly overlay = ["overlay", "mover"].includes(getCurrentWindow().label);

  constructor() {
    document.documentElement.classList.toggle("overlay", this.overlay);
  }
}
