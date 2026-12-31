import { partsOf } from "./hotkeys.js";

/** Shows a window above the game without taking the keys from it. Windows may forget "above all" while a window is hidden, so it is said again after each showing. */
export function overAll(w) {
  if (w.isDestroyed()) return;
  w.showInactive(); w.setAlwaysOnTop(true, "screen-saver"); w.moveTop();
}
/** The first press counts; what the keyboard repeats by itself while the key is held does not. Returns whether to act. */
export function onePress(gap = 550) {
  const last = new Map();
  return (key, now) => { const held = now - (last.get(key) ?? -Infinity) < gap; last.set(key, now); return !held; };
}
/**
 * Windows sends a hotkey again and again while it is held. `press` says whether this is a press of a person: the key has
 * to be let go in between, which `look` sees. A key that could not be seen on the keyboard is judged by the time alone.
 */
export function createHold(down, clock = Date.now) {
  const held = new Set(), first = onePress(), here = (hotkey, now) => partsOf(hotkey).every((k) => now.has(k));
  return {
    press(hotkey) {
      if (held.has(hotkey)) return false;
      if (here(hotkey, down())) { held.add(hotkey); return true; }
      return first(hotkey, clock());
    },
    look() { if (!held.size) return; const now = down(); for (const k of held) if (!here(k, now)) held.delete(k); },
  };
}
