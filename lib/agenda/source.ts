import "server-only";

import { readFileSync } from "node:fs";
import path from "node:path";

import { activityLabel, type Activity } from "@/components/ui/Tag";
import {
  ACTUS_TAB_NAME,
  ANNONCE_TAB_NAME,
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
 * ADR-010 §2 : le tableur est la source d'autorité de l'agenda, pas Supabase
 * (schéma `club` dormant). Lecture du classeur, des onglets et des dates :
 * lib/sheet/published.ts.
 */
export interface AgendaEvent {
  /**
   * Identifiant ET adresse de la page de la sortie : « 2026-09-02-run-chill-mourillon »,
   * servi sur /club/[slug]/sorties/[eventSlug].
   *
   * La date d'abord, parce que c'est l'attribut le plus stable d'une sortie et que
   * l'URL se lit telle quelle. Construit depuis `Titre`, jamais depuis `Nom court` :
   * sinon toutes les adresses changeraient le jour où cette colonne se remplit.
   *
   * CES ADRESSES CIRCULENT DANS DES CONVERSATIONS bien après la sortie. Elles ne
   * survivent que tant que la ligne reste dans le tableur AVEC le statut « publiée » :
   * supprimer la ligne ou changer son statut casse le lien aussi sûrement l'un que
   * l'autre (décision du 2026-09-04 : on ne touche plus aux lignes passées).
   */
  slug: string;
  title: string | null;
  /**
   * Nom affiché dans une case du calendrier, où la colonne fait une cinquantaine
   * de pixels sur un téléphone. Colonne « Nom court » du tableur, facultative :
   * absente ou vide, on retombe sur `title`. Viser 12 caractères — au-delà, le
   * nom est coupé dans la case (jamais dans la fiche, qui garde `title` entier).
   */
  shortTitle: string | null;
  /** Une seule activité par sortie depuis le 2026-08-28 — voir ACTIVITY_BY_SHEET_VALUE. */
  /**
   * L'activité, parmi les neuf du club — ou `null` quand la valeur du tableur
   * n'en fait pas partie (sortie passée en « Nage en eau libre » ou « Soirée
   * Hybride », retirées le 2026-12-23). La sortie est alors CONSERVÉE : sa page
   * répond, elle s'affiche avec une pastille neutre.
   */
  activity: Activity | null;
  /** Nom affiché : celui de l'activité, ou la valeur du tableur telle qu'écrite. */
  activityLabelText: string;
  format: string | null;
  /** ISO, instant réel (converti depuis le texte brut Europe/Paris de la feuille). */
  startsAtIso: string;
  duration: string;
  details: string | null;
  /**
   * null quand la colonne « Lieu » est vide — la sortie est publiée quand même
   * (2026-09-30). Jamais remplacé par un texte ici : chaque endroit qui l'affiche
   * choisit son repli (LOCATION_PENDING sur la fiche, point de rendez-vous du
   * rituel sinon), et l'adresse de la page ne doit pas en dépendre.
   */
  location: string | null;
  level: string | null;
  /**
   * null = aucune ouverture différée : la sortie est ouverte. Les colonnes
   * "Date ouverture"/"Heure ouverture" ont été retirées du tableur le
   * 2026-08-26 (trop longues à saisir) ; le champ reste optionnel plutôt que
   * supprimé, pour que le décompte refonctionne si une date réapparaît un jour
   * sans nouvelle modification du code.
   */
  opensAtIso: string | null;
  lumaUrl: string | null;
}

/** Texte affiché à la place d'un lieu pas encore saisi dans le tableur. */
export const LOCATION_PENDING = "Lieu bientôt annoncé";

/**
 * Colonne unique « Activité » à liste déroulante, depuis le 2026-08-28 — elle
 * remplace les cinq colonnes de cases à cocher (Course/Vélo/Eau/Montagne/
 * Collectif).
 *
 * Trois raisons, la première décisive : la saisie se fait depuis un téléphone,
 * où une cellule à choisir bat huit colonnes à balayer horizontalement ; la
 * liste va s'agrandir, et une entrée de plus dans un menu déroulant ne
 * restructure pas le tableur ; et une validation de données rend la cellule
 * impossible à laisser invalide, alors qu'une ligne sans aucune case cochée
 * était jusqu'ici silencieusement ignorée.
 *
 * Clés tolérantes : on compare en minuscules sans accents, pour qu'une saisie
 * « Social Run » ou « velo » passe quand même.
 */
const ACTIVITY_BY_SHEET_VALUE: Record<string, Activity> = {
  piste: "piste",
  "social run": "social-run",
  // Ancien nom du social run (« Run chill », renommé le 2026-12-23) : toujours
  // accepté s'il est encore saisi dans le tableur.
  "run chill": "social-run",
  trail: "trail",
  velo: "velo",
  "sunset bike": "velo",
  route: "velo",
  bivouac: "bivouac",
  rando: "bivouac",
  randonnee: "bivouac",
  "rando bivouac": "bivouac",
  // Communauté (2026-12-23, ex-« communautaire ») : les deux saisies restent
  // acceptées dans le tableur.
  communaute: "communaute",
  communautaire: "communaute",
  "evenement communautaire": "communaute",
  volley: "communaute",
  // Danse Fit et Pink Rox : catégories à part depuis le code couleur du
  // 2026-12-23 (elles étaient « communautaire »).
  "danse fit": "danse-fit",
  dansefit: "danse-fit",
  // Pink Rox (circuit training en binôme, avec AC Events) : saisi « Danse fit »
  // en octobre, « Pink rox » depuis décembre — ignoré jusqu'au 2026-12-06.
  "pink rox": "pink-rox",
  pinkrox: "pink-rox",
  // Pilates (2026-12-23), une séance par mois.
  pilates: "pilates",
  pilate: "pilates",
};

/** Minuscules, sans accents, espaces normalisés — pour comparer une saisie humaine à une clé. */
function normalizeActivity(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    // Apostrophes droites et typographiques ramenées à un espace : « Soirée
    // d'hybride » et « Soirée d’hybride » tombent alors sur la même clé.
    .replace(/['\u2019]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
function parseRow(row: Record<string, string>, rowNumber: number, warn: (msg: string) => void): AgendaEvent | null {
  // « publiée » seule, sans casse : voir isPublishedStatus.
  if (!isPublishedStatus(row["Statut"])) return null;

  const rawActivity = row["Activité"]?.trim() ?? "";
  // Cellule vide : ligne mal remplie, ignorée comme avant.
  if (!rawActivity) {
    warn(`ligne ${rowNumber} : activité manquante, ignorée`);
    return null;
  }
  /*
   * Valeur hors des neuf activités (2026-12-23) : la sortie est GARDÉE — des
   * liens vers elle ont circulé, elle ne doit ni disparaître ni répondre 404.
   * Pastille neutre, nom tel qu'écrit dans le tableur, et un avertissement à
   * chaque lecture pour qu'on le voie. Jamais un échec silencieux.
   */
  const activity: Activity | null = ACTIVITY_BY_SHEET_VALUE[normalizeActivity(rawActivity)] ?? null;
  if (!activity) {
    warn(`ligne ${rowNumber} : activité « ${rawActivity} » hors des neuf catégories — sortie conservée, pastille neutre`);
  }

  // Lieu vide : la sortie est publiée quand même (2026-09-30). La soirée du 31
  // octobre, annoncée avant que son lieu soit fixé, a disparu du planning et sa
  // page est tombée en 404 sur ce seul motif — le même mécanisme silencieux que
  // la sortie vélo du 13 septembre (voir parseCsv). Un lieu à venir est un état
  // normal d'une sortie annoncée tôt, pas une ligne mal remplie. L'avertissement
  // reste, pour qu'on sache qu'une fiche affiche le repli.
  const location = row["Lieu"]?.trim() || null;
  if (!location) warn(`ligne ${rowNumber} : lieu manquant, sortie publiée avec « ${LOCATION_PENDING} »`);

  const duration = row["Durée"]?.trim();
  if (!duration) {
    warn(`ligne ${rowNumber} : durée manquante, ignorée`);
    return null;
  }

  const startsAtIso = parisWallClockToIso(row["Date"], row["Heure"]);
  if (!startsAtIso) {
    warn(`ligne ${rowNumber} : date/heure de sortie invalide ("${row["Date"]}" "${row["Heure"]}"), ignorée`);
    return null;
  }

  // Ouverture absente = cas NORMAL depuis le retrait des colonnes (2026-08-26),
  // pas une anomalie : aucun avertissement, et la ligne n'est plus rejetée. On
  // n'avertit que si une date est saisie mais illisible — là, c'est une vraie
  // faute de frappe à corriger.
  const rawOpenDate = row["Date ouverture"]?.trim() ?? "";
  const rawOpenTime = row["Heure ouverture"]?.trim() ?? "";
  let opensAtIso: string | null = null;
  if (rawOpenDate || rawOpenTime) {
    opensAtIso = parisWallClockToIso(rawOpenDate, rawOpenTime);
    if (!opensAtIso) {
      warn(`ligne ${rowNumber} : date/heure d'ouverture illisible ("${rawOpenDate}" "${rawOpenTime}"), sortie traitée comme ouverte`);
    }
  }

  const title = row["Titre"]?.trim() || null;

  return {
    // `row["Date"]` est déjà le jour en heure de Paris (c'est ce que parisWallClockToIso
    // interprète), donc pas de reconversion de fuseau à faire ici.
    slug: `${row["Date"]?.trim()}-${slugify(title ?? location ?? (activity ? activityLabel[activity] : rawActivity))}`,
    title,
    shortTitle: row["Nom court"]?.trim() || null,
    activity,
    activityLabelText: activity ? activityLabel[activity] : rawActivity,
    format: row["Format"]?.trim() || null,
    startsAtIso,
    duration,
    details: row["Détails"]?.trim() || null,
    location,
    level: row["Niveau"]?.trim() || null,
    opensAtIso,
    lumaUrl: row["URL Luma"]?.trim() || null,
  };
}

/**
 * Une sortie et la ligne du tableur d'où elle vient. L'origine ne sert qu'aux
 * avertissements de `finalizeEvents` : elle reste côté serveur, hors de
 * `AgendaEvent`, qui part tel quel dans la page.
 */
interface SourcedEvent {
  event: AgendaEvent;
  tab: string;
  rowNumber: number;
}

/** Un onglet → ses sorties, sans le suffixe de doublon (posé par `finalizeEvents`). */
function parseSheet(csvText: string, tab: string): SourcedEvent[] {
  const events: SourcedEvent[] = [];
  for (const { row, rowNumber } of sheetRows(csvText)) {
    const parsed = parseRow(row, rowNumber, (msg) => console.warn(`[agenda] onglet ${tab}, ${msg}`));
    if (parsed) events.push({ event: parsed, tab, rowNumber });
  }
  return events;
}

/** Colonne du tableur de chaque champ comparé entre deux exemplaires d'une même sortie. */
const COLUMN_BY_FIELD: [keyof AgendaEvent, string][] = [
  ["title", "Titre"],
  ["shortTitle", "Nom court"],
  ["format", "Format"],
  ["duration", "Durée"],
  ["details", "Détails"],
  ["location", "Lieu"],
  ["level", "Niveau"],
  ["opensAtIso", "Ouverture"],
  ["lumaUrl", "URL Luma"],
];

const where = ({ tab, rowNumber }: SourcedEvent) => `${tab} ligne ${rowNumber}`;

const parisDateTime = (iso: string) =>
  new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", dateStyle: "short", timeStyle: "short" }).format(new Date(iso));

/**
 * Fusion des onglets, puis adresses et ordre.
 *
 * UNE SORTIE RECOPIÉE DANS DEUX ONGLETS N'APPARAÎT QU'UNE FOIS. Cas réel du
 * 2026-11-03 : les social runs de novembre figurent dans « Octobre » ET dans
 * « Novembre ». Sans fusion, le suffixe de doublon ci-dessous les aurait
 * affichées deux fois, la seconde à une adresse « -2 ». Même jour, même heure,
 * même titre, même activité = la même sortie ; c'est l'onglet le plus à droite
 * — en pratique le plus récent — qui l'emporte si les détails diffèrent.
 *
 * MAIS JAMAIS EN SILENCE (2026-11-22). Le social run du 25 novembre était
 * publié dans « Octobre », « Novembre » et « Décembre », avec deux liens Luma
 * différents : le site a servi celui de « Décembre », recopié par erreur depuis
 * le run du 18, sans rien signaler — la même panne muette que les lignes
 * écartées faute de lieu en septembre (voir parseRow). Chaque fusion en conflit
 * est donc annoncée dans les logs : lignes concernées, ligne retenue, et
 * colonnes qui divergent. Les copies identiques — une vingtaine, recopiées
 * d'onglet en onglet — se taisent : à chaque relecture du tableur, elles
 * noyaient les vrais conflits.
 */
function finalizeEvents(sourced: SourcedEvent[]): AgendaEvent[] {
  const byIdentity = new Map<string, SourcedEvent[]>();
  for (const s of sourced) {
    const key = `${s.event.startsAtIso}|${s.event.activity}|${s.event.slug}`;
    const group = byIdentity.get(key);
    if (group) group.push(s);
    else byIdentity.set(key, [s]);
  }

  const kept: SourcedEvent[] = [];
  for (const group of byIdentity.values()) {
    const winner = group[group.length - 1];
    kept.push(winner);
    const diverging = COLUMN_BY_FIELD.filter(([field]) => group.some((s) => s.event[field] !== winner.event[field])).map(
      ([, column]) => column,
    );
    if (diverging.length === 0) continue;
    console.warn(
      `[agenda] sortie « ${winner.event.slug} » du ${parisDateTime(winner.event.startsAtIso)} publiée ${group.length} fois ` +
        `(${group.map(where).join(", ")}) : retenue ${where(winner)}, colonnes qui diffèrent : ${diverging.join(", ")}`,
    );
  }

  // Deux sorties du même jour au même titre donneraient la même adresse et la
  // seconde serait inatteignable. Suffixe « -2 », « -3 » dans l'ordre du tableur.
  // Cas rare et volontairement traité sans horaire dans l'adresse : l'heure d'une
  // sortie bouge (le social run est passé de 19h à 19h30 en cours de mois), le
  // lien partagé, lui, ne doit pas bouger. Signalé aussi : les deux sont gardées,
  // mais la seconde n'est pas à l'adresse qu'on attendrait.
  const firstBySlug = new Map<string, SourcedEvent>();
  const seen = new Map<string, number>();
  for (const s of kept) {
    const baseSlug = s.event.slug;
    const count = (seen.get(baseSlug) ?? 0) + 1;
    seen.set(baseSlug, count);
    if (count === 1) {
      firstBySlug.set(baseSlug, s);
      continue;
    }
    s.event.slug = `${baseSlug}-${count}`;
    const first = firstBySlug.get(baseSlug)!;
    console.warn(
      `[agenda] adresse « ${baseSlug} » produite par deux sorties différentes du ${parisDateTime(first.event.startsAtIso).slice(0, 10)} ` +
        `(${where(first)}, ${where(s)}) : les deux sont gardées, ${where(s)} servie à « ${s.event.slug} »`,
    );
  }

  const events = kept.map((s) => s.event);
  events.sort((a, b) => a.startsAtIso.localeCompare(b.startsAtIso));
  return events;
}

/**
 * Repli explicite (ADR-010 §2) : conservé en mémoire du process, pas seulement
 * délégué au cache `fetch` de Next.js. Limite assumée — non résolue par choix,
 * pas par oubli : sur une instance serverless qui redémarre à froid juste au
 * moment d'une panne du tableur, ce repli est vide (rien à substituer), et
 * l'agenda affiche alors son état "aucune sortie" plutôt qu'une page cassée.
 * Une vraie continuité inter-instance demanderait un cache externe (Vercel KV
 * ou équivalent) — hors périmètre "tout reste gratuit" de cette saison.
 */
let lastKnownGood: AgendaEvent[] = [];

/**
 * AGENDA DE TEST (2026-12-23) — pour voir les états du bouton d'inscription
 * sans toucher au tableur de production.
 *
 *   AGENDA_FIXTURE=fixtures/agenda/luma-ouvert.csv pnpm dev
 *
 * Le fichier (même colonnes qu'un onglet du tableur) est relu à CHAQUE
 * requête : on peut en changer le contenu sans relancer le serveur.
 *
 * JAMAIS EN PRODUCTION : ignoré dès que NODE_ENV vaut « production » — ce qui
 * couvre `next build`/`next start` ET tous les déploiements Vercel, Preview
 * comprises. Un avertissement le signale à chaque lecture en développement.
 */
function readFixture(): AgendaEvent[] | null {
  const file = process.env.AGENDA_FIXTURE;
  if (!file || process.env.NODE_ENV === "production") return null;
  const full = path.resolve(process.cwd(), file);
  console.warn(`[agenda] AGENDA DE TEST : ${full} (le tableur n'est pas lu)`);
  return finalizeEvents(parseSheet(readFileSync(full, "utf-8"), "fixture"));
}

export async function getAgendaEvents(): Promise<AgendaEvent[]> {
  const fixture = readFixture();
  if (fixture) return fixture;
  try {
    // Les onglets des actus et de l'annonce ne sont pas des mois : leurs lignes
    // seraient toutes écartées pour « activité manquante », en noyant les vrais
    // avertissements.
    const tabs = (await getPublishedTabs("agenda")).filter((tab) => !isTab(tab.name, ACTUS_TAB_NAME) && !isTab(tab.name, ANNONCE_TAB_NAME));
    const perTab = await Promise.all(
      tabs.map(async (tab) => {
        const response = await fetch(sheetCsvUrl(tab.gid), { next: { revalidate: REVALIDATE_SECONDS } });
        if (!response.ok) throw new Error(`onglet ${tab.name} : HTTP ${response.status}`);
        return parseSheet(await response.text(), tab.name);
      }),
    );
    const events = finalizeEvents(perTab.flat());
    if (events.length > 0) lastKnownGood = events;
    return events;
  } catch (err) {
    console.error("[agenda] lecture du tableur échouée, repli sur la dernière version connue", err);
    return lastKnownGood;
  }
}
