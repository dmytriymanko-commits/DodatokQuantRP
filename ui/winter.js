// Snow and a string of lights until the Old New Year is over (the end of 14 January, Kyiv). Then it is gone by itself, also from a program that nobody updated.
export const WINTER_ENDS = Date.parse("2027-01-15T00:00:00+02:00");
export const isWinter = (now = Date.now()) => now < WINTER_ENDS;

const FLAKES = 34, SWAGS = 8, PER_SWAG = 4, SAG = 11;
/** Where the bulbs hang, in percent of the width and in pixels from the top: every swag of the wire is a parabola. */
export const bulbs = () => Array.from({ length: SWAGS * PER_SWAG }, (_, i) => { const t = (i % PER_SWAG + .5) / PER_SWAG; return { left: (Math.floor(i / PER_SWAG) + t) / SWAGS * 100, top: 4 * SAG * t * (1 - t) }; });

/** The sheet that lies on the wallpaper, under everything that is read or pressed. */
export function winterSheet() {
  const NS = "http://www.w3.org/2000/svg", sheet = document.createElement("div"), wire = document.createElementNS(NS, "svg"), path = document.createElementNS(NS, "path");
  sheet.className = "winter"; sheet.setAttribute("aria-hidden", "true");
  const put = (name, vars) => { const el = document.createElement("i"); el.className = name; for (const [k, v] of Object.entries(vars)) el.style.setProperty(k, v); sheet.append(el); };
  // Even steps of the golden ratio: the flakes look scattered, and are the same after every start.
  for (let i = 0; i < FLAKES; i++) { const a = i * .618 % 1, b = i * .414 % 1, long = 11 + b * 13; put("flake", { left: `${a * 100}%`, "--d": `${2 + b * 4}px`, "--long": `${long}s`, "--from": `${-(i * .732 % 1) * long}s`, "--sway": `${(a - .5) * 90}px`, "--still": `${(i * .732 % 1) * 100}%`, "--dim": .3 + b * .45 }); }
  wire.setAttribute("viewBox", `0 0 ${SWAGS * 100} ${SAG}`); wire.setAttribute("preserveAspectRatio", "none");
  path.setAttribute("d", `M0 0${` q50 ${SAG * 2} 100 0`.repeat(SWAGS)}`); wire.append(path); sheet.append(wire);
  bulbs().forEach((b, i) => put("bulb-light", { left: `${b.left}%`, top: `${b.top}px`, "--glow": ["#ff5d5d", "#ffd23f", "#4cd08a", "#5db4ff"][i % 4], "--from": `${-(i % 4) * .9}s` }));
  return sheet;
}
