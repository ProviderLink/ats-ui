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
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { cn } from '@/lib/utils';
import { useCandidateStore } from '@/store/slices/candidates.store';
import { useUserStore } from '@/store/slices/users.store';
import type { Candidate } from '@/store/types';
import { BuildingIcon, MailIcon, RotateCcwIcon, SendIcon, UserIcon } from 'lucide-react';
import { useId, useState, type ReactNode } from 'react';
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
  const uid = useId();
  const provisionVA = useUserStore(s => s.provisionVA);
  const setWorkEmail = useCandidateStore(s => s.setWorkEmail);
  const savedWork = normalizeEmail(candidate.workEmail);
  const [workInput, setWorkInput] = useState(savedWork);
  const [choice, setChoice] = useState<Choice>(savedWork ? 'work' : 'personal');
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);

  const work = normalizeEmail(workInput);
  const personal = normalizeEmail(candidate.email);
  const workProblem =
    choice !== 'work'
      ? null
      : !work
        ? 'Enter the work email.'
        : !looksLikeEmail(work)
          ? 'This does not look like an email address.'
          : work === personal
            ? 'This is the personal email. Choose “Personal email” instead.'
            : null;
  const target = existingLoginEmail
    ? normalizeEmail(existingLoginEmail)
    : choice === 'work'
      ? work
      : personal;
  const canSend = !busy && (!!existingLoginEmail || !workProblem);

  async function handleConfirm() {
    if (!canSend) return;
    setBusy(true);
    try {
      // A new or edited work email is saved on the candidate first, so the
      // server accepts it as one of the VA's own addresses.
      if (!existingLoginEmail && choice === 'work' && work !== savedWork) {
        await setWorkEmail(candidate._id, work);
      }
      await provisionVA(candidate._id, target);
      toast.success(
        existingLoginEmail
          ? `CRM access turned back on for ${target}`
          : `CRM invite sent to ${target}`
      );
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
          <DialogTitle>
            {existingLoginEmail ? 'Restore CRM portal access' : 'Give CRM portal access'}
          </DialogTitle>
          <DialogDescription>
            {existingLoginEmail
              ? `${candidate.firstName} had CRM access before. It is turned back on with the same login.`
              : `Choose the address ${candidate.firstName} will sign in with. The invite to set a password goes there.`}
          </DialogDescription>
        </DialogHeader>

        {existingLoginEmail ? (
          <Alert variant="muted">
            <RotateCcwIcon />
            <AlertTitle>Login: {existingLoginEmail}</AlertTitle>
            <AlertDescription>
              To use another address, restore access first, then use “Change
              login email”.
            </AlertDescription>
          </Alert>
        ) : (
          <RadioGroup
            value={choice}
            onValueChange={v => setChoice(v as Choice)}
            aria-label="Address for the CRM login"
            className="gap-2"
          >
            <ChoiceCard
              id={`${uid}-work`}
              value="work"
              checked={choice === 'work'}
              icon={<BuildingIcon />}
              title="Work email"
              hint={choice === 'work' ? 'Recommended for CRM access' : savedWork || 'Recommended · not saved yet'}
            >
              {choice === 'work' && (
                <div className="space-y-1.5 pt-2">
                  <Input
                    type="email"
                    value={workInput}
                    placeholder="name@company.com"
                    aria-label="Work email"
                    aria-invalid={touched && !!workProblem}
                    autoFocus={!savedWork}
                    onBlur={() => setTouched(true)}
                    onChange={e => setWorkInput(e.target.value)}
                  />
                  {touched && workProblem ? (
                    <p className="text-xs text-destructive">{workProblem}</p>
                  ) : (
                    work &&
                    work !== savedWork &&
                    !workProblem && (
                      <p className="text-xs text-muted-foreground">
                        Also saved as {candidate.firstName}’s work email.
                      </p>
                    )
                  )}
                </div>
              )}
            </ChoiceCard>
            <ChoiceCard
              id={`${uid}-personal`}
              value="personal"
              checked={choice === 'personal'}
              icon={<UserIcon />}
              title="Personal email"
              hint={candidate.email}
            />
          </RadioGroup>
        )}

        {!existingLoginEmail && target && !workProblem && (
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <MailIcon className="size-3.5 shrink-0" />
            <span>
              Invite goes to <span className="font-medium text-foreground">{target}</span>.
              The link works for 24 hours.
            </span>
          </p>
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
            disabled={!canSend}
            onClick={() => {
              setTouched(true);
              void handleConfirm();
            }}
          >
            {existingLoginEmail ? <RotateCcwIcon /> : <SendIcon />}
            {busy
              ? existingLoginEmail
                ? 'Restoring…'
                : 'Sending…'
              : existingLoginEmail
                ? 'Restore access'
                : 'Send invite'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ChoiceCard({
  id,
  value,
  checked,
  icon,
  title,
  hint,
  children,
}: {
  id: string;
  value: Choice;
  checked: boolean;
  icon: ReactNode;
  title: string;
  hint?: string | null;
  children?: ReactNode;
}) {
  return (
    <div
      className={cn(
        'rounded-lg border p-3 transition-colors',
        checked ? 'border-primary bg-primary/5' : 'hover:bg-muted/40'
      )}
    >
      <div className="flex items-start gap-3">
        <RadioGroupItem id={id} value={value} className="mt-0.5" />
        <Label htmlFor={id} className="flex-1 cursor-pointer flex-col items-start gap-0.5">
          <span className="flex items-center gap-1.5 [&_svg]:size-3.5 [&_svg]:text-muted-foreground">
            {icon}
            {title}
          </span>
          {hint && (
            <span className="text-xs font-normal text-muted-foreground break-all">
              {hint}
            </span>
          )}
        </Label>
      </div>
      {children && <div className="pl-7">{children}</div>}
    </div>
  );
}
