/**
 * Photo d'une ville sans photo choisie à la main (lib/city-photos.ts).
 * Ordre : site emblématique précisé ci-dessous > bannière Wikivoyage (en, puis fr) > image de l'article Wikipédia.
 * Les images viennent de Wikimedia Commons (libres de droits, à créditer). Cartes, drapeaux et logos sont écartés.
 * Résultat gardé 30 jours dans le navigateur ; null si rien de fiable (le visuel de repli s'affiche alors).
 */
const DAYS = 30;
const pending = new Map<string, Promise<string | null>>();

// Quand la source automatique n'est pas emblématique : « langue:titre de l'article » dont l'image principale sert de photo.
const LANDMARK: Record<string, string> = {
  HKT: "en:Phuket Province", // baie et plages plutôt que la vieille ville
  SVQ: "fr:Plaza de España (Séville)",
  TLV: "fr:Jaffa",
  DPS: "fr:Bali", // rizières de Bali
  SXB: "fr:Cathédrale Notre-Dame de Strasbourg",
  BRU: "fr:Grand-Place de Bruxelles",
  OSL: "en:Oslo Opera House",
};

const BAD_FILE = /(^|[/_-])(map|carte|plan|locator|location|district|flag|drapeau|logo|coat|blason|armoiries|seal|emblem)|\.svg/i;

function big(source?: string) {
  try {
    if (!source) return null;
    const url = new URL(source);
    const file = decodeURIComponent(url.pathname.split("/").pop() || "");
    if (url.protocol !== "https:" || !["upload.wikimedia.org", "thumb.wikimedia.org"].includes(url.hostname) || BAD_FILE.test(file)) return null;
    return source.replace(/\/\d+px-/, "/960px-");
  } catch { return null; }
}

async function summary(host: string, title: string) {
  const response = await fetch(`https://${host}/api/rest_v1/page/summary/${encodeURIComponent(title)}`);
  if (!response.ok) return null;
  const data = (await response.json()) as { type?: string; thumbnail?: { source?: string } };
  return data.type === "standard" ? big(data.thumbnail?.source) : null;
}

async function resolve(code: string, name: string) {
  const clean = name.replace(/\s*\(.*\)$/, "").trim();
  const norm = (v: string) => v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const attempt = async (job: () => Promise<string | null>) => { try { return await job(); } catch { return null; } };

  const landmark = LANDMARK[code];
  if (landmark) {
    const [lang, title] = [landmark.slice(0, 2), landmark.slice(3)];
    const photo = await attempt(() => summary(`${lang}.wikipedia.org`, title));
    if (photo) return photo;
  }
  const banner = (await attempt(() => summary("en.wikivoyage.org", clean))) || (await attempt(() => summary("fr.wikivoyage.org", clean)));
  if (banner) return banner;
  const article = await attempt(() => summary("fr.wikipedia.org", clean));
  if (article) return article;
  // Page d'homonymie (ex. Phuket) : on cherche l'article « ville ».
  return attempt(async () => {
    const search = await fetch(`https://fr.wikipedia.org/w/api.php?${new URLSearchParams({ action: "query", format: "json", origin: "*", generator: "search", gsrsearch: `${clean} ville`, gsrlimit: "3", prop: "pageimages", piprop: "thumbnail", pithumbsize: "960" })}`);
    if (!search.ok) return null;
    const pages = Object.values(((await search.json()) as { query?: { pages?: Record<string, { index: number; title: string; thumbnail?: { source?: string } }> } }).query?.pages || {}).sort((x, y) => x.index - y.index);
    return big(pages.find((p) => p.thumbnail && norm(p.title).startsWith(norm(clean)) && big(p.thumbnail.source))?.thumbnail?.source);
  });
}

export function cityPhotoFallback(code: string, name: string): Promise<string | null> {
  const key = `hf_cityphoto3_${code}`; // « 3 » : liste de sites emblématiques élargie, l'ancien cache est ignoré
  try {
    const cached = JSON.parse(window.localStorage.getItem(key) || "null") as { url: string | null; at: number } | null;
    if (cached && Date.now() - cached.at < DAYS * 86400000) return Promise.resolve(cached.url);
  } catch { /* cache illisible */ }
  const running = pending.get(key);
  if (running) return running;
  const job = resolve(code, name).then((url) => {
    try { window.localStorage.setItem(key, JSON.stringify({ url, at: Date.now() })); } catch { /* plein */ }
    pending.delete(key);
    return url;
  });
  pending.set(key, job);
  return job;
}
