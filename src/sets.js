// A category of binds is a set: it can be off as a whole, so sets for different work may use the same keys. The empty name in `off` silences binds without a category.
export const isOn = (me, folder) => !(me.off ?? []).includes(folder || "");
export const working = (me) => me.binds.filter((b) => isOn(me, b.folder));
const keysIn = (me, folder) => new Set(me.binds.filter((b) => b.folder === folder && b.hotkey).map((b) => b.hotkey));

/** The binds whose keys a bind of this folder may not take: its own set and, while the set is on, all others that are on. */
export const neighbours = (me, folder) => me.binds.filter((b) => b.folder === folder || (isOn(me, folder) && isOn(me, b.folder)));

/** Turns a set on or off. Sets that are on and want the same keys go off, so one press changes the work. `kept`: keys that stay with binds without a category. */
export function turnSet(me, folder, on) {
  const known = new Set(me.binds.map((b) => b.folder)), off = new Set((me.off ?? []).filter((f) => !f || known.has(f)));
  if (!folder || !known.has(folder)) return { gone: [], kept: [] };
  const mine = keysIn(me, folder), gone = [];
  if (on) {
    off.delete(folder);
    for (const f of known) if (f && f !== folder && !off.has(f) && [...keysIn(me, f)].some((k) => mine.has(k))) { off.add(f); gone.push(f); }
  } else off.add(folder);
  me.off = [...off];
  return { gone, kept: on && isOn(me, "") ? [...keysIn(me, "")].filter((k) => mine.has(k)) : [] };
}
const setsOf = (me) => [...new Set(me.binds.map((b) => b.folder))].filter(Boolean);
/** Leaves one set at work and silences everything else, binds without a category too. "" brings everything back. False when there is no such set. */
export function onlySet(me, folder) {
  const all = setsOf(me);
  if (folder && !all.includes(folder)) return false;
  me.off = folder ? ["", ...all.filter((f) => f !== folder)] : [];
  return true;
}
/** What one press of the key turns on: all binds, then each set in the order of the tabs, and all again. Null when there are no sets. */
export function nextSet(me) {
  const all = setsOf(me), on = all.filter((f) => isOn(me, f));
  return !all.length ? null : !isOn(me, "") && on.length === 1 ? all[all.indexOf(on[0]) + 1] ?? "" : all[0];
}
/** Keys that several binds at work want at once; the first of them gets the key. */
export const clashes = (me) => { const seen = new Set(), twice = new Set(); for (const { hotkey: k } of working(me)) if (k) (seen.has(k) ? twice : seen).add(k); return [...twice]; };
/** When the last bind of the only set at work is gone, everything works again: the person must not be left with silent keys. */
export function wake(me) { if (!isOn(me, "") && !setsOf(me).some((f) => isOn(me, f))) me.off = []; }
/** Takes a set away with all its binds. The binds that went; none when there is no such set. */
export function dropSet(me, folder) {
  const gone = folder ? me.binds.filter((b) => b.folder === folder) : [];
  if (!gone.length) return gone;
  me.binds = me.binds.filter((b) => b.folder !== folder);
  if (me.off) me.off = me.off.filter((f) => f !== folder);
  wake(me);
  return gone;
}
/** New sets that want keys already at work wait switched off. Their names. While one set works alone, every new one waits. */
export function settle(me, folders) {
  const waiting = [];
  for (const folder of new Set(folders)) {
    if (!folder || !isOn(me, folder)) continue;
    if (!isOn(me, "")) { me.off = [...me.off, folder]; continue; }
    const mine = keysIn(me, folder);
    if (me.binds.some((b) => b.folder !== folder && b.hotkey && mine.has(b.hotkey) && isOn(me, b.folder))) { me.off = [...me.off ?? [], folder]; waiting.push(folder); }
  }
  return waiting;
}

/** The same list with one bind put at the place of another of its category, under the same heading. */
export function placed(binds, id, target) {
  const from = binds.findIndex((b) => b.id === id), to = binds.findIndex((b) => b.id === target);
  if (from < 0 || to < 0 || from === to || binds[from].folder !== binds[to].folder) return binds;
  const { group, ...bind } = binds[from], rest = binds.filter((b) => b.id !== id), at = rest.findIndex((b) => b.id === target) + (from < to ? 1 : 0);
  rest.splice(at, 0, { ...bind, ...binds[to].group && { group: binds[to].group } });
  return rest;
}

/** A short code of a set as it was given, however it was typed; empty when it cannot be one. */
export function readCode(typed) {
  const code = String(typed ?? "").toUpperCase().replace(/[\s\p{Pd}]/gu, "").replace(/O/g, "0").replace(/[IL]/g, "1");
  return /^[0-9A-HJKMNP-TV-Z]{8}$/.test(code) ? code : "";
}
