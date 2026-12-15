import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { usePermission } from '@/hooks/use-permission';
import { useUserStore } from '@/store/slices/users.store';
import type { Candidate } from '@/store/types';
import { AtSignIcon, MailIcon, ShieldCheckIcon } from 'lucide-react';
import { useState } from 'react';
import { ChangeLoginEmailDialog } from './crm-access/change-login-email-dialog';
import { GiveCrmAccessDialog } from './crm-access/give-crm-access-dialog';

/**
 * CRM access for a hired VA. Access is only given here, by hand: the dialog
 * asks whether the invite (and so the login) uses the work or personal email.
 * Once given, the login can be moved with "Change login email".
 */
export function CandidateCrmButton({
  candidate,
}: {
  candidate: Pick<
    Candidate,
    '_id' | 'firstName' | 'email' | 'workEmail' | 'status'
  >;
}) {
  const allUsers = useUserStore(s => s.items);
  const { hasPermission } = usePermission();
  const [dialog, setDialog] = useState<'give' | 'change' | null>(null);

  if (candidate.status !== 'hired') return null;

  const account = allUsers.find(u => u.candidateRef === candidate._id);
  const hasCrmAccess = !!account?.isActive && !!account.appAccess?.includes('crm');

  if (hasCrmAccess && account) {
    const pending = !account.isInviteAccepted;
    return (
      <>
        <Tooltip>
          <TooltipTrigger asChild>
            <Badge
              variant="outline"
              className={
                'h-8 rounded-md px-2.5 ' +
                (pending
                  ? 'cursor-default border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-500/30 dark:bg-amber-950/30 dark:text-amber-300'
                  : 'cursor-default border-pine-teal-500/60 bg-pine-teal-100 text-pine-teal-800 dark:bg-pine-teal-950/50 dark:text-pine-teal-400')
              }
            >
              {pending ? <MailIcon /> : <ShieldCheckIcon />}
              {pending ? 'CRM invite pending' : 'CRM active'}
            </Badge>
          </TooltipTrigger>
          <TooltipContent>
            <div className="space-y-0.5">
              <p>Login: {account.email}</p>
              {pending && (
                <p className="opacity-80">Invite sent; no password set yet.</p>
              )}
            </div>
          </TooltipContent>
        </Tooltip>
        {hasPermission('team', 'manage') && (
          <Button
            size="sm"
            variant="outline"
            className="gap-1.5"
            onClick={() => setDialog('change')}
          >
            <AtSignIcon />
            Change login email
          </Button>
        )}
        {dialog === 'change' && (
          <ChangeLoginEmailDialog
            open
            onOpenChange={o => !o && setDialog(null)}
            login={account}
            candidate={candidate}
          />
        )}
      </>
    );
  }

  const restoring = !!account;
  return (
    <>
      <Button
        size="sm"
        variant="outline"
        className="gap-1.5 border-pine-teal-400 bg-pine-teal-100 text-pine-teal-800 hover:bg-pine-teal-200 hover:text-pine-teal-900 dark:border-input dark:bg-input/30 dark:text-foreground dark:hover:bg-input/50 dark:hover:text-foreground"
        onClick={() => setDialog('give')}
      >
        <ShieldCheckIcon className="text-pine-teal-700 dark:text-muted-foreground" />
        {restoring ? 'Restore CRM Access' : 'Give CRM Portal Access'}
      </Button>
      {dialog === 'give' && (
        <GiveCrmAccessDialog
          open
          onOpenChange={o => !o && setDialog(null)}
          candidate={candidate}
          existingLoginEmail={account?.email ?? null}
        />
      )}
    </>
  );
}
