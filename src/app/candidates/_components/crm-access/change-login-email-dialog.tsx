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
import { useUserStore } from '@/store/slices/users.store';
import type { Candidate, User } from '@/store/types';
import { ArrowDownIcon, LogOutIcon, MailIcon } from 'lucide-react';
import { useId, useState } from 'react';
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
  const uid = useId();
  const changeLoginEmail = useUserStore(s => s.changeLoginEmail);
  const current = normalizeEmail(login.email);
  const work = normalizeEmail(candidate.workEmail);
  const personal = normalizeEmail(candidate.email);
  const [value, setValue] = useState(
    work && work !== current ? work : personal !== current ? personal : ''
  );
  const [busy, setBusy] = useState(false);

  const next = normalizeEmail(value);
  const problem = !next
    ? null
    : !looksLikeEmail(next)
      ? 'This does not look like an email address.'
      : next === current
        ? 'This is already the login email.'
        : null;
  const canChange = !busy && !!next && !problem;
  const becomesWorkEmail = canChange && next !== personal && next !== work;

  async function handleConfirm() {
    if (!canChange) return;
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
            The address {candidate.firstName} signs in to Arista CRM with.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <div className="rounded-md border bg-muted/40 px-3 py-2">
            <p className="text-xs text-muted-foreground">Current login</p>
            <p className="text-sm font-medium break-all">{current}</p>
          </div>
          <div className="flex justify-center text-muted-foreground">
            <ArrowDownIcon className="size-4" />
          </div>
          <div className="space-y-2">
            <Label htmlFor={`${uid}-next`}>New login email</Label>
            <Input
              id={`${uid}-next`}
              type="email"
              value={value}
              placeholder="name@company.com"
              aria-invalid={!!problem}
              onChange={e => setValue(e.target.value)}
            />
            {problem ? (
              <p className="text-xs text-destructive">{problem}</p>
            ) : (
              becomesWorkEmail && (
                <p className="text-xs text-muted-foreground">
                  Also saved as {candidate.firstName}’s work email.
                </p>
              )
            )}
            {quickPicks.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {quickPicks.map(p => (
                  <Button
                    key={p.label}
                    type="button"
                    size="xs"
                    variant={next === p.email ? 'secondary' : 'outline'}
                    onClick={() => setValue(p.email)}
                  >
                    Use {p.label.toLowerCase()}
                  </Button>
                ))}
              </div>
            )}
          </div>
        </div>

        {login.isInviteAccepted ? (
          <Alert variant="warning">
            <LogOutIcon />
            <AlertTitle>{candidate.firstName} will be signed out</AlertTitle>
            <AlertDescription>
              Their password stays the same; they sign in again with the new
              email. A notice goes to both the old and the new address.
            </AlertDescription>
          </Alert>
        ) : (
          <Alert variant="muted">
            <MailIcon />
            <AlertTitle>A new invite is sent</AlertTitle>
            <AlertDescription>
              {candidate.firstName} has not set a password yet. The old invite
              link stops working and a new one goes to the new address.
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
          <Button disabled={!canChange} onClick={() => void handleConfirm()}>
            {busy ? 'Changing…' : 'Change login email'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
