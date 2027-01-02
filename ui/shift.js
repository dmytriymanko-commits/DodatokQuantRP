// The report of the shifts, as it is pasted into a forum or sent to a curator.
import { T, locale } from "./lang.js";
import { money } from "./fines.js";

export const spent = (ms) => { const m = Math.floor(ms / 60_000), hours = Math.floor(m / 60); return hours ? T`${hours} год ${m % 60} хв` : T`${m} хв`; };
/** From when until when a period lasts; the week begins on Monday. */
export function periodOf(name, now = new Date()) {
  const day = (back) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - back).getTime(), monday = (now.getDay() + 6) % 7;
  return { today: [day(0), day(-1)], week: [day(monday), day(monday - 7)], before: [day(monday + 7), day(monday)], month: [new Date(now.getFullYear(), now.getMonth(), 1).getTime(), day(-1)] }[name] ?? [0, day(-1)];
}
/** A shift belongs to the day on which it began. */
export const shiftsIn = (done, [from, to]) => done.filter((d) => d.from >= from && d.from < to);
export function countsOf(counters, shifts) {
  return counters.map((c) => ({ id: c.id, title: c.title, gone: c.gone, n: shifts.reduce((n, d) => n + (d.counts[c.id] ?? 0), 0), sum: shifts.reduce((n, d) => n + (d.sums?.[c.id] ?? 0), 0) })).filter((c) => !c.gone || c.n);
}
const plain = (s) => s.trim().toLocaleLowerCase("uk").replace(/[’ʼ`′]/g, "'");
/** Fills the template: {від}, {до}, {змін}, {час}, {лічильники}, or the name of any counter in braces. Unknown names stay. */
export function report(template, counters, done, period) {
  const shifts = shiftsIn(done, period), list = countsOf(counters, shifts), day = (ms) => new Date(ms).toLocaleDateString(locale(), { day: "2-digit", month: "2-digit", year: "numeric" });
  const first = period[0] || shifts[0]?.from || period[1] - 1, one = (c) => c.sum ? T`${c.n} на суму ${money(c.sum)}` : String(c.n);
  const values = { "від": day(first), "до": day(period[1] - 1), "змін": String(shifts.length), "час": spent(shifts.reduce((n, d) => n + d.to - d.from, 0)), "лічильники": list.map((c) => `${c.title}: ${one(c)}`).join("\n") };
  for (const [en, uk] of Object.entries({ from: "від", to: "до", shifts: "змін", time: "час", counters: "лічильники" })) values[en] = values[uk];
  const own = new Map(list.map((c) => [plain(c.title), one(c)]));
  return template.replace(/\{([^{}]+)\}/g, (whole, name) => Object.hasOwn(values, plain(name)) ? values[plain(name)] : own.get(plain(name)) ?? whole);
}
