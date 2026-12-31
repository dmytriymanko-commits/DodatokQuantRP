/** How long a read announcement stays on the home page. */
export const NOTICE_STAYS = 3 * 86_400_000;

/**
 * Where the newest announcement stands: `notice` is on top until the person has read it, `told` is on the home page
 * for three days after that. One that is older than the last read never comes back when a newer one is deleted.
 */
export function noticeOf(notice, me, now = Date.now()) {
  const read = me.noticeRead ?? 0;
  if (!notice || notice.id < read) return { notice: null, told: null };
  if (notice.id > read) return { notice, told: null };
  return { notice: null, told: now - (me.noticeAt ?? notice.at) < NOTICE_STAYS ? notice : null };
}
