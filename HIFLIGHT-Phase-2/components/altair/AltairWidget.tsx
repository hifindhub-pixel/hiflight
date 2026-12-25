"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import AltairIcon from "./AltairIcon";
import { cityPhotoStyle, useCityPhoto } from "../CityPhoto";
import { loadFavs, onFavsChange, saveFavs, type TestFav } from "@/lib/test-favorites";
import { Choice, CityPick, type Option } from "./AltairFields";
import { COUNTRY_SEARCH, type CountrySearch } from "@/lib/country-search";
import { noteOpenedFlight } from "@/lib/trips";
import styles from "./altair.module.css";

type Place = { code: string; name: string; countryName?: string };
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const STOPS: Option[] = [{ value: "", label: "Peu importe" }, { value: "0", label: "Direct", detail: "Sans escale" }, { value: "1", label: "1 escale max" }];
const STAY: Option[] = [{ value: "", label: "Peu importe" }, { value: "1-3", label: "Week-end", detail: "1 à 3 nuits" }, { value: "4-7", label: "1 semaine", detail: "4 à 7 nuits" }, { value: "8-15", label: "2 semaines", detail: "8 à 15 nuits" }];
type Offer = { destination: string; ville: string; prix_eur: number; aller: string; retour?: string; escales: number; duree_h?: number; lien: string };
type Filters = { origin: string; destination: string; country?: string; oneWay?: boolean; anywhere: boolean; month: string; date?: string; stops: string; maxPrice: string; stay: string; weekend: boolean };

const day = (iso: string) => new Intl.DateTimeFormat("fr-FR", { weekday: "short", day: "numeric", month: "short" }).format(new Date(`${iso}T12:00:00`));
function Thumb({ code, name, className }: { code: string; name: string; className: string }) {
  const photo = useCityPhoto(code, name);
  return <span className={className} style={cityPhotoStyle(photo)} aria-hidden="true" />;
}
const favId = (origin: string, o: Offer) => `${origin}-${o.destination}-${o.aller}`;
const hours = (h?: number) => (h ? `${Math.floor(h)} h${Math.round((h % 1) * 60) ? ` ${String(Math.round((h % 1) * 60)).padStart(2, "0")}` : ""}` : "");
const shortDay = (iso: string) => new Intl.DateTimeFormat("fr-FR", { weekday: "short", day: "numeric", month: "short" }).format(new Date(`${iso}T12:00:00`));
const monthLabel = (value: string) => new Date(`${value}-01T12:00:00`).toLocaleDateString("fr-FR", { month: "long", year: "numeric" });

type Found = { kind: "city" | "country" | "none"; name?: string; code?: string; countryCode?: string; near?: string };
/** Reconnaît une ville ou un pays (accents, anglais, fautes de frappe, surnoms) : « Médine », « Algérie », « New-York »… */
async function findPlace(query: string, cityOnly = false): Promise<Found> {
  if (!query) return { kind: "none" };
  try {
    const found = (await (await fetch(`/api/places/?q=${encodeURIComponent(query)}${cityOnly ? "&cityOnly=1" : ""}`)).json()) as Found;
    if (found.kind !== "none") return found;
  } catch { /* repli ci-dessous */ }
  try {
    const data = (await (await fetch(`/api/cities/?mode=flight&q=${encodeURIComponent(query)}`)).json()) as { cities?: Place[] };
    const c = (data.cities || []).find((x) => x.code);
    if (c) return { kind: "city", name: c.name, code: c.code };
  } catch { /* rien trouvé */ }
  return { kind: "none" };
}

export default function AltairWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"phrase" | "champs">("champs");
  const [searched, setSearched] = useState(false);
  const [phrase, setPhrase] = useState("");
  const [originText, setOriginText] = useState("");
  const [destText, setDestText] = useState("");
  const [f, setF] = useState<Filters>({ origin: "", destination: "", anywhere: true, month: "", stops: "", maxPrice: "", stay: "", weekend: false });
  const resultsRef = useRef<HTMLDivElement>(null);
  const phraseRef = useRef<HTMLTextAreaElement>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [info, setInfo] = useState("");
  const [offers, setOffers] = useState<Offer[]>([]);
  const [weekends, setWeekends] = useState<{ aller: string; retour: string; lien: string; ville?: string }[]>([]);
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
    const el = phraseRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }, [phrase, mode, open]);

  useEffect(() => {
    if (offers.length || note) resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [offers, note]);

  useEffect(() => {
    const now = new Date();
    setMonths(Array.from({ length: 12 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
      const value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      return { value, label: monthLabel(value) };
    }));
  }, []);

  const monthOptions: Option[] = [
    { value: "", label: "Peu importe", detail: "Tous les mois", group: "Flexible" },
    ...(f.month && !months.some((m) => m.value === f.month) ? [{ value: f.month, label: cap(monthLabel(f.month)), group: "Autre" }] : []),
    ...months.map((m) => ({ value: m.value, label: cap(new Date(`${m.value}-01T12:00:00`).toLocaleDateString("fr-FR", { month: "long" })), group: m.value.slice(0, 4) })),
  ];
  const set = (patch: Partial<Filters>) => setF((old) => ({ ...old, ...patch }));

  async function run(x: Filters, originName?: string) {
    setOffers([]); setWeekends([]); setInfo(""); setSearched(true);
    if (!x.origin) return setNote("Choisis ta ville de départ dans la liste, je m'occupe du reste.");
    if (!x.anywhere && !x.destination && !x.country) return setNote("Choisis ta destination dans la liste.");
    setBusy(true); setNote("");
    lastSearch.current = { origin: x.origin, originName: originName || originText.replace(/\s*\([A-Z]{3}\)$/, "") };
    const q = new URLSearchParams({ origin: x.origin, sort: "price" });
    if (!x.anywhere) { if (x.country) q.set("country", x.country); if (x.destination) q.set("destination", x.destination); }
    if (x.oneWay) q.set("oneWay", "true");
    if (x.date) q.set("date", x.date);
    else if (x.month) q.set("month", x.month);
    if (x.stops) q.set("stops", x.stops);
    if (x.maxPrice) q.set("maxPrice", x.maxPrice);
    if (x.stay) { const [a, b] = x.stay.split("-"); q.set("minNights", a); q.set("maxNights", b); }
    if (x.weekend) q.set("weekend", "true");
    try {
      const data = (await (await fetch(`/api/agent/?${q}`)).json()) as { offres?: Offer[]; error?: string; info?: string; weekends?: { aller: string; retour: string; lien: string; ville?: string }[] };
      setOffers(data.offres || []);
      setInfo(data.info || "");
      setWeekends(data.weekends || []);
      if (!data.offres) setNote(data.error?.startsWith("Aucun tarif") ? "Je n'ai pas de prix récent pour cette recherche." + (data.weekends?.length ? " Regarde les prix en direct ci-dessous." : " Essaie un autre mois ou assouplis les filtres.") : data.error || "Recherche impossible.");
    } catch { setNote("Connexion impossible, réessaie."); }
    setBusy(false);
  }

  /** Nom tapé sans choisir dans la liste (« Thaïlande » puis Rechercher) : on le reconnaît quand même. */
  async function submitFields() {
    const next = { ...f };
    const typed = (t: string) => t.replace(/\([^)]*\)/g, "").trim();
    let originName: string | undefined;
    if ((!next.origin && typed(originText)) || (!next.anywhere && !next.destination && !next.country && typed(destText))) {
      setBusy(true);
      const [from, to] = await Promise.all([
        next.origin ? null : findPlace(typed(originText), true),
        next.anywhere || next.destination || next.country ? null : findPlace(typed(destText)),
      ]);
      if (from?.kind === "city" && from.code) { next.origin = from.code; originName = from.name; setOriginText(`${from.name} (${from.code})`); }
      if (to?.kind === "city" && to.code) { next.destination = to.code; setDestText(`${to.name} (${to.code})`); }
      if (to?.kind === "country" && to.countryCode) { next.country = to.countryCode; setDestText(to.name || destText); }
      setBusy(false);
      setF(next);
    }
    await run(next, originName);
  }

  // Pays entier choisi dans la barre de recherche principale : Altaïr s'ouvre avec les villes du pays et leurs prix.
  const runRef = useRef(run);
  runRef.current = run;
  useEffect(() => {
    const onCountry = (event: Event) => {
      const d = (event as CustomEvent<CountrySearch>).detail;
      if (!d?.origin || !d.country) return;
      const next: Filters = { origin: d.origin, destination: "", country: d.country, oneWay: d.oneWay, anywhere: false, month: d.date?.slice(0, 7) || "", date: d.date || "", stops: d.direct ? "0" : "", maxPrice: "", stay: d.stay || "", weekend: false };
      setOpen(true); setMode("champs"); setF(next);
      setOriginText(`${d.originName} (${d.origin})`); setDestText(d.countryName);
      void runRef.current(next, d.originName);
    };
    window.addEventListener(COUNTRY_SEARCH, onCountry);
    return () => window.removeEventListener(COUNTRY_SEARCH, onCountry);
  }, []);

  async function ask(override?: string) {
    const text = (override ?? phrase).trim();
    if (override) setPhrase(override);
    if (text.length < 3) return setNote("Écris-moi où tu veux partir, par exemple : « un week-end pas cher depuis Montpellier en mars ».");
    setBusy(true); setNote(""); setInfo(""); setOffers([]); setWeekends([]); setSearched(true);
    let understood: { origin?: string; destination?: string; anywhere?: boolean; month?: string; date?: string; stops?: number | null; max_price?: number | null; stay?: string; weekend?: boolean; one_way?: boolean; other_origin?: string } | null = null;
    try {
      const response = await fetch("/api/agent/understand/", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text }) });
      if (response.ok) understood = await response.json();
      else if (response.status === 422) {
        const kind = ((await response.json().catch(() => ({}))) as { error?: string }).error;
        setBusy(false);
        return setNote(kind === "smalltalk"
          ? "Salut ! Dis-moi d'où tu pars et où tu veux aller, par exemple : « Montpellier vers Oran le 27 décembre »."
          : "Je n'ai reconnu aucune ville dans ta phrase. Essaie par exemple : « Paris Alger en mars » ou « Lyon vers Rome direct ».");
      }
      else if (response.status === 429) { setBusy(false); return setNote("Je reprends mon souffle, réessaie dans une minute."); }
    } catch { /* retour aux champs */ }
    if (!understood) {
      setBusy(false);
      setMode("champs");
      return setNote("Je n'arrive pas à comprendre ta phrase pour l'instant. Remplis les champs, c'est tout aussi rapide !");
    }
    const wantsPlace0 = !understood.anywhere && !!(understood.destination || "").trim();
    const destParts = wantsPlace0 ? (understood.destination || "").split(",").map((x) => x.trim()).filter(Boolean).slice(0, 6) : [];
    const [fromFound, ...toFounds] = await Promise.all([findPlace(understood.origin || "", true), ...destParts.map((d) => findPlace(d))]);
    const from = fromFound.kind === "city" && fromFound.code ? { name: fromFound.name || fromFound.code, code: fromFound.code } : null;
    const cityDests = toFounds.filter((x) => x.kind === "city" && x.code) as Found[];
    const countryFounds = toFounds.filter((x) => x.kind === "country" && x.countryCode);
    const to = cityDests.length ? { name: cityDests.map((x) => x.name).join(", "), code: [...new Set(cityDests.map((x) => x.code))].join(",") } : null;
    const country = [...new Set(countryFounds.flatMap((x) => (x.countryCode || "").split(",")))].join(",");
    const missed = destParts.filter((_, i) => toFounds[i]?.kind === "none");
    const nears = toFounds.filter((x) => x.near && x.name);
    const wantsPlace = !understood.anywhere && !!(understood.destination || "").trim();
    const next: Filters = {
      origin: from?.code || "", destination: to?.code || "", country, oneWay: !!understood.one_way, anywhere: !wantsPlace,
      month: understood.month || "", date: understood.date || "", stops: understood.stops === 0 || understood.stops === 1 ? String(understood.stops) : "",
      maxPrice: understood.max_price ? String(understood.max_price) : "", stay: understood.stay || "", weekend: !!understood.weekend,
    };
    setF(next);
    setOriginText(from ? `${from.name} (${from.code})` : "");
    setDestText(country ? [...countryFounds, ...cityDests].map((x) => x.name).join(", ") : to ? `${to.name} (${to.code})` : "");
    setBusy(false);
    if (!from) setMode("champs");
    if (!from) {
      // On amène directement le curseur dans le champ Départ (il peut être hors de vue en haut du panneau).
      setTimeout(() => { const input = document.querySelector<HTMLInputElement>('section[aria-label="Assistant vols HiFlight"] form input'); input?.scrollIntoView({ block: "center", behavior: "smooth" }); input?.focus({ preventScroll: true }); }, 80);
      return setNote("J'ai bien noté ta recherche, il me manque seulement ta ville de départ : indique-la dans le champ Départ.");
    }
    if (to && !to.code.includes(",") && to.code === from?.code) {
      setMode("champs"); setF({ ...next, anywhere: false });
      return setNote("Ton départ et ta destination sont la même ville. Change l'une des deux ci-dessous.");
    }
    if (wantsPlace && !to && !country) {
      setMode("champs"); setF({ ...next, anywhere: false });
      return setNote(`Je ne trouve pas la destination « ${understood.destination} ». Choisis-la dans la liste ci-dessous.`);
    }
    await run(next, from.name);
    const notes = [
      ...(understood.other_origin ? [`Je cherche au départ de ${from.name} ; pour ${understood.other_origin}, relance une recherche.`] : []),
      ...nears.map((x) => `Pas d'aéroport à ${x.near} : voici les vols vers ${x.name}, le plus proche.`),
      ...(missed.length ? [`Je n'ai pas reconnu ${missed.map((x) => `« ${x} »`).join(", ")}.`] : []),
    ];
    if (notes.length) setInfo((old) => [...notes, old].filter(Boolean).join(" "));
  }

  if (pathname?.startsWith("/assistant")) return null;

  const Icon = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
  const cheapest = offers.length ? Math.min(...offers.map((o) => o.prix_eur)) : 0;

  if (!open) {
    return (
      <div className={styles.fab}>
        <div className={styles.bubble} onClick={() => setOpen(true)}>Je suis Altaïr, je peux t&apos;aider à trouver le meilleur vol<span className={styles.dot} /></div>
        <button className={styles.button} onClick={() => setOpen(true)} aria-label="Ouvrir l'assistant vols"><AltairIcon size={58} /></button>
      </div>
    );
  }

  return (
    <section className={styles.panel} aria-label="Assistant vols HiFlight" onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}>
      <header className={styles.head}>
        <span className={styles.avatar}><AltairIcon size={44} /></span>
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
              <span className={styles.mini}><AltairIcon size={30} /></span>
              <p>Je suis <b>Altaïr</b>, je peux t&apos;aider à trouver le meilleur vol. Dis-moi où et quand tu veux partir !</p>
            </div>
            <form className={styles.composer} onSubmit={(e) => { e.preventDefault(); ask(); }}>
              <textarea ref={phraseRef} rows={1} value={phrase} maxLength={240} placeholder="Ex. : week-end depuis Lyon en mars" aria-label="Décris ton voyage" enterKeyHint="send"
                onChange={(e) => setPhrase(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); ask(); } }} />
              <button disabled={busy} aria-label="Envoyer"><Icon d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" /></button>
            </form>
          </>
        ) : (
          <form className={styles.grid} onSubmit={(e) => { e.preventDefault(); void submitFields(); }}>
            <CityPick label="Départ" text={originText} setText={setOriginText} code={f.origin} onPick={(code) => set({ origin: code })} />
            <div className={`${styles.seg} ${styles.wide}`} role="group" aria-label="Destination">
              <button type="button" aria-pressed={f.anywhere} onClick={() => set({ anywhere: true })}>N&apos;importe où</button>
              <button type="button" aria-pressed={!f.anywhere} onClick={() => set({ anywhere: false })}>Une destination</button>
            </div>
            {!f.anywhere && <CityPick label="Destination" text={destText} setText={setDestText} countries code={f.country ? "Pays" : f.destination} onPick={(code, _name, country) => set({ destination: code, country: country || "" })} />}
            <Choice label="Mois" grid value={f.month} onChange={(v) => set({ month: v, date: "" })} options={monthOptions} />
            <Choice label="Escales" value={f.stops} onChange={(v) => set({ stops: v })} options={STOPS} />
            <Choice label="Séjour" value={f.stay} onChange={(v) => set({ stay: v })} options={STAY} />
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
          {!busy && info && <p className={styles.info}>{info}</p>}
          {busy && [0, 1, 2].map((n) => <div key={n} className={styles.skeleton} />)}
          {!busy && weekends.length > 0 && (
            <div className={styles.weekends}>
              <p className={styles.count}>{weekends[0].ville ? "Voir les prix en direct" : "Tes week-ends, prix en direct"}</p>
              <div>{weekends.map((w) => <a key={w.lien} href={w.lien} target="_blank" rel="noopener">{w.ville ? `${w.ville}, ` : ""}{day(w.aller)}{w.retour ? ` → ${day(w.retour)}` : ""}</a>)}</div>
            </div>
          )}
          {!busy && offers.length > 0 && <p className={styles.count}>{info.includes("séjours les plus proches") ? `${offers.length} séjour${offers.length > 1 ? "s" : ""}, du plus proche de ta demande au plus éloigné` : f.anywhere ? `${offers.length} destination${offers.length > 1 ? "s" : ""}, de la moins chère à la plus chère` : (f.country || f.destination.includes(",")) && !(f.date && info) ? `${offers.length} vol${offers.length > 1 ? "s" : ""}, du moins cher au plus cher` : f.date && info ? `${offers.length} date${offers.length > 1 ? "s" : ""}, de la plus proche à la plus éloignée` : `${offers.length} date${offers.length > 1 ? "s" : ""}, de la moins chère à la plus chère`}</p>}
          {!busy && offers.map((o, i) => (
            <div key={`${o.destination}-${o.aller}-${o.retour || ""}-${i}`} className={styles.offerWrap} style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}>
              <a href={o.lien} target="_blank" rel="noopener" className={styles.offer}
                onClick={() => noteOpenedFlight([{ fromCode: lastSearch.current.origin, from: lastSearch.current.originName, toCode: o.destination, to: o.ville, depart: o.aller, back: o.retour, price: o.prix_eur }])}>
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
          {!busy && searched && !offers.length && (f.stops || f.maxPrice || f.stay || f.weekend || f.month) && f.origin && (
            <button type="button" className={styles.relax} onClick={() => { const next = { ...f, stops: "", maxPrice: "", stay: "", weekend: false, month: "", date: "" }; setF(next); void run(next); }}>
              Relancer sans les filtres
            </button>
          )}
        </div>
      </div>
      <footer className={styles.foot}>HiFlight compare, la réservation se fait chez le partenaire.</footer>
    </section>
  );
}
