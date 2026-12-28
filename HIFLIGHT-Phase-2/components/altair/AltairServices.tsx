"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { serviceHref, type Service, type Trip } from "@/lib/altair-services";
import { track } from "../Analytics";
import styles from "./altair.module.css";

const LABELS: Record<Service, string> = { hotel: "Hôtels", car: "Voitures", esim: "eSIM", map: "Ma World Map" };
const ICONS: Partial<Record<Service, string>> = { hotel: "/icons/service-hotel.svg", car: "/icons/service-car.png", esim: "/icons/service-esim.svg" };
const day = (iso: string) => new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" }).format(new Date(`${iso}T12:00:00`));

function detail(service: Service, trip: Trip | null) {
  if (service === "map") return "Tes pays visités et tes envies";
  if (service === "esim") return trip?.pays || trip?.ville ? `Internet sur place · ${trip.pays || trip.ville}` : "Internet dès l'arrivée";
  if (!trip) return service === "hotel" ? "Choisis ta ville et tes dates" : "Choisis ta ville et tes dates";
  return `${trip.ville}${trip.aller ? ` · ${day(trip.aller)}${trip.retour ? ` → ${day(trip.retour)}` : ""}` : ""}`;
}

export default function AltairServices({ title, items, onGo }: { title: string; items: { service: Service; trip: Trip | null }[]; onGo: () => void }) {
  const pathname = usePathname();
  return (
    <div className={styles.services}>
      <p className={styles.count}>{title}</p>
      <div>
        {items.map(({ service, trip }, i) => {
          const href = serviceHref(service, trip);
          return (
            <Link key={`${service}-${trip?.ville || ""}-${i}`} href={href} className={styles.service} onClick={(e) => {
              track("altair_service", { service });
              // Déjà sur la page : elle ne relit l'adresse qu'au chargement.
              if (pathname?.replace(/\/$/, "") === href.split("?")[0].replace(/\/$/, "")) { e.preventDefault(); window.location.href = href; return; }
              onGo();
            }}>
              {ICONS[service]
                ? <i style={{ "--service-icon": `url(${ICONS[service]})` } as React.CSSProperties} aria-hidden="true" />
                : <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" /></svg>}
              <span><strong>{LABELS[service]}</strong><small>{detail(service, trip)}</small></span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
