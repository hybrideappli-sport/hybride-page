"use server";

import { CLUB } from "@/lib/config";
import {
  PARTNER_ACTIVITIES,
  PARTNER_AREAS,
  PARTNER_KINDS,
  PARTNER_LIMITS,
  PARTNER_OFFERS,
  type PartnershipState,
} from "@/lib/club/partnership";

/**
 * Envoi d'une demande de partenariat au club, par e-mail (2026-12-30).
 *
 * RIEN N'EST ENREGISTRÉ PAR LE SITE : la demande est mise en forme puis
 * envoyée par Resend (sous-traitant e-mail du club, ADR-009) à l'adresse
 * l'adresse de contact du club (CLUB.contactEmail), ou PARTNERSHIP_TO si elle
 * est définie, avec l'e-mail de la marque en « Répondre à ». Le club la
 * conserve dans sa boîte : 3 ans après le dernier échange (politique de
 * confidentialité).
 *
 * Variables d'environnement, côté serveur seulement, jamais dans le code :
 * - RESEND_API_KEY : clé API Resend du domaine hybride-club.fr ;
 * - RESEND_FROM : expéditeur vérifié dans Resend, ex. « Hybride Club Toulon
 *   <partenariats@hybride-club.fr> » ;
 * - PARTNERSHIP_TO (facultatif) : une autre boîte que l'adresse de contact.
 * Une clé manque : le formulaire répond qu'il est indisponible et renvoie
 * vers l'adresse de contact, sans rien perdre en silence.
 *
 * Texte brut uniquement : aucune saisie n'est interprétée comme du HTML.
 * Un champ caché (`site`), invisible pour un humain, piège les robots.
 */
export async function sendPartnershipRequest(_prev: PartnershipState, formData: FormData): Promise<PartnershipState> {
  const text = (name: string, max = PARTNER_LIMITS.short) =>
    String(formData.get(name) ?? "")
      .replace(/[\r\n]+/g, name === "message" ? "\n" : " ")
      .trim()
      .slice(0, max);
  const pick = (name: string, allowed: string[]) => formData.getAll(name).map(String).filter((v) => allowed.includes(v));

  // Robot : on fait comme si tout s'était bien passé, sans rien envoyer.
  if (text("site")) return { status: "sent" };

  const brand = text("brand");
  const contact = text("contact");
  const email = text("email");
  const phone = text("phone", 30);
  const message = text("message", PARTNER_LIMITS.message);
  const kind = pick("kind", PARTNER_KINDS)[0] ?? "";
  const offers = pick("offers", PARTNER_OFFERS);
  const activities = pick("activities", PARTNER_ACTIVITIES);
  const area = pick("area", PARTNER_AREAS)[0] ?? "";

  const values = { brand, contact, email, phone, message, kind, area, offers, activities };

  const missing = [
    !brand && "brand",
    !contact && "contact",
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && "email",
    offers.length === 0 && "offers",
    !message && "message",
  ].filter((f): f is string => Boolean(f));
  if (missing.length > 0) {
    return { status: "error", message: "Il manque quelques réponses : elles sont signalées ci-dessus.", fields: missing, values };
  }

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM;
  const to = process.env.PARTNERSHIP_TO || CLUB.contactEmail;
  const unavailable: PartnershipState = {
    status: "error",
    message: `Le formulaire est indisponible pour le moment. Écrivez-nous à ${CLUB.contactEmail}.`,
    values,
  };
  if (!apiKey || !from || !to) {
    console.error("[partenariat] RESEND_API_KEY ou RESEND_FROM manquant : demande non envoyée");
    return unavailable;
  }

  const body = [
    `Nouvelle proposition de partenariat, envoyée depuis la page Partenaires du site.`,
    "",
    `Marque : ${brand}`,
    `Contact : ${contact}`,
    `E-mail : ${email}`,
    phone ? `Téléphone : ${phone}` : null,
    kind ? `Type : ${kind}` : null,
    `Propose : ${offers.join(", ")}`,
    activities.length > 0 ? `Activités : ${activities.join(", ")}` : null,
    area ? `Où : ${area}` : null,
    "",
    "Message :",
    message,
    "",
    "Pour répondre, répondez simplement à cet e-mail.",
  ]
    .filter((l) => l !== null)
    .join("\n");

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [to], reply_to: email, subject: `Partenariat — ${brand}`, text: body }),
    });
    if (!response.ok) {
      // Le statut seul : ni la clé, ni le contenu de la demande dans les journaux.
      console.error(`[partenariat] envoi Resend refusé : HTTP ${response.status}`);
      return unavailable;
    }
  } catch {
    console.error("[partenariat] envoi Resend impossible (réseau)");
    return unavailable;
  }
  return { status: "sent" };
}
