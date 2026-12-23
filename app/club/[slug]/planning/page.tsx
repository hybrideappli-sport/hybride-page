import Link from "next/link";
import { notFound } from "next/navigation";

import { BackToClub } from "@/components/club/BackToClub";
import { CalendarReminderLink } from "@/components/club/CalendarReminderLink";
import { ClubFooter } from "@/components/club/ClubFooter";
import { ClubNav } from "@/components/club/ClubNav";
import { FeaturedEventCard } from "@/components/club/FeaturedEventCard";
import { PlanningCalendar } from "@/components/club/PlanningCalendar";
import { PlanningCountdown } from "@/components/club/PlanningCountdown";
import { SweatPreorderOnly } from "@/components/club/SweatPreorderOnly";
import { SweatPromo } from "@/components/club/SweatPromo";
import { getSweatPreorderPhase } from "@/lib/club/sweat-preorder";
import { deadlineHasPassed, eventsInMonth, getCurrentMonthKey, getDefaultMonthKey, getMonthLabel, getNextEventOfActivity, shiftMonthKey } from "@/lib/agenda/planning";
import { findSpecialEvent } from "@/lib/agenda/special-events";
import { getAgendaEvents } from "@/lib/agenda/source";
import { PARTNERS } from "@/lib/club/partners";
import { findRitualForEvent, getAllRituals } from "@/lib/rituals/content";
import { CLUB, PLANNING_COUNTDOWN_TEXT, PLANNING_COUNTDOWN_TO, PLANNING_NOTICE } from "@/lib/config";
import { clubMetadata } from "@/lib/seo";
import styles from "./page.module.css";

const MONTH_KEY_PATTERN = /^\d{4}-\d{2}$/;

export const metadata = clubMetadata({
  title: "Planning des sorties — Hybride Club Toulon",
  description: "Toutes les sorties du club à Toulon : piste, run chill, trail, vélo, nage en eau libre, soirées. Le jour, l'heure et le lieu de chaque rendez-vous.",
  path: "/club/toulon/planning",
});

/** Propositions temporaires de cacao — voir plus bas. */
const CACAO_VARIANTS = ["inscriptions", "weekend", "entete", "grille"];

export default async function PlanningPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ month?: string; cacao?: string }>;
}) {
  const { slug } = await params;
  if (slug !== CLUB.slug) notFound();

  const { month, cacao } = await searchParams;

  /*
   * PROPOSITIONS TEMPORAIRES (2026-12-23) — où mettre du cacao dans le
   * planning, sans toucher aux cartes de sport (elles auront chacune leur
   * couleur). À comparer avec `?cacao=inscriptions|weekend|entete|grille`, puis
   * à retirer une fois le choix fait : garder la variante retenue en dur dans
   * les CSS, supprimer ce paramètre et l'attribut `data-cacao`.
   */
  const cacaoVariant = cacao && CACAO_VARIANTS.includes(cacao) ? cacao : undefined;
  const cacaoQuery = cacaoVariant ? `&cacao=${cacaoVariant}` : "";

  // Message figé (filet de secours) : prioritaire sur le compte à rebours, et
  // seul cas où l'on ne lit même pas le tableur.
  const notice = PLANNING_NOTICE.trim();
  const countdownTo = notice ? "" : PLANNING_COUNTDOWN_TO.trim();

  // Décompte en cours : le tableur est lu QUAND MÊME et la grille construite
  // quand même. C'est ce qui permet au client de basculer à l'échéance sans
  // rechargement ni redéploiement — voir PlanningCountdown.tsx.
  const allEvents = notice ? [] : await getAgendaEvents();

  // Sans `?month=`, le mois de la prochaine sortie à venir (getDefaultMonthKey).
  const monthKey = month && MONTH_KEY_PATTERN.test(month) ? month : notice ? getCurrentMonthKey() : getDefaultMonthKey(allEvents);
  const events = eventsInMonth(allEvents, monthKey);

  const showRituals = Boolean(notice) || Boolean(countdownTo);
  const rituals = showRituals ? getAllRituals() : [];

  // Carte du haut. Une sortie à fiche spéciale marquée `featured`
  // (lib/agenda/special-events.ts), la plus proche, si elle est à venir ;
  // sinon la prochaine soirée dans les 45 jours, quel que soit le mois
  // affiché — la carte annonce ce qui vient, pas ce qu'on regarde.
  const now = new Date().getTime();
  const configured = allEvents.find(
    (e) => findSpecialEvent(e.slug)?.featured && new Date(e.startsAtIso).getTime() >= now,
  );
  const featuredSpecial = configured ? findSpecialEvent(configured.slug) : null;
  const nextSoiree = configured ? null : getNextEventOfActivity(allEvents, "soirees", 45);
  const featured = configured ?? nextSoiree;
  const featuredRitual = featured ? findRitualForEvent(featured) : null;
  const featuredPartner = featuredSpecial?.partnerSlug
    ? (PARTNERS.find((p) => p.slug === featuredSpecial.partnerSlug) ?? null)
    : null;

  // Bouton Luma sur la carte : seulement si le tableur porte le lien ET que
  // l'inscription est ouverte (pas d'ouverture différée encore à venir). Même
  // règle que RegistrationCta sur la fiche, à l'heure de la requête.
  const featuredRegisterUrl =
    featured?.lumaUrl && (!featured.opensAtIso || deadlineHasPassed(featured.opensAtIso)) ? featured.lumaUrl : null;

  const sweatPhase = getSweatPreorderPhase();

  const prevMonthKey = shiftMonthKey(monthKey, -1);
  const nextMonthKey = shiftMonthKey(monthKey, 1);

  // Verdict de l'horloge serveur : valeur de DÉPART uniquement (évite un
  // clignotement du décompte une fois l'échéance passée). Le client la
  // recalcule au montage et corrige si la page sortait d'un cache.
  const initiallyOpen = deadlineHasPassed(countdownTo);

  // Titre seul pendant l'attente : les flèches de mois disparaissent avec la
  // grille — naviguer entre des mois qui afficheraient tous la même chose
  // serait une affordance morte.
  const plainHeading = (
    <div className={styles.hero}>
      <p className={styles.eyebrow}>Planning</p>
      <h1 className={styles.title}>{getMonthLabel(monthKey)}</h1>
    </div>
  );

  const calendar = (
    <>
      {featured ? (
        <FeaturedEventCard
          event={featured}
          href={`/club/${CLUB.slug}/sorties/${featured.slug}`}
          photoSrc={featuredRitual?.frontmatter.photo ? `/photos/${featuredRitual.frontmatter.photo}` : null}
          eyebrow={featuredSpecial ? featuredSpecial.eyebrow : "Prochaine soirée Hybride"}
          ctaLabel={configured ? "Voir la sortie" : "Voir la soirée"}
          partner={featuredPartner}
          title={featuredSpecial?.title}
          note={featuredSpecial?.cardNote}
          registerUrl={featuredRegisterUrl}
        />
      ) : null}
      <div className={styles.hero}>
        <p className={styles.eyebrow}>Planning</p>
        <div className={styles.monthNav}>
          <Link href={`/club/${CLUB.slug}/planning?month=${prevMonthKey}${cacaoQuery}`} aria-label="Mois précédent" className={styles.monthArrow}>
            ←
          </Link>
          <h1 className={styles.title}>{getMonthLabel(monthKey)}</h1>
          <Link href={`/club/${CLUB.slug}/planning?month=${nextMonthKey}${cacaoQuery}`} aria-label="Mois suivant" className={styles.monthArrow}>
            →
          </Link>
        </div>
      </div>
      <PlanningCalendar events={events} monthKey={monthKey} clubSlug={CLUB.slug} />
      {/* Précommande du sweat (2026-11-24) : APRÈS la grille, pour que le
          planning reste en haut de l'écran — le bandeau du layout annonce déjà
          la précommande en tête de page. */}
      <SweatPreorderOnly initialPhase={sweatPhase}>
        <div className={styles.sweatPromo}>
          <SweatPromo clubSlug={CLUB.slug} initialPhase={sweatPhase} variant="card" />
        </div>
      </SweatPreorderOnly>
      {/* SOUS la grille depuis le 2026-09-09, et plus dans l'en-tête. L'arbitrage
          s'est inversé : cette phrase est bien la question qui revient le plus en
          message privé, mais la faire lire en arrivant coûtait 178px avant la
          grille — à 375px il ne restait que 1,7 semaine visible contre 3,8 une
          fois le bloc descendu. Le planning doit d'abord montrer le planning ;
          celui qui cherche l'heure d'ouverture scrolle, celui qui vient voir la
          semaine ne scrolle plus.
          Reste dans `calendar` et pas dans `plainHeading` : pendant un décompte
          ou un message d'attente il n'y a pas de grille, et la phrase parlerait
          d'inscriptions invisibles. */}
      <section className={styles.inscriptionsBlock}>
        <p className={styles.inscriptions}>
          Inscriptions le <strong className={styles.inscriptionsKey}>dimanche à 18h</strong> pour la semaine suivante. Soirées et
          événements partenaires : ouverture à l’annonce.
        </p>
        {/* Prolonge la phrase du dessus au lieu de la répéter : elle dit quand
            ça ouvre, le bouton propose de ne pas avoir à y penser. Les
            précautions du lien (balise native, pas de `download`) vivent dans
            CalendarReminderLink, partagé avec le rappel de la boutique. */}
        <CalendarReminderLink href={`/club/${CLUB.slug}/planning/rappel-inscriptions.ics`}>
          Me rappeler chaque dimanche à 17h55
        </CalendarReminderLink>
        <p className={styles.reminderHint}>
          Ajoute un rappel qui revient toutes les semaines dans l’agenda de votre téléphone, cinq minutes avant l’ouverture.
        </p>
      </section>
    </>
  );

  const ritualsBlock = (
    <>
      <p className={styles.noticeLead}>En attendant, les rendez-vous fixes ne bougent pas :</p>
      <ul className={styles.noticeRituals}>
        {rituals.map((r) => (
          <li key={r.frontmatter.slug}>
            <Link href={`/club/${CLUB.slug}/rituels/${r.frontmatter.slug}`}>{r.frontmatter.title}</Link>{" "}
            <span className={styles.noticeDay}>{r.frontmatter.day}</span>
          </li>
        ))}
      </ul>
    </>
  );

  return (
    <div className={styles.wrap} data-cacao={cacaoVariant}>
      <ClubNav clubSlug={CLUB.slug} />

      <BackToClub clubSlug={CLUB.slug} />

      {notice ? (
        <>
          {plainHeading}
          <section className={styles.notice}>
            <p className={styles.noticeText}>{notice}</p>
            {ritualsBlock}
          </section>
        </>
      ) : countdownTo ? (
        <PlanningCountdown
          targetIso={countdownTo}
          text={PLANNING_COUNTDOWN_TEXT}
          initiallyOpen={initiallyOpen}
          heading={plainHeading}
          waiting={ritualsBlock}
          calendar={calendar}
        />
      ) : (
        calendar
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
