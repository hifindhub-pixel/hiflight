"use client";

import { useEffect, useMemo, useState } from "react";
import { cityPhotos } from "@/lib/city-photos";
import styles from "./favoris.module.css";

type Fav = {
  id: string; from: string; fromCode: string; to: string; toCode: string;
  date: string; dateLabel: string; time: string; stops: number; duration: string;
  saved: number; now: number; alert: boolean; threshold: number;
};

// Données d'exemple : cette page est un prototype de design, sans base de données ni envoi d'e-mails.
const SAMPLE: Fav[] = [
  { id: "1", from: "Paris", fromCode: "PAR", to: "Marrakech", toCode: "RAK", date: "2027-03-06", dateLabel: "sam. 6 mars", time: "06:30", stops: 0, duration: "3 h 05", saved: 94, now: 71, alert: true, threshold: 70 },
  { id: "2", from: "Montpellier", fromCode: "MPL", to: "Lisbonne", toCode: "LIS", date: "2027-03-06", dateLabel: "sam. 6 mars", time: "09:10", stops: 1, duration: "6 h 20", saved: 82, now: 96, alert: false, threshold: 80 },
  { id: "3", from: "Lyon", fromCode: "LYS", to: "Istanbul", toCode: "IST", date: "2027-04-03", dateLabel: "sam. 3 avr.", time: "14:45", stops: 0, duration: "3 h 35", saved: 128, now: 128, alert: true, threshold: 110 },
];

const longDate = (iso: string) => new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric" }).format(new Date(`${iso}T12:00:00`));

const Icon = ({ d, size = 18 }: { d: string; size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);
const PLANE = "M17.8 19.2L16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z";

export default function FavoritesPrototype() {
  const [ok, setOk] = useState(false);
  const [favs, setFavs] = useState<Fav[]>(SAMPLE);
  const [tab, setTab] = useState<"all" | "alert" | "drop">("all");
  const [mail, setMail] = useState(false);

  useEffect(() => {
    const h = window.location.hostname;
    setOk(h.endsWith(".workers.dev") || h === "localhost" || h === "127.0.0.1");
  }, []);

  const groups = useMemo(() => {
    const shown = favs.filter((f) => tab === "all" || (tab === "alert" && f.alert) || (tab === "drop" && f.now < f.saved));
    const map = new Map<string, Fav[]>();
    [...shown].sort((a, b) => a.date.localeCompare(b.date)).forEach((f) => map.set(f.date, [...(map.get(f.date) || []), f]));
    return [...map.entries()];
  }, [favs, tab]);
  if (!ok) return null;

  const patch = (id: string, p: Partial<Fav>) => setFavs((l) => l.map((f) => (f.id === id ? { ...f, ...p } : f)));
  const alerts = favs.filter((f) => f.alert).length;
  const drops = favs.filter((f) => f.now < f.saved).length;

  return (
    <div className={styles.page}>
      <div className={styles.band} aria-hidden="true" />
      <div className={styles.wrap}>
        <h1 className={styles.title}>Vos favoris</h1>
        <p className={styles.proto}>Prototype de design · données d&apos;exemple</p>

        <label className={`${styles.mail} ${mail ? styles.mailOn : ""}`}>
          <span className={styles.mailIcon} aria-hidden="true">✉</span>
          <span className={styles.mailText}>
            <strong>Recevoir mes alertes par e-mail</strong>
            <small>Un e-mail quand un de tes vols passe sous ton prix. Tu peux te désinscrire en un clic, à tout moment.</small>
          </span>
          <input type="checkbox" checked={mail} onChange={(e) => setMail(e.target.checked)} />
          <i className={styles.toggle} aria-hidden="true" />
        </label>

        <div className={styles.tabs} role="tablist" aria-label="Filtrer les favoris">
          {([["all", `Tous (${favs.length})`], ["alert", `Alertes (${alerts})`], ["drop", `En baisse (${drops})`]] as const).map(([k, label]) => (
            <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{label}</button>
          ))}
        </div>

        {groups.length === 0 ? (
          <div className={styles.empty}>
            <div className={styles.emptyText}>
              <h2>Tout ce que tu enregistres sera sauvegardé ici</h2>
              <p>Touche le cœur pour suivre un vol. Je surveille son prix et je te préviens quand il baisse.</p>
              <a href="/" className={styles.go}>Commencer la recherche</a>
            </div>
            <svg className={styles.art} viewBox="0 0 320 240" role="img" aria-label="Vols enregistrés">
              <circle cx="160" cy="120" r="108" fill="#ffe3e0" />
              <g><rect x="22" y="80" width="82" height="112" rx="8" fill="#fff" stroke="#ffd0cc" /><rect x="22" y="80" width="82" height="52" rx="8" fill="#07162f" /><rect x="34" y="146" width="46" height="6" rx="3" fill="#07162f" /><rect x="34" y="160" width="58" height="6" rx="3" fill="#07162f" /></g>
              <g><rect x="216" y="80" width="82" height="112" rx="8" fill="#fff" stroke="#ffd0cc" /><rect x="216" y="80" width="82" height="52" rx="8" fill="#07162f" /><rect x="228" y="146" width="46" height="6" rx="3" fill="#07162f" /><rect x="228" y="160" width="58" height="6" rx="3" fill="#07162f" /></g>
              <g><rect x="112" y="50" width="96" height="136" rx="8" fill="#fff" stroke="#ffd0cc" /><rect x="112" y="50" width="96" height="66" rx="8" fill="#ff6b6b" /><path d="M160 66l8 22 22 8-22 8-8 22-8-22-22-8 22-8z" fill="#fff" /><rect x="126" y="132" width="56" height="7" rx="3.5" fill="#07162f" /><rect x="126" y="148" width="68" height="7" rx="3.5" fill="#07162f" /><rect x="126" y="164" width="40" height="7" rx="3.5" fill="#07162f" /></g>
            </svg>
          </div>
        ) : (
          groups.map(([date, items]) => (
            <section key={date} className={styles.group}>
              <h2>Voyage commençant le {longDate(date)}</h2>
              <ul className={styles.grid}>
                {items.map((f) => {
                  const diff = f.now - f.saved, down = diff < 0;
                  const photo = cityPhotos[f.toCode];
                  return (
                    <li key={f.id} className={styles.card}>
                      <div className={styles.photo} style={photo ? { backgroundImage: `url(${photo}), linear-gradient(135deg, #1f4f9c, #07162f)` } : undefined}>
                        <button className={styles.heart} aria-label={`Retirer ${f.to} des favoris`} onClick={() => setFavs((l) => l.filter((x) => x.id !== f.id))}>
                          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.1C1 8.8 2.6 5.5 5.9 5.5c1.9 0 3.2 1 4.1 2.3L12 10l2-2.2c.9-1.3 2.2-2.3 4.1-2.3 3.3 0 4.9 3.3 3.5 6.4C19.5 16.4 12 21 12 21z" fill="currentColor" /></svg>
                        </button>
                      </div>
                      <div className={styles.body}>
                        <p className={styles.kind}><Icon d={PLANE} size={16} /> Vol</p>
                        <h3>{f.from} vers {f.to}</h3>
                        <p className={styles.meta}>{f.dateLabel} · 1 voyageur, Classe économique</p>

                        <div className={styles.flight}>
                          <span className={styles.logo} aria-hidden="true"><Icon d={PLANE} size={18} /></span>
                          <div className={styles.times}>
                            <strong>Départ {f.time}</strong>
                            <small>{f.fromCode} — {f.toCode}</small>
                          </div>
                          <div className={styles.stops}>
                            <strong className={f.stops ? styles.stopYes : styles.stopNo}>{f.stops ? `${f.stops} escale` : "Direct"}</strong>
                            <small>{f.duration}</small>
                          </div>
                        </div>

                        <div className={styles.priceLine}>
                          <em className={diff === 0 ? styles.flat : down ? styles.dn : styles.up}>
                            {diff === 0 ? "Prix stable" : `${down ? "▼" : "▲"} ${Math.abs(diff)} € depuis l'ajout`}
                          </em>
                          <div className={styles.price}><strong>{f.now} €</strong><small>par personne</small></div>
                        </div>
                      </div>

                      <div className={styles.alertBar}>
                        <label className={styles.switch}>
                          <span>Alertes de prix</span>
                          <input type="checkbox" checked={f.alert} onChange={(e) => patch(f.id, { alert: e.target.checked })} />
                          <i aria-hidden="true" />
                        </label>
                      </div>
                      {f.alert && (
                        <div className={styles.limitBar}>
                          <label>
                            Me prévenir sous
                            <input type="number" inputMode="numeric" min="1" max="10000" value={f.threshold} onChange={(e) => patch(f.id, { threshold: Number(e.target.value) })} aria-label={`Seuil d'alerte pour ${f.to}`} />
                            €
                          </label>
                          <a href="/" className={styles.cta}>Voir l&apos;offre</a>
                        </div>
                      )}
                      {f.alert && f.now <= f.threshold && <p className={styles.hit}>Ton seuil est atteint : c&apos;est le moment de regarder l&apos;offre.</p>}
                    </li>
                  );
                })}
              </ul>
            </section>
          ))
        )}
        <p className={styles.foot}>Prix indicatifs vus récemment, à confirmer chez le partenaire au moment de réserver.</p>
      </div>
    </div>
  );
}
