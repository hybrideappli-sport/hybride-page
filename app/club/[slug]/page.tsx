import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { Button } from "@/components/ui/Button";
import { PhotoSlot } from "@/components/ui/PhotoSlot";
import { Section } from "@/components/ui/Section";
import { ACTIVITIES_SORTED, activityLabel, DISCIPLINES, Tag, tagVariant, type Activity } from "@/components/ui/Tag";
import { ClubFooter } from "@/components/club/ClubFooter";
import { ClubNav } from "@/components/club/ClubNav";
import { ActuCard } from "@/components/club/ActuCard";
import { PartnerBand } from "@/components/club/PartnerBand";
import { RitualRow } from "@/components/club/RitualRow";
import { SweatPreorderOnly } from "@/components/club/SweatPreorderOnly";
import { SweatPromo } from "@/components/club/SweatPromo";
import { getAllActus, isLive } from "@/lib/actus/source";
import { getAgendaEvents } from "@/lib/agenda/source";
import { PARTNERS } from "@/lib/club/partners";
import { getSweatPreorderPhase } from "@/lib/club/sweat-preorder";
import { CLUB } from "@/lib/config";
import { formatEventDateLong, formatEventTime } from "@/lib/format";
import { getListedRituals, getWeeklyRituals } from "@/lib/rituals/content";
import { clubMetadata } from "@/lib/seo";
import styles from "./page.module.css";

// Ordre alphabétique : jamais un ordre d'importance entre les activités.
const ALL_ACTIVITIES = ACTIVITIES_SORTED;

/** Bandeau de chiffres — valeurs données par le club (mise à jour du 1er janvier). */
const STATS = [
  { figure: "113", label: "adhérents" },
  // Calculé, jamais saisi : le nombre de disciplines (DISCIPLINES, Tag.tsx).
  { figure: String(DISCIPLINES.length), label: "sports" },
  { figure: "3", label: "sorties par semaine" },
  { figure: "1 €", label: "l’adhésion" },
] as const;


/** Actus sur l'accueil ; la suite est sur /club/[slug]/actus. */
const HOME_ACTUS_MAX = 3;

/** Nombre en toutes lettres pour le surtitre (« Huit sports »), en chiffres au-delà de douze. */
function sportsWord(n: number): string {
  const words = ["Zéro", "Un", "Deux", "Trois", "Quatre", "Cinq", "Six", "Sept", "Huit", "Neuf", "Dix", "Onze", "Douze"];
  return words[n] ?? String(n);
}

/** Prochaines sorties sur l'accueil ; la suite est sur /club/[slug]/planning. */
const HOME_UPCOMING_MAX = 3;

export const metadata = clubMetadata({
  title: "Hybride Club Toulon — club de running et multisport",
  description: "Club de sport à Toulon : piste le lundi, social run le mercredi, trail, vélo, pilates. Toutes les allures. Première séance découverte, puis 1 € pour l'année.",
  path: "/club/toulon",
});

export default async function ClubPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (slug !== CLUB.slug) notFound();

  /*
   * « Ce qui revient chaque semaine » : les fiches `kind: rendez-vous`
   * seulement (getWeeklyRituals). Le trail et le vélo en sont exclus PAR LEUR
   * FICHIER — `kind: type` dans content/rituels/trail.md et velo.md —, pas par
   * une liste de noms ici : ils n'ont pas de jour fixe à afficher (décision du
   * 2026-12-23, création de /rituels).
   *
   * LE JOUR OÙ LE TRAIL (ou le vélo) AURA UN CRÉNEAU FIXE : dans son fichier,
   * passer `kind: type` → `kind: rendez-vous`, et remplir `day:` (avec le nom
   * du jour : « Samedi ») et `time:`. Il apparaîtra alors seul ici, et son
   * créneau dans « Les pôles » ci-dessous. ATTENTION, effet de bord voulu mais
   * à connaître : chaque sortie trail datée de ce jour-là affichera alors la
   * fiche à la place de ses infos du tableur (findRitualForEvent,
   * lib/rituals/content.ts) — vérifier que la fiche dit bien tout.
   *
   * Tri par nom de fichier : l'ordre d'avant /rituels, pour que l'accueil ne
   * change pas. L'ordre de /rituels, lui, vient du champ `order:`.
   */
  const rituals = getWeeklyRituals().sort((a, b) => a.frontmatter.slug.localeCompare(b.frontmatter.slug));
  const sweatPhase = getSweatPreorderPhase();

  // Actus en cours, calculées à la requête : une actu terminée quitte
  // l'accueil d'elle-même (lib/actus/source.ts). C'est ce `connection()` qui
  // fait passer cette page du statique au rendu à la requête — le tableur reste
  // en cache 5 minutes, la page ne le relit pas à chaque visite.
  await connection();
  const now = new Date();
  const actus = (await getAllActus()).filter((a) => isLive(a, now)).slice(0, HOME_ACTUS_MAX);

  // Les trois prochaines sorties datées, toutes activités confondues.
  const upcoming = (await getAgendaEvents())
    .filter((e) => new Date(e.startsAtIso).getTime() > now.getTime())
    .sort((a, b) => a.startsAtIso.localeCompare(b.startsAtIso))
    .slice(0, HOME_UPCOMING_MAX);

  /*
   * Les pôles du club (2026-12-23) : exactement les DISCIPLINES (Tag.tsx), dans
   * leur ordre alphabétique et sous leur nom d'activité — plus de liste tenue à
   * la main ici. Créneau lu dans la fiche de l'activité quand elle en a une :
   * jour et heure pour un rendez-vous de la semaine (piste, social run), le
   * rythme seul sinon (« Une fois par mois » : pilates). Sans fiche à rythme
   * connu (trail, vélo, rando, Danse Fit, Pink Rox) : renvoi à l'agenda, jamais
   * un créneau inventé.
   */
  const slotOf = (activity: Activity): string | null => {
    const weekly = rituals.find((x) => x.frontmatter.activity === activity);
    if (weekly) return `${weekly.frontmatter.day} · ${weekly.frontmatter.time}`;
    const listed = getListedRituals().find((x) => x.frontmatter.kind === "rendez-vous" && x.frontmatter.activity === activity);
    return listed ? listed.frontmatter.day : null;
  };
  const poles = DISCIPLINES.map((activity) => ({ name: activityLabel[activity], slot: slotOf(activity) }));

  return (
    <div className={styles.page}>
      <ClubNav clubSlug={CLUB.slug} />

      {/* Hero sur nuit, le relief en filigrane. Sobre par choix (2026-12-23) :
          nuit, blanc cassé, une ligne de violet. */}
      <Section surface="nuit" relief={{ position: "35% 40%", zoom: 1, opacity: 0.13 }} className={styles.heroSection}>
        <div className={styles.hero}>
          <div className={styles.heroText}>
            <p className={`${styles.eyebrow} ${styles.heroEyebrow}`}>{CLUB.city} · depuis 2026</p>
            <h1 className={styles.heroTitle}>
              <span>On vient pour le sport.</span>
              <span className={styles.heroEmphasis}>On reste pour l&rsquo;ambiance.</span>
            </h1>
            <div className={styles.heroDisciplines}>
              {ALL_ACTIVITIES.map((code) => (
                <Tag key={code} variant={code}>
                  {activityLabel[code]}
                </Tag>
              ))}
            </div>
            <p className={`${styles.lead} ${styles.heroLead}`}>
              Toutes les allures, tous les niveaux — et un after à chaque fois, au bar ou sur la plage.
            </p>
            <div className={styles.heroCta}>
              <Button href={`/club/${CLUB.slug}/planning`}>Voir le planning</Button>
              {/* « Le club » a quitté la nav le 2026-12-09 (remplacé par « Actus ») :
                  ce bouton est son accès principal. Contour, en second. */}
              <Button href={`/club/${CLUB.slug}/le-club`} variant="line">
                Découvrir le club
              </Button>
            </div>
          </div>
          <PhotoSlot
            ratio="4/5"
            radius="card"
            caption="photo — groupe au départ, format portrait 4:5"
            src="/photos/hero-club.jpg"
            alt="Le groupe du club Hybride Toulon au départ d'une sortie"
          />
        </div>
      </Section>

      {/* Bandeau de chiffres. */}
      <Section surface="nuit" tight>
        <ul className={styles.stats} aria-label="Le club en chiffres">
          {STATS.map((stat) => (
            <li key={stat.label} className={styles.stat}>
              <span className={styles.statFigure}>{stat.figure}</span>
              <span className={styles.statLabel}>{stat.label}</span>
            </li>
          ))}
        </ul>
      </Section>

      {/* Précommande du sweat (2026-11-24), juste sous le hero. Disparaît seule
          à la clôture, sur l'horloge du visiteur. */}
      <SweatPreorderOnly initialPhase={sweatPhase}>
        <Section surface="nuit">
          <SweatPromo clubSlug={CLUB.slug} initialPhase={sweatPhase} variant="section" />
        </Section>
      </SweatPreorderOnly>

      {/* Les prochaines sorties (2026-12-23) : le planning est la page la plus
          consultée du site, il doit être à portée de main dès l'accueil. Les
          trois prochaines dates du tableur, puis tout le planning. Remplace la
          liste des nouveautés du 1er janvier, retirée à la demande du club. */}
      <Section surface="nuit" labelledBy="prochaines-titre">
        <div className={styles.sectionHead}>
          <p className={styles.eyebrow}>Planning</p>
          <h2 id="prochaines-titre">Les prochaines sorties</h2>
        </div>
        {upcoming.length > 0 ? (
          <ul className={styles.upcoming}>
            {upcoming.map((event) => (
              <li key={event.slug}>
                <Link href={`/club/${CLUB.slug}/sorties/${event.slug}`} className={styles.upcomingRow}>
                  <span className={styles.upcomingDate}>
                    {formatEventDateLong(event.startsAtIso)} · {formatEventTime(event.startsAtIso)}
                  </span>
                  <span className={styles.upcomingTitle}>{event.shortTitle ?? event.title ?? event.activityLabelText}</span>
                  <span className={styles.upcomingMeta}>
                    <Tag variant={tagVariant(event.activity)}>{event.activityLabelText}</Tag>
                    <span className={styles.upcomingArrow} aria-hidden="true">
                      →
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          // Aucune date publiée : on le dit simplement, et le bouton reste.
          <p className={styles.lead}>Les prochaines dates arrivent bientôt dans le planning.</p>
        )}
        <div className={styles.sectionCta}>
          <Button href={`/club/${CLUB.slug}/planning`}>Tout le planning</Button>
        </div>
      </Section>

      {/* Les pôles et leur créneau. */}
      <Section surface="nuit" labelledBy="poles-titre">
        <div className={styles.sectionHead}>
          <p className={styles.eyebrow}>{sportsWord(DISCIPLINES.length)} sports</p>
          <h2 id="poles-titre">Les pôles du club</h2>
        </div>
        <ul className={styles.poles}>
          {poles.map((pole) => (
            <li key={pole.name} className={styles.pole}>
              <h3 className={styles.poleName}>{pole.name}</h3>
              {pole.slot ? (
                <p className={styles.poleSlot}>{pole.slot}</p>
              ) : (
                <p className={styles.poleSlot}>
                  <Link href={`/club/${CLUB.slug}/planning`}>Dates dans l&rsquo;agenda</Link>
                </p>
              )}
            </li>
          ))}
        </ul>
      </Section>

      {/* Actus (2026-12-09), onglet « Actus » du tableur. Aucune en cours : la
          section n'existe pas — jamais de bloc vide ni de « rien pour l'instant ». */}
      {actus.length > 0 ? (
        <Section surface="nuit" labelledBy="actus-titre">
          <div className={styles.sectionHead}>
            <p className={styles.eyebrow}>Actus</p>
            <h2 id="actus-titre">Les nouvelles du club</h2>
          </div>
          <div className={styles.actusGrid}>
            {actus.map((actu) => (
              <ActuCard key={actu.slug} actu={actu} href={`/club/${CLUB.slug}/actus/${actu.slug}`} />
            ))}
          </div>
          <p className={styles.actusAll}>
            <Link href={`/club/${CLUB.slug}/actus`}>Toutes les actus →</Link>
          </p>
        </Section>
      ) : null}

      {/* Agenda : les rendez-vous de la semaine, puis le planning complet. */}
      <Section
        surface="nuit"
        id="le-club"
        labelledBy="agenda-titre"
       
      >
        <div className={styles.sectionHead}>
          <p className={styles.eyebrow}>Agenda</p>
          <h2 id="agenda-titre">Ce qui revient chaque semaine</h2>
        </div>
        <div className={styles.ritualsList}>
          {rituals.map((ritual) => (
            <RitualRow
              key={ritual.frontmatter.slug}
              href={`/club/${CLUB.slug}/rituels/${ritual.frontmatter.slug}`}
              title={ritual.frontmatter.title}
              day={ritual.frontmatter.day}
              activity={ritual.frontmatter.activity}
              photoSrc={ritual.frontmatter.photo ? `/photos/${ritual.frontmatter.photo}` : null}
              photoAlt={ritual.frontmatter.photoAlt}
            />
          ))}
        </div>
        <div className={styles.sectionCta}>
          <Button href={`/club/${CLUB.slug}/planning`}>Tout l&rsquo;agenda</Button>
        </div>
      </Section>

      {/* Shop : texte et photo, sans aplat (2026-12-23 : moins de couleur). */}
      <Section surface="nuit" labelledBy="shop-titre">
        <div className={styles.shop}>
          <div>
            <p className={styles.eyebrow}>Shop</p>
            <h2 id="shop-titre" className={styles.shopTitle}>
              Le merch du club
            </h2>
            <p className={styles.lead}>
              Commande et paiement sur la boutique HelloAsso de l&rsquo;association — rien n&rsquo;est encaissé sur ce site.
            </p>
            <div className={styles.sectionCta}>
              <Button href={`/club/${CLUB.slug}/shop`}>Voir le shop</Button>
            </div>
          </div>
          <PhotoSlot
            ratio="4/5"
            radius="card"
            caption="photo — merch du club"
            src="/photos/shop/heroshop.jpg"
            alt="Des pièces du merch Hybride Club Toulon portées en bord de mer"
          />
        </div>
      </Section>

      {/* Partenaires, groupés par catégorie — voir PartnerBand pour ce qui la
          garde d'être lue comme un argument d'adhésion. Dans un encadré cacao. */}
      <Section surface="nuit">
        <PartnerBand partners={PARTNERS} href={`/club/${CLUB.slug}/partenaires`} />
      </Section>

      {/* Adhésion : 1 € + soutien libre. */}
      <Section surface="nuit" labelledBy="adhesion-titre" relief={{ position: "80% 60%" }}>
        <div className={styles.join}>
          <h2 id="adhesion-titre">
            La première fois, tu ne connais personne.
            <br />
            La deuxième, si.
          </h2>
          <p className={styles.lead}>
            La première séance est une découverte : tu viens, tu suis le groupe à ton rythme, et tu restes boire un coup si tu veux.
            Sans adhésion, tu n&rsquo;es pas couvert par l&rsquo;assurance du club. Ensuite, l&rsquo;adhésion est obligatoire : 1 €, ça
            t&rsquo;assure à l&rsquo;année.
          </p>
          <p className={styles.joinSupport}>
            L&rsquo;euro suffit. Si tu veux soutenir le club au-delà, tu peux ajouter un don libre au moment de l&rsquo;adhésion.
          </p>
          <div className={styles.heroCta}>
            <Button href={`/club/${CLUB.slug}/adherer`}>
              Adhérer pour 1 €
            </Button>
            <Button href={`/club/${CLUB.slug}/planning`} variant="line">
              Voir les prochaines sorties
            </Button>
          </div>
        </div>
      </Section>

      <div className={styles.footerWrap}>
        <ClubFooter
          clubSlug={CLUB.slug}
          clubName={CLUB.name}
          legalCity={CLUB.legalCity}
          contactEmail={CLUB.contactEmail}
          stravaUrl={CLUB.stravaUrl}
          instagramUrl={CLUB.instagramUrl}
        />
      </div>
    </div>
  );
}
