// "8.6 КК": people name a law by its short name. The full titles come from the forum, so the short names are found from their words.
import { hits, wordsOf } from "./find.js";

// Short names that people use, and what stands in the title. The first of each line is shown beside the title.
const KNOWN = [
  [["кпк", "упк"], /процес/, /кодекс/, /крим/], [["пк"], /процес/, /кодекс/], [["кк", "ук", "кку"], /крим[іи]нал/, /кодекс/, null, /процес/], [["ак", "коап", "кпап", "купап"], /адм[іи]н/, /кодекс/],
  [["дк", "пдр", "пдд", "дтк"], /дорожн|дорожнь|транспорт/, /кодекс|правил|закон/], [["тк", "кзпп"], /трудов/, /кодекс/], [["цк"], /цив[іи]л/, /кодекс/], [["ск"], /с[іи]мейн/, /кодекс/], [["зк"], /земел/, /кодекс/], [["ек"], /етик|етичн/, /кодекс/],
  [["пдк", "нк"], /податк/, /кодекс/], [["вк"], /в[іи]йськ|виправ|виборч/, /кодекс/], [["конст", "кс"], /конституц/],
];
const LAW = /^(кодекс|закон|конституц|статут|правил|регламент|положен|устав)/;
/** Short everyday words that are never the name of a law. */
const EVERYDAY = new Set("за до на не ні та то як що чи про для при без під над від або але він вона вони ми ви ти це цей ця мене мені є ще вже все так там тут де коли хто".split(" "));
const LATIN = { a: "а", b: "в", c: "с", e: "е", h: "н", i: "і", k: "к", m: "м", o: "о", p: "р", t: "т", x: "х", y: "у" };
/** Small letters, and Cyrillic ones for the Latin that look the same. */
const tidy = (s) => s.toLowerCase().replace(/[a-z]/g, (l) => LATIN[l] ?? l);
const wordsIn = (title) => tidy(title).match(/[\p{L}]+/gu) ?? [];

/** Whether a short name stands for this title. */
export function isCode(short, title) {
  const s = tidy(short).replaceAll(".", ""), full = title.toLowerCase();
  if (!/^\p{L}{2,6}$/u.test(s) || EVERYDAY.has(s)) return false;
  // Some titles carry the short name themselves: "Кримінальний кодекс (КК)".
  const words = wordsIn(title); if (words.includes(s)) return true;
  if (KNOWN.some(([names, a, b, also, not]) => names.includes(s) && a.test(full) && (!b || b.test(full)) && (!also || also.test(full)) && !not?.test(full))) return true;
  // Otherwise the first letters of words in a row, with "кодекс", "закон" or the like among them.
  for (let i = 0; i + s.length <= words.length; i++) { const run = words.slice(i, i + s.length); if (run.some((w) => LAW.test(w)) && run.every((w, k) => w[0] === s[k])) return !KNOWN.some(([names, , , , not]) => names.includes(s) && not?.test(full)); }
  return false;
}
/** The short name to show beside a title, or "". */
export function codeOf(title) {
  const known = KNOWN.find(([names]) => names[0].length <= 3 && isCode(names[0], title) && title.toLowerCase().includes("кодекс"));
  if (known) return known[0][0].toUpperCase();
  const words = wordsIn(title), i = words.findIndex((w) => w.startsWith("кодекс"));
  return i > 0 ? (words[i - 1][0] + "к").toUpperCase() : "";
}

/** Takes a query apart: "ст. 8,6кк шахрай" is the number 8.6, the short names кк and the words "шахрай". */
export function parse(query) {
  const spaced = query.replace(/(\d)\s*,\s*(?=\d)/g, "$1.").replace(/(\d)(?=\p{L})/gu, "$1 ").replace(/(\p{L}{2,6})(?=\d)/gu, "$1 ");
  const numbers = [], names = [], words = [];
  for (const raw of spaced.trim().split(/\s+/).filter(Boolean)) {
    const w = raw.replace(/^[(«"']+|[)»"',;:?!.]+$/g, "");
    if (/^(ст|стаття|статті|статтю|п|пункт|пункту|ч|частина)$/i.test(w)) continue;
    if (/^\d+(\.\d+)*$/.test(w)) numbers.push(w); else if (/^[\p{L}.]{2,8}$/u.test(w) && /^\p{L}{2,6}$/u.test(w.replaceAll(".", ""))) names.push(w); else if (w) words.push(w);
  }
  return { numbers, names, words };
}
const numberIn = (n) => new RegExp(`(?<![\\d.])${n.replaceAll(".", "\\.")}(?!\\d)`, "gu");
/** Whether a paragraph is this article itself, not one that only mentions it. */
export const isArticle = (text, n) => new RegExp(`^[\\s«"(\\[]*(?:(?:стаття|ст\\.?|пункт|п\\.?)\\s*)?${n.replaceAll(".", "\\.")}(?!\\d)`, "iu").test(text);

/**
 * How to look for a query in the law with this title: the patterns that must all be there, and the numbers of articles.
 * Null when the query names no law, or another one.
 */
export function inLaw(query, title) {
  const { numbers, names, words } = parse(query), full = title.toLowerCase();
  const own = names.filter((n) => isCode(n, title)), rest = names.filter((n) => !own.includes(n));
  // With a number, a piece of the title names the law too: "8.6 кримінальний".
  const spoken = numbers.length ? [...rest, ...words].filter((w) => w.length >= 4 && full.split(/[^\p{L}]+/u).some((t) => t.startsWith(w.toLowerCase()))) : [];
  if (!own.length && !spoken.length) return null;
  const left = [...rest, ...words].filter((w) => !spoken.includes(w));
  return { numbers, words: [...numbers.map(numberIn), ...wordsOf(left.join(" "))] };
}
/** The patterns to mark in the text of a law. */
export const marksFor = (query, title) => inLaw(query, title)?.words ?? wordsOf(query);

/** The places in one law for a query that names it: the articles themselves first. */
export function placesIn(texts, { numbers, words }) {
  if (!words.length) { const first = texts.findIndex((t) => t.trim()); return first < 0 ? [] : [first]; }
  const all = texts.flatMap((t, i) => (hits(t, words).length ? [i] : [])), whole = all.filter((i) => numbers.some((n) => isArticle(texts[i], n)));
  if (whole.length || !numbers.length) return [...whole, ...all.filter((i) => !whole.includes(i))];
  // The words of an article may stand in the lines under its number.
  return all;
}
