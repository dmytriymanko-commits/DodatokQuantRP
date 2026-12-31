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
  assert.deepEqual(cleanTrigger({ word: " .ок ", text: "Так,\n точно", group: "Чат", enter: true }).trigger, { word: ".ок", text: "Так, точно", group: "Чат", enter: true });
  assert.equal(cleanTrigger({ word: ".ок", text: "Так {|} ні", enter: true }).trigger.enter, false, "not together with the cursor");
  assert.deepEqual(expansion({ text: "Жетон {жетон}, {|}дякую", enter: true }, { badge: "77" }), { say: "Жетон 77, дякую", back: 5, enter: false });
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
test("a trigger goes by its key like a bind, and the key travels with the copy", async () => {
  const { asBind } = await import("../src/triggers.js"), { copyOf, takeCopy } = await import("../src/copy.js"), { DEFAULTS } = await import("../src/config.js"), { createSender } = await import("../src/sender.js");
  const t = { id: "t", word: ".а", text: "/do Так", group: "", enter: true, hotkey: "F7" }, log = [];
  const sender = createSender({ sleep: async () => {}, keyboard: { inGame: () => true, releaseModifiers: async () => {}, press: (k) => log.push(k), write: async (s, instant) => log.push(`${s}|${instant}`) } });
  await sender.send(asBind(t), {}, { ...DEFAULTS, instant: true }); assert.deepEqual(log, ["F6", "/do Так|true", "Enter"]);
  assert.equal(asBind({ ...t, text: "Так {|} ні" }).enter, false);
  const me = { binds: [{ id: "b", title: "Б", folder: "", text: "б", hotkey: "F8", enter: true }], profile: {}, triggers: [t, { ...t, id: "u", word: ".б", hotkey: "F8" }] }, there = { binds: [] };
  takeCopy(there, structuredClone(DEFAULTS), copyOf(me, DEFAULTS)); assert.deepEqual(there.triggers.map((x) => x.hotkey), ["F7", ""], "a key of a bind is not taken twice");
});
