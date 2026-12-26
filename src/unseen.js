/**
 * Keeps every window of the program out of screenshots, recordings and streams; the person still sees them. Windows forgets it sometimes
 * when a window hides, so each showing says it again. Returns the switch that shows the windows there: Windows knows no difference
 * between a stream and a screenshot, so it is one for both.
 */
export function keepUnseen(app) {
  const windows = new Set(); let unseen = true;
  app.on("browser-window-created", (_, w) => {
    windows.add(w); w.on("closed", () => windows.delete(w));
    w.setContentProtection(unseen);
    w.on("show", () => w.setContentProtection(unseen));
  });
  return (seen) => { if (unseen === !seen) return; unseen = !seen; for (const w of windows) if (!w.isDestroyed()) w.setContentProtection(unseen); };
}
