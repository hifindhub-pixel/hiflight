import { NextRequest, NextResponse } from "next/server";
import { allowed, searchFlights } from "@/lib/flight-agent";

export async function GET(request: NextRequest) {
  if (!allowed(request.headers.get("cf-connecting-ip") || "local", 20)) return NextResponse.json({ error: "Trop de recherches, réessayez dans une minute." }, { status: 429 });
  const q = request.nextUrl.searchParams;
  try {
    const result = await searchFlights({
      origin: q.get("origin") || "",
      destinations: (q.get("destination") || "").split(",").map((d) => d.trim()).filter(Boolean),
      country: q.get("country") || undefined,
      month: q.get("month") || undefined,
      date: q.get("date") || undefined,
      direct: q.get("direct") === "true",
      one_way: q.get("oneWay") === "true",
      max_stops: q.get("stops") === "0" || q.get("stops") === "1" ? Number(q.get("stops")) : undefined,
      max_price: Math.min(Math.max(Number(q.get("maxPrice")) || 0, 0), 10000) || undefined,
      min_nights: Math.min(Number(q.get("minNights")) || 0, 90) || undefined,
      max_nights: Math.min(Number(q.get("maxNights")) || 0, 90) || undefined,
      max_hours: Math.min(Number(q.get("maxHours")) || 0, 48) || undefined,
      weekend: q.get("weekend") === "true",
      passengers: q.get("pax") || undefined,
      sort: q.get("sort") === "duration" ? "duration" : "price",
    }, q.get("source") === "app" ? "app" : "site");
    // Les tarifs changent peu : on laisse le navigateur garder une réponse réussie une minute.
    return NextResponse.json(result, "offres" in result ? { headers: { "Cache-Control": "private, max-age=60" } } : undefined);
  } catch {
    return NextResponse.json({ error: "Tarifs momentanément indisponibles." }, { status: 502 });
  }
}
