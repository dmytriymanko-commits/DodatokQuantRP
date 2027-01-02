// The journal of a shift. The program does not read the game: it counts the binds it has sent itself and the keys a person presses.
import { randomUUID } from "node:crypto";
import { T } from "../ui/lang.js";

export const COUNTERS_MAX = 12, SHIFTS_MAX = 400, TEMPLATE_MAX = 4000;
/** The same bind sent again this soon is the same event. */
export const SAME = 20_000;
const MOST = 999_999_999, NOW_MAX = 2000;

/** The same ids on every computer, so that two of them do not double the counters through the cloud. */
const given = () => [["arrests", T("Затримання")], ["fines", T("Штрафи")], ["calls", T("Виклики")]].map(([id, title]) => ({ id, title, hotkey: "" }));
export const templateOf = (s) => s?.text || T("Звіт за {від} – {до}\nЗмін: {змін}, на службі: {час}\n{лічильники}");
export const shiftOf = (me) => me.shift ??= { counters: given(), links: {}, text: "", done: [], from: 0, now: [] };

export function cleanCounter(input, taken = {}) {
  const title = String(input?.title ?? "").trim().slice(0, 40), hotkey = String(input?.hotkey ?? "").slice(0, 40);
  if (!title) return { error: T("Напишіть назву лічильника.") };
  if (hotkey && taken[hotkey]) return { error: T`Ця клавіша вже зайнята: ${taken[hotkey]}.` };
  return { counter: { title, hotkey } };
}
/** The sum a person typed into the fields of a bind: of the field whose name speaks of money. */
export function sumIn(values) {
  for (const [name, v] of Object.entries(values ?? {})) if (/сум|штраф|заста|\$|sum|fine|amount/i.test(name)) { const n = Number(String(v).replace(/[^\d]/g, "")); if (n > 0) return Math.min(MOST, n); }
  return 0;
}
/** One more. Null when no shift goes on, there is no such counter, or the same bind has just been counted. `by`: the bind it came from. */
export function count(me, counter, { by = "", sum = 0, at = Date.now() } = {}) {
  const s = shiftOf(me), c = s.counters.find((x) => x.id === counter && !x.gone);
  if (!s.from || !c || s.now.length >= NOW_MAX) return null;
  if (by && s.now.some((x) => x.by === by && at - x.at < SAME)) return null;
  s.now.push({ at, id: c.id, ...by && { by }, ...sum && { sum } });
  return { title: c.title, n: s.now.filter((x) => x.id === c.id).length };
}
/** Takes back the last one, or the last one of a counter. */
export function undo(me, counter) { const s = shiftOf(me), i = s.now.findLastIndex((x) => !counter || x.id === counter); if (i < 0) return false; s.now.splice(i, 1); return true; }
export function begin(me, at = Date.now()) { const s = shiftOf(me); if (s.from) return false; Object.assign(s, { from: at, now: [] }); return true; }
export function finish(me, at = Date.now()) {
  const s = shiftOf(me); if (!s.from) return null;
  const counts = {}, sums = {};
  for (const { id, sum } of s.now) { counts[id] = (counts[id] ?? 0) + 1; if (sum) sums[id] = (sums[id] ?? 0) + sum; }
  const one = { id: randomUUID(), from: s.from, to: Math.max(at, s.from), counts, ...Object.keys(sums).length && { sums } };
  s.done = [...s.done, one].slice(-SHIFTS_MAX); Object.assign(s, { from: 0, now: [] });
  return one;
}
/** A counter that stands in old shifts stays for their reports, out of sight. */
export function dropCounter(me, id) {
  const s = shiftOf(me), c = s.counters.find((x) => x.id === id); if (!c) return;
  for (const [b, to] of Object.entries(s.links)) if (to === id) delete s.links[b];
  s.now = s.now.filter((x) => x.id !== id);
  if (s.done.some((d) => d.counts[id])) Object.assign(c, { gone: true, hotkey: "" }); else s.counters = s.counters.filter((x) => x !== c);
}
export function link(me, bind, counter) { const s = shiftOf(me); if (counter && s.counters.some((c) => c.id === counter && !c.gone)) s.links[bind] = counter; else delete s.links[bind]; }

// ---- The copy in the cloud carries the finished shifts; the one that goes on stays on its computer.
/** Nobody has touched it yet: then the copy does not change because of it. */
export const unusedShift = (s) => !s || (!s.done.length && !s.text && !Object.keys(s.links).length && JSON.stringify(s.counters) === JSON.stringify(given()));
export const shiftCopy = (s) => ({ counters: s.counters, links: s.links, text: s.text, done: s.done });
const idOk = (v) => typeof v === "string" && /^[\w-]{1,40}$/.test(v) && v !== "__proto__", numbers = (o) => Object.fromEntries(Object.entries(o && typeof o === "object" ? o : {}).filter(([k, n]) => idOk(k) && Number.isInteger(n) && n > 0 && n <= MOST).slice(0, 100));
/** What came from outside, checked. `free(key)` gives the key back or "" when it is busy. */
export function shiftFrom(raw, here, free) {
  const seen = new Set(), all = (v, max) => (Array.isArray(v) ? v : []).filter((x) => x && typeof x === "object" && idOk(x.id) && !seen.has(x.id) && seen.add(x.id)).slice(-max);
  const counters = all(raw?.counters, 100).flatMap((c) => { const { counter } = cleanCounter({ title: c.title }); return counter ? [{ id: c.id, ...counter, hotkey: c.gone ? "" : free(c.hotkey), ...c.gone === true && { gone: true } }] : []; });
  const known = new Set(counters.filter((c) => !c.gone).map((c) => c.id)), moment = (v) => Number.isFinite(v) && v > 0 && v < 8e15;
  return {
    counters, text: String(raw?.text ?? "").slice(0, TEMPLATE_MAX), links: Object.fromEntries(Object.entries(raw?.links ?? {}).filter(([b, c]) => idOk(b) && known.has(c)).slice(0, 2000)),
    done: all(raw?.done, SHIFTS_MAX).filter((d) => moment(d.from) && moment(d.to) && d.to >= d.from).map((d) => { const sums = numbers(d.sums); return { id: d.id, from: d.from, to: d.to, counts: numbers(d.counts), ...Object.keys(sums).length && { sums } }; }),
    from: here?.from ?? 0, now: (here?.now ?? []).filter((x) => known.has(x.id)),
  };
}
