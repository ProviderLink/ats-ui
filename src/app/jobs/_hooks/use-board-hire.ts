import { useApplicationStore } from '@/store';
import type { Application } from '@/store';
import { useState } from 'react';
import { toast } from 'sonner';
import {
  candidateFullName,
  type AppWithCandidate,
} from '../_utils/pipeline-board';

/**
 * Hire from a pipeline board card. Same server action as the Hire item in the
 * Candidates page menu; the board keeps its own copy of the applications, so
 * the hired one is swapped in locally and its card leaves the board.
 */
export function useBoardHire(onHired: (app: Application) => void) {
  const hireApp = useApplicationStore(s => s.hire);
  const [target, setTarget] = useState<AppWithCandidate | null>(null);
  const [hiring, setHiring] = useState(false);

  async function hire() {
    if (!target || hiring) return;
    const { application, candidate } = target;
    setHiring(true);
    try {
      await hireApp(application._id);
      const updated = useApplicationStore
        .getState()
        .items.find(a => a._id === application._id);
      onHired(
        updated?.phase === 'hired'
          ? updated
          : { ...application, phase: 'hired' }
      );
      toast.success(`${candidateFullName(candidate)} hired`);
      setTarget(null);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setHiring(false);
    }
  }

  return { target, setTarget, hiring, hire };
}
