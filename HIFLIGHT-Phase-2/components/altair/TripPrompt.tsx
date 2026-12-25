"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "../AuthProvider";
import AltairIcon from "./AltairIcon";
import { askLater, confirmBooked, flightToAskAbout, returnToTripsAfterLogin, sendLocalTrips, type Trip } from "@/lib/trips";
import styles from "./trip-prompt.module.css";

const day = (iso: string) => new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long" }).format(new Date(`${iso}T12:00:00`));

/** Au retour du client sur HiFlight : « Tu as réservé ton vol ? ». Un oui ajoute le vol à « Mes voyages ». */
export default function TripPrompt() {
  const { user } = useAuth();
  const [trips, setTrips] = useState<Trip[] | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const check = () => { if (document.visibilityState === "visible") setTrips((current) => current || flightToAskAbout()); };
    check();
    document.addEventListener("visibilitychange", check);
    window.addEventListener("focus", check);
    return () => { document.removeEventListener("visibilitychange", check); window.removeEventListener("focus", check); };
  }, []);

  if (!trips) return null;
  const close = () => { setTrips(null); setSaved(false); };
  const names = trips.map((t) => t.to).join(", ");
  const first = trips[0];
  const last = trips[trips.length - 1];
  const end = first.back || (trips.length > 1 ? last.depart : "");

  function yes() {
    confirmBooked(trips!);
    if (user) void sendLocalTrips();
    setSaved(true);
  }

  return (
    <section className={styles.card} role="dialog" aria-labelledby="trip-prompt-title" onKeyDown={(e) => { if (e.key === "Escape") { if (!saved) askLater(); close(); } }}>
      <button type="button" className={styles.close} aria-label="Fermer" onClick={() => { if (!saved) askLater(); close(); }}>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>
      <span className={styles.avatar}><AltairIcon size={50} /></span>
      <div className={styles.text} aria-live="polite">
        <h2 id="trip-prompt-title">{saved ? "C'est noté, bon voyage !" : `Tu as réservé ton vol pour ${names} ?`}</h2>
        <p>{saved
          ? (user ? "Ton vol est dans tes voyages." : "Crée ton espace pour garder ce voyage et le retrouver sur tous tes appareils.")
          : `Départ de ${first.from} le ${day(first.depart)}${end ? `, ${first.back ? "retour" : "dernier vol"} le ${day(end)}` : ""}. Je l'ajoute à tes voyages.`}</p>
      </div>
      <div className={styles.actions}>
        {saved ? (
          user
            ? <Link className={styles.main} href="/compte/#mes-voyages" onClick={close}>Voir mes voyages</Link>
            : <Link className={styles.main} href="/connexion/" onClick={() => { returnToTripsAfterLogin(); close(); }}>Créer mon espace</Link>
        ) : (
          <>
            <button type="button" className={styles.main} onClick={yes}>Oui, c&apos;est réservé</button>
            <button type="button" className={styles.other} onClick={() => { askLater(); close(); }}>Pas encore</button>
          </>
        )}
      </div>
    </section>
  );
}
