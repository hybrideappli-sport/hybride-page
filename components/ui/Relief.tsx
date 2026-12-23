import type { CSSProperties } from "react";

import styles from "./Relief.module.css";

/**
 * Le relief de Toulon en filigrane (refonte 2026-12).
 *
 * `public/relief/toulon.png` est un MASQUE (PNG niveaux de gris + alpha, mode
 * LA, 2048 px) : seul son canal alpha compte. Ses traits sont amincis à 1 ou
 * 2 px (agrandissement ×2 puis érosion du canal alpha) : le relief doit se
 * lire comme un filigrane fin, pas comme un motif. Garder le zoom bas :
 * agrandir, c'est épaissir. La couleur vient de `--hy-relief`, posé
 * par la surface (violet sur nuit, doré sur cacao, nuit sur violet et sur le
 * dégradé). Un seul fichier, recoloré partout.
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
