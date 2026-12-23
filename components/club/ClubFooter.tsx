import Link from "next/link";

import { SocialLinks } from "@/components/club/SocialLinks";
import { Relief } from "@/components/ui/Relief";
import styles from "./ClubFooter.module.css";

/**
 * US-07 : mentions légales et politique de confidentialité de l'ASSOCIATION,
 * distinctes de celles de l'entité commerciale (app, sur /). Aucun bloc de
 * promotion de l'app ici — décision actée au brief (deux responsables de
 * traitement distincts, pas de fuite de finalité vers la prospection app).
 */
export function ClubFooter({
  clubSlug,
  clubName,
  legalCity,
  contactEmail,
  stravaUrl,
  instagramUrl,
}: {
  clubSlug: string;
  clubName: string;
  /** Commune de domiciliation légale (siège social) — PAS la ville d'activité du club (CLUB.city). */
  legalCity: string;
  contactEmail: string | null;
  stravaUrl?: string;
  instagramUrl?: string;
}) {
  return (
    /*
     * `id` repère observé par PwaInstallBanner : la bannière d'installation
     * s'escamote dès que ce pied de page entre dans le champ, pour ne jamais
     * recouvrir les liens légaux. Le renommer casse cet escamotage sans rien
     * casser d'autre — donc en silence.
     */
    <footer id="club-footer" className={`surface-cacao ${styles.footer}`}>
      {/* Calque pleine largeur qui rogne le relief : le footer lui-même ne peut
          pas rogner (son fond déborde exprès), et le relief élargissait la page
          à 449px sur un écran de 375. */}
      <div className={styles.reliefBleed} aria-hidden="true">
        <Relief position="60% 85%" zoom={1.6} opacity={0.14} />
      </div>
      <p>
        <strong>{clubName}</strong> — association loi 1901, {legalCity}.
      </p>
      <SocialLinks stravaUrl={stravaUrl} instagramUrl={instagramUrl} />

      {/*
       * Partenariat : un lien mailto, jamais un formulaire — ce site ne collecte
       * aucune donnée, et c'est une affirmation de la politique de
       * confidentialité qu'on ne veut pas avoir à nuancer. L'adresse est aussi
       * écrite en clair : sur un appareil sans client mail configuré, un
       * mailto ne fait rien, et il faut pouvoir la copier.
       */}
      {contactEmail ? (
        <p className={styles.partnership}>
          Une entreprise qui souhaite soutenir le club ou proposer un partenariat peut écrire à{" "}
          <a href={`mailto:${contactEmail}?subject=${encodeURIComponent("Partenariat — Hybride Club Toulon")}`}>{contactEmail}</a>.
        </p>
      ) : null}

      {/*
       * Lien vers les partenaires ici plutôt que dans la nav (2026-10-14) :
       * voir app/club/[slug]/partenaires/page.tsx. En tête de la ligne des
       * liens du site, avant les pages légales. « Le club » (2026-12-09) aussi,
       * depuis qu'« Actus » l'a remplacé dans la nav : c'est son seul accès
       * depuis les pages autres que l'accueil.
       */}
      <p>
        <Link href={`/club/${clubSlug}/le-club`}>Le club</Link> ·{" "}
        <Link href={`/club/${clubSlug}/partenaires`}>Nos partenaires</Link> ·{" "}
        <Link href={`/club/${clubSlug}/mentions-legales`}>Mentions légales</Link> ·{" "}
        {/* Aucune mention du JOAFE : le récépissé préfectoral précise que l'insertion
            au Journal officiel est facultative et que c'est lui qui fait foi (2026-08-28). */}
        <Link href={`/club/${clubSlug}/politique-de-confidentialite`}>Politique de confidentialité</Link>
        {contactEmail ? (
          <>
            {" "}
            · <a href={`mailto:${contactEmail}`}>{contactEmail}</a>
          </>
        ) : null}
      </p>
    </footer>
  );
}
