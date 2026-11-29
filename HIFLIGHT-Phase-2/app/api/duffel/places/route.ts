import { NextRequest, NextResponse } from "next/server";
import { isDuffelEngine } from "@/lib/flight-engine";
import { duffel, withinRateLimit } from "@/lib/duffel/server";
import { frenchCityName, matchFrenchPlaces, normalizePlace } from "@/lib/duffel/french-places";

export const dynamic = "force-dynamic";

type RawPlace = { id: string; type: "airport" | "city"; name: string; iata_code?: string | null; iata_country_code?: string | null; city_name?: string | null };

// Même format de réponse que /api/cities, pour réutiliser le champ de recherche du site.
export async function GET(request: NextRequest) {
  if (!isDuffelEngine) return new NextResponse(null, { status: 404 });
  const query = request.nextUrl.searchParams.get("q")?.trim() || "";
  if (query.length < 2 || query.length > 80) return NextResponse.json({ cities: [] });
  if (!(await withinRateLimit(request, "places"))) return NextResponse.json({ cities: [] }, { status: 429 });
  const local = matchFrenchPlaces(query);
  const localCities = local.map((place) => ({ id: `fr-${place.code}`, type: "city" as const, name: place.name, countryName: place.country, code: place.code }));
  try {
    // « Londres » est envoyé à Duffel sous la forme « London » pour obtenir aussi ses aéroports.
    const places = await duffel<RawPlace[]>(`/places/suggestions?query=${encodeURIComponent(local[0]?.english || query)}`);
    const countries = new Intl.DisplayNames(["fr"], { type: "region" });
    const known = new Set(localCities.map((place) => place.code));
    // Quand la saisie a été traduite, on écarte les rapprochements hors sujet de Duffel (« Geneva » → « General… »).
    const expected = local[0] ? normalizePlace(local[0].english) : "";
    // Les aéroports de la ville demandée (même ville, même pays) passent devant les homonymes.
    const rank = (place: RawPlace) => {
      if (place.type === "city") return 0;
      const sameCity = local[0] && normalizePlace(place.city_name || "") === expected;
      const sameCountry = local[0] && place.iata_country_code && countries.of(place.iata_country_code) === local[0].country;
      return sameCity && sameCountry ? 1 : 2;
    };
    const remote = places.filter((place) => place.iata_code && !known.has(place.iata_code) && normalizePlace(`${place.city_name || ""} ${place.name}`).includes(expected))
      .sort((a, b) => rank(a) - rank(b)).map((place) => {
      const cityName = place.city_name ? frenchCityName(place.city_name) : "";
      return {
        id: place.id, type: place.type,
        name: place.type === "city" ? frenchCityName(place.name) : cityName && !place.name.includes(place.city_name!) ? `${cityName} — ${place.name}` : place.name,
        countryName: place.iata_country_code ? countries.of(place.iata_country_code) || place.iata_country_code : "",
        code: place.iata_code!,
      };
    });
    return NextResponse.json({ cities: [...localCities, ...remote].slice(0, 10) });
  } catch {
    // Duffel indisponible : on garde les villes connues, sinon le champ utilise sa liste intégrée.
    if (localCities.length) return NextResponse.json({ cities: localCities });
    return NextResponse.json({ cities: [], unavailable: true }, { status: 502 });
  }
}
