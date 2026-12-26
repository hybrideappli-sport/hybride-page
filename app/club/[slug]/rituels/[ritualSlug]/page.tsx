import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { activityLabel, Tag } from "@/components/ui/Tag";
import { AdhesionNotice } from "@/components/club/AdhesionNotice";
import { RitualBody } from "@/components/club/RitualBody";
import { ClubFooter } from "@/components/club/ClubFooter";
import { ClubNav } from "@/components/club/ClubNav";
import { RegistrationCta } from "@/components/ui/RegistrationCta";
import { CLUB } from "@/lib/config";
import { formatEventDateLong, formatEventTime } from "@/lib/format";
import { getRitualBySlug } from "@/lib/rituals/content";
import { getNextOccurrence } from "@/lib/rituals/next-occurrence";
import { clubMetadata } from "@/lib/seo";
import styles from "./page.module.css";


/**
 * Titre et description déduits du frontmatter : jour, horaire, niveau et point de
 * rendez-vous. Rien à ressaisir, et la description reste juste toute seule quand
 * le Markdown est modifié depuis GitHub. C'est aussi ce qui fait apparaître
 * « Toulon » sans l'écrire à la main : le point de rendez-vous le porte déjà.
 */
export async function generateMetadata({ params }: { params: Promise<{ slug: string; ritualSlug: string }> }) {
  const { slug, ritualSlug } = await params;
  if (slug !== CLUB.slug) return {};

  const ritual = getRitualBySlug(ritualSlug);
  if (!ritual) return {};

  const { title, day, time, level, meetingPoint, metaDescription, photo, photoAlt } = ritual.frontmatter;
  const phrases = [`${day}, ${time}.`, level ? `${level}.` : null, meetingPoint ? `Rendez-vous : ${meetingPoint}.` : null];

  return clubMetadata({
    title: `${title} — ${CLUB.name}`,
    description: metaDescription ?? phrases.filter(Boolean).join(" "),
    path: `/club/${CLUB.slug}/rituels/${ritualSlug}`,
    // La photo de la fiche en aperçu de lien (WhatsApp, réseaux) : elle n'est
    // plus affichée en haut de la page, mais c'est elle qu'on veut voir sur la
    // carte d'un lien partagé. Sans photo, l'aperçu général du club.
    image: photo ? { url: `/photos/${photo}`, alt: photoAlt } : undefined,
  });
}

export default async function RitualPage({ params }: { params: Promise<{ slug: string; ritualSlug: string }> }) {
  const { slug, ritualSlug } = await params;
  if (slug !== CLUB.slug) notFound();

  const ritual = getRitualBySlug(ritualSlug);
  if (!ritual) notFound();

  const { frontmatter } = ritual;

  /*
   * La prochaine date de cette sortie, lue dans le tableur (2026-12-23) : c'est
   * elle qui porte l'URL Luma et l'ouverture des inscriptions. Rendez-vous :
   * les sorties dont cette fiche est la fiche (même activité, même jour).
   * Fiche « type » : la prochaine sortie de l'activité, quelle qu'elle soit.
   * Calculé à la requête (`connection()`) : la « prochaine » date dépend de
   * l'heure. Le tableur, lui, reste en cache 5 minutes.
   */
  await connection();
  const next = await getNextOccurrence(ritual);

  const registration = (
    <div id="inscription-sortie" className={styles.registration}>
      <p className={styles.nextLabel}>Prochaine sortie</p>
      {next ? (
        <>
          <p className={styles.nextDate}>
            <Link href={`/club/${CLUB.slug}/sorties/${next.slug}`}>
              {formatEventDateLong(next.startsAtIso)} · {formatEventTime(next.startsAtIso)}
            </Link>
          </p>
          <AdhesionNotice clubSlug={CLUB.slug} />
          <RegistrationCta opensAtIso={next.opensAtIso} lumaUrl={next.lumaUrl} startsAtIso={next.startsAtIso} />
        </>
      ) : (
        <>
          <p className={styles.nextNone}>
            Pas encore de date publiée. Les prochaines sorties apparaissent dans{" "}
            <Link href={`/club/${CLUB.slug}/planning`}>le planning</Link>.
          </p>
          <AdhesionNotice clubSlug={CLUB.slug} />
        </>
      )}
    </div>
  );

  return (
    <div className={styles.wrap}>
      <ClubNav clubSlug={CLUB.slug} />

      {/* Retour vers la liste des sorties (2026-12-23), et non plus vers
          l'accueil : c'est d'elle qu'on vient désormais. */}
      <Link href={`/club/${CLUB.slug}/rituels`} className={styles.back}>
        ← Toutes les sorties
      </Link>

      <RitualBody
        ritual={ritual}
        clubSlug={CLUB.slug}
        registration={registration}
        showSchedule
        showPhoto={false}
        heading={
          <>
            {/* Fiche sans activité (les soirées) : pas de pastille. */}
            {frontmatter.activity ? <Tag variant={frontmatter.activity}>{activityLabel[frontmatter.activity]}</Tag> : null}
            <h1 className={styles.title}>{frontmatter.title}</h1>
          </>
        }
      />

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
