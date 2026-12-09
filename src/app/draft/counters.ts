// Quién contrarresta a cada campeón y por qué. Claves y `by`: id de Data Dragon.
// Es conocimiento general del juego, para revisar y ampliar a mano. No incluye campeones que todavía
// no conocemos bien (Locke, Yunara, Zaahen): con esos manda la estadística de enfrentamientos.
// El texto va después del nombre de quien contrarresta: «Katarina: esquiva la jaula con su E».

export interface Text {
  es: string;
  en: string;
  pt: string;
}

const c = (by: string, es: string, en: string, pt: string) => ({ by, why: { es, en, pt } });

// Frases que se repiten con distintos campeones.
const early = (by: string) =>
  c(by, "le gana la línea antes de que escale", "wins lane before they scale", "vence a rota antes do inimigo escalar");
const range = (by: string) =>
  c(by, "le gana el alcance en la línea", "outranges them in lane", "tem mais alcance na rota");
const trueDmg = (by: string) =>
  c(by, "su daño verdadero ignora su vida y resistencias", "true damage ignores their health and resists", "o dano verdadeiro ignora vida e resistências");
const magicShield = (by: string) =>
  c(by, "su escudo mágico absorbe su combo", "magic shield soaks their combo", "o escudo mágico absorve o combo");
const galioW = c("Galio", "su W aguanta su daño mágico y su provocación le corta el combo", "W tanks the magic burst and the taunt cuts the combo", "o W aguenta o dano mágico e a provocação corta o combo");
const armor = (by: string) =>
  c(by, "su armadura le apaga el daño físico", "armor shuts down their physical damage", "a armadura anula o dano físico");
const blackShield = c("Morgana", "su escudo negro anula su control", "Black Shield negates their crowd control", "o Escudo Negro anula o controle");
const spellShield = c("Sivir", "su escudo de hechizos bloquea su control", "spell shield blocks their crowd control", "o escudo de feitiços bloqueia o controle");
const hookSquishy = c("Blitzcrank", "le engancha, tiene poca vida para salir", "hooks them, too squishy to escape", "puxa e não tem vida para escapar");
const pykeHook = c("Pyke", "le atrapa con la Q y le ejecuta con la R", "catches them with Q and executes with R", "prende com o Q e executa com o R");
const fizzE = (what: string, whatEn: string, whatPt: string) =>
  c("Fizz", `esquiva ${what} con su E`, `dodges ${whatEn} with E`, `esquiva ${whatPt} com o E`);
const windWall = (what: string, whatEn: string, whatPt: string) =>
  c("Yasuo", `su muro de viento bloquea ${what}`, `Wind Wall blocks ${whatEn}`, `a Parede de Vento bloqueia ${whatPt}`);
const poppyW = (what: string, whatEn: string, whatPt: string) =>
  c("Poppy", `su W corta ${what}`, `her W stops ${whatEn}`, `o W dela corta ${whatPt}`);
const jaxE = c("Jax", "su E esquiva sus golpes básicos y le aturde", "his E dodges their basic attacks and stuns", "o E esquiva os ataques básicos e atordoa");
const rammusW = c("Rammus", "su W le castiga por cada golpe", "his W punishes every hit", "o W pune cada golpe");
const olafR = (what: string, whatEn: string, whatPt: string) =>
  c("Olaf", `su R le hace inmune a ${what}`, `his R makes him immune to ${whatEn}`, `o R o deixa imune a ${whatPt}`);
const invade = (by: string) =>
  c(by, "le invade y le roba la jungla temprano", "invades and steals their early jungle", "invade e rouba a selva cedo");
const kite = (by: string) =>
  c(by, "le mantiene a distancia y le pega desde lejos", "kites them and hits from range", "mantém distância e bate de longe");
const lissR = c("Lissandra", "le congela al entrar y frena su combo", "roots them on entry and stalls the combo", "congela na entrada e segura o combo");
const malzR = c("Malzahar", "su escudo pasivo frena el poke y su R le anula", "passive shield stops the poke and R suppresses", "o escudo passivo segura o poke e o R suprime");
const kassR = c("Kassadin", "su R le alcanza y su escudo mágico absorbe el daño", "R catches them and the magic shield soaks damage", "o R alcança e o escudo mágico absorve o dano");

export const COUNTERS: Record<string, { by: string; why: Text }[]> = {
  Aatrox: [
    c("Fiora", "bloquea su Q con la W y le pega daño verdadero", "parries his Q with W and deals true damage", "bloqueia o Q com o W e causa dano verdadeiro"),
    poppyW("los dashes de su E", "his E dashes", "os avanços do E"),
    c("Vayne", "le mantiene a distancia y esquiva su Q con la rodada", "kites him and dodges Q with Tumble", "mantém distância e esquiva o Q com o rolamento"),
  ],
  Ahri: [kassR, galioW, fizzE("su encanto", "her charm", "o encanto")],
  Akali: [
    c("Galio", "aguanta su combo con la W y la saca del humo con la provocación", "tanks her combo with W and taunts her out of the shroud", "aguenta o combo com o W e a tira da fumaça com a provocação"),
    lissR,
    malzR,
  ],
  Akshan: [
    c("Pantheon", "su E bloquea sus disparos y le castiga de cerca", "his E blocks the shots and punishes up close", "o E bloqueia os tiros e pune de perto"),
    armor("Malphite"),
  ],
  Alistar: [blackShield, c("Janna", "su Q y su R cortan su entrada", "her Q and R cancel his engage", "o Q e o R dela cancelam o engage")],
  Ambessa: [poppyW("sus dashes", "her dashes", "os avanços dela"), armor("Malphite")],
  Amumu: [olafR("su control", "his crowd control", "o controle dele"), blackShield],
  Anivia: [
    c("Kassadin", "salta su muro con la R", "blinks over her wall with R", "atravessa a parede com o R"),
    windWall("su Q y su E", "her Q and E", "o Q e o E dela"),
  ],
  Annie: [magicShield("Kassadin"), galioW],
  Aphelios: [early("Draven"), range("Caitlyn")],
  Ashe: [
    c("Samira", "su W destruye sus flechas y su R", "her W destroys the arrows and the R", "o W destrói as flechas e o R"),
    early("Draven"),
  ],
  AurelionSol: [fizzE("su respuesta al entrar", "his response on entry", "a resposta na entrada"), kassR],
  Aurora: [galioW, kassR],
  Azir: [fizzE("el empujón de su R", "his R push", "o empurrão do R"), c("Kassadin", "salta entre sus soldados con la R", "blinks past his soldiers with R", "passa pelos soldados com o R")],
  Bard: [hookSquishy, pykeHook],
  Belveth: [jaxE, rammusW],
  Blitzcrank: [
    c("Morgana", "su escudo negro bloquea el gancho", "Black Shield blocks the hook", "o Escudo Negro bloqueia o puxão"),
    c("Sivir", "su E bloquea el gancho", "her E blocks the hook", "o E bloqueia o puxão"),
  ],
  Brand: [magicShield("Kassadin"), range("Xerath")],
  Braum: [
    c("Brand", "su daño en área no lo frena el escudo", "area damage goes around the shield", "o dano em área contorna o escudo"),
    c("Zyra", "sus plantas atacan por los costados del escudo", "her plants hit around the shield", "as plantas atacam pelos lados do escudo"),
  ],
  Briar: [
    c("Warwick", "su E le reduce el daño y la asusta cuando entra", "his E cuts her damage and fears her on entry", "o E reduz o dano dela e a assusta na entrada"),
    c("Nocturne", "su W (Velo de las Sombras) bloquea su aturdimiento", "his W (Shroud of Darkness) blocks her stun", "o W (Manto da Escuridão) bloqueia o atordoamento"),
  ],
  Caitlyn: [
    c("Samira", "su W bloquea su R y gana los todo o nada", "her W blocks the R and wins all-ins", "o W bloqueia o R e vence os all-ins"),
    c("Sivir", "su E bloquea su R y sus redes", "her E blocks the R and nets", "o E bloqueia o R e as redes"),
  ],
  Camille: [jaxE, poppyW("su gancho (E)", "her hookshot (E)", "o gancho (E)")],
  Cassiopeia: [fizzE("su R", "her R", "o R dela"), kassR],
  Chogath: [trueDmg("Vayne"), trueDmg("Fiora")],
  Corki: [windWall("sus misiles", "his missiles", "os mísseis"), fizzE("su daño al entrar", "his damage on entry", "o dano na entrada")],
  Darius: [
    c("Vayne", "le mantiene fuera del alcance de su E", "kites him outside his E pull", "mantém fora do alcance do E"),
    kite("Quinn"),
  ],
  Diana: [lissR, kassR],
  Draven: [range("Caitlyn")],
  DrMundo: [trueDmg("Vayne"), trueDmg("Fiora")],
  Ekko: [galioW, lissR],
  Elise: [jaxE, olafR("su capullo", "her cocoon", "o casulo dela")],
  Evelynn: [
    c("RekSai", "su sentido sísmico la detecta aunque esté oculta", "Tremor Sense finds her while camouflaged", "o sentido sísmico a encontra mesmo camuflada"),
    olafR("su encanto", "her charm", "o encanto dela"),
  ],
  Ezreal: [early("Draven"), c("Samira", "su W bloquea sus Q", "her W blocks his Q", "o W bloqueia os Q dele")],
  Fiddlesticks: [olafR("su miedo", "his fear", "o medo dele"), c("Rammus", "su provocación corta su drenaje (W)", "his taunt cuts the drain (W)", "a provocação corta o dreno (W)")],
  Fiora: [
    c("Teemo", "su ceguera le anula los golpes", "his blind cancels her attacks", "a cegueira anula os ataques dela"),
    c("Kennen", "la castiga desde lejos con daño mágico", "punishes her from range with magic damage", "pune de longe com dano mágico"),
  ],
  Fizz: [galioW, lissR],
  Galio: [
    c("Zed", "su daño físico se salta la defensa mágica de Galio", "physical damage skips Galio's magic defense", "o dano físico ignora a defesa mágica do Galio"),
    c("Talon", "su daño físico se salta la defensa mágica de Galio", "physical damage skips Galio's magic defense", "o dano físico ignora a defesa mágica do Galio"),
  ],
  Gangplank: [
    c("Irelia", "le cae encima antes de que juegue sus barriles", "dives him before he sets up barrels", "cai em cima antes dos barris"),
    early("Darius"),
  ],
  Garen: [
    c("Vayne", "le mantiene a distancia y le pega daño verdadero", "kites him and deals true damage", "mantém distância e causa dano verdadeiro"),
    c("Teemo", "le castiga desde lejos y su ceguera le corta la Q", "pokes from range and the blind cancels his Q", "pune de longe e a cegueira corta o Q"),
  ],
  Gnar: [
    c("Irelia", "llega encima con sus Q aunque se aleje", "reaches him with Q resets as he kites", "alcança com os Q mesmo quando ele recua"),
    c("Camille", "le atrapa con su E en cualquier forma", "hooks onto him in either form", "pega com o E em qualquer forma"),
  ],
  Gragas: [olafR("su empujón", "his knockback", "o empurrão dele")],
  Graves: [rammusW, c("Jax", "su E esquiva sus disparos", "his E dodges his shots", "o E esquiva os tiros")],
  Gwen: [
    c("Jax", "su E reduce el daño de sus tijeras", "his E reduces her scissor damage", "o E reduz o dano das tesouras"),
    c("Darius", "le gana el uno contra uno y la saca de su niebla con la E", "wins the duel and pulls her out of the mist", "vence o duelo e a tira da névoa com o E"),
  ],
  Hecarim: [poppyW("su carga", "his charge", "a investida dele"), c("Jax", "le aturde con la E cuando carga", "stuns him with E when he charges", "atordoa com o E quando ele avança")],
  Heimerdinger: [c("Kassadin", "salta sobre sus torretas con la R", "blinks over his turrets with R", "pula as torres com o R")],
  Hwei: [fizzE("sus hechizos", "his spells", "os feitiços dele"), early("Zed")],
  Illaoi: [
    c("Vayne", "esquiva sus tentáculos y la castiga desde lejos", "dodges her tentacles and kites", "esquiva os tentáculos e mantém distância"),
    c("Kennen", "la castiga desde lejos y no deja que la E la alcance", "pokes from range out of her E", "pune de longe fora do E dela"),
  ],
  Irelia: [poppyW("sus dashes", "her dashes", "os avanços dela"), jaxE],
  Ivern: [invade("LeeSin"), invade("Rengar")],
  Janna: [hookSquishy, pykeHook],
  JarvanIV: [poppyW("su combo E-Q", "his E-Q combo", "o combo E-Q"), olafR("su derribo", "his knock-up", "o arremesso dele")],
  Jax: [armor("Malphite"), c("Kennen", "le pega con daño mágico que su E no esquiva", "magic damage his E can't dodge", "dano mágico que o E não esquiva")],
  Jayce: [armor("Malphite")],
  Jhin: [
    c("Samira", "su W bloquea su R", "her W blocks his R", "o W bloqueia o R dele"),
    c("Sivir", "su E bloquea su W y su R", "her E blocks his W and R", "o E bloqueia o W e o R dele"),
  ],
  Jinx: [early("Draven"), c("Samira", "su W bloquea su cohete y llega encima", "her W blocks the rocket and she dives in", "o W bloqueia o foguete e ela entra")],
  Kaisa: [range("Caitlyn"), early("Draven")],
  Kalista: [c("Caitlyn", "sus trampas la frenan al saltar", "her traps stop the hops", "as armadilhas seguram os pulos")],
  Karma: [hookSquishy, pykeHook],
  Karthus: [fizzE("su daño", "his damage", "o dano dele"), kassR],
  Kassadin: [early("Talon"), early("Pantheon")],
  Katarina: [lissR, galioW, c("Malzahar", "su R corta la de ella", "his R cancels hers", "o R dele cancela o dela")],
  Kayle: [early("Darius"), early("Renekton")],
  Kayn: [rammusW, c("LeeSin", "le roba la jungla antes de su transformación", "steals his jungle before he transforms", "rouba a selva antes da transformação")],
  Kennen: [galioW, early("Pantheon")],
  Khazix: [rammusW, invade("LeeSin")],
  Kindred: [invade("LeeSin"), c("Khazix", "la caza cuando sale sola por sus marcas", "hunts her when she goes alone for marks", "a caça quando sai sozinha atrás das marcas")],
  Kled: [armor("Malphite"), c("Teemo", "le castiga desde lejos y su ceguera le corta los golpes", "pokes from range and blinds his attacks", "pune de longe e cega os ataques")],
  KogMaw: [early("Draven"), range("Caitlyn")],
  KSante: [trueDmg("Vayne"), trueDmg("Fiora")],
  Leblanc: [galioW, magicShield("Kassadin")],
  LeeSin: [armor("Rammus"), poppyW("su segunda Q", "his second Q", "o segundo Q dele")],
  Leona: [blackShield, c("Janna", "su Q y su R cortan su entrada", "her Q and R cancel her engage", "o Q e o R cancelam o engage")],
  Lillia: [olafR("su sueño", "her sleep", "o sono dela")],
  Lissandra: [range("Xerath")],
  Lucian: [range("Caitlyn")],
  Lulu: [hookSquishy, c("Leona", "la atrapa antes de que use su polimorfo", "locks her down before she polymorphs", "prende antes do polimorfo")],
  Lux: [fizzE("su atadura", "her bind", "o enraizamento dela"), windWall("su atadura y su E", "her bind and E", "o enraizamento e o E dela")],
  Malphite: [
    c("Kennen", "su daño mágico ignora su armadura", "magic damage ignores his armor", "o dano mágico ignora a armadura"),
    c("Mordekaiser", "su daño mágico ignora su armadura", "magic damage ignores his armor", "o dano mágico ignora a armadura"),
  ],
  Malzahar: [magicShield("Kassadin"), early("Zed")],
  Maokai: [trueDmg("Vayne"), trueDmg("Fiora")],
  MasterYi: [rammusW, jaxE],
  Mel: [
    fizzE("su daño sin darle proyectiles para reflejar", "her damage without giving projectiles to reflect", "o dano sem dar projéteis para refletir"),
    c("Kassadin", "su daño no son proyectiles y su R la alcanza", "no projectiles to reflect and R catches her", "sem projéteis para refletir e o R a alcança"),
  ],
  Milio: [hookSquishy, pykeHook],
  MissFortune: [
    c("Samira", "su W bloquea su R", "her W blocks the R", "o W bloqueia o R"),
    c("Sivir", "su E bloquea su Q y su R", "her E blocks the Q and R", "o E bloqueia o Q e o R"),
  ],
  MonkeyKing: [jaxE, poppyW("su E", "his E", "o E dele")],
  Mordekaiser: [kite("Vayne"), kite("Kayle")],
  Morgana: [
    c("Brand", "la castiga con daño en área que su escudo no frena", "area damage her shield doesn't stop", "dano em área que o escudo não segura"),
    range("Xerath"),
  ],
  Naafiri: [lissR, malzR],
  Nami: [hookSquishy, pykeHook],
  Nasus: [
    c("Teemo", "le castiga desde lejos y no le deja cargar la Q", "pokes from range and denies his Q stacks", "pune de longe e não deixa acumular o Q"),
    kite("Vayne"),
  ],
  Nautilus: [
    c("Morgana", "su escudo negro bloquea su gancho", "Black Shield blocks his hook", "o Escudo Negro bloqueia o gancho"),
    c("Sivir", "su E bloquea su gancho y su R", "her E blocks his hook and R", "o E bloqueia o gancho e o R"),
  ],
  Neeko: [fizzE("su raíz", "her root", "a raiz dela"), windWall("su raíz", "her root", "a raiz dela")],
  Nidalee: [
    c("Warwick", "la persigue en cuanto pierde vida", "hunts her as soon as she's low", "a persegue quando ela perde vida"),
    armor("Rammus"),
  ],
  Nilah: [range("Caitlyn")],
  Nocturne: [jaxE, rammusW],
  Nunu: [invade("LeeSin")],
  Olaf: [rammusW, jaxE],
  Orianna: [fizzE("su R", "her R", "o R dela"), early("Zed")],
  Ornn: [trueDmg("Vayne"), trueDmg("Fiora")],
  Pantheon: [armor("Malphite")],
  Poppy: [kite("Vayne"), c("Mordekaiser", "su daño mágico ignora su armadura", "magic damage ignores her armor", "o dano mágico ignora a armadura")],
  Pyke: [c("Morgana", "su escudo negro bloquea su gancho", "Black Shield blocks his hook", "o Escudo Negro bloqueia o gancho")],
  Qiyana: [lissR, malzR],
  Quinn: [armor("Malphite"), poppyW("su salto (E)", "her vault (E)", "o salto (E) dela")],
  Rakan: [c("Janna", "su Q corta su entrada", "her Q cancels his engage", "o Q cancela o engage"), blackShield],
  Rammus: [c("Lillia", "su daño mágico ignora su armadura", "magic damage ignores his armor", "o dano mágico ignora a armadura")],
  RekSai: [armor("Rammus")],
  Rell: [blackShield, c("Janna", "su Q y su R cortan su entrada", "her Q and R cancel her engage", "o Q e o R cancelam o engage")],
  Renata: [hookSquishy],
  Renekton: [kite("Quinn"), kite("Vayne")],
  Rengar: [poppyW("su salto", "his leap", "o salto dele"), armor("Rammus")],
  Riven: [
    poppyW("sus dashes", "her dashes", "os avanços dela"),
    c("Renekton", "le gana los intercambios cortos", "wins the short trades", "vence as trocas curtas"),
  ],
  Rumble: [galioW],
  Ryze: [early("Talon")],
  Samira: [
    c("Caitlyn", "la castiga desde lejos y sus trampas la frenan al entrar", "pokes from range and traps stop her dive", "pune de longe e as armadilhas seguram a entrada"),
    c("Janna", "su R corta la de Samira", "her R cancels Samira's", "o R dela cancela o da Samira"),
  ],
  Sejuani: [olafR("su congelamiento", "her freeze", "o congelamento dela")],
  Senna: [hookSquishy, pykeHook],
  Seraphine: [hookSquishy],
  Sett: [kite("Vayne"), kite("Quinn")],
  Shaco: [c("RekSai", "su sentido sísmico le detecta aunque esté invisible", "Tremor Sense finds him while invisible", "o sentido sísmico o encontra invisível")],
  Shen: [
    c("Darius", "le gana el uno contra uno", "wins the duel", "vence o duelo"),
    c("Gangplank", "le castiga desde lejos con barriles", "pokes him from range with barrels", "pune de longe com barris"),
  ],
  Shyvana: [early("LeeSin")],
  Singed: [c("Teemo", "le castiga desde lejos sin perseguirle", "pokes him without chasing", "pune de longe sem perseguir")],
  Sion: [trueDmg("Vayne"), trueDmg("Fiora")],
  Sivir: [early("Draven"), range("Caitlyn")],
  Skarner: [olafR("su R", "his R", "o R dele"), blackShield],
  Smolder: [early("Draven"), range("Caitlyn")],
  Sona: [hookSquishy, pykeHook],
  Soraka: [hookSquishy],
  Swain: [range("Xerath")],
  Sylas: [galioW],
  Syndra: [fizzE("su R", "her R", "o R dela"), windWall("sus esferas", "her spheres", "as esferas dela")],
  TahmKench: [trueDmg("Vayne"), trueDmg("Fiora")],
  Taliyah: [fizzE("sus rocas", "her stones", "as pedras dela")],
  Talon: [malzR, lissR],
  Taric: [
    c("Brand", "le castiga con daño en área", "punishes him with area damage", "pune com dano em área"),
    c("Morgana", "su escudo negro bloquea su aturdimiento", "Black Shield blocks his stun", "o Escudo Negro bloqueia o atordoamento"),
  ],
  Teemo: [early("Pantheon"), c("Irelia", "le cae encima con sus Q", "dives him with her Q resets", "cai em cima com os Q")],
  Thresh: [
    c("Morgana", "su escudo negro bloquea su gancho", "Black Shield blocks his hook", "o Escudo Negro bloqueia o gancho"),
    c("Sivir", "su E bloquea su gancho", "her E blocks his hook", "o E bloqueia o gancho"),
  ],
  Tristana: [range("Caitlyn"), early("Draven")],
  Trundle: [kite("Kennen")],
  Tryndamere: [
    c("Malphite", "su armadura y su R le frenan", "armor and R stop him", "a armadura e o R o seguram"),
    c("Teemo", "su ceguera le apaga los golpes", "his blind shuts down his attacks", "a cegueira anula os ataques"),
    jaxE,
  ],
  TwistedFate: [c("Talon", "le castiga cuando se va con la R", "punishes him when he roams with R", "pune quando ele roda com o R")],
  Twitch: [range("Caitlyn"), early("Draven")],
  Udyr: [rammusW],
  Urgot: [trueDmg("Fiora"), kite("Vayne")],
  Varus: [
    c("Samira", "su W bloquea su R y sus flechas", "her W blocks his R and arrows", "o W bloqueia o R e as flechas"),
    c("Sivir", "su E bloquea su R", "her E blocks his R", "o E bloqueia o R"),
  ],
  Vayne: [range("Caitlyn"), early("Draven")],
  Veigar: [
    c("Katarina", "esquiva su jaula con la E (Shunpo)", "dodges his cage with E (Shunpo)", "esquiva a jaula com o E (Shunpo)"),
    fizzE("su jaula", "his cage", "a jaula dele"),
    c("Kassadin", "salta la jaula con la R y su escudo mágico absorbe el combo", "blinks out of the cage and soaks the combo", "sai da jaula com o R e absorve o combo"),
  ],
  Velkoz: [fizzE("su R", "his R", "o R dele"), windWall("su Q y su W", "his Q and W", "o Q e o W dele")],
  Vex: [range("Xerath")],
  Vi: [poppyW("su Q", "her Q", "o Q dela"), jaxE],
  Viego: [rammusW, jaxE],
  Viktor: [fizzE("su R", "his R", "o R dele"), early("Zed")],
  Vladimir: [early("Talon")],
  Volibear: [kite("Vayne"), kite("Quinn")],
  Warwick: [rammusW, jaxE],
  Xayah: [early("Draven"), range("Caitlyn")],
  Xerath: [
    c("Fizz", "le cae encima con la E", "jumps on him with E", "cai em cima com o E"),
    kassR,
  ],
  XinZhao: [poppyW("su E", "his E", "o E dele"), rammusW],
  Yasuo: [
    c("Malphite", "su R le atrapa y su armadura le apaga el daño", "his R catches him and armor shuts his damage", "o R o prende e a armadura anula o dano"),
    c("Renekton", "le gana los intercambios cortos", "wins the short trades", "vence as trocas curtas"),
  ],
  Yone: [
    c("Malphite", "su R le atrapa y su armadura le apaga el daño", "his R catches him and armor shuts his damage", "o R o prende e a armadura anula o dano"),
    c("Renekton", "le gana los intercambios cortos", "wins the short trades", "vence as trocas curtas"),
  ],
  Yorick: [
    c("Fiora", "mata a sus necrófagos y le gana el duelo", "clears his ghouls and wins the duel", "mata os carniçais e vence o duelo"),
    c("Irelia", "sus Q se reinician con los necrófagos", "her Q resets on his ghouls", "o Q dela reinicia nos carniçais"),
  ],
  Yuumi: [c("Blitzcrank", "engancha a su tirador cuando ella se separa", "hooks her carry when she detaches", "puxa o atirador quando ela se solta")],
  Zac: [poppyW("su salto", "his leap", "o salto dele")],
  Zed: [lissR, malzR],
  Zeri: [early("Draven"), range("Caitlyn")],
  Ziggs: [fizzE("sus bombas", "his bombs", "as bombas dele"), kassR],
  Zilean: [hookSquishy],
  Zoe: [fizzE("su burbuja", "her bubble", "a bolha dela"), windWall("su burbuja y su Q", "her bubble and Q", "a bolha e o Q dela")],
  Zyra: [hookSquishy],
};
