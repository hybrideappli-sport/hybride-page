import { Archivo_Black, Jost } from "next/font/google";

/**
 * Polices de la charte (refonte 2026-12) : Bright Retro pour les titres, Glacial
 * Indifference pour tout le reste. Aucune des deux n'est sur Google Fonts.
 *
 * EN ATTENDANT LEURS FICHIERS, ce sont leurs replis de la charte qui portent les
 * variables : Archivo Black (titres) et Jost (texte). Auto-hébergées par
 * next/font, comme avant : aucune requête vers Google au runtime.
 *
 * Pour brancher les vraies polices, déposer les fichiers dans app/fonts/ puis
 * remplacer chaque export par un `localFont` qui garde la MÊME `variable` :
 *
 *   import localFont from "next/font/local";
 *   export const titre = localFont({
 *     src: "./fonts/BrightRetro.woff2",
 *     variable: "--font-titre",
 *     display: "swap",
 *     fallback: ["Archivo Black", "Arial Black", "sans-serif"],
 *   });
 *
 * Rien d'autre à toucher : globals.css ne lit que --font-titre et --font-texte.
 * Rappel de la charte : Bright Retro jamais sous 24px.
 */

export const titre = Archivo_Black({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-titre",
  display: "swap",
});

export const texte = Jost({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-texte",
  display: "swap",
});
