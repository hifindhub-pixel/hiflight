import { NextRequest, NextResponse } from "next/server";
import { isDuffelEngine } from "@/lib/flight-engine";
import { duffel, DuffelError, withinRateLimit } from "@/lib/duffel/server";
import { fetchBookableOffer, isOfferId } from "@/lib/duffel/offer";
import { contactError, normalizePhone, OrderInput, OrderResult, travelDates, travelerError, TravelerInput } from "@/lib/duffel/booking";

export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };
const refuse = (status: number, message: string, extra: Record<string, unknown> = {}) => NextResponse.json({ message, ...extra }, { status, headers: noStore });
const UNKNOWN = "Nous n’avons pas reçu la réponse de Duffel : la commande d’essai a peut-être été créée. Vérifiez la liste des commandes dans le tableau de bord Duffel avant de recommencer.";

const FIELDS: Array<keyof TravelerInput> = ["id", "title", "gender", "givenName", "familyName", "bornOn", "passportNumber", "passportCountry", "passportExpiry"];

function readInput(body: unknown): OrderInput | null {
  const input = body as Partial<OrderInput> | null;
  if (!input || typeof input.offerId !== "string" || !isOfferId(input.offerId) || typeof input.expectedAmount !== "number") return null;
  if (!input.contact || typeof input.contact.email !== "string" || typeof input.contact.phone !== "string") return null;
  if (!Array.isArray(input.travelers) || input.travelers.length < 1 || input.travelers.length > 9) return null;
  if (!input.travelers.every((traveler) => traveler && FIELDS.every((field) => typeof traveler[field] === "string"))) return null;
  return input as OrderInput;
}

// Crée une commande d'ESSAI : le jeton réel est refusé par lib/duffel/server.ts.
// Aucune donnée de voyageur n'est enregistrée par HiFlight ni écrite dans les journaux.
export async function POST(request: NextRequest) {
  if (!isDuffelEngine) return new NextResponse(null, { status: 404 });
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origin || !host || new URL(origin).host !== host) return refuse(403, "Demande refusée.");
  if (!request.headers.get("content-type")?.startsWith("application/json")) return refuse(415, "Demande refusée.");
  const input = readInput(await request.json().catch(() => null));
  if (!input) return refuse(400, "Le formulaire est incomplet.");
  if (input.accepted !== true) return refuse(400, "Vous devez accepter les conditions avant de confirmer.");
  if (!(await withinRateLimit(request, "order"))) return refuse(429, "Trop de commandes d’essai à la suite. Patientez une minute.");

  let ordering = false;
  try {
    const bookable = await fetchBookableOffer(input.offerId);
    const { offer, passengers } = bookable;
    if (!bookable.documentSupported) return refuse(400, "Cette offre demande une pièce d’identité que le site ne gère pas encore. Choisissez-en une autre.");
    if (offer.amount !== input.expectedAmount) return refuse(409, "Le prix a changé. Vérifiez le nouveau total avant de confirmer.", { priceChanged: true });

    const dates = travelDates(offer);
    const byId = new Map(input.travelers.map((traveler) => [traveler.id, traveler]));
    if (byId.size !== passengers.length || !passengers.every((passenger) => byId.has(passenger.id))) return refuse(400, "La liste des voyageurs ne correspond pas à l’offre.");
    const problem = contactError(input.contact) || passengers.map((passenger) => travelerError(byId.get(passenger.id)!, passenger.kind, dates, bookable.documentRequired)).find(Boolean);
    if (problem) return refuse(400, problem);

    // Chaque bébé voyage sur les genoux d'un adulte différent.
    const adults = passengers.filter((passenger) => passenger.kind === "adult");
    const infantOf = new Map(passengers.filter((passenger) => passenger.kind === "infant").map((infant, index) => [adults[index]?.id, infant.id]));

    ordering = true;
    const order = await duffel<{ id: string; booking_reference: string; total_amount: string; total_currency: string; live_mode?: boolean }>("/air/orders", {
      method: "POST", timeoutMs: 90000,
      body: { data: {
        type: "instant",
        selected_offers: [offer.id],
        payments: [{ type: "balance", currency: offer.currency, amount: offer.amount.toFixed(2) }],
        passengers: passengers.map((passenger) => {
          const traveler = byId.get(passenger.id)!;
          return {
            id: passenger.id, title: traveler.title, gender: traveler.gender,
            given_name: traveler.givenName.trim(), family_name: traveler.familyName.trim(), born_on: traveler.bornOn,
            email: input.contact.email.trim(), phone_number: normalizePhone(input.contact.phone),
            ...(infantOf.has(passenger.id) ? { infant_passenger_id: infantOf.get(passenger.id) } : {}),
            ...(bookable.documentRequired ? { identity_documents: [{
              type: "passport", unique_identifier: traveler.passportNumber.trim().toUpperCase(),
              issuing_country_code: traveler.passportCountry.trim().toUpperCase(), expires_on: traveler.passportExpiry,
            }] } : {}),
          };
        }),
      } },
    });

    const result: OrderResult = {
      orderId: order.id, reference: order.booking_reference, amount: Number(order.total_amount), currency: order.total_currency,
      travelers: passengers.map((passenger) => `${byId.get(passenger.id)!.givenName.trim()} ${byId.get(passenger.id)!.familyName.trim()}`),
    };
    return NextResponse.json({ order: result }, { headers: noStore });
  } catch (error) {
    if (!(error instanceof DuffelError)) return refuse(502, ordering ? UNKNOWN : "Réservation impossible pour le moment.", { unknown: ordering });
    if (ordering && (error.code === "no_response" || error.status === 502)) return refuse(502, UNKNOWN, { unknown: true });
    if (ordering && error.status === 400) return refuse(400, `Duffel a refusé la commande${error.detail ? ` : « ${error.detail} »` : "."}`);
    return refuse(error.status, error.message);
  }
}
