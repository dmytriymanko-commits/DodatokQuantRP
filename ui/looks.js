// The looks a person chooses from. The colours are in looks.css; here is how each one is laid out:
// nav: a list with names, a narrow rail of icons, a dock at the bottom, or a button that opens the list; binds: tiles, rows or small tiles.
import { T } from "./lang.js";
export const LOOKS = [
  { id: "ember", name: "Жар", nav: "side", binds: "tiles" },
  { id: "glass", name: "Скло", nav: "dock", binds: "tiles" },
  { id: "day", name: "День", nav: "side", binds: "tiles" },
  { id: "patrol", name: "Патруль", nav: "rail", binds: "rows" },
  { id: "neon", name: "Неон", nav: "dock", binds: "small" },
  { id: "ink", name: "Чорнило", nav: "rail", binds: "rows" },
  { id: "terminal", name: "Термінал", nav: "side", binds: "rows" },
  { id: "pine", name: "Ялинка", nav: "side", binds: "small" },
  { id: "sunset", name: "Вайнвуд", nav: "dock", binds: "tiles" },
  { id: "carbon", name: "Карбон", nav: "rail", binds: "small" },
];
export const lookOf = (id) => LOOKS.find((l) => l.id === id) ?? LOOKS[0];

// What a person may change on top of a look. An empty value means "as in the look".
export const FONTS = { geologica: "Geologica", montserrat: "Montserrat", nunito: "Nunito", comfortaa: "Comfortaa" };
export const NAVS = { side: "Список збоку", rail: "Збоку лише іконки", dock: "Знизу", menu: "Кнопка «Меню»" };
export const LISTS = { tiles: "Великі плитки", small: "Малі плитки", rows: "Рядки" };
export const CORNERS = { sharp: "Прямі", soft: "М'які", round: "Круглі" };
export const WALLS = ["#0f1216", "#1b2230", "#13261f", "#2a1830", "#3a1a1c", "#3b3f46", "#cfd8e3", "#f4f5f7", "#f3e9dc"];
export const PENS = ["#ffab2e", "#ff6b4a", "#ff5cc8", "#a78bfa", "#4f8dff", "#2cc3d6", "#3ecf8e", "#d8dee8"];
const CHOICES = { font: FONTS, nav: NAVS, binds: LISTS, corners: CORNERS };
export const PLAIN = { wall: "", pen: "", font: "", nav: "", binds: "", corners: "" };
/** The value to keep for a setting of the interface, or undefined when it makes no sense. */
export function interfaceValue(key, value) {
  if (key === "look") return LOOKS.some((l) => l.id === value) ? value : undefined;
  if (value === "" && key in PLAIN) return "";
  if (key === "wall" || key === "pen") return /^#[0-9a-f]{6}$/i.test(value) ? value.toLowerCase() : undefined;
  return CHOICES[key] && Object.hasOwn(CHOICES[key], value) ? value : undefined;
}

// ---- What a person made of the looks. Nothing they chose is thrown away.
/** Sizes and transparency. Interfaces saved before 1.37.0 know nothing of the last three, for them those are as at the start. */
export const SIZES = ["size", "opacity", "text", "icons", "card", "seeWall", "seeCards"];
const OWN = Object.keys(PLAIN), WHOLE = ["look", ...OWN, ...SIZES], SAVED_MAX = 12;
const whole = (one) => ({ ...one, card: one.card ?? 1, seeWall: one.seeWall ?? 1, seeCards: one.seeCards ?? 1 });
/** How many binds stand side by side: fewer when they are bigger, more when they are smaller. */
export const columns = (list, card) => list === "rows" ? 1 : Math.max(1, Math.round((list === "small" ? 3 : 2) / card));
const pick = (from, keys) => Object.fromEntries(keys.map((k) => [k, from[k]]));
/** Another look: it comes with what the person had changed in it before, and the present one remembers its own changes. */
export function wear(settings, id) {
  const now = lookOf(settings.look).id;
  settings.own = { ...settings.own, [now]: pick(settings, OWN) };
  Object.assign(settings, PLAIN, settings.own[id], { look: id });
}
/** Saves the whole interface under a name; the same name is written over. Returns the name, or "" when there is no room. */
export function keepInterface(settings, name) {
  const saved = settings.saved ?? [], base = T(lookOf(settings.look).name);
  let title = String(name ?? "").trim().slice(0, 30);
  for (let n = 1; !title; n++) if (!saved.some((s) => s.name === `${base} ${n}`)) title = `${base} ${n}`;
  const at = saved.findIndex((s) => s.name === title);
  if (at < 0 && saved.length >= SAVED_MAX) return "";
  const one = { name: title, ...pick(settings, WHOLE), look: lookOf(settings.look).id };
  settings.saved = at < 0 ? [...saved, one] : saved.with(at, one);
  return title;
}
export function useInterface(settings, name) {
  const one = settings.saved?.find((s) => s.name === name);
  if (!one) return false;
  wear(settings, one.look);
  Object.assign(settings, pick(whole(one), WHOLE));
  return true;
}
export const isWorn = (settings, one) => WHOLE.every((k) => (k === "look" ? lookOf(settings.look).id : whole(settings)[k]) === whole(one)[k]);

// ---- Colours: whatever is chosen, the text stays readable.
const parts = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const light = (hex) => { const [r, g, b] = parts(hex).map((v) => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
export const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };
const best = (on, ...of) => of.sort((a, b) => contrast(b, on) - contrast(a, on))[0];
export const inkOn = (wall) => best(wall, "#f6f7f9", "#14181e");
/** Moves a colour towards the text's until it can be told from the wallpaper. */
export function penOn(pen, wall) {
  const ink = parts(inkOn(wall));
  for (let k = 0; k < 1; k += .1) {
    const c = `#${parts(pen).map((v, i) => Math.round(v + (ink[i] - v) * k).toString(16).padStart(2, "0")).join("")}`;
    if (contrast(c, wall) >= 3) return c;
  }
  return inkOn(wall);
}
