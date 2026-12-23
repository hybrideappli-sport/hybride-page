import Link from "next/link";

import { PhotoSlot } from "@/components/ui/PhotoSlot";
import type { Actu } from "@/lib/actus/source";
import { formatDayLabel } from "@/lib/format";
import styles from "./ActuCard.module.css";

/**
 * Carte d'une actu — bloc de /club/[slug] et liste /club/[slug]/actus
 * (2026-12-09). La carte entière mène à la page de l'actu : le bouton du
 * tableur (Lien) n'y figure pas, une carte n'a qu'une destination.
 *
 * SANS PHOTO, la carte doit tenir seule : pas de rectangle vide à la place de
 * l'image (il se lirait comme une image cassée), le texte prend toute la carte.
 * La photo est décorative (`alt` vide) : le titre juste dessous dit de quoi il
 * s'agit, et c'est lui que le lien annonce.
 */
export function ActuCard({ actu, href }: { actu: Actu; href: string }) {
  return (
    <Link href={href} className={`surface-cacao ${styles.card}`}>
      {actu.photoSrc ? <PhotoSlot ratio="16/10" radius="none" src={actu.photoSrc} alt="" /> : null}
      <span className={styles.body}>
        <span className={styles.date}>{formatDayLabel(actu.publishedAtIso)}</span>
        <span className={styles.title}>{actu.title}</span>
        <span className={styles.excerpt}>{actu.paragraphs[0]}</span>
        <span className={styles.more} aria-hidden="true">
          Lire →
        </span>
      </span>
    </Link>
  );
}
