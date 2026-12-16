import { cache } from "react";
import type { FlightRoute } from "./content";
import { buildStats, type Offer, type RouteStats } from "./route-stats";

const MONTHS_AHEAD = 6;
// Surcharge réservée aux tests (serveur factice). En production, l’API officielle est utilisée.
const API_BASE = process.env.TP_API_BASE || "https://api.travelpayouts.com";

const monthKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;

// Attente maximale par relevé : avec une dernière pause, elle reste sous le délai de génération d’une page (300 s, next.config.ts).
const MAX_RATE_LIMIT_WAIT_MS = 170_000;
const MAX_PAUSE_SECONDS = 60;
let pausedUntil = 0;

// La pause est partagée par toutes les requêtes du processus : inutile d’insister tant que la limite est atteinte.
function pauseRequests(resetSeconds: number) {
  const seconds = Number.isFinite(resetSeconds) && resetSeconds > 0 ? Math.min(resetSeconds, MAX_PAUSE_SECONDS) : MAX_PAUSE_SECONDS;
  pausedUntil = Math.max(pausedUntil, Date.now() + (seconds + 1) * 1000);
}

async function waitForQuota() {
  while (Date.now() < pausedUntil) {
    await new Promise((resolve) => setTimeout(resolve, pausedUntil - Date.now()));
  }
}

async function fetchMonth(token: string, route: FlightRoute, key: string): Promise<Offer[]> {
  const url = new URL(`${API_BASE}/v2/prices/month-matrix`);
  url.searchParams.set("currency", "eur");
  url.searchParams.set("origin", route.originCode);
  url.searchParams.set("destination", route.destinationCode);
  url.searchParams.set("month", `${key}-01`);
  url.searchParams.set("market", "fr");
  url.searchParams.set("one_way", "false");
  url.searchParams.set("show_to_affiliates", "true");
  url.searchParams.set("limit", "31");
  // Deux tentatives pour les erreurs passagères. Le fournisseur limite le nombre de requêtes par minute (réponse 429) :
  // dans ce cas on attend le délai qu’il indique puis on recommence, sans consommer de tentative.
  let attempt = 1;
  const rateLimitDeadline = Date.now() + MAX_RATE_LIMIT_WAIT_MS;
  while (attempt <= 2) {
    await waitForQuota();
    try {
      const response = await fetch(url, { headers: { "X-Access-Token": token, Accept: "application/json" }, next: { revalidate: 86400 }, signal: AbortSignal.timeout(8000) });
      if (response.ok) {
        const payload = (await response.json()) as { data?: Offer[] };
        return Array.isArray(payload.data) ? payload.data : [];
      }
      if (response.status === 429 && Date.now() < rateLimitDeadline) {
        pauseRequests(Number(response.headers.get("x-rate-limit-reset")));
        continue;
      }
      console.warn(`[prix] ${route.slug} ${key} : réponse HTTP ${response.status} (tentative ${attempt}/2)`);
    } catch (error) {
      console.warn(`[prix] ${route.slug} ${key} : ${error instanceof Error ? error.message : "erreur"} (tentative ${attempt}/2)`);
    }
    attempt += 1;
  }
  return [];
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
  const keys = Array.from({ length: MONTHS_AHEAD }, (_, index) => monthKey(new Date(start.getFullYear(), start.getMonth() + index, 1)));
  const byMonth = await Promise.all(keys.map(async (key) => ({ key, offers: await fetchMonth(token, route, key) })));
  return buildStats(byMonth, start);
});
