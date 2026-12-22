// Soirée électorale : récupère les résultats nationaux et les inscrit dans candidates.json → context.results.
//
//   RESULTS_URL=https://… node scripts/update-results.mjs
//
// Variables :
//   RESULTS_URL    adresse du fichier de résultats (CSV ou JSON), par exemple le fichier national publié par le
//                  ministère de l'Intérieur sur data.gouv.fr. Sans adresse, le script ne fait rien.
//   RESULTS_ROUND  1 ou 2 (par défaut : 2 à partir du jour du second tour, sinon 1)
//   RESULTS_FINAL  « true » quand les résultats sont définitifs (proclamés par le Conseil constitutionnel)
//   RESULTS_LABEL  texte affiché (par défaut : « Ministère de l'Intérieur, résultats provisoires à HH h MM »)
//
// Formats acceptés (le ministère a changé de format d'une élection à l'autre, d'où la tolérance) :
// - CSV (séparateur ; ou ,) avec une colonne de nom (« Nom », « Candidat »…) et une colonne de pourcentage des
//   suffrages exprimés (« % Voix/Exp », « Pourcentage exprimés »…), éventuellement « Prénom » à part ;
//   ou un fichier « large » (une seule ligne, colonnes répétées Nom / Prénom / % Voix/Exp pour chaque candidat) ;
// - JSON : liste d'objets { nom | name | candidat, pourcentage | pct | percent | exprimes } (ou dans « candidats »).
// Chaque nom est rapproché d'un candidat déclaré par son nom de famille ; les autres sont ignorés.
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FILE = path.join(ROOT, 'src/data/candidates.json');

const norm = (s) =>
  String(s ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z]+/g, ' ')
    .trim();
const num = (v) => {
  const n = parseFloat(String(v ?? '').replace(/\s|%/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
};

function splitCsv(text) {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter((l) => l.trim());
  const sep = (lines[0].match(/;/g) ?? []).length >= (lines[0].match(/,/g) ?? []).length ? ';' : ',';
  const cells = (l) => {
    const out = [];
    let cur = '';
    let q = false;
    for (const ch of l) {
      if (ch === '"') q = !q;
      else if (ch === sep && !q) {
        out.push(cur);
        cur = '';
      } else cur += ch;
    }
    out.push(cur);
    return out.map((c) => c.trim());
  };
  return lines.map(cells);
}

const isName = (h) => /^(nom|candidat|name)/.test(norm(h));
const isFirst = (h) => /^prenom/.test(norm(h));
const isPct = (h) => /exp/.test(norm(h)) && (/%|pourc|pct/.test(h.toLowerCase()) || /voix exp/.test(norm(h)));
const isTurnout = (h) => /% ?vot.*ins|participation/.test(h.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''));

/** Lignes { name, pct } et participation éventuelle, à partir d'un CSV. */
export function parseCsv(text) {
  const rows = splitCsv(text);
  const head = rows[0];
  const turnoutCol = head.findIndex(isTurnout);
  // Format « long » : une ligne par candidat.
  const iName = head.findIndex(isName);
  const iPct = head.findIndex(isPct);
  const iFirst = head.findIndex(isFirst);
  const repeated = head.filter(isName).length > 1;
  let lines = [];
  if (!repeated && iName >= 0 && iPct >= 0) {
    lines = rows.slice(1).map((r) => ({ name: `${iFirst >= 0 ? r[iFirst] + ' ' : ''}${r[iName]}`, pct: num(r[iPct]) }));
  } else {
    // Format « large » : une ligne, groupes de colonnes répétés par candidat.
    const r = rows[1] ?? [];
    head.forEach((h, i) => {
      if (!isName(h)) return;
      const first = head.slice(i + 1, i + 4).findIndex(isFirst);
      const pctAt = head.slice(i + 1).findIndex(isPct);
      if (pctAt < 0) return;
      lines.push({ name: `${first >= 0 ? r[i + 1 + first] + ' ' : ''}${r[i]}`, pct: num(r[i + 1 + pctAt]) });
    });
  }
  const turnout = turnoutCol >= 0 ? num(rows[1]?.[turnoutCol]) : null;
  return { lines: lines.filter((l) => l.name.trim() && l.pct !== null), turnout };
}

/** Même chose à partir d'un JSON. */
export function parseJson(data) {
  const list = Array.isArray(data) ? data : (data.candidats ?? data.candidates ?? data.resultats ?? []);
  const pick = (o, keys) => keys.map((k) => o?.[k]).find((v) => v !== undefined);
  const lines = list
    .map((o) => ({ name: `${pick(o, ['prenom', 'firstName']) ?? ''} ${pick(o, ['nom', 'name', 'candidat', 'lastName']) ?? ''}`.trim(), pct: num(pick(o, ['pourcentage', 'pct', 'percent', 'exprimes', 'rapportExprimes'])) }))
    .filter((l) => l.name && l.pct !== null);
  const turnout = num(pick(data, ['participation', 'turnout']));
  return { lines, turnout };
}

/** Rapproche les noms des candidats déclarés (nom de famille, accents et tirets ignorés). */
export function matchCandidates(lines, candidates) {
  const scores = {};
  for (const c of candidates.filter((c) => c.status === 'déclaré')) {
    const last = norm(c.name.split(' ').slice(-1)[0]);
    const full = norm(c.name);
    const hit = lines.find((l) => norm(l.name) === full) ?? lines.find((l) => norm(l.name).split(' ').includes(last));
    if (hit) scores[c.id] = hit.pct;
  }
  return scores;
}

async function main() {
  const url = process.env.RESULTS_URL;
  if (!url) {
    console.log('RESULTS_URL absent : rien à faire.');
    return;
  }
  const res = await fetch(url, { headers: { 'User-Agent': 'boussole2027-bot/1.0 (outil pedagogique open source)' } });
  if (!res.ok) throw new Error(`Téléchargement impossible (${res.status})`);
  const text = await res.text();
  const parsed = /^\s*[[{]/.test(text) ? parseJson(JSON.parse(text)) : parseCsv(text);
  const data = JSON.parse(readFileSync(FILE, 'utf8'));
  const ctx = (data.context ??= {});
  const scores = matchCandidates(parsed.lines, data.candidates);
  if (Object.keys(scores).length < 2) throw new Error(`Seulement ${Object.keys(scores).length} candidat(s) reconnu(s) : format inattendu, rien n'est modifié.`);
  const total = Object.values(scores).reduce((a, b) => a + b, 0);
  if (total < 50 || total > 100.5) throw new Error(`Total incohérent (${total.toFixed(1)} %) : rien n'est modifié.`);

  const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' });
  const round = Number(process.env.RESULTS_ROUND) || (ctx.secondRound && today >= ctx.secondRound ? 2 : 1);
  const time = new Date().toLocaleTimeString('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit' }).replace(':', ' h ');
  const final = process.env.RESULTS_FINAL === 'true';
  const entry = {
    round,
    date: round === 2 ? (ctx.secondRound ?? today) : (ctx.firstRound ?? today),
    final,
    label: process.env.RESULTS_LABEL || (final ? 'Résultats officiels' : `Ministère de l'Intérieur, résultats provisoires à ${time}`),
    source: url,
    ...(parsed.turnout !== null ? { turnout: parsed.turnout } : {}),
    scores,
  };
  // Un seul enregistrement par tour : la dernière mise à jour remplace la précédente.
  ctx.results = [...(ctx.results ?? []).filter((r) => r.round !== round), entry].sort((a, b) => a.round - b.round);
  writeFileSync(FILE, JSON.stringify(data, null, 2) + '\n');
  console.log(`Tour ${round} : ${Object.keys(scores).length} candidats, ${entry.label}.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  main().catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
