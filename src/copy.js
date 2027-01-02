// The copy of a person's own things that the site keeps for them, if they turn it on: binds, profile, notes, timers, triggers, favourites, settings and which laws were read.
// Pictures stay on the computer. What comes back is checked like anything from outside.
import { wake } from "./sets.js";
import { createHash, randomUUID } from "node:crypto";
import { PLAIN, SIZES, interfaceValue } from "../ui/looks.js";
import { cleanBind } from "./binds.js";
import { DEFAULTS, LIMITS, stale } from "./config.js";
import { isChatKey, knownHotkey, opensChat, orderedHotkey } from "./hotkeys.js";
import { readOf } from "./merge.js";
import { FLAGS } from "./protocol.js";
import { minutes } from "./schedule.js";
import { shiftCopy, shiftFrom, unusedShift } from "./shift.js";
import { TIMERS_MAX, cleanTimer } from "./timers.js";
import { TRIGGERS_MAX, cleanTrigger, tidyMute } from "./triggers.js";

export const NOTES_MAX = 200, NOTE_MAX = 20_000, STARS_MAX = 200, STAR_MAX = 8000;
/** Those that belong to this computer stay here: the language, the programs of the game, the picture on the wallpaper, and whether it is on. */
const HERE = new Set(["lang", "games", "on", "paper"]), KEYS = ["showKey", "powerKey", "lawsKey", "explainKey", "wheelKey", "setKey", "shotKey", "recordKey", "finesKey", "shiftKey"];
const MINE = Object.keys(DEFAULTS).filter((k) => !HERE.has(k));

/** Shares nothing with what it was made of: it is compared later with what has changed since. */
export function copyOf(me, settings) {
  return structuredClone({
    v: 1, binds: me.binds.filter((b) => b.image === undefined), profile: me.profile, off: me.off ?? [], notes: me.notes ?? [], stars: me.stars ?? [],
    read: readOf(me.read), triggers: me.triggers ?? [], mute: me.mute ?? [], timers: (me.timers ?? []).map(({ end, ...t }) => t), ...!unusedShift(me.shift) && { shift: shiftCopy(me.shift) }, settings: { ...Object.fromEntries(MINE.map((k) => [k, settings[k]])), own: settings.own ?? {}, saved: settings.saved ?? [] },
  });
}
export const printOf = (copy) => createHash("sha256").update(JSON.stringify(copy)).digest("base64url");

const list = (v, max) => Array.isArray(v) ? v.slice(0, max).filter((x) => x && typeof x === "object") : [];
const key = (v) => typeof v === "string" && v ? orderedHotkey(knownHotkey(v)) || "" : "";
const idOf = (v) => typeof v === "string" && /^[\w-]{1,40}$/.test(v) ? v : randomUUID();
const plain = (o) => Object.fromEntries(Object.keys(PLAIN).map((k) => [k, interfaceValue(k, o?.[k]) ?? ""]));
const number = (k, v) => Number.isFinite(v) ? Math.min(LIMITS[k][1], Math.max(LIMITS[k][0], v)) : DEFAULTS[k];

function settingsOf(raw) {
  const out = {};
  for (const k of MINE) {
    const v = raw?.[k];
    // An old copy does not bring the old pauses back.
    if (v === undefined || stale(raw, k)) continue;
    if (k in LIMITS) out[k] = number(k, v);
    else if (k === "look" || k in PLAIN) { const kept = v === "" ? "" : interfaceValue(k, v); if (kept !== undefined) out[k] = kept; }
    else if (KEYS.includes(k)) { const one = key(v); if (one || k !== "showKey") out[k] = one; }
    else if (k === "chatKey") { if (isChatKey(v)) out[k] = v; }
    else if (k === "timerPlace") { if (TIMER_PLACES.includes(v)) out[k] = v; }
    else if (k === "order" || k === "tiles") out[k] = Array.isArray(v) ? v.filter((x) => typeof x === "string" && /^[a-z]{1,20}$/.test(x)).slice(0, 20) : [];
    else if (typeof v === typeof DEFAULTS[k]) out[k] = v;
  }
  out.own = Object.fromEntries(Object.entries(raw?.own ?? {}).filter(([id]) => interfaceValue("look", id)).map(([id, o]) => [id, plain(o)]));
  out.saved = list(raw?.saved, 12).filter((s) => typeof s.name === "string" && s.name && interfaceValue("look", s.look)).map((s) => ({ name: s.name.slice(0, 30), look: s.look, ...plain(s), ...Object.fromEntries(SIZES.map((k) => [k, number(k, s[k])])) }));
  return out;
}
export const TIMER_PLACES = ["top-left", "top", "top-right", "bottom-left", "bottom-right"];

/** A number of the shop, or the code a set was opened by. */
const cameFrom = (v) => Number.isInteger(v) || (typeof v === "string" && /^code:[0-9A-Z]{8}$/.test(v));

/** Puts a copy in place of what is here. Binds with pictures were never in it, so they stay. False when it is not a copy. */
export function takeCopy(me, settings, data) {
  if (data?.v !== 1 || !Array.isArray(data.binds)) return false;
  Object.assign(settings, settingsOf(data.settings));
  const taken = Object.fromEntries(KEYS.map((k) => settings[k]).filter(Boolean).map((k) => [k, true])), ids = new Set(), sets = new Map();
  const own = (v) => { let id = idOf(v); if (ids.has(id)) id = randomUUID(); ids.add(id); return id; };
  // Two sets may hold the same key; within one set, and for timers, a key works once.
  const free = (v, folder) => {
    const k = key(v), used = folder === undefined ? taken : sets.get(folder) ?? {};
    if (!k || taken[k] || used[k] || (folder === undefined && [...sets.values()].some((s) => s[k])) || opensChat(k, settings.chatKey)) return "";
    used[k] = true; if (folder !== undefined) sets.set(folder, used); return k;
  };
  const pictures = me.binds.filter((b) => b.image !== undefined).map((b) => { ids.add(b.id); return { ...b, hotkey: free(b.hotkey, b.folder) }; });
  me.binds = [...list(data.binds, 2000).flatMap((b) => {
    if (b.image !== undefined) return [];
    const { bind } = cleanBind({ ...b, hotkey: "" });
    if (!bind) return [];
    const flags = Array.isArray(b.flags) ? FLAGS.filter((f) => b.flags.includes(f)) : [];
    return [{ ...bind, id: own(b.id), hotkey: free(b.hotkey, bind.folder), ...cameFrom(b.from) && { from: b.from }, ...flags.length && { flags }, ...flags.includes("schedulable") && { every: minutes(b.every) } }];
  }), ...pictures];
  const folders = new Set(me.binds.map((b) => b.folder));
  if (Array.isArray(data.off)) me.off = data.off.filter((f) => f === "" || folders.has(f));
  wake(me);
  me.profile = Object.fromEntries(["name", "badge"].map((k) => [k, String(data.profile?.[k] ?? "").slice(0, 60)]));
  me.notes = list(data.notes, NOTES_MAX).map((n) => ({ id: own(n.id), text: String(n.text ?? "").slice(0, NOTE_MAX), at: Number(n.at) || 0 }));
  me.stars = list(data.stars, STARS_MAX).filter((s) => ["laws", "rules"].includes(s.book)).map((s) => ({ book: s.book, id: String(s.id).slice(0, 40), text: String(s.text ?? "").slice(0, STAR_MAX) }));
  if (data.read) me.read = readOf(data.read);
  // A copy made before there were triggers takes none away.
  if (Array.isArray(data.triggers)) { me.triggers = []; for (const t of list(data.triggers, TRIGGERS_MAX)) { const { trigger } = cleanTrigger(t, me.triggers); if (trigger) me.triggers.push({ ...trigger, id: own(t.id), ...t.hotkey && { hotkey: free(t.hotkey) } }); } }
  if (Array.isArray(data.mute)) me.mute = data.mute.filter((g) => typeof g === "string").slice(0, TRIGGERS_MAX);
  tidyMute(me);
  // A countdown is not in the copy; one that runs here goes on.
  const running = new Map((me.timers ?? []).filter((t) => t.end).map((t) => [t.id, t.end]));
  me.timers = list(data.timers, TIMERS_MAX).flatMap((t) => { const { timer } = cleanTimer({ ...t, hotkey: "" }); if (!timer) return []; const id = own(t.id); return [{ ...timer, id, hotkey: free(t.hotkey), ...running.has(id) && { end: running.get(id) } }]; });
  // A copy from before there was a journal says nothing about it.
  if (data.shift) me.shift = shiftFrom(data.shift, me.shift, (k) => free(k));
  return true;
}

/** The copy in the cloud is on for whoever never chose. Notes and binds are the person's own, so they are told first:
 *  it starts when they agree, or from the next start of the program after they saw the words. Whoever turned it off is left alone. */
export const cloudByDefault = (me, onSite) => !me.cloud && !me.cloudAsked && !onSite;
export const cloudStarts = (me, onSite, startedAt) => cloudByDefault(me, onSite) && me.cloudTold > 0 && me.cloudTold < startedAt;
