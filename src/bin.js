// What a person deleted waits here for thirty days: a bind, a whole profile with its binds, a note. Only on this computer.
import { randomUUID } from "node:crypto";

export const BIN_DAYS = 30, BIN_MAX = 200;
const LIFE = BIN_DAYS * 86_400_000;

export const tidyBin = (me, now) => { const left = (me.bin ?? []).filter((x) => now - x.at < LIFE).slice(0, BIN_MAX); if (left.length === (me.bin ?? []).length) return false; me.bin = left; return true; };
function put(me, what, now) { me.bin = [{ id: randomUUID(), at: now, ...what }, ...me.bin ?? []]; tidyBin(me, now); }
/** Called before the bind is taken out: its place in the list is remembered too. */
export function binBind(me, id, now = Date.now()) { const place = me.binds.findIndex((b) => b.id === id); if (place >= 0) put(me, { kind: "bind", title: me.binds[place].title, binds: [me.binds[place]], place }, now); }
export function binSet(me, folder, gone, now = Date.now()) { if (gone.length) put(me, { kind: "set", title: folder, binds: gone }, now); }
export function binNote(me, id, now = Date.now()) { const note = (me.notes ?? []).find((n) => n.id === id); if (note?.text.trim()) put(me, { kind: "note", title: note.text.trim().split("\n")[0].slice(0, 80), note }, now); }

/** What the tablet shows: names and dates, without the texts. */
export const binList = (me) => (me.bin ?? []).map(({ id, at, kind, title, binds }) => ({ id, title, kind, at, until: at + LIFE, count: binds?.length ?? 0, folder: kind === "bind" ? binds[0].folder : "" }));
/** Puts one thing back. `busy(key, folder)`: whether something else has the key now; then the bind comes back without it. */
export function takeBack(me, id, { busy, notesMax = Infinity }) {
  const one = (me.bin ?? []).find((x) => x.id === id);
  if (!one) return null;
  if (one.kind === "note") {
    if ((me.notes ?? []).length >= notesMax) return { full: true };
    (me.notes ??= []).push((me.notes ?? []).some((n) => n.id === one.note.id) ? { ...one.note, id: randomUUID() } : one.note);
  }
  const fresh = one.kind !== "note" && Boolean(one.binds[0].folder) && !me.binds.some((b) => b.folder === one.binds[0].folder), bare = [];
  // Asked before anything is put back, or the binds of a profile would stand in each other's way.
  const back = (one.binds ?? []).map((b) => { const lost = b.hotkey && busy(b.hotkey, b.folder); if (lost) bare.push(b.title); return { ...b, ...lost && { hotkey: "" }, ...me.binds.some((x) => x.id === b.id) && { id: randomUUID() } }; });
  me.binds.splice(one.place ?? me.binds.length, 0, ...back);
  me.bin = me.bin.filter((x) => x !== one);
  return { kind: one.kind, title: one.title, bare, fresh: fresh ? one.binds[0].folder : "", ids: back.map((b) => b.id) };
}
export function emptyBin(me, id) { me.bin = id === undefined ? [] : (me.bin ?? []).filter((x) => x.id !== id); }
