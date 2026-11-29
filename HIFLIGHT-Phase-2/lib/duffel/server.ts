// Appels Duffel : ce fichier ne s'exécute que côté serveur. Le jeton ne part jamais au navigateur.
import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { NextRequest } from "next/server";
import type { FlightCondition, FlightOffer } from "./types";
import { frenchCityName } from "@/lib/duffel/french-places";

const API = "https://api.duffel.com";

export class DuffelError extends Error {
  constructor(public status: number, message: string, public code = "", public detail = "") { super(message); }
}

type RateLimiter = { limit(input: { key: string }): Promise<{ success: boolean }> };

export async function withinRateLimit(request: NextRequest, bucket: "search" | "places" | "order") {
  try {
    const env = getCloudflareContext().env as unknown as Record<string, RateLimiter | undefined>;
    const limiter = env[{ search: "DUFFEL_SEARCH_LIMITER", places: "DUFFEL_PLACES_LIMITER", order: "DUFFEL_ORDER_LIMITER" }[bucket]];
    if (!limiter) return true;
    return (await limiter.limit({ key: request.headers.get("cf-connecting-ip") || "local" })).success;
  } catch {
    return true; // Hors Cloudflare (développement local) : pas de limiteur.
  }
}

function accessToken() {
  const token = (process.env.DUFFEL_ACCESS_TOKEN || "").trim();
  if (!token) throw new DuffelError(503, "Le moteur de test n’est pas encore activé : la clé Duffel manque.");
  // Garde-fou de la phase test : un jeton réel est refusé.
  if (!token.startsWith("duffel_test_")) throw new DuffelError(503, "Seul un jeton de test Duffel est accepté sur ce site.");
  return token;
}

export async function duffel<T>(path: string, init: { method?: "GET" | "POST"; body?: unknown; timeoutMs?: number } = {}): Promise<T> {
  const token = accessToken();
  let response: Response;
  try {
    response = await fetch(`${API}${path}`, {
      method: init.method || "GET",
      headers: {
        Accept: "application/json", "Content-Type": "application/json",
        "Duffel-Version": "v2", Authorization: `Bearer ${token}`,
      },
      body: init.body ? JSON.stringify(init.body) : undefined,
      signal: AbortSignal.timeout(init.timeoutMs || 30000),
      cache: "no-store",
    });
  } catch {
    throw new DuffelError(504, "Les compagnies mettent trop de temps à répondre. Relancez la recherche.", "no_response");
  }
  const payload = (await response.json().catch(() => null)) as { data?: T; errors?: Array<{ code?: string; title?: string; message?: string }> } | null;
  if (!response.ok || !payload?.data) {
    const first = payload?.errors?.[0];
    console.log(`Duffel ${response.status} ${first?.code || ""} ${first?.message || ""}`);
    const code = first?.code || "";
    const detail = first?.message || "";
    if (response.status === 401) throw new DuffelError(503, "La clé Duffel de test est refusée.");
    if (response.status === 429) throw new DuffelError(429, "Trop de recherches à la suite. Patientez une minute.");
    if (response.status === 404 || code === "offer_no_longer_available") throw new DuffelError(404, "Cette offre n’est plus disponible. Relancez la recherche.", code);
    if (response.status === 400 || response.status === 422) throw new DuffelError(400, "Cette recherche n’est pas acceptée. Vérifiez les villes et les dates.", code, detail);
    throw new DuffelError(502, "Les tarifs sont momentanément indisponibles.", code);
  }
  return payload.data;
}

function minutes(value?: string | null) {
  const match = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:\d+S)?)?$/.exec(value || "");
  return match ? Number(match[1] || 0) * 1440 + Number(match[2] || 0) * 60 + Number(match[3] || 0) : 0;
}

type RawPlace = { iata_code?: string; name?: string; city_name?: string | null };
type RawCarrier = { name?: string; iata_code?: string | null; logo_symbol_url?: string | null };
type RawCondition = { allowed?: boolean; penalty_amount?: string | null; penalty_currency?: string | null } | null | undefined;
type RawSegment = {
  origin: RawPlace; destination: RawPlace; departing_at: string; arriving_at: string; duration?: string | null;
  marketing_carrier?: RawCarrier; operating_carrier?: RawCarrier; marketing_carrier_flight_number?: string;
  passengers?: Array<{ baggages?: Array<{ type?: string; quantity?: number }> }>;
};
export type RawOffer = {
  id: string; total_amount: string; total_currency: string; expires_at: string; total_emissions_kg?: string | null;
  owner: RawCarrier; conditions?: { refund_before_departure?: RawCondition; change_before_departure?: RawCondition };
  slices: Array<{ origin: RawPlace; destination: RawPlace; duration?: string | null; segments: RawSegment[] }>;
};

function condition(value: RawCondition): FlightCondition {
  if (!value || typeof value.allowed !== "boolean") return null;
  return { allowed: value.allowed, penalty: value.penalty_amount && value.penalty_currency ? `${value.penalty_amount} ${value.penalty_currency}` : null };
}

// Bagages inclus pour le premier passager : on retient le segment le moins généreux.
function includedBags(offer: RawOffer, type: "checked" | "carry_on") {
  const counts = offer.slices.flatMap((slice) => slice.segments.map((segment) =>
    (segment.passengers?.[0]?.baggages || []).filter((bag) => bag.type === type).reduce((sum, bag) => sum + (bag.quantity || 0), 0)));
  return counts.length ? Math.min(...counts) : 0;
}

export function normalizeOffer(offer: RawOffer): FlightOffer {
  return {
    id: offer.id,
    amount: Number(offer.total_amount),
    currency: offer.total_currency,
    airline: offer.owner.name || "Compagnie",
    airlineCode: offer.owner.iata_code || "",
    logo: offer.owner.logo_symbol_url || null,
    checkedBags: includedBags(offer, "checked"),
    carryOnBags: includedBags(offer, "carry_on"),
    refund: condition(offer.conditions?.refund_before_departure),
    change: condition(offer.conditions?.change_before_departure),
    expiresAt: offer.expires_at,
    co2Kg: offer.total_emissions_kg ? Number(offer.total_emissions_kg) : null,
    slices: offer.slices.map((slice) => ({
      from: slice.origin.iata_code || "", fromCity: frenchCityName(slice.origin.city_name || slice.origin.name || ""),
      to: slice.destination.iata_code || "", toCity: frenchCityName(slice.destination.city_name || slice.destination.name || ""),
      durationMinutes: minutes(slice.duration),
      segments: slice.segments.map((segment) => ({
        from: segment.origin.iata_code || "", fromName: segment.origin.name || "",
        to: segment.destination.iata_code || "", toName: segment.destination.name || "",
        departingAt: segment.departing_at, arrivingAt: segment.arriving_at, durationMinutes: minutes(segment.duration),
        carrier: segment.marketing_carrier?.name || offer.owner.name || "",
        operatingCarrier: segment.operating_carrier?.name || segment.marketing_carrier?.name || "",
        flightNumber: `${segment.marketing_carrier?.iata_code || ""}${segment.marketing_carrier_flight_number || ""}`,
      })),
    })),
  };
}
