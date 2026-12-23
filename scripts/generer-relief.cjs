/**
 * Génère public/relief/toulon.png, le masque du relief de Toulon.
 *
 *   node scripts/generer-relief.cjs <source.png> [sortie.png] [--droite=N] [--bas=N]
 *
 * Source : l'export topolines.app de Toulon, vue LARGE (« Toulon-1x-
 * topolines.app.png », traits violets sur fond transparent, 1024 × 1040).
 * Le gros plan (« … (1).png ») a été écarté le 2026-12-23 : trop zoomé, trop
 * peu de lignes une fois étalé sur une section. Le site n'utilise du résultat que le canal alpha
 * (mask-image, components/ui/Relief.tsx) : traits fins et réguliers, recolorés
 * par la page.
 *
 * Étapes, chacune contre un défaut constaté à l'écran :
 *  - rognage des bords vides ou des bouts arrondis (--droite, --bas ; par
 *    défaut 120 px en bas, vides dans la vue large) ;
 *  - agrandissement x2 puis prolongement en MIROIR le temps du calcul : sans
 *    lui, les lignes s'arrêtaient à mi-épaisseur des bords ;
 *  - petits trous bouchés : là où deux courbes se touchent, ils créaient de
 *    petites boucles ;
 *  - squelettisation Zhang-Suen : la ligne centrale de chaque trait. Une
 *    simple érosion faisait des pâtés là où les traits se rejoignent ;
 *  - élagage des ergots et des miettes isolées, puis trait régulier de 1 px
 *    et léger flou.
 *
 * `sharp` vient avec Next (dépendance optionnelle) : pas d'installation à part.
 */
const path = require("node:path");
const sharp = require(require.resolve("sharp", { paths: [path.dirname(require.resolve("next/package.json"))] }));

const SCALE = 2;
const RADIUS = 1;

async function main() {
  const args = process.argv.slice(2);
  const flag = (name, dflt) => Number(args.find((a) => a.startsWith(`--${name}=`))?.split("=")[1] ?? dflt);
  const CROP_RIGHT = flag("droite", 0);
  const CROP_BOTTOM = flag("bas", 120);
  const [src, out = path.join(__dirname, "..", "public", "relief", "toulon.png")] = args.filter((a) => !a.startsWith("--"));
  if (!src) throw new Error("usage : node scripts/generer-relief.cjs <source.png> [sortie.png]");

  const meta = await sharp(src).metadata();
  const cropped = await sharp(src)
    .extract({ left: 0, top: 0, width: meta.width - CROP_RIGHT, height: meta.height - CROP_BOTTOM })
    .png()
    .toBuffer();
  const cm = await sharp(cropped).metadata();
  const w = cm.width * SCALE, h = cm.height * SCALE, pad = 40 * SCALE;
  const W = w + 2 * pad, H = h + 2 * pad;
  const resized = await sharp(cropped).ensureAlpha().resize(w, h, { kernel: "lanczos3" }).png().toBuffer();
  const { data } = await sharp(resized)
    .extend({ top: pad, bottom: pad, left: pad, right: pad, extendWith: "mirror" })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const img = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) img[i] = data[i * 4 + 3] > 110 ? 1 : 0;

  // Petits trous du fond (4-connexité), qui ne touchent pas le bord : bouchés.
  const minHole = 90 * SCALE * SCALE, seen = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) {
    if (img[i] || seen[i]) continue;
    const st = [i], comp = [];
    seen[i] = 1;
    let edge = false;
    while (st.length) {
      const j = st.pop();
      comp.push(j);
      const x = j % W, y = (j / W) | 0;
      if (x === 0 || y === 0 || x === W - 1 || y === H - 1) edge = true;
      const n = [x > 0 ? j - 1 : -1, x < W - 1 ? j + 1 : -1, y > 0 ? j - W : -1, y < H - 1 ? j + W : -1];
      for (const k of n) if (k >= 0 && !img[k] && !seen[k]) { seen[k] = 1; st.push(k); }
    }
    if (!edge && comp.length < minHole) for (const j of comp) img[j] = 1;
  }

  // Zhang-Suen.
  for (let changed = true, it = 0; changed && it < 80; it++) {
    changed = false;
    for (const step of [0, 1]) {
      const del = [];
      for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
        const i = y * W + x;
        if (!img[i]) continue;
        const p2 = img[i - W], p3 = img[i - W + 1], p4 = img[i + 1], p5 = img[i + W + 1];
        const p6 = img[i + W], p7 = img[i + W - 1], p8 = img[i - 1], p9 = img[i - W - 1];
        const B = p2 + p3 + p4 + p5 + p6 + p7 + p8 + p9;
        if (B < 2 || B > 6) continue;
        const s = [p2, p3, p4, p5, p6, p7, p8, p9, p2];
        let A = 0;
        for (let k = 0; k < 8; k++) if (s[k] === 0 && s[k + 1] === 1) A++;
        if (A !== 1) continue;
        const ok = step === 0 ? p2 * p4 * p6 === 0 && p4 * p6 * p8 === 0 : p2 * p4 * p8 === 0 && p2 * p6 * p8 === 0;
        if (ok) del.push(i);
      }
      if (del.length) { changed = true; for (const i of del) img[i] = 0; }
    }
  }

  // Élagage des ergots (bouts libres).
  const nb = (i) => img[i - W - 1] + img[i - W] + img[i - W + 1] + img[i - 1] + img[i + 1] + img[i + W - 1] + img[i + W] + img[i + W + 1];
  for (let p = 0; p < 7 * SCALE; p++) {
    const del = [];
    for (let y = 3; y < H - 3; y++) for (let x = 3; x < W - 3; x++) { const i = y * W + x; if (img[i] && nb(i) <= 1) del.push(i); }
    for (const i of del) img[i] = 0;
  }

  // Miettes : fragments isolés trop courts pour être une courbe de niveau.
  const lab = new Uint8Array(W * H), minLen = 30 * SCALE;
  for (let i = 0; i < W * H; i++) {
    if (!img[i] || lab[i]) continue;
    const st = [i], comp = [];
    lab[i] = 1;
    while (st.length) {
      const j = st.pop();
      comp.push(j);
      for (const d of [-W - 1, -W, -W + 1, -1, 1, W - 1, W, W + 1]) { const k = j + d; if (k >= 0 && k < W * H && img[k] && !lab[k]) { lab[k] = 1; st.push(k); } }
    }
    if (comp.length < minLen) for (const j of comp) img[j] = 0;
  }

  // Trait régulier, recadré sur l'image utile.
  const R = Math.ceil(RADIUS), thick = Buffer.alloc(w * h);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!img[y * W + x]) continue;
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      if (dx * dx + dy * dy > RADIUS * RADIUS) continue;
      const xx = x + dx - pad, yy = y + dy - pad;
      if (xx >= 0 && yy >= 0 && xx < w && yy < h) thick[yy * w + xx] = 255;
    }
  }
  const alpha = await sharp(thick, { raw: { width: w, height: h, channels: 1 } }).blur(0.6).extractChannel(0).raw().toBuffer();
  const la = Buffer.alloc(w * h * 2);
  for (let i = 0; i < w * h; i++) { la[i * 2] = 255; la[i * 2 + 1] = alpha[i]; }
  await sharp(la, { raw: { width: w, height: h, channels: 2 } }).toColourspace("b-w").png({ compressionLevel: 9 }).toFile(out);
  console.log(`${out} : ${w}×${h}`);
}

main().catch((err) => { console.error(err); process.exit(1); });
