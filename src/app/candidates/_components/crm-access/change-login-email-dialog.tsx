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
import { useUserStore } from '@/store/slices/users.store';
import type { Candidate, User } from '@/store/types';
import { useState } from 'react';
import { toast } from 'sonner';
import { looksLikeEmail, normalizeEmail } from './email-utils';

interface ChangeLoginEmailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  login: Pick<User, '_id' | 'email' | 'isInviteAccepted'>;
  candidate: Pick<Candidate, 'firstName' | 'email' | 'workEmail'>;
}

/**
 * Moves a VA's CRM login to another address. What happens next depends on
 * whether they have set a password yet; the dialog says which.
 */
export function ChangeLoginEmailDialog({
  open,
  onOpenChange,
  login,
  candidate,
}: ChangeLoginEmailDialogProps) {
  const changeLoginEmail = useUserStore(s => s.changeLoginEmail);
  const current = normalizeEmail(login.email);
  const work = normalizeEmail(candidate.workEmail);
  const personal = normalizeEmail(candidate.email);
  const [value, setValue] = useState(
    work && work !== current ? work : personal !== current ? personal : ''
  );
  const [busy, setBusy] = useState(false);

  const next = normalizeEmail(value);
  const invalid = !looksLikeEmail(next) || next === current;
  const becomesWorkEmail = !!next && next !== personal && next !== work;

  async function handleConfirm() {
    if (invalid) return;
    setBusy(true);
    try {
      await changeLoginEmail(login._id, next);
      toast.success(
        login.isInviteAccepted
          ? `Login changed to ${next}. ${candidate.firstName} was signed out and both addresses were told.`
          : `Login changed to ${next}. A new invite was sent there.`
      );
      onOpenChange(false);
    } catch (e) {
      toast.error((e as Error).message || 'Failed to change login email');
    } finally {
      setBusy(false);
    }
  }

  const quickPicks = [
    { label: 'Work email', email: work },
    { label: 'Personal email', email: personal },
  ].filter(p => p.email && p.email !== current);

  return (
    <Dialog open={open} onOpenChange={o => !busy && onOpenChange(o)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Change CRM login email</DialogTitle>
          <DialogDescription>
            Current login: <span className="font-medium">{current}</span>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <Input
            type="email"
            value={value}
            placeholder="name@company.com"
            aria-label="New login email"
            onChange={e => setValue(e.target.value)}
          />
          {quickPicks.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {quickPicks.map(p => (
                <Button
                  key={p.label}
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={() => setValue(p.email)}
                >
                  Use {p.label.toLowerCase()}
                </Button>
              ))}
            </div>
          )}
          {becomesWorkEmail && looksLikeEmail(next) && (
            <p className="text-xs text-muted-foreground">
              Will also be saved as the VA’s work email.
            </p>
          )}
        </div>

        <p className="rounded-md border bg-muted/40 p-3 text-sm">
          {login.isInviteAccepted ? (
            <>
              {candidate.firstName} keeps their password but is signed out now
              and signs in again with the new email. A notice goes to both the
              old and the new address.
            </>
          ) : (
            <>
              {candidate.firstName} has not set a password yet. The old invite
              link stops working and a new invite goes to the new address.
            </>
          )}
        </p>

        <DialogFooter>
          <Button
            variant="outline"
            disabled={busy}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button disabled={busy || invalid} onClick={() => void handleConfirm()}>
            {busy ? 'Changing…' : 'Change login email'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
