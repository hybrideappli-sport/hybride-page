import "server-only";

import { readFileSync } from "node:fs";
import path from "node:path";

import { ANNONCE_TAB_NAME, getPublishedTabs, isTab, nextDay, normalizeDate, parisWallClockToIso, REVALIDATE_SECONDS, sheetCsvUrl, sheetRows } from "@/lib/sheet/published";

/**
 * Bandeau d'annonce (2026-12-30) — onglet « Annonce » du tableur, pour
 * annoncer quelque chose sans passer par le code.
 *
 * Colonnes, dans n'importe quel ordre (lues par leur nom d'en-tête) :
 * id | actif | titre | texte | libelle_bouton | lien | date_fin
 *
 * - UNE SEULE annonce : la première ligne dont `actif` vaut « OUI ».
 * - `id` : obligatoire. C'est lui qui retient la fermeture chez le visiteur
 *   (`annonce-<id>`) : CHANGER D'ID = l'annonce réapparaît chez tout le monde.
 *   Garder le même id en corrigeant une faute = elle reste fermée chez ceux
 *   qui l'ont fermée.
 * - `titre` et `texte` : au moins l'un des deux.
 * - `lien` : `https://…` ou une page du site (`/club/toulon/…`). Sans lien,
 *   pas de bouton. `libelle_bouton` vide : « En savoir plus ».
 * - `date_fin` : dernier jour d'affichage, INCLUS (jusqu'à 23h59, Paris),
 *   AAAA-MM-JJ ou JJ/MM/AAAA. Vide = sans fin.
 *
 * Aucune comparaison à l'horloge ici : la fin se décide dans le navigateur
 * (components/club/AnnonceBanner.tsx), pas au rendu serveur mis en cache.
 */
export interface Annonce {
  id: string;
  title: string;
  text: string;
  button: { label: string; href: string } | null;
  /** Minuit à la FIN du dernier jour, Paris. `null` = sans fin. */
  endsAtIso: string | null;
}

const DEFAULT_BUTTON_LABEL = "En savoir plus";

function parseLink(raw: string): string | null {
  const href = raw.trim();
  if (!href) return null;
  if (href.startsWith("/") && !href.startsWith("//")) return href;
  try {
    const url = new URL(href);
    if (url.protocol === "https:") return url.toString();
  } catch {
    /* signalé par l'appelant */
  }
  return null;
}

/**
 * ANNONCE DE TEST, en développement seulement (même principe que
 * AGENDA_FIXTURE, lib/agenda/source.ts) :
 *
 *   ANNONCE_FIXTURE=fixtures/annonce/exemple.csv pnpm dev
 *
 * Ignorée dès que NODE_ENV vaut « production » (build, Vercel).
 */
async function readCsv(): Promise<string | null> {
  const fixture = process.env.ANNONCE_FIXTURE;
  if (fixture && process.env.NODE_ENV !== "production") {
    console.warn(`[annonce] ANNONCE DE TEST : ${fixture} (le tableur n'est pas lu)`);
    return readFileSync(path.resolve(process.cwd(), fixture), "utf-8");
  }
  const tab = (await getPublishedTabs("annonce")).find((t) => isTab(t.name, ANNONCE_TAB_NAME));
  if (!tab) return null;
  const response = await fetch(sheetCsvUrl(tab.gid), { next: { revalidate: REVALIDATE_SECONDS } });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.text();
}

/** L'annonce active, ou `null` (onglet absent, aucune ligne active, tableur injoignable). */
export async function getActiveAnnonce(): Promise<Annonce | null> {
  try {
    const csv = await readCsv();
    if (csv === null) return null;
    for (const { row, rowNumber } of sheetRows(csv)) {
      if ((row["actif"] ?? "").trim().toUpperCase() !== "OUI") continue;
      const warn = (msg: string) => console.warn(`[annonce] onglet ${ANNONCE_TAB_NAME}, ligne ${rowNumber} : ${msg}`);
      // Apostrophe droite du clavier → typographique, comme le reste du site.
      const typo = (s: string | undefined) => (s ?? "").trim().replace(/'/g, "\u2019");
      const id = (row["id"] ?? "").trim();
      const title = typo(row["titre"]);
      const text = typo(row["texte"]);
      if (!id || (!title && !text)) {
        warn("id, ou titre et texte, manquants : annonce ignorée");
        return null;
      }
      let endsAtIso: string | null = null;
      const rawEnd = (row["date_fin"] ?? "").trim();
      if (rawEnd) {
        const end = normalizeDate(rawEnd);
        if (!end) {
          // Pas de repli « sans fin » : une annonce périmée resterait affichée.
          warn(`date_fin illisible (« ${rawEnd} ») : annonce ignorée — format 2027-01-15 ou 15/01/2027`);
          return null;
        }
        endsAtIso = parisWallClockToIso(nextDay(end), "00:00");
      }
      const rawLink = row["lien"] ?? "";
      const href = parseLink(rawLink);
      if (rawLink.trim() && !href) warn(`lien ignoré (« ${rawLink.trim()} ») : il doit commencer par https:// ou par /`);
      return {
        id,
        title,
        text,
        button: href ? { label: typo(row["libelle_bouton"]) || DEFAULT_BUTTON_LABEL, href } : null,
        endsAtIso,
      };
    }
    return null;
  } catch (err) {
    console.error("[annonce] lecture du tableur échouée, pas d'annonce", err);
    return null;
  }
}
