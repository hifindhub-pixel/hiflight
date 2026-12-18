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

export function saveFavs(list: TestFav[]) {
  try { window.localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* stockage indisponible */ }
  window.dispatchEvent(new Event(EVENT));
}

export function onFavsChange(callback: () => void) {
  window.addEventListener(EVENT, callback);
  window.addEventListener("storage", callback);
  return () => { window.removeEventListener(EVENT, callback); window.removeEventListener("storage", callback); };
}

export function countDrops(list: TestFav[] | null) {
  return (list || []).filter((f) => f.now < f.saved).length;
}
