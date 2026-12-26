/** Keeps every window of the program out of screenshots, recordings and streams; the person still sees them. Windows forgets it sometimes when a window hides, so each showing says it again. */
export function keepUnseen(app) {
  app.on("browser-window-created", (_, w) => {
    w.setContentProtection(true);
    w.on("show", () => w.setContentProtection(true));
  });
}
