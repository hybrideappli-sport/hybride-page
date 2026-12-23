import "server-only";

import { getAgendaEvents, type AgendaEvent } from "@/lib/agenda/source";
import { findRitualForEvent, type RitualContent } from "./content";

/**
 * La prochaine sortie datée d'une fiche (2026-12-23) — celle qui porte l'URL
 * Luma et l'ouverture des inscriptions. Null s'il n'y en a pas encore.
 *
 * - Fiche « rendez-vous » : les sorties dont elle est la fiche (même activité,
 *   même jour de la semaine — findRitualForEvent).
 * - Fiche « type » (trail, vélo) : la prochaine sortie de l'activité.
 *
 * À appeler après `connection()` : le résultat dépend de l'heure.
 */
export async function getNextOccurrence(ritual: RitualContent, now: Date = new Date()): Promise<AgendaEvent | null> {
  const { kind, activity, slug } = ritual.frontmatter;
  const t = now.getTime();
  const upcoming = (await getAgendaEvents())
    .filter((e) => new Date(e.startsAtIso).getTime() > t)
    .filter((e) => (kind === "type" ? e.activity === activity : findRitualForEvent(e)?.frontmatter.slug === slug))
    .sort((a, b) => a.startsAtIso.localeCompare(b.startsAtIso));
  return upcoming[0] ?? null;
}
