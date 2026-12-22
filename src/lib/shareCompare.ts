/**
 * Partage d'un comparatif entre deux candidats : une image au format des aperçus de liens (1200 × 630)
 * avec le bilan accords / nuances / oppositions et quelques sujets qui les séparent, plus un texte avec le lien.
 */
import { shareImage, type ShareOutcome } from './shareResult';
import { textOn } from './data';

export interface DuelInput {
  a: { name: string; party: string; color: string };
  b: { name: string; party: string; color: string };
  same: number;
  close: number;
  opposed: number;
  /** Sujets où ils s'opposent (titres), les premiers sont affichés. */
  fractures: string[];
  url: string;
}

const W = 1200;
const H = 630;

/** Coupe un texte trop long pour la largeur donnée (avec « … »). */
function fit(ctx: CanvasRenderingContext2D, text: string, max: number) {
  if (ctx.measureText(text).width <= max) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(t + '…').width > max) t = t.slice(0, -1);
  return t.trimEnd() + '…';
}

export async function renderDuelImage(d: DuelInput): Promise<Blob | null> {
  try {
    await document.fonts?.ready;
  } catch {
    /* polices système à défaut */
  }
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const serif = "'Newsreader Variable', Georgia, serif";
  const sans = "'Inter Variable', system-ui, sans-serif";
  const ink = '#16130f';
  const accent = '#b2321e';

  ctx.fillStyle = '#f6f2ea';
  ctx.fillRect(0, 0, W, H);

  // Bandeaux des deux candidats.
  const half = (W - 120) / 2;
  [d.a, d.b].forEach((c, i) => {
    const x = 60 + i * half;
    ctx.fillStyle = c.color;
    ctx.fillRect(x, 110, half - 10, 130);
    ctx.fillStyle = textOn(c.color);
    ctx.font = `800 46px ${serif}`;
    ctx.fillText(fit(ctx, c.name, half - 50), x + 22, 172);
    ctx.font = `500 24px ${sans}`;
    ctx.fillText(fit(ctx, c.party, half - 50), x + 22, 215);
  });

  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = ink;
  ctx.font = `800 40px ${serif}`;
  ctx.fillText('Boussole', 60, 72);
  const bw = ctx.measureText('Boussole ').width;
  ctx.fillStyle = accent;
  ctx.fillText('2027', 60 + bw, 72);
  ctx.fillStyle = '#5c554a';
  ctx.font = `italic 400 28px ${serif}`;
  ctx.textAlign = 'right';
  ctx.fillText('Comparatif, sujet par sujet', W - 60, 72);
  ctx.textAlign = 'left';

  // Bilan.
  const stats: [number, string, string][] = [
    [d.same, 'même position', '#1f6b3a'],
    [d.close, 'nuances', '#6e665a'],
    [d.opposed, 'oppositions', accent],
  ];
  stats.forEach(([n, label, color], i) => {
    const x = 60 + i * 360;
    ctx.fillStyle = color;
    ctx.font = `800 84px ${serif}`;
    ctx.fillText(String(n), x, 360);
    const nw = ctx.measureText(String(n) + ' ').width;
    ctx.fillStyle = ink;
    ctx.font = `600 30px ${sans}`;
    ctx.fillText(label, x + nw, 352);
  });

  ctx.fillStyle = ink;
  ctx.fillRect(60, 400, W - 120, 3);
  if (d.fractures.length) {
    ctx.fillStyle = '#5c554a';
    ctx.font = `600 22px ${sans}`;
    ctx.fillText('ILS S’OPPOSENT NOTAMMENT SUR', 60, 450);
    ctx.fillStyle = ink;
    ctx.font = `600 30px ${serif}`;
    d.fractures.slice(0, 3).forEach((t, i) => ctx.fillText(fit(ctx, '· ' + t, W - 120), 60, 492 + i * 38));
  }
  ctx.fillStyle = '#6e665a';
  ctx.font = `italic 400 22px ${serif}`;
  ctx.fillText('Outil indépendant et non partisan · positions estimées à partir des programmes', 60, H - 22);

  return new Promise((resolve) => canvas.toBlob((b) => resolve(b), 'image/png'));
}

export function duelText(d: DuelInput) {
  return `${d.a.name} ou ${d.b.name} ? ${d.same} sujets où ils sont d'accord, ${d.opposed} où ils s'opposent. Le comparatif sujet par sujet sur Boussole 2027 : ${d.url}`;
}

export async function shareDuel(d: DuelInput): Promise<ShareOutcome> {
  return shareImage(await renderDuelImage(d), duelText(d), d.url, 'boussole-2027-comparatif.png');
}
