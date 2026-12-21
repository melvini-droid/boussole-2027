// Contrôle des données actualisées avant leur enregistrement (job quotidien du workflow).
//
//   node scripts/validate-data.mjs             → vérifie, code de sortie 1 si un fichier est invalide
//   node scripts/validate-data.mjs --restore   → remet la dernière version enregistrée (git HEAD) de chaque
//                                                fichier invalide, et sort en succès : le site garde des
//                                                données d'hier plutôt que de publier des données cassées.
//
// Objectif : attraper un changement de structure d'une source (page Wikipédia, flux RSS, réponse de l'IA)
// qui produirait des fichiers vides, tronqués ou aberrants.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DAY = 86400000;
const isDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}/.test(s) && !isNaN(Date.parse(s.slice(0, 10)));
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);

/** Sondages : structure, valeurs plausibles, et pas de perte massive par rapport à la veille. */
export function checkPolls(data, previous, now = Date.now()) {
  const errors = [];
  if (!data || typeof data !== 'object') return ['fichier illisible'];
  if (typeof data.source !== 'string' || !isDate(data.updatedAt)) errors.push('source ou updatedAt manquant');
  for (const [key, min] of [
    ['firstRound', 20],
    ['secondRound', 0],
  ]) {
    const list = data[key];
    if (!Array.isArray(list)) {
      errors.push(`${key} absent`);
      continue;
    }
    const before = Array.isArray(previous?.[key]) ? previous[key].length : 0;
    const floor = Math.max(min, Math.floor(before * 0.8));
    if (list.length < floor) errors.push(`${key} : ${list.length} sondages (au moins ${floor} attendus, ${before} la veille)`);
    list.forEach((p, i) => {
      const where = `${key}[${i}] (${p?.institute ?? '?'} ${p?.fieldEnd ?? '?'})`;
      if (typeof p?.institute !== 'string' || !p.institute.trim()) errors.push(`${where} : institut manquant`);
      if (!isDate(p?.fieldEnd)) errors.push(`${where} : date invalide`);
      else if (Date.parse(p.fieldEnd) > now + 2 * DAY || p.fieldEnd < '2024-01-01') errors.push(`${where} : date hors période`);
      const r = p?.results;
      if (!r || typeof r !== 'object' || Object.keys(r).length < 2) {
        errors.push(`${where} : résultats manquants`);
        return;
      }
      if (!Object.values(r).every((v) => isNum(v) && v >= 0 && v <= 100)) errors.push(`${where} : pourcentage invalide`);
      else if (key === 'firstRound' && (sum(r) < 90 || sum(r) > 110)) errors.push(`${where} : total ${sum(r)} %`);
      else if (key === 'secondRound' && (sum(r) < 95 || sum(r) > 105)) errors.push(`${where} : total ${sum(r)} %`);
      if (key === 'secondRound' && !(Array.isArray(p.matchup) && p.matchup.length === 2)) errors.push(`${where} : duel invalide`);
    });
  }
  return errors;
}

/** Actualités : liens valides, et pas de flux soudain vide. */
export function checkNews(data, previous) {
  if (!data || typeof data !== 'object' || !data.items || typeof data.items !== 'object') return ['fichier illisible'];
  const errors = [];
  if (!isDate(data.updatedAt)) errors.push('updatedAt manquant');
  const all = Object.values(data.items).flat();
  const before = previous?.items ? Object.values(previous.items).flat().length : 0;
  if (all.length < Math.floor(before * 0.5)) errors.push(`${all.length} articles (${before} la veille)`);
  all.forEach((n, i) => {
    if (typeof n?.title !== 'string' || !n.title.trim()) errors.push(`article ${i} : titre manquant`);
    if (typeof n?.url !== 'string' || !/^https?:\/\//.test(n.url)) errors.push(`article ${i} : lien invalide`);
  });
  return errors;
}

/** Candidats : positions dans les bornes, inflexion plafonnée, aucun candidat perdu. */
export function checkCandidates(data, previous) {
  if (!data || !Array.isArray(data.candidates)) return ['fichier illisible'];
  const errors = [];
  const ids = new Set(data.candidates.map((c) => c?.id));
  // Résultats du soir de l'élection (saisis à la main) : scores entre 0 et 100, candidats connus.
  for (const [i, r] of (data.context?.results ?? []).entries()) {
    if (![1, 2].includes(r?.round) || !isDate(r?.date) || typeof r?.label !== 'string') errors.push(`résultats[${i}] : tour, date ou libellé invalide`);
    for (const [id, v] of Object.entries(r?.scores ?? {})) {
      if (!ids.has(id)) errors.push(`résultats[${i}] : candidat inconnu ${id}`);
      if (!isNum(v) || v < 0 || v > 100) errors.push(`résultats[${i}] : score invalide pour ${id}`);
    }
  }
  for (const c of previous?.candidates ?? []) if (!ids.has(c.id)) errors.push(`candidat disparu : ${c.id}`);
  for (const c of data.candidates) {
    const who = c?.id ?? '?';
    if (!c?.id || !c?.name || !c?.color) errors.push(`${who} : id, nom ou couleur manquant`);
    for (const k of ['eco', 'soc']) if (!isNum(c?.[k]) || Math.abs(c[k]) > 10) errors.push(`${who} : ${k} hors de −10…+10`);
    if (c?.drift) for (const k of ['eco', 'soc']) if (!isNum(c.drift[k]) || Math.abs(c.drift[k]) > 2) errors.push(`${who} : inflexion ${k} hors de ±2`);
    for (const [k, v] of Object.entries(c?.issues ?? {})) if (!isNum(v) || Math.abs(v) > 2) errors.push(`${who} : sujet ${k} hors de −2…+2`);
    // Garde-fou contre les mises à jour aberrantes (IA comprise) : pas de saut brusque en un jour.
    const before = previous?.candidates?.find((p) => p?.id === c?.id);
    if (before) {
      for (const k of ['eco', 'soc']) {
        // Position « programme » : elle ne change qu'à la publication d'un programme, jamais de beaucoup d'un coup.
        const moved = isNum(c?.[k]) && isNum(before[k]) ? c[k] - before[k] : 0;
        if (Math.abs(moved) > 2) errors.push(`${who} : position ${k} qui bouge de ${moved.toFixed(1)} en une mise à jour (max ±2)`);
        const d = (c?.drift?.[k] ?? 0) - (before.drift?.[k] ?? 0);
        if (isNum(d) && Math.abs(d) > 1) errors.push(`${who} : inflexion ${k} qui bouge de ${d.toFixed(1)} en une mise à jour (max ±1)`);
      }
      for (const [k, v] of Object.entries(c?.issues ?? {})) {
        const p = before.issues?.[k];
        if (isNum(p) && isNum(v) && ((p >= 1 && v <= -1) || (p <= -1 && v >= 1)))
          errors.push(`${who} : revirement suspect sur ${k} (${p} → ${v}) — à confirmer à la main`);
      }
    }
  }
  return errors;
}

const FILES = [
  ['src/data/polls.json', checkPolls],
  ['src/data/news.json', checkNews],
  ['src/data/candidates.json', checkCandidates],
];

function committed(file) {
  try {
    return execFileSync('git', ['show', `HEAD:${file}`], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] });
  } catch {
    return null;
  }
}

function main() {
  const restore = process.argv.includes('--restore');
  const ci = !!process.env.GITHUB_ACTIONS;
  let invalid = 0;
  for (const [file, check] of FILES) {
    const prevText = committed(file);
    let errors;
    try {
      errors = check(JSON.parse(readFileSync(path.join(ROOT, file), 'utf8')), prevText ? JSON.parse(prevText) : null);
    } catch (e) {
      errors = [`JSON invalide : ${e.message}`];
    }
    if (!errors.length) {
      console.log(`✓ ${file}`);
      continue;
    }
    invalid++;
    const summary = `${errors.length} problème(s) : ${errors.slice(0, 5).join(' ; ')}${errors.length > 5 ? ' ; …' : ''}`;
    if (restore && prevText !== null) {
      writeFileSync(path.join(ROOT, file), prevText);
      console.log(ci ? `::warning file=${file}::Données rejetées, version précédente conservée. ${summary}` : `⚠ ${file} rejeté, version précédente remise. ${summary}`);
    } else {
      console.log(ci ? `::error file=${file}::${summary}` : `✗ ${file} : ${summary}`);
    }
  }
  if (invalid && !restore) process.exit(1);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
