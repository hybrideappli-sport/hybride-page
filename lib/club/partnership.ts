import { ACTIVITIES_SORTED, activityLabel } from "@/components/ui/Tag";

/**
 * Questionnaire « Proposer un partenariat » (/partenaires, 2026-12-30) : les
 * choix proposés, partagés par le formulaire (components/club/PartnershipForm)
 * et l'action serveur qui l'envoie (partnership-action.ts) — le serveur
 * n'accepte que ces valeurs-là.
 */
export const PARTNER_KINDS = ["Une marque de sport", "Une boutique ou un commerce", "Un bar ou un restaurant", "Un événement ou un festival", "Autre"];

export const PARTNER_OFFERS = [
  "Une remise pour les adhérents",
  "Des produits ou du matériel",
  "Une sortie ou un événement ensemble",
  "Un lieu pour une séance ou un after",
  "Un soutien financier",
  "Autre chose",
];

/** Toutes les activités du site, dans l'ordre alphabétique : jamais un ordre d'importance. */
export const PARTNER_ACTIVITIES = ["Toutes les activités", ...ACTIVITIES_SORTED.map((a) => activityLabel[a])];

export const PARTNER_AREAS = ["À Toulon", "Autour de Toulon", "Ailleurs dans le Var", "En ligne, partout en France"];

/** Longueurs maximales, vérifiées côté serveur. */
export const PARTNER_LIMITS = { short: 120, message: 3000 };

export type PartnershipState =
  | { status: "idle" }
  | { status: "sent" }
  // `values` : ce qui avait été saisi. React vide le formulaire après chaque
  // envoi ; sans ça, une réponse oubliée ferait tout perdre.
  | { status: "error"; message: string; fields?: string[]; values?: PartnershipValues };

export type PartnershipValues = Record<string, string | string[]>;
