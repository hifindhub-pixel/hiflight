import type { Metadata } from "next";
import Chat from "./Chat";
import styles from "./chat.module.css";

export const metadata: Metadata = { title: "Trouver un vol (test)", robots: { index: false, follow: false } };

export default function Page() {
  return (
    <>
    <div className={styles.band} />
    <main className={styles.page}>
      <h1>Où partez-vous ?</h1>
      <p>Prix indicatifs pour un adulte, issus de recherches récentes. Le prix final est confirmé à la réservation, chez le partenaire.</p>
      <Chat />
    </main>
    </>
  );
}
