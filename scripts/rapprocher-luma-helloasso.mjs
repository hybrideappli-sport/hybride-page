#!/usr/bin/env node
/**
 * Rapprochement inscrits Luma ↔ adhérents HelloAsso — TRAITEMENT LOCAL ET PRIVÉ.
 *
 *   node scripts/rapprocher-luma-helloasso.mjs <inscrits-luma.csv> <adherents-helloasso.(xlsx|csv)>
 *   node scripts/rapprocher-luma-helloasso.mjs --entetes <fichier>     (intitulés de colonnes seulement)
 *
 * Pourquoi : Luma ne vérifie pas qui est adhérent. Quelqu'un peut s'inscrire,
 * venir, se blesser, et ne pas être couvert par l'assurance du club.
 *
 * Ce que fait le script : il lit les deux exports, compare par adresse mail
 * (l'adresse de l'inscription Luma ET celle donnée en réponse à la question
 * « adresse de ton adhésion HelloAsso », si elle est posée), puis par nom en
 * secours, et liste les inscrits qu'il ne retrouve pas parmi les adhérents.
 * Ceux qui ont répondu « première séance » sont listés à part : c'est permis,
 * mais l'assurance du club ne les couvre pas — il faut les prévenir.
 *
 * DONNÉES PERSONNELLES — règles :
 *  - Les fichiers d'entrée et le résultat contiennent des noms et des
 *    adresses : ils restent sur l'ordinateur. Le résultat est écrit dans
 *    `prive/` (ignoré par git, jamais publié, jamais déployé).
 *  - Rien n'est envoyé nulle part : aucune requête réseau.
 *  - Jamais dans le tableur public du site (ADR-010 : aucune donnée
 *    personnelle dans un tableur publié sur le web).
 *  - Supprimer les exports une fois la vérification faite.
 *
 * Aucune dépendance : lecteur CSV et lecteur .xlsx minimal (zip + XML) inclus.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { inflateRawSync } from "node:zlib";

// ---------------------------------------------------------------- lecture

function parseCsv(text) {
  const sep = (text.split(/\r?\n/)[0].match(/;/g) || []).length > (text.split(/\r?\n/)[0].match(/,/g) || []).length ? ";" : ",";
  const rows = [];
  let row = [], field = "", inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') inQuotes = false;
      else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === sep) { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); rows.push(row); row = []; field = "";
    } else field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows.filter((r) => r.some((v) => v.trim() !== ""));
}

/** Fichiers d'une archive zip (central directory), décompressés. */
function unzip(buf) {
  let eocd = buf.length - 22;
  while (eocd >= 0 && buf.readUInt32LE(eocd) !== 0x06054b50) eocd--;
  if (eocd < 0) throw new Error("fichier .xlsx illisible (zip)");
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  const files = {};
  for (let n = 0; n < count; n++) {
    const method = buf.readUInt16LE(p + 10);
    const size = buf.readUInt32LE(p + 20);
    const nameLen = buf.readUInt16LE(p + 28), extraLen = buf.readUInt16LE(p + 30), commentLen = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const name = buf.toString("utf8", p + 46, p + 46 + nameLen);
    const lNameLen = buf.readUInt16LE(local + 26), lExtraLen = buf.readUInt16LE(local + 28);
    const data = buf.subarray(local + 30 + lNameLen + lExtraLen, local + 30 + lNameLen + lExtraLen + size);
    files[name] = method === 8 ? inflateRawSync(data) : data;
    p += 46 + nameLen + extraLen + commentLen;
  }
  return files;
}

const xmlText = (s) =>
  s.replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");

function parseXlsx(buf) {
  const files = unzip(buf);
  const shared = [];
  const ss = files["xl/sharedStrings.xml"]?.toString("utf8") ?? "";
  for (const m of ss.matchAll(/<si>([\s\S]*?)<\/si>/g)) shared.push(xmlText(m[1]));
  const sheetName = Object.keys(files).filter((f) => /^xl\/worksheets\/sheet\d+\.xml$/.test(f)).sort()[0];
  const xml = files[sheetName].toString("utf8");
  const rows = [];
  for (const r of xml.matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)) {
    const row = [];
    for (const c of r[1].matchAll(/<c ([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const ref = /r="([A-Z]+)\d+"/.exec(c[1])?.[1] ?? "";
      const col = [...ref].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1;
      const type = /t="([^"]+)"/.exec(c[1])?.[1];
      const inner = c[2] ?? "";
      let v = /<v>([\s\S]*?)<\/v>/.exec(inner)?.[1] ?? (/<is>([\s\S]*?)<\/is>/.exec(inner)?.[1] ?? "");
      v = type === "s" ? shared[Number(v)] ?? "" : xmlText(v);
      row[col] = v;
    }
    rows.push(Array.from(row, (x) => x ?? ""));
  }
  return rows.filter((r) => r.some((v) => String(v).trim() !== ""));
}

function readTable(file) {
  const buf = readFileSync(file);
  const rows = file.toLowerCase().endsWith(".xlsx") ? parseXlsx(buf) : parseCsv(buf.toString("utf8").replace(/^﻿/, ""));
  const [header, ...data] = rows;
  return { header: header.map((h) => String(h).trim()), data };
}

// ---------------------------------------------------------- normalisation

const norm = (s) =>
  String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9@.+]+/g, " ").trim();
const email = (s) => {
  const m = String(s ?? "").toLowerCase().match(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/);
  return m ? m[0] : null;
};

/** Premier index trouvé, en essayant les motifs DANS L'ORDRE (du plus précis au plus général). */
const findFirst = (header, ...patterns) => {
  for (const p of patterns) {
    const i = header.findIndex((h) => p.test(norm(h)));
    if (i >= 0) return i;
  }
  return -1;
};

/**
 * Une personne par ligne : nom et adresses mail.
 * - Nom : celui de l'ADHÉRENT avant celui du payeur (HelloAsso distingue les
 *   deux : un parent peut payer l'adhésion de son enfant).
 * - Adresses : toutes les colonnes dont l'intitulé parle de mail, plus — côté
 *   Luma — la réponse à la question « adresse de ton adhésion HelloAsso ».
 */
function people(table, { questionEmail = false } = {}) {
  const h = table.header;
  const iFull = findFirst(h, /^name$/, /^nom complet$/, /^full ?name$/);
  const iFirst = findFirst(h, /prenom adherent/, /prenom participant/, /^first ?name$/, /^prenom$/, /prenom/);
  const iLast = findFirst(h, /^nom adherent/, /^nom participant/, /^last ?name$/, /^nom$/);
  const mailCols = h.map((x, i) => (/mail/.test(norm(x)) ? i : -1)).filter((i) => i >= 0);
  const answerCols = questionEmail ? h.map((x, i) => (/helloasso|adhesion|adherent/.test(norm(x)) ? i : -1)).filter((i) => i >= 0) : [];
  return table.data.map((r) => {
    const name = iFull >= 0 && r[iFull] ? r[iFull] : [r[iFirst] ?? "", r[iLast] ?? ""].join(" ").trim();
    const emails = [...new Set([...mailCols, ...answerCols].map((i) => email(r[i])).filter(Boolean))];
    // « première séance » : réponse permise à la question Luma depuis le
    // 2026-12-23 (séance découverte sans adhésion, mais sans assurance).
    const firstTime = answerCols.some((i) => /premiere|1re|1ere/.test(norm(r[i])));
    return { name, emails, key: norm(name), firstTime };
  });
}

// -------------------------------------------------------------------- main

const args = process.argv.slice(2);
if (args[0] === "--entetes") {
  const t = readTable(args[1]);
  console.log(`${t.data.length} lignes. Colonnes :`);
  for (const h of t.header) console.log(`  - ${h}`);
  process.exit(0);
}
if (args.length < 2) {
  console.error("usage : node scripts/rapprocher-luma-helloasso.mjs <inscrits-luma.csv> <adherents-helloasso.xlsx|csv>");
  process.exit(1);
}

const inscrits = people(readTable(args[0]), { questionEmail: true });
const adherents = people(readTable(args[1]));
const emails = new Set(adherents.flatMap((a) => a.emails));
const names = new Set(adherents.map((a) => a.key).filter(Boolean));

const lignes = inscrits.map((p) => {
  if (p.emails.some((e) => emails.has(e))) return { ...p, statut: "adhérent (adresse mail)" };
  if (p.key && names.has(p.key)) return { ...p, statut: "à vérifier — même nom, adresse différente" };
  if (p.firstTime) return { ...p, statut: "première séance — permise, mais NON COUVERTE par l'assurance : le prévenir" };
  return { ...p, statut: "NON TROUVÉ parmi les adhérents" };
});

const nonTrouves = lignes.filter((l) => l.statut.startsWith("NON"));
const aVerifier = lignes.filter((l) => l.statut.startsWith("à vérifier"));
const premieres = lignes.filter((l) => l.statut.startsWith("première"));
console.log(`${inscrits.length} inscrits · ${adherents.length} adhérents`);
console.log(
  `${lignes.length - nonTrouves.length - aVerifier.length - premieres.length} adhérents reconnus · ${premieres.length} première séance · ${aVerifier.length} à vérifier · ${nonTrouves.length} non trouvés`,
);
for (const l of [...nonTrouves, ...premieres, ...aVerifier]) console.log(`  - ${l.name || "(sans nom)"} <${l.emails.join(", ") || "sans adresse"}> : ${l.statut}`);

const dir = path.join(process.cwd(), "prive");
mkdirSync(dir, { recursive: true });
const out = path.join(dir, `rapprochement-${new Date().toISOString().slice(0, 10)}.csv`);
const csv = ["Nom;Adresses;Statut", ...lignes.map((l) => [l.name, l.emails.join(" "), l.statut].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(";"))].join("\n");
writeFileSync(out, "﻿" + csv);
console.log(`\nRésultat (privé) : ${out}`);
