import { EmploymentBadge } from '@/components/employment-badge';
import { IconActionButton } from '@/components/icon-action-button';
import { WorkScheduleDialog } from '@/components/work-schedule-dialog';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { usePermission } from '@/hooks/use-permission';
import { employmentLabel, formatOfficeHours } from '@/lib/work-schedule';
import { ClockIcon, PlusIcon } from 'lucide-react';
import { useState } from 'react';
import type { HireInfo } from '../../_utils/hired-data';

const isSet = (i: HireInfo) => !!i.employmentType || !!i.officeHours;

/**
 * Full/part-time and office hours of the VA's latest hire. With several
 * clients, "+N clients" opens a tooltip listing each one's schedule.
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
  const canEdit = hasPermission('candidates', 'write');
  const [first] = infos;
  const hours = formatOfficeHours(first.officeHours);
  const anySet = infos.some(isSet);
  const others = infos.length - 1;

  const dialog = open && (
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
  );

  if (!anySet) {
    return (
      <>
        {canEdit ? (
          <Button
            type="button"
            variant="ghost"
            size="xs"
            className="-ml-2 text-muted-foreground"
            onClick={e => {
              e.stopPropagation();
              setOpen(true);
            }}
          >
            <PlusIcon />
            Set schedule
          </Button>
        ) : (
          <span className="text-xs text-muted-foreground">Not set</span>
        )}
        {dialog}
      </>
    );
  }

  return (
    <div className="group/schedule flex max-w-56 min-w-36 items-start gap-1">
      <div className="min-w-0 flex-1 space-y-1">
        {first.employmentType ? (
          <EmploymentBadge type={first.employmentType} />
        ) : (
          <span className="text-[11px] text-muted-foreground">
            Type not set
          </span>
        )}
        {hours ? (
          <p className="flex items-start gap-1 text-[11px] leading-snug text-muted-foreground">
            <ClockIcon className="mt-px size-3 shrink-0" />
            <span className="whitespace-normal">{hours}</span>
          </p>
        ) : (
          <p className="text-[11px] text-muted-foreground">Hours not set</p>
        )}
        {others > 0 && (
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                className="text-[11px] font-medium text-muted-foreground underline decoration-dotted underline-offset-2 hover:text-foreground"
                onClick={e => e.stopPropagation()}
              >
                +{others} more client{others > 1 ? 's' : ''}
              </button>
            </TooltipTrigger>
            <TooltipContent className="max-w-72">
              <ul className="space-y-1.5">
                {infos.map(i => (
                  <li key={i.applicationId}>
                    <p className="font-medium">{i.clientName || i.jobTitle}</p>
                    <p className="opacity-80">
                      {isSet(i)
                        ? [
                            employmentLabel(i.employmentType),
                            formatOfficeHours(i.officeHours),
                          ]
                            .filter(Boolean)
                            .join(' · ')
                        : 'Not set'}
                    </p>
                  </li>
                ))}
              </ul>
            </TooltipContent>
          </Tooltip>
        )}
      </div>
      {canEdit && (
        <IconActionButton
          label="Edit work schedule"
          onClick={() => setOpen(true)}
          className="-mt-0.5"
        />
      )}
      {dialog}
    </div>
  );
}
