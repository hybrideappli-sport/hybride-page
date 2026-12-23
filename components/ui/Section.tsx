import type { ReactNode } from "react";

import { Relief } from "./Relief";
import styles from "./Section.module.css";

export type Surface = "nuit" | "cacao" | "violet" | "degrade";

/**
 * Section pleine largeur sur l'une des surfaces de la charte (globals.css).
 * Les sections d'une page alternent nuit / cacao / aplat violet pour rythmer
 * le défilement ; le dégradé est réservé aux grands moments (hero, adhésion).
 *
 * La surface redéfinit les tokens de couleur : tout ce qui est posé dedans
 * (titres, boutons, pastilles, relief) prend seul les bonnes couleurs.
 */
export function Section({
  surface,
  relief,
  children,
  id,
  labelledBy,
  className,
  tight = false,
}: {
  surface: Surface;
  /** Portion du relief cadrée par cette section. Différente à chaque section. */
  relief?: { position: string; zoom?: number; opacity?: number };
  children: ReactNode;
  id?: string;
  labelledBy?: string;
  className?: string;
  /** Marges verticales réduites (bandeau de chiffres). */
  tight?: boolean;
}) {
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      className={[`surface-${surface}`, styles.section, tight ? styles.tight : null, className].filter(Boolean).join(" ")}
    >
      {relief ? <Relief {...relief} /> : null}
      <div className={styles.inner}>{children}</div>
    </section>
  );
}
