import test from "node:test";
import { settingsFrom } from "../src/config.js";
import { createClip } from "../src/clip.js";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import * as Laws from "../src/laws.js";
import { DURING_BREAK, isFrozen, statusOf } from "../ui/pause.js";
import { codeOf, isCode, marksFor } from "../ui/codes.js";
import { isDue, isWeekDue, readElsewhere } from "../src/laws.js";
import { NEWS, shownAs } from "../src/news.js";
import { createSite, newSecret } from "../src/site.js";
import { ACTS, SERVER, SYSTEM, actOf, createJournal, movesOf, scrub } from "../src/journal.js";
import { EN } from "../ui/en.js";
import { linksIn, safeLink } from "../ui/links.js";
import { CORNERS, LISTS, LOOKS, NAVS } from "../ui/looks.js";
import { EVERY, LONGEST, createSchedule, minutes } from "../src/schedule.js";
import { WHEEL_MOST, spokeAt, spokeOf } from "../ui/wheel.js";
import { T, setLang } from "../ui/lang.js";
import { openStore } from "../src/store.js";
import { PENS, WALLS, contrast, inkOn, interfaceValue, penOn } from "../ui/looks.js";
import { openDoor } from "../src/doorway.js";
import { preview, vetted } from "../src/stranger.js";
import { startUpdates } from "../src/updates.js";
import { safeKey } from "../ui/keys.js";
import { risky } from "../ui/risky.js";
import { partOf } from "../ui/rules.js";
import { createPictures } from "../src/pictures.js";
import { copyOf, takeCopy } from "../src/copy.js";
import { merge, readOf, textPrint } from "../src/merge.js";
import { tilesOf } from "../ui/order.js";
import * as Rating from "../src/rating.js";
import { answerOf, partsFor } from "../src/explain.js";
import { PIECE, cardsIn, piecesOf, printOf, readyFor, tidyCards, topicsOf } from "../src/lore.js";
import { lock, nameOf, newKey, packOf, readKey, takePack, unlock } from "../src/move.js";
import { messagesOf } from "../src/lawchat.js";
import { createTimers } from "../src/timers.js";
import { DEFAULTS } from "../src/config.js";

test("this version is described in «Що нового?»", () => {
  const { version, build } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url)));
  assert.deepEqual([NEWS[0].version, NEWS[0].name, shownAs(version), shownAs("1.2.3")], [version, build.releaseInfo.releaseName, NEWS[0].name, "1.2.3"]); assert.match(NEWS[0].name, /^v\d+\.\d+\.\d+$/);
  for (const n of NEWS) assert.ok((n.quiet ? !n.title && !n.text : n.title && n.text) && /^\d{4}-\d\d-\d\d$/.test(n.at));
});

const json = (status, body) => new Response(JSON.stringify(body), { status });
const marta = { id: "7", name: "Марта", username: "m", avatar: "" };
test("waits for the person to agree on the site, through a lost connection too", async () => {
  const answers = [() => json(401, {}), () => { throw new TypeError("fetch failed"); }, () => json(200, marta)], secret = newSecret();
  const site = createSite({ url: "https://s.test", fetch: async (url, o) => { assert.equal(url, "https://s.test/binder/me"); assert.equal(o.headers.authorization, `Bearer ${secret}`); return answers.shift()(); } });
  assert.deepEqual(await site.wait(secret, { signal: new AbortController().signal, every: 1 }), marta);
  assert.ok(!site.page(secret, 5123).includes(secret)); assert.match(site.page(secret, 5123), /\?key=[\w-]{43}&port=5123$/);
});
test("only the site's own no signs a person out", async () => {
  const who = (fetch) => createSite({ url: "https://s.test", fetch }).who("x");
  assert.equal(await who(async () => json(401, {})), null);
  await assert.rejects(who(async () => new Response("<html>Are you human?</html>", { status: 401 })), /before the site/);
  for (const status of [303, 404, 503]) await assert.rejects(who(async () => new Response(null, { status })));
  assert.equal((await who(async () => json(200, { ...marta, avatar: "https://evil.test/x.png" }))).avatar, "");
  const cdn = "https://cdn.discordapp.com/", look = { avatar: `${cdn}a.webp`, moving: `${cdn}a.webp?animated=true`, frame: { src: `${cdn}f.png`, still: `${cdn}g.png` } };
  assert.deepEqual(await who(async () => json(200, { ...marta, ...look })), { ...marta, ...look }, "the moving photo and the frame come along");
  assert.deepEqual(await who(async () => json(200, { ...marta, moving: "https://evil.test/x", frame: { src: "https://evil.test/y" } })), marta);
});
test("a closed program says why, and only the administrator is one", async () => {
  const who = (code, body) => createSite({ url: "https://s.test", version: "1.3.0", using: () => true, fetch: async (_, o) => { assert.deepEqual([o.headers["x-dodatok"], o.headers["x-dodatok-use"]], ["1.3.0", "1"]); return json(code, body); } }).who("x");
  assert.deepEqual(await who(401, { error: "blocked", reason: "Спам" }), { blocked: "Спам" }); assert.equal(await who(401, { error: "not connected" }), null);
  const u = { id: "1", name: "Б", username: "b", avatar: "" };
  assert.deepEqual(await who(200, { ...u, admin: true, ideas: 3 }), { ...u, admin: true, ideas: 3, rates: 0, sets: 0 }); assert.deepEqual((await who(200, { ...u, judged: [{ title: "Патруль", reason: "Ні", at: 5, more: 1 }] })).judged, [{ title: "Патруль", reason: "Ні", at: 5 }]); assert.deepEqual(await who(200, { ...u, admin: "yes", ideas: 3 }), u);
});
test("gives up when cancelled or too late", async () => {
  const site = createSite({ url: "https://s.test", fetch: async () => json(401, {}) }), stop = new AbortController();
  setTimeout(() => stop.abort(), 20); assert.equal(await site.wait("x", { signal: stop.signal }), null);
  await assert.rejects(site.wait("x", { signal: new AbortController().signal, every: 1, until: Date.now() + 10 }), /Час/);
});
test("keeps data and comes back from the spare copy when the file is broken", () => {
  const dir = mkdtempSync(join(tmpdir(), "b-")), file = join(dir, "x.json");
  const s = openStore(file, () => ({ a: 1 })); s.data.a = 2; s.save(); assert.equal(openStore(file, () => ({ a: 1 })).data.a, 2);
  writeFileSync(file, "{oops"); assert.equal(openStore(file, () => ({ a: 1 })).data.a, 2); assert.ok(readdirSync(dir).some((f) => f.includes("broken")));
});

test("the interface keeps only values that make sense, and text stays readable on any wallpaper", () => {
  assert.equal(interfaceValue("wall", "#AABBCC"), "#aabbcc");
  assert.equal(interfaceValue("wall", ""), "");
  for (const [k, v] of [["wall", "red;}"], ["font", "constructor"], ["nav", "top"], ["look", "none"], ["look", ""], ["other", "x"]]) assert.equal(interfaceValue(k, v), undefined);
  for (const wall of [...WALLS, "#808080", "#ff0000", "#777777"]) {
    assert.ok(contrast(inkOn(wall), wall) >= 4, wall);
    for (const pen of PENS) assert.ok(contrast(penOn(pen, wall), wall) >= 3, `${pen} on ${wall}`);
  }
});

test("every text has its English, with the same places for values", () => {
  const dirs = ["../src/", "../ui/"], keys = NEWS.filter((n) => !n.quiet).flatMap((n) => [n.title, n.text]);
  for (const list of [LOOKS.map((l) => l.name), Object.values(NAVS), Object.values(LISTS), Object.values(CORNERS), Object.values(ACTS), Object.values(SYSTEM), SERVER, ["Інше"]]) keys.push(...list);
  for (const dir of dirs) for (const f of readdirSync(new URL(dir, import.meta.url))) {
    if (!f.endsWith(".js") || f === "en.js" || f === "lang.js") continue;
    const source = readFileSync(new URL(dir + f, import.meta.url), "utf8");
    for (const [, text] of source.matchAll(/\bT\(("(?:[^"\\]|\\.)*")\)/g)) keys.push(JSON.parse(text));
    // In a template the values may hold templates of their own, so the braces are counted.
    for (const { index } of source.matchAll(/\bT`/g)) {
      let key = "", i = index + 2;
      while (source[i] !== "`") {
        if (source.startsWith("${", i)) { let deep = 1; i += 2; while (deep) { if (source[i] === "{") deep++; if (source[i] === "}") deep--; i++; } key += "{}"; }
        else key += source[i++];
      }
      keys.push(key);
    }
  }
  assert.ok(keys.length > 300);
  assert.deepEqual(keys.filter((k) => !Object.hasOwn(EN, k)), []);
  for (const [k, v] of Object.entries(EN)) { assert.equal(v.split("{}").length, k.split("{}").length, k); assert.ok(!/[а-яіїєґ]/i.test(v.replace("“Підключити”", "")), v); }
  setLang("en"); assert.equal(T`Версія ${"2"}`, "Version 2"); assert.equal(T("Зберегти"), "Save"); setLang("uk"); assert.equal(T`Версія ${"2"}`, "Версія 2");
});
test("the laws are read once a day, at 00:01 in Kyiv", () => {
  const at = (s) => Date.parse(s);
  assert.ok(isDue(0)); assert.ok(!isDue(at("2026-12-26T00:01:05+02:00"), at("2026-12-26T23:59:00+02:00")));
  assert.ok(!isDue(at("2026-12-26T12:00:00+02:00"), at("2026-12-27T00:00:59+02:00"))); assert.ok(isDue(at("2026-12-26T12:00:00+02:00"), at("2026-12-27T00:01:00+02:00")));
  assert.ok(isDue(at("2026-07-01T23:50:00+03:00"), at("2026-07-02T00:01:00+03:00")));
});

test("the journal keeps entries until the site takes them, and the acts of one person never go under another name", async () => {
  let who = "1", now = 1e12, answer = { error: "offline" }, saved = 0; const sent = [], store = { data: {}, save: () => saved++ };
  const j = createJournal({ store, person: () => who, clock: () => now, send: async (e) => { if (!answer.error) sent.push(...e); return answer; } });
  await j.flush();
  j.sys("start", "Windows 11"); j.act("page", "Біндер"); j.act("nonsense");
  for (const v of ["1", "1.1", "1.2"]) { now += 1000; j.act("setting", `розмір шрифту: ${v}`); }
  j.act("setting", "прозорість: 1"); for (let i = 0; i < 5; i++) j.sys("error", "site: fetch failed");
  await j.flush(); assert.equal(store.data.waiting.length, 5);
  who = "2"; answer = {}; await j.flush();
  assert.deepEqual(sent.map((e) => e.what), [SYSTEM.start, SYSTEM.error]); assert.equal(store.data.waiting.length, 3);
  who = "1"; await j.flush(); assert.deepEqual(sent.slice(2).map((e) => e.detail), ["Біндер", "розмір шрифту: 1.2", "прозорість: 1"]); assert.deepEqual(Object.keys(sent[2]), ["kind", "at", "what", "detail"]);
  who = null; j.act("page", "Біндер"); assert.equal(store.data.waiting.length, 0); j.save(); assert.ok(saved);
  who = "1"; for (let i = 0; i < 2100; i++) j.act("fire", String(i)); assert.equal(store.data.waiting.length, 2000); await j.flush(); assert.equal(store.data.waiting.length, 0); j.save();
});
test("the journal names acts, without texts of binds, the profile or ideas", () => {
  const binds = [{ id: "a", title: "Привітання", text: "ТАЄМНИЦЯ" }], ctx = { binds, titleOf: () => "Кодекс" };
  assert.deepEqual(actOf("deleteBind", ["a"], ctx), ["bindDrop", "«Привітання»"]); assert.deepEqual(actOf("set", ["look", "neon"], ctx), ["setting", "вигляд: Неон"]); assert.equal(actOf("set", ["nonsense", 1], ctx), undefined);
  assert.deepEqual(actOf("saveBind", [{ title: "Нове", hotkey: "F5", text: "ТАЄМНИЦЯ" }], ctx), ["bindNew", "«Нове», клавіша F5"]);
  for (const call of [["saveProfile", { name: "ТАЄМНИЦЯ" }], ["idea", "ТАЄМНИЦЯ"], ["shopShare", { title: "x", faction: "EMS", about: "ТАЄМНИЦЯ" }], ["saveBind", { ...binds[0] }], ["hotkey", ["KeyA"]], ["view", "main", {}]]) assert.ok(!JSON.stringify(actOf(call[0], call.slice(1), ctx) ?? "").includes("ТАЄМНИЦЯ"));
  const before = { page: "laws", books: { laws: { law: "1", query: "" } } };
  assert.deepEqual(movesOf(before, before), []); assert.deepEqual(movesOf(before, { page: "binder", news: true, books: before.books }), [["page", "Що нового?"]]);
  assert.deepEqual(movesOf(before, { page: "laws", edit: { text: "ТАЄМНИЦЯ" }, books: { laws: { law: "2", query: "арешт" } } }, () => "Кодекс"), [["law", "«Кодекс»"], ["search", "Законодавча база: арешт"]]);
  assert.equal(scrub("ENOENT C:\\Users\\Іван Коваль\\x".replace(" Коваль", "")), "ENOENT ~\\x");
});
test("the rules are read once a week, from Monday 00:01 in Kyiv", () => {
  const due = (a, b) => isWeekDue(Date.parse(a), Date.parse(b));
  assert.ok(isWeekDue(0)); assert.ok(!due("2026-12-21T00:01:05+02:00", "2026-12-28T00:00:59+02:00")); assert.ok(due("2026-12-27T23:50:00+02:00", "2026-12-28T00:01:00+02:00")); assert.ok(due("2026-12-22T10:00:00+02:00", "2027-01-05T10:00:00+02:00"));
});
test("the site says which sections are closed and what everybody should read", async () => {
  const who = (body) => createSite({ url: "https://s.test", fetch: async () => json(200, { ...marta, ...body }) }).who("x");
  assert.deepEqual(await who({ closed: ["binder"], notice: { id: 3, text: "Увага", at: 5 } }), { ...marta, closed: ["binder"], notice: { id: 3, text: "Увага", at: 5 } });
  assert.deepEqual(await who({ closed: "binder", notice: { id: 3 } }), marta);
  assert.deepEqual(await who({ pause: true, tester: true }), { ...marta, pause: true, tester: true }); assert.deepEqual(await who({ pause: 1, tester: "так" }), marta);
});

test("a scheduled bind goes at once and then every few minutes, but never while the player is busy", async () => {
  let now = 0, free = true; const sent = [], s = createSchedule({ ready: () => free, send: async (id) => sent.push([id, now]), clock: () => now });
  s.start("a", 10); await s.tick(); await s.tick(); assert.deepEqual(sent, [["a", 0]]);
  now = 9 * 60_000; await s.tick(); assert.equal(sent.length, 1);
  free = false; now = 35 * 60_000; await s.tick(); assert.equal(sent.length, 1); free = true; await s.tick(); await s.tick();
  assert.deepEqual(sent[1], ["a", now], "what was missed goes once"); assert.equal(s.list().a, now + 10 * 60_000);
  s.stop("a"); now *= 9; await s.tick(); assert.equal(sent.length, 2);
  assert.deepEqual([minutes(0), minutes("x"), minutes(5.4), minutes(999)], [EVERY, EVERY, 5, LONGEST]);
});
test("the wheel gives the bind the mouse points at", () => {
  for (const n of [1, 2, 5, WHEEL_MOST]) for (let i = 0; i < n; i++) { const { x, y } = spokeAt(i, n); assert.equal(spokeOf(x, y, n), i); assert.equal(spokeOf(x * .4, y * .4, n), i); }
  assert.equal(spokeOf(3, -3, 5), -1); assert.equal(spokeOf(100, 0, 0), -1);
});

test("the browser brings the ticket only to this computer, and nothing else opens the door", async () => {
  const got = [], door = await openDoor(async (t) => { got.push(t); return t.startsWith("b") ? { error: "old" } : {}; }), url = `http://127.0.0.1:${door.port}`, ticket = "a".repeat(43);
  try {
    const { get } = await import("node:http"), host = (name) => new Promise((done) => get(`${url}/done?ticket=${ticket}`, { headers: { host: name } }, (r) => { r.resume(); done(r.statusCode); }));
    for (const path of ["/", "/done", "/done?ticket=x", `/other?ticket=${ticket}`]) assert.equal((await fetch(url + path)).status, 404, path);
    assert.equal((await fetch(`${url}/done?ticket=${ticket}`, { method: "POST" })).status, 404); assert.equal(await host(`evil.test:${door.port}`), 404); assert.deepEqual(got, []);
    assert.match(await (await fetch(`${url}/done?ticket=${ticket}`)).text(), /підключено/); assert.equal((await fetch(`${url}/done?ticket=${"b".repeat(43)}`)).status, 400); assert.equal(got.length, 2);
  } finally { door.close(); }
});
test("other people's binds get no key without a word, and never one the player lives on", () => {
  for (const k of ["W", "Shift", "Space", "Shift+W", "E+R", "Enter", "Up"]) assert.equal(safeKey(k), false, k);
  for (const k of ["5", "Alt", "Alt+5", "F5", "num1", "Insert", "PageDown", "Ctrl+5", "Alt+Q", "Shift+F2", "Mouse4"]) assert.equal(safeKey(k), true, k);
  const list = [{ text: "а", hotkey: "W" }, { text: "б", hotkey: "F5" }, { text: "в" }, null];
  assert.deepEqual(vetted(list, true), { binds: [{ text: "а", hotkey: "" }, list[1], list[2], null], bare: 1 }); assert.deepEqual(vetted(list, false).binds.map((b) => b?.hotkey), ["", "", undefined, undefined]);
  for (const l of ["/pay 5 1000", " /Transfer", "{?/me|/pay 1}", "/meow", "\u200b/pay", "{|}/pay"]) assert.equal(risky(l), true, l);
  for (const l of ["/me каже", "/do Двері", "привіт", "10/10", "https://a.b", "{?/me|/do} х"]) assert.equal(risky(l), false, l);
  assert.deepEqual(preview([{ title: "К", link: "https://i.a.com/x.png", hotkey: "Insert" }, 5])[0], { title: "К", folder: "", text: "", hotkey: "Insert", keeps: true, picture: true, host: "i.a.com" });
});
test("the rules of the server fall into four parts by their titles", () => {
  for (const [title, part] of [["Загальні правила", "general"], ["Правила крайм організацій", "crime"], ["Правила пограбування банку", "crime"], ["Правила викрадення держ. службовців", "crime"], ["Правила державних структур", "state"], ["Загальні правила держ. структур", "state"], ["Правила LSPD", "state"], ["Правила Discord", "other"], ["Правила торгівлі", "other"], ["Організація заходів", "other"]]) assert.equal(partOf(title), part, title);
});
test("nothing is installed with the rights of a Windows administrator", () => { assert.equal(startUpdates({ packaged: true, elevated: true, busyAt: Date.now, onState() {}, beforeInstall() {} }).state.status, "elevated"); });

test("an article goes to the chat as words, never as a command", () => {
  assert.deepEqual(messagesOf("Стаття 1.\n\n Текст"), ["Стаття 1. Текст"]); assert.deepEqual(messagesOf(" \n"), []); assert.equal(messagesOf("слово ".repeat(400)), null);
  assert.deepEqual(messagesOf("//pay 5"), ["pay 5"]); assert.deepEqual(messagesOf("\u200b/pay {ім'я} {|} [пауза 5]"), ["pay (ім'я) (|) (пауза 5)"]);
  const long = messagesOf(`${"а".repeat(118)} /pay 5 /tp ${"б".repeat(300)}/x`); assert.ok(long.every((m) => m.length <= 120 && !m.startsWith("/")), long.join("|"));
  assert.ok(messagesOf(`${"/".repeat(3)}${"в".repeat(120)}/quit`).every((m) => !m.startsWith("/")));
});
test("a timer ends at its moment, and one that ran out while the program was closed is told once", () => {
  let now = 1000; const ended = [], all = [{ id: "a", title: "А", seconds: 10 }, { id: "b", title: "Б", seconds: 5, end: 500 }];
  const t = createTimers({ list: () => all, onEnd: (x, late) => ended.push([x.id, late]), onChange() {}, clock: () => now });
  t.tick(); assert.deepEqual(ended, [["b", 500]]); t.toggle("a"); assert.equal(all[0].end, 11_000); now = 10_999; t.tick(); assert.equal(ended.length, 1); now = 11_000; t.tick(); t.tick(); assert.deepEqual(ended[1], ["a", 0]); assert.equal(t.shown().at(-1).end, 0);
  now += 8001; t.tick(); assert.deepEqual(t.shown(), []); t.toggle("a"); t.toggle("a"); assert.equal(all[0].end, undefined);
});
test("the copy brings everything back, and nothing senseless comes with it", () => {
  const me = { binds: [{ id: "1", title: "А", folder: "", text: "привіт", hotkey: "F5", enter: true }, { id: "2", title: "К", folder: "", text: "", image: "x", hotkey: "F6" }], profile: { name: "І", badge: "7" }, notes: [{ id: "n", text: "справа", at: 5 }], stars: [{ book: "laws", id: "153", text: "Стаття" }], timers: [{ id: "t", title: "Т", seconds: 60, hotkey: "F7", end: 9 }] }, settings = { ...DEFAULTS, look: "day", text: 1.2 };
  const copy = JSON.parse(JSON.stringify(copyOf(me, settings))); assert.equal(copy.binds.length, 1); assert.ok(!("end" in copy.timers[0]) && !("games" in copy.settings));
  const other = { binds: [{ id: "9", title: "Моє фото", image: "y", hotkey: "F5" }], profile: {} }, there = { ...DEFAULTS }; assert.equal(takeCopy(other, there, copy), true);
  assert.deepEqual([other.binds.map((b) => [b.title, b.hotkey]), other.profile, other.notes, other.stars, other.timers.map((t) => t.hotkey), there.look, there.text], [[["А", ""], ["Моє фото", "F5"]], me.profile, me.notes, me.stars, ["F7"], "day", 1.2]);
  takeCopy(other, there, { ...copy, settings: { ...copy.settings, chatKey: ["T"] } }); assert.equal(typeof there.chatKey, "string");
  const before = structuredClone(there); for (const bad of [null, {}, { v: 2, binds: [] }, { v: 1 }]) assert.equal(takeCopy(other, there, bad), false); assert.deepEqual(there, before);
  takeCopy(other, there, { v: 1, binds: [{ text: "" }, 5, { text: "ок", hotkey: "Nope" }], settings: { size: 99, look: "x", wall: "url(x)", showKey: "", order: [1, "laws"], own: { day: { wall: "red" } }, saved: [{ name: "a", look: "zzz" }] }, timers: [{ seconds: -1 }], stars: [{ book: "__proto__" }] });
  assert.deepEqual([other.binds.filter((b) => !b.image).map((b) => [b.text, b.hotkey]), there.size, there.look, there.wall, there.showKey, there.order, there.own.day.wall, there.saved, other.timers, other.stars], [[["ок", ""]], 1.4, "day", "", before.showKey, ["laws"], "", [], [], []]);
});
test("the clipboard goes back as it was, and copied files are left alone", async () => {
  class Item { constructor(parts) { this.parts = parts; this.types = Object.keys(parts); } async getType(t) { return this.parts[t]; } }
  let now = [];
  const clip = createClip({ read: async () => now, readText: async () => now[0]?.parts["text/plain"] ?? "", writeText: async (t) => { now = [new Item({ "text/plain": t })]; }, write: async (items) => { now = items; }, clear: () => { now = []; } }, Item);
  for (const was of [[], [new Item({ "text/plain": "моє", "text/html": "<b>моє</b>" })], [new Item({ "image/png": "картинка" })]]) { now = was; const back = await clip.keep(); await clip.writeText("бінд"); await back(); assert.deepEqual(now, was); }
  now = [new Item({ "text/uri-list": "файл", "text/plain": "файл" })]; assert.equal(await clip.keep(), null);
  const raw = { files: () => true, keep: async () => "files" }; assert.equal(await createClip({}, Item, raw).keep(), "files", "Windows keeps copied files itself");
});
test("the interface of the owner is the first one people see, and nobody loses their own", () => {
  const seen = (s) => { const { look, corners, text } = settingsFrom(s); return [look, corners, text]; }, first = ["pine", "soft", 0.95];
  assert.deepEqual([seen(), seen({ look: "", corners: "", text: 1 })], [first, first]);
  assert.deepEqual([seen({ look: "day", corners: "", text: 1 }), seen({ look: "", corners: "", text: 1.2 })], [["day", "", 1], ["", "", 1.2]]);
  assert.deepEqual([{}, { tiles: ["notes"] }, { order: ["rules"], tiles: [] }].map((s) => tilesOf(s)[0]), ["binder", "notes", undefined]);
  const fill = (s) => settingsFrom(s).hintsFill; assert.deepEqual([fill(), fill({ hintsFill: .15 }), fill({ hintsFill: .5 }), fill({ ...settingsFrom({}), hintsFill: .15 })], [0, 0, .5, .15]);
  const back = settingsFrom({}); takeCopy({ binds: [] }, back, { v: 1, binds: [], settings: { hintsFill: .15 } }); assert.equal(back.hintsFill, 0);
});

test("a key carries settings, binds and profile, and only the right key opens them", () => {
  const key = newKey(), all = { binds: true, profile: true, settings: true }; assert.match(key, /^(?:[0-9A-HJKMNP-TV-Z]{5}-?){4}$/); assert.notEqual(newKey(), key);
  assert.equal(readKey(` ${key.toLowerCase().replaceAll("-", " ")} `), readKey(key)); assert.equal(nameOf(readKey(key)), nameOf(key)); assert.match(nameOf(key), /^[\w-]{43}$/);
  for (const bad of ["", null, key.slice(1), `${key}A`, "U".repeat(20)]) assert.equal(readKey(bad), "");
  const me = { binds: [{ id: "1", title: "А", folder: "", text: "/me привіт", hotkey: "F5", enter: true }], profile: { name: "І", badge: "7" }, notes: [{ id: "n", text: "таємне", at: 1 }] }, pack = packOf(me, { ...DEFAULTS, showKey: "F8", look: "day" });
  assert.ok(!JSON.stringify(pack).includes("таємне"));
  const locked = lock(key, pack); assert.deepEqual(unlock(key, locked), JSON.parse(JSON.stringify(pack))); assert.equal(unlock(newKey(), locked), null); assert.equal(unlock(key, `${locked.slice(0, 50)}${locked[50] === "A" ? "B" : "A"}${locked.slice(51)}`), null); assert.equal(unlock(key, undefined), null);
  const make = () => [{ binds: [{ id: "8", title: "Б", text: "б", hotkey: "" }, { id: "9", title: "Фото", image: "y", hotkey: "" }], profile: { name: "Ц", badge: "1" }, notes: [{ id: "m", text: "моє", at: 2 }] }, { ...DEFAULTS }];
  const [own, there] = make(), before = packOf(own, there); assert.equal(takePack(own, there, unlock(key, locked), all), true);
  assert.deepEqual([own.binds.map((b) => [b.title, b.hotkey]), own.profile.name, own.notes[0].text, there.look, there.showKey], [[["А", "F5"], ["Фото", ""]], "І", "моє", "day", "F8"]);
  takePack(own, there, before, all); assert.deepEqual([own.binds.map((b) => b.title), own.profile.name, there.look, there.showKey], [["Б", "Фото"], "Ц", DEFAULTS.look, DEFAULTS.showKey]);
  const [friend, theirs] = make(); takePack(friend, theirs, { ...pack, binds: [{ text: "x", hotkey: "W" }, { text: "y", hotkey: "F7" }] }, { binds: true, settings: true }, false);
  assert.deepEqual([friend.binds.map((b) => b.hotkey), friend.profile.name, theirs.look, theirs.showKey], [["", "F7", ""], "Ц", "day", DEFAULTS.showKey]);
  assert.equal(takePack(friend, theirs, { v: 2, binds: [] }, all), false);
});

test("the interpreter gets the articles that fit the words of a person, and shows only those of its own library", () => {
  const topic = (id, title, now) => [id, { id, title, now }], filler = Array.from({ length: 900 }, (_, i) => `${i}.1 Порядок ведення реєстру земельних ділянок номер ${i}.`);
  const books = { laws: { topics: Object.fromEntries([topic("1", "Земельний кодекс", filler), topic("2", "Процесуальний кодекс", ["4 Загальне", "4.1 Поліцейський проводить обшук лише за наявності підстав.", "4.2 Підстави оголошують вголос."])]) }, rules: { topics: Object.fromEntries([topic("9", "Загальні правила", ["1.1 Вбивство без причини заборонено."]), topic("8", "Порожня", [])]) } };
  const found = partsFor(books, "Коп обшукав мене без пояснень", 1000); assert.ok(found.length < 20); assert.deepEqual(found.filter((p) => p.id === "2").map((p) => p.at), [0, 1, 2], "with its neighbours");
  assert.ok(partsFor(books, "мене застрелили просто так", 600).some((p) => p.id === "9")); assert.deepEqual(partsFor(books, "xyz", 600), []);
  assert.ok(partsFor(books, "реєстр", 1e9, 50).length <= 50); assert.equal(partsFor({ rules: books.rules }, "будь-що").length, 1, "a small library goes whole");
  const parts = found.slice(0, 2), good = { verdict: "wrong", short: "Ні.", why: "Бо", articles: [2, 7] };
  assert.deepEqual(answerOf(good, parts).articles, [{ book: parts[1].book, id: parts[1].id, title: parts[1].title, text: parts[1].text }]);
  for (const bad of [null, {}, { ...good, verdict: "x" }, { ...good, short: 1 }, { ...good, articles: "1" }]) assert.equal(answerOf(bad, parts), null);
});

test("ready answers stand on paragraphs of the library, and leave with them", () => {
  const laws = { topics: { 1: { id: "1", title: "ПК", now: ["4.1 Обшук лише за наявності підстав.", "", "4.2 Підстави оголошують."] }, 2: { id: "2", title: "Довгий", now: ["я".repeat(PIECE - 5), "десять літер", "ї".repeat(PIECE + 50)] } } }, rules = { topics: { 9: { id: "9", title: "Правила", now: ["1.1 Вбивство без причини заборонене."] } } }, books = { laws, rules };
  const pieces = piecesOf(books); assert.deepEqual(pieces.map((p) => [p.book, p.id, p.piece, p.texts.length]), [["laws", "1", 0, 2], ["laws", "2", 0, 1], ["laws", "2", 1, 1], ["laws", "2", 2, 1], ["rules", "9", 0, 1]]);
  assert.ok(pieces.every((p) => /^[\w-]{16}$/.test(p.print) && p.texts.join("").length <= PIECE)); assert.equal(printOf("a"), "ypeBEsobvcr6wjGz", "the site counts prints the same way");
  const card = (question, words, ...texts) => ({ question, words, verdict: "wrong", short: "Ні.", why: "Бо.", prints: texts.map(printOf) });
  const cards = tidyCards([card("Чи можна обшукати мене без причини?", "коп обшмонав кишені", laws.topics[1].now[0]), card("Чи можна вбити гравця без причини?", "застрелив просто так", rules.topics[9].now[0]), card("Старе питання про обшук?", "", "цього вже немає"), null, { question: 1 }]);
  assert.equal(cards.length, 3); const here = cardsIn(cards, books); assert.deepEqual(here.map((c) => c.articles[0].id), ["1", "9"]); assert.equal(cardsIn(cards, { laws }).length, 1, "a closed book gives nothing");
  assert.deepEqual(readyFor(here, "мент обшукав без причини").map((c) => c.articles[0].text), ["4.1 Обшук лише за наявності підстав."]); assert.equal(readyFor(here, "мене застрелили без причини")[0].articles[0].id, "9");
  for (const none of ["", "як купити будинок у місті", "що мені робити"]) assert.deepEqual(readyFor(here, none), []);
  laws.topics[1].now = ["4.1 Обшук тепер вільний."]; assert.deepEqual(cardsIn(cards, books).map((c) => c.articles[0].id), ["9"], "a changed paragraph takes its answer away");
});

test("a computer that has not read the forum gets the books from the site, and its own reading takes over without marks", () => {
  const laws = Laws.emptyLaws(), sent = [{ book: "laws", id: "1", title: "ПК", url: "u", texts: ["1", "2"] }, { book: "rules", id: "9", title: "П", url: "", texts: ["x"] }, { book: "laws", id: "2" }, null];
  assert.deepEqual(topicsOf(sent, "laws").map((t) => t.id), ["1"]); assert.deepEqual(topicsOf(undefined, "laws"), []);
  assert.equal(Laws.lend(laws, topicsOf(sent, "laws")), true); assert.deepEqual(laws.topics[1].now, ["1", "2"]); assert.equal(laws.checkedAt, 0, "the forum is still to be read"); assert.equal(Laws.lend(laws, []), false);
  Laws.lend(laws, [{ id: "3", title: "Б", url: "", text: ["b"] }]); assert.deepEqual(Object.keys(laws.topics), ["3"], "what the site no longer has goes");
  Laws.put(laws, { id: "3", title: "Б", url: "", text: ["b", "", "c"] }); Laws.finish(laws, ["3"], 5); assert.equal(laws.topics[3].changedAt, 0, "nothing is marked as changed");
  assert.equal(Laws.lend(laws, topicsOf(sent, "laws")), false, "its own books are never replaced"); assert.equal(Laws.put(laws, { id: "3", title: "Б", url: "", text: ["d"] }), "changed");
});

test("the books from the site carry the same marks as the forum's own reading", () => {
  const t = (id, ...text) => ({ id, title: `Т${id}`, url: "", text }), laws = Laws.emptyLaws(), kinds = () => Object.fromEntries(Laws.list(laws).map((x) => [x.id, x.kind]));
  assert.deepEqual(Laws.sync(laws, [t("1", "а"), t("2", "б")], 100), [], "the first time nothing is new"); assert.equal(laws.checkedAt, 100); assert.deepEqual(kinds(), { 1: "", 2: "" });
  assert.deepEqual(Laws.sync(laws, [t("1", "а", "я"), t("3", "в")], 200).map(([what, x]) => [what, x.title]), [["changed", "Т1"], ["new", "Т3"], ["gone", "Т2"]]); assert.deepEqual(kinds(), { 1: "changed", 2: "gone", 3: "new" });
  assert.deepEqual(Laws.sync(laws, [t("1", "а", "я"), t("3", "в")], 300), [], "each is told once"); assert.equal(laws.checkedAt, 300); Laws.acknowledge(laws, "1"); Laws.acknowledge(laws, "2"); assert.deepEqual(kinds(), { 1: "", 3: "new" });
});

test("an article is found by the short name of its code, however it is written", () => {
  const laws = Laws.emptyLaws(), law = (id, title, ...text) => Laws.put(laws, { id, title, url: "", text });
  law("1", "Кримінальний кодекс штату San Andreas", "Розділ 8", "8.5 Шахрайство, як у 8.6.", "8.6 Крадіжка майна.", "8.60 Інше.", "18.6 Ще інше."); law("2", "Дорожній кодекс", "Стаття 7.2 Паркування на тротуарі.", "8.6 Обгін."); law("3", "Адміністративний кодекс", "5.1 Хуліганство.", "8.6 Штраф."); law("4", "Процесуальний кодекс", "8.6 Затримання."); law("5", "Закон про зброю", "8.6 Ліцензія."); laws.checkedAt = 1;
  const first = (q) => { const f = Laws.search(laws, q).found[0]; return f && `${f.id}:${f.text}`; };
  for (const q of ["8.6 КК", "8.6кк", "кк 8.6", "КК8.6", "ст. 8.6 КК", "ст 8,6 кк", "стаття 8.6 к.к.", "8.6 KK", "8.6 ук", "8.6 кримінальний", "8.6 кримін"]) assert.equal(first(q), "1:8.6 Крадіжка майна.", q);
  assert.deepEqual(Laws.search(laws, "8.6 кк").found.map((f) => f.at), [2, 1], "the article first, then who mentions it; never 8.60 or 18.6");
  assert.equal(first("7.2 ДК"), "2:Стаття 7.2 Паркування на тротуарі."); assert.equal(first("8.6 пдр"), "2:8.6 Обгін."); assert.equal(first("5.1ак"), "3:5.1 Хуліганство."); assert.equal(first("8.6 пк"), "4:8.6 Затримання."); assert.equal(first("8.6 зпз"), "5:8.6 Ліцензія.");
  assert.equal(first("шахрайство кк"), "1:8.5 Шахрайство, як у 8.6."); assert.equal(first("кк"), "1:Розділ 8", "the code alone opens it"); assert.equal(Laws.search(laws, "8.6").total, 7, "a number alone looks everywhere, as before"); assert.equal(Laws.search(laws, "9.9 кк").total, 0);
  assert.deepEqual(["Кримінальний кодекс штату", "Дорожній кодекс", "Адміністративний кодекс", "Кримінально-процесуальний кодекс", "Водний кодекс", "Закон про зброю"].map(codeOf), ["КК", "ДК", "АК", "КПК", "ВК", ""]);
  assert.equal(isCode("за", "Закон Асамблеї"), false, "an everyday word names no law");
  assert.equal(isCode("кк", "Кримінально-процесуальний кодекс"), false); assert.equal(marksFor("8.6 кк", "Кримінальний кодекс").length, 1); assert.equal(marksFor("8.6 кк", "Дорожній кодекс").length, 2);
  const filler = { topics: { 7: { id: "7", title: "Реєстр", now: Array.from({ length: 700 }, (_, i) => `${i} крадіжка`) } } };
  assert.ok(partsFor({ laws, more: filler }, "що буде за 7.2 дк", 200).some((p) => p.id === "2" && p.at === 0), "the lawyer gets the very article");
});

test("a technical break stops everybody but the administrator and the testers", () => {
  assert.deepEqual([null, {}, { pause: true }, { pause: true, code: "enter" }, { pause: true, admin: true }, { pause: true, tester: true }, { tester: true }].map(isFrozen), [false, false, true, true, false, false, false]);
  assert.deepEqual([null, {}, { tester: true }, { admin: true, tester: true }].map(statusOf), ["", "", "tester", "admin"]);
  for (const name of ["fire", "saveBind", "explain", "set", "desk", "pause"]) assert.ok(!DURING_BREAK.has(name), name);
});

test("addresses in somebody's text open in the browser, and nothing else does", () => {
  assert.deepEqual(linksIn("Ось https://imgur.com/a/x?y=1#z, (див. www.quant.ua/вікі_(1)). Кінець"), ["Ось ", { link: "https://imgur.com/a/x?y=1#z" }, ", (див. ", { link: "www.quant.ua/вікі_(1)" }, "). Кінець"]);
  assert.deepEqual(linksIn("без адрес"), ["без адрес"]); assert.deepEqual(linksIn("javascript:alert(1) file:///c:/x https://x"), ["javascript:alert(1) file:///c:/x https://x"]);
  assert.equal(safeLink("www.quant.ua"), "https://www.quant.ua/");
  assert.deepEqual(linksIn("Відкрийте beagle-family.up.railway.app/dodatok/mobile, далі discord.gg/abc."), ["Відкрийте ", { link: "beagle-family.up.railway.app/dodatok/mobile" }, ", далі ", { link: "discord.gg/abc" }, "."], "without https:// too");
  assert.equal(safeLink("discord.gg/abc"), "https://discord.gg/abc");
  for (const plain of ["версія v2.7, 8.6кк, о 20.00", "файл.txt і notes.txt", "пишіть me@quant.com", "discord://quant.com", "кінець.Початок", "a.com.evil"]) assert.deepEqual(linksIn(plain), [plain]);
  for (const bad of ["javascript:alert(1)", "file:///C:/Windows", "discord://x", "ms-settings:x", "https://bank.ua@evil.test/", "", null, `https://a.b/${"x".repeat(2000)}`]) assert.equal(safeLink(bad), "", String(bad));
});
test("the lamp burns only while a talk is open, and a screenshot comes only as a picture", async () => {
  const site = (answer) => createSite({ url: "https://s.test", fetch: async () => answer });
  assert.deepEqual((await site(json(200, { ...marta, talk: { open: 2, fresh: 1, last: 7 } })).who("x")).talk, { open: 2, fresh: 1, last: 7 }); assert.equal((await site(json(200, { ...marta, talk: { open: 0 } })).who("x")).talk, undefined);
  const picture = (type, status = 200) => site(new Response("x", { status, headers: { "content-type": type } })).picture("s", 5);
  assert.deepEqual(await picture("image/png"), { type: "image/png", data: Buffer.from("x") }); assert.equal(await picture("text/html"), null); assert.equal(await picture("image/png", 404), null);
});

test("every answer to an idea is told once, where the person will see it", async () => {
  const { unheard, wayToTell } = await import("../src/told.js");
  assert.equal(unheard({ open: 1, fresh: 1, last: 5 }), true); assert.equal(unheard({ open: 1, fresh: 1, last: 5 }, 5), false);
  assert.equal(unheard({ open: 1, fresh: 1, last: 6 }, 5), true, "a second answer in a talk not read yet");
  assert.equal(unheard({ open: 1, fresh: 0, last: 6 }, 5), false, "read already"); assert.equal(unheard(undefined), false);
  assert.equal(wayToTell({ focused: true, inGame: false }), "window"); assert.equal(wayToTell({ focused: false, inGame: true }), "game"); assert.equal(wayToTell({ focused: false, inGame: false }), "windows");
});

test("everybody begins with the same short pauses once, and what they choose afterwards stays", () => {
  const pace = ({ openDelay, lineDelay, instant }) => [openDelay, lineDelay, instant]; // nobody types letter by letter any more
  assert.deepEqual(pace(settingsFrom({ openDelay: 200, lineDelay: 1500, instant: false })), [100, 200, undefined]);
  assert.deepEqual(pace(settingsFrom({ swift: true, openDelay: 0, lineDelay: 3000, instant: false })), [100, 200, undefined], "from 1.30.0: only the pauses");
  assert.deepEqual(pace(settingsFrom({ ...settingsFrom({}), lineDelay: 3000, instant: false })), [100, 3000, undefined]);
  const here = settingsFrom({}), old = { v: 1, binds: [], settings: { lineDelay: 1500, chatKey: "/" } }; takeCopy({ binds: [] }, here, old); assert.deepEqual([...pace(here), here.chatKey], [100, 200, undefined, "/"]);
  takeCopy({ binds: [] }, here, { ...old, settings: { swift: true, lineDelay: 0 } }); assert.equal(here.lineDelay, 200);
  takeCopy({ binds: [] }, here, { ...old, settings: { swift: true, paced: true, lineDelay: 10_000 } }); assert.equal(here.lineDelay, 10_000);
});

test("no button of the top bar is eaten by the bar one drags the window with", async () => {
  const css = readFileSync(new URL("../ui/style.css", import.meta.url), "utf8");
  assert.match(css, /^\.bar \{[^}]*-webkit-app-region: drag/m); assert.match(css, /^\.bar button \{ -webkit-app-region: no-drag; \}/m);
});

test("the picture on the wallpaper stays on its computer and keeps its file", async () => {
  const id = "a".repeat(32) + ".png", from = { ...settingsFrom({}), paper: id, paperDim: .3 }, copy = copyOf({ binds: [], profile: {} }, from);
  assert.equal("paper" in copy.settings, false); assert.equal(copy.settings.paperDim, .3);
  const there = { ...settingsFrom({}), paper: "b".repeat(32) + ".jpg" }; takeCopy({ binds: [] }, there, copy); assert.deepEqual([there.paper, there.paperDim], ["b".repeat(32) + ".jpg", .3]);
  const dir = mkdtempSync(join(tmpdir(), "paper-")), pictures = createPictures(dir), kept = pictures.put(Buffer.from("GIF89a, wallpaper")), gone = pictures.put(Buffer.from("GIF89a, other"));
  pictures.tidy(JSON.stringify({ settings: { paper: kept } })); assert.deepEqual([pictures.has(kept), pictures.has(gone)], [true, false]);
});

test("the guide hides answers about closed sections and finds a question by any of its words", async () => {
  const { helpFor, helpFound } = await import("../ui/help.js"), all = helpFor({ showKey: "F9" }, (k) => `<${k}>`, 10), open = () => false;
  assert.ok(all.flatMap((g) => g.list).length > 25); assert.equal(new Set(all.flatMap((g) => g.list.map(([q]) => q))).size, all.flatMap((g) => g.list).length);
  assert.ok(all[0].list.some(([, a]) => a.includes("<F9>")), "the person's own key");
  const some = helpFound(all, "", (page) => page === "binder"); assert.ok(some.length < all.length && some.every((g) => g.need !== "binder"));
  assert.ok(helpFound(all, "шпалери", open)[0].list[0][0].includes("шпалери")); assert.deepEqual(helpFound(all, "абракадабра", open), []);
});

test("pulling a side of the hint lays the keys out anew and loses none silently", async () => {
  const { hintGrid, stretched } = await import("../ui/pulled.js"), size = { row: 24, line: 20 }, lay = (n, o) => Object.values(hintGrid(n, { ...size, ...o }));
  assert.deepEqual(lay(4, {}), [4, 1, 4]); assert.deepEqual(lay(20, {}), [10, 2, 20]);
  assert.deepEqual(lay(8, { wide: 340 }), [4, 2, 8], "wider: more columns"); assert.deepEqual(lay(8, { wide: 100 }), [8, 1, 8]);
  assert.deepEqual(lay(8, { tall: 110 }), [4, 2, 8], "lower: fewer rows"); assert.deepEqual(lay(8, { tall: 400 }), [8, 1, 8]);
  assert.deepEqual(lay(8, { wide: 340, tall: 80 }), [3, 3, 8], "columns get narrower before anything goes");
  const [rows, cols, shown] = lay(8, { wide: 100, tall: 80 }); assert.deepEqual([rows, cols, shown], [2, 1, 2], "the rest is counted in a line of its own");
  for (let n = 1; n < 60; n++) for (const wide of [0, 100, 400, 900]) for (const tall of [0, 24, 90, 500]) { const g = hintGrid(n, { ...size, wide, tall }); assert.ok(g.rows * g.cols >= g.shown && g.shown >= 1 && g.shown <= n); if (!tall) assert.equal(g.shown, Math.min(n, 42)); }
  assert.equal(stretched(200, 50, 2, 120, 1600), 225); assert.equal(stretched(200, -500, 1, 120, 1600), 120);
});
test("pulling the corner of the hint changes its size within limits", async () => {
  const { pulled } = await import("../ui/pulled.js"), { DEFAULTS, LIMITS } = await import("../src/config.js");
  assert.equal(pulled(1, 100, 50, 200, 100), 1.5); assert.equal(pulled(1, 0, 0, 200, 100), 1); assert.equal(pulled(1.5, -50, -25, 100, 50), .75);
  assert.deepEqual([pulled(1, 900, 900, 200, 100), pulled(1, -900, -900, 200, 100)], LIMITS.hintsScale.toReversed()); assert.equal(DEFAULTS.hintsFrame, false);
});

test("a decision about a set for the shop is told once", async () => {
  const { freshVerdicts } = await import("../src/told.js"), judged = [{ title: "Б", at: 9 }, { title: "А", at: 5 }];
  assert.deepEqual(freshVerdicts(judged).map((s) => s.title), ["А", "Б"]); assert.deepEqual(freshVerdicts(judged, 5).map((s) => s.title), ["Б"]); assert.deepEqual(freshVerdicts(judged, 9), []); assert.deepEqual(freshVerdicts(undefined, 1), []);
});

test("the lawyer keeps a place for the rules of the server and knows their short names", () => {
  const laws = { topics: { 1: { id: "1", title: "Кримінальний кодекс", now: Array.from({ length: 400 }, (_, i) => `${i}.1 Покарання за вбивство особи в зоні номер ${i}, штраф і розшук.`) } } };
  const rules = { topics: { 9: { id: "9", title: "Загальні правила", now: ["1.1 DM (DeathMatch) заборонено, покарання деморган.", "1.2 Банк відкрито.", "1.3 За порушення бан на 7 днів."] } } }, books = { laws, rules };
  for (const q of ["що буде за дм", "Яке покарання за вбивство?"]) { const found = partsFor(books, q, 3000); assert.ok(found.some((p) => p.book === "rules" && p.at === 0), q); assert.ok(found.reduce((n, p) => n + p.title.length + p.text.length, 0) <= 3000); }
  assert.ok(partsFor(books, "Яке покарання за вбивство?", 3000).some((p) => p.book === "laws"), "the laws are still there");
  const card = (question, words) => ({ question, words, verdict: "wrong", short: "", why: "", articles: [] }), cards = [card("Чи можна вбити гравця без причини?", "deathmatch"), card("Де взяти кредит у банку?", "гроші"), card("За що дають бан?", "блокування")];
  assert.deepEqual(readyFor(cards, "що таке дм").map((c) => c.question), [cards[0].question]); assert.deepEqual(readyFor(cards, "бан").map((c) => c.question), [cards[2].question], "a ban is not a bank");
});

test("one press marks every change in a book as read", () => {
  const t = (id, now, seen, changedAt) => ({ id, title: id, url: "", now, seen, changedAt }), laws = { checkedAt: 1, topics: { a: t("a", ["1"], ["0"], 5), b: t("b", ["1"], [], 5), c: t("c", [], ["1"], 5), d: t("d", ["1"], ["1"], 0) } };
  assert.equal(Laws.acknowledgeAll(laws), 3); assert.deepEqual(Laws.list(laws).map((l) => [l.id, l.kind]), [["a", ""], ["b", ""], ["d", ""]]); assert.equal(Laws.acknowledgeAll(laws), 0);
});

test("a mark is asked for after ten uses, an hour apart, and not more than three times", () => {
  const me = {}, H = Rating.HOUR; let now = 1e12; assert.equal(Rating.isDue(me), false);
  const use = (n) => { for (let i = 0; i < n; i++) assert.equal(Rating.noteUse(me, now += H), true); };
  use(9); assert.equal(Rating.noteUse(me, now + 60_000), false, "opening it again at once is the same use"); assert.equal(Rating.isDue(me), false); use(1); assert.equal(Rating.isDue(me), true);
  Rating.putOff(me); assert.equal(Rating.isDue(me), false); use(10); assert.equal(Rating.isDue(me), true); Rating.putOff(me); use(10); Rating.putOff(me); use(30); assert.equal(Rating.isDue(me), false);
  const other = { uses: { n: 10, at: 1, due: 10, asks: 0 } }; Rating.rated(other); assert.equal(Rating.isDue(other), false); assert.equal(Rating.noteUse({ uses: { n: 1, at: now, due: 10, asks: 0 } }, now - 9 * H), true, "a clock set back");
});

test("the winter mood ends by itself with the Old New Year", async () => {
  const { bulbs, isWinter } = await import("../ui/winter.js");
  assert.deepEqual(["2026-12-31T12:00:00+02:00", "2027-01-14T23:59:00+02:00", "2027-01-15T00:00:00+02:00", "2027-12-31T12:00:00+02:00"].map((t) => isWinter(Date.parse(t))), [true, true, false, false]);
  assert.equal(DEFAULTS.winter, true); assert.ok(bulbs().every((b) => b.left > 0 && b.left < 100 && b.top >= 0 && b.top <= 12));
});

test("changes from the phone and from here join, and nothing written is lost", () => {
  const b = (id, title, more = {}) => ({ id, title, folder: "", text: title, hotkey: "", enter: true, ...more });
  const last = { v: 1, binds: [b("1", "А"), b("2", "Б"), b("3", "В"), b("4", "Г")], notes: [{ id: "n", text: "було", at: 1 }, { id: "m", text: "лист", at: 1 }], stars: [{ book: "laws", id: "1", text: "x" }], timers: [], triggers: [], off: [], profile: { name: "І", badge: "1" }, settings: { size: 1, look: "pine" }, read: { laws: {}, rules: {} } };
  const here = structuredClone(last), there = structuredClone(last);
  here.binds[0].hotkey = "F5"; there.binds[0].text = "з телефона"; here.binds.splice(1, 1); there.binds.splice(2, 1); here.binds.find((x) => x.id === "4").text = "правлено"; there.binds = there.binds.filter((x) => x.id !== "4"); there.binds.push(b("5", "Новий")); here.binds.push(b("6", "Тут"));
  here.notes[0] = { id: "n", text: "тут", at: 5 }; there.notes[0] = { id: "n", text: "там", at: 6 }; there.notes.splice(1, 1); here.settings.size = 1.2; delete there.settings.look; there.profile.name = "Б"; there.stars = []; here.stars.push({ book: "rules", id: "2", text: "y" });
  there.read = { laws: { 7: "a".repeat(16) } }; here.read = { laws: { 8: "b".repeat(16) }, rules: {} };
  const all = merge(last, here, there);
  assert.deepEqual(all.binds.map((x) => [x.id, x.text, x.hotkey]), [["1", "з телефона", "F5"], ["5", "Новий", ""], ["4", "правлено", ""], ["6", "Тут", ""]].sort((x, y) => all.binds.findIndex((z) => z.id === x[0]) - all.binds.findIndex((z) => z.id === y[0])));
  assert.deepEqual(all.notes.map((n) => n.text), ["там", "тут"]); assert.equal(all.notes[0].id, "n"); assert.notEqual(all.notes[1].id, "n");
  assert.deepEqual([all.settings, all.profile, all.stars], [{ size: 1.2, look: "pine" }, { name: "Б", badge: "1" }, [{ book: "rules", id: "2", text: "y" }]]); assert.deepEqual(all.read.laws, { 7: "a".repeat(16), 8: "b".repeat(16) });
  assert.deepEqual(merge(last, last, there).binds, there.binds, "nothing was changed here"); assert.deepEqual(merge(last, here, last).binds, here.binds, "nothing was changed there");
  const { triggers, ...old } = last; assert.deepEqual(merge(last, { ...last, triggers: [{ id: "t", word: "а" }] }, old).triggers.length, 1, "an older copy knows of no triggers");
});
test("what was read on the phone is read here, until the text changes again", () => {
  const laws = { checkedAt: 1, topics: { 1: { id: "1", title: "К", seen: ["а"], now: ["а", "б"], changedAt: 5 }, 2: { id: "2", title: "Зник", seen: ["а"], now: [], changedAt: 5 }, 3: { id: "3", title: "Д", seen: ["а"], now: ["в"], changedAt: 5 } } }, read = readOf({ laws: { 1: textPrint(["а", " ", "б"]), 2: textPrint([]), 3: textPrint(["а"]), "../x": "a".repeat(16), 4: 5 } }).laws;
  assert.deepEqual(Object.keys(read), ["1", "2", "3"]); assert.equal(readElsewhere(laws, (id, texts) => read[id] === textPrint(texts)), 2); assert.deepEqual(Object.values(laws.topics).map((t) => [t.id, t.changedAt]), [["1", 0], ["3", 5]]);
  const me = { binds: [], profile: {}, read: { laws: read } }, other = { binds: [] }; takeCopy(other, { ...DEFAULTS }, copyOf(me, DEFAULTS)); assert.deepEqual(other.read.laws, read);
  const live = { binds: [], profile: { name: "" }, notes: [] }, was = copyOf(live, DEFAULTS); live.notes.push({ id: "n", text: "нова", at: 1 }); live.profile.name = "І"; assert.deepEqual([was.notes, was.profile.name], [[], ""], "a copy does not change with the person's things");
});

test("the cloud copy is on by itself, but only after the person was told, and never for who refused", async () => {
  const { cloudByDefault, cloudStarts } = await import("../src/copy.js");
  assert.equal(cloudByDefault({}, undefined), true);
  assert.equal(cloudStarts({}, undefined, 100), false, "nothing leaves before the words were seen");
  assert.equal(cloudStarts({ cloudTold: 150 }, undefined, 100), false, "nor in the same run of the program");
  assert.equal(cloudStarts({ cloudTold: 50 }, undefined, 100), true);
  assert.equal(cloudStarts({ cloudTold: 50, cloudAsked: true, cloud: null }, undefined, 100), false, "turned off or refused");
  assert.equal(cloudStarts({ cloudTold: 50 }, 77, 100), false, "a copy from another computer is asked about first");
  assert.equal(cloudStarts({ cloudTold: 50, cloud: { on: true } }, undefined, 100), false);
});

test("the chat opens with F6 unless the person chose a key or needs F6 for something else", () => {
  const chat = (...a) => settingsFrom(...a).chatKey;
  assert.deepEqual([chat(), chat({ chatKey: "T" }), chat({ chatKey: "Y" }), chat({ chatKey: "T" }, true), chat({ chatKey: "T", showKey: "F6" })], ["F6", "F6", "Y", "T", "T"]);
  assert.equal(chat({ ...settingsFrom({}), chatKey: "T" }), "T", "a T chosen afterwards stays");
  const here = settingsFrom({}); takeCopy({ binds: [] }, here, { v: 1, binds: [], settings: { chatKey: "T" } }); assert.equal(here.chatKey, "F6", "an old copy does not bring T back");
  takeCopy({ binds: [] }, here, { v: 1, binds: [], settings: { chatKey: "T", chatF6: true } }); assert.equal(here.chatKey, "T");
});

test("the log of errors leaves out only what is no error", async () => {
  const { harmless } = await import("../src/journal.js");
  assert.ok(harmless("ResizeObserver loop completed with undelivered notifications.")); assert.ok(harmless("ResizeObserver loop limit exceeded"));
  for (const real of ["Uncaught TypeError: x is not a function", "ResizeObserver is not defined", ""]) assert.ok(!harmless(real));
});
