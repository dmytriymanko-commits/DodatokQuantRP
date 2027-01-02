// One copy, changed in two places: here and on the phone or on another computer. `last` is the copy both had before.
// What only one side changed is taken from that side, so nothing that was written is lost.
import { createHash, randomUUID } from "node:crypto";

const plain = (v) => v && typeof v === "object" && !Array.isArray(v);
/** The same whatever the order of the fields. */
export const worded = (v) => JSON.stringify(v, (_, x) => plain(x) ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, x[k]])) : x);
const same = (a, b) => worded(a) === worded(b);

/** Field by field. Where both sides changed the same field, `here` stays. A field the other side does not know is not a deletion: an older program sent it. */
function fields(last = {}, here = {}, theirs = {}) {
  const out = { ...theirs };
  for (const [k, v] of Object.entries(here)) if (!Object.hasOwn(theirs, k) || !same(v, last?.[k])) out[k] = v;
  return out;
}
/** One bind, trigger or timer: here a missing field does mean that it was taken away. */
function item(last, here, theirs) {
  const out = { ...theirs };
  for (const k of new Set([...Object.keys(last), ...Object.keys(here)])) if (!same(here[k], last[k])) { if (here[k] === undefined) delete out[k]; else out[k] = here[k]; }
  return out;
}
const listOf = (v) => Array.isArray(v) ? v : [];
function lists(last, here, theirs, idOf, both) {
  if (!Array.isArray(theirs)) return here;
  const map = (all) => new Map(listOf(all).map((x) => [idOf(x), x])), [l, h, t] = [last, here, theirs].map(map), kept = new Map(), more = [];
  for (const [id, x] of t) if (!h.has(id)) { if (!l.has(id) || !same(x, l.get(id))) kept.set(id, x); }
    else if (same(h.get(id), x) || same(h.get(id), l.get(id))) kept.set(id, x);
    else if (l.has(id) && same(x, l.get(id))) kept.set(id, h.get(id));
    else { const [one, extra] = both(l.get(id) ?? {}, h.get(id), x); kept.set(id, one); if (extra) more.push(extra); }
  for (const [id, x] of h) if (!t.has(id) && (!l.has(id) || !same(x, l.get(id)))) kept.set(id, x);
  // The order is theirs, unless it was changed here.
  const order = (m) => [...m.keys()].filter((id) => l.has(id) && h.has(id)), moved = !same(order(h), order(l)), ids = [...new Set(moved ? [...h.keys(), ...t.keys()] : [...t.keys(), ...h.keys()])];
  return [...ids.filter((id) => kept.has(id)).map((id) => kept.get(id)), ...more];
}
const byId = (x) => x.id, one = (l, h, t) => [item(l, h, t)];
/** Two texts written at once are both kept. */
const notes = (l, h, t) => { if (h.text === t.text) return [h.at > t.at ? h : t]; const [late, early] = h.at >= t.at ? [h, t] : [t, h]; return [late, early.text.trim() ? { ...early, id: randomUUID() } : undefined]; };

export function merge(last, here, theirs) {
  const out = { ...theirs, v: 1 };
  for (const k of ["binds", "triggers", "timers"]) out[k] = lists(last[k], here[k], theirs[k], byId, one);
  out.notes = lists(last.notes, here.notes, theirs.notes, byId, notes);
  out.stars = lists(last.stars, here.stars, theirs.stars, (s) => JSON.stringify([s.book, s.id, s.text]), one);
  out.off = lists(last.off, here.off, theirs.off, String, (_l, h) => [h]);
  // A copy from before groups could rest says nothing about them.
  out.mute = lists(last.mute, here.mute, theirs.mute ?? last.mute, String, (_l, h) => [h]);
  for (const k of ["profile", "settings"]) out[k] = fields(last[k], here[k], theirs[k]);
  const [was, mine, other] = [last, here, theirs].map((c) => c.shift);
  if (mine && other) out.shift = { ...other, ...Object.fromEntries(["counters", "done"].map((k) => [k, lists(was?.[k], mine[k], other[k], byId, one)])), links: item(was?.links ?? {}, mine.links ?? {}, other.links ?? {}), text: same(mine.text, was?.text) ? other.text : mine.text };
  else if (mine) out.shift = mine;
  out.read = readOf(Object.fromEntries(["laws", "rules"].map((b) => [b, fields(last.read?.[b], here.read?.[b], theirs.read?.[b])])));
  return out;
}

// ---- What was read. The copy says it by a print of the text, so a text that changed again is new everywhere.
export const textPrint = (texts) => createHash("sha256").update(texts.filter((t) => t.trim()).join("\n")).digest("base64url").slice(0, 16);
/** Only what looks like it, at most 500 in a book. */
export const readOf = (raw) => Object.fromEntries(["laws", "rules"].map((b) => [b, Object.fromEntries(Object.entries(plain(raw?.[b]) ? raw[b] : {}).filter(([id, p]) => /^[\w-]{1,40}$/.test(id) && id !== "__proto__" && typeof p === "string" && /^[\w-]{16}$/.test(p)).slice(-500))]));
