import "server-only";

/**
 * Lecture du tableur publié, commune à l'agenda (lib/agenda/source.ts) et aux
 * actus (lib/actus/source.ts) — extraite de l'agenda le 2026-12-09, sans
 * changement de comportement. Les deux lisent le MÊME classeur : un onglet par
 * mois pour l'agenda, l'onglet « Actus » pour les actus (voir ACTUS_TAB_NAME).
 */

/**
 * ADR-010 §2 : le tableur est la source d'autorité de l'agenda, pas Supabase
 * (schéma `club` dormant). Publié par Fichier → Partager → Publier sur le web
 * → CSV — pas l'API Sheets (aucune clé, aucun quota).
 */
export const SHEET_PUBLISHED_BASE =
  "https://docs.google.com/spreadsheets/d/e/2PACX-1vSS9gpqBxIPQmW9QG7R9S6EKctNvuTB-1KXqTJ25g4q2XEbmSDPiGeBM-jQvyqM82Wxtz5zN_oh5G10";

/**
 * TOUS LES ONGLETS, PAS SEULEMENT LE PREMIER (2026-11-03). Le client tient un
 * onglet par mois (« Octobre », « Novembre »…). L'export `pub?output=csv` ne
 * renvoie que le PREMIER onglet : tout ce qui n'était saisi que dans
 * « Novembre » — séances piste des 9, 16, 23 et 30, trail du 14, danse fit du
 * 12, soirée du 28 — manquait au planning, sans erreur nulle part.
 *
 * La liste des onglets est lue sur la page publiée (`pubhtml`), qui les nomme
 * avec leur `gid` : ajouter un onglet « Décembre » ne demande donc rien ici.
 * Si cette page devient illisible, on retombe sur le premier onglet seul — le
 * comportement d'avant, pas une page vide.
 */
export const SHEET_PUBHTML_URL = `${SHEET_PUBLISHED_BASE}/pubhtml`;
export const sheetCsvUrl = (gid: string) => `${SHEET_PUBLISHED_BASE}/pub?gid=${gid}&single=true&output=csv`;

/** Revalidation Next.js — pas de cron, aucune dépendance à un plan Vercel payant (ADR-010). */
export const REVALIDATE_SECONDS = 300;

/**
 * Nom de l'onglet des actus. Comparé sans casse ni espaces autour (isTab).
 * L'agenda l'ignore, les actus ne lisent que lui : une copie (« Copie de
 * Actus ») n'est lue par personne — pas de doublons entre onglets ici.
 */
export const ACTUS_TAB_NAME = "Actus";

/** Onglet du bandeau d'annonce (2026-12-30, lib/annonce/source.ts). Même règle que les actus. */
export const ANNONCE_TAB_NAME = "Annonce";

export const isTab = (tabName: string, expected: string) =>
  tabName.trim().normalize("NFC").toLowerCase() === expected.normalize("NFC").toLowerCase();

/**
 * Statut sur liste blanche (« publiée » seul) — pas de liste noire : une valeur
 * vide (lignes non remplies du gabarit Sheets), « brouillon » ou une faute de
 * frappe dessus sont exclues pareil, sans avertissement (état normal, pas une
 * erreur de saisie). Casse et forme Unicode ignorées (2026-11-22) : « Publiée »
 * saisi avec une majuscule a fait disparaître la sortie du 2 décembre et mis sa
 * fiche en 404. Une majuscule n'est pas un brouillon.
 */
export function isPublishedStatus(raw: string | undefined): boolean {
  return raw?.trim().normalize("NFC").toLowerCase() === "publiée";
}

/** CSV d'un onglet → ses lignes, indexées par le nom de colonne de l'en-tête. */
export function sheetRows(csvText: string): { row: Record<string, string>; rowNumber: number }[] {
  const rows = parseCsv(csvText);
  if (rows.length === 0) return [];
  const [header, ...dataRows] = rows;
  return dataRows.map((cells, i) => {
    const row: Record<string, string> = {};
    header.forEach((col, colIndex) => {
      // En-tête nettoyé : « Titre » saisi « Titre » + espace ne doit pas faire
      // disparaître toute une colonne.
      row[col.trim()] = cells[colIndex] ?? "";
    });
    return { row, rowNumber: i + 2 }; // +2 : ligne 1 = en-tête, index 0-based
  });
}

/**
 * CSV conforme RFC 4180 : champs entre guillemets, virgules, guillemets
 * échappés `""`, ET retours à la ligne à l'intérieur d'un champ.
 *
 * Ce dernier point a coûté une sortie. La version précédente découpait le texte
 * par `\n` AVANT de traiter les guillemets, en assumant que nos colonnes ne
 * contiennent que du texte court sur une ligne. Le 2026-09-07, la cellule
 * « Détails » de la sortie vélo du 13 septembre a été saisie sur plusieurs
 * lignes : la ligne du tableur s'est retrouvée coupée en morceaux, toutes les
 * colonnes situées APRÈS « Détails » sont arrivées vides (« Lieu », « Activité »),
 * et parseRow a écarté la sortie sur son contrôle d'activité manquante. Elle a
 * disparu du planning et sa page est tombée en 404 — sans erreur, juste un
 * avertissement dans les logs, et avec cinq minutes de cache pour retarder le
 * symptôme. Le tableur est saisi depuis un téléphone : une cellule sur plusieurs
 * lignes est une saisie normale, pas une anomalie à corriger à la main.
 *
 * On parcourt donc le texte caractère par caractère : hors guillemets, `\n`
 * termine la ligne ; à l'intérieur, il fait partie de la valeur.
 *
 * Effet de bord bienvenu : le numéro de ligne des avertissements de parseSheet
 * redevient exact. Il compte les lignes du TABLEUR, ce qu'une cellule
 * multiligne faisait auparavant diverger des lignes du fichier.
 */
export function parseCsv(text: string): string[][] {
  // Fins de ligne normalisées en amont (CRLF et CR isolé), y compris dans les
  // champs : une valeur multiligne ne doit pas trimballer les `\r` de l'export.
  const normalized = text.replace(/\r\n?/g, "\n");

  const rows: string[][] = [];
  let cells: string[] = [];
  let cur = "";
  let inQuotes = false;

  const endLine = () => {
    cells.push(cur);
    cur = "";
    // Ligne vide (le `\n` final du fichier, notamment) : ignorée, comme avant.
    if (!(cells.length === 1 && cells[0] === "")) rows.push(cells);
    cells = [];
  };

  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];
    if (inQuotes) {
      if (ch === '"') {
        if (normalized[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        // `\n` compris : c'est ce qui distingue cette version de la précédente.
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      cells.push(cur);
      cur = "";
    } else if (ch === "\n") {
      endLine();
    } else {
      cur += ch;
    }
  }
  // Dernière ligne quand le fichier ne finit pas par un saut de ligne.
  if (cur !== "" || cells.length > 0) endLine();

  return rows;
}

/** Décalage (ms) d'un fuseau par rapport à UTC, à un instant donné — via Intl, jamais de table DST manuelle. */
export function timeZoneOffsetMs(utcMs: number, timeZone: string): number {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone,
      hour12: false,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    })
      .formatToParts(new Date(utcMs))
      .map((p) => [p.type, p.value]),
  );
  const hour = parts.hour === "24" ? "0" : parts.hour;
  const asUtc = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +hour, +parts.minute, +parts.second);
  return asUtc - utcMs;
}

/**
 * "2026-09-06" + "19:00", lus comme heure de Paris (texte brut — ADR-010 §3,
 * jamais un type Date Sheets), vers un ISO UTC réel. Sans dépendance de
 * fuseau horaire : la marge d'erreur au voisinage immédiat d'un changement
 * d'heure (une nuit par semestre, à 2-3h du matin) est négligeable pour des
 * horaires de sortie/ouverture en journée ou en soirée.
 */
/**
 * Heure saisie à la main, donc écrite de six façons différentes dans le
 * tableur réel : « 19:00 », « 08:00 », « 8:45 », « 11H », « 19H », « 9H »
 * (relevé le 2026-08-29). Un format strict HH:MM rejetait silencieusement six
 * lignes sur dix-sept.
 *
 * Tolérance sur la FORME, jamais sur le fond : heure à un ou deux chiffres,
 * séparateur « : », « h » ou « H », minutes optionnelles (absentes = 00).
 * Une valeur hors plage (25:00, 19:70) reste rejetée — c'est une vraie faute
 * de saisie, pas une variante d'écriture.
 */
export function parseWallClockTime(raw: string): { hh: string; mi: string } | null {
  const m = /^(\d{1,2})\s*(?:[:hH]\s*(\d{1,2})?)?$/.exec(raw.trim());
  if (!m) return null;
  const hours = Number(m[1]);
  const minutes = m[2] === undefined ? 0 : Number(m[2]);
  if (hours > 23 || minutes > 59) return null;
  return { hh: String(hours).padStart(2, "0"), mi: String(minutes).padStart(2, "0") };
}

export function parisWallClockToIso(dateStr: string | undefined, timeStr: string | undefined): string | null {
  const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr?.trim() ?? "");
  const t = parseWallClockTime(timeStr ?? "");
  if (!d || !t) return null;
  const [, y, mo, day] = d;
  const { hh, mi } = t;
  const guessUtc = Date.UTC(+y, +mo - 1, +day, +hh, +mi);
  const offset = timeZoneOffsetMs(guessUtc, "Europe/Paris");
  return new Date(guessUtc - offset).toISOString();
}

/** Texte libre → segment d'URL : minuscules, sans accent, sans ponctuation. */
export function slugify(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Onglets publiés, dans l'ordre du tableur : `{name: "Novembre", pageUrl:
 * "…gid=911212406"}` dans le script de la page `pubhtml`. Repli sur le premier
 * onglet (gid 0) si la page ne se lit pas ou n'en nomme aucun.
 */
export async function getPublishedTabs(logTag: string): Promise<{ name: string; gid: string }[]> {
  const fallback = [{ name: "premier onglet", gid: "0" }];
  try {
    const response = await fetch(SHEET_PUBHTML_URL, { next: { revalidate: REVALIDATE_SECONDS } });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const html = await response.text();
    const tabs: { name: string; gid: string }[] = [];
    for (const m of html.matchAll(/name:\s*"((?:[^"\\]|\\.)*)",\s*pageUrl:\s*"[^"]*?gid=(\d+)/g)) {
      if (!tabs.some((t) => t.gid === m[2])) tabs.push({ name: m[1], gid: m[2] });
    }
    return tabs.length > 0 ? tabs : fallback;
  } catch (err) {
    console.warn(`[${logTag}] liste des onglets illisible, lecture du premier onglet seul`, err);
    return fallback;
  }
}

/**
 * « 2026-12-09 » ou « 09/12/2026 » → « 2026-12-09 ». Tolérance sur la forme
 * seulement : Sheets réécrit une date tapée selon le format de la cellule. Une date impossible (31/02) reste rejetée.
 */
export function normalizeDate(raw: string): string | null {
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
export function nextDay(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10);
}

