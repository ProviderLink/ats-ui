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
import { cn } from '@/lib/utils';
import { useCandidateStore } from '@/store/slices/candidates.store';
import { useUserStore } from '@/store/slices/users.store';
import type { Candidate } from '@/store/types';
import { useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { looksLikeEmail, normalizeEmail } from './email-utils';

interface GiveCrmAccessDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  candidate: Pick<Candidate, '_id' | 'firstName' | 'email' | 'workEmail'>;
  /** Login of a revoked CRM account for this VA: it is re-activated as is. */
  existingLoginEmail?: string | null;
}

type Choice = 'work' | 'personal';

/**
 * Asks where the CRM invite goes: the VA's work email (typed here if not yet
 * saved) or their personal email. The chosen address becomes their login.
 */
export function GiveCrmAccessDialog({
  open,
  onOpenChange,
  candidate,
  existingLoginEmail,
}: GiveCrmAccessDialogProps) {
  const provisionVA = useUserStore(s => s.provisionVA);
  const setWorkEmail = useCandidateStore(s => s.setWorkEmail);
  const savedWork = normalizeEmail(candidate.workEmail);
  const [workInput, setWorkInput] = useState(savedWork);
  const [choice, setChoice] = useState<Choice>(savedWork ? 'work' : 'personal');
  const [busy, setBusy] = useState(false);

  const work = normalizeEmail(workInput);
  const personal = normalizeEmail(candidate.email);
  const workInvalid =
    choice === 'work' && (!looksLikeEmail(work) || work === personal);
  const target = existingLoginEmail
    ? normalizeEmail(existingLoginEmail)
    : choice === 'work'
      ? work
      : personal;

  async function handleConfirm() {
    if (!existingLoginEmail && workInvalid) return;
    setBusy(true);
    try {
      // A new or edited work email is saved on the candidate first, so the
      // server accepts it as one of the VA's own addresses.
      if (!existingLoginEmail && choice === 'work' && work !== savedWork) {
        await setWorkEmail(candidate._id, work);
      }
      await provisionVA(candidate._id, target);
      toast.success(`CRM invite sent to ${target}`);
      onOpenChange(false);
    } catch (e) {
      toast.error((e as Error).message || 'Failed to give CRM access');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={o => !busy && onOpenChange(o)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Give CRM portal access</DialogTitle>
          <DialogDescription>
            {candidate.firstName} gets an invite to set a password. The address
            it goes to becomes their Arista CRM login. The link expires in 24
            hours.
          </DialogDescription>
        </DialogHeader>

        {existingLoginEmail ? (
          <p className="rounded-md border bg-muted/40 p-3 text-sm">
            This VA had CRM access before. It will be turned back on for{' '}
            <span className="font-medium">{existingLoginEmail}</span>. To use
            another address, give access first, then use “Change login email”.
          </p>
        ) : (
          <div className="space-y-2">
            <ChoiceRow
              checked={choice === 'work'}
              onSelect={() => setChoice('work')}
              label="Work email"
            >
              <Input
                type="email"
                value={workInput}
                placeholder="name@company.com"
                aria-label="Work email"
                aria-invalid={choice === 'work' && workInvalid && !!work}
                onFocus={() => setChoice('work')}
                onChange={e => setWorkInput(e.target.value)}
                className="mt-1.5 h-8"
              />
              {choice === 'work' && work && work === personal && (
                <p className="mt-1 text-xs text-destructive">
                  This is the personal email. Pick “Personal email” instead.
                </p>
              )}
              {work && work !== savedWork && !workInvalid && (
                <p className="mt-1 text-xs text-muted-foreground">
                  Will also be saved as the VA’s work email.
                </p>
              )}
            </ChoiceRow>
            <ChoiceRow
              checked={choice === 'personal'}
              onSelect={() => setChoice('personal')}
              label="Personal email"
            >
              <p className="mt-0.5 text-sm text-muted-foreground">
                {candidate.email}
              </p>
            </ChoiceRow>
          </div>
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
            disabled={busy || (!existingLoginEmail && workInvalid)}
            onClick={() => void handleConfirm()}
          >
            {busy ? 'Sending…' : 'Send invite'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ChoiceRow({
  checked,
  onSelect,
  label,
  children,
}: {
  checked: boolean;
  onSelect: () => void;
  label: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        'flex gap-2.5 rounded-md border p-3 transition-colors',
        checked ? 'border-primary bg-primary/5' : 'hover:bg-muted/40'
      )}
    >
      <input
        type="radio"
        name="crm-invite-email"
        checked={checked}
        onChange={onSelect}
        aria-label={label}
        className="mt-1 accent-primary"
      />
      <div className="min-w-0 flex-1" onClick={onSelect}>
        <p className="text-sm font-medium">{label}</p>
        {children}
      </div>
    </div>
  );
}
