import { HireDatesDialog } from '@/components/hire-dates-dialog';
import { IconActionButton } from '@/components/icon-action-button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { usePermission } from '@/hooks/use-permission';
import { earliestDate, tenureLabel } from '@/lib/tenure';
import { formatDate } from '@/lib/utils';
import { useState } from 'react';
import type { HireInfo } from '../../_utils/hired-data';

/**
 * When the VA joined (their earliest hire) and their tenure, with an edit
 * button for the hire date of each client.
 */
export function HiredDateCell({
  candidateName,
  infos,
  fallbackDate,
  onSaved,
}: {
  candidateName: string;
  infos: HireInfo[] | undefined;
  fallbackDate: string;
  onSaved: () => void;
}) {
  const { hasPermission } = usePermission();
  const [open, setOpen] = useState(false);
  const hires = infos ?? [];
  const joined = earliestDate(hires.map(i => i.hiredAt)) ?? fallbackDate;
  const tenure = tenureLabel(joined);
  const canEdit = hasPermission('candidates', 'write') && hires.length > 0;

  const dateText = (
    <span className="text-xs text-foreground">{formatDate(joined)}</span>
  );

  return (
    <div className="flex items-start gap-1">
      <div className="flex flex-col gap-0.5">
        {hires.length > 1 ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="w-fit cursor-default underline decoration-dotted underline-offset-2">
                {dateText}
              </span>
            </TooltipTrigger>
            <TooltipContent>
              <div>
                <p className="mb-1 font-medium">
                  Earliest of {hires.length} hires
                </p>
                <ul className="space-y-0.5">
                  {hires.map(i => (
                    <li key={i.applicationId}>
                      {i.clientName || i.jobTitle}: {formatDate(i.hiredAt)}
                    </li>
                  ))}
                </ul>
              </div>
            </TooltipContent>
          </Tooltip>
        ) : (
          dateText
        )}
        {tenure && (
          <span className="text-[11px] text-muted-foreground">
            {tenure === 'today' ? 'Joined today' : `${tenure} tenure`}
          </span>
        )}
      </div>
      {canEdit && (
        <IconActionButton
          label={hires.length > 1 ? 'Edit hire dates' : 'Edit hire date'}
          onClick={() => setOpen(true)}
          className="-mt-0.5"
        />
      )}
      {open && (
        <div onClick={e => e.stopPropagation()}>
          <HireDatesDialog
            open
            onOpenChange={setOpen}
            candidateName={candidateName}
            hires={hires.map(i => ({
              applicationId: i.applicationId,
              jobTitle: i.jobTitle,
              clientName: i.clientName,
              hiredAt: i.hiredAt,
            }))}
            onSaved={onSaved}
          />
        </div>
      )}
    </div>
  );
}
