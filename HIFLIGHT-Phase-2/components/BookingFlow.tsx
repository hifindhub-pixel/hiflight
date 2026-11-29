"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useEffect, useRef, useState } from "react";
import styles from "./BookingFlow.module.css";
import { BookableOffer, contactError, ContactInput, kindLabels, normalizePhone, OfferPassenger, OrderResult, travelDates, travelerError, TravelerInput } from "@/lib/duffel/booking";
import type { FlightOffer } from "@/lib/duffel/types";

type Step = "travelers" | "review" | "done";

const money = (amount: number, currency: string) => new Intl.NumberFormat("fr-FR", { style: "currency", currency }).format(amount);
const day = (value: string) => new Intl.DateTimeFormat("fr-FR", { weekday: "short", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${value.slice(0, 10)}T12:00:00Z`));
const emptyTraveler = (id: string): TravelerInput => ({ id, title: "", gender: "", givenName: "", familyName: "", bornOn: "", passportNumber: "", passportCountry: "", passportExpiry: "" });

// Voyageurs inventés pour tester sans saisir de vraies données.
function sampleTraveler(passenger: OfferPassenger, index: number, firstFlight: string): TravelerInput {
  const names = ["Camille", "Louis", "Emma", "Hugo", "Chloé", "Adam", "Jade", "Noah", "Lina"];
  const female = index % 2 === 0;
  const year = Number(firstFlight.slice(0, 4));
  const bornOn = passenger.kind === "adult" ? "1990-05-14" : passenger.kind === "child" ? `${year - 8}-01-15` : `${year - 1}-06-15`;
  return { id: passenger.id, title: female ? "ms" : "mr", gender: female ? "f" : "m", givenName: names[index % names.length], familyName: "Testeur", bornOn, passportNumber: `TEST0000${index + 1}`, passportCountry: "FR", passportExpiry: `${year + 5}-12-31` };
}

function Summary({ offer }: { offer: FlightOffer }) {
  return <aside className={styles.summary}>
    <h2>Votre vol</h2>
    <p className={styles.airline}>{offer.airline}</p>
    {offer.slices.map((slice, index) => <section key={index}>
      <h3>{slice.fromCity} → {slice.toCity}</h3>
      {slice.segments.map((segment, position) => <p key={position}>
        <strong>{segment.departingAt.slice(11, 16)} {segment.from} → {segment.arrivingAt.slice(11, 16)} {segment.to}</strong>
        <span>{day(segment.departingAt)} · vol {segment.flightNumber}{segment.operatingCarrier !== segment.carrier ? ` · opéré par ${segment.operatingCarrier}` : ""}</span>
      </p>)}
    </section>)}
    <ul>
      <li>{offer.checkedBags ? `${offer.checkedBags} bagage(s) en soute inclus par adulte` : "Sans bagage en soute"}</li>
      <li>Remboursement avant départ : {offer.refund ? (offer.refund.allowed ? `possible${offer.refund.penalty ? `, frais ${offer.refund.penalty}` : ""}` : "non") : "non précisé"}</li>
      <li>Modification avant départ : {offer.change ? (offer.change.allowed ? `possible${offer.change.penalty ? `, frais ${offer.change.penalty}` : ""}` : "non") : "non précisée"}</li>
    </ul>
    <p className={styles.total}><span>Total à payer</span><strong>{money(offer.amount, offer.currency)}</strong></p>
  </aside>;
}

export default function BookingFlow() {
  const offerId = useSearchParams().get("offer") || "";
  const router = useRouter();
  const [data, setData] = useState<BookableOffer | null>(null);
  const [loadError, setLoadError] = useState("");
  const [step, setStep] = useState<Step>("travelers");
  const [travelers, setTravelers] = useState<TravelerInput[]>([]);
  const [contact, setContact] = useState<ContactInput>({ email: "", phone: "" });
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [order, setOrder] = useState<OrderResult | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const sending = useRef(false);

  async function loadOffer(signal?: AbortSignal) {
    const response = await fetch(`/api/duffel/offer/?id=${encodeURIComponent(offerId)}`, { signal });
    const payload = (await response.json().catch(() => null)) as (BookableOffer & { message?: string }) | null;
    if (!response.ok || !payload?.offer) throw new Error(payload?.message || "Impossible de charger cette offre.");
    setData(payload);
    return payload;
  }

  useEffect(() => {
    const controller = new AbortController();
    loadOffer(controller.signal)
      .then((payload) => setTravelers(payload.passengers.map((passenger) => emptyTraveler(passenger.id))))
      .catch((reason) => { if (!controller.signal.aborted) setLoadError(reason instanceof Error ? reason.message : "Impossible de charger cette offre."); });
    return () => controller.abort();
    // L'offre ne change que si l'adresse change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [offerId]);

  useEffect(() => { if (step !== "travelers") top.current?.scrollIntoView({ block: "start" }); }, [step]);

  function update(index: number, field: keyof TravelerInput, value: string) {
    setTravelers((current) => current.map((traveler, position) => position === index ? { ...traveler, [field]: value } : traveler));
  }

  function toReview(event: FormEvent) {
    event.preventDefault();
    if (!data) return;
    const dates = travelDates(data.offer);
    for (let index = 0; index < data.passengers.length; index += 1) {
      const problem = travelerError(travelers[index], data.passengers[index].kind, dates, data.documentRequired);
      if (problem) return setError(`Voyageur ${index + 1} : ${problem}`);
    }
    const problem = contactError(contact);
    if (problem) return setError(problem);
    setError(""); setAccepted(false); setStep("review");
  }

  async function confirm() {
    if (!data || !accepted || sending.current) return;
    sending.current = true; setBusy(true); setError("");
    try {
      const response = await fetch("/api/duffel/order/", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ offerId: data.offer.id, expectedAmount: data.offer.amount, accepted, contact, travelers }),
      });
      const payload = (await response.json().catch(() => null)) as { order?: OrderResult; message?: string; priceChanged?: boolean; unknown?: boolean } | null;
      if (response.ok && payload?.order) { setOrder(payload.order); setStep("done"); return; }
      if (payload?.priceChanged) { await loadOffer(); setAccepted(false); }
      if (!payload || payload.unknown) setBlocked(true);
      setError(payload?.message || "La réponse n’est pas arrivée. Vérifiez les commandes dans le tableau de bord Duffel avant de recommencer.");
    } catch {
      setBlocked(true);
      setError("La connexion a été coupée. Vérifiez les commandes dans le tableau de bord Duffel avant de recommencer.");
    } finally { sending.current = false; setBusy(false); }
  }

  const stepIndex = step === "travelers" ? 0 : step === "review" ? 1 : 2;

  return <main className={styles.page}>
    <section className={styles.top} ref={top}>
      <div>
        <p className={styles.testBanner}>Site de test : aucun billet réel n’est émis et aucun argent n’est prélevé. N’entrez pas de vraies données personnelles.</p>
        <h1>{step === "done" ? "Commande d’essai confirmée" : "Réserver ce vol"}</h1>
        <ol className={styles.steps}>{["Voyageurs", "Vérification", "Confirmation"].map((label, index) => <li key={label} aria-current={index === stepIndex ? "step" : undefined} className={index <= stepIndex ? styles.active : ""}>{index + 1}. {label}</li>)}</ol>
      </div>
    </section>
    {!data ? <section className={styles.state} aria-live="polite">
      <p>{loadError || "Vérification du prix et de la disponibilité…"}</p>
      {loadError && <button type="button" onClick={() => router.back()}>Revenir aux résultats</button>}
    </section> : <section className={styles.layout}>
      <div className={styles.main}>
        {!data.documentSupported && <p className={styles.error} role="alert">Cette offre demande une pièce d’identité que le site ne gère pas encore. Revenez aux résultats pour en choisir une autre.</p>}

        {step === "travelers" && data.documentSupported && <form onSubmit={toReview} noValidate>
          <button type="button" className={styles.link} onClick={() => router.back()}>← Revenir aux résultats</button>
          <button type="button" className={styles.secondary} onClick={() => {
            const first = travelDates(data.offer).first;
            setTravelers(data.passengers.map((passenger, index) => sampleTraveler(passenger, index, first)));
            setContact({ email: "test@example.com", phone: "+33612345678" }); setError("");
          }}>Remplir avec des voyageurs fictifs</button>
          {data.passengers.map((passenger, index) => {
            const traveler = travelers[index];
            if (!traveler) return null;
            return <fieldset key={passenger.id}>
              <legend>Voyageur {index + 1} · {kindLabels[passenger.kind]}</legend>
              <label>Civilité<select value={traveler.title} onChange={(event) => update(index, "title", event.target.value)}><option value="">Choisir</option><option value="mrs">Madame</option><option value="ms">Mademoiselle</option><option value="mr">Monsieur</option></select></label>
              <label>Sexe (pièce d’identité)<select value={traveler.gender} onChange={(event) => update(index, "gender", event.target.value)}><option value="">Choisir</option><option value="f">Féminin</option><option value="m">Masculin</option></select></label>
              <label>Prénom<input value={traveler.givenName} maxLength={60} autoComplete="off" onChange={(event) => update(index, "givenName", event.target.value)} /></label>
              <label>Nom<input value={traveler.familyName} maxLength={60} autoComplete="off" onChange={(event) => update(index, "familyName", event.target.value)} /></label>
              <label>Date de naissance<input type="date" value={traveler.bornOn} onChange={(event) => update(index, "bornOn", event.target.value)} /></label>
              {data.documentRequired && <>
                <label>Numéro de passeport (fictif)<input value={traveler.passportNumber} maxLength={20} autoComplete="off" onChange={(event) => update(index, "passportNumber", event.target.value)} /></label>
                <label>Pays du passeport (2 lettres)<input value={traveler.passportCountry} maxLength={2} autoComplete="off" onChange={(event) => update(index, "passportCountry", event.target.value)} /></label>
                <label>Expiration du passeport<input type="date" value={traveler.passportExpiry} onChange={(event) => update(index, "passportExpiry", event.target.value)} /></label>
              </>}
            </fieldset>;
          })}
          <fieldset>
            <legend>Contact</legend>
            <label>E-mail<input type="email" value={contact.email} maxLength={120} autoComplete="off" onChange={(event) => setContact({ ...contact, email: event.target.value })} /></label>
            <label>Téléphone<input type="tel" value={contact.phone} maxLength={24} autoComplete="off" placeholder="+33 6 12 34 56 78" onChange={(event) => setContact({ ...contact, phone: event.target.value })} /></label>
          </fieldset>
          {error && <p className={styles.error} role="alert">{error}</p>}
          <button type="submit" className={styles.primary}>Vérifier ma réservation</button>
        </form>}

        {step === "review" && <div className={styles.panel}>
          <h2>Vérifiez avant de confirmer</h2>
          <ul className={styles.people}>{data.passengers.map((passenger, index) => <li key={passenger.id}><strong>{travelers[index].givenName} {travelers[index].familyName}</strong><span>{kindLabels[passenger.kind]} · né(e) le {day(travelers[index].bornOn)}</span></li>)}</ul>
          <p>Contact : {contact.email} · {normalizePhone(contact.phone)}</p>
          <label className={styles.accept}>
            <input type="checkbox" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} />
            <span>J’ai vérifié les noms et j’accepte les conditions du tarif affichées ici{data.conditionsUrl ? <> ainsi que les <a href={data.conditionsUrl} target="_blank" rel="noreferrer">conditions de transport de {data.offer.airline}</a></> : ""}.</span>
          </label>
          {error && <p className={styles.error} role="alert">{error}</p>}
          <button type="button" className={styles.primary} disabled={!accepted || busy || blocked} onClick={confirm}>{busy ? "Envoi à la compagnie…" : `Confirmer la commande d’essai · ${money(data.offer.amount, data.offer.currency)}`}</button>
          <p className={styles.note}>Paiement simulé avec le solde de test Duffel : aucune carte n’est demandée.</p>
          <button type="button" className={styles.link} disabled={busy} onClick={() => { setError(""); setStep("travelers"); }}>← Modifier les voyageurs</button>
        </div>}

        {step === "done" && order && <div className={styles.panel} role="status">
          <h2>Référence de réservation</h2>
          <p className={styles.reference}>{order.reference}</p>
          <p>Montant simulé : <strong>{money(order.amount, order.currency)}</strong></p>
          <p>Voyageurs : {order.travelers.join(", ")}</p>
          <p className={styles.note}>Commande d’essai {order.orderId}. Cette référence ne permet pas de voyager. Aucun e-mail de confirmation n’est envoyé par HiFlight pour le moment : notez-la avant de quitter la page.</p>
          <Link className={styles.primary} href="/">Nouvelle recherche</Link>
        </div>}
      </div>
      <Summary offer={data.offer} />
    </section>}
  </main>;
}
