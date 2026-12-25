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
  const hasTeamAccount = useUserStore(s =>
    s.items.some(
      u =>
        u.candidateRef === candidateId &&
        u.isActive &&
        u.roles?.some(role => role !== 'va')
    )
  );
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (!isAdmin) return null;

  async function handleConfirm(payload: MarkIneligiblePayload) {
    setSubmitting(true);
    try {
      await markHiredIneligible(candidateId, payload);
      toast.success(`${candidateName} moved to Ineligible`);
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
        hasTeamAccount={hasTeamAccount}
        submitting={submitting}
        onConfirm={handleConfirm}
      />
    </>
  );
}
