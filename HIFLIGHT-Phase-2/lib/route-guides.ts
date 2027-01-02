// Repères propres à chaque trajet : arrivée sur place et documents.
// Vérifiés le 26 novembre 2026 (exploitants des transports, conseils aux voyageurs, sites officiels d’autorisation).
// Les tarifs ne sont indiqués que lorsqu’ils étaient lisibles à cette date ; à revoir au moins chaque trimestre.
export type RouteGuide = {
  arrivalHeading: string;
  arrival: string[];
  documentsHeading?: string;
  documents?: string[];
  /** Date de vérification propre à ce repère, si elle diffère de routeGuidesCheckedOn. */
  checkedOn?: string;
  /** Titre de page orienté vers ce que les internautes cherchent ; {price} et {duration} sont remplacés. */
  searchTitle?: string;
  /** Titre et description spécifiques si les relevés sont insuffisants. */
  fallbackSearchTitle?: string;
  fallbackSearchDescription?: string;
};

/** Date de vérification d’un repère : la sienne, sinon la date générale. */
export const guideCheckedOn = (guide: RouteGuide) => guide.checkedOn ?? routeGuidesCheckedOn;

export const routeGuidesCheckedOn = "2026-11-26";

export const routeGuides: Record<string, RouteGuide> = {
  "paris-marrakech": {
    arrivalHeading: "De l’aéroport Ménara à la médina",
    arrival: [
      "Une navette en bus relie l’aéroport à la ville ; l’office des aéroports marocains l’annonce toutes les 20 minutes, et ALSA exploite la ligne Aéroport L19. Une station de taxis se trouve aussi sur l’esplanade, avec les tarifs affichés au parking taxi.",
      "Avec de grosses valises ou un riad au fond de la médina, prévoyez la fin du trajet à pied : ni le bus ni les voitures ne desservent forcément chaque porte. Demandez à votre hébergement le point de rendez-vous le plus proche."
    ],
    documentsHeading: "Passeport pour le Maroc : ce qu’il faut vérifier",
    documents: [
      "Pour un voyageur français, le passeport est obligatoire et doit rester valable pendant tout le séjour, y compris en voyage organisé. La carte d’identité ne le remplace pas.",
      "Contrôlez sa date d’expiration avant de payer le billet, pour chaque voyageur, enfants compris."
    ]
  },
  "paris-casablanca": {
    arrivalHeading: "De l’aéroport Mohammed V à Casablanca",
    arrival: [
      "La gare se trouve au sous-sol du terminal 1. Le train rejoint Casa-Voyageurs en une trentaine de minutes et dessert aussi Casa-Port ; le billet de 2e classe vers Casa-Voyageurs est annoncé à 50 dirhams.",
      "Avant de choisir un vol tardif, regardez l’horaire du dernier train sur le site de l’ONCF : il conditionne le coût réel de votre arrivée."
    ],
    documentsHeading: "Passeport pour le Maroc : ce qu’il faut vérifier",
    documents: [
      "Un Français doit présenter un passeport valable pendant toute la durée du séjour. C’est aussi le cas en voyage organisé : la carte d’identité ne suffit pas.",
      "Si vous continuez vers Rabat ou une autre ville, gardez ce passeport sur vous pendant le trajet."
    ]
  },
  "paris-alger": {
    arrivalHeading: "De l’aéroport Houari-Boumédiène au centre d’Alger",
    arrival: [
      "Un train de la SNTF relie l’aéroport à la gare d’Agha, au centre d’Alger, en une vingtaine de minutes.",
      "Les horaires peuvent être modifiés en cours d’année : vérifiez le dernier départ auprès de la SNTF avant de choisir un vol qui atterrit le soir."
    ],
    documentsHeading: "Visa pour l’Algérie : à anticiper avant le billet",
    documents: [
      "Un voyageur de nationalité française doit en principe obtenir un visa, auprès du consulat d’Algérie dont dépend son domicile. Si vous avez aussi la nationalité algérienne, renseignez-vous auprès du consulat sur les documents à présenter.",
      "Attendez de connaître votre délai d’obtention avant d’acheter un billet ni modifiable ni remboursable."
    ]
  },
  "paris-tunis": {
    arrivalHeading: "De Tunis-Carthage au centre de Tunis",
    arrival: [
      "Le bus urbain 635 de la TRANSTU relie l’aéroport à la station Tunis Marine, en passant par l’Ariana ; le gestionnaire de l’aéroport annonce environ 25 minutes et un départ par heure. Vérifiez qu’il circule encore à votre heure d’arrivée.",
      "Avec de gros bagages ou en soirée, le taxi est plus simple : demandez la mise en route du compteur au départ."
    ],
    documentsHeading: "Entrer en Tunisie : le passeport est obligatoire",
    documents: [
      "Depuis le 1er janvier 2025, tout visiteur doit présenter un passeport valable au moins 3 mois à la date d’entrée : la carte d’identité ne suffit pas. Pour un Français, aucun visa n’est demandé jusqu’à trois mois de séjour.",
      "Les binationaux franco-tunisiens sont soumis à des règles particulières, avec présentation de leurs deux passeports : vérifiez-les avant le départ."
    ]
  },
  "paris-barcelone": {
    arrivalHeading: "De l’aéroport El Prat au centre de Barcelone",
    arrival: [
      "L’Aerobús circule jour et nuit entre les deux terminaux et la place de Catalogne : c’est le choix le plus direct avec une valise.",
      "Le métro L9 Sud part des terminaux T1 et T2, avec un trajet d’environ 30 minutes sur la ligne, puis une correspondance pour le centre. Les stations de l’aéroport exigent un titre adapté : la carte de 10 trajets T-casual n’y est pas acceptée. TMB affiche le billet métro spécial aéroport à 5,90 € en 2026."
    ]
  },
  "paris-lisbonne": {
    arrivalHeading: "De l’aéroport de Lisbonne au centre, en métro",
    arrival: [
      "La station Aeroporto est le terminus de la ligne rouge. La ligne dessert la gare d’Oriente, puis permet de changer vers la ligne verte à Alameda, la jaune à Saldanha et la bleue à São Sebastião.",
      "Choisissez votre correspondance selon le quartier de votre hébergement. Avec de grosses valises ou une rue en pente à l’arrivée, comparez avec le taxi."
    ]
  },
  "paris-istanbul": {
    arrivalHeading: "De l’aéroport d’Istanbul (IST) au centre",
    arrival: [
      "La ligne de métro M11 rejoint Gayrettepe en une trentaine de minutes, avec une correspondance vers la ligne M2. Dans l’autre direction, elle va jusqu’à Halkalı, où passe le Marmaray.",
      "Ces repères ne valent que pour IST. Si votre billet indique Sabiha Gökçen (SAW), sur la rive asiatique, le trajet est différent : vérifiez le code avant de réserver."
    ],
    documentsHeading: "Carte d’identité ou passeport pour la Turquie",
    documents: [
      "Un Français est dispensé de visa pour un séjour touristique de 90 jours au plus sur 180 jours. Il lui faut une carte d’identité en cours de validité ou un passeport, dont la validité dépasse d’au moins 150 jours la date d’entrée.",
      "Pour éviter une difficulté à l’embarquement, le ministère français des Affaires étrangères conseille de préférer le passeport à une carte d’identité dont la date imprimée est dépassée."
    ]
  },
  "paris-new-york": {
    arrivalHeading: "De JFK à Manhattan",
    arrival: [
      "L’AirTrain relie les terminaux aux gares de Jamaica et de Howard Beach, où l’on prend le métro ou, à Jamaica, le train LIRR. Il est gratuit entre les terminaux et coûte 8,75 dollars pour rejoindre ou quitter ces deux gares ; le métro ou le train se paie en plus.",
      "Ce trajet concerne JFK. Si vous arrivez à Newark (EWR), les transports et les tarifs sont différents."
    ],
    documentsHeading: "ESTA et passeport avant de partir",
    documents: [
      "Un Français qui remplit les conditions du programme d’exemption de visa doit obtenir une autorisation ESTA avant le départ ; sinon, un visa est nécessaire. Le site officiel du gouvernement américain affiche des frais de 40,62 dollars.",
      "Faites la demande sur le site officiel uniquement, et avant d’acheter un billet non remboursable : une autorisation ne garantit pas à elle seule l’admission sur le territoire."
    ]
  },
  "paris-dubai": {
    arrivalHeading: "De l’aéroport DXB au centre de Dubaï, en métro",
    arrival: [
      "La ligne rouge du métro dessert les terminaux 1 et 3 de Dubai International (DXB). Vous pouvez acheter un titre aux guichets et aux distributeurs, ou prendre une carte Nol rechargeable.",
      "Le métro ne circule pas toute la nuit et son premier départ est plus tardif le dimanche : vérifiez les horaires du jour de votre arrivée. Les bus de l’aéroport exigent une carte Nol, sans paiement en espèces. Si votre billet indique Al Maktoum (DWC), le trajet n’est pas le même."
    ],
    documentsHeading: "Passeport pour Dubaï : six mois de validité",
    documents: [
      "Un Français est dispensé de visa pour un séjour de 90 jours au plus sur une période de 180 jours. Le passeport doit être en bon état et valable au moins 6 mois à la date d’entrée, sous peine de refoulement.",
      "Un passeport d’urgence n’offre aucune garantie d’entrée. Les autorités émiriennes restent libres d’accepter ou de refuser un voyageur."
    ]
  },
  "paris-montreal": {
    arrivalHeading: "De Montréal-Trudeau au centre-ville",
    arrival: [
      "L’autobus 747 de la STM relie l’aéroport au centre-ville, jour et nuit. Son titre, affiché à 11,25 dollars canadiens, donne aussi accès au réseau de bus et de métro de la STM pendant 24 heures.",
      "Si votre hébergement est loin d’un arrêt ou d’une station, comparez la durée et le coût avec le taxi."
    ],
    documentsHeading: "AVE pour le Canada : indispensable en avion",
    documents: [
      "Pour un séjour touristique ou d’affaires de moins de six mois, un Français n’a pas besoin de visa, mais doit obtenir une autorisation de voyage électronique (AVE) avant de prendre l’avion. Elle vaut jusqu’à cinq ans, sans dépasser la validité du passeport auquel elle est liée.",
      "Une escale dans un aéroport canadien est aussi concernée. L’AVE ne garantit pas l’entrée : la décision revient à l’agent à la frontière."
    ]
  },
  "paris-washington": {
    checkedOn: "2026-12-09",
    searchTitle: "Vol Paris Washington dès {price} € · {duration}",
    fallbackSearchTitle: "Vol Paris–Washington : durée et vols directs",
    fallbackSearchDescription: "Comparez les vols Paris–Washington pour vos dates : durée du vol direct, aéroport Dulles (IAD), escales et transfert vers le centre-ville.",
    arrivalHeading: "De l’aéroport de Dulles au centre de Washington",
    arrival: [
      "Si votre vol atterrit à Dulles (IAD), la ligne Silver du métro de Washington dessert l’aéroport et traverse le centre-ville. Comptez environ une heure de trajet jusqu’à Metro Center, plus le temps de rejoindre la station depuis le terminal.",
      "Le tarif du métro dépend de l’heure et de la distance (de 2,25 à 6,75 $ sur l’ensemble du réseau d’après le site du métro, wmata.com) : vérifiez-le avant de partir. Avec de gros bagages ou un vol tardif, comparez avec un taxi ou une voiture avec chauffeur."
    ],
    documentsHeading: "ESTA pour les États-Unis : à demander avant le billet",
    documents: [
      "Pour un séjour touristique de 90 jours au plus, un Français doit obtenir une autorisation de voyage électronique (ESTA) avant d’embarquer, avec un passeport biométrique valable pendant tout le séjour.",
      "Faites la demande uniquement sur le site officiel (esta.cbp.dhs.gov) : des sites intermédiaires facturent la même démarche beaucoup plus cher. Le montant a évolué ces derniers mois, vérifiez-le sur la page officielle avant de payer. L’ESTA ne garantit pas l’entrée : la décision finale revient à l’agent à la frontière."
    ]
  },
  "paris-la-reunion": {
    checkedOn: "2027-01-01",
    searchTitle: "Vol Paris La Réunion dès {price} € · {duration}",
    fallbackSearchTitle: "Vol Paris–La Réunion : vols directs, Saint-Denis",
    fallbackSearchDescription: "Comparez les vols Paris–La Réunion vers Saint-Denis (RUN) pour vos dates. Vol direct d’environ 11 h, départ Orly ou CDG, bagages à vérifier.",
    arrivalHeading: "D’Orly ou de CDG à votre hébergement à La Réunion",
    arrival: [
      "Des vols sans escale rejoignent Roland-Garros (RUN) depuis Paris-Orly (ORY) et Paris-Charles de Gaulle (CDG). Dans le comparateur, cochez « Vols directs uniquement » si vous ne voulez pas d’escale. Avant de payer, vérifiez le code de l’aéroport parisien et l’absence d’escale dans le détail de l’aller et du retour.",
      "À l’arrivée, la ligne T de Car Jaune dessert la gare routière de Saint-Denis, passe par Saint-Paul et Saint-Gilles-les-Bains sur la côte ouest et continue vers Saint-Pierre, dans le sud. Vérifiez les horaires pour le jour de votre arrivée et la distance entre l’arrêt et votre hébergement.",
      "Si le dernier car part avant votre arrivée ou si votre hébergement est loin d’un arrêt, comparez le taxi et la location de voiture. Les taxis attendent devant le terminal et les loueurs se trouvent à quelques mètres de l’aérogare."
    ],
    documentsHeading: "Carte d’identité ou passeport pour La Réunion ?",
    documents: [
      "Pour un voyageur français dont le trajet reste en France, une carte nationale d’identité ou un passeport en cours de validité suffit selon Service Public. Vérifiez aussi les documents acceptés par votre transporteur.",
      "En cas d’escale à l’étranger, les documents requis peuvent changer même sans quitter l’aéroport. Consultez la fiche F398 de Service Public selon le pays de transit et vérifiez les règles applicables si un mineur voyage."
    ]
  },
  "paris-pointe-a-pitre": {
    checkedOn: "2026-12-31",
    searchTitle: "Vol Paris–Pointe-à-Pitre dès {price} € : comparer",
    fallbackSearchTitle: "Vol Paris–Pointe-à-Pitre : direct, Orly ou CDG",
    fallbackSearchDescription: "Comparez Paris–Pointe-à-Pitre (PTP) pour vos dates. Vols directs vers la Guadeloupe, départ Orly ou CDG, bagages et transfert à l’arrivée.",
    arrivalHeading: "Orly ou CDG, puis rejoindre votre logement en Guadeloupe",
    arrival: [
      "L’aéroport de Guadeloupe liste Paris-Orly et Paris-Charles-de-Gaulle parmi ses destinations. Air Caraïbes propose notamment une liaison directe depuis Orly. Vérifiez l’aéroport exact et la durée sur votre offre, ainsi que le poids des bagages inclus et le trajet jusqu’au terminal parisien.",
      "Vous arrivez à l’aéroport Guadeloupe Maryse Condé (PTP), aux Abymes. Le réseau de bus urbains Karu’lis dessert l’aéroport. Des taxis et des loueurs agréés sont aussi disponibles. Selon votre hôtel, votre heure d’arrivée et vos bagages, comparez ces possibilités. Consultez le site guadeloupe.aeroport.fr pour les horaires et les conditions d’accès."
    ],
    documentsHeading: "Quels documents pour aller en Guadeloupe ?",
    documents: [
      "Pour un voyage direct depuis la métropole, un Français majeur peut voyager avec une carte nationale d’identité ou un passeport en cours de validité. Vérifiez aussi les conditions du transporteur : certaines compagnies ou agences peuvent exiger un passeport même sans escale hors de l’Union européenne. Pour un mineur, vérifiez également les documents requis selon sa situation.",
      "Si votre trajet passe par un pays situé en dehors de l’Union européenne et de l’espace Schengen, un passeport en cours de validité est nécessaire, même si vous restez en zone internationale. Vérifiez les règles de transit et les documents requis selon votre nationalité et votre itinéraire sur Service Public (fiche F398)."
    ]
  },
  "paris-bamako": {
    checkedOn: "2026-12-09",
    arrivalHeading: "Visa : à obtenir avant le départ",
    arrival: [
      "Un visa est obligatoire pour un Français. Il est délivré par les consulats généraux du Mali à Paris ou à Lyon, pour trente jours renouvelables sur place, et uniquement sur rendez-vous.",
      "Il n’est pas possible de l’obtenir à l’arrivée à l’aéroport de Bamako : un voyageur sans visa est refoulé. Attendez de l’avoir en main avant d’acheter un billet ni modifiable ni remboursable."
    ],
    documentsHeading: "Vaccin et passeport",
    documents: [
      "Un carnet de vaccination attestant de la fièvre jaune est demandé.",
      "Les binationaux franco-maliens sans visa sur leur passeport français doivent présenter un passeport malien en cours de validité."
    ]
  }
};
