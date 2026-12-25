import { ConfirmDialog } from '@/components/confirm-dialog';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { useSettingsStore } from '@/store';
import { SendIcon } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

/** Emails each EOD a VA submits in the CRM to its client. Off until approved. */
export function EodClientEmailCard() {
  const settings = useSettingsStore(s => s.settings);
  const mutating = useSettingsStore(s => s.mutating);
  const update = useSettingsStore(s => s.update);
  const [confirming, setConfirming] = useState(false);
  const enabled = settings?.eodClientEmail?.enabled ?? false;

  async function save(next: boolean) {
    try {
      await update({ eodClientEmail: { enabled: next } });
      toast.success(
        next ? 'EOD emails to clients are on' : 'EOD emails to clients are off'
      );
    } catch (e) {
      toast.error((e as Error).message || 'Failed to save the setting');
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <SendIcon className="size-4 text-pine-teal-700 dark:text-muted-foreground" />
          EOD Email to Clients
        </CardTitle>
        <CardDescription>
          Email each end of day report to the client when a VA submits it in the
          CRM
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between gap-4 rounded-lg border border-gray-300 bg-gray-50 px-4 py-3 dark:border-border dark:bg-transparent">
          <div>
            <p className="text-sm font-medium">Send EODs to clients</p>
            <p className="text-xs text-muted-foreground">
              Keep this off until the email format is approved. Reports can
              contain patient details.
            </p>
          </div>
          <Switch
            checked={enabled}
            // Turning it on reaches real clients, so that is confirmed first.
            onCheckedChange={next =>
              next ? setConfirming(true) : void save(false)
            }
            disabled={!settings || mutating}
            aria-label="Send EODs to clients"
          />
        </div>
      </CardContent>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Send EODs to clients?"
        description="From now on, every EOD a VA submits is emailed to that client's primary contact. Anything the VA typed is included, which can be patient details."
        confirmLabel="Turn on"
        onConfirm={() => {
          setConfirming(false);
          void save(true);
        }}
      />
    </Card>
  );
}
