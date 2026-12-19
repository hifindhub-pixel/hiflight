"use client";

import { CSSProperties, FormEvent, useEffect, useRef, useState } from "react";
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
    <label className={styles.card}>
      <span>{label}</span>
      <input value={text} autoComplete="off" placeholder="Ville ou aéroport" onChange={(e) => { setText(e.target.value); onPick(""); }} />
      {places.length > 0 && <ul>{places.map((p) => <li key={p.code}><button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => { onPick(p.code); setText(`${p.name} (${p.code})`); setPlaces([]); }}>{p.name} <small>{p.countryName} · {p.code}</small></button></li>)}</ul>}
    </label>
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
  const resultsRef = useRef<HTMLElement>(null);
  const [months, setMonths] = useState<{ value: string; label: string }[]>([]);

  useEffect(() => {
    const now = new Date();
    setMonths(Array.from({ length: 12 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
      return { value: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`, label: d.toLocaleDateString("fr-FR", { month: "long", year: "numeric" }) };
    }));
  }, []);

  useEffect(() => {
    if (offers.length || message) resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [offers, message]);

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
      <section className={styles.hero}>
        <div className={styles.inner}>
          <h1>Le vol le moins cher,<br /><span>n&apos;importe où.</span></h1>
          <p className={styles.lead}>Prix indicatifs pour un adulte, issus de recherches récentes. Le prix final est confirmé à la réservation, chez le partenaire.</p>
          <form className={styles.form} onSubmit={search}>
            <div className={styles.pills}>
              <button type="button" aria-pressed={anywhere} onClick={() => setAnywhere(true)}>N&apos;importe où</button>
              <button type="button" aria-pressed={!anywhere} onClick={() => { setAnywhere(false); setDestination(""); }}>Une destination</button>
            </div>
            <div className={styles.search} style={{ "--cols": anywhere ? 2 : 3 } as CSSProperties}>
              <City label="Départ" onPick={setOrigin} />
              {!anywhere && <City key="dest" label="Destination" onPick={setDestination} />}
              <label className={styles.card}><span>Mois</span>
                <select value={month} onChange={(e) => setMonth(e.target.value)}>
                  <option value="">Peu importe</option>
                  {months.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
                </select>
              </label>
              <button className={styles.go} disabled={busy}>{busy ? "Recherche…" : "Rechercher"}</button>
            </div>
            <div className={styles.filters}>
              <label className={styles.glass}>Escales
                <select value={stops} onChange={(e) => setStops(e.target.value)}>
                  <option value="">Peu importe</option>
                  <option value="0">Direct</option>
                  <option value="1">1 max</option>
                </select>
              </label>
              <label className={styles.glass}>Séjour
                <select value={stay} onChange={(e) => setStay(e.target.value)}>
                  <option value="">Peu importe</option>
                  <option value="1-3">Week-end</option>
                  <option value="4-7">1 semaine</option>
                  <option value="8-15">2 semaines</option>
                </select>
              </label>
              <label className={styles.glass}>Trajet max
                <select value={maxHours} onChange={(e) => setMaxHours(e.target.value)}>
                  <option value="">Peu importe</option>
                  <option value="3">3 h</option>
                  <option value="5">5 h</option>
                  <option value="8">8 h</option>
                  <option value="12">12 h</option>
                </select>
              </label>
              <label className={styles.glass}>Budget
                <input type="number" inputMode="numeric" min="1" max="10000" placeholder="€ max" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} />
              </label>
              <label className={styles.glass}>Tri
                <select value={sort} onChange={(e) => setSort(e.target.value)}>
                  <option value="price">Prix</option>
                  <option value="duration">Durée</option>
                </select>
              </label>
              <label className={styles.toggle}><input type="checkbox" checked={weekend} onChange={(e) => setWeekend(e.target.checked)} /><i /> Départ le week-end</label>
            </div>
          </form>
        </div>
      </section>
      {(message || offers.length > 0) && (
        <section ref={resultsRef} className={styles.results} aria-live="polite">
          <div>
            {offers.length > 0 && <h2>{offers.length} idées de voyage</h2>}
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
        </section>
      )}
    </>
  );
}
