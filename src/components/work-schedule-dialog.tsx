import { TimezoneSelect } from '@/components/timezone-select';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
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
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { DEFAULT_TIMEZONE } from '@/lib/timezones';
import { cn } from '@/lib/utils';
import {
  DAY_SHORT,
  WEEK_ORDER,
  describeWorkload,
  formatOfficeHours,
  isOvernight,
} from '@/lib/work-schedule';
import { useApplicationStore } from '@/store/slices/applications.store';
import { useSettingsStore } from '@/store/slices/settings.store';
import type { EmploymentType, OfficeHours } from '@/store/types';
import { BuildingIcon, ClockIcon } from 'lucide-react';
import { useId, useState } from 'react';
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
  /** The type shown was taken from the job post and is not saved yet. */
  typeFromJob: boolean;
  hasHours: boolean;
  days: number[];
  start: string;
  end: string;
  timeZone: string;
  note: string;
}

const WEEKDAYS = [1, 2, 3, 4, 5];
const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];

function toDraft(row: WorkScheduleRow, defaultZone: string): Draft {
  const h = row.officeHours;
  const fromJob =
    !row.employmentType &&
    (row.jobType === 'full_time' || row.jobType === 'part_time')
      ? row.jobType
      : null;
  return {
    employmentType: row.employmentType ?? fromJob,
    typeFromJob: !!fromJob,
    hasHours: !!h,
    days: h?.days ?? WEEKDAYS,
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

interface Problems {
  days?: string;
  time?: string;
  zone?: string;
}

function draftProblems(d: Draft): Problems {
  if (!d.hasHours) return {};
  const p: Problems = {};
  if (d.days.length === 0) p.days = 'Choose at least one working day.';
  if (!d.start || !d.end) p.time = 'Enter a start and an end time.';
  else if (d.start === d.end) p.time = 'Start and end time cannot be the same.';
  if (!d.timeZone) p.zone = 'Choose a time zone.';
  return p;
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

const sameSet = (a: number[], b: number[]) =>
  a.length === b.length && a.every(x => b.includes(x));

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
    Object.fromEntries(
      hires.map(h => [h.applicationId, toDraft(h, companyZone)])
    )
  );
  const [busy, setBusy] = useState(false);

  const update = (id: string, patch: Partial<Draft>) =>
    setDrafts(prev => ({ ...prev, [id]: { ...prev[id], ...patch } }));

  const changes = hires
    .map(h => {
      const d = drafts[h.applicationId];
      const hours = draftHours(d);
      const input: {
        employmentType?: EmploymentType | null;
        officeHours?: OfficeHours | null;
      } = {};
      if ((h.employmentType ?? null) !== d.employmentType)
        input.employmentType = d.employmentType;
      if (!sameHours(h.officeHours, hours)) input.officeHours = hours;
      return { id: h.applicationId, input };
    })
    .filter(c => Object.keys(c.input).length > 0);
  const invalid = hires.some(
    h => Object.keys(draftProblems(drafts[h.applicationId])).length > 0
  );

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

  const many = hires.length > 1;

  return (
    <Dialog open={open} onOpenChange={o => !busy && onOpenChange(o)}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Work schedule</DialogTitle>
          <DialogDescription>
            {many
              ? `${candidateName} works for ${hires.length} clients. Set the employment type and office hours for each one.`
              : `Set ${candidateName}’s employment type and office hours for this client.`}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {hires.map(h => (
            <HireScheduleFields
              key={h.applicationId}
              hire={h}
              draft={drafts[h.applicationId]}
              boxed={many}
              onChange={patch => update(h.applicationId, patch)}
            />
          ))}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            disabled={busy}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            disabled={busy || invalid || changes.length === 0}
            onClick={() => void save()}
          >
            {busy ? 'Saving…' : 'Save schedule'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function HireScheduleFields({
  hire,
  draft: d,
  boxed,
  onChange,
}: {
  hire: WorkScheduleRow;
  draft: Draft;
  boxed: boolean;
  onChange: (patch: Partial<Draft>) => void;
}) {
  const uid = useId();
  const problems = draftProblems(d);
  const hours = draftHours(d);
  const summary = formatOfficeHours(hours);
  const workload = describeWorkload(hours);
  const overnight = d.hasHours && isOvernight(d.start, d.end);

  return (
    <section
      aria-label={`${hire.jobTitle} schedule`}
      className={cn('space-y-4', boxed && 'rounded-lg border p-4')}
    >
      <div className="flex items-start gap-2.5 rounded-md bg-muted/50 px-3 py-2">
        <BuildingIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
        <div className="min-w-0">
          <p className="truncate text-sm font-medium leading-tight">
            {hire.clientName || 'Client'}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {hire.jobTitle}
          </p>
        </div>
      </div>

      {/* Employment type */}
      <div className="space-y-2">
        <Label id={`${uid}-type`}>Employment type</Label>
        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          spacing={0}
          aria-labelledby={`${uid}-type`}
          value={d.employmentType ?? ''}
          onValueChange={v =>
            onChange({
              employmentType: (v || null) as EmploymentType | null,
              typeFromJob: false,
            })
          }
          className="w-full"
        >
          <ToggleGroupItem
            value="full_time"
            className="flex-1 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
          >
            Full-time
          </ToggleGroupItem>
          <ToggleGroupItem
            value="part_time"
            className="flex-1 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
          >
            Part-time
          </ToggleGroupItem>
        </ToggleGroup>
        <p className="text-xs text-muted-foreground">
          {d.typeFromJob
            ? 'Suggested from the job post. It is saved when you press Save.'
            : d.employmentType
              ? 'Click the selected option again to clear it.'
              : 'Not set yet.'}
        </p>
      </div>

      {/* Office hours */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="space-y-0.5">
            <Label htmlFor={`${uid}-hours`}>Office hours</Label>
            <p className="text-xs text-muted-foreground">
              {d.hasHours
                ? 'The days and times this VA works for the client.'
                : 'Off: no office hours are saved.'}
            </p>
          </div>
          <Switch
            id={`${uid}-hours`}
            checked={d.hasHours}
            onCheckedChange={v => onChange({ hasHours: v })}
          />
        </div>

        {d.hasHours && (
          <div className="space-y-4 rounded-lg border bg-card p-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label id={`${uid}-days`}>Working days</Label>
                <div className="flex gap-1">
                  <Button
                    type="button"
                    size="xs"
                    variant={sameSet(d.days, WEEKDAYS) ? 'secondary' : 'ghost'}
                    onClick={() => onChange({ days: WEEKDAYS })}
                  >
                    Mon–Fri
                  </Button>
                  <Button
                    type="button"
                    size="xs"
                    variant={sameSet(d.days, ALL_DAYS) ? 'secondary' : 'ghost'}
                    onClick={() => onChange({ days: ALL_DAYS })}
                  >
                    Every day
                  </Button>
                </div>
              </div>
              <ToggleGroup
                type="multiple"
                variant="outline"
                size="sm"
                spacing={0}
                aria-labelledby={`${uid}-days`}
                value={d.days.map(String)}
                onValueChange={v => onChange({ days: v.map(Number) })}
                className="w-full"
              >
                {WEEK_ORDER.map(day => (
                  <ToggleGroupItem
                    key={day}
                    value={String(day)}
                    className="flex-1 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
                  >
                    {DAY_SHORT[day]}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
              {problems.days && (
                <p className="text-xs text-destructive">{problems.days}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor={`${uid}-start`}>Starts</Label>
                <Input
                  id={`${uid}-start`}
                  type="time"
                  value={d.start}
                  aria-invalid={!!problems.time}
                  onChange={e => onChange({ start: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor={`${uid}-end`}>Ends</Label>
                <Input
                  id={`${uid}-end`}
                  type="time"
                  value={d.end}
                  aria-invalid={!!problems.time}
                  onChange={e => onChange({ end: e.target.value })}
                />
              </div>
              {(problems.time || overnight) && (
                <p
                  className={cn(
                    'col-span-2 text-xs',
                    problems.time ? 'text-destructive' : 'text-muted-foreground'
                  )}
                >
                  {problems.time ??
                    'The end time is earlier than the start, so the shift ends the next day.'}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label>Time zone of these hours</Label>
              <TimezoneSelect
                value={d.timeZone}
                onValueChange={v => onChange({ timeZone: v })}
              />
              {problems.zone ? (
                <p className="text-xs text-destructive">{problems.zone}</p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Usually the client’s time zone.
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor={`${uid}-note`}>
                Note{' '}
                <span className="font-normal text-muted-foreground">
                  (optional)
                </span>
              </Label>
              <Input
                id={`${uid}-note`}
                value={d.note}
                maxLength={200}
                placeholder="e.g. 1 hour unpaid lunch at noon"
                onChange={e => onChange({ note: e.target.value })}
              />
            </div>

            {summary && Object.keys(problems).length === 0 && (
              <Alert variant="muted">
                <ClockIcon />
                <AlertTitle>{summary}</AlertTitle>
                {workload && <AlertDescription>{workload}</AlertDescription>}
              </Alert>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
