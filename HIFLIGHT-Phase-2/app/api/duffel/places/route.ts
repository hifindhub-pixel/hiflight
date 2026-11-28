import { NextRequest, NextResponse } from "next/server";
import { isDuffelEngine } from "@/lib/flight-engine";
import { duffel, withinRateLimit } from "@/lib/duffel/server";

export const dynamic = "force-dynamic";

type RawPlace = { id: string; type: "airport" | "city"; name: string; iata_code?: string | null; iata_country_code?: string | null; city_name?: string | null };

// Même format de réponse que /api/cities, pour réutiliser le champ de recherche du site.
export async function GET(request: NextRequest) {
  if (!isDuffelEngine) return new NextResponse(null, { status: 404 });
  const query = request.nextUrl.searchParams.get("q")?.trim() || "";
  if (query.length < 2 || query.length > 80) return NextResponse.json({ cities: [] });
  if (!(await withinRateLimit(request, "places"))) return NextResponse.json({ cities: [] }, { status: 429 });
  try {
    const places = await duffel<RawPlace[]>(`/places/suggestions?query=${encodeURIComponent(query)}`);
    const countries = new Intl.DisplayNames(["fr"], { type: "region" });
    const cities = places.filter((place) => place.iata_code).sort((a, b) => Number(b.type === "city") - Number(a.type === "city")).slice(0, 10).map((place) => ({
      id: place.id, type: place.type,
      name: place.type === "airport" && place.city_name && !place.name.includes(place.city_name) ? `${place.city_name} — ${place.name}` : place.name,
      countryName: place.iata_country_code ? countries.of(place.iata_country_code) || place.iata_country_code : "",
      code: place.iata_code!,
    }));
    return NextResponse.json({ cities });
  } catch {
    // Le champ bascule alors sur sa liste intégrée de grandes villes.
    return NextResponse.json({ cities: [], unavailable: true }, { status: 502 });
  }
}
