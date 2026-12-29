import Link from "next/link";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/Button";
import { PhotoSlot } from "@/components/ui/PhotoSlot";
import { activityLabel, activityStyle } from "@/components/ui/Tag";
import type { RitualContent } from "@/lib/rituals/content";
import styles from "./RitualBody.module.css";


/**
 * Le contenu d'un rituel : photo, informations pratiques, lien carte et texte
 * complet.
 *
 * Extrait de la page rituel le 2026-09-11, parce que la page d'une SORTIE
 * rattachée à un rituel affiche désormais ce contenu en entier plutôt qu'un lien
 * vers lui — quelqu'un qui ouvre « Social run Mourillon du 16 septembre » doit
 * tout comprendre sans naviguer ailleurs. Le texte n'existe donc qu'à un seul
 * endroit dans le code, comme il n'existe qu'à un seul endroit dans le contenu
 * (content/rituels/*.md).
 *
 * Ce qui distingue les deux pages est passé en props, pas dupliqué :
 * - `heading` : le titre et ce qui l'accompagne. Sur la page du rituel, le nom du
 *   rituel ; sur une page de sortie, le nom de la sortie avec sa date et son heure.
 * - `showSchedule` : jour et horaire du rituel. Affichés sur la page du rituel,
 *   omis sur une page de sortie — l'en-tête y porte déjà la date et l'heure de
 *   l'occurrence, qui font foi.
 * - `photoFirstOnMobile` : sur la page du rituel, la photo passe avant le texte en
 *   colonne unique (même composition que la page club). Sur une page de sortie
 *   c'est l'inverse : la date de l'occurrence doit être la première chose lue,
 *   pas une image qui la repousse sous le pli.
 * - `showPhoto` (2026-12-26) : la photo d'en-tête (ou sa carte typographique).
 *   Retirée de la page du rituel à la demande du client : on y tombe sur le
 *   titre puis les informations pratiques. La photo du frontmatter y sert
 *   encore d'image d'aperçu de lien (generateMetadata) et de vignette dans
 *   /rituels. Gardée sur la page d'une sortie.
 * - `meetingPoint` : le point de rendez-vous de l'occurrence, souvent plus précis
 *   que celui du rituel (« Parking du Yacht club, plage du Mourillon » contre
 *   « Le Mourillon »). Absent, on retombe sur celui du rituel.
 * - `registration` (2026-12-23) : le bloc d'inscription — condition d'adhésion
 *   puis bouton Luma. Placé APRÈS les informations pratiques et AVANT le récit
 *   et les photos : on sait tout ce qu'il faut savoir quand on arrive au bouton,
 *   sans avoir à traverser la galerie.
 *
 * Fiche de sortie (2026-12-23) : allures, jauge, ouverture des inscriptions,
 * point de rendez-vous en photo, parcours (image statique, jamais un lecteur
 * Strava), after. Pour une fiche « type » (trail, vélo) : lieux habituels,
 * distances courantes, matériel, et le planning pour les dates. Chaque bloc
 * n'apparaît que si son champ est rempli.
 */
export function RitualBody({
  ritual,
  heading,
  showSchedule = false,
  photoFirstOnMobile = true,
  showPhoto = true,
  meetingPoint,
  registration,
  clubSlug,
}: {
  ritual: RitualContent;
  heading: ReactNode;
  showSchedule?: boolean;
  photoFirstOnMobile?: boolean;
  showPhoto?: boolean;
  meetingPoint?: string;
  registration?: ReactNode;
  clubSlug: string;
}) {
  const { frontmatter, blocks } = ritual;
  const photoSrc = frontmatter.photo ? `/photos/${frontmatter.photo}` : undefined;

  const isType = frontmatter.kind === "type";
  const place = meetingPoint ?? frontmatter.meetingPoint;

  const facts: { label: string; value: string }[] = [];
  if (showSchedule && !isType) {
    facts.push({ label: "Jour", value: frontmatter.day });
    facts.push({ label: "Horaire", value: frontmatter.time });
  }
  // Public réservé (« Réservé aux femmes ») : en tête des informations.
  if (frontmatter.audience) facts.push({ label: "Public", value: frontmatter.audience });
  if (frontmatter.paces) facts.push({ label: "Allures", value: frontmatter.paces });
  else if (frontmatter.level !== frontmatter.audience) facts.push({ label: isType ? "Le rythme" : "Niveau", value: frontmatter.level });
  if (frontmatter.price) facts.push({ label: "Tarif", value: frontmatter.price });
  if (frontmatter.capacity) facts.push({ label: "Jauge", value: frontmatter.capacity });
  if (!isType) facts.push({ label: "Rendez-vous", value: place });
  if (frontmatter.registration) facts.push({ label: "Inscriptions", value: frontmatter.registration });
  if (frontmatter.coach) facts.push({ label: "Encadrement", value: frontmatter.coach });

  const hasRoute = Boolean(frontmatter.routeImage || frontmatter.distance || frontmatter.elevation);
  const typeLists = [
    { title: "Lieux habituels", items: frontmatter.usualPlaces },
    { title: "Distances courantes", items: frontmatter.usualDistances },
    { title: "Matériel", items: frontmatter.gear },
  ].filter((l) => l.items.length > 0);

  return (
    <>
      <div className={`${styles.hero} ${photoFirstOnMobile ? "" : styles.heroTextFirst} ${showPhoto ? "" : styles.heroNoPhoto}`}>
        <div className={styles.heroText}>
          {heading}

          <dl className={styles.facts}>
            {facts.map((fact) => (
              <div key={fact.label} className={styles.fact}>
                <dt>{fact.label}</dt>
                <dd>{fact.value}</dd>
              </div>
            ))}
          </dl>

          {frontmatter.mapsUrl ? (
            <Button href={frontmatter.mapsUrl} variant="line" size="mini" target="_blank" rel="noopener noreferrer">
              Voir le point de départ sur la carte ↗
            </Button>
          ) : null}
        </div>

        {/* Sans photo : carte typographique aux couleurs de l'activité, jamais un
            cadre gris « photo à venir » — qui se lirait comme une image cassée
            plutôt que comme un choix (2026-08-28, soirées Hybride). */}
        {!showPhoto ? null : photoSrc ? (
          <PhotoSlot ratio="4/5" radius="card" bordered src={photoSrc} alt={frontmatter.photoAlt} />
        ) : (
          <div className={styles.typoCard} style={activityStyle(frontmatter.activity)} aria-hidden="true">
            {frontmatter.activity ? <span className={styles.typoCardLabel}>{activityLabel[frontmatter.activity]}</span> : null}
            <span className={styles.typoCardTitle}>{frontmatter.title}</span>
            <span className={styles.typoCardDay}>{frontmatter.day}</span>
          </div>
        )}
      </div>

      {/* --- Informations de sortie, avant le récit. --- */}
      {frontmatter.meetingPhoto || hasRoute || frontmatter.after || typeLists.length > 0 ? (
        <div className={styles.practical}>
          {frontmatter.meetingPhoto ? (
            <section className={styles.practicalBlock} aria-labelledby="fiche-rdv">
              <h2 id="fiche-rdv" className={styles.practicalTitle}>
                Le point de rendez-vous
              </h2>
              <p className={styles.practicalText}>{place}</p>
              <PhotoSlot ratio="16/10" radius="card" src={`/photos/${frontmatter.meetingPhoto}`} alt={frontmatter.meetingPhotoAlt} />
            </section>
          ) : null}

          {hasRoute ? (
            <section className={styles.practicalBlock} aria-labelledby="fiche-parcours">
              <h2 id="fiche-parcours" className={styles.practicalTitle}>
                Le parcours
              </h2>
              {frontmatter.distance || frontmatter.elevation ? (
                <p className={styles.practicalText}>{[frontmatter.distance, frontmatter.elevation].filter(Boolean).join(" · ")}</p>
              ) : null}
              {frontmatter.routeImage ? (
                <PhotoSlot ratio="16/10" radius="card" src={`/photos/${frontmatter.routeImage}`} alt={frontmatter.routeAlt} />
              ) : null}
            </section>
          ) : null}

          {frontmatter.after ? (
            <section className={styles.practicalBlock} aria-labelledby="fiche-after">
              <h2 id="fiche-after" className={styles.practicalTitle}>
                L&rsquo;after
              </h2>
              <p className={styles.practicalText}>{frontmatter.after}</p>
              {frontmatter.afterSystematic !== null ? (
                <p className={styles.practicalNote}>{frontmatter.afterSystematic ? "À chaque sortie." : "Pas à chaque sortie."}</p>
              ) : null}
            </section>
          ) : null}

          {typeLists.map((l, i) => (
            <section key={l.title} className={styles.practicalBlock} aria-labelledby={`fiche-liste-${i}`}>
              <h2 id={`fiche-liste-${i}`} className={styles.practicalTitle}>
                {l.title}
              </h2>
              <ul className={styles.practicalList}>
                {l.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>
          ))}

          {isType ? (
            <section className={styles.practicalBlock} aria-labelledby="fiche-dates">
              <h2 id="fiche-dates" className={styles.practicalTitle}>
                Les dates
              </h2>
              <p className={styles.practicalText}>
                Chaque sortie a sa date, son heure et son point de départ dans{" "}
                <Link href={`/club/${clubSlug}/planning`} className={styles.inlineLink}>
                  le planning
                </Link>
                .
              </p>
            </section>
          ) : null}
        </div>
      ) : null}

      {registration ? <div className={styles.registration}>{registration}</div> : null}

      <div className={styles.body}>
        {groupImages(blocks).map((block, i) => {
          // Photos qui se suivent dans le texte : une grille (2026-12-29). Une
          // par ligne en pleine largeur, sept photos du pilates faisaient plus
          // de 2 000 px à faire défiler sur téléphone.
          if (Array.isArray(block)) {
            return (
              <div key={i} className={styles.gallery}>
                {block.map((img) => (
                  <PhotoSlot key={img.src} ratio="1/1" radius="card" src={`/photos/${img.src}`} alt={img.alt} />
                ))}
              </div>
            );
          }
          if (block.type === "heading") {
            return (
              <h2 key={i} className={styles.blockHeading}>
                {block.text}
              </h2>
            );
          }
          return (
            <p key={i} className={styles.paragraph}>
              {block.parts.map((part, j) =>
                typeof part === "string" ? (
                  part
                ) : (
                  <Link key={j} href={part.href} className={styles.inlineLink}>
                    {part.text}
                  </Link>
                ),
              )}
            </p>
          );
        })}
      </div>
    </>
  );
}

type ImageBlock = Extract<RitualContent["blocks"][number], { type: "image" }>;

/** Les photos consécutives du texte, réunies en un seul groupe. */
function groupImages(blocks: RitualContent["blocks"]): (Exclude<RitualContent["blocks"][number], ImageBlock> | ImageBlock[])[] {
  const out: (Exclude<RitualContent["blocks"][number], ImageBlock> | ImageBlock[])[] = [];
  for (const block of blocks) {
    if (block.type === "image") {
      const last = out[out.length - 1];
      if (Array.isArray(last)) last.push(block);
      else out.push([block]);
    } else {
      out.push(block);
    }
  }
  return out;
}
