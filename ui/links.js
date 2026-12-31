// Addresses inside a text somebody else wrote. They are shown exactly as written and open in the browser, never in the tablet.
// One written without https:// counts only with a well-known ending, or "v2.7" and "файл.txt" would become links too.
const BARE = "(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\\.)+(?:com|net|org|info|ua|eu|uk|de|pl|gg|app|io|me|to|tv|co|be|ly|gl|cc|dev|site|online|link|xyz|pro|club|store|shop|cloud)(?![a-z0-9@-]|\\.[a-z0-9])(?::\\d{2,5})?(?:[/?#][^\\s<>\"«»“”]*)?";
const ADDRESS = new RegExp(`(?:https?://|www\\.)[^\\s<>"«»“”]+|${BARE}`, "gi"), WHOLE = new RegExp(`^${BARE}$`, "i");

/** The address to open, or nothing when it is not a plain web page. */
export function safeLink(text) {
  if (typeof text !== "string" || text.length > 2000) return "";
  try {
    const url = new URL(/^www\./i.test(text) || WHOLE.test(text) ? `https://${text}` : text);
    return ["https:", "http:"].includes(url.protocol) && url.hostname.includes(".") && !url.username && !url.password ? url.href : "";
  } catch { return ""; }
}
/** The text in pieces: words as they are, and {link} for every address. */
export function linksIn(text) {
  const out = []; let from = 0;
  for (const { 0: found, index } of text.matchAll(ADDRESS)) {
    // A part of a mail address or of another program's address is no page.
    if (/[\w@/.\\-]/.test(text[index - 1] ?? "")) continue;
    // A full stop or a bracket after an address belongs to the sentence.
    let link = found.replace(/[.,;:!?'’…]+$/, "");
    while (/[)\]]$/.test(link) && link.split(/[)\]]/).length > link.split(/[([]/).length) link = link.slice(0, -1).replace(/[.,;:!?'’…]+$/, "");
    if (!safeLink(link)) continue;
    if (index > from) out.push(text.slice(from, index));
    out.push({ link }); from = index + link.length;
  }
  if (from < text.length) out.push(text.slice(from));
  return out;
}
