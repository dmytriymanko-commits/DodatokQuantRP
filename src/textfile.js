// All the laws and rules as one text file, for the developer alone. The site writes the same file for the phone (src/lore-file.ts there).
const byTitle = new Intl.Collator("uk", { numeric: true }), day = new Intl.DateTimeFormat("uk-UA", { dateStyle: "long", timeZone: "Europe/Kyiv" });
const LINE = "=".repeat(60), NAMES = { laws: "ЗАКОНОДАВЧА БАЗА", rules: "ПРАВИЛА СЕРВЕРА" };
export const textName = (now = Date.now()) => `Quant-RP-zakony-i-pravyla-${new Date(now).toLocaleDateString("sv", { timeZone: "Europe/Kyiv" })}.txt`;
/** `books` are the laws and the rules as src/laws.js keeps them. What is gone from the forum is left out. */
export function textFile(books, now = Date.now()) {
  const parts = ["laws", "rules"].map((book) => [NAMES[book], Object.values(books[book]?.topics ?? {}).filter((t) => t.now.length).sort((a, b) => byTitle.compare(a.title, b.title))]).filter(([, topics]) => topics.length);
  if (!parts.length) return "";
  return [`Quant RP: закони та правила сервера\nЗбережено з Dodatok: ${day.format(now)}`,
    ...parts.map(([name, topics]) => `${name} (${topics.length})\n${topics.map((t, i) => `${i + 1}. ${t.title}`).join("\n")}`),
    ...parts.flatMap(([name, topics]) => topics.map((t) => `${LINE}\n${name}: ${t.title}\n${t.url ? `${t.url}\n` : ""}${LINE}\n\n${t.now.join("\n")}`))].join("\n\n") + "\n";
}
