// Pares de campeones que combinan bien, en cualquier orden. Ids de Data Dragon.
// El texto nombra a los dos, así se lee igual sea cual sea el que recomendamos.
import type { Text } from "./counters";

const s = (a: string, b: string, es: string, en: string, pt: string) => ({ a, b, why: { es, en, pt } as Text });

// Yasuo necesita a enemigos en el aire para su R.
const knock = (b: string, how: string, howEn: string, howPt: string) =>
  s("Yasuo", b, `${how} deja enemigos en el aire para la R de Yasuo`, `${howEn} knocks enemies up for Yasuo's R`, `${howPt} deixa inimigos no ar para o R do Yasuo`);
// Orianna pone la bola en quien entra y su R explota en medio del equipo enemigo.
const ball = (b: string, name: string) =>
  s("Orianna", b, `Orianna pone la bola en ${name} y su R explota en medio de la pelea`, `Orianna puts the ball on ${name} and her R lands mid-fight`, `Orianna coloca a bola em ${name} e o R explode no meio da luta`);
// Encantadores que vuelven imparable a un tirador de velocidad de ataque.
const enchant = (a: string, b: string, aName: string, bName: string) =>
  s(a, b, `${aName} potencia y protege a ${bName} mientras pega`, `${aName} buffs and protects ${bName} while attacking`, `${aName} fortalece e protege ${bName} enquanto ataca`);
// Controles en área que dejan quietos a todos para la R de Miss Fortune.
const mf = (b: string, how: string, howEn: string, howPt: string) =>
  s("MissFortune", b, `${how} deja quietos a varios para la R de Miss Fortune`, `${howEn} locks several down for Miss Fortune's R`, `${howPt} prende vários para o R da Miss Fortune`);
// Controles que cargan la pasiva de quien remata.
const followUp = (a: string, b: string, aName: string, bName: string) =>
  s(a, b, `los controles de ${bName} le dejan el remate fácil a ${aName}`, `${bName}'s crowd control sets up ${aName}'s follow-up`, `o controle de ${bName} deixa o remate fácil para ${aName}`);

export const SYNERGIES: { a: string; b: string; why: Text }[] = [
  knock("Malphite", "la R de Malphite", "Malphite's R", "o R do Malphite"),
  knock("Gragas", "la E y la R de Gragas", "Gragas's E and R", "o E e o R do Gragas"),
  knock("Alistar", "el combo de Alistar", "Alistar's combo", "o combo do Alistar"),
  knock("Rakan", "la entrada de Rakan", "Rakan's engage", "o engage do Rakan"),
  knock("JarvanIV", "el combo E-Q de Jarvan", "Jarvan's E-Q combo", "o combo E-Q do Jarvan"),
  knock("MonkeyKing", "la R de Wukong", "Wukong's R", "o R do Wukong"),
  knock("Nautilus", "la R de Nautilus", "Nautilus's R", "o R do Nautilus"),
  knock("Ornn", "la R de Ornn", "Ornn's R", "o R do Ornn"),
  knock("Janna", "el tornado de Janna", "Janna's tornado", "o tornado da Janna"),
  knock("Zac", "el salto de Zac", "Zac's leap", "o salto do Zac"),
  knock("Vi", "la R de Vi", "Vi's R", "o R da Vi"),
  knock("XinZhao", "el tercer golpe de Xin Zhao", "Xin Zhao's third strike", "o terceiro golpe do Xin Zhao"),
  knock("Taliyah", "la W de Taliyah", "Taliyah's W", "o W da Taliyah"),
  s("Xayah", "Rakan", "Xayah y Rakan se potencian: retirada y entrada en pareja", "Xayah and Rakan boost each other's recall and engage", "Xayah e Rakan se fortalecem: retirada e engage em dupla"),
  s("Kalista", "Thresh", "la R de Kalista lanza a Thresh sobre el enemigo", "Kalista's R throws Thresh onto the enemy", "o R da Kalista arremessa o Thresh no inimigo"),
  s("Kalista", "Alistar", "la R de Kalista lanza a Alistar para su combo", "Kalista's R throws Alistar into his combo", "o R da Kalista arremessa o Alistar para o combo"),
  s("Kalista", "Blitzcrank", "la R de Kalista acerca a Blitzcrank para un gancho seguro", "Kalista's R sets up a sure Blitzcrank hook", "o R da Kalista garante o puxão do Blitzcrank"),
  ball("Malphite", "Malphite"),
  ball("JarvanIV", "Jarvan"),
  ball("Nocturne", "Nocturne"),
  ball("MonkeyKing", "Wukong"),
  enchant("Lulu", "KogMaw", "Lulu", "Kog'Maw"),
  enchant("Lulu", "Twitch", "Lulu", "Twitch"),
  enchant("Lulu", "Jinx", "Lulu", "Jinx"),
  enchant("Yuumi", "KogMaw", "Yuumi", "Kog'Maw"),
  enchant("Yuumi", "Zeri", "Yuumi", "Zeri"),
  enchant("Yuumi", "Twitch", "Yuumi", "Twitch"),
  enchant("Milio", "Jinx", "Milio", "Jinx"),
  enchant("Milio", "KogMaw", "Milio", "Kog'Maw"),
  s("Nami", "Lucian", "la E de Nami carga el doble disparo de Lucian", "Nami's E empowers Lucian's double shots", "o E da Nami fortalece os tiros duplos do Lucian"),
  s("Braum", "Lucian", "los golpes rápidos de Lucian cargan la pasiva de Braum", "Lucian's fast hits stack Braum's passive", "os golpes rápidos do Lucian carregam a passiva do Braum"),
  mf("Leona", "Leona", "Leona", "Leona"),
  mf("Amumu", "la R de Amumu", "Amumu's R", "o R do Amumu"),
  mf("Malphite", "la R de Malphite", "Malphite's R", "o R do Malphite"),
  mf("Sona", "la R de Sona", "Sona's R", "o R da Sona"),
  mf("Seraphine", "la R de Seraphine", "Seraphine's R", "o R da Seraphine"),
  s("Jhin", "Morgana", "la Q de Morgana deja quieto al objetivo para la R de Jhin", "Morgana's Q roots the target for Jhin's R", "o Q da Morgana prende o alvo para o R do Jhin"),
  s("Jhin", "Zyra", "las raíces de Zyra le dan la W de Jhin", "Zyra's roots set up Jhin's W", "as raízes da Zyra preparam o W do Jhin"),
  s("Senna", "TahmKench", "Tahm Kench protege a Senna y la lleva a la pelea", "Tahm Kench protects Senna and carries her into fights", "Tahm Kench protege a Senna e a leva para a luta"),
  followUp("Samira", "Nautilus", "Samira", "Nautilus"),
  followUp("Samira", "Rell", "Samira", "Rell"),
  followUp("Samira", "Leona", "Samira", "Leona"),
  followUp("Kaisa", "Nautilus", "Kai'Sa", "Nautilus"),
  s("TwistedFate", "Nocturne", "las R de los dos llegan juntas a cualquier línea", "both ultimates reach any lane together", "os dois R chegam juntos a qualquer rota"),
  s("TwistedFate", "Shen", "las R de los dos llevan ayuda a cualquier pelea", "both ultimates bring help to any fight", "os dois R levam ajuda a qualquer luta"),
  s("TwistedFate", "Pantheon", "las R de los dos llegan juntas a cualquier línea", "both ultimates reach any lane together", "os dois R chegam juntos a qualquer rota"),
  s("Kennen", "JarvanIV", "la jaula de Jarvan deja a todos dentro de la R de Kennen", "Jarvan's arena traps everyone in Kennen's R", "a arena do Jarvan prende todos no R do Kennen"),
  s("Rumble", "JarvanIV", "la R de Rumble quema dentro de la jaula de Jarvan", "Rumble's R burns inside Jarvan's arena", "o R do Rumble queima dentro da arena do Jarvan"),
  s("Taric", "MasterYi", "la R de Taric deja a Yi invulnerable mientras pega", "Taric's R keeps Yi invulnerable while he attacks", "o R do Taric deixa o Yi invulnerável enquanto ataca"),
  s("Galio", "Camille", "la R de Galio llega donde Camille se lanza", "Galio's R follows Camille's dive", "o R do Galio acompanha o mergulho da Camille"),
  s("Galio", "Nocturne", "la R de Galio llega donde Nocturne se lanza", "Galio's R follows Nocturne's dive", "o R do Galio acompanha o mergulho do Nocturne"),
];
