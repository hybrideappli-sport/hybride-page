import type { CSSProperties } from "react";

import styles from "./Relief.module.css";

/**
 * Le relief de Toulon en filigrane (refonte 2026-12).
 *
 * `public/relief/toulon.png` est un MASQUE (PNG niveaux de gris + alpha, mode
 * LA, 2000 px) : seul son canal alpha compte. Il est généré par
 * scripts/generer-relief.cjs (lignes centrales des courbes, trait régulier de
 * 1 à 2 px, bords prolongés) : le relief doit se lire comme un filigrane fin.
 * La couleur vient de `--hy-relief`, posé par la surface. Garder le zoom bas :
 * agrandir, c'est épaissir.
 *
 * Chaque emploi cadre une PORTION différente de la même carte — `position`
 * (mask-position) et `zoom` (taille du calque par rapport à son conteneur) —
 * pour ne jamais faire papier peint. L'opacité est plafonnée à 25 % par la
 * charte, quoi qu'on passe.
 *
 * Décoratif : `aria-hidden`, aucun événement de pointeur. Le conteneur doit
 * être en `position: relative` et `overflow: hidden` (voir Section).
 */
export function Relief({
  position,
  zoom = 1.1,
  opacity = 0.08,
}: {
  /** mask-position, ex. « 20% 70% ». */
  position: string;
  /** 1 = le calque fait la taille du conteneur ; au-delà, on cadre plus serré. */
  zoom?: number;
  /** Plafonnée à 0,25. */
  opacity?: number;
}) {
  const style = {
    "--relief-position": position,
    "--relief-zoom": zoom,
    "--relief-opacity": opacity,
  } as CSSProperties;
  return <div className={styles.relief} style={style} aria-hidden="true" />;
}
