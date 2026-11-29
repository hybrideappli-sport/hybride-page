import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";

import type { SpecialEvent } from "@/lib/agenda/special-events";
import type { AgendaEvent } from "@/lib/agenda/source";
import type { Partner } from "@/lib/club/partners";
import { formatEventDateLong, formatEventTime } from "@/lib/format";
import { PartnerLogo } from "./PartnerLogo";
import styles from "./FeaturedEventCard.module.css";

/**
 * Carte d'un événement mis en avant, en haut du planning. Née le 2026-10-25
 * pour « Prochaine soirée Hybride » (demande du client : dans la grille, une
 * soirée pesait autant qu'une sortie ordinaire, et partageant sa case elle se
 * réduisait à une demi-bande tronquée). Généralisée le 2026-11-03 pour mettre
 * en avant un autre événement à sa place (fiches spéciales `featured`,
 * lib/agenda/special-events.ts).
 *
 * La couleur suit l'ACTIVITÉ de l'événement (`--hy-<activité>`), celle de son
 * étiquette et de sa case dans la grille : rose pour une soirée, violet clair
 * pour un social run…
 *
 * PAS UNE POP-UP. Une fenêtre par-dessus la page masquerait le planning, qui
 * est la raison de venir ; il faudrait la fermer à chaque visite ; et elle
 * entrerait en collision avec la bannière d'installation (PwaInstallBanner).
 *
 * Ce qu'elle COÛTE : ~120px avant la grille à 375px, assumé parce qu'elle
 * n'existe que quand un événement approche.
 *
 * Une seule entrée animée, au chargement — coupée sous « moins de mouvement »
 * par la règle globale de globals.css.
 *
 * VERSION DÉTAILLÉE (2026-11-29, social run × Terre de Running du 2 décembre) :
 * quand la fiche spéciale porte des allures, des avantages ou un encadré
 * (`details`), la carte les montre sans passer par la fiche. Elle cesse alors
 * d'être un seul grand lien — un lien ne peut pas en contenir d'autres (le
 * concours Instagram, le sweat) : le titre et « Voir la sortie » mènent à la
 * fiche. Elle coûte ~460px à 375px avant la grille, assumé : demande du client,
 * et la carte disparaît d'elle-même au départ de la sortie.
 */
export function FeaturedEventCard({
  event,
  href,
  photoSrc,
  eyebrow,
  ctaLabel,
  partner,
  title,
  details,
  registerUrl,
}: {
  event: AgendaEvent;
  href: string;
  photoSrc: string | null;
  eyebrow: string;
  ctaLabel: string;
  /**
   * Partenaire co-organisateur : la carte s'ouvre alors sur « H × logo du
   * partenaire », en bandeau au-dessus du texte, À LA PLACE de la photo. Deux
   * logos côte à côte ne tiennent pas dans la vignette de 72px — celui de Terre
   * de Running y ferait 30px de haut.
   */
  partner?: Partner | null;
  /** Titre à la place de celui du tableur (fiche spéciale). */
  title?: string;
  /** Pastilles, allures, avantages et encadré de la fiche spéciale : passe la carte en version détaillée. */
  details?: Pick<SpecialEvent, "badges" | "paceGroups" | "perks" | "showcase"> | null;
  /**
   * Inscription ouverte (lien Luma du tableur, ouverture passée) : le bouton
   * principal de la carte va droit à Luma. Calculé par la page, à la requête.
   */
  registerUrl?: string | null;
}) {
  const accent = {
    "--accent": `var(--hy-${event.activity})`,
    "--accent-bg": `var(--hy-${event.activity}-bg)`,
  } as CSSProperties;

  const detailed = Boolean(details && (details.paceGroups?.length || details.perks?.length || details.showcase));

  // Décoratif pour un lecteur d'écran : le surtitre (« Sortie avec Terre de
  // Running ») et le titre disent déjà qui organise.
  const lockup = partner ? (
    <span className={styles.lockup} aria-hidden="true">
      <Image src="/photos/logo-hybride-mark.png" alt="" width={144} height={200} unoptimized className={styles.hybrideMark} />
      <span className={styles.times}>×</span>
      <PartnerLogo logo={partner.logo} size="lockup" />
    </span>
  ) : null;

  const when = (
    <span className={styles.when}>
      {formatEventDateLong(event.startsAtIso)}{" "}
      {/* Insécable : à 375px l'heure passait seule à la ligne. */}
      <span className={styles.nowrap}>· {formatEventTime(event.startsAtIso)}</span>
    </span>
  );

  if (detailed && details) {
    return (
      <article className={`${styles.card} ${styles.cardLockup} ${styles.cardDetailed}`} style={accent}>
        {lockup}
        <span className={styles.body}>
          <span className={styles.eyebrow}>{eyebrow}</span>
          <h2 className={styles.titleHeading}>
            <Link href={href} className={styles.titleLink}>
              {title ?? event.title ?? event.activityLabelText}
            </Link>
          </h2>
          {when}
        </span>

        {details.badges?.length ? (
          <ul className={styles.badges}>
            {details.badges.map((badge) => (
              <li key={badge} className={styles.badge}>
                {badge}
              </li>
            ))}
          </ul>
        ) : null}

        {details.paceGroups?.length ? (
          <p className={styles.paces}>
            <span className={styles.pacesLabel}>{details.paceGroups.length} groupes d’allure</span>
            <span className={styles.paceList}>
              {details.paceGroups.map((pace) => (
                <span key={pace} className={styles.pace}>
                  {pace}
                </span>
              ))}
              <span className={styles.paceUnit}>/km</span>
            </span>
          </p>
        ) : null}

        {details.perks?.length ? (
          <ul className={styles.perks}>
            {details.perks.map((perk) => (
              <li key={perk.text} className={styles.perk}>
                <span className={styles.perkFigure}>{perk.figure}</span>
                <span className={styles.perkText}>
                  {perk.text}
                  {perk.link ? (
                    <>
                      {" "}
                      <a href={perk.link.href} target="_blank" rel="noopener noreferrer" className={styles.perkLink}>
                        {perk.link.label}&nbsp;↗
                      </a>
                    </>
                  ) : null}
                </span>
              </li>
            ))}
          </ul>
        ) : null}

        {details.showcase ? (
          <div className={styles.showcase}>
            <p className={styles.showcaseTitle}>{details.showcase.title}</p>
            <p className={styles.showcaseText}>{details.showcase.text}</p>
            <Link href={details.showcase.href} className={styles.showcaseLink}>
              {details.showcase.linkLabel} →
            </Link>
          </div>
        ) : null}

        {/* Lien Luma dans le tableur : on s'inscrit depuis la carte, sans
            passer par la fiche — les places sont comptées. Sans lui, la fiche. */}
        {registerUrl ? (
          <span className={styles.ctaRow}>
            <a href={registerUrl} target="_blank" rel="noopener noreferrer" className={styles.ctaButton}>
              Je m’inscris ↗
            </a>
            <Link href={href} className={styles.ctaSecondary}>
              {ctaLabel} →
            </Link>
          </span>
        ) : (
          <Link href={href} className={styles.ctaButton}>
            {ctaLabel} →
          </Link>
        )}
      </article>
    );
  }

  return (
    <Link href={href} className={`${styles.card} ${partner ? styles.cardLockup : ""}`} style={accent}>
      {partner ? (
        lockup
      ) : photoSrc ? (
        <span className={styles.visual}>
          {/* `alt` vide : le visuel illustre, le titre juste à côté dit déjà
              de quel événement il s'agit, et c'est lui que le lien annonce.
              Dimensions nominales 4:5 : le cadre recadre (`object-fit: cover`). */}
          <Image src={photoSrc} alt="" width={1080} height={1350} sizes="72px" className={styles.image} />
        </span>
      ) : null}
      <span className={styles.body}>
        <span className={styles.eyebrow}>{eyebrow}</span>
        <span className={styles.title}>{title ?? event.title ?? event.activityLabelText}</span>
        {when}
        <span className={styles.cta}>{ctaLabel} →</span>
      </span>
    </Link>
  );
}
