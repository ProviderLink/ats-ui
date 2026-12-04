import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useDispositionReasonsStore } from '@/store/slices/disposition-reasons.store';
import { useEffect, useState } from 'react';
import { ReasonPicker } from './reject/reason-picker';

export interface MarkIneligiblePayload {
  rejectionReasonId: string;
  internalNotes?: string;
  /** Also turn off the VA's CRM login. */
  revokeCrm: boolean;
}

interface MarkIneligibleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  candidateName: string;
  /** Whether they have a CRM login that can be turned off here. */
  hasCrmLogin: boolean;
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
  hasCrmLogin,
  submitting,
  onConfirm,
}: MarkIneligibleDialogProps) {
  const reasons = useDispositionReasonsStore(s => s.activeReasons);
  const loading = useDispositionReasonsStore(s => s.loading);
  const fetchActive = useDispositionReasonsStore(s => s.fetchActive);
  const [reasonId, setReasonId] = useState('');
  const [notes, setNotes] = useState('');
  const [revokeCrm, setRevokeCrm] = useState(false);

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
        {hasCrmLogin && (
          <div className="flex items-start gap-2 rounded-md border bg-muted/40 px-3 py-2">
            <Checkbox
              id="mark-ineligible-revoke-crm"
              className="mt-0.5"
              checked={revokeCrm}
              onCheckedChange={v => setRevokeCrm(v === true)}
            />
            <Label
              htmlFor="mark-ineligible-revoke-crm"
              className="block text-xs font-normal leading-relaxed"
            >
              Also turn off their CRM login. They are signed out right away. If
              you leave this unticked, they can still use the CRM.
            </Label>
          </div>
        )}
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
              revokeCrm,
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
