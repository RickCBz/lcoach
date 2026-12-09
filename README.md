# L Coach

Consejos de build en tiempo real para League of Legends. Durante la partida mira lo mismo que ves con <kbd>Tab</kbd> (ítems, K/D/A, runa principal y rol de los 10 jugadores) y te sugiere hasta 3 ítems para contrarrestar al enemigo, con el motivo de cada uno. No compra nada, no ve posiciones ni información oculta: tú decides.

Es la app hermana de [Listo](https://github.com/RickCBz/Listo).

## Uso

1. Abre L Coach: queda en la bandeja de Windows.
2. Pon LoL en modo de ventana **Sin bordes** (en pantalla completa el panel no se ve).
3. Al empezar la partida aparece un panel a la derecha. <kbd>Ctrl+Shift+B</kbd> lo muestra u oculta.
4. El panel muestra tu inicio, luego tu primer ítem y, desde ahí, qué considerar según lo que arma el enemigo.
5. En la ventana «Abrir» eliges el idioma (español, inglés o portugués), la opacidad del panel y dónde va: «Mover panel» muestra un ejemplo que arrastras adonde quieras.

## Desarrollo

Requisitos: Node 22, Rust estable y Visual Studio Build Tools (C++).

```powershell
npm install
npm run tauri dev           # app en modo desarrollo
npm test                    # pruebas del motor de consejos
cd src-tauri; cargo test    # pruebas de Rust
npm run tauri build         # instalador NSIS en src-tauri/target/release/bundle
npm run stats               # builds del parche (ver abajo)
```

- [src/app/coach](src/app/coach): el motor. `coach.ts` calcula la amenaza del equipo enemigo y puntúa los ítems; `rules.ts` dice contra qué sirve cada ítem (revisarlo en cada parche: una prueba avisa si un ID desaparece).
- [src/app/ddragon.ts](src/app/ddragon.ts): ítems y campeones del parche, desde Data Dragon.
- [src-tauri/src/live.rs](src-tauri/src/live.rs): lee la partida desde la API local del juego (`127.0.0.1:2999`) y guarda una captura por minuto en `%LOCALAPPDATA%\pe.lcoach.app\capturas` para afinar las reglas.
- [src-tauri/src/lib.rs](src-tauri/src/lib.rs): bandeja, panel sobre el juego, atajo y ventana «Abrir».
- [scripts/stats.ts](scripts/stats.ts): arma `src/assets/builds.json` (inicio, primer ítem e ítems que arma cada campeón por rol) con partidas de Challenger y Grandmaster del parche actual, desde la API oficial de Riot (Match-V5). Se corre una vez por parche con una clave de [developer.riotgames.com](https://developer.riotgames.com) en la variable `RIOT_API_KEY`; tarda alrededor de media hora. La clave nunca se guarda en el repo.

### Privacidad

L Coach no envía datos personales ni de uso. Solo se conecta a:

- la API local del juego en tu propia PC (`127.0.0.1:2999`);
- `ddragon.leagueoflegends.com`, el CDN público de Riot, para los datos e imágenes de los ítems.

Las capturas de partidas se quedan en tu PC. El botón «Apoyar» abre Ko-fi en tu navegador solo cuando haces clic.

## Licencia

[MIT](LICENSE).

L Coach isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc.
