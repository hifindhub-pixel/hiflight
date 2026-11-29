// Règles de la réservation, partagées entre le formulaire et le serveur.
import type { FlightOffer } from "./types";

export type PassengerKind = "adult" | "child" | "infant";
export type OfferPassenger = { id: string; kind: PassengerKind };
export type BookableOffer = {
  offer: FlightOffer; passengers: OfferPassenger[];
  documentRequired: boolean; documentSupported: boolean; conditionsUrl: string | null;
};
export type TravelerInput = {
  id: string; title: string; gender: string; givenName: string; familyName: string; bornOn: string;
  passportNumber: string; passportCountry: string; passportExpiry: string;
};
export type ContactInput = { email: string; phone: string };
export type OrderInput = { offerId: string; expectedAmount: number; accepted: boolean; contact: ContactInput; travelers: TravelerInput[] };
export type OrderResult = { orderId: string; reference: string; amount: number; currency: string; travelers: string[] };

export const kindLabels: Record<PassengerKind, string> = { adult: "Adulte", child: "Enfant (2 à 11 ans)", infant: "Bébé (moins de 2 ans)" };

const isDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().startsWith(value);

export function ageOn(bornOn: string, date: string) {
  const years = Number(date.slice(0, 4)) - Number(bornOn.slice(0, 4));
  return date.slice(5, 10) < bornOn.slice(5, 10) ? years - 1 : years;
}

/** « 06 12 34 56 78 » devient « +33612345678 » ; les autres numéros doivent commencer par +. */
export function normalizePhone(value: string) {
  const compact = value.replace(/[\s.()-]/g, "");
  if (/^0[1-9]\d{8}$/.test(compact)) return `+33${compact.slice(1)}`;
  return compact.startsWith("00") ? `+${compact.slice(2)}` : compact;
}

export function contactError(contact: ContactInput) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(contact.email.trim()) || contact.email.length > 120) return "Indiquez une adresse e-mail valide.";
  if (!/^\+[1-9]\d{7,14}$/.test(normalizePhone(contact.phone))) return "Indiquez un téléphone avec l’indicatif du pays, par exemple +33 6 12 34 56 78.";
  return "";
}

/** Premier problème trouvé pour un voyageur, ou chaîne vide. Les âges sont comptés au dernier vol. */
export function travelerError(traveler: TravelerInput, kind: PassengerKind, travel: { first: string; last: string }, documentRequired: boolean) {
  if (!["mr", "ms", "mrs"].includes(traveler.title)) return "Choisissez la civilité.";
  if (!["m", "f"].includes(traveler.gender)) return "Choisissez le sexe indiqué sur la pièce d’identité.";
  const name = /^[A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ' -]{0,59}$/;
  if (!name.test(traveler.givenName.trim()) || !name.test(traveler.familyName.trim())) return "Le prénom et le nom ne doivent contenir que des lettres, espaces, tirets ou apostrophes.";
  if (!isDate(traveler.bornOn) || traveler.bornOn > new Date().toISOString().slice(0, 10) || traveler.bornOn < "1900-01-01") return "Indiquez une date de naissance valide.";
  const age = ageOn(traveler.bornOn, travel.last);
  if (kind === "adult" && ageOn(traveler.bornOn, travel.first) < 12) return "Un voyageur adulte doit avoir au moins 12 ans.";
  if (kind === "child" && (ageOn(traveler.bornOn, travel.first) < 2 || age > 11)) return "Un enfant doit avoir entre 2 et 11 ans pendant tout le voyage.";
  if (kind === "infant" && age > 1) return "Un bébé doit avoir moins de 2 ans pendant tout le voyage.";
  if (documentRequired) {
    if (!/^[A-Za-z0-9]{5,20}$/.test(traveler.passportNumber.trim())) return "Indiquez le numéro de passeport.";
    if (!/^[A-Za-z]{2}$/.test(traveler.passportCountry.trim())) return "Indiquez le pays du passeport en deux lettres, par exemple FR.";
    if (!isDate(traveler.passportExpiry) || traveler.passportExpiry < travel.last) return "Le passeport doit être valable jusqu’à la fin du voyage.";
  }
  return "";
}

export function travelDates(offer: FlightOffer) {
  const segments = offer.slices.flatMap((slice) => slice.segments);
  return { first: segments[0]?.departingAt.slice(0, 10) || "", last: segments[segments.length - 1]?.arrivingAt.slice(0, 10) || "" };
}
