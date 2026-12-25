import { IconActionButton } from '@/components/icon-action-button';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { usePermission } from '@/hooks/use-permission';
import { useCandidateStore } from '@/store/slices/candidates.store';
import type { Candidate } from '@/store/types';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { ApplicantDetailsFields } from './applicant-details-fields';
import {
  candidateEditDefaults,
  candidateEditPayload,
  candidateEditSchema,
  type CandidateEditValues,
} from './candidate-edit';

/** Pencil beside a candidate's name that opens their details for editing. */
export function EditCandidateButton({ candidate }: { candidate: Candidate }) {
  const { hasPermission } = usePermission();
  const [open, setOpen] = useState(false);
  if (!hasPermission('candidates', 'write')) return null;

  return (
    <>
      <IconActionButton label="Edit details" onClick={() => setOpen(true)} />
      {/* Mounted per open, so every open starts from the saved details. */}
      {open && (
        <EditCandidateDialog
          candidate={candidate}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

function EditCandidateDialog({
  candidate,
  onClose,
}: {
  candidate: Candidate;
  onClose: () => void;
}) {
  const update = useCandidateStore(s => s.update);
  // The record as it was opened: a refresh behind the dialog must not change
  // what counts as an edit.
  const [original] = useState(candidate);
  const form = useForm<CandidateEditValues>({
    resolver: zodResolver(candidateEditSchema(original)),
    defaultValues: candidateEditDefaults(original),
  });
  const { isSubmitting } = form.formState;

  async function save(values: CandidateEditValues) {
    const payload = candidateEditPayload(original, values);
    if (Object.keys(payload).length === 0) return onClose();
    try {
      await update(original._id, payload);
      toast.success('Details saved');
      onClose();
    } catch (e) {
      toast.error((e as Error).message || 'Failed to save the details');
    }
  }

  return (
    <Dialog open onOpenChange={o => !o && !isSubmitting && onClose()}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Edit details</DialogTitle>
          <DialogDescription>
            {original.status === 'hired'
              ? 'A new name or phone number also shows in the CRM.'
              : 'Changes apply everywhere this candidate appears.'}{' '}
            The email address ({original.email}) cannot be changed here.
          </DialogDescription>
        </DialogHeader>
        <FormProvider {...form}>
          <form
            onSubmit={e => void form.handleSubmit(save)(e)}
            className="flex flex-col gap-5"
            noValidate
          >
            <ApplicantDetailsFields editing />
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={isSubmitting}
                onClick={onClose}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Saving…' : 'Save'}
              </Button>
            </DialogFooter>
          </form>
        </FormProvider>
      </DialogContent>
    </Dialog>
  );
}
