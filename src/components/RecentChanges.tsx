import { changes as allChanges, since } from '../data/history.json';
import { ISSUE_BY_KEY } from '../data/issues';
import { AXES, CANDIDATE_BY_ID } from '../lib/data';
import { formatDate } from '../lib/format';
import { stanceLabel } from '../lib/quiz';
import { hrefFor } from '../lib/route';
import { Avatar } from './ui';

type Change = { date: string; id: string; kind: 'eco' | 'soc' | 'issue'; key?: string; from: number; to: number; note?: string };
const CHANGES = allChanges as Change[];

/**
 * « Ce qui a bougé » : changements de position notés chaque jour (scripts/record-history.mjs) —
 * déplacement sur la boussole selon les déclarations récentes, ou changement de position sur un sujet.
 */
export default function RecentChanges({ candidate, limit = 8, days = 45 }: { candidate?: string; limit?: number; days?: number }) {
  const cutoff = new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
  const list = CHANGES.filter((c) => (!candidate || c.id === candidate) && c.date >= cutoff && CANDIDATE_BY_ID[c.id]).slice(0, limit);
  if (!list.length)
    return (
      <p className="small muted" style={{ margin: 0 }}>
        Aucun changement de position notable {candidate ? 'pour ce candidat ' : ''}ces {days} derniers jours (suivi depuis le {formatDate(since)}).
      </p>
    );
  return (
    <ol className="changes">
      {list.map((ch, k) => {
        const c = CANDIDATE_BY_ID[ch.id];
        const issue = ch.key ? ISSUE_BY_KEY[ch.key] : undefined;
        let what: React.ReactNode;
        if (ch.kind === 'issue' && issue) {
          what = (
            <>
              <a href={hrefFor('idees', issue.key)}>{issue.title}</a> : {stanceLabel(ch.from).toLowerCase()} → <b>{stanceLabel(ch.to).toLowerCase()}</b>
            </>
          );
        } else {
          const axis = AXES[ch.kind === 'soc' ? 'soc' : 'eco'];
          const toward = ch.to > ch.from ? axis.right : axis.left;
          what = (
            <>
              {axis.name} : se déplace vers <b>{toward.toLowerCase()}</b> sur la boussole ({ch.to > ch.from ? '+' : ''}
              {(ch.to - ch.from).toFixed(1).replace('.', ',')})
            </>
          );
        }
        return (
          <li key={k} className="change">
            {!candidate && (
              <a href={hrefFor('candidats', c.id)} className="change-who" aria-label={c.name}>
                <Avatar c={c} size={32} />
              </a>
            )}
            <div className="change-body">
              <div className="tiny">
                {formatDate(ch.date, { day: 'numeric', month: 'long' })}
                {!candidate && (
                  <>
                    {' · '}
                    <a href={hrefFor('candidats', c.id)}>{c.name}</a>
                  </>
                )}
              </div>
              <div className="small">{what}</div>
              {ch.note && <div className="change-note">{ch.note}</div>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
