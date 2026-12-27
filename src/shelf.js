// The folder of downloaded profiles. A copy of each stays here when its binds are taken out of the binder, and goes back with one press.
import { orderedHotkey } from "./hotkeys.js";

export const SHELF_MAX = 60;
const copy = (binds) => structuredClone(binds);
const foldersOf = (binds) => [...new Set(binds.map((b) => b.folder || ""))];
const find = (me, id) => (me.shelf ?? []).find((s) => s.id === id);
/** The binds of a profile as they are now: what the person changed in the binder counts, what they deleted there stays as it came. */
const fresh = (me, s) => { const now = new Map(me.binds.map((b) => [b.id, b])); return copy(s.binds.map((b) => now.get(b.id) ?? b)); };

/** Puts a profile into the folder. `id` says where it came from; the same one again takes the place of the old, and with `more` is added to it. */
export function shelve(me, { id, title, from, binds, at, more = false }) {
  if (!binds.length) return;
  const old = find(me, id), have = new Set(binds.map((b) => b.id));
  const one = { id, title: String(title).trim().slice(0, 60) || foldersOf(binds)[0] || "", from, at, binds: [...more && old ? fresh(me, old).filter((b) => !have.has(b.id)) : [], ...copy(binds)] };
  me.shelf = [one, ...(me.shelf ?? []).filter((s) => s !== old)].slice(0, SHELF_MAX);
}
/** Profiles that came from the shop or by a code before there was a folder. */
export function adopt(me, at) {
  if (me.shelf) return;
  me.shelf = [];
  for (const from of new Set(me.binds.map((b) => b.from).filter(Boolean))) { const binds = me.binds.filter((b) => b.from === from); shelve(me, { id: `shop:${from}`, title: binds[0].folder, from: String(from).startsWith("code:") ? "code" : "shop", binds, at }); }
}
/** What the tablet shows: `inside` counts the binds that are in the binder now. */
export function shelfList(me) {
  const here = new Set(me.binds.map((b) => b.id));
  return (me.shelf ?? []).map(({ id, title, from, at, binds }) => ({ id, title, from, at, count: binds.length, inside: binds.filter((b) => here.has(b.id)).length, folders: foldersOf(binds), names: binds.slice(0, 4).map((b) => b.title) }));
}
/** Brings back the binds that are not in the binder. `takenIn` gives the keys another bind of the category holds; such a bind comes without its key. */
export function bringBack(me, id, takenIn) {
  const s = find(me, id);
  if (!s) return null;
  const here = new Set(me.binds.map((b) => b.id)), added = copy(s.binds.filter((b) => !here.has(b.id))), used = new Map(); let lost = 0;
  for (const b of added) {
    if (!used.has(b.folder)) used.set(b.folder, { ...takenIn(b.folder) });
    const taken = used.get(b.folder), key = b.hotkey && orderedHotkey(b.hotkey);
    if (key && taken[key]) { b.hotkey = ""; lost++; } else if (key) taken[key] = b.title;
  }
  me.binds = [...me.binds, ...added];
  return { added: added.length, lost, folders: foldersOf(s.binds) };
}
/** Takes the binds of a profile out of the binder and keeps them here with the person's changes. Returns their ids. */
export function takeOut(me, id) {
  const s = find(me, id);
  if (!s) return [];
  s.binds = fresh(me, s);
  const own = new Set(s.binds.map((b) => b.id)), gone = me.binds.filter((b) => own.has(b.id)).map((b) => b.id);
  me.binds = me.binds.filter((b) => !own.has(b.id));
  return gone;
}
/** Throws a profile out of the folder; binds that are in the binder stay there. */
export function discard(me, id) { me.shelf = (me.shelf ?? []).filter((s) => s.id !== id); }
/** Leaves the categories of one profile at work. A profile whose binds have no category works together with all others. */
export function workWith(me, folders) {
  me.off = folders.includes("") ? [] : ["", ...foldersOf(me.binds).filter((f) => f && !folders.includes(f))];
}
