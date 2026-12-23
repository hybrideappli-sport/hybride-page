import "server-only";

import { readFileSync } from "node:fs";
import path from "node:path";

import { parseBody, type RitualBlock } from "@/lib/rituals/content";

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
 */

export interface ContentPage {
  title: string;
  blocks: RitualBlock[];
}

const PLACEHOLDER = /^\[À COMPLÉTER/i;

export function getContentPage(slug: string): ContentPage {
  // Apostrophe droite → typographique (’), comme le reste du site : le
  // fichier se tape au clavier, la page s'affiche proprement. Les adresses
  // de liens n'en contiennent pas.
  const raw = readFileSync(path.join(process.cwd(), "content", "pages", `${slug}.md`), "utf-8").replace(/'/g, "\u2019");
  const titleMatch = /^#\s+(.+)$/m.exec(raw);
  if (!titleMatch) throw new Error(`content/pages/${slug}.md : la première ligne doit être un titre « # … ».`);
  const body = raw.slice(titleMatch.index + titleMatch[0].length);

  const pending: string[] = [];
  const kept = parseBody(body).filter((block) => {
    if (block.type !== "paragraph") return true;
    const text = block.parts.map((p) => (typeof p === "string" ? p : p.text)).join("");
    if (PLACEHOLDER.test(text.trim())) {
      pending.push(text.trim());
      return false;
    }
    return true;
  });

  // Une section vide (titre suivi d'un autre titre ou de la fin) disparaît.
  const blocks = kept.filter((block, i) => block.type !== "heading" || (kept[i + 1] !== undefined && kept[i + 1].type !== "heading"));

  if (pending.length > 0) {
    console.warn(`[contenu] content/pages/${slug}.md : ${pending.length} passage(s) à compléter, non affichés : ${pending.join(" · ")}`);
  }
  return { title: titleMatch[1].trim(), blocks };
}
