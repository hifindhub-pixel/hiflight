// Recherche de vols guidée HiFlight (sans IA) : page /assistant et application.
import { airportCities } from "@/lib/airports";
import { MAIN_CITIES } from "@/lib/regions";
import { citiesOfCountry, displayName, getIndex } from "@/lib/places";

const PRICE_API = process.env.TP_API_BASE || "https://api.travelpayouts.com";
const SEARCH_URL = process.env.NEXT_PUBLIC_SEARCH_URL || "https://vols.hiflight.fr";

type Search = {
  origin?: string; destination?: string; destinations?: string[]; country?: string; month?: string; date?: string; direct?: boolean; one_way?: boolean;
  max_stops?: number;      // escales max par sens (0 = direct)
  max_price?: number;      // budget max en €
  min_nights?: number; max_nights?: number; // durée du séjour
  max_hours?: number;      // durée max du trajet aller, en heures
  weekend?: boolean;       // départ le vendredi, samedi ou dimanche
  sort?: "price" | "duration";
  passengers?: string;     // « 1 », « 21 » (2 adultes, 1 enfant), « 211 » (+ 1 bébé), comme la barre de recherche
  strict?: boolean;        // pas d'élargissement de dates (alertes de prix : on compare toujours la même recherche)
};
type Offer = { destination: string; price: number; departure_at: string; return_at?: string; transfers?: number; return_transfers?: number; duration?: number; duration_to?: number; duration_back?: number };

const ddmm = (iso: string) => iso.slice(8, 10) + iso.slice(5, 7);

export function bookingLink(origin: string, offer: Offer, direct: boolean, source: string, passengers = "1") {
  const url = new URL(SEARCH_URL);
  url.searchParams.set("flightSearch", `${origin}${ddmm(offer.departure_at)}${offer.destination}${offer.return_at ? ddmm(offer.return_at) : ""}${passengers}`);
  if (direct) url.searchParams.set("direct", "true");
  url.searchParams.set("utm_source", "hiflight");
  url.searchParams.set("utm_medium", "agent");
  url.searchParams.set("utm_campaign", source);
  return url.toString();
}

// Réponses gardées 10 minutes (mémoire du serveur et cache Cloudflare) : la même recherche répond presque tout de suite.
const memory = new Map<string, { at: number; data: Offer[] }>();
const CACHE_MS = 10 * 60_000;
function readCache(key: string): Offer[] | null {
  const hit = memory.get(key);
  return hit && Date.now() - hit.at < CACHE_MS ? hit.data : null;
}
/** Fournisseur saturé ou en panne : un prix d'il y a moins de 6 heures vaut mieux qu'un message d'erreur. */
const staleCache = (key: string): Offer[] | null => { const hit = memory.get(key); return hit && Date.now() - hit.at < 6 * 3600_000 ? hit.data : null; };
// Après un refus pour cause d'affluence, on laisse souffler le fournisseur quelques secondes au lieu d'insister.
let pausedUntil = 0;
function writeCache(key: string, data: Offer[]) {
  if (memory.size > 300) memory.clear();
  memory.set(key, { at: Date.now(), data });
}
/** Cloudflare limite le nombre d'appels par demande (50) : au-delà de ce budget on répond avec ce qu'on a déjà. */
type Budget = { left: number };

let cities: Map<string, string> | null = null;
async function cityNames(codes: string[]) {
  // Les villes déjà connues du site n'exigent aucun appel réseau (plus rapide) ; le grand fichier de villes ne sert qu'en secours.
  const names = new Map<string, string>(airportCities.map((c) => [c.code, c.city]));
  if (codes.every((c) => names.has(c))) return names;
  try {
    if (!cities) {
      const response = await fetch(new URL("/data/fr/cities.json", PRICE_API), { signal: AbortSignal.timeout(4000) });
      const list = (await response.json()) as { code: string; name?: string | null }[];
      cities = new Map(list.filter((c) => c.name).map((c) => [c.code, c.name as string]));
    }
    for (const [code, name] of cities) if (!names.has(code)) names.set(code, name);
  } catch { /* on garde les codes */ }
  return names;
}

const from = (name: string) => (/^[AEIOUYÉÈÊÎÔÂH]/i.test(name) && !/^(?:Ha|Ho|Hu)/i.test(name) ? `d'${name}` : `de ${name}`);
const monthName = (m: string) => new Date(`${m}-01T12:00:00`).toLocaleDateString("fr-FR", { month: "long" });
const dayName = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString("fr-FR", { day: "numeric", month: "long" });

// Sans destination : « n'importe où ». Avec une ou plusieurs destinations (ex. tous les aéroports d'un pays) : les dates les moins chères.
async function searchFrom(input: Search, source: string, budget: Budget = { left: 42 }, light = false) {
  const pax = /^[1-9](?:[0-8](?:[0-9])?)?$/.test(input.passengers || "") ? input.passengers! : "1";
  const origin = (input.origin || "").toUpperCase();
  const destinations = [...new Set([...(input.destinations || []), ...(input.destination ? [input.destination] : [])].map((d) => d.toUpperCase()))].slice(0, 8);
  if (!/^[A-Z]{3}$/.test(origin) || destinations.some((d) => !/^[A-Z]{3}$/.test(d))) return { error: "Code de ville invalide." };
  if (input.month && !/^\d{4}-(0[1-9]|1[0-2])$/.test(input.month)) return { error: "Mois invalide." };
  const validDay = (iso: string) => { const t = Date.parse(`${iso}T12:00:00Z`); return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === iso; };
  if (input.date && (!/^\d{4}-\d{2}-\d{2}$/.test(input.date) || !validDay(input.date))) return { error: "Date invalide." };
  const token = (process.env.TP_TOKEN || process.env.TRAVELPAYOUTS_TOKEN || "").trim();
  // Un pays (« TH »), plusieurs (« TH,VN ») ou une région entière. Peut se combiner à des villes (« Thaïlande ou Dubaï »).
  const country = /^[A-Za-z]{2}(?:,[A-Za-z]{2}){0,70}$/.test(input.country || "") ? (input.country as string).toUpperCase() : "";
  if (input.country && !country) return { error: "Pays invalide." };
  const countrySet = new Set(country ? country.split(",") : []);
  const anywhere = destinations.length === 0 || !!country;
  // « Week-end » = 1 à 3 nuits : on cherche un vrai week-end (départ vendredi ou samedi, retour dimanche ou lundi).
  const realWeekend = input.min_nights === 1 && input.max_nights === 3 && !input.one_way;
  // Filtres appliqués après réception : il faut alors beaucoup plus de dates que la seule moins chère de chaque ville.
  const narrow = !!(input.min_nights || input.max_nights || input.weekend || input.max_stops !== undefined || input.max_hours);
  const placeIndex = country ? await getIndex() : null;

  const fetchPrices = async (destination: string | undefined, period: string | undefined): Promise<Offer[] | null> => {
    const url = new URL("/aviasales/v3/prices_for_dates", PRICE_API);
    const params: Record<string, string> = {
      origin, currency: "eur", market: "fr", sorting: "price", limit: destination ? (narrow ? "1000" : "50") : country || narrow ? "1000" : "100",
      direct: String(!!input.direct), one_way: String(!!input.one_way), unique: String(!destination && (!!country || !narrow)),
    };
    if (destination) params.destination = destination;
    if (period) params.departure_at = period;
    for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
    const known = readCache(url.toString());
    if (known) return known;
    for (let attempt = 0; attempt < 2; attempt++) {
      if (budget.left <= 0) return staleCache(url.toString()) || [];
      if (Date.now() < pausedUntil) return staleCache(url.toString());
      budget.left -= 1;
      try {
        const response = await fetch(url, { headers: { "X-Access-Token": token }, signal: AbortSignal.timeout(4500), cf: { cacheEverything: true, cacheTtlByStatus: { "200-299": CACHE_MS / 1000, "300-599": -1 } } } as RequestInit);
        if (response.ok) { const data = ((await response.json()) as { data?: Offer[] }).data || []; writeCache(url.toString(), data); return data; }
        if (response.status === 429) { pausedUntil = Date.now() + 5000; return staleCache(url.toString()); }
        if (response.status < 500) return null;
      } catch { /* nouvelle tentative */ }
    }
    return staleCache(url.toString());
  };

  const today = new Date().toISOString().slice(0, 10);
  const maxStops = input.direct ? 0 : input.max_stops;
  const dayMs = 86400000;
  const hoursOf = (o: Offer) => {
    const minutes = o.duration_to ?? (o.duration ? (o.return_at ? o.duration / 2 : o.duration) : undefined);
    return minutes ? minutes / 60 : undefined;
  };
  const nightsOf = (o: Offer) => (o.return_at ? Math.round((Date.parse(o.return_at.slice(0, 10)) - Date.parse(o.departure_at.slice(0, 10))) / dayMs) : 0);
  const keep = (o: Offer, ignorePrice = false, extraNights = 0) => {
    if (!o.destination || !(o.price > 0) || !(o.departure_at?.slice(0, 10) >= today)) return false;
    if (maxStops !== undefined && ((o.transfers || 0) > maxStops || (o.return_transfers || 0) > maxStops)) return false;
    if (!ignorePrice && input.max_price && o.price > input.max_price) return false;
    if (input.max_hours) { const h = hoursOf(o); if (h !== undefined && h > input.max_hours) return false; }
    if (o.return_at && (input.min_nights || input.max_nights)) {
      const nights = nightsOf(o);
      if (input.min_nights && nights < Math.max(1, input.min_nights - extraNights)) return false;
      if (input.max_nights && nights > input.max_nights + extraNights) return false;
    }
    if (input.weekend) { const d = new Date(`${o.departure_at.slice(0, 10)}T12:00:00Z`).getUTCDay(); if (![5, 6, 0].includes(d)) return false; }
    return true;
  };

  const isWeekend = (o: Offer) => {
    if (!o.return_at) return false;
    const dow = (iso: string) => new Date(`${iso.slice(0, 10)}T12:00:00Z`).getUTCDay();
    return [5, 6].includes(dow(o.departure_at)) && [0, 1].includes(dow(o.return_at));
  };
  const inCountry = (o: Offer) => !placeIndex || countrySet.has(placeIndex.byCode.get(o.destination)?.countryCode || "") || destinations.includes(o.destination);
  const fetchPeriod = async (period?: string): Promise<(Offer[] | null)[]> => {
    if (!anywhere) return Promise.all(destinations.map((d) => fetchPrices(d, period)));
    const [list, ...extra] = await Promise.all([fetchPrices(undefined, period), ...destinations.map((d) => fetchPrices(d, period))]);
    if (!placeIndex || !list) return [list];
    // Pays entier : la première réponse donne une date par ville. Avec des filtres, ou peu de villes, on lit les dates de chaque ville.
    const found = [...new Set(list.filter(inCountry).map((o) => o.destination))].filter((d) => !destinations.includes(d));
    if (!narrow && found.length >= 3) return [list, ...extra];
    // La liste générale s'arrête aux destinations les moins chères : pour un pays lointain, on interroge aussi ses villes principales.
    const main = countrySet.size <= 3 ? (await Promise.all([...countrySet].map((c) => citiesOfCountry(c, [], countrySet.size > 1 ? 3 : 6)))).flat().map((c) => c.code) : [];
    const codes = [...new Set([...found.slice(0, 6), ...main])].filter((d) => d !== origin).slice(0, light ? 4 : 7);
    return [list, ...extra, ...(await Promise.all(codes.map((d) => fetchPrices(d, period))))];
  };

  // On essaie d'abord la recherche exacte, puis on élargit (mois, puis toutes dates) en le disant au client.
  const periods: (string | undefined)[] = [];
  if (input.date) periods.push(input.date, input.date.slice(0, 7));
  else if (input.month) periods.push(input.month);
  if (input.strict) periods.splice(1);
  else periods.push(undefined);
  if (!periods.length) periods.push(undefined);
  if (light && periods.length > 2) periods.splice(1, 1);

  let filtered: Offer[] = [];
  let usedIndex = -1;
  let failed = 0;
  let cheapestAny = 0;
  let shortStay = false;
  let otherStay = false;
  for (let i = 0; i < periods.length && !filtered.length; i++) {
    const lists = await fetchPeriod(periods[i]);
    failed += lists.filter((l) => l === null).length;
    const all = lists.flatMap((l) => l || []).filter((o) => keep(o, true)).filter(inCountry);
    if (all.length) cheapestAny = Math.min(cheapestAny || Infinity, ...all.map((o) => o.price));
    filtered = lists.flatMap((l) => l || []).filter((o) => keep(o)).filter(inCountry);
    if (realWeekend && filtered.length) { const exact = filtered.filter(isWeekend); shortStay = !exact.length; if (exact.length) filtered = exact; }
    // Rien pour cette durée dans le mois demandé : on reste sur le mois et on propose les durées les plus proches, avant de changer de mois.
    if (!filtered.length && periods[i] && (input.min_nights || input.max_nights)) {
      filtered = lists.flatMap((l) => l || []).filter((o) => keep(o, false, 4)).filter(inCountry);
      otherStay = filtered.length > 0;
    }
    usedIndex = i;
  }
  // Vrais week-ends du mois demandé, à vérifier en direct quand aucun prix n'est connu pour eux.
  const weekends: { aller: string; retour: string; lien: string; ville?: string }[] = [];
  if (realWeekend && (input.month || input.date) && destinations.length === 1 && !country && (shortStay || otherStay || usedIndex > 0 || !filtered.length)) {
    if (input.date) {
      const dow = new Date(`${input.date}T12:00:00Z`).getUTCDay();
      const retour = new Date(Date.parse(input.date) + (dow === 5 ? 2 : dow === 6 ? 1 : 2) * dayMs).toISOString().slice(0, 10);
      weekends.push({ aller: input.date, retour, lien: bookingLink(origin, { destination: destinations[0], price: 0, departure_at: input.date, return_at: retour }, maxStops === 0, source, pax) });
    } else if (input.month) for (let t = Date.parse(`${input.month}-01T12:00:00Z`); new Date(t).toISOString().slice(0, 7) === input.month; t += dayMs) {
      const aller = new Date(t).toISOString().slice(0, 10);
      if (new Date(t).getUTCDay() !== 5 || aller <= today) continue;
      const retour = new Date(t + 2 * dayMs).toISOString().slice(0, 10);
      weekends.push({ aller, retour, lien: bookingLink(origin, { destination: destinations[0], price: 0, departure_at: aller, return_at: retour }, maxStops === 0, source, pax) });
    }
  }
  // Dates précises sans prix connu : on propose exactement ces dates, prix en direct.
  let titre = weekends.length ? "Tes week-ends, prix en direct" : "";
  if (input.date && !realWeekend && usedIndex > 0 && filtered.length && destinations.length === 1 && !country && !input.strict) {
    const nights = input.min_nights ? Math.round((input.min_nights + (input.max_nights || input.min_nights)) / 2) : 7;
    const retour = input.one_way ? undefined : new Date(Date.parse(input.date) + nights * dayMs).toISOString().slice(0, 10);
    weekends.push({ aller: input.date, retour: retour || "", lien: bookingLink(origin, { destination: destinations[0], price: 0, departure_at: input.date, return_at: retour }, maxStops === 0, source, pax) });
    titre = "Tes dates exactes, prix en direct";
  }
  // Aucun prix connu pour ce pays ou ces villes : on propose quand même leurs aéroports principaux, prix en direct.
  if (!filtered.length && !failed && (country || destinations.length)) {
    const list = [...destinations, ...(country ? (await citiesOfCountry(country, [], countrySet.size > 1 ? 5 : Math.min(5, MAIN_CITIES[country]?.length || 3))).map((c) => c.code) : [])].filter((d) => d !== origin).slice(0, 5);
    if (!weekends.length) {
      titre = "Voir les prix en direct";
      const nights = input.min_nights ? Math.round((input.min_nights + (input.max_nights || input.min_nights)) / 2) : 7;
      const start = input.date || (input.month && input.month > today.slice(0, 7) ? `${input.month}-10` : new Date(Date.now() + 30 * dayMs).toISOString().slice(0, 10));
      const aller = start > today ? start : today;
      const retour = input.one_way ? undefined : new Date(Date.parse(aller) + nights * dayMs).toISOString().slice(0, 10);
      const labels = await cityNames(list);
      for (const d of list) weekends.push({ aller, retour: retour || "", ville: (placeIndex?.byCode.get(d) && displayName(d, placeIndex.byCode.get(d)!.name)) || displayName(d, labels.get(d) || d), lien: bookingLink(origin, { destination: d, price: 0, departure_at: aller, return_at: retour }, maxStops === 0, source, pax) });
    }
  }
  const live = weekends.length ? { weekends, titre } : {};
  if (!filtered.length && input.max_price && cheapestAny && !failed) return { error: `Aucun vol à moins de ${input.max_price} € pour cette recherche : le moins cher que je connais est à ${Math.ceil(cheapestAny)} €.`, ...live };
  if (!filtered.length) return failed ? { error: "Beaucoup de recherches en ce moment : réessaie dans quelques secondes." } : { error: "Aucun tarif connu pour cette recherche. Essaie un autre mois ou assouplis les filtres.", ...live };

  let info = "";
  if (usedIndex > 0) {
    if (input.date) info = usedIndex === 1 ? `Pas de prix pour le ${dayName(input.date)} : voici les dates les plus proches en ${monthName(input.date.slice(0, 7))}.` : `Pas de prix connu autour du ${dayName(input.date)} : voici les dates avec un prix les plus proches.`;
    else if (input.month) info = `Pas de prix connu en ${monthName(input.month)} : voici les prochaines dates les moins chères.`;
  }

  if (otherStay) { shortStay = false; info = `${info ? `${info} ` : ""}${realWeekend ? "Pas de prix connu pour un week-end" : "Pas de prix connu pour cette durée"} : voici les séjours les plus proches.`; }
  if (shortStay) info = `${info ? `${info} ` : ""}Pas de prix connu du vendredi au lundi : voici des séjours de 1 à 3 nuits.`;

  const target = input.date ? Date.parse(input.date) : 0;
  const near = (o: Offer) => Math.abs(Date.parse(o.departure_at.slice(0, 10)) - target);
  const gap = (o: Offer) => { const n = nightsOf(o); return Math.max(0, (input.min_nights || 0) - n, input.max_nights ? n - input.max_nights : 0); };
  filtered.sort((a, b) => {
    if (otherStay && gap(a) !== gap(b)) return gap(a) - gap(b);
    if (input.date && usedIndex > 0 && near(a) !== near(b)) return near(a) - near(b);
    return input.sort === "duration" ? (hoursOf(a) ?? 99) - (hoursOf(b) ?? 99) || a.price - b.price : a.price - b.price;
  });
  // Une seule offre par destination et par date d'aller/retour (les doublons viennent de plusieurs compagnies).
  const seen = new Set<string>();
  // « N'importe où » et pays entier : une ligne par ville, la moins chère (sauf si le pays n'a qu'une ou deux villes connues).
  const perCity = anywhere && (!country || destinations.length > 0 || countrySet.size > 1 || new Set(filtered.map((o) => o.destination)).size >= 3);
  const unique = filtered.filter((o) => { const k = perCity ? o.destination : `${o.destination}|${o.departure_at.slice(0, 10)}|${o.return_at?.slice(0, 10) || ""}`; if (seen.has(k)) return false; seen.add(k); return true; });
  // Pays avec deux villes connues : trois dates par ville au plus, pour que Bangkok ne cache pas Phuket.
  const twoCities = !!country && new Set(unique.map((o) => o.destination)).size === 2;
  const perPlace = new Map<string, number>();
  const shown = twoCities ? unique.filter((o) => { const n = (perPlace.get(o.destination) || 0) + 1; perPlace.set(o.destination, n); return n <= 3; }) : unique;
  const top = shown.slice(0, 10);
  // Meilleur choix pour une destination précise : le bon compromis entre prix, durée et escales (comme un voyageur choisirait).
  let best: Offer | undefined;
  if (destinations.length === 1 && !country && !otherStay && shown.length > 2) {
    const score = (o: Offer) => o.price + (hoursOf(o) ?? 12) * 8 + Math.max(o.transfers || 0, o.return_transfers || 0) * 20;
    best = shown.reduce((a, b) => (score(b) < score(a) ? b : a));
    if (!top.includes(best)) top[top.length - 1] = best;
  }
  const offers = top.map((o) => ({
    ...(o === best ? { meilleur: true } : {}),
    destination: o.destination,
    prix_eur: o.price,
    aller: o.departure_at.slice(0, 10),
    retour: o.return_at?.slice(0, 10),
    escales: Math.max(o.transfers || 0, o.return_transfers || 0), // le pire des deux sens, pas la somme
    duree_h: hoursOf(o) ? Math.round(hoursOf(o)! * 10) / 10 : undefined,
    lien: bookingLink(origin, o, maxStops === 0, source, pax),
  }));
  const names = await cityNames([...new Set(offers.map((o) => o.destination))]);
  if (placeIndex) for (const o of offers) { const c = placeIndex.byCode.get(o.destination); if (c) names.set(o.destination, displayName(o.destination, c.name)); }
  // Outre-mer : on affiche le nom que les voyageurs cherchent (« La Réunion » plutôt que « Saint Denis »).
  for (const o of offers) names.set(o.destination, displayName(o.destination, names.get(o.destination) || o.destination));
  return { offres: offers.map((o) => ({ ...o, ville: (names.get(o.destination) || o.destination).replace(/^Ville de /, "") })), ...(info ? { info } : {}), ...live, ...(usedIndex > 0 && !(input.date && usedIndex === 1) ? { ailleurs: true } : {}) };
}

// Grands aéroports où se rabattre quand rien n'est connu au départ de la ville demandée.
const HUBS: [string, string, number, number][] = [["PAR", "Paris", 48.86, 2.35], ["LYS", "Lyon", 45.72, 5.08], ["MRS", "Marseille", 43.44, 5.22], ["NCE", "Nice", 43.66, 7.21], ["TLS", "Toulouse", 43.63, 1.36], ["BOD", "Bordeaux", 44.83, -0.72], ["NTE", "Nantes", 47.15, -1.61], ["GVA", "Genève", 46.24, 6.11], ["BSL", "Bâle-Mulhouse", 47.59, 7.53], ["BRU", "Bruxelles", 50.9, 4.48]];
const km = (a: number, b: number, c: number, d: number) => { const r = Math.PI / 180, x = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };

/** Recherche complète : si rien n'est connu depuis la ville demandée, on regarde l'aéroport voisin puis Paris, en le disant. */
export async function searchFlights(input: Search, source: string): Promise<Awaited<ReturnType<typeof searchFrom>> & { depart?: { code: string; name: string } }> {
  const budget: Budget = { left: 42 };
  const own = await searchFrom(input, source, budget);
  // « ailleurs » : des prix existent, mais pas au moment demandé. On regarde alors si l'aéroport voisin en a pour ces dates.
  const missed = "offres" in own && (own as { ailleurs?: boolean }).ailleurs;
  if (("offres" in own && !missed) || input.strict || !(input.country || input.destination || input.destinations?.length) || (!missed && !own.error?.startsWith("Aucun tarif"))) return own;
  const origin = (input.origin || "").toUpperCase();
  const at = (await getIndex()).byCode.get(origin);
  if (at?.lat === undefined || at.lon === undefined) return own;
  const near = HUBS.map(([code, name, lat, lon]) => ({ code, name, d: km(at.lat!, at.lon!, lat, lon) })).filter((h) => h.code !== origin && !(input.destinations || []).includes(h.code)).sort((a, b) => a.d - b.d);
  const tries = [near.find((h) => h.d < 260), near.find((h) => h.code === "PAR" && h.d < 1100)].filter((h, i, all) => h && all.findIndex((x) => x?.code === h.code) === i) as typeof near;
  const found = await Promise.all(tries.map((h) => searchFrom({ ...input, origin: h.code }, source, budget, true)));
  const i = found.findIndex((r) => "offres" in r && !(missed && (r as { ailleurs?: boolean }).ailleurs));
  if (i < 0) return own;
  const r = found[i] as { offres: unknown[]; info?: string };
  const live = own as { weekends?: unknown[]; titre?: string };
  return { ...r, ...(live.weekends ? { weekends: live.weekends, titre: `Depuis ${displayName(origin, at.name)}, prix en direct` } : {}), depart: { code: tries[i].code, name: tries[i].name }, info: `Pas de prix ${missed ? "à ces dates" : "récent"} au départ ${from(displayName(origin, at.name))} : voici les vols depuis ${tries[i].name}.${r.info ? ` ${r.info}` : ""}` } as unknown as typeof own & { depart: { code: string; name: string } };
}

// Frein simple par visiteur (mémoire locale) ; à doubler d'une règle Cloudflare.
const hits = new Map<string, number[]>();
export function allowed(id: string, max = 10, windowMs = 60000) {
  const now = Date.now();
  const recent = (hits.get(id) || []).filter((t) => now - t < windowMs);
  if (recent.length >= max) return false;
  if (hits.size > 5000) hits.clear();
  hits.set(id, [...recent, now]);
  return true;
}
