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
import { Trash2Icon } from 'lucide-react';
import { useCandidateStore } from '@/store/slices/candidates.store';
import type { Candidate } from '@/store/types';
import { useState } from 'react';
import { toast } from 'sonner';
import { looksLikeEmail, normalizeEmail } from './email-utils';

interface WorkEmailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  candidate: Pick<Candidate, '_id' | 'firstName' | 'email' | 'workEmail'>;
}

/** Adds, edits or removes a hired VA's work email. The CRM login is not touched. */
export function WorkEmailDialog({
  open,
  onOpenChange,
  candidate,
}: WorkEmailDialogProps) {
  const setWorkEmail = useCandidateStore(s => s.setWorkEmail);
  const saved = normalizeEmail(candidate.workEmail);
  const [value, setValue] = useState(saved);
  const [busy, setBusy] = useState(false);

  const next = normalizeEmail(value);
  const samePersonal = !!next && next === normalizeEmail(candidate.email);
  const invalid = (!!next && !looksLikeEmail(next)) || samePersonal;

  async function save(workEmail: string | null) {
    setBusy(true);
    try {
      await setWorkEmail(candidate._id, workEmail);
      toast.success(workEmail ? 'Work email saved' : 'Work email removed');
      onOpenChange(false);
    } catch (e) {
      toast.error((e as Error).message || 'Failed to save work email');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={o => !busy && onOpenChange(o)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{saved ? 'Edit work email' : 'Add work email'}</DialogTitle>
          <DialogDescription>
            {candidate.firstName}’s company address. It can be used as their
            CRM login and for EOD reminders.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <Label htmlFor="work-email-input">Work email</Label>
          <Input
            id="work-email-input"
            type="email"
            value={value}
            placeholder="name@company.com"
            aria-invalid={invalid}
            autoFocus
            onChange={e => setValue(e.target.value)}
          />
          {samePersonal ? (
            <p className="text-xs text-destructive">
              This is the personal email. Enter the company address.
            </p>
          ) : next && !looksLikeEmail(next) ? (
            <p className="text-xs text-destructive">
              This does not look like an email address.
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">
              Personal email stays: {candidate.email}. The CRM login is not
              changed here.
            </p>
          )}
        </div>

        <DialogFooter className="sm:justify-between">
          {saved ? (
            <Button
              variant="ghost"
              className="text-destructive hover:bg-destructive/10 hover:text-destructive"
              disabled={busy}
              onClick={() => void save(null)}
            >
              <Trash2Icon />
              Remove
            </Button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              disabled={busy || invalid || !next || next === saved}
              onClick={() => void save(next)}
            >
              {busy ? 'Saving…' : 'Save'}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
