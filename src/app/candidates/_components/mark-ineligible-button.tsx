import {
  MarkIneligibleDialog,
  type MarkIneligiblePayload,
} from '@/components/mark-ineligible-dialog';
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/store/slices/auth.store';
import { useCandidateStore } from '@/store/slices/candidates.store';
import { useUserStore } from '@/store/slices/users.store';
import { BanIcon } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

interface MarkIneligibleButtonProps {
  candidateId: string;
  candidateName: string;
  disabled: boolean;
  onDone: () => void;
}

/** Admin only, like the Ineligible list itself (the server enforces it too). */
export function MarkIneligibleButton({
  candidateId,
  candidateName,
  disabled,
  onDone,
}: MarkIneligibleButtonProps) {
  const isAdmin = useAuthStore(s => s.user?.roles.includes('admin') ?? false);
  const markHiredIneligible = useCandidateStore(s => s.markHiredIneligible);
  const revokeCrmAccess = useUserStore(s => s.revokeCrmAccess);
  // Turning off the login closes the whole account, so only offer it for a
  // plain VA account, never for someone who is also on the team.
  const crmUser = useUserStore(s =>
    s.items.find(
      u =>
        u.candidateRef === candidateId &&
        u.isActive &&
        u.appAccess?.includes('crm') &&
        u.roles?.every(role => role === 'va')
    )
  );
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (!isAdmin) return null;

  async function handleConfirm({
    revokeCrm,
    ...payload
  }: MarkIneligiblePayload) {
    setSubmitting(true);
    try {
      await markHiredIneligible(candidateId, payload);
      toast.success(`${candidateName} moved to Ineligible`);
      // Already saved at this point, so a login problem is reported on its own.
      if (revokeCrm && crmUser) {
        await revokeCrmAccess(crmUser._id).then(
          () => toast.success('CRM login turned off'),
          (e: Error) =>
            toast.error(
              `${candidateName} is now ineligible, but their CRM login is still on: ${e.message}`
            )
        );
      }
      setOpen(false);
      onDone();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <Button
        size="sm"
        variant="destructive"
        disabled={disabled}
        className="h-8 gap-1.5"
        onClick={() => setOpen(true)}
      >
        <BanIcon className="size-3.5" />
        Mark as Ineligible
      </Button>
      <MarkIneligibleDialog
        open={open}
        onOpenChange={setOpen}
        candidateName={candidateName}
        hasCrmLogin={!!crmUser}
        submitting={submitting}
        onConfirm={handleConfirm}
      />
    </>
  );
}
