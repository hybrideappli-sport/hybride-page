import Link from "next/link";
import { notFound } from "next/navigation";

import { ACTIVITIES_SORTED, activityLabel, Tag } from "@/components/ui/Tag";
import { BackToClub } from "@/components/club/BackToClub";
import { ClubFooter } from "@/components/club/ClubFooter";
import { ClubNav } from "@/components/club/ClubNav";
import { CLUB } from "@/lib/config";
import { getContentPage, marker } from "@/lib/pages/content";
import { clubMetadata } from "@/lib/seo";
import styles from "./page.module.css";

export const metadata = clubMetadata({
  title: "Un social club sportif à Toulon — Hybride Club Toulon",
  description:
    "Hybride, un social club sportif né à Toulon entre nouveaux arrivants qui voulaient se faire des amis : son histoire, qui le fait tourner, comment les adhérents proposent leurs sorties.",
  path: "/club/toulon/le-club",
});

/**
 * « Le club » (refonte du 2026-12-25) — QUI on est : l'origine, le bureau,
 * comment le programme se décide. « Comment je viens » (inscription,
 * adhésion, niveau, lieu, after, mineurs) est sur /premiere-fois : rien de
 * cette page-là ne se répète ici, on y renvoie.
 *
 * Le texte vit dans content/pages/le-club.md (lib/pages/content.ts). Deux
 * paragraphes y sont des emplacements, pas du texte :
 * - `{pastilles}` : toutes les activités, ordre alphabétique, code couleur
 *   (Tag.tsx) — la même liste que le planning ;
 * - `{réseaux}` : Instagram, Strava, HelloAsso.
 *
 * CE QUE LA PAGE NE DIT PAS, à ne pas y ajouter : aucun nom ni photo d'un
 * membre du bureau (les rôles, jamais les personnes) ; aucun lien vers le
 * groupe WhatsApp (il est nommé, pas ouvert : une page publique n'ouvre pas un
 * groupe privé) ; ni assemblée générale ni vote.
 */
export default async function ClubAboutPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (slug !== CLUB.slug) notFound();

  const page = getContentPage("le-club");

  return (
    <div className={styles.wrap}>
      <ClubNav clubSlug={CLUB.slug} />

      <BackToClub clubSlug={CLUB.slug} />

      <div className={styles.content}>
        <p className={styles.eyebrow}>Le club</p>
        {/* Titre sur deux lignes, la seconde en violet et en italique, comme
            l'accroche de l'accueil : coupé à la première virgule du titre. */}
        <h1 className={styles.title}>
          {titleLines(page.title).map((line, i) => (
            <span key={i} className={i === 1 ? styles.titleEmphasis : undefined}>
              {line}
            </span>
          ))}
        </h1>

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

          const slot = marker(block);
          if (slot === "pastilles") {
            return (
              <div key={k} className={styles.activities}>
                {ACTIVITIES_SORTED.map((code) => (
                  <Tag key={code} variant={code}>
                    {activityLabel[code]}
                  </Tag>
                ))}
              </div>
            );
          }
          if (slot === "réseaux") return <Follow key={k} />;

          return (
            <p key={k} className={styles.paragraph}>
              {block.parts.map((part, j) =>
                typeof part === "string" ? (
                  part
                ) : (
                  <Link key={j} href={part.href} className={styles.link}>
                    {part.text}
                  </Link>
                ),
              )}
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

/** « On vient pour le sport, on reste… » → les deux moitiés ; sans virgule, une seule ligne. */
function titleLines(title: string): string[] {
  const cut = title.indexOf(", ");
  return cut === -1 ? [title] : [title.slice(0, cut) + ",", title.slice(cut + 2)];
}

/** « Nous suivre » : les liens sortants du club, inchangés depuis l'ancienne page. */
function Follow() {
  const links = [
    CLUB.instagramUrl ? { label: "Instagram", href: CLUB.instagramUrl, text: "Le club sur Instagram ↗" } : null,
    CLUB.stravaUrl ? { label: "Strava", href: CLUB.stravaUrl, text: "Le club sur Strava ↗" } : null,
    CLUB.helloAssoUrl ? { label: "Soutenir le club", href: CLUB.helloAssoUrl, text: "Faire un don sur HelloAsso ↗" } : null,
  ].filter((l) => l !== null);

  return (
    <>
      <ul className={styles.follow}>
        {links.map((l) => (
          <li key={l.label} className={styles.followItem}>
            <p className={styles.followLabel}>{l.label}</p>
            <a href={l.href} target="_blank" rel="noopener noreferrer" className={styles.outLink}>
              {l.text}
            </a>
          </li>
        ))}
      </ul>
      <p className={styles.outboundNote}>↗ Ces liens ouvrent un autre site, dans un nouvel onglet.</p>
    </>
  );
}
