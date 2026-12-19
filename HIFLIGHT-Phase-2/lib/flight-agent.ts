// Recherche de vols guidée HiFlight (sans IA) : page /assistant et application.
const PRICE_API = process.env.TP_API_BASE || "https://api.travelpayouts.com";
const SEARCH_URL = process.env.NEXT_PUBLIC_SEARCH_URL || "https://vols.hiflight.fr";

type Search = {
  origin?: string; destination?: string; month?: string; direct?: boolean; one_way?: boolean;
  max_stops?: number;      // escales max par sens (0 = direct)
  max_price?: number;      // budget max en €
  min_nights?: number; max_nights?: number; // durée du séjour
  max_hours?: number;      // durée max du trajet aller, en heures
  weekend?: boolean;       // départ le vendredi, samedi ou dimanche
  sort?: "price" | "duration";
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
async function cityNames() {
  if (cities) return cities;
  try {
    const response = await fetch(new URL("/data/fr/cities.json", PRICE_API), { signal: AbortSignal.timeout(8000) });
    const list = (await response.json()) as { code: string; name?: string | null }[];
    cities = new Map(list.filter((c) => c.name).map((c) => [c.code, c.name as string]));
    return cities;
  } catch {
    return new Map<string, string>();
  }
}

// Sans destination : « n'importe où ». Avec destination : les dates les moins chères.
export async function searchFlights(input: Search, source: string) {
  const origin = (input.origin || "").toUpperCase();
  const destination = (input.destination || "").toUpperCase();
  if (!/^[A-Z]{3}$/.test(origin) || (destination && !/^[A-Z]{3}$/.test(destination))) return { error: "Code de ville invalide." };
  if (input.month && !/^\d{4}-\d{2}$/.test(input.month)) return { error: "Mois invalide (AAAA-MM)." };
  const url = new URL("/aviasales/v3/prices_for_dates", PRICE_API);
  const params: Record<string, string> = {
    origin, currency: "eur", market: "fr", sorting: "price", limit: "100",
    direct: String(!!input.direct), one_way: String(!!input.one_way), unique: String(!destination),
  };
  if (destination) params.destination = destination;
  if (input.month) params.departure_at = input.month;
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  const token = (process.env.TP_TOKEN || process.env.TRAVELPAYOUTS_TOKEN || "").trim();
  // Une seule nouvelle tentative en cas de coupure ou d'erreur serveur passagère.
  let response: Response | null = null;
  for (let attempt = 0; attempt < 2 && !(response && response.ok); attempt++) {
    try { response = await fetch(url, { headers: { "X-Access-Token": token }, signal: AbortSignal.timeout(10000) }); } catch { response = null; }
    if (response && response.status < 500 && response.status !== 429) break;
  }
  if (!response || !response.ok) return { error: "Tarifs momentanément indisponibles." };
  const payload = (await response.json()) as { data?: Offer[] };
  const today = new Date().toISOString().slice(0, 10);
  const maxStops = input.direct ? 0 : input.max_stops;
  const dayMs = 86400000;
  const hoursOf = (o: Offer) => {
    const minutes = o.duration_to ?? (o.duration ? (o.return_at ? o.duration / 2 : o.duration) : undefined);
    return minutes ? minutes / 60 : undefined;
  };
  const filtered = (payload.data || []).filter((o) => {
    if (!o.destination || !(o.price > 0) || !(o.departure_at?.slice(0, 10) >= today)) return false;
    if (maxStops !== undefined && ((o.transfers || 0) > maxStops || (o.return_transfers || 0) > maxStops)) return false;
    if (input.max_price && o.price > input.max_price) return false;
    if (input.max_hours) { const h = hoursOf(o); if (h !== undefined && h > input.max_hours) return false; }
    if (o.return_at && (input.min_nights || input.max_nights)) {
      const nights = Math.round((Date.parse(o.return_at.slice(0, 10)) - Date.parse(o.departure_at.slice(0, 10))) / dayMs);
      if (input.min_nights && nights < input.min_nights) return false;
      if (input.max_nights && nights > input.max_nights) return false;
    }
    if (input.weekend) { const d = new Date(`${o.departure_at.slice(0, 10)}T12:00:00Z`).getUTCDay(); if (![5, 6, 0].includes(d)) return false; }
    return true;
  });
  filtered.sort((a, b) => input.sort === "duration" ? (hoursOf(a) ?? 99) - (hoursOf(b) ?? 99) || a.price - b.price : a.price - b.price);
  // Une seule offre par destination et par date d'aller/retour (les doublons viennent de plusieurs compagnies).
  const seen = new Set<string>();
  const unique = filtered.filter((o) => { const k = `${o.destination}|${o.departure_at.slice(0, 10)}|${o.return_at?.slice(0, 10) || ""}`; if (seen.has(k)) return false; seen.add(k); return true; });
  const offers = unique
    .slice(0, 10)
    .map((o) => ({
      destination: o.destination,
      prix_eur: o.price,
      aller: o.departure_at.slice(0, 10),
      retour: o.return_at?.slice(0, 10),
      escales: Math.max(o.transfers || 0, o.return_transfers || 0), // le pire des deux sens, pas la somme
      duree_h: hoursOf(o) ? Math.round(hoursOf(o)! * 10) / 10 : undefined,
      lien: bookingLink(origin, o, maxStops === 0, source),
    }));
  const names = offers.length ? await cityNames() : new Map<string, string>();
  return offers.length ? { offres: offers.map((o) => ({ ...o, ville: names.get(o.destination) || o.destination })) } : { error: "Aucun tarif connu pour cette recherche. Proposer un autre mois ou assouplir les filtres." };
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
