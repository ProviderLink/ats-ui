import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useDispositionReasonsStore } from '@/store/slices/disposition-reasons.store';
import { useEffect, useState } from 'react';
import { ReasonPicker } from './reject/reason-picker';

export interface MarkIneligiblePayload {
  rejectionReasonId: string;
  internalNotes?: string;
}

interface MarkIneligibleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  candidateName: string;
  /**
   * Their account is also a team account. The server leaves such a login on,
   * because turning it off would close their ATS access too.
   */
  hasTeamAccount: boolean;
  submitting: boolean;
  onConfirm: (payload: MarkIneligiblePayload) => void;
}

/** Moves a hired VA who resigned or was let go to the Ineligible list. */
export function MarkIneligibleDialog(props: MarkIneligibleDialogProps) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
        {/* Mounted per open, so every open starts from a clean form. */}
        {props.open && <MarkIneligibleForm {...props} />}
      </DialogContent>
    </Dialog>
  );
}

function MarkIneligibleForm({
  onOpenChange,
  candidateName,
  hasTeamAccount,
  submitting,
  onConfirm,
}: MarkIneligibleDialogProps) {
  const reasons = useDispositionReasonsStore(s => s.activeReasons);
  const loading = useDispositionReasonsStore(s => s.loading);
  const fetchActive = useDispositionReasonsStore(s => s.fetchActive);
  const [reasonId, setReasonId] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    fetchActive();
  }, [fetchActive]);

  const notesRequired =
    reasons.find(r => r._id === reasonId)?.requireInternalNotes ?? false;
  const internalNotes = notes.trim();
  const canSubmit =
    !!reasonId && (!notesRequired || !!internalNotes) && !submitting;

  return (
    <>
      <DialogHeader>
        <DialogTitle>Mark as Ineligible</DialogTitle>
        <DialogDescription>
          <span className="font-medium">{candidateName}</span> will move from
          Hired to the Ineligible list and can no longer be considered for any
          job. Any other job they are in the pipeline for is closed and its
          upcoming interviews are cancelled. Their hire history is kept.
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-5 py-2">
        <ReasonPicker
          label="Reason"
          reasons={reasons}
          loading={loading}
          selectedReasonId={reasonId}
          onSelect={setReasonId}
        />
        <div className="space-y-2">
          <Label htmlFor="mark-ineligible-notes">
            Internal Notes
            {notesRequired && <span className="text-destructive ml-1">*</span>}
          </Label>
          <Textarea
            id="mark-ineligible-notes"
            value={notes}
            onChange={e => setNotes(e.target.value)}
            maxLength={2000}
            placeholder={
              notesRequired
                ? 'Required for this reason'
                : 'For example: resigned on 1 December'
            }
            rows={3}
          />
        </div>
        <p className="rounded-md border bg-muted/40 px-3 py-2 text-xs leading-relaxed">
          {hasTeamAccount
            ? 'Their CRM assignments end today. Their login stays on because it is also a team account; you can change that in Team.'
            : 'If they use the CRM, their login is turned off right away and their assignments end today.'}
        </p>
      </div>

      <DialogFooter>
        <Button
          variant="outline"
          onClick={() => onOpenChange(false)}
          disabled={submitting}
        >
          Cancel
        </Button>
        <Button
          variant="destructive"
          disabled={!canSubmit}
          onClick={() =>
            onConfirm({
              rejectionReasonId: reasonId,
              ...(internalNotes ? { internalNotes } : {}),
            })
          }
        >
          {submitting ? 'Saving…' : 'Mark as Ineligible'}
        </Button>
      </DialogFooter>
    </>
  );
}
