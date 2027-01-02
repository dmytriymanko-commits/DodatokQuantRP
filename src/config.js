/** People sign in on this site, through Discord. */
export const SITE = "https://beagle-family.up.railway.app";

// The interface everybody begins with is the one the owner of Dodatok made for themselves.
export const DEFAULTS = {
  lang: "uk", on: true, onTop: true, order: [], tiles: [], showKey: "F9", powerKey: "F10", lawsKey: "", explainKey: "", wheelKey: "", setKey: "", shotKey: "", recordKey: "", finesKey: "", shiftKey: "", shiftShow: true, chatKey: "F6", chatF6: true,
  openDelay: 100, lineDelay: 200, swift: true, paced: true, borderless: true, hints: false, hintsFill: 0, bare: true, hintsSeen: 1, hintsScale: 1, hintsWide: 0, hintsTall: 0, hintsFrame: false, size: 1, opacity: 1, card: 1, seeWall: 1, seeCards: 1, look: "pine", text: 0.95, icons: 1, wall: "", paper: "", paperDim: 0.65, pen: "", font: "", nav: "", binds: "", corners: "soft", winter: true, notifyLaws: true, timerSound: true, bindSound: true, timerPlace: "top-right",
  games: ["GTA5.exe", "GTA5_Enhanced.exe", "ragemp_v.exe"],
};
export const LIMITS = { openDelay: [0, 10_000], lineDelay: [0, 10_000], size: [0.7, 1.4], opacity: [0.4, 1], text: [0.85, 1.3], icons: [0.8, 1.6], hintsFill: [0, 1], hintsSeen: [0, 1], hintsScale: [0.6, 2], hintsWide: [0, 1600], hintsTall: [0, 1200], paperDim: [0, 0.9], card: [0.7, 1.5], seeWall: [0.05, 1], seeCards: [0, 1] };
/** What kept settings from before a change do not bring along. `paced` is missing in those from before 1.33.3: everybody began then anew.
 * `chatF6` is missing from the time when the chat key began as T, though Quant RP opens its chat with F6: a T from then goes too.
 * `bare` is missing where the hint still had the first background, 0.15: who never moved that slider gets the present one. */
export const stale = (kept, k) => (!kept?.bare && k === "hintsFill" && kept?.hintsFill === 0.15) || (!kept?.chatF6 && k === "chatKey" && kept?.chatKey === "T") || (!kept?.paced && (k === "openDelay" || k === "lineDelay"));
/** Settings kept from before, with the rest as it is by default. The pace of sending began anew once (`stale`),
 * and whatever a person chooses afterwards stays. Who never touched the interface gets the present one.
 * `held`: a bind or a timer already has F6, so the chat key stays as it was. */
export function settingsFrom(kept = {}, held = false) {
  const { look, text, corners } = DEFAULTS, all = { ...DEFAULTS, ...kept };
  if ("look" in kept && !kept.look && !["wall", "pen", "font", "nav", "binds", "corners"].some((k) => kept[k]) && (kept.text ?? 1) === 1) Object.assign(all, { look, text, corners });
  for (const k of ["openDelay", "lineDelay", "hintsFill"]) if (stale(kept, k)) all[k] = DEFAULTS[k];
  const own = ["showKey", "powerKey", "lawsKey", "explainKey", "wheelKey", "setKey", "shotKey", "recordKey", "finesKey", "shiftKey"].some((k) => all[k] === "F6");
  if (stale(kept, "chatKey") || !("chatKey" in kept)) all.chatKey = held || own ? "T" : DEFAULTS.chatKey;
  delete all.instant; // Until 1.64.0 a text could also be typed letter by letter.
  all.swift = all.paced = all.bare = all.chatF6 = true;
  return all;
}

/** Where people can thank the author; ui/art/support.svg holds the same address as a code. */
export const SUPPORT = "https://donatello.to/Lil_Skuffff";
