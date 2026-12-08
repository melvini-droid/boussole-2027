"""Analyse du wikitexte des pages Wikipédia de sondages pour la présidentielle 2027.
Module importé par update_polls.py (ne pas exécuter directement).
"""
import json, re, sys, os, unicodedata
from collections import defaultdict


FR_MONTHS = {'janvier':1,'février':2,'fevrier':2,'mars':3,'avril':4,'mai':5,'juin':6,'juillet':7,
             'août':8,'aout':8,'septembre':9,'octobre':10,'novembre':11,'décembre':12,'decembre':12}
EN_MONTHS = {m.lower():i+1 for i,m in enumerate(['January','February','March','April','May','June','July','August','September','October','November','December'])}
EN_MONTHS.update({k[:3]:v for k,v in list(EN_MONTHS.items())})
EN_MONTHS['sept'] = 9

warnings = []

def warn(msg):
    warnings.append(msg)

# ---------------- generic wikitext helpers ----------------
def strip_refs(s):
    s = re.sub(r'<ref[^>]*/>', '', s, flags=re.S)
    s = re.sub(r'<ref[^>]*>.*?</ref>', '', s, flags=re.S)
    s = re.sub(r'<!--.*?-->', '', s, flags=re.S)
    return s

def split_top(s, sep):
    """split string on sep occurring outside [[..]] and {{..}}"""
    out, depth_sq, depth_br, cur, i = [], 0, 0, '', 0
    while i < len(s):
        if s.startswith('[[', i): depth_sq += 1; cur += '[['; i += 2; continue
        if s.startswith(']]', i) and depth_sq: depth_sq -= 1; cur += ']]'; i += 2; continue
        if s.startswith('{{', i): depth_br += 1; cur += '{{'; i += 2; continue
        if s.startswith('}}', i) and depth_br: depth_br -= 1; cur += '}}'; i += 2; continue
        if depth_sq == 0 and depth_br == 0 and s.startswith(sep, i):
            out.append(cur); cur = ''; i += len(sep); continue
        cur += s[i]; i += 1
    out.append(cur)
    return out

def parse_cell(raw, is_header):
    parts = split_top(raw, '|')
    m_op = re.match(r'^\s*((?:[\w-]+\s*=\s*(?:"[^"]*"|[^\s"|]+)\s*)*)(\{\{\s*Opdrts\s*\|.*)$', raw, re.S | re.I)
    if len(parts) == 1 and m_op:
        # {{Opdrts}} expands to 'data-sort-value=".."|date', i.e. it supplies the attr/content pipe itself
        attrs, content = m_op.group(1), m_op.group(2)
    elif len(parts) >= 2 and not parts[0].startswith('[') :
        attrs, content = parts[0], '|'.join(parts[1:])
    else:
        attrs, content = '', raw
    cs = re.search(r'colspan\s*=\s*"?(\d+)', attrs)
    rs = re.search(r'rowspan\s*=\s*"?(\d+)', attrs)
    return {'attrs': attrs, 'content': content.strip(), 'colspan': int(cs.group(1)) if cs else 1,
            'rowspan': int(rs.group(1)) if rs else 1, 'header': is_header}

def parse_table(lines):
    """lines: list of raw lines from '{|' to '|}' inclusive. returns list of rows (list of cells)."""
    rows, cur = [], None
    last_cell = None
    for ln in lines[1:]:
        st = ln.strip()
        if st.startswith('|}'):
            break
        if st.startswith('|+'):
            continue
        if st.startswith('|-'):
            if cur is not None: rows.append(cur)
            cur = []; last_cell = None; continue
        if st.startswith('!') or (st.startswith('|')):
            if cur is None: cur = []
            is_h = st.startswith('!')
            body = st[1:]
            seps = ['!!', '||'] if is_h else ['||']
            chunks = [body]
            for sp in seps:
                chunks = [c2 for c in chunks for c2 in split_top(c, sp)]
            for c in chunks:
                cell = parse_cell(c, is_h)
                cur.append(cell); last_cell = cell
            continue
        # continuation line
        if last_cell is not None:
            last_cell['content'] += '\n' + ln
    if cur: rows.append(cur)
    return rows

def build_grid(rows):
    """expand rowspan/colspan -> list of list of cell refs (same dict object repeated)."""
    grid = []
    pending = {}  # col -> [remaining, cell]
    for r in rows:
        line = {}
        col = 0
        cells = list(r)
        ci = 0
        # place
        while ci < len(cells) or any(k >= col for k in pending):
            if col in pending:
                rem, cell = pending[col]
                line[col] = cell
                if rem - 1 <= 0: del pending[col]
                else: pending[col] = [rem - 1, cell]
                col += 1; continue
            if ci >= len(cells):
                # only pending cells left further right
                if any(k > col for k in pending):
                    col += 1; continue
                break
            cell = cells[ci]; ci += 1
            for k in range(cell['colspan']):
                line[col + k] = cell
                if cell['rowspan'] > 1:
                    pending[col + k] = [cell['rowspan'] - 1, cell]
            col += cell['colspan']
        width = max(line.keys()) + 1 if line else 0
        grid.append([line.get(i) for i in range(width)])
    return grid

def expand_templates(s):
    s = re.sub(r'\{\{\s*blanc\s*\|([^{}]*)\}\}', r'\1', s, flags=re.I)
    s = re.sub(r'\{\{\s*formatnum\s*[:|]\s*([^{}]*)\}\}', r'\1', s, flags=re.I)
    s = re.sub(r'\{\{\s*1er\s*\}\}', '1', s)
    s = re.sub(r'\{\{\s*nobr\s*\|([^{}]*)\}\}', r'\1', s, flags=re.I)
    # remove remaining templates (iterate for nesting)
    for _ in range(5):
        s2 = re.sub(r'\{\{[^{}]*\}\}', '', s)
        if s2 == s: break
        s = s2
    return s

def links(s):
    """return list of (target,label) for non-file wikilinks"""
    out = []
    for m in re.finditer(r'\[\[([^\[\]|]+)(?:\|([^\[\]]*))?\]\]', s):
        tgt = m.group(1).strip()
        if re.match(r'^(Fichier|File|Image)\s*:', tgt, re.I):
            continue
        out.append((tgt, m.group(2)))
    return out

def plain(s):
    s = strip_refs(s)
    s = expand_templates(s)
    s = re.sub(r'\[\[(?:[^\[\]|]*\|)?([^\[\]]*)\]\]', r'\1', s)
    s = re.sub(r'\[https?://\S+\s+([^\]]*)\]', r'\1', s)
    s = re.sub(r'<(?=\s*\d)', '‹', s)  # protect '<1' (less-than) from tag stripping
    s = re.sub(r'<[^>]+>', ' ', s)
    s = s.replace('‹', '<')
    s = s.replace("'''", '').replace("''", '')
    s = s.replace('&nbsp;', ' ').replace(' ', ' ').replace(' ', ' ')
    return re.sub(r'\s+', ' ', s).strip()

def clean_name(tgt):
    tgt = re.sub(r'\s*\([^)]*\)\s*$', '', tgt).strip()  # Olivier Faure (homme politique)
    return tgt

NON_PERSON_HINTS = ['parti', 'party', 'rassemblement', 'républicains', 'republicans', 'renaissance', 'horizons',
                    'france insoumise', 'lutte ouvri', 'reconqu', 'debout', 'écologistes', 'ensemble', 'place publique',
                    'communist', 'communiste', 'union', 'front', 'nouvelle énergie', 'humaniste', 'picardie', 'abstention']

def is_person(tgt):
    t = tgt.lower()
    return not any(h in t for h in NON_PERSON_HINTS)

ALIASES = {'Bonnal': 'Sébastien Bonnal'}
NUM_RE = re.compile(r'(<\s*)?(\d+(?:[.,]\d+)?)\s*%?')

def parse_value_parts(content):
    """returns list of (value or None, name or None, flag) for each <hr>-separated part"""
    c = strip_refs(content)
    parts = re.split(r'<hr\s*/?>', c, flags=re.I)
    res = []
    for p in parts:
        lk = [l for l in links(expand_templates_keep_links(p)) if is_person(clean_name(l[0]))]
        name = clean_name(lk[0][0]) if lk else None
        if name is None:
            sm = re.search(r'<small>(.*?)</small>', p, re.S)
            if sm and re.search(r'[A-Za-z]', plain(sm.group(1))):
                name = ALIASES.get(plain(sm.group(1)), plain(sm.group(1)))
        txt = plain(p)
        # number = first number before any name text
        m = NUM_RE.search(txt)
        if not m:
            res.append((None, name, 'absent' if re.search(r'[—–-]', txt) or txt == '' else 'text:' + txt))
            continue
        val = float(m.group(2).replace(',', '.'))
        flag = 'lt' if m.group(1) else None
        res.append((val, name, flag))
    return res

def expand_templates_keep_links(s):
    s = re.sub(r'\{\{\s*blanc\s*\|([^{}]*)\}\}', r'\1', s, flags=re.I)
    return s

# ---------------- dates ----------------
def parse_fr_date(txt, default_year):
    t = plain(txt).lower()
    t = t.replace('1er', '1')
    toks = re.findall(r'(\d{4})|(\d{1,2})|([a-zéûôàèç]+)', t)
    # build sequence of date pieces
    days, items = [], []
    for y, d, w in toks:
        if d: days.append(int(d))
        elif w in FR_MONTHS:
            for dd in days: items.append([dd, FR_MONTHS[w], None])
            days = []
        elif y:
            for it in items:
                if it[2] is None: it[2] = int(y)
    if days and items:
        # e.g. trailing day without month -> unlikely
        pass
    if not items:
        return None, None
    start, end = items[0], items[-1]
    ey = end[2] or default_year
    sy = start[2] or (ey - 1 if start[1] > end[1] else ey)
    if ey is None: return None, None
    return f'{sy:04d}-{start[1]:02d}-{start[0]:02d}', f'{ey:04d}-{end[1]:02d}-{end[0]:02d}'

def parse_en_date(txt, default_year=None):
    m = re.search(r'\{\{\s*Opdrts\s*\|([^{}]*)\}\}', txt, re.I)
    if m:
        a = [x.strip() for x in m.group(1).split('|')]
        d1, d2, mon, yr = a[0], a[1], a[2], a[3]
        mo = EN_MONTHS[mon.lower()[:3] if mon.lower()[:3] in EN_MONTHS else mon.lower()]
        y = int(yr)
        e = f'{y:04d}-{mo:02d}-{int(d2):02d}'
        if d1 and int(d1) > int(d2):
            sm, sy = (mo - 1, y) if mo > 1 else (12, y - 1)
            s = f'{sy:04d}-{sm:02d}-{int(d1):02d}'
        else:
            s = f'{y:04d}-{mo:02d}-{int(d1):02d}' if d1 else e
        # extra args (e.g. start month) not used in this page; validate
        if len(a) > 5: warn(f'Opdrts extra args {a}')
        return s, e
    t = plain(txt)
    m = re.findall(r'(\d{1,2})(?:\s*([A-Za-z]+))?(?:\s*(\d{4}))?', t)
    pieces = []
    days = []
    for d, mon, y in m:
        days.append(int(d))
        if mon and mon.lower()[:3] in EN_MONTHS:
            mo = EN_MONTHS[mon.lower()[:3]]
            for dd in days: pieces.append([dd, mo, int(y) if y else None])
            days = []
    if not pieces: return None, None
    ey = pieces[-1][2] or default_year
    for p in pieces:
        if p[2] is None: p[2] = ey
    s, e = pieces[0], pieces[-1]
    return f'{s[2]:04d}-{s[1]:02d}-{s[0]:02d}', f'{e[2]:04d}-{e[1]:02d}-{e[0]:02d}'

# ---------------- section iteration ----------------
def iter_tables(text):
    lines = text.split('\n')
    heads = {}
    i = 0
    while i < len(lines):
        ln = lines[i]
        m = re.match(r'^(=+)\s*(.*?)\s*\1\s*$', ln)
        if m:
            lvl = len(m.group(1))
            heads = {k: v for k, v in heads.items() if k < lvl}
            heads[lvl] = m.group(2)
            i += 1; continue
        if ln.strip().startswith('{|'):
            j = i; depth = 0
            while j < len(lines):
                s = lines[j].strip()
                if s.startswith('{|'): depth += 1
                if s.startswith('|}'):
                    depth -= 1
                    if depth == 0: break
                j += 1
            yield dict(heads), i + 1, lines[i:j + 1]
            i = j + 1; continue
        i += 1

def header_columns(grid, ncols):
    """Return list per column: dict(kind=..., name=...)"""
    hdr_rows = []
    for row in grid:
        cells = [c for c in row if c is not None]
        if cells and all(c['header'] for c in cells):
            hdr_rows.append(row)
        else:
            break
    cols = []
    for ci in range(ncols):
        texts = []
        for row in hdr_rows:
            if ci < len(row) and row[ci] is not None:
                texts.append(row[ci]['content'])
        joined = ' '.join(texts)
        p = plain(re.sub(r'\{\{\s*abbr\s*\|([^|{}]*)\|[^{}]*\}\}', lambda m: m.group(1), joined)).lower()
        lk = [clean_name(l[0]) for l in links(strip_refs(joined))]
        kind, name = 'unknown', None
        if re.search(r'sondeur|polling|firm', p): kind = 'institute'
        elif re.search(r'\bdates?\b|fieldwork', p): kind = 'date'
        elif re.search(r'échantillon|sample', p): kind = 'sample'
        elif re.search(r'\babs\.?\b|abstention', p): kind = 'abstention'
        elif re.search(r'autres|others', p): kind = 'others'
        elif re.search(r'vote blanc|blank', p): kind = 'blank'
        elif re.search(r'\bcandidat\b', p):
            kind = 'generic'; name = None
            party = [l for l in lk]
            name_hint = plain(joined)
        elif lk:
            persons = [l for l in lk if is_person(l)]
            if persons:
                kind, name = 'candidate', persons[0]
        cols.append({'kind': kind, 'name': name, 'hdr': plain(joined)[:60]})
    return cols, len(hdr_rows)

def is_color_row(row):
    cells = [c for c in row if c is not None]
    return cells and all((not c['header']) and plain(c['content']) == '' for c in cells)

INST_NORMALIZE = {
    'OpinonWay': 'OpinionWay', 'Harris': 'Harris Interactive', 'Toluna Harris Interactive': 'Harris Interactive',
    'Harris interactive': 'Harris Interactive', 'Cluster 17': 'Cluster17', 'Ifop/Hexagone': 'Ifop','Ifop-Fiducial': 'Ifop', 'Ipsos BVA': 'Ipsos', 'Ipsos-BVA': 'Ipsos',
}

def norm_inst(s):
    s = s.strip()
    return INST_NORMALIZE.get(s, s)

def parse_first_round(text, lang):
    polls = []
    for heads, lineno, tlines in iter_tables(text):
        h2 = heads.get(2, '')
        if lang == 'fr':
            if 'premier tour' not in h2: continue
            if heads.get(3, '') == 'Autres': continue
            yr = None
            for lvl in sorted(heads):
                m = re.search(r'(20\d\d)', heads[lvl])
                if m: yr = int(m.group(1))
            section = ' > '.join(heads[k] for k in sorted(heads) if k >= 3)
        else:
            if h2 != 'First round': continue
            yr = None
            section = heads.get(3, '')
        rows = parse_table(tlines)
        grid = build_grid(rows)
        ncols = max(len(r) for r in grid)
        cols, nh = header_columns(grid, ncols)
        kinds = [c['kind'] for c in cols]
        if 'institute' not in kinds:
            warn(f'{lang} L{lineno}: no institute column'); continue
        ci_inst, ci_date, ci_samp = kinds.index('institute'), kinds.index('date'), kinds.index('sample')
        ci_abs = kinds.index('abstention') if 'abstention' in kinds else None
        # group rows into polls by identity of institute cell
        last_inst_cell = None
        current = None
        for ri, row in enumerate(grid[nh:], start=nh):
            if is_color_row(row): continue
            row = row + [None] * (ncols - len(row))
            inst_cell = row[ci_inst]
            if inst_cell is None: continue
            # event rows: one cell spanning most columns or empty institute
            if inst_cell['colspan'] > 3 or plain(inst_cell['content']) == '':
                continue
            date_cell = row[ci_date]
            if date_cell is not None and date_cell['colspan'] > 3: continue
            results, notes = {}, []
            row_invalid = False
            under = {}
            seen = set()
            for ci in range(ncols):
                c = cols[ci]
                if c['kind'] not in ('candidate', 'generic', 'others', 'unknown'): continue
                cell = row[ci]
                if cell is None or id(cell) in seen: continue
                seen.add(id(cell))
                covered = [cols[k] for k in range(ncols) if row[k] is cell]
                default_names = sorted({x['name'] for x in covered if x['kind'] == 'candidate' and x['name']})
                for val, name, flag in parse_value_parts(cell['content']):
                    if val is None:
                        if flag and flag.startswith('text:'):
                            notes.append(f'col {c["hdr"][:20]}: {flag}')
                        continue
                    nm = name
                    if nm is None:
                        if len(default_names) == 1: nm = default_names[0]
                        elif c['kind'] == 'others':
                            notes.append(f'unnamed others value {val}')
                            continue
                        else:
                            row_invalid = True
                            warn(f'{lang} L{lineno} row{ri}: unnamed value {val} in cols {[x["hdr"][:25] for x in covered]}')
                            continue
                    if flag == 'lt':
                        under[nm] = val
                        continue
                    if nm in results:
                        warn(f'{lang} L{lineno} row{ri}: duplicate {nm}')
                    results[nm] = val
            if not results or row_invalid: continue
            inst_txt = plain(inst_cell['content'])
            url = re.search(r'\[(https?://\S+)', inst_cell['content'])
            if lang == 'fr':
                fs, fe = parse_fr_date(date_cell['content'] if date_cell else '', yr)
            else:
                fs, fe = parse_en_date((date_cell['attrs'] + '|' + date_cell['content']) if date_cell else '')
            samp_txt = plain(row[ci_samp]['content']) if row[ci_samp] else ''
            samp_digits = re.sub(r'[^\d]', '', samp_txt.split('(')[0])
            sample = int(samp_digits) if samp_digits else None
            poll_key = (id(inst_cell), id(date_cell), id(row[ci_samp]))
            if current is None or current['_key'] != poll_key:
                current = {'_key': poll_key, 'institute': norm_inst(inst_txt), 'instituteRaw': inst_txt,
                           'fieldStart': fs, 'fieldEnd': fe, 'sample': sample,
                           'sourceUrl': url.group(1) if url else None, 'section': section, 'line': lineno, 'rows': []}
                polls.append(current)
            entry = {'results': results}
            if ci_abs is not None and row[ci_abs] is not None:
                a = parse_value_parts(row[ci_abs]['content'])
                if a and a[0][0] is not None: entry['abstention'] = a[0][0]
            if notes: entry['notes'] = notes
            if under: entry['under'] = under
            current['rows'].append(entry)
    return polls

def parse_second_round(text, lang):
    out = []
    for heads, lineno, tlines in iter_tables(text):
        h2 = heads.get(2, '')
        if lang == 'fr' and 'second tour' not in h2: continue
        if lang == 'en' and h2 != 'Second round': continue
        rows = parse_table(tlines)
        grid = build_grid(rows)
        ncols = max(len(r) for r in grid)
        cols, nh = header_columns(grid, ncols)
        kinds = [c['kind'] for c in cols]
        if 'institute' not in kinds: continue
        cands = [(i, c['name']) for i, c in enumerate(cols) if c['kind'] == 'candidate']
        if len(cands) != 2:
            warn(f'{lang} L{lineno} 2nd round: cands {cands} {[c["hdr"] for c in cols]}'); continue
        ci_inst, ci_date, ci_samp = kinds.index('institute'), kinds.index('date'), kinds.index('sample')
        for row in grid[nh:]:
            if is_color_row(row): continue
            row = row + [None] * (ncols - len(row))
            ic = row[ci_inst]
            if ic is None or ic['colspan'] > 3 or plain(ic['content']) == '': continue
            vals = {}
            for i, nm in cands:
                if row[i] is None: continue
                pv = parse_value_parts(row[i]['content'])
                if pv and pv[0][0] is not None: vals[nm] = pv[0][0]
            if len(vals) != 2: continue
            dc = row[ci_date]
            if lang == 'fr': fs, fe = parse_fr_date(dc['content'], None)
            else: fs, fe = parse_en_date(dc['attrs'] + '|' + dc['content'])
            samp_digits = re.sub(r'[^\d]', '', plain(row[ci_samp]['content']).split('(')[0]) if row[ci_samp] else ''
            url = re.search(r'\[(https?://\S+)', ic['content'])
            out.append({'institute': norm_inst(plain(ic['content'])), 'fieldStart': fs, 'fieldEnd': fe,
                        'sample': int(samp_digits) if samp_digits else None,
                        'matchup': [c[1] for c in cands], 'results': vals,
                        'sourceUrl': url.group(1) if url else None,
                        'section': ' > '.join(heads[k] for k in sorted(heads) if k >= 3)})
    return out

def surname(n):
    special = {'Dominique de Villepin': 'Villepin', 'Nicolas Dupont-Aignan': 'Dupont-Aignan', 'Marine Le Pen': 'Le Pen',
               'Jean-Luc Mélenchon': 'Mélenchon'}
    return special.get(n, n.split(' ', 1)[-1] if ' ' in n else n)

