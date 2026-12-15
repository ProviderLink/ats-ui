import { Button } from '@/components/ui/button';
import { usePermission } from '@/hooks/use-permission';
import { useUserStore } from '@/store/slices/users.store';
import type { Candidate } from '@/store/types';
import { PencilIcon, ShieldCheckIcon } from 'lucide-react';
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
    return (
      <>
        <span
          className="inline-flex items-center gap-1 rounded-full border border-pine-teal-500/60 bg-pine-teal-100 px-2 py-0.5 text-[11px] font-medium text-pine-teal-800 dark:bg-pine-teal-950/50 dark:text-pine-teal-400"
          title={`CRM login: ${account.email}`}
        >
          <ShieldCheckIcon className="size-3" />
          CRM Active
          {!account.isInviteAccepted && (
            <span className="text-amber-600 dark:text-amber-400">(invited)</span>
          )}
        </span>
        {hasPermission('team', 'manage') && (
          <Button
            size="sm"
            variant="outline"
            className="h-7 gap-1 px-2 text-xs"
            title={`CRM login: ${account.email}`}
            onClick={() => setDialog('change')}
          >
            <PencilIcon className="size-3" />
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

  return (
    <>
      <Button
        size="sm"
        variant="outline"
        className="h-7 gap-1 px-2 text-xs border-pine-teal-400 bg-pine-teal-100 text-pine-teal-800 hover:bg-pine-teal-200 hover:text-pine-teal-900 dark:border-input dark:bg-input/30 dark:text-foreground dark:hover:bg-input/50 dark:hover:text-foreground"
        onClick={() => setDialog('give')}
        title="Send CRM portal invite to this VA"
      >
        <ShieldCheckIcon className="size-3 text-pine-teal-700 dark:text-muted-foreground" />
        Give CRM Portal Access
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
