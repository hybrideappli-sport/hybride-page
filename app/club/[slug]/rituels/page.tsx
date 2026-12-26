import Link from "next/link";
import { notFound } from "next/navigation";

import { BackToClub } from "@/components/club/BackToClub";
import { ClubFooter } from "@/components/club/ClubFooter";
import { ClubNav } from "@/components/club/ClubNav";
import { PhotoSlot } from "@/components/ui/PhotoSlot";
import { activityLabel, Tag } from "@/components/ui/Tag";
import { CLUB } from "@/lib/config";
import { getListedRituals } from "@/lib/rituals/content";
import { clubMetadata } from "@/lib/seo";
import styles from "./page.module.css";

export const metadata = clubMetadata({
  title: "Les sorties du club — Hybride Club Toulon",
  description: "Les sorties récurrentes du social club Hybride à Toulon : le social run du mercredi, la piste du lundi, le trail, le vélo, le pilates, Danse Fit et Pink Rox. Horaires, lieux, inscriptions.",
  path: "/club/toulon/rituels",
});

/**
 * Index des sorties récurrentes (2026-12-23) — l'entrée « Les sorties » de la
 * navigation. Une carte par fiche de content/rituels/, dans l'ordre du champ
 * `order`.
 *
 * L'ADRESSE RESTE /rituels : les pages /rituels/… sont déjà partagées sur
 * WhatsApp, et on ne renomme ni ne redirige rien (règle du projet).
 *
 * Statique : les fiches sont des fichiers du dépôt, rien ici ne dépend du
 * tableur ni de l'heure. Les dates, elles, sont sur le planning et sur chaque
 * fiche.
 */
export default async function RitualsIndexPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (slug !== CLUB.slug) notFound();

  // `listed: non` exclues (soirées) : leur page répond toujours, hors liste.
  const rituals = getListedRituals();

  return (
    <div className={styles.wrap}>
      <ClubNav clubSlug={CLUB.slug} />

      <BackToClub clubSlug={CLUB.slug} />

      <div className={styles.hero}>
        <p className={styles.eyebrow}>Les sorties</p>
        <h1 className={styles.title}>Ce qui revient, chaque semaine ou presque</h1>
        <p className={styles.lead}>
          Les rendez-vous fixes du social club et les sorties qui reviennent. Les dates exactes sont dans{" "}
          <Link href={`/club/${CLUB.slug}/planning`}>le planning</Link>.
        </p>
      </div>

      <ul className={styles.list}>
        {rituals.map(({ frontmatter: f }) => {
          const href = `/club/${CLUB.slug}/rituels/${f.slug}`;
          const when = f.kind === "type" ? "Dates au planning" : `${f.day} · ${f.time}`;
          return (
            <li key={f.slug} className={styles.item}>
              <Link href={href} className={styles.card}>
                <span className={styles.media}>
                  {f.photo ? (
                    <PhotoSlot ratio="16/10" radius="none" src={`/photos/${f.photo}`} alt={f.photoAlt} />
                  ) : (
                    // Sans photo : la même carte typographique que sur la fiche, jamais un
                    // cadre « photo à venir ».
                    <span className={styles.typo} aria-hidden="true">
                      {/* Le nom de l'activité, pas le titre : il est déjà juste en dessous. */}
                      {f.activity ? activityLabel[f.activity] : f.title}
                    </span>
                  )}
                </span>
                <span className={styles.body}>
                  {f.activity ? <Tag variant={f.activity}>{activityLabel[f.activity]}</Tag> : null}
                  <span className={styles.cardTitle}>{f.title}</span>
                  {/* Dès la carte, en toutes lettres : on ne doit pas le découvrir en cliquant. */}
                  {f.audience ? <span className={styles.audience}>{f.audience}</span> : null}
                  <span className={styles.when}>{when}</span>
                  {f.price ? <span className={styles.price}>{f.price}</span> : null}
                  {f.capacity ? <span className={styles.meta}>{f.capacity}</span> : null}
                  <span className={styles.more} aria-hidden="true">
                    Voir la fiche →
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>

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
