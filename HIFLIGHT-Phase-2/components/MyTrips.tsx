"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { cityPhotoStyle, useCityPhoto } from "./CityPhoto";
import { clearTripsAfterLogin, loadTrips, localTrips, onTripsChange, removeTrip, type Trip } from "@/lib/trips";
import styles from "./MyTrips.module.css";

const date = (iso: string, year = false) => new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", ...(year ? { year: "numeric" } : {}) }).format(new Date(`${iso}T12:00:00`));
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const daysUntil = (iso: string) => Math.round((Date.parse(iso) - Date.parse(today())) / 86_400_000);
const STATUS: Record<Trip["status"], string> = { declared: "Ajouté par vous", confirmed: "Réservation confirmée", cancelled: "Réservation annulée" };

function countdown(trip: Trip) {
  if (trip.status === "cancelled") return "";
  const days = daysUntil(trip.depart);
  if (days > 1) return `Dans ${days} jours`;
  if (days === 1) return "Demain";
  if (days === 0) return "Aujourd’hui";
  return "En voyage";
}

function TripCard({ trip, past, onRemove }: { trip: Trip; past: boolean; onRemove: (id: string) => void }) {
  const photo = useCityPhoto(trip.toCode, trip.to);
  const [asking, setAsking] = useState(false);
  const badge = past ? "" : countdown(trip);
  return (
    <li className={`${styles.card} ${past ? styles.past : ""}`}>
      <div className={styles.photo} style={cityPhotoStyle(photo)}>{badge ? <b>{badge}</b> : null}</div>
      <div className={styles.body}>
        <h4>{trip.to}</h4>
        <p>Depuis {trip.from} · {trip.fromCode} → {trip.toCode}</p>
        <dl>
          <div><dt>Aller</dt><dd>{date(trip.depart, !trip.back)}</dd></div>
          {trip.back ? <div><dt>Retour</dt><dd>{date(trip.back, true)}</dd></div> : null}
          {trip.price ? <div><dt>Prix repéré</dt><dd>{Math.round(trip.price).toLocaleString("fr-FR")} €</dd></div> : null}
        </dl>
        <footer>
          <span className={styles[trip.status]}>{STATUS[trip.status]}</span>
          {asking
            ? <span className={styles.confirm}>Retirer ? <button type="button" onClick={() => onRemove(trip.id)}>Oui</button><button type="button" onClick={() => setAsking(false)}>Non</button></span>
            : <button type="button" aria-label={`Retirer le voyage à ${trip.to}`} onClick={() => setAsking(true)}>Retirer</button>}
        </footer>
      </div>
    </li>
  );
}

/** Historique des vols réservés depuis HiFlight, dans l'espace client. */
export default function MyTrips() {
  const [trips, setTrips] = useState<Trip[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    const load = () => loadTrips().then((result) => {
      if (!alive) return;
      setTrips(result.trips);
      setError(result.synced ? "" : localTrips().length
        ? "Vos derniers voyages sont gardés sur cet appareil. Ils rejoindront votre compte dès que possible."
        : "Vos voyages ne sont pas accessibles pour le moment. Réessayez dans quelques minutes.");
    });
    void load().then(() => {
      if (alive && window.location.hash === "#mes-voyages") document.getElementById("mes-voyages")?.scrollIntoView();
    });
    clearTripsAfterLogin();
    const off = onTripsChange(() => void load());
    return () => { alive = false; off(); };
  }, []);

  async function remove(id: string) {
    const before = trips;
    setTrips((list) => (list || []).filter((t) => t.id !== id));
    if (!(await removeTrip(id))) { setTrips(before); setError("Ce voyage n’a pas pu être retiré. Réessayez dans quelques minutes."); }
  }

  const now = today();
  const upcoming = (trips || []).filter((t) => (t.back || t.depart) >= now).sort((a, b) => a.depart.localeCompare(b.depart));
  const past = (trips || []).filter((t) => (t.back || t.depart) < now).sort((a, b) => b.depart.localeCompare(a.depart));

  return (
    <section className={styles.section} id="mes-voyages" aria-labelledby="mes-voyages-titre">
      <h2 id="mes-voyages-titre">Mes voyages</h2>
      {error ? <p className={styles.error} role="status">{error}</p> : null}
      {trips === null ? <p className={styles.lead} role="status">Chargement de vos voyages…</p> : null}
      {trips && !trips.length && !error ? (
        <div className={styles.empty}>
          <p>Aucun voyage pour l’instant. Cherchez un vol sur HiFlight : à votre retour, Altaïr vous demandera si vous l’avez réservé et l’ajoutera ici.</p>
          <Link href="/#recherche">Chercher un vol</Link>
        </div>
      ) : null}
      {upcoming.length ? <><h3>À venir</h3><ul className={styles.grid}>{upcoming.map((t) => <TripCard key={t.id} trip={t} past={false} onRemove={remove} />)}</ul></> : null}
      {past.length ? <><h3>Voyages passés</h3><ul className={styles.grid}>{past.map((t) => <TripCard key={t.id} trip={t} past onRemove={remove} />)}</ul></> : null}
      {trips?.length ? <p className={styles.lead}>Billet, modification et remboursement : tout se gère auprès du site où vous avez payé, avec son e-mail de confirmation.</p> : null}
    </section>
  );
}
