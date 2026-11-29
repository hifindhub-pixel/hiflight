// Offre revérifiée auprès de Duffel, avec ce qu'il faut pour la réserver (serveur uniquement).
import { duffel, normalizeOffer, RawOffer } from "./server";
import type { BookableOffer } from "./booking";

type BookableRawOffer = RawOffer & {
  passengers?: Array<{ id: string; type?: string | null; age?: number | null }>;
  passenger_identity_documents_required?: boolean;
  supported_passenger_identity_document_types?: string[];
  owner: RawOffer["owner"] & { conditions_of_carriage_url?: string | null };
};

export async function fetchBookableOffer(id: string): Promise<BookableOffer> {
  const raw = await duffel<BookableRawOffer>(`/air/offers/${id}`);
  const url = raw.owner.conditions_of_carriage_url || null;
  const documentRequired = raw.passenger_identity_documents_required === true;
  return {
    offer: normalizeOffer(raw),
    // La recherche envoie l'âge 1 pour un bébé et 8 pour un enfant : c'est ainsi qu'on les reconnaît.
    passengers: (raw.passengers || []).map((passenger) => ({
      id: passenger.id,
      kind: typeof passenger.age === "number" ? (passenger.age < 2 ? "infant" : passenger.age < 12 ? "child" : "adult")
        : passenger.type === "infant_without_seat" ? "infant" : passenger.type === "child" ? "child" : "adult",
    })),
    documentRequired,
    documentSupported: !documentRequired || (raw.supported_passenger_identity_document_types || []).includes("passport"),
    conditionsUrl: url && url.startsWith("https://") ? url : null,
  };
}

export const isOfferId = (value: string) => /^off_[A-Za-z0-9]{10,40}$/.test(value);
