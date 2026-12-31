// Ce qu'Altaïr sait proposer en plus des vols : hôtels, voitures, eSIM et World Map. Tout reste sur les pages HiFlight.
export type Service = "hotel" | "car" | "esim" | "map";
export type Trip = { ville: string; pays?: string; paysCode?: string; aller?: string; retour?: string; pax?: string };

const flat = (v: string) => ` ${v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[’`´]/g, "'").replace(/[!?;:()"«»]/g, " ").replace(/\s+/g, " ")} `;
const PRE = "(?:(?:et|avec|plus|aussi|ainsi que|je veux|je cherche|je voudrais|il me faut|trouve moi|trouve-moi|cherche|reserver|louer|reservation|reserve|loue|me|moi|nous|besoin|prendre|j'ai|on|je|tu|vous|il|nous|cherchons|voudrait|voudrais|voulons|veut|veux|aimerais|aimerait|souhaite|peux|peux-tu|pouvez|pouvez-vous|pourrais|trouver|acheter|achete|combien|coute|couterait|faut|quels?|quelles?|meilleure?s?|les|ou|comment|avoir|besoin d'|aurais) )*(?:(?:d'|de |l')?(?:un|une|des|du|le|la|les|mon|ma|notre|nos) )?(?:petit |petite |bon |bonne |bel )?";
const NOUNS: [Service, string][] = [
  ["car", "location(?:s)? (?:de |d'une |d'un |d')?(?:voitures?|vehicules?|autos?|scooters?|motos?)|(?:voitures?|vehicules?|autos?)(?: de location)?|scooters?|motos?|rent a car|car rental"],
  ["hotel", "location(?:s)? (?:de |d'un |d'une |d')?(?:vacances|appartements?|appart|maisons?|villas?|studios?|logements?|gites?)|(?:chambres? d')?hotels?|hebergements?|logements?|logis|airbnb|auberges?(?: de jeunesse)?|riads?|residences? hoteliere|chambres?|appart(?:ement)?s?(?:-hotels?)?|ou dormir|ou loger|dormir|loger|hostels?|hostal"],
  ["esim", "e-?\\s?sims?|cartes? e-?sims?|cartes? sims?|forfaits? (?:internet|mobile|data|telephone|4g|5g)(?: (?:a|pour) l'etranger)?|internet (?:sur place|a l'etranger|en voyage)|sims?|(?:d')?internet|(?:la )?(?:4g|5g|data)|roaming|itinerance|connexion internet"],
  ["map", "world ?map|carte du monde|planisphere|globe|passeport hiflight|(?:mes |les )?pays visites|pays que j'ai visites"],
];

const ORDER: Service[] = ["hotel", "car", "esim", "map"];

/** Services cités dans une phrase, et la phrase débarrassée de ces mots (elle sert ensuite à lire le lieu et les dates). */
export function readServices(text: string): { services: Service[]; rest: string; first: boolean } {
  let t = flat(text);
  const services: Service[] = [];
  let first = false;
  for (const [id, words] of NOUNS) {
    const re = new RegExp(`(?<=\\s)${PRE}(?:${words})(?: \\d ?etoiles?| avec (?:piscine|spa|parking|petit[ -]dejeuner)| de luxe| pas (?:trop )?cher(?:e?s?)?| bon marche| en centre[ -]ville| au centre[ -]ville)*(?=[\\s,.])`, "g");
    const next = t.replace(re, (m: string, at: number) => { if (!services.includes(id)) services.push(id); if (at <= 1) first = true; return " "; });
    t = next.replace(/\s+/g, " ").replace(/^(?! )/, " ");
  }
  // « une location à Rome » : logement ou voiture, on propose les deux.
  if (!services.length && /\slocations?\s/.test(t)) { services.push("hotel", "car"); first = /^\s(?:une |des |la )?locations?\s/.test(t); t = t.replace(/\s(?:une |des |la )?locations?(?=\s)/, " "); }
  services.sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
  return { services, rest: services.length ? t.replace(/\s\+(?=\s)/g, " ").replace(/^\s*(?:et|avec|ou)\s/, " ").replace(/\s(?:et|avec|plus|,)\s*$/, " ").replace(/\s+/g, " ").trim() : text, first };
}

/** Durée exacte du séjour : les fourchettes du moteur de vols vont jusqu'à une nuit de plus que la demande. */
export function endOfStay(date: string, stay: string, text: string): string {
  if (!date) return "";
  const oneNight = /\s(?:ce soir|cette nuit|(?:1|une) (?:seule )?nuit|pour la nuit)\s/.test(flat(text));
  if (!stay && !oneNight) return "";
  const nights = oneNight && !stay ? 1 : /(?:^|\s)(?:1 |une |la )?semaine(?=\s|$)/.test(flat(text).trim()) && stay === "4-7" ? 7 : Number(stay.split("-")[1]) - 1;
  if (!(nights > 0)) return "";
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + nights);
  return d.toISOString().slice(0, 10);
}

/** Internet mobile sans surcoût avec un forfait français : pas la peine de proposer une eSIM sans qu'on la demande. */
const ROAMING_INCLUDED = new Set("FR AT BE BG HR CY CZ DK EE FI DE GR HU IE IS IT LV LI LT LU MT NL NO PL PT RO SK SI ES SE GP MQ RE GF YT BL MF".split(" "));

export function suggested(trip: Trip | null, asked: Service[]): Service[] {
  const base: Service[] = ["hotel", "car", ...(trip?.paysCode && !ROAMING_INCLUDED.has(trip.paysCode) ? ["esim" as const] : []), "map"];
  return [...asked, ...base.filter((s) => !asked.includes(s))];
}

/** « Guadeloupe (Pointe-à-Pitre) » → « Pointe-à-Pitre, Guadeloupe » ; « Tenerife (Canaries) » → « Tenerife, Espagne ». */
function place(t: Trip) {
  const m = t.ville.match(/^(.+?) \((.+)\)$/);
  const ville = !m ? t.ville : t.pays && m[1].includes(t.pays) ? m[2] : m[1];
  return t.pays && t.pays !== ville ? `${ville}, ${t.pays}` : ville;
}
export function serviceHref(service: Service, trip: Trip | null): string {
  const q = new URLSearchParams();
  if (service === "hotel" && trip) {
    q.set("destination", place(trip));
    if (trip.aller) q.set("checkin", trip.aller);
    if (trip.aller && trip.retour) q.set("checkout", trip.retour);
    const people = [...(trip.pax || "")].slice(0, 2).reduce((n, x) => n + Number(x), 0);
    if (people) q.set("guests", String(Math.min(6, people)));
  }
  if (service === "car" && trip) {
    q.set("pickup", place(trip));
    if (trip.aller) q.set("pickupDate", trip.aller);
    if (trip.aller && trip.retour) q.set("returnDate", trip.retour);
  }
  const path = { hotel: "/hotels/", car: "/voitures/", esim: "/esim/", map: "/world-map/" }[service];
  return q.size ? `${path}?${q}` : path;
}
