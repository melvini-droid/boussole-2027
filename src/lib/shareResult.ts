/**
 * Partage du résultat du quiz : une image carrée (top 3 + profil) et un texte avec le lien du quiz.
 * Rien n'est envoyé par l'application : c'est l'utilisateur qui choisit où partager.
 */
export interface ShareInput {
  top: { name: string; score: number; color: string }[];
  eco: string;
  soc: string;
}

export function shareText({ top, eco, soc }: ShareInput, url: string) {
  const podium = top.map((t, i) => `${i + 1}. ${t.name} (${t.score} %)`).join(', ');
  return `Mon résultat au quiz Boussole 2027 : ${podium}. Profil : ${eco.toLowerCase()} sur l'économie, ${soc.toLowerCase()} sur la société. Et vous ? ${url}`;
}

export function quizUrl() {
  return window.location.origin + window.location.pathname + '#/quiz';
}

const W = 1080;

async function renderImage({ top, eco, soc }: ShareInput): Promise<Blob | null> {
  try {
    await document.fonts?.ready;
  } catch {
    /* polices système à défaut */
  }
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = W;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const serif = "'Newsreader Variable', Georgia, serif";
  const sans = "'Inter Variable', system-ui, sans-serif";
  const ink = '#16130f';
  const accent = '#b2321e';

  ctx.fillStyle = '#f6f2ea';
  ctx.fillRect(0, 0, W, W);
  ctx.fillStyle = ink;
  ctx.fillRect(80, 200, W - 160, 4);

  ctx.textBaseline = 'alphabetic';
  ctx.font = `800 64px ${serif}`;
  ctx.fillStyle = ink;
  ctx.fillText('Boussole', 80, 160);
  const bw = ctx.measureText('Boussole ').width;
  ctx.fillStyle = accent;
  ctx.fillText('2027', 80 + bw, 160);

  ctx.fillStyle = '#5c554a';
  ctx.font = `italic 400 40px ${serif}`;
  ctx.fillText('Les candidats les plus proches de mes idées', 80, 290);

  top.slice(0, 3).forEach((t, i) => {
    const y = 400 + i * 150;
    ctx.fillStyle = t.color;
    ctx.beginPath();
    ctx.arc(120, y - 20, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = `800 36px ${sans}`;
    ctx.textAlign = 'center';
    ctx.fillText(String(i + 1), 120, y - 7);
    ctx.textAlign = 'left';
    ctx.fillStyle = ink;
    ctx.font = `800 56px ${serif}`;
    ctx.fillText(t.name, 180, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = accent;
    ctx.fillText(`${t.score} %`, W - 80, y);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#d9d2c3';
    ctx.fillRect(80, y + 40, W - 160, 2);
  });

  ctx.fillStyle = ink;
  ctx.font = `600 34px ${sans}`;
  ctx.fillText(`Économie : ${eco}`, 80, 880);
  ctx.fillText(`Société : ${soc}`, 80, 930);
  ctx.fillStyle = '#6e665a';
  ctx.font = `italic 400 30px ${serif}`;
  ctx.fillText('Quiz indépendant et non partisan · ce n’est pas une consigne de vote', 80, 1010);

  return new Promise((resolve) => canvas.toBlob((b) => resolve(b), 'image/png'));
}

export type ShareOutcome = 'shared' | 'copied' | 'downloaded' | 'cancelled' | 'failed';

/** Partage natif (téléphone) avec l'image si possible ; sinon texte copié et image téléchargée. */
export async function shareResult(input: ShareInput): Promise<ShareOutcome> {
  const url = quizUrl();
  return shareImage(await renderImage(input), shareText(input, url), url, 'boussole-2027-mon-resultat.png');
}

/** Partage d'une image et d'un texte : feuille de partage du téléphone, sinon texte copié et image téléchargée. */
export async function shareImage(blob: Blob | null, text: string, url: string, filename: string): Promise<ShareOutcome> {
  const file = blob ? new File([blob], filename, { type: 'image/png' }) : null;
  try {
    if (file && navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], text, title: 'Boussole 2027' });
      return 'shared';
    }
    if (navigator.share) {
      await navigator.share({ text, url, title: 'Boussole 2027' });
      return 'shared';
    }
  } catch (e) {
    if ((e as Error)?.name === 'AbortError') return 'cancelled';
  }
  // Ordinateur : on copie le texte et on télécharge l'image.
  let copied = false;
  try {
    await navigator.clipboard.writeText(text);
    copied = true;
  } catch {
    /* presse-papiers indisponible */
  }
  if (blob) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    return copied ? 'copied' : 'downloaded';
  }
  return copied ? 'copied' : 'failed';
}
