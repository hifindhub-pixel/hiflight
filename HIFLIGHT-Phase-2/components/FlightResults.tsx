"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import SearchForm from "./SearchForm";
import styles from "./FlightResults.module.css";
import { parseFlightQuery } from "@/lib/duffel/query";
import type { FlightCondition, FlightOffer, FlightSlice, SearchResponse } from "@/lib/duffel/types";

type Sort = "price" | "duration" | "departure";
type State = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; data: SearchResponse };

const money = (amount: number, currency: string) => new Intl.NumberFormat("fr-FR", { style: "currency", currency }).format(amount);
const duration = (minutes: number) => minutes ? `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, "0")}` : "";
// Duffel renvoie l'heure locale de chaque aéroport, sans fuseau : on l'affiche telle quelle.
const hour = (value: string) => value.slice(11, 16);
const day = (value: string) => new Intl.DateTimeFormat("fr-FR", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${value.slice(0, 10)}T12:00:00Z`));
const dayShift = (from: string, to: string) => Math.round((Date.parse(to.slice(0, 10)) - Date.parse(from.slice(0, 10))) / 86400000);
const stops = (slice: FlightSlice) => slice.segments.length - 1;
const totalMinutes = (offer: FlightOffer) => offer.slices.reduce((sum, slice) => sum + slice.durationMinutes, 0);

function conditionText(label: string, value: FlightCondition) {
  if (!value) return `${label} : non précisé par la compagnie`;
  if (!value.allowed) return `${label} : non`;
  return `${label} : oui${value.penalty ? ` (frais ${value.penalty})` : ""}`;
}

function SliceRow({ slice }: { slice: FlightSlice }) {
  const first = slice.segments[0];
  const last = slice.segments[slice.segments.length - 1];
  if (!first || !last) return null;
  const shift = dayShift(first.departingAt, last.arrivingAt);
  const operators = [...new Set(slice.segments.map((segment) => segment.operatingCarrier))].join(", ");
  return <div className={styles.slice}>
    <div className={styles.point}><strong>{hour(first.departingAt)}</strong><span>{first.from}</span></div>
    <div className={styles.path}>
      <small>{duration(slice.durationMinutes)}</small><i />
      <small>{stops(slice) ? `${stops(slice)} escale${stops(slice) > 1 ? "s" : ""} · ${slice.segments.slice(0, -1).map((segment) => segment.to).join(", ")}` : "Direct"}</small>
    </div>
    <div className={styles.point}><strong>{hour(last.arrivingAt)}{shift > 0 && <sup>+{shift}</sup>}</strong><span>{last.to}</span></div>
    <p>{day(first.departingAt)} · opéré par {operators}</p>
  </div>;
}

function OfferCard({ offer, travelers }: { offer: FlightOffer; travelers: number }) {
  const [open, setOpen] = useState(false);
  const [check, setCheck] = useState<{ busy: boolean; text: string }>({ busy: false, text: "" });

  async function verify() {
    setCheck({ busy: true, text: "" });
    try {
      const response = await fetch(`/api/duffel/offer/?id=${encodeURIComponent(offer.id)}`);
      const payload = (await response.json()) as { offer?: FlightOffer; message?: string };
      if (!response.ok || !payload.offer) throw new Error(payload.message || "Vérification impossible.");
      const fresh = payload.offer;
      setCheck({ busy: false, text: fresh.amount === offer.amount ? `Prix confirmé : ${money(fresh.amount, fresh.currency)}.` : `Le prix a changé : ${money(fresh.amount, fresh.currency)}.` });
    } catch (reason) {
      setCheck({ busy: false, text: reason instanceof Error ? reason.message : "Vérification impossible." });
    }
  }

  return <article className={styles.card}>
    <div className={styles.cardMain}>
      <header>
        {offer.logo ? <img src={offer.logo} alt="" width="32" height="32" /> : <b>{offer.airlineCode}</b>}
        <strong>{offer.airline}</strong>
      </header>
      {offer.slices.map((slice, index) => <SliceRow key={index} slice={slice} />)}
      <ul className={styles.tags}>
        <li className={offer.checkedBags ? styles.yes : ""}>{offer.checkedBags ? `${offer.checkedBags} bagage${offer.checkedBags > 1 ? "s" : ""} en soute inclus` : "Sans bagage en soute"}</li>
        <li className={offer.carryOnBags ? styles.yes : ""}>{offer.carryOnBags ? "Bagage cabine inclus" : "Bagage cabine non indiqué"}</li>
      </ul>
    </div>
    <div className={styles.price}>
      <strong>{money(offer.amount, offer.currency)}</strong>
      <small>total {travelers} voyageur{travelers > 1 ? "s" : ""}</small>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Fermer" : "Voir le détail"}</button>
    </div>
    {open && <div className={styles.detail}>
      {offer.slices.map((slice, index) => <section key={index}>
        <h3>{slice.fromCity} → {slice.toCity}</h3>
        <ol>{slice.segments.map((segment, position) => <li key={position}>
          <strong>{hour(segment.departingAt)} {segment.fromName} ({segment.from})</strong>
          <span>{day(segment.departingAt)} · vol {segment.flightNumber} · {segment.carrier}{segment.operatingCarrier !== segment.carrier ? `, opéré par ${segment.operatingCarrier}` : ""} · {duration(segment.durationMinutes)}</span>
          <strong>{hour(segment.arrivingAt)} {segment.toName} ({segment.to})</strong>
        </li>)}</ol>
      </section>)}
      <div className={styles.rules}>
        <p>{conditionText("Remboursable avant le départ", offer.refund)}</p>
        <p>{conditionText("Modifiable avant le départ", offer.change)}</p>
        {offer.co2Kg !== null && <p>Émissions estimées : {offer.co2Kg} kg de CO₂</p>}
        <p>Bagages indiqués pour un adulte.</p>
      </div>
      <div className={styles.verify}>
        <button type="button" onClick={verify} disabled={check.busy}>{check.busy ? "Vérification…" : "Vérifier le prix"}</button>
        <Link className={styles.book} href={`/reservation/?offer=${offer.id}`}>Choisir ce vol</Link>
        <span role="status">{check.text || "Réservation d’essai : aucun argent n’est prélevé."}</span>
      </div>
    </div>}
  </article>;
}

export default function FlightResults() {
  const params = useSearchParams();
  const key = params.toString();
  const query = useMemo(() => parseFlightQuery(new URLSearchParams(key)), [key]);
  const [state, setState] = useState<State>({ status: "loading" });
  const [sort, setSort] = useState<Sort>("price");
  const [maxStops, setMaxStops] = useState(9);
  const [bagOnly, setBagOnly] = useState(false);
  const [airline, setAirline] = useState("");
  const [visible, setVisible] = useState(15);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!query) { setState({ status: "error", message: "Lancez une recherche avec le formulaire ci-dessus." }); return; }
    const controller = new AbortController();
    setState({ status: "loading" }); setAirline(""); setMaxStops(9); setBagOnly(false); setVisible(15);
    fetch(`/api/duffel/search/?${key}`, { signal: controller.signal })
      .then(async (response) => {
        const payload = (await response.json().catch(() => null)) as (SearchResponse & { message?: string }) | null;
        if (!response.ok || !payload?.offers) throw new Error(payload?.message || "Les tarifs sont momentanément indisponibles.");
        setState({ status: "ready", data: payload });
      })
      .catch((reason) => {
        if (controller.signal.aborted) return;
        setState({ status: "error", message: reason instanceof Error ? reason.message : "Recherche impossible." });
      });
    return () => controller.abort();
  }, [key, query, attempt]);

  const offers = state.status === "ready" ? state.data.offers : [];
  const airlines = [...new Set(offers.map((offer) => offer.airline))].sort((a, b) => a.localeCompare(b, "fr"));
  const filtered = offers
    .filter((offer) => offer.slices.every((slice) => stops(slice) <= maxStops) && (!bagOnly || offer.checkedBags > 0) && (!airline || offer.airline === airline))
    .sort((a, b) => sort === "price" ? a.amount - b.amount : sort === "duration" ? totalMinutes(a) - totalMinutes(b) || a.amount - b.amount : (a.slices[0]?.segments[0]?.departingAt || "").localeCompare(b.slices[0]?.segments[0]?.departingAt || ""));
  const travelers = query ? query.adults + query.children + query.infants : 1;

  return <main className={styles.page}>
    <section className={styles.top}>
      <div>
        <p className={styles.testBanner}>Site de test : les vols et les prix affichés sont des données d’essai. Aucun billet ne peut être acheté.</p>
        <h1>{query ? `${query.legs[0].from} → ${query.legs[0].to}` : "Rechercher un vol"}</h1>
        <SearchForm key={key} compact initialQuery={query} />
      </div>
    </section>
    <section className={styles.results} aria-live="polite">
      {state.status === "loading" && <div className={styles.loading}><p>Nous interrogeons les compagnies…</p>{[0, 1, 2].map((item) => <span key={item} />)}</div>}
      {state.status === "error" && <div className={styles.empty}><p>{state.message}</p>{query && <button type="button" onClick={() => setAttempt(attempt + 1)}>Relancer la recherche</button>}</div>}
      {state.status === "ready" && !offers.length && <div className={styles.empty}><p>Aucun vol trouvé pour cette recherche. Essayez d’autres dates ou autorisez une escale.</p></div>}
      {state.status === "ready" && offers.length > 0 && <>
        <div className={styles.toolbar}>
          <p><strong>{filtered.length}</strong> offre{filtered.length > 1 ? "s" : ""} affichée{filtered.length > 1 ? "s" : ""} sur {state.data.total}</p>
          <label>Trier<select value={sort} onChange={(event) => setSort(event.target.value as Sort)}><option value="price">Prix le plus bas</option><option value="duration">Durée la plus courte</option><option value="departure">Heure de départ</option></select></label>
          <label>Escales<select value={maxStops} onChange={(event) => { setMaxStops(Number(event.target.value)); setVisible(15); }}><option value={9}>Toutes</option><option value={0}>Direct uniquement</option><option value={1}>1 maximum</option></select></label>
          <label>Compagnie<select value={airline} onChange={(event) => { setAirline(event.target.value); setVisible(15); }}><option value="">Toutes</option>{airlines.map((name) => <option key={name}>{name}</option>)}</select></label>
          <label className={styles.check}><input type="checkbox" checked={bagOnly} onChange={(event) => { setBagOnly(event.target.checked); setVisible(15); }} />Bagage en soute inclus</label>
        </div>
        {filtered.slice(0, visible).map((offer) => <OfferCard key={offer.id} offer={offer} travelers={travelers} />)}
        {!filtered.length && <div className={styles.empty}><p>Aucune offre avec ces filtres.</p></div>}
        {filtered.length > visible && <button type="button" className={styles.more} onClick={() => setVisible(visible + 15)}>Afficher plus de vols</button>}
      </>}
    </section>
  </main>;
}
