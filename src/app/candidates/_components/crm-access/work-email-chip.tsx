import { usePermission } from '@/hooks/use-permission';
import type { Candidate } from '@/store/types';
import { BuildingIcon, PencilIcon, PlusIcon } from 'lucide-react';
import { useState } from 'react';
import { WorkEmailDialog } from './work-email-dialog';

/** Header line for a hired VA's work email: shows it, or offers to add it. */
export function WorkEmailChip({
  candidate,
}: {
  candidate: Pick<
    Candidate,
    '_id' | 'firstName' | 'email' | 'workEmail' | 'status'
  >;
}) {
  const { hasPermission } = usePermission();
  const [open, setOpen] = useState(false);
  if (candidate.status !== 'hired') return null;
  const canEdit = hasPermission('candidates', 'write');
  const work = candidate.workEmail;

  if (!work && !canEdit) return null;

  return (
    <>
      {work ? (
        <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <BuildingIcon className="size-3.5" />
          <a
            href={`mailto:${work}`}
            className="hover:text-foreground transition-colors"
            title="Work email"
          >
            {work}
          </a>
          {canEdit && (
            <button
              type="button"
              aria-label="Edit work email"
              title="Edit work email"
              className="rounded p-0.5 hover:bg-muted hover:text-foreground"
              onClick={() => setOpen(true)}
            >
              <PencilIcon className="size-3" />
            </button>
          )}
        </span>
      ) : (
        <button
          type="button"
          className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          onClick={() => setOpen(true)}
        >
          <PlusIcon className="size-3.5" />
          Add work email
        </button>
      )}
      {open && (
        <WorkEmailDialog open onOpenChange={setOpen} candidate={candidate} />
      )}
    </>
  );
}
