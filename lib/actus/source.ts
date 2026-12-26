import "server-only";

import {
  ACTUS_TAB_NAME,
  getPublishedTabs,
  isPublishedStatus,
  isTab,
  parisWallClockToIso,
  REVALIDATE_SECONDS,
  sheetCsvUrl,
  sheetRows,
  slugify,
} from "@/lib/sheet/published";

/**
 * Actus du club — onglet « Actus » du tableur de l'agenda (2026-12-09, demande
 * du client : publier une actu sans passer par le code).
 *
 * Colonnes, dans n'importe quel ordre (lues par leur nom d'en-tête) :
 * Statut | Date | Titre | Texte | Photo | Lien | Texte du lien | Date de fin
 *
 * - Statut : « publiée » seule, comme l'agenda (isPublishedStatus).
 * - Date : jour de publication, AAAA-MM-JJ ou JJ/MM/AAAA. Une date à venir
 *   PROGRAMME l'actu : invisible — page comprise — avant ce jour à 0h, Paris.
 * - Titre, Texte : obligatoires. Un retour à la ligne dans la cellule = un
 *   paragraphe. Texte brut : ni HTML ni mise en forme.
 * - Photo : chemin d'un fichier de public/photos/ (« actus/roqfestival.jpg »,
 *   « shop/duo-rochers.jpg »). Le nom seul suffit s'il est unique
 *   (« roqfestival.jpg ») : il est cherché dans les sous-dossiers — les
 *   photos ont été rangées par dossier le 2026-12-25, et les lignes déjà
 *   saisies ne cassent pas. Pas d'URL externe — décision du 2026-12-09 :
 *   liens Instagram/Facebook signés qui expirent, partages Drive qui ne sont
 *   pas des images, IP des visiteurs envoyée à un tiers, quota d'optimisation
 *   Vercel. Fichier inconnu = actu sans photo, signalée dans les logs.
 * - Lien : `https://…` ou une page du site (`/club/toulon/…`).
 * - Texte du lien : libellé du bouton, « En savoir plus » s'il est vide.
 * - Date de fin : dernier jour d'affichage, INCLUS (jusqu'à 23h59, Paris).
 *
 * EXPIRATION : calculée à la requête (les pages appellent `connection()`), pas
 * au build — l'actu quitte l'accueil et la liste dès minuit, au délai de
 * relecture du tableur près (5 min). Sa page reste en ligne, marquée
 * « Terminé », sans bouton et hors de Google : un lien déjà partagé en story ne
 * tombe pas sur une 404.
 */
export interface Actu {
  /** `2026-12-09-concours-on` : date de publication puis titre. Change si le titre change. */
  slug: string;
  title: string;
  paragraphs: string[];
  /** Début du jour de publication, Paris. */
  publishedAtIso: string;
  /** Minuit à la FIN du dernier jour d'affichage, Paris. `null` = sans fin. */
  endsAtIso: string | null;
  /** `/photos/…`, fichier vérifié au build ; `null` sinon. */
  photoSrc: string | null;
  link: { href: string; label: string; external: boolean } | null;
}

const DEFAULT_LINK_LABEL = "En savoir plus";

/** Liste figée au build par next.config.ts (`env.ACTUS_PHOTOS`). */
const KNOWN_PHOTOS: ReadonlySet<string> = new Set(JSON.parse(process.env.ACTUS_PHOTOS ?? "[]") as string[]);

/**
 * « 2026-12-09 » ou « 09/12/2026 » → « 2026-12-09 ». Tolérance sur la forme
 * seulement : Sheets réécrit une date tapée selon le format de la cellule, et
 * l'onglet est neuf. Une date impossible (31/02) reste rejetée.
 */
function normalizeDate(raw: string): string | null {
  const v = raw.trim();
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(v);
  const fr = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(v);
  const parts = iso ? [iso[1], iso[2], iso[3]] : fr ? [fr[3], fr[2], fr[1]] : null;
  if (!parts) return null;
  const [y, m, d] = parts;
  const date = new Date(Date.UTC(+y, +m - 1, +d));
  if (date.getUTCMonth() !== +m - 1 || date.getUTCDate() !== +d) return null;
  return date.toISOString().slice(0, 10);
}

/** Jour suivant, sur le calendrier seul (« 2026-12-31 » → « 2027-01-01 »). */
function nextDay(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10);
}

function parseLink(rawHref: string, rawLabel: string, warn: (msg: string) => void): Actu["link"] {
  const href = rawHref.trim();
  if (!href) return null;
  const label = rawLabel.trim() || DEFAULT_LINK_LABEL;
  // Interne : un chemin du site. `//hote` serait une adresse externe déguisée.
  if (href.startsWith("/") && !href.startsWith("//")) return { href, label, external: false };
  try {
    const url = new URL(href);
    if (url.protocol === "https:") return { href: url.toString(), label, external: true };
  } catch {
    /* signalé ci-dessous */
  }
  warn(`lien ignoré ("${href}") : il doit commencer par https:// ou par / (une page du site)`);
  return null;
}

function parsePhoto(raw: string, warn: (msg: string) => void): string | null {
  // « /photos/x.jpg » et « photos/x.jpg » acceptés : on recopie souvent le chemin entier.
  const name = raw.trim().replace(/^\/?(?:public\/)?photos\//, "");
  if (!name) return null;
  if (KNOWN_PHOTOS.has(name)) return `/photos/${name}`;
  // Nom seul (« roqfestival.jpg ») : retrouvé dans un sous-dossier s'il n'y en a qu'un.
  if (!name.includes("/")) {
    const matches = [...KNOWN_PHOTOS].filter((p) => p.endsWith(`/${name}`));
    if (matches.length === 1) return `/photos/${matches[0]}`;
    if (matches.length > 1) {
      warn(`photo « ${name} » présente dans plusieurs dossiers (${matches.join(", ")}) : écrire le chemin complet, actu publiée sans photo`);
      return null;
    }
  }
  warn(`photo « ${name} » introuvable dans public/photos/, actu publiée sans photo`);
  return null;
}

/**
 * Espace avant « : ; ! ? » et à l'intérieur des guillemets rendue INSÉCABLE.
 * Le tableur ne sait pas la saisir : à 375px, « Nouveau partenaire : Terre de
 * Running » renvoyait le deux-points seul en tête de ligne (2026-12-09).
 */
function frenchSpacing(text: string): string {
  return text
    .replace(/ +([:;!?»])/g, "\u00A0$1")
    .replace(/« +/g, "«\u00A0")
    .replace(/(\d) +%/g, "$1\u00A0%");
}

function parseRow(row: Record<string, string>, warn: (msg: string) => void): Actu | null {
  if (!isPublishedStatus(row["Statut"])) return null;

  const title = frenchSpacing(row["Titre"]?.trim() ?? "");
  const paragraphs = (row["Texte"] ?? "")
    .split("\n")
    .map((p) => frenchSpacing(p.trim()))
    .filter(Boolean);
  const rawDate = row["Date"]?.trim() ?? "";
  if (!title || paragraphs.length === 0 || !rawDate) {
    const missing = [!rawDate && "Date", !title && "Titre", paragraphs.length === 0 && "Texte"].filter(Boolean);
    warn(`${missing.join(", ")} manquant, ignorée`);
    return null;
  }

  const date = normalizeDate(rawDate);
  const publishedAtIso = date ? parisWallClockToIso(date, "00:00") : null;
  if (!date || !publishedAtIso) {
    warn(`date illisible ("${rawDate}"), ignorée — format attendu 2026-12-09 ou 09/12/2026`);
    return null;
  }

  let endsAtIso: string | null = null;
  const rawEnd = row["Date de fin"]?.trim() ?? "";
  if (rawEnd) {
    const end = normalizeDate(rawEnd);
    if (!end) {
      // Pas de repli « sans fin » : un concours terminé resterait en ligne.
      warn(`date de fin illisible ("${rawEnd}"), ignorée — format attendu 2026-12-15 ou 15/12/2026`);
      return null;
    }
    if (end < date) {
      warn(`date de fin (${end}) antérieure à la date (${date}), ignorée`);
      return null;
    }
    endsAtIso = parisWallClockToIso(nextDay(end), "00:00");
  }

  return {
    slug: `${date}-${slugify(title.replace(/\u00A0/g, " "))}`,
    title,
    paragraphs,
    publishedAtIso,
    endsAtIso,
    photoSrc: parsePhoto(row["Photo"] ?? "", warn),
    link: parseLink(row["Lien"] ?? "", row["Texte du lien"] ?? "", warn),
  };
}

/** Le CSV de l'onglet → ses actus publiées, dans l'ordre du tableur, adresses uniques. */
function parseSheet(csvText: string): Actu[] {
  const actus: Actu[] = [];
  const firstRowBySlug = new Map<string, number>();
  const seen = new Map<string, number>();
  for (const { row, rowNumber } of sheetRows(csvText)) {
    const actu = parseRow(row, (msg) => console.warn(`[actus] onglet ${ACTUS_TAB_NAME}, ligne ${rowNumber} : ${msg}`));
    if (!actu) continue;
    // Même jour, même titre = même adresse : la seconde serait inatteignable.
    // Suffixe « -2 », « -3 » dans l'ordre du tableur, signalé — même règle que
    // l'agenda (finalizeEvents, lib/agenda/source.ts).
    const baseSlug = actu.slug;
    const count = (seen.get(baseSlug) ?? 0) + 1;
    seen.set(baseSlug, count);
    if (count === 1) {
      firstRowBySlug.set(baseSlug, rowNumber);
    } else {
      actu.slug = `${baseSlug}-${count}`;
      console.warn(
        `[actus] adresse « ${baseSlug} » produite par deux actus (lignes ${firstRowBySlug.get(baseSlug)} et ${rowNumber}) : ` +
          `les deux sont gardées, la ligne ${rowNumber} servie à « ${actu.slug} »`,
      );
    }
    actus.push(actu);
  }
  return actus;
}

/** Repli sur la dernière lecture réussie si le tableur ne répond pas — même limite que l'agenda (ADR-010 §2). */
let lastKnownGood: Actu[] = [];

/**
 * Toutes les actus publiées, programmées et terminées comprises, de la plus
 * récente à la plus ancienne. Filtrer avec isLive / isVisible, à la requête.
 */
export async function getAllActus(): Promise<Actu[]> {
  try {
    const tab = (await getPublishedTabs("actus")).find((t) => isTab(t.name, ACTUS_TAB_NAME));
    // Onglet pas encore créé : état normal, pas une panne.
    if (!tab) return [];
    const response = await fetch(sheetCsvUrl(tab.gid), { next: { revalidate: REVALIDATE_SECONDS } });
    if (!response.ok) throw new Error(`onglet ${tab.name} : HTTP ${response.status}`);
    // Tri stable : à date égale, l'ordre du tableur.
    const actus = parseSheet(await response.text()).sort((a, b) => b.publishedAtIso.localeCompare(a.publishedAtIso));
    lastKnownGood = actus;
    return actus;
  } catch (err) {
    console.error("[actus] lecture du tableur échouée, repli sur la dernière version connue", err);
    return lastKnownGood;
  }
}

/** Publiée (date atteinte) — page accessible, terminée ou non. */
export const isVisible = (actu: Actu, now: Date) => new Date(actu.publishedAtIso).getTime() <= now.getTime();

/** Terminée : sa date de fin est passée. */
export const isEnded = (actu: Actu, now: Date) => actu.endsAtIso !== null && now.getTime() >= new Date(actu.endsAtIso).getTime();

/** En cours : affichée sur l'accueil et dans la liste. */
export const isLive = (actu: Actu, now: Date) => isVisible(actu, now) && !isEnded(actu, now);

/**
 * Date de publication (colonne « Date ») de l'actu publiée la plus récente,
 * programmées comprises, « Date de fin » ignorée — `null` s'il n'y en a aucune
 * ou si le tableur est injoignable. Sert à la pastille de la nav : la date
 * SEULE, aucune comparaison à l'horloge ici (voir lib/use-recent.ts).
 */
export async function getLatestActuIso(): Promise<string | null> {
  try {
    // getAllActus trie déjà de la plus récente à la plus ancienne.
    return (await getAllActus())[0]?.publishedAtIso ?? null;
  } catch {
    return null;
  }
}
