/**
 * Les deux seuls endroits qui ne peuvent pas lire le CSS — la couleur de la
 * barre du navigateur (app/layout.tsx) et celles du manifeste PWA
 * (app/manifest.ts) — prennent leur valeur ici. Miroir de `--c-nuit` dans
 * app/globals.css : les deux doivent rester identiques.
 */
export const NUIT = "#140d22";
