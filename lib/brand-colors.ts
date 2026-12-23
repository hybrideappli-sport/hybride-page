/**
 * Les deux seuls endroits qui ne peuvent pas lire le CSS — la couleur de la
 * barre du navigateur (app/layout.tsx) et celles du manifeste PWA
 * (app/manifest.ts) — prennent leur valeur ici. Miroir de `--c-blanc` dans
 * app/globals.css : la charte 2027 est claire, la barre suit le fond.
 */
export const BLANC = "#f0ede6";
