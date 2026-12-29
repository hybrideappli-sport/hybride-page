import "server-only";

import { readFileSync } from "node:fs";
import path from "node:path";

import { MEMBER_COUNT } from "@/lib/club/figures";
import { dropPlaceholders, parseBody, type RitualBlock } from "@/lib/rituals/content";

/**
 * Pages de contenu (content/pages/*.md) — 2026-12-23, pour « Première fois ? ».
 * Même format que les fiches de sortie, sans en-tête --- … --- : une ligne
 * « # Titre » en tête, puis des « ## Sections », des paragraphes et des liens
 * `[texte](adresse)`.
 *
 * PASSAGES « [À COMPLÉTER …] » : jamais affichés. Un paragraphe qui commence
 * ainsi est retiré, et une section qui n'a plus rien est retirée avec son
 * titre. La section réapparaît d'elle-même dès que le texte est écrit — rien à
 * changer dans le code. Un avertissement les liste à chaque lecture, pour ne
 * pas les oublier.
 *
 * CHIFFRES PARTAGÉS : `{adhérents}` dans le texte est remplacé par
 * MEMBER_COUNT (lib/club/figures.ts), la valeur que l'accueil affiche aussi.
 *
 * BLOCS DE LA PAGE : un paragraphe qui n'est qu'un mot entre accolades
 * (`{pastilles}`, `{réseaux}`) n'est pas du texte. La page le remplace par un
 * composant (voir app/club/[slug]/le-club/page.tsx) — `marker` ci-dessous.
 */

/** Valeurs remplacées dans le texte des pages. */
const VALUES: Record<string, string> = {
  adhérents: String(MEMBER_COUNT),
};

export interface ContentPage {
  title: string;
  blocks: RitualBlock[];
}

/** `{pastilles}` seul dans son paragraphe → « pastilles » ; sinon null. */
export function marker(block: RitualBlock): string | null {
  if (block.type !== "paragraph" || block.parts.length !== 1 || typeof block.parts[0] !== "string") return null;
  return /^\{([^{}\s]+)\}$/.exec(block.parts[0].trim())?.[1] ?? null;
}

export function getContentPage(slug: string): ContentPage {
  // Apostrophe droite → typographique (’), comme le reste du site : le
  // fichier se tape au clavier, la page s'affiche proprement. Les adresses
  // de liens n'en contiennent pas.
  const raw = readFileSync(path.join(process.cwd(), "content", "pages", `${slug}.md`), "utf-8")
    .replace(/'/g, "\u2019")
    // Espaces insécables de la typographie française : dans les guillemets et
    // avant « : ; ! ? ». Le fichier se tape avec des espaces ordinaires, et un
    // guillemet se retrouvait seul en bout de ligne (« Le club », 2026-12-29).
    .replace(/« +/g, "«\u00A0")
    .replace(/ +([»:;!?])/g, "\u00A0$1")
    .replace(/\{([^{}\s]+)\}/g, (token, name: string) => VALUES[name] ?? token);
  const titleMatch = /^#\s+(.+)$/m.exec(raw);
  if (!titleMatch) throw new Error(`content/pages/${slug}.md : la première ligne doit être un titre « # … ».`);
  const body = raw.slice(titleMatch.index + titleMatch[0].length);

  const { blocks, pending } = dropPlaceholders(parseBody(body));

  if (pending.length > 0) {
    console.warn(`[contenu] content/pages/${slug}.md : ${pending.length} passage(s) à compléter, non affichés : ${pending.join(" · ")}`);
  }
  return { title: titleMatch[1].trim(), blocks };
}
