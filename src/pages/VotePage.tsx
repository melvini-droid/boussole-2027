import { CONTEXT, formatDate } from '../lib/data';
import { useTitle } from '../lib/useTitle';
import { toIcs, voteDates } from '../lib/voteDates';

const FIRST = CONTEXT?.firstRound ?? __FIRST_ROUND__;
const DATES = voteDates(FIRST, CONTEXT?.secondRound);
const DAY = 86400000;
/** Agenda publié avec le site (agenda.ics), en lien « webcal » : l'agenda du téléphone s'y abonne et le relit chaque jour. */
const SUBSCRIBE_URL = new URL('./agenda.ics', location.href).href.replace(/^https?:/, 'webcal:');

function daysUntil(iso: string) {
  return Math.ceil((new Date(iso + 'T23:59:59').getTime() - Date.now()) / DAY);
}

function downloadIcs() {
  const blob = new Blob([toIcs(DATES)], { type: 'text/calendar;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'presidentielle-2027-dates.ics';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

const STEPS: { title: string; text: React.ReactNode; links: [string, string][] }[] = [
  {
    title: '1. Vérifier que vous êtes inscrit',
    text: (
      <>
        Un déménagement, un changement d’état civil ou un premier vote ? Vérifiez votre inscription et votre bureau de vote en
        quelques secondes. À 18 ans, l’inscription est en principe automatique si vous avez fait votre recensement citoyen.
      </>
    ),
    links: [['https://www.service-public.fr/particuliers/vosdroits/demarches-et-outils/ISE', 'Vérifier ma situation électorale']],
  },
  {
    title: '2. S’inscrire sur les listes électorales',
    text: (
      <>
        En ligne avec FranceConnect, en mairie ou par courrier, avec une pièce d’identité et un justificatif de domicile (ou
        d’attache à la commune) de moins de 3 mois. Les Français de l’étranger s’inscrivent auprès de leur consulat.
      </>
    ),
    links: [['https://www.service-public.fr/particuliers/vosdroits/R16396', 'S’inscrire en ligne']],
  },
  {
    title: '3. Absent ce jour-là ? Donner procuration',
    text: (
      <>
        Vous désignez un électeur de confiance, inscrit dans n’importe quelle commune, qui votera à votre place dans votre bureau.
        La demande se fait en ligne puis se valide au commissariat, à la gendarmerie ou au consulat (ou en ligne avec l’identité
        numérique certifiée). Faites-la tôt : votre mairie doit la recevoir avant le scrutin.
      </>
    ),
    links: [
      ['https://www.maprocuration.gouv.fr/', 'Faire ma procuration'],
      ['https://www.service-public.fr/particuliers/vosdroits/F1604', 'Les règles de la procuration'],
    ],
  },
  {
    title: '4. Le jour du vote',
    text: (
      <>
        Rendez-vous dans votre bureau de vote avec une <b>pièce d’identité</b> (obligatoire dans les communes de 1 000 habitants et
        plus ; la carte électorale, elle, n’est pas indispensable). Le vote se fait en passant par l’isoloir, avec une enveloppe.
      </>
    ),
    links: [['https://www.service-public.fr/particuliers/vosdroits/F1939', 'Les pièces d’identité acceptées']],
  },
];

export default function VotePage() {
  useTitle('Voter : inscription, procuration, dates');
  return (
    <div style={{ maxWidth: 860 }}>
      <h1 className="page-title">Voter en 2027</h1>
      <p className="page-sub">
        Les dates à ne pas manquer et les démarches pour pouvoir voter : inscription, procuration, jour du scrutin. Les liens mènent aux
        sites officiels.
      </p>

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="section-title">Les dates</div>
        <ol className="vote-dates">
          {DATES.map((d) => {
            const left = daysUntil(d.date);
            return (
              <li key={d.title} className={left < 0 ? 'past' : ''}>
                <span className="vote-date">{formatDate(d.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span>
                <b>{d.title}</b>
                <span className="small muted">{d.detail}</span>
                <span className="tiny">{left < 0 ? 'Date passée' : left === 0 ? 'Aujourd’hui' : `Dans ${left} jour${left > 1 ? 's' : ''}`}</span>
              </li>
            );
          })}
        </ol>
        <div className="row wrap" style={{ gap: 8 }}>
          <button className="btn primary" onClick={downloadIcs}>
            Ajouter ces dates à mon agenda
          </button>
          <a className="btn" href={SUBSCRIBE_URL} title="L'agenda se met à jour tout seul : dates de vote, rappels de procuration, débats et échéances de campagne">
            S’abonner à l’agenda de la campagne
          </a>
        </div>
        <p className="tiny" style={{ marginBottom: 0 }}>
          Fichier .ics (Google Agenda, Outlook, Apple Calendrier…), avec un rappel deux jours avant chaque date. L’abonnement, lui,
          ajoute les rappels de procuration et les grandes échéances de la campagne, et se met à jour tout seul. Dates d’inscription
          calculées selon les règles en vigueur (6ᵉ mercredi et 6ᵉ vendredi avant le 1er tour) : vérifiez-les sur service-public.fr, qui
          fait foi.
        </p>
      </div>

      <div className="vote-steps">
        {STEPS.map((s) => (
          <section key={s.title} className="card">
            <h2 className="vote-step-title">{s.title}</h2>
            <p className="small" style={{ marginTop: 0 }}>
              {s.text}
            </p>
            <div className="row wrap" style={{ gap: 8 }}>
              {s.links.map(([href, label]) => (
                <a key={href} className="btn" href={href} target="_blank" rel="noreferrer">
                  {label} ↗
                </a>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
