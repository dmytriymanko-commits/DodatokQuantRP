import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanTrigger, createTyped, expand, expansion } from "../src/triggers.js";

const LAYOUT = { ".": ".", ",": "б", T: "е", Q: "й", L: "д", ";": "ж", "/": ".", A: "ф", "1": "1" };
const letter = (key, { shift }) => shift && key === "/" ? "," : LAYOUT[key] ?? "";
const typed = () => {
  const t = createTyped({ letter }); t.step(new Set(), []);
  return (keys, triggers, more) => { let found = null; for (const k of keys) { found = t.step(new Set([k]), triggers, more?.[k]) ?? found; t.step(new Set(), triggers); } return found; };
};
const badge = { word: ".бейдж", text: "Жетон {жетон}" }, WORD = ["/", ",", "T", "Q", "L", ";"];

test("a word and a space give the trigger, in any case and after a correction", () => {
  assert.equal(typed()([...WORD, "Space"], [badge]), badge);
  assert.equal(typed()([...WORD, "Space"], [{ word: ".БЕЙДЖ", text: "x" }])?.word, ".БЕЙДЖ");
  assert.equal(typed()(["/", ",", "A", "Backspace", ...WORD.slice(2), "Space"], [badge]), badge);
  assert.equal(typed()([...WORD], [badge]), null, "not before the space");
  assert.equal(typed()(["A", ...WORD, "Space"], [badge]), null, "a part of a longer word stays");
  assert.equal(typed()(["A", "Space", ...WORD, "Space"], [badge]), badge, "in the middle of a line");
});
test("the letter that opened the chat does not get in the way, and one that is part of the word counts", () => {
  assert.equal(typed()(["T", ...WORD, "Space"], [badge], { T: { opens: "T" } }), null, "a T inside the word would be taken for the chat key again");
  const t = createTyped({ letter }); t.step(new Set(), []);
  const go = (k, o) => { const f = t.step(new Set([k]), [badge], o); t.step(new Set(), [badge]); return f; };
  go("T", { opens: "T" }); for (const k of WORD) go(k); assert.equal(go("Space"), badge);
  for (const k of WORD) go(k, k === "T" ? { opens: "T" } : {}); assert.equal(go("Space"), badge, "a line that was not opened by the chat key");
});
test("T and F6 both open the chat, and the first letter of the line is not lost", () => {
  const word = { word: "бейдж", text: "x" };
  for (const key of ["T", "F6"]) { const t = createTyped({ letter }); t.step(new Set(), []); let found = null; for (const k of ["A", key, ",", "T", "Q", "L", ";", "Space"]) { found = t.step(new Set([k]), [word], k === key && !found && k !== "T" ? { opens: ["F6", "T"] } : k === "T" ? { opens: key === "T" && t.first !== false ? ["F6", "T"] : ["F6"] } : {}) ?? found; if (k === key) t.first = false; t.step(new Set(), [word]); } assert.equal(found, word, key); }
});
test("steps of the player before a chat nobody saw open do not hide the word", () => {
  const go = (more) => { const t = createTyped({ letter }); t.step(new Set(), []); let found = null; for (const k of ["A", "A", ...WORD, "Space"]) { found = t.step(new Set([k]), [badge], more) ?? found; t.step(new Set(), [badge], more); } return found; };
  assert.equal(go({ unseen: true }), badge); assert.equal(go({}), null, "in an open chat it is a part of a longer word");
});
test("a chat closed unseen does not keep the keys silent", async () => {
  const { createWatcher } = await import("../src/hotkeys.js"), F6 = { chatKey: "F6" };
  const tap = (w, k, now, o = F6) => { const r = w.step(new Set([k]), ["G"], { ...o, now }); w.step(new Set(), ["G"], { ...o, now: now + 50 }); return r; };
  const w = createWatcher(); w.step(new Set(), ["G"], { ...F6, now: 0 });
  tap(w, "F6", 100); assert.ok(w.typing(200)); assert.equal(tap(w, "G", 300), "", "a letter of the line");
  tap(w, "F6", 500); assert.ok(!w.typing(600)); assert.equal(tap(w, "G", 700), "G");
  tap(w, "F6", 1000); w.step(new Set(["W"]), ["G"], { ...F6, now: 1200 }); w.step(new Set(["W"]), ["G"], { ...F6, now: 1700 }); assert.ok(w.typing(1700));
  w.step(new Set(["W"]), ["G"], { ...F6, now: 2100 }); assert.ok(!w.typing(2100), "a letter held long is walking");
  tap(w, "T", 3000); assert.ok(w.typing(3100), "the player may open the chat of Quant RP with T too"); assert.equal(tap(w, "G", 3200), ""); tap(w, "Enter", 3300); assert.equal(tap(w, "G", 3400), "G");
  const T = { chatKey: "T" }, l = createWatcher(); l.step(new Set(), [], { ...T, now: 0 }); tap(l, "T", 100, T); tap(l, "T", 300, T); assert.ok(l.typing(400), "a letter that opens the chat is also written in it");
});
test("arrows, Enter, a click, Ctrl and the program's own keys forget the word", () => {
  for (const k of ["Left", "Enter", "Escape", "Home"]) assert.equal(typed()([...WORD, k, "Space"], [badge]), null, k);
  const t = createTyped({ letter }); t.step(new Set(), []);
  const word = () => { for (const k of WORD) { t.step(new Set([k]), [badge]); t.step(new Set(), [badge]); } };
  word(); t.step(new Set(), [badge], { clicked: true }); assert.equal(t.step(new Set(["Space"]), [badge]), null); t.step(new Set(), []);
  word(); t.step(new Set(), [badge], { busy: true }); assert.equal(t.step(new Set(["Space"]), [badge]), null); t.step(new Set(), []);
  word(); t.step(new Set(["Ctrl"]), [badge]); t.step(new Set(["Ctrl", "A"]), [badge]); t.step(new Set(), []); assert.equal(t.step(new Set(["Space"]), [badge]), null);
});
test("checks a trigger and fills its text", () => {
  assert.ok(cleanTrigger({ word: "а б", text: "x" }).error); assert.ok(cleanTrigger({ word: ".", text: "x" }).error); assert.ok(cleanTrigger({ word: ".а", text: " " }).error); assert.ok(cleanTrigger({ word: ".а", text: "[пауза 3]" }).error);
  assert.ok(cleanTrigger({ word: ".БЕЙДЖ", text: "x" }, [badge]).error, "the same word twice");
  assert.deepEqual(cleanTrigger({ word: " .ок ", text: "Так,\n\n точно", group: "Чат", enter: true }).trigger, { word: ".ок", text: "Так,\nточно", group: "Чат", enter: true });
  assert.equal(cleanTrigger({ word: ".ок", text: "Так {|} ні", enter: true }).trigger.enter, false, "not together with the cursor");
  assert.deepEqual(expansion({ text: "Жетон {жетон}, {|}дякую", enter: true }, { badge: "77" }), { say: "Жетон 77, дякую", back: 5, enter: false, rest: [] });
});
test("takes the word away, writes the text, then Enter or the cursor", async () => {
  const run = async (what, front = true) => { const log = [], keyboard = { inGame: () => front, press: (k) => log.push(k), releaseModifiers() {}, write: (t) => log.push(`«${t}»`) }; return [await expand({ keyboard, sleep: async () => {} }, { word: ".а" }, what, { instant: true }), log.join(" ")]; };
  assert.deepEqual(await run({ say: "Так", back: 0, enter: true }), [true, "Backspace Backspace Backspace «Так» Enter"]);
  assert.deepEqual(await run({ say: "Так", back: 2, enter: false }), [false, "Backspace Backspace Backspace «Так» Left Left"]);
  assert.deepEqual(await run({ say: "Так", back: 0, enter: true }, false), [false, ""]);
});
test("every trigger sends at once, and a later choice stays", async () => {
  const { sendAtOnce } = await import("../src/triggers.js");
  const me = { triggers: [{ word: ".а", text: "А", enter: false }, { word: ".б", text: "Б {|} б", enter: false }] };
  assert.deepEqual(sendAtOnce(me).triggers.map((t) => t.enter), [true, false], "the one with a place for the cursor waits for the person");
  me.triggers[0].enter = false; assert.equal(sendAtOnce(me).triggers[0].enter, false);
  assert.ok(sendAtOnce({}).triggersSend);
});
test("the lines of a trigger go one after another, not closer than 0.2 seconds", async () => {
  const { LINE_GAP, asBind, asRest, forTrigger } = await import("../src/triggers.js"), { DEFAULTS } = await import("../src/config.js"), { createSender } = await import("../src/sender.js");
  const run = async (t, byWord, settings = {}) => {
    const log = [], how = forTrigger({ ...DEFAULTS, ...settings }); let clock = 0; const sleep = async (ms) => { clock += ms; };
    const keyboard = { inGame: () => true, releaseModifiers: async () => {}, press: (k) => k !== "Backspace" && log.push([k, clock]), write: async (s) => log.push([s, clock]) }, sender = createSender({ sleep, keyboard });
    if (byWord) { const what = expansion(t, {}); if (await expand({ keyboard, sleep }, t, what, how) && what.rest.length) await sender.send(asRest(t, what.rest, how.lineDelay), {}, how); }
    else await sender.send(asBind(t), {}, how);
    const sent = log.filter(([k]) => k === "Enter").map(([, at]) => at);
    return { keys: log.map(([k]) => k).join(" "), gaps: sent.slice(1).map((at, i) => at - sent[i]) };
  };
  const t = { id: "t", word: ".а", text: "/me раз\n/do два\n[пауза 0.1]\nтри", enter: true };
  for (const byWord of [true, false]) {
    const r = await run(t, byWord, { lineDelay: 0 });
    assert.equal(r.keys, `${byWord ? "" : "F6 "}/me раз Enter F6 /do два Enter F6 три Enter`); assert.equal(r.gaps.length, 2); assert.ok(r.gaps.every((g) => g >= LINE_GAP), String(r.gaps));
    assert.ok((await run(t, byWord, { lineDelay: 900 })).gaps[0] >= 900, "a longer pause of the person stays");
    assert.equal((await run({ ...t, enter: false }, byWord)).keys, `${byWord ? "" : "F6 "}/me раз Enter F6 /do два Enter F6 три`, "only the last line waits");
  }
  assert.equal((await run({ ...t, text: "раз\nдва {|}!", enter: true }, true)).keys, "раз Enter F6 два ! Left");
});
test("a trigger goes by its key like a bind, and the key travels with the copy", async () => {
  const { asBind } = await import("../src/triggers.js"), { copyOf, takeCopy } = await import("../src/copy.js"), { DEFAULTS } = await import("../src/config.js"), { createSender } = await import("../src/sender.js");
  const t = { id: "t", word: ".а", text: "/do Так", group: "", enter: true, hotkey: "F7" }, log = [];
  const sender = createSender({ sleep: async () => {}, keyboard: { inGame: () => true, releaseModifiers: async () => {}, press: (k) => log.push(k), write: async (s, instant) => log.push(`${s}|${instant}`) } });
  await sender.send(asBind(t), {}, { ...DEFAULTS, instant: true }); assert.deepEqual(log, ["F6", "/do Так|true", "Enter"]);
  assert.equal(asBind({ ...t, text: "Так {|} ні" }).enter, false);
  const me = { binds: [{ id: "b", title: "Б", folder: "", text: "б", hotkey: "F8", enter: true }], profile: {}, triggers: [t, { ...t, id: "u", word: ".б", hotkey: "F8" }] }, there = { binds: [] };
  takeCopy(there, structuredClone(DEFAULTS), copyOf(me, DEFAULTS)); assert.deepEqual(there.triggers.map((x) => x.hotkey), ["F7", ""], "a key of a bind is not taken twice");
});

test("a group of triggers rests as a whole, here and in the copy, and is forgotten when it is gone", async () => {
  const { groupWorks, tidyMute, triggersAtWork, turnGroup } = await import("../src/triggers.js"), { copyOf, takeCopy } = await import("../src/copy.js"), { merge } = await import("../src/merge.js"), { DEFAULTS } = await import("../src/config.js");
  const t = (id, group) => ({ id, word: `.${id}${id}`, text: id, group, enter: true }), me = { binds: [], profile: {}, triggers: [t("a", "LSPD"), t("b", "EMS"), t("c", "")] };
  assert.equal(triggersAtWork(me).length, 3); assert.ok(turnGroup(me, "LSPD", false)); assert.deepEqual(triggersAtWork(me).map((x) => x.id), ["b", "c"]);
  assert.ok(!turnGroup(me, "", false)); assert.ok(!turnGroup(me, "нема", false)); assert.ok(groupWorks(me, ""));
  const there = { binds: [], profile: {} }, copy = copyOf(me, DEFAULTS); takeCopy(there, structuredClone(DEFAULTS), copy); assert.deepEqual(there.mute, ["LSPD"]);
  const { mute, ...old } = copy; takeCopy(there, structuredClone(DEFAULTS), old); assert.deepEqual(there.mute, ["LSPD"], "an older copy turns nothing on");
  assert.deepEqual(merge(copy, copy, old).mute, ["LSPD"]); assert.deepEqual(merge(copy, copy, { ...copy, mute: ["LSPD", "EMS"] }).mute, ["LSPD", "EMS"]); assert.deepEqual(merge(copy, { ...copy, mute: [] }, copy).mute, []);
  turnGroup(me, "LSPD", true); assert.deepEqual(me.mute, []);
  turnGroup(me, "EMS", false); me.triggers = me.triggers.filter((x) => x.group !== "EMS"); tidyMute(me); assert.deepEqual(me.mute, []);
});
