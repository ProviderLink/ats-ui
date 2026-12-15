import { WorkScheduleDialog } from '@/components/work-schedule-dialog';
import { Badge } from '@/components/ui/badge';
import { usePermission } from '@/hooks/use-permission';
import { employmentLabel, formatOfficeHours } from '@/lib/work-schedule';
import { PencilIcon } from 'lucide-react';
import { useState } from 'react';
import type { HireInfo } from '../../_utils/hired-data';

/**
 * Full/part-time and office hours of the VA's latest hire, with an edit
 * button covering every hire (one schedule per client).
 */
export function ScheduleCell({
  candidateName,
  infos,
  onSaved,
}: {
  candidateName: string;
  infos: HireInfo[] | undefined;
  onSaved: () => void;
}) {
  const { hasPermission } = usePermission();
  const [open, setOpen] = useState(false);
  if (!infos || infos.length === 0) {
    return <span className="text-xs text-muted-foreground">—</span>;
  }
  const [first] = infos;
  const type = employmentLabel(first.employmentType);
  const hours = formatOfficeHours(first.officeHours);
  const othersSet = infos
    .slice(1)
    .filter(i => i.employmentType || i.officeHours).length;
  const canEdit = hasPermission('candidates', 'write');

  return (
    <div className="flex items-start gap-1.5 min-w-32 max-w-52">
      <div className="min-w-0 flex-1 space-y-0.5">
        {type || hours ? (
          <>
            {type && (
              <Badge
                variant="outline"
                className={
                  first.employmentType === 'full_time'
                    ? 'h-5 border-sky-300 bg-sky-50 text-[10px] text-sky-800 dark:border-sky-500/30 dark:bg-sky-950/30 dark:text-sky-300'
                    : 'h-5 border-violet-300 bg-violet-50 text-[10px] text-violet-800 dark:border-violet-500/30 dark:bg-violet-950/30 dark:text-violet-300'
                }
              >
                {type}
              </Badge>
            )}
            {hours && (
              <p
                className="text-[11px] leading-tight text-muted-foreground whitespace-normal"
                title={first.officeHours?.note ?? undefined}
              >
                {hours}
              </p>
            )}
          </>
        ) : (
          <span className="text-xs text-muted-foreground">Not set</span>
        )}
        {infos.length > 1 && (
          <p className="text-[10px] text-muted-foreground">
            +{infos.length - 1} more client{infos.length > 2 ? 's' : ''}
            {othersSet === 0 ? ' (not set)' : ''}
          </p>
        )}
      </div>
      {canEdit && (
        <button
          type="button"
          aria-label={`Edit work schedule for ${candidateName}`}
          title="Edit work schedule"
          className="rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
          onClick={e => {
            e.stopPropagation();
            setOpen(true);
          }}
        >
          <PencilIcon className="size-3" />
        </button>
      )}
      {open && (
        <div onClick={e => e.stopPropagation()}>
          <WorkScheduleDialog
            open
            onOpenChange={setOpen}
            candidateName={candidateName}
            hires={infos.map(i => ({
              applicationId: i.applicationId,
              jobTitle: i.jobTitle,
              clientName: i.clientName,
              employmentType: i.employmentType,
              officeHours: i.officeHours,
              jobType: i.jobType,
            }))}
            onSaved={onSaved}
          />
        </div>
      )}
    </div>
  );
}
