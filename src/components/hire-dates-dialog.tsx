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
import { tenureLabel, todayInputValue, toDayInputValue } from '@/lib/tenure';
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
    h => values[h.applicationId] && values[h.applicationId] !== toDayInputValue(h.hiredAt)
  );
  const invalid = hires.some(h => {
    const v = values[h.applicationId];
    return !v || v > max || v < '2000-01-01';
  });

  async function save() {
    if (invalid || changed.length === 0) return;
    setBusy(true);
    let saved = 0;
    try {
      for (const h of changed) {
        await setHireDate(h.applicationId, values[h.applicationId]);
        saved++;
      }
      toast.success(saved === 1 ? 'Hire date updated' : `${saved} hire dates updated`);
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
          <DialogTitle>Hire date</DialogTitle>
          <DialogDescription>
            The day {candidateName} started. Tenure is counted from the
            earliest hire date to today.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          {hires.map(h => {
            const v = values[h.applicationId] ?? '';
            return (
              <label key={h.applicationId} className="block space-y-1">
                <span className="block text-sm font-medium leading-tight">
                  {h.jobTitle}
                </span>
                {h.clientName && (
                  <span className="block text-xs text-muted-foreground">
                    {h.clientName}
                  </span>
                )}
                <div className="flex items-center gap-2">
                  <Input
                    type="date"
                    value={v}
                    min="2000-01-01"
                    max={max}
                    aria-label={`Hire date for ${h.jobTitle}`}
                    onChange={e =>
                      setValues(prev => ({
                        ...prev,
                        [h.applicationId]: e.target.value,
                      }))
                    }
                    className="h-8 w-44"
                  />
                  {v && v <= max && (
                    <span className="text-xs text-muted-foreground">
                      {tenureLabel(`${v}T12:00:00`)}
                    </span>
                  )}
                </div>
                {v > max && (
                  <span className="block text-xs text-destructive">
                    The hire date cannot be in the future.
                  </span>
                )}
              </label>
            );
          })}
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
            disabled={busy || invalid || changed.length === 0}
            onClick={() => void save()}
          >
            {busy ? 'Saving…' : 'Save'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
