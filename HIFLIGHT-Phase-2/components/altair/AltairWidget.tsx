"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import AltairIcon from "./AltairIcon";
import { cityPhotoStyle, useCityPhoto } from "../CityPhoto";
import { loadFavs, onFavsChange, saveFavs, type TestFav } from "@/lib/test-favorites";
import { Choice, CityPick, type Option } from "./AltairFields";
import { COUNTRY_SEARCH, type CountrySearch } from "@/lib/country-search";
import { noteOpenedFlight } from "@/lib/trips";
import AltairServices from "./AltairServices";
import { endOfStay, suggested, type Service, type Trip } from "@/lib/altair-services";
import styles from "./altair.module.css";

type Place = { code: string; name: string; countryName?: string };
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const STOPS: Option[] = [{ value: "", label: "Peu importe" }, { value: "0", label: "Direct", detail: "Sans escale" }, { value: "1", label: "1 escale max" }];
const STAY: Option[] = [{ value: "", label: "Peu importe" }, { value: "1-3", label: "Week-end", detail: "1 à 3 nuits" }, { value: "4-7", label: "1 semaine", detail: "4 à 7 nuits" }, { value: "8-15", label: "2 semaines", detail: "8 à 15 nuits" }];
type Offer = { destination: string; ville: string; prix_eur: number; aller: string; retour?: string; escales: number; duree_h?: number; lien: string; meilleur?: boolean };
type Filters = { origin: string; destination: string; country?: string; oneWay?: boolean; anywhere: boolean; month: string; date?: string; stops: string; maxPrice: string; stay: string; weekend: boolean; pax?: string };
type Reply = { offres?: Offer[]; error?: string; info?: string; titre?: string; depart?: { code: string; name: string }; weekends?: { aller: string; retour: string; lien: string; ville?: string }[] };
type Understood = {
  origin?: string; destination?: string; anywhere?: boolean; month?: string; date?: string; stops?: number | null; max_price?: number | null; stay?: string; weekend?: boolean; one_way?: boolean; other_origin?: string; pax?: string;
  follow?: boolean; fresh?: boolean; widen?: boolean; any_stops?: boolean; shift?: number;
  services?: Service[]; service_only?: boolean; trips?: Trip[]; when?: { aller?: string; retour?: string; pax?: string }; country?: string;
  places?: { from?: Found | null; to?: (Found | null)[] };
};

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

const EMPTY: Filters = { origin: "", destination: "", anywhere: true, month: "", stops: "", maxPrice: "", stay: "", weekend: false };
const HELP: Record<string, string> = {
  booking: "Ta réservation se gère chez le partenaire où tu as payé : tout est dans son e-mail de confirmation (billet, modification, annulation). Pour une question sur HiFlight, écris à contact@hiflight.fr.",
  transport: "Je m'occupe des vols, des hôtels, des voitures et de l'eSIM, pas des trains, bus ou bateaux. Tu veux que je regarde un vol ?",
  visa: "Les formalités dépendent de ta nationalité et du pays : vérifie auprès du consulat ou de l'ambassade avant de réserver. Moi, je peux te trouver le vol : d'où pars-tu ?",
  weather: "Je ne donne pas la météo, mais je peux comparer les prix : donne-moi un mois et ta ville de départ.",
  luggage: "Le bagage inclus dépend de la compagnie et du tarif : il est indiqué au moment de réserver. Dis-moi ton trajet et je cherche le vol.",
  about: "Je suis Altaïr, l'assistant de HiFlight. Dis-moi par exemple « Lyon Rome en mai », « un hôtel à Marrakech du 10 au 17 mars » ou « n'importe où depuis Lille pour moins de 100 € ».",
};
const SORTS = [["best", "Meilleur"], ["price", "Moins cher"], ["fast", "Plus rapide"]] as const;
type Sort = (typeof SORTS)[number][0];
const score = (o: Offer) => o.prix_eur + (o.duree_h ?? 12) * 8 + o.escales * 20;
const travellers = (pax?: string) => {
  const [a, c, i] = [...(pax || "")].map(Number);
  return !pax || pax === "1" ? "" : [`${a} adulte${a > 1 ? "s" : ""}`, c ? `${c} enfant${c > 1 ? "s" : ""}` : "", i ? `${i} bébé${i > 1 ? "s" : ""}` : ""].filter(Boolean).join(", ");
};
/** Ce qu'Altaïr a compris, en une ligne : le client voit tout de suite si quelque chose cloche. */
function recap(x: Filters, from: string, to: string) {
  const stay = STAY.find((v) => v.value && v.value === x.stay)?.label.toLowerCase() || (x.stay ? `${x.stay.replace("-", " à ")} nuits` : "");
  return [
    `${from || "?"} → ${x.anywhere ? "n'importe où" : to || "?"}`, x.date ? `le ${shortDay(x.date)}` : x.month ? monthLabel(x.month) : "toutes dates", stay,
    x.oneWay ? "aller simple" : "", x.stops === "0" ? "direct" : x.stops === "1" ? "1 escale max" : "", x.maxPrice ? `${x.maxPrice} € max` : "", travellers(x.pax) && `${travellers(x.pax)} (prix par personne)`,
  ].filter(Boolean).join(" · ");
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
  const [titre, setTitre] = useState("");
  const [sort, setSort] = useState<Sort>("price");
  const [said, setSaid] = useState("");
  const [heard, setHeard] = useState("");
  const need = useRef<"origin" | "destination" | "service" | "">("");
  // Hôtel, voiture, eSIM : services demandés, voyage en cours et cartes affichées.
  const [cards, setCards] = useState<{ title: string; items: { service: Service; trip: Trip | null }[]; asked: boolean } | null>(null);
  const wanted = useRef<Service[]>([]);
  const trip = useRef<Trip | null>(null);
  const last = useRef<"service" | "">("");
  const destFR = useRef(false);
  // Numéro de la dernière demande : une réponse lente ne doit jamais écraser une demande plus récente.
  const turn = useRef(0);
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

  async function run(x: Filters, originName?: string, toName?: string) {
    shown.current = null;
    const mine = ++turn.current;
    setOffers([]); setWeekends([]); setInfo(""); setSearched(true); setCards(null);
    const asked = wanted.current;
    last.current = "";
    if (!x.origin) return setNote("Choisis ta ville de départ dans la liste, je m'occupe du reste.");
    if (!x.anywhere && !x.destination && !x.country) return setNote("Choisis ta destination dans la liste.");
    setBusy(true); setNote(""); need.current = "";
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
    if (x.pax && x.pax !== "1") q.set("pax", x.pax);
    try {
      const data = (await (await fetch(`/api/agent/?${q}`)).json()) as Reply;
      if (mine !== turn.current) return;
      if (data.depart) lastSearch.current = { origin: data.depart.code, originName: data.depart.name };
      setTitre(data.titre || "");
      setOffers(data.offres || []);
      const best = data.offres?.length ? data.offres.reduce((a, b) => (b.prix_eur < a.prix_eur ? b : a)) : null;
      const single = /^[A-Z]{3}$/.test(x.destination) && !x.country && !x.anywhere ? x.destination : "";
      paxRef.current = x.pax || "";
      // L'hôtel suit les dates demandées ; à défaut, celles du vol le moins cher s'il tombe dans le mois voulu.
      const days = !best ? {} : x.date && x.date !== best.aller ? { aller: x.date, retour: x.oneWay ? undefined : endOfStay(x.date, x.stay, x.stay === "4-7" ? "semaine" : "") || undefined } : x.month && !best.aller.startsWith(x.month) ? {} : { aller: best.aller, retour: best.retour };
      shown.current = best ? { code: best.destination, ville: best.ville, ...days } : single ? { code: single, ville: (toName || destText).replace(/\s*\([A-Z]{3}\)$/, ""), aller: x.date || data.weekends?.[0]?.aller, retour: x.date ? undefined : data.weekends?.[0]?.retour } : null;
      setInfo(data.info || "");
      setWeekends(data.weekends || []);
      if (!data.offres) setNote(data.error?.startsWith("Aucun tarif") ? "Je n'ai pas de prix récent pour cette recherche." + (data.weekends?.length ? " Regarde les prix en direct ci-dessous." : " Essaie un autre mois ou assouplis les filtres.") : data.error || "Recherche impossible.");
    } catch { if (mine === turn.current) setNote("Connexion impossible, réessaie."); }
    if (mine === turn.current) setBusy(false);
    void prepareServices(mine, asked);
  }

  /** Après un vol : hôtel, voiture et eSIM déjà réglés sur la ville et les dates du vol le moins cher. */
  const shown = useRef<{ code: string; ville: string; aller?: string; retour?: string } | null>(null);
  const paxRef = useRef("");
  async function prepareServices(mine: number, asked: Service[]) {
    const at = shown.current;
    if (mine !== turn.current || !at) return;
    let found: Found & { pays?: string } = { kind: "none" };
    try { found = (await (await fetch(`/api/places/?code=${at.code}`)).json()) as typeof found; } catch { /* la ville seule suffit */ }
    if (mine !== turn.current) return;
    trip.current = { ville: at.ville, pays: found.pays, paysCode: found.countryCode, aller: at.aller, retour: at.retour, pax: paxRef.current };
    wanted.current = [];
    setCards({ title: asked.length ? `Pour ton séjour · ${at.ville}` : `Complète ton voyage · ${at.ville}`, items: suggested(trip.current, asked).map((service) => ({ service, trip: trip.current })), asked: asked.length > 0 });
  }

  /** Demande d'hôtel, de voiture, d'eSIM ou de World Map sans vol. */
  function answerServices(u: Understood) {
    const services = u.services || [];
    const when = u.when || {};
    const places = services.every((s) => s === "map") ? [] : u.trips?.length ? u.trips : trip.current && !u.country ? [{ ...trip.current, ...(when.aller ? { aller: when.aller, retour: when.retour } : {}), ...(when.pax ? { pax: when.pax } : {}) }] : [];
    // Réponse à « dans quelle ville ? » : les dates déjà données sont gardées.
    const kept = need.current === "service" ? pendingWhen.current : {};
    const trips = places.map((x) => ({ ...x, aller: x.aller || kept.aller, retour: x.aller ? x.retour : kept.retour, pax: x.pax || kept.pax || f.pax }));
    setBusy(false); setPhrase("");
    wanted.current = services;
    last.current = "service";
    const needsCity = services.some((s) => s === "hotel" || s === "car");
    if (needsCity && !trips.length) {
      need.current = "service";
      pendingWhen.current = { ...kept, ...Object.fromEntries(Object.entries(when).filter(([, v]) => v)) };
      setNote(u.country ? `Dans quelle ville : ${u.country}, c'est grand !` : "Avec plaisir ! Dans quelle ville ?");
      phraseRef.current?.focus({ preventScroll: true });
      return;
    }
    need.current = "";
    if (trips.length) trip.current = trips[0];
    const items = services.flatMap((service): { service: Service; trip: Trip | null }[] => service === "map" ? [{ service, trip: null }] : service === "esim" ? [{ service, trip: trips[0] || null }] : trips.map((t) => ({ service, trip: t })));
    const days = trips[0]?.aller ? `${shortDay(trips[0].aller)}${trips[0].retour ? ` → ${shortDay(trips[0].retour)}` : ""}` : "";
    if (trips.length && !services.every((s) => s === "map")) setHeard([u.country || trips.map((t) => t.ville).join(", "), days, travellers(trips[0].pax)].filter(Boolean).join(" · "));
    setCards({ title: u.country && trips.length > 1 ? "Choisis ta ville" : "Tout est prêt, tu n'as plus qu'à choisir", items, asked: true });
  }
  const pendingWhen = useRef<{ aller?: string; retour?: string; pax?: string }>({});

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
    const chatting = !!f.origin || !!need.current || !!last.current;
    if (text.length < (chatting ? 2 : 3)) return setNote("Écris-moi où tu veux partir, par exemple : « un week-end pas cher depuis Montpellier en mars ».");
    const mine = ++turn.current;
    // « Merci », « et les bagages ? » : on répond sans effacer les vols déjà trouvés.
    const before = { offers, weekends, info, cards, searched, titre, heard };
    const answer = (message: string) => { setBusy(false); setPhrase(""); setOffers(before.offers); setWeekends(before.weekends); setInfo(before.info); setCards(before.cards); setSearched(before.searched); setHeard(""); setNote(message); };
    if (chatting && /^(?:ok|okay|oui|ouais|non|d'accord|dac|super|top|cool|parfait|g[ée]nial|nickel|bien|👍|🙏|❤️)[\s!.]*$/iu.test(text)) { setSaid(text); return answer(need.current === "origin" ? "Dis-moi juste de quelle ville tu pars." : need.current ? "Dis-moi juste la ville." : "Parfait ! Une autre date, un hôtel, une voiture ? Dis-moi."); }
    setBusy(true); setNote(""); setInfo(""); setOffers([]); setWeekends([]); setSearched(false); setSaid(text); setHeard(""); setCards(null);
    let u: Understood | null = null;
    try {
      const response = await fetch("/api/agent/understand/", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text, ...(chatting ? { context: { need: need.current, destFR: destFR.current, services: wanted.current, last: last.current } } : {}) }) });
      if (mine !== turn.current) return;
      if (response.ok) u = (await response.json()) as Understood;
      else if (response.status === 422) {
        const { error: kind, topic } = (await response.json().catch(() => ({}))) as { error?: string; topic?: string };
        if (kind === "help" && topic && HELP[topic]) return answer(HELP[topic]);
        if (kind === "smalltalk" && chatting) return answer(/merci|top|super|parfait|genial|cool/i.test(text) ? "Avec plaisir ! Une autre date, un hôtel, une voiture ? Dis-moi." : "Je suis là ! Dis-moi ce que tu veux changer : la date, la ville, les escales…");
        setBusy(false);
        return setNote(kind === "smalltalk"
          ? "Salut ! Dis-moi d'où tu pars et où tu veux aller, par exemple : « Montpellier vers Oran le 27 décembre »."
          : "Je n'ai reconnu aucune ville dans ta phrase. Essaie par exemple : « Paris Alger en mars » ou « Lyon vers Rome direct ».");
      }
      else if (response.status === 400) { setBusy(false); return setNote("Écris-moi où tu veux partir, par exemple : « Lyon Rome en mai »."); }
      else if (response.status === 429) { setBusy(false); return setNote("Je reprends mon souffle, réessaie dans une minute."); }
    } catch { /* message ci-dessous */ }
    if (mine !== turn.current) return;
    if (!u) {
      setBusy(false);
      return setNote("Je n'ai pas compris. Dis-le-moi plus simplement, par exemple « Lyon vers Rome en mai », ou passe par « Je remplis ».");
    }
    if (u.service_only) return answerServices(u);
    if (u.services?.length) wanted.current = u.services;
    else if (last.current === "service") wanted.current = [];
    // Suite de conversation : on part de la recherche précédente et on ne change que ce qui vient d'être dit.
    const keep = !!u.follow && !u.fresh;
    const base: Filters = keep ? { ...f } : { ...EMPTY, ...(u.follow || !u.origin ? { origin: f.origin } : {}), pax: f.pax };
    const wantsPlace = !u.anywhere && !!(u.destination || "").trim();
    const destParts = wantsPlace ? (u.destination || "").split(",").map((x) => x.trim()).filter(Boolean).slice(0, 6) : [];
    const [fromFound, ...toFounds] = await Promise.all([
      u.places?.from || findPlace(u.origin || "", true),
      ...destParts.map((d, i) => u!.places?.to?.[i] || findPlace(d)),
    ]);
    if (mine !== turn.current) return;
    const from = fromFound.kind === "city" && fromFound.code ? { name: fromFound.name || fromFound.code, code: fromFound.code } : null;
    const cities = toFounds.filter((x) => x.kind === "city" && x.code);
    const countries = toFounds.filter((x) => x.kind === "country" && x.countryCode);
    const next: Filters = { ...base };
    let fromName = keep || !u.origin ? originText.replace(/\s*\([A-Z]{3}\)$/, "") : "";
    let toName = keep ? destText.replace(/\s*\([A-Z]{3}\)$/, "") : "";
    if (from) { next.origin = from.code; fromName = from.name; }
    else if (u.origin) { next.origin = ""; fromName = ""; }
    if (wantsPlace) {
      next.anywhere = false;
      next.destination = [...new Set(cities.map((x) => x.code))].join(",");
      next.country = [...new Set(countries.flatMap((x) => (x.countryCode || "").split(",")))].join(",");
      toName = [...countries, ...cities].map((x) => x.name).join(", ");
      destFR.current = cities.length > 0 && cities.every((x) => x.countryCode === "FR");
    } else if (u.anywhere) { next.anywhere = true; next.destination = ""; next.country = ""; toName = ""; destFR.current = false; }
    if (u.widen) { next.month = ""; next.date = ""; next.stay = ""; next.weekend = false; }
    if (u.date) { next.date = u.date; next.month = u.date.slice(0, 7); }
    else if (u.month) { next.month = u.month; next.date = ""; }
    else if (u.shift) {
      const d = new Date(`${next.month || new Date().toISOString().slice(0, 7)}-15T12:00:00Z`);
      d.setUTCMonth(d.getUTCMonth() + u.shift);
      const today = new Date().toISOString().slice(0, 7);
      next.month = d.toISOString().slice(0, 7) < today ? today : d.toISOString().slice(0, 7); next.date = "";
    }
    if (u.stops === 0 || u.stops === 1) next.stops = String(u.stops);
    if (u.any_stops) next.stops = "";
    if (u.max_price) next.maxPrice = String(u.max_price);
    if (u.stay) { next.stay = u.stay; next.weekend = false; }
    if (u.weekend) next.weekend = true;
    if (u.one_way) next.oneWay = true;
    if (u.pax) next.pax = u.pax;
    setF(next);
    setOriginText(next.origin ? `${fromName} (${next.origin})` : "");
    setDestText(next.country || next.destination.includes(",") || !next.destination ? toName : `${toName} (${next.destination})`);
    setPhrase("");
    setHeard(recap(next, fromName, toName));
    const stop = (message: string, missing: "origin" | "destination") => { need.current = missing; setBusy(false); setNote(message); phraseRef.current?.focus({ preventScroll: true }); };
    if (wantsPlace && !cities.length && !countries.length) return stop(`Je ne connais pas « ${u.destination} ». Donne-moi une autre ville, un pays ou une région.`, "destination");
    if (!next.origin) return stop(u.origin ? `Je ne trouve pas « ${u.origin} ». De quelle ville pars-tu ?` : "C'est noté ! De quelle ville pars-tu ?", "origin");
    if (next.destination && next.destination === next.origin) return stop("Ton départ et ta destination sont la même ville. Où veux-tu aller ?", "destination");
    if (!next.anywhere && !next.destination && !next.country) return stop("C'est noté ! Où veux-tu aller ? Une ville, un pays, ou « n'importe où ».", "destination");
    await run(next, fromName, toName);
    if (mine + 1 !== turn.current) return;
    const missed = destParts.filter((_, i) => toFounds[i]?.kind === "none");
    const notes = [
      ...(u.other_origin ? [`Je cherche au départ de ${fromName}. Pour ${u.other_origin}, écris « et depuis ${u.other_origin} ».`] : []),
      ...toFounds.filter((x) => x.near && x.name).map((x) => `Pas d'aéroport à ${x.near} : voici les vols vers ${x.name}, le plus proche.`),
      ...(missed.length ? [`Je n'ai pas reconnu ${missed.map((x) => `« ${x} »`).join(", ")}.`] : []),
    ];
    if (notes.length) setInfo((old) => [...notes, old].filter(Boolean).join(" "));
  }

  if (pathname?.startsWith("/assistant")) return null;

  const Icon = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
  const cheapest = offers.length ? Math.min(...offers.map((o) => o.prix_eur)) : 0;
  const nearest = info.includes("séjours les plus proches") || (!!f.date && !!info);
  // Le tri n'a de sens que s'il y a de quoi comparer ; sinon on garde l'ordre du moteur.
  const canSort = offers.length > 2 && new Set(offers.map((o) => `${o.escales}|${o.duree_h}`)).size > 1;
  const listed = !canSort || (sort === "price" && nearest) ? offers : [...offers].sort((a, b) => sort === "best" ? score(a) - score(b) : sort === "fast" ? (a.duree_h ?? 99) - (b.duree_h ?? 99) || a.prix_eur - b.prix_eur : a.prix_eur - b.prix_eur);
  // Suites proposées en un geste, selon ce qui n'est pas déjà demandé.
  const nextMonth = months[2]?.value || "";
  const ideas = [
    ...(f.stops !== "0" ? ["Direct seulement"] : ["Avec escale"]),
    ...(f.stay !== "1-3" ? ["Un week-end"] : ["Une semaine"]),
    ...(f.month || f.date ? ["Toutes les dates"] : nextMonth ? [`En ${new Date(`${nextMonth}-01T12:00:00`).toLocaleDateString("fr-FR", { month: "long" })}`] : []),
    ...(!f.anywhere ? ["N'importe où"] : []),
    ...(f.origin !== "PAR" && f.destination !== "PAR" ? ["Et depuis Paris ?"] : []),
  ].slice(0, 4);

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
          <small><i /> Ton assistant voyage · prix indicatifs</small>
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
              <p>Je suis <b>Altaïr</b>, je peux t&apos;aider à trouver le meilleur vol. Dis-moi où et quand tu veux partir ! Je m&apos;occupe aussi de l&apos;hôtel, de la voiture et de l&apos;eSIM.</p>
            </div>
            {said && (
              <div className={styles.talk}>
                <p className={styles.me}>{said}</p>
                {heard && <p className={styles.heard}>{heard}</p>}
              </div>
            )}
            <form className={styles.composer} onSubmit={(e) => { e.preventDefault(); ask(); }}>
              <textarea ref={phraseRef} rows={1} value={phrase} maxLength={240} placeholder={f.origin && said ? "Et ensuite ? « en mars », « plutôt Rome »…" : "Ex. : week-end depuis Lyon en mars"} aria-label="Décris ton voyage" enterKeyHint="send"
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
          {!busy && cards?.asked && <AltairServices title={cards.title} items={cards.items} onGo={() => setOpen(false)} />}
          {note && <p className={styles.note}>{note}</p>}
          {!busy && info && <p className={styles.info}>{info}</p>}
          {busy && [0, 1, 2].map((n) => <div key={n} className={styles.skeleton} />)}
          {!busy && weekends.length > 0 && (
            <div className={styles.weekends}>
              <p className={styles.count}>{titre || "Voir les prix en direct"}</p>
              <div>{weekends.map((w) => <a key={w.lien} href={w.lien} target="_blank" rel="noopener">{w.ville ? `${w.ville}, ` : ""}{day(w.aller)}{w.retour ? ` → ${day(w.retour)}` : ""}</a>)}</div>
            </div>
          )}
          {!busy && canSort && (
            <div className={styles.sorts} role="group" aria-label="Trier les vols">
              {SORTS.map(([value, label]) => <button key={value} type="button" aria-pressed={sort === value} onClick={() => setSort(value)}>{label}</button>)}
            </div>
          )}
          {!busy && offers.length > 0 && (sort === "price" || !canSort) && <p className={styles.count}>{info.includes("séjours les plus proches") ? `${offers.length} séjour${offers.length > 1 ? "s" : ""}, du plus proche de ta demande au plus éloigné` : f.anywhere ? `${offers.length} destination${offers.length > 1 ? "s" : ""}, de la moins chère à la plus chère` : (f.country || f.destination.includes(",")) && !(f.date && info) ? `${offers.length} vol${offers.length > 1 ? "s" : ""}, du moins cher au plus cher` : offers.length === 1 ? "1 date trouvée": f.date && info ? `${offers.length} date${offers.length > 1 ? "s" : ""}, de la plus proche à la plus éloignée` : `${offers.length} date${offers.length > 1 ? "s" : ""}, de la moins chère à la plus chère`}</p>}
          {!busy && listed.map((o, i) => (
            <div key={`${o.destination}-${o.aller}-${o.retour || ""}-${i}`} className={styles.offerWrap} style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}>
              <a href={o.lien} target="_blank" rel="noopener" className={styles.offer}
                onClick={() => noteOpenedFlight([{ fromCode: lastSearch.current.origin, from: lastSearch.current.originName, toCode: o.destination, to: o.ville, depart: o.aller, back: o.retour, price: o.prix_eur }])}>
              <Thumb code={o.destination} name={o.ville} className={styles.thumb} />
              <div className={styles.route}>
                {o.prix_eur === cheapest ? <em>Le moins cher</em> : o.meilleur ? <em className={styles.best}>Meilleur choix</em> : null}
                <strong>{o.ville}</strong>
                <span>{day(o.aller)}{o.retour ? ` → ${day(o.retour)}` : ""}</span>
                <div className={styles.tags}>
                  <b className={o.escales ? "" : styles.direct}>{o.escales ? `${o.escales} escale${o.escales > 1 ? "s" : ""}` : "Direct"}</b>
                  {o.duree_h ? <b>{hours(o.duree_h)}</b> : null}
                </div>
              </div>
              <div className={styles.price}><small>dès</small><strong>{o.prix_eur} €</strong><Icon d="M5 12h14M13 6l6 6-6 6" /></div>
              </a>
              <button type="button" className={styles.fav} aria-pressed={favIds.includes(favId(lastSearch.current.origin, o))} aria-label={favIds.includes(favId(lastSearch.current.origin, o)) ? `Retirer ${o.ville} des favoris` : `Ajouter ${o.ville} aux favoris`} onClick={() => toggleFav(o)}>
                <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.1C1 8.8 2.6 5.5 5.9 5.5c1.9 0 3.2 1 4.1 2.3L12 10l2-2.2c.9-1.3 2.2-2.3 4.1-2.3 3.3 0 4.9 3.3 3.5 6.4C19.5 16.4 12 21 12 21z" /></svg>
              </button>
            </div>
          ))}
          {!busy && cards && !cards.asked && <AltairServices title={cards.title} items={cards.items} onGo={() => setOpen(false)} />}
          {!busy && !cards && !searched && !note && !said && (
            <div className={styles.chips} role="group" aria-label="Autres services">
              {["Un hôtel", "Une voiture", "Une eSIM", "Ma World Map"].map((t) => <button key={t} type="button" onClick={() => { setMode("phrase"); void ask(t); }}>{t}</button>)}
            </div>
          )}
          {!busy && !searched && mode === "phrase" && cards?.asked && trip.current && (
            <div className={styles.chips} role="group" aria-label="Continuer">
              {([["hotel", "Et un hôtel ?"], ["car", "Et une voiture ?"], ["esim", "Et une eSIM ?"]] as const).filter(([s]) => !cards.items.some((x) => x.service === s)).map(([, t]) => <button key={t} type="button" onClick={() => void ask(t)}>{t}</button>)}
              <button type="button" onClick={() => void ask(`Un vol vers ${trip.current?.ville}`)}>Voir les vols</button>
            </div>
          )}
          {!busy && searched && !offers.length && !note && <p className={styles.note}>Aucun vol trouvé.</p>}
          {!busy && searched && !offers.length && (f.stops || f.maxPrice || f.stay || f.weekend || f.month) && f.origin && (
            <button type="button" className={styles.relax} onClick={() => { const next = { ...f, stops: "", maxPrice: "", stay: "", weekend: false, month: "", date: "" }; setF(next); void run(next); }}>
              Relancer sans les filtres
            </button>
          )}
          {!busy && searched && mode === "phrase" && !!f.origin && (offers.length > 0 || weekends.length > 0) && (
            <div className={styles.chips} role="group" aria-label="Affiner la recherche">
              {ideas.map((t) => <button key={t} type="button" onClick={() => void ask(t)}>{t}</button>)}
            </div>
          )}
        </div>
      </div>
      <footer className={styles.foot}>HiFlight compare, la réservation se fait chez le partenaire.</footer>
    </section>
  );
}
