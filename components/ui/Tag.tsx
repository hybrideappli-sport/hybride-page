import type { CSSProperties, ReactNode } from "react";

import styles from "./Tag.module.css";

/**
 * LES ACTIVITÉS DU CLUB et leur code couleur (2026-12-23).
 *
 * LISTE FERMÉE. Chaque table ci-dessous est un `Record<Activity, …>` : ajouter
 * une activité au type `Activity` fait échouer la compilation à chaque endroit
 * qui doit la traiter (nom, couleur, et partout ailleurs où une table indexée
 * par activité existe). C'est voulu : on ne peut pas oublier une couleur.
 *
 * Ajouter une activité = l'ajouter au type, puis suivre les erreurs du
 * compilateur ; lui donner un token `--cat-…` dans app/globals.css (le seul
 * endroit où les couleurs existent, avec leurs contrastes) ; l'ajouter à la
 * liste déroulante du tableur et à ACTIVITY_BY_SHEET_VALUE
 * (lib/agenda/source.ts).
 *
 * LA COULEUR N'EST JAMAIS LE SEUL SIGNAL : le nom est toujours écrit dans la
 * pastille. Et c'est un code de catégorie, pas une couleur de marque : il ne
 * sert ni aux boutons, ni aux titres, ni aux liens, ni aux fonds de section.
 *
 * HISTOIRE — la refonte de charte (2026-12) avait rendu toutes les pastilles
 * identiques, faute de couleurs dans la charte. Le club a fourni un code par
 * activité le 2026-12-23 : il est rétabli, volontairement. Neuf activités,
 * pas une de plus : « Nage en eau libre » et « Soirée Hybride » en ont été
 * retirées le même jour.
 *
 * ACTIVITÉ INCONNUE : une sortie du tableur dont l'activité n'est pas l'une
 * des neuf a `activity: null` (lib/agenda/source.ts). Elle s'affiche avec une
 * pastille NEUTRE (`tagVariant`), son nom tel qu'écrit dans le tableur, et sans
 * couleur (`activityStyle(null)`).
 */
export type Activity =
  | "social-run"
  | "piste"
  | "trail"
  | "velo"
  | "bivouac"
  | "pilates"
  | "danse-fit"
  | "pink-rox"
  | "communaute";

export type TagVariant = Activity | "format";

export const activityLabel: Record<Activity, string> = {
  "social-run": "Social run",
  piste: "Piste",
  trail: "Trail",
  velo: "Vélo",
  bivouac: "Rando et bivouac",
  pilates: "Pilates",
  "danse-fit": "Danse Fit",
  "pink-rox": "Pink Rox",
  communaute: "Communauté",
};

/** Activité → token de couleur (app/globals.css). */
export const activityColor: Record<Activity, string> = {
  "social-run": "var(--cat-social-run)",
  piste: "var(--cat-piste)",
  trail: "var(--cat-trail)",
  velo: "var(--cat-velo)",
  bivouac: "var(--cat-bivouac)",
  pilates: "var(--cat-pilates)",
  "danse-fit": "var(--cat-danse-fit)",
  "pink-rox": "var(--cat-pink-rox)",
  communaute: "var(--cat-communaute)",
};

/**
 * Pose `--cat` (la couleur de l'activité) sur un élément : c'est la seule
 * variable que les styles lisent. Pastille, case du planning, filtre, carte de
 * fiche — tous passent par ici.
 */
export function activityStyle(activity: Activity | null): CSSProperties | undefined {
  // Activité inconnue : pas de `--cat`, les styles retombent sur un neutre.
  return activity ? ({ "--cat": activityColor[activity] } as CSSProperties) : undefined;
}

/** La variante de pastille d'une activité — neutre (`format`) si elle est inconnue. */
export function tagVariant(activity: Activity | null): TagVariant {
  return activity ?? "format";
}

/**
 * Les activités dans l'ORDRE ALPHABÉTIQUE de leur nom — jamais un ordre
 * d'importance. Pour toute liste d'activités (filtres du planning, pastilles
 * de l'accueil, page « Le club »).
 */
export const ACTIVITIES_SORTED: Activity[] = (Object.keys(activityLabel) as Activity[]).sort((a, b) =>
  activityLabel[a].localeCompare(activityLabel[b], "fr"),
);

/**
 * LES DISCIPLINES : les activités qui sont des SPORTS — toutes, sauf
 * Communauté, qui regroupe des événements (volley, tournois, Roq Festival…),
 * pas une discipline. Source unique des « pôles du club » de l'accueil et du
 * nombre de sports affiché : ajouter ou retirer une activité met les deux à
 * jour, rien n'est saisi à la main (2026-12-23).
 */
export const DISCIPLINES: Activity[] = ACTIVITIES_SORTED.filter((a) => a !== "communaute");

/**
 * Pastille. Même taille, même traitement pour toutes les activités : seule la
 * couleur change. `format` : étiquette descriptive neutre, sans couleur.
 */
export function Tag({ variant, children }: { variant: TagVariant; children: ReactNode }) {
  if (variant === "format") return <span className={`${styles.tag} ${styles.format}`}>{children}</span>;
  return (
    <span className={`${styles.tag} ${styles.activity}`} style={activityStyle(variant)}>
      {children}
    </span>
  );
}
