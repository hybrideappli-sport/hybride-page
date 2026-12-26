import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";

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
 * INSCRIPTION DEPUIS LA CARTE (2026-11-29) : quand le tableur porte le lien
 * Luma (`registerUrl`), la carte garde son gabarit compact mais n'est plus un
 * seul grand lien — elle porte deux actions : « Je m'inscris » (Luma, bouton
 * plein, la seule action mise en avant) et la fiche. Une version détaillée
 * (allures, avantages, sweat) a été essayée le même jour puis retirée à la
 * demande du client : trop d'informations non demandées, carte deux fois plus
 * haute que d'habitude, et le bouton d'inscription s'y perdait. Ces détails
 * vivent sur la fiche de la sortie.
 */
export function FeaturedEventCard({
  event,
  href,
  photoSrc,
  eyebrow,
  ctaLabel,
  partner,
  title,
  note,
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
  /** Une mention courte après l'heure (« 50 places »). Facultative. */
  note?: string | null;
  /**
   * Inscription ouverte (lien Luma du tableur, ouverture passée) : le bouton
   * principal de la carte va droit à Luma. Calculé par la page, à la requête.
   */
  registerUrl?: string | null;
}) {
  const accent = {
    // Refonte 2026-12 : plus de couleur par activité, toutes les sorties
    // portent la même pastille (globals.css, --hy-tag).
    "--accent": "var(--hy-tag)",
    "--accent-bg": "var(--hy-tag-bg)",
  } as CSSProperties;

  // Décoratif pour un lecteur d'écran : le surtitre (« Sortie avec Terre de
  // Running ») et le titre disent déjà qui organise.
  const lockup = partner ? (
    <span className={styles.lockup} aria-hidden="true">
      <Image src="/photos/logos/logo-hybride-mark.png" alt="" width={144} height={200} unoptimized className={styles.hybrideMark} />
      <span className={styles.times}>×</span>
      <PartnerLogo logo={partner.logo} size="lockup" />
    </span>
  ) : null;

  const when = (
    <span className={styles.when}>
      {formatEventDateLong(event.startsAtIso)}{" "}
      {/* Insécable : à 375px l'heure passait seule à la ligne. */}
      <span className={styles.nowrap}>· {formatEventTime(event.startsAtIso)}</span>
      {note ? <span className={styles.nowrap}> · {note}</span> : null}
    </span>
  );

  if (registerUrl) {
    return (
      <article className={`${styles.card} ${styles.cardLockup}`} style={accent}>
        {lockup}
        <span className={styles.body}>
          <span className={styles.eyebrow}>{eyebrow}</span>
          <Link href={href} className={styles.titleLink}>
            {title ?? event.title ?? event.activityLabelText}
          </Link>
          {when}
        </span>
        <span className={styles.ctaRow}>
          <a href={registerUrl} target="_blank" rel="noopener noreferrer" className={styles.ctaButton}>
            Je m’inscris ↗
          </a>
          <Link href={href} className={styles.ctaSecondary}>
            {ctaLabel} →
          </Link>
        </span>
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
