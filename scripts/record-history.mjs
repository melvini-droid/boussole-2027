// Journal des changements de position des candidats (src/data/history.json), affiché dans l'application
// (« Ce qui a bougé ») : position sur la boussole (programme + inflexion récente) et position sujet par sujet.
//
//   node scripts/record-history.mjs              → compare candidates.json à l'état noté la dernière fois et ajoute les écarts
//   node scripts/record-history.mjs --bootstrap  → reconstruit le journal à partir de l'historique git de candidates.json
//
// Lancé chaque jour par le workflow, après la mise à jour et le contrôle des données.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CANDS = path.join(ROOT, 'src/data/candidates.json');
const HISTORY = path.join(ROOT, 'src/data/history.json');
const MAX_CHANGES = 300;
/** Écart minimal sur la boussole pour être signalé (échelle −10…+10). */
const AXIS_MIN = 0.2;

const round1 = (v) => Math.round(v * 10) / 10;

/** Catégorie d'une position sur un sujet (même découpage que l'application : fortement / plutôt pour, partagé…). */
export function bucket(v) {
  if (v === undefined || v === null) return null;
  if (v >= 1.5) return 2;
  if (v >= 0.5) return 1;
  if (v > -0.5) return 0;
  if (v > -1.5) return -1;
  return -2;
}

/** État à retenir pour chaque candidat déclaré. */
export function snapshot(data) {
  const out = {};
  for (const c of data?.candidates ?? []) {
    if (c.status && c.status !== 'déclaré') continue;
    out[c.id] = {
      eco: round1(c.eco + (c.drift?.eco ?? 0)),
      soc: round1(c.soc + (c.drift?.soc ?? 0)),
      issues: { ...(c.issues ?? {}) },
    };
  }
  return out;
}

/** Écarts entre deux états : déplacements sur les axes, et changements de catégorie sur les sujets. */
export function diff(before, after, data, date) {
  const changes = [];
  const byId = Object.fromEntries((data?.candidates ?? []).map((c) => [c.id, c]));
  for (const [id, now] of Object.entries(after)) {
    const was = before?.[id];
    if (!was) continue; // nouveau candidat : pas un changement de position
    for (const axis of ['eco', 'soc']) {
      if (Math.abs(now[axis] - was[axis]) >= AXIS_MIN - 1e-9) {
        const note = byId[id]?.drift?.updatedAt === date ? byId[id]?.drift?.note : undefined;
        changes.push({ date, id, kind: axis, from: was[axis], to: now[axis], ...(note ? { note } : {}) });
      }
    }
    for (const [key, v] of Object.entries(now.issues)) {
      const prev = was.issues?.[key];
      if (prev === undefined || bucket(prev) === bucket(v)) continue;
      changes.push({ date, id, kind: 'issue', key, from: prev, to: v });
    }
  }
  return changes;
}

function read(file, fallback) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
}

function save(history) {
  history.changes = history.changes.sort((a, b) => b.date.localeCompare(a.date)).slice(0, MAX_CHANGES);
  writeFileSync(HISTORY, JSON.stringify(history, null, 1) + '\n');
}

function bootstrap() {
  const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  const commits = git('log', '--reverse', '--format=%H %cs', '--', 'src/data/candidates.json').trim().split('\n').filter(Boolean);
  let state = null;
  const changes = [];
  for (const line of commits) {
    const [sha, date] = line.split(' ');
    const data = JSON.parse(git('show', `${sha}:src/data/candidates.json`));
    const snap = snapshot(data);
    if (state) changes.push(...diff(state, snap, data, date));
    state = snap;
  }
  // Puis l'état de travail (s'il diffère du dernier commit).
  const data = read(CANDS, null);
  const today = new Date().toISOString().slice(0, 10);
  const snap = snapshot(data);
  if (state) changes.push(...diff(state, snap, data, today));
  save({ updatedAt: today, since: commits[0]?.split(' ')[1] ?? today, last: snap, changes });
  console.log(`Journal reconstruit : ${changes.length} changement(s) sur ${commits.length} version(s).`);
}

function main() {
  if (process.argv.includes('--bootstrap')) return bootstrap();
  const data = read(CANDS, null);
  if (!data) return console.warn('candidates.json illisible : journal inchangé.');
  const today = new Date().toISOString().slice(0, 10);
  const history = existsSync(HISTORY) ? read(HISTORY, null) : null;
  const snap = snapshot(data);
  if (!history) {
    save({ updatedAt: today, since: today, last: snap, changes: [] });
    return console.log('Journal créé.');
  }
  const added = diff(history.last, snap, data, today);
  history.changes.push(...added);
  history.last = snap;
  history.updatedAt = today;
  save(history);
  console.log(`${added.length} changement(s) de position noté(s).`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) main();
