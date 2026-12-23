import { Jost } from "next/font/google";

/**
 * Polices de la charte : Bright Retro (titres) et Glacial Indifference (texte).
 * Aucune des deux n'est sur Google Fonts, et leurs fichiers ne sont pas encore
 * fournis.
 *
 * EN ATTENDANT, une seule famille porte tout le site : Jost, géométrique et
 * proche de Glacial Indifference. Archivo Black, le repli prévu pour les
 * titres, a été retiré le 2026-12-23 : trop épais, il donnait au site un air
 * bon marché. Les titres prennent Jost en demi-gras.
 *
 * Pour brancher les vraies polices, déposer les fichiers dans app/fonts/ puis
 * remplacer cet export par des `localFont` (next/font/local) qui exposent
 * `--font-texte` (Glacial) et `--font-titre` (Bright Retro), et repointer
 * `--hy-font-display` sur `--font-titre` dans globals.css. Rappel de la
 * charte : Bright Retro jamais sous 24px.
 */
export const texte = Jost({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-texte",
  display: "swap",
});
