/** Lends the clipboard to a bind. `keep` returns what puts the person's own copy back, or null when it cannot be kept (copied files). */
export const createClip = (clipboard) => ({
  readText: () => clipboard.readText(),
  writeText: (text) => clipboard.writeText(text),
  keep() {
    if (!clipboard.availableFormats().length) return () => clipboard.clear();
    const text = clipboard.readText(), html = clipboard.readHTML(), rtf = clipboard.readRTF(), image = clipboard.readImage();
    if (!text && !html && image.isEmpty()) return null;
    return () => clipboard.write({ ...(text && { text }), ...(html && { html }), ...(rtf && { rtf }), ...(!image.isEmpty() && { image }) });
  },
});
