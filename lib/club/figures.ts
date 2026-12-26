/**
 * Chiffres du club donnés par le bureau — SOURCE UNIQUE. Le bandeau de
 * l'accueil (/club/[slug]) et la page « Le club » (content/pages/le-club.md,
 * via `{adhérents}`) lisent tous deux cette valeur : la changer ici met les
 * deux à jour.
 *
 * Saisi, jamais calculé au rendu : une valeur dérivée de l'horloge ou d'une
 * source distante divergerait entre le HTML mis en cache et l'hydratation.
 */
export const MEMBER_COUNT = 113;
