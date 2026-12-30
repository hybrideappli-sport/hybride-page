import "server-only";

import { getAgendaEvents } from "@/lib/agenda/source";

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

/**
 * POP-UP RATTACHÉ À UNE SORTIE DU PLANNING (2026-12-30, client : « fais
 * autrement, un petit pop-up »). Utilisé quand l'onglet « Annonce » n'a
 * aucune ligne active — ou n'est pas publié. Le texte est écrit ici ; le LIEN
 * est celui de la sortie dans le tableur (colonne « URL Luma »), et le pop-up
 * disparaît au début de la sortie. Changer le lien au planning suffit.
 *
 * Pour l'arrêter avant : vider ce tableau. Pour une autre sortie : changer
 * `eventSlug` (l'adresse de sa page, /club/toulon/sorties/…) et l'`id`.
 */
const EVENT_ANNONCES: { id: string; eventSlug: string; title: string; text: string; buttonLabel: string }[] = [
  {
    id: "roq-recensement-2027",
    eventSlug: "2027-06-05-roq-festival",
    title: "ROQ Festival, le 5 juin",
    text: "Tu viens courir avec le club à La Roquebrussanne ? Dis-le-nous pour qu\u2019on s\u2019organise.",
    buttonLabel: "Je participe",
  },
];

async function eventAnnonce(): Promise<Annonce | null> {
  if (EVENT_ANNONCES.length === 0) return null;
  const events = await getAgendaEvents();
  for (const a of EVENT_ANNONCES) {
    const event = events.find((e) => e.slug === a.eventSlug);
    if (!event) continue;
    return {
      id: a.id,
      title: a.title,
      text: a.text,
      // Sans lien d'inscription au planning : vers la page de la sortie.
      button: { label: a.buttonLabel, href: event.lumaUrl ?? `/club/toulon/sorties/${event.slug}` },
      endsAtIso: event.startsAtIso,
    };
  }
  return null;
}

/** L'annonce de l'onglet, sinon celle d'une sortie (EVENT_ANNONCES), sinon `null`. */
export async function getActiveAnnonce(): Promise<Annonce | null> {
  return (await getSheetAnnonce()) ?? (await eventAnnonce().catch(() => null));
}

/** L'annonce de l'onglet « Annonce », ou `null` (onglet absent, aucune ligne active, tableur injoignable). */
async function getSheetAnnonce(): Promise<Annonce | null> {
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
