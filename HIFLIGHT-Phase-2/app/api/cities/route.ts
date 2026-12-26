import { NextRequest, NextResponse } from "next/server";
import { citiesOfCountry, countryName, displayName, getIndex, isMajorCity, matchPlace, norm, suggestCities, suggestCountries } from "@/lib/places";

type TravelpayoutsPlace = {
  id?: string;
  type?: string;
  code?: string;
  name?: string;
  country_code?: string;
  country_name?: string;
  state_code?: string | null;
  coordinates?: { lat?: number; lon?: number };
};

type TravelpayoutsAirport = {
  code?: string;
  name?: string;
  name_translations?: { fr?: string; en?: string };
  city_code?: string;
  country_code?: string;
  iata_type?: string;
  flightable?: boolean;
  coordinates?: { lat?: number; lon?: number };
};

type TravelpayoutsCity = {
  code?: string;
  name?: string;
  name_translations?: { fr?: string; en?: string };
};

function normalize(value = "") {
  return norm(value);
}

function relevance(place: TravelpayoutsPlace, query: string) {
  const needle = normalize(query);
  const name = normalize(place.name);
  const code = normalize(place.code);
  if (name === needle || code === needle) return 0;
  if (name.startsWith(needle)) return 1;
  if (name.split(/[\s'’-]+/).some((word) => word.startsWith(needle))) return 2;
  if (name.includes(needle)) return 3;
  return 99;
}

function distanceKm(latA: number, lonA: number, latB: number, lonB: number) {
  const radians = (degrees: number) => degrees * Math.PI / 180;
  const deltaLat = radians(latB - latA);
  const deltaLon = radians(lonB - lonA);
  const a = Math.sin(deltaLat / 2) ** 2 + Math.cos(radians(latA)) * Math.cos(radians(latB)) * Math.sin(deltaLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q")?.trim() || "";
  const mode = request.nextUrl.searchParams.get("mode");
  const includeAirports = mode === "car" || mode === "flight";
  if (query.length < 2 || query.length > 80) return NextResponse.json({ cities: [] });

  const params = new URLSearchParams({ term: query, locale: "fr" });
  params.append("types[]", "city");
  if (includeAirports) params.append("types[]", "airport");

  try {
    const locationDataPromise: Promise<{ airports: TravelpayoutsAirport[]; cityNames: Map<string, string> }> = mode === "flight"
      ? Promise.all([
        fetch("https://api.travelpayouts.com/data/fr/airports.json", {
          next: { revalidate: 604800 }, signal: AbortSignal.timeout(8000), headers: { Accept: "application/json" },
        }).then((airportResponse) => airportResponse.ok ? airportResponse.json() as Promise<TravelpayoutsAirport[]> : []).catch(() => []),
        fetch("https://api.travelpayouts.com/data/fr/cities.json", {
          next: { revalidate: 604800 }, signal: AbortSignal.timeout(8000), headers: { Accept: "application/json" },
        }).then((cityResponse) => cityResponse.ok ? cityResponse.json() as Promise<TravelpayoutsCity[]> : []).catch(() => []),
      ]).then(([airports, cities]) => ({
        airports,
        cityNames: new Map(cities.filter((city) => city.code && city.name).map((city) => [city.code!, city.name_translations?.fr || city.name || city.name_translations?.en || city.code!])),
      }))
      : Promise.resolve({ airports: [], cityNames: new Map<string, string>() });
    // L'autocomplete peut être en panne ou ignorer une orthographe : notre liste locale (fr, anglais, surnoms, fautes) prend le relais.
    let remoteOk = true;
    const [places, local, strong] = await Promise.all([
      fetch(`https://autocomplete.travelpayouts.com/places2?${params}`, { next: { revalidate: 86400 }, signal: AbortSignal.timeout(6000), headers: { Accept: "application/json" } })
        .then((response) => { remoteOk = response.ok; return response.ok ? (response.json() as Promise<TravelpayoutsPlace[]>) : []; })
        .catch(() => { remoteOk = false; return [] as TravelpayoutsPlace[]; }),
      suggestCities(query, 6).catch(() => []),
      matchPlace(query, { strictCity: true, exact: true }).catch(() => null),
    ]);
    const relevantPlaces = places
      .filter((place) => relevance(place, query) < 99)
      .sort((left, right) => relevance(left, query) - relevance(right, query));
    const have = new Set(relevantPlaces.filter((p) => p.type === "city").map((p) => p.code));
    const extras: TravelpayoutsPlace[] = [];
    for (const city of local) {
      if (have.has(city.code)) continue;
      extras.push({ id: `local-${city.code}`, type: "city", code: city.code, name: city.name, country_code: city.countryCode, country_name: await countryName(city.countryCode), coordinates: { lat: city.lat, lon: city.lon } });
    }
    // Un nom connu sous une autre écriture (Médine/Medina, Londres/London) passe avant des résultats approximatifs.
    if (extras.length) relevantPlaces.splice(relevantPlaces.length ? Math.min(1, relevantPlaces.length) : 0, 0, ...extras.slice(0, relevantPlaces.length ? 3 : 6));
    // En tête : la ville reconnue avec certitude (Montpelier → Montpellier), puis les grandes villes du site qui commencent pareil (« or » → Oran).
    const toPlace = async (c: { code: string; name: string; countryCode: string; lat?: number; lon?: number }): Promise<TravelpayoutsPlace> =>
      ({ id: `local-${c.code}`, type: "city", code: c.code, name: c.name, country_code: c.countryCode, country_name: await countryName(c.countryCode), coordinates: { lat: c.lat, lon: c.lon } });
    const firsts = [
      ...(strong?.kind === "city" ? [strong.city] : []),
      ...(norm(query).length <= 3 ? local.filter((c) => isMajorCity(c.code)) : []),
    ];
    for (const c of firsts.reverse()) {
      const at = relevantPlaces.findIndex((p) => p.type === "city" && p.code === c.code);
      const item = at >= 0 ? relevantPlaces.splice(at, 1)[0] : await toPlace(c);
      relevantPlaces.unshift(item);
    }
    // Pays tapé en entier ou presque (« Thaïlande ») : le pays, puis ses villes. `country=1` : le champ accepte un pays entier.
    const wantsCountry = request.nextUrl.searchParams.get("country") === "1";
    const countries = mode === "flight" ? await suggestCountries(query).catch(() => []) : [];
    // Un pays sans aéroport (Andorre, Monaco…) n'est pas cherchable en entier : on propose directement l'aéroport utilisé.
    const { served } = await getIndex();
    const countryRows = wantsCountry ? countries.filter(({ country }) => country.code.includes(",") || served.has(country.code)).map(({ country }) => ({ id: `country-${country.code}`, type: "country", name: country.name, countryName: country.code.includes(",") ? "Tous les pays de la région" : "Toutes les villes du pays", countryCode: country.code, stateCode: "", code: "" })) : [];
    if (countries[0]?.strong) {
      const code = countries[0].country.code;
      const popularFirst = places.filter((p) => p.type === "city" && p.country_code === code && p.code).map((p) => p.code!);
      const inside = await citiesOfCountry(code, popularFirst);
      // Une ville qui commence pareil reste proposée (« Luxembourg », « Mexico », « Alger » pour « alge »).
      const sameName = relevantPlaces.filter((p) => p.type === "city" && p.code && p.country_name && relevance(p, query) <= 1);
      const exactCountry = countries[0].country.keys.some((k) => k === norm(query));
      const fromPlace = (p: TravelpayoutsPlace) => ({ code: p.code!, name: p.name || p.code!, countryCode: p.country_code || "", countryName: p.country_name!, lat: p.coordinates?.lat, lon: p.coordinates?.lon });
      const rows = [
        ...inside.map((c) => ({ code: c.code, name: c.name, countryCode: c.countryCode, countryName: c.countryCode === code ? countries[0].country.name : code.includes(",") ? "" : `Aéroport le plus proche : ${countries[0].country.name}`, lat: c.lat, lon: c.lon })),
        // Ville étrangère du même nom (« Grenade » en Espagne), ou qui commence pareil tant que le pays n'est pas tapé en entier.
        ...sameName.filter((p) => !exactCountry || relevance(p, query) === 0).slice(0, exactCountry ? 1 : 2).map(fromPlace),
      ].filter((c, i, all) => all.findIndex((x) => x.code === c.code) === i).slice(0, 7);
      for (const r of rows) if (!r.countryName) r.countryName = await countryName(r.countryCode);
      if (rows.length || countryRows.length) return NextResponse.json({
        cities: [...countryRows, ...rows.map((c) => ({ id: `local-${c.code}`, type: "city", name: displayName(c.code, c.name), countryName: c.countryName, countryCode: c.countryCode, stateCode: "", code: c.code, latitude: c.lat, longitude: c.lon }))],
      }, { headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" } });
    }
    if (!relevantPlaces.length && !remoteOk && !local.length) throw new Error("Aucun service de villes disponible");

    if (mode === "flight") {
      const primaryCity = relevantPlaces.find((place) => place.type === "city" && place.name && place.country_name && place.code);
      if (primaryCity) {
        const latitude = primaryCity.coordinates?.lat;
        const longitude = primaryCity.coordinates?.lon;
        let nearbyAirports: Array<Record<string, unknown>> = [];

        if (typeof latitude === "number" && typeof longitude === "number") {
          const { airports, cityNames } = await locationDataPromise;
          if (airports.length) {
            nearbyAirports = airports
              .filter((airport) => airport.iata_type === "airport" && airport.flightable && airport.code && typeof airport.coordinates?.lat === "number" && typeof airport.coordinates?.lon === "number")
              .map((airport) => ({
                airport,
                distance: distanceKm(latitude, longitude, airport.coordinates!.lat!, airport.coordinates!.lon!),
              }))
              .filter(({ distance }) => distance <= 120)
              .sort((left, right) => left.distance - right.distance)
              .slice(0, 6)
              .map(({ airport, distance }) => {
                const cityName = cityNames.get(airport.city_code || "");
                const airportName = airport.name_translations?.fr || airport.name || airport.name_translations?.en || airport.code;
                const displayName = cityName && !normalize(airportName).includes(normalize(cityName)) ? `${cityName} — ${airportName}` : airportName;
                return {
                  id: `airport-${airport.code}`,
                  type: "airport",
                  name: displayName,
                  countryName: airport.country_code === primaryCity.country_code ? primaryCity.country_name : airport.country_code,
                  countryCode: airport.country_code || "",
                  stateCode: "",
                  code: airport.code,
                  latitude: airport.coordinates?.lat,
                  longitude: airport.coordinates?.lon,
                  distanceKm: Math.round(distance),
                  referenceCity: primaryCity.name,
                };
              });
          }
        }

        return NextResponse.json({
          cities: [{
            id: primaryCity.id || `${primaryCity.name}-${primaryCity.country_code}`,
            type: "city",
            name: displayName(primaryCity.code || "", primaryCity.name || ""),
            countryName: primaryCity.country_name,
            countryCode: primaryCity.country_code || "",
            stateCode: primaryCity.state_code || "",
            code: primaryCity.code,
            latitude,
            longitude,
          }, ...countryRows, ...nearbyAirports],
        }, { headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" } });
      }
    }

    const seen = new Set<string>();
    const cities = relevantPlaces
      .filter((place) => (place.type === "city" || (includeAirports && place.type === "airport")) && place.name && place.country_name)
      .filter((place) => {
        const key = `${place.name}-${place.country_code}-${place.state_code || ""}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .slice(0, 10)
      .map((place) => ({
        id: place.id || `${place.name}-${place.country_code}`,
        type: place.type || "city",
        name: place.type === "city" ? displayName(place.code || "", place.name!) : place.name!,
        countryName: place.country_name!,
        countryCode: place.country_code || "",
        stateCode: place.state_code || "",
        code: place.code || "",
        latitude: place.coordinates?.lat,
        longitude: place.coordinates?.lon,
      }));

    return NextResponse.json({ cities: [...countryRows, ...cities] }, { headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" } });
  } catch {
    return NextResponse.json({ cities: [], unavailable: true }, { status: 502 });
  }
}
