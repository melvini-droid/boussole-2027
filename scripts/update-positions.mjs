// Ajuste la position des candidats selon leurs déclarations récentes, grâce à une IA gratuite.
//
// Fournisseurs, par ordre de priorité :
//  1. NVIDIA (build.nvidia.com, modèles Nemotron) si NVIDIA_API_KEY est défini — modèle réglable via NVIDIA_MODEL ;
//  2. GitHub Models (gratuit, quota journalier) avec le GITHUB_TOKEN fourni par GitHub Actions ;
//  3. Google Gemini si GEMINI_API_KEY est défini.
//
// Garde-fous :
//  - l'IA voit la position « programme », les déclarations datées du candidat (60 derniers jours) et les titres d'articles récents ;
//  - le déplacement proposé est plafonné à ±2 points et lissé (50 % ancien / 50 % nouveau) ;
//  - d'une mise à jour à l'autre, la position ne bouge pas de plus de ±0,5 point par axe (pas de saut brusque) ;
//  - si une clé est refusée (401/403) ou épuisée (429), on passe au fournisseur suivant ;
//  - sans jeton, le script ne modifie rien.
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CANDS = path.join(ROOT, 'src/data/candidates.json');
const NEWS = path.join(ROOT, 'src/data/news.json');
const MAX_DRIFT = 2;
const SMOOTH = 0.5; // 50 % ancien / 50 % nouveau : réactif sans sauts brusques
const MAX_STEP = 0.5; // déplacement maximal par axe et par mise à jour

const GH_TOKEN = process.env.GITHUB_TOKEN || process.env.GH_MODELS_TOKEN;
const GEMINI = process.env.GEMINI_API_KEY;
const GH_MODEL = process.env.GH_MODEL || 'openai/gpt-4.1-mini';
const NVIDIA = process.env.NVIDIA_API_KEY;
const NVIDIA_MODEL = process.env.NVIDIA_MODEL || 'nvidia/nemotron-3.5-super-vl-120b-a12b';

// Fournisseurs disponibles, par ordre de priorité ; un fournisseur dont la clé est refusée est écarté pour la suite.
const providers = [NVIDIA && 'nvidia', GH_TOKEN && 'github', GEMINI && 'gemini'].filter(Boolean);
const MODEL_NAMES = { nvidia: NVIDIA_MODEL, github: GH_MODEL, gemini: 'gemini-2.0-flash' };

if (!providers.length) {
  console.log('Aucun jeton IA (NVIDIA_API_KEY, GITHUB_TOKEN ou GEMINI_API_KEY) : positions inchangées.');
  process.exit(0);
}
console.log(`IA utilisée : ${providers[0]} (${MODEL_NAMES[providers[0]]}), puis en secours : ${providers.slice(1).join(', ') || 'aucun'}`);

/** Interroge le premier fournisseur disponible ; bascule sur le suivant si la clé est refusée ou le quota épuisé. */
async function ask(user) {
  while (providers.length) {
    const p = providers[0];
    try {
      const raw = p === 'nvidia' ? await askNvidia(user) : p === 'github' ? await askGitHub(user) : await askGemini(user);
      return { raw, model: MODEL_NAMES[p] };
    } catch (e) {
      // Clé refusée, quota épuisé, service indisponible ou réponse qui n'est pas du JSON (ex. « OK » renvoyé par un
      // service en panne) : on passe au fournisseur suivant plutôt que d'échouer candidat par candidat.
      if (/HTTP (401|403|404|429|5\d\d)|réponse inattendue/.test(e.message)) {
        console.warn(`⚠ ${p} indisponible (${e.message.slice(0, 80)}) : passage au fournisseur suivant.`);
        providers.shift();
        continue;
      }
      throw e;
    }
  }
  throw new Error('aucun fournisseur IA disponible');
}

async function askNvidia(user) {
  const res = await fetch('https://integrate.api.nvidia.com/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${NVIDIA}`, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      model: NVIDIA_MODEL,
      temperature: 0.1,
      max_tokens: 4000, // marge si le modèle raisonne avant de répondre
      messages: [
        // les modèles Nemotron à raisonnement acceptent cette consigne pour répondre directement
        { role: 'system', content: 'detailed thinking off\n\n' + SYSTEM },
        { role: 'user', content: user },
      ],
    }),
  });
  if (!res.ok) throw new Error(`NVIDIA HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const j = await readJson(res);
  return j.choices[0].message.content;
}

/** Lit une réponse HTTP en JSON, avec un message clair si ce n'est pas du JSON. */
async function readJson(res) {
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`réponse inattendue (HTTP ${res.status}) : ${text.slice(0, 120)}`);
  }
}

/** Extrait l'objet JSON d'une réponse (ignore un éventuel bloc <think> ou ```json). */
function parseJson(raw) {
  const s = String(raw).replace(/<think>[\s\S]*?<\/think>/g, '');
  const m = s.match(/\{[\s\S]*\}/);
  if (!m) throw new Error('réponse sans JSON : ' + s.slice(0, 120));
  return JSON.parse(m[0]);
}

const SYSTEM = `Tu es un politologue rigoureux et strictement neutre. On te donne la position d'un candidat à la présidentielle française 2027 sur deux axes (de -10 à +10), établie à partir de son programme écrit, puis ses déclarations récentes et des titres d'articles de presse récents.
Axe "eco" : -10 = très interventionniste / redistributif ; +10 = très libéral / pro-marché.
Axe "soc" : -10 = très progressiste / libertés individuelles ; +10 = très conservateur / autorité / fermeté.
Ta tâche : dire si ses prises de position RÉCENTES le situent au même endroit que son programme, ou un peu plus d'un côté.
Repères : 0 = rien de nouveau ou propos conformes au programme ; ±0,5 = une nouvelle proposition ou un discours qui accentue/adoucit nettement un marqueur (ex. nouvelle mesure fiscale, durcissement sur l'immigration, recentrage revendiqué) ; ±1 = plusieurs signaux convergents ; au-delà de ±1,5 seulement en cas de virage assumé.
Ignore les affaires judiciaires, sondages, alliances, stratégie de primaire et polémiques sans contenu programmatique.
Réponds UNIQUEMENT en JSON : {"eco": nombre entre -2 et 2, "soc": nombre entre -2 et 2, "note": "1 à 2 phrases en français, factuelles, qui citent les propos ou propositions récents à l'origine de l'inflexion, ou qui résument ce qu'il a défendu récemment et pourquoi c'est conforme à son programme"}`;

async function askGitHub(user) {
  const res = await fetch('https://models.github.ai/inference/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${GH_TOKEN}`, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      model: GH_MODEL,
      temperature: 0.1,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: SYSTEM },
        { role: 'user', content: user },
      ],
    }),
  });
  if (!res.ok) throw new Error(`GitHub Models HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const j = await readJson(res);
  return j.choices[0].message.content;
}

async function askGemini(user) {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM }] },
        contents: [{ role: 'user', parts: [{ text: user }] }],
        generationConfig: { temperature: 0.1, responseMimeType: 'application/json' },
      }),
    },
  );
  if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
  const j = await readJson(res);
  return j.candidates[0].content.parts[0].text;
}

const clamp = (v, m) => Math.max(-m, Math.min(m, v));
const round1 = (v) => Math.round(v * 10) / 10;

const data = JSON.parse(await readFile(CANDS, 'utf8'));
const news = JSON.parse(await readFile(NEWS, 'utf8'));
let changed = 0;

for (const c of data.candidates) {
  if (c.status !== 'déclaré') continue; // seuls les candidats déclarés sont analysés
  const items = news.items?.[c.id] ?? [];
  const since = new Date(Date.now() - 60 * 86400000).toISOString().slice(0, 10);
  const recentStatements = (c.statements ?? []).filter((s) => String(s.date) >= since.slice(0, String(s.date).length));
  if (items.length + recentStatements.length < 3) {
    console.log(`– ${c.name} : pas assez d'articles récents`);
    continue;
  }
  const user = `Candidat : ${c.name} (${c.party})
Position programme : eco=${c.eco}, soc=${c.soc}
Justification : ${c.ecoWhy} ${c.socWhy}
Titres récents :
${items.map((n) => `- [${n.date}] ${n.title} (${n.source || ''})`).join('\n')}`;
  try {
    // Une réponse coupée ou sans JSON arrive parfois : une seconde tentative avant d'abandonner ce candidat.
    let model, r;
    for (let attempt = 1; ; attempt++) {
      const out = await ask(user);
      model = out.model;
      try {
        r = parseJson(out.raw);
        break;
      } catch (e) {
        if (attempt >= 2) throw e;
        console.log(`  ↳ réponse incomplète, nouvelle tentative`);
        await new Promise((res) => setTimeout(res, 2000));
      }
    }
    const prev = c.drift ?? { eco: 0, soc: 0 };
    // Lissage, puis plafond du déplacement depuis la dernière mise à jour.
    const step = (from, proposed) => {
      const target = clamp((1 - SMOOTH) * from + SMOOTH * clamp(+proposed || 0, MAX_DRIFT), MAX_DRIFT);
      const limited = from + clamp(target - from, MAX_STEP);
      if (Math.abs(target - from) > MAX_STEP) console.log(`  ↳ déplacement plafonné (${round1(target - from)} → ${round1(limited - from)})`);
      return round1(clamp(limited, MAX_DRIFT));
    };
    const eco = step(prev.eco, r.eco);
    const soc = step(prev.soc, r.soc);
    c.drift = {
      eco,
      soc,
      note: String(r.note || '').slice(0, 400),
      updatedAt: new Date().toISOString().slice(0, 10),
      model,
    };
    changed++;
    console.log(`✔ ${c.name} : dérive eco ${eco}, soc ${soc}`);
  } catch (e) {
    console.warn(`✘ ${c.name} : ${e.message}`);
  }
  await new Promise((r) => setTimeout(r, 4000)); // respecte les quotas gratuits
}

await writeFile(CANDS, JSON.stringify(data, null, 1));
console.log(`${changed} candidat(s) mis à jour.`);
