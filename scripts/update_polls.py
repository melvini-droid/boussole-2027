"""Met à jour src/data/polls.json à partir de Wikipédia (gratuit, sans clé).

Source : « Liste de sondages sur l'élection présidentielle française de 2027 » (fr.wikipedia.org),
elle-même alimentée par les notices déposées à la Commission des sondages.

Usage :  python scripts/update_polls.py
Sécurité : si l'analyse renvoie nettement moins de sondages qu'avant (page restructurée,
erreur réseau…), le fichier existant est conservé et le script échoue avec un message clair.
"""
import datetime
import json
import os
import sys
import urllib.parse
import urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import polls_parser as P  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'src', 'data', 'polls.json')
PAGE = "Liste de sondages sur l'élection présidentielle française de 2027"
API = 'https://fr.wikipedia.org/w/api.php'
UA = 'boussole2027-bot/1.0 (outil pedagogique open source)'


def fetch_wikitext():
    q = urllib.parse.urlencode({'action': 'parse', 'page': PAGE, 'prop': 'wikitext|revid', 'format': 'json', 'formatversion': 2})
    req = urllib.request.Request(f'{API}?{q}', headers={'User-Agent': UA})
    with urllib.request.urlopen(req, timeout=60) as r:
        data = json.load(r)
    return data['parse']['wikitext'], data['parse'].get('revid')


def main():
    try:
        sys.stdout.reconfigure(encoding="utf-8"); sys.stderr.reconfigure(encoding="utf-8")
    except Exception:
        pass
    text, revid = fetch_wikitext()
    first_polls = P.parse_first_round(text, 'fr')
    second = P.parse_second_round(text, 'fr')

    first = []
    for p in first_polls:
        if not p['fieldEnd'] or p['fieldEnd'] < '2025-01-01':
            continue
        n = len(p['rows'])
        for i, r in enumerate(p['rows'], 1):
            res = r['results']
            order = sorted(res.items(), key=lambda kv: -kv[1])
            first.append({
                'institute': p['institute'],
                'fieldStart': p['fieldStart'],
                'fieldEnd': p['fieldEnd'],
                'sample': p['sample'],
                'scenario': f'Hyp. {i}/{n} : ' + ', '.join(P.surname(k) for k, _ in order),
                'results': res,
                'sourceUrl': p['sourceUrl'],
            })
    first.sort(key=lambda e: (e['fieldEnd'], e['institute']), reverse=True)

    sec = []
    for s in second:
        if not s['fieldEnd'] or s['fieldEnd'] < '2025-01-01':
            continue
        sec.append({'institute': s['institute'], 'fieldEnd': s['fieldEnd'], 'matchup': s['matchup'],
                    'results': s['results'], 'sourceUrl': s['sourceUrl']})
    sec.sort(key=lambda e: (e['fieldEnd'], e['institute']), reverse=True)

    old_count = 0
    if os.path.exists(OUT):
        try:
            old_count = len(json.load(open(OUT, encoding='utf-8')).get('firstRound', []))
        except Exception:
            pass
    if old_count and len(first) < old_count * 0.7:
        print(f'⚠️  Seulement {len(first)} lignes analysées contre {old_count} avant : fichier conservé.', file=sys.stderr)
        sys.exit(1)

    out = {
        'source': 'Wikipédia — Liste de sondages sur la présidentielle 2027 (Commission des sondages)',
        'sourceUrl': 'https://fr.wikipedia.org/wiki/' + urllib.parse.quote(PAGE.replace(' ', '_')),
        'revid': revid,
        'license': 'Contenu Wikipédia sous licence CC BY-SA 4.0',
        'updatedAt': datetime.date.today().isoformat(),
        'firstRound': first,
        'secondRound': sec,
    }
    with open(OUT, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    polls = {(e['institute'], e['fieldEnd']) for e in first}
    print(f'✅ {len(polls)} sondages ({len(first)} hypothèses) + {len(sec)} seconds tours, '
          f'du {min(e["fieldEnd"] for e in first)} au {max(e["fieldEnd"] for e in first)}. Avertissements : {len(P.warnings)}')


if __name__ == '__main__':
    main()
