"use client";

import { useEffect, useState } from "react";

import { isRecent } from "@/lib/countdown";

/**
 * `iso` date-t-il de moins de `days` jours ? Même contrat que useCountdown
 * (lib/use-countdown.ts), dont il reprend les précautions :
 *
 * 1. RIEN N'EST CALCULÉ AU RENDU SERVEUR. `false` au premier rendu, la vraie
 *    valeur après le montage : le HTML servi et le premier rendu client sont
 *    identiques par construction, et une page sortie du cache (revalidate:
 *    300) ne fige pas un verdict pris à l'heure de sa génération.
 *
 * 2. L'HORLOGE EST CELLE DU VISITEUR, relue à chaque évaluation.
 *
 * 3. UNE PAGE RESTÉE OUVERTE BASCULE À L'ÉCHÉANCE : une minuterie est posée
 *    jusqu'à l'instant où `iso` cesse d'être récent. Plafonnée comme celle de
 *    ClubNav : au-delà de ~24,8 jours, setTimeout se déclencherait aussitôt.
 */
export function useRecent(iso: string | null, days: number): boolean {
  const [recent, setRecent] = useState(false);

  useEffect(() => {
    const update = () => setRecent(isRecent(iso, days, Date.now()));
    // setTimeout(…, 0) plutôt qu'un appel synchrone : pas de rendu en
    // cascade dans l'effet (react-hooks/set-state-in-effect).
    const first = setTimeout(update, 0);

    const t = iso ? new Date(iso).getTime() : NaN;
    const msLeft = t + days * 86_400_000 - Date.now();
    const atExpiry = msLeft > 0 && msLeft < 2 ** 31 - 1 ? setTimeout(update, msLeft + 1_000) : undefined;

    return () => {
      clearTimeout(first);
      if (atExpiry) clearTimeout(atExpiry);
    };
  }, [iso, days]);

  return recent;
}
