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
