import type { RejectPayload } from '@/components/reject-dialog';
import { getJson } from '@/lib/api-client';
import type { Application } from '@/store';
import { useApplicationStore } from '@/store';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import {
  candidateFullName,
  type AppWithCandidate,
} from '../_utils/pipeline-board';

/**
 * The board keeps its own copy of the applications (it is not fed by the
 * store's list), so after rejecting, the saved application is swapped in
 * locally: the card moves to Rejected, or leaves the board when the
 * candidate was marked permanently ineligible.
 */
export function useBoardReject(
  applications: Application[],
  onRejected: (app: Application) => void
) {
  const rejectApp = useApplicationStore(s => s.reject);
  const [target, setTarget] = useState<AppWithCandidate | null>(null);
  const [rejecting, setRejecting] = useState(false);

  // When non-zero the dialog hides the destination options, because banning or
  // pooling would silently destroy the other job's pipeline.
  const otherLiveApplicationCount = useMemo(() => {
    if (!target) return 0;
    return applications.filter(
      a =>
        a.candidateId === target.candidate._id &&
        a._id !== target.application._id &&
        (a.phase === 'pending' || a.phase === 'approved')
    ).length;
  }, [applications, target]);

  async function reject(payload: RejectPayload) {
    if (!target || rejecting) return;
    const { application } = target;
    setRejecting(true);
    try {
      await rejectApp(application._id, payload);
      onRejected(await savedCopy(application, payload));
      toast.success(
        `${candidateFullName(target.candidate)} rejected` +
          (payload.destination === 'permanently_ineligible'
            ? ' and marked permanently ineligible'
            : payload.destination === 'candidate_pool'
              ? ' and moved to Talent Pool'
              : '')
      );
      setTarget(null);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setRejecting(false);
    }
  }

  return {
    target,
    setTarget,
    rejecting,
    otherLiveApplicationCount,
    reject,
  };
}

/** The rejected application as the server saved it, or a close local guess. */
async function savedCopy(
  application: Application,
  payload: RejectPayload
): Promise<Application> {
  const { items, detail } = useApplicationStore.getState();
  const fromStore =
    items.find(a => a._id === application._id) ?? detail[application._id];
  if (fromStore?.phase === 'rejected') return fromStore;
  try {
    const fresh = await getJson<Application>(
      `/ats/applications/${application._id}`
    );
    if (fresh.phase === 'rejected') return fresh;
  } catch {
    // Fall through: the reject itself succeeded.
  }
  return {
    ...application,
    phase: 'rejected',
    dispositionReasonId: payload.rejectionReasonId,
    dispositionDestination: payload.destination ?? null,
  };
}
