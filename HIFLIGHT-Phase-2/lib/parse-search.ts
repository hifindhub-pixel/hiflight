// Comprend une phrase de recherche courante (« vols depuis Montpellier vers Oran le 27 décembre ») sans IA :
// instantané, gratuit et précis. L'IA ne sert qu'en secours quand la phrase est inhabituelle.
export type ParsedSearch = {
  origin: string; destination: string; anywhere: boolean;
  month: string; date: string; stops: 0 | 1 | null; max_price: number | null; stay: string; weekend: boolean; one_way?: boolean; other_origin?: string;
};

const MONTHS = ["janvier", "fevrier", "mars", "avril", "mai", "juin", "juillet", "aout", "septembre", "octobre", "novembre", "decembre"];
const norm = (v: string) => v
  .replace(/<[^>]*>/g, " ")
  .replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, " ")
  // « Bonjour, … » : la virgule d'une salutation n'est pas celle d'une liste
  .replace(/^\s*(?:(?:bonjour|bonsoir|salut|coucou|hello|hey|slt|bjr)(?=[\s,!.])[\s,!.]*)+(?=\S)/i, "")
  // « Alger, Oran ou Constantine » : la virgule d'une liste devient « et » pour garder chaque destination
  .replace(/,\s*(?=[^,]+?\s(?:ou|et)\s)/g, " et ")
  .normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[’`´]/g, "'")
  .replace(/\ba\/r\b/g, " aller-retour ").replace(/(?<=\p{L})\/(?=\p{L})/gu, " ")
  .replace(/\.(?!\d)/g, " ").replace(/[,;!?:()"«»\[\]{}*_|]/g, " ").replace(/\s+/g, " ").trim();
/** Le jour en France : après minuit à Paris, l'heure universelle est encore la veille. */
export const todayInFrance = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Paris" }).format(new Date());
const pad = (n: number) => String(n).padStart(2, "0");
const addDays = (iso: string, n: number) => { const d = new Date(`${iso}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const WEEKDAYS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
const NUMBERS: Record<string, number> = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, quinze: 15, vingt: 20 };
/** Ce qui peut suivre un nombre de voyageurs (« pour 2 depuis Lyon ») sans en faire autre chose (« pour 2 semaines », « à 4 h »). */
const PEOPLE_END = "(?=\\s|$)(?!\\s+(?:\\d|jours?|nuits?|semaines?|mois|h|heures?|€|euros?|eur|ans?|etoiles?|km|escales?|villes?|destinations?|pays|personnes?|adultes?|enfants?|passagers?|voyageurs?|pers|pax|billets?|places?|amis?|bebes?|janvier|fevrier|mars|avril|mai|juin|juillet|aout|septembre|octobre|novembre|decembre)(?:\\s|$))";
/** Formes courtes et tournures courantes ramenées à une forme simple avant la lecture. */
function simplify(t: string) {
  const sub: [RegExp, string][] = [
    // Mois abrégés (« 27 dec », « en janv »)
    [/(?<=\s(?:\d{1,2}(?:er)?|en|fin|debut|mi|mi-))\s+(janv|janvi|fevr?|avr|juil|sept?|oct|nov|dec|decem)(?=\s)/g, " $1"],
    // Noms composés qui contiennent un mot de liaison
    [/\spointe a pitre\s/g, " pointe-a-pitre "], [/\sport au prince\s/g, " port-au-prince "], [/\saix en provence\s/g, " aix-en-provence "],
    [/\sapres demain\s/g, " apres-demain "], [/\saujourd hui\s/g, " aujourd'hui "],
    [/\s(\d{1,2}) ?j(?=\s)/g, " $1 jours"],
    [/\s(?:(deux|trois|quatre|cinq|six|sept|huit|neuf) )?(cents?|mille) (?=euros?|balles)/g, " $1$2 "],
    [/\s(?:pour |a )?(?:la )?(?:st|saint)[- ]valentin(?=\s)/g, " le 14 fevrier"],
    // Politesse
    [/\s(?:svp|stp|merci(?: beaucoup| d'avance| bien)?|s'il (?:te|vous) plait|please|bonjour|bonsoir|salut|coucou|hello|hey)(?=\s)/g, " "],
    [/\s(?:trouve[sz]?|trouver|cherche[sz]?|donne[sz]?|montre[sz]?|propose[sz]?|dis|faut)[- ]moi(?=\s)/g, " "],
    // « au départ d'Ajaccio »
    [/(?<=\s(?:depart|partance|partant|partir)) d'(?=\p{L})/gu, " de "],
    [/\s(?:est-ce que )?(?:tu as|t'as|as-tu|vous avez|avez-vous|y a|il y a) (?:des |un |une |encore des )(?=vols?|billets?)/g, " "],
    // Départ et destination en phrase
    [/\s(?:je|on|nous) (?:pars|part|partons|partirai|partirais|decolle) (?:de|d'|depuis)\s*/g, " depuis "],
    [/\s(?:j'habite|je vis|je suis|on habite|on est|nous sommes|je reside|habitant) (?:a|au|aux|en|sur|vers)\s/g, " depuis "],
    [/\s(?:et |puis )?(?:je|j'|on|nous|il|elle|mon \p{L}+|ma \p{L}+) ?(?:veux|veut|voudrais|voudrait|voulons|aimerais|aimerait|souhaite|souhaiterais|compte|vais|dois|doit) (?:aller|partir|me rendre|voyager|rentrer|retourner|m'envoler|un vol|un billet|prendre un vol|prendre l'avion)? ?(?:a|au|aux|en|pour|vers|sur|direction)\s/gu, " vers "],
    [/\s(?:un |une |d'un |l')?(?:hotel|hebergement|logement|chambre|airbnb)(?=\s)/g, " vol "],
    [/\s(?:pour|pendant) les vacances(?: scolaires)?(?! d)(?=\s)/g, " "],
    // Phrases d'intention : « je voudrais partir de Bordeaux pour aller à Oran », « on veut aller de Lille à… »
    [/\s(?:(?:je|on|nous|il|elle) (?:veux|veut|voudrais|voudrait|voulons|aimerais|souhaite|souhaiterais|dois|vais|compte) )?(?:partir|decoller|m'envoler|s'envoler|voyager|aller|prendre l'avion) (?:depuis\s|de\s|d')\s*/g, " depuis "],
    [/\s(?:pour |et |puis )?(?:aller|partir|voyager|me rendre|nous rendre|m'envoler|s'envoler|atterrir) (?:a|au|aux|en|vers|pour|sur)\s/g, " vers "],
    // « le sud de l'Espagne », « au nord de l'Italie » : on cherche dans le pays
    [/\s(?:le |la |au |dans le |dans la )?(?:nord|sud|est|ouest|centre|cote|sud-est|sud-ouest|nord-est|nord-ouest) (?:de la |de l'|du |des |de )(?=\p{L})/gu, " vers "],
    // Questions et précisions sans effet sur la recherche
    [/^\s*(?:est-ce qu'il y a|est ce qu'il y a|est-ce qu'il existe|il y a|y a-t-il|y'a|ya|existe-t-il|auriez-vous|avez-vous|as-tu|t'as) /, " "],
    [/^\s*pour (?:mes|ma|mon|nos|notre|leur|leurs|un|une) \p{L}+(?: et (?:mes|ma|mon|moi|\p{L}+))?(?=\s)/u, " "],
    [/\s(?:pour|avec) (?:\d{1,2}|deux|trois|quatre|cinq|six) (?:personnes?|adultes?|enfants?|passagers?|voyageurs?)(?: et (?:\d{1,2}|un|une|deux|trois) (?:enfants?|bebes?))?(?=\s)/g, " "],
    // « à partir du 10 mars », « vers le 10 mars », « dès le 10 » : une date, pas un lieu
    [/\s(?:a partir|a compter|des|vers|autour|aux alentours|environ|jusqu'a partir) (?:du|le) (?=\d)/g, " le "], [/\sa partir de (?=demain|apres-demain|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)/g, " "],
    // « Rome en mars pour 2 », « on est 4 », « à 3 » : un nombre de voyageurs, pas une destination
    [new RegExp(`\\s(?:(?:on est|on sera|on part|nous sommes|nous serons|on est a|on sera a|on part a) (?:a )?|pour |a )(?:[2-9]|deux|trois|quatre|cinq|six|sept|huit|neuf)${PEOPLE_END}`, "g"), " "],
    [/\s(?:(?:pour |avec )?moi et |avec |pour )(?:ma|mon|mes|nos|notre) (?:femme|mari|copine|copain|conjointe?|epouse|epoux|cherie?|compagne|compagnon|fiancee?|famille|parents|amis|potes|copains|copines|collegues|enfants?|fils|filles?|mere|pere|frere|soeur|bebe)(?: et (?:(?:mes |nos |notre |mon |ma )?(?:\d |un |deux |trois |quatre )?(?:petits? )?(?:enfants?|bebes?|fils|filles?|parents|amis)|moi))*(?=\s)/g, " "],
    [/^\s*(?:mon|ma|mes) \p{L}+ et moi(?=\s)/u, " "],
    [/\s(?:avec |et )?(?:un |une |mon |ma |mes )?(?:bebes?|enfants?|nourrissons?|bambins?)(?=\s)/g, " "],
    [/\s(?:\+\s?|avec |et )?(?:une |un |des )?(?:bagages?|valises?)(?: en soute| cabine| en cabine)?(?=\s)/g, " "],
    [/\s\+(?=\s)/g, " "], [/\s(?:en famille|entre amis|en couple|tout seul|toute seule|seul|seule)(?=\s)/g, " "],
    // Questions sur le prix
    [/^\s*(?:c'est |ca fait |ca coute )?combien (?:coute |coutent |ca coute |pour |est |c'est )?/, " "],
    [/^\s*(?:quel|quelle) (?:est|sont|serait) (?:le |les )?(?:prix|tarifs?|cout)(?: (?:d'|de |du |pour ))?/, " "],
    [/^\s*(?:tu |vous )?(?:peux|peut|pouvez|pourrais|pourriez) (?:tu |vous )?(?:me |m')?(?:trouver|chercher|donner|dire|proposer|montrer)\s/, " "],
    [/\s(?:j'?veux|jveux|j'voudrais|chui|jsuis)\s/g, " je veux "],
  ];
  for (const [re, to] of sub) t = t.replace(re, to);
  t = t.replace(/\s(deux|trois|quatre|cinq|six|sept|huit|neuf)?(cents?|mille) (?=euros?|balles)/g, (_, n: string | undefined, u: string) => ` ${(n ? NUMBERS[n] : 1) * (u === "mille" ? 1000 : 100)} `);
  const fullMonth: Record<string, string> = { janv: "janvier", janvi: "janvier", fev: "fevrier", fevr: "fevrier", avr: "avril", juil: "juillet", sep: "septembre", sept: "septembre", oct: "octobre", nov: "novembre", dec: "decembre", decem: "decembre" };
  t = t.replace(/(?<=\s(?:\d{1,2}(?:er)?|en|fin|debut|mi|mi-) )(janv|janvi|fevr?|avr|juil|sept?|oct|nov|dec|decem)(?=\s)/g, (m) => fullMonth[m] || m);
  return t;
}

/** Année du prochain jour/mois à venir (un 27 décembre déjà passé devient celui de l'an prochain). */
function upcoming(day: number, month: number, today: string, year?: number) {
  const y = year ?? Number(today.slice(0, 4));
  let iso = `${y}-${pad(month)}-${pad(day)}`;
  if (!year && iso < today) iso = `${y + 1}-${pad(month)}-${pad(day)}`;
  const d = new Date(`${iso}T12:00:00Z`);
  return d.getUTCDate() === day ? iso : "";
}

const STOP = "vers|pour|direction|destination|a|au|aux|en|le|la|les|l'|du|dans|avec|sans|direct|budget|pas|moins|max|maximum|depuis|week-end|weekend|semaine|semaines|\\d";

const NOISE_WORDS = "le meilleur prix|meilleurs? prix|meilleurs? tarifs?|tarifs?|prix|les moins chers|moins chers|le prix|le moins cher possible|moins cher possible|possible|uniquement|seulement|combien|svp|stp|s'il te plait|s'il vous plait|pour moi|please|i|want|wanna|need|fly|flight|flights|ticket|tickets|cheap|cheapest|looking|find|please|book|quiero|busco|vuelo|vuelos|barato|je|j'|tu|on|veux|voudrais|voudrait|souhaite|aimerais|cherche|chercher|recherche|rechercher|trouve|trouver|donne|moi|me|un|une|des|du|de|d'|vol|vols|billet|billets|avion|avions|partir|aller|voyager|voyage|pas cher|pas chers|moins cher|le moins cher|svp|stp|s'il te plait|s'il vous plait|merci|bonjour|salut|hello|avec|budget|cet|cette|ce|mon|ma|mes|ete|hiver|semaines?|week-?ends?|euros?|eur|simple|retour|aller-retour|allers-retours|a\/r|ar|au depart de|a destination de|depart|destination|\d+";
const NOISE = new RegExp(`(?<![\\p{L}\\d-])(?:${NOISE_WORDS})(?![\\p{L}\\d-])`, "gu");
/** Retire les mots de remplissage au début et à la fin seulement (« Rio de Janeiro » et « La Rochelle » restent intacts). */
const trimNoise = (v: string) => {
  let x = ` ${v.replace(/(?<![\p{L}-])[jd]'(?=\p{L})/gu, "")} `, prev = "";
  const lead = new RegExp(`^\\s*(?:${NOISE_WORDS})(?=\\s)`, "u");
  const tail = new RegExp(`(?<=\\s)(?:${NOISE_WORDS})\\s*$`, "u");
  while (x !== prev) { prev = x; x = x.replace(lead, " ").replace(tail, " "); }
  return x.replace(/\s+/g, " ").trim();
};

/** Voyageurs cités : « 2 adultes et 1 enfant » -> « 21 », « on est 4 » -> « 4 », « en couple » -> « 2 ». Vide si rien n'est dit. */
export function readPassengers(input: string): string {
  const t = ` ${norm(input)} `;
  const N = "(\\d|un|une|deux|trois|quatre|cinq|six|sept|huit|neuf)";
  const num = (re: string) => { const m = t.match(new RegExp(re)); return m ? Number(m[1]) || NUMBERS[m[1]] || 0 : 0; };
  let adults = num(`\\s${N} adultes?(?=\\s)`);
  let children = num(`\\s${N} (?:petits? |jeunes? )?enfants?(?=\\s)`) || (/\s(?:mon|ma|notre) (?:fils|fille|enfant)(?=\s)/.test(t) && !/^\s(?:mon|ma) (?:fils|fille)/.test(t) ? 1 : 0);
  let infants = num(`\\s${N} (?:bebes?|nourrissons?)(?=\\s)`) || (/\s(?:avec )?(?:mon|notre) bebe(?=\s)/.test(t) ? 1 : 0);
  const people = num(`\\s${N} (?:personnes?|passagers?|voyageurs?|pers|pax|billets?|places?|amis?)(?=\\s)`) || num(`\\s(?:on est|on sera|on part|nous sommes|nous serons|on est a) (?:a )?${N}(?=\\s(?!jours?|nuits?|semaines?|h ))`) || num(`\\s(?:pour|(?<!\\s\\d{1,2} )a) (?!une? )${N}${PEOPLE_END}`);
  if (!adults && people) adults = /\s\S+ amis?(?=\s)/.test(t) && !/personnes?|billets?|places?/.test(t) ? people + 1 : Math.max(1, people - (/personnes?|on est|nous sommes/.test(t) ? children + infants : 0));
  if (!adults && /\s(?:en couple|en amoureux|a deux|(?:avec|moi et) (?:ma|mon) (?:femme|mari|copine|copain|conjointe?|epouse|epoux|cherie?|compagne|compagnon|fiancee?))(?=\s)/.test(t)) adults = 2;
  if (!adults && !children && !infants) return "";
  adults = Math.min(9, Math.max(1, adults)); children = Math.min(8, 9 - adults, children); infants = Math.min(adults, infants);
  return infants ? `${adults}${children}${infants}` : children ? `${adults}${children}` : `${adults}`;
}

/** Date ou mois cités dans une phrase (sert aussi quand l'IA a compris le reste). */
export function extractWhen(input: string, today = todayInFrance()) {
  const r = parseSearch(`depuis x vers y ${input}`, today);
  return r ? { date: r.date, month: r.month } : { date: "", month: "" };
}

const EN_ES_MONTHS: Record<string, string> = {
  january: "janvier", february: "fevrier", march: "mars", april: "avril", may: "mai", june: "juin", july: "juillet", august: "aout", september: "septembre", october: "octobre", november: "novembre", december: "decembre",
  enero: "janvier", febrero: "fevrier", marzo: "mars", abril: "avril", mayo: "mai", junio: "juin", julio: "juillet", agosto: "aout", septiembre: "septembre", setiembre: "septembre", octubre: "octobre", noviembre: "novembre", diciembre: "decembre",
};
/** Comprend aussi les phrases simples en anglais et en espagnol en les ramenant au français. */
function toFrench(input: string) {
  const english = /\b(?:from|to)\b/.test(input);
  let t = ` ${input} `;
  const monthRe = Object.keys(EN_ES_MONTHS).join("|");
  t = t.replace(new RegExp(`\\s(${monthRe})\\s+(\\d{1,2})(?:st|nd|rd|th)?(?=\\s)`, "g"), (_, m: string, d: string) => ` ${d} ${EN_ES_MONTHS[m]}`);
  t = t.replace(new RegExp(`\\b(${monthRe})\\b`, "g"), (_, m: string) => EN_ES_MONTHS[m]);
  const map: [RegExp, string][] = [
    [/\b(?:from|desde)\b/g, "depuis"], [/\b(?:to|towards?|hacia|hasta|para)\b/g, "vers"],
    [/\b(?:tomorrow|manana)\b/g, "demain"], [/\b(?:non-?stop|directo|directos)\b/g, "direct"],
    [/\b(?:under|below|less than|menos de|hasta un maximo de)\s+(?=\d)/g, "moins de "], [/\b(?:dollars?|usd)\b/g, "euros"],
    [/\b(?:in|en)\s+(?=(?:janvier|fevrier|mars|avril|mai|juin|juillet|aout|septembre|octobre|novembre|decembre)\b)/g, "en "],
    [/\b(?:one way|solo ida|only outbound)\b/g, "aller simple"], [/\b(?:round trip|ida y vuelta)\b/g, "aller-retour"],
    [/\b(?:a week|una semana)(?![\p{L}-])/gu, "une semaine"], [/(?<![\p{L}-])(?:weeks?|semanas?)(?![\p{L}-])/gu, "semaines"],
  ];
  for (const [re, to] of map) t = t.replace(re, to);
  // Phrase anglaise : on retire les mots de remplissage qui gêneraient la lecture (« a cheap flight », « on March 3 »).
  if (english) {
    t = ` ${t} `.replace(/\s(?:i'd|i|want|wanna|need|looking|for|please|book|find|a|an|the|on|cheap|cheapest|flights?|tickets?)(?=\s)/g, " ").replace(/\btwo\b/g, "2").replace(/\bthree\b/g, "3");
  }
  return t.replace(/\s+/g, " ").trim();
}

export function parseSearch(input: string, today = todayInFrance(), out?: { dest_only?: string; rest?: string; leftover?: string; base?: Omit<ParsedSearch, "origin" | "destination" | "anywhere"> }): ParsedSearch | null {
  let t = simplify(` ${toFrench(norm(input))} `);
  let date = "", month = "";

  // « aller le 3 mars retour le 10 », « du 3 mars au 10 », « 3-10 mars » ramenés à « du 3 mars au 10 mars »
  const MO = MONTHS.join("|"), DAY = `(\\d{1,2})(?:er)?(?: (${MO})|[\\/.](\\d{1,2})(?:[\\/.]\\d{2,4})?)?`;
  t = t.replace(new RegExp(`\\s(\\d{1,2}) ?- ?(\\d{1,2}) (${MO})(?=\\s)`, "g"), " du $1 au $2 $3");
  t = t.replace(new RegExp(`\\s(?:aller |depart |partir |partant |pars |part |depuis )?(?:le |du )?${DAY}(?: (?:et|puis|,|-))?(?: (?:je|on|nous|un|avec))?(?: (?:retour|revenir|reviens|revient|revenant|revenons|rentrer|rentre|rentrant|rentrons))(?: (?:le|au|vers le))? ${DAY}(?=\\s)|\\sdu ${DAY} au ${DAY}(?=\\s)`, "g"), (all: string, ...g: (string | undefined)[]) => {
    const [d1, m1, n1, d2, m2, n2] = g[0] ? g : g.slice(6);
    const a = m1 ? MONTHS.indexOf(m1) + 1 : Number(n1) || 0, b = m2 ? MONTHS.indexOf(m2) + 1 : Number(n2) || 0;
    if (!d1 || !d2 || (!a && !b)) return all;
    const from = a || (Number(d1) <= Number(d2) ? b : ((b + 10) % 12) + 1), to = b || (Number(d2) >= Number(d1) ? a : (a % 12) + 1);
    return from > 12 || to > 12 ? all : ` du ${Number(d1)} ${MONTHS[from - 1]} au ${Number(d2)} ${MONTHS[to - 1]}`;
  });
  // Dates d'aller et de retour : « du 10 au 17 mars », « du 28 février au 7 mars », « du 10/03 au 17/03 »
  let rangeStay = "";
  const span = t.match(new RegExp(`\\s(?:du|entre le|le) (\\d{1,2})(?:er)?(?: (${MONTHS.join("|")}))?(?: \\d{4})? (?:au|et le|a|retour le) (\\d{1,2})(?:er)? (${MONTHS.join("|")})(?: (\\d{4}))?(?=\\s)`));
  const spanNum = span ? null : t.match(/\s(?:du|le) (\d{1,2})[\/.-](\d{1,2})(?:[\/.-]\d{2,4})? (?:au|retour le) (\d{1,2})[\/.-](\d{1,2})(?:[\/.-]\d{2,4})?(?=\s)/);
  if (span || spanNum) {
    const [d1, m1, d2, m2] = span ? [Number(span[1]), MONTHS.indexOf(span[2] || span[4]) + 1, Number(span[3]), MONTHS.indexOf(span[4]) + 1] : [1, 2, 3, 4].map((i) => Number(spanNum![i]));
    const go = upcoming(d1, m1, today, span?.[5] && m1 <= m2 ? Number(span[5]) : undefined);
    const back = go ? upcoming(d2, m2, go) : "";
    const n = back ? Math.round((Date.parse(back) - Date.parse(go)) / 86400000) : 0;
    if (go) { date = go; if (n >= 1 && n <= 60) rangeStay = `${Math.max(1, n - 1)}-${n + 1}`; t = t.replace((span || spanNum)![0], " "); }
  }
  // « ce week-end », « le week-end prochain » : une vraie date, pas n'importe quel week-end de l'année
  const thisWe = date ? null : t.match(/\s(?:(ce|cet) week-?end(?! du)|(?:le )?week-?end prochain|le prochain week-?end)(?=\s)/);
  if (thisWe) {
    const dow = new Date(`${today}T12:00:00Z`).getUTCDay();
    date = dow === 6 && thisWe[1] ? today : addDays(today, ((5 - dow + 7) % 7) + (thisWe[1] || dow === 6 || dow === 0 ? 0 : 7));
    rangeStay = "1-3";
    t = t.replace(thisWe[0], " ");
  }

  // Date précise : « le 27 décembre », « 27/12 », « 27/12/2026 », « demain »
  const named = t.match(new RegExp(`\\s(?:le |du )?(\\d{1,2})(?:er)? (${MONTHS.join("|")})(?: (\\d{4}))?(?=\\s)`));
  const slash = t.match(/\s(?:le |du )?(\d{1,2})[\/.-](\d{1,2})(?:[\/.-](\d{2,4}))?(?=\s)/);
  if (date) { /* déjà lue */ } else if (named) {
    date = upcoming(Number(named[1]), MONTHS.indexOf(named[2]) + 1, today, named[3] ? Number(named[3]) : undefined);
    t = t.replace(named[0], " ");
  } else if (slash) {
    const y = slash[3] ? (slash[3].length === 2 ? 2000 + Number(slash[3]) : Number(slash[3])) : undefined;
    date = upcoming(Number(slash[1]), Number(slash[2]), today, y);
    t = t.replace(slash[0], " ");
  } else if (/\s(?:apres-demain|demain|aujourd'hui|ce soir|ce matin|cet aprem|cet apres-midi)\s/.test(t)) {
    const w = t.match(/\s(apres-demain|demain|aujourd'hui|ce soir|ce matin|cet aprem|cet apres-midi)\s/)![1];
    date = addDays(today, w === "apres-demain" ? 2 : w === "demain" ? 1 : 0);
    t = t.replace(/\s(?:apres-demain|demain|aujourd'hui|ce soir|ce matin|cet aprem|cet apres-midi)\s/, " ");
  } else if (/\sdans (\d{1,2}|un|une|deux|trois|quatre|cinq|six|dix|quinze) (jours?|semaines?)(?=\s)/.test(t)) {
    const m = t.match(/\sdans (\d{1,2}|un|une|deux|trois|quatre|cinq|six|dix|quinze) (jours?|semaines?)(?=\s)/)!;
    const n = Number(m[1]) || NUMBERS[m[1]] || 1;
    date = addDays(today, m[2].startsWith("semaine") ? n * 7 : n);
    t = t.replace(m[0], " ");
  } else if (/\s(?:la |)semaine prochaine(?=\s)/.test(t)) {
    const dow = new Date(`${today}T12:00:00Z`).getUTCDay();
    date = addDays(today, ((8 - dow) % 7) || 7);
    t = t.replace(/\s(?:la |)semaine prochaine(?=\s)/, " ");
  } else if (new RegExp(`\\s(?:ce |cette |le |la |)(${WEEKDAYS.join("|")})( prochain| prochaine| qui vient)?(?=\\s)`).test(t) && !/week-?end/.test(t)) {
    const m = t.match(new RegExp(`\\s(?:ce |cette |le |la |)(${WEEKDAYS.join("|")})( prochain| prochaine| qui vient)?(?=\\s)`))!;
    const dow = new Date(`${today}T12:00:00Z`).getUTCDay();
    date = addDays(today, ((WEEKDAYS.indexOf(m[1]) - dow + 7) % 7) || 7);
    t = t.replace(m[0], " ");
  } else if (/\s(?:a |pour |le jour de |)(?:noel|reveillon de noel|25 decembre)(?=\s)/.test(t) && !/vacances de noel/.test(t)) {
    date = upcoming(24, 12, today);
    t = t.replace(/\s(?:a |pour |le jour de |)(?:noel|reveillon de noel)(?=\s)/, " ");
  } else if (/\s(?:(?:pour|a|au|le|du) )*(?:nouvel an|jour de l'an|reveillon|saint-sylvestre|saint sylvestre)(?=\s)/.test(t)) {
    date = upcoming(30, 12, today);
    t = t.replace(/\s(?:(?:pour|a|au|le|du) )*(?:nouvel an|jour de l'an|reveillon|saint-sylvestre|saint sylvestre)(?=\s)/, " ");
  } else if (/\s(?:le|du|ce) (\d{1,2})(?:er)?(?=\s)(?! (?:\d|€|euros?|eur|jours?|nuits?|semaines?|mois|ans?|personnes?|adultes?|enfants?)(?:\s|$))/.test(t)) {
    const m = t.match(/\s(?:le|du|ce) (\d{1,2})(?:er)?(?=\s)(?! (?:\d|€|euros?|eur|jours?|nuits?|semaines?|mois|ans?|personnes?|adultes?|enfants?)(?:\s|$))/)!;
    const day = Number(m[1]);
    if (day >= 1 && day <= 31) {
      let y = Number(today.slice(0, 4)), mo = Number(today.slice(5, 7));
      let iso = `${y}-${pad(mo)}-${pad(day)}`;
      if (iso < today || new Date(`${iso}T12:00:00Z`).getUTCDate() !== day) { mo += 1; if (mo > 12) { mo = 1; y += 1; } iso = `${y}-${pad(mo)}-${pad(day)}`; }
      if (new Date(`${iso}T12:00:00Z`).getUTCDate() === day) { date = iso; t = t.replace(m[0], " "); }
    }
  }
  // Mots de temps passés ou vagues : ignorés
  t = t.replace(/\s(?:hier|avant-hier)(?=\s)/g, " ");
  if (!date) {
    const seasons: [RegExp, number][] = [
      [/\s(?:pendant |pour |a )?(?:les )?vacances de noel(?=\s)/, 12], [/\s(?:pendant |pour |a )?(?:les )?vacances de la toussaint(?=\s)|\s(?:a la )?toussaint(?=\s)/, 10],
      [/\s(?:pendant |pour |a )?(?:les )?vacances de (?:printemps|paques)(?=\s)|\s(?:a |pour )?paques(?=\s)|\s(?:au |ce |cet )?printemps(?: prochain)?(?=\s)/, 4],
      [/\s(?:pendant |pour )?(?:les )?vacances d'hiver(?=\s)|\s(?:en |cet |l')?hiver(?: prochain)?(?=\s)/, 2],
      [/\s(?:pendant |pour )?(?:les )?(?:vacances d'ete|grandes vacances)(?=\s)|\s(?:en |cet |l')?ete(?: prochain)?(?=\s)/, 7],
      [/\s(?:en |cet |l')?automne(?: prochain)?(?=\s)/, 10],
    ];
    for (const [re, mo] of seasons) {
      const m = t.match(re);
      if (!m) continue;
      let y = Number(today.slice(0, 4));
      const cur = Number(today.slice(5, 7));
      if (mo === 2 && (cur === 12 || cur === 1)) { month = today.slice(0, 7); t = t.replace(m[0], " "); break; }
      if (`${y}-${pad(mo)}` < today.slice(0, 7)) y += 1;
      month = `${y}-${pad(mo)}`;
      t = t.replace(m[0], " ");
      break;
    }
  }
  if (!date && !month) {
    const m = t.match(new RegExp(`\\s(?:en |au mois de |mois de |courant |fin |debut |mi-? ?|a la mi-? ?)?(${MONTHS.join("|")})(?: (\\d{4}))?(?=\\s)`));
    if (m) {
      const idx = MONTHS.indexOf(m[1]) + 1;
      let y = m[2] ? Number(m[2]) : Number(today.slice(0, 4));
      // Les tout derniers jours du mois, « en décembre » veut dire l'an prochain.
      const over = addDays(today, 3).slice(0, 7) !== today.slice(0, 7);
      if (!m[2] && (`${y}-${pad(idx)}` < today.slice(0, 7) || (over && `${y}-${pad(idx)}` === today.slice(0, 7)))) y += 1;
      month = `${y}-${pad(idx)}`;
      t = t.replace(m[0], " ");
    }
  }
  // Deuxième indication de date dans la phrase (« en mars … au printemps ») : déjà lue, elle ne doit pas passer pour une ville.
  t = t.replace(new RegExp(`\\s(?:(?:en|au mois de|mois de|courant|fin|debut|mi|le|du|au|a) )*(?:\\d{1,2}(?:er)? )?(?:${MONTHS.join("|")})(?: \\d{4})?(?=\\s)`, "g"), " ")
    .replace(/\s(?:le |du |au )?\d{1,2}[\/.-]\d{1,2}(?:[\/.-]\d{2,4})?(?=\s)/g, " ")
    .replace(/\s(?:au |a |a la |en |cet |l'|cet |pour |ce )*(?:printemps|ete|automne|hiver|noel|paques|toussaint|nouvel an|demain|apres-demain)(?: prochain)?(?=\s)/g, " ")
    .replace(new RegExp(`\\s(?:ce |le |la )?(?:${WEEKDAYS.join("|")})(?: prochain)?(?=\\s)`, "g"), " ");
  if (date && date < today) { date = ""; }
  if (date) month = date.slice(0, 7);

  // Budget, escales, séjour
  let max_price: number | null = null;
  const PRE = "(?<![\\p{L}\\d])(?:(?:pas plus de|a moins de|moins de|max(?:imum)?|budget(?: max(?:imum)?)?(?: de)?|jusqu'a|environ)\\s*)?";
  const price = t.match(new RegExp(`${PRE}(\\d{2,5})\\s*(?:€|(?:euros?|eur|balles|e)(?![\\p{L}\\d]))(?:\\s*(?:max(?:imum)?|maxi|grand max|pas plus|tout compris|par personne|aller-retour)(?![\\p{L}]))?`, "u")) || t.match(new RegExp(`(?<![\\p{L}])(?:pas plus de|moins de|max(?:imum)?|budget(?: max(?:imum)?)?|jusqu'a)\\s*(?:de |d')?(\\d{2,5})\\b`, "u"));
  if (price) { max_price = Number(price[1]); t = t.replace(price[0], " "); }
  const OW = /(?<![\p{L}-])(aller[ -]simple|simple aller|one way|juste l'aller|juste un aller|aller seulement|aller uniquement|seulement l'aller|uniquement l'aller|sans retour|pas de retour|billet simple)(?![\p{L}-])/u;
  const oneWay = OW.test(t);
  t = t.replace(new RegExp(OW.source, "gu"), " ").replace(/(?<![\p{L}-])(aller-retour|allers-retours|aller retour|avec retour)(?![\p{L}-])/gu, " ");
  const stops: 0 | 1 | null = /\b(direct|directs|directe|directes|sans escales?|non-stop)\b/.test(t) ? 0 : /\b(une escale|1 escale|une seule escale|escale max|max une escale|max 1 escale|maximum une escale)\b/.test(t) ? 1 : null;
  t = t.replace(/\s(?:(?:en |un |vol )?(?:vols? )?(?:directs?|directes?|non-stop)|sans escales?|(?:max(?:imum)? )?(?:une seule|une|1) escales?(?: max(?:imum)?| au plus| maxi)?)(?: uniquement| seulement| svp)?(?=\s)/g, " ");
  const weekend = (/\b(week-?end|we)\b/.test(t) && /\b(partir|depart|vendredi|samedi|dimanche)\b/.test(t)) || /\s(?:ce|cette|le|un|le prochain) week-?end(?: prochain)?(?=\s)/.test(t);
  const stayRe = /\b(?:(?:1|une|2|deux) )?semaines?\b/;
  const days = t.match(/\s(?:pour |de |sur |pendant )?(\d{1,2}|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|quinze|vingt) (?:jours?|nuits?)(?=\s)/);
  const nDays = days ? Number(days[1]) || NUMBERS[days[1]] || 0 : 0;
  if (days) t = t.replace(days[0], " ");
  const stay = rangeStay || (nDays >= 2 && nDays <= 60 ? `${Math.max(1, nDays - 2)}-${nDays + 1}` : /\b(2|deux) semaines\b/.test(t) ? "8-15" : /\b(3|trois) semaines\b/.test(t) ? "15-22" : /\b(1 |une )?semaine\b/.test(t) ? "4-7" : /\bweek-?end\b/.test(t) ? "1-3" : "");

  t = t.replace(/\s(?:pour |de |d')?(?:(?:1|une|2|deux|trois|3) )?semaines?(?=\s)/g, " ").replace(/\s(?:un |le |ce |du |cet )*week-?ends?(?: du| de)?(?=\s)/g, " ");

  // Origine puis destination
  const anywhereWords = /\s(partout|n'importe ou|nimporte ou|destination libre|peu importe)(?=\s)/.test(t);
  t = t.replace(/\s(partout|n'importe ou|nimporte ou|destination libre|peu importe)(?=\s)/g, " ");
  const clean = (v?: string, article = false) => { const w = (v || "").replace(/\s+(?:s'il|svp).*$/, "").trim(); return article ? w.replace(/^(?:l'|la |le |les |en |au |aux )/, "") : w; };
  const stopAhead = `(?=\\s+(?:${STOP})(?:\\s|'|$)|\\s*$)`;
  // « départ vendredi » : une fois la date lue, le mot « départ » resté seul ne sert plus à rien.
  t = t.replace(/\s+/g, " ").replace(/\s(?:au )?depart(?=\s*$|\s(?:depuis|vers|pour)\s)/g, " ").replace(/\s+/g, " ");
  let origin = "";
  const originStop = `(?=\\s+(?:${STOP}|et|puis|mais|car|je|j'|on|nous|ou|ce|cet|cette|cherche|recherche|juste|environ)(?:\\s|'|$)|\\s*$)`;
  const MARK = "depuis|au depart de|en partance de|partant de|a partir de|depart de|depart(?! (?:depuis|de|d.|le|la|en|avant|apres|ce|cet|cette|vers|pour|a|au|matin|soir|\\d))";
  let o = t.match(new RegExp(`\\s(?:${MARK})\\s+(.+?)${originStop}`));
  // « de » seul n'est un départ que s'il ouvre la phrase (« un vol de Nice… »), pas dans « idée de voyage » ou « Rio de Janeiro ».
  if (!o) { o = t.match(new RegExp(`\\s(?:de)\\s+(.+?)${originStop}`)); if (o && trimNoise(t.slice(0, o.index)).length > 0) o = null; }
  // « Londres depuis Marseille ou Nice » : une seule ville de départ à la fois, la première.
  let otherOrigin = "";
  if (o && trimNoise(t.slice(0, o.index))) { const two = t.slice(o.index! + o[0].length).match(/^\s+ou\s+(\S+)/); if (two) { otherOrigin = two[1]; t = t.slice(0, o.index! + o[0].length) + t.slice(o.index! + o[0].length + two[0].length); } }
  if (o) { origin = clean(o[1]); t = t.replace(o[0], " "); }
  let destination = "";
  const d = t.match(new RegExp(`\\s(?:vers|pour|direction|a destination de|a|au|aux|en|dans)\\s+(.+?)${stopAhead}`));
  if (d) destination = clean(d[1], true);
  // « pour un week-end » ne laisse que des mots de remplissage : ce n'est pas une destination.
  if (!trimNoise(destination)) destination = "";
  // « Week-end Londres depuis Marseille » : le lieu est cité sans « vers ». On le transmet pour qu'il soit vérifié.
  if (origin && !destination && !anywhereWords && out) out.leftover = trimNoise(t);
  if (anywhereWords || MONTHS.includes(destination)) destination = "";
  if (destination && !origin) { /* traité plus bas */ }

  // « Paris vers Londres », « Paris > Londres », « Paris-Londres » (sans « depuis »)
  if (!origin) {
    const only = trimNoise(t).match(/^(?:a|au|aux|en|vers|pour|dans|direction)\s+(.+)$/);
    const lead = only ? "" : trimNoise(t);
    if (only && out) out.dest_only = clean(only[1], true);
    const arrow = lead.match(/^(.+?)\s*(?:->|=>|>|→|\s-\s|\svers\s|\spour\s|\sa\s|\sau\s|\sen\s|\sdirection\s)\s*(.+)$/);
    if (arrow) { origin = clean(arrow[1]); destination = clean(arrow[2], true); }
    if (out) { out.rest = lead; out.base = { month, date, stops, max_price, stay, weekend: weekend && !date, ...(oneWay ? { one_way: true } : {}) }; }
  }
  if (!origin || origin.length < 2) return null;
  // Plusieurs destinations : « Londres et Rome », « Alger ou Oran », « Rome, Madrid » -> « Londres, Rome »
  destination = destination.split(/\s+(?:et|ou)\s+|\s*,\s*/).map((x) => x.trim()).filter(Boolean).join(", ");
  const pretty = (v: string) => v.replace(/(^|[\s',-])(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase());
  return {
    origin: pretty(origin), destination: pretty(destination), anywhere: !destination, month, date,
    stops, max_price, stay, weekend: weekend && !date, ...(oneWay ? { one_way: true } : {}), ...(otherOrigin ? { other_origin: pretty(otherOrigin) } : {}),
  };
}
