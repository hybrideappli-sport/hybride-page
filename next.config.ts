import { readdirSync } from "node:fs";
import { join } from "node:path";

import type { NextConfig } from "next";

/**
 * Photos disponibles pour les actus (colonne « Photo » de l'onglet Actus,
 * lib/actus/source.ts) : chemins relatifs à public/photos/, listés AU BUILD.
 *
 * Pourquoi ici. Les actus sont rendues à la requête, et sur Vercel `public/`
 * n'existe pas dans la fonction serverless (servi par le CDN) : un `readdir`
 * au rendu ne trouverait rien. Embarquer le dossier via
 * outputFileTracingIncludes ajouterait ~24 Mo de photos à la fonction pour lire
 * leurs noms. La liste est donc figée au build et inlinée par `env` — une photo
 * ajoutée au dépôt est reconnue au déploiement suivant, celui-là même qui la
 * met en ligne. En local, `next dev` la lit au démarrage.
 */
function listPhotos(dir: string, prefix = ""): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? listPhotos(join(dir, entry.name), `${prefix}${entry.name}/`)
      : /\.(jpe?g|png|webp|avif)$/i.test(entry.name)
        ? [`${prefix}${entry.name}`]
        : [],
  );
}

const nextConfig: NextConfig = {
  reactStrictMode: true,
  env: {
    ACTUS_PHOTOS: JSON.stringify(listPhotos(join(process.cwd(), "public/photos"))),
  },
  /**
   * lib/rituals/content.ts lit content/rituels/*.md via un chemin construit
   * dynamiquement (le slug) — le traçage de fichiers de Next ne peut pas le
   * résoudre statiquement et laisserait ces fichiers hors du bundle serverless
   * en production (marche en local car tout le repo est sur disque, casse
   * silencieusement sur Vercel sinon). Inclusion explicite pour les deux
   * routes qui en dépendent.
   */
  outputFileTracingIncludes: {
    "/club/*": ["content/rituels/**/*"],
    "/club/*/rituels/*": ["content/rituels/**/*"],
  },

  /**
   * Le domaine Vercel de production sert exactement le même contenu que le
   * domaine canonique, en 200 et sans `X-Robots-Tag` : Google l'a indexé en
   * double, malgré la canonique absolue posée par lib/seo.ts. Une canonique
   * est un signal agrégé parmi d'autres, pas une directive — une 301 ne laisse
   * pas ce choix au moteur. La canonique reste en place, les deux se renforcent.
   *
   * Le `has` sur `host` est compilé en `^…$` par Next (matchHas, dans
   * shared/lib/router/utils/prepare-destination) : la comparaison est ancrée et
   * porte sur le hostname seul, port retiré. Les URLs de PREVIEW —
   * `hybride-page-git-<branche>-<scope>.vercel.app` et
   * `hybride-page-<hash>-<scope>.vercel.app` — ne peuvent donc pas matcher.
   * Les points sont échappés pour qu'ils ne restent pas des jokers.
   *
   * Destination sur `www`, jamais l'apex : `hybride-club.fr` renvoie lui-même
   * un 308 vers `www` (au niveau Vercel), viser l'apex ferait deux sauts.
   * Doit rester d'accord avec SITE_URL (lib/seo.ts) — les alias de chemin du
   * tsconfig ne sont pas résolus dans ce fichier, d'où la valeur écrite ici.
   */
  async redirects() {
    return [
      /*
       * L'accueil mène droit au club (2026-11-03, demande du client) :
       * l'application est retirée du site, elle changera sûrement de nom. La
       * page « deux portes » (app/(marketing)/page.tsx) reste dans le code,
       * inatteignable, pour le jour où elle reviendrait.
       *
       * TEMPORAIRE (307), pas permanente : un 308 serait mémorisé par les
       * navigateurs et les moteurs de recherche, et rétablir une page
       * d'accueil plus tard deviendrait laborieux. Pour la rétablir : retirer
       * cette entrée, remettre SITE_URL dans app/sitemap.ts et le lien du
       * logo de ClubNav vers « / ».
       */
      {
        source: "/",
        destination: "/club/toulon",
        permanent: false,
      },
      /*
       * Adresses de sortie cassées par un changement de titre dans le tableur
       * (l'adresse est la date + le titre). En attendant une solution durable
       * (2026-12-30). Temporaires (307) : si le titre change encore, une 308
       * mémorisée par les navigateurs pointerait vers une adresse morte.
       */
      {
        source: "/club/toulon/sorties/2027-01-17-pilates",
        destination: "/club/toulon/sorties/2027-01-17-pilates-and-cookies",
        permanent: false,
      },
      {
        source: "/:path*",
        has: [{ type: "host", value: "hybride-page\\.vercel\\.app" }],
        // 301 explicite plutôt que `permanent: true`, qui produirait un 308 :
        // Next préfère 307/308 pour préserver la méthode HTTP, mais c'est bien
        // un 301 qui est attendu ici, et que tout outil de SEO sait lire.
        statusCode: 301,
        destination: "https://www.hybride-club.fr/:path*",
      },
    ];
  },
};

export default nextConfig;
