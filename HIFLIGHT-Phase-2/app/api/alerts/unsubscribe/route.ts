import { NextRequest, NextResponse } from "next/server";
import { getSupabaseConfig } from "@/lib/supabase/config";

// Désinscription en un clic depuis l'e-mail (sans connexion) grâce au jeton personnel.
const page = (title: string, text: string, status = 200) =>
  new NextResponse(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title></head><body style="font-family:Arial,sans-serif;display:grid;place-items:center;min-height:100vh;margin:0;background:#f5f7fb;color:#07162f"><main style="max-width:440px;padding:32px;text-align:center"><h1 style="font-size:24px">${title}</h1><p style="line-height:1.5">${text}</p><p><a href="/" style="color:#d63c3c;font-weight:700">Retour à HiFlight</a></p></main></body></html>`, { status, headers: { "content-type": "text/html; charset=utf-8" } });

async function unsubscribe(token: string) {
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  if (!/^[0-9a-f-]{36}$/i.test(token) || !serviceKey) return false;
  const { url } = getSupabaseConfig();
  const result = await fetch(`${url}/rest/v1/alert_preferences?${new URLSearchParams({ unsubscribe_token: `eq.${token}` })}`, {
    method: "PATCH", headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, "Content-Type": "application/json", Prefer: "return=representation" },
    body: JSON.stringify({ email_alerts: false, updated_at: new Date().toISOString() }),
  });
  return result.ok && ((await result.json()) as unknown[]).length > 0;
}

export async function GET(request: NextRequest) {
  return (await unsubscribe(request.nextUrl.searchParams.get("t") || ""))
    ? page("Tu es désinscrit·e", "Tu ne recevras plus d'alertes de prix par e-mail. Tu peux les réactiver à tout moment depuis tes favoris.")
    : page("Lien invalide", "Ce lien de désinscription n'est pas valide ou a déjà été utilisé.", 400);
}

// Désinscription « en un clic » demandée par les messageries (en-tête List-Unsubscribe-Post).
export async function POST(request: NextRequest) {
  return NextResponse.json({ ok: await unsubscribe(request.nextUrl.searchParams.get("t") || "") });
}
