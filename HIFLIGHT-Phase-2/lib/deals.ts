// Sélection de bons plans contrôlée le 2 décembre 2026.
// Chaque offre a une date de fin : la carte disparaît toute seule de l’accueil une fois passée.
export type Deal = {
  title: string;
  sub: string;
  /** Texte avant le chiffre, le chiffre mis en avant, puis le texte après. */
  before?: string;
  figure?: string;
  after?: string;
  cta?: string;
  image: string;
  /** Fin de l’offre (ISO) : au-delà, la carte n’est plus affichée. */
  end: string;
  href: string;
  /** Lien interne (article) ou externe (page de l’offre). */
  external: boolean;
  alt: string;
};

export const dealsCheckedOn = "2 décembre 2026";

// Les cartes arrivées à échéance sont retirées aussi du HTML initial.
export const deals: Deal[] = [];
