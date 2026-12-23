import Link from "next/link";

import styles from "./AdhesionNotice.module.css";

/**
 * Le bloc qui précède TOUJOURS le bouton d'inscription Luma (2026-12-23).
 *
 * Luma ne vérifie pas qui est adhérent : la condition doit donc être lue avant
 * le bouton, pas découverte après. L'argument de l'adhésion est l'assurance,
 * et lui seul — d'où la phrase « 1 €, ça t'assure à l'année ».
 *
 * LA PREMIÈRE SÉANCE (décision du 2026-12-23, après réponse de l'assureur) :
 * elle se fait sans adhésion, MAIS sans la couverture de l'assurance du club.
 * Le bloc le dit avant le bouton : venir sans adhérer est possible, pas sans
 * le savoir.
 *
 * `withLink` : lien vers /adherer. Désactivé sur les fiches spéciales
 * (lib/agenda/special-events.ts), qui n'en portent aucun par principe.
 */
export function AdhesionNotice({ clubSlug, withLink = true }: { clubSlug: string; withLink?: boolean }) {
  return (
    <div className={styles.notice}>
      <p className={styles.title}>Ta première séance se fait sans adhésion, mais sans assurance.</p>
      <p className={styles.text}>
        Tant que tu n&rsquo;es pas adhérent, l&rsquo;assurance du club ne te couvre pas. Ensuite, l&rsquo;adhésion est obligatoire : 1 €,
        ça t&rsquo;assure à l&rsquo;année.
        {withLink ? (
          <>
            {" "}
            <Link href={`/club/${clubSlug}/adherer`} className={styles.link}>
              Adhérer · 1 €
            </Link>
          </>
        ) : null}
      </p>
    </div>
  );
}
