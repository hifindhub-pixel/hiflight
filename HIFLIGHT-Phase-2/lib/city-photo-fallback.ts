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
  const job = fetch(`https://fr.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(name.replace(/\s*\(.*\)$/, ""))}`)
    .then(async (response) => {
      if (!response.ok) return null;
      const data = (await response.json()) as { type?: string; thumbnail?: { source?: string } };
      const source = data.type === "standard" ? data.thumbnail?.source : undefined;
      // La vignette fait 330 px : on demande la même image en 960 px pour qu'elle reste nette sur la carte.
      return source && source.startsWith("https://upload.wikimedia.org/") ? source.replace(/\/\d+px-/, "/960px-") : null;
    })
    .catch(() => undefined)
    .then((url) => {
      if (url !== undefined) { try { window.localStorage.setItem(key, JSON.stringify({ url, at: Date.now() })); } catch { /* plein */ } }
      pending.delete(key);
      return url ?? null;
    });
  pending.set(key, job);
  return job;
}
