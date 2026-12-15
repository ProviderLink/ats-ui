import { HireDatesDialog } from '@/components/hire-dates-dialog';
import { usePermission } from '@/hooks/use-permission';
import { earliestDate, tenureLabel } from '@/lib/tenure';
import { formatDate } from '@/lib/utils';
import { PencilIcon } from 'lucide-react';
import { useState } from 'react';
import type { HireInfo } from '../../_utils/hired-data';

/**
 * When the VA joined (their earliest hire) and how long ago, with an edit
 * button for the hire date(s).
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
  const joined = earliestDate((infos ?? []).map(i => i.hiredAt)) ?? fallbackDate;
  const tenure = tenureLabel(joined);
  const canEdit = hasPermission('candidates', 'write') && !!infos?.length;

  return (
    <div className="flex items-start gap-1.5">
      <div className="flex flex-col">
        <span className="text-xs text-muted-foreground">{formatDate(joined)}</span>
        {tenure && (
          <span className="text-[11px] font-medium text-foreground/80">{tenure}</span>
        )}
      </div>
      {canEdit && (
        <button
          type="button"
          aria-label={`Edit hire date for ${candidateName}`}
          title="Edit hire date"
          className="rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
          onClick={e => {
            e.stopPropagation();
            setOpen(true);
          }}
        >
          <PencilIcon className="size-3" />
        </button>
      )}
      {open && infos && (
        <div onClick={e => e.stopPropagation()}>
          <HireDatesDialog
            open
            onOpenChange={setOpen}
            candidateName={candidateName}
            hires={infos.map(i => ({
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
