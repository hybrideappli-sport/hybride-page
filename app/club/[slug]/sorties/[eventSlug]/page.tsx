import Link from "next/link";
import { notFound } from "next/navigation";

import { AdhesionNotice } from "@/components/club/AdhesionNotice";
import { ClubFooter } from "@/components/club/ClubFooter";
import { ClubNav } from "@/components/club/ClubNav";
import { RitualBody } from "@/components/club/RitualBody";
import { SpecialEventBody } from "@/components/club/SpecialEventBody";
import { StickyRegisterCta } from "@/components/club/StickyRegisterCta";
import { RegistrationCta } from "@/components/ui/RegistrationCta";
import { Tag, tagVariant } from "@/components/ui/Tag";
import { getAgendaEvents, LOCATION_PENDING } from "@/lib/agenda/source";
import { getMonthKey } from "@/lib/agenda/planning";
import { findSpecialEvent } from "@/lib/agenda/special-events";
import { PARTNERS } from "@/lib/club/partners";
import { CLUB } from "@/lib/config";
import { formatEventDateLong, formatEventTime } from "@/lib/format";
import { findRitualForEvent, findTypeRitual } from "@/lib/rituals/content";
import { clubMetadata } from "@/lib/seo";
import styles from "./page.module.css";

/** Cible observée par la barre fixe : elle s'efface dès que le vrai bouton entre dans le champ. */
const REAL_CTA_ID = "inscription-sortie";

/**
 * Page d'une sortie — remplace la fenêtre modale du planning (2026-09-04).
 *
 * DEUX FORMES, selon qu'un rituel se trouve derrière la sortie (2026-09-11) :
 *
 * - Sortie rattachée à un rituel (piste du lundi, social run du mercredi, soirées).
 *   L'en-tête ne porte que ce qui appartient à l'occurrence — sa date et son
 *   heure — et tout le reste de la page EST le rituel : texte complet, photos,
 *   niveau, point de rendez-vous. Pas un lien vers le rituel, son contenu.
 *   Quelqu'un qui ouvre « Social run Mourillon du 16 septembre » comprend tout
 *   sans naviguer ailleurs. Le texte n'est pas dupliqué pour autant : les deux
 *   pages rendent le même composant RitualBody, sur le même fichier Markdown.
 *
 * - Sortie sans rituel (trail, bivouac, nage, vélo, danse fit, volley). Inchangée :
 *   ses informations pratiques venues du tableur, et la colonne `Détails` quand
 *   elle est remplie.
 *
 * Sortie introuvable = vrai 404 (not-found.tsx), jamais une page en 200 qui
 * ferait croire à un contenu existant.
 */
export async function generateMetadata({ params }: { params: Promise<{ slug: string; eventSlug: string }> }) {
  const { slug, eventSlug } = await params;
  if (slug !== CLUB.slug) return {};

  const event = (await getAgendaEvents()).find((e) => e.slug === eventSlug);
  if (!event) return {};

  const special = findSpecialEvent(event.slug);
  const title = special?.title ?? event.title ?? event.activityLabelText;
  const parts = [
    `${formatEventDateLong(event.startsAtIso)}, ${formatEventTime(event.startsAtIso)}.`,
    event.location ? `${event.activityLabelText} à ${event.location}.` : `${event.activityLabelText}.`,
    event.level ? `${event.level}.` : null,
  ];

  return clubMetadata({
    title: `${title} — ${CLUB.name}`,
    description: special?.lead ?? event.details ?? parts.filter(Boolean).join(" "),
    path: `/club/${CLUB.slug}/sorties/${eventSlug}`,
  });
}

export default async function EventPage({ params }: { params: Promise<{ slug: string; eventSlug: string }> }) {
  const { slug, eventSlug } = await params;
  if (slug !== CLUB.slug) notFound();

  const event = (await getAgendaEvents()).find((e) => e.slug === eventSlug);
  if (!event) notFound();

  const title = event.title ?? event.activityLabelText;
  const special = findSpecialEvent(event.slug);
  const ritual = special ? null : findRitualForEvent(event);
  const partner = special?.partnerSlug ? (PARTNERS.find((p) => p.slug === special.partnerSlug) ?? null) : null;
  // Fiche Maps du lieu : l'adresse du partenaire dont la ville figure dans le
  // lieu (« …, 83130 La garde » → magasin de La Garde). Rien sinon. Le lieu de
  // la fiche spéciale passe avant celui du tableur : c'est lui qui s'affiche,
  // la carte doit montrer le même magasin.
  const place = (special?.place ?? event.location)?.toLowerCase() ?? "";
  const mapsUrl = partner?.locations.find((l) => place.includes(l.label.toLowerCase()))?.url ?? null;
  const monthKey = getMonthKey(event.startsAtIso);

  /* Rendu `null` quand la colonne « Détails » du tableur est vide : source.ts ramène
     déjà une cellule vide (ou remplie d'espaces) à `null`, et rien n'est émis ici —
     ni libellé, ni bloc, ni texte de remplacement. */
  const details = event.details ? <p className={styles.details}>{event.details}</p> : null;

  const heading = (
    <>
      <Tag variant={tagVariant(event.activity)}>{event.activityLabelText}</Tag>
      <h1 className={styles.title}>{title}</h1>
      <p className={styles.when}>
        {formatEventDateLong(event.startsAtIso)} · {formatEventTime(event.startsAtIso)}
      </p>
      {details}
    </>
  );

  /*
   * Bloc d'inscription : la condition d'adhésion TOUJOURS avant le bouton Luma
   * (2026-12-23) — Luma ne vérifie pas qui est adhérent. Sur une fiche
   * spéciale, sans lien vers /adherer : ces fiches n'en portent aucun
   * (lib/agenda/special-events.ts).
   */
  const registration = (
    <div className={styles.cta} id={REAL_CTA_ID}>
      <AdhesionNotice clubSlug={CLUB.slug} withLink={!special} />
      <RegistrationCta opensAtIso={event.opensAtIso} lumaUrl={event.lumaUrl} startsAtIso={event.startsAtIso} />
    </div>
  );

  // Sortie trail ou vélo : pas de fiche à afficher à la place du tableur, mais
  // un lien vers la fiche générale de l'activité.
  const typeRitual = special || ritual || !event.activity ? null : findTypeRitual(event.activity);

  return (
    <div className={styles.wrap}>
      <ClubNav clubSlug={CLUB.slug} />

      {/* Retour au planning DU MOIS DE LA SORTIE, pas au mois courant : on revient
          là d'où l'on vient, y compris depuis un lien reçu par message. */}
      <Link href={`/club/${CLUB.slug}/planning?month=${monthKey}`} className={styles.back}>
        ← Retour au planning
      </Link>

      {special ? (
        // Fiche spéciale (lib/agenda/special-events.ts) : remplace, pour cette
        // sortie seulement, la fiche habituelle de son activité.
        <SpecialEventBody event={event} special={special} partner={partner} mapsUrl={mapsUrl} registration={registration} />
      ) : ritual ? (
        <>
          {/* Le point de rendez-vous du tableur l'emporte sur celui du rituel : il est
              saisi par sortie et souvent plus précis (« Parking du Yacht club, plage
              du Mourillon » contre « Le Mourillon »). */}
          <RitualBody
            ritual={ritual}
            clubSlug={CLUB.slug}
            heading={<div className={styles.ritualHeading}>{heading}</div>}
            meetingPoint={event.location ?? undefined}
            photoFirstOnMobile={false}
            registration={registration}
          />

          {/* Le lien reste, en complément et non plus comme moyen d'accès : il mène à
              la page du rituel, sans date — celle qu'on partage quand on parle du
              rendez-vous en général plutôt que d'une occurrence. */}
          <p className={styles.ritualLink}>
            <Link href={`/club/${CLUB.slug}/rituels/${ritual.frontmatter.slug}`}>
              Voir la page du rituel : {ritual.frontmatter.title} →
            </Link>
          </p>
        </>
      ) : (
        <>
          <div className={styles.hero}>{heading}</div>

          <dl className={styles.facts}>
            {[
              { label: "Durée", value: event.duration },
              { label: "Lieu", value: event.location ?? LOCATION_PENDING },
              ...(event.format ? [{ label: "Format", value: event.format }] : []),
              ...(event.level ? [{ label: "Niveau", value: event.level }] : []),
            ].map((fact) => (
              <div key={fact.label} className={styles.fact}>
                <dt>{fact.label}</dt>
                <dd>{fact.value}</dd>
              </div>
            ))}
          </dl>

          {registration}

          {typeRitual ? (
            <p className={styles.ritualLink}>
              <Link href={`/club/${CLUB.slug}/rituels/${typeRitual.frontmatter.slug}`}>
                Tout savoir sur {typeRitual.frontmatter.title.replace(/^Le /, "le ")} au club →
              </Link>
            </p>
          ) : null}
        </>
      )}

      <StickyRegisterCta lumaUrl={event.lumaUrl} opensAtIso={event.opensAtIso} startsAtIso={event.startsAtIso} watchId={REAL_CTA_ID} />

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
