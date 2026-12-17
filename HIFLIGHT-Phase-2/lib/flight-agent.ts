// Recherche de vols guidée HiFlight (sans IA) : page /assistant et application.
const PRICE_API = process.env.TP_API_BASE || "https://api.travelpayouts.com";
const SEARCH_URL = process.env.NEXT_PUBLIC_SEARCH_URL || "https://vols.hiflight.fr";

type Search = { origin?: string; destination?: string; month?: string; direct?: boolean; one_way?: boolean };
type Offer = { destination: string; price: number; departure_at: string; return_at?: string; transfers?: number; return_transfers?: number };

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
    origin, currency: "eur", market: "fr", sorting: "price", limit: "30",
    direct: String(!!input.direct), one_way: String(!!input.one_way), unique: String(!destination),
  };
  if (destination) params.destination = destination;
  if (input.month) params.departure_at = input.month;
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  const token = (process.env.TP_TOKEN || process.env.TRAVELPAYOUTS_TOKEN || "").trim();
  const response = await fetch(url, { headers: { "X-Access-Token": token }, signal: AbortSignal.timeout(10000) });
  if (!response.ok) return { error: "Tarifs momentanément indisponibles." };
  const payload = (await response.json()) as { data?: Offer[] };
  const today = new Date().toISOString().slice(0, 10);
  const offers = (payload.data || [])
    .filter((o) => o.destination && o.price > 0 && o.departure_at?.slice(0, 10) >= today)
    .sort((a, b) => a.price - b.price)
    .slice(0, 8)
    .map((o) => ({
      destination: o.destination,
      prix_eur: o.price,
      aller: o.departure_at.slice(0, 10),
      retour: o.return_at?.slice(0, 10),
      escales: (o.transfers || 0) + (o.return_transfers || 0),
      lien: bookingLink(origin, o, !!input.direct, source),
    }));
  const names = offers.length ? await cityNames() : new Map<string, string>();
  return offers.length ? { offres: offers.map((o) => ({ ...o, ville: names.get(o.destination) || o.destination })) } : { error: "Aucun tarif connu pour cette recherche. Proposer un autre mois ou autoriser les escales." };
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
