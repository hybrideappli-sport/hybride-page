import Link from "next/link";

import styles from "./AdhesionNotice.module.css";

/**
 * Le bloc qui précède TOUJOURS le bouton d'inscription Luma (2026-12-23).
 *
 * Luma ne vérifie pas qui est adhérent : la condition doit donc être lue avant
 * le bouton, pas découverte après. L'argument de l'adhésion est l'assurance,
 * et lui seul — d'où la phrase « 1 €, ça t'assure à l'année ».
 *
 * TEXTE IMPOSÉ (client, 2026-12-30) : « L'adhésion au club est obligatoire
 * pour participer. 1 €, ça t'assure à l'année. » — mot pour mot. La phrase
 * d'avant (« Ta première séance se fait sans adhésion, mais sans
 * assurance ») invitait à participer sans couverture : elle ne doit pas
 * revenir.
 *
 * `withLink` : lien vers /adherer. Désactivé sur les fiches spéciales
 * (lib/agenda/special-events.ts), qui n'en portent aucun par principe.
 */
export function AdhesionNotice({ clubSlug, withLink = true }: { clubSlug: string; withLink?: boolean }) {
  return (
    <div className={styles.notice}>
      <p className={styles.title}>L&rsquo;adhésion au club est obligatoire pour participer.</p>
      <p className={styles.text}>
        1 €, ça t&rsquo;assure à l&rsquo;année.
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
