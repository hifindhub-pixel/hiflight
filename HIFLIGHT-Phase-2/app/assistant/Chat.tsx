"use client";

import { FormEvent, useEffect, useState } from "react";
import styles from "./chat.module.css";

type Place = { code: string; name: string; countryName: string };
type Offer = { destination: string; ville: string; prix_eur: number; aller: string; retour?: string; escales: number; lien: string };

const day = (iso: string) => new Intl.DateTimeFormat("fr-FR", { weekday: "short", day: "numeric", month: "short" }).format(new Date(`${iso}T12:00:00`));

function City({ label, onPick }: { label: string; onPick: (code: string) => void }) {
  const [text, setText] = useState("");
  const [places, setPlaces] = useState<Place[]>([]);
  useEffect(() => {
    if (text.length < 2) { setPlaces([]); return; }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetch(`/api/cities/?mode=flight&q=${encodeURIComponent(text)}`, { signal: controller.signal })
        .then((r) => r.json())
        .then((d: { cities?: Place[] }) => setPlaces((d.cities || []).filter((c) => c.code).slice(0, 5)))
        .catch(() => {});
    }, 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [text]);
  return (
    <div className={styles.field}>
      <label>{label}
        <input value={text} autoComplete="off" placeholder="Tapez une ville" onChange={(e) => { setText(e.target.value); onPick(""); }} />
      </label>
      {places.length > 0 && <ul>{places.map((p) => <li key={p.code}><button type="button" onClick={() => { onPick(p.code); setText(`${p.name} (${p.code})`); setPlaces([]); }}>{p.name} <small>{p.countryName} · {p.code}</small></button></li>)}</ul>}
    </div>
  );
}

export default function Chat() {
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [anywhere, setAnywhere] = useState(true);
  const [month, setMonth] = useState("");
  const [direct, setDirect] = useState(false);
  const [busy, setBusy] = useState(false);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [message, setMessage] = useState("");
  const [months, setMonths] = useState<{ value: string; label: string }[]>([]);

  useEffect(() => {
    const now = new Date();
    setMonths(Array.from({ length: 12 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
      return { value: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`, label: d.toLocaleDateString("fr-FR", { month: "long", year: "numeric" }) };
    }));
  }, []);

  async function search(event: FormEvent) {
    event.preventDefault();
    setOffers([]);
    if (!origin) return setMessage("Choisissez votre ville de départ dans la liste.");
    if (!anywhere && !destination) return setMessage("Choisissez la destination dans la liste.");
    setBusy(true); setMessage("");
    const query = new URLSearchParams({ origin, direct: String(direct) });
    if (!anywhere) query.set("destination", destination);
    if (month) query.set("month", month);
    try {
      const response = await fetch(`/api/agent/?${query}`);
      const data = (await response.json()) as { offres?: Offer[]; error?: string };
      setOffers(data.offres || []);
      setMessage(data.offres ? "" : data.error === "Aucun tarif connu pour cette recherche. Proposer un autre mois ou autoriser les escales." ? "Aucun prix connu. Essayez un autre mois ou autorisez les escales." : data.error || "Recherche impossible.");
    } catch {
      setMessage("Connexion impossible, réessayez.");
    }
    setBusy(false);
  }

  return (
    <>
      <form className={styles.form} onSubmit={search}>
        <City label="Départ" onPick={setOrigin} />
        <div className={styles.toggle}>
          <button type="button" aria-pressed={anywhere} onClick={() => setAnywhere(true)}>N&apos;importe où</button>
          <button type="button" aria-pressed={!anywhere} onClick={() => { setAnywhere(false); setDestination(""); }}>Une destination</button>
        </div>
        {!anywhere && <City label="Destination" onPick={setDestination} />}
        <label>Mois
          <select value={month} onChange={(e) => setMonth(e.target.value)}>
            <option value="">Peu importe</option>
            {months.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
          </select>
        </label>
        <label className={styles.check}><input type="checkbox" checked={direct} onChange={(e) => setDirect(e.target.checked)} /> Vols directs uniquement</label>
        <button className={styles.go} disabled={busy}>{busy ? "Recherche…" : "Trouver les moins chers"}</button>
      </form>
      <div aria-live="polite">
        {message && <p className={styles.message}>{message}</p>}
        {offers.map((o) => (
          <article key={o.lien} className={styles.offer}>
            <div>
              <strong>{o.ville}</strong>
              <span>{day(o.aller)}{o.retour ? ` → ${day(o.retour)}` : ""} · {o.escales ? `${o.escales} escale${o.escales > 1 ? "s" : ""} au total` : "direct"}</span>
            </div>
            <a href={o.lien} target="_blank" rel="noopener">dès {o.prix_eur} € <small>Voir</small></a>
          </article>
        ))}
      </div>
    </>
  );
}
