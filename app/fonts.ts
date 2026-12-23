import localFont from "next/font/local";
import { Fraunces } from "next/font/google";

/**
 * Polices de la charte 2027 (docs : « charte hybride 2027.pdf », Canva).
 *
 * TEXTE — Glacial Indifference, la vraie, servie depuis ce domaine.
 * Police libre (SIL Open Font License 1.1, Alfredo Marco Pradil / Hanken
 * Design Co.) : la licence est jointe dans app/fonts/glacial-indifference/.
 * Fichiers OTF d'origine, NON modifiés (le nom « Glacial Indifference » est
 * réservé par la licence : on ne convertit ni ne renomme rien).
 *
 * TITRES — « Bright » (Modern Retro), de Dharmas Studio : police commerciale.
 * Canva la fournit pour les visuels faits dans Canva, pas pour un site. Tant
 * que la licence web n'est pas achetée, les titres prennent Fraunces (Google
 * Fonts, libre), réglée au plus près : graisse 800, axe SOFT au maximum pour
 * les empattements arrondis, grande taille optique.
 *
 * Pour brancher Bright une fois la licence web achetée : déposer le fichier
 * dans app/fonts/bright/ et remplacer `titre` ci-dessous par
 *
 *   export const titre = localFont({
 *     src: "./fonts/bright/Bright-Regular.woff2",
 *     variable: "--font-titre",
 *     display: "swap",
 *   });
 *
 * Rien d'autre à toucher : globals.css ne lit que --font-titre et --font-texte.
 */

export const texte = localFont({
  src: [
    { path: "./fonts/glacial-indifference/GlacialIndifference-Regular.otf", weight: "400", style: "normal" },
    { path: "./fonts/glacial-indifference/GlacialIndifference-Italic.otf", weight: "400", style: "italic" },
    { path: "./fonts/glacial-indifference/GlacialIndifference-Bold.otf", weight: "700", style: "normal" },
  ],
  variable: "--font-texte",
  display: "swap",
  fallback: ["Jost", "system-ui", "sans-serif"],
});

/** Repli de Bright, en attendant sa licence web. */
export const titre = Fraunces({
  subsets: ["latin"],
  weight: "variable",
  style: ["normal", "italic"],
  axes: ["SOFT", "opsz"],
  variable: "--font-titre",
  display: "swap",
});
