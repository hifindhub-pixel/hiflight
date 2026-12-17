"use client";

import { FormEvent, useEffect, useState } from "react";
import styles from "./chat.module.css";

type Place = { code: string; name: string; countryName: string };
type Offer = { destination: string; ville: string; prix_eur: number; aller: string; retour?: string; escales: number; duree_h?: number; lien: string };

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
  const [stops, setStops] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [stay, setStay] = useState("");
  const [maxHours, setMaxHours] = useState("");
  const [weekend, setWeekend] = useState(false);
  const [sort, setSort] = useState("price");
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
    const query = new URLSearchParams({ origin, sort });
    if (stops) query.set("stops", stops);
    if (maxPrice) query.set("maxPrice", maxPrice);
    if (stay) { const [a, b] = stay.split("-"); query.set("minNights", a); query.set("maxNights", b); }
    if (maxHours) query.set("maxHours", maxHours);
    if (weekend) query.set("weekend", "true");
    if (!anywhere) query.set("destination", destination);
    if (month) query.set("month", month);
    try {
      const response = await fetch(`/api/agent/?${query}`);
      const data = (await response.json()) as { offres?: Offer[]; error?: string };
      setOffers(data.offres || []);
      setMessage(data.offres ? "" : data.error?.startsWith("Aucun tarif connu") ? "Aucun prix connu. Essayez un autre mois ou assouplissez les filtres." : data.error || "Recherche impossible.");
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
        <label>Escales
          <select value={stops} onChange={(e) => setStops(e.target.value)}>
            <option value="">Peu importe</option>
            <option value="0">Direct uniquement</option>
            <option value="1">1 escale maximum</option>
          </select>
        </label>
        <label>Durée du séjour
          <select value={stay} onChange={(e) => setStay(e.target.value)}>
            <option value="">Peu importe</option>
            <option value="1-3">Week-end (1 à 3 nuits)</option>
            <option value="4-7">Une semaine (4 à 7 nuits)</option>
            <option value="8-15">Deux semaines (8 à 15 nuits)</option>
          </select>
        </label>
        <label>Durée max du trajet aller
          <select value={maxHours} onChange={(e) => setMaxHours(e.target.value)}>
            <option value="">Peu importe</option>
            <option value="3">3 h</option>
            <option value="5">5 h</option>
            <option value="8">8 h</option>
            <option value="12">12 h</option>
          </select>
        </label>
        <label>Budget maximum (€)
          <input type="number" inputMode="numeric" min="1" max="10000" placeholder="Peu importe" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} />
        </label>
        <label className={styles.check}><input type="checkbox" checked={weekend} onChange={(e) => setWeekend(e.target.checked)} /> Départ le week-end (ven., sam. ou dim.)</label>
        <label>Trier par
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="price">Prix le plus bas</option>
            <option value="duration">Trajet le plus court</option>
          </select>
        </label>
        <button className={styles.go} disabled={busy}>{busy ? "Recherche…" : "Trouver les moins chers"}</button>
      </form>
      <div aria-live="polite">
        {message && <p className={styles.message}>{message}</p>}
        {offers.map((o) => (
          <article key={o.lien} className={styles.offer}>
            <div>
              <strong>{o.ville}</strong>
              <span>{day(o.aller)}{o.retour ? ` → ${day(o.retour)}` : ""} · {o.escales ? `${o.escales} escale${o.escales > 1 ? "s" : ""} au total` : "direct"}{o.duree_h ? ` · ${o.duree_h} h` : ""}</span>
            </div>
            <a href={o.lien} target="_blank" rel="noopener">dès {o.prix_eur} € <small>Voir</small></a>
          </article>
        ))}
      </div>
    </>
  );
}
