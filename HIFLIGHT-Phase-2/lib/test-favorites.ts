/**
 * Favoris de TEST, stockés dans le navigateur (localStorage) en attendant le branchement sur Supabase.
 * À remplacer par la table favorite_routes (+ prix à l'ajout, seuil d'alerte, consentement) avant toute mise en ligne.
 */
export type TestFav = {
  id: string; from: string; fromCode: string; to: string; toCode: string;
  date: string; dateLabel: string; time: string; stops: number; duration: string;
  saved: number; now: number; history: number[]; alert: boolean; threshold: number; link?: string;
};

const KEY = "hf_test_favs";
const EVENT = "hf-favs";

export function loadFavs(): TestFav[] | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as TestFav[]) : null;
  } catch { return null; }
}

function writeLocal(list: TestFav[]) {
  try { window.localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* stockage indisponible */ }
  window.dispatchEvent(new Event(EVENT));
}

// Connecté ET table disponible : chaque changement est aussi envoyé au compte (après 600 ms de calme).
let remote = false;
let timer: ReturnType<typeof setTimeout> | undefined;

function push(list: TestFav[]) {
  if (!remote) return;
  clearTimeout(timer);
  timer = setTimeout(() => {
    void fetch("/api/favorites/", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ favorites: list }) }).catch(() => undefined);
  }, 600);
}

export function saveFavs(list: TestFav[]) {
  writeLocal(list);
  push(list);
}

const dayLabel = (iso: string) => new Intl.DateTimeFormat("fr-FR", { weekday: "short", day: "numeric", month: "short" }).format(new Date(`${iso}T12:00:00`));

/** À appeler quand l'utilisateur est connecté. Retourne null si le compte n'est pas joignable (on reste en local). */
export async function syncFromServer(): Promise<{ emailAlerts: boolean } | null> {
  try {
    const response = await fetch("/api/favorites/", { cache: "no-store" });
    if (!response.ok) { remote = false; return null; }
    const data = (await response.json()) as { favorites: Omit<TestFav, "dateLabel" | "time">[]; emailAlerts: boolean };
    remote = true;
    const local = loadFavs() || [];
    const server: TestFav[] = data.favorites.map((f) => ({ ...f, dateLabel: dayLabel(f.date), time: "" }));
    // Premier passage : les favoris posés avant la connexion rejoignent le compte (sans doublon).
    const known = new Set(server.map((f) => f.id));
    const merged = [...server, ...local.filter((f) => !known.has(f.id))];
    writeLocal(merged);
    if (merged.length !== server.length) push(merged);
    return { emailAlerts: data.emailAlerts };
  } catch { remote = false; return null; }
}

export async function setEmailAlerts(value: boolean): Promise<boolean> {
  try {
    const response = await fetch("/api/favorites/", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ emailAlerts: value }) });
    return response.ok;
  } catch { return false; }
}

export function onFavsChange(callback: () => void) {
  window.addEventListener(EVENT, callback);
  window.addEventListener("storage", callback);
  return () => { window.removeEventListener(EVENT, callback); window.removeEventListener("storage", callback); };
}

export function countDrops(list: TestFav[] | null) {
  return (list || []).filter((f) => f.now < f.saved).length;
}
