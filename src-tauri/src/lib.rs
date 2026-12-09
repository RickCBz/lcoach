mod client;
mod live;

use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::{
    collections::HashMap,
    fs,
    path::PathBuf,
    sync::{
        atomic::{AtomicBool, Ordering},
        Mutex,
    },
    time::{SystemTime, UNIX_EPOCH},
};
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
const HOME: (f64, f64) = (420.0, 640.0);

#[derive(Clone, Serialize, Deserialize)]
#[serde(default)]
pub struct Config {
    /// es, en o pt; vacío hasta el primer arranque, que toma el de Windows.
    pub lang: String,
    /// Del panel, de 0.3 a 1.
    pub opacity: f64,
    /// Esquina superior izquierda del panel en píxeles lógicos; sin guardar, va al borde derecho.
    pub panel: Option<[f64; 2]>,
    /// Campeones por línea (top, jungle, middle, bottom, utility, any), en orden de preferencia.
    pub pool: HashMap<String, Vec<i64>>,
    /// Escribe la recomendación en pick.json para que Listo la pueda seguir.
    pub share_listo: bool,
    /// Qué pesa más al recomendar: balanced, counter, synergy o comfort (ver draft.ts).
    pub priority: String,
}

impl Default for Config {
    fn default() -> Self {
        Self { lang: String::new(), opacity: 1.0, panel: None, pool: HashMap::new(), share_listo: true, priority: "balanced".into() }
    }
}

#[derive(Default)]
struct Shared {
    in_game: AtomicBool,
    /// El jugador ocultó el panel con el atajo; se respeta en la siguiente partida.
    hidden: AtomicBool,
    /// El panel de ejemplo está abierto para arrastrarlo.
    moving: AtomicBool,
    /// En la selección de campeones, con un turno para elegir.
    selecting: AtomicBool,
    /// Lo último que mandó el cliente: {session, pickable}.
    select: Mutex<Option<Value>>,
    /// Lo que el panel recomienda ahora: (campeón, ban, línea).
    pick: Mutex<Option<(Option<i64>, Option<i64>, String)>>,
    cfg: Mutex<Config>,
}

impl Shared {
    fn cfg(&self) -> Config {
        self.cfg.lock().unwrap().clone()
    }

    /// El panel existe en partida y en la selección de campeones.
    fn panel_wanted(&self) -> bool {
        self.in_game.load(Ordering::Relaxed) || self.selecting.load(Ordering::Relaxed)
    }
}

/// Textos de Rust en es, en y pt. Una clave desconocida da "".
const TEXTS: &[(&str, [&str; 3])] = &[
    ("open", ["Abrir", "Open", "Abrir"]),
    ("toggle", ["Mostrar u ocultar panel", "Show or hide panel", "Mostrar ou ocultar painel"]),
    ("quit", ["Salir", "Quit", "Sair"]),
    ("in_game", ["L Coach · En partida", "L Coach · In game", "L Coach · Em partida"]),
    ("waiting", ["L Coach · Esperando partida", "L Coach · Waiting for a game", "L Coach · Aguardando partida"]),
];

fn t(lang: &str, key: &str) -> &'static str {
    let i = match lang {
        "en" => 1,
        "pt" => 2,
        _ => 0,
    };
    TEXTS.iter().find(|(k, _)| *k == key).map_or("", |(_, v)| v[i])
}

/// Idioma de Windows si la app lo tiene; si no, español.
fn system_lang() -> &'static str {
    #[cfg(windows)]
    {
        #[link(name = "kernel32")]
        unsafe extern "system" {
            safe fn GetUserDefaultUILanguage() -> u16;
        }
        // Los 10 bits bajos del LANGID son el idioma principal.
        match GetUserDefaultUILanguage() & 0x3ff {
            0x09 => return "en",
            0x16 => return "pt",
            _ => {}
        }
    }
    "es"
}

fn config_path(app: &AppHandle) -> Option<PathBuf> {
    Some(app.path().app_config_dir().ok()?.join("config.json"))
}

fn load_config(app: &AppHandle) -> Config {
    let mut cfg: Config = config_path(app)
        .and_then(|p| fs::read_to_string(p).ok())
        .and_then(|s| serde_json::from_str(&s).ok())
        .unwrap_or_default();
    if cfg.lang.is_empty() {
        cfg.lang = system_lang().into();
    }
    cfg
}

fn save_config(app: &AppHandle, cfg: &Config) -> Result<(), String> {
    let path = config_path(app).ok_or("sin carpeta de configuración")?;
    fs::create_dir_all(path.parent().unwrap()).map_err(|e| e.to_string())?;
    fs::write(&path, serde_json::to_string_pretty(cfg).unwrap()).map_err(|e| e.to_string())
}

#[tauri::command]
fn get_config(state: State<Shared>) -> Config {
    state.cfg()
}

#[tauri::command]
fn set_config(app: AppHandle, state: State<Shared>, mut cfg: Config) -> Result<(), String> {
    cfg.opacity = cfg.opacity.clamp(0.3, 1.0);
    save_config(&app, &cfg)?;
    let old = std::mem::replace(&mut *state.cfg.lock().unwrap(), cfg.clone());
    if !cfg.share_listo {
        remove_pick(&app);
    }
    if old.lang != cfg.lang {
        refresh_tray(&app);
    }
    let _ = app.emit("config", cfg);
    Ok(())
}

/// Encendido: muestra un panel de ejemplo que se puede arrastrar. Apagado: guarda dónde quedó y vuelve al normal.
/// Es async porque crea ventanas: en Windows, hacerlo desde un comando síncrono traba el hilo principal.
#[tauri::command]
async fn move_panel(app: AppHandle, on: bool) -> Result<(), String> {
    let state = app.state::<Shared>();
    if on {
        state.moving.store(true, Ordering::Relaxed);
        if let Some(w) = app.get_webview_window("overlay") {
            let _ = w.destroy();
        }
        if app.get_webview_window("mover").is_none() {
            panel_window(&app, "mover").map_err(|e| e.to_string())?;
        }
        return Ok(());
    }
    if let Some(w) = app.get_webview_window("mover") {
        if let Ok(p) = w.outer_position() {
            let p = p.to_logical::<f64>(w.scale_factor().unwrap_or(1.0));
            let mut cfg = state.cfg();
            cfg.panel = Some([p.x, p.y]);
            save_config(&app, &cfg)?;
            *state.cfg.lock().unwrap() = cfg;
        }
        let _ = w.destroy();
    }
    state.moving.store(false, Ordering::Relaxed);
    if state.panel_wanted() {
        open_overlay(&app);
    }
    Ok(())
}

#[tauri::command]
fn get_select(state: State<Shared>) -> Option<Value> {
    state.select.lock().unwrap().clone()
}

pub fn set_selecting(app: &AppHandle, data: Option<Value>) {
    let st = app.state::<Shared>();
    let on = data.is_some();
    let was = st.selecting.swap(on, Ordering::Relaxed);
    *st.select.lock().unwrap() = data.clone();
    let _ = app.emit("select", &data);
    if on && !was {
        open_overlay(app);
    } else if !on && was {
        *st.pick.lock().unwrap() = None;
        remove_pick(app);
        if !st.in_game.load(Ordering::Relaxed) {
            if let Some(w) = app.get_webview_window("overlay") {
                let _ = w.destroy();
            }
        }
    }
}

/// Lo que el panel recomienda, para Listo. Sin nada que recomendar se borra.
#[tauri::command]
fn set_pick(app: AppHandle, state: State<Shared>, champion: Option<i64>, ban: Option<i64>, role: String) {
    let some = state.selecting.load(Ordering::Relaxed) && (champion.is_some() || ban.is_some());
    *state.pick.lock().unwrap() = some.then_some((champion, ban, role));
    write_pick(&app);
}

fn pick_path(app: &AppHandle) -> Option<PathBuf> {
    Some(app.path().app_local_data_dir().ok()?.join("pick.json"))
}

/// Contrato con Listo (ver README): {"champion", "ban", "role", "at"}; `at` en milisegundos.
fn pick_json(champion: Option<i64>, ban: Option<i64>, role: &str, at: u64) -> String {
    json!({ "champion": champion, "ban": ban, "role": role, "at": at }).to_string()
}

/// Se reescribe cada segundo de la selección para que `at` diga que L Coach sigue ahí.
pub fn write_pick(app: &AppHandle) {
    let st = app.state::<Shared>();
    let pick = st.pick.lock().unwrap().clone();
    let (Some((champion, ban, role)), true, Some(path)) = (pick, st.cfg().share_listo, pick_path(app)) else {
        return remove_pick(app);
    };
    let at = SystemTime::now().duration_since(UNIX_EPOCH).map_or(0, |d| d.as_millis() as u64);
    let _ = fs::create_dir_all(path.parent().unwrap());
    let _ = fs::write(path, pick_json(champion, ban, &role, at));
}

fn remove_pick(app: &AppHandle) {
    if let Some(p) = pick_path(app) {
        let _ = fs::remove_file(p);
    }
}

/// La posición guardada vale si su esquina cae en alguna pantalla [x, y, ancho, alto]; si no, la de siempre.
fn panel_position(saved: Option<[f64; 2]>, screens: &[[f64; 4]], default: [f64; 2]) -> [f64; 2] {
    match saved {
        Some([x, y]) if screens.iter().any(|s| x >= s[0] && x < s[0] + s[2] && y >= s[1] && y < s[1] + s[3]) => [x, y],
        _ => default,
    }
}

fn refresh_tray(app: &AppHandle) {
    let lang = app.state::<Shared>().cfg().lang;
    if let Some(tray) = app.tray_by_id("main") {
        if let Ok(menu) = tray_menu(app, &lang) {
            let _ = tray.set_menu(Some(menu));
        }
        let on = app.state::<Shared>().in_game.load(Ordering::Relaxed);
        let _ = tray.set_tooltip(Some(t(&lang, if on { "in_game" } else { "waiting" })));
    }
}

fn tray_menu<R: tauri::Runtime, M: Manager<R>>(app: &M, lang: &str) -> tauri::Result<Menu<R>> {
    let item = |id: &str| MenuItem::with_id(app, id, t(lang, id), true, None::<&str>);
    Menu::with_items(app, &[&item("open")?, &item("toggle")?, &item("quit")?])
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
    }
    refresh_tray(app);
    let _ = app.emit("in_game", on);
    if on {
        open_overlay(app);
    } else if app.state::<Shared>().selecting.load(Ordering::Relaxed) {
        // Sigue la selección de campeones: el panel se queda.
    } else if let Some(w) = app.get_webview_window("overlay") {
        // Fuera de partida no queda ningún WebView del panel ocupando memoria.
        let _ = w.destroy();
    }
}

/// El panel no recibe el foco ni los clics: LoL sigue en primer plano y se juega igual a través de él.
/// Se crea ya visible: en Windows, mostrar después una ventana oculta la activa y le quita el foco al juego.
fn open_overlay(app: &AppHandle) {
    let st = app.state::<Shared>();
    if app.get_webview_window("overlay").is_some() || st.hidden.load(Ordering::Relaxed) || st.moving.load(Ordering::Relaxed) {
        return;
    }
    if let Ok(w) = panel_window(app, "overlay") {
        let _ = w.set_ignore_cursor_events(true);
    }
}

/// El panel («overlay») y su ejemplo para moverlo («mover») son la misma ventana; solo el normal deja pasar los clics.
fn panel_window(app: &AppHandle, label: &str) -> tauri::Result<tauri::WebviewWindow> {
    let [x, y] = panel_position(app.state::<Shared>().cfg().panel, &screens(app), overlay_position(app).unwrap_or([0.0, 0.0]));
    WebviewWindowBuilder::new(app, label, WebviewUrl::default())
        .title("L Coach")
        .inner_size(PANEL.0, PANEL.1)
        .decorations(false)
        .transparent(true)
        .shadow(false)
        .always_on_top(true)
        .skip_taskbar(true)
        .resizable(false)
        // Windows no deja arrastrar una ventana que no se activa: el ejemplo sí puede tomar el foco.
        .focusable(label != "overlay")
        .focused(false)
        .position(x, y)
        .build()
}

/// Pantallas en píxeles lógicos: [x, y, ancho, alto].
fn screens(app: &AppHandle) -> Vec<[f64; 4]> {
    let monitors = app.available_monitors().unwrap_or_default();
    monitors
        .iter()
        .map(|m| {
            let (p, s) = (m.position().to_logical::<f64>(m.scale_factor()), m.size().to_logical::<f64>(m.scale_factor()));
            [p.x, p.y, s.width, s.height]
        })
        .collect()
}

/// Borde derecho, un poco arriba de la mitad: ahí el HUD de LoL está libre (el minimapa queda abajo).
fn overlay_position(app: &AppHandle) -> Option<[f64; 2]> {
    let m = app.primary_monitor().ok()??;
    let pos = m.position().to_logical::<f64>(m.scale_factor());
    let size = m.size().to_logical::<f64>(m.scale_factor());
    Some([pos.x + size.width - PANEL.0 - MARGIN, pos.y + size.height * 0.4 - PANEL.1 / 2.0])
}

/// Ocultar destruye el panel y mostrar lo crea de nuevo, por la misma razón del foco.
fn toggle_overlay(app: &AppHandle) {
    let st = app.state::<Shared>();
    let hidden = !st.hidden.fetch_xor(true, Ordering::Relaxed);
    if hidden {
        if let Some(w) = app.get_webview_window("overlay") {
            let _ = w.destroy();
        }
    } else if st.panel_wanted() {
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
        .on_window_event(|w, e| {
            // Cerrar «Abrir» a mitad de mover guarda la posición y quita el ejemplo, como «Guardar posición».
            if w.label() == "main" && matches!(e, tauri::WindowEvent::Destroyed) && w.state::<Shared>().moving.load(Ordering::Relaxed) {
                tauri::async_runtime::spawn(move_panel(w.app_handle().clone(), false));
            }
        })
        .invoke_handler(tauri::generate_handler![in_game, get_config, set_config, move_panel, get_select, set_pick])
        .setup(|app| {
            let cfg = load_config(app.handle());
            let lang = cfg.lang.clone();
            *app.state::<Shared>().cfg.lock().unwrap() = cfg;
            TrayIconBuilder::with_id("main")
                .icon(mark(GRAY))
                .tooltip(t(&lang, "waiting"))
                .menu(&tray_menu(app, &lang)?)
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
            tauri::async_runtime::spawn(client::run(app.handle().clone()));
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

    #[test]
    fn saved_panel_must_be_on_a_screen() {
        let screens = [[0.0, 0.0, 1920.0, 1080.0]];
        assert_eq!(super::panel_position(Some([100.0, 200.0]), &screens, [1600.0, 300.0]), [100.0, 200.0]);
        // Guardada en un segundo monitor que ya no está.
        assert_eq!(super::panel_position(Some([2500.0, 200.0]), &screens, [1600.0, 300.0]), [1600.0, 300.0]);
        assert_eq!(super::panel_position(None, &screens, [1600.0, 300.0]), [1600.0, 300.0]);
    }

    #[test]
    fn pick_json_follows_the_contract() {
        let v: serde_json::Value = serde_json::from_str(&super::pick_json(Some(103), None, "middle", 42)).unwrap();
        assert_eq!(v, serde_json::json!({"champion": 103, "ban": null, "role": "middle", "at": 42}));
    }

    #[test]
    fn tray_texts_fall_back_to_spanish() {
        assert_eq!(super::t("pt", "quit"), "Sair");
        assert_eq!(super::t("fr", "quit"), "Salir");
    }

    #[test]
    fn config_defaults() {
        let c: super::Config = serde_json::from_str("{}").unwrap();
        assert_eq!((c.opacity, c.panel), (1.0, None));
        // Un config.json de la 0.2: pool vacío y el puente con Listo encendido.
        assert!(c.pool.is_empty() && c.share_listo);
        assert_eq!(c.priority, "balanced");
        let c: super::Config = serde_json::from_str(r#"{"pool":{"middle":[103,55]},"share_listo":false}"#).unwrap();
        assert_eq!((c.pool["middle"].clone(), c.share_listo), (vec![103, 55], false));
        let c: super::Config = serde_json::from_str(r#"{"opacity":0.5,"panel":[10.0,20.0]}"#).unwrap();
        assert_eq!((c.opacity, c.panel), (0.5, Some([10.0, 20.0])));
    }
}
