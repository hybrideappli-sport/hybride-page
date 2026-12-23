import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { Button } from "@/components/ui/Button";
import { PhotoSlot } from "@/components/ui/PhotoSlot";
import { Relief } from "@/components/ui/Relief";
import { Section } from "@/components/ui/Section";
import { ClubFooter } from "@/components/club/ClubFooter";
import { ClubNav } from "@/components/club/ClubNav";
import { ActuCard } from "@/components/club/ActuCard";
import { PartnerBand } from "@/components/club/PartnerBand";
import { RitualRow } from "@/components/club/RitualRow";
import { SweatPreorderOnly } from "@/components/club/SweatPreorderOnly";
import { SweatPromo } from "@/components/club/SweatPromo";
import { getAllActus, isLive } from "@/lib/actus/source";
import { PARTNERS } from "@/lib/club/partners";
import { getSweatPreorderPhase } from "@/lib/club/sweat-preorder";
import { CLUB } from "@/lib/config";
import { getAllRituals } from "@/lib/rituals/content";
import { clubMetadata } from "@/lib/seo";
import styles from "./page.module.css";

/** Bandeau de chiffres — valeurs données par le club (mise à jour du 1er janvier). */
const STATS = [
  { figure: "113", label: "adhérents" },
  { figure: "6", label: "sports" },
  { figure: "3", label: "sorties par semaine" },
  { figure: "1 €", label: "l’adhésion" },
] as const;

/** Les quatre nouveautés de la mise à jour du 1er janvier. */
const NEWS = ["Nouvelle identité visuelle", "Nouveau site", "Pilates une fois par mois", "Retour des sorties vélo"] as const;

/** Actus sur l'accueil ; la suite est sur /club/[slug]/actus. */
const HOME_ACTUS_MAX = 3;

export const metadata = clubMetadata({
  title: "Hybride Club Toulon — club de running et multisport",
  description: "Club de sport à Toulon : piste le lundi, run chill le mercredi, trail, vélo, nage en eau libre. Toutes les allures. Première séance découverte, puis 1 € pour l'année.",
  path: "/club/toulon",
});

export default async function ClubPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (slug !== CLUB.slug) notFound();

  const rituals = getAllRituals();
  const sweatPhase = getSweatPreorderPhase();

  // Actus en cours, calculées à la requête : une actu terminée quitte
  // l'accueil d'elle-même (lib/actus/source.ts). C'est ce `connection()` qui
  // fait passer cette page du statique au rendu à la requête — le tableur reste
  // en cache 5 minutes, la page ne le relit pas à chaque visite.
  await connection();
  const now = new Date();
  const actus = (await getAllActus()).filter((a) => isLive(a, now)).slice(0, HOME_ACTUS_MAX);

  // Créneaux des pôles : lus dans les rituels quand il y en a un (piste,
  // running), jamais réécrits ici. Les autres pôles n'ont pas de créneau fixe
  // publié : ils renvoient à l'agenda plutôt que d'en inventer un.
  const slotOf = (activity: string) => {
    const r = rituals.find((x) => x.frontmatter.activity === activity);
    return r ? `${r.frontmatter.day} · ${r.frontmatter.time}` : null;
  };
  const poles = [
    { name: "Running", slot: slotOf("social-run") },
    { name: "Piste", slot: slotOf("piste") },
    { name: "Trail", slot: null },
    { name: "Vélo", slot: null },
    { name: "Rando", slot: null },
    { name: "Volley", slot: null },
  ];

  return (
    <div className={styles.page}>
      <ClubNav clubSlug={CLUB.slug} />

      {/* Hero sur nuit (choix du 2026-12-23 : le dégradé en plein écran
          agressait l'œil). Le dégradé ne reste qu'en filet sous le surtitre. */}
      <Section surface="nuit" relief={{ position: "35% 40%" }} className={styles.heroSection}>
        <div className={styles.hero}>
          <div className={styles.heroText}>
            <p className={styles.eyebrow}>{CLUB.city} · depuis 2026</p>
            <span className={styles.gradientRule} aria-hidden="true" />
            <h1 className={styles.heroTitle}>
              <span>On vient pour le sport.</span>
              <span className={styles.heroEmphasis}>On reste pour l&rsquo;ambiance.</span>
            </h1>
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
      <Section surface="nuit" tight relief={{ position: "90% 10%" }}>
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
        <Section surface="nuit" relief={{ position: "5% 95%" }}>
          <SweatPromo clubSlug={CLUB.slug} initialPhase={sweatPhase} variant="section" />
        </Section>
      </SweatPreorderOnly>

      {/* Les nouveautés de la mise à jour du 1er janvier. */}
      <Section surface="cacao" labelledBy="nouveautes-titre" relief={{ position: "70% 80%" }}>
        <div className={styles.sectionHead}>
          <p className={styles.eyebrow}>1er janvier</p>
          <h2 id="nouveautes-titre">Ce qui change cette saison</h2>
        </div>
        <ol className={styles.news}>
          {NEWS.map((item, i) => (
            <li key={item} className={styles.newsItem}>
              <span className={styles.newsIndex} aria-hidden="true">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className={styles.newsTitle}>{item}</span>
            </li>
          ))}
        </ol>
      </Section>

      {/* Les pôles et leur créneau. */}
      <Section surface="nuit" labelledBy="poles-titre" relief={{ position: "15% 20%" }}>
        <div className={styles.sectionHead}>
          <p className={styles.eyebrow}>Six sports</p>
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
        <Section surface="cacao" labelledBy="actus-titre" relief={{ position: "100% 50%" }}>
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

      {/* Agenda : les rendez-vous de la semaine, puis le planning complet. Nuit
          après les actus (cacao) ; cacao si elles sont absentes, pour ne pas
          enchaîner deux sections nuit. */}
      <Section
        surface={actus.length > 0 ? "nuit" : "cacao"}
        id="le-club"
        labelledBy="agenda-titre"
        relief={{ position: "55% 0%" }}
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

      {/* Shop : l'aplat violet, la section qui tranche le plus — mais en
          encadré, plus en pleine largeur (2026-12-23). Texte nuit et cacao
          seulement : ni doré (1,03), ni blanc (2,01). */}
      <Section surface="nuit" labelledBy="shop-titre">
        <div className={`surface-violet ${styles.shop}`}>
          <Relief position="0% 30%" opacity={0.1} />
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
          garde d'être lue comme un argument d'adhésion. */}
      <Section surface="cacao" relief={{ position: "40% 100%" }}>
        <PartnerBand partners={PARTNERS} href={`/club/${CLUB.slug}/partenaires`} />
      </Section>

      {/* Adhésion : 1 € + soutien libre. Le bouton framboise est le seul accent
          de cet écran. */}
      <Section surface="nuit" labelledBy="adhesion-titre" relief={{ position: "80% 60%" }}>
        <div className={styles.join}>
          <h2 id="adhesion-titre">
            La première fois, tu ne connais personne.
            <br />
            La deuxième, si.
          </h2>
          <p className={styles.lead}>
            La première séance est une découverte : tu viens, tu suis le groupe à ton rythme, et tu restes boire un coup si tu veux.
            Ensuite, l&rsquo;adhésion est de 1 € pour l&rsquo;année.
          </p>
          <p className={styles.joinSupport}>
            L&rsquo;euro suffit. Si tu veux soutenir le club au-delà, tu peux ajouter un don libre au moment de l&rsquo;adhésion.
          </p>
          <div className={styles.heroCta}>
            <Button href={`/club/${CLUB.slug}/adherer`} variant="accent">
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
