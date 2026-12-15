import type { EmploymentType, OfficeHours } from '@/store/types';

export const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Monday-first order for day pickers. */
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

export function employmentLabel(t: EmploymentType | null | undefined): string {
  return t === 'full_time' ? 'Full-time' : t === 'part_time' ? 'Part-time' : '';
}

/** "Mon–Fri", "Mon, Wed, Fri", "Mon–Wed, Fri". Week runs Monday to Sunday. */
export function formatDays(days: number[]): string {
  const order = WEEK_ORDER.filter(d => days.includes(d));
  const idx = order.map(d => WEEK_ORDER.indexOf(d));
  const parts: string[] = [];
  for (let i = 0; i < idx.length; ) {
    let j = i;
    while (j + 1 < idx.length && idx[j + 1] === idx[j] + 1) j++;
    parts.push(
      j - i >= 2
        ? `${DAY_SHORT[order[i]]}–${DAY_SHORT[order[j]]}`
        : order.slice(i, j + 1).map(d => DAY_SHORT[d]).join(', ')
    );
    i = j + 1;
  }
  return parts.join(', ');
}

/** "08:00" -> "8:00 AM", "17:30" -> "5:30 PM". */
export function formatClock(hhmm: string): string {
  const m = /^(\d{2}):(\d{2})$/.exec(hhmm);
  if (!m) return hhmm;
  const h = Number(m[1]);
  const suffix = h < 12 ? 'AM' : 'PM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${m[2]} ${suffix}`;
}

/** Short zone name for today, e.g. "CST", "EDT", "GMT+8". */
export function zoneAbbrev(timeZone: string, at: Date = new Date()): string {
  try {
    const part = new Intl.DateTimeFormat('en-US', {
      timeZone,
      timeZoneName: 'short',
    })
      .formatToParts(at)
      .find(p => p.type === 'timeZoneName');
    return part?.value ?? timeZone;
  } catch {
    return timeZone;
  }
}

/** "Mon–Fri · 8:00 AM–5:00 PM CST" */
export function formatOfficeHours(h: OfficeHours | null | undefined): string {
  if (!h || h.days.length === 0) return '';
  return `${formatDays(h.days)} · ${formatClock(h.start)}–${formatClock(h.end)} ${zoneAbbrev(h.timeZone)}`;
}
