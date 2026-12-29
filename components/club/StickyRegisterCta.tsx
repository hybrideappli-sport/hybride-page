"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/Button";
import { formatCountdown } from "@/components/ui/RegistrationCta";
import styles from "./StickyRegisterCta.module.css";

/**
 * Barre d'inscription fixe en bas d'écran sur une page de sortie, mobile
 * uniquement (2026-09-11) — même dispositif que StickyJoinCta sur la page
 * d'adhésion : fond plein, zone sûre iOS, espace réservé en bas de page côté
 * CSS de la page.
 *
 * UN CLIC, UN ONGLET D'INSCRIPTION (2026-12-29). Du 23 au 29 décembre, le
 * bandeau faisait descendre jusqu'au bloc d'inscription, pour qu'on lise la
 * condition d'adhésion avant le bouton : deux gestes au lieu d'un. Le message
 * des événements Luma porte désormais cette condition en première ligne ; le
 * bandeau l'affiche lui-même, en texte, au-dessus du bouton. Le bloc complet
 * reste dans la page : le bandeau est un raccourci, pas un remplacement.
 *
 * Trois états, comme RegistrationCta, la condition toujours affichée :
 * - avant l'ouverture des inscriptions : le compte à rebours, sans lien ;
 * - ouverture passée, avec une URL : le bouton, en nouvel onglet ;
 * - ouverture passée, sans URL : « Inscriptions bientôt disponibles ».
 * Sortie passée : pas de bandeau, la mention est dans la page.
 *
 * Escamoté quand le vrai bloc d'inscription est à l'écran : deux boutons
 * identiques l'un au-dessus de l'autre.
 *
 * L'instant est calculé après le montage, jamais au rendu serveur : une page
 * mise en cache figerait l'état à l'heure de sa génération.
 */
export function StickyRegisterCta({
  lumaUrl,
  opensAtIso,
  startsAtIso,
  watchId,
}: {
  lumaUrl: string | null;
  opensAtIso: string | null;
  startsAtIso: string;
  watchId: string;
}) {
  const [now, setNow] = useState<number | null>(null);
  const [realCtaVisible, setRealCtaVisible] = useState(false);

  useEffect(() => {
    // setTimeout(…, 0) plutôt qu'un appel synchrone : la mise à jour vient d'une
    // minuterie et non d'un rendu en cascade (react-hooks/set-state-in-effect).
    const update = () => setNow(Date.now());
    const timeout = setTimeout(update, 0);
    const interval = setInterval(update, 60_000);
    return () => {
      clearTimeout(timeout);
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    const target = document.getElementById(watchId);
    if (!target) return;
    // setState depuis un observateur = notification d'un système externe, pas un
    // rendu en cascade.
    const observer = new IntersectionObserver(([entry]) => setRealCtaVisible(entry.isIntersecting));
    observer.observe(target);
    return () => observer.disconnect();
  }, [watchId]);

  if (now === null) return null;
  if (now >= new Date(startsAtIso).getTime()) return null;

  const opensAtMs = opensAtIso ? new Date(opensAtIso).getTime() : null;
  let action;
  if (opensAtMs !== null && now < opensAtMs) {
    action = <p className={styles.state}>{formatCountdown(opensAtMs - now)}</p>;
  } else if (!lumaUrl) {
    action = <p className={styles.state}>Inscriptions bientôt disponibles</p>;
  } else {
    action = (
      <Button href={lumaUrl} target="_blank" rel="noopener noreferrer" className={styles.button}>
        {/* « S'inscrire » seul (client, 2026-12-29) : selon la sortie, Luma ou HelloAsso. */}
        S&rsquo;inscrire
      </Button>
    );
  }

  return (
    <div className={`${styles.bar} ${realCtaVisible ? styles.barHidden : ""}`}>
      {/* Du texte, pas un lien : elle informe, elle ne détourne pas du geste. */}
      <p className={styles.condition}>Adhésion 1 €/an — c&rsquo;est l&rsquo;assurance</p>
      {action}
    </div>
  );
}

