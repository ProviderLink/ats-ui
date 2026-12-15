import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { employmentLabel } from '@/lib/work-schedule';
import type { EmploymentType } from '@/store/types';

const TONE: Record<EmploymentType, string> = {
  full_time:
    'border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-500/30 dark:bg-sky-950/30 dark:text-sky-300',
  part_time:
    'border-violet-300 bg-violet-50 text-violet-800 dark:border-violet-500/30 dark:bg-violet-950/30 dark:text-violet-300',
};

/** Full-time / Part-time pill. Renders nothing when the type is not set. */
export function EmploymentBadge({
  type,
  className,
}: {
  type: EmploymentType | null | undefined;
  className?: string;
}) {
  if (!type) return null;
  return (
    <Badge variant="outline" className={cn(TONE[type], className)}>
      {employmentLabel(type)}
    </Badge>
  );
}
