import { showToast } from '@/lib/toast';

interface PublishResponse {
  success: boolean;
  error?: string;
  emailsSent?: number;
  emailsRepeated?: number;
  emailProblems?: string[];
}

/** Publishes a match and always shows a pop-up saying what happened, including the emails. */
export async function publishWithNotice(
  publishMatch: (matchId: string) => Promise<PublishResponse>,
  matchId: string,
  isGroupMatch = false
): Promise<void> {
  try {
    const res = await publishMatch(matchId);
    if (!res.success) {
      showToast('error', res.error || 'Failed to publish match.');
      return;
    }
    const sent = res.emailsSent || 0;
    const problems = res.emailProblems || [];
    if (problems.length > 0) {
      showToast('error', `Match published, but not every captain was emailed. Sent: ${sent}. ${problems.join(' ')}`);
    } else if (isGroupMatch) {
      showToast('success', 'Match published. Group matches are published without emails.');
    } else if (sent > 0) {
      showToast('success', `Match published. Match emails sent to ${sent} captain${sent === 1 ? '' : 's'}.`);
    } else if (res.emailsRepeated) {
      showToast('success', 'Match published. No new emails: the captains already have this date and time.');
    } else {
      showToast('success', 'Match published. No emails sent.');
    }
  } catch (e) {
    showToast('error', e instanceof Error ? e.message : 'Something went wrong while publishing.');
  }
}
