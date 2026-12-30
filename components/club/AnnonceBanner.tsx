"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import type { Annonce } from "@/lib/annonce/source";
import styles from "./AnnonceBanner.module.css";

/**
 * Bandeau d'annonce (2026-12-30), piloté par l'onglet « Annonce » du tableur
 * (lib/annonce/source.ts). Carte discrète en bas à droite, en bas pleine
 * largeur sur téléphone. Pas de modale, pas de voile, rien ne bloque la page.
 *
 * TOUT SE DÉCIDE ICI, APRÈS LE MONTAGE : la date de fin (comparée à l'horloge
 * du visiteur, jamais au rendu serveur mis en cache) et la fermeture déjà
 * faite (localStorage `annonce-<id>`). Une nouvelle annonce a un autre id :
 * elle réapparaît chez qui a fermé la précédente.
 *
 * Apparition après 1,5 s, en fondu. Mouvement réduit : affichée tout de suite,
 * sans animation.
 *
 * Masqué sur téléphone là où une barre fixe occupe déjà le bas de l'écran
 * (inscription à une sortie, adhésion, précommande du sweat) : deux barres
 * empilées ne laisseraient plus de page à lire — même liste que
 * PwaInstallBanner.
 */

const DELAY_MS = 1500;

const PATHS_WITH_STICKY_BAR = [/^\/club\/[^/]+\/adherer$/, /^\/club\/[^/]+\/sorties\//, /^\/club\/[^/]+\/shop\/sweat-edition-limitee$/];

const storageKey = (id: string) => `annonce-${id}`;

function wasDismissed(id: string): boolean {
  try {
    return window.localStorage.getItem(storageKey(id)) !== null;
  } catch {
    return false; // stockage bloqué (navigation privée…) : on affiche
  }
}

export function AnnonceBanner({ annonce }: { annonce: Annonce | null }) {
  const pathname = usePathname() ?? "";
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!annonce) return;
    if (annonce.endsAtIso && Date.now() >= new Date(annonce.endsAtIso).getTime()) return;
    if (wasDismissed(annonce.id)) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = setTimeout(() => setVisible(true), reduced ? 0 : DELAY_MS);
    return () => clearTimeout(timer);
  }, [annonce]);

  if (!annonce || !visible) return null;

  const close = () => {
    setVisible(false);
    try {
      window.localStorage.setItem(storageKey(annonce.id), String(Date.now()));
    } catch {
      /* stockage bloqué : fermée pour cette visite seulement */
    }
  };

  const onStickyPage = PATHS_WITH_STICKY_BAR.some((re) => re.test(pathname));
  const external = annonce.button ? /^https:/.test(annonce.button.href) : false;

  return (
    <aside className={`${styles.card} ${onStickyPage ? styles.onStickyPage : ""}`} aria-label="Annonce du club">
      <button type="button" className={styles.close} onClick={close} aria-label="Fermer l'annonce">
        <span aria-hidden="true">×</span>
      </button>
      {annonce.title ? <p className={styles.title}>{annonce.title}</p> : null}
      {annonce.text ? <p className={styles.text}>{annonce.text}</p> : null}
      {annonce.button ? (
        <a
          href={annonce.button.href}
          className={styles.button}
          {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        >
          {annonce.button.label}
        </a>
      ) : null}
    </aside>
  );
}
