import { NextRequest, NextResponse } from "next/server";
import { isDuffelEngine } from "@/lib/flight-engine";
import { duffel, DuffelError, normalizeOffer, RawOffer, withinRateLimit } from "@/lib/duffel/server";
import { parseFlightQuery } from "@/lib/duffel/query";

export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };

export async function GET(request: NextRequest) {
  if (!isDuffelEngine) return new NextResponse(null, { status: 404 });
  const query = parseFlightQuery(request.nextUrl.searchParams);
  if (!query) return NextResponse.json({ message: "Vérifiez les villes, les dates et les voyageurs." }, { status: 400, headers: noStore });
  if (!(await withinRateLimit(request, "search"))) return NextResponse.json({ message: "Trop de recherches à la suite. Patientez une minute." }, { status: 429, headers: noStore });

  // Les âges enfant (8 ans) et bébé (1 an) sont des valeurs de recherche ; la réservation demandera les dates de naissance.
  const passengers = [
    ...Array.from({ length: query.adults }, () => ({ type: "adult" })),
    ...Array.from({ length: query.children }, () => ({ age: 8 })),
    ...Array.from({ length: query.infants }, () => ({ age: 1 })),
  ];
  try {
    const result = await duffel<{ offers?: RawOffer[] }>("/air/offer_requests?return_offers=true&supplier_timeout=15000", {
      method: "POST",
      body: { data: {
        slices: query.legs.map((leg) => ({ origin: leg.from, destination: leg.to, departure_date: leg.date })),
        passengers, cabin_class: query.cabin, max_connections: query.direct ? 0 : 1,
      } },
    });
    const all = (result.offers || []).map(normalizeOffer).sort((a, b) => a.amount - b.amount);
    // On garde les moins chères et les plus rapides pour que le tri reste juste après la coupe.
    const total = (offer: (typeof all)[number]) => offer.slices.reduce((sum, slice) => sum + slice.durationMinutes, 0);
    const kept = new Map([...all.slice(0, 60), ...[...all].sort((a, b) => total(a) - total(b)).slice(0, 20)].map((offer) => [offer.id, offer]));
    return NextResponse.json({ offers: [...kept.values()], total: all.length }, { headers: noStore });
  } catch (error) {
    const known = error instanceof DuffelError;
    if (!known) console.log(`Recherche Duffel : ${String(error)}`);
    return NextResponse.json({ message: known ? error.message : "Les tarifs sont momentanément indisponibles." }, { status: known ? error.status : 502, headers: noStore });
  }
}
