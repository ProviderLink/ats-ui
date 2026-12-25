import { useUserStore } from '@/store';
import type { Client } from '@/store/types';
import { useState } from 'react';
import { toast } from 'sonner';

/**
 * CRM access for a client. Any active client can be given access, whether or
 * not a VA has been hired for them yet.
 */
export function useClientCrmAccess(client: Client) {
  const provisionClient = useUserStore(s => s.provisionClient);
  const revokeCrmAccess = useUserStore(s => s.revokeCrmAccess);
  const allUsers = useUserStore(s => s.items);
  const [busy, setBusy] = useState(false);

  const crmUser = allUsers.find(
    u => u.clientRef === client._id && u.appAccess?.includes('crm')
  );

  // The list always holds the signed-in user, so empty means not loaded yet:
  // offering access then could re-invite a client who already has it.
  const usersLoaded = allUsers.length > 0;

  async function run(action: () => Promise<void>, failure: string) {
    setBusy(true);
    try {
      await action();
    } catch (e) {
      toast.error((e as Error).message || failure);
    } finally {
      setBusy(false);
    }
  }

  return {
    crmUser,
    hasCrmAccess: !!crmUser,
    canProvision: client.status === 'active' && usersLoaded,
    busy,
    provision: () =>
      run(async () => {
        await provisionClient(client._id);
        toast.success('CRM access provisioned. Invite email will be sent.');
      }, 'Failed to provision CRM access'),
    revoke: () => {
      if (!crmUser) return Promise.resolve();
      return run(async () => {
        await revokeCrmAccess(crmUser._id);
        toast.success('CRM access revoked');
      }, 'Failed to revoke CRM access');
    },
  };
}
