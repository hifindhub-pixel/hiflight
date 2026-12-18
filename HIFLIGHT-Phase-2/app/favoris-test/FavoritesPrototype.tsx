"use client";

import { useEffect, useMemo, useState } from "react";
import styles from "./favoris.module.css";

type Fav = {
  id: string; from: string; fromCode: string; to: string; toCode: string; dates: string; stops: number; hours: number;
  saved: number; now: number; history: number[]; alert: boolean; threshold: number;
};

// Données d'exemple : cette page est un prototype de design, sans base de données ni envoi d'e-mails.
const SAMPLE: Fav[] = [
  { id: "1", from: "Paris", fromCode: "PAR", to: "Marrakech", toCode: "RAK", dates: "sam. 6 mars → mer. 10 mars", stops: 0, hours: 3, saved: 94, now: 71, history: [94, 96, 91, 88, 85, 79, 74, 71], alert: true, threshold: 70 },
  { id: "2", from: "Montpellier", fromCode: "MPL", to: "Lisbonne", toCode: "LIS", dates: "ven. 19 mars → lun. 22 mars", stops: 1, hours: 6, saved: 82, now: 96, history: [82, 80, 84, 88, 90, 93, 95, 96], alert: false, threshold: 80 },
  { id: "3", from: "Lyon", fromCode: "LYS", to: "Istanbul", toCode: "IST", dates: "sam. 3 avr. → sam. 10 avr.", stops: 0, hours: 3.5, saved: 128, now: 128, history: [128, 130, 127, 129, 128, 128, 127, 128], alert: true, threshold: 110 },
];

function Spark({ data, down }: { data: number[]; down: boolean }) {
  const min = Math.min(...data), max = Math.max(...data), span = max - min || 1;
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * 100},${28 - ((v - min) / span) * 24}`).join(" ");
  return (
    <svg viewBox="0 0 100 32" preserveAspectRatio="none" className={styles.spark} role="img" aria-label="Évolution du prix sur les dernières semaines">
      <polyline points={pts} fill="none" stroke={down ? "#16a34a" : "#dc2626"} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export default function FavoritesPrototype() {
  const [ok, setOk] = useState(false);
  const [favs, setFavs] = useState<Fav[]>(SAMPLE);
  const [tab, setTab] = useState<"all" | "alert" | "drop">("all");
  const [mail, setMail] = useState(false);

  useEffect(() => {
    const h = window.location.hostname;
    setOk(h.endsWith(".workers.dev") || h === "localhost" || h === "127.0.0.1");
  }, []);

  const shown = useMemo(() => favs.filter((f) => tab === "all" || (tab === "alert" && f.alert) || (tab === "drop" && f.now < f.saved)), [favs, tab]);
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
      </div>

      <div className={styles.wrap}>
        <label className={`${styles.mail} ${mail ? styles.mailOn : ""}`}>
          <span className={styles.mailIcon} aria-hidden="true">✉</span>
          <span className={styles.mailText}>
            <strong>Recevoir mes alertes par e-mail</strong>
            <small>Un e-mail quand un de tes vols passe sous ton prix. Tu peux te désinscrire en un clic, à tout moment.</small>
          </span>
          <input type="checkbox" checked={mail} onChange={(e) => setMail(e.target.checked)} />
          <i className={styles.toggle} aria-hidden="true" />
        </label>

        <div className={styles.bar}>
          <div className={styles.tabs} role="tablist" aria-label="Filtrer les favoris">
            {([["all", `Tous (${favs.length})`], ["alert", `Alertes (${alerts})`], ["drop", `En baisse (${drops})`]] as const).map(([k, label]) => (
              <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{label}</button>
            ))}
          </div>
        </div>

        {shown.length === 0 ? (
          <div className={styles.empty}>
            <div className={styles.emptyText}>
              <h2>Tout ce que tu enregistres sera sauvegardé ici</h2>
              <p>Touche le cœur pour suivre un vol. Je surveille son prix et je te préviens quand il baisse.</p>
              <a href="/" className={styles.go}>Commencer la recherche</a>
            </div>
            <svg className={styles.art} viewBox="0 0 320 240" role="img" aria-label="Vols enregistrés">
              <circle cx="160" cy="120" r="108" fill="#ffe3e0" />
              <g><rect x="22" y="80" width="82" height="112" rx="8" fill="#fff" /><rect x="22" y="80" width="82" height="52" rx="8" fill="#07162f" /><rect x="34" y="146" width="46" height="6" rx="3" fill="#07162f" /><rect x="34" y="160" width="58" height="6" rx="3" fill="#07162f" /></g>
              <g><rect x="216" y="80" width="82" height="112" rx="8" fill="#fff" /><rect x="216" y="80" width="82" height="52" rx="8" fill="#07162f" /><rect x="228" y="146" width="46" height="6" rx="3" fill="#07162f" /><rect x="228" y="160" width="58" height="6" rx="3" fill="#07162f" /></g>
              <g><rect x="112" y="50" width="96" height="136" rx="8" fill="#fff" stroke="#ffd0cc" /><rect x="112" y="50" width="96" height="66" rx="8" fill="#ff6b6b" /><path d="M160 66l8 22 22 8-22 8-8 22-8-22-22-8 22-8z" fill="#fff" /><rect x="126" y="132" width="56" height="7" rx="3.5" fill="#07162f" /><rect x="126" y="148" width="68" height="7" rx="3.5" fill="#07162f" /><rect x="126" y="164" width="40" height="7" rx="3.5" fill="#07162f" /></g>
            </svg>
          </div>
        ) : (
          <ul className={styles.list}>
            {shown.map((f) => {
              const diff = f.now - f.saved, down = diff < 0;
              return (
                <li key={f.id} className={styles.card}>
                  <div className={styles.top}>
                    <div className={styles.route}>
                      <div className={styles.cities}>
                        <span>{f.from}<small>{f.fromCode}</small></span>
                        <i aria-hidden="true">→</i>
                        <span>{f.to}<small>{f.toCode}</small></span>
                      </div>
                      <p>{f.dates}</p>
                      <div className={styles.tags}>
                        <b className={f.stops ? "" : styles.direct}>{f.stops ? `${f.stops} escale` : "Direct"}</b>
                        <b>{f.hours} h</b>
                      </div>
                    </div>
                    <button className={styles.heart} aria-label={`Retirer ${f.to} des favoris`} onClick={() => setFavs((l) => l.filter((x) => x.id !== f.id))}>
                      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.1C1 8.8 2.6 5.5 5.9 5.5c1.9 0 3.2 1 4.1 2.3L12 10l2-2.2c.9-1.3 2.2-2.3 4.1-2.3 3.3 0 4.9 3.3 3.5 6.4C19.5 16.4 12 21 12 21z" fill="currentColor" /></svg>
                    </button>
                  </div>

                  <div className={styles.priceRow}>
                    <div className={styles.price}>
                      <small>Prix actuel</small>
                      <strong>{f.now} €</strong>
                      <em className={diff === 0 ? styles.flat : down ? styles.dn : styles.up}>
                        {diff === 0 ? "Stable depuis ton ajout" : `${down ? "▼" : "▲"} ${Math.abs(diff)} € depuis ton ajout (${f.saved} €)`}
                      </em>
                    </div>
                    <Spark data={f.history} down={diff <= 0} />
                  </div>

                  <div className={styles.alertRow}>
                    <label className={styles.switch}>
                      <input type="checkbox" checked={f.alert} onChange={(e) => patch(f.id, { alert: e.target.checked })} />
                      <i aria-hidden="true" />
                      <span>Alerte prix</span>
                    </label>
                    <label className={`${styles.limit} ${f.alert ? "" : styles.off}`}>
                      <span>sous</span>
                      <input type="number" inputMode="numeric" min="1" max="10000" disabled={!f.alert} value={f.threshold} onChange={(e) => patch(f.id, { threshold: Number(e.target.value) })} aria-label={`Seuil d'alerte pour ${f.to}`} />
                      <span>€</span>
                    </label>
                    <a className={styles.cta} href="/">Voir l&apos;offre</a>
                  </div>
                  {f.alert && f.now <= f.threshold && <p className={styles.hit}>Ton seuil est atteint : c&apos;est le moment de regarder l&apos;offre.</p>}
                </li>
              );
            })}
          </ul>
        )}
        <p className={styles.foot}>Prix indicatifs vus récemment, à confirmer chez le partenaire au moment de réserver.</p>
      </div>
    </div>
  );
}
