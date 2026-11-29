// Duffel ne comprend que les noms anglais : cette table fait le lien avec les noms français.
// Les codes ajoutés ici ont été contrôlés avec la recherche de lieux Duffel le 29/11/2026.
import { airportCities } from "@/lib/airports";

export type FrenchPlace = { name: string; english: string; code: string; country: string };

// Villes déjà présentes dans lib/airports.ts dont le nom anglais diffère.
const ENGLISH_BY_CODE: Record<string, string> = {
  BCN: "Barcelona", SVQ: "Seville", LIS: "Lisbon", LON: "London", ROM: "Rome", MIL: "Milan", VCE: "Venice", NAP: "Naples",
  BRU: "Brussels", FRA: "Frankfurt", MUC: "Munich", VIE: "Vienna", ATH: "Athens", JTR: "Santorini", CPH: "Copenhagen",
  ALG: "Algiers", CAI: "Cairo", DXB: "Dubai", AUH: "Abu Dhabi", JED: "Jeddah", RUH: "Riyadh", YMQ: "Montreal",
  TNG: "Tangier", FEZ: "Fes", SIN: "Singapore", SEL: "Seoul",
};

// [nom français, nom anglais, code IATA, code pays]
const EXTRA: Array<[string, string, string, string]> = [
  ["Pékin", "Beijing", "BJS", "CN"], ["Shanghai", "Shanghai", "SHA", "CN"], ["Hong Kong", "Hong Kong", "HKG", "HK"],
  ["Moscou", "Moscow", "MOW", "RU"], ["Saint-Pétersbourg", "Petersburg", "LED", "RU"], ["Varsovie", "Warsaw", "WAW", "PL"],
  ["Cracovie", "Krakow", "KRK", "PL"], ["Édimbourg", "Edinburgh", "EDI", "GB"], ["Dublin", "Dublin", "DUB", "IE"],
  ["Genève", "Geneva", "GVA", "CH"], ["Zurich", "Zurich", "ZRH", "CH"], ["Bâle-Mulhouse", "Basel", "BSL", "CH"],
  ["Hambourg", "Hamburg", "HAM", "DE"], ["Cologne", "Cologne", "CGN", "DE"], ["Valence (Espagne)", "Valencia", "VLC", "ES"],
  ["Palma de Majorque", "Palma de Mallorca", "PMI", "ES"], ["Tenerife", "Tenerife", "TCI", "ES"], ["Florence", "Florence", "FLR", "IT"],
  ["Gênes", "Genoa", "GOA", "IT"], ["Turin", "Turin", "TRN", "IT"], ["Bologne", "Bologna", "BLQ", "IT"], ["Palerme", "Palermo", "PMO", "IT"],
  ["Catane", "Catania", "CTA", "IT"], ["Anvers", "Antwerp", "ANR", "BE"], ["Bucarest", "Bucharest", "BUH", "RO"],
  ["Belgrade", "Belgrade", "BEG", "RS"], ["Tbilissi", "Tbilisi", "TBS", "GE"], ["Erevan", "Yerevan", "EVN", "AM"],
  ["Beyrouth", "Beirut", "BEY", "LB"], ["Damas", "Damascus", "DAM", "SY"], ["Tel-Aviv", "Tel Aviv", "TLV", "IL"],
  ["Amman", "Amman", "AMM", "JO"], ["Mascate", "Muscat", "MCT", "OM"], ["Koweït", "Kuwait", "KWI", "KW"], ["Téhéran", "Tehran", "THR", "IR"],
  ["New Delhi", "New Delhi", "DEL", "IN"], ["Bombay (Mumbai)", "Mumbai", "BOM", "IN"], ["Katmandou", "Kathmandu", "KTM", "NP"],
  ["Colombo", "Colombo", "CMB", "LK"], ["Malé (Maldives)", "Male", "MLE", "MV"], ["Île Maurice", "Mauritius", "MRU", "MU"],
  ["La Réunion", "Reunion", "RUN", "RE"], ["Dakar", "Dakar", "DSS", "SN"], ["Abidjan", "Abidjan", "ABJ", "CI"],
  ["Le Cap", "Cape Town", "CPT", "ZA"], ["Addis-Abeba", "Addis Ababa", "ADD", "ET"], ["La Havane", "Havana", "HAV", "CU"],
  ["Québec", "Quebec", "YQB", "CA"], ["Washington", "Washington", "WAS", "US"], ["La Nouvelle-Orléans", "New Orleans", "MSY", "US"],
  ["San Francisco", "San Francisco", "SFO", "US"], ["Héraklion (Crète)", "Heraklion", "HER", "GR"],
];

const countries = new Intl.DisplayNames(["fr"], { type: "region" });

export const frenchPlaces: FrenchPlace[] = [
  ...airportCities.map((item) => ({ name: item.city, english: ENGLISH_BY_CODE[item.code] || item.city, code: item.code, country: item.country })),
  ...EXTRA.map(([name, english, code, country]) => ({ name, english, code, country: countries.of(country) || country })),
];

export function normalizePlace(value: string) {
  return value.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[-’'()]/g, " ").replace(/\s+/g, " ").trim();
}

/** Villes dont le nom français (ou le code) correspond à la saisie, les plus proches d’abord. */
export function matchFrenchPlaces(query: string): FrenchPlace[] {
  const needle = normalizePlace(query);
  if (needle.length < 2) return [];
  const rank = (place: FrenchPlace) => {
    const name = normalizePlace(place.name);
    if (name === needle || place.code.toLowerCase() === needle) return 0;
    if (name.startsWith(needle)) return 1;
    if (needle.length >= 3 && ` ${name}`.includes(` ${needle}`)) return 2;
    return 9;
  };
  return frenchPlaces.map((place) => ({ place, score: rank(place) })).filter((item) => item.score < 9)
    .sort((a, b) => a.score - b.score).slice(0, 5).map((item) => item.place);
}

const frenchByEnglish = new Map(frenchPlaces.map((place) => [normalizePlace(place.english), place.name]));

/** « London » devient « Londres » ; un nom inconnu est laissé tel quel. */
export function frenchCityName(english: string) {
  return frenchByEnglish.get(normalizePlace(english)) || english;
}
