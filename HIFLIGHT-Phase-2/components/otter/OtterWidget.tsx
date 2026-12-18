"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import OtterIcon from "./OtterIcon";
import { cityPhotoStyle, useCityPhoto } from "../CityPhoto";
import { loadFavs, onFavsChange, saveFavs, type TestFav } from "@/lib/test-favorites";
import styles from "./otter.module.css";

type Place = { code: string; name: string; countryName?: string };
type Offer = { destination: string; ville: string; prix_eur: number; aller: string; retour?: string; escales: number; duree_h?: number; lien: string };
type Filters = { origin: string; destination: string; anywhere: boolean; month: string; stops: string; maxPrice: string; stay: string; weekend: boolean };

const day = (iso: string) => new Intl.DateTimeFormat("fr-FR", { weekday: "short", day: "numeric", month: "short" }).format(new Date(`${iso}T12:00:00`));
function Thumb({ code, name, className }: { code: string; name: string; className: string }) {
  const photo = useCityPhoto(code, name);
  return <span className={className} style={cityPhotoStyle(photo)} aria-hidden="true" />;
}
const favId = (origin: string, o: Offer) => `${origin}-${o.destination}-${o.aller}`;
const hours = (h?: number) => (h ? `${Math.floor(h)} h${Math.round((h % 1) * 60) ? ` ${String(Math.round((h % 1) * 60)).padStart(2, "0")}` : ""}` : "");
const shortDay = (iso: string) => new Intl.DateTimeFormat("fr-FR", { weekday: "short", day: "numeric", month: "short" }).format(new Date(`${iso}T12:00:00`));
const monthLabel = (value: string) => new Date(`${value}-01T12:00:00`).toLocaleDateString("fr-FR", { month: "long", year: "numeric" });

async function findCity(query: string): Promise<Place | null> {
  if (!query) return null;
  try {
    const data = (await (await fetch(`/api/cities/?mode=flight&q=${encodeURIComponent(query)}`)).json()) as { cities?: Place[] };
    return (data.cities || []).find((c) => c.code) || null;
  } catch { return null; }
}

function Pick({ label, text, setText, onPick }: { label: string; text: string; setText: (v: string) => void; onPick: (code: string) => void }) {
  const [places, setPlaces] = useState<Place[]>([]);
  useEffect(() => {
    if (text.length < 2 || /\([A-Z]{3}\)$/.test(text)) { setPlaces([]); return; }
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
    <label className={`${styles.field} ${styles.wide}`}>
      <span>{label}</span>
      <input value={text} autoComplete="off" placeholder="Ville ou aéroport" onChange={(e) => { setText(e.target.value); onPick(""); }} />
      {places.length > 0 && <ul>{places.map((p) => <li key={p.code}><button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => { onPick(p.code); setText(`${p.name} (${p.code})`); setPlaces([]); }}>{p.name} <small>{p.countryName} · {p.code}</small></button></li>)}</ul>}
    </label>
  );
}

export default function OtterWidget() {
  const pathname = usePathname();
  const [allowedHere, setAllowedHere] = useState(false);
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"phrase" | "champs">("champs");
  const [searched, setSearched] = useState(false);
  const [phrase, setPhrase] = useState("");
  const [originText, setOriginText] = useState("");
  const [destText, setDestText] = useState("");
  const [f, setF] = useState<Filters>({ origin: "", destination: "", anywhere: true, month: "", stops: "", maxPrice: "", stay: "", weekend: false });
  const resultsRef = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [offers, setOffers] = useState<Offer[]>([]);
  const [favIds, setFavIds] = useState<string[]>([]);
  const lastSearch = useRef({ origin: "", originName: "" });
  const [months, setMonths] = useState<{ value: string; label: string }[]>([]);

  useEffect(() => {
    const sync = () => setFavIds((loadFavs() || []).map((x) => x.id));
    sync();
    return onFavsChange(sync);
  }, []);

  function toggleFav(o: Offer) {
    const origin = lastSearch.current.origin;
    const id = favId(origin, o);
    const list = loadFavs() || [];
    if (list.some((x) => x.id === id)) return saveFavs(list.filter((x) => x.id !== id));
    const fav: TestFav = {
      id, from: lastSearch.current.originName || origin, fromCode: origin, to: o.ville, toCode: o.destination,
      date: o.aller, dateLabel: shortDay(o.aller), time: "", stops: o.escales, duration: hours(o.duree_h),
      saved: o.prix_eur, now: o.prix_eur, history: Array(8).fill(o.prix_eur), alert: false, threshold: Math.max(1, Math.round(o.prix_eur * 0.9)), link: o.lien,
    };
    saveFavs([fav, ...list]);
  }

  useEffect(() => {
    if (offers.length || note) resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [offers, note]);

  useEffect(() => {
    // Version de test uniquement : visible sur *.workers.dev et en local, jamais sur le site public.
    const host = window.location.hostname;
    setAllowedHere(host.endsWith(".workers.dev") || host === "localhost" || host === "127.0.0.1");
    const now = new Date();
    setMonths(Array.from({ length: 12 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
      const value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      return { value, label: monthLabel(value) };
    }));
  }, []);

  if (!allowedHere || pathname?.startsWith("/assistant")) return null;

  const set = (patch: Partial<Filters>) => setF((old) => ({ ...old, ...patch }));

  async function run(x: Filters) {
    setOffers([]); setSearched(true);
    if (!x.origin) return setNote("Choisis ta ville de départ dans la liste, je m'occupe du reste.");
    if (!x.anywhere && !x.destination) return setNote("Choisis ta destination dans la liste.");
    setBusy(true); setNote("");
    lastSearch.current = { origin: x.origin, originName: originText.replace(/\s*\([A-Z]{3}\)$/, "") };
    const q = new URLSearchParams({ origin: x.origin, sort: "price" });
    if (!x.anywhere) q.set("destination", x.destination);
    if (x.month) q.set("month", x.month);
    if (x.stops) q.set("stops", x.stops);
    if (x.maxPrice) q.set("maxPrice", x.maxPrice);
    if (x.stay) { const [a, b] = x.stay.split("-"); q.set("minNights", a); q.set("maxNights", b); }
    if (x.weekend) q.set("weekend", "true");
    try {
      const data = (await (await fetch(`/api/agent/?${q}`)).json()) as { offres?: Offer[]; error?: string };
      setOffers(data.offres || []);
      if (!data.offres) setNote(data.error?.startsWith("Aucun tarif") ? "Je n'ai trouvé aucun prix. Essaie un autre mois ou assouplis les filtres." : data.error || "Recherche impossible.");
    } catch { setNote("Connexion impossible, réessaie."); }
    setBusy(false);
  }

  async function ask(override?: string) {
    const text = (override ?? phrase).trim();
    if (override) setPhrase(override);
    if (text.length < 3) return setNote("Écris-moi où tu veux partir, par exemple : « un week-end pas cher depuis Montpellier en mars ».");
    setBusy(true); setNote(""); setOffers([]); setSearched(true);
    let understood: { origin?: string; destination?: string; anywhere?: boolean; month?: string; stops?: number | null; max_price?: number | null; stay?: string; weekend?: boolean } | null = null;
    try {
      const response = await fetch("/api/agent/understand/", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text }) });
      if (response.ok) understood = await response.json();
      else if (response.status === 429) { setBusy(false); return setNote("Je reprends mon souffle, réessaie dans une minute."); }
    } catch { /* retour aux champs */ }
    if (!understood) {
      setBusy(false);
      setMode("champs");
      return setNote("Je n'arrive pas à comprendre ta phrase pour l'instant. Remplis les champs, c'est tout aussi rapide !");
    }
    const [from, to] = await Promise.all([findCity(understood.origin || ""), understood.anywhere ? Promise.resolve(null) : findCity(understood.destination || "")]);
    const next: Filters = {
      origin: from?.code || "", destination: to?.code || "", anywhere: !to,
      month: understood.month || "", stops: understood.stops === 0 || understood.stops === 1 ? String(understood.stops) : "",
      maxPrice: understood.max_price ? String(understood.max_price) : "", stay: understood.stay || "", weekend: !!understood.weekend,
    };
    setF(next);
    setOriginText(from ? `${from.name} (${from.code})` : "");
    setDestText(to ? `${to.name} (${to.code})` : "");
    setBusy(false);
    if (!from) setMode("champs");
    if (!from) return setNote("J'ai bien noté ta recherche, mais il me manque ta ville de départ. Choisis-la ci-dessous.");
    await run(next);
  }

  const Icon = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
  const cheapest = offers.length ? Math.min(...offers.map((o) => o.prix_eur)) : 0;

  if (!open) {
    return (
      <div className={styles.fab}>
        <div className={styles.bubble} onClick={() => setOpen(true)}>Je suis Altaïr, je peux t&apos;aider à trouver le meilleur vol<span className={styles.dot} /></div>
        <button className={styles.button} onClick={() => setOpen(true)} aria-label="Ouvrir l'assistant vols"><OtterIcon size={58} /></button>
      </div>
    );
  }

  return (
    <section className={styles.panel} aria-label="Assistant vols HiFlight" onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}>
      <header className={styles.head}>
        <span className={styles.avatar}><OtterIcon size={44} /></span>
        <div className={styles.title}>
          <strong>Altaïr</strong>
          <small><i /> Ton assistant vols · prix indicatifs</small>
        </div>
        <button className={styles.close} onClick={() => setOpen(false)} aria-label="Fermer"><Icon d="M6 6l12 12M18 6L6 18" /></button>
      </header>

      <div className={styles.tabs} role="tablist" aria-label="Mode de recherche">
        <button role="tab" aria-selected={mode === "champs"} onClick={() => setMode("champs")}>Je remplis</button>
        <button role="tab" aria-selected={mode === "phrase"} onClick={() => setMode("phrase")}>Dis-moi tout</button>
      </div>

      <div className={styles.body}>
        {mode === "phrase" ? (
          <>
            <div className={styles.msg}>
              <span className={styles.mini}><OtterIcon size={30} /></span>
              <p>Je suis <b>Altaïr</b>, je peux t&apos;aider à trouver le meilleur vol. Dis-moi où et quand tu veux partir !</p>
            </div>
            <form className={styles.composer} onSubmit={(e) => { e.preventDefault(); ask(); }}>
              <input value={phrase} maxLength={240} placeholder="Ex. : week-end depuis Lyon en mars" onChange={(e) => setPhrase(e.target.value)} aria-label="Décris ton voyage" />
              <button disabled={busy} aria-label="Envoyer"><Icon d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" /></button>
            </form>
          </>
        ) : (
          <form className={styles.grid} onSubmit={(e) => { e.preventDefault(); run(f); }}>
            <Pick label="Départ" text={originText} setText={setOriginText} onPick={(code) => set({ origin: code })} />
            <div className={`${styles.seg} ${styles.wide}`} role="group" aria-label="Destination">
              <button type="button" aria-pressed={f.anywhere} onClick={() => set({ anywhere: true })}>N&apos;importe où</button>
              <button type="button" aria-pressed={!f.anywhere} onClick={() => set({ anywhere: false })}>Une destination</button>
            </div>
            {!f.anywhere && <Pick label="Destination" text={destText} setText={setDestText} onPick={(code) => set({ destination: code })} />}
            <label className={styles.field}><span>Mois</span>
              <select value={f.month} onChange={(e) => set({ month: e.target.value })}>
                <option value="">Peu importe</option>
                {f.month && !months.some((m) => m.value === f.month) && <option value={f.month}>{monthLabel(f.month)}</option>}
                {months.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
              </select>
            </label>
            <label className={styles.field}><span>Escales</span>
              <select value={f.stops} onChange={(e) => set({ stops: e.target.value })}>
                <option value="">Peu importe</option>
                <option value="0">Direct</option>
                <option value="1">1 max</option>
              </select>
            </label>
            <label className={styles.field}><span>Séjour</span>
              <select value={f.stay} onChange={(e) => set({ stay: e.target.value })}>
                <option value="">Peu importe</option>
                <option value="1-3">Week-end</option>
                <option value="4-7">1 semaine</option>
                <option value="8-15">2 semaines</option>
              </select>
            </label>
            <label className={styles.field}><span>Budget max (€)</span>
              <input type="number" inputMode="numeric" min="1" max="10000" placeholder="Peu importe" value={f.maxPrice} onChange={(e) => set({ maxPrice: e.target.value })} />
            </label>
            <label className={`${styles.switch} ${styles.wide}`}>
              <input type="checkbox" checked={f.weekend} onChange={(e) => set({ weekend: e.target.checked })} />
              <i aria-hidden="true" /> Départ le week-end uniquement
            </label>
            <button className={`${styles.go} ${styles.wide}`} disabled={busy}>{busy ? "Je cherche…" : "Trouver le moins cher"}</button>
          </form>
        )}

        <div ref={resultsRef} aria-live="polite" className={styles.results}>
          {note && <p className={styles.note}>{note}</p>}
          {busy && [0, 1, 2].map((n) => <div key={n} className={styles.skeleton} />)}
          {!busy && offers.length > 0 && <p className={styles.count}>{offers.length} vols, du moins cher au plus cher</p>}
          {!busy && offers.map((o) => (
            <div key={o.lien} className={styles.offerWrap}>
              <a href={o.lien} target="_blank" rel="noopener" className={styles.offer}>
              <Thumb code={o.destination} name={o.ville} className={styles.thumb} />
              <div className={styles.route}>
                {o.prix_eur === cheapest && <em>Le moins cher</em>}
                <strong>{o.ville}</strong>
                <span>{day(o.aller)}{o.retour ? ` → ${day(o.retour)}` : ""}</span>
                <div className={styles.tags}>
                  <b className={o.escales ? "" : styles.direct}>{o.escales ? `${o.escales} escale${o.escales > 1 ? "s" : ""}` : "Direct"}</b>
                  {o.duree_h ? <b>{o.duree_h} h</b> : null}
                </div>
              </div>
              <div className={styles.price}><small>dès</small><strong>{o.prix_eur} €</strong><Icon d="M5 12h14M13 6l6 6-6 6" /></div>
              </a>
              <button type="button" className={styles.fav} aria-pressed={favIds.includes(favId(lastSearch.current.origin, o))} aria-label={favIds.includes(favId(lastSearch.current.origin, o)) ? `Retirer ${o.ville} des favoris` : `Ajouter ${o.ville} aux favoris`} onClick={() => toggleFav(o)}>
                <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.1C1 8.8 2.6 5.5 5.9 5.5c1.9 0 3.2 1 4.1 2.3L12 10l2-2.2c.9-1.3 2.2-2.3 4.1-2.3 3.3 0 4.9 3.3 3.5 6.4C19.5 16.4 12 21 12 21z" /></svg>
              </button>
            </div>
          ))}
          {!busy && searched && !offers.length && !note && <p className={styles.note}>Aucun vol trouvé.</p>}
        </div>
      </div>
      <footer className={styles.foot}>HiFlight compare, la réservation se fait chez le partenaire.</footer>
    </section>
  );
}
