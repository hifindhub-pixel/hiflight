import { NextRequest, NextResponse } from "next/server";
import { isDuffelEngine } from "@/lib/flight-engine";
import { DuffelError, withinRateLimit } from "@/lib/duffel/server";
import { fetchBookableOffer, isOfferId } from "@/lib/duffel/offer";

export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };

// Revérifie le prix et la disponibilité d'une offre auprès de la compagnie.
export async function GET(request: NextRequest) {
  if (!isDuffelEngine) return new NextResponse(null, { status: 404 });
  const id = request.nextUrl.searchParams.get("id") || "";
  if (!isOfferId(id)) return NextResponse.json({ message: "Offre inconnue." }, { status: 400, headers: noStore });
  if (!(await withinRateLimit(request, "places"))) return NextResponse.json({ message: "Trop de demandes. Patientez une minute." }, { status: 429, headers: noStore });
  try {
    return NextResponse.json(await fetchBookableOffer(id), { headers: noStore });
  } catch (error) {
    const known = error instanceof DuffelError;
    return NextResponse.json({ message: known ? error.message : "Vérification impossible pour le moment." }, { status: known ? error.status : 502, headers: noStore });
  }
}
