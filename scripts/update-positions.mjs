// Ajuste la position des candidats selon leurs déclarations récentes, grâce à une IA gratuite.
//
// Fournisseur par défaut : GitHub Models (gratuit, quota journalier), appelé avec le GITHUB_TOKEN
// fourni automatiquement dans GitHub Actions (permission `models: read`). Aucune clé à créer.
// Alternative : définir GEMINI_API_KEY (offre gratuite de Google AI Studio).
//
// Garde-fous :
//  - l'IA ne voit que les titres d'articles récents + la position « programme » ;
//  - le déplacement proposé est plafonné à ±2 points et lissé (70 % ancien / 30 % nouveau) ;
//  - sans jeton, le script ne modifie rien.
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CANDS = path.join(ROOT, 'src/data/candidates.json');
const NEWS = path.join(ROOT, 'src/data/news.json');
const MAX_DRIFT = 2;
const SMOOTH = 0.3;

const GH_TOKEN = process.env.GITHUB_TOKEN || process.env.GH_MODELS_TOKEN;
const GEMINI = process.env.GEMINI_API_KEY;
const GH_MODEL = process.env.GH_MODEL || 'openai/gpt-4.1-mini';

if (!GH_TOKEN && !GEMINI) {
  console.log('Aucun jeton IA (GITHUB_TOKEN ou GEMINI_API_KEY) : positions inchangées.');
  process.exit(0);
}

const SYSTEM = `Tu es un politologue rigoureux et strictement neutre. On te donne la position d'un candidat à la présidentielle française 2027 sur deux axes (de -10 à +10), établie à partir de son programme, et des titres d'articles de presse récents le concernant.
Axe "eco" : -10 = très social / interventionniste / redistributif ; +10 = très libéral / pro-marché.
Axe "soc" : -10 = très progressiste / permissif / libertaire ; +10 = très conservateur / ferme / autoritaire.
Ta tâche : estimer si ses déclarations RÉCENTES le déplacent par rapport à cette position de programme. La plupart du temps, le déplacement est nul ou très faible. Ne déplace que si plusieurs titres montrent clairement une inflexion (nouvelle proposition, durcissement, recentrage). Ignore les affaires judiciaires, sondages, alliances et polémiques sans contenu programmatique.
Réponds UNIQUEMENT en JSON : {"eco": nombre entre -2 et 2, "soc": nombre entre -2 et 2, "note": "1 à 2 phrases en français, factuelles, expliquant l'inflexion ou indiquant qu'aucune inflexion nette n'est observée"}`;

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
  const j = await res.json();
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
  const j = await res.json();
  return j.candidates[0].content.parts[0].text;
}

const clamp = (v, m) => Math.max(-m, Math.min(m, v));
const round1 = (v) => Math.round(v * 10) / 10;

const data = JSON.parse(await readFile(CANDS, 'utf8'));
const news = JSON.parse(await readFile(NEWS, 'utf8'));
let changed = 0;

for (const c of data.candidates) {
  const items = news.items?.[c.id] ?? [];
  if (items.length < 3) {
    console.log(`– ${c.name} : pas assez d'articles récents`);
    continue;
  }
  const user = `Candidat : ${c.name} (${c.party})
Position programme : eco=${c.eco}, soc=${c.soc}
Justification : ${c.ecoWhy} ${c.socWhy}
Titres récents :
${items.map((n) => `- [${n.date}] ${n.title} (${n.source || ''})`).join('\n')}`;
  try {
    const raw = GH_TOKEN ? await askGitHub(user) : await askGemini(user);
    const r = JSON.parse(raw.replace(/^```json|```$/g, '').trim());
    const prev = c.drift ?? { eco: 0, soc: 0 };
    const eco = round1(clamp((1 - SMOOTH) * prev.eco + SMOOTH * clamp(+r.eco || 0, MAX_DRIFT), MAX_DRIFT));
    const soc = round1(clamp((1 - SMOOTH) * prev.soc + SMOOTH * clamp(+r.soc || 0, MAX_DRIFT), MAX_DRIFT));
    c.drift = {
      eco,
      soc,
      note: String(r.note || '').slice(0, 400),
      updatedAt: new Date().toISOString().slice(0, 10),
      model: GH_TOKEN ? GH_MODEL : 'gemini-2.0-flash',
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
