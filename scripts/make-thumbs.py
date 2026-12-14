"""Miniatures WebP des portraits (affichés au plus à ~92 px : 160 px de large suffisent sur écran haute densité).

Lit src/data/photos.json, écrit public/candidats/<id>.webp et ajoute le champ "thumb" à chaque entrée.
À relancer après `npm run update:photos` (nouveau candidat ou nouvelle photo) : `npm run update:thumbs`.
"""
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
CREDITS = ROOT / 'src' / 'data' / 'photos.json'
PUBLIC = ROOT / 'public'
WIDTH = 160

credits = json.loads(CREDITS.read_text(encoding='utf-8'))
total_before = total_after = 0
for cid, entry in credits.items():
    src = PUBLIC / entry['file']
    if not src.exists():
        print(f'! {cid} : {src} introuvable')
        continue
    dest = src.with_suffix('.webp')
    with Image.open(src) as im:
        im = im.convert('RGB')
        h = round(im.height * WIDTH / im.width)
        im.resize((WIDTH, h), Image.LANCZOS).save(dest, 'WEBP', quality=74, method=6)
    entry['thumb'] = str(Path(entry['file']).with_suffix('.webp')).replace('\\', '/')
    total_before += src.stat().st_size
    total_after += dest.stat().st_size
    print(f'✓ {cid} : {src.stat().st_size // 1024} Ko → {dest.stat().st_size // 1024} Ko')

CREDITS.write_text(json.dumps(credits, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print(f'Total : {total_before // 1024} Ko → {total_after // 1024} Ko')
