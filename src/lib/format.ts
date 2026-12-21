/** Date lisible en français (« 8 déc. 2026 »). Les dates non reconnues sont renvoyées telles quelles. */
export function formatDate(iso: string, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('fr-FR', opts);
}

const NBSP = '\u202f';
const formatters = new Map<number, Intl.NumberFormat>();
/** Nombre à la française (« 32,9 »), avec `d` décimales exactement. */
export function num(v: number, d = 1): string {
  let f = formatters.get(d);
  if (!f) formatters.set(d, (f = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d })));
  return f.format(v).replace('-', '−');
}
/** Pourcentage à la française (« 32,9 % »), espace fine insécable avant le signe. */
export function pct(v: number, d = 1): string {
  return num(v, d) + NBSP + '%';
}
