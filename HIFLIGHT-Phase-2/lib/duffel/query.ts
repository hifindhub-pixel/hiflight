// Format d'une recherche dans l'adresse : ?legs=PAR.BCN.2026-12-10_BCN.PAR.2026-12-17&adults=1…
export type SearchLeg = { from: string; to: string; date: string };
export type TravelCabin = "economy" | "business" | "first";
export type FlightQuery = { legs: SearchLeg[]; adults: number; children: number; infants: number; cabin: TravelCabin; direct: boolean };

function count(value: string | null, fallback: number) {
  const parsed = value === null ? fallback : Number(value);
  return Number.isInteger(parsed) ? parsed : -1;
}

export function parseFlightQuery(params: URLSearchParams): FlightQuery | null {
  const legs = (params.get("legs") || "").split("_").map((raw) => {
    const [from = "", to = "", date = ""] = raw.split(".");
    return { from, to, date };
  });
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const validLegs = legs.length >= 1 && legs.length <= 4 && legs.every((leg, index) =>
    /^[A-Z]{3}$/.test(leg.from) && /^[A-Z]{3}$/.test(leg.to) && leg.from !== leg.to &&
    /^\d{4}-\d{2}-\d{2}$/.test(leg.date) && !Number.isNaN(Date.parse(leg.date)) && leg.date >= yesterday &&
    (index === 0 || leg.date >= legs[index - 1].date));
  const adults = count(params.get("adults"), 1);
  const children = count(params.get("children"), 0);
  const infants = count(params.get("infants"), 0);
  const cabin = (params.get("cabin") || "economy") as TravelCabin;
  if (!validLegs || adults < 1 || children < 0 || infants < 0 || infants > adults || adults + children + infants > 9) return null;
  if (!["economy", "business", "first"].includes(cabin)) return null;
  return { legs, adults, children, infants, cabin, direct: params.get("direct") === "1" };
}

export function serializeFlightQuery(query: FlightQuery) {
  const params = new URLSearchParams({
    legs: query.legs.map((leg) => `${leg.from}.${leg.to}.${leg.date}`).join("_"),
    adults: String(query.adults), children: String(query.children), infants: String(query.infants), cabin: query.cabin,
  });
  if (query.direct) params.set("direct", "1");
  return params.toString();
}
