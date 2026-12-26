import { NextRequest, NextResponse } from "next/server";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { searchFlights } from "@/lib/flight-agent";

// Vérifie le prix des vols favoris avec alerte et envoie les e-mails.
// - Protégé par le secret CRON_SECRET (en-tête Authorization: Bearer ...).
// - SUPABASE_SERVICE_ROLE_KEY (secret) lit les favoris de tous les comptes ; jamais exposé au navigateur.
// - Sans RESEND_API_KEY : simulation (aucun e-mail envoyé, le rapport dit ce qui serait parti).
// Limite : 200 vols par passage, regroupés par trajet et par mois pour ménager l'API de prix.

const MAX_FAVS = 200;
const esc = (v: string) => v.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);

type Fav = {
  user_id: string; fav_id: string; from_code: string; from_name: string; to_code: string; to_name: string; depart_date: string;
  link: string | null; saved_price: number; last_price: number; history: number[]; alert_threshold: number | null; last_alerted_price: number | null;
};
type Hit = { fav: Fav; price: number };

export async function POST(request: NextRequest) { return run(request); }
export async function GET(request: NextRequest) { return run(request); }

async function run(request: NextRequest) {
  const secret = (process.env.CRON_SECRET || "").trim();
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  if (!serviceKey) return NextResponse.json({ error: "SUPABASE_SERVICE_ROLE_KEY absent." }, { status: 503 });

  const { url } = getSupabaseConfig();
  const admin = { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, "Content-Type": "application/json" };
  const today = new Date().toISOString().slice(0, 10);
  const resendKey = (process.env.RESEND_API_KEY || "").trim();
  const from = (process.env.ALERT_FROM || "HiFlight <alertes@hiflight.fr>").trim();
  const site = (process.env.SITE_URL || new URL(request.url).origin).replace(/\/$/, "");

  const favRes = await fetch(`${url}/rest/v1/flight_favorites?${new URLSearchParams({ select: "*", alert_enabled: "eq.true", depart_date: `gte.${today}`, order: "last_checked_at.asc.nullsfirst", limit: String(MAX_FAVS) })}`, { headers: admin, cache: "no-store" });
  if (!favRes.ok) return NextResponse.json({ error: "Lecture des favoris impossible." }, { status: 502 });
  const favs = (await favRes.json()) as Fav[];
  if (!favs.length) return NextResponse.json({ checked: 0, mode: resendKey ? "envoi" : "simulation" });

  // Seuls les comptes qui ont donné leur consentement reçoivent un e-mail.
  const ids = [...new Set(favs.map((f) => f.user_id))];
  const prefRes = await fetch(`${url}/rest/v1/alert_preferences?${new URLSearchParams({ select: "user_id,email_alerts,unsubscribe_token", user_id: `in.(${ids.join(",")})`, email_alerts: "eq.true" })}`, { headers: admin, cache: "no-store" });
  const prefs = new Map(((prefRes.ok ? await prefRes.json() : []) as { user_id: string; unsubscribe_token: string }[]).map((p) => [p.user_id, p.unsubscribe_token]));

  // Un appel de prix par trajet et par mois.
  const groups = new Map<string, Fav[]>();
  for (const f of favs) groups.set(`${f.from_code}|${f.to_code}|${f.depart_date.slice(0, 7)}`, [...(groups.get(`${f.from_code}|${f.to_code}|${f.depart_date.slice(0, 7)}`) || []), f]);

  const hits = new Map<string, Hit[]>();
  let updated = 0, unknown = 0;
  for (const [key, list] of groups) {
    const [origin, destination, month] = key.split("|");
    const result = await searchFlights({ origin, destination, month, strict: true }, "alerte");
    const offers = "offres" in result && result.offres ? result.offres : [];
    for (const fav of list) {
      const offer = offers.find((o) => o.aller === fav.depart_date);
      if (!offer) { unknown++; continue; }
      const price = offer.prix_eur;
      const history = [...(Array.isArray(fav.history) ? fav.history : []), price].slice(-30);
      const patch = await fetch(`${url}/rest/v1/flight_favorites?${new URLSearchParams({ user_id: `eq.${fav.user_id}`, fav_id: `eq.${fav.fav_id}` })}`, {
        method: "PATCH", headers: { ...admin, Prefer: "return=minimal" }, body: JSON.stringify({ last_price: price, history, last_checked_at: new Date().toISOString() }),
      });
      if (patch.ok) updated++;
      const threshold = Number(fav.alert_threshold || 0);
      const better = fav.last_alerted_price === null || price < Number(fav.last_alerted_price);
      if (prefs.has(fav.user_id) && threshold > 0 && price <= threshold && better) hits.set(fav.user_id, [...(hits.get(fav.user_id) || []), { fav, price }]);
    }
    await new Promise((r) => setTimeout(r, 250));
  }

  let sent = 0, simulated = 0, failed = 0;
  for (const [userId, items] of hits) {
    const userRes = await fetch(`${url}/auth/v1/admin/users/${userId}`, { headers: admin, cache: "no-store" });
    const email = userRes.ok ? ((await userRes.json()) as { email?: string }).email : "";
    if (!email) { failed++; continue; }
    const unsubscribe = `${site}/api/alerts/unsubscribe/?t=${prefs.get(userId)}`;
    const rows = items.map(({ fav, price }) => `<tr><td style="padding:12px 0;border-bottom:1px solid #e6eaf0"><strong>${esc(fav.from_name)} → ${esc(fav.to_name)}</strong><br><span style="color:#5b6577">${esc(fav.depart_date)}</span></td><td style="padding:12px 0;border-bottom:1px solid #e6eaf0;text-align:right"><strong style="font-size:20px">${price} €</strong><br><span style="color:#5b6577">au lieu de ${Number(fav.saved_price)} € à l'ajout</span>${fav.link ? `<br><a href="${esc(fav.link)}" style="color:#d63c3c;font-weight:700">Voir l'offre</a>` : ""}</td></tr>`).join("");
    const html = `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#07162f"><h1 style="font-size:22px">Le prix de ${items.length > 1 ? "tes vols a baissé" : "ton vol a baissé"} ✈️</h1><p>Un ou plusieurs vols de tes favoris sont passés sous le prix que tu avais fixé.</p><table style="width:100%;border-collapse:collapse">${rows}</table><p style="color:#5b6577;font-size:13px;margin-top:24px">Prix indicatifs, susceptibles d'évoluer jusqu'à la réservation. Tu reçois cet e-mail car tu as activé les alertes de prix sur HiFlight. <a href="${unsubscribe}">Me désinscrire en un clic</a>.</p></div>`;
    if (!resendKey) { simulated++; continue; }
    const mail = await fetch("https://api.resend.com/emails", {
      method: "POST", headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: email, subject: items.length > 1 ? "Le prix de tes vols favoris a baissé" : `Baisse de prix : ${items[0].fav.from_name} → ${items[0].fav.to_name}`, html, headers: { "List-Unsubscribe": `<${unsubscribe}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } }),
    });
    if (!mail.ok) { failed++; continue; }
    sent++;
    for (const { fav, price } of items) {
      await fetch(`${url}/rest/v1/flight_favorites?${new URLSearchParams({ user_id: `eq.${fav.user_id}`, fav_id: `eq.${fav.fav_id}` })}`, { method: "PATCH", headers: { ...admin, Prefer: "return=minimal" }, body: JSON.stringify({ last_alerted_price: price }) });
    }
  }
  return NextResponse.json({ mode: resendKey ? "envoi" : "simulation", checked: favs.length, updated, priceUnknown: unknown, usersToNotify: hits.size, sent, simulated, failed });
}
