import { NextRequest, NextResponse } from "next/server";
import { getSupabaseConfig, supabaseHeaders } from "@/lib/supabase/config";
import { authenticateRequest, jsonWithAuth, readSupabaseError } from "@/lib/supabase/server";

// Vols favoris du compte connecté (liste complète) + préférence d'alertes e-mail.
// Les règles de sécurité (RLS) de Supabase garantissent que chacun ne voit que les siens.

type Row = {
  fav_id: string; from_code: string; from_name: string; to_code: string; to_name: string; depart_date: string; stops: number;
  duration: string; link: string | null; saved_price: number; last_price: number; history: number[]; alert_enabled: boolean; alert_threshold: number | null;
};
export type FavInput = {
  id: string; fromCode: string; from: string; toCode: string; to: string; date: string; stops: number; duration: string; link?: string;
  saved: number; now: number; history: number[]; alert: boolean; threshold: number;
};

const toClient = (r: Row) => ({
  id: r.fav_id, fromCode: r.from_code, from: r.from_name, toCode: r.to_code, to: r.to_name, date: r.depart_date,
  stops: r.stops, duration: r.duration, link: r.link || undefined, saved: Number(r.saved_price), now: Number(r.last_price),
  history: (Array.isArray(r.history) ? r.history : []).map(Number).filter((n) => n > 0), alert: r.alert_enabled, threshold: Number(r.alert_threshold || Math.round(Number(r.last_price) * 0.9)),
});

const num = (v: unknown, max = 100000) => { const n = Number(v); return Number.isFinite(n) && n > 0 && n <= max ? Math.round(n * 100) / 100 : null; };
const txt = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

function toRow(userId: string, f: FavInput) {
  const saved = num(f.saved), now = num(f.now);
  if (!/^[A-Z]{3}-[A-Z]{3}-\d{4}-\d{2}-\d{2}$/.test(f.id) || !saved || !now || !/^\d{4}-\d{2}-\d{2}$/.test(f.date)) return null;
  if (!/^[A-Z]{3}$/.test(f.fromCode) || !/^[A-Z]{3}$/.test(f.toCode)) return null;
  const link = txt(f.link, 600);
  return {
    user_id: userId, fav_id: f.id, from_code: f.fromCode, from_name: txt(f.from, 80) || f.fromCode, to_code: f.toCode, to_name: txt(f.to, 80) || f.toCode,
    depart_date: f.date, stops: Math.min(5, Math.max(0, Math.round(Number(f.stops) || 0))), duration: txt(f.duration, 20),
    link: link.startsWith("https://") ? link : null, saved_price: saved, last_price: now,
    history: (Array.isArray(f.history) ? f.history : []).map((n) => num(n)).filter(Boolean).slice(-30),
    alert_enabled: f.alert === true, alert_threshold: num(f.threshold),
  };
}

export async function GET(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (!auth) return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
  const { url } = getSupabaseConfig();
  const headers = supabaseHeaders(auth.accessToken);
  const [favs, prefs] = await Promise.all([
    fetch(`${url}/rest/v1/flight_favorites?${new URLSearchParams({ select: "*", user_id: `eq.${auth.user.id}`, order: "depart_date.asc" })}`, { headers, cache: "no-store" }),
    fetch(`${url}/rest/v1/alert_preferences?${new URLSearchParams({ select: "email_alerts", user_id: `eq.${auth.user.id}` })}`, { headers, cache: "no-store" }),
  ]);
  if (!favs.ok) return jsonWithAuth({ error: await readSupabaseError(favs, "Impossible de charger vos favoris.") }, favs.status, auth);
  const prefRows = prefs.ok ? ((await prefs.json()) as { email_alerts: boolean }[]) : [];
  return jsonWithAuth({ favorites: ((await favs.json()) as Row[]).map(toClient), emailAlerts: prefRows[0]?.email_alerts === true }, 200, auth);
}

// Remplace la liste complète (petite : 50 vols maximum).
export async function PUT(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (!auth) return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
  let body: { favorites?: FavInput[] };
  try { body = (await request.json()) as { favorites?: FavInput[] }; } catch { return NextResponse.json({ error: "Requête invalide." }, { status: 400 }); }
  if (!Array.isArray(body.favorites) || body.favorites.length > 50) return NextResponse.json({ error: "Liste invalide (50 vols maximum)." }, { status: 400 });
  const rows = body.favorites.map((f) => toRow(auth.user.id, f)).filter((r): r is NonNullable<ReturnType<typeof toRow>> => !!r);
  // Garde-fou : une liste reçue mais entièrement illisible ne doit jamais vider le compte.
  if (body.favorites.length && !rows.length) return jsonWithAuth({ error: "Favoris illisibles, rien n'a été modifié." }, 400, auth);
  const { url } = getSupabaseConfig();
  const headers = supabaseHeaders(auth.accessToken);
  if (rows.length) {
    const upsert = await fetch(`${url}/rest/v1/flight_favorites?on_conflict=user_id,fav_id`, {
      method: "POST", headers: { ...headers, Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify(rows), cache: "no-store",
    });
    if (!upsert.ok) return jsonWithAuth({ error: await readSupabaseError(upsert, "Sauvegarde impossible.") }, upsert.status, auth);
  }
  const keep = rows.map((r) => `"${r.fav_id}"`).join(",");
  const filter = new URLSearchParams({ user_id: `eq.${auth.user.id}` });
  if (rows.length) filter.set("fav_id", `not.in.(${keep})`);
  const removal = await fetch(`${url}/rest/v1/flight_favorites?${filter}`, { method: "DELETE", headers, cache: "no-store" });
  if (!removal.ok) return jsonWithAuth({ error: await readSupabaseError(removal, "Sauvegarde impossible.") }, removal.status, auth);
  return jsonWithAuth({ saved: rows.length }, 200, auth);
}

// Active ou coupe les alertes e-mail (l'activation enregistre la date de consentement).
export async function PATCH(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (!auth) return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
  let body: { emailAlerts?: boolean };
  try { body = (await request.json()) as { emailAlerts?: boolean }; } catch { return NextResponse.json({ error: "Requête invalide." }, { status: 400 }); }
  if (typeof body.emailAlerts !== "boolean") return NextResponse.json({ error: "Valeur invalide." }, { status: 400 });
  const { url } = getSupabaseConfig();
  const now = new Date().toISOString();
  const payload: Record<string, unknown> = { user_id: auth.user.id, email_alerts: body.emailAlerts, updated_at: now };
  if (body.emailAlerts) payload.consent_at = now;
  const result = await fetch(`${url}/rest/v1/alert_preferences?on_conflict=user_id`, {
    method: "POST", headers: { ...supabaseHeaders(auth.accessToken), Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify(payload), cache: "no-store",
  });
  if (!result.ok) return jsonWithAuth({ error: await readSupabaseError(result, "Sauvegarde impossible.") }, result.status, auth);
  return jsonWithAuth({ emailAlerts: body.emailAlerts }, 200, auth);
}
