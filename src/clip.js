const KEPT = ["text/plain", "text/html", "text/rtf", "image/png"];
/** Lends the clipboard to a bind. `keep` returns what puts the person's own copy back, or null when it cannot be kept.
 * `raw` keeps what Electron cannot give back, such as copied files, as Windows holds it. */
export const createClip = (clipboard, ClipboardItem, raw) => ({
  readText: () => clipboard.readText(),
  writeText: (text) => clipboard.writeText(text),
  async keep() {
    if (raw?.files()) return raw.keep();
    const items = await clipboard.read(), types = items.flatMap((i) => i.types);
    if (!types.length) return () => clipboard.clear();
    if (types.includes("text/uri-list") || !types.some((t) => KEPT.includes(t))) return raw?.keep() ?? null;
    const own = [];
    for (const item of items) {
      const parts = {};
      for (const t of item.types) if (KEPT.includes(t)) parts[t] = await item.getType(t);
      if (Object.keys(parts).length) own.push(parts);
    }
    return () => clipboard.write(own.map((parts) => new ClipboardItem(parts)));
  },
});
