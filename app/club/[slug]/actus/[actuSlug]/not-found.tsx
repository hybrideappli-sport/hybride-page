import Link from "next/link";

import { ClubFooter } from "@/components/club/ClubFooter";
import { ClubNav } from "@/components/club/ClubNav";
import { CLUB } from "@/lib/config";
import styles from "./not-found.module.css";

/**
 * Actu introuvable — ligne retirée du tableur, dépubliée, pas encore à sa date,
 * ou titre modifié (l'adresse suit le titre). Vrai 404, mais jamais une
 * impasse : même parti pris que la sortie introuvable.
 */
export default function ActuNotFound() {
  return (
    <div className={styles.wrap}>
      <ClubNav clubSlug={CLUB.slug} />

      <div className={styles.body}>
        <p className={styles.eyebrow}>Actu introuvable</p>
        <h1 className={styles.title}>Cette actu n&rsquo;est plus en ligne.</h1>
        <p className={styles.lead}>Elle a peut-être été retirée ou renommée depuis que ce lien a été partagé.</p>

        <Link href={`/club/${CLUB.slug}/actus`} className={styles.primary}>
          Voir les actus du club →
        </Link>
      </div>

      <ClubFooter
        clubSlug={CLUB.slug}
        clubName={CLUB.name}
        legalCity={CLUB.legalCity}
        contactEmail={CLUB.contactEmail}
        stravaUrl={CLUB.stravaUrl}
        instagramUrl={CLUB.instagramUrl}
      />
    </div>
  );
}
