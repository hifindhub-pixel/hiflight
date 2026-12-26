// Test sans dépendance : node --experimental-strip-types scripts/test-route-stats.mjs
import assert from "node:assert/strict";
import { buildStats } from "../lib/route-stats.ts";

// Jeu de données synthétique : 3 mois, un prix par jour, un vol direct un jour sur deux.
const month = (key, base) => {
  const offers = [];
  for (let day = 1; day <= 28; day += 1) {
    const date = `${key}-${String(day).padStart(2, "0")}`;
    offers.push({ depart_date: date, value: base + (day % 7) * 10, number_of_changes: day % 2 });
  }
  return { key, offers };
};

const stats = buildStats([month("2026-11", 120), month("2026-12", 90), month("2027-01", 150)], new Date("2026-10-30T10:00:00Z"));
assert.ok(stats, "stats attendues");
assert.equal(stats.months.length, 3);
assert.equal(stats.lowest.price, 90, "le prix le plus bas est celui de décembre");
assert.match(stats.lowest.monthLabel, /décembre 2026/);
assert.equal(stats.directLowest, 90 + 0, "le vol direct le moins cher est pris parmi number_of_changes === 0");
assert.equal(stats.directShare, 50);
assert.equal(stats.weekdays.length, 7);
assert.ok(stats.cheapestWeekday, "un jour le moins cher est calculé");
assert.equal(stats.updatedAt, "2026-10-30");

// Données trop maigres : on n’affiche rien plutôt que d’inventer.
assert.equal(buildStats([month("2026-11", 100)], new Date("2026-10-30T10:00:00Z")), null, "un seul mois = pas de statistiques");
assert.equal(buildStats([{ key: "2026-11", offers: [] }, { key: "2026-12", offers: [{ value: -4 }] }], new Date("2026-10-30T10:00:00Z")), null, "offres invalides ignorées");

// Jours de semaine : pas de classement si l’échantillon est trop petit.
const small = buildStats([
  { key: "2026-11", offers: [{ depart_date: "2026-11-03", value: 100 }, { depart_date: "2026-11-04", value: 110 }] },
  { key: "2026-12", offers: [{ depart_date: "2026-12-03", value: 95 }] },
], new Date("2026-10-30T10:00:00Z"));
assert.ok(small);
assert.equal(small.weekdays.length, 0);
assert.equal(small.cheapestWeekday, null);
assert.equal(small.directShare, null, "number_of_changes absent = part de directs inconnue");

const now = new Date("2026-12-18T23:59:59Z");
const offer = (depart_date, value, number_of_changes = 1) => ({ depart_date, value, number_of_changes });
const january = { key: "2027-01", offers: [offer("2027-01-15", 90)] };
const expired = offer("2026-12-17", 20, 0);
const regression = buildStats([{ key: "2026-12", offers: [expired, offer("2026-12-22", 100)] }, january], now);
assert.ok(regression);
assert.equal(regression.lowest.price, 90, "un départ passé ne devient pas le prix de référence");
assert.equal(regression.directLowest, null, "un départ direct passé ne devient pas le plancher direct");
const useful = buildStats([
  { key: "2026-12", offers: [
    expired, offer("2026-12-22", 100), offer("2026-12-32", 10, 0),
    offer(undefined, 5, 0), offer("2027-01-09", 8, 0), offer("2026-12-18T09:00:00Z", 7, 0),
  ] },
  january,
], now);
assert.ok(useful);
assert.equal(useful.lowest.price, 90);
assert.equal(useful.directLowest, null);
assert.equal(useful.directShare, 0);
assert.equal(useful.sample, 2);
assert.equal(useful.updatedAt, "2026-12-18");
assert.equal(buildStats([{ key: "2026-12", offers: [expired] }, january], now), null);
const today = buildStats([{ key: "2026-12", offers: [offer("2026-12-18", 70, 0)] }, january], now);
assert.ok(today);
assert.equal(today.directLowest, 70);
assert.equal(today.directShare, 50);
const impossibleFebruary = { key: "2027-02", offers: [offer("2027-02-29", 9)] };
assert.equal(buildStats([january, impossibleFebruary], now), null);

console.log("OK : route-stats");

await import("./test-price-collector.mjs");
