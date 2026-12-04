import { useApplicationStore } from '@/store/slices/applications.store';
import type { Application } from '@/store/types';
import { useMemo } from 'react';
import { isMovedToTalentPool } from '../_utils/job-candidates';

/**
 * Job pages load their own copy of the applications, so a move to the Talent
 * Pool made from the candidate sheet would only show after a reload. This
 * takes those moves, and nothing else, from the shared store. An older store
 * copy is ignored: the candidate may have been put back on the job since.
 */
export function useWithPoolMoves(applications: Application[]): Application[] {
  const storeItems = useApplicationStore(s => s.items);
  return useMemo(() => {
    const moved = new Map(
      storeItems.filter(isMovedToTalentPool).map(a => [a._id, a])
    );
    if (moved.size === 0) return applications;
    return applications.map(a => {
      const m = moved.get(a._id);
      return m && m.updatedAt >= a.updatedAt ? m : a;
    });
  }, [applications, storeItems]);
}
