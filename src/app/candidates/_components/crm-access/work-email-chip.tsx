import { IconActionButton } from '@/components/icon-action-button';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { usePermission } from '@/hooks/use-permission';
import type { Candidate } from '@/store/types';
import { BuildingIcon, PlusIcon } from 'lucide-react';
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
          <Tooltip>
            <TooltipTrigger asChild>
              <BuildingIcon className="size-3.5 shrink-0" aria-label="Work email" />
            </TooltipTrigger>
            <TooltipContent>Work email</TooltipContent>
          </Tooltip>
          <a
            href={`mailto:${work}`}
            className="transition-colors hover:text-foreground"
          >
            {work}
          </a>
          {canEdit && (
            <IconActionButton
              label="Edit work email"
              onClick={() => setOpen(true)}
            />
          )}
        </span>
      ) : (
        <Button
          type="button"
          variant="ghost"
          size="xs"
          className="-ml-2 w-fit text-muted-foreground"
          onClick={() => setOpen(true)}
        >
          <PlusIcon />
          Add work email
        </Button>
      )}
      {open && (
        <WorkEmailDialog open onOpenChange={setOpen} candidate={candidate} />
      )}
    </>
  );
}
