// A set of binds as a .bb file of yet another binder: JSON, one category, each bind a list of key presses, texts and pauses.
// The file comes from outside, so nothing in it is trusted.
import { theirHotkey } from "./protocol.js";
import { T } from "../ui/lang.js";

const arr = (v) => Array.isArray(v) ? v : [], str = (v) => typeof v === "string" ? v : "";
const isSet = (v) => arr(v?.binds).some((b) => Array.isArray(b?.actions));
/** One category, or several in a list. */
export const isBb = (data) => Array.isArray(data) ? data.some(isSet) : isSet(data);
/** Between two messages Dodatok waits by itself; only a longer pause has to be written into the text. */
const OWN_PAUSE = 1500;

/** The presses as our text: a key before a text opens the chat, Enter after it sends. */
function textOf(actions, miss) {
  const lines = []; let said = null, wait = 0, enter = false, keys = 0;
  const end = () => { if (said?.trim()) { if (wait > OWN_PAUSE && lines.length) lines.push(`[пауза ${Math.min(60, Math.round(wait / 100) / 10)}]`); lines.push(...said.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)); wait = 0; } said = null; };
  for (const a of actions) {
    const value = a?.payload?.value;
    if (a?.type === "pause") { if (said === null) wait += Number(value) || 0; }
    else if (a?.type === "text") { said = (said ?? "") + str(value); enter = false; keys = 0; }
    else if (a?.type === "key" && /^(num ?)?enter$/i.test(str(value))) { if (said !== null) { end(); enter = true; } }
    else if (a?.type === "key") { if (said !== null) end(); if (keys++) miss(T("натискання інших клавіш")); }
    else miss(T("дії невідомого виду"));
  }
  if (keys && enter) miss(T("натискання інших клавіш"));
  end();
  return { text: lines.join("\n"), enter: enter || lines.length > 1 };
}

/** Their binds in our form and what of them we cannot do. */
export function readBb(data) {
  const list = [], left = new Map(), miss = (what) => left.set(what, (left.get(what) ?? 0) + 1);
  for (const set of Array.isArray(data) ? data : [data]) {
    for (const bind of arr(set?.binds)) {
      const { text, enter } = textOf(arr(bind?.actions), miss);
      if (!text) { miss(T("бінди без тексту")); continue; }
      const theirs = arr(bind.shortcut).map(str).filter(Boolean).join("+"), hotkey = theirs ? theirHotkey(theirs) : "";
      if (theirs && !hotkey) miss(T("невідомі клавіші"));
      if (bind.isKeyboardDisabled || bind.isMouseDisabled) miss(T("блокування клавіші в грі"));
      if (bind.isCycle) miss(T("повторення без зупинки"));
      list.push({ folder: str(set.name).trim(), title: str(bind.name).trim(), hotkey, text, enter });
    }
    for (const _ of arr(set?.triggers)) miss(T("тригери"));
  }
  return { list, left: [...left].map(([what, n]) => `${what}: ${n}`) };
}
