"use client";

import { createContext, useContext, type ReactNode } from "react";

/**
 * Date ISO de l'actu publiée la plus récente, lue UNE FOIS par le layout du
 * club (app/club/[slug]/layout.tsx) et mise à disposition de ClubNav, que
 * chaque page pose elle-même — un prop ne pourrait pas l'y amener.
 *
 * Une date et rien d'autre : jamais un booléen « récent » calculé côté
 * serveur, qui serait figé par le cache (voir lib/use-recent.ts).
 * `null` hors du provider, ou si le tableur ne renvoie rien.
 */
const LatestActuContext = createContext<string | null>(null);

export function LatestActuProvider({ iso, children }: { iso: string | null; children: ReactNode }) {
  return <LatestActuContext.Provider value={iso}>{children}</LatestActuContext.Provider>;
}

export function useLatestActuIso(): string | null {
  return useContext(LatestActuContext);
}
