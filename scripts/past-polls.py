"""Sondages des présidentielles 2017 et 2022 comparés aux résultats : « Les sondages se trompent-ils ? ».

Source : pages Wikipédia « Liste de sondages sur l'élection présidentielle française de 2017 / 2022 »
(notices de la Commission des sondages) ; la première ligne de chaque page donne les résultats officiels.

Pour chaque élection, moyenne des sondages publiés dans les 30 jours qui précèdent J−120 et les 14 jours qui précèdent J−30 et J−7,
comparée au résultat, pour les candidats ayant obtenu au moins 4 %.

Usage : python scripts/past-polls.py   (à relancer seulement si l'on veut ajouter une élection ;
le résultat, src/data/past-elections.json, est enregistré dans le dépôt).
"""
import datetime
import json
import os
import re
import sys
import urllib.parse
import urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import polls_parser as P  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'src', 'data', 'past-elections.json')
API = 'https://fr.wikipedia.org/w/api.php'
UA = 'boussole2027-bot/1.0 (outil pedagogique open source)'

ELECTIONS = [
    {'year': 2022, 'firstRound': '2022-04-10'},
    {'year': 2017, 'firstRound': '2017-04-23'},
]
# Jours avant le 1er tour, et durée (jours) sur laquelle on fait la moyenne : plus large loin du vote, où les sondages sont rares.
SNAPSHOTS = [(120, 30), (30, 14), (7, 14)]
MIN_RESULT = 4.0


def page_name(year):
    return f"Liste de sondages sur l'élection présidentielle française de {year}"


def fetch(year):
    q = urllib.parse.urlencode({'action': 'parse', 'page': page_name(year), 'prop': 'wikitext|revid', 'format': 'json', 'formatversion': 2})
    req = urllib.request.Request(f'{API}?{q}', headers={'User-Agent': UA})
    with urllib.request.urlopen(req, timeout=60) as r:
        d = json.load(r)
    return d['parse']['wikitext'], d['parse'].get('revid')


# Abréviations de mois utilisées dans les pages plus anciennes (« 21 avr. »).
P.FR_MONTHS.update({'janv': 1, 'févr': 2, 'fevr': 2, 'avr': 4, 'juil': 7, 'sept': 9, 'oct': 10, 'nov': 11, 'déc': 12, 'dec': 12})
MONTH_RE = '|'.join(sorted(P.FR_MONTHS, key=len, reverse=True))


def normalize_dates(text):
    """Rend lisibles les dates des pages plus anciennes :
    {{date|27 avril}} → 27 avril ; et dans un tableau titré « Mars 2017 », « du 17 au 19 » → « du 17 au 19 mars »."""
    text = re.sub(r'\{\{\s*date\s*\|([^{}]*)\}\}', lambda m: ' '.join(x for x in m.group(1).split('|') if x.strip()).lower(), text, flags=re.I)
    out, month, year = [], None, None
    for line in text.split('\n'):
        st = line.strip()
        if st.startswith('{|'):
            month, year = None, None
        cap = re.match(r'^\|\+.*?\b(' + MONTH_RE + r')\b\s*(\d{4})?', st, re.I)
        if cap:
            month, year = cap.group(1).lower(), cap.group(2)
        if month and re.match(r'^\|(?:[^|]*=[^|]*\|)?\s*(du\s+)?\d{1,2}(er)?(\s*(au|-|–)\s*\d{1,2})?\s*$', st, re.I):
            line = line.rstrip() + ' ' + month + (' ' + year if year else '')
        elif year and re.match(r'^\|(?:[^|]*=[^|]*\|)?[^|{}=]*\b(' + MONTH_RE + r')\b[^|{}]*$', st, re.I) and not re.search(r'\d{4}', st) and len(st) < 40:
            # Cellule de date avec mois mais sans année, dans un tableau titré « Décembre 2016 ».
            line = line.rstrip() + ' ' + year
        out.append(line)
    return '\n'.join(out)


def main():
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass
    out = []
    for e in ELECTIONS:
        text, revid = fetch(e['year'])
        # Les titres de section des derniers mois ne portent pas l'année : on l'ajoute pour que les dates soient lues.
        text = re.sub(r'^(===+\s*Sondages réalisés (?:après|avant) la publication[^=\n]*?)(\s*===+)\s*$', lambda m: f"{m.group(1)} {e['year']}{m.group(2)}", text, flags=re.M)
        text = normalize_dates(text)
        polls = P.parse_first_round(text, 'fr')
        results = next((p for p in polls if p['institute'].lower().startswith('résultat')), None)
        if not results:
            sys.exit(f"{e['year']} : ligne des résultats introuvable")
        res = results['rows'][0]['results']
        main_cands = [n for n, v in sorted(res.items(), key=lambda kv: -kv[1]) if v >= MIN_RESULT]
        day = datetime.date.fromisoformat(e['firstRound'])
        dated = [p for p in polls if p is not results and p['fieldEnd']]
        snaps = []
        for d, window_days in SNAPSHOTS:
            end = day - datetime.timedelta(days=d)
            start = end - datetime.timedelta(days=window_days)
            window = [p for p in dated if start.isoformat() < p['fieldEnd'] <= end.isoformat()]
            values = {}
            for n in main_cands:
                per_poll = []
                for p in window:
                    vals = [r['results'][n] for r in p['rows'] if n in r['results']]
                    if vals:
                        per_poll.append(sum(vals) / len(vals))
                if per_poll:
                    values[n] = round(sum(per_poll) / len(per_poll), 1)
            snaps.append({'daysBefore': d, 'date': end.isoformat(), 'windowDays': window_days, 'polls': len(window), 'values': values})
            if len(window) < 3:
                print(f"⚠ {e['year']} J−{d} : seulement {len(window)} sondages", file=sys.stderr)
        out.append({
            'year': e['year'],
            'firstRound': e['firstRound'],
            'source': 'https://fr.wikipedia.org/wiki/' + urllib.parse.quote(page_name(e['year']).replace(' ', '_')),
            'revid': revid,
            'resultsSource': results['sourceUrl'],
            'results': {n: res[n] for n in main_cands},
            'snapshots': snaps,
        })
        print(e['year'], {s['daysBefore']: s['polls'] for s in snaps})
    with open(OUT, 'w', encoding='utf-8') as f:
        json.dump({'license': 'Contenu Wikipédia sous licence CC BY-SA 4.0', 'elections': out}, f, ensure_ascii=False, indent=2)
        f.write('\n')
    print('→', os.path.relpath(OUT, ROOT))


if __name__ == '__main__':
    main()
