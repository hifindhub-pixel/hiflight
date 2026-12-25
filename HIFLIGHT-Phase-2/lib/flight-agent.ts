// Recherche de vols guidée HiFlight (sans IA) : page /assistant et application.
import { airportCities } from "@/lib/airports";
import { getIndex } from "@/lib/places";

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
  strict?: boolean;        // pas d'élargissement de dates (alertes de prix : on compare toujours la même recherche)
};
type Offer = { destination: string; price: number; departure_at: string; return_at?: string; transfers?: number; return_transfers?: number; duration?: number; duration_to?: number; duration_back?: number };

const ddmm = (iso: string) => iso.slice(8, 10) + iso.slice(5, 7);

export function bookingLink(origin: string, offer: Offer, direct: boolean, source: string) {
  const url = new URL(SEARCH_URL);
  url.searchParams.set("flightSearch", `${origin}${ddmm(offer.departure_at)}${offer.destination}${offer.return_at ? ddmm(offer.return_at) : ""}1`);
  if (direct) url.searchParams.set("direct", "true");
  url.searchParams.set("utm_source", "hiflight");
  url.searchParams.set("utm_medium", "agent");
  url.searchParams.set("utm_campaign", source);
  return url.toString();
}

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

const monthName = (m: string) => new Date(`${m}-01T12:00:00`).toLocaleDateString("fr-FR", { month: "long" });
const dayName = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString("fr-FR", { day: "numeric", month: "long" });

// Sans destination : « n'importe où ». Avec une ou plusieurs destinations (ex. tous les aéroports d'un pays) : les dates les moins chères.
export async function searchFlights(input: Search, source: string) {
  const origin = (input.origin || "").toUpperCase();
  const destinations = [...new Set([...(input.destinations || []), ...(input.destination ? [input.destination] : [])].map((d) => d.toUpperCase()))].slice(0, 8);
  if (!/^[A-Z]{3}$/.test(origin) || destinations.some((d) => !/^[A-Z]{3}$/.test(d))) return { error: "Code de ville invalide." };
  if (input.month && !/^\d{4}-(0[1-9]|1[0-2])$/.test(input.month)) return { error: "Mois invalide." };
  const validDay = (iso: string) => { const t = Date.parse(`${iso}T12:00:00Z`); return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === iso; };
  if (input.date && (!/^\d{4}-\d{2}-\d{2}$/.test(input.date) || !validDay(input.date))) return { error: "Date invalide." };
  const token = (process.env.TP_TOKEN || process.env.TRAVELPAYOUTS_TOKEN || "").trim();
  const country = /^[A-Za-z]{2}$/.test(input.country || "") ? (input.country as string).toUpperCase() : "";
  const anywhere = destinations.length === 0;
  // « Week-end » = 1 à 3 nuits : on cherche un vrai week-end (départ vendredi ou samedi, retour dimanche ou lundi).
  const realWeekend = input.min_nights === 1 && input.max_nights === 3 && !input.date && !input.one_way;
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
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await fetch(url, { headers: { "X-Access-Token": token }, signal: AbortSignal.timeout(7000) });
        if (response.ok) return ((await response.json()) as { data?: Offer[] }).data || [];
        if (response.status < 500 && response.status !== 429) return null;
      } catch { /* nouvelle tentative */ }
    }
    return null;
  };

  const today = new Date().toISOString().slice(0, 10);
  const maxStops = input.direct ? 0 : input.max_stops;
  const dayMs = 86400000;
  const hoursOf = (o: Offer) => {
    const minutes = o.duration_to ?? (o.duration ? (o.return_at ? o.duration / 2 : o.duration) : undefined);
    return minutes ? minutes / 60 : undefined;
  };
  const keep = (o: Offer, ignorePrice = false) => {
    if (!o.destination || !(o.price > 0) || !(o.departure_at?.slice(0, 10) >= today)) return false;
    if (maxStops !== undefined && ((o.transfers || 0) > maxStops || (o.return_transfers || 0) > maxStops)) return false;
    if (!ignorePrice && input.max_price && o.price > input.max_price) return false;
    if (input.max_hours) { const h = hoursOf(o); if (h !== undefined && h > input.max_hours) return false; }
    if (o.return_at && (input.min_nights || input.max_nights)) {
      const nights = Math.round((Date.parse(o.return_at.slice(0, 10)) - Date.parse(o.departure_at.slice(0, 10))) / dayMs);
      if (input.min_nights && nights < input.min_nights) return false;
      if (input.max_nights && nights > input.max_nights) return false;
    }
    if (input.weekend) { const d = new Date(`${o.departure_at.slice(0, 10)}T12:00:00Z`).getUTCDay(); if (![5, 6, 0].includes(d)) return false; }
    return true;
  };

  const isWeekend = (o: Offer) => {
    if (!o.return_at) return false;
    const dow = (iso: string) => new Date(`${iso.slice(0, 10)}T12:00:00Z`).getUTCDay();
    return [5, 6].includes(dow(o.departure_at)) && [0, 1].includes(dow(o.return_at));
  };
  const inCountry = (o: Offer) => !placeIndex || placeIndex.byCode.get(o.destination)?.countryCode === country;
  const fetchPeriod = async (period?: string): Promise<(Offer[] | null)[]> => {
    if (!anywhere) return Promise.all(destinations.map((d) => fetchPrices(d, period)));
    const list = await fetchPrices(undefined, period);
    if (!placeIndex || !list) return [list];
    // Pays entier : la première réponse donne une date par ville. Avec des filtres, ou peu de villes, on lit les dates de chaque ville.
    const codes = [...new Set(list.filter(inCountry).map((o) => o.destination))].slice(0, 8);
    if (!codes.length || (!narrow && codes.length >= 3)) return [list];
    return [list, ...(await Promise.all(codes.map((d) => fetchPrices(d, period))))];
  };

  // On essaie d'abord la recherche exacte, puis on élargit (mois, puis toutes dates) en le disant au client.
  const periods: (string | undefined)[] = [];
  if (input.date) periods.push(input.date, input.date.slice(0, 7));
  else if (input.month) periods.push(input.month);
  if (input.strict) periods.splice(1);
  else periods.push(undefined);
  if (!periods.length) periods.push(undefined);

  let filtered: Offer[] = [];
  let usedIndex = -1;
  let failed = 0;
  let cheapestAny = 0;
  let shortStay = false;
  for (let i = 0; i < periods.length && !filtered.length; i++) {
    const lists = await fetchPeriod(periods[i]);
    failed += lists.filter((l) => l === null).length;
    const all = lists.flatMap((l) => l || []).filter((o) => keep(o, true)).filter(inCountry);
    if (all.length) cheapestAny = Math.min(cheapestAny || Infinity, ...all.map((o) => o.price));
    filtered = lists.flatMap((l) => l || []).filter((o) => keep(o)).filter(inCountry);
    if (realWeekend && filtered.length) { const exact = filtered.filter(isWeekend); shortStay = !exact.length; if (exact.length) filtered = exact; }
    usedIndex = i;
  }
  if (!filtered.length && input.max_price && cheapestAny && !failed) return { error: `Aucun vol à moins de ${input.max_price} € pour cette recherche : le moins cher que je connais est à ${Math.ceil(cheapestAny)} €.` };
  if (!filtered.length) return failed ? { error: "Tarifs momentanément indisponibles." } : { error: "Aucun tarif connu pour cette recherche. Essaie un autre mois ou assouplis les filtres." };

  let info = "";
  if (usedIndex > 0) {
    if (input.date) info = usedIndex === 1 ? `Pas de prix pour le ${dayName(input.date)} : voici les dates les plus proches en ${monthName(input.date.slice(0, 7))}.` : `Pas de prix connu autour du ${dayName(input.date)} : voici les dates avec un prix les plus proches.`;
    else if (input.month) info = `Pas de prix connu en ${monthName(input.month)} : voici les prochaines dates les moins chères.`;
  }

  if (shortStay) info = `${info ? `${info} ` : ""}Pas de prix connu du vendredi au lundi : voici des séjours de 1 à 3 nuits.`;

  const target = input.date ? Date.parse(input.date) : 0;
  const near = (o: Offer) => Math.abs(Date.parse(o.departure_at.slice(0, 10)) - target);
  filtered.sort((a, b) => {
    if (input.date && usedIndex > 0 && near(a) !== near(b)) return near(a) - near(b);
    return input.sort === "duration" ? (hoursOf(a) ?? 99) - (hoursOf(b) ?? 99) || a.price - b.price : a.price - b.price;
  });
  // Une seule offre par destination et par date d'aller/retour (les doublons viennent de plusieurs compagnies).
  const seen = new Set<string>();
  // « N'importe où » et pays entier : une ligne par ville, la moins chère (sauf si le pays n'a qu'une ou deux villes connues).
  const perCity = anywhere && (!country || new Set(filtered.map((o) => o.destination)).size >= 3);
  const unique = filtered.filter((o) => { const k = perCity ? o.destination : `${o.destination}|${o.departure_at.slice(0, 10)}|${o.return_at?.slice(0, 10) || ""}`; if (seen.has(k)) return false; seen.add(k); return true; });
  const offers = unique.slice(0, 10).map((o) => ({
    destination: o.destination,
    prix_eur: o.price,
    aller: o.departure_at.slice(0, 10),
    retour: o.return_at?.slice(0, 10),
    escales: Math.max(o.transfers || 0, o.return_transfers || 0), // le pire des deux sens, pas la somme
    duree_h: hoursOf(o) ? Math.round(hoursOf(o)! * 10) / 10 : undefined,
    lien: bookingLink(origin, o, maxStops === 0, source),
  }));
  const names = await cityNames([...new Set(offers.map((o) => o.destination))]);
  if (placeIndex) for (const o of offers) { const c = placeIndex.byCode.get(o.destination); if (c) names.set(o.destination, c.name); }
  // Outre-mer : on affiche le nom que les voyageurs cherchent (« La Réunion » plutôt que « Saint Denis »).
  const overseas: Record<string, string> = { RUN: "La Réunion (Saint-Denis)", PTP: "Guadeloupe (Pointe-à-Pitre)", FDF: "Martinique (Fort-de-France)", CAY: "Guyane (Cayenne)", DZA: "Mayotte", PPT: "Tahiti (Papeete)", NOU: "Nouvelle-Calédonie (Nouméa)", ZSE: "La Réunion (Saint-Pierre)", PMI: "Palma de Majorque" };
  for (const code of Object.keys(overseas)) if (names.has(code) || offers.some((o) => o.destination === code)) names.set(code, overseas[code]);
  return { offres: offers.map((o) => ({ ...o, ville: (names.get(o.destination) || o.destination).replace(/^Ville de /, "") })), ...(info ? { info } : {}) };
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
