/**
 * Fiches spéciales — des sorties qui ne prennent PAS la fiche habituelle de
 * leur activité (2026-11-03, demande du client pour le Social run x Terre de
 * Running du 2 décembre : « pas la fiche de d'habitude »).
 *
 * POURQUOI PAS UNE CATÉGORIE DU TABLEUR. Une nouvelle valeur dans la colonne
 * « Activité » demanderait une couleur, un filtre du planning et du code à
 * chaque événement exceptionnel — et la sortie cesserait d'être un social run
 * dans la grille. Ici la sortie reste ce qu'elle est dans le tableur ; seule sa
 * page change. Une fiche spéciale se rattache à une sortie par son ADRESSE
 * (`slug`, la date puis le titre du tableur, comme dans /club/toulon/sorties/…).
 *
 * ATTENTION : si le titre change dans le tableur, l'adresse change, la fiche
 * ne trouve plus sa sortie et la page redevient la fiche habituelle — rien ne
 * casse, mais tout le contenu ci-dessous disparaît de la page.
 *
 * LE TEXTE N'EST PAS RELU DEPUIS LE TABLEUR : il est écrit ici, à partir de ce
 * que le tableur et le client en disaient le jour de la rédaction. Si l'after,
 * la remise ou l'accès changent, c'est ICI qu'il faut les changer.
 *
 * CE QUI NE DOIT PAS ARRIVER ICI, comme pour les partenaires
 * (lib/club/partners.ts) : faire d'un avantage une raison d'adhérer.
 * L'argument de l'adhésion est l'assurance, et lui seul. « Réservée aux
 * adhérents » est une condition d'accès, énoncée comme un fait — aucun lien
 * vers /adherer sur ces fiches.
 */
export interface SpecialEvent {
  /** Adresse de la sortie dans /club/toulon/sorties/… */
  slug: string;
  /**
   * Titre affiché à la place de celui du tableur — ici et sur la carte du
   * planning. Facultatif. Le titre du tableur reste, lui, ce qui fait
   * l'adresse : le changer là-bas détacherait la fiche (voir plus haut).
   */
  title?: string;
  /** Surtitre, au-dessus du titre — ici et sur la carte du planning. */
  eyebrow: string;
  /** Partenaire co-organisateur (slug de lib/club/partners.ts) : « H × son logo ». */
  partnerSlug?: string;
  /**
   * Mise en avant en haut du planning, À LA PLACE de la carte « Prochaine
   * soirée ». Une fois la sortie commencée, la carte revient d'elle-même à la
   * prochaine soirée.
   */
  featured: boolean;
  /**
   * Lieu affiché à la place de celui du tableur, quand on en a une écriture
   * vérifiée. Facultatif.
   */
  place?: string;
  /** Une phrase sous le lieu : se garer, trouver l'entrée. Facultative. */
  access?: string;
  /** Une phrase sous le titre. Reprise en description pour les aperçus de lien. */
  lead: string;
  /** Pastilles d'information, courtes, sous l'en-tête. */
  badges: string[];
  /** Le déroulé, dans l'ordre. `time` facultatif : on n'écrit pas une heure qu'on ne connaît pas. */
  program: { time?: string; title: string; text: string }[];
  /** Encadré mis en valeur (un chiffre, un titre, une phrase). */
  highlight?: { figure: string; title: string; text: string };
  /**
   * Mention courte sur la carte du planning, après l'heure (« 50 places »).
   * La carte reste compacte (client, 2026-11-29) : tout le reste est sur la fiche.
   */
  cardNote?: string;
  /** Ce que la soirée offre, sur la fiche. Facultatif. */
  perks?: SpecialEventPerk[];
  /** « À découvrir sur place » : un encadré avec un lien interne. Facultatif. */
  showcase?: { title: string; text: string; href: string; linkLabel: string };
}

export interface SpecialEventPerk {
  /** Court : « −20 % », « ×3 », « Offerts ». */
  figure: string;
  text: string;
  /** Lien externe, ouvert dans un nouvel onglet. */
  link?: { href: string; label: string };
}

/* Sans le paramètre de suivi (`?bqrl=…`) du lien copié depuis l'application. */
const CONCOURS_INSTAGRAM_URL = "https://www.instagram.com/p/Dfu9AMPgdyF/";

export const SPECIAL_EVENTS: SpecialEvent[] = [
  {
    slug: "2026-12-02-social-run-x-terre-de-running",
    title: "Social run × Terre de Running",
    eyebrow: "Sortie avec Terre de Running",
    partnerSlug: "terre-de-running",
    featured: true,
    /* Changement de magasin le 2026-11-29 (client) : Toulon et non plus La
       Garde. Adresse de la fiche Google Maps vérifiée le 2026-10-14
       (lib/club/partners.ts) ; pas de code postal, il n'y figure pas. */
    place: "Terre de Running Toulon, 7 bis rue Berthelot, Toulon",
    /* Client, 2026-11-29 (« Pereisc » dans le message : le parking Peiresc). */
    access: "Parking Peiresc juste à côté : c’est le plus proche.",
    lead: "On court ensemble depuis la boutique Terre de Running de Toulon, puis on y reste pour l’after : pizza et apéro offerts, et toute la boutique à −20 %.",
    /* Sources : tableur (« Tous niveau », after, pizza, −20 %) et client le
       2026-11-03 (réservée aux adhérents). Places : illimitées le 2026-11-03,
       limitées à 50 par le client le 2026-11-29. */
    badges: ["Réservée aux adhérents", "50 places", "Tous niveaux"],
    program: [
      {
        time: "19:00",
        title: "Social run",
        text: "Départ de la boutique de Toulon, rue Berthelot. Trois groupes d’allure, comme le mercredi : 5'45, 6'20 ou 6'50 au kilomètre. Une heure.",
      },
      {
        title: "After dans la boutique",
        text: "On reste à la boutique après la course : pizza et apéro offerts.",
      },
    ],
    highlight: {
      figure: "−20 %",
      /* Confirmé par le client le 2026-11-03 : toute la soirée après le run. */
      title: "Sur toute la boutique, toute la soirée après le run",
      text: "Chaussures, vêtements, accessoires : le moment parfait pour tes achats de Noël — pour toi, ou pour gâter un coureur.",
    },
    cardNote: "50 places",
    /* Client, 2026-11-29 : la liste des avantages ci-dessous. Les trois
       groupes d'allure (ceux du Social run du mercredi) sont dans le déroulé. */
    perks: [
      { figure: "Offerts", text: "Pizza et apéro à l’arrivée" },
      { figure: "−20 %", text: "Sur toute la boutique Terre de Running, ce soir-là" },
      { figure: "−15 %", text: "Sur les t-shirts Hybride" },
      {
        figure: "×3",
        text: "3 fois plus de chances de gagner la paire de On pour les participants du concours Instagram",
        link: { href: CONCOURS_INSTAGRAM_URL, label: "Voir le concours" },
      },
    ],
    /* Aucun prix ici : il n'apparaît qu'une fois par page (lib/club/sweat-preorder.ts). */
    showcase: {
      title: "Le sweat Hybride, en vrai",
      text: "Exposé sur mannequin dans la boutique : le relief de Toulon au dos, le coton épais, à voir avant de précommander. Édition limitée, aucun réassort.",
      href: "/club/toulon/shop/sweat-edition-limitee",
      linkLabel: "Voir le sweat et les photos",
    },
  },
];

export function findSpecialEvent(slug: string): SpecialEvent | null {
  return SPECIAL_EVENTS.find((special) => special.slug === slug) ?? null;
}
