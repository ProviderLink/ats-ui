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
  const nextDay = isOvernight(h.start, h.end) ? ' (next day)' : '';
  return `${formatDays(h.days)} · ${formatClock(h.start)}–${formatClock(h.end)}${nextDay} ${zoneAbbrev(h.timeZone)}`;
}

function minutesOf(hhmm: string): number | null {
  const m = /^(\d{2}):(\d{2})$/.exec(hhmm);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

/** True when the end time is earlier than the start: the shift ends next day. */
export function isOvernight(start: string, end: string): boolean {
  const s = minutesOf(start);
  const e = minutesOf(end);
  return s !== null && e !== null && e < s;
}

/** Length of one shift in minutes (overnight aware), or null if unreadable. */
export function shiftMinutes(start: string, end: string): number | null {
  const s = minutesOf(start);
  const e = minutesOf(end);
  if (s === null || e === null || s === e) return null;
  return e > s ? e - s : 24 * 60 - s + e;
}

/** 510 -> "8.5 h", 480 -> "8 h". */
export function formatHours(minutes: number): string {
  const h = Math.round((minutes / 60) * 10) / 10;
  return `${h} h`;
}

/** "8 h a day · 40 h a week" for a schedule's summary line. */
export function describeWorkload(h: OfficeHours | null | undefined): string {
  if (!h) return '';
  const per = shiftMinutes(h.start, h.end);
  if (per === null || h.days.length === 0) return '';
  return `${formatHours(per)} a day · ${formatHours(per * h.days.length)} a week`;
}
