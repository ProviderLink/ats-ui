import { TimezoneSelect } from '@/components/timezone-select';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { DEFAULT_TIMEZONE } from '@/lib/timezones';
import { cn } from '@/lib/utils';
import { DAY_SHORT, WEEK_ORDER, formatOfficeHours } from '@/lib/work-schedule';
import { useApplicationStore } from '@/store/slices/applications.store';
import { useSettingsStore } from '@/store/slices/settings.store';
import type { EmploymentType, OfficeHours } from '@/store/types';
import { useState } from 'react';
import { toast } from 'sonner';

export interface WorkScheduleRow {
  applicationId: string;
  jobTitle: string;
  clientName: string;
  employmentType: EmploymentType | null | undefined;
  officeHours: OfficeHours | null | undefined;
  /** The job post's type, offered as the default when none is set yet. */
  jobType?: string | null;
}

interface Draft {
  employmentType: EmploymentType | null;
  hasHours: boolean;
  days: number[];
  start: string;
  end: string;
  timeZone: string;
  note: string;
}

function toDraft(row: WorkScheduleRow, defaultZone: string): Draft {
  const h = row.officeHours;
  const fromJob =
    row.jobType === 'full_time' || row.jobType === 'part_time'
      ? row.jobType
      : null;
  return {
    employmentType: row.employmentType ?? fromJob,
    hasHours: !!h,
    days: h?.days ?? [1, 2, 3, 4, 5],
    start: h?.start ?? '08:00',
    end: h?.end ?? '17:00',
    timeZone: h?.timeZone ?? defaultZone,
    note: h?.note ?? '',
  };
}

function draftHours(d: Draft): OfficeHours | null {
  if (!d.hasHours) return null;
  return {
    days: [...d.days].sort((a, b) => a - b),
    start: d.start,
    end: d.end,
    timeZone: d.timeZone,
    note: d.note.trim() || null,
  };
}

function draftProblem(d: Draft): string | null {
  if (!d.hasHours) return null;
  if (d.days.length === 0) return 'Choose at least one working day.';
  if (!d.start || !d.end) return 'Enter a start and end time.';
  if (d.start === d.end) return 'Start and end time cannot be the same.';
  if (!d.timeZone) return 'Choose a time zone.';
  return null;
}

function sameHours(a: OfficeHours | null | undefined, b: OfficeHours | null) {
  if (!a || !b) return !a && !b;
  const days = (x: number[]) => [...x].sort((p, q) => p - q).join(',');
  return (
    days(a.days) === days(b.days) &&
    a.start === b.start &&
    a.end === b.end &&
    a.timeZone === b.timeZone &&
    (a.note || null) === (b.note || null)
  );
}

interface WorkScheduleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  candidateName: string;
  hires: WorkScheduleRow[];
  onSaved?: () => void;
}

/**
 * Full- or part-time and office hours, per hire record: a VA working for
 * several clients can have a different schedule with each.
 */
export function WorkScheduleDialog({
  open,
  onOpenChange,
  candidateName,
  hires,
  onSaved,
}: WorkScheduleDialogProps) {
  const setWorkSchedule = useApplicationStore(s => s.setWorkSchedule);
  const companyZone =
    useSettingsStore(s => s.settings?.companyTimezone) || DEFAULT_TIMEZONE;
  const [drafts, setDrafts] = useState<Record<string, Draft>>(() =>
    Object.fromEntries(hires.map(h => [h.applicationId, toDraft(h, companyZone)]))
  );
  const [busy, setBusy] = useState(false);

  const update = (id: string, patch: Partial<Draft>) =>
    setDrafts(prev => ({ ...prev, [id]: { ...prev[id], ...patch } }));

  const changes = hires
    .map(h => {
      const d = drafts[h.applicationId];
      const hours = draftHours(d);
      const input: { employmentType?: EmploymentType | null; officeHours?: OfficeHours | null } = {};
      if ((h.employmentType ?? null) !== d.employmentType) input.employmentType = d.employmentType;
      if (!sameHours(h.officeHours, hours)) input.officeHours = hours;
      return { id: h.applicationId, input };
    })
    .filter(c => Object.keys(c.input).length > 0);
  const problems = hires.map(h => draftProblem(drafts[h.applicationId]));
  const invalid = problems.some(Boolean);

  async function save() {
    if (invalid || changes.length === 0) return;
    setBusy(true);
    let saved = 0;
    try {
      for (const c of changes) {
        await setWorkSchedule(c.id, c.input);
        saved++;
      }
      toast.success('Work schedule saved');
      onSaved?.();
      onOpenChange(false);
    } catch (e) {
      if (saved > 0) onSaved?.();
      toast.error((e as Error).message || 'Failed to save work schedule');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={o => !busy && onOpenChange(o)}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Work schedule</DialogTitle>
          <DialogDescription>
            {candidateName}’s employment type and office hours
            {hires.length > 1 ? ', for each client' : ''}.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          {hires.map((h, i) => {
            const d = drafts[h.applicationId];
            const preview = formatOfficeHours(draftHours(d));
            return (
              <div
                key={h.applicationId}
                className={cn('space-y-3', i > 0 && 'border-t pt-4')}
              >
                <div>
                  <p className="text-sm font-medium leading-tight">{h.jobTitle}</p>
                  {h.clientName && (
                    <p className="text-xs text-muted-foreground">{h.clientName}</p>
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Employment type">
                  {(
                    [
                      ['full_time', 'Full-time'],
                      ['part_time', 'Part-time'],
                      [null, 'Not set'],
                    ] as const
                  ).map(([value, label]) => (
                    <Button
                      key={label}
                      type="button"
                      size="sm"
                      role="radio"
                      aria-checked={d.employmentType === value}
                      variant={d.employmentType === value ? 'default' : 'outline'}
                      className="h-7 text-xs"
                      onClick={() => update(h.applicationId, { employmentType: value })}
                    >
                      {label}
                    </Button>
                  ))}
                </div>

                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={d.hasHours}
                    onChange={e => update(h.applicationId, { hasHours: e.target.checked })}
                    className="accent-primary"
                  />
                  Set office hours
                </label>

                {d.hasHours && (
                  <div className="space-y-2.5 rounded-md border p-3">
                    <div className="flex flex-wrap gap-1" aria-label="Working days">
                      {WEEK_ORDER.map(day => {
                        const on = d.days.includes(day);
                        return (
                          <button
                            key={day}
                            type="button"
                            aria-pressed={on}
                            onClick={() =>
                              update(h.applicationId, {
                                days: on ? d.days.filter(x => x !== day) : [...d.days, day],
                              })
                            }
                            className={cn(
                              'h-7 w-10 rounded-md border text-xs font-medium transition-colors',
                              on
                                ? 'border-primary bg-primary text-primary-foreground'
                                : 'text-muted-foreground hover:bg-muted'
                            )}
                          >
                            {DAY_SHORT[day]}
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Input
                        type="time"
                        value={d.start}
                        aria-label="Start time"
                        onChange={e => update(h.applicationId, { start: e.target.value })}
                        className="h-8 w-32"
                      />
                      <span className="text-xs text-muted-foreground">to</span>
                      <Input
                        type="time"
                        value={d.end}
                        aria-label="End time"
                        onChange={e => update(h.applicationId, { end: e.target.value })}
                        className="h-8 w-32"
                      />
                    </div>
                    <TimezoneSelect
                      value={d.timeZone}
                      onValueChange={v => update(h.applicationId, { timeZone: v })}
                      className="h-8"
                    />
                    <Input
                      value={d.note}
                      maxLength={200}
                      placeholder="Note (optional), e.g. 1 hour lunch at noon"
                      aria-label="Office hours note"
                      onChange={e => update(h.applicationId, { note: e.target.value })}
                      className="h-8"
                    />
                    {problems[i] ? (
                      <p className="text-xs text-destructive">{problems[i]}</p>
                    ) : (
                      preview && (
                        <p className="text-xs text-muted-foreground">{preview}</p>
                      )
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <DialogFooter>
          <Button variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button disabled={busy || invalid || changes.length === 0} onClick={() => void save()}>
            {busy ? 'Saving…' : 'Save'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
