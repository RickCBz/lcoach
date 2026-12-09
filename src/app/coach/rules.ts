/**
 * Lo que los stats de Data Dragon no dicen de un ítem: contra qué sirve.
 * La armadura y la resistencia mágica se calculan solas desde los stats; aquí va el resto.
 * Revisar en cada parche: una prueba avisa si un ID desaparece.
 */
export type Effect =
  | "antiAttackSpeed"
  | "antiCrit"
  | "antiHeal"
  | "armorPen"
  | "magicPen"
  | "maxHealth"
  | "antiBurst"
  | "burst";

export const RULES: Record<string, Effect[]> = {
  "3110": ["antiAttackSpeed"], // Corazón de Hielo
  "3047": ["antiAttackSpeed"], // Punteras de Acero Revestidas: menos daño de ataques básicos
  "3143": ["antiCrit"], // Presagio de Randuin
  "3075": ["antiHeal"], // Cota de Espinas
  "3033": ["antiHeal", "armorPen"], // Recordatorio Mortal
  "6609": ["antiHeal"], // Sierraespada Quimpunk
  "3165": ["antiHeal"], // Morellonomicón
  // Componentes que ya aplican Heridas Graves: cuentan como «ya lo tengo o se lo está armando».
  "3123": ["antiHeal"], // El Llamado del Verdugo
  "3076": ["antiHeal"], // Vesta Espinosa
  "3916": ["antiHeal"], // Orbe del Olvido
  "3036": ["armorPen"], // Recuerdos de Lord Dominik
  "6694": ["armorPen"], // Rencor de Serylda
  "3071": ["armorPen"], // Cuchilla Oscura
  "3135": ["magicPen"], // Báculo del Vacío
  "3137": ["magicPen"], // Criptorretoño
  "4645": ["magicPen"], // Lumbría
  "6653": ["maxHealth"], // El Tormento de Liandry
  "3153": ["maxHealth"], // Espada del Rey Arruinado
  "3157": ["antiBurst"], // Reloj de Arena de Zhonya
  "3102": ["antiBurst"], // Velo de la Banshee
  "3026": ["antiBurst"], // Ángel Guardián
  "3156": ["antiBurst"], // Fauces de Malmortius
  "3053": ["antiBurst"], // Guantelete de Sterak
  "3814": ["antiBurst"], // Filo de la Noche
  "3089": ["burst"], // Sombrero Mortífero de Rabadon
  "3031": ["burst"], // Filo del Infinito
  "3142": ["burst"], // Espada Fantasma de Youmuu
  "6697": ["burst"], // Arrogancia
};

/** Keystones que cambian la amenaza de quien las lleva. */
export const LETHAL_TEMPO = 8008;
export const CONQUEROR = 8010;

/** Campeones que se curan o curan mucho por su kit (IDs de Data Dragon en minúsculas). */
export const HEALERS = new Set([
  "aatrox",
  "briar",
  "drmundo",
  "fiddlesticks",
  "illaoi",
  "maokai",
  "nami",
  "nasus",
  "sona",
  "soraka",
  "swain",
  "sylas",
  "vladimir",
  "warwick",
  "yuumi",
]);

/** Ítems de los que el juego deja tener uno solo (comparten pasiva única). */
export const GROUPS: number[][] = [
  [3033, 3036, 6694], // Último Suspiro
  [3053, 3156, 6673], // Salvavidas
  [3074, 3748, 6698, 6631], // Hidra
  [3003, 3004, 3119, 3040, 3042, 3121], // Carga de maná, con sus formas transformadas
];
