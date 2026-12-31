// Reconnaît villes et pays sous toutes leurs écritures (français, anglais, sans accent, fautes de frappe, surnoms courants).
// Source : les listes de villes et de pays de Travelpayouts (noms français et anglais), mises en cache.
import { airportCities } from "@/lib/airports";
import { COUNTRY_KEYS, COUNTRY_NAMES, MAIN_CITIES, NO_AIRPORT, REGIONS } from "@/lib/regions";
import prepared from "@/lib/places-data.json"; // rempli à la publication par scripts/build-places.mjs

type RawCity = { code: string; name?: string | null; name_translations?: Record<string, string>; country_code?: string; has_flightable_airport?: boolean; coordinates?: { lat?: number; lon?: number } };
type RawCountry = { code: string; name?: string | null; name_translations?: Record<string, string> };

export type CityEntry = { code: string; name: string; en: string; countryCode: string; flightable: boolean; lat?: number; lon?: number; keys: string[] };
export type CountryEntry = { code: string; name: string; keys: string[] };
export type PlaceMatch =
  | { kind: "city"; city: CityEntry; candidates?: CityEntry[]; near?: string }
  | { kind: "country"; country: CountryEntry };

// Même règle dans scripts/build-places.mjs : à modifier ensemble.
export const norm = (value = "") =>
  value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[’`´]/g, "'").replace(/[-–—_.,/()]+/g, " ").replace(/\bsaint(e?)\b/g, "st$1").replace(/\s+/g, " ").trim();
/** Même clé sans article d'introduction (« le Caire », « l'Algérie », « la Tunisie »). */
export const stripArticle = (key: string) => key.replace(/^(?:l'|le |la |les |el |al |en |au |aux |a |à )/, "").trim();

// Surnoms et écritures que les listes officielles ne couvrent pas. « city: » = code ville, « pays: » = code pays.
const ALIASES: Record<string, string> = {
  // Villes françaises sans aéroport (ou absentes des données) : l'aéroport où l'on part en pratique.
  "versailles": "city:PAR", "cergy": "city:PAR", "cergy pontoise": "city:PAR", "marne la vallee": "city:PAR", "disneyland": "city:PAR", "disneyland paris": "city:PAR", "disney": "city:PAR", "chessy": "city:PAR", "roissy": "city:PAR", "roissy charles de gaulle": "city:PAR", "charles de gaulle": "city:PAR", "evry": "city:PAR", "boulogne billancourt": "city:PAR", "nanterre": "city:PAR", "creteil": "city:PAR", "argenteuil": "city:PAR", "montreuil": "city:PAR", "vincennes": "city:PAR", "meaux": "city:PAR", "melun": "city:PAR", "fontainebleau": "city:PAR", "chartres": "city:PAR", "troyes": "city:PAR", "reims": "city:PAR", "amiens": "city:PAR", "compiegne": "city:PAR", "saint quentin": "city:PAR", "le havre": "city:PAR", "blois": "city:PAR", "bourges": "city:PAR", "nevers": "city:PAR", "sens": "city:PAR", "auxerre": "city:PAR", "evreux": "city:PAR", "mantes la jolie": "city:PAR", "pontoise": "city:PAR", "saint germain en laye": "city:PAR", "ile de france": "city:PAR", "region parisienne": "city:PAR", "lens": "city:LIL", "arras": "city:LIL", "roubaix": "city:LIL", "tourcoing": "city:LIL", "villeneuve d'ascq": "city:LIL", "dunkerque": "city:LIL", "calais": "city:LIL", "boulogne sur mer": "city:LIL", "valenciennes": "city:LIL", "douai": "city:LIL", "cambrai": "city:LIL", "maubeuge": "city:LIL", "bethune": "city:LIL", "le touquet": "city:LIL", "mulhouse": "city:EAP", "bale mulhouse": "city:EAP", "euroairport": "city:EAP", "colmar": "city:EAP", "besancon": "city:EAP", "belfort": "city:EAP", "montbeliard": "city:EAP", "thionville": "city:LUX", "epinal": "city:ETZ", "verdun": "city:ETZ", "cannes": "city:NCE", "grasse": "city:NCE", "frejus": "city:NCE", "saint raphael": "city:NCE", "menton": "city:NCE", "monaco": "city:NCE", "monte carlo": "city:NCE", "antibes": "city:NCE", "juan les pins": "city:NCE", "cagnes sur mer": "city:NCE", "saint tropez": "city:NCE", "sainte maxime": "city:NCE", "draguignan": "city:NCE", "hyeres": "city:TLN", "la seyne sur mer": "city:TLN", "sanary": "city:TLN", "aix en provence": "city:MRS", "aix": "city:MRS", "aubagne": "city:MRS", "la ciotat": "city:MRS", "martigues": "city:MRS", "salon de provence": "city:MRS", "arles": "city:MRS", "avignon": "city:MRS", "orange": "city:MRS", "carpentras": "city:MRS", "cassis": "city:MRS", "istres": "city:MRS", "marignane": "city:MRS", "montelimar": "city:LYS", "bourg en bresse": "city:LYS", "macon": "city:LYS", "villefranche sur saone": "city:LYS", "vienne isere": "city:LYS", "roanne": "city:LYS", "annecy": "city:GVA", "thonon les bains": "city:GVA", "thonon": "city:GVA", "annemasse": "city:GVA", "chamonix": "city:GVA", "evian": "city:GVA", "evian les bains": "city:GVA", "megeve": "city:GVA", "morzine": "city:GVA", "haute savoie": "city:GVA", "aix les bains": "city:CMF", "albertville": "city:CMF", "courchevel": "city:CMF", "val d'isere": "city:CMF", "val thorens": "city:CMF", "tignes": "city:CMF", "les arcs": "city:CMF", "la plagne": "city:CMF", "meribel": "city:CMF", "savoie": "city:CMF", "narbonne": "city:MPL", "sete": "city:MPL", "ales": "city:MPL", "lunel": "city:MPL", "agde": "city:MPL", "cap d'agde": "city:MPL", "la grande motte": "city:MPL", "palavas": "city:MPL", "tarbes": "city:LDE", "lourdes": "city:LDE", "bagneres de bigorre": "city:LDE", "montauban": "city:TLS", "albi": "city:TLS", "auch": "city:TLS", "cahors": "city:TLS", "foix": "city:TLS", "castelnaudary": "city:TLS", "bayonne": "city:BIQ", "anglet": "city:BIQ", "saint jean de luz": "city:BIQ", "hendaye": "city:BIQ", "dax": "city:BIQ", "pays basque": "city:BIQ", "hossegor": "city:BIQ", "capbreton": "city:BIQ", "arcachon": "city:BOD", "libourne": "city:BOD", "mont de marsan": "city:BOD", "cognac": "city:BOD", "saintes": "city:BOD", "royan": "city:BOD", "angouleme": "city:BOD", "lacanau": "city:BOD", "bassin d'arcachon": "city:BOD", "la roche sur yon": "city:NTE", "cholet": "city:NTE", "vannes": "city:NTE", "les sables d'olonne": "city:NTE", "saint nazaire": "city:NTE", "la baule": "city:NTE", "pornic": "city:NTE", "noirmoutier": "city:NTE", "vendee": "city:NTE", "saint malo": "city:RNS", "dinard": "city:RNS", "saint brieuc": "city:RNS", "fougeres": "city:RNS", "vitre": "city:RNS", "porto vecchio": "city:FSC", "bonifacio": "city:FSC", "propriano": "city:FSC", "corte": "city:BIA", "l'ile rousse": "city:CLY", "ile rousse": "city:CLY", "vichy": "city:CFE", "moulins": "city:CFE", "le puy en velay": "city:CFE", "issoire": "city:CFE", "le mans": "city:TUF", "saumur": "city:TUF", "amboise": "city:TUF", "chinon": "city:TUF",
  // Îles et régions touristiques citées comme une ville, et homonymes étrangers à écarter (Montpelier aux États-Unis…)
  "bali": "city:DPS", "ile de bali": "city:DPS", "montpelier": "city:MPL", "marseilles": "city:MRS", "lyons": "city:LYS",
  "zanzibar": "city:ZNZ", "seychelles": "city:SEZ", "maurice": "city:MRU", "ile maurice": "city:MRU", "sicile": "city:PMO", "sardaigne": "city:CAG",
  "crete": "city:HER", "ile grecque": "pays:GR", "iles grecques": "pays:GR", "les iles grecques": "pays:GR", "baleares": "city:PMI", "canaries": "city:TCI", "iles canaries": "city:TCI",
  "tenerif": "city:TCI", "gran canaria": "city:LPA", "grande canarie": "city:LPA", "madere": "city:FNC", "cap": "city:CPT", "le cap": "city:CPT", "cape town": "city:CPT", "kuala lumpur": "city:KUL", "acores": "city:PDL",
  "sharm el sheikh": "city:SSH", "charm el cheikh": "city:SSH", "santorin": "city:JTR", "santorini": "city:JTR",
  "mykonos": "city:JMK", "corfou": "city:CFU", "rhodes": "city:RHO", "zante": "city:ZTH", "zakynthos": "city:ZTH", "phuket": "city:HKT", "maldives": "city:MLE",
  "la mecque": "city:JED", "mecque": "city:JED", "mecca": "city:JED", "makkah": "city:JED", "medine": "city:MED", "madinah": "city:MED", "al madinah": "city:MED", "medina": "city:MED",
  "constantinople": "city:IST", "algiers": "city:ALG", "el djazair": "city:ALG", "alger": "city:ALG", "caire": "city:CAI", "le caire": "city:CAI", "cairo": "city:CAI", "el cairo": "city:CAI",
  "pekin": "city:BJS", "beijing": "city:BJS", "moscou": "city:MOW", "moscow": "city:MOW", "saint petersbourg": "city:LED", "st petersbourg": "city:LED",
  "marrakesh": "city:RAK", "marrakech": "city:RAK", "casa": "city:CMN", "casablanca": "city:CMN", "tanger": "city:TNG", "tangier": "city:TNG", "fes": "city:FEZ", "fez": "city:FEZ",
  "majorque": "city:PMI", "mallorca": "city:PMI", "palma de majorque": "city:PMI", "ibiza": "city:IBZ", "minorque": "city:MAH", "tenerife": "city:TCI", "teneriffe": "city:TCI",
  "dubai": "city:DXB", "dubay": "city:DXB", "abu dhabi": "city:AUH", "abou dhabi": "city:AUH", "bombay": "city:BOM", "mumbai": "city:BOM", "saigon": "city:SGN", "ho chi minh": "city:SGN", "ho chi minh ville": "city:SGN",
  "ny": "city:NYC", "nyc": "city:NYC", "new york city": "city:NYC", "new york": "city:NYC", "la": "city:LAX", "los angeles": "city:LAX", "sf": "city:SFO", "san francisco": "city:SFO",
  "londres": "city:LON", "london": "city:LON", "rome": "city:ROM", "roma": "city:ROM", "venise": "city:VCE", "venice": "city:VCE", "venezia": "city:VCE", "florence": "city:FLR", "firenze": "city:FLR", "milan": "city:MIL", "milano": "city:MIL",
  "naples": "city:NAP", "napoli": "city:NAP", "lisbonne": "city:LIS", "lisboa": "city:LIS", "seville": "city:SVQ", "sevilla": "city:SVQ", "vienne": "city:VIE", "wien": "city:VIE", "prague": "city:PRG", "praha": "city:PRG",
  "bruxelles": "city:BRU", "brussels": "city:BRU", "geneve": "city:GVA", "geneva": "city:GVA", "bale": "city:EAP", "basel": "city:EAP", "athenes": "city:ATH", "athens": "city:ATH", "copenhague": "city:CPH", "copenhagen": "city:CPH",
  "munich": "city:MUC", "munchen": "city:MUC", "cologne": "city:CGN", "koln": "city:CGN", "varsovie": "city:WAW", "warsaw": "city:WAW", "bucarest": "city:BUH", "bucharest": "city:BUH", "budapest": "city:BUD", "kiev": "city:IEV", "kyiv": "city:IEV",
  "tunis": "city:TUN", "djerba": "city:DJE", "monastir": "city:MIR", "hammamet": "city:NBE", "sousse": "city:MIR", "oran": "city:ORN", "wahran": "city:ORN", "bejaia": "city:BJA", "bougie": "city:BJA", "setif": "city:QSF", "tlemcen": "city:TLM",
  "agadir": "city:AGA", "oujda": "city:OUD", "nador": "city:NDR", "tetouan": "city:TTU", "rabat": "city:RBA", "dakhla": "city:VIL",
  "istanbul": "city:IST", "ankara": "city:ANK", "izmir": "city:IZM", "smyrne": "city:IZM", "antalya": "city:AYT", "jeddah": "city:JED", "djeddah": "city:JED", "riyad": "city:RUH", "riyadh": "city:RUH", "doha": "city:DOH",
  "tel aviv": "city:TLV", "jerusalem": "city:JRS", "beyrouth": "city:BEY", "beirut": "city:BEY", "amman": "city:AMM", "bagdad": "city:BGW", "baghdad": "city:BGW", "teheran": "city:THR", "tehran": "city:THR",
  "bangkok": "city:BKK", "singapour": "city:SIN", "singapore": "city:SIN", "tokyo": "city:TYO", "osaka": "city:OSA", "seoul": "city:SEL", "shanghai": "city:SHA", "hong kong": "city:HKG", "hongkong": "city:HKG", "katmandou": "city:KTM", "kathmandu": "city:KTM",
  "reunion": "city:RUN", "la reunion": "city:RUN", "guadeloupe": "city:PTP", "martinique": "city:FDF", "guyane": "city:CAY", "tahiti": "city:PPT", "polynesie": "city:PPT", "nouvelle caledonie": "city:NOU", "mayotte": "city:DZA", "corse": "city:AJA", "jfk": "city:NYC", "cdg": "city:PAR", "paname": "city:PAR", "panam": "city:PAR", "orly": "city:PAR", "beauvais": "city:PAR",
  // Régions et États cités comme une destination : leur aéroport principal.
  "ecosse": "city:EDI", "scotland": "city:EDI", "pays de galles": "city:CWL", "irlande du nord": "city:BFS", "hawai": "city:HNL", "hawaii": "city:HNL", "floride": "city:MIA", "florida": "city:MIA", "californie": "city:LAX", "california": "city:LAX", "texas": "city:DFW",
  "alaska": "city:ANC", "toscane": "city:FLR", "pouilles": "city:BRI", "andalousie": "city:AGP", "catalogne": "city:BCN", "algarve": "city:FAO", "baviere": "city:MUC", "laponie": "city:RVN", "cappadoce": "city:ASR", "patagonie": "city:FTE",
  "bretagne": "city:RNS", "provence": "city:MRS", "cote d'azur": "city:NCE", "alsace": "city:SXB", "normandie": "city:DOL", "cornouailles": "city:NQY", "kerala": "city:COK", "costa del sol": "city:AGP", "costa brava": "city:GRO", "dalmatie": "city:SPU",
  "grenade": "city:GRX", "granada": "city:GRX", "salvador de bahia": "city:SSA", "bahia": "city:SSA", "panama city": "city:PTY", "lebanon": "pays:LB", "armenia": "pays:AM", "georgia": "pays:GE", "rio": "city:RIO", "rio de janeiro": "city:RIO",
  "saint barth": "city:SBH", "st barth": "city:SBH", "saint barthelemy": "city:SBH", "saint martin": "city:SXM", "sint maarten": "city:SXM", "guyane francaise": "city:CAY", "bruxelle": "city:BRU",
};// Clés passées par la même normalisation que les recherches (« saint » → « st », tirets → espaces).
let aliasMap: Map<string, string> | null = null;
const aliasTable = () => (aliasMap ??= new Map(Object.entries(ALIASES).map(([k, v]) => [norm(k), v])));


let cache: { at: number; promise: Promise<Index> } | null = null;
type Index = { airportCity: Map<string, string>; cities: CityEntry[]; byCode: Map<string, CityEntry>; countries: CountryEntry[]; byCountry: Map<string, CountryEntry>; cityKeys: Map<string, CityEntry[]>; countryKeys: Map<string, CountryEntry>; served: Set<string>; compounds: Set<string> };

async function load(url: string): Promise<unknown[]> {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(8000), headers: { Accept: "application/json" }, next: { revalidate: 604800 } } as RequestInit);
    return response.ok ? ((await response.json()) as unknown[]) : [];
  } catch { return []; }
}

type Lists = { airportCity: Map<string, string>; countries: CountryEntry[]; cities: CityEntry[]; linked?: Set<CityEntry> };
/** Listes préparées à la publication : aucun téléchargement, presque aucun calcul. */
function fromPrepared(): Lists {
  const linked = new Set<CityEntry>();
  const cities = prepared.cities.split("\n").map((row) => {
    const [code, name, en, countryCode, f, lat, lon, keys] = row.split("|");
    const city: CityEntry = { code, name, en, countryCode, flightable: f !== "0", lat: lat ? Number(lat) : undefined, lon: lon ? Number(lon) : undefined, keys: keys.split(";") };
    if (f === "2") linked.add(city);
    return city;
  });
  const countries = prepared.countries.split("\n").map((row) => { const [code, name, keys] = row.split("|"); return { code, name, keys: keys.split(";") }; });
  return { airportCity: new Map(prepared.airports.split(" ").filter(Boolean).map((x) => x.split(":") as [string, string])), countries, cities, linked };
}
async function download(): Promise<Lists> {
  const [rawCities, rawCountries, rawAirports] = await Promise.all([
    load("https://api.travelpayouts.com/data/fr/cities.json") as Promise<RawCity[]>,
    load("https://api.travelpayouts.com/data/fr/countries.json") as Promise<RawCountry[]>,
    load("https://api.travelpayouts.com/data/fr/airports.json") as Promise<{ code?: string; city_code?: string; iata_type?: string }[]>,
  ]);
  const airportCity = new Map<string, string>();
  for (const a of rawAirports) if (a.code && a.city_code && (a.iata_type || "airport") === "airport") airportCity.set(a.code.toUpperCase(), a.city_code.toUpperCase());
  const countries: CountryEntry[] = rawCountries.filter((c) => c.code && (c.name || c.name_translations?.en)).map((c) => {
    const name = c.name || c.name_translations?.en || c.code;
    const keys = [...new Set([name, ...Object.values(c.name_translations || {})].map(norm).filter(Boolean))];
    return { code: c.code, name, keys };
  });
  const cities: CityEntry[] = rawCities.filter((c) => c.code && c.country_code && (c.name || c.name_translations?.en)).map((c) => {
    const name = c.name || c.name_translations?.en || c.code;
    const en = c.name_translations?.en || name;
    const keys = [...new Set([name, ...Object.values(c.name_translations || {})].map(norm).filter(Boolean))];
    return { code: c.code, name, en, countryCode: c.country_code!, flightable: c.has_flightable_airport !== false, lat: c.coordinates?.lat, lon: c.coordinates?.lon, keys };
  });
  return { airportCity, countries, cities };
}

async function build(): Promise<Index> {
  const { airportCity, countries, cities, linked } = prepared.cities ? fromPrepared() : await download();
  for (const c of countries) { c.keys = [...new Set([...c.keys, ...(COUNTRY_KEYS[c.code] || []).map(norm)])]; if (COUNTRY_NAMES[c.code]) { c.name = COUNTRY_NAMES[c.code]; if (!c.keys.includes(norm(c.name))) c.keys.push(norm(c.name)); } }
  const byCode = new Map(cities.map((c) => [c.code, c]));
  const byCountry = new Map(countries.map((c) => [c.code, c]));
  const cityKeys = new Map<string, CityEntry[]>();
  for (const city of cities) for (const key of city.keys) { const list = cityKeys.get(key); if (list) list.push(city); else cityKeys.set(key, [city]); }
  const countryKeys = new Map<string, CountryEntry>();
  for (const country of countries) for (const key of country.keys) countryKeys.set(key, country);
  // « Congo », « Irlande »… : l'écriture choisie à la main l'emporte sur un nom officiel identique.
  for (const [code, keys] of Object.entries(COUNTRY_KEYS)) { const country = byCountry.get(code); if (country) for (const key of keys) countryKeys.set(norm(key), country); }
  const served = new Set(cities.filter((c) => c.flightable).map((c) => c.countryCode));
  // Noms composés avec un mot de liaison (« Rio de Janeiro », « Corée du Nord », « Trinité-et-Tobago ») : à garder d'un bloc dans une phrase.
  const LINK = /\s(?:de|du|des|d'|et|e|and|of|la|le|les|en|au|aux|a|y|sur|sous|ou|the)\s|\s(?:d'|l')/;
  const compounds = new Set<string>();
  for (const key of [...countryKeys.keys(), ...aliasTable().keys(), ...REGIONS.flatMap((r) => r.keys)]) if (LINK.test(key)) compounds.add(key);
  for (const city of linked || cities) if (city.flightable) for (const key of city.keys) if (LINK.test(key)) compounds.add(key);
  return { airportCity, cities, byCode, countries, byCountry, cityKeys, countryKeys, served, compounds };
}

export function getIndex(): Promise<Index> {
  if (!cache || Date.now() - cache.at > 6 * 3600_000) {
    const promise = build();
    cache = { at: Date.now(), promise };
    // Une liste vide (réseau en panne) ne doit pas rester en mémoire des heures.
    void promise.then((idx) => { if (!idx.cities.length && cache?.promise === promise) cache = null; });
  }
  return cache.promise;
}

// Distance d'édition avec inversion de deux lettres (« dhbai » ≈ « dhabi »), arrêtée dès qu'elle dépasse `max`.
function distance(a: string, b: string, max: number) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev2: number[] = [];
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      let v = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
      row[j] = v;
      best = Math.min(best, v);
    }
    if (best > max) return max + 1;
    prev2 = prev;
    prev = row;
  }
  return prev[b.length];
}
const tolerance = (len: number) => (len >= 10 ? 3 : len >= 7 ? 2 : len >= 4 ? 1 : 0);

const curated = new Set(airportCities.map((c) => c.code));
/** Ville desservie la plus proche (150 km au plus), en privilégiant les grands aéroports. */
function nearestAirport(idx: Index, from: CityEntry): CityEntry | null {
  if (from.lat === undefined || from.lon === undefined) return null;
  const rad = Math.PI / 180;
  let best: { score: number; city: CityEntry } | null = null;
  for (const c of idx.cities) {
    if (!c.flightable || c.lat === undefined || c.lon === undefined) continue;
    const dLat = (c.lat - from.lat) * rad, dLon = (c.lon - from.lon) * rad;
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(from.lat * rad) * Math.cos(c.lat * rad) * Math.sin(dLon / 2) ** 2;
    const km = 12742 * Math.asin(Math.sqrt(a));
    // Un grand aéroport jusqu'à 160 km est préféré à un petit aéroport plus proche (Reims → Paris plutôt que Vatry).
    if (km > (curated.has(c.code) ? 160 : 120)) continue;
    const score = curated.has(c.code) ? km * 0.25 : km + 40;
    if (!best || score < best.score) best = { score, city: c };
  }
  return best?.city || null;
}
// À égalité, on préfère les villes françaises puis francophones proches (site destiné au marché français).
const NEAR_FR = new Set(["BE", "CH", "LU", "MC", "MA", "DZ", "TN", "RE", "GP", "MQ", "GF", "YT", "PF", "NC"]);
const rank = (c: CityEntry) => (c.flightable ? 0 : 4) + (curated.has(c.code) ? 0 : 2) + (c.countryCode === "FR" ? 0 : NEAR_FR.has(c.countryCode) ? 0.25 : 0.5);

const regionByKey = new Map(REGIONS.flatMap((r) => r.keys.map((k) => [norm(k), { code: r.codes.split(" ").join(","), name: r.name, keys: r.keys } as CountryEntry])));

/** Garde d'un bloc les noms composés d'une phrase : « Rio de Janeiro depuis Lyon » → « Rio-de-Janeiro depuis Lyon ». */
export async function protectNames(text: string): Promise<string> {
  const { compounds } = await getIndex();
  const words = [...text.matchAll(/[\p{L}\p{M}]+/gu)].map((m) => ({ at: m.index!, end: m.index! + m[0].length }));
  let out = "", from = 0;
  for (let i = 0; i < words.length; i++) {
    for (let n = Math.min(8, words.length - i); n >= 2; n--) {
      const at = words[i].at, end = words[i + n - 1].end, raw = text.slice(at, end);
      if (/[^\p{L}\p{M}\s'’`´-]/u.test(raw) || !compounds.has(norm(raw))) continue;
      out += text.slice(from, at) + raw.replace(/\s+/g, "-");
      from = end; i += n - 1;
      break;
    }
  }
  return out + text.slice(from);
}

/** Cherche une ville ou un pays. `strictCity` ignore les pays (ex. pour une ville de départ). */
const memo = new Map<string, PlaceMatch | null>();
export async function matchPlace(query: string, opts: { strictCity?: boolean; exact?: boolean; whole?: boolean } = {}): Promise<PlaceMatch | null> {
  const id = `${opts.strictCity ? 1 : 0}${opts.exact ? 1 : 0}${opts.whole ? 1 : 0}${query}`;
  const known = memo.get(id);
  if (known !== undefined) return known;
  const idx = await getIndex();
  const found = await lookUp(query, opts);
  if (memo.size > 3000) memo.clear();
  // Rien n'est gardé si les listes n'ont pas pu être chargées.
  if (idx.cities.length) memo.set(id, found);
  return found;
}
async function lookUp(query: string, opts: { strictCity?: boolean; exact?: boolean; whole?: boolean }): Promise<PlaceMatch | null> {
  const key = norm(query);
  if (key.length < 2) return null;
  const idx = await getIndex();
  const bare = stripArticle(key);
  const tries = opts.whole ? [key] : [...new Set([key, bare])];

  const aliasOf = (k: string) => {
    const a = aliasTable().get(k);
    if (!a) return null;
    if (a.startsWith("city:")) { const city = idx.byCode.get(a.slice(5)); return city ? ({ kind: "city", city } as PlaceMatch) : null; }
    const country = idx.byCountry.get(a.slice(5));
    return country ? ({ kind: "country", country } as PlaceMatch) : null;
  };
  const bestCity = (list: CityEntry[]) => [...list].sort((a, b) => rank(a) - rank(b))[0];

  // 1. Correspondance exacte : ville de l'index, alias, pays (une ville portant le nom du pays l'emporte : Luxembourg, Singapour…)
  for (const k of tries) {
    // Les correspondances choisies à la main passent avant tout (Montpelier → Montpellier, Bali → Denpasar).
    const alias = aliasOf(k);
    if (alias?.kind === "city") return alias;
    const region = regionByKey.get(k);
    if (region) return opts.strictCity ? null : { kind: "country", country: region };
    const exact = idx.cityKeys.get(k);
    const flightable = exact?.filter((c) => c.flightable);
    // Nom de pays : il passe avant une ville étrangère du même nom (Panama et Panama City en Floride, Liberia au Costa Rica).
    const named = idx.countryKeys.get(k) || (alias?.kind === "country" ? alias.country : undefined);
    if (named && !flightable?.some((c) => c.countryCode === named.code)) {
      const hub = idx.served.has(named.code) ? undefined : idx.byCode.get(NO_AIRPORT[named.code] || "");
      if (hub) return { kind: "city", city: hub, near: named.name };
      if (!idx.served.has(named.code)) return null;
      // Pays donné comme départ (« depuis la Belgique ») : on demandera la ville, sauf s'il n'y a qu'un aéroport.
      if (!opts.strictCity) return { kind: "country", country: named };
      const inside = idx.cities.filter((c) => c.flightable && c.countryCode === named.code);
      return inside.length === 1 ? { kind: "city", city: inside[0] } : null;
    }
    if (flightable?.length) { const own = named ? flightable.filter((c) => c.countryCode === named.code) : []; return { kind: "city", city: bestCity(own.length ? own : flightable) }; }
    if (exact?.length) {
      // Ville sans aéroport (Aix-en-Provence, Versailles…) : on propose l'aéroport le plus proche.
      const city = bestCity(exact);
      const nearby = nearestAirport(idx, city);
      return nearby ? { kind: "city", city: nearby, near: city.name } : { kind: "city", city };
    }
  }

  if (opts.exact) return null;
  // Trois lettres qui forment un code ville ou aéroport (« ORN », « CDG ») : le code passe avant les débuts de noms.
  if (/^[a-z]{3}$/.test(key)) {
    const up = key.toUpperCase();
    const coded = idx.byCode.get(up) || idx.byCode.get(idx.airportCity.get(up) || "");
    if (coded?.flightable) return { kind: "city", city: coded };
  }
  // Ville de départ mal écrite (« Pais », « Lon », « Marseile ») : nos clients partent d'abord d'une ville française.
  if (opts.strictCity && bare.length >= 3) {
    let home: { d: number; city: CityEntry } | null = null;
    const far = Math.max(1, tolerance(bare.length));
    for (const c of idx.cities) {
      if (c.countryCode !== "FR" || !c.flightable || !curated.has(c.code)) continue;
      for (const k of c.keys) {
        const d = distance(bare, k, far);
        if (d <= far && k[0] === bare[0] && k.length > 3 && (!home || d < home.d || (d === home.d && rank(c) < rank(home.city)))) home = { d, city: c };
      }
    }
    if (home) return { kind: "city", city: home.city };
  }
  // 2. Début de nom : « marrak » → Marrakech, « new yo » → New York
  if (bare.length >= 3) {
    const starts: CityEntry[] = [];
    for (const [k, list] of idx.cityKeys) if (k.startsWith(bare) || k.split(" ").some((w) => w.length >= 3 && w.startsWith(bare) && bare.length >= 4)) for (const c of list) if (c.flightable) starts.push(c);
    if (starts.length) return { kind: "city", city: bestCity(starts) };
    if (!opts.strictCity) for (const [k, c] of idx.countryKeys) if (k.startsWith(bare) && idx.served.has(c.code)) return { kind: "country", country: c };
  }

  // 3. Fautes de frappe : 1 erreur jusqu'à 6 lettres, 2 au-delà (villes et pays)
  const max = tolerance(bare.length);
  if (max > 0) {
    let best: { d: number; city?: CityEntry; country?: CountryEntry } | null = null;
    const near: { d: number; city: CityEntry }[] = [];
    for (const [k, list] of idx.cityKeys) {
      const d = distance(bare, stripArticle(k), max);
      if (d > max) continue;
      const city = bestCity(list.filter((c) => c.flightable));
      // Deux erreurs et une première lettre différente : ce n'est plus une faute de frappe (Maghreb / Zagreb).
      if (!city || (d >= 2 && k[0] !== bare[0])) continue;
      near.push({ d, city });
      if (!best || d < best.d || (d === best.d && best.city && rank(city) < rank(best.city))) best = { d, city };
    }
    if (!opts.strictCity) for (const [k, country] of idx.countryKeys) {
      if (!idx.served.has(country.code)) continue;
      const d = distance(bare, stripArticle(k), max);
      // À égalité, le pays l'emporte sur une ville peu connue (« Angletere », « Itali »).
      if (d <= max && (!best || d < best.d || (d === best.d && best.city && !curated.has(best.city.code)))) best = { d, country };
    }
    for (const [k] of aliasTable()) {
      const d = distance(bare, k, max);
      if (d <= max && (!best || d < best.d)) { const a = aliasOf(k); if (a && !(opts.strictCity && a.kind === "country")) best = a.kind === "city" ? { d, city: a.city } : { d, country: a.country }; }
    }
    if (best?.city) {
      const candidates = [...new Map(near.filter((n) => n.d <= best!.d + 1).sort((a, b) => a.d - b.d || rank(a.city) - rank(b.city)).map((n) => [n.city.code, n.city])).values()];
      return { kind: "city", city: best.city, candidates };
    }
    if (best?.country) return { kind: "country", country: best.country };
  }
  // Codes d'aéroport ou de ville (« JFK », « CDG », « Paris CDG ») : en dernier recours pour ne pas confondre avec un mot.
  for (const word of key.split(" ").reverse()) {
    if (!/^[a-z]{3}$/.test(word)) continue;
    const up = word.toUpperCase();
    const direct = idx.byCode.get(up) || idx.byCode.get(idx.airportCity.get(up) || "");
    if (direct) return { kind: "city", city: direct };
  }
  return null;
}

/** Plusieurs propositions de villes pour une saisie (liste de suggestions). */
export async function suggestCities(query: string, limit = 8): Promise<CityEntry[]> {
  const key = norm(query);
  if (key.length < 2) return [];
  const idx = await getIndex();
  const bare = stripArticle(key);
  const scored: { s: number; c: CityEntry }[] = [];
  const seen = new Set<string>();
  const push = (c: CityEntry, s: number) => { if (!c.flightable || seen.has(c.code)) return; seen.add(c.code); scored.push({ s: s + rank(c), c }); };
  const alias = aliasTable().get(key) || aliasTable().get(bare);
  if (alias?.startsWith("city:")) { const c = idx.byCode.get(alias.slice(5)); if (c) push(c, -10); }
  for (const [k, list] of idx.cityKeys) {
    const kk = stripArticle(k);
    if (kk === bare) for (const c of list) push(c, 0);
    else if (kk.startsWith(bare)) for (const c of list) push(c, 10);
    else if (bare.length >= 3 && kk.split(" ").some((w) => w.startsWith(bare))) for (const c of list) push(c, 20);
  }
  if (scored.length < 3 && bare.length >= 4) {
    const max = Math.max(1, tolerance(bare.length));
    for (const [k, list] of idx.cityKeys) { const d = distance(bare, stripArticle(k), max); if (d <= max) for (const c of list) push(c, 30 + d * 5); }
  }
  return scored.sort((a, b) => a.s - b.s || a.c.name.length - b.c.name.length).slice(0, limit).map((x) => x.c);
}

/** Pays correspondant à une saisie (« Thaï », « Thaïlande », « USA »). `strong` : c'est clairement le pays que l'on tape. */
export async function suggestCountries(query: string, limit = 2): Promise<{ country: CountryEntry; strong: boolean }[]> {
  const key = norm(query);
  const bare = stripArticle(key);
  if (bare.length < 2) return [];
  const idx = await getIndex();
  const found = new Map<string, { country: CountryEntry; s: number }>();
  const push = (country: CountryEntry | undefined, s: number) => { if (country && s < (found.get(country.code)?.s ?? 99)) found.set(country.code, { country, s }); };
  for (const [k, region] of regionByKey) {
    if (k === key || k === bare) push(region, 0);
    else if (bare.length >= 4 && k.startsWith(bare)) push(region, 1.5);
  }
  for (const [k, country] of idx.countryKeys) {
    const kk = stripArticle(k);
    if (!idx.served.has(country.code) && !NO_AIRPORT[country.code]) continue;
    if (kk === bare || k === key) push(country, 0);
    else if (bare.length >= 3 && kk.startsWith(bare)) push(country, bare.length >= 4 ? 1 : 2);
  }
  // Faute de frappe (« Tailande »), seulement si aucune ville ne porte ce nom.
  if (!found.size && bare.length >= 5 && !idx.cityKeys.has(bare)) {
    const max = Math.min(2, tolerance(bare.length));
    for (const [k, country] of idx.countryKeys) { if (!idx.served.has(country.code)) continue; const d = distance(bare, stripArticle(k), max); if (d <= max && (d < 2 || k[0] === bare[0])) push(country, 2 + d); }
  }
  return [...found.values()].sort((a, b) => a.s - b.s || a.country.name.length - b.country.name.length).slice(0, limit)
    .map(({ country, s }) => ({ country, strong: s <= 1.5 || !idx.cityKeys.has(bare) && s > 2 }));
}

/** Villes desservies d'un pays, les grandes destinations d'abord (`first` : codes déjà classés par popularité). */
export async function citiesOfCountry(code: string, first: string[] = [], limit = 7): Promise<CityEntry[]> {
  const idx = await getIndex();
  const codes = new Set(code.split(","));
  const main = [...codes].flatMap((c) => (codes.size > 1 ? (MAIN_CITIES[c] || []).slice(0, 1) : MAIN_CITIES[c] || []));
  // Une région : une grande ville par pays, les plus demandées du site d'abord.
  const order = codes.size > 1 ? [...airportCities.map((c) => c.code).filter((c) => main.includes(c)), ...main] : [...main, ...first, ...airportCities.map((c) => c.code)];
  const pos = (c: CityEntry) => { const i = order.indexOf(c.code); return i < 0 ? 9999 : i; };
  const known = idx.cities.filter((c) => codes.has(c.countryCode) && c.flightable).sort((a, b) => pos(a) - pos(b) || a.name.localeCompare(b.name, "fr"));
  if (!known.length) { const hub = idx.byCode.get(NO_AIRPORT[code] || ""); return hub ? [hub] : []; }
  return known.slice(0, limit);
}

/** Nom affiché pour les villes d'Outre-mer et quelques noms trompeurs (« Saint Denis » → « La Réunion (Saint-Denis) »). */
const DISPLAY: Record<string, string> = { RUN: "La Réunion (Saint-Denis)", ZSE: "La Réunion (Saint-Pierre)", PTP: "Guadeloupe (Pointe-à-Pitre)", FDF: "Martinique (Fort-de-France)", CAY: "Guyane (Cayenne)", DZA: "Mayotte", PPT: "Tahiti (Papeete)", NOU: "Nouvelle-Calédonie (Nouméa)", PMI: "Palma de Majorque",
  // Noms administratifs ou fautifs dans les données
  BUD: "Budapest", TCI: "Tenerife (Canaries)", JTR: "Santorin", LCA: "Larnaca", PFO: "Paphos", JER: "Jersey", SEZ: "Seychelles (Mahé)", CUR: "Curaçao", KWI: "Koweït", SBH: "Saint-Barthélemy", DOM: "Dominique", EIS: "Tortola", POS: "Trinité (Port-d'Espagne)", TAB: "Tobago", FAE: "Îles Féroé", GUM: "Guam", BOB: "Bora Bora",
  LAX: "Los Angeles", SDQ: "Saint-Domingue", OSA: "Osaka", DAD: "Da Nang", BAH: "Bahreïn", EDI: "Édimbourg", FEZ: "Fès", BJM: "Bujumbura", SVD: "Saint-Vincent", BDA: "Bermudes", MLE: "Maldives (Malé)", MRU: "Île Maurice", ANU: "Antigua", GCI: "Guernesey", MLA: "Malte", IOM: "Île de Man", SFG: "Saint-Martin (Grand Case)",
  SGN: "Hô Chi Minh-Ville", SAL: "San Salvador", GND: "La Grenade", SCL: "Santiago du Chili", SKB: "Saint-Kitts", PAP: "Port-au-Prince", GCM: "Grand Cayman", UVF: "Sainte-Lucie", SLU: "Sainte-Lucie (Castries)", BON: "Bonaire", AUA: "Aruba", KIN: "Kingston", PTY: "Panama", GPS: "Galápagos", IPC: "Île de Pâques", DAR: "Dar es Salaam", FPO: "Freeport", TBU: "Tonga", STT: "Saint-Thomas" };
const DISPLAY_CURATED = new Map(airportCities.map((c) => [c.code, c.city]));
export const displayName = (code: string, name: string) => DISPLAY[code] || DISPLAY_CURATED.get(code) || name.replace(/^Ville de /, "");
export const isMajorCity = (code: string) => curated.has(code);

export async function cityInfo(code: string) { return (await getIndex()).byCode.get(code); }
export async function countryName(code: string) { return (await getIndex()).byCountry.get(code)?.name || code; }
