import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { Button } from "@/components/ui/Button";
import { PhotoSlot } from "@/components/ui/PhotoSlot";
import { activityLabel, Tag, type Activity } from "@/components/ui/Tag";
import { ClubFooter } from "@/components/club/ClubFooter";
import { ClubNav } from "@/components/club/ClubNav";
import { ActuCard } from "@/components/club/ActuCard";
import { CtaBand } from "@/components/club/CtaBand";
import { PartnerBand } from "@/components/club/PartnerBand";
import { RitualRow } from "@/components/club/RitualRow";
import { SweatPreorderOnly } from "@/components/club/SweatPreorderOnly";
import { SweatPromo } from "@/components/club/SweatPromo";
import { getAllActus, isLive } from "@/lib/actus/source";
import { PARTNERS } from "@/lib/club/partners";
import { getSweatPreorderPhase } from "@/lib/club/sweat-preorder";
import { CLUB } from "@/lib/config";
import { getAllRituals } from "@/lib/rituals/content";
import { clubMetadata } from "@/lib/seo";
import styles from "./page.module.css";

const ALL_ACTIVITIES = Object.keys(activityLabel) as Activity[];

/** Actus sur l'accueil ; la suite est sur /club/[slug]/actus. */
const HOME_ACTUS_MAX = 3;

export const metadata = clubMetadata({
  title: "Hybride Club Toulon — club de running et multisport",
  description: "Club de sport à Toulon : piste le lundi, run chill le mercredi, trail, vélo, nage en eau libre. Toutes les allures. Première séance découverte, puis 1 € pour l'année.",
  path: "/club/toulon",
});

export default async function ClubPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (slug !== CLUB.slug) notFound();

  const rituals = getAllRituals();
  const sweatPhase = getSweatPreorderPhase();

  // Actus en cours, calculées à la requête : une actu terminée quitte
  // l'accueil d'elle-même (lib/actus/source.ts). C'est ce `connection()` qui
  // fait passer cette page du statique au rendu à la requête — le tableur reste
  // en cache 5 minutes, la page ne le relit pas à chaque visite.
  await connection();
  const now = new Date();
  const actus = (await getAllActus()).filter((a) => isLive(a, now)).slice(0, HOME_ACTUS_MAX);

  return (
    <div className={styles.wrap}>
      <ClubNav clubSlug={CLUB.slug} />

      <div className={styles.hero}>
        <div className={styles.heroText}>
          <p className={styles.eyebrow}>{CLUB.city} · depuis 2026</p>
          <h1 className={styles.heroTitle}>
            <span>On vient pour le sport.</span>
            <span className={styles.heroAccent}>On reste pour l&rsquo;ambiance.</span>
          </h1>
          <div className={styles.heroDisciplines}>
            {ALL_ACTIVITIES.map((code) => (
              <Tag key={code} variant={code}>
                {activityLabel[code]}
              </Tag>
            ))}
          </div>
          <p className={`${styles.lead} ${styles.heroLead}`}>
            Toutes les allures, tous les niveaux — et un after à chaque fois, au bar ou sur la plage.
          </p>
          <div className={styles.heroCta}>
            <Button href={`/club/${CLUB.slug}/planning`}>Voir le planning</Button>
            {/* « Le club » a quitté la nav le 2026-12-09 (remplacé par « Actus ») :
                ce bouton est son accès principal, au moment où un nouveau visiteur
                se demande ce qu'est le club. Contour, en second derrière le
                planning. Passe sous le premier à 375px (flex-wrap), assumé. */}
            <Button href={`/club/${CLUB.slug}/le-club`} variant="line">
              Découvrir le club
            </Button>
          </div>
        </div>
        <PhotoSlot
          ratio="4/5"
          radius="card"
          bordered
          caption="photo — groupe au départ, format portrait 4:5"
          src="/photos/hero-club.jpg"
          alt="Le groupe du club Hybride Toulon au départ d'une sortie"
        />
      </div>

      {/* Précommande du sweat (2026-11-24), juste sous le hero. Disparaît seule
          à la clôture, sur l'horloge du visiteur. */}
      <SweatPreorderOnly initialPhase={sweatPhase}>
        <SweatPromo clubSlug={CLUB.slug} initialPhase={sweatPhase} variant="section" />
      </SweatPreorderOnly>

      {/* Bande des partenaires — voir PartnerBand pour ce qui la garde d'être
          lue comme un argument d'adhésion. Seule mention des partenaires sur
          cette page depuis le 2026-10-14 : la section du bas de page (PartnerStrip)
          a été retirée pour ne pas les montrer deux fois. */}
      {/* Actus (2026-12-09), onglet « Actus » du tableur. Aucune en cours : la
          section n'existe pas — jamais de bloc vide ni de « rien pour l'instant ». */}
      {actus.length > 0 ? (
        <section className={styles.section} aria-labelledby="actus-titre">
          <div className={styles.sectionHead}>
            <p className={styles.eyebrow}>Actus</p>
            <h2 id="actus-titre">Les nouvelles du club</h2>
          </div>
          <div className={styles.actusGrid}>
            {actus.map((actu) => (
              <ActuCard key={actu.slug} actu={actu} href={`/club/${CLUB.slug}/actus/${actu.slug}`} />
            ))}
          </div>
          <p className={styles.actusAll}>
            <Link href={`/club/${CLUB.slug}/actus`}>Toutes les actus →</Link>
          </p>
        </section>
      ) : null}

      <PartnerBand partners={PARTNERS} href={`/club/${CLUB.slug}/partenaires`} />

      <section id="le-club" className={styles.section}>
        <div className={styles.sectionHead}>
          <p className={styles.eyebrow}>Nos rendez-vous</p>
          <h2>Ce qui revient chaque semaine</h2>
        </div>
        <div className={styles.ritualsList}>
          {rituals.map((ritual) => (
            <RitualRow
              key={ritual.frontmatter.slug}
              href={`/club/${CLUB.slug}/rituels/${ritual.frontmatter.slug}`}
              title={ritual.frontmatter.title}
              day={ritual.frontmatter.day}
              activity={ritual.frontmatter.activity}
              photoSrc={ritual.frontmatter.photo ? `/photos/${ritual.frontmatter.photo}` : null}
              photoAlt={ritual.frontmatter.photoAlt}
            />
          ))}
        </div>
      </section>

      <section className={styles.section}>
        <CtaBand
          title={
            <>
              La première fois, tu ne connais personne.
              <br />
              La deuxième, si.
            </>
          }
          lead="La première séance est une découverte : tu viens, tu suis le groupe à ton rythme, et tu restes boire un coup si tu veux. Ensuite, l’adhésion est de 1 € pour l’année."
          ctaLabel="Voir les prochaines sorties"
          ctaHref={`/club/${CLUB.slug}/planning`}
        />
      </section>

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
