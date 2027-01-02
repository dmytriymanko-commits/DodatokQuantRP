// The calculator of penalties. Every number here is read from the texts of the three codes, the same ones "Законодавча база" shows,
// so when a law changes, the calculator changes with it. What the text does not say is never guessed.
import { codeOf } from "./codes.js";
import { T } from "./lang.js";

export const CODES = ["КК", "АК", "ДК"];
const MONEY = /\$\s?(\d{1,3}(?:[ .]\d{3})+|\d+)|(\d{1,3}(?:[ .]\d{3})+|\d+)\s?\$/;
const PENALTY = /^\s*(?:Покарання\s*:|Карається|Санкції)|(?:Покарання\s*:|Санкції\s+(?:водію|водієві|пішоходу)\s*:|накладення адміністративного штрафу до)/;
const NUMBER = /^(\d+(?:\.\d+)+)\.?\s+(.+)/;
const plain = (s) => String(s).replace(/\s+/g, " ").trim();
const sumOf = (m) => Number((m[1] ?? m[2]).replace(/\D/g, ""));
const nameOf = (s) => s.replace(/^\[.*?\]\s*(\[.*?\])?\s*/, "").replace(/\s*\[[РPФ]\]\s*$/, "").split(/\s*(?:Санкції \S+:|Покарання:)/)[0].trim();

/** The articles of one code that carry a penalty. */
function articlesOf(code, texts) {
  const out = new Map();
  let art = null, part = null, stars = 0;
  for (const raw of texts) {
    const t = plain(raw), head = NUMBER.exec(t), piece = /^Частина (\d+):\s*(.*)/.exec(t), wanted = /^Пріоритет розшуку:\s*(\d)/.exec(t);
    if (head) { art = { n: head[1], title: head[2] }; part = null; stars = 0; }
    if (piece) { part = { n: piece[1], title: piece[2] }; stars = 0; }
    if (wanted) stars = Number(wanted[1]);
    const at = PENALTY.exec(t);
    if (!at || !art) continue;
    const says = t.slice(at.index), jail = /(?:до|на) (\d+) місяц/.exec(says), cash = MONEY.exec(says), criminal = /кримінальн\S* штраф/i.test(says), fixed = cash && !/кратної вартості/.test(says);
    const one = { id: `${code} ${art.n}${part ? ` ч.${part.n}` : ""}`, code, n: art.n, title: nameOf(part?.title || art.title), months: jail ? Number(jail[1]) : 0, fine: fixed && !criminal ? sumOf(cash) : 0, upTo: Boolean(fixed && !criminal && /до\s*\$?\s*$/.test(says.slice(0, cash.index))), criminal: fixed && criminal ? sumOf(cash) : 0, stars };
    if (!one.months && !one.fine) one.says = says;
    if (!out.has(one.id)) out.set(one.id, one);
  }
  return [...out.values()];
}
/** A rule of a code: what was found in it and the number of the article it stands under. */
function ruleOf(texts, words) {
  let n = "";
  for (const raw of texts) {
    const t = plain(raw); n = NUMBER.exec(t)?.[1] ?? n;
    const found = words.exec(t); if (found) return { n, found };
  }
  return null;
}
function rulesOf({ КК = [], АК = [], ДК = [] }) {
  const cap = ruleOf(ДК, /Гранична сума штрафу.*?перевищувати\D*?\$?\s?(\d[\d .]*\d)/), free = ruleOf(КК, /статтями ([\d., ]+?),? цього Кодексу,? не підлягають звільненню під заставу/), bail = {};
  for (const raw of КК) { const m = /розшуку (\d) застава становить від ([\d ]+?)\$? до ([\d ]+?)\s?\$/.exec(plain(raw)); if (m) bail[m[1]] = [m[2], m[3]].map((x) => Number(x.replace(/\D/g, ""))); }
  const n = (r) => r?.n ?? "";
  return {
    worst: n(ruleOf(КК, /При сукупності злочинів.*найсуворіше/)), each: { АК: n(ruleOf(АК, /двох або більше адміністративних правопорушень.*за кожне/)), ДК: n(ruleOf(ДК, /кількох порушень Дорожнього кодексу.*за кожне/)) },
    cap: cap ? { most: Number(cap.found[1].replace(/\D/g, "")), n: cap.n } : null, service: n(ruleOf(ДК, /службовому транспорті.*подвійно/)), half: n(ruleOf(КК, /визнає свою провину.*до (?:його )?половини/)),
    bail, held: free ? free.found[1].split(/[,\s]+/).filter(Boolean) : [], heldBy: n(free),
  };
}
/** `topics`: the laws as the program keeps them, { title, now }. */
export function readCodes(topics) {
  const texts = {};
  for (const t of topics) { const code = codeOf(t.title); if (CODES.includes(code) && !texts[code] && t.now?.length) texts[code] = t.now; }
  return { articles: CODES.flatMap((c) => articlesOf(c, texts[c] ?? [])), rules: rulesOf(texts), absent: CODES.filter((c) => !texts[c]) };
}

export const money = (n) => `$${String(n).replace(/\B(?=(\d{3})+$)/g, " ")}`;
/** What the chosen articles come to. `why` names the article behind every rule that was used. */
export function totalOf({ articles, rules }, ids, { half = false, service = false } = {}) {
  const chosen = articles.filter((a) => ids.includes(a.id)), of = (c) => chosen.filter((a) => a.code === c), sum = (list) => list.reduce((n, a) => n + a.fine, 0);
  const [kk, ak, dk] = CODES.map(of), why = [], halved = half && Boolean(rules.half) && kk.length > 0, twice = service && Boolean(rules.service) && dk.length > 0;
  const months = Math.max(0, ...kk.map((a) => a.months)) / (halved ? 2 : 1), stars = Math.max(0, ...kk.map((a) => a.stars));
  const road = sum(dk) * (twice ? 2 : 1), capped = rules.cap && road > rules.cap.most, fine = sum(ak) + (capped ? rules.cap.most : road);
  if (kk.length > 1) why.push(rules.worst ? T`КК: діє лише найсуворіша стаття (${rules.worst})` : T("КК: правила для кількох статей у тексті не знайдено, перевірте кодекс"));
  if (halved) why.push(T`КК: строк зменшено до половини (${rules.half})`);
  for (const [c, list] of [["АК", ak], ["ДК", dk]]) if (list.length > 1) why.push(rules.each[c] ? T`${c}: штраф за кожне порушення (${rules.each[c]})` : T`${c}: правила для кількох статей у тексті не знайдено, перевірте кодекс`);
  if (twice) why.push(T`ДК: службовий транспорт, штраф подвійний (${rules.service})`);
  if (capped) why.push(T`ДК: разом не більше ${money(rules.cap.most)} (${rules.cap.n})`);
  const held = kk.filter((a) => rules.held.includes(a.n)).map((a) => a.id), bail = held.length ? { held, n: rules.heldBy } : rules.bail[stars] ? { from: rules.bail[stars][0], to: rules.bail[stars][1] } : null;
  return { chosen, months, fine, upTo: [...ak, ...dk].some((a) => a.upTo), stars, bail: kk.length ? bail : null, unsaid: chosen.filter((a) => a.says).map((a) => a.id), why };
}
/** What goes into the chat of the game. The server speaks Ukrainian, whatever the language of the program. */
export function linesOf({ chosen, months, fine, upTo }) {
  const list = CODES.map((c) => [c, chosen.filter((a) => a.code === c).map((a) => a.id.slice(3))]).filter(([, n]) => n.length).map(([c, n]) => `${n.join(", ")} ${c}`).join("; ");
  const sum = [months && `Строк: до ${months} місяців`, fine && `Штраф: ${upTo ? "до " : ""}${money(fine)}`].filter(Boolean).join(". ");
  return ["/me звіряється зі статтями на планшеті", `Статті: ${list}.`, sum && `${sum}.`].filter(Boolean);
}

const LATIN = { a: "а", c: "с", d: "д", k: "к" };
const tidy = (s) => s.toLocaleLowerCase("uk").replace(/[’ʼ`′]/g, "'");
/** Finds by a number, a short name and words in any order: "10.10 кк", "8,6кк", "зброя". */
export function findArticles(articles, query) {
  const words = tidy(query).replace(/(\d),(?=\d)/g, "$1.").replace(/(\d)\s*([а-яa-z]{2})(?![а-яa-z])/gu, "$1 $2").split(/\s+/).filter((w) => w && !/^(ст|стаття)\.?$/.test(w));
  return articles.filter((a) => {
    const n = tidy(a.id.slice(3)), text = tidy(`${a.id} ${a.title}`);
    // The end of a word changes in Ukrainian, so "зброя" looks for "збро".
    return words.every((w) => /^\d/.test(w) ? n === w || n.startsWith(`${w}.`) || n.startsWith(`${w} `) || (w.endsWith(".") && n.startsWith(w)) : /^[acdk]{2}$/.test(w) ? text.startsWith(w.replace(/./g, (l) => LATIN[l])) : text.includes(w) || (w.length > 4 && text.includes(w.slice(0, -1))));
  });
}
