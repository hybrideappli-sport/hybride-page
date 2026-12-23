"use client";

import { usePathname } from "next/navigation";

import { Relief } from "@/components/ui/Relief";
import styles from "./PageRelief.module.css";

/**
 * Le relief en filigrane derrière le haut de chaque page du club (refonte
 * 2026-12), pour que la carte soit présente partout et pas seulement sur
 * l'accueil.
 *
 * Chaque page cadre sa propre portion : le chemin est haché vers l'un des
 * cadrages ci-dessous. Déterministe (même page, même morceau), et deux pages
 * voisines tombent rarement sur le même.
 *
 * L'accueil du club pose ses propres reliefs, section par section : rien ici.
 */
const FRAMINGS = [
  { position: "10% 15%", zoom: 1.2 },
  { position: "85% 30%", zoom: 1.2 },
  { position: "40% 90%", zoom: 1.2 },
  { position: "70% 5%", zoom: 1.2 },
  { position: "0% 60%", zoom: 1.2 },
  { position: "100% 100%", zoom: 1.2 },
  { position: "55% 45%", zoom: 1.2 },
  { position: "25% 0%", zoom: 1.2 },
] as const;

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function PageRelief({ homePath }: { homePath: string }) {
  const pathname = usePathname();
  if (pathname === homePath) return null;
  const framing = FRAMINGS[hash(pathname) % FRAMINGS.length];
  return (
    <div className={styles.layer} aria-hidden="true">
      <Relief position={framing.position} zoom={framing.zoom} opacity={0.12} />
    </div>
  );
}
