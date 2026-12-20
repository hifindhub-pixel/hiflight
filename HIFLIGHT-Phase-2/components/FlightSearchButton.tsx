import styles from './FlightSearchButton.module.css';

/** Bouton de recherche sobre : libellé + pastille corail avec une loupe, qui devient un petit indicateur pendant l'ouverture. */
export default function FlightSearchButton({ launching }: { launching: boolean }) {
  return (
    <button className={`search-button ${styles.button}`} type="submit" disabled={launching} aria-busy={launching}>
      <span className={styles.label}>{launching ? 'Recherche…' : 'Rechercher'}</span>
      <b className={styles.icon} aria-hidden="true">
        {launching
          ? <span className={styles.spinner} />
          : <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6" /><path d="m16 16 4 4" /></svg>}
      </b>
    </button>
  );
}
