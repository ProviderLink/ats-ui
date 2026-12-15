import { HireDatesDialog } from '@/components/hire-dates-dialog';
import { Badge } from '@/components/ui/badge';
import { usePermission } from '@/hooks/use-permission';
import { tenureLabel } from '@/lib/tenure';
import { phaseConfig } from '@/lib/candidate-styles';
import { formatDate } from '@/lib/utils';
import type { Application, Job } from '@/store/types';
import { PencilIcon } from 'lucide-react';
import { useState } from 'react';
import { SectionLabel } from './section-label';

interface HiredApplicationsSectionProps {
  applications: Application[];
  jobs: Job[];
  users: { _id: string; firstName: string; lastName: string }[];
  getClientName: (clientId: string) => string;
}

export function HiredApplicationsSection({
  applications,
  jobs,
  users,
  getClientName,
}: HiredApplicationsSectionProps) {
  const { hasPermission } = usePermission();
  const canEdit = hasPermission('candidates', 'write');
  const [editing, setEditing] = useState<Application | null>(null);
  const hiredApps = applications.filter(a => a.phase === 'hired');
  if (hiredApps.length === 0) return null;
  const editingJob = editing ? jobs.find(j => j._id === editing.jobId) : null;

  return (
    <div className="flex flex-col gap-3">
      <SectionLabel>Hired Applications</SectionLabel>
      <div className="flex flex-col gap-2">
        {hiredApps.map(app => {
          const hJob = jobs.find(j => j._id === app.jobId);
          const hirer = app.hiredBy
            ? users.find(u => u._id === app.hiredBy)
            : null;
          return (
            <div
              key={app._id}
              className="rounded-lg border bg-card p-3 flex flex-col gap-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-medium">
                    {hJob?.title ?? app.jobId}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {hJob
                      ? getClientName(hJob.clientId)
                      : app.clientId}
                  </p>
                </div>
                <Badge className={`h-5 text-[10px] font-medium ${phaseConfig.hired.cls}`}>
                  Hired
                </Badge>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {app.hiredAt && (
                  <div className="flex flex-col gap-0.5">
                    <span className="text-muted-foreground">
                      Hired Date
                    </span>
                    <span className="flex items-center gap-1.5 font-medium">
                      {formatDate(app.hiredAt)}
                      {tenureLabel(app.hiredAt) && (
                        <span className="font-normal text-muted-foreground">
                          · {tenureLabel(app.hiredAt)}
                        </span>
                      )}
                      {canEdit && (
                        <button
                          type="button"
                          aria-label="Edit hire date"
                          title="Edit hire date"
                          className="rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                          onClick={() => setEditing(app)}
                        >
                          <PencilIcon className="size-3" />
                        </button>
                      )}
                    </span>
                  </div>
                )}
                {hirer && (
                  <div className="flex flex-col gap-0.5">
                    <span className="text-muted-foreground">
                      Hired by
                    </span>
                    <span className="font-medium">
                      {hirer.firstName} {hirer.lastName}
                    </span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {editing && (
        <HireDatesDialog
          open
          onOpenChange={o => !o && setEditing(null)}
          candidateName="this VA"
          hires={[
            {
              applicationId: editing._id,
              jobTitle: editingJob?.title ?? 'This job',
              clientName: editingJob ? getClientName(editingJob.clientId) : '',
              hiredAt: editing.hiredAt,
            },
          ]}
        />
      )}
    </div>
  );
}
