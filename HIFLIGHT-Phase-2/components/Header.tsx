"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { MouseEvent, useEffect, useRef, useState } from "react";
import { useAuth } from "./AuthProvider";
import { countDrops, loadFavs, onFavsChange, syncFromServer } from "@/lib/test-favorites";
import { sendLocalTrips } from "@/lib/trips";

const AuthExperience = dynamic(() => import("./AuthExperience"), { ssr: false });

export default function Header() {
  const { user, loading, signOut } = useAuth();
  const [authOpen, setAuthOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [drops, setDrops] = useState(0);
  const menuRef = useRef<HTMLDivElement>(null);
  const displayName = user?.user_metadata?.full_name || "";
  const initial = Array.from((user?.user_metadata?.full_name || user?.email || "?").trim())[0]?.toUpperCase() || "?";

  useEffect(() => {
    const update = () => setDrops(countDrops(loadFavs()));
    update();
    return onFavsChange(update);
  }, []);

  // Connecté : les favoris suivent le compte (si la table n'existe pas encore, on reste en local).
  useEffect(() => {
    if (!user?.id) return;
    void syncFromServer();
    void sendLocalTrips();
  }, [user?.id]);

  useEffect(() => {
    if (!menuOpen) return;
    const close = (event: Event) => { if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false); };
    const key = (event: KeyboardEvent) => { if (event.key === "Escape") setMenuOpen(false); };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", key); };
  }, [menuOpen]);

  function openAuth(event: MouseEvent<HTMLAnchorElement>) {
    if (user || loading) return;
    event.preventDefault();
    setAuthOpen(true);
  }

  return (
    <>
      <header className="site-header">
        <div className="nav-wrap">
          <a className="brand brand-logo" href="/" aria-label="Accueil HiFlight">
            <img src="/hiflight-logo.png" srcSet="/hiflight-logo-optimise.webp 483w, /hiflight-logo.png 1027w" sizes="(max-width: 370px) 94px, (max-width: 650px) 108px, 161px" alt="HiFlight" width="1027" height="328" />
          </a>
          <nav aria-label="Navigation principale">
            <Link className="nav-cta nav-worldmap" href="/world-map">World Map</Link>
            {user && !loading ? (
              <div className="nav-user" ref={menuRef}>
                <Link className="nav-heart" href="/favoris/" aria-label={drops ? `Mes vols favoris, ${drops} en baisse` : "Mes vols favoris"} title="Mes vols favoris">
                  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.1C1 8.8 2.6 5.5 5.9 5.5c1.9 0 3.2 1 4.1 2.3L12 10l2-2.2c.9-1.3 2.2-2.3 4.1-2.3 3.3 0 4.9 3.3 3.5 6.4C19.5 16.4 12 21 12 21z" /></svg>
                  {drops > 0 ? <span className="nav-badge" aria-hidden="true">{drops}</span> : null}
                </Link>
                <div className="nav-menu-wrap">
                  <button type="button" className="nav-avatar" aria-haspopup="menu" aria-expanded={menuOpen} aria-label="Menu du compte" onClick={() => setMenuOpen((v) => !v)}>{initial}</button>
                  {menuOpen ? (
                    <div className="nav-menu" role="menu">
                      <div className="nav-menu-head"><strong>{displayName || "Mon compte"}</strong>{user?.email ? <small>{user.email}</small> : null}</div>
                      <Link role="menuitem" href="/compte" onClick={() => setMenuOpen(false)}>Mon compte</Link>
                      <Link role="menuitem" href="/compte/#mes-voyages" onClick={() => setMenuOpen(false)}>Mes voyages</Link>
                      <Link role="menuitem" href="/favoris/" onClick={() => setMenuOpen(false)}>Mes vols favoris{drops ? <b>{drops}</b> : null}</Link>
                      <button type="button" role="menuitem" onClick={() => { setMenuOpen(false); void signOut(); }}>Se déconnecter</button>
                    </div>
                  ) : null}
                </div>
              </div>
            ) : (
              <Link className="nav-cta nav-login" href={user ? "/compte" : "/connexion"} onClick={openAuth}>{loading ? "Compte" : "Se connecter"}</Link>
            )}
          </nav>
        </div>
      </header>
      {authOpen ? <AuthExperience onClose={() => setAuthOpen(false)} /> : null}
    </>
  );
}
