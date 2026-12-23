import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { BackToClub } from "@/components/club/BackToClub";
import { ClubFooter } from "@/components/club/ClubFooter";
import { ClubNav } from "@/components/club/ClubNav";
import { Button } from "@/components/ui/Button";
import { CLUB } from "@/lib/config";
import { getContentPage } from "@/lib/pages/content";
import type { RitualInline } from "@/lib/rituals/content";
import { clubMetadata } from "@/lib/seo";
import styles from "./page.module.css";

export const metadata = clubMetadata({
  title: "Première fois ? — Hybride Club Toulon",
  description: "Ta première sortie au club : sans adhésion mais sans assurance, puis 1 € pour l'année. L'inscription sur Luma, le niveau, le rendez-vous, l'after.",
  path: "/club/toulon/premiere-fois",
});

const EMAIL = /([a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,})/gi;

/** Texte brut avec ses adresses mail rendues cliquables. */
function withEmails(text: string, key: string): ReactNode[] {
  return text.split(EMAIL).map((chunk, i) =>
    i % 2 === 1 ? (
      <a key={`${key}-${i}`} href={`mailto:${chunk}`} className={styles.link}>
        {chunk}
      </a>
    ) : (
      chunk
    ),
  );
}

function Inline({ parts, k }: { parts: RitualInline[]; k: string }) {
  return (
    <>
      {parts.map((part, i) =>
        typeof part === "string" ? (
          withEmails(part, `${k}-${i}`)
        ) : (
          <Link key={`${k}-${i}`} href={part.href} className={styles.link}>
            {part.text}
          </Link>
        ),
      )}
    </>
  );
}

/**
 * « Première fois ? » (2026-12-23) — ce qui se passe, dans l'ordre, pour une
 * première sortie. Le texte vit dans content/pages/premiere-fois.md : les
 * passages « [À COMPLÉTER] » n'y sont jamais affichés (lib/pages/content.ts).
 *
 * Un paragraphe qui n'est qu'un lien devient un bouton : plein pour
 * l'adhésion, l'action qui vient en premier ; en contour pour les autres.
 */
export default async function FirstTimePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (slug !== CLUB.slug) notFound();

  const page = getContentPage("premiere-fois");

  return (
    <div className={styles.wrap}>
      <ClubNav clubSlug={CLUB.slug} />

      <BackToClub clubSlug={CLUB.slug} />

      <div className={styles.content}>
        <p className={styles.eyebrow}>Première fois ?</p>
        <h1 className={styles.title}>{page.title}</h1>

        {page.blocks.map((block, i) => {
          const k = `b${i}`;
          if (block.type === "heading") {
            return (
              <h2 key={k} className={styles.heading}>
                {block.text}
              </h2>
            );
          }
          if (block.type === "image") return null;
          const only = block.parts.length === 1 ? block.parts[0] : null;
          if (only && typeof only !== "string") {
            return (
              <p key={k} className={styles.action}>
                <Button href={only.href} variant={only.href.endsWith("/adherer") ? "fill" : "line"}>
                  {only.text}
                </Button>
              </p>
            );
          }
          return (
            <p key={k} className={styles.paragraph}>
              <Inline parts={block.parts} k={k} />
            </p>
          );
        })}
      </div>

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
