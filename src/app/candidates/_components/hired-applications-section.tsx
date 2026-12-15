import { EmploymentBadge } from '@/components/employment-badge';
import { HireDatesDialog } from '@/components/hire-dates-dialog';
import { IconActionButton } from '@/components/icon-action-button';
import { WorkScheduleDialog } from '@/components/work-schedule-dialog';
import { Badge } from '@/components/ui/badge';
import { usePermission } from '@/hooks/use-permission';
import { phaseConfig } from '@/lib/candidate-styles';
import { tenureLabel } from '@/lib/tenure';
import { formatDate } from '@/lib/utils';
import { formatOfficeHours } from '@/lib/work-schedule';
import type { Application, Job } from '@/store/types';
import type { ReactNode } from 'react';
import { useState } from 'react';
import { SectionLabel } from './section-label';

interface HiredApplicationsSectionProps {
  candidateName: string;
  applications: Application[];
  jobs: Job[];
  users: { _id: string; firstName: string; lastName: string }[];
  getClientName: (clientId: string) => string;
}

export function HiredApplicationsSection({
  candidateName,
  applications,
  jobs,
  users,
  getClientName,
}: HiredApplicationsSectionProps) {
  const { hasPermission } = usePermission();
  const canEdit = hasPermission('candidates', 'write');
  const [editing, setEditing] = useState<Application | null>(null);
  const [scheduling, setScheduling] = useState<Application | null>(null);
  const hiredApps = applications.filter(a => a.phase === 'hired');
  if (hiredApps.length === 0) return null;

  const jobOf = (app: Application) => jobs.find(j => j._id === app.jobId);
  const clientOf = (app: Application) => {
    const job = jobOf(app);
    return job ? getClientName(job.clientId) : '';
  };
  const editingJob = editing ? jobOf(editing) : null;
  const schedulingJob = scheduling ? jobOf(scheduling) : null;

  return (
    <div className="flex flex-col gap-3">
      <SectionLabel>
        Hired Applications
        {hiredApps.length > 1 && (
          <span className="ml-1.5 font-normal normal-case tracking-normal">
            ({hiredApps.length} clients)
          </span>
        )}
      </SectionLabel>
      <div className="flex flex-col gap-2">
        {hiredApps.map(app => {
          const job = jobOf(app);
          const client = clientOf(app);
          const hirer = app.hiredBy
            ? users.find(u => u._id === app.hiredBy)
            : null;
          const tenure = tenureLabel(app.hiredAt);
          const hours = formatOfficeHours(app.officeHours);
          return (
            <div key={app._id} className="rounded-lg border bg-card">
              <div className="flex items-start justify-between gap-2 border-b px-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">
                    {client || job?.title || 'Unknown client'}
                  </p>
                  {client && job && (
                    <p className="truncate text-xs text-muted-foreground">
                      {job.title}
                    </p>
                  )}
                </div>
                <Badge className={phaseConfig.hired.cls}>Hired</Badge>
              </div>

              <dl className="grid grid-cols-[6.5rem_1fr] gap-x-3 gap-y-2.5 px-3 py-3 text-xs">
                <Row
                  term="Hire date"
                  action={
                    canEdit && (
                      <IconActionButton
                        label="Edit hire date"
                        onClick={() => setEditing(app)}
                      />
                    )
                  }
                >
                  {app.hiredAt ? (
                    <>
                      <span className="font-medium">
                        {formatDate(app.hiredAt)}
                      </span>
                      {tenure && (
                        <span className="text-muted-foreground">
                          {' '}
                          · {tenure === 'today' ? 'today' : `${tenure} tenure`}
                        </span>
                      )}
                    </>
                  ) : (
                    <NotSet />
                  )}
                </Row>

                <Row
                  term="Employment"
                  action={
                    canEdit && (
                      <IconActionButton
                        label="Edit employment type"
                        onClick={() => setScheduling(app)}
                      />
                    )
                  }
                >
                  {app.employmentType ? (
                    <EmploymentBadge type={app.employmentType} />
                  ) : (
                    <NotSet />
                  )}
                </Row>

                <Row
                  term="Office hours"
                  action={
                    canEdit && (
                      <IconActionButton
                        label="Edit office hours"
                        onClick={() => setScheduling(app)}
                      />
                    )
                  }
                >
                  {hours ? (
                    <div className="space-y-0.5">
                      <p className="font-medium">{hours}</p>
                      {app.officeHours?.note && (
                        <p className="text-muted-foreground">
                          {app.officeHours.note}
                        </p>
                      )}
                    </div>
                  ) : (
                    <NotSet />
                  )}
                </Row>

                {hirer && (
                  <Row term="Hired by">
                    <span className="font-medium">
                      {hirer.firstName} {hirer.lastName}
                    </span>
                  </Row>
                )}
              </dl>
            </div>
          );
        })}
      </div>

      {scheduling && (
        <WorkScheduleDialog
          open
          onOpenChange={o => !o && setScheduling(null)}
          candidateName={candidateName}
          hires={[
            {
              applicationId: scheduling._id,
              jobTitle: schedulingJob?.title ?? 'This job',
              clientName: clientOf(scheduling),
              employmentType: scheduling.employmentType,
              officeHours: scheduling.officeHours,
              jobType: schedulingJob?.jobType ?? null,
            },
          ]}
        />
      )}
      {editing && (
        <HireDatesDialog
          open
          onOpenChange={o => !o && setEditing(null)}
          candidateName={candidateName}
          hires={[
            {
              applicationId: editing._id,
              jobTitle: editingJob?.title ?? 'This job',
              clientName: clientOf(editing),
              hiredAt: editing.hiredAt,
            },
          ]}
        />
      )}
    </div>
  );
}

function Row({
  term,
  action,
  children,
}: {
  term: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      <dt className="pt-0.5 text-muted-foreground">{term}</dt>
      <dd className="flex min-h-6 items-start justify-between gap-2">
        <div className="min-w-0 pt-0.5">{children}</div>
        {action}
      </dd>
    </>
  );
}

function NotSet() {
  return <span className="text-muted-foreground italic">Not set</span>;
}
