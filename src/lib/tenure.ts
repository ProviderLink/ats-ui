/**
 * Tenure from a hire date to today, e.g. "1 yr 3 mo", "8 mo", "12 days",
 * "today".
 * Whole calendar months; under a month shows days.
 */
export function tenureLabel(
  fromIso: string | null | undefined,
  now: Date = new Date()
): string {
  if (!fromIso) return '';
  const from = new Date(fromIso);
  if (Number.isNaN(from.getTime())) return '';
  const start = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (today < start) return '';

  let months =
    (today.getFullYear() - start.getFullYear()) * 12 +
    (today.getMonth() - start.getMonth());
  if (today.getDate() < start.getDate()) months -= 1;

  if (months < 1) {
    const days = Math.round((today.getTime() - start.getTime()) / 86_400_000);
    if (days === 0) return 'today';
    return days === 1 ? '1 day' : `${days} days`;
  }
  const years = Math.floor(months / 12);
  const rest = months % 12;
  const parts: string[] = [];
  if (years > 0) parts.push(`${years} yr${years > 1 ? 's' : ''}`);
  if (rest > 0) parts.push(`${rest} mo`);
  return parts.join(' ');
}

/** A stored date as the YYYY-MM-DD the user sees (their local day). */
export function toDayInputValue(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Today as YYYY-MM-DD in the user's time zone (the date input's max). */
export function todayInputValue(now: Date = new Date()): string {
  return toDayInputValue(now.toISOString());
}

/** The earliest of several dates: when the VA first joined. */
export function earliestDate(
  dates: (string | null | undefined)[]
): string | null {
  let best: string | null = null;
  for (const d of dates) {
    if (d && (!best || new Date(d) < new Date(best))) best = d;
  }
  return best;
}
