// The library of laws: what the forum says now, and what this person has already read.
import { compare, isChanged } from "./diff.js";
import { inLaw, placesIn } from "../ui/codes.js";
import { hits, wordsOf } from "../ui/find.js";

const kyiv = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Kyiv" });
/** The day in Kyiv, which here begins at 00:01. */
const dayOf = (at) => kyiv.format(at - 60_000);
/** The forum is read once a day, at 00:01 in Kyiv; whoever had the program closed then reads it at the next start. */
export const isDue = (checkedAt, now = Date.now()) => !checkedAt || dayOf(checkedAt) !== dayOf(now);
/** The rules change seldom, so they are read once a week, from Monday 00:01. */
const weekOf = (at) => { const day = Date.parse(dayOf(at)) / 86_400_000; return Math.floor((day + 3) / 7); };
export const isWeekDue = (checkedAt, now = Date.now()) => !checkedAt || weekOf(checkedAt) !== weekOf(now);

export const emptyLaws = () => ({ topics: {}, checkedAt: 0 });
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

/** Puts one topic read from the forum into the library. Returns "new", "changed" or "". */
export function put(laws, { id, title, url, text, from }, now = Date.now()) {
  if (!text.length) throw new Error("empty law");
  const old = laws.topics[id];
  if (!old) {
    // On the very first reading everything is new, so nothing is marked.
    const first = !laws.checkedAt;
    laws.topics[id] = { id, title, url, seen: first ? text : [], now: text, changedAt: first ? 0 : now, missed: 0, ...from && { from } };
    return first ? "" : "new";
  }
  Object.assign(old, { title, url, missed: 0, ...from && { from } });
  // What came from the site before the first reading was not read by the person either.
  if (!laws.checkedAt) { old.seen = old.now = text; old.changedAt = 0; return ""; }
  if (same(old.now, text)) return "";
  old.now = text;
  // The forum may also put back exactly what the person has read.
  old.changedAt = same(old.seen, text) ? 0 : now;
  return old.changedAt ? "changed" : "";
}

/** Puts in a whole book from the site, read on the forum at `at`. Returns what changed, as [what, topic]. */
export function sync(laws, topics, at) {
  const news = [], ids = topics.map((t) => t.id), here = new Set(ids);
  for (const t of topics) { const what = put(laws, t, at); if (what) news.push([what, t]); }
  // The administrator's Dodatok has already made sure that a missing topic is gone.
  for (const t of Object.values(laws.topics)) if (!here.has(t.id) && t.now.length) t.missed = 1;
  for (const title of finish(laws, ids, at)) news.push(["gone", { title }]);
  return news;
}

/** The books as the site has them, for a computer that has not read the forum itself yet. Returns whether something was put in. */
export function lend(laws, topics) {
  if (laws.checkedAt || !topics.length) return false;
  for (const t of topics) put(laws, t);
  const ids = new Set(topics.map((t) => t.id));
  for (const id of Object.keys(laws.topics)) if (!ids.has(laws.topics[id].id)) delete laws.topics[id];
  return true;
}

/** Call after the whole list was read. A topic is gone only when two checks in a row do not list it. `refused`: the sections the forum did not open, about whose topics nothing is known; "home" when the way to them was shut. */
export function finish(laws, listed, now = Date.now(), refused = []) {
  const ids = new Set(listed), gone = [];
  for (const t of Object.values(laws.topics)) {
    if (ids.has(t.id) || (refused.length && (!t.from || refused.includes("home") || refused.includes(t.from)))) continue;
    t.missed = (t.missed ?? 0) + 1;
    if (t.missed === 2 && t.now.length) { t.now = []; t.changedAt = now; gone.push(t.title); }
  }
  laws.checkedAt = now;
  return gone;
}

/** Marks as read what was read on the phone or on another computer. `done(id, texts)` says so. */
export function readElsewhere(laws, done) {
  const ids = Object.values(laws.topics).filter((t) => t.changedAt && done(t.id, t.now)).map((t) => t.id);
  for (const id of ids) acknowledge(laws, id);
  return ids.length;
}

export function acknowledge(laws, id) {
  const t = laws.topics[id];
  if (!t) return;
  if (!t.now.length) { delete laws.topics[id]; return; }
  t.seen = t.now; t.changedAt = 0;
}

/** Marks everything in the book as read; says how many entries had changes. */
export function acknowledgeAll(laws) {
  const fresh = Object.values(laws.topics).filter((t) => t.changedAt);
  for (const t of fresh) acknowledge(laws, t.id);
  return fresh.length;
}

export const kindOf = (t) => !t.changedAt ? "" : !t.now.length ? "gone" : !t.seen.length ? "new" : "changed";
const byTitle = new Intl.Collator("uk", { numeric: true });
export const list = (laws) => Object.values(laws.topics)
  .map((t) => ({ id: t.id, title: t.title, kind: kindOf(t), changedAt: t.changedAt }))
  .sort((a, b) => Boolean(b.kind) - Boolean(a.kind) || byTitle.compare(a.title, b.title));

export function read(laws, id) {
  const t = laws.topics[id];
  if (!t) return null;
  const paragraphs = compare(t.changedAt ? t.seen : t.now, t.now);
  return { id, title: t.title, url: t.url, kind: kindOf(t), changedAt: t.changedAt, paragraphs, changes: paragraphs.filter(isChanged).length };
}

/**
 * Paragraphs that hold every word of the query, wherever they are: the first ones, and how many there are in each law.
 * A query that names a law ("8.6 КК") looks only there, the article itself first.
 */
export function search(laws, query, limit = 80) {
  const words = wordsOf(query), found = [], counts = {};
  const named = list(laws).flatMap(({ id, title }) => { const how = inLaw(query, title), places = how ? placesIn(laws.topics[id].now, how) : []; return places.map((at) => ({ id, title, at, text: laws.topics[id].now[at] })); });
  if (named.length) { for (const { id } of named) counts[id] = (counts[id] ?? 0) + 1; return { found: named.slice(0, limit), counts, total: named.length }; }
  if (words.length) for (const { id, title } of list(laws)) for (const [at, text] of laws.topics[id].now.entries()) {
    if (!hits(text, words).length) continue;
    counts[id] = (counts[id] ?? 0) + 1;
    if (found.length < limit) found.push({ id, title, at, text });
  }
  return { found, counts, total: Object.values(counts).reduce((a, b) => a + b, 0) };
}
