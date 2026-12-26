/** People sign in on this site, through Discord. */
export const SITE = "https://beagle-family.up.railway.app";

// The interface everybody begins with is the one the owner of Dodatok made for themselves.
export const DEFAULTS = {
  lang: "uk", on: true, onTop: true, order: [], tiles: [], showKey: "F9", powerKey: "F10", lawsKey: "", wheelKey: "", setKey: "", shotKey: "", recordKey: "", chatKey: "T",
  openDelay: 0, lineDelay: 0, instant: true, swift: true, hints: false, hintsFill: 0.15, size: 1, opacity: 1, look: "pine", text: 0.95, icons: 1, wall: "", pen: "", font: "", nav: "", binds: "", corners: "soft", notifyLaws: true, timerSound: true, timerPlace: "top-right",
  games: ["GTA5.exe", "GTA5_Enhanced.exe", "ragemp_v.exe"],
};
export const LIMITS = { openDelay: [0, 10_000], lineDelay: [0, 10_000], size: [0.7, 1.4], opacity: [0.4, 1], text: [0.85, 1.3], icons: [0.8, 1.6], hintsFill: [0, 1] };
export const PACE = ["openDelay", "lineDelay", "instant"];
/** Settings kept from before, with the rest as it is by default. `swift` is missing in those from before 1.30.0: everybody began then anew
 * with whole messages and no pauses, and whatever they choose afterwards stays. Who never touched the interface gets the present one. */
export function settingsFrom(kept = {}) {
  const { look, text, corners } = DEFAULTS, all = { ...DEFAULTS, ...kept };
  if ("look" in kept && !kept.look && !["wall", "pen", "font", "nav", "binds", "corners"].some((k) => kept[k]) && (kept.text ?? 1) === 1) Object.assign(all, { look, text, corners });
  if (!kept.swift) for (const k of PACE) all[k] = DEFAULTS[k];
  return all;
}

/** Where people can thank the author; ui/art/support.svg holds the same address as a code. */
export const SUPPORT = "https://donatello.to/Lil_Skuffff";
