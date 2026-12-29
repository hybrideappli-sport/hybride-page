import { notFound } from "next/navigation";
import { connection } from "next/server";

import { ActuCard } from "@/components/club/ActuCard";
import { BackToClub } from "@/components/club/BackToClub";
import { ClubFooter } from "@/components/club/ClubFooter";
import { ClubNav } from "@/components/club/ClubNav";
import { Button } from "@/components/ui/Button";
import { getAllActus, isLive } from "@/lib/actus/source";
import { CLUB } from "@/lib/config";
import { clubMetadata } from "@/lib/seo";
import styles from "./page.module.css";

/* Plus aucun lien vers les actus depuis le 2026-12-29 (client : « ça ne sert à
   rien ») : nav, accueil et plan du site les ont perdues. La page répond encore
   pour les liens déjà partagés, mais sort de Google. */
export const metadata = {
  ...clubMetadata({
    title: "Actus — Hybride Club Toulon",
    description: "Les nouvelles du social club Hybride à Toulon : concours, annonces, événements à venir.",
    path: "/club/toulon/actus",
  }),
  robots: { index: false, follow: true },
};

/**
 * Toutes les actus en cours (2026-12-09), alimentées par l'onglet « Actus » du
 * tableur — voir lib/actus/source.ts. Entrée de la nav depuis le 2026-12-09
 * (à la place de « Le club »), et bloc de /club/[slug].
 *
 * Rendue à la requête (`connection()`) : une actu programmée apparaît et une
 * actu terminée disparaît à l'heure dite, sans attendre un déploiement. Le
 * tableur, lui, reste mis en cache 5 minutes (REVALIDATE_SECONDS).
 */
export default async function ActusPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (slug !== CLUB.slug) notFound();

  await connection();
  const now = new Date();
  const actus = (await getAllActus()).filter((a) => isLive(a, now));

  return (
    <div className={styles.wrap}>
      <ClubNav clubSlug={CLUB.slug} />

      <BackToClub clubSlug={CLUB.slug} />

      <div className={styles.hero}>
        <p className={styles.eyebrow}>Actus</p>
        <h1 className={styles.title}>Les nouvelles du club</h1>
      </div>

      {actus.length > 0 ? (
        <div className={styles.grid}>
          {actus.map((actu) => (
            <ActuCard key={actu.slug} actu={actu} href={`/club/${CLUB.slug}/actus/${actu.slug}`} />
          ))}
        </div>
      ) : (
        // Pas une impasse : sans actu, on renvoie vers ce qui vit toujours.
        <div className={styles.empty}>
          <p className={styles.lead}>Pas d’actu en ce moment. Les prochaines sorties, elles, sont au planning.</p>
          <Button href={`/club/${CLUB.slug}/planning`}>Voir le planning</Button>
        </div>
      )}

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
