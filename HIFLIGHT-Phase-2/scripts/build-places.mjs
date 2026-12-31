// Prépare la liste mondiale des villes et des pays au moment de la publication (lib/places-data.json).
// Altaïr n'a plus rien à télécharger ni à calculer à la première recherche. Sans réseau, le fichier vide reste en place et le site charge les listes à la volée.
import { readFileSync, writeFileSync } from "node:fs";

const OUT = new URL("../lib/places-data.json", import.meta.url);
// Même normalisation que lib/places.ts (norm) : à modifier ensemble.
const norm = (value = "") => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[’`´]/g, "'").replace(/[-–—_.,/()]+/g, " ").replace(/\bsaint(e?)\b/g, "st$1").replace(/\s+/g, " ").trim();
const LINK = /\s(?:de|du|des|d'|et|e|and|of|la|le|les|en|au|aux|a|y|sur|sous|ou|the)\s|\s(?:d'|l')/;
const local = process.env.PLACES_FROM ? JSON.parse(readFileSync(process.env.PLACES_FROM, "utf8")) : null;
const get = async (name) => {
  if (local) return local[name] || [];
  const r = await fetch(`https://api.travelpayouts.com/data/fr/${name}.json`, { signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error(`${name} ${r.status}`);
  return r.json();
};
const safe = (v) => String(v ?? "").replace(/[|\n;]/g, " ");
try {
  const [cities, countries, airports] = await Promise.all(["cities", "countries", "airports"].map(get));
  const named = (c) => c.name || c.name_translations?.en;
  const keysOf = (c) => [...new Set([named(c), ...Object.values(c.name_translations || {})].map(norm).filter(Boolean))];
  const rows = cities.filter((c) => c.code && c.country_code && named(c)).map((c) => {
    const keys = keysOf(c), f = c.has_flightable_airport !== false;
    return [c.code, safe(named(c)), safe(c.name_translations?.en || named(c)), c.country_code, f ? (keys.some((k) => LINK.test(k)) ? 2 : 1) : 0, c.coordinates?.lat?.toFixed(3) ?? "", c.coordinates?.lon?.toFixed(3) ?? "", keys.map(safe).join(";")].join("|");
  });
  if (!local && rows.length < 5000) throw new Error(`liste trop courte (${rows.length})`);
  const data = {
    cities: rows.join("\n"),
    countries: countries.filter((c) => c.code && named(c)).map((c) => [c.code, safe(named(c)), keysOf(c).map(safe).join(";")].join("|")).join("\n"),
    airports: airports.filter((a) => a.code && a.city_code && (a.iata_type || "airport") === "airport" && a.code !== a.city_code).map((a) => `${a.code.toUpperCase()}:${a.city_code.toUpperCase()}`).join(" "),
  };
  writeFileSync(OUT, JSON.stringify(data));
  console.log(`Villes préparées : ${rows.length}, ${Math.round(JSON.stringify(data).length / 1024)} Ko`);
} catch (error) {
  console.warn(`Liste des villes non préparée (${error.message}) : elle sera chargée à la volée.`);
}
