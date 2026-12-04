import type { Application } from '@/store/types';

/**
 * The pipeline application that "Add to Pool" closes. When a job is in view
 * only that job's application counts, so a candidate who is also on another
 * job is never taken off the wrong one. Null means there is nothing to close
 * and the candidate is only saved to the pool.
 */
export function findPoolMoveApplication(
  candidateApplications: Application[],
  jobId?: string
): Application | null {
  return (
    candidateApplications.find(
      a => a.phase === 'approved' && (!jobId || a.jobId === jobId)
    ) ?? null
  );
}
