mod live;

use std::sync::atomic::{AtomicBool, Ordering};
use tauri::{
    image::Image,
    menu::{Menu, MenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Emitter, Manager, RunEvent, State, WebviewUrl, WebviewWindowBuilder,
};
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut, ShortcutState};

const GRAY: [u8; 3] = [120, 120, 128];
const GOLD: [u8; 3] = [255, 200, 87];
/// Panel sobre el juego, en píxeles lógicos, y su separación del borde derecho.
const PANEL: (f64, f64) = (300.0, 240.0);
const MARGIN: f64 = 16.0;
/// Ventana «Abrir».
const HOME: (f64, f64) = (420.0, 440.0);

#[derive(Default)]
struct Shared {
    in_game: AtomicBool,
    /// El jugador ocultó el panel con el atajo; se respeta en la siguiente partida.
    hidden: AtomicBool,
}

/// Muestra u oculta el panel. Es el mismo texto que `hotkey` en home.component.ts.
fn hotkey() -> Shortcut {
    Shortcut::new(Some(Modifiers::CONTROL | Modifiers::SHIFT), Code::KeyB)
}

#[tauri::command]
fn in_game(state: State<Shared>) -> bool {
    state.in_game.load(Ordering::Relaxed)
}

pub fn set_in_game(app: &AppHandle, on: bool) {
    app.state::<Shared>().in_game.store(on, Ordering::Relaxed);
    if let Some(tray) = app.tray_by_id("main") {
        let _ = tray.set_icon(Some(mark(if on { GOLD } else { GRAY })));
        let _ = tray.set_tooltip(Some(if on { "L Coach · En partida" } else { "L Coach · Esperando partida" }));
    }
    let _ = app.emit("in_game", on);
    if on {
        open_overlay(app);
    } else if let Some(w) = app.get_webview_window("overlay") {
        // Fuera de partida no queda ningún WebView del panel ocupando memoria.
        let _ = w.destroy();
    }
}

/// El panel no recibe el foco ni los clics: LoL sigue en primer plano y se juega igual a través de él.
/// Se crea ya visible: en Windows, mostrar después una ventana oculta la activa y le quita el foco al juego.
fn open_overlay(app: &AppHandle) {
    if app.get_webview_window("overlay").is_some() || app.state::<Shared>().hidden.load(Ordering::Relaxed) {
        return;
    }
    let mut builder = WebviewWindowBuilder::new(app, "overlay", WebviewUrl::default())
        .title("L Coach")
        .inner_size(PANEL.0, PANEL.1)
        .decorations(false)
        .transparent(true)
        .shadow(false)
        .always_on_top(true)
        .skip_taskbar(true)
        .resizable(false)
        .focusable(false)
        .focused(false);
    if let Some((x, y)) = overlay_position(app) {
        builder = builder.position(x, y);
    }
    if let Ok(w) = builder.build() {
        let _ = w.set_ignore_cursor_events(true);
    }
}

/// Borde derecho, un poco arriba de la mitad: ahí el HUD de LoL está libre (el minimapa queda abajo).
fn overlay_position(app: &AppHandle) -> Option<(f64, f64)> {
    let m = app.primary_monitor().ok()??;
    let pos = m.position().to_logical::<f64>(m.scale_factor());
    let size = m.size().to_logical::<f64>(m.scale_factor());
    Some((pos.x + size.width - PANEL.0 - MARGIN, pos.y + size.height * 0.4 - PANEL.1 / 2.0))
}

/// Ocultar destruye el panel y mostrar lo crea de nuevo, por la misma razón del foco.
fn toggle_overlay(app: &AppHandle) {
    let st = app.state::<Shared>();
    let hidden = !st.hidden.fetch_xor(true, Ordering::Relaxed);
    if hidden {
        if let Some(w) = app.get_webview_window("overlay") {
            let _ = w.destroy();
        }
    } else if st.in_game.load(Ordering::Relaxed) {
        open_overlay(app);
    }
}

/// La ventana solo existe mientras está abierta: al cerrarla se libera WebView2.
fn open_home(app: &AppHandle) {
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.unminimize();
        let _ = w.set_focus();
        return;
    }
    let built = WebviewWindowBuilder::new(app, "main", WebviewUrl::default())
        .title("L Coach")
        .inner_size(HOME.0, HOME.1)
        .resizable(false)
        .maximizable(false)
        .center()
        .build();
    if let Ok(w) = built {
        let _ = w.set_focus();
    }
}

/// Icono de bandeja: la marca de la app (app-icon.svg) en el color del estado, dibujada sin archivos.
fn mark(rgb: [u8; 3]) -> Image<'static> {
    const N: u32 = 32;
    // La flecha de app-icon.svg: la línea de tendencia y su punta.
    const ARROW: [((f32, f32), (f32, f32)); 5] = [
        ((9.5, 19.0), (14.0, 14.5)),
        ((14.0, 14.5), (17.5, 18.0)),
        ((17.5, 18.0), (22.5, 13.0)),
        ((18.5, 13.0), (22.5, 13.0)),
        ((22.5, 13.0), (22.5, 17.0)),
    ];
    let seg = |p: (f32, f32), a: (f32, f32), b: (f32, f32)| {
        let (dx, dy) = (b.0 - a.0, b.1 - a.1);
        let t = (((p.0 - a.0) * dx + (p.1 - a.1) * dy) / (dx * dx + dy * dy)).clamp(0.0, 1.0);
        (p.0 - a.0 - t * dx).hypot(p.1 - a.1 - t * dy)
    };
    let mut px = Vec::with_capacity((N * N * 4) as usize);
    for y in 0..N {
        for x in 0..N {
            let p = (x as f32 + 0.5, y as f32 + 0.5);
            // Cuadrado redondeado (lado 28, radio 9) con la flecha recortada (trazo 3.2).
            let q = ((p.0 - 16.0).abs() - 5.0, (p.1 - 16.0).abs() - 5.0);
            let rect = q.0.max(0.0).hypot(q.1.max(0.0)) + q.0.max(q.1).min(0.0) - 9.0;
            let arrow = ARROW.iter().map(|(a, b)| seg(p, *a, *b)).fold(f32::MAX, f32::min) - 1.6;
            let alpha = (0.5 - rect).clamp(0.0, 1.0) * (0.5 + arrow).clamp(0.0, 1.0);
            px.extend_from_slice(&[rgb[0], rgb[1], rgb[2], (alpha * 255.0) as u8]);
        }
    }
    Image::new_owned(px, N, N)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _, _| open_home(app)))
        .plugin(tauri_plugin_opener::init())
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(|app, _, e| {
                    if e.state() == ShortcutState::Pressed {
                        toggle_overlay(app);
                    }
                })
                .build(),
        )
        .manage(Shared::default())
        .invoke_handler(tauri::generate_handler![in_game])
        .setup(|app| {
            let item = |id: &str, text: &str| MenuItem::with_id(app, id, text, true, None::<&str>);
            let menu = Menu::with_items(app, &[&item("open", "Abrir")?, &item("toggle", "Mostrar u ocultar panel")?, &item("quit", "Salir")?])?;
            TrayIconBuilder::with_id("main")
                .icon(mark(GRAY))
                .tooltip("L Coach · Esperando partida")
                .menu(&menu)
                .show_menu_on_left_click(false)
                .on_menu_event(|app, e| match e.id.as_ref() {
                    "open" => open_home(app),
                    "toggle" => toggle_overlay(app),
                    "quit" => app.exit(0),
                    _ => {}
                })
                .on_tray_icon_event(|tray, e| {
                    if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = e {
                        open_home(tray.app_handle());
                    }
                })
                .build(app)?;
            // Si otro programa ya usa el atajo, el panel se sigue manejando desde la bandeja.
            let _ = app.global_shortcut().register(hotkey());
            tauri::async_runtime::spawn(live::run(app.handle().clone()));
            open_home(app.handle());
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("error al iniciar L Coach")
        .run(|_, e| {
            // Cerrar la ventana no cierra la app; solo "Salir" (con código) la termina.
            if let RunEvent::ExitRequested { code: None, api, .. } = e {
                api.prevent_exit();
            }
        });
}

#[cfg(test)]
mod tests {
    #[test]
    fn tray_mark_has_body_arrow_and_corners() {
        let img = super::mark([1, 2, 3]);
        let alpha = |x: u32, y: u32| img.rgba()[((y * 32 + x) * 4 + 3) as usize];
        assert_eq!(alpha(0, 0), 0, "esquina transparente");
        assert_eq!(alpha(6, 26), 255, "cuerpo opaco");
        assert_eq!(alpha(13, 14), 0, "flecha recortada");
        assert_eq!(alpha(22, 13), 0, "punta recortada");
    }
}
