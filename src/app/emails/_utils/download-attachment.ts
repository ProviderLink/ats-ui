import { isApiUrl } from '@/lib/api-client';
import { downloadFileWithAuth } from '@/lib/download';
import type { EmailAttachment } from '@/store/types';
import { toast } from 'sonner';

/**
 * Download an email attachment. Files we store are login-only, so they come
 * through our API with the user's token. Anything else (an outside link, such
 * as a mail provider's temporary link) opens in a new tab as before, without
 * the token.
 */
export async function downloadEmailAttachment(
  attachment: EmailAttachment
): Promise<void> {
  if (!isApiUrl(attachment.url)) {
    window.open(attachment.url, '_blank', 'noopener,noreferrer');
    return;
  }
  try {
    await downloadFileWithAuth(attachment.url, attachment.filename);
  } catch {
    toast.error(`Failed to download ${attachment.filename}`);
  }
}
