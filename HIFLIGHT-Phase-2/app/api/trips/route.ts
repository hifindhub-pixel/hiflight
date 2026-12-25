import { NextRequest, NextResponse } from "next/server";
import { getSupabaseConfig, supabaseHeaders } from "@/lib/supabase/config";
import { authenticateRequest, jsonWithAuth, readSupabaseError, type AuthResult } from "@/lib/supabase/server";
import type { Trip } from "@/lib/trips";

// « Mes voyages » du compte connecté. La sécurité (RLS) de Supabase garantit que chacun ne voit que les siens,
// et le statut « confirmé / annulé » ne peut pas être écrit depuis ici.

type Row = {
  trip_id: string; from_code: string; from_name: string; to_code: string; to_name: string; depart_date: string;
  return_date: string | null; seen_price: number | null; status: Trip["status"]; booked_at: string;
};

const CODE = /^[A-Z]{3}$/;
const isDate = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v);
const text = (v: unknown, fallback: string) => (typeof v === "string" && v.trim() ? v.trim().slice(0, 80) : fallback);

function toRow(userId: string, t: Partial<Trip> | null) {
  if (!t || !CODE.test(String(t.fromCode)) || !CODE.test(String(t.toCode)) || !isDate(t.depart)) return null;
  const back = isDate(t.back) && t.back >= t.depart ? t.back : null;
  const price = Number(t.price);
  const booked = Date.parse(String(t.bookedAt));
  return {
    user_id: userId, trip_id: [t.fromCode, t.toCode, t.depart, back].filter(Boolean).join("-"),
    from_code: t.fromCode, from_name: text(t.from, String(t.fromCode)), to_code: t.toCode, to_name: text(t.to, String(t.toCode)),
    depart_date: t.depart, return_date: back, seen_price: price > 0 && price < 100000 ? Math.round(price * 100) / 100 : null,
    booked_at: new Date(Number.isFinite(booked) ? Math.min(booked, Date.now()) : Date.now()).toISOString(),
  };
}

const unauthorized = () => NextResponse.json({ error: "Connexion requise." }, { status: 401 });
const failed = async (response: Response, message: string, auth: AuthResult) => jsonWithAuth({ error: await readSupabaseError(response, message) }, response.status, auth);

export async function GET(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (!auth) return unauthorized();
  const query = new URLSearchParams({ select: "*", user_id: `eq.${auth.user.id}`, order: "depart_date.asc", limit: "300" });
  const result = await fetch(`${getSupabaseConfig().url}/rest/v1/trips?${query}`, { headers: supabaseHeaders(auth.accessToken), cache: "no-store" });
  if (!result.ok) return failed(result, "Impossible de charger vos voyages.", auth);
  const trips = ((await result.json()) as Row[]).map((r): Trip => ({
    id: r.trip_id, fromCode: r.from_code, from: r.from_name, toCode: r.to_code, to: r.to_name, depart: r.depart_date,
    back: r.return_date || undefined, price: r.seen_price ? Number(r.seen_price) : undefined, bookedAt: r.booked_at, status: r.status,
  }));
  return jsonWithAuth({ trips }, 200, auth);
}

export async function POST(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (!auth) return unauthorized();
  const body = (await request.json().catch(() => null)) as { trips?: Partial<Trip>[] } | null;
  if (!Array.isArray(body?.trips) || body.trips.length > 50) return jsonWithAuth({ error: "Liste invalide." }, 400, auth);
  const rows = body.trips.map((t) => toRow(auth.user.id, t)).filter((r) => r !== null);
  if (rows.length) {
    // Un voyage déjà enregistré n'est jamais écrasé.
    const result = await fetch(`${getSupabaseConfig().url}/rest/v1/trips?on_conflict=user_id,trip_id`, {
      method: "POST", headers: { ...supabaseHeaders(auth.accessToken), Prefer: "resolution=ignore-duplicates,return=minimal" }, body: JSON.stringify(rows), cache: "no-store",
    });
    if (!result.ok) return failed(result, "Sauvegarde impossible.", auth);
  }
  return jsonWithAuth({ saved: rows.length }, 200, auth);
}

export async function DELETE(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (!auth) return unauthorized();
  const id = request.nextUrl.searchParams.get("id") || "";
  if (!/^[A-Z]{3}-[A-Z]{3}(-\d{4}-\d{2}-\d{2}){1,2}$/.test(id)) return jsonWithAuth({ error: "Voyage inconnu." }, 400, auth);
  const query = new URLSearchParams({ user_id: `eq.${auth.user.id}`, trip_id: `eq.${id}` });
  const result = await fetch(`${getSupabaseConfig().url}/rest/v1/trips?${query}`, { method: "DELETE", headers: supabaseHeaders(auth.accessToken), cache: "no-store" });
  if (!result.ok) return failed(result, "Suppression impossible.", auth);
  return jsonWithAuth({ deleted: true }, 200, auth);
}
