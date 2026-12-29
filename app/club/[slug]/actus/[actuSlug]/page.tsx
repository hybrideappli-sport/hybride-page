import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { ClubFooter } from "@/components/club/ClubFooter";
import { ClubNav } from "@/components/club/ClubNav";
import { Button } from "@/components/ui/Button";
import { PhotoSlot } from "@/components/ui/PhotoSlot";
import { getAllActus, isEnded, isVisible, type Actu } from "@/lib/actus/source";
import { CLUB } from "@/lib/config";
import { formatDayLabel } from "@/lib/format";
import { clubMetadata } from "@/lib/seo";
import styles from "./page.module.css";

/** Actu publiée à cette adresse, ou `null` — y compris si elle est programmée : rien ne fuit avant sa date. */
async function findVisibleActu(actuSlug: string, now: Date): Promise<Actu | null> {
  const actu = (await getAllActus()).find((a) => a.slug === actuSlug);
  return actu && isVisible(actu, now) ? actu : null;
}

/** Dernier jour d'affichage : `endsAtIso` est le minuit qui le SUIT. */
const lastDayLabel = (endsAtIso: string) => formatDayLabel(new Date(new Date(endsAtIso).getTime() - 1).toISOString());

export async function generateMetadata({ params }: { params: Promise<{ slug: string; actuSlug: string }> }): Promise<Metadata> {
  const { slug, actuSlug } = await params;
  if (slug !== CLUB.slug) return {};

  await connection();
  const now = new Date();
  const actu = await findVisibleActu(actuSlug, now);
  if (!actu) return {};

  const metadata = clubMetadata({
    title: `${actu.title} — ${CLUB.name}`,
    description: actu.paragraphs[0],
    path: `/club/${CLUB.slug}/actus/${actu.slug}`,
  });
  // Terminée : la page répond toujours (liens déjà partagés), mais sort de Google.
  // Hors de Google dans tous les cas depuis le 2026-12-29 : les actus n'ont plus
  // d'accès sur le site, la page ne sert qu'aux liens déjà partagés.
  return { ...metadata, robots: { index: false, follow: true } };
}

/**
 * Page d'une actu (2026-12-09) — onglet « Actus » du tableur, voir
 * lib/actus/source.ts.
 *
 * TERMINÉE, ELLE RESTE EN LIGNE : un lien partagé en story ou sur WhatsApp ne
 * doit pas tomber sur une 404 le lendemain du concours. Elle dit qu'elle est
 * terminée, perd son bouton (participer à un concours clos n'a pas de sens) et
 * porte `noindex`. Seule une ligne retirée du tableur, dépubliée ou programmée
 * donne un vrai 404.
 */
export default async function ActuPage({ params }: { params: Promise<{ slug: string; actuSlug: string }> }) {
  const { slug, actuSlug } = await params;
  if (slug !== CLUB.slug) notFound();

  await connection();
  const now = new Date();
  const actu = await findVisibleActu(actuSlug, now);
  if (!actu) notFound();

  const ended = isEnded(actu, now);

  return (
    <div className={styles.wrap}>
      <ClubNav clubSlug={CLUB.slug} />

      <Link href={`/club/${CLUB.slug}/actus`} className={styles.back}>
        ← Toutes les actus
      </Link>

      <article className={styles.article}>
        <p className={styles.date}>{formatDayLabel(actu.publishedAtIso)}</p>
        <h1 className={styles.title}>{actu.title}</h1>

        {ended && actu.endsAtIso ? <p className={styles.ended}>Terminé le {lastDayLabel(actu.endsAtIso)}</p> : null}

        {actu.photoSrc ? (
          <div className={styles.photo}>
            <PhotoSlot ratio="16/10" radius="card" src={actu.photoSrc} alt="" />
          </div>
        ) : null}

        <div className={styles.text}>
          {actu.paragraphs.map((paragraph, i) => (
            <p key={i}>{paragraph}</p>
          ))}
        </div>

        {!ended && actu.link ? (
          <div className={styles.cta}>
            {actu.link.external ? (
              <Button href={actu.link.href} target="_blank" rel="noopener noreferrer">
                {actu.link.label} ↗
              </Button>
            ) : (
              <Button href={actu.link.href}>{actu.link.label}</Button>
            )}
          </div>
        ) : null}
      </article>

      <ClubFooter
        clubSlug={CLUB.slug}
        clubName={CLUB.name}
        legalCity={CLUB.legalCity}
        contactEmail={CLUB.contactEmail}
        stravaUrl={CLUB.stravaUrl}
        instagramUrl={CLUB.instagramUrl}
      />
    </div>
  );
}
