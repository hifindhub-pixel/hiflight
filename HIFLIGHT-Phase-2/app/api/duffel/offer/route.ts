import { NextRequest, NextResponse } from "next/server";
import { isDuffelEngine } from "@/lib/flight-engine";
import { duffel, DuffelError, normalizeOffer, RawOffer, withinRateLimit } from "@/lib/duffel/server";

export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };

// Revérifie le prix et la disponibilité d'une offre auprès de la compagnie.
export async function GET(request: NextRequest) {
  if (!isDuffelEngine) return new NextResponse(null, { status: 404 });
  const id = request.nextUrl.searchParams.get("id") || "";
  if (!/^off_[A-Za-z0-9]{10,40}$/.test(id)) return NextResponse.json({ message: "Offre inconnue." }, { status: 400, headers: noStore });
  if (!(await withinRateLimit(request, "places"))) return NextResponse.json({ message: "Trop de demandes. Patientez une minute." }, { status: 429, headers: noStore });
  try {
    return NextResponse.json({ offer: normalizeOffer(await duffel<RawOffer>(`/air/offers/${id}`)) }, { headers: noStore });
  } catch (error) {
    const known = error instanceof DuffelError;
    return NextResponse.json({ message: known ? error.message : "Vérification impossible pour le moment." }, { status: known ? error.status : 502, headers: noStore });
  }
}
