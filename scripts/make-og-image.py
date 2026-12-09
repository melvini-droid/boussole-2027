"""Image d'aperçu des liens partagés (Open Graph, 1200 × 630) : public/og-image.png.

    python scripts/make-og-image.py

Nécessite Pillow (pip install pillow). Polices : Georgia et Segoe UI (Windows) ou,
à défaut, DejaVu (Linux). À relancer seulement si le visuel doit changer :
l'image produite est enregistrée dans le dépôt.
"""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

W, H = 1200, 630
INK = (22, 19, 15)
PAPER = (246, 242, 234)
RED = (178, 50, 30)
GREY = (92, 85, 74)
OUT = Path(__file__).resolve().parent.parent / "public" / "og-image.png"

FONT_DIRS = [Path("C:/Windows/Fonts"), Path("/usr/share/fonts/truetype/dejavu"), Path("/Library/Fonts")]


def font(names: list[str], size: int) -> ImageFont.FreeTypeFont:
    for d in FONT_DIRS:
        for n in names:
            p = d / n
            if p.exists():
                return ImageFont.truetype(str(p), size)
    raise SystemExit(f"Police introuvable parmi {names}")


serif_bold = lambda s: font(["georgiab.ttf", "DejaVuSerif-Bold.ttf"], s)  # noqa: E731
serif_italic = lambda s: font(["georgiai.ttf", "DejaVuSerif-Italic.ttf"], s)  # noqa: E731
sans = lambda s: font(["segoeui.ttf", "DejaVuSans.ttf"], s)  # noqa: E731
sans_bold = lambda s: font(["segoeuib.ttf", "DejaVuSans-Bold.ttf"], s)  # noqa: E731

# Rendu en 2× puis réduction : traits plus nets.
S = 2
img = Image.new("RGB", (W * S, H * S), PAPER)
d = ImageDraw.Draw(img)


def px(v: float) -> int:
    return round(v * S)


# Filets de journal
d.rectangle([px(70), px(70), px(W - 70), px(74)], fill=INK)
d.rectangle([px(70), px(H - 74), px(W - 70), px(H - 70)], fill=INK)

# Titre
f_title = serif_bold(px(108))
d.text((px(70), px(120)), "Boussole", font=f_title, fill=INK)
w = d.textlength("Boussole ", font=f_title)
d.text((px(70) + w, px(120)), "2027", font=f_title, fill=RED)

# Sous-titre
d.text((px(72), px(282)), "Présidentielle : où se situent les candidats ?", font=serif_italic(px(40)), fill=GREY)

# Rubriques
items = ["Boussole politique", "Sondages", "Quiz d'affinité", "Idées & chiffres"]
x = px(72)
f_items = sans_bold(px(28))
for i, it in enumerate(items):
    if i:
        d.text((x, px(400)), "·", font=f_items, fill=RED)
        x += px(26)
    d.text((x, px(400)), it, font=f_items, fill=INK)
    x += d.textlength(it, font=f_items) + px(18)

d.text((px(72), px(470)), "Outil indépendant et non partisan · gratuit · sans inscription", font=sans(px(26)), fill=GREY)

# Pictogramme : la boussole de l'icône de l'application
cx, cy, r = W - 165, 178, 88
d.rounded_rectangle([px(cx - r), px(cy - r), px(cx + r), px(cy + r)], radius=px(38), fill=INK)
ring = 0.74 * r
d.ellipse([px(cx - ring), px(cy - ring), px(cx + ring), px(cy + ring)], outline=PAPER, width=px(6))
for dx, dy in [(0, -1), (0, 1), (-1, 0), (1, 0)]:
    a, b = ring + 2, ring + 14
    d.line([px(cx + dx * a), px(cy + dy * a), px(cx + dx * b), px(cy + dy * b)], fill=PAPER, width=px(5))
nw, nh = 0.17 * r, 0.62 * r
d.polygon([(px(cx), px(cy - nh)), (px(cx + nw), px(cy)), (px(cx - nw), px(cy))], fill=PAPER)
d.polygon([(px(cx), px(cy + nh)), (px(cx + nw), px(cy)), (px(cx - nw), px(cy))], fill=RED)
d.ellipse([px(cx - 8), px(cy - 8), px(cx + 8), px(cy + 8)], fill=INK)

img = img.resize((W, H), Image.LANCZOS)
img.save(OUT, optimize=True)
print(f"{OUT} ({OUT.stat().st_size // 1024} Ko)")
