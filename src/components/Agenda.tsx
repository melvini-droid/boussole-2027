import { CONTEXT } from '../lib/data';
import { recentEvents, upcomingAgenda } from '../lib/agenda';
import { hrefFor } from '../lib/route';

/** Prochaines échéances de la campagne et derniers faits marquants (données : context dans candidates.json). */
export default function Agenda({ limit = 4 }: { limit?: number }) {
  // Les prochaines échéances, plus toujours les dates officielles du scrutin (parrainages, 1ᵉʳ et 2ᵈ tour).
  const next = upcomingAgenda(CONTEXT).filter((it, i) => i < limit || it.key);
  const past = recentEvents(CONTEXT, 3);
  if (!next.length && !past.length) return null;
  return (
    <section className="agenda grid-2 even" aria-label="Agenda de la campagne">
      {next.length > 0 && (
        <div className="card">
          <div className="section-title">Prochaines échéances</div>
          <ol className="agenda-list">
            {next.map((it, i) => (
              <li key={i} className={it.key ? 'key' : ''}>
                <span className="agenda-date">{it.label}</span>
                <span className="small">
                  {it.text}{' '}
                  {it.url && (
                    <a href={it.url} target="_blank" rel="noreferrer" className="tiny">
                      [source]
                    </a>
                  )}
                </span>
              </li>
            ))}
          </ol>
          <a className="btn" href={hrefFor('voter')} style={{ marginTop: 10 }}>
            Inscription, procuration, dates limites : tout pour voter →
          </a>
          <span className="tiny">
            <a href={hrefFor('methode')}>Tout le calendrier et l'état de la course →</a>
            {' · '}
            <a href={new URL('./agenda.ics', location.href).href.replace(/^https?:/, 'webcal:')}>S’abonner à l’agenda</a>
          </span>
        </div>
      )}
      {past.length > 0 && (
        <div className="card">
          <div className="section-title">Derniers faits marquants</div>
          <ol className="agenda-list">
            {past.map((it, i) => (
              <li key={i}>
                <span className="agenda-date">{it.label}</span>
                <span className="small">
                  {it.text}{' '}
                  {it.url && (
                    <a href={it.url} target="_blank" rel="noreferrer" className="tiny">
                      [source]
                    </a>
                  )}
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}
