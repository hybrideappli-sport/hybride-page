import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { Button } from "@/components/ui/Button";
import { PhotoSlot } from "@/components/ui/PhotoSlot";
import { Section } from "@/components/ui/Section";
import { Chevrons, CompassRose, DashedTrail, ElevationProfile, Ribbon, TopoRings, WavyLines } from "@/components/ui/deco/Deco";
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

      {/* En-tête de la charte 2027 : le dégradé « aube » (violet au centre,
          doré aux bords), le nom en Bright, « club · Toulon » en Glacial. */}
      <Section surface="aube" className={styles.aube} relief={{ position: "50% 45%", zoom: 1, opacity: 0.07 }}>
        <div className={styles.lockup}>
          <p className={styles.lockupName}>Hybride</p>
          <p className={styles.lockupSub}>
            <span>Club</span>
            <span>Toulon</span>
          </p>
        </div>
      </Section>

      {/* Accroche : le titre, la promesse, la photo dans le cadre de la charte. */}
      <Section surface="blanc" className={styles.intro}>
        <div className={styles.hero}>
          <div className={styles.heroText}>
            <p className={styles.eyebrow}>Club multisport · depuis 2026</p>
            <h1 className={styles.heroTitle}>
              On vient pour le sport.
              <br />
              <span className={styles.heroEmphasis}>On reste pour l&rsquo;ambiance.</span>
            </h1>
            <p className={`${styles.lead} ${styles.heroLead}`}>
              Toutes les allures, tous les niveaux — et un after à chaque fois, au bar ou sur la plage.
            </p>
            <div className={styles.heroCta}>
              <Button href={`/club/${CLUB.slug}/planning`}>Voir le planning</Button>
              {/* « Le club » a quitté la nav le 2026-12-09 : ce bouton est son
                  accès principal. Contour, en second. */}
              <Button href={`/club/${CLUB.slug}/le-club`} variant="line">
                Découvrir le club
              </Button>
            </div>
            <DashedTrail className={styles.heroTrail} />
          </div>
          <div className={styles.heroPhoto}>
            <span className={styles.photoOffset} aria-hidden="true" />
            <div className={styles.photoClip}>
              <PhotoSlot
                ratio="4/5"
                radius="none"
                caption="photo — groupe au départ, format portrait 4:5"
                src="/photos/hero-club.jpg"
                alt="Le groupe du club Hybride Toulon au départ d'une sortie"
              />
            </div>
            <CompassRose className={styles.heroCompass} color="nuit" size={96} />
          </div>
        </div>
      </Section>

      {/* Chiffres. */}
      <Section surface="blanc" tight className={styles.ruled}>
        <ul className={styles.stats} aria-label="Le club en chiffres">
          {STATS.map((stat) => (
            <li key={stat.label} className={styles.stat}>
              <span className={styles.statFigure}>{stat.figure}</span>
              <span className={styles.statLabel}>{stat.label}</span>
            </li>
          ))}
        </ul>
      </Section>

      {/* Précommande du sweat (2026-11-24) : disparaît seule à la clôture. */}
      <SweatPreorderOnly initialPhase={sweatPhase}>
        <Section surface="blanc" className={styles.ruled}>
          <SweatPromo clubSlug={CLUB.slug} initialPhase={sweatPhase} variant="section" />
        </Section>
      </SweatPreorderOnly>

      {/* Les quatre nouveautés du 1er janvier. */}
      <Section surface="blanc" labelledBy="nouveautes-titre" className={styles.ruled}>
        <div className={styles.sectionHead}>
          <p className={styles.kicker}>Mise à jour du 1er janvier</p>
          <h2 id="nouveautes-titre">Ce qui change cette saison</h2>
          <Chevrons className={styles.headChevrons} />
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
      <Section surface="blanc" labelledBy="poles-titre" className={`${styles.ruled} ${styles.polesSection}`}>
        <TopoRings className={styles.polesRings} />
        <div className={styles.sectionHead}>
          <p className={styles.kicker}>Six sports</p>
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

      {/* Actus (2026-12-09). Aucune en cours : la section n'existe pas. */}
      {actus.length > 0 ? (
        <Section surface="blanc" labelledBy="actus-titre" className={styles.ruled}>
          <div className={styles.sectionHead}>
            <p className={styles.kicker}>Actus</p>
            <h2 id="actus-titre">Les nouvelles du club</h2>
          </div>
          <div className={styles.actusGrid}>
            {actus.map((actu) => (
              <ActuCard key={actu.slug} actu={actu} href={`/club/${CLUB.slug}/actus/${actu.slug}`} />
            ))}
          </div>
          <p className={styles.actusAll}>
            <Link href={`/club/${CLUB.slug}/actus`}>Toutes les actus</Link>
          </p>
        </Section>
      ) : null}

      {/* Agenda : les rendez-vous de la semaine, puis le planning complet. */}
      <Section surface="blanc" id="le-club" labelledBy="agenda-titre" className={styles.ruled}>
        <div className={styles.agenda}>
          <div>
            <div className={styles.sectionHead}>
              <p className={styles.kicker}>Agenda</p>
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
          </div>
          <ElevationProfile className={styles.agendaProfile} />
        </div>
      </Section>

      {/* Shop. */}
      <Section surface="blanc" labelledBy="shop-titre" className={styles.ruled}>
        <div className={styles.shop}>
          <div className={styles.shopText}>
            <p className={styles.kicker}>Shop</p>
            <h2 id="shop-titre">Le merch du club</h2>
            <p className={styles.lead}>
              Commande et paiement sur la boutique HelloAsso de l&rsquo;association — rien n&rsquo;est encaissé sur ce site.
            </p>
            <div className={styles.sectionCta}>
              <Button href={`/club/${CLUB.slug}/shop`}>Voir le shop</Button>
            </div>
            <WavyLines className={styles.shopWaves} color="cacao" count={8} />
          </div>
          <div className={styles.shopPhoto}>
            <PhotoSlot
              ratio="4/5"
              radius="card"
              caption="photo — merch du club"
              src="/photos/shop/heroshop.jpg"
              alt="Des pièces du merch Hybride Club Toulon portées en bord de mer"
            />
          </div>
        </div>
      </Section>

      {/* Partenaires, groupés par catégorie sur leur page. */}
      <Section surface="blanc" tight className={styles.ruled}>
        <PartnerBand partners={PARTNERS} href={`/club/${CLUB.slug}/partenaires`} />
      </Section>

      {/* Adhésion : le ruban de la charte porte le prix. */}
      <Section surface="blanc" labelledBy="adhesion-titre" className={styles.ruled}>
        <div className={styles.join}>
          <p className={styles.kicker}>Adhérer</p>
          <h2 id="adhesion-titre">
            La première fois, tu ne connais personne.
            <br />
            La deuxième, si.
          </h2>
          <Ribbon className={styles.joinRibbon}>
            <p className={styles.ribbonFigure}>1 € l&rsquo;année</p>
            <p className={styles.ribbonText}>Première séance en découverte, sans rien payer ni signer.</p>
          </Ribbon>
          <p className={styles.joinSupport}>
            L&rsquo;euro suffit. Si tu veux soutenir le club au-delà, tu peux ajouter un don libre au moment de l&rsquo;adhésion.
          </p>
          <div className={styles.joinCta}>
            <Button href={`/club/${CLUB.slug}/adherer`}>Adhérer pour 1 €</Button>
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
