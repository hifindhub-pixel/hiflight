"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { airportCities } from "@/lib/airports";
import styles from "./altair.module.css";

export type Place = { id?: string; code: string; name: string; countryName?: string; type?: "city" | "airport" | "country"; countryCode?: string; distanceKm?: number; referenceCity?: string };

const popular: Place[] = airportCities.slice(0, 8).map((c) => ({ code: c.code, name: c.city, countryName: c.country, type: "city" }));

function useOutsideClose(ref: React.RefObject<HTMLElement | null>, close: () => void) {
  useEffect(() => {
    const onDown = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) close(); };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [ref, close]);
}

/** Champ ville / aéroport : même logique que la barre de recherche du site. */
export function CityPick({ label, text, setText, code, onPick, countries = false }: {
  label: string; text: string; setText: (v: string) => void; code: string; onPick: (code: string, name: string, countryCode?: string) => void; countries?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [matches, setMatches] = useState<Place[]>(popular);
  const [loading, setLoading] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const close = useRef(() => setOpen(false)).current;
  useOutsideClose(wrapRef, close);
  useEffect(() => { if (open) popRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [open]);

  const query = text.replace(/\([^)]*\)/g, "").trim();
  useEffect(() => {
    if (!open) return;
    if (query.length < 2) { setMatches(popular); setLoading(false); return; }
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/cities/?mode=flight&q=${encodeURIComponent(query)}${countries ? "&country=1" : ""}`, { signal: controller.signal });
        if (!res.ok) throw new Error("unavailable");
        const data = (await res.json()) as { cities?: Place[] };
        setMatches((data.cities || []).filter((c) => c.code || c.type === "country").slice(0, 8));
        setActive(0);
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return;
        const n = query.toLocaleLowerCase("fr-FR");
        setMatches(airportCities.filter((c) => `${c.city} ${c.country} ${c.code}`.toLocaleLowerCase("fr-FR").includes(n)).slice(0, 8).map((c) => ({ code: c.code, name: c.city, countryName: c.country, type: "city" as const })));
      } finally { if (!controller.signal.aborted) setLoading(false); }
    }, 220);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [open, query, countries]);

  function choose(p: Place) { if (p.type === "country") { onPick("", p.name, p.countryCode); setText(p.name); } else { onPick(p.code, p.name); setText(`${p.name} (${p.code})`); } setOpen(false); setActive(0); }
  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") { e.preventDefault(); if (!open) setOpen(true); else setActive((a) => Math.min(a + 1, matches.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    else if (e.key === "Enter" && open && matches[active] && !loading) { e.preventDefault(); choose(matches[active]); }
    else if (e.key === "Escape" && open) { e.stopPropagation(); setOpen(false); }
  }
  const listId = `altair-city-${label}`;

  return (
    <div className={`${styles.field} ${styles.wide}`} ref={wrapRef}>
      <span>{label}</span>
      <div className={styles.inputWrap}>
        <input
          value={text} autoComplete="off" placeholder={countries ? "Pays, ville ou aéroport" : "Ville ou aéroport"} role="combobox" aria-label={label}
          aria-expanded={open} aria-autocomplete="list" aria-controls={listId}
          onFocus={() => setOpen(true)} onKeyDown={onKeyDown}
          onChange={(e) => { setText(e.target.value); onPick("", ""); setOpen(true); setActive(0); }}
        />
        {code && <b className={styles.iata}>{code}</b>}
      </div>
      {open && (
        <div ref={popRef} className={styles.cityPop} role="listbox" id={listId} aria-label={label}>
          {query.length < 2 && <p>Destinations populaires</p>}
          {loading && <span className={styles.none}>Recherche en cours…</span>}
          {!loading && matches.length > 0 && matches.map((p, i) => (
            <button key={`${p.id || p.code}-${i}`} type="button" role="option" aria-selected={i === active} className={i === active ? styles.active : ""}
              onMouseDown={(e) => e.preventDefault()} onMouseEnter={() => setActive(i)} onClick={() => choose(p)}>
              <span className={styles.cityCopy}>
                <small>{p.type === "country" ? "Pays" : p.type === "airport" ? "Aéroport" : "Ville"}</small>
                <strong>{p.name}</strong>
                <em>{p.type === "airport" && p.distanceKm !== undefined && p.referenceCity ? `${p.distanceKm} km de ${p.referenceCity}` : p.countryName}</em>
              </span>
              {p.code && <b>{p.code}</b>}
            </button>
          ))}
          {!loading && !matches.length && <span className={styles.none}>{countries ? "Aucun pays ni ville à ce nom. Vérifie l'orthographe." : "Aucune ville à ce nom. Vérifie l'orthographe."}</span>}
        </div>
      )}
    </div>
  );
}

export type Option = { value: string; label: string; detail?: string; group?: string };

/** Sélecteur stylé (liste déroulante ou grille de mois), accessible au clavier. */
export function Choice({ label, value, onChange, options, grid = false, wide = false }: {
  label: string; value: string; onChange: (v: string) => void; options: Option[]; grid?: boolean; wide?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const close = useRef(() => setOpen(false)).current;
  useOutsideClose(wrapRef, close);

  const current = options.find((o) => o.value === value);
  const columns = grid ? 3 : 1;

  function show() { setActive(Math.max(0, options.findIndex((o) => o.value === value))); setOpen(true); }
  function pick(o: Option) { onChange(o.value); setOpen(false); btnRef.current?.focus(); }
  useEffect(() => { if (open) popRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [open]);

  function onKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
    const step = (d: number) => { e.preventDefault(); if (!open) return show(); setActive((a) => Math.min(Math.max(a + d, 0), options.length - 1)); };
    if (e.key === "ArrowDown") step(columns);
    else if (e.key === "ArrowUp") step(-columns);
    else if (e.key === "ArrowRight" && grid) step(1);
    else if (e.key === "ArrowLeft" && grid) step(-1);
    else if (e.key === "Home" && open) { e.preventDefault(); setActive(0); }
    else if (e.key === "End" && open) { e.preventDefault(); setActive(options.length - 1); }
    else if ((e.key === "Enter" || e.key === " ") && open) { e.preventDefault(); pick(options[active]); }
    else if (e.key === "Escape" && open) { e.preventDefault(); e.stopPropagation(); setOpen(false); }
    else if (e.key === "Tab") setOpen(false);
  }

  return (
    <div className={`${styles.field} ${wide ? styles.wide : ""}`} ref={wrapRef}>
      <span id={`altair-sel-${label}`}>{label}</span>
      <button ref={btnRef} type="button" className={styles.selBtn} aria-haspopup="listbox" aria-expanded={open} aria-labelledby={`altair-sel-${label}`}
        onClick={() => (open ? setOpen(false) : show())} onKeyDown={onKeyDown}>
        <span>{current?.label || "Peu importe"}</span>
        <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="m5 8 5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      {open && (
        <div ref={popRef} className={`${styles.pop} ${grid ? styles.popWide : ""}`} role="listbox" aria-labelledby={`altair-sel-${label}`}>
          <div className={grid ? styles.popGrid : styles.popList}>
            {options.map((o, i) => {
              const head = grid && o.group && o.group !== options[i - 1]?.group;
              return [
                head ? <p key={`g-${o.group}`} className={styles.popHead}>{o.group}</p> : null,
                <button key={o.value || "any"} type="button" role="option" aria-selected={o.value === value}
                  className={`${styles.opt} ${i === active ? styles.active : ""} ${grid && !o.value ? styles.optAny : ""}`}
                  onMouseDown={(e) => e.preventDefault()} onMouseEnter={() => setActive(i)} onClick={() => pick(o)}>
                  <strong>{o.label}</strong>{o.detail && <small>{o.detail}</small>}
                  {o.value === value && <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="m4 10 4 4 8-8" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>}
                </button>,
              ];
            })}
          </div>
        </div>
      )}
    </div>
  );
}
