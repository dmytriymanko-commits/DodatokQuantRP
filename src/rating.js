// After ten uses Dodatok asks once what the person thinks of it. A use is a start of the program or an opening of the tablet,
// at most one an hour, so that hiding and showing it in the game does not count. "Later" asks again after ten more, three times in all.
export const USES = 10, ASKS = 3, HOUR = 3_600_000;
const usesOf = (me) => me.uses ??= { n: 0, at: 0, due: USES, asks: 0 };
/** Returns whether it counted. */
export function noteUse(me, now) {
  const u = usesOf(me);
  // A clock that was set back does not stop the count.
  if (u.at && now >= u.at && now - u.at < HOUR) return false;
  u.n++; u.at = now; return true;
}
export const isDue = (me) => Boolean(me.uses) && !me.uses.done && me.uses.asks < ASKS && me.uses.n >= me.uses.due;
export function putOff(me) { const u = usesOf(me); u.asks++; u.due = u.n + USES; }
export function rated(me) { usesOf(me).done = true; }
