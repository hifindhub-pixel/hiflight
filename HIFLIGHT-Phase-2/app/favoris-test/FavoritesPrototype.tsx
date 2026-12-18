"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { cityPhotoStyle, useCityPhoto } from "@/components/CityPhoto";
import { useAuth } from "@/components/AuthProvider";
import { loadFavs, saveFavs, setEmailAlerts, syncFromServer, type TestFav } from "@/lib/test-favorites";
import styles from "./favoris.module.css";

type Fav = TestFav;

function CityImage({ code, name }: { code: string; name: string }) {
  const photo = useCityPhoto(code, name);
  return <div className={styles.img} style={cityPhotoStyle(photo)} />;
}

// Données d'exemple : cette page est un prototype de design, sans base de données ni envoi d'e-mails.
const SAMPLE: Fav[] = [
  { id: "1", from: "Paris", fromCode: "PAR", to: "Marrakech", toCode: "RAK", date: "2027-03-06", dateLabel: "sam. 6 mars", time: "06:30", stops: 0, duration: "3 h 05", saved: 94, now: 71, history: [94, 96, 91, 88, 85, 79, 74, 71], alert: true, threshold: 70 },
  { id: "2", from: "Montpellier", fromCode: "MPL", to: "Lisbonne", toCode: "LIS", date: "2027-03-06", dateLabel: "sam. 6 mars", time: "09:10", stops: 1, duration: "6 h 20", saved: 82, now: 96, history: [82, 80, 84, 88, 90, 93, 95, 96], alert: false, threshold: 80 },
  { id: "3", from: "Lyon", fromCode: "LYS", to: "Istanbul", toCode: "IST", date: "2027-04-03", dateLabel: "sam. 3 avr.", time: "14:45", stops: 0, duration: "3 h 35", saved: 128, now: 128, history: [128, 130, 127, 129, 128, 128, 127, 128], alert: true, threshold: 110 },
];

const longDate = (iso: string) => new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric" }).format(new Date(`${iso}T12:00:00`));

const P = {
  plane: "M17.8 19.2L16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z",
  bell: "M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 01-3.4 0",
  mail: "M4 5h16a1 1 0 011 1v12a1 1 0 01-1 1H4a1 1 0 01-1-1V6a1 1 0 011-1zm0 1l8 6 8-6",
  minus: "M5 12h14", plus: "M12 5v14M5 12h14", undo: "M3 7v6h6M3.5 13a9 9 0 102.6-7.4L3 9",
  down: "M12 5v14M6 13l6 6 6-6", up: "M12 19V5M6 11l6-6 6 6", check: "M5 12.5l4.5 4.5L19 7",
};
const Icon = ({ d, size = 18, w = 2 }: { d: string; size?: number; w?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);

function Spark({ data, down, id }: { data: number[]; down: boolean; id: string }) {
  const min = Math.min(...data), max = Math.max(...data), span = max - min || 1;
  const xy = data.map((v, i) => [(i / (data.length - 1)) * 120, 30 - ((v - min) / span) * 24] as const);
  const line = xy.map(([x, y]) => `${x},${y}`).join(" ");
  const color = down ? "#0b7a3f" : "#c2271d";
  const last = xy[xy.length - 1];
  return (
    <svg viewBox="0 0 120 36" className={styles.spark} role="img" aria-label="Évolution du prix sur 30 jours">
      <defs><linearGradient id={`g${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={color} stopOpacity=".18" /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient></defs>
      <polygon points={`0,36 ${line} 120,36`} fill={`url(#g${id})`} />
      <polyline points={line} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={last[0]} cy={last[1]} r="3" fill="#fff" stroke={color} strokeWidth="2" />
    </svg>
  );
}

export default function FavoritesPrototype() {
  const [ok, setOk] = useState(false);
  const [favs, setFavs] = useState<Fav[]>(SAMPLE);
  const [tab, setTab] = useState<"all" | "alert" | "drop">("all");
  const { user } = useAuth();
  const [mail, setMail] = useState(false);
  const [mailNote, setMailNote] = useState("");
  const [confirm, setConfirm] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [stored, setStored] = useState(false);
  const [leaving, setLeaving] = useState<string | null>(null);
  const [undo, setUndo] = useState<{ fav: Fav; index: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const h = window.location.hostname;
    setOk(h.endsWith(".workers.dev") || h === "localhost" || h === "127.0.0.1");
    // Favoris ajoutés depuis Altaïr (stockés dans ce navigateur) ; sinon, exemples.
    const mine = loadFavs();
    if (mine) { setFavs(mine); setStored(true); }
  }, []);

  // Connecté : on récupère les favoris et la préférence d'alertes du compte.
  useEffect(() => {
    if (!user?.id) return;
    void syncFromServer().then((remote) => {
      if (!remote) return;
      setMail(remote.emailAlerts);
      const mine = loadFavs();
      if (mine) { setFavs(mine); setStored(true); }
    });
  }, [user?.id]);

  useEffect(() => { if (stored) saveFavs(favs); }, [favs, stored]);

  // Demande confirmation avant d'activer ou de désactiver les alertes e-mail.
  function askMail(value: boolean) {
    setMailNote("");
    if (!user) return setMailNote("Connecte-toi pour recevoir des alertes par e-mail.");
    setConfirm(value);
  }
  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (confirm !== null && !d.open) d.showModal();
    if (confirm === null && d.open) d.close();
  }, [confirm]);
  async function confirmMail() {
    if (confirm === null || busy) return;
    setBusy(true);
    await toggleMail(confirm);
    setBusy(false);
    setConfirm(null);
  }

  async function toggleMail(value: boolean) {
    setMailNote("");
    if (!user) return setMailNote("Connecte-toi pour recevoir des alertes par e-mail.");
    setMail(value);
    if (!(await setEmailAlerts(value))) { setMail(!value); setMailNote("Impossible d'enregistrer pour le moment, réessaie plus tard."); }
  }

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
  const tabs = [["all", "Tous", favs.length], ["alert", "Alertes", alerts], ["drop", "En baisse", drops]] as const;
  const tabIndex = tabs.findIndex(([k]) => k === tab);
  let n = 0;

  function remove(f: Fav) {
    setLeaving(f.id);
    setTimeout(() => {
      const index = favs.findIndex((x) => x.id === f.id);
      setFavs((l) => l.filter((x) => x.id !== f.id));
      setLeaving(null);
      setUndo({ fav: f, index });
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setUndo(null), 6000);
    }, 240);
  }
  function restore() {
    if (!undo) return;
    setFavs((l) => { const c = [...l]; c.splice(Math.min(undo.index, c.length), 0, undo.fav); return c; });
    setUndo(null);
  }

  return (
    <div className={styles.page}>
      <div className={styles.band} aria-hidden="true" />
      <div className={styles.wrap}>
        <header className={styles.head}>
          <div>
            <h1 className={styles.title}>Vos favoris</h1>
            <p className={styles.lead}>Les vols que tu suis, leur prix du jour et tes alertes.</p>
          </div>
          <p className={styles.proto}>{stored ? "Version de test · favoris de ton compte" : "Prototype · données d'exemple"}</p>
        </header>

        <label className={`${styles.mail} ${mail ? styles.mailOn : ""}`}>
          <span className={styles.mailIcon}><Icon d={mail ? P.check : P.mail} size={20} /></span>
          <span className={styles.mailText}>
            <strong>{mail ? "Alertes par e-mail activées" : "Recevoir mes alertes par e-mail"}</strong>
            <small>{mail ? "Tu recevras un e-mail dès qu'un de tes vols passe sous ton prix." : "Un e-mail quand un de tes vols passe sous ton prix. Désinscription en un clic, à tout moment."}</small>
          </span>
          <input type="checkbox" aria-describedby="mail-note" checked={mail} onChange={(e) => askMail(e.target.checked)} />
          <i className={styles.toggle} aria-hidden="true" />
        </label>
        <dialog ref={dialogRef} className={styles.dialog} aria-labelledby="mail-dlg-title" aria-describedby="mail-dlg-text" onClose={() => setConfirm(null)} onClick={(e) => { if (e.target === e.currentTarget && !busy) setConfirm(null); }}>
          <div className={`${styles.dlgHero} ${confirm === false ? styles.dlgHeroOff : ""}`}>
            <button type="button" className={styles.dlgClose} aria-label="Fermer" onClick={() => setConfirm(null)} disabled={busy}><Icon d="M6 6l12 12M18 6L6 18" size={18} /></button>
            <span className={styles.dlgRing} aria-hidden="true" /><span className={`${styles.dlgRing} ${styles.dlgRing2}`} aria-hidden="true" />
            <div className={styles.dlgBadge}>
              <Icon d={confirm === false ? `${P.bell}M3 3l18 18` : P.bell} size={30} w={1.8} />
              {confirm !== false && <i className={styles.dlgDot}><Icon d={P.check} size={11} w={3.2} /></i>}
            </div>
          </div>
          <div className={styles.dlgBody}>
            <h2 id="mail-dlg-title">{confirm === false ? "Désactiver les alertes par e‑mail ?" : "Activer les alertes par e‑mail ?"}</h2>
            <p id="mail-dlg-text">{confirm === false
              ? "Tu ne recevras plus d'e-mail quand un de tes vols baisse de prix."
              : "Ne rate plus la bonne affaire : on te prévient dès qu'un de tes vols favoris baisse."}</p>
            <ul className={styles.dlgList}>
              {(confirm === false
                ? ["Tes vols favoris restent enregistrés", "Les baisses de prix restent visibles ici", "Tu peux réactiver quand tu veux"]
                : ["Un e-mail seulement quand le prix passe sous ton seuil d'alerte", "Prix vérifiés une fois par jour", "Désinscription en un clic dans chaque e-mail"]
              ).map((t, i) => <li key={t} style={{ animationDelay: `${120 + i * 70}ms` }}><span><Icon d={P.check} size={12} w={3.2} /></span>{t}</li>)}
            </ul>
            {confirm !== false && user?.email && <p className={styles.dlgTo}><Icon d={P.mail} size={16} /><span>Envoyées à <b>{user.email}</b></span></p>}
            <div className={styles.dlgActions}>
              <button type="button" className={confirm === false ? styles.dlgDanger : styles.dlgOk} onClick={() => void confirmMail()} disabled={busy}>{busy ? "Enregistrement…" : confirm === false ? "Oui, désactiver" : "Oui, activer"}</button>
              <button type="button" className={styles.dlgCancel} onClick={() => setConfirm(null)} disabled={busy}>Annuler</button>
            </div>
          </div>
        </dialog>
        <p id="mail-note" role="status" className={styles.mailNote}>{mailNote}</p>

        <div className={styles.tabs} role="tablist" aria-label="Filtrer les favoris">
          <span className={styles.thumb} style={{ transform: `translateX(${tabIndex * 100}%)` }} aria-hidden="true" />
          {tabs.map(([k, label, count]) => (
            <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{label}<b>{count}</b></button>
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
              <circle cx="160" cy="120" r="108" fill="#ffe9e6" />
              <g><rect x="22" y="80" width="82" height="112" rx="10" fill="#fff" stroke="#ffd0cc" /><rect x="22" y="80" width="82" height="52" rx="10" fill="#07162f" /><rect x="34" y="146" width="46" height="6" rx="3" fill="#07162f" /><rect x="34" y="160" width="58" height="6" rx="3" fill="#cdd5e3" /></g>
              <g><rect x="216" y="80" width="82" height="112" rx="10" fill="#fff" stroke="#ffd0cc" /><rect x="216" y="80" width="82" height="52" rx="10" fill="#07162f" /><rect x="228" y="146" width="46" height="6" rx="3" fill="#07162f" /><rect x="228" y="160" width="58" height="6" rx="3" fill="#cdd5e3" /></g>
              <g className={styles.float}><rect x="112" y="50" width="96" height="136" rx="10" fill="#fff" stroke="#ffd0cc" /><rect x="112" y="50" width="96" height="66" rx="10" fill="#ff6b6b" /><path d="M160 66l8 22 22 8-22 8-8 22-8-22-22-8 22-8z" fill="#fff" /><rect x="126" y="132" width="56" height="7" rx="3.5" fill="#07162f" /><rect x="126" y="148" width="68" height="7" rx="3.5" fill="#cdd5e3" /><rect x="126" y="164" width="40" height="7" rx="3.5" fill="#cdd5e3" /></g>
            </svg>
          </div>
        ) : (
          groups.map(([date, items]) => (
            <section key={date} className={styles.group}>
              <h2>Voyage commençant le {longDate(date)}<span>{items.length} vol{items.length > 1 ? "s" : ""}</span></h2>
              <ul className={styles.grid}>
                {items.map((f) => {
                  const diff = f.now - f.saved, down = diff < 0;
                  const gap = f.now - f.threshold, reached = gap <= 0;
                  const pct = Math.min(100, Math.round((f.threshold / f.now) * 100));
                  return (
                    <li key={f.id} className={`${styles.card} ${leaving === f.id ? styles.leaving : ""}`} style={{ ["--i" as string]: n++ }}>
                      <div className={styles.photo}>
                        <CityImage code={f.toCode} name={f.to} />
                        <span className={styles.shade} />
                        <span className={styles.chip}><Icon d={P.plane} size={14} /> Vol · {f.dateLabel}</span>
                        <button className={styles.heart} aria-label={`Retirer ${f.to} des favoris`} onClick={() => remove(f)}>
                          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.1C1 8.8 2.6 5.5 5.9 5.5c1.9 0 3.2 1 4.1 2.3L12 10l2-2.2c.9-1.3 2.2-2.3 4.1-2.3 3.3 0 4.9 3.3 3.5 6.4C19.5 16.4 12 21 12 21z" fill="currentColor" /></svg>
                        </button>
                      </div>

                      <div className={styles.body}>
                        <h3>{f.from} <span>vers</span> {f.to}</h3>
                        <p className={styles.meta}>1 voyageur · Classe économique</p>

                        <div className={styles.timeline}>
                          <div><strong>{f.fromCode}</strong><small>{f.time ? `Départ ${f.time}` : f.dateLabel}</small></div>
                          <div className={styles.track}>
                            <small>{f.duration || "—"}</small>
                            <span className={styles.line}><i /><Icon d={P.plane} size={16} /><i /></span>
                            <small className={f.stops ? styles.stopYes : styles.stopNo}>{f.stops ? `${f.stops} escale` : "Direct"}</small>
                          </div>
                          <div className={styles.end}><strong>{f.toCode}</strong><small>{f.to}</small></div>
                        </div>

                        <div className={styles.priceRow}>
                          <div>
                            <span className={`${styles.delta} ${diff === 0 ? styles.flat : down ? styles.dn : styles.up}`}>
                              {diff !== 0 && <Icon d={down ? P.down : P.up} size={13} w={2.6} />}
                              {diff === 0 ? "Prix stable" : `${Math.abs(diff)} € depuis l'ajout`}
                            </span>
                            <Spark data={f.history} down={diff <= 0} id={f.id} />
                          </div>
                          <div className={styles.price}><small>à partir de</small><strong>{f.now}<span> €</span></strong><small>par personne</small></div>
                        </div>
                      </div>

                      <div className={styles.alertBar}>
                        <label className={styles.switch}>
                          <span className={styles.bell}><Icon d={P.bell} size={18} /></span>
                          <span className={styles.sw}>Alertes de prix<small>{f.alert ? (mail ? "Par e-mail et ici" : "Ici dans tes favoris") : "Désactivées"}</small></span>
                          <input type="checkbox" checked={f.alert} onChange={(e) => patch(f.id, { alert: e.target.checked })} />
                          <i aria-hidden="true" />
                        </label>
                      </div>

                      {f.alert && (
                        <div className={styles.limit}>
                          <div className={styles.step} role="group" aria-label={`Seuil d'alerte pour ${f.to}`}>
                            <span>Me prévenir sous</span>
                            <div>
                              <button type="button" aria-label="Baisser le seuil de 5 €" onClick={() => patch(f.id, { threshold: Math.max(1, f.threshold - 5) })}><Icon d={P.minus} size={16} /></button>
                              <input type="number" inputMode="numeric" min="1" max="10000" value={f.threshold} onChange={(e) => patch(f.id, { threshold: Number(e.target.value) })} aria-label="Seuil en euros" />
                              <button type="button" aria-label="Augmenter le seuil de 5 €" onClick={() => patch(f.id, { threshold: f.threshold + 5 })}><Icon d={P.plus} size={16} /></button>
                              <em>€</em>
                            </div>
                          </div>
                          <div className={styles.progress} role="img" aria-label={reached ? "Seuil atteint" : `Encore ${gap} euros avant ton seuil`}>
                            <span><i style={{ width: `${reached ? 100 : pct}%` }} className={reached ? styles.full : ""} /></span>
                            <small>{reached ? "Seuil atteint, c'est le moment !" : `Encore ${gap} € avant ton seuil`}</small>
                          </div>
                          <a href={f.link || "/"} {...(f.link ? { target: "_blank", rel: "noopener" } : {})} className={styles.cta}>Voir l&apos;offre<Icon d="M5 12h14M13 6l6 6-6 6" size={16} /></a>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          ))
        )}
        <p className={styles.foot}>Prix indicatifs vus récemment, à confirmer chez le partenaire au moment de réserver.</p>
      </div>

      <div className={styles.toast} role="status" aria-live="polite">
        {undo && (
          <div className={styles.toastIn}>
            <span>{undo.fav.to} retiré des favoris</span>
            <button onClick={restore}><Icon d={P.undo} size={15} /> Annuler</button>
          </div>
        )}
      </div>
    </div>
  );
}
