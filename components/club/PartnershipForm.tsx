"use client";

import Link from "next/link";
import { useActionState } from "react";

import { Button } from "@/components/ui/Button";
import { sendPartnershipRequest } from "@/lib/club/partnership-action";
import { PARTNER_ACTIVITIES, PARTNER_AREAS, PARTNER_KINDS, PARTNER_LIMITS, PARTNER_OFFERS, type PartnershipState } from "@/lib/club/partnership";
import styles from "./PartnershipForm.module.css";

/**
 * Formulaire « Proposer un partenariat » (2026-12-30) : questionnaire à choix
 * et message, reçus par le club directement par e-mail (partnership-action.ts).
 * Vouvoiement : il s'adresse à des marques, pas aux membres.
 */
export function PartnershipForm({ clubSlug }: { clubSlug: string }) {
  const [state, action, pending] = useActionState<PartnershipState, FormData>(sendPartnershipRequest, { status: "idle" });
  const invalid = (field: string) => state.status === "error" && state.fields?.includes(field);
  // Réponses déjà saisies, rendues après une erreur (React vide le formulaire à chaque envoi).
  const values = state.status === "error" ? (state.values ?? {}) : {};
  const was = (name: string, v: string) => {
    const x = values[name];
    return Array.isArray(x) ? x.includes(v) : x === v;
  };
  const val = (name: string) => (typeof values[name] === "string" ? (values[name] as string) : "");

  if (state.status === "sent") {
    return (
      <div className={styles.sent} role="status">
        <p className={styles.sentTitle}>Merci, votre proposition est bien partie.</p>
        <p className={styles.note}>Le club vous répond par e-mail, à l&rsquo;adresse que vous avez donnée.</p>
      </div>
    );
  }

  return (
    <form className={styles.quiz} action={action} noValidate>
      <fieldset className={styles.group}>
        <legend className={styles.legend}>Vous êtes</legend>
        <div className={styles.choices}>
          {PARTNER_KINDS.map((k) => (
            <label key={k} className={styles.choice}>
              <input type="radio" name="kind" value={k} defaultChecked={was("kind", k)} />
              <span>{k}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className={styles.group} aria-invalid={invalid("offers") || undefined}>
        <legend className={styles.legend}>
          Ce que vous proposez <span className={styles.hint}>plusieurs choix possibles</span>
        </legend>
        <div className={styles.choices}>
          {PARTNER_OFFERS.map((o) => (
            <label key={o} className={styles.choice}>
              <input type="checkbox" name="offers" value={o} defaultChecked={was("offers", o)} />
              <span>{o}</span>
            </label>
          ))}
        </div>
        {invalid("offers") ? <p className={styles.fieldError}>Cochez au moins une proposition.</p> : null}
      </fieldset>

      <fieldset className={styles.group}>
        <legend className={styles.legend}>
          Les activités qui vous parlent <span className={styles.hint}>plusieurs choix possibles</span>
        </legend>
        <div className={styles.choices}>
          {PARTNER_ACTIVITIES.map((a) => (
            <label key={a} className={styles.choice}>
              <input type="checkbox" name="activities" value={a} defaultChecked={was("activities", a)} />
              <span>{a}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className={styles.group}>
        <legend className={styles.legend}>Où êtes-vous ?</legend>
        <div className={styles.choices}>
          {PARTNER_AREAS.map((a) => (
            <label key={a} className={styles.choice}>
              <input type="radio" name="area" value={a} defaultChecked={was("area", a)} />
              <span>{a}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <TextField name="brand" defaultValue={val("brand")} label="Le nom de votre marque" autoComplete="organization" invalid={invalid("brand")} />
      <TextField name="contact" defaultValue={val("contact")} label="Votre nom" autoComplete="name" invalid={invalid("contact")} />
      <TextField name="email" defaultValue={val("email")} label="Votre e-mail" type="email" autoComplete="email" invalid={invalid("email")} errorText="Une adresse e-mail valide, pour qu'on puisse vous répondre." />
      <TextField name="phone" defaultValue={val("phone")} label="Votre téléphone" type="tel" autoComplete="tel" optional />

      <div className={styles.group}>
        <label htmlFor="partenariat-message" className={styles.legend}>
          Votre message
        </label>
        <textarea
          id="partenariat-message"
          name="message"
          className={styles.field}
          rows={5}
          maxLength={PARTNER_LIMITS.message}
          aria-invalid={invalid("message") || undefined}
          placeholder="Votre idée, en quelques lignes."
          defaultValue={val("message")}
        />
        {invalid("message") ? <p className={styles.fieldError}>Quelques mots sur votre idée.</p> : null}
      </div>

      {/* Piège à robots : invisible et hors du parcours clavier. */}
      <div className={styles.trap} aria-hidden="true">
        <label>
          Site <input name="site" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      {state.status === "error" ? (
        <p className={styles.error} role="alert">
          {state.message}
        </p>
      ) : null}

      <Button type="submit" disabled={pending}>
        {pending ? "Envoi…" : "Envoyer la proposition"}
      </Button>
      <p className={styles.note}>
        Votre proposition est envoyée au club par e-mail ; le site n&rsquo;en garde aucune copie.{" "}
        <Link href={`/club/${clubSlug}/politique-de-confidentialite`} className={styles.noteLink}>
          Politique de confidentialité
        </Link>
      </p>
    </form>
  );
}

function TextField({
  name,
  label,
  type = "text",
  autoComplete,
  optional = false,
  invalid = false,
  errorText = "À remplir.",
  defaultValue = "",
}: {
  name: string;
  label: string;
  type?: string;
  autoComplete?: string;
  optional?: boolean;
  invalid?: boolean;
  errorText?: string;
  defaultValue?: string;
}) {
  const id = `partenariat-${name}`;
  return (
    <div className={styles.group}>
      <label htmlFor={id} className={styles.legend}>
        {label} {optional ? <span className={styles.hint}>facultatif</span> : null}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        className={styles.field}
        autoComplete={autoComplete}
        maxLength={PARTNER_LIMITS.short}
        aria-invalid={invalid || undefined}
        defaultValue={defaultValue}
      />
      {invalid ? <p className={styles.fieldError}>{errorText}</p> : null}
    </div>
  );
}
