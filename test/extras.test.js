// Fields and lines of a bind, the bin, the journal of a shift, the calculator of penalties.
import test from "node:test";
import assert from "node:assert/strict";
import { asks, choose, fieldsOf, isStepped, putIn, steps } from "../src/binds.js";
import { BIN_DAYS, binBind, binList, binNote, binSet, emptyBin, takeBack, tidyBin } from "../src/bin.js";
import * as S from "../src/shift.js";
import { copyOf, takeCopy } from "../src/copy.js";
import { DEFAULTS } from "../src/config.js";
import { merge } from "../src/merge.js";
import { dropSet } from "../src/sets.js";
import { findArticles, linesOf, readCodes, totalOf } from "../ui/fines.js";
import { periodOf, report } from "../ui/shift.js";

test("a field is asked once, stands everywhere, and what was typed stays plain words", () => {
  const text = "/me затримує {!Ім'я}\n{?так|ні}, {!ім’я}: {!сума}";
  assert.deepEqual(fieldsOf(text), ["Ім'я", "сума"]); assert.ok(asks(text)); assert.ok(!asks("{ім'я} {|}"));
  assert.deepEqual(steps(putIn(choose(text, [1]), { "ім'я": "Іван\n/do {час}", "сума": "500" }), { name: "Я" }).map((s) => s.say), ["/me затримує Іван /do час", "ні, Іван /do час: 500"]);
  assert.equal(putIn("{!constructor}"), "");
  assert.ok(isStepped({ flags: ["stepByStep"] })); assert.ok(!isStepped({ flags: ["stepByStep"], image: "a" }));
});

const person = () => ({ profile: {}, binds: [{ id: "a", folder: "", title: "Один", text: "1", hotkey: "F5", enter: true }, { id: "b", folder: "П", title: "Два", text: "2", hotkey: "F7", enter: true }, { id: "c", folder: "П", title: "Три", text: "3", hotkey: "F8", enter: true }], notes: [{ id: "n", text: "Назва\nдалі", at: 5 }] });
test("what was deleted comes back, without a key that is busy, and goes for good in time", () => {
  const me = person(), now = 1e12;
  binBind(me, "a", now); me.binds = me.binds.filter((b) => b.id !== "a");
  binSet(me, "П", dropSet(me, "П"), now + 1); binNote(me, "n", now + 2); me.notes = [];
  assert.deepEqual(binList(me).map((x) => [x.kind, x.title, x.count]), [["note", "Назва", 0], ["set", "П", 2], ["bind", "Один", 1]]);
  const [note, set, bind] = binList(me).map((x) => x.id);
  takeBack(me, note, {}); assert.equal(me.notes[0].text, "Назва\nдалі");
  const done = takeBack(me, set, { busy: (k) => k === "F7" }); assert.deepEqual([done.bare, done.fresh], [["Два"], "П"]); assert.deepEqual(me.binds.map((b) => b.hotkey), ["", "F8"]);
  takeBack(me, bind, { busy: () => false }); assert.equal(me.binds[0].id, "a"); assert.equal(takeBack(me, bind, {}), null);
  binBind(me, "a", now); assert.ok(!tidyBin(me, now + BIN_DAYS * 864e5 - 1)); assert.ok(tidyBin(me, now + BIN_DAYS * 864e5)); assert.equal(me.bin.length, 0);
  binBind(me, "a", now); emptyBin(me); assert.deepEqual(me.bin, []);
});

test("a shift counts binds and keys, but not the same bind twice at once", () => {
  const me = person(), s = S.shiftOf(me); S.link(me, "b", "arrests"); S.link(me, "c", "nothing"); assert.deepEqual(s.links, { b: "arrests" });
  assert.equal(S.count(me, "arrests", { at: 1 }), null);
  S.begin(me, 1000); assert.equal(S.count(me, "arrests", { by: "b", at: 2000 }).n, 1); assert.equal(S.count(me, "arrests", { by: "b", at: 2000 + S.SAME - 1 }), null); assert.equal(S.count(me, "arrests", { by: "b", at: 2000 + S.SAME }).n, 2);
  assert.equal(S.sumIn({ "ім'я": "77", "сума штрафу": "$15 000" }), 15000); S.count(me, "fines", { sum: 15000, at: 5 }); S.count(me, "calls", { at: 6 }); assert.ok(S.undo(me));
  const from = new Date(2027, 0, 2, 10).getTime(); s.from = from; S.finish(me, from + 90 * 60_000);
  assert.equal(report(S.templateOf(s), s.counters, s.done, periodOf("today", new Date(2027, 0, 2, 20))), "Звіт за 02.01.2027 – 02.01.2027\nЗмін: 1, на службі: 1 год 30 хв\nЗатримання: 2\nШтрафи: 1 на суму $15 000\nВиклики: 0");
  assert.equal(report("{затримання}, {щось}", s.counters, s.done, periodOf("today", new Date(2027, 0, 3))), "0, {щось}");
  S.dropCounter(me, "arrests"); S.dropCounter(me, "calls"); assert.deepEqual(s.counters.map((c) => [c.id, Boolean(c.gone)]), [["arrests", true], ["fines", false]]); assert.deepEqual(s.links, {});
  assert.deepEqual(periodOf("week", new Date(2027, 0, 3, 5)).map((t) => new Date(t).getDate()), [28, 4]);
});

test("the cloud carries finished shifts from two computers and leaves the running one alone", () => {
  const settings = { ...DEFAULTS }, me = person(), was = copyOf(me, settings); S.shiftOf(me); assert.deepEqual(copyOf(me, settings), was, "an untouched journal is not in the copy");
  S.begin(me, 1000); S.finish(me, 2000); const last = copyOf(me, settings);
  const there = structuredClone(last); there.shift.done.push({ id: "x", from: 5000, to: 6000, counts: { calls: 2 } }); there.shift.counters[2].hotkey = "F5";
  S.begin(me, 7000); S.link(me, "b", "fines"); const all = merge(last, copyOf(me, settings), there);
  assert.ok(takeCopy(me, settings, all)); assert.equal(me.shift.done.length, 2); assert.equal(me.shift.from, 7000); assert.equal(me.shift.links.b, "fines"); assert.equal(me.shift.counters[2].hotkey, "", "the bind keeps its key");
  const { shift: _, ...old } = structuredClone(there); assert.equal(merge(last, copyOf(me, settings), old).shift.done.length, 2, "an older program does not take the journal away");
  assert.ok(takeCopy(me, settings, { ...old, shift: { counters: "no", done: [{ id: "__proto__" }, { id: "q", from: 9, to: 1 }], links: { z: "q" } } })); assert.deepEqual([me.shift.counters, me.shift.done, me.shift.links], [[], [], {}]);
});

const codes = (cap = "$20.000", jail = 40) => [
  { title: "Кримінально-процесуальний кодекс", now: ["1.1 Покарання: до 99 місяців."] },
  { title: "Кримінальний кодекс штату Quant", now: ["1.6 При сукупності злочинів покарання призначається не більше тієї статті, яка передбачає найсуворіше покарання.", "3.11 Особа, якщо вона визнає свою провину, отримує право на полегшення міри покарання до його половини.", "3.13.1. Обмеження права.", "Особи, передбачених статтями 4.1, 5.1, цього Кодексу, не підлягають звільненню під заставу.", "Для осіб із пріоритетом розшуку 1 застава становить від 5 000 до 15 000$.",
    "4.1 Вбивство.", "Пріоритет розшуку: 4", `Покарання: позбавлення волі до ${jail} місяців.`, "9.1 Речовини.", "Частина 1: Зберігання.", "Пріоритет розшуку: 1", "Покарання: до 10 місяців або кримінальний штраф $30 000."] },
  { title: "Адміністративний кодекс штату Quant", now: ["3.4 Обставини:", "При вчиненні особою двох або більше адміністративних правопорушень адміністративне покарання призначається за кожне вчинене правопорушення.", "7.3 Образа.", "Покарання: штраф до $20.000", "8.8 Інше.", "Покарання: конфіскація."] },
  { title: "Дорожній кодекс", now: ["1.2.6 На службовому транспорті штрафні санкції застосовуються в подвійному розмірі.", "1.5 Сума:", `1. Гранична сума штрафу за сукупність порушень неспроможна перевищувати суму ${cap}.`, "2.1 Швидкість.", "Санкції водію: $15.000"] },
];
test("the calculator takes its numbers and rules from the codes, and changes with them", () => {
  const data = readCodes(codes()), t = (ids, how) => totalOf(data, ids, how); assert.deepEqual(data.absent, []); assert.equal(data.articles.length, 5);
  const both = t(["КК 4.1", "КК 9.1 ч.1"]); assert.equal(both.months, 40); assert.deepEqual(both.bail, { held: ["КК 4.1"], n: "3.13.1" });
  const one = t(["КК 9.1 ч.1"], { half: true }); assert.equal(one.months, 5); assert.equal(one.fine, 0, "a criminal fine is not for an officer"); assert.deepEqual(one.bail, { from: 5000, to: 15000 });
  const road = t(["ДК 2.1", "АК 7.3"], { service: true }); assert.equal(road.fine, 40_000); assert.ok(road.upTo); assert.ok(road.why.some((w) => w.includes("(1.5)")));
  assert.deepEqual(t(["АК 8.8"]).unsaid, ["АК 8.8"]);
  const newer = readCodes(codes("$25.000", 60)); assert.equal(totalOf(newer, ["КК 4.1"]).months, 60); assert.equal(totalOf(newer, ["ДК 2.1"], { service: true }).fine, 25_000);
  assert.deepEqual(readCodes([]).absent, ["КК", "АК", "ДК"]);
  assert.deepEqual(findArticles(data.articles, "9,1кк").map((a) => a.id), ["КК 9.1 ч.1"]); assert.deepEqual(linesOf(both).slice(1), ["Статті: 4.1, 9.1 ч.1 КК.", "Строк: до 40 місяців."]);
});
