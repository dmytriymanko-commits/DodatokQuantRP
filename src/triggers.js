// Words that turn into whole texts while a person writes in the game: ".бейдж" and a space. Nothing here touches Windows.
// Only the word being written now is remembered, and only in memory: it is never saved, logged or sent anywhere.
import { choose, steps } from "./binds.js";
import { T } from "../ui/lang.js";

export const TRIGGERS_MAX = 200;
export const TRIGGER_LIMIT = { word: 30, text: 500, group: 30 };
const LONGEST = 60;
const same = (s) => s.toLocaleLowerCase("uk").replace(/[’ʼ`′]/g, "'");

/** What stands in place of the word: one line, and how far from its end the cursor goes. */
export function expansion(trigger, profile, now) {
  const one = steps(choose(trigger.text).replace(/\s*\r?\n\s*/g, " "), profile, now)[0];
  return one?.say ? { say: one.say, back: one.back ?? 0, enter: Boolean(trigger.enter) && !trigger.text.includes("{|}") } : null;
}

/** Checks a trigger from the form; `others` are the ones that are there already. */
export function cleanTrigger(input, others = []) {
  const word = String(input?.word ?? "").trim(), text = String(input?.text ?? "").replace(/\s*\r?\n\s*/g, " ").trim().slice(0, TRIGGER_LIMIT.text), group = String(input?.group ?? "").trim().slice(0, TRIGGER_LIMIT.group);
  if (/\s/.test(word)) return { error: T("Тригер має бути одним словом, без пробілів.") };
  if (word.length < 2 || word.length > TRIGGER_LIMIT.word) return { error: T("Тригер має містити від 2 до 30 символів, наприклад .бейдж") };
  if (others.some((t) => same(t.word) === same(word))) return { error: T`Тригер ${word} уже є.` };
  const trigger = { word, text, group, enter: Boolean(input?.enter) && !text.includes("{|}") };
  if (!expansion(trigger)) return { error: T("Напишіть текст, який з'явиться замість тригера.") };
  return { trigger };
}

/** What the sender of binds needs to send a trigger by its key. */
export const asBind = (t) => ({ id: t.id, title: t.word, hotkey: t.hotkey, enter: Boolean(t.enter) && !t.text.includes("{|}"), text: choose(t.text) });

/** Every trigger sends its text by itself. The older ones are switched on once; what a person turns off later stays off. */
export function sendAtOnce(me) {
  if (me.triggersSend) return me;
  me.triggersSend = true;
  for (const t of me.triggers ?? []) t.enter = !t.text.includes("{|}");
  return me;
}

/** These take the cursor to another place or close the line, so the word there is no longer known. */
const LEAVES = new Set(["Enter", "Escape", "Tab", "Up", "Down", "Left", "Right", "Home", "End", "PageUp", "PageDown", "Delete", "Insert"]);
/** Follows the word being written. `letter(key, { shift, altGr })` gives the characters a key writes in the layout of now, or "". */
export function createTyped({ letter }) {
  let before = null, word = "", inside = 0;
  const forget = () => { word = ""; inside = 0; };
  return {
    forget,
    reset() { before = null; forget(); },
    /**
     * `down`: names of the keys held now. Returns the trigger whose word has just been finished with a space.
     * `opens`: the key that may have opened the chat just now, so its own letter may not be in the line.
     */
    step(down, triggers, { opens = "", clicked = false, busy = false } = {}) {
      const pressed = before ? [...down].filter((k) => !before.has(k)) : [];
      before = new Set(down);
      if (busy || clicked) { forget(); return null; }
      const shift = down.has("Shift"), altGr = down.has("Ctrl") && down.has("Alt");
      let found = null;
      // A space that came together with a letter was pressed after it.
      for (const key of pressed.sort((a, b) => (a === "Space") - (b === "Space"))) {
        if (key === "Shift" || key === "Ctrl" || key === "Alt" || key === "CapsLock") continue;
        if (LEAVES.has(key) || ((down.has("Ctrl") || down.has("Alt")) && !altGr)) { forget(); continue; }
        if (key === "Backspace") { word = word.slice(0, -1); inside = Math.min(inside, word.length); continue; }
        if (key === "Space") {
          const now = same(word), later = same(word.slice(inside));
          found = triggers.find((t) => same(t.word) === now) ?? (inside ? triggers.find((t) => same(t.word) === later) : null) ?? null;
          forget(); continue;
        }
        word = (word + letter(key, { shift, altGr })).slice(-LONGEST);
        if (key === opens) inside = word.length;
      }
      return found;
    },
  };
}

/** Takes the word away and writes the text. The space that finished the word goes too. Returns whether the line was sent. */
export async function expand({ keyboard, sleep }, trigger, { say, back, enter }, { instant }) {
  // The game must first take the space itself.
  await sleep(40);
  await keyboard.releaseModifiers();
  if (!keyboard.inGame()) return false;
  for (let i = 0; i <= trigger.word.length; i++) { keyboard.press("Backspace"); if (i % 4 === 3) await sleep(12); }
  await sleep(40);
  await keyboard.write(say, instant);
  await sleep(instant ? 20 : 60);
  if (!keyboard.inGame()) return false;
  if (enter) { keyboard.press("Enter"); return true; }
  for (let i = 0; i < back; i++) { keyboard.press("Left"); if (i % 4 === 3) await sleep(8); }
  return false;
}
