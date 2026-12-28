import { NextRequest, NextResponse } from "next/server";
import { cityInfo, countryName, displayName, matchPlace } from "@/lib/places";

// Reconnaît une ville ou un pays écrit librement (accents, anglais, fautes de frappe, surnoms).
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q")?.trim() || "";
  const cityOnly = request.nextUrl.searchParams.get("cityOnly") === "1";
  // Ville et pays d'un code d'aéroport, pour préparer l'hôtel ou la voiture après un vol.
  const code = request.nextUrl.searchParams.get("code") || "";
  if (/^[A-Z]{3}$/.test(code)) {
    const c = await cityInfo(code).catch(() => undefined);
    if (!c) return NextResponse.json({ kind: "none" });
    return NextResponse.json({ kind: "city", code, name: displayName(c.code, c.name), countryCode: c.countryCode, pays: await countryName(c.countryCode) }, { headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" } });
  }
  if (q.length < 2 || q.length > 80) return NextResponse.json({ kind: "none" });
  try {
    const m = await matchPlace(q, { strictCity: cityOnly });
    const headers = { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" };
    if (!m) return NextResponse.json({ kind: "none" }, { headers });
    if (m.kind === "country") return NextResponse.json({ kind: "country", name: m.country.name, countryCode: m.country.code }, { headers });
    let c = m.city;
    // Faute de frappe avec plusieurs villes possibles : l'autocomplete (classé par popularité) départage.
    if (m.candidates && m.candidates.length > 1) {
      try {
        const res = await fetch(`https://autocomplete.travelpayouts.com/places2?${new URLSearchParams({ term: q, locale: "fr" })}&types[]=city`, { signal: AbortSignal.timeout(2500), headers: { Accept: "application/json" } });
        const list = res.ok ? ((await res.json()) as { code?: string; type?: string }[]) : [];
        const pick = list.find((p) => p.type === "city" && m.candidates!.some((x) => x.code === p.code));
        if (pick) c = m.candidates.find((x) => x.code === pick.code) || c;
      } catch { /* on garde le meilleur candidat local */ }
    }
    return NextResponse.json({ kind: "city", name: displayName(c.code, c.name), code: c.code, ...(m.near ? { near: m.near } : {}), countryCode: c.countryCode, latitude: c.lat, longitude: c.lon }, { headers });
  } catch {
    return NextResponse.json({ kind: "none" }, { status: 502 });
  }
}
