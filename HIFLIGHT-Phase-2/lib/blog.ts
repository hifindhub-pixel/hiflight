/** Encadré mis en avant dans une section : un piège à éviter, une astuce ou une précision utile. */
export type BlogCallout = { kind: "piege" | "astuce" | "info"; title?: string; text: string };

export type BlogSection = { heading: string; paragraphs: string[]; list?: string[]; callout?: BlogCallout; table?: { headers: string[]; rows: string[][] }; /** Tableau de prix HiFlight en direct pour ces trajets (slugs). */ routeTable?: string[] };

export type BlogPost = {
  slug: string;
  title: string;
  /** Titre court pour la balise <title> (le gabarit ajoute « | HiFlight »). */
  metaTitle: string;
  description: string;
  published: string;
  updated: string;
  readingMinutes: number;
  intro: string;
  sections: BlogSection[];
  relatedRoutes: string[];
  /** Afficher des liens de comparaison sans durée ni tarif lorsque le guide ne peut pas documenter ces estimations. */
  hideRelatedRouteEstimates?: boolean;
  /** Articles complémentaires à afficher en priorité dans « À lire aussi ». */
  relatedPosts?: string[];
  /** Image d’en-tête : chemin public (ex. /blog/mon-article.webp). Sans image, un visuel de repli est affiché. */
  heroImage?: string;
  /** Rubrique affichée en tête d’article et utilisée par les filtres de la page Conseils voyage. */
  category?: "Bons plans" | "Destinations" | "Conseils";
  /** Date (AAAA-MM-JJ) après laquelle l’offre décrite est terminée : l’article reste en ligne avec un bandeau, sort du sitemap et de la liste, et passe en noindex (effet au prochain build, donc sous 24 h). */
  expires?: string;
  /** Compte à rebours affiché en tête d’article. */
  countdown?: { to: string };
  /** FAQ affichée en fin d’article et balisée pour Google. */
  faq?: { question: string; answer: string }[];
};

export const blogPosts: BlogPost[] = [
  {
    "slug": "vol-algerie-ete-quand-reserver",
    "category": "Destinations",
    "metaTitle": "Vol Algérie été 2027 : quand comparer ?",
    "title": "Vol pour l’Algérie à l’été 2027 : comparer le billet et le budget réel",
    "description": "Vol pour l’Algérie à l’été 2027 : calendrier scolaire, dates à comparer, aéroports de départ, bagages et coût total avant réservation.",
    "heroImage": "https://images.unsplash.com/photo-1706002027900-a1be40d0627e?auto=format&fit=crop&w=1600&q=75",
    "published": "2026-10-30",
    "updated": "2026-12-20",
    "readingMinutes": 5,
    "intro": "Si vos dates de juillet ou août 2027 sont fixes, commencez à comparer maintenant pour établir un premier repère. Il n’existe toutefois pas de délai universel garantissant le meilleur prix. Réservez lorsqu’une combinaison vérifiée — dates, bagages, aéroports et conditions — entre dans votre budget plutôt que d’attendre une baisse incertaine.",
    "sections": [
      {
        "heading": "Le repère à inscrire dans votre calendrier",
        "paragraphs": [
          "En métropole, les cours se terminent le samedi 3 juillet 2027 dans les zones A, B et C. Si votre calendrier le permet, comparez les mêmes trajets avant et après ce week-end au lieu de choisir immédiatement le premier samedi des vacances.",
          "Testez plusieurs durées de séjour séparément. Décaler l’aller sans vérifier le retour peut reporter le surcoût sur le retour et fausser la comparaison."
        ]
      },
      {
        "heading": "Comparer tôt, sans prétendre deviner le prix futur",
        "paragraphs": [
          "Commencez par relever plusieurs combinaisons de dates réellement possibles, avec le même nombre de voyageurs et le même bagage. Vous obtenez ainsi une base comparable ; un seul prix aperçu un jour donné ne dit pas si le billet suivant sera plus cher ou moins cher.",
          "Quand une combinaison entre dans votre budget, relisez ses conditions avant de décider : modification, remboursement, aéroport exact et durée totale. Attendre une baisse reste un pari, pas une règle de réservation."
        ]
      },
      {
        "heading": "Les prix observés avant le cœur de l’été",
        "paragraphs": [
          "Le tableau ci-dessous porte sur les six prochains mois : au 20 décembre 2026, il ne couvre donc pas juillet et août 2027. Utilisez-le pour comparer les trajets disponibles avant l’été, pas comme une promesse de tarif estival. Les planchers aller-retour sont issus des relevés HiFlight et le tarif final se confirme au moment de la recherche."
        ],
        "routeTable": [
          "paris-alger",
          "alger-paris",
          "paris-oran",
          "oran-paris",
          "marseille-alger",
          "lyon-alger",
          "toulouse-alger"
        ]
      },
      {
        "heading": "Élargir le départ sans allonger tout le voyage",
        "paragraphs": [
          "Paris n’est pas le seul point de départ. L’aéroport de Marseille affiche notamment des liaisons directes vers Alger, Oran, Constantine, Annaba et Béjaïa. L’aéroport de Lille affiche aussi des vols directs vers Oran sur une partie de l’année 2027. Les programmes pouvant évoluer, vérifiez toujours vos dates exactes.",
          "Comparez ensuite le coût porte à porte : transport jusqu’à l’aéroport, stationnement éventuel, nuit d’hôtel et trajet entre l’aéroport d’arrivée et votre destination finale. Un billet moins cher peut coûter davantage une fois ces postes ajoutés."
        ]
      },
      {
        "heading": "Mettre le même bagage dans chaque comparaison",
        "paragraphs": [
          "Les franchises diffèrent selon le transporteur, le tarif et parfois l’appareil. Vérifiez le nombre de pièces, leur poids, le bagage cabine et le prix d’un ajout avant le départ. Une offre sans bagage en soute ne se compare pas directement à une offre qui en inclut un.",
          "Notez aussi l’heure d’arrivée et les conditions de modification. Si le billet est vendu par une agence, vérifiez qui gère une demande de changement ou de remboursement."
        ]
      },
      {
        "heading": "Direct ou escale : regarder la durée totale",
        "paragraphs": [
          "Ne comparez pas seulement le montant. Pour une correspondance, ajoutez le temps d’escale et vérifiez si les deux segments figurent sur une même réservation. Pour un vol direct, contrôlez l’aéroport d’arrivée : Alger, Oran ou Constantine ne répondent pas au même trajet final.",
          "La bonne option est celle qui reste cohérente après addition du billet, des bagages, des accès aux aéroports et du temps de voyage."
        ]
      }
    ],
    "relatedRoutes": [
      "paris-alger",
      "alger-paris",
      "paris-oran",
      "oran-paris",
      "marseille-alger",
      "lyon-alger",
      "toulouse-alger"
    ],
    "relatedPosts": [
      "quand-reserver-vol-pas-cher",
      "compagnies-low-cost-frais-caches",
      "vol-pas-cher-depuis-province"
    ],
    "faq": [
      {
        "question": "Quand commencent les vacances d’été 2027 en métropole ?",
        "answer": "Les cours se terminent le samedi 3 juillet 2027 dans les zones A, B et C. Les élèves qui n’ont pas cours le samedi partent après les cours du vendredi."
      },
      {
        "question": "Quand réserver un vol pour l’Algérie à l’été 2027 ?",
        "answer": "Si vos dates sont fixes, commencez à comparer maintenant. Il n’existe pas de délai garantissant le meilleur prix : réservez lorsqu’une combinaison vérifiée entre dans votre budget, plutôt que d’attendre une baisse incertaine."
      },
      {
        "question": "Faut-il toujours partir de Paris pour aller en Algérie ?",
        "answer": "Non. Plusieurs aéroports régionaux proposent des liaisons directes selon la destination et la saison. Comparez le coût porte à porte, pas seulement le billet."
      }
    ]
  },
  {
    "slug": "vol-paris-marrakech-guide",
    "category": "Destinations",
    "metaTitle": "Paris–Marrakech : quel aéroport, bagages et transfert ?",
    "title": "Vol Paris–Marrakech : quel aéroport choisir et comment préparer le trajet ?",
    "description": "Paris–Marrakech : comparez Orly, Roissy et Beauvais, la durée de vol et les bagages. Organisez votre transfert depuis Marrakech-Ménara avant de réserver.",
    "heroImage": "https://images.unsplash.com/photo-1596750320291-a082a23dcc19?auto=format&fit=crop&w=1600&q=75",
    "published": "2026-10-30",
    "updated": "2026-12-28",
    "readingMinutes": 6,
    "intro": "Pour préparer un vol Paris–Marrakech, commencez par choisir l’aéroport de départ : Orly, Charles-de-Gaulle ou Beauvais selon les offres à vos dates. Comparez ensuite le budget complet, bagages et trajets vers les aéroports compris. À l’arrivée, prévoyez le transfert entre Marrakech-Ménara (RAK) et votre hébergement.",
    "sections": [
      {
        "heading": "Combien de temps dure le vol Paris–Marrakech ?",
        "paragraphs": [
          "Un vol direct dure autour de 3 h à 3 h 30 selon le programme. Des liaisons sont notamment proposées par Transavia depuis Orly et Air France depuis Charles-de-Gaulle ; vérifiez les compagnies qui opèrent réellement à vos dates.",
          "Si vous envisagez une escale, vérifiez le temps total de voyage, les bagages et les conditions de correspondance avant de comparer le prix avec le direct."
        ]
      },
      {
        "heading": "Orly, Roissy ou Beauvais ?",
        "paragraphs": [
          "Pour chaque offre vers Marrakech, relevez le code IATA de départ : ORY (Orly), CDG (Charles-de-Gaulle) ou BVA (Beauvais). Beauvais est plus éloigné du centre de Paris : vérifiez la durée et le prix du trajet en navette ou en voiture avant de choisir.",
          "Faites le calcul complet avant de choisir : billet, bagage, transport jusqu’à l’aéroport. Notre comparatif Orly, Roissy et Beauvais détaille chaque cas."
        ]
      },
      {
        "heading": "Prix de référence quand des relevés sont disponibles",
        "paragraphs": [
          "Les montants ci-dessous, lorsqu’ils sont disponibles, sont des prix indicatifs aller-retour issus des offres observées. Lancez une recherche pour vos dates, puis vérifiez le montant final et les bagages chez le partenaire."
        ],
        "routeTable": [
          "paris-marrakech",
          "lyon-marrakech",
          "marseille-marrakech",
          "paris-casablanca"
        ]
      },
      {
        "heading": "De l’aéroport Ménara à votre riad",
        "paragraphs": [
          "Selon l’Office national des aéroports (ONDA), Marrakech-Ménara accueille un guichet unique de réservation de taxis à droite de la sortie Arrivées.",
          "Une navette relie aussi l’aéroport et la ville ; son arrêt se trouve près de l’entrée du parking P1. Vérifiez les horaires et le tarif sur place, notamment pour une arrivée tardive.",
          "Pour un taxi depuis l’aéroport, consultez le tarif affiché correspondant à votre destination et réglez la course au guichet. Vous pouvez aussi demander à votre riad un devis de transfert avant le départ.",
          "Autre détail : la médina est quasiment fermée aux voitures. Votre taxi vous dépose à une porte, et le dernier tronçon se fait à pied ou avec un porteur. Demandez à votre hébergement le point de rendez-vous exact."
        ]
      },
      {
        "heading": "Quand partir",
        "paragraphs": [
          "Le printemps et l’automne conviennent aux visites en plein air si vous préférez éviter les fortes chaleurs de l’été. Pour le billet, comparez plusieurs dates, en particulier autour des vacances scolaires et des ponts ; aucune période ne garantit un prix bas."
        ]
      },
      {
        "heading": "Bagages et papiers",
        "paragraphs": [
          "Les tarifs les plus bas n’incluent pas toujours de bagage en soute. Comparez avec la valise comprise : notre guide sur le vrai prix d’un billet détaille les options à surveiller.",
          "Pour les formalités d’entrée au Maroc (validité du passeport, durée de séjour), tout dépend de votre nationalité : le plus sûr reste le site du ministère français des Affaires étrangères."
        ]
      },
      {
        "heading": "Le budget réel",
        "paragraphs": [
          "Ajoutez au billet le bagage, le trajet jusqu’à l’aéroport de départ et le transfert à l’arrivée. C’est ce total qui permet de comparer deux offres, pas le prix d’appel."
        ]
      }
    ],
    "relatedRoutes": [
      "paris-marrakech",
      "marrakech-paris",
      "lyon-marrakech",
      "paris-casablanca"
    ],
    "relatedPosts": ["orly-roissy-beauvais-quel-aeroport"],
    "faq": [
      {
        "question": "Combien de temps dure le vol Paris – Marrakech ?",
        "answer": "Environ 3 h à 3 h 30 en vol direct, selon le programme."
      },
      {
        "question": "Quelles compagnies volent entre Paris et Marrakech ?",
        "answer": "Transavia propose notamment des vols depuis Orly et Air France depuis Charles-de-Gaulle. Consultez les offres à vos dates pour connaître les compagnies disponibles."
      },
      {
        "question": "Comment aller de l’aéroport de Marrakech au centre ?",
        "answer": "Utilisez le guichet officiel de réservation de taxis à droite de la sortie Arrivées, la navette près du parking P1 ou un transfert convenu avec votre hébergement. Vérifiez le tarif et les horaires avant de choisir."
      },
      {
        "question": "Beauvais, c’est vraiment moins cher ?",
        "answer": "Pas nécessairement. Ajoutez au billet le coût aller-retour du trajet jusqu’à Beauvais, les bagages et les conditions de l’offre, puis comparez avec Orly ou Roissy."
      }
    ]
  },
  {
    "slug": "orly-roissy-beauvais-quel-aeroport",
    "category": "Conseils",
    "metaTitle": "Orly, Roissy ou Beauvais : quel aéroport choisir ?",
    "title": "Orly, Roissy ou Beauvais : le billet le moins cher n’est pas toujours le bon",
    "description": "Orly, Roissy-Charles de Gaulle ou Beauvais : accès, temps de transfert et prix total pour choisir l’aéroport parisien qui vous convient vraiment.",
    "heroImage": "https://images.unsplash.com/photo-1542296332-2e4473faf563?auto=format&fit=crop&w=1600&q=75",
    "published": "2026-10-30",
    "updated": "2026-11-03",
    "readingMinutes": 4,
    "intro": "On repère un vol à 29 €, on clique, et ce n’est qu’au moment de payer qu’on lit « Beauvais ». Choisir son aéroport, c’est choisir son trajet, son budget transfert et parfois sa compagnie. Mieux vaut le faire les yeux ouverts.",
    "sections": [
      {
        "heading": "Roissy-Charles de Gaulle, le géant",
        "paragraphs": [
          "Au nord-est de Paris, c’est le plus grand aéroport de la région et celui qui propose le plus de vols long-courriers. Le RER B le relie au centre. Prévoyez de la marge, surtout en cas de perturbations, parce que le RER B a ses jours.",
          "Pour un long-courrier ou un vol avec correspondance, CDG est souvent le choix évident."
        ]
      },
      {
        "heading": "Orly, le plus proche",
        "paragraphs": [
          "Au sud de Paris, Orly est plus près du centre et dessert beaucoup de destinations en Europe, au Maghreb et en outre-mer. Le tramway T7 et la ligne 14 du métro ont amélioré l’accès, selon l’endroit d’où vous partez. Si vous habitez au sud de la capitale, Orly peut vous faire gagner un temps précieux par rapport à Roissy."
        ]
      },
      {
        "heading": "Beauvais, le pari du bas prix",
        "paragraphs": [
          "Beauvais accueille surtout des compagnies low cost. Il est à plus d’une heure de Paris en navette : le billet peut être nettement moins cher, mais le transfert coûte du temps et de l’argent, et les navettes suivent les horaires des vols.",
          "Ça vaut le coup quand l’écart de prix est net et que vos horaires collent. Sinon, c’est souvent un faux bon plan."
        ]
      },
      {
        "heading": "Faire le vrai calcul",
        "paragraphs": [
          "Pour chaque offre, additionnez le billet avec les bagages dont vous avez besoin, le coût du trajet jusqu’à l’aéroport (transports, taxi ou parking), et le temps perdu en route. Regardez aussi l’horaire de retour : atterrir tard le soir change la facture du taxi."
        ]
      }
    ],
    "relatedRoutes": [
      "paris-marrakech",
      "paris-barcelone",
      "paris-lisbonne"
    ],
    "faq": [
      {
        "question": "Quel aéroport parisien est le plus proche du centre ?",
        "answer": "Orly est généralement plus proche que Roissy, et bien plus proche que Beauvais."
      },
      {
        "question": "Beauvais est-il vraiment moins cher ?",
        "answer": "Le billet est souvent moins cher, mais la navette s’ajoute au prix et au temps de trajet. Faites le total avant de choisir."
      }
    ]
  },
  {
    "slug": "quand-reserver-vol-pas-cher",
    "category": "Conseils",
    "metaTitle": "Quand réserver un vol pas cher ? Les bonnes dates",
    "title": "Quand réserver un vol pas cher ? Ce qui joue vraiment, et ce qui est légende",
    "description": "Mardi à 3 h du matin, dernière minute, vacances scolaires : ce qui change réellement le prix d’un billet d’avion, et ce qui n’est que légende.",
    "heroImage": "https://images.unsplash.com/photo-1594386245199-289c2fe0bd0a?auto=format&fit=crop&w=1600&q=75",
    "published": "2026-11-02",
    "updated": "2026-11-07",
    "readingMinutes": 7,
    "intro": "On vous l’a sûrement déjà dit : il faut réserver un mardi, tard le soir, en navigation privée. Une bonne partie de ces conseils tient de la légende. Ce qui change réellement le prix d’un billet est plus banal, et plus utile : la date du voyage, la souplesse que vous avez, et le moment où vous comparez.",
    "sections": [
      {
        "heading": "Le jour du voyage compte plus que le jour de l’achat",
        "paragraphs": [
          "Une compagnie fixe ses prix en fonction du remplissage de chaque vol. Ce qui pèse sur votre tarif, c’est donc la date de départ : un vol en milieu de semaine coûte souvent moins qu’un vendredi ou un dimanche, et les vacances scolaires tirent tout vers le haut.",
          "Sur chaque page de vol HiFlight, un tableau indique le jour de la semaine le moins cher quand on a assez de relevés. Jetez-y un œil avant de choisir vos dates."
        ]
      },
      {
        "heading": "Regarder un mois, pas une date",
        "paragraphs": [
          "Le prix d’un même trajet bouge beaucoup d’un mois à l’autre. Le calendrier des prix, dans le formulaire de recherche, montre en quelques secondes où se trouvent les creux : il suffit ensuite de viser cette fenêtre.",
          "Si vos dates sont fixes, comparez au moins la veille et le lendemain. Parfois, un seul jour de décalage suffit à économiser."
        ]
      },
      {
        "heading": "Réserver tôt ou attendre ?",
        "paragraphs": [
          "Même les grands comparateurs ne donnent pas la même fenêtre : certains guides parlent de 6 à 8 semaines à l’avance pour l’Europe, d’autres d’un idéal à 5 ou 6 mois selon le trajet. C’est bien la preuve qu’aucune règle ne vaut pour tous les vols.",
          "Pour les périodes très demandées (été, fêtes, ponts), attendre réduit le choix et pousse les prix à la hausse. Pour une escapade hors vacances, les tarifs restent souvent stables plusieurs semaines. Le plus sûr : comparer dès que vous avez une idée de dates, repérer la fourchette habituelle de votre trajet, puis acheter quand une offre vous semble raisonnable. Sans point de repère, impossible de savoir si un prix est bon."
        ]
      },
      {
        "heading": "La dernière minute : bon plan ou fausse bonne idée ?",
        "paragraphs": [
          "Sur les trajets très demandés (vacances, ponts, week-ends), les places à petit prix partent vite. À quelques jours du départ, il reste surtout les tarifs élevés. Si vous devez partir à une date précise, n’attendez pas.",
          "Hors vacances, sur un trajet peu demandé, un vol resté peu rempli peut voir son prix baisser. Ce n’est jamais garanti. Plus vous êtes souple sur le jour, l’heure et la destination, plus vous avez de chances de tomber sur une bonne affaire ; si vous ne l’êtes pas, la dernière minute est un pari.",
          "Pour un départ imminent, regardez le calendrier du mois, testez le milieu de semaine, comparez deux ou trois aéroports et ajoutez le bagage au prix. Vérifiez aussi l’horaire : un vol à 6 h du matin ou à minuit peut imposer un taxi qui efface l’économie."
        ]
      },
      {
        "heading": "Vacances scolaires 2026-2027 : les dates à connaître",
        "paragraphs": [
          "Quand tout le monde part en même temps, les places à petit prix disparaissent vite et les compagnies ouvrent ensuite des tarifs plus élevés. On ne peut pas changer le calendrier, mais on peut le connaître avant de réserver.",
          "D’après le calendrier officiel, la Toussaint s’achève le lundi 2 novembre 2026. Noël court du samedi 19 décembre 2026 au lundi 4 janvier 2027, pour les trois zones. Les vacances d’hiver sont décalées : elles commencent le 6 février 2027 en zone C, le 13 février en zone A, et se terminent début mars en zone B. Celles de printemps vont du 3 au 19 avril (zone C), du 10 au 26 avril (zone A) et du 17 avril au 3 mai (zone B). Les vacances d’été débutent le samedi 3 juillet 2027, et le pont de l’Ascension tombe le vendredi 7 mai 2027.",
          "Ce qui aide : comparer dès que vos dates sont connues, décaler d’un jour ou deux (partir un mercredi plutôt que le samedi), et regarder un départ direct depuis votre région, qui revient parfois moins cher que Paris, train compris. En famille, calculez le prix pour tous les voyageurs, bagages inclus, plutôt que le prix d’un billet, et vérifiez les règles pour les enfants auprès de la compagnie : elles ne sont pas les mêmes partout."
        ]
      },
      {
        "heading": "Quelques trajets, au prix du moment",
        "paragraphs": [
          "Relevés récents du réseau de partenaires HiFlight, recalculés chaque jour : ce sont des planchers aller-retour pour des départs dans les six prochains mois, pas des prix garantis. Le tarif final se confirme chez le partenaire."
        ],
        "routeTable": [
          "paris-barcelone",
          "paris-lisbonne",
          "paris-marrakech",
          "paris-londres"
        ]
      },
      {
        "heading": "Trois légendes à oublier",
        "paragraphs": [
          "Réserver le mardi à 3 h du matin : les sources se contredisent et rien ne prouve un effet fiable. Ce qui change le prix, c’est le trajet et la date du voyage.",
          "Effacer ses cookies ou passer en navigation privée : l’effet n’est pas démontré. Comparer sur plusieurs sites est plus utile.",
          "Toujours attendre la dernière minute : pour les périodes demandées, on réduit surtout son choix et on fait monter la note."
        ]
      }
    ],
    "relatedRoutes": [
      "paris-barcelone",
      "paris-lisbonne",
      "paris-marrakech",
      "paris-londres",
      "lyon-barcelone"
    ],
    "relatedPosts": [
      "vol-algerie-ete-quand-reserver"
    ],
    "faq": [
      {
        "question": "Y a-t-il un jour de la semaine où réserver est moins cher ?",
        "answer": "Rien ne prouve un effet fiable du jour de l’achat. Ce qui compte, c’est le jour du voyage : le milieu de semaine est souvent moins cher."
      },
      {
        "question": "Faut-il réserver plusieurs mois à l’avance ?",
        "answer": "Pour l’été, les ponts et les fêtes, oui, mieux vaut comparer tôt. Hors vacances, les prix restent souvent stables plusieurs semaines."
      },
      {
        "question": "Les vols de dernière minute sont-ils moins chers ?",
        "answer": "Rarement sur les trajets demandés. Cela peut marcher hors vacances si vous êtes très flexible sur les dates et la destination."
      },
      {
        "question": "Quelles sont les dates des vacances de Noël 2026 ?",
        "answer": "Du samedi 19 décembre 2026 au lundi 4 janvier 2027, pour les trois zones scolaires."
      },
      {
        "question": "Les prix affichés sont-ils garantis ?",
        "answer": "Non, ce sont des prix indicatifs relevés récemment. Le prix final est confirmé chez le partenaire au moment de la réservation."
      }
    ]
  },
  {
    "slug": "vol-pas-cher-depuis-province",
    "category": "Conseils",
    "metaTitle": "Vol pas cher depuis la province : Maroc et Tunisie",
    "title": "Partir de Lyon, Marseille, Nice, Toulouse… ou de Paris ? Maroc, Tunisie et le reste",
    "description": "Départ de province ou de Paris ? Les villes desservies vers le Maroc et la Tunisie, les périodes chères et comment comparer le prix réel.",
    "heroImage": "https://images.unsplash.com/photo-1602087594298-706ccc894bfd?auto=format&fit=crop&w=1600&q=75",
    "published": "2026-11-02",
    "updated": "2026-11-07",
    "readingMinutes": 7,
    "intro": "Beaucoup de gens prennent le train jusqu’à Paris par réflexe, parce que « c’est là que sont les vols ». Les grands aéroports régionaux proposent pourtant des liaisons directes vers le Maghreb, l’Espagne, le Portugal ou le Royaume-Uni. La vraie question est de savoir si l’addition finale est meilleure.",
    "sections": [
      {
        "heading": "Le coût caché d’un départ de Paris",
        "paragraphs": [
          "Un billet moins cher depuis Paris peut redevenir plus cher une fois ajoutés le train, parfois la nuit d’hôtel et la journée de décalage. Pour comparer honnêtement, il faut compter le trajet de porte à porte."
        ]
      },
      {
        "heading": "Ce que la province dessert vraiment",
        "paragraphs": [
          "Le Maroc est desservi depuis Paris, mais aussi depuis Bâle-Mulhouse, Bordeaux, Lille, Lyon, Marseille, Nantes, Nice, Strasbourg et Toulouse, d’après les offres que nous avons relevées. Pour l’Algérie, Transavia annonce huit villes françaises, dont Nantes, Lyon, Toulouse, Nice et Marseille. Vers la Tunisie, Tunis est reliée depuis Paris-Orly, Lyon, Marseille, Nice, Nantes, Toulouse et Montpellier.",
          "Les lignes ne sont pas toutes quotidiennes, et l’offre bouge avec la saison : vérifiez les jours de desserte. Sur HiFlight, chaque départ a sa page, avec la durée, les prix mois par mois et les jours les moins chers."
        ]
      },
      {
        "heading": "Les prix du moment, ville par ville",
        "paragraphs": [
          "Relevés récents du réseau de partenaires HiFlight, recalculés chaque jour : ce sont des planchers aller-retour pour des départs dans les six prochains mois, pas des prix garantis. Le tarif final se confirme chez le partenaire."
        ],
        "routeTable": [
          "lyon-barcelone",
          "marseille-marrakech",
          "nice-londres",
          "toulouse-casablanca",
          "bordeaux-marrakech",
          "nantes-lisbonne"
        ]
      },
      {
        "heading": "Maroc et Tunisie : les périodes qui coûtent le plus",
        "paragraphs": [
          "Les vacances scolaires, les ponts et les fêtes religieuses concentrent la demande. Comme les dates des fêtes bougent chaque année, regardez les prix autour de ces dates avant de vous décider. En dehors de ces pics, un départ en semaine est souvent nettement moins cher.",
          "Beaucoup de voyageurs emportent plus qu’un petit sac sur ces trajets : comparez le prix avec le bagage en soute, car un tarif d’appel sans valise n’est pas toujours le moins cher au final. Côté formalités d’entrée, tout dépend de votre nationalité et de la durée du séjour : vérifiez sur le site officiel avant de réserver."
        ]
      },
      {
        "heading": "Comparer deux aéroports en deux minutes",
        "paragraphs": [
          "Ouvrez la page de votre ville, puis celle de la ville voisine ou de Paris. Notez le prix de départ, la durée, et ce que coûte le trajet jusqu’à l’aéroport. Gardez le total le plus bas, avec une marge de sécurité pour le voyage vers l’aéroport."
        ]
      }
    ],
    "relatedRoutes": [
      "lyon-barcelone",
      "marseille-marrakech",
      "nice-londres",
      "toulouse-casablanca",
      "bordeaux-marrakech",
      "nantes-lisbonne",
      "paris-marrakech",
      "paris-tunis"
    ],
    "faq": [
      {
        "question": "Est-ce toujours moins cher de partir de sa ville ?",
        "answer": "Non, pas toujours. Comparez le prix total avec le train ou la voiture jusqu’à l’aéroport de Paris."
      },
      {
        "question": "Les vols depuis la province sont-ils quotidiens ?",
        "answer": "Pas toujours. Certaines lignes ne volent que quelques fois par semaine, et l’offre change selon la saison."
      },
      {
        "question": "Quand les vols pour le Maroc sont-ils les moins chers ?",
        "answer": "Hors vacances scolaires et hors fêtes, surtout en semaine. Regardez le calendrier des prix par mois avant de fixer vos dates."
      },
      {
        "question": "Y a-t-il des vols directs vers Tunis depuis la province ?",
        "answer": "Oui, depuis plusieurs villes comme Lyon, Marseille, Nice, Toulouse ou Nantes, avec une offre qui varie selon la saison."
      }
    ]
  },
  {
    "slug": "week-end-europe-vol-pas-cher",
    "category": "Conseils",
    "metaTitle": "Week-end pas cher en Europe : quel vol choisir ?",
    "title": "Un week-end en Europe sans se ruiner : partez du budget, pas de la ville",
    "description": "Comparez le coût d’un week-end en Europe à vos dates : vol aller-retour, bagages, transferts, hébergement et temps sur place.",
    "heroImage": "https://images.unsplash.com/photo-1616038242814-a6eac7845d88?auto=format&fit=crop&w=1600&q=75",
    "published": "2026-11-02",
    "updated": "2026-12-30",
    "readingMinutes": 4,
    "intro": "Au lieu de demander « combien coûte un vol pour Barcelone ? », partez de votre budget : « où puis-je passer le week-end, transport et logement compris ? » Un billet avantageux ne suffit pas si le transfert est cher ou si les horaires vous laissent peu de temps sur place.",
    "sections": [
      {
        "heading": "Comparer des villes, pas une seule",
        "paragraphs": [
          "Comparez Barcelone, Lisbonne, Londres, Rome et Madrid aux mêmes dates d’aller et de retour, depuis le même aéroport de départ. Gardez le même nombre de voyageurs et les mêmes besoins en bagages. Pour chaque ville, additionnez le vol aller-retour, les bagages payants dont vous avez besoin, les transferts dans les deux sens et l’hébergement pour le même nombre de nuits. Prévoyez aussi les repas, les déplacements et les visites."
        ]
      },
      {
        "heading": "Tester d’autres dates si vous êtes flexible",
        "paragraphs": [
          "Si vos dates sont flexibles, testez un autre départ en gardant la même durée de séjour. Si vous ajoutez une nuit, comptez-la avant de comparer. Pour estimer vos heures utiles sur place, regardez quand vous pourrez rejoindre votre hébergement à l’aller et quand vous devrez repartir vers l’aéroport au retour."
        ]
      },
      {
        "heading": "Billets aller-retour : repères depuis Paris",
        "paragraphs": [
          "Le tableau donne des repères pour le billet aller-retour au départ de Paris. Les prix les plus bas ont été relevés sur une fenêtre de six mois, sans filtre sur les séjours de week-end. Lorsqu’elle est renseignée, la colonne « Jour le moins cher » repose sur la moyenne des prix les plus bas relevés pour chaque date, regroupés par jour de la semaine. Elle ne donne pas les dates d’une offre précise. Ce n’est ni un classement des week-ends ni un tarif garanti pour vos dates."
        ],
        "routeTable": [
          "paris-barcelone",
          "paris-lisbonne",
          "paris-londres",
          "paris-rome",
          "paris-madrid"
        ]
      },
      {
        "heading": "Les pièges des vols courts",
        "paragraphs": [
          "Vérifiez sur chaque vol si votre tarif couvre un petit sac sous le siège, une valise cabine ou un bagage en soute. Contrôlez les dimensions et le poids autorisés ; ajoutez au prix les bagages dont vous avez besoin sur chaque trajet. Le guide « Le vrai prix d’un billet d’avion », dans À lire aussi, détaille les options à surveiller.",
          "Vérifiez les aéroports exacts et les horaires du premier ou du dernier transport entre l’aéroport et votre hébergement. Si vous envisagez un autre aéroport de départ, refaites le calcul en incluant le trajet depuis chez vous, à l’aller comme au retour."
        ]
      }
    ],
    "relatedRoutes": [
      "paris-barcelone",
      "paris-lisbonne",
      "paris-londres",
      "paris-rome",
      "paris-madrid"
    ],
    "faq": [
      {
        "question": "Quelle ville européenne est la moins chère pour un week-end ?",
        "answer": "Il n’y a pas de ville systématiquement moins chère : le coût dépend de vos dates et de votre aéroport de départ. Pour comparer les destinations, gardez ces critères identiques et additionnez le vol avec vos bagages, les transferts et l’hébergement."
      },
      {
        "question": "Vaut-il mieux partir le vendredi ou le jeudi ?",
        "answer": "Partir le jeudi plutôt que le vendredi ne garantit pas un tarif plus bas. Comparez les allers-retours disponibles et le coût complet de chaque séjour, surtout si le changement de jour ajoute une nuit."
      }
    ],
    "hideRelatedRouteEstimates": true,
    "relatedPosts": [
      "compagnies-low-cost-frais-caches"
    ]
  },
  {
    "slug": "compagnies-low-cost-frais-caches",
    "category": "Conseils",
    "metaTitle": "Vrai prix d’un billet d’avion : bagages et frais",
    "title": "Le vrai prix d’un billet d’avion : bagages, options, escale, aller simple",
    "description": "Bagages, options, transferts et escales : comparez le coût complet de vos vols et vérifiez ce qui est inclus avant de réserver.",
    "heroImage": "https://images.unsplash.com/photo-1529074963764-98f45c47344b?auto=format&fit=crop&w=1600&q=75",
    "published": "2026-11-02",
    "updated": "2026-12-29",
    "readingMinutes": 7,
    "intro": "Pour comparer deux billets d’avion, partez du prix affiché et ajoutez seulement ce qui vous manque : les bagages dont vous avez besoin, les options que vous choisissez et les transferts. Comparez ensuite le temps de trajet et, s’il y a une escale, les conditions de correspondance.",
    "sections": [
      {
        "heading": "Là où l’addition grimpe",
        "paragraphs": [
          "Au départ d’un aéroport de l’Union européenne, le prix total à payer doit être affiché dès la présentation de l’offre. Il inclut le billet, les taxes ainsi que les redevances et autres frais inévitables et prévisibles au moment où l’offre est publiée.",
          "Les suppléments facultatifs, comme le choix d’un siège, l’embarquement prioritaire ou une assurance, doivent être présentés clairement dès le début de la réservation. Ils ne peuvent être ajoutés qu’avec votre accord explicite : une case précochée ne vaut pas consentement. Avant de payer, vérifiez le récapitulatif, y compris les conditions d’enregistrement à l’aéroport si vous comptez vous enregistrer au comptoir."
        ]
      },
      {
        "heading": "Cabine ou soute : la valise change tout",
        "paragraphs": [
          "Un petit sac sous le siège et une valise cabine ne sont pas forcément compris dans le même tarif. Pour chaque trajet, vérifiez le nombre de bagages inclus, leurs dimensions et le poids autorisé. Si vous avez besoin d’une valise cabine ou en soute qui n’est pas comprise, ajoutez son prix avant de comparer.",
          "La franchise de la compagnie et les règles de sûreté sont deux choses différentes. Même si votre bagage est accepté en cabine, son contenu est soumis au contrôle de sûreté. Pour les liquides, gels et aérosols, vérifiez les consignes des aéroports où vous passerez ce contrôle.",
          "Mesurez et pesez votre bagage à la maison. Si vous devez l’ajouter, vérifiez le prix en ligne et celui qui s’applique au comptoir ou à la porte d’embarquement."
        ]
      },
      {
        "heading": "Direct ou escale : de l’argent contre du temps",
        "paragraphs": [
          "Un vol avec escale n’est pas forcément moins cher qu’un direct. Comparez le coût complet et la durée totale, escale comprise. Le direct peut être préférable si vous partez pour un week-end, voyagez en famille ou devez arriver à une heure précise.",
          "Vérifiez le temps disponible entre les deux vols. Pour une correspondance autonome, prévoyez une marge si vous devez récupérer et réenregistrer votre bagage, repasser le contrôle de sûreté ou changer de terminal ou d’aéroport.",
          "Si le retard du premier vol vous fait manquer la correspondance, la compagnie doit vous proposer un vol de remplacement vers votre destination finale, dans le champ des droits européens, si les vols ont été achetés ensemble sous une même référence de réservation. Une indemnisation peut s’ajouter si ses propres conditions sont remplies. Avec des billets séparés en correspondance autonome, ne comptez pas sur un réacheminement vers la destination finale : vérifiez si le vendeur a prévu une garantie et ce qu’elle couvre."
        ]
      },
      {
        "heading": "Quelques long-courriers à comparer",
        "paragraphs": [
          "Les prix indicatifs aller-retour du tableau, lorsqu’ils sont disponibles, donnent un repère pour le billet, pas le coût total avec vos bagages et vos options. Recherchez vos dates, puis vérifiez avant de payer le montant avec les bagages dont vous avez besoin."
        ],
        "routeTable": [
          "paris-new-york",
          "paris-dubai",
          "paris-tokyo"
        ]
      },
      {
        "heading": "Aller-retour ou deux allers simples ?",
        "paragraphs": [
          "Cherchez d’abord un aller-retour, puis un aller simple pour chaque sens. Deux billets séparés vous permettent de comparer d’autres combinaisons de compagnies ou d’aéroports. Additionnez le prix des deux trajets, bagages et transferts compris.",
          "Acheter l’aller et le retour séparément n’est pas une correspondance autonome : il s’agit de deux trajets en sens inverse. Si l’un des trajets comporte plusieurs vols, vérifiez séparément comment la correspondance est réservée."
        ]
      },
      {
        "heading": "Les réflexes qui évitent les mauvaises surprises",
        "paragraphs": [
          "Enregistrez-vous en ligne, mesurez votre bagage chez vous et gardez une copie de votre carte d’embarquement. Vérifiez l’aéroport exact : certains vols « pour Paris » ou « pour Londres » partent d’un aéroport éloigné de la ville, et le transfert pèse dans le prix réel.",
          "Au final, comparez le prix du billet avec vos bagages et vos options, puis ajoutez vos transferts vers l’aéroport de départ et depuis l’aéroport d’arrivée."
        ]
      }
    ],
    "relatedRoutes": [
      "paris-barcelone",
      "paris-londres",
      "paris-lisbonne",
      "paris-new-york",
      "paris-dubai"
    ],
    "faq": [
      {
        "question": "Pourquoi un billet low cost finit-il plus cher que prévu ?",
        "answer": "Les bagages non inclus, le choix du siège ou une assurance facultative peuvent s’ajouter si vous les choisissez. Pour un départ de l’UE, les taxes et frais inévitables et prévisibles doivent déjà figurer dans le prix total affiché."
      },
      {
        "question": "Le bagage cabine est-il toujours gratuit ?",
        "answer": "Vérifiez ce que votre tarif inclut : un petit sac sous le siège n’est pas la même chose qu’une valise cabine. Contrôlez le nombre de bagages, leurs dimensions et le poids autorisé."
      },
      {
        "question": "Un vol avec escale est-il toujours moins cher ?",
        "answer": "Non. Comparez les offres à vos dates, bagages et transferts compris, et tenez compte du temps total de trajet."
      },
      {
        "question": "Que se passe-t-il si je rate ma correspondance ?",
        "answer": "Dans le champ des droits européens, si le retard du premier vol vous fait manquer le suivant et que les vols ont été achetés ensemble sous une même référence, la compagnie doit proposer un vol de remplacement vers la destination finale. Une éventuelle indemnisation obéit à d’autres conditions. Avec des billets séparés en correspondance autonome, vérifiez si une garantie est prévue."
      },
      {
        "question": "Deux allers simples sont-ils parfois moins chers qu’un aller-retour ?",
        "answer": "Oui, selon les offres à vos dates. Comparez le total de l’aller et du retour avec les mêmes bagages et les mêmes besoins de transfert."
      }
    ]
  },
  {
    "slug": "vol-istanbul-guide-aeroports",
    "category": "Destinations",
    "metaTitle": "Vol Istanbul : IST ou Sabiha Gökçen et transfert",
    "title": "Vol pour Istanbul : deux aéroports, deux rives, et un choix à ne pas faire au hasard",
    "description": "Istanbul Airport ou Sabiha Gökçen ? Distances, métro M11 et M4, navettes Havaist, durée du transfert et compagnies depuis la France.",
    "heroImage": "https://images.unsplash.com/photo-1759173214279-61d177954a40?auto=format&fit=crop&w=1600&q=75",
    "published": "2026-11-02",
    "updated": "2026-12-28",
    "readingMinutes": 6,
    "intro": "À Istanbul, l’aéroport d’arrivée peut vous coûter une heure de plus ou de moins pour rejoindre votre hôtel. Autant le choisir avec la carte sous les yeux plutôt qu’avec le seul prix du billet.",
    "sections": [
      {
        "heading": "IST ou Sabiha Gökçen ?",
        "paragraphs": [
          "Les deux sont loin du centre historique. Istanbul Airport (IST), côté européen, est à environ 40 à 45 km au nord-ouest : c’est là qu’atterrissent la plupart des vols internationaux, dont ceux de Turkish Airlines et d’Air France depuis Paris-CDG. Sabiha Gökçen (SAW), côté asiatique, est au sud-est ; Pegasus y vole par exemple depuis Orly.",
          "Repérez où se trouve votre hébergement, puis comparez le prix du billet plus le coût et la durée du transfert pour chaque aéroport. Le moins cher à l’aller ne l’est pas forcément une fois en ville."
        ]
      },
      {
        "heading": "De l’aéroport IST au centre",
        "paragraphs": [
          "Le métro M11, automatique, relie l’aéroport à Gayrettepe en une trentaine de minutes environ, d’où l’on prend la ligne M2 vers Taksim ou la vieille ville. C’est l’option la moins chère, avec une carte Istanbulkart, mais elle suppose une correspondance avec des bagages.",
          "Les navettes Havaist desservent notamment Taksim, sans changement : comptez 60 à 90 minutes selon la circulation. Le taxi est le plus direct, mais aussi le plus cher, et aux heures de pointe il n’est pas plus rapide que le métro."
        ]
      },
      {
        "heading": "De Sabiha Gökçen au centre",
        "paragraphs": [
          "Depuis Sabiha Gökçen, prenez le métro M4 jusqu’à Kadıköy si vous logez dans ce quartier de la rive asiatique. Pour rejoindre la rive européenne par le Marmaray, descendez à Ayrılık Çeşmesi, l’arrêt juste avant Kadıköy, et prenez la correspondance. Les navettes Havabüs desservent aussi Taksim et Kadıköy.",
          "Les tarifs de transport changent souvent à Istanbul : vérifiez les prix actuels avant de partir, et n’acceptez que les taxis des stations officielles."
        ]
      },
      {
        "heading": "Les prix du moment",
        "paragraphs": [
          "Le tableau présente les prix aller-retour les plus bas relevés par HiFlight. Le tarif final reste à vérifier chez le partenaire pour vos dates. La colonne « Vols directs » indique la part des offres en direct parmi celles dont le nombre d’escales est connu. Un taux de 0 % ne signifie pas que la liaison directe n’existe pas."
        ],
        "routeTable": [
          "paris-istanbul",
          "lyon-istanbul",
          "marseille-istanbul",
          "toulouse-istanbul"
        ]
      },
      {
        "heading": "Quand partir",
        "paragraphs": [
          "Le printemps et l’automne sont les périodes les plus agréables. L’été est chaud et plus cher, et les vacances scolaires font monter les tarifs."
        ]
      },
      {
        "heading": "Au départ de la France",
        "paragraphs": [
          "Des vols directs partent de Paris, mais aussi de Lyon et de Marseille. Comparez selon vos dates, la différence peut valoir un trajet."
        ]
      }
    ],
    "relatedRoutes": [
      "paris-istanbul",
      "lyon-istanbul",
      "marseille-istanbul",
      "toulouse-istanbul"
    ],
    "faq": [
      {
        "question": "Quel aéroport choisir pour Istanbul ?",
        "answer": "Cela dépend de votre quartier. IST est côté européen (environ 40 à 45 km du centre), Sabiha Gökçen côté asiatique. Comparez le prix du billet et la durée du transfert."
      },
      {
        "question": "Comment aller de l’aéroport d’Istanbul (IST) au centre ?",
        "answer": "En métro M11 jusqu’à Gayrettepe puis M2, en navette Havaist vers Taksim, ou en taxi. Comptez 45 à 90 minutes selon le mode et la circulation."
      },
      {
        "question": "Quelles compagnies volent vers Istanbul depuis Paris ?",
        "answer": "Turkish Airlines, Air France, Pegasus, AJet et Transavia, selon l’aéroport."
      }
    ]
  },
  {
    "slug": "vol-lisbonne-guide-conseils",
    "category": "Destinations",
    "metaTitle": "Vol Lisbonne : aéroport, métro et quand partir",
    "title": "Vol pour Lisbonne : l’aéroport est tellement près du centre que ça change tout",
    "description": "Vol pour Lisbonne : compagnies, villes de départ, métro ligne rouge, taxi et VTC depuis l’aéroport, et meilleures périodes pour partir.",
    "heroImage": "https://images.unsplash.com/photo-1616862890964-fd20e9dd106d?auto=format&fit=crop&w=1600&q=75",
    "published": "2026-11-02",
    "updated": "2026-11-07",
    "readingMinutes": 5,
    "intro": "À Lisbonne, on pose l’avion et on est en ville vingt à trente minutes plus tard. C’est ce qui en fait l’une des destinations de week-end les plus faciles depuis la France, et l’une des plus demandées.",
    "sections": [
      {
        "heading": "De l’aéroport au centre, sans stress",
        "paragraphs": [
          "L’aéroport Humberto Delgado est à quelques kilomètres au nord du centre. Le métro, ligne rouge, démarre juste à la sortie de l’aérogare, à la station Aeroporto. Pour rejoindre la Baixa ou le Chiado, il faut changer à Alameda (ligne verte) : comptez une trentaine de minutes au total.",
          "Le trajet coûte environ 1,90 € en 2026 (un peu moins avec la carte rechargeable), et le paiement sans contact par carte bancaire est désormais possible aux portiques. Le métro circule de 6 h 30 à 1 h environ. Après, ou si vous êtes chargé, le taxi se trouve toujours devant l’aérogare (comptez 15 à 25 €), et les VTC type Uber ou Bolt reviennent souvent moins cher, autour de 8 à 12 € jusqu’au Rossio selon l’heure.",
          "Petit détail utile : la gare d’Oriente, d’où partent les trains pour le reste du pays, est à deux minutes de métro de l’aéroport."
        ]
      },
      {
        "heading": "D’où partir",
        "paragraphs": [
          "Plusieurs compagnies se partagent la liaison Paris – Lisbonne : TAP Air Portugal, Transavia, Air France, easyJet, Vueling ou Ryanair selon l’aéroport. Des vols directs relient aussi la capitale portugaise à Lyon, Toulouse, Bordeaux ou Nantes. Comparez selon vos dates."
        ]
      },
      {
        "heading": "Les prix du moment",
        "paragraphs": [
          "Relevés récents du réseau de partenaires HiFlight, recalculés chaque jour : ce sont des planchers aller-retour pour des départs dans les six prochains mois, pas des prix garantis. Le tarif final se confirme chez le partenaire."
        ],
        "routeTable": [
          "paris-lisbonne",
          "lyon-lisbonne",
          "bordeaux-lisbonne",
          "nantes-lisbonne"
        ]
      },
      {
        "heading": "Quand partir",
        "paragraphs": [
          "Le printemps et le début de l’automne sont agréables et très demandés. L’été est chaud et plus cher, surtout en août. Hors vacances, un départ en milieu de semaine fait souvent baisser le billet."
        ]
      },
      {
        "heading": "Avant de réserver",
        "paragraphs": [
          "Pour un week-end, un bagage cabine suffit souvent : c’est ce qui fait la différence de prix avec les tarifs « valise ». Et pour les papiers, une carte d’identité en cours de validité suffit en général depuis la France ; vérifiez sur le site du ministère des Affaires étrangères."
        ]
      }
    ],
    "relatedRoutes": [
      "paris-lisbonne",
      "lyon-lisbonne",
      "bordeaux-lisbonne",
      "nantes-lisbonne"
    ],
    "faq": [
      {
        "question": "Comment aller de l’aéroport de Lisbonne au centre ?",
        "answer": "Le plus simple est le métro, ligne rouge, depuis la station Aeroporto, avec un changement à Alameda pour la Baixa. Taxi et VTC sont aussi faciles et rapides."
      },
      {
        "question": "Quelle est la meilleure période pour aller à Lisbonne ?",
        "answer": "Le printemps et le début de l’automne, mais ce sont aussi les plus demandées. L’été est chaud et plus cher."
      },
      {
        "question": "Quelles compagnies relient Paris à Lisbonne ?",
        "answer": "TAP Air Portugal, Transavia, Air France, easyJet, Vueling et Ryanair, selon l’aéroport."
      }
    ]
  },
  {
    "slug": "vol-londres-quel-aeroport",
    "category": "Destinations",
    "metaTitle": "Aéroports de Londres : Gatwick, Luton ou Heathrow ?",
    "title": "Quel aéroport choisir à Londres ? Gatwick, Luton, Heathrow et les autres",
    "description": "Comparez les aéroports de Londres : Gatwick ou Luton, Stansted, Heathrow et City. Temps et gares de transfert, coût total et formalités ETA.",
    "heroImage": "https://images.unsplash.com/photo-1486299267070-83823f5448dd?auto=format&fit=crop&w=1600&q=75",
    "published": "2026-11-02",
    "updated": "2027-01-02",
    "readingMinutes": 6,
    "intro": "Pour rejoindre le centre de Londres, Gatwick est pratique pour Victoria ou London Bridge, Luton pour St Pancras, Stansted pour Liverpool Street. Heathrow dessert plusieurs quartiers en métro ou en train, et London City est proche de l’est de Londres. Le bon choix dépend surtout de l’adresse de votre logement et du coût total du trajet.",
    "sections": [
      {
        "heading": "Quel aéroport de Londres choisir selon votre quartier ?",
        "paragraphs": [
          "Londres est desservie par six aéroports : Heathrow (LHR), Gatwick (LGW), Stansted (STN), Luton (LTN), London City (LCY) et Southend (SEN). Retrouvez ici les principales correspondances pour la ville. Les durées ci-dessous sont celles des trains, pas le temps complet depuis la sortie de l’avion."
        ],
        "list": [
          "Heathrow : Elizabeth line vers plusieurs gares centrales, Heathrow Express vers Paddington (environ 15 min depuis les terminaux 2 et 3), ou Piccadilly line en métro (environ 50 min jusqu’au centre).",
          "Gatwick : trains depuis le terminal Sud vers Victoria ou London Bridge. Le Gatwick Express rejoint Victoria en environ 30 min ; un train Southern ou Thameslink peut être plus adapté à votre quartier.",
          "Luton : prenez le DART du terminal jusqu’à Luton Airport Parkway (environ 4 min), puis le train vers St Pancras International (dès 22 min avec le Luton Airport Express). Ajoutez l’attente entre les deux.",
          "Stansted : train vers Liverpool Street (environ 48 min) ou Tottenham Hale, pour rejoindre l’est ou le nord de Londres.",
          "London City : DLR vers le réseau urbain, notamment Bank (environ 21 min), pratique pour la City et les Docklands.",
          "Southend : train vers Liverpool Street ; vérifiez les liaisons et les horaires à vos dates."
        ]
      },
      {
        "heading": "Gatwick ou Luton, et Gatwick ou Stansted ?",
        "paragraphs": [
          "Gatwick est souvent plus simple si vous logez près de Victoria ou de London Bridge. Si vous arrivez au terminal Nord, comptez la navette vers la gare du terminal Sud. Pour St Pancras ou King’s Cross, comparez avec Luton en incluant le DART et l’attente du train. Pour Liverpool Street ou Tottenham Hale, comparez plutôt avec Stansted.",
          "Comparez jusqu’à la porte de votre logement : incluez l’attente, les correspondances et le trajet depuis la gare ou l’arrêt du car. Additionnez le vol, les bagages et les transferts à l’aller comme au retour, pour tous les voyageurs. À Luton, vérifiez si le DART est déjà compris dans votre billet de train.",
          "Vous arrivez tard ? Repérez le dernier train ou car que vous pouvez prendre après le contrôle des passeports et la récupération des bagages. Vérifiez aussi la dernière correspondance vers votre quartier et l’heure limite d’accès au logement. Si la marge est trop courte, comparez avec un vol plus tôt. Au retour, calculez à rebours depuis l’heure à laquelle vous devez être au terminal. Avec deux vols sur des réservations séparées, vérifiez si vous devrez récupérer et réenregistrer vos bagages en soute."
        ]
      },
      {
        "heading": "Comparer les prix des vols pour Londres",
        "paragraphs": [
          "Le tableau utilise les prix de référence issus des offres observées, lorsqu’ils sont disponibles. Ils ne constituent pas une offre réservée ni une garantie de prix. La date affichée correspond au calcul des statistiques ; elle ne signifie pas que chaque tarif a été relevé ce jour-là. Comparez vos dates et vérifiez le prix final, bagages et options compris, chez le partenaire."
        ],
        "routeTable": [
          "paris-londres",
          "lyon-londres",
          "nice-londres",
          "bordeaux-londres"
        ]
      },
      {
        "heading": "Formalités : vérifier l’ETA avant de partir",
        "paragraphs": [
          "Un voyageur français venant au Royaume-Uni pour un court séjour touristique doit en général présenter un passeport et une autorisation de voyage électronique (ETA). Chaque voyageur concerné, y compris les enfants, doit disposer de la sienne. L’ETA coûte 20 £ au 31 décembre 2026 selon GOV.UK. Les titulaires d’un visa ou d’un droit de séjour britannique, ainsi que les citoyens britanniques ou irlandais, sont notamment exemptés.",
          "Demandez l’ETA sur gov.uk/eta et vérifiez les règles correspondant à votre situation. Le document ne garantit pas l’admission sur le territoire."
        ]
      },
      {
        "heading": "Au départ de la France",
        "paragraphs": [
          "Les aéroports d’arrivée varient selon la compagnie, l’aéroport français de départ et la date. Lancez une recherche depuis votre ville et comparez les résultats en gardant le coût du trajet jusqu’à votre logement."
        ]
      }
    ],
    "relatedRoutes": [
      "paris-londres",
      "lyon-londres",
      "nice-londres",
      "bordeaux-londres"
    ],
    "faq": [
      {
        "question": "Quel est l’aéroport le plus proche du centre de Londres ?",
        "answer": "London City (LCY) est proche de la City et de l’est de Londres. Le DLR rejoint Bank en environ 21 min. Depuis Heathrow, le train Express atteint Paddington en environ 15 min depuis les terminaux 2 et 3. Comparez jusqu’à votre adresse, selon l’hôtel et l’heure d’arrivée."
      },
      {
        "question": "Gatwick ou Luton : lequel choisir pour Londres ?",
        "answer": "Gatwick est pratique pour Victoria ou London Bridge, avec une gare au terminal Sud. Luton dessert St Pancras via Luton Airport Parkway ; il faut ajouter le DART entre le terminal et la gare. Choisissez selon le coût total et le quartier."
      },
      {
        "question": "Gatwick ou Stansted : quel aéroport choisir ?",
        "answer": "Stansted dessert Liverpool Street et Tottenham Hale ; Gatwick dessert notamment Victoria et London Bridge. Comparez les horaires, le temps jusqu’à votre hébergement et les tarifs de transfert."
      },
      {
        "question": "Comment aller de Heathrow au centre de Londres ?",
        "answer": "L’Elizabeth line dessert plusieurs gares centrales. Heathrow Express rejoint Paddington en environ 15 min depuis les terminaux 2 et 3. La Piccadilly line est une autre option, environ 50 min jusqu’au centre."
      },
      {
        "question": "Faut-il une ETA pour aller à Londres ?",
        "answer": "En général oui pour un Français en court séjour touristique, sauf exemption. Au 31 décembre 2026, son tarif officiel est de 20 £. Vérifiez votre situation et le montant à jour sur gov.uk/eta."
      }
    ]
  },
  {
    "slug": "vol-new-york-conseils-formalites",
    "category": "Destinations",
    "metaTitle": "Vol New York : ESTA, passeport, JFK ou Newark",
    "title": "Vol pour New York depuis la France : l’ESTA d’abord, le billet ensuite",
    "description": "Vol pour New York depuis la France : ESTA obligatoire, passeport biométrique, JFK ou Newark, compagnies directes et bonnes périodes pour partir.",
    "heroImage": "https://images.unsplash.com/photo-1496588152823-86ff7695e68f?auto=format&fit=crop&w=1600&q=75",
    "published": "2026-11-02",
    "updated": "2026-11-07",
    "readingMinutes": 6,
    "intro": "New York est l’un des long-courriers les plus demandés depuis la France, et celui où l’on oublie le plus souvent un détail administratif avant de se concentrer sur le prix. Autant régler les deux en même temps.",
    "sections": [
      {
        "heading": "Avant de réserver : l’ESTA",
        "paragraphs": [
          "Les voyageurs français doivent obtenir une autorisation de voyage électronique (ESTA) avant d’embarquer, pour un séjour de 90 jours maximum. Elle suppose un passeport biométrique valide pendant tout le séjour, et elle est payante : 40 $ depuis fin septembre 2025, d’après la presse spécialisée. Le montant et les informations demandées ont changé ces derniers mois : lisez la page du site officiel du gouvernement américain avant de remplir quoi que ce soit.",
          "Faites la demande vous-même sur le site officiel (adresse en .gov) et non via un site intermédiaire qui ajoute des frais : c’est l’une des arnaques les plus courantes. Prévoyez de la faire bien avant le départ plutôt que la veille."
        ]
      },
      {
        "heading": "Quel aéroport ?",
        "paragraphs": [
          "New York en compte plusieurs. JFK est à environ 25 km de Manhattan ; Newark, dans le New Jersey, est relié à Penn Station par train, ce qui peut faire gagner du temps selon votre hôtel ; LaGuardia accueille surtout des vols intérieurs.",
          "Depuis Paris, Air France, Delta, United, American Airlines et French bee proposent des vols directs, selon l’aéroport parisien. Comparez à la fois le prix et l’aéroport d’arrivée, parce que la distance jusqu’à votre hôtel varie."
        ]
      },
      {
        "heading": "Les prix du moment",
        "paragraphs": [
          "Relevés récents du réseau de partenaires HiFlight, recalculés chaque jour : ce sont des planchers aller-retour pour des départs dans les six prochains mois, pas des prix garantis. Le tarif final se confirme chez le partenaire."
        ],
        "routeTable": [
          "paris-new-york",
          "nice-new-york"
        ]
      },
      {
        "heading": "Quand partir",
        "paragraphs": [
          "Les fêtes de fin d’année et l’été sont les périodes les plus chères. Le début du printemps et l’automne offrent souvent de meilleurs prix, avec une ville tout aussi agréable. Comptez un peu moins de 8 heures de vol à l’aller depuis Paris."
        ]
      },
      {
        "heading": "À l’arrivée",
        "paragraphs": [
          "Prévoyez du temps pour le contrôle aux frontières : les files peuvent être longues dans les grands aéroports américains. Gardez une marge si vous avez une correspondance, et n’emportez pas de bagage sans l’avoir ajouté au prix de votre billet."
        ]
      }
    ],
    "relatedRoutes": [
      "paris-new-york",
      "nice-new-york"
    ],
    "faq": [
      {
        "question": "Faut-il un visa pour New York ?",
        "answer": "Non, les voyageurs français ont besoin d’une ESTA et d’un passeport biométrique, pour un séjour de 90 jours maximum. Faites la demande uniquement sur le site officiel."
      },
      {
        "question": "Combien coûte l’ESTA ?",
        "answer": "40 $ depuis fin septembre 2025 d’après la presse spécialisée. Vérifiez le montant sur le site officiel avant de payer."
      },
      {
        "question": "Quelles compagnies font Paris – New York en direct ?",
        "answer": "Air France, Delta, United, American Airlines et French bee, selon l’aéroport."
      }
    ]
  },
  {
    "slug": "vol-barcelone-guide-conseils",
    "category": "Destinations",
    "metaTitle": "Vol Barcelone : durée, aéroport El Prat, transfert",
    "title": "Vol pour Barcelone : l’escapade la plus facile (et la plus comparée) depuis la France",
    "description": "Vol pour Barcelone : durée, villes de départ, transfert depuis l’aéroport El Prat (train R2 Nord, Aerobús, métro L9), bagages et bons moments pour partir.",
    "heroImage": "https://images.unsplash.com/photo-1630219694734-fe47ab76b15e?auto=format&fit=crop&w=1600&q=75",
    "published": "2026-11-02",
    "updated": "2026-11-07",
    "readingMinutes": 6,
    "intro": "Barcelone cumule tout ce qu’on cherche pour une escapade : vol court, départs nombreux et aéroport relié au centre. Et comme tout le monde regarde ce vol-là, les prix bougent vite. Quelques repères pour ne pas se faire piéger, y compris à l’arrivée.",
    "sections": [
      {
        "heading": "Combien de temps ça dure ?",
        "paragraphs": [
          "Depuis Marseille, Toulouse ou Bordeaux, le vol direct dure un peu plus d’une heure. Depuis Paris, Lyon ou Nice, comptez entre 1 h 20 et 2 h. Ce sont des ordres de grandeur : l’horaire exact figure sur votre billet."
        ]
      },
      {
        "heading": "D’où partir",
        "paragraphs": [
          "Paris, Lyon, Marseille, Nice, Nantes, Bordeaux et Bâle-Mulhouse apparaissent dans nos relevés de prix pour Barcelone. Vueling, Air France, Transavia et Ryanair (depuis Beauvais) se partagent la liaison avec Paris. Regardez le prix de votre ville avec celui d’une ville voisine : sur certaines dates, l’écart couvre largement le trajet."
        ]
      },
      {
        "heading": "Les prix du moment",
        "paragraphs": [
          "Relevés récents du réseau de partenaires HiFlight, recalculés chaque jour : ce sont des planchers aller-retour pour des départs dans les six prochains mois, pas des prix garantis. Le tarif final se confirme chez le partenaire."
        ],
        "routeTable": [
          "paris-barcelone",
          "lyon-barcelone",
          "marseille-barcelone",
          "nice-barcelone",
          "toulouse-barcelone",
          "bordeaux-barcelone"
        ]
      },
      {
        "heading": "De l’aéroport El Prat au centre",
        "paragraphs": [
          "L’aéroport est à une quinzaine de kilomètres du centre. Trois options se valent selon votre terminal et votre hébergement.",
          "Le train Rodalies R2 Nord part du terminal 2 et rejoint Barcelone-Sants en une vingtaine de minutes et Passeig de Gràcia en environ 26 minutes. C’est le plus rapide et le moins cher, mais depuis le terminal 1 il faut d’abord prendre la navette gratuite jusqu’au T2.",
          "L’Aerobús dessert Plaça Catalunya en environ 35 minutes depuis les deux terminaux, pour un peu plus de 7 € l’aller d’après les relevés de tarifs 2026, et circule toute la nuit. Le métro L9 Sud relie les deux terminaux mais ne va pas directement au centre, et il demande un billet spécial « aéroport » à 5,90 € : la carte T-casual n’y est pas valable.",
          "Le taxi est au compteur, sans prix fixe : le minimum depuis l’aéroport est de 21 €, et la course vers le centre revient en général entre 30 et 45 €. Utilisez uniquement la file officielle."
        ]
      },
      {
        "heading": "Quand réserver, quand partir",
        "paragraphs": [
          "Les week-ends de printemps, les ponts de mai et l’été sont les plus chers. En semaine et hors vacances, les billets baissent nettement. Pour un week-end, partir le jeudi ou revenir le lundi fait souvent baisser le prix."
        ]
      },
      {
        "heading": "Les frais qui s’invitent",
        "paragraphs": [
          "Sur un vol court, un tarif sans bagage peut doubler une fois la valise ajoutée. Comptez-la avant de comparer deux billets, et vérifiez les dimensions autorisées pour le bagage à main."
        ]
      }
    ],
    "faq": [
      {
        "question": "Combien coûte un vol pour Barcelone ?",
        "answer": "Cela varie beaucoup selon la ville et la date. Les pages de vols HiFlight affichent le prix le plus bas relevé, mois par mois."
      },
      {
        "question": "Comment aller de l’aéroport de Barcelone au centre ?",
        "answer": "Le train R2 Nord (depuis le T2) est le plus rapide et le moins cher. L’Aerobús va à Plaça Catalunya depuis les deux terminaux, et le métro L9 Sud exige un billet aéroport spécial."
      },
      {
        "question": "Faut-il un passeport pour aller à Barcelone ?",
        "answer": "Depuis la France, une carte d’identité en cours de validité suffit en général. Vérifiez les règles sur le site officiel du ministère des Affaires étrangères."
      },
      {
        "question": "Quel est le meilleur moment pour réserver ?",
        "answer": "Dès que vos dates sont connues pour les ponts et l’été. Hors vacances, les prix restent souvent stables plusieurs semaines à l’avance."
      }
    ],
    "relatedRoutes": [
      "paris-barcelone",
      "lyon-barcelone",
      "marseille-barcelone",
      "nice-barcelone",
      "toulouse-barcelone",
      "bordeaux-barcelone"
    ]
  },
  {
    "slug": "vol-rome-guide-aeroports",
    "category": "Destinations",
    "metaTitle": "Vol Rome : Fiumicino ou Ciampino, quel transfert ?",
    "title": "Vol pour Rome : Fiumicino ou Ciampino, et le vrai coût du trajet vers le centre",
    "description": "Vol pour Rome : Fiumicino ou Ciampino, Leonardo Express, bus et taxi à tarif fixe, compagnies depuis la France et bons moments pour partir.",
    "heroImage": "https://images.unsplash.com/photo-1552832230-c0197dd311b5?auto=format&fit=crop&w=1600&q=75",
    "published": "2026-11-02",
    "updated": "2026-11-07",
    "readingMinutes": 6,
    "intro": "Rome se rejoint en deux heures depuis Paris, et en bien moins depuis Nice ou Marseille. Le piège, ce n’est pas le vol, c’est le trajet entre l’aéroport et le centre, et il dépend entièrement de celui que vous choisissez.",
    "sections": [
      {
        "heading": "Fiumicino ou Ciampino ?",
        "paragraphs": [
          "Fiumicino est le grand aéroport, à plus de vingt kilomètres du centre, avec la majorité des vols réguliers. Ciampino est plus petit, plus proche, et utilisé notamment par des compagnies à bas prix.",
          "Comparez le prix du billet et le coût du transfert vers votre hébergement. Un billet moins cher peut revenir plus cher une fois le transport ajouté."
        ]
      },
      {
        "heading": "De Fiumicino au centre",
        "paragraphs": [
          "Le Leonardo Express relie l’aéroport à la gare de Rome Termini sans arrêt, en 32 minutes, avec un départ toutes les 15 minutes environ. Le billet coûte 14 € en 2026, et le dernier train part vers 23 h 30.",
          "Les navettes en bus vers Termini sont moins chères (5 à 7 € environ) mais plus lentes : comptez 50 à 60 minutes. Attention au train FL1, moins cher mais qui ne passe pas par Termini.",
          "Le taxi bénéficie d’un tarif fixe de 55 € pour aller de Fiumicino à n’importe quelle adresse à l’intérieur des murs auréliens, ce qui évite le compteur. Il est intéressant à plusieurs ou très chargé."
        ]
      },
      {
        "heading": "De Ciampino au centre",
        "paragraphs": [
          "Depuis Ciampino, la formule « Airlink » combine un bus jusqu’à la gare puis un train vers Termini, pour environ 2,70 € et 40 à 50 minutes, aux horaires de service de la journée. C’est le transfert le moins cher de Rome, mais il ne dessert pas les vols de nuit."
        ]
      },
      {
        "heading": "D’où partir",
        "paragraphs": [
          "Depuis Paris, ITA Airways, Air France, Transavia, easyJet et Vueling se partagent la liaison. Lyon, Marseille et Nice proposent aussi des vols pour Rome. Comparez ces départs selon vos dates : l’écart de prix peut être important."
        ]
      },
      {
        "heading": "Les prix du moment",
        "paragraphs": [
          "Relevés récents du réseau de partenaires HiFlight, recalculés chaque jour : ce sont des planchers aller-retour pour des départs dans les six prochains mois, pas des prix garantis. Le tarif final se confirme chez le partenaire."
        ],
        "routeTable": [
          "paris-rome",
          "lyon-rome",
          "marseille-rome",
          "nice-rome"
        ]
      },
      {
        "heading": "Quand partir",
        "paragraphs": [
          "Pâques, les ponts de mai et l’été sont les plus demandés. L’hiver offre souvent les prix les plus bas, avec des journées plus courtes. Pour un week-end, partez en milieu de semaine quand c’est possible."
        ]
      },
      {
        "heading": "Avant de réserver",
        "paragraphs": [
          "Vérifiez les bagages inclus, l’aéroport d’arrivée et les horaires de retour. Un vol tardif peut compliquer le retour vers le centre : vérifiez l’heure du dernier train ou bus."
        ]
      }
    ],
    "faq": [
      {
        "question": "Quel aéroport choisir pour Rome ?",
        "answer": "Fiumicino est le plus pratique pour la plupart des voyageurs. Ciampino peut convenir selon la compagnie et votre hébergement : comparez le prix total avec le transfert."
      },
      {
        "question": "Comment aller de l’aéroport de Fiumicino à Rome ?",
        "answer": "Le Leonardo Express rejoint Termini en 32 minutes pour 14 €. Le bus est moins cher mais plus long, et le taxi a un tarif fixe de 55 € dans les murs auréliens."
      },
      {
        "question": "Combien de temps dure le vol vers Rome ?",
        "answer": "Environ 2 h depuis Paris, et entre 1 h 15 et 1 h 30 depuis Nice, Lyon ou Marseille."
      }
    ],
    "relatedRoutes": [
      "paris-rome",
      "lyon-rome",
      "marseille-rome",
      "nice-rome"
    ]
  },
  {
    "slug": "vol-madrid-guide-conseils",
    "category": "Destinations",
    "metaTitle": "Vol Madrid : durée, aéroport Barajas, métro et taxi",
    "title": "Vol pour Madrid : durée, aéroport et bons réflexes avant de réserver",
    "description": "Vol pour Madrid : durée, compagnies, comment rejoindre le centre depuis Barajas (métro, bus Exprés, taxi à tarif fixe) et quand partir.",
    "heroImage": "https://images.unsplash.com/photo-1539037116277-4db20889f2d4?auto=format&fit=crop&w=1600&q=75",
    "published": "2026-11-02",
    "updated": "2026-11-07",
    "readingMinutes": 6,
    "intro": "Madrid est desservie en direct depuis de nombreuses villes françaises, et souvent par plusieurs compagnies. C’est ce qui rend la comparaison utile : l’écart entre deux offres peut dépasser le prix d’un déjeuner sur place.",
    "sections": [
      {
        "heading": "Durée du vol et aéroport",
        "paragraphs": [
          "Comptez environ 2 h depuis Paris et à peine plus d’une heure depuis Toulouse. Madrid-Barajas est à une douzaine de kilomètres du centre."
        ]
      },
      {
        "heading": "De Barajas au centre",
        "paragraphs": [
          "Le métro, ligne 8, relie tous les terminaux à Nuevos Ministerios en 15 à 20 minutes, d’où l’on change pour rejoindre le centre. Un supplément aéroport de 3 € s’ajoute au billet, soit environ 4,50 à 5 € au total. La ligne fonctionne jusqu’à 1 h 30 environ.",
          "Le bus Exprés Aeropuerto (ligne 203) circule 24 h/24 pour 5 € vers Atocha et Cibeles, en 30 à 40 minutes : c’est la bonne option pour une arrivée tardive ou avec une valise.",
          "Le taxi bénéficie d’un tarif fixe de 33 € vers tout point situé à l’intérieur du périphérique M-30, ce qui couvre l’essentiel du centre touristique, sans supplément pour la nuit, les bagages ou le week-end."
        ]
      },
      {
        "heading": "D’où partir",
        "paragraphs": [
          "Iberia, Air France, Transavia et Air Europa relient Paris à Madrid. Plusieurs villes de province proposent aussi des vols, en direct ou avec correspondance selon la période. Comparez : l’écart de prix compense parfois un déplacement.",
          "Si Madrid n’est qu’une étape vers l’Amérique latine, comparez le billet complet avec deux billets séparés, en gardant en tête que deux billets séparés n’offrent pas la même protection en cas de retard."
        ]
      },
      {
        "heading": "Les prix du moment",
        "paragraphs": [
          "Relevés récents du réseau de partenaires HiFlight, recalculés chaque jour : ce sont des planchers aller-retour pour des départs dans les six prochains mois, pas des prix garantis. Le tarif final se confirme chez le partenaire."
        ],
        "routeTable": [
          "paris-madrid",
          "lyon-madrid",
          "marseille-madrid",
          "nice-madrid",
          "toulouse-madrid",
          "bordeaux-madrid"
        ]
      },
      {
        "heading": "Quand partir",
        "paragraphs": [
          "Le printemps et l’automne sont agréables et très demandés. L’été est chaud, avec des prix souvent plus bas. Pour un week-end, les vols du vendredi soir sont les plus chers : testez un départ le jeudi."
        ]
      },
      {
        "heading": "Réserver sans mauvaise surprise",
        "paragraphs": [
          "Ajoutez le bagage avant de comparer, vérifiez l’heure d’arrivée et gardez une marge pour le retour."
        ]
      }
    ],
    "faq": [
      {
        "question": "Comment aller de l’aéroport de Madrid au centre ?",
        "answer": "En métro ligne 8 (environ 4,50 à 5 € avec le supplément aéroport), en bus Exprés 203 (5 €, 24 h/24) ou en taxi à tarif fixe de 33 € dans le périphérique M-30."
      },
      {
        "question": "Quel est le meilleur moment pour partir à Madrid ?",
        "answer": "Le printemps et l’automne sont agréables mais très demandés. L’été est chaud et souvent moins cher."
      },
      {
        "question": "Combien de temps dure le vol vers Madrid ?",
        "answer": "Environ 2 h depuis Paris, un peu plus d’une heure depuis Toulouse."
      }
    ],
    "relatedRoutes": [
      "paris-madrid",
      "lyon-madrid",
      "marseille-madrid",
      "nice-madrid",
      "toulouse-madrid",
      "bordeaux-madrid"
    ]
  },
  {
    "slug": "vol-dubai-quand-partir-conseils",
    "category": "Destinations",
    "metaTitle": "Vol Dubaï : durée du vol, période la moins chère",
    "title": "Vol pour Dubaï depuis la France : la meilleure saison est aussi la plus chère",
    "description": "Durée du vol vers Dubaï (environ 6 h 50 depuis Paris), période la moins chère, chaleur d’été, formalités d’entrée et accès au centre depuis DXB.",
    "heroImage": "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=1600&q=75",
    "published": "2026-11-02",
    "updated": "2026-12-09",
    "readingMinutes": 6,
    "intro": "Dubaï a un problème de calendrier : quand il y fait agréable, tout le monde veut y aller, et quand les billets sont bon marché, il y fait très chaud. Le tout est de savoir quel compromis vous convient.",
    "sections": [
      {
        "heading": "Quand partir",
        "paragraphs": [
          "La meilleure période court de novembre à avril d’après la plupart des guides (certains l’étendent dès octobre) : les journées sont douces et les activités en extérieur sont possibles. C’est aussi la plus demandée, avec des hébergements plus chers.",
          "L’été, notamment juillet et août, est très chaud et les journées se passent surtout en intérieur, mais les tarifs sont souvent plus bas. Les vacances scolaires et la fin d’année tirent les prix vers le haut, donc réservez tôt pour ces dates."
        ]
      },
      {
        "heading": "Durée du vol vers Dubaï depuis Paris et Lyon",
        "paragraphs": [
          "Le vol direct dure environ six à sept heures : un peu plus de 6 h depuis Lyon, autour de 6 h 50 depuis Paris. Emirates assure Lyon – Dubaï chaque jour, d’après Lyon Aéroports. Depuis Paris, plusieurs compagnies proposent des vols directs.",
          "Comparez la durée totale, pas seulement le prix, si vous regardez des vols avec escale."
        ]
      },
      {
        "heading": "Les prix du moment",
        "paragraphs": [
          "Relevés récents du réseau de partenaires HiFlight, recalculés chaque jour : ce sont des planchers aller-retour pour des départs dans les six prochains mois, pas des prix garantis. Le tarif final se confirme chez le partenaire."
        ],
        "routeTable": [
          "paris-dubai",
          "nice-dubai",
          "lyon-dubai"
        ]
      },
      {
        "heading": "De l’aéroport au centre",
        "paragraphs": [
          "L’aéroport international de Dubaï (DXB) est relié à la ville par la ligne rouge du métro, depuis les terminaux 1 et 3. Les taxis officiels attendent à la sortie, avec un compteur ; la course vers le centre est un peu plus chère aux heures de pointe. Vérifiez à quel terminal votre compagnie arrive pour choisir le bon accès."
        ]
      },
      {
        "heading": "Formalités",
        "paragraphs": [
          "Les ressortissants français n’ont pas besoin de visa pour un séjour touristique : un tampon d’entrée est apposé à l’arrivée. Le passeport doit rester valable au moins six mois après l’entrée sur le territoire d’après les guides de voyage. Vérifiez les conditions sur le site du ministère des Affaires étrangères avant de réserver."
        ]
      },
      {
        "heading": "Payer moins cher",
        "paragraphs": [
          "Comparez le mois entier plutôt qu’une seule date, testez un départ en milieu de semaine, et regardez avec et sans escale."
        ]
      }
    ],
    "faq": [
      {
        "question": "Combien de temps dure le vol Paris – Dubaï ?",
        "answer": "Environ 6 h 50 en vol direct depuis Paris, et un peu plus de 6 h depuis Lyon. Avec une escale, comptez davantage : comparez la durée totale et pas seulement le prix."
      },
      {
        "question": "Quelle est la période la moins chère pour aller à Dubaï ?",
        "answer": "L’été, en juillet et août, est souvent moins cher mais très chaud. De novembre à avril, la météo est agréable et les prix sont plus élevés, comme pendant les vacances scolaires et la fin d’année."
      },
      {
        "question": "Quelle est la meilleure période pour aller à Dubaï ?",
        "answer": "De novembre à avril, quand il fait agréable. L’été est très chaud, mais souvent moins cher."
      },
      {
        "question": "Y a-t-il un vol direct Lyon – Dubaï ?",
        "answer": "Oui, Emirates assure la liaison chaque jour d’après Lyon Aéroports."
      },
      {
        "question": "Faut-il un visa pour Dubaï ?",
        "answer": "Non pour un séjour touristique avec un passeport français, mais le passeport doit être valable six mois. Vérifiez sur le site du ministère des Affaires étrangères avant de réserver."
      }
    ],
    "relatedRoutes": [
      "paris-dubai",
      "nice-dubai",
      "lyon-dubai"
    ]
  },
  {
    "slug": "vol-marrakech-depuis-la-province",
    "category": "Destinations",
    "metaTitle": "Vol pour Marrakech depuis la province",
    "title": "Marrakech sans passer par Paris : comment trouver un vol direct",
    "description": "Cherchez un vol sans escale vers Marrakech-Ménara (RAK) depuis un aéroport de province. Comparez les départs et vérifiez l’aller comme le retour à vos dates.",
    "heroImage": "https://images.unsplash.com/photo-1570135460237-510ca82c6781?auto=format&fit=crop&w=1600&q=75",
    "published": "2026-11-02",
    "updated": "2026-12-31",
    "readingMinutes": 4,
    "intro": "Pour chercher un vol direct vers Marrakech sans passer par Paris, sélectionnez Marrakech-Ménara (RAK), pas « Maroc ». Commencez par l’aéroport le plus proche de chez vous et vérifiez qu’il existe une option sans escale dans les deux sens à vos dates.",
    "sections": [
      {
        "heading": "Qui vole depuis où",
        "paragraphs": [
          "Le tableau donne un exemple de compagnie qui affiche une liaison sans escale vers Marrakech-Ménara (RAK) pour chaque départ, d’après les sites des aéroports ou des compagnies consultés le 31 décembre 2026. Ce n’est ni une liste complète ni une garantie pour vos dates. Une compagnie qui dessert une autre ville au Maroc depuis votre aéroport ne vole pas forcément vers Marrakech.",
          "Indiquez vos dates d’aller et de retour, puis activez le filtre « Sans escale » ou « Vols directs » s’il est proposé. Ouvrez le détail du billet : l’aller doit arriver à RAK sans escale et le retour doit repartir de RAK sans escale."
        ],
        "table": {
          "headers": [
            "Départ",
            "Exemple de compagnie vers Marrakech (RAK)"
          ],
          "rows": [
            [
              "Lyon",
              "Transavia"
            ],
            [
              "Marseille",
              "Ryanair"
            ],
            [
              "Toulouse",
              "Ryanair"
            ],
            [
              "Bordeaux",
              "easyJet"
            ],
            [
              "Nantes",
              "Volotea"
            ],
            [
              "Nice",
              "easyJet"
            ],
            [
              "Lille",
              "easyJet"
            ],
            [
              "Bâle-Mulhouse",
              "easyJet"
            ]
          ]
        }
      },
      {
        "heading": "Le calcul complet",
        "paragraphs": [
          "Un billet depuis Paris peut sembler moins cher, mais le train, l’éventuelle nuit d’hôtel et les heures de trajet s’ajoutent. Comparez de porte à porte, pas seulement le prix affiché."
        ]
      },
      {
        "heading": "Les prix du moment, ville par ville",
        "paragraphs": [
          "Ces relevés HiFlight donnent des prix aller-retour indicatifs sur les dates de départ disponibles dans l’échantillon. Le prix le plus bas n’est pas nécessairement celui d’un vol sans escale, et la part de vols directs parmi les offres relevées ne dit pas si un direct est disponible à vos dates."
        ],
        "routeTable": [
          "lyon-marrakech",
          "marseille-marrakech",
          "nice-marrakech",
          "toulouse-marrakech",
          "bordeaux-marrakech",
          "nantes-marrakech",
          "lille-marrakech",
          "bale-mulhouse-marrakech"
        ]
      },
      {
        "heading": "Quand partir",
        "paragraphs": [
          "Le programme peut changer selon la saison et le jour de la semaine. Si vos dates sont flexibles, testez la veille ou le lendemain pour l’aller et pour le retour. Si vos dates sont fixes, comparez un autre aéroport accessible et vérifiez le programme de la compagnie pour le mois qui vous intéresse."
        ]
      },
      {
        "heading": "Avant de réserver",
        "paragraphs": [
          "Avant de payer, vérifiez l’aéroport exact dans les deux sens, les horaires et les bagages inclus. Consultez aussi les formalités d’entrée qui s’appliquent à votre passeport."
        ]
      }
    ],
    "faq": [
      {
        "question": "Comment vérifier qu’un aller-retour pour Marrakech est sans escale ?",
        "answer": "Sélectionnez Marrakech-Ménara (RAK) et ouvrez le détail de chaque trajet. Vérifiez qu’aucun arrêt n’est indiqué à l’aller ni au retour, même si le premier résultat affiche la mention « direct »."
      },
      {
        "question": "Que faire si aucun direct n’apparaît à mes dates ?",
        "answer": "Vérifiez le programme de la compagnie pour le mois recherché. Si vous pouvez bouger vos dates, testez les jours voisins. Sinon, essayez un autre aéroport de départ en tenant compte du temps et du coût pour vous y rendre."
      },
      {
        "question": "Est-ce moins cher de partir de Paris ?",
        "answer": "Pas toujours. Comparez le total porte à porte au même niveau de bagages : billet, accès à l’aéroport et éventuelle nuit d’hôtel."
      }
    ],
    "relatedRoutes": [
      "lyon-marrakech",
      "marseille-marrakech",
      "nice-marrakech",
      "toulouse-marrakech",
      "bordeaux-marrakech",
      "nantes-marrakech",
      "lille-marrakech",
      "bale-mulhouse-marrakech"
    ],
    "hideRelatedRouteEstimates": true,
    "relatedPosts": [
      "compagnies-low-cost-frais-caches"
    ]
  },
  {
    "slug": "vol-tunis-guide-conseils",
    "category": "Destinations",
    "metaTitle": "Vol Tunis : durée, aéroport, taxi et formalités",
    "title": "Vol pour Tunis depuis la France : été et fêtes, les deux périodes à anticiper",
    "description": "Vol pour Tunis depuis la France : durée, compagnies, villes desservies, taxi et bus depuis l’aéroport de Tunis-Carthage, passeport obligatoire.",
    "heroImage": "https://images.unsplash.com/photo-1607869861980-da5f9b8b4969?auto=format&fit=crop&w=1600&q=75",
    "published": "2026-11-02",
    "updated": "2026-11-07",
    "readingMinutes": 6,
    "intro": "La Tunisie fait partie des destinations les plus demandées depuis la France, surtout l’été et pendant les fêtes. Ce sont aussi les périodes où réserver au dernier moment se paie le plus cher.",
    "sections": [
      {
        "heading": "Durée et aéroport",
        "paragraphs": [
          "Le vol dure environ deux heures depuis Marseille et un peu plus depuis les autres villes. L’aéroport de Tunis-Carthage est à 7 ou 8 km du centre."
        ]
      },
      {
        "heading": "De l’aéroport au centre",
        "paragraphs": [
          "Le taxi est le plus simple : la course vers le centre revient à une vingtaine de dinars en journée, avec un supplément pour les bagages et une majoration de 50 % environ entre 21 h et 5 h. Comptez 15 à 20 minutes. Exigez le compteur et regardez où se trouve la file officielle.",
          "Le bus n° 635 de la compagnie Transtu rejoint la station Tunis Marine, où passe le TGM, en environ 25 minutes pour un ticket qui coûte l’équivalent d’un euro ou moins. C’est un service de jour : après un vol tardif, prenez un taxi. Le TGM, petit train côtier, mène ensuite à La Goulette, Carthage, Sidi Bou Saïd et La Marsa."
        ]
      },
      {
        "heading": "D’où partir, avec qui",
        "paragraphs": [
          "Depuis Paris, Tunisair, Air France, Transavia et Nouvelair se partagent la ligne. En province, Tunis est reliée depuis Lyon, Marseille, Nice, Nantes, Toulouse et Montpellier. L’offre change avec la saison, et les écarts de prix peuvent justifier un déplacement."
        ]
      },
      {
        "heading": "Les prix du moment",
        "paragraphs": [
          "Relevés récents du réseau de partenaires HiFlight, recalculés chaque jour : ce sont des planchers aller-retour pour des départs dans les six prochains mois, pas des prix garantis. Le tarif final se confirme chez le partenaire."
        ],
        "routeTable": [
          "paris-tunis",
          "lyon-tunis",
          "marseille-tunis",
          "toulouse-tunis",
          "bordeaux-tunis",
          "nantes-tunis"
        ]
      },
      {
        "heading": "Quand réserver",
        "paragraphs": [
          "Juillet, août et les fêtes de fin d’année sont les périodes les plus chères et se remplissent vite. Hors saison, un départ en milieu de semaine est le plus économique."
        ]
      },
      {
        "heading": "Bagages et formalités",
        "paragraphs": [
          "Vérifiez la franchise de bagages incluse avant de comparer deux billets : sur cette liaison, elle varie beaucoup d’une offre à l’autre.",
          "Depuis le 1er janvier 2025, le passeport est obligatoire pour entrer en Tunisie et doit être valable au moins trois mois après la date d’entrée, d’après le ministère des Affaires étrangères : la carte d’identité ne suffit plus, même en voyage organisé. Aucun visa n’est exigé pour un séjour touristique de moins de trois mois. La Tunisie impose aussi des règles sur la déclaration des devises : renseignez-vous avant de partir."
        ]
      }
    ],
    "faq": [
      {
        "question": "Quand réserver un vol pour Tunis ?",
        "answer": "Pour l’été et les fêtes, comparez tôt car les vols se remplissent vite. Hors saison, les prix sont plus souples."
      },
      {
        "question": "Comment aller de l’aéroport de Tunis-Carthage au centre ?",
        "answer": "En taxi (environ 20 dinars en journée, majoration la nuit), ou en bus Transtu n° 635 jusqu’à Tunis Marine."
      },
      {
        "question": "Faut-il un passeport pour aller en Tunisie ?",
        "answer": "Oui, depuis le 1er janvier 2025 le passeport est obligatoire, valable au moins trois mois après l’entrée en Tunisie. Aucun visa n’est requis pour un séjour touristique de moins de trois mois."
      },
      {
        "question": "Quelles compagnies volent entre Paris et Tunis ?",
        "answer": "Tunisair, Air France, Transavia et Nouvelair."
      }
    ],
    "relatedRoutes": [
      "paris-tunis",
      "lyon-tunis",
      "marseille-tunis",
      "toulouse-tunis",
      "bordeaux-tunis",
      "nantes-tunis"
    ]
  },
  {
    "slug": "barometre-prix-vols-marrakech-barcelone",
    "category": "Destinations",
    "metaTitle": "Marrakech ou Barcelone : vols depuis la France",
    "title": "Marrakech ou Barcelone depuis la France : quel vol choisir selon votre budget ?",
    "description": "Comparez le coût réel d’un vol vers Marrakech ou Barcelone selon votre ville de départ, vos dates, les bagages et les transferts jusqu’au logement.",
    "heroImage": "https://images.unsplash.com/photo-1578894381163-e72c17f2d45f?auto=format&fit=crop&w=1600&q=75",
    "published": "2026-11-02",
    "updated": "2026-12-16",
    "readingMinutes": 4,
    "intro": "Vous hésitez entre Marrakech et Barcelone pour une même période de vacances ? Le billet le moins cher ne suffit pas pour trancher. Comparez les deux destinations depuis votre ville, aux mêmes dates et avec les mêmes bagages, puis ajoutez le trajet jusqu’à l’aéroport et le transfert jusqu’au logement.",
    "sections": [
      {
        "heading": "Comparer deux séjours sur la même base",
        "paragraphs": [
          "Commencez par rechercher un aller-retour vers chacune des destinations depuis votre aéroport habituel. Gardez les mêmes dates, le même nombre de voyageurs et les mêmes besoins en bagages. Si vous êtes flexible, testez aussi un autre départ en conservant la même durée de séjour.",
          "Le relevé historique du 2 novembre 2026 ne permet pas de confirmer aujourd’hui les dates exactes et le bagage compris dans chaque tarif. Les anciens montants ne sont donc pas repris ici. Utilisez les recherches de vols pour obtenir des offres correspondant à votre propre voyage."
        ],
        "callout": {
          "kind": "info",
          "title": "Comparer à conditions identiques",
          "text": "Un tarif sans valise ne doit pas être comparé directement à un tarif avec bagage en cabine ou en soute. Ajoutez les options nécessaires avant de décider."
        }
      },
      {
        "heading": "Marrakech : le coût du départ et de l’arrivée",
        "paragraphs": [
          "Si vous envisagez Marrakech depuis la province, comparez d’abord votre aéroport le plus proche avec un autre que vous pouvez réellement rejoindre. Un tarif affiché depuis Paris ne justifie pas à lui seul un déplacement supplémentaire.",
          "Au moment de la recherche, vérifiez l’aéroport indiqué pour chaque trajet, les horaires à l’aller et au retour, la durée totale et le prix du transfert jusqu’à votre hébergement. Un retour tardif peut imposer un transport différent à votre arrivée en France."
        ]
      },
      {
        "heading": "Barcelone : préserver le temps sur place",
        "paragraphs": [
          "Pour un week-end à Barcelone, recherchez des horaires qui vous permettent de profiter de la première et de la dernière journée. Le même prix peut correspondre à un séjour bien différent si votre vol retour part très tôt.",
          "Comparez le trajet complet, en tenant compte du transport entre l’aéroport indiqué et le logement. Si vous hésitez entre deux aéroports de départ, vérifiez les horaires du premier et du dernier transport terrestre avant de retenir un billet."
        ]
      },
      {
        "heading": "Calculer le vrai prix du voyage",
        "paragraphs": [
          "Notez les dépenses pour les mêmes voyageurs, plutôt que de comparer un tarif par personne avec un coût pour tout le groupe. Remplissez le tableau pour chaque destination avec les montants réellement proposés au moment de votre recherche et votre budget prévu sur place."
        ],
        "table": {
          "headers": [
            "Dépense",
            "Marrakech",
            "Barcelone"
          ],
          "rows": [
            [
              "Vol aller-retour",
              "Prix avec les bagages nécessaires",
              "Prix avec les mêmes bagages"
            ],
            [
              "Accès à l’aéroport de départ",
              "Train, voiture, parking ou taxi",
              "Même calcul"
            ],
            [
              "Transferts à destination",
              "Aller et retour",
              "Aller et retour"
            ],
            [
              "Logement",
              "Total pour les nuits choisies",
              "Total pour le même nombre de nuits"
            ],
            [
              "Dépenses sur place",
              "Repas, déplacements, visites",
              "Repas, déplacements, visites"
            ],
            [
              "Budget estimé du séjour",
              "Addition des dépenses prévues",
              "Addition des dépenses prévues"
            ]
          ]
        }
      },
      {
        "heading": "Choisir votre itinéraire avant de réserver",
        "paragraphs": [
          "Ouvrez les itinéraires de HiFlight ci-dessous, puis saisissez vos dates pour voir les offres de ses partenaires. Comparez à nouveau le prix final du billet et les conditions de modification avant de réserver. Aucun tarif futur ni vol sans escale n’est garanti par ce guide.",
          "Si votre départ n’apparaît pas dans les itinéraires proposés, utilisez la recherche avec votre ville ou votre aéroport. Un prix de référence absent ne signifie pas nécessairement qu’aucun vol n’est disponible."
        ]
      }
    ],
    "faq": [
      {
        "question": "Marrakech ou Barcelone : quelle destination revient le moins cher ?",
        "answer": "Cela dépend du départ, des dates et du coût complet du séjour. Faites deux recherches pour les mêmes voyageurs et additionnez les bagages, les transports au sol, le logement et les dépenses prévues sur place avant de décider."
      },
      {
        "question": "Faut-il partir de Paris pour payer moins cher ?",
        "answer": "Pas nécessairement. Comparez le total depuis votre ville et depuis Paris, y compris le trajet jusqu’à l’aéroport, un éventuel parking ou hébergement et les horaires de retour."
      },
      {
        "question": "Pourquoi les prix du relevé de novembre 2026 ne sont-ils plus affichés ?",
        "answer": "Les dates précises et les bagages inclus ne peuvent pas être confirmés pour chaque ancien montant. Recherchez votre trajet avec vos propres dates pour comparer les offres disponibles."
      }
    ],
    "relatedRoutes": [
      "paris-marrakech",
      "paris-barcelone",
      "lyon-marrakech",
      "lyon-barcelone",
      "marseille-marrakech",
      "marseille-barcelone",
      "bordeaux-marrakech",
      "bordeaux-barcelone",
      "toulouse-marrakech",
      "toulouse-barcelone",
      "nice-marrakech",
      "nice-barcelone"
    ],
    "hideRelatedRouteEstimates": true
  },
  {
    "slug": "travel-tuesday-2026-bons-plans-vols",
    "category": "Bons plans",
    "metaTitle": "Travel Tuesday : dates, offres vols et bons plans",
    "title": "Travel Tuesday : dates, offres vols et comment ne pas se faire avoir",
    "description": "Travel Tuesday, le mardi qui suit Thanksgiving : dates 2026 et 2027, meilleur jour pour réserver, prix de référence HiFlight et pièges à éviter.",
    "heroImage": "https://images.unsplash.com/photo-1631080801009-5b4741cf3f12?auto=format&fit=crop&w=1600&q=75",
    "published": "2026-11-03",
    "updated": "2026-12-09",
    "readingMinutes": 7,
    "intro": "Le Travel Tuesday, c’est le Black Friday des voyageurs : le jour où compagnies, hôtels et plateformes sortent leurs promotions de fin d’année. L’édition 2026, le mardi 1er décembre, est terminée ; la prochaine tombe le mardi 30 novembre 2027, d’après la règle du mardi qui suit Thanksgiving. La question utile n’est pas « y aura-t-il des promos ? », il y en aura, mais « comment savoir si une promo est vraiment une bonne affaire ? ».",
    "sections": [
      {
        "heading": "C’est quoi, au juste ?",
        "paragraphs": [
          "Une journée de promotions entièrement consacrée au voyage : vols, hôtels, locations de voiture, séjours. Elle tombe le mardi qui suit Thanksgiving, donc juste après le Black Friday et le Cyber Monday.",
          "Le terme est apparu en 2017, après une observation du site d’analyse de prix, et il a pris de l’ampleur depuis. McKinsey relève que les recherches sur le sujet ont progressé de plus de 500 % entre 2021 et 2023, et rappelle que novembre et décembre sont des mois creux pour les réservations : les promotions servent à remplir les départs des mois suivants. Longtemps cantonné à l’Amérique du Nord, le phénomène gagne l’Europe, comme le Black Friday avant lui."
        ]
      },
      {
        "heading": "Le calendrier : 2026 et 2027",
        "paragraphs": [
          "Les offres ne tiennent pas dans une seule journée. Certaines démarrent bien avant le mardi, d’autres le prolongent. La date, elle, suit une règle fixe (le mardi après Thanksgiving) : on peut donc la prévoir, même si les vendeurs n’ont pas encore annoncé leurs offres 2027."
        ],
        "table": {
          "headers": [
            "Date",
            "Ce qui est confirmé"
          ],
          "rows": [
            [
              "27 novembre 2026",
              "Black Friday 2026 (terminé)."
            ],
            [
              "30 novembre 2026",
              "Cyber Monday 2026 (terminé)."
            ],
            [
              "1er décembre 2026",
              "Travel Tuesday 2026 (terminé) ; chaque vendeur avait ses propres échéances."
            ],
            [
              "26 novembre 2027",
              "Black Friday 2027 (date calculée)."
            ],
            [
              "29 novembre 2027",
              "Cyber Monday 2027 (date calculée)."
            ],
            [
              "30 novembre 2027",
              "Travel Tuesday 2027 (date calculée ; les offres ne sont pas encore annoncées)."
            ]
          ]
        }
      },
      {
        "heading": "Black Friday, Cyber Monday ou Travel Tuesday : lequel choisir ?",
        "paragraphs": [
          "La réponse surprend. En 2025, Skyscanner a analysé le prix moyen le plus bas par siège sur les cinq jours entre le Black Friday et le Travel Tuesday : c’est le Cyber Monday qui sortait comme le meilleur jour pour réserver un vol, même si des promotions subsistaient le lendemain.",
          "De son côté, Hopper, à l’origine du Travel Tuesday en 2017, indique d’après ses propres données (surtout américaines) que ce mardi concentre plus d’offres de voyage que le Black Friday ou le Cyber Monday. Mais davantage d’offres ne veut pas dire de meilleurs prix sur votre trajet. Tout dépend de la destination."
        ],
        "table": {
          "headers": [
            "Jour",
            "Ce que disent les données"
          ],
          "rows": [
            [
              "Black Friday",
              "Début des promotions pour de nombreuses compagnies et plateformes, parfois avec des avant-premières"
            ],
            [
              "Cyber Monday",
              "Jour le moins cher en moyenne sur les cinq jours, d’après une analyse portant sur 2025"
            ],
            [
              "Travel Tuesday",
              "Le plus grand nombre d’offres, d’après des données surtout américaines, avec des promotions encore possibles ce jour-là"
            ]
          ]
        }
      },
      {
        "heading": "Ce que montrent les chiffres de 2025",
        "paragraphs": [
          "Skyscanner a publié les plus fortes baisses de prix relevées pendant le Travel Tuesday 2025. Elles concernent surtout des destinations moyen-courrier où de nombreuses compagnies se font concurrence."
        ],
        "table": {
          "headers": [
            "Destination",
            "Baisse de prix constatée en 2025"
          ],
          "rows": [
            [
              "Alger",
              "−16,5 %"
            ],
            [
              "Porto",
              "−16,0 %"
            ],
            [
              "Lisbonne",
              "−15,2 %"
            ],
            [
              "Barcelone",
              "−10,8 %"
            ],
            [
              "Marrakech",
              "−7,2 %"
            ]
          ]
        },
        "list": [
          "Par pays, la même analyse cite la Turquie (−18,1 %), l’Algérie (−16,9 %), le Portugal (−14,5 %), l’Allemagne (−13,9 %) et l’Espagne (−9,7 %).",
          "Ces baisses sont des moyennes : un trajet précis, à une date précise, peut évoluer autrement. Prenez-les comme un repère, pas comme une promesse."
        ]
      },
      {
        "heading": "Les prix de référence HiFlight, pour juger une offre",
        "paragraphs": [
          "Pour savoir si une offre est vraiment intéressante, il faut un point de comparaison. Pour 12 trajets très demandés depuis Paris, le tableau ci-dessous donne le prix aller-retour le plus bas relevé récemment, le mois le moins cher et le jour de départ le moins cher. Gardez ces chiffres sous la main : si une offre du Travel Tuesday ne passe pas sous ce plancher, ce n’est pas forcément une bonne affaire."
        ],
        "routeTable": [
          "paris-marrakech",
          "paris-barcelone",
          "paris-lisbonne",
          "paris-istanbul",
          "paris-alger",
          "paris-londres",
          "paris-rome",
          "paris-new-york",
          "paris-bangkok",
          "paris-pointe-a-pitre",
          "paris-montreal",
          "paris-dubai"
        ]
      },
      {
        "heading": "Ce qui s’est passé en France en 2026",
        "paragraphs": [
          "En 2026, la campagne L’Instant Air France a pris fin le 17 novembre. Une plateforme de réservation a aussi proposé une sélection d’hébergements à réserver jusqu’au 3 décembre, avec des prix membres soumis aux conditions d’accès, aux disponibilités et aux restrictions de dates. Ces fenêtres concernaient les hébergements éligibles : elles ne garantissaient aucune promotion sur le vol. Comparez toujours le coût total du voyage avant de réserver.",
          "Côté compagnies, au 26 novembre 2026, des ventes étaient ouvertes chez Air Transat vers le Canada, Vueling, French bee et easyJet, chacune avec sa propre échéance, toutes terminées depuis. Côté hôtels, plusieurs grands groupes avaient lancé des promotions au Black Friday l’an dernier, parfois avec une remise plus forte pour les membres de leur programme de fidélité."
        ]
      },
      {
        "heading": "Les pièges, ceux dont on ne vous parle pas assez",
        "paragraphs": [
          "Le premier, c’est le tarif non remboursable ou non modifiable, qui se cache derrière un joli prix. Des experts rappellent que certaines promotions ne se cumulent pas non plus avec d’autres avantages. Le second, c’est le bagage : un billet « promo » sans valise peut revenir plus cher qu’un billet normal avec. Le troisième, c’est la pression : le nombre de places à prix cassé est limité, mais une offre qui disparaît en dix minutes n’est pas pour autant la meilleure du marché.",
          "Notre conseil : notez le prix de votre trajet une à deux semaines avant, comparez l’aller-retour avec deux allers simples, testez les aéroports voisins (Orly, Roissy et Beauvais ne donnent pas le même total), et essayez plusieurs jours de départ."
        ]
      },
      {
        "heading": "Un plan simple pour le prochain Travel Tuesday",
        "paragraphs": [
          "Quelques semaines avant, choisissez votre destination et vos dates (ou une période flexible), lancez une recherche sur HiFlight et notez le prix de votre trajet. Pendant la semaine du Black Friday, surveillez les échéances propres à chaque vendeur : le Black Friday et le Cyber Monday peuvent déjà offrir les meilleures affaires de la période. Le jour du Travel Tuesday, comparez une dernière fois sur HiFlight avec le prix que vous aviez noté, puis décidez.",
          "Et avant de payer, relisez trois choses : les bagages inclus, les conditions de modification et le prix total."
        ]
      },
      {
        "heading": "Au-delà des vols",
        "paragraphs": [
          "Le Travel Tuesday ne concerne pas que les billets. Pour un voyage complet, comparez aussi les hôtels, la location de voiture et une eSIM pour rester connecté sans frais de roaming. Tout se trouve au même endroit sur HiFlight."
        ]
      },
      {
        "heading": "Comment HiFlight peut servir ce jour-là",
        "paragraphs": [
          "Le jour J, comparez en une seule recherche : HiFlight met côte à côte les offres de centaines de compagnies et d’agences, puis vous redirige vers le partenaire de votre choix. C’est gratuit et sans inscription. Pour préparer votre trajet, lancez dès maintenant une recherche sur HiFlight et notez le prix du jour."
        ]
      }
    ],
    "faq": [
      {
        "question": "Quand a lieu le Travel Tuesday ?",
        "answer": "Le mardi qui suit Thanksgiving, après le Black Friday et le Cyber Monday. L’édition 2026 a eu lieu le 1er décembre ; la prochaine est attendue le 30 novembre 2027. Chaque vendeur fixe ses propres dates : consultez le calendrier ci-dessus et les conditions de l’offre."
      },
      {
        "question": "C’est quoi le Travel Tuesday ?",
        "answer": "Une journée de promotions consacrée au voyage (vols, hôtels, voitures, séjours), qui suit le Black Friday et le Cyber Monday. Né aux États-Unis en 2017, il s’étend peu à peu en Europe."
      },
      {
        "question": "Quel est le meilleur jour pour réserver : Black Friday, Cyber Monday ou Travel Tuesday ?",
        "answer": "Il n’y a pas de jour gagnant sur tous les trajets. En 2025, une analyse de Skyscanner a trouvé que le Cyber Monday était le jour le moins cher en moyenne sur les cinq jours, avec encore des promotions le mardi. Comparez sur plusieurs jours."
      },
      {
        "question": "Le Travel Tuesday est-il vraiment moins cher que le reste de l’année ?",
        "answer": "Pas toujours. Les promotions existent, mais elles ne concernent pas toutes les routes ni toutes les dates. Notez le prix de votre trajet avant le jour J et comparez le prix total, bagages compris."
      },
      {
        "question": "Sur quelles destinations les prix baissent-ils le plus ?",
        "answer": "En 2025, Skyscanner a relevé les plus fortes baisses vers Alger (−16,5 %), Porto (−16,0 %), Lisbonne (−15,2 %), Barcelone (−10,8 %) et Marrakech (−7,2 %). Ce sont des moyennes, pas une garantie pour votre trajet."
      },
      {
        "question": "Faut-il attendre le Travel Tuesday pour réserver ?",
        "answer": "Si votre date est fixe et proche, attendre est risqué : les prix peuvent monter. Si vous êtes flexible et que vous partez de janvier à mai, c’est un bon moment pour comparer."
      },
      {
        "question": "Pour quelles dates de voyage sont valables les offres ?",
        "answer": "Elles visent le plus souvent des départs de janvier à mai de l’année suivante. Vérifiez toujours les dates exactes de chaque offre."
      },
      {
        "question": "Les billets en promo sont-ils remboursables ?",
        "answer": "Cela dépend de l’offre. Certains tarifs promotionnels sont non remboursables ou non modifiables. Lisez les conditions avant de payer."
      },
      {
        "question": "HiFlight vend-il les billets ?",
        "answer": "Non. HiFlight compare les offres, puis vous redirige vers le partenaire choisi, qui assure la réservation, le paiement et le service après-vente."
      }
    ],
    "relatedRoutes": [
      "paris-marrakech",
      "paris-barcelone",
      "paris-lisbonne",
      "paris-bangkok",
      "paris-pointe-a-pitre",
      "paris-rome",
      "paris-londres",
      "paris-istanbul"
    ]
  },
  {
    "slug": "vente-flash-transavia-novembre-2026",
    "expires": "2026-11-10",
    "category": "Bons plans",
    "metaTitle": "Vente flash Transavia de novembre 2026 (terminée)",
    "title": "Vente flash Transavia de novembre : jusqu’à -25 % et des allers dès 39 € (offre terminée)",
    "description": "La vente flash Transavia du 3 au 10 novembre 2026 est terminée : ce qu’elle proposait, les pièges à retenir pour la prochaine et les prix de référence HiFlight.",
    "heroImage": "https://images.unsplash.com/photo-1569629743817-70d8db6c323b?auto=format&fit=crop&w=1600&q=75",
    "published": "2026-11-04",
    "updated": "2026-11-26",
    "readingMinutes": 4,
    "intro": "Du 3 au 10 novembre 2026, Transavia a mené une vente flash : jusqu’à -25 % sur une sélection de vols au départ de France, avec des allers simples annoncés à 39 €. Elle est terminée. Ses conditions restent un bon repère pour juger la prochaine.",
    "sections": [
      {
        "heading": "L’offre, en clair",
        "paragraphs": [
          "Offre terminée le 10 novembre 2026. Transavia proposait jusqu’à 25 % de réduction sur une sélection de vols. La remise ne s’appliquait pas à tout le catalogue : seuls certains vols, certaines dates et un nombre limité de sièges étaient concernés. L’offre partait de France métropolitaine, sous réserve de disponibilité."
        ],
        "table": {
          "headers": [
            "Question",
            "Réponse"
          ],
          "rows": [
            [
              "Quand réserver ?",
              "Du mardi 3 au mardi 10 novembre 2026, jusqu’à 23 h 59"
            ],
            [
              "Pour voyager quand ?",
              "À partir du 24 novembre 2026"
            ],
            [
              "Quelle remise ?",
              "Jusqu’à -25 % sur une sélection de vols"
            ],
            [
              "Au départ d’où ?",
              "De France métropolitaine"
            ],
            [
              "Comment comparer ?",
              "Lancez la recherche de votre trajet et de vos dates sur HiFlight, puis regardez le prix total"
            ]
          ]
        }
      },
      {
        "heading": "Les prix annoncés",
        "paragraphs": [
          "Parmi les prix mis en avant dans l’offre, Athènes et Malaga sortent dès 39 € l’aller, et Héraklion dès 40 €. Ce sont des allers simples : il faut compter le retour, qui n’est pas forcément au même tarif.",
          "Avec des dates souples, c’est là que la vente flash devient intéressante."
        ],
        "callout": {
          "kind": "piege",
          "title": "Le « dès » est un prix plancher",
          "text": "Il correspond à quelques sièges, sur des dates précises, et il part en premier. Si vos dates sont fixes, ne vous attendez pas à le trouver."
        }
      },
      {
        "heading": "Où l’on peut partir",
        "paragraphs": [
          "La sélection couvre plusieurs familles de destinations :"
        ],
        "list": [
          "En Europe : Vienne, Prague, Berlin, Stockholm, Madrid, Barcelone, Rome, Dublin, Séville, Naples, Athènes et Palerme, entre autres.",
          "Au Maroc, huit destinations dont Marrakech, Fès, Essaouira, Tanger, Dakhla, Casablanca, Rabat et Oujda.",
          "Pour le soleil : Hurghada, Djerba, Dakar, Boa Vista et Praia au Cap-Vert."
        ]
      },
      {
        "heading": "Ce que ça vaut vraiment : le total, pas le « dès »",
        "paragraphs": [
          "Avant de cliquer sur payer, additionnez. Le prix de l’aller, celui du retour, le bagage, le siège si vous y tenez.",
          "Transavia propose aussi une option Flex, payante, qui permet de changer la date ou l’heure du vol sans frais jusqu’à deux heures avant le départ (seule la différence de prix s’ajoute si le nouveau vol coûte plus cher). Pour une promo achetée en avance, ça peut valoir le coup. Ça se décide au cas par cas, selon le prix de l’option."
        ],
        "callout": {
          "kind": "piege",
          "title": "Le bagage compte",
          "text": "L’offre elle-même mentionne une réduction de 10 € sur le bagage cabine, par aller simple, sur certains trajets : cela montre que ce bagage est une option payante, pas un acquis. Si vous partez trois jours avec un sac plus gros qu’un sac à dos, il compte."
        }
      },
      {
        "heading": "Un point à vérifier vous-même",
        "paragraphs": [
          "Les sources ne sont pas d’accord sur la fin de la période de voyage : le 31 janvier 2027 selon des mentions légales relayées, le 28 février 2027 selon un autre site. Dans les deux cas, ça démarre le 24 novembre. Vérifiez que votre date de retour entre bien dans la période avant de vous décider."
        ]
      },
      {
        "heading": "Les prix de référence HiFlight",
        "paragraphs": [
          "Pour savoir si un prix est bon, il faut un repère. Voici le prix le plus bas relevé sur HiFlight pour quelques trajets de la vente, au départ de Paris. Ils servent de comparaison, pas de promesse : les prix bougent tous les jours."
        ],
        "routeTable": [
          "paris-marrakech",
          "paris-casablanca",
          "paris-athenes",
          "paris-malaga",
          "paris-barcelone",
          "paris-rome",
          "paris-madrid",
          "paris-seville"
        ]
      },
      {
        "heading": "La prochaine fois, en trois minutes",
        "paragraphs": [],
        "list": [
          "Choisissez vos dates avant de lancer la recherche : une vente flash récompense ceux qui savent ce qu’ils veulent.",
          "Lancez la recherche de votre trajet sur HiFlight et regardez le prix total pour vos dates, à comparer avec les prix de référence ci-dessus.",
          "Ajoutez bagage et option éventuelle, puis comparez une dernière fois avec un autre départ ou une autre date.",
          "Notez l’heure de fin de la vente avant de vous décider."
        ]
      }
    ],
    "faq": [
      {
        "question": "La vente flash Transavia est-elle encore en cours ?",
        "answer": "Non. Elle s’est terminée le mardi 10 novembre 2026 à 23 h 59."
      },
      {
        "question": "Quelle est la réduction maximale ?",
        "answer": "Jusqu’à 25 % sur une sélection de vols. La remise varie selon le trajet, la date et les places restantes."
      },
      {
        "question": "Les prix de la vente flash apparaissent-ils sur HiFlight ?",
        "answer": "La vente flash est une offre de Transavia. HiFlight compare les prix de ses partenaires au moment de votre recherche : lancez-la pour voir les tarifs du jour sur votre trajet, ils peuvent différer des prix de la vente."
      },
      {
        "question": "Le bagage est-il compris dans les 39 € ?",
        "answer": "Pas forcément. Les prix « dès » correspondent aux tarifs de base : vérifiez le bagage cabine et le bagage en soute avant de payer."
      }
    ],
    "relatedRoutes": [
      "paris-marrakech",
      "paris-casablanca",
      "paris-athenes",
      "paris-malaga",
      "paris-barcelone",
      "paris-rome"
    ]
  },
  {
    "slug": "black-friday-voyage-2026-dates-conseils",
    "category": "Bons plans",
    "metaTitle": "Black Friday voyages : dates, ventes et conseils",
    "title": "Black Friday voyages : les dates à noter et comment ne pas se faire avoir",
    "description": "Black Friday, Cyber Monday et Travel Tuesday : calendrier 2026 et 2027, ventes voyage de 2026, réflexes pour juger une offre et prix de référence depuis Paris.",
    "heroImage": "https://images.unsplash.com/photo-1561501900-3701fa6a0864?auto=format&fit=crop&w=1600&q=75",
    "published": "2026-11-04",
    "updated": "2026-12-09",
    "readingMinutes": 5,
    "intro": "Le Black Friday des voyageurs ne tient pas en une journée : en 2026, les premières ventes ont démarré le 10 novembre et tout a convergé vers le Travel Tuesday du 1er décembre. L’édition 2026 est terminée. Voici les dates à retenir pour la prochaine, ce qui s’est vendu en 2026, et les deux ou trois réflexes qui évitent de payer cher une « bonne affaire ».",
    "sections": [
      {
        "heading": "Les dates à noter",
        "paragraphs": [
          "Tout s’étale sur trois semaines. Le plus utile, c’est de savoir quand regarder. Les dates de 2027 sont calculées d’après la règle (Black Friday le vendredi après Thanksgiving) : les vendeurs ne les ont pas encore annoncées."
        ],
        "table": {
          "headers": [
            "Date",
            "Ce qui se passe"
          ],
          "rows": [
            [
              "10 novembre 2026",
              "Premières ventes Black Friday voyages, chez certains spécialistes des ventes privées"
            ],
            [
              "19 novembre 2026",
              "Premières offres Travel Tuesday dans les applications de certaines plateformes"
            ],
            [
              "20 novembre 2026",
              "Ouverture de ces offres sur les sites"
            ],
            [
              "27 novembre 2026",
              "Black Friday 2026"
            ],
            [
              "30 novembre 2026",
              "Cyber Monday 2026"
            ],
            [
              "1er décembre 2026",
              "Travel Tuesday 2026 : dernier jour des offres annoncées jusqu’à cette date"
            ],
            [
              "26 novembre 2027",
              "Black Friday 2027 (date calculée)"
            ],
            [
              "29 novembre 2027",
              "Cyber Monday 2027 (date calculée)"
            ],
            [
              "30 novembre 2027",
              "Travel Tuesday 2027 (date calculée)"
            ]
          ]
        }
      },
      {
        "heading": "Côté vols : les ventes relevées en 2026",
        "paragraphs": [
          "En 2026, des compagnies ont donné des dates. Ces ventes sont terminées ; le tableau garde la trace de leurs échéances. Les remises portaient sur des sélections de vols et chaque vente avait sa propre échéance. HiFlight compare les prix de ses partenaires au moment de la recherche, qui peuvent différer de ces promotions : lancez une recherche sur HiFlight pour voir le prix du jour sur votre trajet."
        ],
        "table": {
          "headers": [
            "Vente",
            "Réservation",
            "Voyage"
          ],
          "rows": [
            [
              "Air Transat, Canada : Paris-Montréal dès 369 € l’aller-retour",
              "Jusqu’au 1er décembre",
              "Jusqu’au 9 juin 2027, certaines dates"
            ],
            [
              "Vueling : jusqu’à -30 % sur une sélection",
              "Jusqu’au 29 novembre ou au 1er décembre selon les sources",
              "14 décembre 2026 au 30 septembre 2027"
            ],
            [
              "French bee, Paris-Orly : allers simples affichés dès 256 €",
              "Du 23 novembre à 16 h au 29 novembre",
              "Période non précisée"
            ],
            [
              "easyJet : jusqu’à -20 % sur une sélection",
              "30 novembre ou 1er décembre au matin selon les sources",
              "Les périodes publiées divergent"
            ]
          ]
        },
        "callout": {
          "kind": "info",
          "title": "Ce qu’il reste à vérifier",
          "text": "Pour French bee, nous n’avons pas pu rattacher avec certitude le prix de 256 € à une destination. Il s’agit d’un tarif non remboursable et non modifiable, sans bagage en soute ni repas. Pour easyJet, le communiqué que nous avons lu est destiné au marché britannique et ne détaille aucun départ de France."
        }
      },
      {
        "heading": "Ce que proposaient les ventes en 2026",
        "paragraphs": [
          "Les ventes privées proposent des séjours, week-ends et croisières négociés à l’avance, vendus pendant une durée limitée. Au 3 novembre, certaines affichaient des séjours à partir de 49 € par personne, pour une nuit dans un hôtel en Andorre, avec des remises annoncées jusqu’à -70 %. Chaque vente affiche un prix sans vol et, quand c’est possible, un prix avec vol.",
          "Du côté des plateformes de voyage, des remises allant jusqu’à -40 % sur les hôtels et jusqu’à -20 % sur les locations de voiture ont été annoncées. Les offres sur les vols existent aussi, mais les prix n’étaient pas détaillés à ce stade : à vérifier le jour J."
        ]
      },
      {
        "heading": "Comment ne pas se faire avoir",
        "paragraphs": [
          "Ces offres sont réelles, mais le prix affiché n’est pas toujours le prix payé."
        ],
        "list": [
          "Comparez ce qui est comparable : un prix « par personne et par nuit » n’est pas un prix de séjour.",
          "Ajoutez le vol. Une nuit à 49 € ne dit rien de ce que coûte l’avion pour y aller.",
          "Regardez les conditions d’annulation : une vente privée est parfois peu ou pas remboursable."
        ],
        "callout": {
          "kind": "astuce",
          "title": "Le réflexe à prendre",
          "text": "Notez un prix de référence avant le Travel Tuesday. Sans repère, impossible de juger une remise."
        }
      },
      {
        "heading": "Le vol, côté HiFlight",
        "paragraphs": [
          "Si une vente vous tente, regardez d’abord ce que coûte le vol. Voici le prix le plus bas relevé aujourd’hui sur HiFlight pour quelques destinations populaires au départ de Paris : de quoi juger le prix total d’un séjour avec vol."
        ],
        "routeTable": [
          "paris-barcelone",
          "paris-marrakech",
          "paris-lisbonne",
          "paris-rome",
          "paris-athenes",
          "paris-madrid"
        ]
      }
    ],
    "faq": [
      {
        "question": "Quand a lieu le Black Friday des voyages ?",
        "answer": "Le vendredi qui suit Thanksgiving : le 27 novembre en 2026, le 26 novembre 2027 (date calculée). Les premières ventes voyage démarrent souvent plus tôt : le 10 novembre en 2026. Le Cyber Monday et le Travel Tuesday suivent, les 30 novembre et 1er décembre en 2026."
      },
      {
        "question": "Quelles compagnies avaient une vente Black Friday en 2026 ?",
        "answer": "Au 26 novembre 2026, nous avions relevé des ventes chez Air Transat vers le Canada, Vueling, French bee et easyJet. Elles sont toutes terminées. Les conditions et les échéances différaient, et les départs de France n’étaient pas détaillés pour easyJet."
      },
      {
        "question": "Un prix de séjour comprend-il le vol ?",
        "answer": "Pas toujours. Vérifiez si le prix affiché est avec ou sans vol, et s’il est « par personne » ou « par nuit » : ce n’est pas un prix de séjour."
      },
      {
        "question": "Comment savoir si une remise est réelle ?",
        "answer": "Notez le prix de votre trajet avant le Travel Tuesday : sans repère, impossible de juger. Une recherche sur HiFlight vous donne ce point de comparaison pour vos dates."
      },
      {
        "question": "Les ventes privées sont-elles remboursables ?",
        "answer": "Pas toujours : une vente privée est parfois peu ou pas remboursable. Regardez les conditions d’annulation avant de payer."
      }
    ],
    "relatedRoutes": [
      "paris-barcelone",
      "paris-marrakech",
      "paris-lisbonne",
      "paris-rome",
      "paris-athenes",
      "paris-madrid"
    ]
  },
  {
    "slug": "flying-blue-promo-rewards-novembre-2026",
    "category": "Bons plans",
    "metaTitle": "Promo Rewards Flying Blue : miles ou euros ?",
    "title": "Promo Rewards Flying Blue : vos miles valent-ils mieux que les euros ?",
    "description": "Promo Rewards Flying Blue : 25 % de miles en moins sur une sélection chaque mois. Comment comparer avec le prix en euros, exemples de novembre 2026.",
    "heroImage": "https://images.unsplash.com/photo-1594386245199-289c2fe0bd0a?auto=format&fit=crop&w=1600&q=75",
    "published": "2026-11-04",
    "updated": "2026-12-09",
    "readingMinutes": 4,
    "intro": "Chaque début de mois, Air France et KLM ouvrent une promotion sur leurs billets en miles. Celle de novembre 2026, terminée le 30 novembre, retirait 25 % des miles demandés sur une sélection de destinations ; une nouvelle liste est publiée en décembre. Le principe ne change pas. Avant de dépenser vos miles, une question simple : le même billet en euros ne coûte-t-il pas moins cher ? Voici comment le calculer.",
    "sections": [
      {
        "heading": "Les conditions : l’exemple de novembre 2026",
        "paragraphs": [
          "La Promo Rewards s’adresse aux membres du programme Flying Blue. Elle porte sur des billets payés en miles, avec une réduction de 25 % sur les miles demandés pour une sélection de vols. L’édition de novembre décrite ci-dessous est terminée ; les destinations et les dates changent chaque mois, vérifiez celles du mois en cours sur le site Flying Blue."
        ],
        "table": {
          "headers": [
            "Point",
            "Détail"
          ],
          "rows": [
            [
              "Réservation",
              "Du 1er au 30 novembre 2026"
            ],
            [
              "Voyage",
              "Jusqu’au 30 avril 2027, fêtes et Pâques comprises"
            ],
            [
              "Remise",
              "25 % de miles en moins sur une sélection de billets"
            ],
            [
              "Prix indiqués",
              "Par personne, en aller simple, à partir de"
            ],
            [
              "À payer en plus",
              "Taxes et frais, en euros"
            ]
          ]
        }
      },
      {
        "heading": "Quelques exemples",
        "paragraphs": [
          "Exemples de l’édition de novembre 2026 (terminée). Les prix ci-dessous sont des « à partir de », par personne et en aller simple. Les places à ce tarif sont limitées et ne couvrent pas toutes les dates."
        ],
        "table": {
          "headers": [
            "Destination",
            "Cabine",
            "Miles, dès"
          ],
          "rows": [
            [
              "Los Angeles",
              "Économie",
              "18 750"
            ],
            [
              "Osaka",
              "Premium Comfort",
              "37 500"
            ],
            [
              "New York",
              "Business",
              "45 000"
            ]
          ]
        }
      },
      {
        "heading": "Attention aux fêtes",
        "paragraphs": [
          "Voyager jusqu’au 30 avril comprend Noël et Pâques."
        ],
        "callout": {
          "kind": "piege",
          "title": "Les fêtes, mais pas forcément à prix promo",
          "text": "Cela ne veut pas dire que vous trouverez des places à prix réduit ces jours-là : les dates les plus demandées partent en premier, et les sièges disponibles au prix promo sont rares sur les périodes chargées."
        }
      },
      {
        "heading": "Est-ce rentable ? Un calcul simple",
        "paragraphs": [
          "Comparez le même trajet, aux mêmes dates, dans la même cabine et avec les prestations dont vous avez besoin. Si les montants sont en euros, la valeur en centimes par mile se calcule ainsi : 100 × (prix total du billet en euros − montant restant à payer pour le billet prime) ÷ nombre de miles utilisés. Incluez dans le montant restant à payer les taxes, suppléments et options nécessaires. Comparez un aller simple à un aller simple, ou deux allers-retours complets.",
          "Exemple fictif : pour un billet à 500 €, une alternative à 20 000 miles avec 100 € restant à payer donne 2 centimes par mile : 100 × (500 − 100) ÷ 20 000. Il ne s’agit pas d’une offre disponible.",
          "Vérifiez également les conditions du tarif : bagages inclus, possibilités de modification et de remboursement, ainsi que les avantages liés à votre statut Flying Blue. Contrôlez les prestations applicables à votre réservation avant de choisir."
        ]
      },
      {
        "heading": "Le prix en euros, pour comparer",
        "paragraphs": [
          "Les planchers aller-retour ci-dessous ne sont pas directement comparables aux exemples aller simple en miles. Lancez une recherche pour le même voyage et les mêmes prestations avant d’utiliser la formule.",
          "Voici le prix le plus bas relevé sur HiFlight pour quelques trajets long-courriers au départ de Paris. Gardez-le en tête : si le billet en euros est bas, mieux vaut peut-être le payer et garder vos miles. Pour voir le prix du jour sur votre trajet et vos dates, lancez une recherche sur HiFlight."
        ],
        "routeTable": [
          "paris-los-angeles",
          "paris-new-york",
          "paris-tokyo",
          "paris-montreal"
        ]
      }
    ],
    "faq": [
      {
        "question": "Jusqu’à quand réserver avec la Promo Rewards Flying Blue ?",
        "answer": "Chaque édition se réserve pendant le mois en cours. Celle de novembre 2026 s’est terminée le 30 novembre, pour voyager jusqu’au 30 avril 2027. Celle de décembre se réserve jusqu’au 31 décembre 2026 d’après la presse spécialisée : vérifiez les conditions sur le site Flying Blue."
      },
      {
        "question": "Une nouvelle promo est-elle publiée chaque mois ?",
        "answer": "Oui : Air France et KLM publient une nouvelle liste de Promo Rewards en début de mois, avec des destinations, des cabines et des dates de voyage qui changent."
      },
      {
        "question": "Les taxes sont-elles comprises ?",
        "answer": "Non. Les miles couvrent le billet ; les taxes et frais se paient en euros en plus."
      },
      {
        "question": "HiFlight propose-t-il les billets en miles ?",
        "answer": "Non, les billets en miles relèvent du programme Flying Blue. HiFlight vous donne le prix en euros pour comparer : parfois, payer en euros et garder ses miles est plus malin."
      },
      {
        "question": "Faut-il être membre Flying Blue ?",
        "answer": "Oui, la réservation se fait avec un compte Flying Blue et des miles."
      }
    ],
    "relatedRoutes": [
      "paris-los-angeles",
      "paris-new-york",
      "paris-tokyo",
      "paris-montreal"
    ]
  },
  {
    "slug": "vol-amsterdam-guide-conseils",
    "heroImage": "https://images.unsplash.com/photo-1754835143820-bcf20e2e1a35?auto=format&fit=crop&w=1600&h=900&q=75",
    "category": "Destinations",
    "metaTitle": "Vol ou train pour Amsterdam : comparer et payer moins",
    "title": "Aller à Amsterdam : avion ou train, et comment s’y prendre pour payer moins",
    "description": "Vol Paris–Amsterdam d’un peu plus d’une heure ou Eurostar en 3 h 20 : transfert depuis Schiphol, TVA hôtelière à 21 % et tulipes en 2027.",
    "published": "2026-11-06",
    "updated": "2026-12-09",
    "readingMinutes": 5,
    "intro": "Le billet d’avion n’est plus le plus gros poste d’un week-end à Amsterdam. Depuis le 1er janvier 2026, la TVA sur les hôtels néerlandais est passée de 9 % à 21 %, et la ville y ajoute sa propre taxe de séjour. Autant bien choisir son moyen de transport, sa date et son quartier avant de regarder les tarifs de vol.",
    "sections": [
      {
        "heading": "Depuis Paris, le train tient la comparaison",
        "paragraphs": [
          "L’Eurostar relie Paris-Nord à Amsterdam Centraal en direct, en 3 h 20 environ, avec des billets annoncés à partir de 35 € l’aller. Il arrive en plein centre et la franchise comprend deux bagages et un bagage à main. Face à un vol d’un peu plus d’une heure qu’il faut compléter par le trajet vers l’aéroport, l’enregistrement et le train depuis Schiphol, l’avion ne gagne presque rien au départ de Paris.",
          "Une autre liaison directe doit arriver : GoVolta annonce un Amsterdam–Paris dès le 14 décembre 2026, en environ sept heures, avec un prix d’appel de 19 € dont la presse précise qu’il est provisoire. À sept heures de trajet, ce sera un train pour ceux qui ne veulent pas prendre l’avion, pas pour un week-end court.",
          "Au départ de Lyon, Marseille, Nice, Toulouse ou Bordeaux, il n’y a pas de débat : le vol direct reste la seule option raisonnable, et c’est là que comparer les dates paie."
        ]
      },
      {
        "heading": "De Schiphol au centre, sans taxi",
        "paragraphs": [
          "L’aéroport a sa gare sous le hall d’arrivée. Les trains vers Amsterdam Centraal mettent 15 à 20 minutes et partent plusieurs fois par heure ; comptez autour de 6 € le trajet simple en 2026. Un taxi pour la même course se situe entre 55 et 70 € d’après les sites de transport locaux, soit environ dix fois plus.",
          "Si vous restez deux ou trois jours, les titres de transport « Amsterdam Travel Ticket » regroupent l’aller-retour aéroport et les tram, bus et métro de la ville, pour une durée d’un à trois jours."
        ],
        "callout": {
          "kind": "info",
          "title": "Un détail de tarif",
          "text": "Le prix du train varie selon la source consultée (de 5 à 6,50 € environ). Vérifiez-le sur le site des chemins de fer néerlandais le jour du voyage."
        }
      },
      {
        "heading": "Ce que le prix de l’hôtel ne montre pas toujours",
        "paragraphs": [
          "La taxe de séjour d’Amsterdam est proportionnelle : 12,5 % du prix de la chambre hors TVA. Ajoutée à la TVA à 21 %, elle fait peser environ un tiers de prélèvements sur le prix de base. Sur une chambre à 150 € la nuit, cela représente de l’ordre de 18 € de taxe de séjour par nuit avant la TVA.",
          "La municipalité envisage de relever encore ce taux dans les prochaines années, la coalition au pouvoir visant 20 % en 2031. Pour un week-end en 2027, regardez donc le prix final affiché à la réservation, taxes comprises, et pas le tarif de la première page."
        ]
      },
      {
        "heading": "Les tulipes ont une fenêtre étroite",
        "paragraphs": [
          "Le parc de Keukenhof, à Lisse, ouvre du 18 mars au 9 mai 2027, de 8 h à 19 h. Les billets se prennent en ligne, pour une date et un créneau fixés à l’avance, et les week-ends partent vite.",
          "En mars, les tulipes sont encore vertes : on y voit surtout des narcisses et des jacinthes. Les tulipes en pleine floraison se situent plutôt en avril, avec une marge liée à la météo : un hiver doux avance la saison, un mars froid la retarde. Les périodes les plus chargées sont les week-ends d’avril, les vacances de Pâques et la Fête du Roi, le 27 avril."
        ],
        "callout": {
          "kind": "astuce",
          "title": "Avant de bloquer vos dates",
          "text": "Prenez d’abord le billet du parc pour le créneau qui vous convient, puis cherchez le vol autour. Dans l’autre sens, vous risquez de trouver un vol bon marché pour un jour complet."
        }
      },
      {
        "heading": "Les prix en ce moment au départ de plusieurs villes",
        "paragraphs": [
          "Relevés récents du réseau de partenaires HiFlight, recalculés chaque jour : ce sont des planchers aller-retour, pas des prix garantis. Le tarif final se confirme chez le partenaire."
        ],
        "routeTable": [
          "paris-amsterdam",
          "lyon-amsterdam",
          "marseille-amsterdam",
          "nice-amsterdam",
          "toulouse-amsterdam",
          "bordeaux-amsterdam"
        ]
      }
    ],
    "relatedRoutes": [
      "paris-amsterdam",
      "lyon-amsterdam",
      "marseille-amsterdam",
      "nice-amsterdam",
      "toulouse-amsterdam",
      "bordeaux-amsterdam"
    ],
    "faq": [
      {
        "question": "Combien de temps dure le vol Paris – Amsterdam ?",
        "answer": "Un peu plus d’une heure en vol. Il faut y ajouter le trajet vers l’aéroport, l’enregistrement et le train depuis Schiphol (15 à 20 minutes jusqu’au centre), alors que l’Eurostar direct prend environ 3 h 20 et arrive en plein centre."
      },
      {
        "question": "Avion ou train pour aller à Amsterdam ?",
        "answer": "Depuis Paris, l’écart est faible une fois les transferts ajoutés, et le train arrive au centre. Depuis Lyon, Marseille, Nice, Toulouse ou Bordeaux, le vol direct reste l’option raisonnable."
      },
      {
        "question": "Combien de temps dure le train Paris–Amsterdam ?",
        "answer": "L’Eurostar direct met environ 3 h 20 de Paris-Nord à Amsterdam Centraal, avec des billets à partir de 35 € l’aller selon la compagnie."
      },
      {
        "question": "Comment aller de Schiphol au centre d’Amsterdam ?",
        "answer": "En train, directement jusqu’à Amsterdam Centraal : 15 à 20 minutes, plusieurs départs par heure, environ 6 € le trajet simple en 2026."
      },
      {
        "question": "Quelles taxes s’ajoutent au prix de l’hôtel à Amsterdam ?",
        "answer": "Une taxe de séjour de 12,5 % du prix de la chambre hors TVA, plus une TVA à 21 % depuis le 1er janvier 2026 (elle était de 9 % avant)."
      },
      {
        "question": "Quand voir les tulipes de Keukenhof en 2027 ?",
        "answer": "Le parc est ouvert du 18 mars au 9 mai 2027. La floraison dépend de la météo, mais les tulipes sont surtout visibles en avril ; en mars elles sont encore vertes."
      }
    ]
  },
  {
    "slug": "soleil-hiver-vol-pas-cher",
    "heroImage": "https://images.unsplash.com/photo-1694631887845-ac4ae3eb2bb1?auto=format&fit=crop&w=1600&h=900&q=75",
    "category": "Conseils",
    "metaTitle": "Soleil en hiver : Canaries, Égypte, Maroc, Tunisie",
    "title": "Du soleil en hiver sans aller au bout du monde : Canaries, Égypte, Maroc, Tunisie",
    "description": "Canaries, Égypte, Djerba ou Maroc cet hiver : température de la mer, durées de vol, formalités et périodes les plus chères pour partir au soleil.",
    "published": "2026-11-06",
    "updated": "2026-11-24",
    "readingMinutes": 5,
    "intro": "« Du soleil en hiver » recouvre des voyages très différents. Aux Canaries, on marche en t-shirt mais la mer reste fraîche. En mer Rouge, il y a un visa à prévoir. À Djerba ou à Marrakech, le vol est le plus court. Voici ce que disent les chiffres de chaque destination, avant de regarder les prix.",
    "sections": [
      {
        "heading": "Canaries : doux, pas tropical",
        "paragraphs": [
          "Le vol direct depuis Paris pour Tenerife ou Lanzarote dure autour de quatre heures ; la plupart des vols affichés vont de 4 h à 4 h 30. Les îles ont une heure de moins que la France.",
          "Sur le littoral, il fait en moyenne 20 à 22 °C l’après-midi de décembre à février, avec des nuits vers 15-16 °C. La mer est à 21 °C environ en décembre, puis descend à 19 °C en février. Baignade possible, mais fraîche : c’est un hiver de promenades, de randonnée et de terrasses, pas de plage à l’heure. Le sud de Tenerife est le coin le plus chaud de l’île.",
          "La pluie est plus fréquente dans le nord des îles et en novembre ou en février-mars ; le sud est plus sec."
        ]
      },
      {
        "heading": "Égypte : le visa et le passeport avant le billet",
        "paragraphs": [
          "Paris–Hurghada se fait en environ 4 h 35 en direct.",
          "Pour les ressortissants français en voyage touristique, France Diplomatie indique qu’un passeport ou une carte nationale d’identité doit rester valable au moins six mois après le retour en France. Avec une carte d’identité, emportez impérativement deux photos d’identité pour le visa. Un visa touristique à entrée simple coûte 30 USD, ou l’équivalent en euros ; à l’arrivée, le paiement s’effectue en espèces. Vérifiez séparément les conditions et le tarif de la procédure en ligne avant de payer.",
          "Pour une arrivée directe à Charm el-Cheikh et un séjour limité au gouvernorat, un visa spécial Sinaï peut être demandé. Sortir de cette zone nécessite un visa Égypte ; le visa spécial ne peut pas être modifié une fois entré dans le Sinaï. Consultez les formalités officielles adaptées à votre situation avant le départ."
        ]
      },
      {
        "heading": "Djerba et le Maroc : les plus courts",
        "paragraphs": [
          "Paris–Djerba prend 2 h 50 en vol direct. Au départ de Lyon, comptez 2 h 15, et moins de 2 heures depuis Nice. C’est la solution la plus simple pour un long week-end, sans décalage horaire en hiver.",
          "Marrakech est dans la même zone de durée que Djerba pour les Parisiens, un peu au-dessus de trois heures. Pour le détail de la ville et des aéroports parisiens, le guide Marrakech de HiFlight va plus loin."
        ]
      },
      {
        "heading": "Quand les prix montent",
        "paragraphs": [
          "Les hausses se concentrent sur les fêtes de fin d’année et février, quand les vacances scolaires et le carnaval tombent au même moment aux Canaries. À l’inverse, novembre et janvier hors vacances sont généralement les mois les moins chers.",
          "Le plus utile est de regarder le calendrier de prix d’une destination, puis de décaler le départ d’une semaine ou deux : l’écart entre une date de vacances et la semaine d’après est souvent plus grand que celui entre deux compagnies."
        ],
        "callout": {
          "kind": "piege",
          "title": "Février cumule les hausses",
          "text": "Aux Canaries, février réunit vacances scolaires et carnaval (Santa Cruz de Tenerife, Las Palmas). Si votre date est libre, janvier ou la fin de l’hiver coûtent en général moins cher."
        }
      },
      {
        "heading": "Les prix en ce moment depuis Paris",
        "paragraphs": [
          "Relevés récents du réseau de partenaires HiFlight, recalculés chaque jour : ce sont des planchers aller-retour, pas des prix garantis. Le tarif final se confirme chez le partenaire."
        ],
        "routeTable": [
          "paris-tenerife",
          "paris-lanzarote",
          "paris-hurghada",
          "paris-charm-el-cheikh",
          "paris-marrakech",
          "paris-djerba"
        ]
      }
    ],
    "relatedRoutes": [
      "paris-tenerife",
      "paris-lanzarote",
      "paris-hurghada",
      "paris-charm-el-cheikh",
      "paris-marrakech",
      "paris-djerba"
    ],
    "faq": [
      {
        "question": "Quelle température fait-il aux Canaries en hiver ?",
        "answer": "Autour de 20 à 22 °C l’après-midi sur le littoral de décembre à février, avec une mer entre 19 et 21 °C : agréable pour marcher, fraîche pour se baigner."
      },
      {
        "question": "Combien de temps dure le vol Paris–Hurghada ?",
        "answer": "Environ 4 h 35 en vol direct, selon le vol choisi. Pour les formalités des ressortissants français, reportez-vous à la section Égypte ci-dessus et à France Diplomatie."
      },
      {
        "question": "Quelle destination ensoleillée est la plus proche de Paris en hiver ?",
        "answer": "Djerba, à environ 2 h 50 de vol direct, suivie de Marrakech. Les Canaries et Hurghada demandent autour de quatre heures ou plus."
      },
      {
        "question": "Quels sont les mois les plus chers pour partir au soleil ?",
        "answer": "Les fêtes de fin d’année et février, à cause des vacances scolaires. Novembre et janvier hors vacances sont généralement moins chers."
      }
    ]
  },
  {
    "slug": "vol-prague-budapest-vienne-comparer",
    "heroImage": "https://images.unsplash.com/photo-1600623471616-8c1966c91ff6?auto=format&fit=crop&w=1600&q=75",
    "category": "Destinations",
    "metaTitle": "Prague, Budapest ou Vienne : quel week-end choisir ?",
    "title": "Prague, Budapest ou Vienne : trois capitales à moins de deux heures, laquelle choisir ?",
    "description": "Prague, Budapest ou Vienne : trajet depuis l’aéroport, marchés de Noël et travaux à Vienne. Ce qui distingue vraiment les trois pour un week-end.",
    "published": "2026-11-06",
    "updated": "2026-11-07",
    "readingMinutes": 5,
    "intro": "Les vols vers Prague, Budapest et Vienne durent à peu près autant depuis Paris. Ce qui change, c’est ce qui vient après l’atterrissage : le trajet vers le centre, les travaux en cours à Vienne et les dates d’ouverture des marchés de Noël. Voici ce qu’il faut savoir cet hiver.",
    "sections": [
      {
        "heading": "Après l’atterrissage",
        "paragraphs": [
          "À Prague, l’aéroport est à 17 km du centre, soit environ 25 minutes sans circulation. Le trolleybus 59, qui a remplacé le bus 119, rejoint le terminus de Nádraží Veleslavín en 16 minutes, puis la ligne A du métro conduit à Můstek, en plein centre. Il n’y a ni métro ni tram à l’aéroport : le bus est la seule option publique.",
          "À Budapest, l’aéroport est à une quinzaine de kilomètres. Le bus express 100E rejoint le centre (Deák Ferenc tér) en 30 à 40 minutes, avec des arrêts à Kálvin tér et Astoria.",
          "À Vienne, l’aéroport est à 18 km. Le Railjet atteint la gare centrale en 15 minutes environ, pour 5,50 €."
        ],
        "callout": {
          "kind": "info",
          "title": "Vienne : travaux jusqu’à fin octobre 2027",
          "text": "Du 7 septembre 2026 au 31 octobre 2027, le S-Bahn S7 et le REX7 ne vont plus jusqu’au centre : ils s’arrêtent à la station St. Marx. Le train express CAT est remplacé par des bus premium jusqu’à Wien Mitte (jusqu’à cinq par heure), et trois lignes de bus aéroport desservent la gare centrale et d’autres quartiers. Vérifiez votre trajet avant de partir."
        }
      },
      {
        "heading": "Prague : la ville du week-end à pied",
        "paragraphs": [
          "Prague se visite surtout à pied. Ses grands marchés de Noël (Vieille-Ville, place Venceslas) ouvrent à la fin novembre, vers le 28 d’après les comparatifs récents. Avant, seuls des marchés de quartier sont ouverts. Traditionnellement, ils durent jusqu’au début janvier.",
          "La République tchèque utilise la couronne tchèque (CZK), pas l’euro. Comparez les taux avant de retirer des espèces."
        ]
      },
      {
        "heading": "Budapest : en avance sur le calendrier",
        "paragraphs": [
          "Les deux grands marchés de Noël de Budapest ouvrent le 13 novembre 2026, soit une quinzaine de jours avant ceux de Prague, et restent ouverts jusqu’au Nouvel An. Pour un déplacement entre le 13 et le 27 novembre, les marchés de Budapest sont déjà ouverts, ceux de Vienne le sont à peu près aussi, mais pas les grands marchés de Prague.",
          "La Hongrie garde le forint (HUF). Les thermes et le Danube restent les raisons classiques d’y aller en hiver."
        ]
      },
      {
        "heading": "Vienne : la plus étendue côté marchés",
        "paragraphs": [
          "Vienne compte une vingtaine de marchés de l’Avent d’après les guides, qui ouvrent à partir de la mi-novembre. Le plus connu est celui de la Rathausplatz.",
          "L’Autriche utilise l’euro, ce qui évite le change."
        ]
      },
      {
        "heading": "Deux villes en un voyage",
        "paragraphs": [
          "Prague et Vienne sont reliées en train en environ quatre heures de centre-ville à centre-ville, avec des billets à partir d’une douzaine d’euros en réservant tôt. Budapest–Prague demande près de sept heures de train : à réserver pour un voyage plus long, pas pour un week-end.",
          "Si vous voulez voir deux villes, la méthode la plus simple est d’arriver dans l’une et de repartir de l’autre, en comparant les deux allers simples. Prague se rejoint aussi depuis Lyon, Nice, Marseille, Toulouse et Bordeaux, Vienne depuis Nice."
        ]
      },
      {
        "heading": "Les prix en ce moment",
        "paragraphs": [
          "Relevés récents du réseau de partenaires HiFlight, recalculés chaque jour : ce sont des planchers aller-retour, pas des prix garantis. Le tarif final se confirme chez le partenaire."
        ],
        "routeTable": [
          "paris-prague",
          "paris-budapest",
          "paris-vienne",
          "lyon-prague",
          "nice-prague",
          "nice-vienne"
        ]
      }
    ],
    "relatedRoutes": [
      "paris-prague",
      "paris-budapest",
      "paris-vienne",
      "lyon-prague",
      "nice-prague",
      "nice-vienne"
    ],
    "faq": [
      {
        "question": "Comment aller de l’aéroport de Prague au centre ?",
        "answer": "Par le trolleybus 59 (qui a remplacé le bus 119) jusqu’à Nádraží Veleslavín, 16 minutes, puis la ligne A du métro jusqu’à Můstek."
      },
      {
        "question": "Comment aller de l’aéroport de Vienne au centre pendant les travaux ?",
        "answer": "Le Railjet rejoint la gare centrale en 15 minutes environ pour 5,50 €. Le S7 s’arrête à St. Marx et le CAT est remplacé par des bus jusqu’à Wien Mitte, du 7 septembre 2026 au 31 octobre 2027."
      },
      {
        "question": "Quand ouvrent les marchés de Noël de Budapest et de Prague ?",
        "answer": "Ceux de Budapest ouvrent le 13 novembre 2026 ; les grands marchés de Prague, vers la fin novembre. Vérifiez les dates sur les sites officiels avant de réserver."
      },
      {
        "question": "Faut-il des euros pour ces trois villes ?",
        "answer": "Seulement à Vienne. Prague utilise la couronne tchèque et Budapest le forint."
      }
    ]
  },
  {
    "slug": "choisir-son-hotel-points-a-verifier",
    "category": "Conseils",
    "metaTitle": "Choisir son hôtel : 6 points à vérifier",
    "title": "Bien choisir son hôtel : 6 points à vérifier avant de réserver",
    "description": "Prix total, annulation, quartier, horaires d’arrivée, avis récents : les six vérifications à faire avant de réserver un hôtel, pour éviter les mauvaises surprises.",
    "published": "2026-11-08",
    "updated": "2026-11-08",
    "readingMinutes": 3,
    "intro": "Le prix de la nuit ne dit pas tout. Entre les taxes, les conditions d’annulation et la distance réelle avec ce que vous allez visiter, deux chambres au même tarif peuvent coûter très différemment. Voici six vérifications à faire avant de réserver, dans l’ordre où elles comptent le plus.",
    "sections": [
      {
        "heading": "Comparer le prix total, pas le prix de la nuit",
        "paragraphs": [
          "Selon la destination, une taxe de séjour peut s’ajouter au prix affiché, et certains établissements facturent des frais de service ou de ménage. Ces montants sont parfois réglés sur place, à part de la réservation.",
          "Le montant à retenir est le total affiché au moment du paiement. Comparez deux offres sur ce total, pas sur le prix par nuit."
        ],
        "callout": {
          "kind": "piege",
          "title": "Le tarif le plus bas n’est pas toujours le moins cher",
          "text": "Une offre moins chère à la nuit peut devenir plus chère une fois les taxes et les frais ajoutés. Regardez le détail avant de valider."
        }
      },
      {
        "heading": "Regarder la politique d’annulation",
        "paragraphs": [
          "Une chambre non remboursable coûte souvent moins cher, mais elle ne se modifie pas si votre vol change. Si vos dates ne sont pas certaines, une annulation gratuite jusqu’à une date limite protège mieux.",
          "Notez la date et l’heure limite de l’annulation gratuite : passé ce délai, le montant est en général dû."
        ]
      },
      {
        "heading": "Choisir le quartier avant l’établissement",
        "paragraphs": [
          "Un hôtel moins cher mais loin du centre ou des transports coûte du temps et de l’argent en trajets. Avant de choisir, regardez sur la carte la distance avec la gare, l’aéroport et les lieux que vous visiterez.",
          "Comparez le temps de trajet réel plutôt que la distance à vol d’oiseau. Nos guides par destination (Marrakech, Istanbul, Barcelone, Lisbonne, Londres, Rome, Madrid…) expliquent comment rejoindre le centre depuis l’aéroport."
        ]
      },
      {
        "heading": "Vérifier l’heure d’arrivée et de départ",
        "paragraphs": [
          "Si votre vol atterrit tard ou repart tôt, confirmez avec l’hôtel l’accueil de nuit et la possibilité de déposer les bagages avant ou après le séjour."
        ]
      },
      {
        "heading": "Lire les avis récents",
        "paragraphs": [
          "Les remarques sur la propreté, le bruit et l’accueil comptent plus que la note moyenne. Privilégiez les avis récents, qui reflètent l’état actuel de l’établissement."
        ]
      },
      {
        "heading": "Garder la réservation chez le partenaire",
        "paragraphs": [
          "HiFlight compare les hôtels par destination et par dates, avec la liste, la carte et les vendeurs partenaires. La réservation, le paiement et les modifications se font chez le partenaire choisi : conservez sa confirmation et son numéro de réservation."
        ]
      }
    ],
    "relatedRoutes": [
      "paris-barcelone",
      "paris-lisbonne",
      "paris-rome",
      "paris-londres"
    ],
    "faq": [
      {
        "question": "Le prix affiché pour un hôtel est-il définitif ?",
        "answer": "Non. Les prix et disponibilités peuvent évoluer. Vérifiez le montant total, les taxes et les conditions sur la page du partenaire avant le paiement."
      },
      {
        "question": "Vaut-il mieux choisir l’annulation gratuite ?",
        "answer": "Si vos dates peuvent encore changer, oui : elle protège en cas de modification du vol. Si elles sont certaines, une chambre non remboursable coûte souvent moins cher."
      },
      {
        "question": "Qui gère ma réservation d’hôtel ?",
        "answer": "Le partenaire sélectionné gère la réservation, le paiement, la confirmation, les modifications et les annulations."
      }
    ]
  },
  {
    "slug": "air-transat-black-friday-canada-2026",
    "category": "Bons plans",
    "metaTitle": "Air Transat Black Friday : Montréal dès 369 € A/R",
    "title": "Black Friday Air Transat : Paris-Montréal dès 369 € aller-retour, jusqu’au 1er décembre",
    "description": "Black Friday Air Transat vers le Canada : réservation jusqu’au 1er décembre 2026, voyage jusqu’au 9 juin 2027. Prix publiés, bagages et pièges.",
    "heroImage": "https://images.unsplash.com/photo-1767290453327-14def235f9b4?auto=format&fit=crop&w=1600&q=75",
    "published": "2026-11-26",
    "updated": "2026-11-26",
    "expires": "2026-12-01",
    "readingMinutes": 4,
    "intro": "Montréal à 369 € aller-retour depuis Paris : voilà le prix d’appel de la vente Black Friday d’Air Transat, ouverte jusqu’au mardi 1er décembre. Le détail qui intéressera les lecteurs hors Île-de-France : la compagnie part en direct de sept villes françaises. Reste à vérifier que le tarif tient sur vos dates, et avec vos valises.",
    "sections": [
      {
        "heading": "L’offre, en clair",
        "paragraphs": [
          "La vente porte sur des allers-retours directs entre la France et le Canada, ainsi que sur certains vols avec correspondance vers Vancouver, Calgary et Toronto. Elle vaut pour les nouvelles réservations individuelles."
        ],
        "table": {
          "headers": [
            "Point",
            "Détail"
          ],
          "rows": [
            [
              "Réservation",
              "Du 23 novembre au 1er décembre 2026 inclus"
            ],
            [
              "Voyage",
              "Du 23 novembre 2026 au 9 juin 2027, à certaines dates seulement"
            ],
            [
              "Départs en direct",
              "Paris, Bordeaux, Lyon, Marseille, Nantes, Nice et Toulouse"
            ],
            [
              "Type de billet",
              "Aller-retour"
            ],
            [
              "Disponibilité",
              "Selon les places encore ouvertes au tarif promotionnel"
            ]
          ]
        },
        "callout": {
          "kind": "info",
          "title": "Les dates concernées ne sont pas listées",
          "text": "L’offre précise « à certaines dates uniquement » sans en publier le calendrier. Impossible de savoir à l’avance si vos jours de départ et de retour y figurent."
        }
      },
      {
        "heading": "Les prix publiés",
        "paragraphs": [
          "Ces montants « dès », toutes taxes comprises, ont été publiés le 24 novembre par la presse professionnelle du tourisme. Ils ne figuraient pas dans le texte de la page officielle de l’offre que nous avons consultée le 26 novembre. Prenez-les comme des planchers, qui ont pu bouger depuis."
        ],
        "table": {
          "headers": [
            "Trajet",
            "Aller-retour, dès"
          ],
          "rows": [
            [
              "Paris – Montréal",
              "369 €"
            ],
            [
              "Nantes – Montréal",
              "378 €"
            ],
            [
              "Lyon – Montréal",
              "389 €"
            ],
            [
              "Bordeaux – Montréal",
              "399 €"
            ],
            [
              "Paris – Toronto",
              "459 €"
            ],
            [
              "Paris – Québec",
              "499 €"
            ],
            [
              "Lyon – Québec",
              "589 €"
            ],
            [
              "Marseille – Québec",
              "619 €"
            ],
            [
              "Nantes – Québec",
              "639 €"
            ]
          ]
        },
        "callout": {
          "kind": "info",
          "title": "Nice, Toulouse, Marseille",
          "text": "Nous n’avons trouvé aucun prix publié au départ de Nice ou de Toulouse, ni pour Marseille-Montréal. Ces villes font pourtant partie des départs en direct de l’offre."
        }
      },
      {
        "heading": "Les valises, avant de vous réjouir",
        "paragraphs": [
          "La page de l’offre annonce un bagage cabine inclus, ainsi qu’un repas chaud servi avec un verre de vin. C’est appréciable sur un vol transatlantique."
        ],
        "callout": {
          "kind": "piege",
          "title": "La soute peut coûter en plus",
          "text": "Les conditions de l’offre précisent que des frais supplémentaires peuvent s’appliquer pour les bagages. Avec une grosse valise, comparez le total aller-retour bagage compris, pas le prix d’appel."
        }
      },
      {
        "heading": "Les prix de référence HiFlight",
        "paragraphs": [
          "Voici des relevés récents du réseau de partenaires HiFlight : des planchers aller-retour pour des départs dans les six prochains mois, toutes compagnies confondues et sans garantie sur vos dates."
        ],
        "routeTable": [
          "paris-montreal",
          "paris-toronto"
        ]
      },
      {
        "heading": "Avant de payer",
        "paragraphs": [
          "Le prix n’est garanti qu’une fois le paiement effectué et accepté. Vérifiez donc le montant final à la dernière étape.",
          "HiFlight compare les prix de ses partenaires au moment de la recherche, et ils peuvent différer de ceux de la promotion. Avant de décider, lancez une recherche sur HiFlight pour voir le prix du jour sur votre trajet."
        ],
        "list": [
          "Vos deux dates, aller et retour, doivent être éligibles au tarif promotionnel.",
          "Comptez les bagages en soute pour chaque voyageur.",
          "Relisez les conditions de modification et de remboursement de votre tarif.",
          "Pour entrer au Canada par avion, les voyageurs français ont en principe besoin d’une autorisation de voyage électronique (AVE). Vérifiez les formalités auprès du ministère des Affaires étrangères avant de réserver."
        ]
      }
    ],
    "faq": [
      {
        "question": "Jusqu’à quand dure la vente Black Friday d’Air Transat ?",
        "answer": "Jusqu’au mardi 1er décembre 2026 inclus, pour les nouvelles réservations individuelles."
      },
      {
        "question": "Pour quelles dates de voyage ?",
        "answer": "Entre le 23 novembre 2026 et le 9 juin 2027, à certaines dates seulement et selon les places au tarif promotionnel."
      },
      {
        "question": "Peut-on partir d’une autre ville que Paris ?",
        "answer": "Oui. L’offre cite des vols directs au départ de Paris, Bordeaux, Lyon, Marseille, Nantes, Nice et Toulouse. Toutes ces villes n’ont pas de prix publié."
      },
      {
        "question": "La valise en soute est-elle comprise ?",
        "answer": "Ne comptez pas dessus. L’offre annonce un bagage cabine inclus et précise que des frais supplémentaires peuvent s’appliquer pour les bagages."
      },
      {
        "question": "Ces prix apparaissent-ils sur HiFlight ?",
        "answer": "Rien ne le garantit. La vente est une offre d’Air Transat. HiFlight compare les prix de ses partenaires au moment de votre recherche, et les tarifs peuvent différer de ceux de la promotion."
      }
    ],
    "relatedRoutes": [
      "paris-montreal",
      "paris-toronto"
    ]
  },
  {
    "slug": "vueling-black-friday-2026-vols-2027",
    "category": "Bons plans",
    "metaTitle": "Black Friday Vueling 2026 : -30 % sur des vols 2027",
    "title": "Black Friday Vueling : jusqu’à -30 % pour voyager jusqu’en septembre 2027",
    "description": "Black Friday Vueling 2026 : jusqu’à -30 % sur une sélection de vols du 14 décembre 2026 au 30 septembre 2027. Trajets, date limite et bagages.",
    "heroImage": "https://images.unsplash.com/photo-1617093888347-f73de2649f94?auto=format&fit=crop&w=1600&q=75",
    "published": "2026-11-26",
    "updated": "2026-11-26",
    "expires": "2026-12-01",
    "readingMinutes": 4,
    "intro": "Vous pensez déjà à Majorque ou à Séville pour 2027 ? Vueling affiche jusqu’à -30 % sur une sélection de vols, avec des départs jusqu’au 30 septembre. Mais la date limite de réservation varie selon les sources : visez ce dimanche 29 novembre et vous serez tranquille.",
    "sections": [
      {
        "heading": "L’offre, en clair",
        "paragraphs": [
          "La remise concerne certaines liaisons et certaines dates, pas tout le programme de la compagnie. Le mot qui compte est « jusqu’à » : tous les vols retenus ne baissent pas de 30 %."
        ],
        "table": {
          "headers": [
            "Point",
            "Détail"
          ],
          "rows": [
            [
              "Ouverture",
              "23 novembre 2026"
            ],
            [
              "Fin de réservation",
              "29 novembre ou 1er décembre selon les sources"
            ],
            [
              "Voyage",
              "Du 14 décembre 2026 au 30 septembre 2027"
            ],
            [
              "Remise",
              "Jusqu’à -30 % sur une sélection de vols"
            ],
            [
              "Prix « dès » depuis la France",
              "Nous n’en avons relevé aucun"
            ]
          ]
        },
        "callout": {
          "kind": "info",
          "title": "29 novembre ou 1er décembre ?",
          "text": "Les informations publiées entre le 23 et le 25 novembre se contredisent : certaines arrêtent la vente le dimanche 29, d’autres le mardi 1er décembre. Par prudence, tenez le 29 pour votre dernier jour."
        }
      },
      {
        "heading": "Les trajets cités depuis la France",
        "paragraphs": [
          "La presse professionnelle du tourisme a publié le 24 novembre une liste de liaisons concernées, présentée comme non exhaustive. Elle ne signifie pas que toutes les dates de ces lignes sont remisées."
        ],
        "table": {
          "headers": [
            "Destination",
            "Au départ de"
          ],
          "rows": [
            [
              "Barcelone",
              "Paris-Orly, Paris-CDG, Bordeaux, Nantes, Lyon, Nice, Marseille, Strasbourg"
            ],
            [
              "Séville",
              "Paris-Orly"
            ],
            [
              "Palma de Majorque",
              "Paris-Orly"
            ],
            [
              "Valence",
              "Paris-Orly"
            ],
            [
              "Minorque",
              "Paris-Orly"
            ],
            [
              "Ibiza",
              "Paris-Orly"
            ]
          ]
        }
      },
      {
        "heading": "Le piège du petit sac",
        "paragraphs": [
          "Une remise sur le billet ne dit rien de ce que coûtera votre valise. Pour un week-end à Barcelone avec un sac à dos, pas de souci. Pour deux semaines à Minorque en famille, le calcul change."
        ],
        "callout": {
          "kind": "piege",
          "title": "Le tarif le moins cher voyage léger",
          "text": "Il peut ne comprendre qu’un petit sac à glisser sous le siège. Valise cabine et bagage en soute risquent d’être payants : ajoutez-les à l’aller et au retour avant de juger l’offre."
        }
      },
      {
        "heading": "L’été 2027, à regarder de près",
        "paragraphs": [
          "La période de voyage couvre le printemps et tout l’été 2027. La liste des dates exclues et la répartition de la remise selon les mois ne figurent pas dans les informations que nous avons recueillies. Ne partez donc pas du principe qu’un samedi d’août sera à -30 %.",
          "Si vous êtes souple, testez plusieurs jours de départ et de retour. Si vos congés sont figés, seul le prix total sur vos dates compte.",
          "HiFlight compare les prix de ses partenaires au moment de la recherche, et ils peuvent différer de ceux de la promotion. Pour vos dates, lancez une recherche sur HiFlight et regardez le prix du jour sur votre trajet."
        ]
      },
      {
        "heading": "Les prix de référence HiFlight",
        "paragraphs": [
          "Ces relevés récents sont des planchers aller-retour pour des départs dans les six prochains mois, toutes compagnies confondues : ils ne couvrent donc pas l’été 2027."
        ],
        "routeTable": [
          "paris-barcelone",
          "lyon-barcelone",
          "marseille-barcelone",
          "nice-barcelone",
          "bordeaux-barcelone",
          "nantes-barcelone",
          "paris-seville",
          "paris-palma-de-majorque",
          "paris-valence",
          "paris-ibiza"
        ]
      }
    ],
    "faq": [
      {
        "question": "Jusqu’à quand réserver pendant le Black Friday Vueling 2026 ?",
        "answer": "Les sources divergent entre le 29 novembre et le 1er décembre 2026. Visez le 29 pour ne pas risquer d’arriver trop tard."
      },
      {
        "question": "Pour quelles dates de voyage ?",
        "answer": "Du 14 décembre 2026 au 30 septembre 2027, sur une sélection de liaisons et de dates."
      },
      {
        "question": "Tous les vols sont-ils à -30 % ?",
        "answer": "Non. Il s’agit d’une remise pouvant aller jusqu’à 30 %, sur une sélection de vols et selon les places disponibles."
      },
      {
        "question": "Ces prix apparaissent-ils sur HiFlight ?",
        "answer": "Rien ne le garantit. La vente est une offre de Vueling. HiFlight compare les prix de ses partenaires au moment de votre recherche, et les tarifs peuvent différer de ceux de la promotion."
      }
    ],
    "relatedRoutes": [
      "paris-barcelone",
      "lyon-barcelone",
      "marseille-barcelone",
      "nice-barcelone",
      "paris-seville",
      "paris-palma-de-majorque"
    ]
  }
];;

export function getPost(slug: string) {
  return blogPosts.find((post) => post.slug === slug);
}

/** Vrai quand la date d’expiration (fin de journée, heure de Paris) est dépassée. */
export function isExpired(post: BlogPost, now: Date = new Date()): boolean {
  if (!post.expires) return false;
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Paris" }).format(now);
  return today > post.expires;
}
