import "server-only";

import { readFileSync, readdirSync } from "fs";
import path from "path";

import { activityLabel, type Activity } from "@/components/ui/Tag";

/**
 * Contenu des pages rituels, éditable sans toucher au code (US mobile,
 * 2026-08-21) : un fichier Markdown par rituel, une seule fois par mois
 * environ — pas assez de volume pour justifier un CMS externe (Notion
 * envisagé puis écarté : quatrième sous-traitant, URLs d'images qui
 * expirent, pour deux pages). Éditable depuis l'éditeur web de GitHub
 * (glisser-déposer, pas de terminal) — voir content/rituels/README.md,
 * écrit pour la personne qui édite, pas pour un développeur.
 *
 * Format volontairement restreint (pas de gras/liens/listes) : un
 * analyseur maison plutôt qu'une dépendance Markdown, même logique que
 * lib/agenda/source.ts (CSV fait main) — le vocabulaire de contenu réel
 * (titre, paragraphes, photos) ne justifie pas d'importer un moteur
 * Markdown complet pour le couvrir.
 */

const CONTENT_DIR = path.join(process.cwd(), "content", "rituels");

/**
 * Deux sortes de fiches (2026-12-23) :
 * - « rendez-vous » : jour et heure fixes (social run du mercredi, piste du
 *   lundi, soirées). Une sortie datée du tableur qui tombe ce jour-là, dans la
 *   même activité, affiche cette fiche (findRitualForEvent).
 * - « type » : pas d'horaire fixe (trail, vélo). La fiche dit ce qu'est la
 *   sortie en général — lieux habituels, distances courantes, matériel — et
 *   renvoie au planning pour les dates. Elle NE remplace JAMAIS la page d'une
 *   sortie datée : celle-ci garde ses informations du tableur (« 11 km 400 d+
 *   Faron »), qu'une fiche générale effacerait.
 */
export type RitualKind = "rendez-vous" | "type";

export interface RitualFrontmatter {
  slug: string;
  kind: RitualKind;
  /** Rang dans la liste /rituels (1 en premier). Sans rang : en fin de liste. */
  order: number;
  /**
   * `listed: non` (2026-12-23) : la fiche sort des LISTES — /rituels et
   * l'accueil — mais sa page /rituels/… répond toujours (liens partagés), et
   * elle reste la fiche de ses sorties datées. Pour les soirées Hybride.
   */
  listed: boolean;
  /** Public, affiché dès la carte de la liste, ex. « Réservé aux femmes ». */
  audience: string | null;
  /**
   * Tarif, pour une séance PAYANTE (2026-12-23, pilates : « 15 €, pause
   * gourmande comprise »). Affiché dès la carte de la liste : les autres sorties sont
   * gratuites, une séance payante ne doit pas se découvrir en cliquant.
   */
  price: string | null;
  /**
   * Rattachement aux sorties datées PAR LEUR TITRE, ex. « pink rox | danse
   * fit | ac events » : une sortie du tableur dont le titre contient l'un de
   * ces mots est une occurrence de la fiche. Remplace le rattachement par jour
   * de la semaine — indispensable quand l'activité est partagée avec d'autres
   * sorties (« événement communautaire » : volley, Roq Festival…).
   */
  matchTitle: string[];
  title: string;
  /** L'une des neuf activités, ou null (fiche sans pastille : les soirées). */
  activity: Activity | null;
  day: string;
  time: string;
  level: string;
  /** Ex. "15 personnes maximum" — absent pour les rituels sans plafond fixe. */
  capacity: string | null;
  meetingPoint: string;
  mapsUrl: string | null;
  coach: string | null;
  /** Nom de fichier sous public/photos/ (pas de sous-dossier — même convention à plat que le
      reste du site, préfixée par rituel : piste-hero.jpg, run-chill-hero.jpg…). Vignette de
      liste ET photo d'en-tête de page. */
  photo: string | null;
  photoAlt: string;
  /**
   * Phrase affichée dans Google et dans les aperçus de lien (WhatsApp). Facultative :
   * sans elle, elle est fabriquée à partir du jour, de l'horaire, du niveau et du point
   * de rendez-vous — ce qui suffit pour un rituel à heure et lieu fixes. À renseigner
   * quand ce gabarit sonne faux, par exemple si plusieurs champs valent « variable ».
   */
  metaDescription: string | null;

  /* --- Fiche de sortie (2026-12-23). Tous facultatifs : un champ absent
         n'affiche rien, jamais un « à venir ». --- */
  /** Allures proposées, ex. « 5'45 · 6'20 au kilomètre ». Remplace « Niveau » à l'affichage quand il est là. */
  paces: string | null;
  /** Ouverture des inscriptions, ex. « Le dimanche à 18h, pour la semaine suivante ». */
  registration: string | null;
  /** Photo de l'endroit exact du rendez-vous (public/photos/) et son texte alternatif. */
  meetingPhoto: string | null;
  meetingPhotoAlt: string;
  /** Tracé du parcours en IMAGE statique (public/photos/) — jamais un lecteur Strava (cookies tiers). */
  routeImage: string | null;
  routeAlt: string;
  distance: string | null;
  /** Dénivelé positif, ex. « 80 m de D+ ». */
  elevation: string | null;
  /** Où se passe l'after, ex. « Bar ou plage au Mourillon ». */
  after: string | null;
  /** L'after a-t-il lieu à chaque fois ? `null` quand le champ n'est pas renseigné. */
  afterSystematic: boolean | null;
  /** Fiches « type » : listes séparées par « | » dans le fichier. */
  usualPlaces: string[];
  usualDistances: string[];
  gear: string[];
}

/** Segment de paragraphe : texte brut, ou lien `[texte](url)`. */
export type RitualInline = string | { text: string; href: string };

export type RitualBlock =
  | { type: "heading"; text: string }
  | { type: "paragraph"; parts: RitualInline[] }
  | { type: "image"; src: string; alt: string };

export interface RitualContent {
  frontmatter: RitualFrontmatter;
  blocks: RitualBlock[];
}

// `activity` n'est plus obligatoire (2026-12-23) : une fiche sans activité des
// neuf (les soirées) répond toujours, sans pastille.
const REQUIRED_FIELDS = ["title", "day", "time", "level", "meetingPoint"] as const;

/**
 * Passages « [À COMPLÉTER …] » / « [À CHOISIR …] » : jamais affichés. Dans
 * l'en-tête, la valeur compte comme vide ; dans le texte, le paragraphe est
 * retiré, et une section qui n'a plus rien disparaît avec son titre. Le texte
 * apparaît de lui-même dès qu'il est écrit.
 */
export const PLACEHOLDER = /^\[À (COMPLÉTER|CHOISIR)/i;

/** Retire les paragraphes « à compléter », puis les titres de section restés vides. */
export function dropPlaceholders(blocks: RitualBlock[]): { blocks: RitualBlock[]; pending: string[] } {
  const pending: string[] = [];
  const kept = blocks.filter((block) => {
    if (block.type !== "paragraph") return true;
    const text = block.parts.map((p) => (typeof p === "string" ? p : p.text)).join("").trim();
    if (PLACEHOLDER.test(text)) {
      pending.push(text);
      return false;
    }
    return true;
  });
  return { blocks: kept.filter((b, i) => b.type !== "heading" || (kept[i + 1] !== undefined && kept[i + 1].type !== "heading")), pending };
}

/** Minuscules, sans accents ni apostrophes : « Soirée d’hybride » → « soiree d hybride ». */
const fold = (t: string) =>
  t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/['\u2019]/g, " ").replace(/\s+/g, " ").trim();

/** Activité d'une fiche : l'une des neuf, ou null (champ vide ou inconnu, avec avertissement). */
function ritualActivity(slug: string, raw: string | undefined): Activity | null {
  const v = (raw ?? "").trim();
  if (!v) return null;
  if ((Object.keys(activityLabel) as string[]).includes(v)) return v as Activity;
  console.warn(`[contenu] content/rituels/${slug}.md : activité « ${v} » hors des neuf catégories — fiche affichée sans pastille.`);
  return null;
}

/** « a | b | c » → ["a", "b", "c"], vide → []. */
const list = (raw: string | undefined) =>
  (raw ?? "")
    .split("|")
    .map((s) => s.trim())
    .filter(Boolean);

/** « oui » / « non » (casse et accents ignorés), sinon null. */
function yesNo(raw: string | undefined): boolean | null {
  const v = (raw ?? "").trim().toLowerCase();
  if (v === "oui") return true;
  if (v === "non") return false;
  return null;
}

function parseFrontmatter(raw: string): { data: Record<string, string>; body: string } {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(raw);
  if (!match) throw new Error("Fichier rituel sans en-tête --- ... --- : voir content/rituels/README.md pour le format attendu.");
  const [, frontmatterBlock, body] = match;
  const data: Record<string, string> = {};
  for (const line of frontmatterBlock.split(/\r?\n/)) {
    if (!line.trim()) continue;
    // « # … » : commentaire, pour expliquer un réglage dans le fichier même.
    if (line.trim().startsWith("#")) continue;
    const separatorIndex = line.indexOf(":");
    if (separatorIndex === -1) continue;
    const key = line.slice(0, separatorIndex).trim();
    let value = line.slice(separatorIndex + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    data[key] = value;
  }
  return { data, body };
}

const LINK_PATTERN = /\[([^\]]+)\]\(([^)]+)\)/g;

/** Coupe un paragraphe en segments texte / lien à chaque occurrence de `[texte](url)`. */
function parseInline(text: string): RitualInline[] {
  const parts: RitualInline[] = [];
  let lastIndex = 0;
  for (const match of text.matchAll(LINK_PATTERN)) {
    if (match.index > lastIndex) parts.push(text.slice(lastIndex, match.index));
    parts.push({ text: match[1], href: match[2] });
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < text.length) parts.push(text.slice(lastIndex));
  return parts;
}

/** Paragraphes séparés par une ligne vide — une ligne "## Titre" devient un sous-titre, une ligne "![alt](fichier.jpg)" devient une photo, "[texte](url)" dans un paragraphe devient un lien. Partagé avec les pages de contenu (lib/pages/content.ts). */
export function parseBody(body: string): RitualBlock[] {
  const blocks: RitualBlock[] = [];
  for (const rawBlock of body.trim().split(/\r?\n\s*\r?\n/)) {
    const line = rawBlock.trim();
    if (!line) continue;
    if (line.startsWith("## ")) {
      blocks.push({ type: "heading", text: line.slice(3).trim() });
      continue;
    }
    // « # Titre » : le titre vient de l'en-tête (ou de la page), pas du texte.
    if (line.startsWith("# ")) continue;
    const imageMatch = /^!\[([^\]]*)\]\(([^)]+)\)$/.exec(line);
    if (imageMatch) {
      blocks.push({ type: "image", alt: imageMatch[1], src: imageMatch[2] });
      continue;
    }
    blocks.push({ type: "paragraph", parts: parseInline(line) });
  }
  return blocks;
}

function loadRitual(slug: string): RitualContent {
  const raw = readFileSync(path.join(CONTENT_DIR, `${slug}.md`), "utf-8");
  const { data: rawData, body } = parseFrontmatter(raw);
  // Valeurs « [À COMPLÉTER] » de l'en-tête : vides.
  const data = Object.fromEntries(Object.entries(rawData).map(([k, v]) => [k, PLACEHOLDER.test(v) ? "" : v]));
  const missing = REQUIRED_FIELDS.filter((field) => !data[field]);
  if (missing.length > 0) {
    throw new Error(`content/rituels/${slug}.md : champ(s) obligatoire(s) manquant(s) dans l'en-tête : ${missing.join(", ")}.`);
  }
  const kind: RitualKind = data.kind === "type" ? "type" : "rendez-vous";
  if (data.kind && data.kind !== "type" && data.kind !== "rendez-vous") {
    throw new Error(`content/rituels/${slug}.md : « kind: ${data.kind} » inconnu — « rendez-vous » ou « type ».`);
  }
  const order = Number.parseInt(data.order ?? "", 10);
  const frontmatter: RitualFrontmatter = {
    slug,
    kind,
    order: Number.isFinite(order) ? order : 999,
    listed: yesNo(data.listed) !== false,
    audience: data.audience || null,
    price: data.price || null,
    matchTitle: list(data.matchTitle).map(fold),
    title: data.title,
    activity: ritualActivity(slug, data.activity),
    day: data.day,
    time: data.time,
    level: data.level,
    capacity: data.capacity || null,
    meetingPoint: data.meetingPoint,
    mapsUrl: data.mapsUrl || null,
    coach: data.coach || null,
    photo: data.photo || null,
    photoAlt: data.photoAlt || "",
    metaDescription: data.metaDescription || null,
    paces: data.paces || null,
    registration: data.registration || null,
    meetingPhoto: data.meetingPhoto || null,
    meetingPhotoAlt: data.meetingPhotoAlt || "",
    routeImage: data.routeImage || null,
    routeAlt: data.routeAlt || "",
    distance: data.distance || null,
    elevation: data.elevation || null,
    after: data.after || null,
    afterSystematic: yesNo(data.afterSystematic),
    usualPlaces: list(data.usualPlaces),
    usualDistances: list(data.usualDistances),
    gear: list(data.gear),
  };
  const { blocks, pending } = dropPlaceholders(parseBody(body));
  if (pending.length > 0) console.warn(`[contenu] content/rituels/${slug}.md : ${pending.length} passage(s) à compléter, non affichés.`);
  return { frontmatter, blocks };
}

/** Toutes les fiches, dans l'ordre de la liste /rituels (champ `order`). */
export function getAllRituals(): RitualContent[] {
  return readdirSync(CONTENT_DIR)
    .filter((file) => file.endsWith(".md") && file.toLowerCase() !== "readme.md")
    .map((file) => loadRitual(file.replace(/\.md$/, "")))
    .sort((a, b) => a.frontmatter.order - b.frontmatter.order || a.frontmatter.slug.localeCompare(b.frontmatter.slug));
}

/** Les fiches de /rituels : toutes, sauf celles marquées `listed: non`. */
export function getListedRituals(): RitualContent[] {
  return getAllRituals().filter((r) => r.frontmatter.listed);
}

/** Les fiches qui peuvent être la fiche d'une sortie datée : les rendez-vous. */
function getRendezVousRituals(): RitualContent[] {
  return getAllRituals().filter((r) => r.frontmatter.kind === "rendez-vous");
}

/**
 * « Ce qui revient chaque semaine » (accueil, planning en attente, 404 d'une
 * sortie) : les rendez-vous listés dont le jour est un JOUR DE LA SEMAINE.
 * Hors de cette liste : les fiches « type » (trail, vélo), celles marquées
 * `listed: non` (soirées), et les rendez-vous mensuels (« Une fois par mois » :
 * AC Events).
 */
export function getWeeklyRituals(): RitualContent[] {
  return getRendezVousRituals().filter((r) => r.frontmatter.listed && WEEKDAYS.some((d) => r.frontmatter.day.toLowerCase().includes(d)));
}

export function getRitualBySlug(slug: string): RitualContent | null {
  try {
    return loadRitual(slug);
  } catch {
    return null;
  }
}

/**
 * La fiche « type » d'une activité (trail, vélo) — ou null. Sert à proposer,
 * depuis la page d'une sortie datée, un lien « Tout savoir sur… » sans que la
 * fiche ne remplace les informations du tableur.
 */
export function findTypeRitual(activity: Activity): RitualContent | null {
  return getAllRituals().find((r) => r.frontmatter.kind === "type" && r.frontmatter.activity === activity) ?? null;
}

const WEEKDAYS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];

/**
 * Le rituel dont une sortie du tableur est une occurrence — ou null.
 *
 * C'est ce qui donne une description à une sortie récurrente SANS RIEN SAISIR :
 * la séance de piste du lundi 7 septembre affiche les infos pratiques du tableur
 * et renvoie vers « La piste du lundi », écrite une fois pour toutes (décision du
 * 2026-09-04 — la colonne Détails du tableur est restée vide un mois entier,
 * taper de la prose sur un téléphone ne se fait pas).
 *
 * Correspondance sur l'activité ET le jour de la semaine, jamais sur l'activité
 * seule : une séance de piste un jeudi n'est pas « la piste du lundi », et mieux
 * vaut ne rien afficher qu'un lien faux. Le jour vient du champ `day:` du rituel,
 * du texte libre — quand il ne nomme pas un jour de la semaine (« Dernier
 * week-end du mois », pour les soirées), l'activité suffit à trancher, ce rituel
 * n'ayant de toute façon pas de jour fixe.
 */
export function findRitualForEvent(event: { activity: Activity | null; startsAtIso: string; title?: string | null }): RitualContent | null {
  // Jour calculé en heure de Paris : une sortie à 23h ne doit pas basculer sur le
  // jour suivant, ce qui la ferait rater « son » rituel.
  const parisWeekday = new Intl.DateTimeFormat("fr-FR", { weekday: "long", timeZone: "Europe/Paris" })
    .format(new Date(event.startsAtIso))
    .toLowerCase();

  // Fiches « type » exclues : elles remplaceraient les infos du tableur de
  // chaque sortie trail ou vélo par une description générale. Les fiches
  // non listées (soirées) restent la fiche de leurs sorties.
  const title = fold(event.title ?? "");
  for (const ritual of getRendezVousRituals()) {
    // Rattachement par le titre quand la fiche le demande (AC Events) — quelle
    // que soit l'activité de la sortie : une même fiche couvre Danse Fit et
    // Pink Rox, deux activités distinctes depuis le 2026-12-23.
    if (ritual.frontmatter.matchTitle.length > 0) {
      if (ritual.frontmatter.matchTitle.some((t) => title.includes(t))) return ritual;
      continue;
    }
    if (ritual.frontmatter.activity !== event.activity) continue;
    const ritualDay = ritual.frontmatter.day.toLowerCase();
    const namedDay = WEEKDAYS.find((d) => ritualDay.includes(d));
    if (!namedDay || namedDay === parisWeekday) return ritual;
  }
  return null;
}
