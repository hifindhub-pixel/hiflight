import { NextRequest, NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { allowed } from "@/lib/flight-agent";
import { extractWhen, parseSearch, readPassengers, todayInFrance, type ParsedSearch } from "@/lib/parse-search";
import { citiesOfCountry, countryName, displayName, matchPlace, norm, protectNames } from "@/lib/places";
import { endOfStay, readServices, type Service, type Trip } from "@/lib/altair-services";
import { MAIN_CITIES } from "@/lib/regions";

// La loutre comprend une phrase libre et la transforme en filtres (aucune recherche ici).
// Utilise le quota gratuit Workers AI ; sans IA disponible, le client remplit les champs.
const MODEL = "@cf/zai-org/glm-4.7-flash";

type AIResult = { response?: unknown; choices?: { message?: { content?: string | null } }[] };
type AI = { run: (model: string, input: unknown) => Promise<AIResult> };

const clean = (value: unknown, max = 60) => (typeof value === "string" ? value.trim().slice(0, max) : "");

// Envies et mots courants qui ressemblent à un nom de ville sans en être un.
const NOT_A_PLACE = new Set("soleil plage plages mer montagne neige ski chaud chaude froid calme fete fetes vacances sejour sejours escapade evasion tour monde idee idees bon bons plan plans promo promos offre offres trop tres plus moins cher chers chere cheres petit petite grand grande beau belle nuit nuits jour jours matin soir quelque part ailleurs loin pres rapide vite famille amis couple amoureux romantique amoureuse nature lune miel".split(" "));

const FILLER = new Set("week end weekend plutot sinon finalement alors encore aussi seulement uniquement juste merci oui non partait pars partirait pas peu bien tout tous toute toutes sympa sympas cool top super genial geniale meilleur meilleure meilleurs meilleures bas basse basses dernier derniere derniers minute dispo disponible disponibles possible possibles rapidement vite bientot prochain prochaine prochainement urgent urgence ouvert ouverte flexible flexibles dates date environ vers autour alentours comme genre style type sorte truc quelque chose nimporte importe surprise surprises surprends moi toi lui elle nous vous eux ils elles que qui quoi dont est sont ete etre avoir fait faire fais ferait peut peux pourrait pouvez veut veux voudrais envie besoin cherche recherche trouve trouver propose proposer montre montrer donne donner destination destinations endroit endroits ville villes pays lieu lieux ile iles vol vols avion billet billets ticket voyage voyages voyager partir aller decouvrir visiter changer air reposer detente detendre bronzer baigner surf surfer plongee randonnee culture nature camping hotel tarif tarifs prix economique economiques budget max maximum minimum euros mais avec sans pour par sur dans chez les des une aux ces cette ses mes tes nos vos leur leurs son sa mon ton notre votre apres avant pendant durant entre jusqu jusque depart arrivee retour aller-retour simple semaine semaines mois annee week-end weekend jour jours nuit nuits janvier fevrier mars avril mai juin juillet aout septembre octobre novembre decembre lundi mardi mercredi jeudi vendredi samedi dimanche printemps automne hiver famille enfants enfant bebe adulte adultes personne personnes merci bonjour salut svp stp please allo coucou hello direct directs escale escales".split(" "));

/** Destination citée sans mot de liaison (« Week-end Londres depuis Marseille ») : on ne la garde que si le lieu existe. */
async function looseDestination(leftover: string): Promise<string> {
  const pretty = (v: string) => v.replace(/(^|[\s'-])(\p{L})/gu, (_, x: string, y: string) => x + y.toUpperCase());
  const find = async (part: string) => {
    if (await matchPlace(part, { exact: true })) return NOT_A_PLACE.has(part) ? "" : part;
    const words = part.split(" ").filter(Boolean).slice(0, 10);
    for (let len = Math.min(words.length - 1, 4); len >= 1; len--) {
      for (let i = 0; i + len <= words.length; i++) {
        const gram = words.slice(i, i + len).join(" ");
        if (gram.length < 4 || NOT_A_PLACE.has(gram)) continue;
        if (await matchPlace(gram, { exact: true })) return gram;
      }
    }
    // Faute de frappe (« Londre ») : seulement si le reste de la phrase est court et ne contient pas d'envie.
    if (part.length >= 5 && words.length <= 3 && !words.some((w) => NOT_A_PLACE.has(w)) && await matchPlace(part)) return part;
    return "";
  };
  const found = await Promise.all(leftover.split(/\s+(?:et|ou)\s+/).filter(Boolean).slice(0, 6).map(find));
  return found.filter(Boolean).map(pretty).join(", ");
}

const ORIGIN_MARK = /(?:^|\s)(?:depuis|depart|partant|partance|from|desde|partir de|pars de|part de|partons de|decollage|decoller|decolle|habite|suis a|suis sur)(?:\s(?:de|d|du|des|la|le|les|l|a|au|en))*$/;
const DEST_MARK = /(?:^|\s)(?:vers|pour|destination|direction|to|aller|visiter|voir|en|aux|arrivee)(?:\s(?:de|d|du|des|la|le|les|l|a|au|en))*$/;
/** Repère tous les lieux cités dans la phrase et devine lequel est le départ. Filet de sécurité quand la lecture mot à mot est douteuse. */
type Hit = { raw: string; name: string; at: number; city: boolean; fr: boolean; mark: "o" | "w" | "d" | "p" | "" };
async function findHits(phrase: string): Promise<Hit[]> {
  const words = norm(phrase).replace(/[^\p{L}\d' ]/gu, " ").split(/\s+/).filter(Boolean).slice(0, 40);
  const hits: Hit[] = [];
  for (let i = 0; i < words.length; i++) {
    for (let len = Math.min(8, words.length - i); len >= 1; len--) {
      const gram = words.slice(i, i + len).join(" ");
      if (/\d/.test(gram) || (len === 1 && (gram.length < 3 || NOT_A_PLACE.has(gram) || FILLER.has(gram))) || /^(?:la|le|les|l'|de|du|des|en|au|aux|a|et|ou|un|une)\s/.test(gram) && len > 1 && !(await matchPlace(gram, { exact: true, whole: true }))) continue;
      // « au Havre », « du Mans », « aux Arcs » : le nom porte son article.
      const art = i && /^(?:au|du)$/.test(words[i - 1]) ? "le " : i && words[i - 1] === "aux" ? "les " : "";
      let name = gram;
      let m = await matchPlace(gram, { exact: true });
      if (!m && art && (m = await matchPlace(art + gram, { exact: true, whole: true }))) name = art + gram;
      if (!m) continue;
      const before = words.slice(Math.max(0, i - 4), i).join(" ");
      // « de » seul est un indice faible (« Londres de Marseille »), et « envie de Tokyo » n'en est pas un.
      const bare = /(?:^|\s)de$/.test(before) && !/(?:destination|envie|idee|ile|iles|cote|reve|prix|tarif|direction) de$/.test(before);
      hits.push({ raw: gram, name, at: i, city: m.kind === "city", fr: m.kind === "city" && m.city.countryCode === "FR", mark: ORIGIN_MARK.test(before) ? "o" : bare ? "w" : /(?:^|\s)pour(?: (?:la|le|les|l))?$/.test(before) && !hits.length ? "p" : DEST_MARK.test(before) || /^(?:et|ou|sinon|plutot|finalement|alors) (?:a|au|aux)$/.test(before) ? "d" : "" });
      i += len - 1;
      break;
    }
    // « d'Ajaccio » : la ville est collée à son « d' ».
    if (/^d'\p{L}{3}/u.test(words[i] || "") && !hits.some((h) => h.at <= i && i < h.at + h.name.split(" ").length)) { words.splice(i, 1, "de", words[i].slice(2)); }
  }
  return hits;
}
/** Le lieu tel qu'il est écrit dans la phrase (« Saint-Tropez »), et la phrase sans les lieux mais avec ses « / » et traits d'union (dates). */
const inPhrase = (raw: string) => new RegExp(`(?<![\\p{L}\\d])${raw.split(" ").map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/^st(e?)$/, "(?:saint|st)$1\\.?")).join("[\\s'’.,-]+")}(?![\\p{L}\\d])`, "iu");
const bareText = (v: string) => v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’`´]/g, "'");
function written(phrase: string, h: Hit) {
  const text = phrase.normalize("NFC"), at = bareText(text).length === text.length ? bareText(text).match(inPhrase(h.raw)) : null;
  return at ? (h.name !== h.raw ? `${h.name.slice(0, h.name.length - h.raw.length)}` : "") + text.slice(at.index!, at.index! + at[0].length) : h.name;
}
const withoutPlaces = (phrase: string, hits: Hit[]) => ` ${hits.reduce((s, h) => s.replace(inPhrase(h.raw), " "), bareText(phrase)).toLowerCase().replace(/[?!]/g, " ").replace(/\s+/g, " ").trim()} `;

async function scanPlaces(phrase: string): Promise<{ origin: string; destinations: string[] } | null> {
  const hits = await findHits(phrase);
  if (hits.length < 2) return null;
  const from = hits.find((h) => h.mark === "o" && h.city) || hits.find((h) => h.mark === "w" && h.city) || hits.find((h) => h.mark !== "d" && h.city) || hits.find((h) => h.city);
  if (!from) return null;
  const destinations = hits.filter((h) => h !== from).map((h) => h.name);
  return { origin: from.name, destinations };
}

/** Questions qui ne sont pas une recherche : on répond juste, sans lancer de vol au hasard. */
function helpTopic(text: string, places: number): string {
  const t = ` ${norm(text).replace(/[?!,;:]/g, " ").replace(/\s+/g, " ").trim()} `;
  if (/ (?:annuler|annulation|modifier|rembours\p{L}*|reclamation|confirmation|enregistrement|check in) /u.test(t) || / (?:ma|mes) reservations? | (?:mon|mes) billets? | (?:mon|ma) (?:vol|valise) (?:est|a ete|a|n'est) /.test(t)) return "booking";
  if (/ (?:train|trains|tgv|ouigo|bus|autocar|flixbus|croisieres?|ferry|bateau|covoiturage|blablacar) /.test(t)) return "transport";
  if (places < 2 && / (?:visas?|passeports?|formalites?|carte d'identite|vaccins?) /.test(t)) return "visa";
  if (places < 2 && / (?:meteo|quel temps|temps fait|temperatures?|meilleure? (?:moment|periode|saison)|quand partir|decalage horaire) /.test(t)) return "weather";
  if ((!places || (places < 2 && / (?:prendre|droit|inclus|combien|gratuit|payant|autorises?|taille|poids) /.test(t))) && / (?:bagages?|valises?|kilos|liquides?) /.test(t) && !/ (?:depuis|vers|partance|depart|partant) /.test(t)) return "luggage";
  if (/^ (?:aide|help|aide moi|au secours|que sais tu faire|tu sais faire quoi|tu fais quoi|comment ca marche|comment tu marches|qui es tu|t'es qui|tu es qui|comment tu t'appelles|c'est quoi ton nom|tu es un robot|es tu un robot|t'es un robot) $/.test(t)) return "about";
  return "";
}

type Context = { need?: "origin" | "destination" | "service" | ""; destFR?: boolean; services?: Service[]; last?: "service" | "" };

/** « Un hôtel à Rome du 10 au 17 mars », « et une voiture ? » : lieu et dates pour les pages HiFlight. null si la phrase demande (aussi) un vol. */
async function serviceAsk(rest: string, services: Service[], first: boolean, original: string) {
  const phrase = await protectNames(rest.replace(/(^|\s)(?:svp|stp|merci(?: beaucoup| d'avance)?|please|s'il (?:te|vous) pla[iî]t|bonjour|bonsoir|salut|hello|coucou)(?=[\s,.!?]|$)/giu, "$1"));
  const t = norm(phrase);
  const hits = await findHits(phrase);
  if (/(?:^|\s)(?:vols?|avions?|billets?|aller retour|aller simple)(?=\s|$)/.test(t)) return null;
  if (hits.length > 1 && (hits.some((h) => h.mark === "o") || (!hits[0].mark && !first))) return null;
  const p = parseSearch(`depuis paris vers rome ${withoutPlaces(phrase, hits)}`);
  const aller = p?.date || "";
  const when = { ...(aller ? { aller, retour: endOfStay(aller, p?.stay || "", rest) } : {}), pax: readPassengers(services.includes("car") ? rest.replace(/\d+ places?/gi, " ") : rest) };
  const cap = (v: string) => v.replace(/(^|[\s'-])(\p{L})/gu, (_, x: string, y: string) => x + y.toUpperCase());
  const trips: Trip[] = [];
  let country = "";
  const add = async (name: string, exact: boolean, shown = name) => {
    const m = await matchPlace(name, { exact });
    if (!m) return false;
    if (m.kind === "country") {
      country = m.country.name;
      if (!services.some((s) => s === "hotel" || s === "car")) { trips.push({ ville: country, pays: country, paysCode: m.country.code }); return true; }
      if (/^[A-Z]{2}$/.test(m.country.code)) for (const c of await citiesOfCountry(m.country.code, MAIN_CITIES[m.country.code] || [], 4)) trips.push({ ville: displayName(c.code, c.name), pays: country, paysCode: c.countryCode });
      return true;
    }
    // « Cannes » ou « Bali » mènent à un aéroport voisin pour un vol ; pour dormir, c'est bien Cannes ou Bali qu'il faut garder.
    const c = m.city, key = norm(name), own = key.length < 4 || !exact || [c.name, c.en, displayName(c.code, c.name), ...c.keys].some((k) => norm(k) === key || norm(k) === key.replace(/^(?:la|le|les|l'|a|au|aux|en) ?/, ""));
    // Ville sans aéroport : le pays est le sien, pas celui de l'aéroport voisin (Colmar → Bâle, Annecy → Genève, Andorre → Barcelone).
    const abroad = !own && !m.near && /^(?:EAP|BSL|MLH|GVA|LUX)$/.test(c.code) && !/^(?:bale|basel|geneve|geneva|luxembourg)/.test(key);
    const land = m.near ? (key === norm(m.near) ? { pays: undefined, paysCode: undefined } : null) : /^(?:monaco|monte carlo)$/.test(key) ? { pays: "Monaco", paysCode: "MC" } : abroad ? { pays: "France", paysCode: "FR" } : null;
    trips.push({ ville: own ? displayName(c.code, c.name) : cap(shown.toLowerCase()), ...(land || { pays: await countryName(c.countryCode), paysCode: c.countryCode }) });
    return true;
  };
  const wanted = hits.filter((h) => h.mark !== "o");
  for (const h of (wanted.length ? wanted : hits).slice(0, 3)) await add(h.name, true, written(original, h));
  if (!trips.length && !country) {
    // Lieu absent des listes d'aéroports (« Gérardmer ») ou mal écrit.
    const extra: { leftover?: string } = {};
    const q = parseSearch(`depuis paris ${/^(?:a|au|aux|en|vers|sur|pour|dans|le|du|pres|proche)\s/.test(t) || /\s(?:a(?! partir)|au|aux|en|vers) \p{L}{3}/u.test(t) && !/\s(?:en|au) (?:janv|fev|mars|avr|mai|juin|juil|aout|sept|oct|nov|dec|mois|print|aut|ete|couple|famille|amoureux|solo|hiver|promo|partir)/.test(t) ? "" : "vers "}${phrase}`, undefined, extra);
    const w = (q?.destination || extra.leftover || "").split(",")[0].trim().split(/\s+/).filter(Boolean);
    const empty = (x: string) => /^(?:quels?|quelles?|loue|louer|reserve|reserver|achete|acheter|on|je|tu|il|me|te|mon|ma|couple|solo|etoiles?|piscine|spa|luxe|centre|proche|plage|bord|combien|coute|faut|ou|et|a|de|d|la|le|les|un|une)$/.test(norm(x)) || NOT_A_PLACE.has(norm(x)) || FILLER.has(norm(x));
    if (w.length > 1 && norm(w[0]) === "tour") w.splice(0, 2, `${w[0]} ${w[1]}`);
    while (w.length && (empty(w[0]) && !(w.length > 1 && /^l[ae]s?$/.test(norm(w[0])) && !empty(w[1])))) w.shift();
    while (w.length && empty(w[w.length - 1])) w.pop();
    const typed = w.join(" ");
    const real = typed.split(/\s+/).every((x) => /^[\p{L}'-]+$/u.test(x)) && typed.length > 2 && typed.length < 40 && !typed.toLowerCase().split(/[\s-]+/).every((w) => NOT_A_PLACE.has(norm(w)) || FILLER.has(norm(w)));
    if (real && !(typed.length >= 5 && await add(typed, false))) { // Écriture du client gardée telle quelle (accents, « la tour Eiffel », « le lac d'Annecy »).
      const spot = original.match(/(?<!\p{L})(?:tour|mont|plage|place|quartier|gare|parc|ch[âa]teau|lac|stade|rue|avenue|vieux|cap|baie|vall[ée]e|gorges)[\s-](?:de la |de l'|du |des |de |d')?\p{L}[\p{L}'-]+/iu);
      const text = original.normalize("NFC"), at = bareText(text).length === text.length ? bareText(text).match(inPhrase(norm(typed))) : null;
      trips.push({ ville: cap((spot && norm(spot[0]).includes(norm(typed)) ? spot[0] : at ? text.slice(at.index!, at.index! + at[0].length) : typed).toLowerCase()) }); }
  }
  return { services, service_only: true, trips: trips.map((x) => ({ ...x, ...when })), when, ...(country ? { country } : {}) };
}
/** Suite de conversation : « et en mars ? », « plutôt direct », « et depuis Lyon ? », « Lyon » en réponse à « d'où pars-tu ? ». */
async function followUp(text: string, ctx: Context) {
  const phrase = await protectNames(text);
  const t = ` ${norm(phrase).replace(/[?!.,;]/g, " ").replace(/\s+/g, " ").trim()} `;
  const count = t.trim().split(" ").length;
  if (count > 14) return null;
  const hits = await findHits(phrase);
  // « plutôt Madrid ou Lisbonne » : plusieurs destinations d'un coup.
  const either = hits.length > 1 && new RegExp(` ${hits.map((h) => h.raw).join(" (?:ou|et|,)(?: (?:a|au|aux|en|vers|la|le|les|l'))? ")} `).test(t) && !hits.some((h) => h.mark === "o" || h.mark === "w") && (!hits[0].fr || /^ (?:et|ou|sinon|plutot|finalement) /.test(t));
  if (hits.length > 1 && !either) return null;
  const marker = /^ (?:et|ou|sinon|plutot|finalement|en fait|non|alors|ok|mais|pareil|meme|idem|la meme|si|oui|d'accord) /.test(t);
  const widen = /(?:moins cher|trop cher|peu importe (?:la date|les dates|quand)|n'importe quand|toutes les dates|dates? flexibles?)/.test(t);
  const anywhere = !hits.length && !widen && /(?:n'importe ou|partout|ailleurs|autre destination|peu importe la destination)/.test(t);
  const shift = /(?:mois|semaine) (?:d'apres|suivante?|apres)|plus tard/.test(t) ? 1 : /mois d'avant|plus tot|mois precedent/.test(t) ? -1 : 0;
  const reset = { stops: /(?:avec (?:une |des )?escales?|escales? ok|peu importe les escales)/.test(t) };
  const pax = readPassengers(text);
  const words = withoutPlaces(phrase, hits);
  const p = parseSearch(`depuis paris vers rome ${words.replace(/^ (?:et|ou|sinon|plutot|mais|alors) /, " ")}`);
  const base = { month: p?.month || "", date: p?.date || "", stops: p?.stops ?? null, max_price: p?.max_price ?? null, stay: p?.stay || "", weekend: !!p?.weekend, ...(p?.one_way ? { one_way: true } : {}) };
  const changed = !!(base.month || base.stops !== null || base.max_price || base.stay || base.weekend || p?.one_way || pax || widen || anywhere || shift || reset.stops);
  const cap = (v: string) => v.replace(/(^|[\s'-])(\p{L})/gu, (_, x: string, y: string) => x + y.toUpperCase());
  const common = { follow: true, ...base, ...(widen ? { widen } : {}), ...(shift ? { shift } : {}), ...(reset.stops ? { any_stops: true } : {}) };
  if (!hits.length) return changed ? { ...common, origin: "", destination: "", anywhere } : null;
  const h = hits[0];
  if (either) return { ...common, origin: "", destination: hits.map((x) => cap(x.name)).join(", "), anywhere: false, ...(marker || ctx.need ? {} : { fresh: true }) };
  const isOrigin = ctx.need === "origin" ? h.city : ctx.need === "destination" ? false : h.mark === "o" || h.mark === "w" || (h.fr && h.mark !== "d" && !ctx.destFR);
  if (isOrigin) return ctx.need || marker || count <= 4 ? { ...common, origin: cap(h.name), destination: "", anywhere: false } : null;
  return { ...common, origin: "", destination: cap(h.name), anywhere: false, ...(marker || ctx.need ? {} : { fresh: true }) };
}

/** Lit la phrase puis reconnaît tout de suite les lieux : le navigateur n'a plus qu'à lancer la recherche. */
export async function POST(request: NextRequest) {
  const body = (await request.clone().json().catch(() => ({}))) as { text?: unknown; context?: Context };
  const text = clean(body.text, 240);
  let data: Record<string, unknown> | null = null;
  const ctx = body.context || {};
  const found = readServices(text);
  const asked = found.services.length ? found.services : ctx.need === "service" || ctx.last === "service" ? (Array.isArray(ctx.services) ? ctx.services : []).filter((s) => ["hotel", "car", "esim", "map"].includes(s)).slice(0, 4) : [];
  if (asked.length) {
    if (!allowed(`follow:${request.headers.get("cf-connecting-ip") || "local"}`, 40)) return NextResponse.json({ error: "Trop de demandes, réessaie dans une minute." }, { status: 429 });
    const reply = await serviceAsk(found.rest, asked, found.first, text).catch(() => null);
    // Après un hôtel, une phrase sans lieu ni date (« merci ») n'est pas une nouvelle demande d'hôtel.
    if (reply && (found.services.length || reply.trips.length || reply.when.aller || reply.when.pax)) return NextResponse.json(reply);
  }
  const phrase = found.services.length ? found.rest : text;
  const cited = await protectNames(phrase).then(findHits).catch(() => [] as Hit[]);
  // « Madrid ou Lisbonne en mai » : deux destinations, pas un trajet.
  if (!body.context && cited.length > 1) { const two = await followUp(phrase, {}).catch(() => null); if (two) data = { ...two, fresh: true }; }
  const topic = helpTopic(text, cited.length);
  if (topic) return NextResponse.json({ error: "help", topic }, { status: 422 });
  // Seulement des critères (« en mai », « plutôt direct », « un week-end pas cher ») : on les garde, il ne manque que les villes.
  if (!body.context && !cited.length && text.length > 2) {
    const only = norm(phrase).replace(/[?!,;:€%]/g, " ").split(/[\s'-]+/).filter(Boolean).every((w) => w.length < 3 || /\d/.test(w) || FILLER.has(w) || NOT_A_PLACE.has(w) || /^(?:apres|demain|aujourd|hui|noel|paques|ete|nouvel|fin|debut|courant|trop|partout|solo|grecque)$/.test(w));
    if (only) data = await followUp(phrase, {}).catch(() => null);
    // « Je veux partir », « un vol » : on demande simplement les villes.
    if (only && !data && / (?:vols?|billets?|avion|partir|voyager?|voyages|vacances|sejour|destination) /.test(` ${norm(phrase)} `)) data = { follow: true, origin: "", destination: "", anywhere: false, month: "", date: "", stops: null, max_price: null, stay: "", weekend: false };
  }
  if (!data && body.context && text.length > 1) {
    if (!allowed(`follow:${request.headers.get("cf-connecting-ip") || "local"}`, 40)) return NextResponse.json({ error: "Trop de demandes, réessaie dans une minute." }, { status: 429 });
    data = await followUp(phrase, body.context).catch(() => null);
  }
  if (!data) {
    const response = await readPhrase(request, phrase, cited.length);
    if (!response.ok) return response;
    data = (await response.json()) as Record<string, unknown>;
    // « et à Rome ? », « idée pour Bali » : le mot placé avant le lieu n'est pas une ville de départ.
    if (data.origin && cited.length === 1 && norm(String(data.origin)) !== cited[0].name && !(await matchPlace(String(data.origin), { strictCity: true, exact: true })) && (norm(String(data.origin)).split(" ").length > 2 || norm(String(data.origin)).split(" ").some((w) => FILLER.has(w) || NOT_A_PLACE.has(w)) || !(await matchPlace(String(data.origin), { strictCity: true })) || String(data.origin).length < 4)) {
      const h = cited[0];
      data = h.mark === "o" ? { ...data, origin: h.name, destination: "", anywhere: true } : { ...data, origin: "", destination: h.name.replace(/(^|[\s'-])(\p{L})/gu, (_, x: string, y: string) => x + y.toUpperCase()), anywhere: false };
    }
    if (!data.anywhere && data.destination && !cited.length && String(data.destination).toLowerCase().split(/[\s,-]+/).every((w) => NOT_A_PLACE.has(norm(w)) || FILLER.has(norm(w)))) data = { ...data, destination: "", anywhere: true };
    if (data.origin && !cited.length && norm(String(data.origin)).split(" ").every((w) => NOT_A_PLACE.has(w) || FILLER.has(w))) return NextResponse.json({ error: "unknown" }, { status: 422 });
  }
  const pax = readPassengers(text);
  const place = async (q: string, strictCity = false): Promise<{ kind: string; name: string; code?: string; countryCode: string; near?: string } | null> => {
    const m = q ? await matchPlace(q, { strictCity }) : null;
    // Plusieurs villes possibles pour une faute de frappe : le navigateur demandera au service qui connaît leur popularité.
    if (!m || (m.kind === "city" && (m.candidates?.length || 0) > 1)) return null;
    return m.kind === "country" ? { kind: "country", name: m.country.name, countryCode: m.country.code } : { kind: "city", name: displayName(m.city.code, m.city.name), code: m.city.code, countryCode: m.city.countryCode, ...(m.near ? { near: m.near } : {}) };
  };
  const parts = data.anywhere ? [] : String(data.destination || "").split(",").map((x) => x.trim()).filter(Boolean).slice(0, 6);
  const [from, ...to] = await Promise.all([place(String(data.origin || ""), true), ...parts.map((x) => place(x))]).catch(() => [null]);
  // Destinations en double ou égales au départ (« Lyon-Rome-Lyon », « Paris CDG vers New York JFK »).
  if (parts.length > 1) {
    const seen = new Set<string>(from?.code ? [from.code] : []);
    const ok = to.map((x) => { const k = x?.code || x?.countryCode; if (!k) return true; if (seen.has(k)) return false; seen.add(k); return true; });
    if (ok.includes(false) && ok.includes(true)) { data = { ...data, destination: parts.filter((_, i) => ok[i]).join(", ") }; to.splice(0, to.length, ...to.filter((_, i) => ok[i])); }
  }
  // « Quelle est la destination la moins chère depuis Lyon » : aucun lieu d'arrivée.
  if (parts.length && !data.follow && to.every((x) => !x) && parts.every((x) => norm(x).split(" ").every((w) => /^(?:quel|quelle|quels|quelles|qu|ou|combien|quand|comment|pourquoi)$/.test(w) || FILLER.has(w) || NOT_A_PLACE.has(w)))) { data = { ...data, destination: "", anywhere: true }; to.length = 0; }
  return NextResponse.json({ ...data, ...(pax ? { pax } : {}), ...(found.services.length ? { services: found.services } : {}), places: { from, to } });
}

const FOREIGN = /[\p{Script=Arabic}\p{Script=Cyrillic}\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Greek}\p{Script=Hebrew}]{3}/u;
async function readPhrase(request: NextRequest, text: string, cited: number) {
  const ip = request.headers.get("cf-connecting-ip") || "local";
  if (!allowed(`u:${ip}`, 40)) return NextResponse.json({ error: "Trop de demandes, réessaie dans une minute." }, { status: 429 });
  if (text.length < 3) return NextResponse.json({ error: "Écris-moi ce que tu cherches." }, { status: 400 });
  const today = todayInFrance();
  // Noms composés gardés d'un bloc avant la lecture (« Rio de Janeiro », « Corée du Nord », « Trinité-et-Tobago »).
  const phrase = await protectNames(text).catch(() => text);
  // Voie rapide : les phrases courantes sont comprises sans IA (instantané, et la date précise est bien prise en compte).
  const extra: { dest_only?: string; rest?: string; leftover?: string; base?: Omit<ParsedSearch, "origin" | "destination" | "anywhere"> } = {};
  const quick = parseSearch(phrase, today, extra);
  const cap = (v: string) => v.replace(/(^|[\s'-])(\p{L})/gu, (_, x: string, y: string) => x + y.toUpperCase());
  const exact = async (v: string, strictCity = false) => !!(await matchPlace(v, { strictCity, exact: true }));
  // La lecture est sûre si le départ et chaque destination sont des lieux connus ; sinon on repart des lieux cités.
  const sure = !!quick && (await exact(quick.origin, true)) && (quick.anywhere ? !extra.leftover || (await Promise.all(extra.leftover.split(/\s+(?:et|ou)\s+|\s*,\s*/).filter(Boolean).map((d) => exact(d)))).every(Boolean) : (await Promise.all(quick.destination.split(", ").map((d) => exact(d)))).every(Boolean));
  if (!sure) {
    const seen = await scanPlaces(phrase);
    const base = quick || extra.base;
    if (seen && quick?.other_origin) seen.destinations = seen.destinations.filter((d) => d !== norm(quick.other_origin!));
    if (seen && seen.destinations.length && base) return NextResponse.json({ ...base, origin: cap(seen.origin), destination: seen.destinations.map(cap).join(", "), anywhere: false });
  }
  if (quick) {
    // « depuis Marseille, Londres en août » : les deux villes se suivent sans mot de liaison.
    if (!extra.leftover) {
      const w = quick.origin.split(" ");
      if (w.length >= 2 && !(await matchPlace(quick.origin, { strictCity: true, exact: true }))) {
        for (let i = 1; i < w.length; i++) {
          const left = w.slice(0, i).join(" "), right = w.slice(i).join(" ");
          if (!(await matchPlace(left, { strictCity: true, exact: true }))) continue;
          const destination = await looseDestination(right.toLowerCase());
          if (destination) return NextResponse.json({ ...quick, origin: left, destination: [destination, quick.destination].filter(Boolean).join(", "), anywhere: false });
        }
      }
    }
    // « partir au soleil », « à la mer » : une envie, pas une ville.
    if (quick.destination && quick.destination.toLowerCase().split(/[\s,]+/).every((w) => NOT_A_PLACE.has(w) || FILLER.has(w))) return NextResponse.json({ ...quick, destination: "", anywhere: true });
    if (quick.anywhere && extra.leftover) {
      const destination = await looseDestination(extra.leftover);
      if (destination) return NextResponse.json({ ...quick, destination, anywhere: false });
      // Un lieu cité mais inconnu : on le dit au client, on ne lance surtout pas une recherche au hasard.
      const unknown = extra.leftover.split(/[\s,]+/).filter((w) => /\p{L}{3}/u.test(w) && !NOT_A_PLACE.has(w) && !FILLER.has(w));
      if (unknown.length && unknown.length <= 4) return NextResponse.json({ ...quick, destination: unknown.join(" ").replace(/(^|[\s'-])(\p{L})/gu, (_, x: string, y: string) => x + y.toUpperCase()), anywhere: false });
    }
    return NextResponse.json(quick);
  }
  // Salutations et bavardage : pas la peine de réveiller l'IA.
  if (/^\s*(?:bonjour|bonsoir|salut|coucou|hello|hey|merci|ca va|ça va|test|ok)\b[\s\S]{0,25}$/i.test(text) && !/vol|paris|depuis|vers/i.test(text) && !(await findHits(phrase)).length) return NextResponse.json({ error: "smalltalk" }, { status: 422 });
  // Seule la destination est donnée (« aller à Rome ») : on garde la destination, le client demandera le départ.
  if (extra.dest_only && extra.base) return NextResponse.json({ origin: "", destination: extra.dest_only.replace(/(^|[\s'-])(\p{L})/gu, (_, x: string, y: string) => x + y.toUpperCase()), anywhere: false, ...extra.base });
  // Deux lieux côte à côte sans mot de liaison (« Toulouse Madrid direct », « Paris New York 15 janvier »).
  if (extra.rest && extra.base) {
    const pretty = (v: string) => v.replace(/(^|[\s'-])(\p{L})/gu, (_, x: string, y: string) => x + y.toUpperCase());
    const ok = (o: string, d: string) => NextResponse.json({ origin: pretty(o), destination: pretty(d), anywhere: false, ...extra.base });
    // La destination peut être une liste : « Paris Londres ou Rome », « Lyon Alger et Oran »
    const dests = async (right: string, exact: boolean) => {
      if (await matchPlace(right, { exact: true })) return right;
      const parts = right.split(/\s+(?:et|ou)\s+/).filter(Boolean);
      if (parts.length > 1) {
        const all = await Promise.all(parts.map((x) => matchPlace(x, { exact })));
        return all.every(Boolean) ? parts.join(", ") : "";
      }
      return (await matchPlace(right, { exact })) ? right : "";
    };
    const words = extra.rest.replace(/-/g, " ").split(" ").filter(Boolean);
    const trySplit = async (w: string[], exact: boolean) => {
      for (let i = 1; i < w.length; i++) {
        const left = w.slice(0, i).join(" "), right = w.slice(i).join(" ");
        const [a, b] = await Promise.all([matchPlace(left, { strictCity: true, exact }), dests(right, exact)]);
        if (a && b) return [left, b] as const;
      }
      return null;
    };
    // « Londres de Marseille » : destination puis départ.
    const of = extra.rest.match(/^(.+?)\s(?:de\s|d')(.+)$/);
    if (of && (await matchPlace(of[1], { exact: true })) && (await matchPlace(of[2], { strictCity: true, exact: true }))) return ok(of[2], of[1]);
    if (words.length >= 2 && words.length <= 7) {
      const hit = await trySplit(words, false);
      if (hit) return ok(hit[0], hit[1]);
    }
    // Mots en trop autour des villes (« mon fils veut un billet Paris Oran ») : on cherche deux noms exacts côte à côte.
    if (words.length >= 3 && words.length <= 14) {
      for (let len = Math.min(words.length - 1, 7); len >= 2; len--) {
        for (let start = 0; start + len <= words.length; start++) {
          const hit = await trySplit(words.slice(start, start + len), true);
          if (hit) return ok(hit[0], hit[1]);
        }
      }
    }
    // Un seul lieu cité. Une ville française est le départ (« Marseille demain ») ; un pays ou une ville étrangère, la destination (« Thaïlande », « Londres en février »).
    if (words.length >= 1 && words.length <= 8) {
      const place = await matchPlace(extra.rest, { exact: words.length > 3 });
      if (place && (place.kind === "country" || place.city.countryCode !== "FR")) return NextResponse.json({ origin: "", destination: pretty(extra.rest), anywhere: false, ...extra.base });
    }
    if (words.length >= 1 && words.length <= 3) {
      const only = await matchPlace(extra.rest, { strictCity: true, exact: extra.rest.length < 5 || FILLER.has(extra.rest) });
      if (only) return NextResponse.json({ origin: pretty(extra.rest), destination: "", anywhere: true, ...extra.base });
    }
    // Rien qui ressemble à un lieu (« 123456 », « xyzabc ») : inutile de solliciter l'IA, on répond tout de suite.
    if (!/\p{L}{3}/u.test(extra.rest) && !FOREIGN.test(text)) return NextResponse.json({ error: "unknown" }, { status: 422 });
    const tokens = words.filter((w) => /\p{L}{3}/u.test(w)).slice(0, 12);
    const grams = [...tokens, ...tokens.slice(1).map((w, i) => `${tokens[i]} ${w}`)];
    const anyPlace = (await Promise.all(grams.map((g) => matchPlace(g, { exact: true })))).some(Boolean)
      || (await Promise.all(tokens.filter((w) => w.length >= 5).slice(0, 6).map((w) => matchPlace(w)))).some(Boolean);
    // Arabe, russe, japonais… : l'IA sait lire et traduire les villes.
    if (!anyPlace && !FOREIGN.test(text)) return NextResponse.json({ error: "unknown" }, { status: 422 });
  }
  // Un seul lieu cité, dans une tournure inhabituelle (« club Djerba », « parle-moi du Maroc ») : pas besoin de l'IA.
  if (cited === 1) { const one = await followUp(text, {}); if (one) return NextResponse.json(one); }
  // L'IA est plus lente et limitée : 6 demandes par minute et par visiteur.
  if (!allowed(`ai:${ip}`, 6)) return NextResponse.json({ error: "Trop de demandes, réessaie dans une minute." }, { status: 429 });
  try {
    const ai = (getCloudflareContext().env as unknown as { AI?: AI }).AI;
    if (!ai) throw new Error("no-ai");
    const messages = [
      { role: "system", content: `Tu extrais des critères de recherche de vol d'une phrase, en français ou dans une autre langue. Écris toujours les villes et pays en français. Nous sommes le ${today}. Réponds uniquement par un objet JSON avec ces clés : "origin" (ville de départ, texte ou null), "destination" (ville ou pays d'arrivée, texte ou null), "anywhere" (true si le client veut partir n'importe où ou n'a pas de destination), "month" (AAAA-MM du prochain mois cité, ou null), "stops" (0 si vol direct demandé, 1 si une escale maximum, sinon null), "max_price" (budget maximum en euros, nombre ou null), "stay" ("1-3" pour un week-end, "4-7" pour une semaine, "8-15" pour deux semaines, sinon null), "weekend" (true si départ le week-end demandé). Ne rien inventer. Réponds tout de suite, sans réfléchir à voix haute.` },
      { role: "user", content: text },
    ];
    // Ce modèle « réfléchit » avant de répondre : on lui laisse de la marge et on réessaie une fois si la réponse est vide.
    let parsed: Record<string, unknown> | null = null;
    for (let attempt = 0; attempt < 2 && !parsed; attempt++) {
      const result = await ai.run(MODEL, { messages, max_tokens: 2500, temperature: 0 });
      const raw = result.response ?? result.choices?.[0]?.message?.content;
      if (raw && typeof raw === "object") { parsed = raw as Record<string, unknown>; break; }
      if (typeof raw === "string") {
        const start = raw.indexOf("{"), end = raw.lastIndexOf("}");
        if (start >= 0 && end > start) { try { parsed = JSON.parse(raw.slice(start, end + 1)) as Record<string, unknown>; } catch { /* nouvelle tentative */ } }
      }
    }
    if (!parsed) throw new Error("empty");
    let month = typeof parsed.month === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(parsed.month) ? parsed.month : "";
    if (month && month < today.slice(0, 7)) month = `${Number(month.slice(0, 4)) + 1}${month.slice(4)}`;
    const price = Number(parsed.max_price);
    const stay = ["1-3", "4-7", "8-15"].includes(String(parsed.stay)) ? String(parsed.stay) : "";
    const destination = clean(parsed.destination);
    const when = extractWhen(text, today);
    return NextResponse.json({
      origin: clean(parsed.origin),
      destination,
      anywhere: !destination || parsed.anywhere === true,
      month: when.month || month,
      date: when.date,
      stops: parsed.stops === 0 || parsed.stops === 1 ? parsed.stops : null,
      max_price: price > 0 && price <= 10000 ? Math.round(price) : null,
      stay,
      weekend: parsed.weekend === true,
    });
  } catch (error) {
    // Détail visible seulement pour la mise au point de la version de test.
    return NextResponse.json({ error: "unavailable" }, { status: 503 });
  }
}
