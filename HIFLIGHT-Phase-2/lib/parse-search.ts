// Comprend une phrase de recherche courante (« vols depuis Montpellier vers Oran le 27 décembre ») sans IA :
// instantané, gratuit et précis. L'IA ne sert qu'en secours quand la phrase est inhabituelle.
export type ParsedSearch = {
  origin: string; destination: string; anywhere: boolean;
  month: string; date: string; stops: 0 | 1 | null; max_price: number | null; stay: string; weekend: boolean; one_way?: boolean;
};

const MONTHS = ["janvier", "fevrier", "mars", "avril", "mai", "juin", "juillet", "aout", "septembre", "octobre", "novembre", "decembre"];
const norm = (v: string) => v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[’`]/g, "'").replace(/[,;!?:]/g, " ").replace(/\s+/g, " ").trim();
const pad = (n: number) => String(n).padStart(2, "0");

/** Année du prochain jour/mois à venir (un 27 décembre déjà passé devient celui de l'an prochain). */
function upcoming(day: number, month: number, today: string, year?: number) {
  const y = year ?? Number(today.slice(0, 4));
  let iso = `${y}-${pad(month)}-${pad(day)}`;
  if (!year && iso < today) iso = `${y + 1}-${pad(month)}-${pad(day)}`;
  const d = new Date(`${iso}T12:00:00Z`);
  return d.getUTCDate() === day ? iso : "";
}

const STOP = "vers|pour|direction|destination|a|au|aux|en|le|la|les|l'|du|dans|avec|sans|direct|budget|pas|moins|max|maximum|depuis|week-end|weekend|semaine|semaines|\\d";

const NOISE = /\b(?:je|j'|tu|on|veux|voudrais|voudrait|souhaite|aimerais|cherche|chercher|recherche|rechercher|trouve|trouver|donne|moi|me|un|une|des|du|de|d'|le|la|les|l'|vol|vols|billet|billets|avion|avions|partir|aller|voyager|voyage|pas cher|pas chers|moins cher|le moins cher|svp|stp|s'il te plait|s'il vous plait|merci|bonjour|salut|hello|avec|budget|cet|cette|ce|mon|ma|mes|ete|hiver|semaines?|week-?ends?|euros?|eur|simple|retour|aller-retour|allers-retours|a\/r|ar|\d+)\b/g;

/** Date ou mois cités dans une phrase (sert aussi quand l'IA a compris le reste). */
export function extractWhen(input: string, today = new Date().toISOString().slice(0, 10)) {
  const r = parseSearch(`depuis x vers y ${input}`, today);
  return r ? { date: r.date, month: r.month } : { date: "", month: "" };
}

export function parseSearch(input: string, today = new Date().toISOString().slice(0, 10), out?: { dest_only?: string; rest?: string; base?: Omit<ParsedSearch, "origin" | "destination" | "anywhere"> }): ParsedSearch | null {
  let t = ` ${norm(input)} `;
  let date = "", month = "";

  // Date précise : « le 27 décembre », « 27/12 », « 27/12/2026 », « demain »
  const named = t.match(new RegExp(`\\s(?:le |du )?(\\d{1,2})(?:er)? (${MONTHS.join("|")})(?: (\\d{4}))?(?=\\s)`));
  const slash = t.match(/\s(?:le |du )?(\d{1,2})[\/.-](\d{1,2})(?:[\/.-](\d{2,4}))?(?=\s)/);
  if (named) {
    date = upcoming(Number(named[1]), MONTHS.indexOf(named[2]) + 1, today, named[3] ? Number(named[3]) : undefined);
    t = t.replace(named[0], " ");
  } else if (slash) {
    const y = slash[3] ? (slash[3].length === 2 ? 2000 + Number(slash[3]) : Number(slash[3])) : undefined;
    date = upcoming(Number(slash[1]), Number(slash[2]), today, y);
    t = t.replace(slash[0], " ");
  } else if (/\sapres-demain\s/.test(t) || /\sdemain\s/.test(t)) {
    const after = /\sapres-demain\s/.test(t);
    const d = new Date(`${today}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + (after ? 2 : 1));
    date = d.toISOString().slice(0, 10);
    t = t.replace(/\s(?:apres-demain|demain)\s/, " ");
  }
  if (!date) {
    const m = t.match(new RegExp(`\\s(?:en |au mois de |mois de |courant |fin |debut )?(${MONTHS.join("|")})(?: (\\d{4}))?(?=\\s)`));
    if (m) {
      const idx = MONTHS.indexOf(m[1]) + 1;
      let y = m[2] ? Number(m[2]) : Number(today.slice(0, 4));
      if (!m[2] && `${y}-${pad(idx)}` < today.slice(0, 7)) y += 1;
      month = `${y}-${pad(idx)}`;
      t = t.replace(m[0], " ");
    }
  }
  if (date && date < today) { date = ""; }
  if (date) month = date.slice(0, 7);

  // Budget, escales, séjour
  let max_price: number | null = null;
  const price = t.match(/(\d{2,5})\s*(?:€|(?:euros?|eur)\b)/) || t.match(/(?:budget|max(?:imum)?|moins de|jusqu'a)\s*(?:de |d')?(\d{2,5})\b/);
  if (price) { max_price = Number(price[1]); t = t.replace(price[0], " "); }
  const oneWay = /\b(aller simple|simple aller|one way)\b/.test(t);
  t = t.replace(/\b(aller simple|simple aller|one way|aller-retour|allers-retours|aller retour)\b/g, " ");
  const stops: 0 | 1 | null = /\b(direct|directs|sans escale|sans escales)\b/.test(t) ? 0 : /\b(une escale|1 escale)\b/.test(t) ? 1 : null;
  t = t.replace(/\b(sans escales?|directs?|une escale|1 escale)\b/g, " ");
  const weekend = /\b(week-?end|we)\b/.test(t) && /\b(partir|depart|vendredi|samedi|dimanche)\b/.test(t);
  const stay = /\b(2|deux) semaines\b/.test(t) ? "8-15" : /\b(1 |une )?semaine\b/.test(t) ? "4-7" : /\bweek-?end\b/.test(t) && !date ? "1-3" : "";

  // Origine puis destination
  const anywhereWords = /\s(partout|n'importe ou|nimporte ou|destination libre|peu importe)(?=\s)/.test(t);
  t = t.replace(/\s(partout|n'importe ou|nimporte ou|destination libre|peu importe)(?=\s)/g, " ");
  const clean = (v?: string, article = false) => { const w = (v || "").replace(/\s+(?:s'il|svp).*$/, "").trim(); return article ? w.replace(/^(?:l'|la |le |les |en |au |aux )/, "") : w; };
  const stopAhead = `(?=\\s+(?:${STOP})(?:\\s|'|$)|\\s*$)`;
  let origin = "";
  const o = t.match(new RegExp(`\\s(?:depuis|au depart de|partant de|de)\\s+(.+?)${stopAhead}`));
  if (o) { origin = clean(o[1]); t = t.replace(o[0], " "); }
  let destination = "";
  const d = t.match(new RegExp(`\\s(?:vers|pour|direction|a destination de|a|au|aux|en|dans)\\s+(.+?)${stopAhead}`));
  if (d) destination = clean(d[1], true);
  if (anywhereWords || MONTHS.includes(destination)) destination = "";
  if (destination && !origin) { /* traité plus bas */ }

  // « Paris vers Londres », « Paris > Londres », « Paris-Londres » (sans « depuis »)
  if (!origin) {
    const only = t.replace(NOISE, " ").replace(/\s+/g, " ").trim().match(/^(?:a|au|aux|en|vers|pour|dans|direction)\s+(.+)$/);
    const lead = only ? "" : t.replace(NOISE, " ").replace(/\s+/g, " ").trim();
    if (only && out) out.dest_only = clean(only[1], true);
    const arrow = lead.match(/^(.+?)\s*(?:->|=>|>|→|\s-\s|\svers\s|\spour\s|\sa\s|\sau\s|\sen\s|\sdirection\s)\s*(.+)$/);
    if (arrow) { origin = clean(arrow[1]); destination = clean(arrow[2], true); }
    if (out) { out.rest = lead; out.base = { month, date, stops, max_price, stay, weekend: weekend && !date, ...(oneWay ? { one_way: true } : {}) }; }
  }
  if (!origin || origin.length < 2) return null;
  // Plusieurs destinations : « Londres et Rome », « Alger ou Oran », « Rome, Madrid » -> « Londres, Rome »
  destination = destination.split(/\s+(?:et|ou)\s+|\s*,\s*/).map((x) => x.trim()).filter(Boolean).join(", ");
  const pretty = (v: string) => v.replace(/(^|[\s',-])(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase());
  return {
    origin: pretty(origin), destination: pretty(destination), anywhere: !destination, month, date,
    stops, max_price, stay, weekend: weekend && !date, ...(oneWay ? { one_way: true } : {}),
  };
}
