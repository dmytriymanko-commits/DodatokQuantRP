/** People sign in on this site, through Discord. */
export const SITE = "https://beagle-family.up.railway.app";

// The interface everybody begins with is the one the owner of Dodatok made for themselves.
export const DEFAULTS = {
  lang: "uk", on: true, onTop: true, order: [], tiles: [], showKey: "F9", powerKey: "F10", lawsKey: "", wheelKey: "", shotKey: "", recordKey: "", chatKey: "T",
  openDelay: 200, lineDelay: 1500, instant: true, size: 1, opacity: 1, look: "pine", text: 0.95, icons: 1, wall: "", pen: "", font: "", nav: "", binds: "", corners: "soft", notifyLaws: true, timerSound: true, timerPlace: "top-right",
  games: ["GTA5.exe", "GTA5_Enhanced.exe", "ragemp_v.exe"],
};
export const LIMITS = { openDelay: [50, 2000], lineDelay: [300, 10_000], size: [0.7, 1.4], opacity: [0.4, 1], text: [0.85, 1.3], icons: [0.8, 1.6] };
/** Settings kept from before, with the rest as it is by default. Who never touched the interface gets the present one. */
export function settingsFrom(kept = {}) {
  const { look, text, corners } = DEFAULTS, all = { ...DEFAULTS, ...kept };
  if ("look" in kept && !kept.look && !["wall", "pen", "font", "nav", "binds", "corners"].some((k) => kept[k]) && (kept.text ?? 1) === 1) Object.assign(all, { look, text, corners });
  return all;
}

/** Where people can thank the author; ui/art/support.svg holds the same address as a code. */
export const SUPPORT = "https://donatello.to/Lil_Skuffff";
