"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/Button";
import { SWEAT_PREORDER_UNTIL } from "@/lib/club/sweat-preorder";
import { SHOP_NAV_HIGHLIGHT_UNTIL } from "@/lib/config";
import { deadlinePassed } from "@/lib/countdown";
import { useRecent } from "@/lib/use-recent";
import { useLatestActuIso } from "./LatestActuContext";
import styles from "./ClubNav.module.css";

/**
 * Menu burger retiré (2026-08-28), après test auprès de proches : beaucoup de
 * gens ne le voient pas et manquent le planning, la boutique et la page club.
 * Entrées depuis le 2026-12-23 : Les sorties · Planning · Première fois ? ·
 * Actus · Partenaires · Boutique · Le club, plus le bouton « Adhérer · 1 € ».
 * C'est une convention de métier, pas une convention grand public. Les entrées
 * sont donc visibles sans clic.
 *
 * Sur mobile, la barre passe sur DEUX lignes plutôt que de raccourcir les
 * libellés : à 375px il reste 327px utiles, et logo + 3 entrées + bouton sur
 * une seule ligne les dépassent. Sur deux lignes — logo et bouton en haut, les
 * entrées en dessous — tout tient largement, sans réduire ni les textes ni les
 * zones tactiles.
 *
 * Une barre fixe en bas façon application a été envisagée puis écartée : elle
 * entrerait en collision avec la barre d'adhésion fixe de /adherer
 * (StickyJoinCta), et avec la barre d'outils de Safari sous elle.
 *
 * Le bouton d'adhésion reste un bouton plein, distinct des entrées : c'est une
 * action, pas une rubrique.
 */
/** Fenêtre de la pastille « nouveautés » d'Actus, en jours. */
const ACTUS_RECENT_DAYS = 7;

export function ClubNav({ clubSlug }: { clubSlug: string }) {
  // Masqué sur la page d'adhésion elle-même : le bouton y pointerait vers la page
  // courante, et il s'ajouterait au bouton de la page plus à la barre fixe mobile
  // — trois fois la même action à l'écran.
  const joinHref = `/club/${clubSlug}/adherer`;
  const pathname = usePathname() ?? "";
  const onJoinPage = pathname === joinHref;

  /*
   * Mise en avant du lien « Shop » jusqu'à SHOP_NAV_HIGHLIGHT_UNTIL.
   *
   * L'échéance est lue APRÈS LE MONTAGE, jamais au rendu : lire l'horloge en
   * rendant ferait de cette barre — présente sur toutes les pages du club — un
   * élément non idempotent, et une page mise en cache figerait le verdict à
   * l'heure de sa génération. Partir de `false` garde par ailleurs le premier
   * rendu client identique au HTML reçu.
   *
   * Effet de bord assumé, et plutôt heureux : le lien s'allume juste après
   * l'hydratation plutôt que d'être déjà coloré, ce qui fait une apparition
   * douce au lieu d'un état figé.
   */
  const [highlighted, setHighlighted] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setHighlighted(!deadlinePassed(SHOP_NAV_HIGHLIGHT_UNTIL)), 0);
    return () => clearTimeout(t);
  }, []);

  /*
   * « Shop » en bouton pendant la précommande du sweat (2026-11-24), jusqu'à
   * SWEAT_PREORDER_UNTIL — la même échéance que la bannière et les encarts.
   *
   * Part de `true`, à l'inverse de `highlighted` : c'est l'état de toute la
   * période où le bouton existe, et le HTML servi le montre donc d'emblée, sans
   * passer de lien à bouton sous les yeux du visiteur — la barre de navigation
   * ne doit pas bouger à l'hydratation. Après la clôture, le montage corrige.
   *
   * Une minuterie posée jusqu'à l'échéance bascule une page restée ouverte à
   * minuit le 16. Plafonnée : au-delà de ~24,8 jours, setTimeout se déclenche
   * immédiatement (délai stocké sur 32 bits).
   */
  /*
   * Pastille « nouveautés » sur « Actus » (2026-12-15) : une actu publiée
   * dans les 7 derniers jours (ou programmée). `false` au rendu serveur et au
   * premier rendu client — la pastille n'apparaît qu'après le montage, comme
   * le badge « Nouveau » du Shop. Voir lib/use-recent.ts.
   */
  const actusRecent = useRecent(useLatestActuIso(), ACTUS_RECENT_DAYS);

  const [preorderOpen, setPreorderOpen] = useState(true);
  useEffect(() => {
    const check = () => setPreorderOpen(!deadlinePassed(SWEAT_PREORDER_UNTIL));
    const first = setTimeout(check, 0);
    const msLeft = new Date(SWEAT_PREORDER_UNTIL).getTime() - Date.now();
    const atClose = msLeft > 0 && msLeft < 2 ** 31 - 1 ? setTimeout(check, msLeft + 1_000) : undefined;
    return () => {
      clearTimeout(first);
      if (atClose) clearTimeout(atClose);
    };
  }, []);

  // Entrée de la page courante : `aria-current` pour les lecteurs d'écran, et
  // un repère visuel. Préfixe : /rituels/trail compte comme « Les sorties ».
  const current = (href: string) => (pathname === href || pathname.startsWith(`${href}/`) ? "page" : undefined);

  const sortiesHref = `/club/${clubSlug}/rituels`;
  const planningHref = `/club/${clubSlug}/planning`;
  const firstTimeHref = `/club/${clubSlug}/premiere-fois`;
  const actusHref = `/club/${clubSlug}/actus`;
  const partenairesHref = `/club/${clubSlug}/partenaires`;
  const shopHref = `/club/${clubSlug}/shop`;
  const clubHref = `/club/${clubSlug}/le-club`;

  /*
   * ESSAI LOCAL (2026-12-23) — menu « trois traits » sous 1100px, à la
   * demande du client, pour comparer avec la barre à entrées visibles. Le
   * menu se referme seul quand la page change : il est ouvert POUR une
   * adresse (`openPath`), sans effet à synchroniser.
   */
  const [openPath, setOpenPath] = useState<string | null>(null);
  const menuOpen = openPath === pathname;
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenPath(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  return (
    <nav className={styles.nav} aria-label="Navigation du club">
      <div className={styles.bar}>
        {/* Vers le club, plus vers « / » : l'accueil y redirige de toute façon
            depuis le retrait de l'application (2026-11-03, next.config.ts). */}
        <Link href={`/club/${clubSlug}`} className={styles.brand}>
          {/* Pas de logo pour l'instant : il va changer (2026-12-23), le nom
              seul en attendant le nouveau fichier. */}
          Hybride
        </Link>

        {/*
         * Six entrées, toutes visibles, à toutes les tailles (2026-12-23). Pas de
         * burger ni de menu caché : en août 2026, avec un burger, les gens
         * rataient le planning — la page la plus consultée. Sur téléphone, les
         * entrées passent sur deux lignes de trois ; si un jour elles ne tiennent
         * plus, on raccourcit les libellés, on ne cache rien.
         *
         * « Première fois ? » ajoutée le 2026-12-23, avec sa page.
         *
         * Les adresses ne changent pas : « Les sorties » mène à /rituels,
         * « Boutique » à /shop — des liens déjà partagés doivent continuer à
         * marcher.
         */}
        <ul
          id="menu-club"
          className={`${styles.links} ${menuOpen ? styles.linksOpen : ""}`}
          // Un clic sur une entrée referme le menu, même si elle mène à la page courante.
          onClick={() => setOpenPath(null)}
        >
          <li>
            <Link className={styles.link} href={sortiesHref} aria-current={current(sortiesHref)}>
              Les sorties
            </Link>
          </li>
          <li>
            <Link className={styles.link} href={planningHref} aria-current={current(planningHref)}>
              Planning
            </Link>
          </li>
          <li>
            <Link className={styles.link} href={firstTimeHref} aria-current={current(firstTimeHref)}>
              Première fois ?
            </Link>
          </li>
          <li>
            <Link className={styles.link} href={actusHref} aria-current={current(actusHref)}>
              Actus
              {actusRecent ? (
                <>
                  {/* Le point ne doit pas être la seule information : le lien
                      s'annonce « Actus, nouveautés ». */}
                  <span className={styles.srOnly}>, nouveautés</span>
                  <span className={styles.newDot} aria-hidden="true" />
                </>
              ) : null}
            </Link>
          </li>
          <li>
            <Link className={styles.link} href={partenairesHref} aria-current={current(partenairesHref)}>
              Partenaires
            </Link>
          </li>
          <li>
            {preorderOpen ? (
              <Link className={`${styles.link} ${styles.shopPreorder}`} href={shopHref} aria-current={current(shopHref)}>
                Boutique{" "}
                {/* Vrai texte : le lien s'annonce « Boutique Précommande ». */}
                <span className={styles.preorderBadge}>Précommande</span>
              </Link>
            ) : (
              <Link className={`${styles.link} ${highlighted ? styles.linkNew : ""}`} href={shopHref} aria-current={current(shopHref)}>
                Boutique{highlighted ? " " : null}
                {highlighted ? <span className={styles.newBadge}>Nouveau</span> : null}
              </Link>
            )}
          </li>
          <li>
            <Link className={styles.link} href={clubHref} aria-current={current(clubHref)}>
              Le club
            </Link>
          </li>
        </ul>

        {/* Bouton d'action, à toutes les tailles. Libellé court (2026-12-23) :
            la phrase « 1 €, ça t'assure à l'année » est sur /adherer et dans le
            bloc qui précède chaque bouton Luma, là où elle sert. Masqué sur
            /adherer : il pointerait vers la page courante. */}
        {onJoinPage ? null : (
          <Button href={joinHref} size="mini" className={styles.joinCta}>
            Adhérer · 1 €
          </Button>
        )}

        <button
          type="button"
          className={styles.burger}
          aria-expanded={menuOpen}
          aria-controls="menu-club"
          aria-label={menuOpen ? "Fermer le menu" : "Ouvrir le menu"}
          onClick={() => setOpenPath(menuOpen ? null : pathname)}
        >
          <span className={`${styles.burgerBars} ${menuOpen ? styles.burgerBarsOpen : ""}`} aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}
