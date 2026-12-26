// The ready knowledge of "Адвокат Бігль": answers written in advance by the AI on the site from the laws and rules themselves.
// They are kept on this computer and found at once, without the site. Each names its paragraphs by their prints: when a paragraph
// is no longer in the library, the answer is not shown.
import { createHash } from "node:crypto";
import { COMMON, alikeOf, stem, words } from "./explain.js";

export const PIECE = 12_000, READY_MOST = 3;
/** The site counts it the same way (src/lore.ts there). */
export const printOf = (text) => createHash("sha256").update(text).digest("base64url").slice(0, 16);

/** The library cut into pieces of a size that the AI reads at one go, whole paragraphs only. */
export function piecesOf(books) {
  const out = [];
  for (const [book, laws] of Object.entries(books)) for (const t of Object.values(laws.topics)) {
    let texts = [], size = 0, piece = 0;
    const close = () => { if (texts.length) out.push({ book, id: String(t.id), piece: piece++, title: t.title, url: t.url ?? "", texts, print: printOf(JSON.stringify([t.title, texts])) }); texts = []; size = 0; };
    for (const raw of t.now) {
      const text = raw.slice(0, PIECE); if (!text.trim()) continue;
      if (size + text.length > PIECE) close();
      texts.push(text); size += text.length;
    }
    close();
  }
  return out;
}

const prints = new WeakMap();
const printsOf = (now) => { if (!prints.has(now)) prints.set(now, now.map((text) => printOf(text.slice(0, PIECE)))); return prints.get(now); };
/** The answers whose paragraphs all stand in these books, with the paragraphs in place. */
export function cardsIn(cards, books) {
  const where = new Map();
  for (const [book, laws] of Object.entries(books)) for (const t of Object.values(laws.topics)) printsOf(t.now).forEach((print, i) => { if (!where.has(print)) where.set(print, { book, id: t.id, title: t.title, text: t.now[i] }); });
  return cards.flatMap((c) => {
    const articles = c.prints.map((p) => where.get(p));
    return articles.length && articles.every(Boolean) ? [{ question: c.question, words: c.words, verdict: c.verdict, short: c.short, why: c.why, articles }] : [];
  });
}

/** The ready answers closest to what a person is typing. Better none than one about something else. */
export function readyFor(cards, question, most = READY_MOST) {
  const asked = [...new Set(words(question).filter((w) => w.length > 2 && !COMMON.has(w)).map(stem))];
  if (!asked.length) return [];
  const ways = asked.map((s) => [s, ...alikeOf(words(question).find((w) => stem(w) === s))]);
  const bodies = cards.map((c) => words(`${c.question} ${c.words}`));
  const has = ways.map((ws) => bodies.map((b) => b.some((w) => ws.some((s) => w.startsWith(s)))));
  const worth = has.map((row) => Math.log(1 + cards.length / (1 + row.filter(Boolean).length)));
  const all = worth.reduce((n, w) => n + w, 0), need = Math.min(2, asked.length);
  return cards.map((c, i) => ({ c, share: has.reduce((n, row, k) => n + (row[i] ? worth[k] : 0), 0) / all, met: has.filter((row) => row[i]).length }))
    .filter(({ share, met }) => share >= 0.5 && met >= need).sort((a, b) => b.share - a.share).slice(0, most).map(({ c: { words: _, ...c } }) => c);
}

/** The texts from the site as the forum's topics of one book. */
export const topicsOf = (texts, book) => (Array.isArray(texts) ? texts : []).filter((t) => t?.book === book && typeof t.id === "string" && typeof t.title === "string" && Array.isArray(t.texts) && t.texts.length && t.texts.every((x) => typeof x === "string"))
  .map((t) => ({ id: t.id, title: t.title, url: String(t.url ?? ""), text: t.texts }));

export const tidyCards = (cards) => (Array.isArray(cards) ? cards : []).filter((c) => c && ["question", "words", "verdict", "short", "why"].every((k) => typeof c[k] === "string") && Array.isArray(c.prints) && c.prints.every((p) => typeof p === "string"));
