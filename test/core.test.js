import * as Shelf from "../src/shelf.js";
import { createHold, onePress } from "../src/over.js";
import { LIMITS, settingsFrom } from "../src/config.js";
import test from "node:test";
import assert from "node:assert/strict";
import { STARTER, choicesOf, choose, cleanBind, fill, missing, ownFolders, withoutRank, steps, untouched } from "../src/binds.js";
import { isChatKey, opensChat, byAltGr, createWatcher, hotkeyFrom, isGlobal, knownHotkey, writes } from "../src/hotkeys.js";
import { addBinds, fileName, fromFile, readBinds, toFile } from "../src/bindfile.js";
import { download, publicLink, theirHotkey } from "../src/protocol.js";
import { hasFresh, visibleNews } from "../src/news.js";
import { inOrder, moved, stand } from "../ui/order.js";
import { install, packed } from "../src/shop.js";
import { PLAIN, columns, isWorn, keepInterface, useInterface, wear } from "../ui/looks.js";
import { createPictures, kindOf, spot } from "../src/pictures.js";
import { openStore, spoiledLately } from "../src/store.js";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { hits, snippet, wordsOf } from "../ui/find.js";
import { compare, diff } from "../src/diff.js";
import * as L from "../src/laws.js";
import { DEFAULTS } from "../src/config.js";
import { copyOf, takeCopy } from "../src/copy.js";
import { neighbours, placed, readCode, settle, turnSet, working } from "../src/sets.js";
import { createSender } from "../src/sender.js";

const at = new Date(2026, 11, 5, 9, 7);
test("fills the profile, the time and any apostrophe", () => {
  assert.equal(fill("{ім’я}, {Жетон}, {час} {дата} {хтось}", { name: "Іван Коваль", badge: "77" }, at), "Іван Коваль, 77, 09:07 05.12.2026 {хтось}");
  assert.deepEqual(missing("{ім'я} {жетон} {час}", { badge: "7" }), ["ім'я"]);
  assert.equal(withoutRank("Вітаю, {посада} {ім'я}, жетон 7", "сержант $&"), "Вітаю, сержант $& {ім'я}, жетон 7");
  const gone = (t) => withoutRank(t);
  assert.deepEqual(["Вітаю, {посада} {ім'я}, жетон", "{посада}, {ім'я}", "Це {ім'я}, {Посада}.\nдалі", "{ім'я}, {посада}", "я {посада}, чую", "{посада}\nпривіт", "без"].map(gone),
    ["Вітаю, {ім'я}, жетон", "{ім'я}", "Це {ім'я}.\nдалі", "{ім'я}", "я чую", "\nпривіт", "без"]);
  assert.equal(cleanBind({ text: "Я {посада} {ім'я}" }).bind.text, "Я {ім'я}"); assert.ok(!STARTER.some((b) => /посада/.test(b.text)));
});
test("splits a bind into messages and pauses", () => {
  assert.deepEqual(steps("/me стоїть\n\n[пауза 1,5]\n  добре  "), [{ say: "/me стоїть" }, { wait: 1500 }, { say: "добре" }]);
});
test("takes any key or any two together, and names them the same in any order", () => {
  const name = (...codes) => hotkeyFrom(codes).hotkey;
  assert.equal(name("Digit1", "AltLeft"), "Alt+1"); assert.equal(name("Numpad7"), "num7"); assert.equal(name("KeyE"), "E"); assert.equal(name("ShiftLeft"), "Shift");
  assert.equal(name("KeyR", "KeyE"), "E+R"); assert.equal(name("KeyE", "KeyR"), "E+R"); assert.equal(name("Mouse4", "ControlRight"), "Ctrl+Mouse4"); assert.equal(name("Equal"), "=");
  for (const k of [["AltLeft", "F4"], ["MetaLeft"], ["Escape"], ["constructor"], ["KeyA", "KeyB", "KeyC"]]) assert.ok(hotkeyFrom(k).error, k.join());
  assert.ok(hotkeyFrom(["KeyE"], true).error); assert.equal(hotkeyFrom(["F9"], true).hotkey, "F9");
  assert.deepEqual(["Alt+1", "F5", "Ctrl+Shift+Q", "Shift+F5", "num1"].map(isGlobal), Array(5).fill(true));
  assert.deepEqual(["E", "E+R", "Shift+W", "Delete", "Alt", "Alt+Mouse4", "Alt+["].map(isGlobal), Array(7).fill(false));
  assert.equal(knownHotkey("Ctrl+Shift+Q"), "Ctrl+Shift+Q");
  for (const bad of ["E+E", "Escape", "x", "A+B+C+D", {}, null]) assert.equal(knownHotkey(bad), "");
});
test("watches for the keys Windows does not hold", () => {
  const keys = ["E", "E+R", "Q", "Alt", "Alt+1"]; let w, now = 0;
  const go = (...downs) => downs.map((d) => w.step(new Set(d ? d.split(" ") : []), keys, { chatKey: "T", now: ++now, sending: go.sending }));
  const fresh = () => { w = createWatcher(); go(""); };
  fresh(); assert.deepEqual(go("Q", "Q", ""), ["Q", "", ""], "fires once, at once");
  fresh(); assert.deepEqual(go("W", "W Q", "W"), ["", "Q", ""], "walking does not get in the way");
  fresh(); assert.deepEqual(go("E", "", "E", "E R", "R", ""), ["", "E", "", "E+R", "", ""], "half of a pair waits until it is let go");
  fresh(); assert.deepEqual(go("Alt", "Alt 1", "Alt", ""), ["", "Alt+1", "", ""]);
  fresh(); assert.deepEqual(go("T", "", "Q", "", "Enter", "", "Q"), ["", "", "", "", "", "", "Q"], "silent while the player writes");
  fresh(); go("T", ""); now += 60_000; assert.deepEqual(go("Q"), ["Q"], "a chat closed some other way does not silence it for good");
  w = createWatcher(); assert.deepEqual(go("Q", "", "Q"), ["", "", "Q"], "a key held while the game opens is not a press");
  fresh(); go.sending = true; assert.deepEqual(go("T", "Enter", "", "Q"), ["", "", "", "Q"], "its own typing opens no chat, and the bind can be stopped"); go.sending = false;
});
test("a set from the shop comes as one folder and never takes a busy key", () => {
  const mineBinds = [{ id: "a", folder: "Мої", title: "Моє", text: "х", hotkey: "Q", enter: true }];
  const set = { id: 7, title: "Патруль", binds: [{ title: "А", text: "/me раз", hotkey: "Q" }, { title: "Б", text: "/me два", hotkey: "E+R", enter: false }, { title: "В", text: "три", hotkey: "T" }, { title: "Г", text: "4", hotkey: "E+R" }, { title: "порожній", text: "[пауза 1]" }] };
  const opts = { taken: { Q: "«Моє»" }, chatKey: "T" }, one = install(mineBinds, set, opts);
  assert.deepEqual([one.added, one.lost, one.folder], [4, 3, "Патруль"]);
  assert.deepEqual(one.binds.map((b) => [b.folder, b.hotkey, b.enter]), [["Мої", "Q", true], ["Патруль", "", true], ["Патруль", "E+R", false], ["Патруль", "", true], ["Патруль", "", true]]);
  const two = install(one.binds, set, { ...opts, taken: { Q: "«Моє»", "E+R": "«Б»" } });
  assert.equal(two.binds.length, 5, "the second time it replaces its own copy"); assert.equal(two.binds[2].hotkey, "E+R");
  assert.deepEqual(packed(two.binds, ["Мої"]), [{ folder: "Мої", title: "Моє", text: "х", hotkey: "Q", enter: true }]);
});
test("binds go to a file and come back", () => {
  const binds = [{ id: "a", folder: "Мої", title: "Моє", text: "х", hotkey: "Q", enter: true, from: 7 }, { id: "b", folder: "Рація", title: "Б", text: "/me два", hotkey: "E+R", enter: false }];
  const opts = { taken: {}, chatKey: "T" }, file = toFile(binds), back = fromFile(`\uFEFF${file}`, [], opts);
  assert.deepEqual(back.binds.map(({ id, ...b }) => b), [{ folder: "Мої", title: "Моє", text: "х", hotkey: "Q", enter: true }, { folder: "Рація", title: "Б", text: "/me два", hotkey: "E+R", enter: false }]);
  const old = JSON.stringify({ app: "Dodatok", kind: "binds", version: 1, binds: [{ folder: "Мої", title: "Моє", text: "х", hotkey: "Q", enter: true }] }); assert.equal(fromFile(old, [], opts).added, 1, "files of earlier versions open");
  assert.ok(!file.includes("from")); assert.equal(JSON.parse(toFile(binds, "Рація")).sets.length, 1);
  const again = fromFile(file, binds, opts); assert.deepEqual([again.added, again.skipped, again.binds.length], [0, 2, 2], "nothing doubles");
  const busy = fromFile(JSON.stringify([{ text: "а", hotkey: "Q" }, { text: "б", hotkey: "T" }, { text: 5 }, null, { text: "в", hotkey: { x: 1 } }]), binds, { ...opts, taken: { Q: "«Моє»" } });
  assert.deepEqual([busy.added, busy.lost], [3, 2]);
  for (const bad of ["{", "null", "5", "{}", "[]", '{"binds":[{}]}', JSON.stringify(Array(501).fill({ text: "а" }))]) assert.ok(fromFile(bad, binds, opts).error, bad.slice(0, 20));
  assert.equal(fileName('A/B: "1"'), "Dodatok A B 1.protocol");
});
test("finds words, numbers and signs", () => {
  const at = (text, q) => hits(text, wordsOf(q)).map(([a, b]) => text.slice(a, b));
  assert.deepEqual(at("Штраф $5.000 або 5 000 доларів", "5000"), ["5.000", "5 000"]); assert.deepEqual(at("Штраф $5.000", "$5"), ["$5"]);
  assert.deepEqual(at("Стаття 18.2 і 8.2", "8.2"), ["8.2"]); assert.deepEqual(at("50% (п. 1)", "%"), ["%"]); assert.deepEqual(at("а.б*в", "*"), ["*"]);
  assert.deepEqual(at("Обов’язок ОФІЦЕРА", "офіцера обов'я"), ["Обов’я", "ОФІЦЕРА"]); assert.deepEqual(at("офіцер", "офіцер суд"), []);
  const cut = snippet(`${"слово ".repeat(60)}арешт ${"кінець ".repeat(40)}`, wordsOf("арешт"));
  assert.deepEqual(cut.filter(([h]) => h), [[true, "арешт"]]); assert.ok(cut.map(([, t]) => t).join("").length < 140);
  assert.equal(snippet("коротко про арешт", wordsOf("арешт")).map(([, t]) => t).join(""), "коротко про арешт");
});
test("checks a bind before saving", () => {
  assert.ok(cleanBind({ text: " \n[пауза 2]" }).error);
  assert.match(cleanBind({ text: "а", hotkey: "F5" }, { F5: "Рація" }).error, /Рація/);
  assert.deepEqual(cleanBind({ id: "1", text: "привіт" }).bind, { id: "1", title: "привіт", folder: "", text: "привіт", hotkey: "", enter: true });
  const keys = STARTER.map((b) => b.hotkey).filter(Boolean);
  assert.equal(new Set(keys).size, keys.length);
});

test("marks only the changed words", () => {
  assert.deepEqual(compare(["Стаття 1", "Штраф $5.000 або арешт.", "Кінець"], ["Стаття 1", "Штраф $7.000 або арешт.", "Кінець"]),
    [[["=", "Стаття 1"]], [["=", "Штраф $"], ["-", "5"], ["+", "7"], ["=", ".000 або арешт."]], [["=", "Кінець"]]]);
});
test("shows added and removed paragraphs whole", () => {
  assert.deepEqual(compare(["а", "старе слово"], ["а", "цілком інший рядок"]), [[["=", "а"]], [["+", "цілком інший рядок"]], [["-", "старе слово"]]]);
});
test("a comparison always gives back both texts", () => {
  let seed = 7; const rnd = (n) => (seed = (seed * 48271) % 2147483647) % n;
  for (let round = 0; round < 300; round++) {
    const make = () => Array.from({ length: rnd(9) }, () => Array.from({ length: 1 + rnd(6) }, () => "абвг"[rnd(4)] + rnd(3)).join(" "));
    const a = make(), b = make(), side = (skip) => compare(a, b).map((p) => p.filter(([k]) => k !== skip).map(([, v]) => v).join("")).filter(Boolean);
    assert.deepEqual(side("-"), b);
    assert.deepEqual(side("+").sort(), [...a].sort());
    assert.deepEqual(diff(a, b).filter(([k]) => k !== "+").map(([, v]) => v), a);
  }
});

const law = (id, ...text) => ({ id, title: `Кодекс ${id}`, url: "u", text });
test("the first reading marks nothing, a change stays marked until read", () => {
  const laws = L.emptyLaws();
  assert.equal(L.put(laws, law("1", "а", "б")), ""); L.finish(laws, ["1"], 10);
  assert.equal(L.read(laws, "1").changes, 0);
  assert.equal(L.put(laws, law("1", "а", "в"), 20), "changed");
  assert.equal(L.put(laws, law("1", "а", "в"), 30), "", "one change is announced once");
  assert.equal(L.list(laws)[0].kind, "changed");
  assert.equal(L.put(laws, law("1", "г", "в"), 40), "changed");
  assert.deepEqual(laws.topics["1"].seen, ["а", "б"], "compared with what was read, not with the last check");
  L.acknowledge(laws, "1");
  assert.equal(L.list(laws)[0].kind, ""); assert.equal(L.read(laws, "1").changes, 0);
});
test("a change that was taken back is no longer marked", () => {
  const laws = L.emptyLaws(); L.put(laws, law("1", "а")); L.finish(laws, ["1"]);
  L.put(laws, law("1", "б")); assert.equal(L.put(laws, law("1", "а")), ""); assert.equal(L.list(laws)[0].kind, "");
});
test("new and removed laws", () => {
  const laws = L.emptyLaws(); L.put(laws, law("1", "а")); L.finish(laws, ["1"]);
  assert.equal(L.put(laws, law("2", "б")), "new"); assert.equal(L.read(laws, "2").kind, "new");
  assert.deepEqual(L.finish(laws, ["2"]), [], "one miss is not enough");
  assert.deepEqual(L.finish(laws, ["2"]), ["Кодекс 1"]); assert.deepEqual(L.finish(laws, ["2"]), []);
  assert.equal(L.read(laws, "1").kind, "gone"); L.acknowledge(laws, "1"); assert.equal(laws.topics["1"], undefined);
  assert.throws(() => L.put(laws, law("2")));
  assert.deepEqual(laws.topics["2"].now, ["б"]);
});
test("searches every law", () => {
  const laws = L.emptyLaws(); L.put(laws, law("1", "Обов'язок офіцера", "інше")); 
  const r = L.search(laws, "обов’язок ОФІЦЕРА"); assert.equal(r.found[0].at, 0); assert.deepEqual([r.total, r.counts], [1, { 1: 1 }]); assert.equal(L.search(laws, "  ").total, 0);
});

function rig(over = {}) {
  const log = []; let clock = 0, game = true;
  const sender = createSender({ sleep: async (ms) => { clock += ms; await null; }, onState: (s) => log.push(["state", s.id, s.problem, s.done]), keyboard: {
    inGame: () => game, releaseModifiers: async () => {}, press: (k) => log.push(k), write: async (t) => { log.push(t); over.after?.(t, sender, (v) => (game = v)); },
  } });
  return { log, sender, clock: () => clock };
}
const set = { chatKey: "T", openDelay: 100, lineDelay: 1000 };
const bind = (id, text, enter = true) => ({ id, text, enter });
test("opens the chat, types and sends every line", async () => {
  const r = rig(); await r.sender.send(bind("1", "раз\nдва"), {}, set);
  assert.deepEqual(r.log.filter((x) => typeof x === "string"), ["T", "раз", "Enter", "T", "два", "Enter"]);
  assert.ok(r.clock() >= 1000 && r.clock() < 2000);
});
test("without Enter it leaves the text in the chat", async () => {
  const r = rig(); await r.sender.send(bind("1", "раз\nдва", false), {}, set);
  assert.deepEqual(r.log.filter((x) => typeof x === "string"), ["T", "раз"]);
});
test("stops when the game goes away and when the bind is pressed again", async () => {
  const a = rig({ after: (_, __, game) => game(false) });
  assert.match(await a.sender.send(bind("1", "раз\nдва"), {}, set), /зупинився/); assert.ok(!a.log.includes("два"));
  const b = rig({ after: (_, s) => void s.send(bind("1", "раз\nдва"), {}, set) });
  await b.sender.send(bind("1", "раз\nдва"), {}, set); assert.ok(!b.log.includes("два")); assert.equal(b.sender.running(), null);
});
test("says that a bind has gone only when all of it did", async () => {
  const ends = (r) => r.log.filter((x) => Array.isArray(x) && x[1] === null).map((x) => x[3]);
  const whole = rig(); await whole.sender.send(bind("1", "раз\nдва"), {}, set); assert.deepEqual(ends(whole), [true]);
  const left = rig(); await left.sender.send(bind("1", "раз", false), {}, set); assert.deepEqual(ends(left), [true]);
  const lost = rig({ after: (_, __, game) => game(false) }); await lost.sender.send(bind("1", "раз\nдва"), {}, set); assert.deepEqual(ends(lost), [false]);
  const stopped = rig({ after: (_, s) => s.stop() }); await stopped.sender.send(bind("1", "раз\nдва"), {}, set); assert.deepEqual(ends(stopped), [false]);
});
test("another bind takes the place of the running one", async () => {
  let second; const r = rig({ after: (t, s) => { if (t === "раз") second = s.send(bind("2", "інше"), {}, set); } });
  await r.sender.send(bind("1", "раз\nдва"), {}, set); await second;
  assert.ok(!r.log.includes("два")); assert.ok(r.log.includes("інше"));
});

test("each look remembers its changes, and a saved interface comes back whole", () => {
  const s = { ...PLAIN, look: "", size: 1, opacity: 1, text: 1, icons: 1, wall: "#123456", nav: "rail" };
  wear(s, "ember"); assert.equal(s.wall, "#123456", "choosing the same look again loses nothing");
  wear(s, "neon"); assert.deepEqual([s.look, s.wall, s.nav], ["neon", "", ""]);
  s.pen = "#ffffff"; s.text = 1.2; wear(s, "ember"); assert.deepEqual([s.wall, s.nav, s.pen], ["#123456", "rail", ""]);
  assert.equal(keepInterface(s, " Нічний "), "Нічний"); assert.equal(keepInterface(s, ""), "Жар 1"); assert.ok(isWorn(s, s.saved[0]));
  s.text = .9; wear(s, "day"); assert.ok(!isWorn(s, s.saved[0]));
  assert.ok(useInterface(s, "Нічний")); assert.deepEqual([s.look, s.wall, s.text], ["ember", "#123456", 1.2]); assert.ok(!useInterface(s, "нема"));
  keepInterface(s, "Нічний"); assert.equal(s.saved.length, 2);
  for (let i = 0; i < 10; i++) assert.ok(keepInterface(s, "")); assert.equal(keepInterface(s, "ще"), ""); assert.ok(keepInterface(s, "Нічний"));
});
test("what was saved is there after a restart, even when the file is spoiled", () => {
  const file = join(mkdtempSync(join(tmpdir(), "store-")), "a", "binder.json"), open = () => openStore(file, () => ({ settings: {} }));
  const one = open(); one.data.settings.look = "neon"; one.save();
  assert.equal(open().data.settings.look, "neon");
  writeFileSync(file, "\0\0\0"); const two = open(); assert.equal(two.data.settings.look, "neon"); two.save();
  assert.equal(open().data.settings.look, "neon");
  let trouble; writeFileSync(join(file, "../x"), ""); openStore(join(file, "../x/y.json"), () => ({}), (e) => (trouble = e)).save(); assert.ok(trouble);
});

test("sections keep the person's order, and a new one comes last", () => {
  const nav = [["binder"], ["laws"], ["fresh"]], ids = (l) => l.map(([id]) => id).join();
  assert.equal(ids(inOrder(nav)), "binder,laws,fresh"); assert.equal(ids(inOrder(nav, ["laws", "gone", "binder"])), "laws,binder,fresh");
  assert.deepEqual([moved([1, 2, 3], 0, 2), moved([1, 2, 3], 2, 0), moved([1, 2, 3], 0, 1)], [[2, 3, 1], [3, 1, 2], [2, 1, 3]]);
});
test("an entry taken away lights no lamp", () => {
  const all = ["3", "2", "1"].map((version) => ({ version })), seen = (hidden, read) => hasFresh(visibleNews(hidden, all), read, all);
  const calm = [{ version: "4", quiet: true }, ...all]; assert.deepEqual(visibleNews([], calm), all); for (const read of ["4", "3"]) assert.equal(hasFresh(visibleNews([], calm), read, calm), false, "a quiet version tells nobody"); assert.equal(hasFresh(visibleNews([], calm), "2", calm), true);
  assert.deepEqual([seen([], "3"), seen([], "2"), seen([], ""), seen(["3"], "3"), seen(["3"], "2"), seen(["3"], "1"), seen(["1", "2", "3"], "")], [false, true, true, false, false, true, false]);
});

test("only the categories a person made stay, and no bind is lost", () => {
  const b = (folder, title, from) => ({ folder, title, ...(from ? { from } : {}) }), names = (l) => ownFolders(l).map((x) => x.folder);
  assert.deepEqual(names([b("LSPD", "Кайданки"), b("Мої", "Щось"), b("Патруль", "А"), b("Рація", "Кайданки", 4)]), ["", "", "Патруль", "Рація"]);
  assert.deepEqual(names([b("LSPD", "Кайданки"), b("LSPD", "Моє"), b("Загальні", "Рація")]), ["LSPD", "LSPD", ""]);
  assert.ok(STARTER.every((x) => x.folder === ""));
});

test("the marks work in English too", () => {
  assert.equal(fill("{name}, {badge}", { name: "Ann", badge: "7" }), "Ann, 7"); assert.deepEqual(missing("{badge}", {}), ["жетон"]);
  assert.deepEqual(steps("a\n[pause 2]\nb")[1], { wait: 2000 });
});

test("a bind may show a picture instead of writing", async () => {
  const pics = createPictures(join(mkdtempSync(join(tmpdir(), "pics-")), "pictures")), png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
  const id = pics.put(png); assert.match(id, /^[0-9a-f]{32}\.png$/); assert.equal(pics.put(png), id); assert.ok(pics.has(id)); assert.deepEqual(pics.read(id), png);
  assert.equal(pics.put(Buffer.from("just words")), ""); assert.equal(pics.read("../binder.json"), null);
  for (const [head, kind] of [["GIF89a", "gif"], ["\xff\xd8\xff\xe0", "jpg"], ["RIFF0000WEBP", "webp"], ["BM", "bmp"], ["\0\0\0\x1cftypavif", "avif"], ["\0\0\0\x1cftypheic", ""], ["<?xml version='1.0'?>\n<svg xmlns=''/>", "svg"], ["<html>", ""]]) assert.equal(kindOf(Buffer.from(head, "latin1")), kind, head);
  assert.ok(cleanBind({ image: "" }).error); assert.ok(cleanBind({ image: "../../x.png" }).error);
  const { bind } = cleanBind({ image: id, title: "Карта", hotkey: "F6", place: 99, scale: 7, text: "зайве" });
  assert.deepEqual([bind.text, bind.place, bind.scale], ["", 4, 1]);
  const word = { folder: "", title: "Слово", text: "х", hotkey: "", enter: true };
  assert.equal(packed([{ ...bind, id: "1" }, word], [""]).length, 1, "pictures do not go to the shop");
  const other = createPictures(join(mkdtempSync(join(tmpdir(), "pics-")), "pictures")), file = toFile([{ ...bind, id: "1" }, word], "", pics), opts = { taken: {}, chatKey: "T", pictures: other };
  const come = async (f, have = []) => { const { list } = readBinds(f); for (const b of list) if (b.link) b.picture = await download(b.link, () => assert.fail("no network")); return addBinds(list, have, opts); };
  const got = await come(file); assert.equal(got.added, 2); assert.deepEqual([got.binds[0].image, got.binds[0].hotkey, got.binds[0].scale], [id, "F6", 1]); assert.ok(other.has(id));
  assert.equal((await come(file, got.binds)).skipped, 2); assert.equal(fromFile(JSON.stringify([{ text: "", picture: "AAAA" }, { text: "а" }]), [], opts).added, 1);
  assert.deepEqual(spot({ x: 100, y: 0, width: 1000, height: 600 }, 8, .5), { x: 600, y: 300, width: 500, height: 300 });
  other.tidy(id); assert.ok(other.has(id)); other.tidy("nothing"); assert.ok(!other.has(id));
});

test("a .bb file of another binder becomes our binds, and what cannot is named", () => {
  const key = (value) => ({ type: "key", payload: { value, mode: "", pause: "200" } }), say = (value) => ({ type: "text", payload: { value, speed: "", pause: "200" } }), wait = (value) => ({ type: "pause", payload: { value } });
  const bind = (o) => ({ name: "А", shortcut: ["Num1"], isCycle: false, ...o });
  const set = { id: "1", name: "Лікарня", color: "#333", triggers: [], binds: [
    bind({ actions: [key("F6"), say("/me раз"), key("Enter"), wait("250"), key("F6"), say("/do два\n"), key("Enter"), wait("4000"), key("F6"), say("/try три"), key("Enter")] }),
    bind({ name: "Б", shortcut: ["ctrl", "5"], actions: [key("F6"), say("/r ")] }),
    bind({ name: "В", shortcut: ["Чох"], isCycle: true, actions: [key("F6"), say("так"), key("Enter"), key("E"), { type: "mouse" }] }), bind({ actions: [key("E")] }), null] };
  const { list, left } = readBinds(JSON.stringify(set));
  assert.deepEqual(list, [{ folder: "Лікарня", title: "А", hotkey: "num1", text: "/me раз\n/do два\n[пауза 4]\n/try три", enter: true }, { folder: "Лікарня", title: "Б", hotkey: "Ctrl+5", text: "/r", enter: false }, { folder: "Лікарня", title: "В", hotkey: "", text: "так", enter: true }]);
  assert.deepEqual(left, ["дії невідомого виду: 1", "натискання інших клавіш: 1", "невідомі клавіші: 1", "повторення без зупинки: 1", "бінди без тексту: 2"]);
  assert.equal(readBinds(JSON.stringify([set, set])).list.length, 6);
  assert.equal(addBinds(list, [], { taken: {}, chatKey: "T" }).added, 3);
});

test("a .protocol file of another binder comes over whole, and what cannot is named", async () => {
  const item = (o) => ({ type: "bind", label: "А", text: "/me раз", hotkey: "", autoSend: true, trigger: "press", imageSrc: "", ...o });
  const file = JSON.stringify({ format: "protocol-binds", version: 1, triggers: [], sets: [{ name: "Патруль", items: [
    { type: "divider", label: "Основне", text: "" }, item({ schedulable: true, hotkey: "ctrl+5" }), item({ label: "Б", text: "до {?LSPD|FIB} | {|} кінець", autoSend: false, hotkey: "Fn+Q" }),
    { type: "divider", label: "Шпаргалки" }, { type: "cheat", label: "КК", hotkey: "PgUp", imageSrc: "https://i.example.com/a.png", cheatPosition: "top-left", cheatOpacity: 90 }, { type: "macro" }, null] }] });
  const { list, left } = readBinds(file);
  assert.deepEqual(list.map((b) => [b.folder, b.group, b.title, b.hotkey]), [["Патруль", "Основне", "А", "Ctrl+5"], ["Патруль", "Основне", "Б", ""], ["Патруль", "Шпаргалки", "КК", "PageUp"]]);
  assert.deepEqual([list[1].enter, list[2].place, list[2].opacity], [false, 0, 0.9]);
  assert.deepEqual(left, ["невідомі клавіші: 1", "записи невідомого виду: 2"]);
  const pics = createPictures(join(mkdtempSync(join(tmpdir(), "pics-")), "p")), opts = { taken: {}, chatKey: "T", pictures: pics };
  const some = addBinds(list, [], opts); assert.equal(some.added, 2, "a picture that did not come is not added");
  list[2].picture = Buffer.from("GIF89a..."); const more = addBinds(list, some.binds, opts); assert.deepEqual([more.added, more.skipped], [1, 2]);
  assert.deepEqual([more.binds[2].group, more.binds[2].opacity, more.binds[2].hotkey], ["Шпаргалки", 0.9, "PageUp"]);
  assert.deepEqual(readBinds(toFile(more.binds, "", pics)).list.map((b) => b.group), ["Основне", "Основне", "Шпаргалки"]);
  assert.deepEqual([more.binds[0].flags, more.binds[2].link], [["schedulable"], "https://i.example.com/a.png"]);
  const again = JSON.parse(toFile(more.binds, "", pics)), was = JSON.parse(file).sets[0].items;
  assert.deepEqual(again.sets[0].items.map((i) => [i.type, i.label]), was.slice(0, 5).map((i) => [i.type, i.label]));
  assert.deepEqual([again.format, again.version, again.triggers, again.sets[0].items[1].schedulable, again.sets[0].items[4].imageSrc, again.sets[0].items[4].hotkey, again.sets[0].items[4].cheatPosition, again.sets[0].items[4].cheatOpacity], ["protocol-binds", 1, [], true, "https://i.example.com/a.png", "PgUp", "top-left", 90]);
  for (const [theirs, ours] of [["Ins", "Insert"], ["Home", "Home"], ["PgDn", "PageDown"], ["Q+Ctrl", "Ctrl+Q"], ["Numpad 5", "num5"], ["Чох", ""]]) assert.equal(theirHotkey(theirs), ours, theirs);
  for (const bad of ["http://a.com/x", "https://127.0.0.1/x", "https://localhost/x", "https://router.lan/x", "https://[::1]/x", "https://a.com:8080/x", "https://u:p@a.com/x", "file:///c:/x", "nonsense", "https://2130706433/x"]) assert.equal(publicLink(bad), "", bad);
  assert.equal(publicLink("https://i.ibb.co/a/b.png"), "https://i.ibb.co/a/b.png");
  assert.equal(await download("https://127.0.0.1/x", () => assert.fail("must not ask")), null);
  assert.equal((await download("https://a.com/x", async () => new Response("GIF89a"))).toString(), "GIF89a");
  assert.equal(await download("https://a.com/x", async () => new Response("no", { status: 404 })), null);
});
test("a choice is made before sending, and the cursor goes where the text asks", async () => {
  const text = "/d to {?LSPD|FIB|EMS} о {?12|13}:{?00|15}"; assert.deepEqual(choicesOf(text), [["LSPD", "FIB", "EMS"], ["12", "13"], ["00", "15"]]);
  assert.equal(choose(text, [1, 1, 9]), "/d to FIB о 13:00"); assert.deepEqual(choicesOf("{час} {|}"), []);
  assert.deepEqual(steps("/do Вага: {|}г."), [{ say: "/do Вага: г.", back: 2 }]); assert.deepEqual(steps("кінець {|}"), [{ say: "кінець " }]);
  const r = rig(); await r.sender.send(bind("1", "Вага: {|}г.", false), {}, set);
  assert.deepEqual(r.log.filter((x) => typeof x === "string"), ["T", "Вага: г.", "Left", "Left"]);
});

test("sets with the same keys take turns, and a set brings its keys along", () => {
  const b = (id, folder, hotkey, group) => ({ id, folder, title: id, text: "х", hotkey, enter: true, ...group && { group } });
  const me = { binds: [b("a", "LSPD", "F5"), b("b", "BCSD", "F5"), b("c", "", "F7"), b("d", "EMS", "F7"), b("e", "FIB", "F8")] };
  assert.deepEqual(settle(me, ["BCSD", "EMS", "FIB", ""]), ["BCSD", "EMS"]); assert.deepEqual(working(me).map((x) => x.id), ["a", "c", "e"]);
  assert.deepEqual(turnSet(me, "BCSD", true), { gone: ["LSPD"], kept: [] }); assert.deepEqual(working(me).map((x) => x.id), ["b", "c", "e"]);
  assert.deepEqual(turnSet(me, "EMS", true), { gone: [], kept: ["F7"] }, "binds without a category cannot go off");
  assert.deepEqual(turnSet(me, "FIB", false).gone, []); assert.deepEqual(turnSet(me, "немає", false), { gone: [], kept: [] }); assert.deepEqual(me.off, ["LSPD", "FIB"]);
  assert.deepEqual(neighbours(me, "LSPD").map((x) => x.id), ["a"]); assert.deepEqual(neighbours(me, "BCSD").map((x) => x.id), ["b", "c", "d"]);
  const file = readBinds(toFile(me.binds)).list, busy = (folder) => folder ? {} : { F7: "«інше»" }, got = addBinds(file, [], { takenIn: busy, chatKey: "T" });
  assert.deepEqual(got.binds.map((x) => x.hotkey), ["F5", "F5", "", "F7", "F8"]); assert.equal(got.lost, 1); assert.deepEqual(got.folders, ["LSPD", "BCSD", "", "EMS", "FIB"]);
  const other = { binds: [], profile: {} }, settings = { ...DEFAULTS }; assert.ok(takeCopy(other, settings, copyOf(me, DEFAULTS)));
  assert.deepEqual(other.binds.map((x) => x.hotkey), me.binds.map((x) => x.hotkey)); assert.deepEqual(other.off, ["LSPD", "FIB"]);
});
test("a card takes the place and the heading of another one of its set", () => {
  const b = (id, folder, group) => ({ id, folder, ...group && { group } }), all = [b("1", "A", "x"), b("2", "A", "x"), b("9", "B"), b("3", "A", "y")], ids = (l) => l.map((x) => x.id).join("");
  assert.equal(ids(placed(all, "1", "3")), "2931"); assert.equal(placed(all, "1", "3").at(-1).group, "y"); assert.equal(ids(placed(all, "3", "1")), "3129");
  assert.equal(placed(all, "1", "9"), all); assert.equal(placed(all, "1", "1"), all); assert.equal(placed(all, "0", "1"), all);
  assert.equal(readCode(" 7k3m-dxoq "), "7K3MDX0Q"); for (const bad of ["", null, "7K3MDX9", "7K3MDX9QQ", "../admin1"]) assert.equal(readCode(bad), "");
});
test("only a bind that was sent whole asks for a picture of the screen", async () => {
  const sent = []; let front = true;
  const sender = createSender({ sleep: async () => {}, onSent: (b) => sent.push(b.id), keyboard: { inGame: () => front, releaseModifiers: async () => {}, press() {}, write: async () => {} } }), s = { chatKey: "T", openDelay: 0, lineDelay: 0 };
  await sender.send({ id: "1", text: "а", enter: true }, {}, s); await sender.send({ id: "2", text: "а", enter: false }, {}, s); front = false; await sender.send({ id: "3", text: "а", enter: true }, {}, s);
  assert.deepEqual(sent, ["1"]);
});

test("an odd last tile of the home page takes the whole row", () => {
  const tile = () => ({ style: {}, full: false, classList: { toggle(_, on) { this.on = on; } } }), of = (n) => { const all = Array.from({ length: n }, tile); stand(all); return all.map((x) => [x.style.order, x.classList.on]); };
  assert.deepEqual([of(3), of(2), of(0)], [[[1, false], [2, false], [3, true]], [[1, false], [2, false]], []]);
});

test("binds on Alt and on digits: the right Alt too, and Alt+Tab sends nothing", () => {
  assert.equal(hotkeyFrom(["ControlLeft", "AltRight", "Digit1"]).hotkey, "Alt+1"); assert.equal(hotkeyFrom(["ControlLeft", "AltRight"]).hotkey, "Alt"); assert.equal(hotkeyFrom(["Digit1"]).hotkey, "1"); assert.equal(hotkeyFrom(["AltLeft"]).hotkey, "Alt");
  const go = (keys, ...steps) => { const w = createWatcher(); let now = 0; w.step(new Set(), keys, { chatKey: "T", now }); return steps.map((s) => w.step(new Set(s.split(" ").filter(Boolean)), keys, { chatKey: "T", now: now += 20 })); };
  assert.deepEqual(go(["Alt", "1"], "Alt", "", "1", ""), ["", "Alt", "1", ""]);
  assert.deepEqual(go(["Alt"], "Alt", "Alt Tab", "Alt", ""), ["", "", "", ""]);
  assert.deepEqual(go(["Alt"], "W", "W Alt", "W"), ["", "", "Alt"], "while the player walks");
  assert.deepEqual(go(["Alt+1", "1"], "Ctrl Alt", "Ctrl Alt 1", ""), ["", "Alt+1", ""]);
  assert.equal(byAltGr("Alt+1", new Set(["Ctrl", "Alt", "1"])), true); assert.equal(byAltGr("Alt+1", new Set(["Alt", "1"])), false); assert.equal(byAltGr("1", new Set(["Ctrl", "Alt", "1"])), false);
});

test("with no pauses the lines go one after another, and a long pause ends when the bind is stopped", async () => {
  const r = rig(), quick = { ...set, openDelay: 0, lineDelay: 0 }; await r.sender.send(bind("1", "раз\nдва\nтри\nчотири"), {}, quick);
  assert.deepEqual(r.log.filter((x) => typeof x === "string"), ["раз", "два", "три", "чотири"].flatMap((t) => ["T", t, "Enter"])); assert.ok(r.clock() < 500, "the game still gets a frame or two");
  const slow = rig(), b = bind("1", "раз"), done = slow.sender.send(b, {}, { ...set, openDelay: 10_000 }); for (let i = 0; i < 8; i++) await null; slow.sender.stop(); await done;
  assert.deepEqual(slow.log.filter((x) => typeof x === "string"), ["T", "Enter"], "the open chat is closed"); assert.ok(slow.clock() < 9000);
});
test("the chat may open with any letter, digit or sign", () => {
  for (const k of ["T", "1", "/", "`", "]", "F6", "num0"]) assert.equal(isChatKey(k), true, k); for (const k of ["Enter", "Escape", "Alt", "Mouse4", "Up", "Space", "Ctrl+T", "t", "", null, ["T"]]) assert.equal(isChatKey(k), false, String(k));
  assert.equal(opensChat("F6", "F6"), true); assert.equal(opensChat("Alt+1", "1"), false); assert.equal(opensChat("1+Q", "1"), true); assert.equal(opensChat("", "T"), false);
});

test("one press leaves a single profile at work, and the key goes round them", async () => {
  const { clashes, isOn, nextSet, onlySet, settle, turnSet, wake, working } = await import("../src/sets.js");
  const me = { binds: ["", "LSPD", "BCSD", "EMS"].map((folder, i) => ({ id: String(i), folder, hotkey: i % 2 ? "F5" : "" })) }, on = () => working(me).map((b) => b.folder);
  assert.deepEqual([nextSet(me), clashes(me)], ["LSPD", ["F5"]], "all of them are on"); assert.equal(onlySet(me, "LSPD"), true); assert.deepEqual([on(), clashes(me)], [["LSPD"], []], "binds without a category fall silent too");
  const seen = []; for (let i = 0; i < 4; i++) { const to = nextSet(me); onlySet(me, to); seen.push(to); } assert.deepEqual(seen, ["BCSD", "EMS", "", "LSPD"]);
  assert.equal(onlySet(me, "Nope"), false); assert.deepEqual(on(), ["LSPD"]); assert.equal(onlySet(me, ""), true); assert.equal(on().length, 4);
  assert.equal(nextSet({ binds: [{ folder: "" }] }), null);
  onlySet(me, "LSPD"); me.binds.push({ id: "n", folder: "FIB", hotkey: "" }); assert.deepEqual(settle(me, ["FIB"]), []); assert.deepEqual(on(), ["LSPD"], "a new one waits while one works alone");
  assert.deepEqual(turnSet(me, "FIB", true), { gone: [], kept: [] }); assert.deepEqual([on(), isOn(me, "")], [["LSPD", "FIB"], false]);
  onlySet(me, "LSPD"); wake(me); assert.deepEqual(on(), ["LSPD"]); me.binds = me.binds.filter((b) => b.folder !== "LSPD"); wake(me); assert.equal(on().length, 4, "nobody is left with silent keys");
});

test("the size of the cards and the transparency are saved with an interface, and an old one goes on as it was", () => {
  const s = { ...PLAIN, look: "day", size: 1, opacity: 1, text: 1, icons: 1, card: 1.3, seeWall: .4, seeCards: .2 };
  keepInterface(s, "Скло"); s.saved.push({ ...PLAIN, name: "Давній", look: "day", size: 1, opacity: 1, text: 1, icons: 1 });
  assert.ok(useInterface(s, "Давній")); assert.deepEqual([s.card, s.seeWall, s.seeCards], [1, 1, 1]); assert.ok(isWorn(s, s.saved[1]));
  assert.ok(useInterface(s, "Скло")); assert.deepEqual([s.card, s.seeWall, s.seeCards], [1.3, .4, .2]); assert.ok(!isWorn(s, s.saved[1]));
  assert.deepEqual([.7, 1, 1.5].map((n) => columns("tiles", n)), [3, 2, 1]); assert.equal(columns("small", 1), 3); assert.equal(columns("rows", .7), 1);
  const kept = settingsFrom({}); assert.deepEqual([kept.card, kept.seeWall, kept.seeCards], [1, 1, 1], "everybody begins as before"); assert.ok(LIMITS.seeWall[0] > 0, "a wallpaper that is not there at all would let the mouse through");
});

test("a key that is held shows a picture once, and the next press hides it", () => {
  const press = onePress(); assert.ok(press("a", 1000)); for (let t = 1500; t < 4000; t += 33) assert.ok(!press("a", t));
  assert.ok(press("b", 1600), "another picture has its own count"); assert.ok(press("a", 5000));
});

test("a downloaded profile stays in its folder: out of the binder with the person's changes, and back again", () => {
  const b = (id, folder, hotkey = "", more) => ({ id, title: id, folder, hotkey, text: id, ...more }), me = { binds: [b("a", "LSPD", "F5", { from: 7 }), b("b", "LSPD", "F6", { from: 7 }), b("c", "EMS", "F5"), b("d", "")] };
  Shelf.adopt(me, 1); Shelf.adopt(me, 2); assert.deepEqual(Shelf.shelfList(me).map((s) => [s.id, s.title, s.from, s.count, s.inside]), [["shop:7", "LSPD", "shop", 2, 2]], "what came before the folder is found once");
  me.binds[0].text = "змінено"; assert.deepEqual(Shelf.takeOut(me, "shop:7"), ["a", "b"]); assert.deepEqual(me.binds.map((x) => x.id), ["c", "d"]); assert.equal(Shelf.shelfList(me)[0].inside, 0);
  const r = Shelf.bringBack(me, "shop:7", () => ({ F6: "планшет" })); assert.deepEqual([r.added, r.lost, r.folders], [2, 1, ["LSPD"]]);
  assert.equal(me.binds.find((x) => x.id === "a").text, "змінено"); assert.equal(me.binds.find((x) => x.id === "b").hotkey, "", "a key somebody else holds stays with them"); assert.equal(Shelf.bringBack(me, "shop:7", () => ({})).added, 0, "nothing twice");
  Shelf.workWith(me, r.folders); assert.deepEqual(me.off, ["", "EMS"]);
  Shelf.shelve(me, { id: "file:x", title: "x", from: "file", binds: [b("e", "X")], at: 3, more: true }); Shelf.shelve(me, { id: "file:x", title: "x", from: "file", binds: [b("f", "X")], at: 4, more: true }); assert.equal(Shelf.shelfList(me)[0].count, 2, "what the same file brings later joins it");
  Shelf.discard(me, "shop:7"); assert.equal(Shelf.shelfList(me).length, 1); assert.ok(me.binds.some((x) => x.id === "a"), "the binder keeps its binds");
});

test("a held key counts once, however long Windows repeats it, and a quick second press counts too", () => {
  let down = new Set(), now = 0; const hold = createHold(() => down, () => now), press = (k) => hold.press(k);
  down = new Set(["num1"]); assert.ok(press("num1")); for (; now < 4000; now += 33) { hold.look(); assert.ok(!press("num1")); }
  down = new Set(); hold.look(); down = new Set(["num1"]); assert.ok(press("num1"), "let go for a moment, so it is a new press");
  down = new Set(["Alt", "1"]); assert.ok(press("Alt+1")); down = new Set(["Alt"]); hold.look(); down = new Set(["Alt", "1"]); assert.ok(press("Alt+1"), "Alt stays down");
  down = new Set(); now = 10_000; assert.ok(press("F9")); now += 500; assert.ok(!press("F9"), "a key nobody sees on the keyboard is judged by the time"); now += 2000; assert.ok(press("F9"));
});

test("keys that write go back to an open chat, the others only keep silent", () => {
  assert.deepEqual(["num1", "Home", "Shift+num1", "Ctrl+V", "Ctrl+num1"].map(writes), Array(5).fill(true)); assert.deepEqual(["Alt+1", "F5", "Shift+F5", "G", "Mouse4"].map(writes), Array(5).fill(false));
});

test("whoever never had the binder has only what everybody gets", () => {
  const mine = () => STARTER.map((b, i) => ({ enter: true, ...b, id: String(i) })); assert.ok(untouched(mine()));
  const edited = mine(); edited[1].text += "!"; assert.ok(!untouched(edited)); assert.ok(!untouched(mine().slice(1))); assert.ok(!untouched([...mine(), { title: "Мій", text: "а", hotkey: "", folder: "" }])); assert.ok(!untouched([]));
});

test("odd names in braces stay as they are", () => {
  for (const t of ["{constructor}", "{toString}", "{__proto__}"]) { assert.equal(fill(t, {}), t); assert.deepEqual(missing(t, {}), []); }
});

test("what came by a code is remembered, and a running timer runs on, after a copy is put back", () => {
  const me = { binds: [["a", "code:ABCD2345"], ["b", 7], ["c", "code:<x>"]].map(([id, from]) => ({ id, title: id, folder: "", text: "т", hotkey: "", enter: true, from })), profile: {}, timers: [{ id: "t", title: "Т", seconds: 60, hotkey: "", end: 99 }, { id: "u", title: "У", seconds: 60, hotkey: "" }] };
  const copy = JSON.parse(JSON.stringify(copyOf(me, DEFAULTS))); assert.equal(copy.timers[0].end, undefined); assert.ok(takeCopy(me, { ...DEFAULTS }, copy));
  assert.deepEqual(me.binds.map((b) => b.from), ["code:ABCD2345", 7, undefined]); assert.deepEqual(me.timers.map((t) => t.end), [99, undefined]);
});

test("after a spoiled file nothing beside it is thrown away for a while", () => {
  const file = join(mkdtempSync(join(tmpdir(), "spoiled-")), "binder.json"); assert.equal(spoiledLately(file), false);
  writeFileSync(file, "{oops"); openStore(file, () => ({})); assert.equal(spoiledLately(file), true); assert.equal(spoiledLately(file, Date.now() + 31 * 86_400_000), false); assert.equal(spoiledLately(join(file, "../no/x.json")), false);
});

test("a section the forum did not open takes no topic away", () => {
  const laws = L.emptyLaws(), put = (id, from) => L.put(laws, { ...law(id, "а"), from }); put("1", "5"); put("2", "6"); put("3"); L.finish(laws, ["1", "2", "3"]);
  for (let i = 0; i < 3; i++) assert.deepEqual(L.finish(laws, ["2"], 1, ["5"]), []); for (let i = 0; i < 3; i++) assert.deepEqual(L.finish(laws, [], 1, ["home"]), []);
  L.finish(laws, ["1"], 1, []); assert.deepEqual(L.finish(laws, ["1"], 1, []).length, 2);
});

test("a profile of binds is deleted with all its binds and leaves nobody with silent keys", async () => {
  const { dropSet, isOn, onlySet } = await import("../src/sets.js");
  const me = { binds: [{ id: "a", folder: "LSPD" }, { id: "b", folder: "EMS" }, { id: "c", folder: "LSPD" }, { id: "d", folder: "" }] };
  onlySet(me, "LSPD");
  assert.deepEqual(dropSet(me, "LSPD").map((b) => b.id), ["a", "c"]);
  assert.deepEqual(me.binds.map((b) => b.id), ["b", "d"]);
  assert.ok(isOn(me, "") && isOn(me, "EMS"), "the only set at work is gone, so everything works");
  onlySet(me, "EMS"); me.off = [...me.off, "LSPD"]; me.binds.push({ id: "e", folder: "LSPD" }); dropSet(me, "LSPD");
  assert.ok(!me.off.includes("LSPD"), "a new profile with the same name starts switched on");
  assert.deepEqual(dropSet(me, ""), [], "binds without a profile are not deleted this way"); assert.deepEqual(dropSet(me, "нема"), []); assert.equal(me.binds.length, 2);
});

test("the only profile at work, deleted on the phone, does not leave the other keys silent", async () => {
  const { copyOf, takeCopy } = await import("../src/copy.js"), { working } = await import("../src/sets.js"), { DEFAULTS } = await import("../src/config.js");
  const settings = structuredClone(DEFAULTS), me = { profile: {}, binds: [{ id: "a", title: "А", text: "/me а", folder: "LSPD", hotkey: "" }, { id: "b", title: "Б", text: "/me б", folder: "EMS", hotkey: "" }], off: ["", "EMS"] };
  const data = copyOf(me, settings); data.binds = data.binds.filter((b) => b.folder !== "LSPD");
  assert.ok(takeCopy(me, settings, data)); assert.deepEqual(working(me).map((b) => b.id), ["b"]);
});

test("an announcement leaves the home page three days after it was read", async () => {
  const { noticeOf, NOTICE_STAYS } = await import("../src/notices.js"), day = 86_400_000, n = { id: 5, text: "Увага", at: 100 * day }, now = 101 * day;
  assert.equal(NOTICE_STAYS, 3 * day);
  assert.deepEqual(noticeOf(n, {}, now), { notice: n, told: null }, "unread, it waits on top");
  assert.deepEqual(noticeOf(n, {}, now + 9 * day), { notice: n, told: null }, "however long it takes");
  const me = { noticeRead: 5, noticeAt: now };
  assert.deepEqual(noticeOf(n, me, now + 3 * day - 1), { notice: null, told: n });
  assert.deepEqual(noticeOf(n, me, now + 3 * day), { notice: null, told: null });
  assert.equal(noticeOf(n, { noticeRead: 5 }, n.at + 4 * day).told, null, "read in an older version: three days from its own date");
  assert.deepEqual(noticeOf({ ...n, id: 4 }, me, now), { notice: null, told: null }, "the previous one does not come back when the newest is deleted");
  assert.deepEqual(noticeOf(undefined, me, now), { notice: null, told: null });
});
