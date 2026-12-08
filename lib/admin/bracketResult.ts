import { BracketMatchStatus } from '@/types/bracket';
import { describeSave, SaveResultResponse } from '@/lib/tournament/results';
import { showToast } from '@/lib/toast';

/**
 * Saves what an admin entered in the finals score dialog.
 * Only a finished match is recorded as a result and emailed; "Upcoming" and "Live" just change the status.
 */
export async function saveBracketScore(
  store: {
    updateMatchScore: (id: string, a: number, b: number, status: BracketMatchStatus, walkover?: boolean, winnerId?: string) => void;
    saveMatchResult: (...args: any[]) => Promise<SaveResultResponse>;
  },
  matchId: string,
  scoreA: number,
  scoreB: number,
  status: BracketMatchStatus,
  isWalkover?: boolean,
  walkoverWinnerId?: string
): Promise<void> {
  if (status !== 'COMPLETED' && status !== 'WALKOVER' && !isWalkover) {
    store.updateMatchScore(matchId, scoreA, scoreB, status);
    showToast('success', `Match status set to ${status === 'LIVE' ? 'Live' : 'Upcoming'}. No emails sent.`);
    return;
  }
  try {
    const res = await store.saveMatchResult(matchId, {
      scoreA,
      scoreB,
      isWalkover: isWalkover || status === 'WALKOVER',
      walkoverWinnerId,
      onSaved: (summary: string) => showToast('info', `${summary} Sending result emails...`),
    });
    const { type, message } = describeSave(res);
    showToast(type, message);
  } catch (e) {
    showToast('error', e instanceof Error ? e.message : 'Something went wrong while saving the result.');
  }
}
