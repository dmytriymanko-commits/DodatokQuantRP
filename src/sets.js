// A category of binds is a set: it can be off as a whole, so sets for different work may use the same keys. Binds without a category are always on.
export const isOn = (me, folder) => !folder || !(me.off ?? []).includes(folder);
export const working = (me) => me.binds.filter((b) => isOn(me, b.folder));
const keysIn = (me, folder) => new Set(me.binds.filter((b) => b.folder === folder && b.hotkey).map((b) => b.hotkey));

/** The binds whose keys a bind of this folder may not take: its own set and, while the set is on, all others that are on. */
export const neighbours = (me, folder) => me.binds.filter((b) => b.folder === folder || (isOn(me, folder) && isOn(me, b.folder)));

/** Turns a set on or off. Sets that are on and want the same keys go off, so one press changes the work. `kept`: keys that stay with binds without a category. */
export function turnSet(me, folder, on) {
  const known = new Set(me.binds.map((b) => b.folder)), off = new Set((me.off ?? []).filter((f) => known.has(f)));
  if (!folder || !known.has(folder)) return { gone: [], kept: [] };
  const mine = keysIn(me, folder), gone = [];
  if (on) {
    off.delete(folder);
    for (const f of known) if (f && f !== folder && !off.has(f) && [...keysIn(me, f)].some((k) => mine.has(k))) { off.add(f); gone.push(f); }
  } else off.add(folder);
  me.off = [...off];
  return { gone, kept: on ? [...keysIn(me, "")].filter((k) => mine.has(k)) : [] };
}
const setsOf = (me) => [...new Set(me.binds.map((b) => b.folder))].filter(Boolean);
/** Leaves one set at work and turns all others off. False when there is no such set. */
export function onlySet(me, folder) {
  const all = setsOf(me);
  if (!all.includes(folder)) return false;
  me.off = all.filter((f) => f !== folder);
  return true;
}
/** The set after the one at work, in the order of the tabs; the first one when several are at work or none. Nothing when there is nothing to choose from. */
export function nextSet(me) {
  const all = setsOf(me), on = all.filter((f) => isOn(me, f));
  return all.length < 2 ? "" : on.length === 1 ? all[(all.indexOf(on[0]) + 1) % all.length] : all[0];
}
/** New sets that want keys already at work wait switched off. Their names. */
export function settle(me, folders) {
  const waiting = [];
  for (const folder of new Set(folders)) {
    if (!folder || !isOn(me, folder)) continue;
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
