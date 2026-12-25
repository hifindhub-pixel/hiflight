/**
 * « Mes voyages ». HiFlight ne voit pas le paiement (il a lieu chez le partenaire) : on retient le vol ouvert,
 * puis on demande au client, à son retour, s'il l'a réservé (components/altair/TripPrompt.tsx).
 * Le navigateur ne garde que le dernier vol ouvert et les voyages pas encore rattachés à un compte.
 */
export type TripStatus = "declared" | "confirmed" | "cancelled";
export type Trip = {
  id: string; fromCode: string; from: string; toCode: string; to: string;
  depart: string; back?: string; price?: number; bookedAt: string; status: TripStatus;
};
type TripInput = Pick<Trip, "fromCode" | "from" | "toCode" | "to" | "depart"> & { back?: string; price?: number };
type Opened = { trips: Trip[]; askAfter: number; asked: number; expires: number };

const OPENED = "hf_opened_flight";
const LOCAL = "hf_trips";
const EVENT = "hf-trips";
const AFTER_LOGIN = "hf_after_login";
const DAY = 86_400_000;
const AWAY = 30_000; // on laisse au moins 30 s : en dessous, le client n'a pas pu réserver

function read<T>(key: string): T | null {
  try { return JSON.parse(window.localStorage.getItem(key) || "null") as T | null; } catch { return null; }
}
function write(key: string, value: unknown) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(value));
  } catch { /* stockage indisponible */ }
}
const notify = () => window.dispatchEvent(new Event(EVENT));

/** À appeler quand le client ouvre un vol chez le partenaire (une entrée par étape en multi-destinations). */
export function noteOpenedFlight(flights: TripInput[]) {
  const now = Date.now();
  const trips = flights.filter((f) => f.fromCode && f.toCode && f.depart).map((f): Trip => ({
    id: [f.fromCode, f.toCode, f.depart, f.back].filter(Boolean).join("-"),
    fromCode: f.fromCode, from: f.from || f.fromCode, toCode: f.toCode, to: f.to || f.toCode,
    depart: f.depart, back: f.back || undefined, price: f.price && f.price > 0 ? f.price : undefined, bookedAt: "", status: "declared",
  }));
  if (trips.length) write(OPENED, { trips, askAfter: now + AWAY, asked: 0, expires: now + 7 * DAY } satisfies Opened);
}

/** Le vol sur lequel interroger le client maintenant, ou null. */
export function flightToAskAbout(): Trip[] | null {
  const opened = read<Opened>(OPENED);
  if (!opened?.trips?.length) return null;
  if (Date.now() > opened.expires) { write(OPENED, null); return null; }
  return Date.now() >= opened.askAfter ? opened.trips : null;
}

/** « Pas encore » : on redemande une seule fois, le lendemain. */
export function askLater() {
  const opened = read<Opened>(OPENED);
  write(OPENED, opened && opened.asked < 1 ? { ...opened, asked: opened.asked + 1, askAfter: Date.now() + DAY } : null);
}

export function localTrips(): Trip[] { return read<Trip[]>(LOCAL) || []; }

export function confirmBooked(trips: Trip[]) {
  const bookedAt = new Date().toISOString();
  const ids = new Set(trips.map((t) => t.id));
  write(LOCAL, [...localTrips().filter((t) => !ids.has(t.id)), ...trips.map((t) => ({ ...t, bookedAt }))].slice(-50));
  write(OPENED, null);
  notify();
}

let sending: Promise<boolean> | null = null;
/** Connecté : rattache au compte les voyages gardés dans le navigateur. En cas d'échec, ils y restent. */
export function sendLocalTrips(): Promise<boolean> {
  if (sending) return sending;
  const trips = localTrips();
  if (!trips.length) return Promise.resolve(true);
  sending = fetch("/api/trips/", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ trips }) })
    .then((response) => {
      if (!response.ok) return false;
      const sent = new Set(trips.map((t) => t.id));
      write(LOCAL, localTrips().filter((t) => !sent.has(t.id)));
      notify();
      return true;
    }).catch(() => false).finally(() => { sending = null; });
  return sending;
}

/** Voyages du compte + ceux du navigateur pas encore envoyés. `synced` est faux si le compte n'a pas répondu. */
export async function loadTrips(): Promise<{ trips: Trip[]; synced: boolean }> {
  const sent = await sendLocalTrips();
  let account: Trip[] = [];
  let synced = false;
  try {
    const response = await fetch("/api/trips/", { cache: "no-store" });
    if (response.ok) { account = ((await response.json()) as { trips: Trip[] }).trips; synced = sent; }
  } catch { /* hors ligne */ }
  const known = new Set(account.map((t) => t.id));
  return { trips: [...account, ...localTrips().filter((t) => !known.has(t.id))], synced };
}

export async function removeTrip(id: string): Promise<boolean> {
  if (localTrips().some((t) => t.id === id)) { write(LOCAL, localTrips().filter((t) => t.id !== id)); }
  try { return (await fetch(`/api/trips/?id=${encodeURIComponent(id)}`, { method: "DELETE" })).ok; } catch { return false; }
}

export function onTripsChange(callback: () => void) {
  window.addEventListener(EVENT, callback);
  return () => window.removeEventListener(EVENT, callback);
}

/** La connexion Google/Apple perd l'adresse de retour : on la retient dans l'onglet. */
export function returnToTripsAfterLogin() { try { sessionStorage.setItem(AFTER_LOGIN, "1"); } catch { /* rien */ } }
export function wantsTripsAfterLogin() { try { return sessionStorage.getItem(AFTER_LOGIN) === "1"; } catch { return false; } }
export function clearTripsAfterLogin() { try { sessionStorage.removeItem(AFTER_LOGIN); } catch { /* rien */ } }
