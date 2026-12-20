import { NextRequest, NextResponse } from "next/server";
import { matchPlace } from "@/lib/places";

// Reconnaît une ville ou un pays écrit librement (accents, anglais, fautes de frappe, surnoms).
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q")?.trim() || "";
  const cityOnly = request.nextUrl.searchParams.get("cityOnly") === "1";
  if (q.length < 2 || q.length > 80) return NextResponse.json({ kind: "none" });
  try {
    const m = await matchPlace(q, { strictCity: cityOnly });
    const headers = { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" };
    if (!m) return NextResponse.json({ kind: "none" }, { headers });
    if (m.kind === "country") return NextResponse.json({ kind: "country", name: m.country.name, countryCode: m.country.code }, { headers });
    const c = m.city;
    return NextResponse.json({ kind: "city", name: c.name, code: c.code, countryCode: c.countryCode, latitude: c.lat, longitude: c.lon }, { headers });
  } catch {
    return NextResponse.json({ kind: "none" }, { status: 502 });
  }
}
