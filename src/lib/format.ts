/** Date lisible en français (« 8 déc. 2026 »). Les dates non reconnues sont renvoyées telles quelles. */
export function formatDate(iso: string, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('fr-FR', opts);
}
