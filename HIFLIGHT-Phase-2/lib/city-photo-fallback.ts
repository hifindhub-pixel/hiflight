/**
 * Photo de secours pour les villes sans photo choisie à la main (lib/city-photos.ts) :
 * image principale de l'article Wikipédia de la ville (images libres hébergées par Wikimedia Commons).
 * Résultat gardé 30 jours dans le navigateur ; null si rien de fiable (page d'homonymie, pas d'image).
 */
const DAYS = 30;
const pending = new Map<string, Promise<string | null>>();

export function cityPhotoFallback(code: string, name: string): Promise<string | null> {
  const key = `hf_cityphoto_${code}`;
  try {
    const cached = JSON.parse(window.localStorage.getItem(key) || "null") as { url: string | null; at: number } | null;
    if (cached && Date.now() - cached.at < DAYS * 86400000) return Promise.resolve(cached.url);
  } catch { /* cache illisible */ }
  const running = pending.get(key);
  if (running) return running;
  const clean = name.replace(/\s*\(.*\)$/, "").trim();
  const big = (source?: string) => {
    try {
      const host = source ? new URL(source).hostname : "";
      return source && source.startsWith("https://") && (host === "upload.wikimedia.org" || host === "thumb.wikimedia.org") ? source.replace(/\/\d+px-/, "/960px-") : null;
    } catch { return null; }
  };
  const norm = (v: string) => v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

  // 1) l'article portant exactement le nom ; 2) si c'est une page d'homonymie (ex. Phuket), recherche de l'article « ville ».
  const job = (async () => {
    const summary = await fetch(`https://fr.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(clean)}`);
    if (summary.ok) {
      const data = (await summary.json()) as { type?: string; thumbnail?: { source?: string } };
      const photo = data.type === "standard" ? big(data.thumbnail?.source) : null;
      if (photo) return photo;
    }
    const search = await fetch(`https://fr.wikipedia.org/w/api.php?${new URLSearchParams({ action: "query", format: "json", origin: "*", generator: "search", gsrsearch: `${clean} ville`, gsrlimit: "3", prop: "pageimages", piprop: "thumbnail", pithumbsize: "960" })}`);
    if (!search.ok) return null;
    const pages = Object.values(((await search.json()) as { query?: { pages?: Record<string, { index: number; title: string; thumbnail?: { source?: string } }> } }).query?.pages || {}).sort((x, y) => x.index - y.index);
    const hit = pages.find((p) => p.thumbnail && norm(p.title).startsWith(norm(clean)));
    return big(hit?.thumbnail?.source);
  })()
    .catch(() => undefined)
    .then((url) => {
      if (url !== undefined) { try { window.localStorage.setItem(key, JSON.stringify({ url, at: Date.now() })); } catch { /* plein */ } }
      pending.delete(key);
      return url ?? null;
    });
  pending.set(key, job);
  return job;
}
