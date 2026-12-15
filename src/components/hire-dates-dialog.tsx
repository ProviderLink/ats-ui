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
import {
  earliestDate,
  tenureLabel,
  todayInputValue,
  toDayInputValue,
} from '@/lib/tenure';
import { formatDate } from '@/lib/utils';
import { CalendarCheckIcon } from 'lucide-react';
import { useApplicationStore } from '@/store/slices/applications.store';
import { useState } from 'react';
import { toast } from 'sonner';

export interface HireDateRow {
  applicationId: string;
  jobTitle: string;
  clientName: string;
  hiredAt: string | null | undefined;
}

interface HireDatesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  candidateName: string;
  hires: HireDateRow[];
  /** Called after a successful save (e.g. to reload a page's own copy). */
  onSaved?: () => void;
}

/**
 * Corrects the hire date of one or more hire records. Tenure is counted from
 * the earliest one, so the preview updates as dates change.
 */
export function HireDatesDialog({
  open,
  onOpenChange,
  candidateName,
  hires,
  onSaved,
}: HireDatesDialogProps) {
  const setHireDate = useApplicationStore(s => s.setHireDate);
  const max = todayInputValue();
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      hires.map(h => [h.applicationId, toDayInputValue(h.hiredAt)])
    )
  );
  const [busy, setBusy] = useState(false);

  const changed = hires.filter(
    h =>
      values[h.applicationId] &&
      values[h.applicationId] !== toDayInputValue(h.hiredAt)
  );
  const problems = Object.fromEntries(
    hires.map(h => [h.applicationId, dayProblem(values[h.applicationId], max)])
  );
  const invalid = Object.values(problems).some(Boolean);
  const many = hires.length > 1;
  const joined = earliestDate(
    hires.map(h => {
      const v = values[h.applicationId];
      return v && !problems[h.applicationId] ? `${v}T12:00:00` : null;
    })
  );

  async function save() {
    if (invalid || changed.length === 0) return;
    setBusy(true);
    let saved = 0;
    try {
      for (const h of changed) {
        await setHireDate(h.applicationId, values[h.applicationId]);
        saved++;
      }
      toast.success(
        saved === 1 ? 'Hire date updated' : `${saved} hire dates updated`
      );
      onSaved?.();
      onOpenChange(false);
    } catch (e) {
      if (saved > 0) onSaved?.();
      toast.error((e as Error).message || 'Failed to update hire date');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={o => !busy && onOpenChange(o)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{many ? 'Hire dates' : 'Hire date'}</DialogTitle>
          <DialogDescription>
            {many
              ? `The day ${candidateName} started with each client. Tenure counts from the earliest date.`
              : `The day ${candidateName} started with this client. Tenure counts from this date.`}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {hires.map(h => {
            const v = values[h.applicationId] ?? '';
            const problem = problems[h.applicationId];
            const inputId = `hire-date-${h.applicationId}`;
            const tenure = !problem ? tenureLabel(`${v}T12:00:00`) : '';
            return (
              <div key={h.applicationId} className="space-y-2">
                <Label htmlFor={inputId} className="flex-col items-start gap-0">
                  <span>{h.clientName || h.jobTitle}</span>
                  {h.clientName && (
                    <span className="text-xs font-normal text-muted-foreground">
                      {h.jobTitle}
                    </span>
                  )}
                </Label>
                <div className="flex items-center gap-3">
                  <Input
                    id={inputId}
                    type="date"
                    value={v}
                    min={MIN_DAY}
                    max={max}
                    aria-invalid={!!problem}
                    onChange={e =>
                      setValues(prev => ({
                        ...prev,
                        [h.applicationId]: e.target.value,
                      }))
                    }
                    className="w-44"
                  />
                  {tenure && (
                    <span className="text-sm text-muted-foreground">
                      {tenure === 'today' ? 'Starts today' : `${tenure} ago`}
                    </span>
                  )}
                </div>
                {problem && (
                  <p className="text-xs text-destructive">{problem}</p>
                )}
              </div>
            );
          })}
        </div>

        {joined && (
          <Alert variant="muted">
            <CalendarCheckIcon />
            <AlertTitle>
              Joined {formatDate(joined)}
              {tenureLabel(joined) && tenureLabel(joined) !== 'today'
                ? ` · ${tenureLabel(joined)} tenure`
                : ''}
            </AlertTitle>
            <AlertDescription>
              {many
                ? 'Shown on the Hired list as the joined date (earliest hire).'
                : 'Shown on the Hired list as the joined date.'}
            </AlertDescription>
          </Alert>
        )}

        <DialogFooter>
          <Button
            variant="outline"
            disabled={busy}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            disabled={busy || invalid || changed.length === 0}
            onClick={() => void save()}
          >
            {busy ? 'Saving…' : many ? 'Save dates' : 'Save date'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const MIN_DAY = '2000-01-01';

function dayProblem(v: string | undefined, max: string): string | null {
  if (!v) return 'Enter a date.';
  if (v > max) return 'The hire date cannot be in the future.';
  if (v < MIN_DAY) return 'Enter a date from the year 2000 or later.';
  return null;
}
