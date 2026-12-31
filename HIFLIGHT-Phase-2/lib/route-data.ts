import { cache } from "react";
import { unstable_cache } from "next/cache";
import type { FlightRoute } from "./content";
import { buildStats, type RouteStats } from "./route-stats";
import { createPriceCollector, type MonthResult } from "./price-collector";

const collectMonth = createPriceCollector();
const cacheable = (value: MonthResult) => value.kind === "data" || value.kind === "empty";
class InvalidMonth extends Error {
  constructor(readonly kind: string, readonly rejectedTripType: number) { super(kind); }
}
async function collectValidatedMonth(url: URL, token: string): Promise<MonthResult> {
  // Cache only a validated result, never an HTTP 200 error envelope or malformed JSON.
  // The explicit Next cache scope keeps the uncached upstream fetch inside a static-safe boundary.
  try {
    return await unstable_cache(async () => {
      const result = await collectMonth(url, token);
      if (!cacheable(result)) throw new InvalidMonth(result.kind, result.rejectedTripType);
      return result;
    }, ["flight-month-validated-roundtrip-v2", url.toString()], { revalidate: 86400 })();
  } catch (error) {
    return { offers: [], kind: error instanceof InvalidMonth ? error.kind : "cache-error", rejectedTripType: error instanceof InvalidMonth ? error.rejectedTripType : 0 };
  }
}
const buildMonthCache = new Map<string, { at: number; promise: Promise<MonthResult> }>();

const MONTHS_AHEAD = 6;
// Surcharge réservée aux tests (serveur factice). En production, l’API officielle est utilisée.
const API_BASE = process.env.TP_API_BASE || "https://api.travelpayouts.com";

const monthKey = (date: Date) => `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;

async function fetchMonth(token: string, route: FlightRoute, key: string): Promise<MonthResult> {
  const url = new URL(`${API_BASE}/v2/prices/month-matrix`);
  url.searchParams.set("currency", "eur");
  url.searchParams.set("origin", route.originCode);
  url.searchParams.set("destination", route.destinationCode);
  url.searchParams.set("month", `${key}-01`);
  url.searchParams.set("market", "fr");
  url.searchParams.set("one_way", "false");
  url.searchParams.set("show_to_affiliates", "true");
  url.searchParams.set("limit", "31");
  // Les fiches, hubs et articles peuvent demander les mêmes données durant un build.
  // Partager le résultat (y compris vide) au sein du worker, jamais une erreur.
  if (process.env.NEXT_PHASE !== "phase-production-build") return collectValidatedMonth(url, token);
  const cacheKey = url.toString();
  const cached = buildMonthCache.get(cacheKey);
  if (cached && Date.now() - cached.at < 86400000) return cached.promise;
  const promise = collectValidatedMonth(url, token);
  const entry = { at: Date.now(), promise };
  buildMonthCache.set(cacheKey, entry);
  void promise.then((result) => {
    if (!cacheable(result) && buildMonthCache.get(cacheKey) === entry) buildMonthCache.delete(cacheKey);
  });
  return promise;
}

let missingTokenReported = false;
function reportMissingToken() {
  if (missingTokenReported) return;
  missingTokenReported = true;
  const message = "[prix] Jeton de relevés de prix absent : les pages seront générées SANS prix. Ajoutez TP_TOKEN dans les variables de BUILD (et pas seulement Runtime).";
  // Avec REQUIRE_PRICES=1 (variable de build), le build échoue plutôt que de publier un site sans prix.
  if (process.env.REQUIRE_PRICES === "1") throw new Error(message);
  console.warn(message);
}

/**
 * Relevés de prix récents (Travelpayouts Data API, aller-retour, 6 prochains mois), agrégés en
 * statistiques. Mis en cache 24 h. Sans jeton ou sans données suffisantes : null, et la page
 * reste complète grâce à son contenu éditorial. Aucune valeur n’est jamais inventée.
 */
export const getRouteStats = cache(async (route: FlightRoute): Promise<RouteStats | null> => {
  const token = (process.env.TP_TOKEN || process.env.TRAVELPAYOUTS_TOKEN || "").trim();
  if (!token) {
    reportMissingToken();
    return null;
  }
  const start = new Date();
  const keys = Array.from({ length: MONTHS_AHEAD }, (_, index) => monthKey(new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + index, 1))));
  const results = await Promise.all(keys.map((key) => fetchMonth(token, route, key)));
  if (process.env.REQUIRE_PRICES === "1" && results.some((item) => item.kind === "http-401")) {
    throw new Error("[prix] Authentification Travelpayouts refusée (HTTP 401). Vérifiez TP_TOKEN dans les variables de BUILD ; publication annulée.");
  }
  const stats = buildStats(keys.map((key, index) => ({ key, offers: results[index].offers })), start);
  if (!stats || results.some((item) => item.rejectedTripType > 0 || (item.kind !== "data" && item.kind !== "empty"))) {
    console.warn(`[prix] ${route.slug}: ${keys.map((key, index) => `${key}=${results[index].kind}:${results[index].offers.length}${results[index].rejectedTripType ? `:trip-rejected=${results[index].rejectedTripType}` : ""}`).join(" ")}`);
  }
  return stats;
});
