import { CANDIDATES, CONTEXT, formatDate, PHOTOS } from '../lib/data';
import { NEWS_UPDATED_AT } from '../lib/news';
import { POLLS } from '../lib/pollsData';
import { parseFuzzyDate } from '../lib/agenda';
import { useEffect, useState } from 'react';
import { GLOSSARY } from '../data/glossary';
import { ANALYTICS_ON, countStatus, isOptedOut, setOptedOut } from '../lib/analytics';
import { useTitle } from '../lib/useTitle';

export default function MethodPage({ id }: { id?: string }) {
  useTitle(id === 'glossaire' || id?.startsWith('glossaire,') ? 'Glossaire' : 'Méthode & sources');
  // #/methode/glossaire[,<terme>] : défilement jusqu'au glossaire, ou jusqu'au terme demandé (mis en évidence).
  useEffect(() => {
    if (!id?.startsWith('glossaire')) return;
    const term = id.split(',')[1];
    const el = document.getElementById(term ? 'gl-' + term : 'glossaire');
    if (!el) return;
    const t = setTimeout(() => {
      el.scrollIntoView({ block: 'start' });
      if (term) el.classList.add('gl-flash');
    }, 50);
    return () => clearTimeout(t);
  }, [id]);
  return (
    <div style={{ maxWidth: 820 }}>
      <h1 className="page-title">Méthode & sources</h1>
      <p className="page-sub">Comment sont construits les positionnements, les moyennes de sondages et le quiz.</p>

      {CONTEXT && (
        <div className="card" style={{ marginBottom: 20 }}>
          <div className="section-title">Où en est la course ?</div>
          <p style={{ marginTop: 0, whiteSpace: 'pre-line' }}>{CONTEXT.summary}</p>
          {CONTEXT.sources && CONTEXT.sources.length > 0 && (
            <div className="tiny">
              Sources :{' '}
              {CONTEXT.sources.map((s, i) => (
                <a key={i} href={s} target="_blank" rel="noreferrer" style={{ marginRight: 8 }}>
                  [{i + 1}]
                </a>
              ))}
            </div>
          )}
        </div>
      )}

      {CONTEXT?.upcoming && CONTEXT.upcoming.length > 0 && (
        <div className="card" style={{ marginBottom: 20 }}>
          <div className="section-title">Calendrier à venir</div>
          <div className="timeline">
            {CONTEXT.upcoming.map((u, i) => (
              <div key={i} className="item">
                <div className="tiny">{parseFuzzyDate(u.date)?.label ?? u.date}</div>
                <div className="small">
                  {u.event}{' '}
                  {u.source && (
                    <a href={u.source} target="_blank" rel="noreferrer" className="tiny">
                      [source]
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="card">
        <h3>🧭 La boussole</h3>
        <p className="small">
          Chaque candidat reçoit une note de −10 à +10 sur deux axes. <b>Économie</b> : −10 = forte intervention de l'État,
          redistribution, protection sociale étendue ; +10 = libre marché, baisse des dépenses et des impôts, dérégulation.{' '}
          <b>Société</b> : −10 = priorité aux libertés individuelles, progressisme sur les mœurs, ouverture migratoire ; +10 = priorité
          à l'autorité, à l'ordre, à la fermeté pénale et migratoire, conservatisme sur les mœurs. La note de départ est établie à
          partir du programme et des propositions publiques ; la justification est affichée pour chaque candidat.
        </p>
        <p className="small">
          <b>Actualisation par les déclarations :</b> chaque jour, un script récupère les articles de presse récents mentionnant chaque
          candidat déclaré (flux RSS publics) et ses déclarations datées des 60 derniers jours. Une IA (NVIDIA Nemotron, à défaut GitHub
          Models ou Gemini) évalue si ces prises de position le déplacent par rapport à son programme. Ce déplacement est plafonné
          (± 2 points) et lissé dans le temps ; il est affiché dans le mode « Déclarations récentes » de la boussole (flèche du programme
          vers la position actuelle), toujours accompagné d'une explication. Quand aucune inflexion n'est mesurée, la boussole le dit
          explicitement.
        </p>
        <p className="small">
          <b>Explication du placement :</b> chaque mesure du programme est annotée selon son effet sur chaque axe (de −2 à +2) avec une
          phrase de justification. La fiche candidat présente les mesures qui fondent le placement et celles qui le nuancent.
        </p>
        <p className="small">
          <b>Candidats retenus :</b> seuls les candidats ayant officiellement déclaré leur candidature sont affichés (boussole, fiches,
          sondages, quiz). Les personnalités pressenties ou testées dans certaines hypothèses de sondage ne sont pas prises en compte.
        </p>
        <h3>📊 Les sondages</h3>
        <p className="small">
          Les sondages d'intentions de vote sont récupérés automatiquement depuis {POLLS.source}. La courbe est une moyenne
          pondérée par un noyau gaussien (≈ 3 semaines), qui donne plus de poids aux sondages proches dans le temps. Les hypothèses
          (ex. : Le Pen ou Bardella) sont toutes incluses. Un sondage n'est pas une prédiction : marge d'erreur de ± 2 à 3 points pour
          1 000 personnes interrogées. Dernière mise à jour : {formatDate(POLLS.updatedAt)}.
        </p>
        <h3>✅ Le quiz</h3>
        <p className="small">
          Le quiz puise dans une banque de 88 affirmations : 4 formulations par sujet, dont certaines inversées (être d'accord revient
          alors à s'opposer à la mesure). Chaque quiz en tire 10, 16 ou 22, en commençant par les sujets sur lesquels on vous connaît le
          moins et par des formulations que vous n'avez pas encore vues. Vos quiz s'additionnent : sur chaque sujet, votre position est
          la moyenne de vos réponses, chaque quiz plus ancien pesant 25 % de moins que le suivant. Cette position (de « tout à fait
          contre » à « tout à fait pour ») est comparée à celle estimée de chaque candidat sur la même échelle. L'affinité est 100 %
          moins l'écart moyen, avec un poids triple pour les sujets marqués importants. Votre position sur la boussole est calculée à
          partir des sujets liés à chaque axe. Les réponses sont stockées uniquement dans votre navigateur, et le bouton « Oublier mon
          profil » les efface.
        </p>
        <h3>📚 Les idées et précédents</h3>
        <p className="small">
          Les fiches présentent les arguments tels que les formulent leurs partisans et leurs opposants. Les précédents historiques
          sont jugés au regard de l'objectif annoncé à l'époque, d'après les évaluations publiques (Cour des comptes, France
          Stratégie, INSEE, DARES, OCDE, études académiques). Les chiffres sont des ordres de grandeur.
        </p>
        <h3>📷 Crédits photos</h3>
        <p className="small">
          Les portraits proviennent de Wikimedia Commons, sous licence libre :{' '}
          {CANDIDATES.filter((c) => PHOTOS[c.id]).map((c, i, all) => {
            const p = PHOTOS[c.id];
            return (
              <span key={c.id}>
                <b>{c.name}</b> —{' '}
                <a href={p.source} target="_blank" rel="noreferrer">
                  {p.author}
                </a>{' '}
                ({p.licenseUrl ? <a href={p.licenseUrl} target="_blank" rel="noreferrer">{p.license}</a> : p.license})
                {i < all.length - 1 ? ' ; ' : '.'}
              </span>
            );
          })}
        </p>
        <h3>🧩 Intégrer sur votre site</h3>
        <EmbedCode />
        <h3>🔒 Confidentialité</h3>
        <PrivacySection />
        <h3>⚖️ Neutralité</h3>
        <p className="small" style={{ marginBottom: 0 }}>
          Cet outil ne soutient aucun candidat. Tout positionnement sur deux axes simplifie la réalité : des candidats proches sur la
          carte peuvent diverger fortement sur un sujet précis (Europe, nucléaire, Ukraine…). Utilisez la fiche détaillée et le quiz
          pour aller plus loin, et consultez les programmes officiels. Actualités récupérées le {formatDate(NEWS_UPDATED_AT || POLLS.updatedAt)}.
        </p>
      </div>

      <div className="card" style={{ marginTop: 20 }}>
        <h2 className="section-title" id="glossaire" style={{ scrollMarginTop: 90 }}>
          Glossaire
        </h2>
        <dl className="glossary">
          {GLOSSARY.map((g) => (
            <div key={g.key} id={'gl-' + g.key} className="gl-entry">
              <dt>{g.term}</dt>
              <dd>{g.def}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}

/** Ce que le site garde et ce qu'il mesure, avec la possibilité de ne pas être compté. */
function PrivacySection() {
  const [out, setOut] = useState(isOptedOut);
  return (
    <>
      <p className="small">
        Pas de compte, pas de cookie, pas de publicité. Les réponses et le profil du quiz, le thème choisi et les préférences
        d'affichage restent dans votre navigateur et ne sont jamais envoyés.
        {ANALYTICS_ON ? (
          <>
            {' '}
            Pour savoir quelles rubriques sont utiles, le site compte les visites de façon anonyme avec{' '}
            <a href="https://www.goatcounter.com/" target="_blank" rel="noreferrer">
              GoatCounter
            </a>{' '}
            : seuls l'adresse de la page vue (« /quiz », « /sondages »…) et le site d'où vous venez sont transmis, sans cookie ni
            identifiant : ces chiffres ne permettent de reconnaître personne. Vous pouvez refuser d’être compté ci-dessous.
          </>
        ) : (
          ' Aucune mesure d’audience n’est faite.'
        )}
      </p>
      {ANALYTICS_ON && (
        <label className="toggle small" style={{ marginBottom: 16 }}>
          <input
            type="checkbox"
            checked={out}
            onChange={(e) => {
              setOptedOut(e.target.checked);
              setOut(e.target.checked);
            }}
          />
          Ne pas compter mes visites sur cet appareil
        </label>
      )}
      {ANALYTICS_ON && <p className="tiny" style={{ marginTop: -8 }}>Sur cet appareil : {STATUS_TEXT[out ? 'optout' : countStatus()]}</p>}
    </>
  );
}

const STATUS_TEXT: Record<ReturnType<typeof countStatus>, string> = {
  off: 'aucune mesure d’audience.',
  local: 'version de développement, les visites ne sont pas comptées.',
  optout: 'vos visites ne sont pas comptées (vous l’avez refusé).',
  robot: 'navigateur automatisé, les visites ne sont pas comptées.',
  on: 'vos visites sont comptées de façon anonyme (sauf si un bloqueur de publicité ou le réseau bloque goatcounter.com).',
};

const EMBEDS: [string, string][] = [
  ['#/sondages', 'Sondages, chances de qualification et simulateur de second tour'],
  ['#/idees/tableau', 'Qui pense quoi : tableau des positions'],
  ['#/boussole', 'La boussole des candidats'],
  ['#/quiz', 'Le quiz'],
  ['#/voter', 'Voter : inscription, procuration, dates'],
];

/** Code d'intégration (iframe) d'une page du site, pour un média, un blog ou une association. */
function EmbedCode() {
  const [page, setPage] = useState(EMBEDS[0][0]);
  const [copied, setCopied] = useState(false);
  const base = location.origin + location.pathname;
  const code = `<iframe src="${base}?embed${page}" title="Boussole 2027" width="100%" height="720" style="border:0;max-width:100%" loading="lazy"></iframe>`;
  return (
    <>
      <p className="small">
        Médias, blogs, associations : affichez une page de Boussole 2027 chez vous, sans en-tête ni menus, avec un lien vers le site
        complet. Gratuit, sans inscription ; merci de laisser le lien visible.
      </p>
      <div className="row wrap" style={{ gap: 8, marginBottom: 8 }}>
        <select className="search" aria-label="Page à intégrer" value={page} onChange={(e) => setPage(e.target.value)}>
          {EMBEDS.map(([h, l]) => (
            <option key={h} value={h}>
              {l}
            </option>
          ))}
        </select>
        <button
          className="btn"
          onClick={() =>
            navigator.clipboard?.writeText(code).then(
              () => (setCopied(true), setTimeout(() => setCopied(false), 2500)),
              () => window.prompt('Copiez ce code :', code),
            )
          }
        >
          {copied ? 'Code copié ✓' : 'Copier le code'}
        </button>
        <a className="btn" href={`${base}?embed${page}`} target="_blank" rel="noreferrer">
          Aperçu ↗
        </a>
      </div>
      <textarea className="search embed-code" readOnly value={code} rows={3} aria-label="Code d’intégration" onFocus={(e) => e.target.select()} />
    </>
  );
}
