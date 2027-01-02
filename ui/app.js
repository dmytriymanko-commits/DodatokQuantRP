import { inOrder, moved, sortable, sortableTiles, tilesOf } from "./order.js";
import { HINT_LEAST, hintGrid, leastTall, pulled, stretched } from "./pulled.js";
import { risky } from "./risky.js";
import { safeKey } from "./keys.js";
import { PARTS, partOf } from "./rules.js";
import { CORNERS, FONTS, LISTS, LOOKS, NAVS, PENS, WALLS, columns, inkOn, isWorn, lookOf, penOn } from "./looks.js";
import { LANGS, T, lang, locale, setLang } from "./lang.js";
import { WHEEL_MOST, spokeAt } from "./wheel.js";
import { isFrozen, statusOf } from "./pause.js";
import { isWinter, winterSheet } from "./winter.js";
import { codeOf, inLaw, isArticle, marksFor } from "./codes.js";
import { hits, snippet, wordsOf } from "./find.js";
import { helpFor, helpFound } from "./help.js";
import { linksIn } from "./links.js";
import { findArticles, money, totalOf } from "./fines.js";
import { countsOf, periodOf, report, shiftsIn, spent } from "./shift.js";
const { call, onState, onNote } = window.binder;
/** The window above the game shows only the laws, the rules and the lawyer. */
const TIMERS = location.hash === "#timers", HINTS = location.hash === "#hints", WHEEL = location.hash === "#wheel" || TIMERS || HINTS, ASK = location.hash === "#ask", ALONE = ASK || WHEEL || location.hash === "#laws";
let state = await call("state");
setLang(state.settings.lang); document.documentElement.lang = lang;

/** h("p.hint", {onclick}, "text", child): text is always text, never markup. */
function h(tag, props, ...children) {
  if (props instanceof Node || typeof props !== "object" || Array.isArray(props) || props === null) { children.unshift(props); props = {}; }
  const [name, ...classes] = tag.split(".");
  const el = document.createElement(name);
  if (classes.length) el.className = classes.join(" ");
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k in el && typeof v !== "string") el[k] = v;
    else if (v !== undefined && v !== false && v !== null) el.setAttribute(k, v === true ? "" : v);
  }
  el.append(...children.flat(3).filter((c) => c !== null && c !== undefined && c !== false && c !== ""));
  return el;
}
const ICONS = {
  close: "M6 6l12 12M18 6 6 18",
  phone: "M8 3h8a1.5 1.5 0 0 1 1.5 1.5v15A1.5 1.5 0 0 1 16 21H8a1.5 1.5 0 0 1-1.5-1.5v-15A1.5 1.5 0 0 1 8 3zM11 18h2",
  list: "M4 7h16M4 12h16M4 17h16",
  binder: "M4 7h16v10H4zM8.5 13.5h7", laws: "M12 5v14M8.5 19h7M5 8h14M5 8l-2.5 5.5h5zM19 8l-2.5 5.5h5z", profile: "M12 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM5 19.5c.6-3.2 3.4-5 7-5s6.4 1.8 7 5",
  rules: "M7 4h10v16H7zM10 8.500h4M10 12h4M10 15.500h2.500",
  gear: "M12 14.8a2.8 2.8 0 1 0 0-5.6 2.8 2.8 0 0 0 0 5.6zM12 18.5a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8",
  tools: "M14.5 6.5a4 4 0 0 1 5-3.8l-2.6 2.6 1.8 1.8 2.6-2.6a4 4 0 0 1-5.3 4.9L8.5 17a2.1 2.1 0 0 1-3-3l9-7.5z",
  power: "M12 4v8M7 7.5a7 7 0 1 0 10 0", hide: "M4 4l16 16M10.5 6.2A9 9 0 0 1 12 6c4.5 0 7.5 3.5 9 6a14 14 0 0 1-2.5 3.2M6.5 8A14 14 0 0 0 3 12c1.5 2.5 4.5 6 9 6a9 9 0 0 0 3.5-.7",
  back: "M19 12H5M11 6l-6 6 6 6", forward: "M5 12h14M13 6l6 6-6 6",
  play: "M8 5.5v13l10.5-6.5z", stop: "M7 7h10v10H7z", edit: "M5 19h3.5L18 9.5 14.5 6 5 15.5z", plus: "M12 6v12M6 12h12", refresh: "M19 12a7 7 0 1 1-2-5M19 4v4h-4", down: "M12 5v14M7 14l5 5 5-5", pin: "M9 4h6M10 4v6l-3 4h10l-3-4V4M12 14v6", up: "M12 19V5M7 10l5-5 5 5", back: "M19 12H5M10 7l-5 5 5 5",
  idea: "M9.5 18h5M10.5 21h3M9.5 18c0-2.500-3.500-3.700-3.500-8a6 6 0 0 1 12 0c0 4.300-3.500 5.500-3.500 8",
  picture: "M4 5.500h16v13H4zM4 15.500l4.500-4 4 3.500 3-2.500 4.500 3.500M15.500 9.500h.01",
  stream: "M4 5h16v11H4zM9 20h6M12 16v4", explain: "M4.500 5h15v11h-8l-4 3.500V16h-3zM10 9a2 2 0 1 1 2.800 1.800c-.600.300-.800.600-.800 1.200M12 13.800v.100", enter: "M19 6v5a3 3 0 0 1-3 3H5M9 10l-4 4 4 4", grip: "M9 6h.100M15 6h.100M9 12h.100M15 12h.100M9 18h.100M15 18h.100", fold: "M7 10l5 5 5-5", code: "M9 8l-4 4 4 4M15 8l4 4-4 4", timers: "M12 20.500a7.500 7.500 0 1 0 0-15 7.500 7.500 0 0 0 0 15zM12 9v4l2.500 2M10 3h4M12 3v2.500", notes: "M6.500 4h11v16h-11zM9.500 8.500h5M9.500 12h5M9.500 15.500h3M4.500 8h3M4.500 12h3M4.500 16h3",
  help: "M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM9.800 10a2.200 2.200 0 1 1 3.200 2c-.700.400-1 .800-1 1.500M12 16.200v.100",
  star: "M12 4.500l2.300 4.900 5.200.7-3.800 3.700.9 5.300L12 16.500l-4.600 2.600.9-5.300L4.500 10.100l5.200-.7z", chat: "M4.500 5.500h15v10.500h-9l-4 3.500V16h-2z",
  cross: "M7 7l10 10M17 7L7 17", triggers: "M4 6.500h9M4 11h6M13 13l7 3-3 1.200L15.500 20.500zM4 15.500h5", caret: "M9 4.500c2 0 3 .800 3 2.500v10c0 1.700-1 2.500-3 2.500M15 4.500c-2 0-3 .800-3 2.500v10c0 1.700 1 2.500 3 2.500M10 12h4",
  shift: "M5 5h14v15H5zM9 3v4M15 3v4M5 10h14M9 15l2 2 4-4", fines: "M6 3.500h12v17H6zM9 7h6M9 11.500h.100M12 11.500h.100M15 11.500h.100M9 15h.100M12 15h.100M15 15h.100",
  clock: "M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 7.500V12l3 2",
  trash: "M5 7.5h14M9.5 7.5V5h5v2.5M7 7.5l.8 11.5h8.4L17 7.5M10.5 11v4.5M13.5 11v4.5",
  folder: "M3.5 7.5v10a1.5 1.5 0 0 0 1.5 1.5h14a1.5 1.5 0 0 0 1.5-1.5v-8A1.5 1.5 0 0 0 19 8h-7l-2-2.5H5A1.5 1.5 0 0 0 3.5 7z",
  cart: "M3.5 5H6l2 10h9.5l2-7.5H6.6M9.5 19.5h.01M16 19.5h.01",
};
function icon(name) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"), path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  svg.setAttribute("viewBox", "0 0 24 24"); svg.setAttribute("class", "i"); svg.setAttribute("aria-hidden", "true"); path.setAttribute("d", ICONS[name]); svg.append(path);
  return svg;
}
const $ = (id) => document.getElementById(id);
const plural = (n, one, few, many) => `${n} ${{ one, few }[new Intl.PluralRules(lang).select(n)] ?? many}`;
const KEY = { Mouse3: T("Коліщатко"), Mouse4: T("Миша 4"), Mouse5: T("Миша 5"), Up: "↑", Down: "↓", Left: "←", Right: "→", Space: T("Пробіл"), numadd: "Num +", numsub: "Num −", nummult: "Num ×", numdiv: "Num ÷", numdec: "Num ." };
const keyName = (k) => KEY[k] ?? (/^num\d$/.test(k) ? `Num ${k[3]}` : k);
const keysOf = (hotkey) => hotkey.split(/\+(?=.)/).map(keyName);
const clockOf = (at) => new Date(at).toLocaleTimeString(locale(), { hour: "2-digit", minute: "2-digit" });
const day = new Intl.DateTimeFormat(locale(), { day: "numeric", month: "long", year: "numeric" });
const when = new Intl.DateTimeFormat(locale(), { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
const penned = new DOMParser().parseFromString(await (await fetch("art/whats-new.svg")).text(), "text/html").querySelector("svg");

const NAV = [["binder", T("Біндер"), "binder"], ["laws", T("Законодавча база"), "laws"], ["rules", T("Правила сервера"), "rules"], ["explain", T("«Адвокат Бігль»"), "explain"], ["fines", T("Калькулятор покарань"), "fines"], ["shift", T("Журнал зміни"), "shift"], ["triggers", T("Тригери"), "triggers"], ["timers", T("Таймери"), "timers"], ["notes", T("Блокнот"), "notes"]];
/** The administrator closes and opens sections for everybody. A closed one opens only for them; whatever people keep there stays. */
const hidden = (page) => (state.user?.closed ?? ["binder"]).includes(page), closed = (page) => hidden(page) && !state.user?.admin;
const at = { page: "home", folder: "", edit: null, law: null, query: "", hit: -1, tab: "interface", shop: null, desk: "me", block: null, idea: "", before: "home", note: "", find: "", goto: "", event: "", bindFind: "", folded: [], fresh: [], parts: [], code: null, talk: 0, ask: "", asked: [], group: "", trigger: null, dropGroup: "" };
// The books from the forum are shown the same way. What is open and looked for in the other one waits on the shelf.
const BOOKS = {
  laws: { count: T("Законів зі змінами"), often: T("Тексти взято з форуму сервера. Зміни буде виділено кольором, доки ви не натиснете «Ознайомився»."), search: T("Пошук у законодавчій базі"), choose: T("Оберіть закон зліва"), loading: T("Завантажую законодавчу базу"), none: T("Законів ще немає"), fresh: T("Це новий закон."), gone: T("Цей закон прибрали з форуму. Після ознайомлення він зникне зі списку.") },
  rules: { count: T("Правил зі змінами"), often: T("Правила взято з форуму сервера. Зміни буде виділено кольором, доки ви не натиснете «Ознайомився»."), search: T("Пошук у правилах сервера"), choose: T("Оберіть правила зліва"), loading: T("Завантажую правила сервера"), none: T("Правил ще немає"), fresh: T("Це нові правила."), gone: T("Ці правила прибрали з форуму. Після ознайомлення вони зникнуть зі списку.") },
};
/** What the window above the game may show. */
const IN_GAME = (page) => page === "explain" || page === "fines" || Object.hasOwn(BOOKS, page ?? "");
const EMPTY = { law: null, query: "", hit: -1, lawText: null, found: { found: [], counts: {}, total: 0 } }, shelf = {};
let book = "laws", { lawText, found } = EMPTY;
function turn(to) {
  if (to === book) return;
  if (book) shelf[book] = { law: at.law, query: at.query, hit: at.hit, lawText, found };
  const { law, query, hit, ...rest } = shelf[to] ?? EMPTY;
  Object.assign(at, { law, query, hit }); ({ lawText, found } = rest); book = to;
}
// Where the person is, saved as they go: closing the program at any moment loses nothing.
let kept, keeping;
function keep(now) {
  if (!state.user || ASK || WHEEL || isFrozen(state.user)) return;
  const books = { ...shelf, [book]: { law: at.law, query: at.query } };
  for (const b in books) books[b] = { law: books[b].law, query: books[b].query };
  const view = ALONE ? { page: at.page, book, books } : { page: at.page === "news" ? "home" : at.page, news: at.page === "news", folder: at.folder, group: at.group, tab: at.tab, books, edit: at.edit, idea: at.idea, folded: at.folded, parts: at.parts, note: at.note, before: at.before }, text = JSON.stringify(view);
  if (text === kept) return;
  clearTimeout(keeping);
  const save = () => { kept = text; return call("view", ALONE ? "laws" : "main", view); };
  if (now) return save(); keeping = setTimeout(save, 200);
}
async function restore() {
  const v = state.view?.[ALONE ? "laws" : "main"];
  if (ALONE) at.page = IN_GAME(v?.page) ? v.page : "laws";
  if (!v) return;
  for (const k of ALONE ? [] : ["folder", "group", "tab", "edit", "idea", "folded", "parts", "before", "note"]) if (v[k] !== undefined) at[k] = v[k];
  if (!ALONE && Object.hasOwn(PAGES, v.page)) at.page = v.page;
  for (const name of Object.keys(BOOKS)) {
    const { law, query = "" } = v.books?.[name] ?? {}, there = law && state[name].list.some((l) => l.id === law);
    shelf[name] = { ...EMPTY, query, found: query ? await call("searchLaws", name, query) : EMPTY.found, ...(there ? { law, lawText: await call("law", name, law) } : {}) };
  }
  if (at.page === "talk" && !state.user.talk) at.page = "home";
  const now = [at.page, v.book].find((b) => Object.hasOwn(BOOKS, b ?? "")) ?? "laws"; book = ""; turn(now);
}
/** Runs a request and shows what went wrong. True when it went well. */
/** The name of a version for people; older ones have only their number. */
const versionName = (v) => state.names?.[v] ?? v;
async function ask(name, ...args) { const r = await call(name, ...args); if (r?.error) { say(r.error, "error"); return false; } return r ?? true; }

function say(text, kind = "info", go) {
  if (kind === "law" && at.page === go && document.hasFocus()) return;
  const note = h(go ? "button.note" : "div.note", go ? { onclick: () => { note.remove(); follow(go); } } : {}, text);
  note.classList.add(kind);
  if (kind !== "law") document.querySelectorAll(".note.info, .note.error").forEach((n) => n.remove());
  while ($("notes").children.length > 2) $("notes").firstChild.remove();
  $("notes").append(note);
  setTimeout(() => note.remove(), kind === "law" ? 15_000 : 6000);
}
function follow(go) { const [page, id] = go.split(":"); if (id) { turn(page); at.page = page; openLaw(id); } else open(go); }
function open(page) {
  unfold(false);
  if (page === "idea" && at.page !== "idea") at.before = at.page;
  if (page === "profile" && at.page === "profile") at.desk = "me"; // pressed once more, the menu leads to the profile itself
  if (page === "profile" && state.user.admin && at.desk !== "me" && !(at.desk in logs)) openDesk();
  if (Object.hasOwn(BOOKS, page)) { turn(page); freshen().then((now) => now && render(true)); }
  if (page === book) document.querySelectorAll(".note.law").forEach((n) => n.remove());
  Object.assign(at, { page, naming: undefined, edit: null, shop: null, shelf: false, timer: null }); if (page === "news") call("readNews"); render(true);
}

// ---- Back and forward
const trail = []; let step = -1;
/** Where the person is now. An unfinished form goes along, so coming back to it loses nothing. */
const spot = () => ({ page: at.page, folder: at.page === "binder" ? at.folder : "", tab: at.page === "settings" ? at.tab : "", desk: at.page === "profile" ? at.desk : "", talk: at.page === "profile" ? at.talk : 0, law: Object.hasOwn(BOOKS, at.page) ? at.law : null, edit: at.edit, shop: at.shop, shelf: Boolean(at.shelf), timer: at.timer });
const spotKey = (p) => JSON.stringify([p.page, p.folder, p.tab, p.desk, p.talk, p.law, p.edit && [p.edit.id], Boolean(p.shop), p.shelf, p.timer && [p.timer.id]]);
function mark() {
  const here = spot();
  if (step >= 0 && spotKey(trail[step]) === spotKey(here)) trail[step] = here;
  else { trail.splice(++step, Infinity, here); if (trail.length > 100) { trail.shift(); step--; } }
  walkers();
}
/** -1 goes back, 1 goes forward. */
function walk(by) {
  const p = trail[step + by];
  if (!p || !state.user || isFrozen(state.user)) return;
  capturing?.(); step += by;
  if (Object.hasOwn(BOOKS, p.page)) turn(p.page);
  const { law, folder, tab, desk, ...rest } = p;
  Object.assign(at, rest, { block: null }, p.page === "binder" && { folder }, tab && { tab }, desk && { desk });
  if (p.page === "news") call("readNews");
  if (p.page === "profile" && state.user.admin && desk !== "me" && !(desk in logs)) openDesk();
  if (law && law !== at.law) return openLaw(law);
  if (Object.hasOwn(BOOKS, p.page) && !law) { at.law = null; at.hit = -1; lawText = null; }
  render(true);
}
function walkers() {
  $("walk").hidden = !state.user || ASK || isFrozen(state.user);
  for (const [b, by, name, picture] of [[$("back"), -1, T("Назад"), "back"], [$("forward"), 1, T("Вперед"), "forward"]]) {
    if (!b.firstChild) { b.append(icon(picture)); b.addEventListener("click", () => walk(by)); }
    b.disabled = !trail[step + by]; b.title = `${name} (${by < 0 ? "←" : "→"})`; b.setAttribute("aria-label", name);
  }
}
// The arrows belong to a field, a list or a card while one of them is in use.
if (!WHEEL && !ASK) addEventListener("keydown", (e) => {
  const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
  if (!by || e.defaultPrevented || e.ctrlKey || e.shiftKey || e.metaKey || capturing || !$("menu").hidden || e.target.closest?.("input, textarea, select, [contenteditable]")) return;
  e.preventDefault(); walk(by);
});

// ---- Frame
let taps = 0, tapTimer;
/** The letter D with a plus inside: an addition to the game. It takes the colour of the chosen look. */
function logo() {
  const NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg"), path = document.createElementNS(NS, "path");
  svg.setAttribute("viewBox", "0 0 64 64"); svg.setAttribute("aria-hidden", "true"); svg.setAttribute("class", "logo");
  path.setAttribute("fill-rule", "evenodd"); path.setAttribute("d", "M14 6h17c15 0 27 11.5 27 26S46 58 31 58H14a8 8 0 0 1-8-8V14a8 8 0 0 1 8-8zM25.5 18v9.5H16v9h9.5V46h9v-9.5H44v-9h-9.5V18z");
  const cap = document.createElementNS(NS, "path"); cap.setAttribute("class", "snowcap");
  cap.setAttribute("d", "M4 17C3 8 8 3 14 3h17c10 0 18 4 22 11 1 3-3 5-6 2-2 4-6 3-7 0-2 5-7 5-9 1-2 4-7 4-8 0-2 5-7 5-9 2-3 4-9 3-10-2z");
  svg.append(path, cap);
  return svg;
}
/** The winter mood, for the tablet itself and not for the small windows above the game. */
function winter(on) {
  const root = document.documentElement; if (on === root.hasAttribute("data-winter")) return;
  root.toggleAttribute("data-winter", on);
  if (on) document.querySelector(".tablet").prepend(winterSheet()); else document.querySelector(".winter")?.remove();
}
function winterSwitch() { const box = h("input", { type: "checkbox", "aria-label": T("Зимовий настрій"), onchange: () => call("set", "winter", box.checked) }); box.checked = state.settings.winter; return box; }
function brand(big) {
  return h(big ? "div.brand" : "button.brand", { "aria-label": big ? "Dodatok by Lil Beagle" : T("Dodatok, головна сторінка"), title: big ? "" : T("Головна сторінка"), "aria-current": !big && at.page === "home" && "page", onclick: () => { tap(); if (!big && at.page !== "home") open("home"); } }, logo(), h("span", "Dodatok"), h("small", "by Lil Beagle"));
}
/** Five quick taps on the logo or the signature let the beagle out. */
function tap() {
  clearTimeout(tapTimer); tapTimer = setTimeout(() => (taps = 0), 1500);
  if (++taps < 5 || document.querySelector(".beagle")) return;
  taps = 0;
  const dog = h("div.beagle", h("img", { src: "art/run.svg", alt: "" }));
  dog.addEventListener("animationend", (e) => e.target === dog && dog.remove());
  document.querySelector(".screen").append(dog);
}
$("sign").addEventListener("click", tap);
$("idea").append(icon("idea"), T("Поділитись ідеєю")); $("idea").title = T("Поділитись ідеєю"); $("idea").addEventListener("click", () => open("idea"));
function whatsNew(fresh) {
  // The handwriting is drawn for Ukrainian; English is written in the font of the signature.
  const svg = lang === "en" ? h("span.penned", T("Що нового?")) : penned.cloneNode(true);
  const b = h("button.whats-new", { onclick: () => open("news"), "aria-current": at.page === "news" && "page", title: fresh ? T("Є оновлення") : "" }, h("span.bulb"), svg);
  b.classList.toggle("fresh", fresh);
  if (fresh && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const round = { duration: 6000, iterations: Infinity }, writing = 0.55;
    for (const s of svg.querySelectorAll("[data-at]")) {
      const [start, share] = s.dataset.at.split(" ").map(Number);
      s.style.strokeDasharray = "1 2";
      s.animate([{ strokeDashoffset: 1.1, offset: 0 }, { strokeDashoffset: 1.1, offset: start * writing }, { strokeDashoffset: 0, offset: Math.min(1, (start + share) * writing) }, { strokeDashoffset: 0, offset: 1 }], round);
    }
    if (lang === "en") svg.animate([{ clipPath: "inset(-10% 100% -10% 0)", offset: 0 }, { clipPath: "inset(-10% 0 -10% 0)", offset: writing }, { clipPath: "inset(-10% 0 -10% 0)", offset: 1 }], round);
    svg.animate([{ opacity: 1 }, { opacity: 1, offset: .9 }, { opacity: 0, offset: .98 }, { opacity: 0 }], round);
  }
  return b;
}
/** What the person is in Dodatok, beside their photo. */
const STATUS = { admin: () => T("Адміністратор"), tester: () => "Beta-test" };
const badge = (u) => { const s = statusOf(u); return s && h(`em.status.${s}`, STATUS[s]()); };
/** The photo as in Discord. The moving copies lie over the still ones and show under the pointer (style.css). */
const face = (u) => {
  const layer = (cls, still, moving) => [h(`img.${cls}${still && moving ? ".rests" : ""}`, { src: still || moving, alt: "" }), still && moving && h(`img.${cls}.moves`, { src: moving, alt: "" })];
  return h("span.face", u.avatar ? layer("photo", u.avatar, u.moving) : [...u.name][0].toLocaleUpperCase("uk"), u.frame && layer("ring", u.frame.still, u.frame.src));
};
/** The list of sections under the button "Меню", for who keeps it folded (nav: "menu"). */
const unfolded = () => document.documentElement.hasAttribute("data-unfolded");
function unfold(on) {
  if (on === unfolded()) return;
  document.documentElement.toggleAttribute("data-unfolded", on); $("sections").setAttribute("aria-expanded", String(on));
  if (on) (side?.querySelector(".nav [aria-current]") ?? side?.querySelector(".nav button"))?.focus({ focusVisible: false });
}
$("sections").append(icon("list"), h("span"), h("i.spark"));
$("sections").addEventListener("click", () => unfold(!unfolded()));
addEventListener("pointerdown", (e) => { if (!e.target.closest(".side, .sections")) unfold(false); });
addEventListener("blur", () => unfold(false));
addEventListener("keydown", (e) => { if (e.key === "Escape" && unfolded()) { unfold(false); $("sections").focus(); } });
function sectionsButton() {
  const b = $("sections"), fresh = state.user && (Object.keys(BOOKS).some((x) => state[x].list.some((l) => l.kind)) || state.user.talk?.fresh || state.newsFresh || waits() > 0), says = fresh ? T("Меню розділів, є нове") : T("Меню розділів");
  b.hidden = !state.user || ALONE || ASK || isFrozen(state.user); b.classList.toggle("fresh", Boolean(fresh)); b.children[1].textContent = T("Меню"); b.title = says; b.setAttribute("aria-label", says);
}
let sideKey, side;
function sidebar() {
  const changed = Object.fromEntries(Object.keys(BOOKS).map((b) => [b, state[b].list.filter((l) => l.kind).length])), fresh = state.newsFresh, nav = inOrder(NAV, state.settings.order);
  // Rebuilt only when it says something new, so the handwriting and the neon run on undisturbed.
  const key = JSON.stringify([at.page, changed, fresh, state.user, nav]);
  if (key === sideKey || side?.querySelector("[data-sorting]")) return side;
  sideKey = key;
  const item = ([page, name, i]) => h("button", { onclick: () => open(page), "aria-current": at.page === page && "page", title: name, "aria-label": name }, icon(i), h("span", name), changed[page] > 0 && h("span.count", { title: BOOKS[page].count }, String(changed[page])));
  const menu = h("nav.nav", { "aria-label": T("Розділи") }, nav.map(item));
  sortable(menu, (from, to) => {
    const order = moved(nav, from, to).map(([id]) => id), held = document.activeElement?.closest(".nav button")?.getAttribute("aria-label");
    state.settings.order = order; call("set", "order", order); render();
    if (held) [...document.querySelectorAll(".nav button")].find((b) => b.getAttribute("aria-label") === held)?.focus({ focusVisible: false });
  });
  const { talk } = state.user, lampSays = talk && (talk.fresh ? T("Розробник відповів вам. Відкрити діалог") : T("Відкрити діалог із розробником"));
  side = h("aside.side", brand(), menu, whatsNew(fresh), h("div.mine", talk && h(`button.lamp${talk.fresh ? ".fresh" : ""}`, { onclick: () => open("talk"), title: lampSays, "aria-label": lampSays, "aria-current": at.page === "talk" && "page" }, icon("idea")),
    h("button.me", { onclick: () => open("profile"), "aria-current": at.page === "profile" && "page", title: T("Профіль"), "aria-label": T`Профіль: ${state.user.name}` }, face(state.user), badge(state.user), h("span", state.user.name, h("small", `@${state.user.username}`)), waits() > 0 && h("span.count", { title: T("Нові ідеї, оцінки та профілі на схвалення") }, String(waits())))));
  fittingSide.disconnect(); for (const box of [side, ...side.children]) fittingSide.observe(box);
  return side;
}
let closing = 0;
/** Closes the program itself. The first press asks, because beside it stands the button that only hides the tablet. */
async function exit() {
  if (closing) { await keep(true); return call("quit"); }
  closing = setTimeout(() => { closing = 0; bar(); }, 4000); bar();
  $("tools").querySelector(".exit").focus({ focusVisible: false });
}
$("support").addEventListener("click", () => call("support"));
$("invite").addEventListener("click", async () => { await call("invite"); say(T("Посилання скопійовано. Надішліть його другові.")); });
/** With large letters the top bar gives up its extras one by one, so nothing overlaps and the buttons on the right stay in the window. */
const BAR = document.querySelector(".bar");
function fit() {
  const [left, middle, tools] = BAR.children, end = (box) => Math.max(...[...box.children].map((e) => e.getBoundingClientRect().right));
  for (const tight of ["", "idea", "idea sign", "idea sign invite", "idea sign invite support"]) {
    BAR.dataset.tight = tight;
    if (end(left) + 8 <= middle.getBoundingClientRect().left && middle.getBoundingClientRect().right + 8 <= tools.getBoundingClientRect().left && BAR.scrollWidth <= BAR.clientWidth) break;
  }
}
/** The menu keeps every section and the profile inside the tablet: first it stands closer together, and only then it gets smaller. */
function fitSide() {
  if (!side?.isConnected) return;
  const lying = document.documentElement.dataset.nav === "dock", over = () => lying ? side.parentElement.clientWidth / side.scrollWidth : side.clientHeight / side.scrollHeight;
  side.style.zoom = "";
  for (const tight of ["", "some", "more"]) { side.dataset.tight = tight; if (over() >= 1) return; }
  for (let zoom = 1; zoom > .4 && over() < 1;) side.style.zoom = String(zoom = Math.floor(Math.min(zoom - .01, zoom * over()) * 100) / 100);
}
const fittingSide = new ResizeObserver(fitSide);
const fitting = new ResizeObserver(fit); for (const box of [BAR, ...BAR.children]) fitting.observe(box);
function bar() {
  $("clock").replaceChildren(h("b", new Date().toLocaleTimeString(locale(), { hour: "2-digit", minute: "2-digit" })), h("span", day.format(new Date())));
  const [dot, text] = !state.user ? ["", T("Вхід не виконано")] : state.running ? ["on", T("Надсилаю в чат")] : state.game.found ? ["on", T("Гру знайдено")] : ["wait", T("Чекаю на гру")];
  const still = isFrozen(state.user); walkers(); sectionsButton();
  $("status").replaceChildren(...still ? [] : [h(`span.dot${dot && `.${dot}`}`), text, state.user?.pause && h(state.user.admin ? "button.paused" : "span.paused", { onclick: () => state.user.admin && openPause(), title: T("Зараз Dodatok зупинено для всіх, крім адміністратора й тестувальників.") }, T("Технічна перерва"))].filter(Boolean));
  $("support").hidden = !state.user || still || ASK; $("support").firstChild.textContent = T("Підтримай автора");
  $("invite").hidden = $("support").hidden; $("invite").textContent = T("Запроси друга!"); $("invite").title = T("Відкрити сторінку, де можна завантажити Dodatok, і скопіювати посилання");
  if (ASK) {
    $("idea").hidden = true; $("status").textContent = "";
    $("tools").replaceChildren(h("button.tool", { onclick: () => call("askClose"), title: T`Закрити (${"Esc"})`, "aria-label": T("Не надсилати") }, icon("cross")));
    return;
  }
  if (ALONE) {
    $("status").replaceChildren(...state.user ? NAV.filter(([b]) => IN_GAME(b) && !closed(b)).map(([b, name]) => h("button.book", { "aria-pressed": String(at.page === b), onclick: () => open(b) }, name)) : []); $("idea").hidden = true;
    const key = state.settings[{ explain: "explainKey", fines: "finesKey" }[at.page] ?? "lawsKey"];
    $("tools").replaceChildren(h("button.tool", { onclick: () => call("hideLaws"), title: T`Закрити (${["Esc", key && keysOf(key).join(" + ")].filter(Boolean).join(T(" або "))})`, "aria-label": T("Закрити вікно") }, icon("cross")));
    return;
  }
  const on = state.settings.on;
  $("idea").hidden = !state.user || still; at.page === "idea" ? $("idea").setAttribute("aria-current", "page") : $("idea").removeAttribute("aria-current");
  $("tools").replaceChildren(...[
    state.user && !still && h("button.power.lit", { onclick: () => call("power"), "aria-pressed": String(on), title: on ? T("Вимкнути біндер") : T("Увімкнути біндер") }, h("span.glowdot"), on ? T("Увімкнено") : T("Вимкнено")),
    h("button.tool.gear", { onclick: () => showMenu($("menu").hidden), "aria-haspopup": "true", "aria-expanded": String(!$("menu").hidden), "aria-current": at.page === "settings" && state.user && "page", title: T("Налаштування"), "aria-label": T("Налаштування") }, icon("gear")),
    h(`button.tool.exit${closing ? ".sure" : ""}`, { onclick: exit, title: T("Закрити програму"), "aria-label": closing ? T("Точно закрити програму?") : T("Закрити програму") }, closing ? T("Закрити?") : icon("cross")),
  ].filter(Boolean));
  if (!$("menu").hidden) fillMenu();
}

// ---- The menu of the gear
const FLAGS = {
  uk: '<rect width="30" height="20" fill="#0057b7"/><rect y="10" width="30" height="10" fill="#ffd700"/>',
  en: '<rect width="30" height="20" fill="#012169"/><path d="M0 0l30 20M30 0L0 20" stroke="#fff" stroke-width="4"/><path d="M0 0l30 20M30 0L0 20" stroke="#c8102e" stroke-width="1.6"/><path d="M15 0v20M0 10h30" stroke="#fff" stroke-width="6.6"/><path d="M15 0v20M0 10h30" stroke="#c8102e" stroke-width="4"/>',
};
function flag(id) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 30 20"); svg.setAttribute("aria-hidden", "true"); svg.innerHTML = FLAGS[id];
  return svg;
}
let filled, pausing = false;
function fillMenu() {
  const { onTop, showKey } = state.settings, inside = state.user && !isFrozen(state.user), key = JSON.stringify([onTop, showKey, Boolean(inside), state.inStream, state.user?.admin, state.user?.pause, pausing]);
  if (key === filled) return;
  filled = key;
  const held = [...$("menu").querySelectorAll("button")].indexOf(document.activeElement);
  const go = (act) => () => { showMenu(false); act(); };
  $("menu").replaceChildren(...[
    h("button.item.pin", { onclick: () => call("pin"), "aria-pressed": String(onTop), title: onTop ? T("Поверх інших вікон: увімкнено") : T("Поверх інших вікон: вимкнено") }, icon("pin"), h("span", T("Закріпити вікно")), h("span.switch.small", h("span"))),
    inside && h("button.item.stream", { onclick: () => call("stream"), "aria-pressed": String(state.inStream), title: state.streamStays ? T("Поки ввімкнено, Dodatok видно і на демонстрації, і на скріншотах та записах.") : T("Поки ввімкнено, Dodatok видно і на демонстрації, і на скріншотах та записах. Після перезапуску вимикається саме.") }, icon("stream"), h("span", T("Видно на демонстрації")), h("span.switch.small", h("span"))),
    h("button.item", { onclick: go(() => call("hide")) }, icon("hide"), h("span", T("Приховати")), h("kbd.key", keyName(showKey))),
    inside && h("button.item", { onclick: go(() => open("settings")) }, icon("gear"), h("span", T("Налаштування"))),
    state.user?.admin && h("button.item.break-switch", { onclick: () => { pausing = !pausing; fillMenu(); }, "aria-pressed": String(Boolean(state.user.pause)), "aria-expanded": String(pausing) }, icon("tools"), h("span", T("Технічна перерва")), h("span.switch.small", h("span"))),
    state.user?.admin && pausing && h("div.confirm", { role: "group", "aria-label": T("Технічна перерва") }, h("p", state.user.pause ? T("Завершити перерву для всіх?") : T("Зупинити Dodatok для всіх, крім вас і тестувальників?")),
      h("div.rowed", h(`button.btn${state.user.pause ? "" : ".danger"}`, { onclick: async (e) => { e.target.disabled = true; const to = !state.user.pause; pausing = false; await turnPause(to); filled = ""; fillMenu(); } }, state.user.pause ? T("Так, завершити") : T("Так, почати")), h("button.btn.second", { onclick: () => { pausing = false; fillMenu(); } }, T("Скасувати")))),
    h("div.flags", { role: "group", "aria-label": T("Мова") }, Object.entries(LANGS).map(([id, name]) => h("button", { onclick: async () => { await keep(true); showMenu(false); call("language", id); }, "aria-pressed": String(id === lang), title: name, "aria-label": name }, flag(id)))),
  ].filter(Boolean));
  if (held >= 0) $("menu").querySelectorAll("button")[held]?.focus({ focusVisible: false });
}
function showMenu(on) { $("menu").hidden = !on; pausing = false; filled = ""; bar(); if (on) $("menu").querySelector("button").focus({ focusVisible: false }); }
addEventListener("pointerdown", (e) => { if (!$("menu").hidden && !e.target.closest("#menu, .gear")) showMenu(false); });
addEventListener("blur", () => { if (!$("menu").hidden) showMenu(false); });
addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("menu").hidden) { showMenu(false); $("tools").querySelector(".gear").focus(); } });

// ---- Sign-in
function gate() {
  return h("div.gate", brand(true), h("div", state.signing
    ? [h("h1", T("Підтвердьте на сайті")), h("ol.how", h("li", T("У браузері на цьому комп'ютері відкрився сайт Beagle Family. Увійдіть там через Discord, якщо ще не ввійшли.")), h("li", T("Натисніть «Підключити». Планшет запрацює сам за кілька секунд."))),
      h("div.rowed", h("button.btn.second", { onclick: () => ask("signIn") }, T("Відкрити сайт ще раз")), h("button.link", { onclick: () => call("cancelSignIn") }, T("Скасувати")))]
    : [h("h1", T("Планшет чекає на вхід")), h("p", T("Щоб він запрацював, увійдіть на сайті Beagle Family:")), h("ol.how", h("li", T("Натисніть кнопку нижче, і в браузері відкриється сайт.")), h("li", T("Увійдіть там через Discord.")), h("li", T("Підтвердьте, що планшет ваш."))),
      h("button.btn.enter", { onclick: () => ask("signIn") }, T("Увійти на сайті")), h("p.hint", T("Це потрібно зробити один раз. Планшет бачить лише ваше ім'я та аватар."))],
    h("p.hint", T`Версія ${state.version}`)));
}

/** The small lamp in a tab: lit while what the tab holds works in the game. A press turns it on or off and leaves the others alone. */
const lampDot = (name, on, turn) => h("button.lamp-dot", { type: "button", role: "switch", "aria-checked": String(on), title: on ? T`«${name}» працює в грі. Натисніть, щоб вимкнути` : T`«${name}» вимкнено. Натисніть, щоб увімкнути`, "aria-label": T`«${name}» працює в грі`, onclick: turn }, h("i"));

// ---- Binder
const pictureUrl = (id) => `picture://file/${id}`;
function binderPage() {
  const folders = [...new Set(state.binds.map((b) => b.folder))].filter(Boolean);
  if (at.folder && !folders.includes(at.folder)) at.folder = "";
  // The page opens on the profile that works, and follows it when a key in the game changes it.
  // After a start it stays on the tab that was open, and a press on a lamp moves nowhere.
  const works = atWork(folders); if (works !== null && works !== at.works && !at.turning && (works || at.works !== undefined)) at.folder = works; at.works = works;
  // Inside a category the binds stand under the headings their set came with, those without one first.
  const groupsOf = (list) => at.folder ? [...new Set(["", ...list.map((b) => b.group ?? "")])].flatMap((g) => list.filter((b) => (b.group ?? "") === g)) : list;
  const shown = groupsOf(state.binds.filter((b) => !at.folder || b.folder === at.folder));
  const off = (f) => state.off.includes(f);
  // One press shows a profile and puts it to work alone; with Ctrl it joins the others or leaves them. What works in the game is lit.
  const lit = (name) => works === null ? Boolean(name) && !off(name) : works === name;
  const tab = (name, label) => h(`button${lit(name) ? ".lit" : ""}`, { "aria-pressed": String(at.folder === name), title: !name ? T("У грі працюватимуть усі бінди") : lit(name) ? T("Працює в грі") : T`У грі працюватиме лише «${name}». Лампочка на вкладці вмикає його разом з іншими`, onclick: (e) => {
    if (name && (e.ctrlKey || e.metaKey)) return joinWork(name, !lit(name));
    if (works === name) { at.folder = name; at.code = null; render(true); } else workWith(name);
  } }, label);
  // A profile goes with all its binds, so the question names what will be lost.
  const lamp = (f) => lampDot(f, !off(f), async () => { at.turning = true; try { await joinWork(f, off(f)); state = await call("state"); render(true); } finally { at.turning = false; } });
  const profile = (f) => h(`span.closable${off(f) ? ".resting" : ""}`, lamp(f), tab(f, f), h("button.shut", { title: T`Видалити профіль «${f}»`, "aria-label": T`Видалити профіль «${f}»`, "aria-expanded": String(at.dropSet === f), onclick: () => { at.dropSet = at.dropSet === f ? "" : f; render(true); document.querySelector(".dropping .danger")?.focus(); } }, icon("close")));
  const dropping = (f) => {
    const n = state.binds.filter((b) => b.folder === f).length, leave = () => { at.dropSet = ""; render(true); };
    return h("div.alert.dropping", { onkeydown: (e) => { if (e.key === "Escape") { e.stopPropagation(); leave(); } } }, h("p", T`Видалити профіль «${f}» повністю? ${plural(n, T("бінд"), T("бінди"), T("біндів"))} ${state.shelf.some((s) => s.folders.includes(f)) ? T("зникне з біндера, а завантажений профіль лишиться в папці «Завантажені».") : T("30 днів чекатимуть у кошику.")}`),
      h("button.btn.danger", { onclick: async () => { at.dropSet = ""; if (await ask("bindsDrop", f)) say(T`Профіль «${f}» у кошику. Натисніть, щоб повернути.`, "info", "bin"); render(true); } }, T("Видалити")), h("button.btn.second", { onclick: leave }, T("Скасувати")));
  };
  // The first press asks, the second deletes. Only this person's own copy goes.
  const drop = (b) => {
    const name = T`Видалити: ${b.title}`, calm = () => { delete go.dataset.sure; go.setAttribute("aria-label", name); go.replaceChildren(icon("trash")); };
    const go = h("button.tool.drop", { title: T("Видалити"), "aria-label": name, onclick: async () => {
      if (!go.dataset.sure) { go.dataset.sure = "1"; go.setAttribute("aria-label", T("Точно видалити?")); go.replaceChildren(T("Видалити?")); setTimeout(calm, 4000); return; }
      if (await ask("deleteBind", b.id)) say(T`Бінд «${b.title}» у кошику. Натисніть, щоб повернути.`, "info", "bin");
    } }, icon("trash"));
    return go;
  };
  const row = (b) => {
    const next = state.scheduled[b.id], timed = b.flags?.includes("schedulable") && !b.image;
    const live = state.running === b.id || state.shown === b.id, go = live ? (b.image ? T("Сховати") : T("Зупинити")) : b.image ? T("Показати поверх гри") : T("Надіслати в гру"), bad = state.failedKeys.includes(b.hotkey);
    const li = h("li.bind", { "data-id": b.id, "data-words": `${b.title}\n${b.text}\n${b.folder}\n${b.group ?? ""}\n${keysOf(b.hotkey ?? "").join(" + ")}`.toLocaleLowerCase("uk") }, h("h2", at.folder && grip(b), b.title), b.image ? h("div.thumb", h("img", { src: pictureUrl(b.image), alt: "" })) : h("p", b.text.split("\n").map((l) => l.trim()).filter(Boolean).join("  ")),
      h("div.foot", h("div.keys", bad ? { title: T("Цю клавішу зайняла інша програма. Оберіть іншу.") } : {}, keyOnCard(b, bad), next && h("span.hint", T`далі о ${clockOf(next)}`), state.walk?.id === b.id && state.walk.at > 0 && h("span.hint", T`далі рядок ${state.walk.at + 1} з ${state.walk.of}`)),
        h("div.acts", state.walk?.id === b.id && state.walk.at > 0 && h("button.tool", { onclick: () => call("stepReset"), title: T("Почати з першого рядка"), "aria-label": `${T("Почати з першого рядка")}: ${b.title}` }, icon("refresh")), timed && h("button.tool.timed", { onclick: () => ask("schedule", b.id), "aria-pressed": String(Boolean(next)), title: next ? T("Зупинити розклад") : T`Надсилати кожні ${b.every ?? 10} хв`, "aria-label": `${next ? T("Зупинити розклад") : T("Надсилати за розкладом")}: ${b.title}` }, icon("clock")), !b.image && h("button.tool.sends", { "aria-pressed": String(b.enter !== false), onclick: () => ask("bindEnter", b.id), title: b.enter !== false ? T("Надсилає одразу. Натисніть, щоб текст лишався в чаті") : T("Лишає текст у чаті. Натисніть, щоб надсилало одразу"), "aria-label": T`Надсилати одразу: ${b.title}` }, icon("enter")), h("button.tool.go", { onclick: () => ask("fire", b.id), title: go, "aria-label": `${go}: ${b.title}` }, icon(live ? "stop" : "play")),
          h("button.tool", { onclick: () => { at.edit = { ...b, wheel: b.flags?.includes("showInWheel"), scheduled: b.flags?.includes("schedulable"), shot: b.flags?.includes("screenshotAfterBind"), record: b.flags?.includes("recordAfterBind"), step: b.flags?.includes("stepByStep"), count: state.shift.links[b.id] ?? "" }; render(true); }, title: T("Змінити"), "aria-label": T`Змінити: ${b.title}` }, icon("edit")), drop(b))));
    if (folded(b)) li.dataset.folded = "";
    li.classList.toggle("live", live); li.classList.toggle("idle", off(b.folder));
    return li;
  };
  const foldOf = (b) => `${at.folder}\n${b.group}`, folded = (b) => Boolean(at.folder && b.group && at.folded.includes(foldOf(b)));
  const heading = (b) => h("li.group", { "data-group": b.group }, h("button.fold", { "aria-expanded": String(!folded(b)), onclick: () => { const f = foldOf(b); at.folded = at.folded.includes(f) ? at.folded.filter((x) => x !== f) : [...at.folded, f].slice(-200); render(true); } }, icon("fold"), b.group, h("span.n", String(shown.filter((x) => x.group === b.group).length))));
  const list = shown.length > 0 && h("ul.binds.scroll", shown.map((b, i) => [at.folder && b.group && b.group !== shown[i - 1]?.group && heading(b), row(b)]));
  if (list && at.folder) sortCards(list);
  const find = h("input.bind-find", { type: "search", value: at.bindFind, placeholder: T("Пошук у біндах"), "aria-label": T("Пошук у біндах"), oninput: () => { at.bindFind = find.value; sift(); } }), none = h("p.hint", { hidden: true }, T("Нічого не знайдено."));
  /** Hides what does not fit without drawing the page again, so the field keeps its cursor. */
  function sift() {
    const words = at.bindFind.toLocaleLowerCase("uk").split(/\s+/).filter(Boolean); let seen = 0;
    for (const li of list ? list.children : []) { li.hidden = words.length ? li.dataset.group !== undefined || !words.every((w) => li.dataset.words.includes(w)) : li.dataset.folded !== undefined; if (li.dataset.id && !li.hidden) seen++; }
    none.hidden = !words.length || seen > 0;
  }
  sift();
  return h(`section.page.compact${state.settings.on ? "" : ".off"}`, h("div.head", h("h1", T("Біндер")), h("div.rowed.push", h("button.shop", { onclick: openShop, title: T("Готові профілі від інших гравців") }, icon("cart"), T("Магазин")),
      h("button.shop", { onclick: () => { at.shelf = true; render(true); }, title: T("Папка з профілями, які ви завантажили") }, icon("folder"), T("Завантажені"), state.shelf.length > 0 && h("span.n", String(state.shelf.length))),
      h("button.shop", { onclick: () => { at.take = !at.take; render(true); document.querySelector(".take input")?.focus(); }, "aria-expanded": String(Boolean(at.take)), title: T("Додати набір за кодом від друга") }, icon("code"), T("За кодом")),
      h("button.shop", { onclick: loadFile, title: T("Додати бінди з файлу .protocol, .bb або .json") }, icon("down"), T("З файлу")),
      h("button.shop", { onclick: saveFile, disabled: !state.binds.length, title: at.folder ? T`Зберегти категорію «${at.folder}» у файл .protocol` : T("Зберегти всі бінди у файл .protocol") }, icon("up"), T("У файл")),
      binButton(),
      h("button.btn", { onclick: () => { at.edit = { folder: at.folder, enter: true }; render(true); } }, icon("plus"), T("Новий бінд")))),
    at.take && takeForm(),
    !state.settings.on && h("div.alert", h("p", T("Біндер вимкнено, клавіші в грі не діють.")), h("button.btn", { onclick: () => call("power") }, T("Увімкнути"))),
    state.game.ownsScreen && h("div.alert", h("p", T("Гра займає екран повністю, тому Windows не показує поверх неї картинки, підказку й таймери. У налаштуваннях графіки гри оберіть «Вікно без рамок» або закрийте гру: Dodatok увімкне його сам, якщо це дозволено в налаштуваннях."))),
    state.game.needsAdmin && h("div.alert", h("p", T("Гру запущено від імені адміністратора, тому Windows не пропускає до неї текст. Найкраще закрити гру й відкрити її звичайним запуском. Якщо не допоможе, перезапустіть Dodatok так само, але тоді він не оновлюватиметься.")), h("button.btn.second", { onclick: () => call("asAdmin") }, T("Перезапустити Dodatok так само"))),
    Object.keys(state.scheduled).length > 0 && h("div.alert", h("p", T`За розкладом надсилаються: ${plural(Object.keys(state.scheduled).length, T("бінд"), T("бінди"), T("біндів"))}. Вони чекають, доки гра на екрані й ви не пишете в чаті.`), h("button.btn", { onclick: () => call("scheduleStop") }, T("Зупинити всі"))),
    at.loaded && h("div.alert", h("p", at.loaded), h("button.btn", { onclick: () => { at.loaded = ""; render(true); } }, T("Зрозуміло"))),
    freshSets(folders),
    h("div.tabs", { role: "group", "aria-label": T("Профілі") }, tab("", T("Усі")), folders.map(profile), folders.length > 0 && nextKey()), folders.includes(at.dropSet) && dropping(at.dropSet),
    (at.folder || state.binds.length > 5) && h("div.set-bar", at.folder && setCode(at.folder), state.binds.length > 5 && find), worksNow(folders, works), none,
    list || h("div.empty", h("p", T("Тут ще немає біндів. Додайте фразу або команду, оберіть клавішу, і вона піде в чат одним натисканням."))),
    h("div.rowed.under", h("label.check", { title: T("Поки Dodatok відкрито, її можна перетягнути мишкою в будь-яке місце екрана.") }, hintsSwitch(), T("Підказка з клавішами поверх гри"))));
}

// ---- The hint above the game: which key sends what
/** The binds that work now and have a key, in the order of the binder. */
const hintsOf = () => state.binds.filter((b) => b.hotkey && !state.off.includes(b.folder));
function hintsOver(list) {
  const s = state.settings, loose = state.hintsLoose, box = h(`div.hints${loose ? ".loose" : ""}${s.hintsFrame ? ".framed" : ""}`);
  arrange(box, list, s.hintsWide, s.hintsTall);
  // While it can be moved it never fades away whole, or nobody would find it again.
  box.style.opacity = loose ? Math.max(s.hintsSeen, .25) : s.hintsSeen;
  box.style.zoom = s.hintsScale; box.style.setProperty("--fill", `${Math.round(s.hintsFill * 100)}%`);
  if (loose) box.append(...["n", "s", "w", "e", "nw", "ne", "sw", "se"].map((side) => handle(side, box, list)));
  return box;
}
function hintsRow() { const rem = parseFloat(getComputedStyle(document.documentElement).fontSize); return { row: 1.35 * rem + 2, line: 1.2 * rem + 6 }; }
/** Lays the keys out in a hint of this width and height; 0 is as much as they need. */
function arrange(box, list, wide, tall) {
  const { row, line } = hintsRow();
  if (tall) tall = Math.max(tall, leastTall(row, line));
  // The line about moving is not there in the game, but its place is kept, so nothing jumps.
  const { rows, cols, shown } = hintGrid(list.length, { wide: wide && wide - 20, tall: tall && tall - 16 - line, row, line });
  box.classList.toggle("wide", wide > 0); box.classList.toggle("tall", tall > 0);
  box.style.width = wide ? `${wide}px` : ""; box.style.height = tall ? `${tall}px` : ""; box.style.setProperty("--rows", rows); box.style.setProperty("--cols", cols);
  for (const old of box.querySelectorAll(":scope > :is(p, ul)")) old.remove();
  box.prepend(...[state.hintsLoose && h("p", T("Перетягніть підказку, куди зручно")),
    h("ul", list.slice(0, shown).map((b) => h("li", h("span.combo", keysOf(b.hotkey).map((k) => h("kbd", k))), h("span.what", b.title)))), list.length > shown && h("p", T`і ще ${list.length - shown}`)].filter(Boolean));
}
/** The side being pulled, whose opposite one keeps its place. */
let hintsStill = null;
/** A side makes the hint wider or taller, a corner makes all of it larger; the window follows (`hintsFit`), and the size is kept when the button is let go. */
function handle(side, box, list) {
  const corner = side.length === 2, across = /[we]/.test(side), out = { x: side.includes("w") ? -1 : 1, y: side.includes("n") ? -1 : 1 };
  const el = h(`i.${corner ? "corner" : "edge"}.${side}`, { title: corner ? T("Потягніть, щоб змінити розмір") : T("Потягніть, щоб змінити ширину чи висоту. Подвійне натискання: за вмістом") });
  const key = across ? "hintsWide" : "hintsTall";
  el.addEventListener("pointerdown", (e) => {
    if (e.button) return;
    e.preventDefault(); el.setPointerCapture(e.pointerId);
    const s = state.settings, { width, height } = box.getBoundingClientRect(), scale = s.hintsScale, { row, line } = hintsRow(), from = corner ? scale : Math.round((across ? width : height) / scale); let to = from;
    hintsStill = { right: out.x < 0, bottom: out.y < 0 };
    el.onpointermove = (m) => {
      const dx = out.x * (m.screenX - e.screenX) / s.size, dy = out.y * (m.screenY - e.screenY) / s.size;
      if (corner) { to = pulled(from, dx, dy, width, height); box.style.zoom = to; return; }
      to = stretched(from, across ? dx : dy, scale, across ? HINT_LEAST : leastTall(row, line), across ? 1600 : 1200);
      arrange(box, list, across ? to : s.hintsWide, across ? s.hintsTall : to);
    };
    el.onpointerup = el.onpointercancel = () => { el.onpointermove = el.onpointerup = el.onpointercancel = null; if (to !== from) call("set", corner ? "hintsScale" : key, to); setTimeout(() => { hintsStill = null; }, 100); };
  });
  if (!corner) el.addEventListener("dblclick", () => call("set", key, 0));
  return el;
}
const hintsSize = new ResizeObserver(([e]) => { const { width, height } = e.target.getBoundingClientRect(); if (width) call("hintsFit", width, height, hintsStill); });
function hintsSwitch() { const box = h("input", { type: "checkbox", "aria-label": T("Підказка з клавішами поверх гри"), onchange: () => call("set", "hints", box.checked) }); box.checked = state.settings.hints; return box; }
/** Leaves one set at work in the game, or with "" brings all binds back, and says so. */
async function workWith(folder) {
  const r = await call("bindOnly", folder); at.folder = folder; at.code = null; at.fresh = at.fresh.filter((f) => f !== folder); render(true);
  say(folder ? T`У грі працює лише «${folder}».` : r?.twice?.length ? T`У грі працюють усі бінди. Ці клавіші є в кількох біндах, спрацює лише один: ${r.twice.map((k) => keysOf(k).join(" + ")).join(", ")}.` : T("У грі працюють усі бінди."));
}
/** What works in the game: "" is all binds, a name is one set alone, null is some of them together. */
function atWork(folders) {
  const on = folders.filter((f) => !state.off.includes(f)), bare = !state.off.includes("");
  return bare && on.length === folders.length ? "" : !bare && on.length === 1 ? on[0] : null;
}
/** One more set works beside the others, or stops. */
async function joinWork(folder, on) {
  const r = await call("bindSet", folder, on);
  if (r?.gone?.length) say(T`Увімкнено «${folder}». Вимкнено, бо клавіші ті самі: ${r.gone.join(", ")}.`);
  if (r?.kept?.length) say(T`Ці клавіші лишаються за біндами без категорії: ${r.kept.join(", ")}.`);
}
const nextKey = () => h("div.next", h("span", T("Наступний профіль")), capture(state.settings.setKey, state.settings.setKey, (k) => ask("set", "setKey", k)));
/** Said only when neither all binds nor one set works. */
function worksNow(folders, works) {
  if (works !== null) return;
  const names = [...folders.filter((f) => !state.off.includes(f)), !state.off.includes("") && state.binds.some((b) => !b.folder) && T("бінди без категорії")].filter(Boolean);
  return h("p.hint.now-works", names.length ? T`Зараз працюють: ${names.join(", ")}.` : T("Зараз усі бінди мовчать. Оберіть, що ввімкнути."));
}
/** Sets that have just come: one press puts a new one to work alone. */
function freshSets(folders) {
  const list = at.fresh.filter((f) => folders.includes(f));
  return list.length > 0 && h("div.alert.fresh", h("p", list.length > 1 ? T`Нові профілі: ${list.join(", ")}. Увімкнений працюватиме в грі сам, решта мовчатиме.` : T`Новий профіль: ${list[0]}. Якщо його ввімкнути, у грі працюватиме лише він.`),
    h("div.rowed", list.map((f) => h("button.btn", { onclick: () => workWith(f) }, list.length > 1 ? T`Увімкнути «${f}»` : T("Увімкнути цей профіль"))), h("button.btn.second", { onclick: () => { at.fresh = []; render(true); } }, T("Не зараз"))));
}
/** The code of the open set for a friend. */
function setCode(folder) {
  const give = h("button.shop", { onclick: async () => {
    give.disabled = true; const r = await call("setGive", folder); give.disabled = false;
    if (r?.error) return say(r.error, "error");
    at.code = { folder, code: r.code, until: r.until }; await navigator.clipboard?.writeText(r.code).catch(() => {}); render(true);
  } }, icon("code"), T("Код для друга"));
  return at.code?.folder === folder ? h("p.given", T("Код:"), " ", h("strong", at.code.code), " ", h("span.hint", T`діє до ${day.format(at.code.until)}, і кожен, хто його має, побачить тексти набору`)) : give;
}
function takeForm() {
  const code = h("input", { maxlength: "20", required: true, placeholder: "7K3MDX9Q", "aria-label": T("Код набору"), autocomplete: "off", spellcheck: "false" }), go = h("button.btn", T("Відкрити"));
  return h("form.take", { onsubmit: async (e) => {
    e.preventDefault(); go.disabled = true; const r = await call("setTake", code.value); go.disabled = false;
    if (r?.error) return say(r.error, "error");
    at.take = false; at.edit = null; at.shop = { faction: "", set: { ...r, count: r.binds.length } }; render(true);
  } }, h("label", T("Код набору"), code), go, h("p.hint", T("Спершу побачите всі бінди, а додасте лише тоді, коли погодитеся.")));
}
/** What a card is carried by. The arrows move it too. */
function grip(b) {
  return h("button.grip", { type: "button", title: T("Перетягніть, щоб змінити порядок"), "aria-label": T`Перемістити: ${b.title}. Стрілки вгору та вниз` , onkeydown: async (e) => {
    const step = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[e.key]; if (!step) return;
    e.preventDefault(); const cards = [...document.querySelectorAll(".bind[data-id]:not([hidden])")], next = cards[cards.findIndex((c) => c.dataset.id === b.id) + step]; if (!next) return;
    await call("bindMove", b.id, next.dataset.id); document.querySelector(`.bind[data-id="${b.id}"] .grip`)?.focus();
  } }, icon("grip"));
}
/** Carries a card by its grip to the place of another one. */
function sortCards(list) {
  list.addEventListener("pointerdown", (e) => {
    const card = e.button === 0 && e.target.closest(".grip")?.closest(".bind"); if (!card) return;
    e.preventDefault(); let over = null;
    const move = (ev) => {
      card.classList.add("carried"); card.style.transform = `translate(${ev.clientX - e.clientX}px, ${ev.clientY - e.clientY}px)`;
      const under = document.elementsFromPoint(ev.clientX, ev.clientY).map((x) => x.closest(".bind[data-id]")).find((x) => x && x !== card) ?? null;
      if (under !== over) { over?.classList.remove("over-here"); over = under; over?.classList.add("over-here"); }
      const box = list.getBoundingClientRect(); if (ev.clientY > box.bottom - 40) list.scrollTop += 12; else if (ev.clientY < box.top + 40) list.scrollTop -= 12;
    };
    const end = (ev) => {
      removeEventListener("pointermove", move); removeEventListener("pointerup", end); removeEventListener("pointercancel", end);
      card.classList.remove("carried"); card.style.transform = ""; over?.classList.remove("over-here");
      if (ev.type === "pointerup" && over) call("bindMove", card.dataset.id, over.dataset.id);
    };
    addEventListener("pointermove", move); addEventListener("pointerup", end); addEventListener("pointercancel", end);
  });
}

// ---- The same binds as a .protocol file
async function saveFile() {
  const r = await call("bindsSave", at.folder);
  if (r?.error) say(r.error, "error"); else if (r?.name) say(T`Збережено: ${r.name}`);
}
async function loadFile() {
  const r = await call("bindsLoad");
  if (r?.error) return say(r.error, "error");
  if (!r?.offer) return;
  at.offer = { ...r.offer, keys: false, links: false }; render(true);
}
/** The texts of somebody else's binds; commands other than /me and /do stand out. */
const strangeLines = (b) => h("p.lines", b.text.split("\n").map((l, i) => [i > 0 && "\n", risky(l) ? h("mark.cmd", l) : l]));
const strangeKeys = (b) => h("div.keys", b.hotkey ? [keysOf(b.hotkey).map((k) => h("kbd.key", k)), !b.keeps && h("span.hint", T("не призначиться, бо потрібна в грі"))] : h("span.key.none", T("Без клавіші")));
const strangeHint = (binds) => binds.some((b) => b.text.split("\n").some(risky)) && h("p.hint.warn", T("Кольором виділено команди гри, крім /me і /do. Перевірте, що вони роблять, перш ніж додавати."));
/** A box that is off until the person agrees. */
const consent = (o, name, label) => { const box = h("input", { type: "checkbox", onchange: () => { o[name] = box.checked; } }); box.checked = Boolean(o[name]); return h("label.check", box, h("span", label)); };
function offerPage() {
  const o = at.offer, back = () => { at.offer = null; render(true); }, withKeys = o.items.filter((b) => b.hotkey).length;
  const pictures = o.items.filter((b) => b.host).length, hosts = [...new Set(o.items.map((b) => b.host).filter(Boolean))];
  const go = h("button.btn", { onclick: async () => { go.disabled = true; await addOffer(o); go.disabled = false; } }, T`Додати ${plural(o.items.length, T("бінд"), T("бінди"), T("біндів"))}`);
  return h("section.page", h("div.head", h("div.rowed", h("button.tool", { onclick: back, title: T("Назад"), "aria-label": T("Назад") }, icon("back")), h("h1", o.name)), go),
    h("p.hint", T("Перегляньте бінди з файлу. Поки ви їх не додасте, нічого не зміниться.")), strangeHint(o.items),
    (withKeys > 0 || pictures > 0) && h("div.consents", withKeys > 0 && consent(o, "keys", T`Призначити клавіші з файлу: ${withKeys}`),
      pictures > 0 && consent(o, "links", T`Завантажити зображення (${o.far}) з ${hosts.slice(0, 3).join(", ")}${hosts.length > 3 ? T(" та інших") : ""}. Ці сайти побачать вашу IP-адресу.`)),
    h("ul.binds.scroll.whole", o.items.map((b) => h("li.bind", h("h2", b.title || T("Без назви")), b.picture && !b.text ? h("p.lines", b.host ? T`Зображення з ${b.host}` : T("Зображення у файлі")) : strangeLines(b), h("div.foot", strangeKeys(b), b.folder && h("span.hint", b.folder))))));
}
async function addOffer(o) {
  const r = await call("bindsAdd", { keys: o.keys, links: o.links });
  at.offer = null;
  if (r?.error) { render(true); return say(r.error, "error"); }
  if (!r || r.canceled) return render(true);
  at.fresh = r.fresh ?? [];
  // What did not come over is said on the page and stays until it is read.
  at.loaded = [r.unasked > 0 && T`Зображень не завантажено: ${r.unasked}. Щоб додати їх, відкрийте файл ще раз і дозвольте завантаження, до 20 за раз.`, r.failed?.length && T`Не вдалося завантажити зображення: ${r.failed.join(", ")}. Перевірте інтернет і відкрийте файл ще раз: додасться лише те, чого бракує.`, r.left?.length && T`Dodatok цього не вміє, тож не перенесено: ${r.left.join(", ")}. Самі бінди працюють.`, waitingWords(r)].filter(Boolean).join(" ");
  if (!r.added) { render(true); return say(r.failed?.length ? T("Нових біндів не додано.") : T("Усі бінди з цього файлу вже є в біндері.")); }
  state = await call("state");
  say(T`Додано ${plural(r.added, T("бінд"), T("бінди"), T("біндів"))}.${r.skipped ? T` Уже були: ${r.skipped}.` : ""}${bareWords(r)}`);
  at.folder = r.folder; render(true);
}
/** Sets that came with keys already at work do not start by themselves. */
const waitingWords = (r) => r.waiting?.length ? T`Поки вимкнено, бо їхні клавіші вже діють в інших біндах: ${r.waiting.join(", ")}. Увімкнути можна у вкладці набору.` : "";
const bareWords = (r) => `${r.lost ? T` Без клавіші: ${r.lost}, бо її вже зайнято.` : ""}${r.bare ? T` Без клавіші: ${r.bare}, бо вона потрібна в грі.` : ""}`;

// ---- The folder of downloaded profiles
const CAME = { shop: T("З магазину"), code: T("За кодом"), file: T("З файлу"), own: T("Ваш профіль") };
function shelfPage() {
  const back = () => { at.shelf = false; render(true); }, names = [...new Set(state.binds.map((b) => b.folder))].filter(Boolean);
  const kept = new Set(state.shelf.filter((s) => s.inside).flatMap((s) => s.folders)), loose = names.filter((f) => !kept.has(f));
  // At work are exactly the categories of this profile and nothing else.
  const works = (s) => s.inside > 0 && !s.folders.includes("") && state.off.includes("") && names.every((f) => state.off.includes(f) !== s.folders.includes(f));
  const card = (s) => {
    const on = works(s), all = s.folders.includes("");
    const go = async () => { const r = await ask("shelfOn", s.id); if (!r || r.error) return; at.fresh = at.fresh.filter((f) => !s.folders.includes(f)); say(`${all ? T`Профіль «${s.title}» у біндері. Його бінди без категорії, тому працюють разом з усіма.` : T`У грі працює лише «${s.title}».`}${bareWords(r)}`); };
    return h(`li.bind.kept${on ? ".live" : ""}`, h("div.kept-top", icon("folder"), h("div", h("h2", s.title || T("Без назви")), h("p.hint", `${CAME[s.from] ?? ""}, ${day.format(s.at)}`))),
      h("p", `${plural(s.count, T("бінд"), T("бінди"), T("біндів"))}: ${s.names.join(", ")}${s.count > s.names.length ? "…" : ""}`),
      h("div.foot", h("div.rowed", on ? h("span.works", T("Працює в грі")) : h("button.btn", { onclick: go }, T("Увімкнути")), s.inside > 0 && h("button.btn.second", { title: T("Бінди зникнуть з «Біндера», а профіль лишиться в цій папці разом з вашими змінами"), onclick: async () => { if (await ask("shelfOff", s.id)) say(T`Бінди профілю «${s.title}» прибрано з біндера. Профіль лишився в папці.`); } }, T("Прибрати з біндера"))),
        sure(T("Видалити"), T("Точно видалити?"), async () => { await ask("shelfDrop", s.id); say(s.inside ? T("Профіль видалено з папки. Його бінди лишилися в біндері.") : T("Профіль видалено з папки.")); }, "link")));
  };
  return h("section.page.compact", h("div.head", h("div.rowed", h("button.tool", { onclick: back, title: T("Назад"), "aria-label": T("Назад") }, icon("back")), h("h1", T("Завантажені профілі")))),
    h("p.hint", T("Сюди самі потрапляють профілі з магазину, файлів і за кодом. Їх можна прибрати з біндера й повернути, коли треба.")),
    loose.length > 0 && h("div.rowed.loose", h("span.hint", T("Покласти в папку:")), loose.map((f) => h("button.btn.second", { onclick: async () => { await ask("shelfKeep", f); say(T`Профіль «${f}» тепер у папці.`); } }, icon("plus"), f))),
    state.shelf.length ? h("ul.binds.scroll", state.shelf.map(card)) : h("div.empty", icon("folder"), h("p", T("Папка порожня. Встановіть профіль з магазину або відкрийте файл, і він з'явиться тут."))));
}

// ---- The shop: ready sets of binds from other people, by faction
const FACTIONS = ["EMS", "FIB", "USSS", "GOV", "BCSD", "NG", "LSPD", "Інше"];
let shop = { list: null, error: "", version: 0 };
async function openShop() {
  at.shop = { faction: at.shop?.faction ?? "" }; at.edit = null; shop.error = ""; render(true);
  const r = await call("shop");
  if (Array.isArray(r)) shop.list = r; else shop.error = r?.error ?? T("Магазин не відповідає.");
  shop.version++; render();
}
const sure = (label, question, act, kind = "btn.second") => {
  const b = h(`button.${kind}`, { type: "button", onclick: async () => {
    if (b.dataset.sure) return act();
    b.dataset.sure = "1"; b.textContent = question; setTimeout(() => { delete b.dataset.sure; b.textContent = label; }, 4000);
  } }, label);
  return b;
};
/** What became of the person's own set. */
const STANDING = { wait: () => T("Чекає на схвалення"), no: () => T("Не схвалено"), update: () => T("Нова версія чекає на схвалення"), kept: () => T("Нову версію не схвалено") };
const standing = (s) => s.status && STANDING[s.status] && h(`span.key${["no", "kept"].includes(s.status) ? ".bad" : ".new"}`, STANDING[s.status]());
const setLine = (s) => `${s.author}, ${plural(s.count, T("бінд"), T("бінди"), T("біндів"))}${s.takes ? T`, встановили ${plural(s.takes, T("людина"), T("людини"), T("людей"))}` : ""}`;
function shopPage() {
  const S = at.shop, list = shop.list ?? [], back = () => { if (S.set?.code) { at.shop = null; render(true); } else if (S.set || S.draft) { S.set = S.draft = null; render(true); } else { at.shop = null; render(true); } };
  const head = (title, ...rest) => h("div.head", h("div.rowed", h("button.tool", { onclick: back, title: T("Назад"), "aria-label": T("Назад") }, icon("back")), h("h1", title)), ...rest);
  if (S.draft) return shareForm(S.draft, head, back);
  if (S.set) {
    const s = S.set, have = state.binds.some((b) => b.from === s.id);
    const get = async () => {
      const r = await call("shopInstall", s.id, S.keys === true);
      if (r?.error) return say(r.error, "error");
      state = await call("state");
      say(T`Додано ${plural(r.added, T("бінд"), T("бінди"), T("біндів"))} у категорію «${r.folder}».${bareWords(r)}`); if (r.waiting?.length) at.loaded = waitingWords(r);
      at.fresh = r.fresh ?? []; at.shop = null; at.folder = r.folder; render(true);
    };
    return h("section.page", head(s.title, have ? sure(T("Встановити ще раз"), T("Замінити ваші зміни?"), get) : h("button.btn", { onclick: get }, T("Встановити"))),
      h("p.hint", s.code ? T`Набір за кодом. ${setLine(s)}. Створено ${day.format(s.at)}` : T`${s.faction}. ${setLine(s)}. Оновлено ${day.format(s.at)}`), s.status && h("div.rowed", standing(s), s.reason && h("span.hint", T`Причина: ${s.reason}`)), s.about && h("p.about", s.about), strangeHint(s.binds), s.binds.some((b) => b.hotkey) && h("div.consents", consent(S, "keys", T`Призначити клавіші з профілю: ${s.binds.filter((b) => b.hotkey).length}`)),
      h("ul.binds.scroll.whole", s.binds.map((b) => h("li.bind", h("h2", b.title), strangeLines(b), h("div.foot", strangeKeys({ ...b, keeps: safeKey(b.hotkey ?? "") }))))),
      (have || s.mine || s.canDelete) && h("div.rowed.under", have && h("button.btn.second", { onclick: async () => { await call("shopUninstall", s.id); say(T("Профіль прибрано з біндера.")); } }, T("Прибрати з біндера")),
        s.mine && h("button.btn.second", { onclick: () => { S.draft = s; render(true); } }, T("Оновити в магазині")),
        s.canDelete && sure(T("Видалити з магазину"), T("Точно видалити?"), async () => { if (await ask("shopDelete", s.id)) { S.set = null; openShop(); } }, "btn.danger")));
  }
  const tab = (f, label) => { const n = list.filter((s) => !f || s.faction === f).length; return h("button", { "aria-pressed": String(S.faction === f), onclick: () => { S.faction = f; render(true); } }, label, n > 0 && h("span.n", String(n))); };
  const shown = list.filter((s) => !S.faction || s.faction === S.faction);
  const look = async (s) => { const r = await call("shopSet", s.id); if (r?.error) return say(r.error, "error"); S.set = r; S.keys = false; render(true); };
  return h("section.page", head(T("Магазин"), h("button.btn", { onclick: () => { S.draft = { faction: S.faction }; render(true); } }, icon("plus"), T("Викласти свій профіль"))),
    h("div.tabs", tab("", T("Усі")), FACTIONS.map((f) => tab(f, T(f)))),
    shop.error ? h("div.alert", h("p", shop.error), h("button.btn", { onclick: openShop }, T("Спробувати ще раз")))
      : !shop.list ? h("p.hint", T("Відкриваю магазин"))
        : shown.length ? h("ul.binds.scroll", shown.map((s) => h("li.bind.set-card", { onclick: () => look(s) }, h("h2", h("button.link", { onclick: (e) => { e.stopPropagation(); look(s); } }, s.title)), h("p", s.about || T("Без опису")),
          h("div.foot", h("span.hint", setLine(s)), standing(s) || h("span.key", state.binds.some((b) => b.from === s.id) ? T("Встановлено") : T(s.faction))))))
          : h("div.empty", h("p", S.faction ? T`Для ${S.faction === "Інше" ? T("цього розділу") : S.faction} профілів ще немає. Викладіть свій, і він з'явиться тут першим.` : T("Магазин ще порожній. Викладіть свій профіль, і він з'явиться тут першим."))));
}
function shareForm(d, head, back) {
  // Pictures are not given to the shop, only texts.
  const texts = state.binds.filter((b) => !b.image), folders = [...new Set(texts.map((b) => b.folder))];
  const faction = h("select", { required: true }, h("option", { value: "", selected: !d.faction }, T("Оберіть")), FACTIONS.map((f) => h("option", { value: f, selected: f === d.faction }, T(f))));
  const title = h("input", { value: d.title ?? "", maxlength: "60", required: true, placeholder: T("Патруль і трафік-стоп") }), about = h("input", { value: d.about ?? "", maxlength: "300", placeholder: T("Для кого і що всередині") });
  const boxes = folders.map((f) => { const c = h("input", { type: "checkbox", value: f }); c.checked = folders.length === 1; return c; });
  return h("section.page", head(d.id ? T("Оновити профіль") : T("Викласти свій профіль")), h("form.form.scroll", { onsubmit: async (e) => {
    e.preventDefault();
    const r = await call("shopShare", { id: d.id, faction: faction.value, title: title.value, about: about.value, folders: boxes.filter((c) => c.checked).map((c) => c.value) });
    if (r?.error) return say(r.error, "error");
    say(r?.waits ? (d.id ? T("Нову версію надіслано на схвалення.") : T("Профіль надіслано. Він з'явиться в магазині, щойно розробник його схвалить.")) : d.id ? T("Профіль оновлено.") : T("Профіль у магазині. Його вже бачать усі.")); at.shop = { faction: faction.value }; openShop();
  } },
    h("div.two", h("label", T("Фракція"), faction), h("label", T("Назва профілю"), title)), h("label", T("Опис"), about),
    h("div.field", T("Які категорії викласти"), folders.length ? folders.map((f, i) => h("label.check", boxes[i], h("span", f || T("Без категорії"), " ", h("span.hint", plural(texts.filter((b) => b.folder === f).length, T("бінд"), T("бінди"), T("біндів")))))) : h("p.hint", T("У вас ще немає біндів."))),
    texts.length < state.binds.length && h("p.hint", T("Бінди-зображення в магазин не потрапляють. Передати їх можна файлом .protocol: «Біндер», кнопка «У файл».")),
    !state.user.admin && h("p.hint", T("Профіль потрапить у магазин після схвалення розробником. Програма повідомить вас про рішення.")),
    h("p.hint", T("Усі побачать тексти, клавіші та ваше ім'я на сайті. Дані з «Профілю» (ім'я в грі та ідентифікаційний номер) не викладаються: замість {ім'я} кожен побачить своє.")),
    h("div.rowed", h("button.btn", d.id ? T("Оновити") : T("Викласти")), h("button.btn.second", { type: "button", onclick: back }, T("Скасувати")))));
}

let capturing;
const MOUSE = { 1: "Mouse3", 3: "Mouse4", 4: "Mouse5" };
/** A button that takes one pressed key or two pressed together; they count once a finger is lifted. `everywhere`: the key must work outside the game too. */
function capture(value, except, onpick, { clear = true, everywhere = false, folder, face } = {}) {
  let hotkey = value ?? "", down = [];
  const b = h(face ? "button.on-card" : "button.capture", { type: "button", ...face && { title: T("Натисніть, щоб обрати клавішу"), "aria-label": face.name } }), off = h("button.link", { type: "button", onclick: () => { if (face) return; hotkey = ""; draw(); onpick(""); } }, T("Прибрати"));
  const draw = (now) => { b.classList.toggle("now", Boolean(now)); b.replaceChildren(...(face && !now ? face.draw(hotkey) : now ? [everywhere === "chat" ? T("Натисніть літеру, цифру чи символ") : face ? T("Натисніть клавіші") : everywhere ? T("Натисніть одну кнопку або дві разом") : T("Натисніть кнопку або дві разом, можна Alt і цифри")] : hotkey ? keysOf(hotkey).flatMap((k) => [h("kbd.key", k), " "]) : [T("Обрати клавішу")])); off.hidden = !hotkey || !clear || (face && !now); };
  const EVENTS = { keydown: press, keyup: lift, mousedown: press, mouseup: lift, blur: stop };
  function stop() { if (capturing !== stop) return; capturing = null; for (const [name, fn] of Object.entries(EVENTS)) removeEventListener(name, fn, true); call("choosing", false); draw(); }
  function press(e) {
    if (e.type === "mousedown" && !MOUSE[e.button]) return stop();
    e.preventDefault(); e.stopPropagation();
    if (e.code === "Escape") return stop();
    const code = MOUSE[e.button] ?? e.code;
    if (!e.repeat && !down.includes(code)) down.push(code);
  }
  async function lift(e) {
    e.preventDefault(); e.stopPropagation();
    const codes = down; down = [];
    if (!codes.length) return;
    const r = await call("hotkey", codes, except, everywhere, folder?.());
    if (capturing !== stop) return;
    if (r.error) return say(r.error, "error");
    if (r.hotkey) { const before = hotkey; hotkey = r.hotkey; stop(); if (await onpick(hotkey) === false) { hotkey = before; draw(); } }
  }
  b.addEventListener("click", () => { capturing?.(); down = []; capturing = stop; call("choosing", true); for (const [name, fn] of Object.entries(EVENTS)) addEventListener(name, fn, true); draw(true); });
  // On a card the way to take the key off is there only while another one is awaited, and a press anywhere ends that.
  if (face) off.addEventListener("pointerdown", () => { stop(); hotkey = ""; draw(); onpick(""); });
  draw();
  return h(face ? "div.card-key" : "div.rowed", b, off);
}
/** The key on the card of a bind: a press on it chooses another one right there. */
function keyOnCard(b, bad) {
  return capture(b.hotkey, b.id, (k) => ask("bindKey", b.id, k), { folder: () => b.folder, face: { name: T`Клавіша бінда «${b.title}»`, draw: (hotkey) => hotkey ? keysOf(hotkey).map((k) => h(`kbd.key${bad ? ".bad" : ""}`, k)) : [h("span.key.none", T("Обрати клавішу"))] } });
}
const ONE_OF = lang === "en" ? "{?yes|no}" : "{?так|ні}";
const PAUSE = lang === "en" ? "[pause 2]" : "[пауза 2]";
// ---- The small window above the game where a bind asks which words to write
const PIECES = /(\{[?!][^{}]*\})/, FIELD = lang === "en" ? "{!suspect}" : "{!ім'я порушника}";
function askPage({ title, text }) {
  const picks = [], fields = new Map(), send = h("button.btn", T("Надіслати")), same = (s) => s.toLocaleLowerCase("uk").replace(/[’ʼ`′]/g, "'");
  const lines = text.split("\n").filter((l) => l.trim()).map((line) => h("p", line.split(PIECES).filter(Boolean).map((piece) => {
    if (!PIECES.test(piece)) return piece.replaceAll("{|}", "…");
    if (piece[1] === "!") {
      // The same name stands in several places and is typed once.
      const name = piece.slice(2, -1).trim(), known = fields.get(same(name));
      if (known) { const again = h("output", name); known.addEventListener("input", () => { again.textContent = known.value || name; }); return again; }
      const box = h("input.ask-field", { maxlength: "120", required: true, placeholder: name, "aria-label": name, spellcheck: "false", autocomplete: "off" }); fields.set(same(name), box); return box;
    }
    const list = h("select", { "aria-label": T`Варіант ${picks.length + 1}` }, piece.slice(2, -1).split("|").map((o, i) => h("option", { value: String(i) }, o.trim())));
    picks.push(list); return list;
  })));
  return h("form.asking", { onsubmit: (e) => { e.preventDefault(); call("askDone", picks.map((s) => Number(s.value)), [...fields.values()].map((f) => f.value)); }, onkeydown: (e) => { if (e.key === "Enter" && e.target.tagName === "SELECT") { e.preventDefault(); e.currentTarget.requestSubmit(); } } },
    h("h1", title), h("div.scroll.lines", lines), h("div.rowed", send, h("button.btn.second", { type: "button", onclick: () => call("askClose") }, T("Скасувати")), h("p.hint", fields.size ? T("Tab переходить далі, Enter надсилає, Esc закриває.") : T("Стрілки змінюють варіант, Tab переходить далі, Enter надсилає."))));
}

// ---- The wheel of binds above the game
function wheelPage({ items }) {
  return h("div.wheel", h("p.hub"), items.map((b, i) => { const { x, y } = spokeAt(i, items.length); return h("div.spoke", { style: `left:calc(50% + ${x.toFixed(1)}px);top:calc(50% + ${y.toFixed(1)}px)` }, b.image && icon("picture"), h("span", b.title)); }));
}
function turnWheel(w) {
  document.querySelectorAll(".spoke").forEach((e, i) => e.classList.toggle("on", i === w.pick));
  document.querySelector(".hub").textContent = w.items[w.pick]?.title ?? T("Наведіть і відпустіть");
}

// ---- A bind that shows a picture
const PICTURES = "image/*,.tif,.tiff,.heic,.heif,.jxl,.jxr,.wdp,.dds,.psd";
const wantsPicture = () => !closed("binder") && at.page === "binder" && !at.shop && Boolean(at.edit);
/** Keeps a picture on this computer and gives its name, or says why it cannot. */
async function bringIn(file) {
  if (file.size > 25 * 1024 * 1024) return say(T("Зображення завелике. Оберіть файл до 25 МБ."), "error");
  const r = await call("pictureKeep", new Uint8Array(await file.arrayBuffer()), file.name);
  if (!r?.id) return say(r?.error, "error");
  const img = new Image(); img.src = pictureUrl(r.id);
  try { await img.decode(); } catch { return say(T("Не вдалося відкрити це зображення. Збережіть його як PNG або JPG і спробуйте ще раз."), "error"); }
  return r.id;
}
async function takePicture(file) {
  const b = at.edit, id = file && b && await bringIn(file);
  if (!id || at.edit !== b) return;
  b.image = id; b.title ||= /^image\.png$/i.test(file.name) ? "" : file.name.replace(/\.[^.]+$/, "").slice(0, 60);
  capturing?.(); render(true);
}
/** Whoever takes a picture now: the bind that is open, or the field for words with a screenshot. */
const taker = () => wantsPicture() ? takePicture : document.querySelector("[data-takes]")?.take;
// Office programs copy words together with their picture: in a field for words the words win.
addEventListener("paste", (e) => { const f = e.clipboardData.files[0], words = e.target.closest?.("textarea, input") && e.clipboardData.types.includes("text/plain"), take = f && !words && taker(); if (take) { e.preventDefault(); take(f); } });
addEventListener("dragover", (e) => { e.preventDefault(); e.dataTransfer.dropEffect = taker() ? "copy" : "none"; });
addEventListener("drop", (e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) taker()?.(f); });
/** A small screen with the picture where it will stand in the game. A press on one of the nine spots moves it. */
function pictureField(b) {
  b.place ??= 4; b.scale ??= .5; b.opacity ??= 1;
  const PLACES = [T("Угорі ліворуч"), T("Угорі"), T("Угорі праворуч"), T("Ліворуч"), T("Посередині"), T("Праворуч"), T("Унизу ліворуч"), T("Унизу"), T("Унизу праворуч")];
  const file = h("input", { type: "file", accept: PICTURES, hidden: true, onchange: () => takePicture(file.files[0]) });
  const pick = (label) => h("button.btn.second", { type: "button", onclick: () => file.click() }, label);
  if (!b.image) return h("div.rowed.addpicture", file, h("button.btn.second", { type: "button", onclick: () => file.click() }, icon("picture"), T("Додати зображення")), h("span.hint", T("Клавіша покаже його поверх гри замість тексту. Можна перетягнути файл сюди або вставити через Ctrl+V, до 25 МБ.")));
  const img = h("img", { src: pictureUrl(b.image), alt: "" }), size = h("output"), spots = PLACES.map((name, i) => h("button", { type: "button", title: name, "aria-label": name, onclick: () => { b.place = i; set(); keep(); } }));
  const scale = h("input", { type: "range", min: ".1", max: "1", step: ".05", "aria-label": T("Розмір на екрані"), oninput: () => { b.scale = Number(scale.value); set(); } }); scale.value = String(b.scale);
  const clear = h("input", { type: "range", min: ".2", max: "1", step: ".05", "aria-label": T("Непрозорість"), oninput: () => { b.opacity = Number(clear.value); set(); } }), seen = h("output"); clear.value = String(b.opacity);
  const set = () => {
    const col = b.place % 3, line = Math.floor(b.place / 3), free = (1 - b.scale) * 50;
    Object.assign(img.style, { width: `${b.scale * 100}%`, height: `${b.scale * 100}%`, left: `${free * col}%`, top: `${free * line}%`, objectPosition: `${col * 50}% ${line * 50}%`, opacity: b.opacity });
    seen.textContent = `${Math.round(b.opacity * 100)}%`;
    size.textContent = `${Math.round(b.scale * 100)}%`; spots.forEach((s, i) => s.setAttribute("aria-pressed", String(i === b.place)));
  };
  set();
  return h("div.picture", file, h("div.stage", img, h("div.spots", spots)), h("div.beside", h("div.field.full", T("Розмір на екрані"), h("div.rowed.sizer", scale, size)), h("div.field.full", T("Непрозорість"), h("div.rowed.sizer", clear, seen)), h("p.hint", T("Натисніть на місце на екрані, де має з'явитися зображення.")), h("div.rowed", pick(T("Обрати інше")), h("button.btn.second", { type: "button", onclick: () => { capturing?.(); delete b.image; keep(); render(true); } }, T("Прибрати зображення")))));
}
function editPage() {
  const b = at.edit, close = () => { capturing?.(); at.edit = null; render(true); };
  let hotkey = b.hotkey ?? "";
  const title = h("input", { value: b.title ?? "", maxlength: "60", placeholder: T("Кайданки") }), folder = h("input", { value: b.folder ?? "", maxlength: "30", list: "folders", placeholder: T("Стане вкладкою біля «Усі»") }), group = h("input", { value: b.group ?? "", maxlength: "30", list: "groups", placeholder: T("Необов'язково") });
  const text = h("textarea", { maxlength: "4000", spellcheck: "false", placeholder: T("/me дістає кайданки\n[пауза 2]\n/do Кайданки застібнуті.") }); text.value = b.text ?? "";
  const enter = h("input", { type: "checkbox" }); enter.checked = b.enter !== false;
  const alone = h("p.hint.only-first", T("Без «Надсилати одразу» в чат потрапить лише перший рядок. Щоб пішли всі, поставте цю позначку.")), several = () => { alone.hidden = enter.checked || text.value.split("\n").filter((l) => l.trim() && !/^\[\s*(?:пауза|pause)\s/i.test(l.trim())).length < 2; }; several();
  const wheel = h("input", { type: "checkbox" }), timed = h("input", { type: "checkbox" }), shot = h("input", { type: "checkbox" }), record = h("input", { type: "checkbox" }), step = h("input", { type: "checkbox" }), counter = h("select", { "aria-label": T("Лічильник зміни") }, h("option", { value: "" }, T("не рахувати")), state.shift.counters.filter((c) => !c.gone).map((c) => h("option", { value: c.id, selected: c.id === b.count }, c.title))), every = h("input.short", { type: "number", min: "1", max: "180", value: String(b.every ?? 10), "aria-label": T("Скільки хвилин між надсиланнями") }); wheel.checked = Boolean(b.wheel); timed.checked = Boolean(b.scheduled); shot.checked = Boolean(b.shot); record.checked = Boolean(b.record); step.checked = Boolean(b.step);
  const marks = () => ({ wheel: wheel.checked, scheduled: timed.checked, shot: shot.checked, record: record.checked, step: step.checked, count: counter.value, every: Number(every.value) || 10 });
  const add = (s) => () => { text.setRangeText(s, text.selectionStart, text.selectionEnd, "end"); text.focus(); text.dispatchEvent(new Event("input", { bubbles: true })); };
  const remove = h("button.btn.danger.push", { type: "button", onclick: async () => { if (!remove.dataset.sure) { remove.dataset.sure = "1"; remove.textContent = T("Точно видалити?"); setTimeout(() => { delete remove.dataset.sure; remove.textContent = T("Видалити"); }, 4000); return; } await call("deleteBind", b.id); close(); } }, T("Видалити"));
  // A picture is added to a bind like any other: while it is there, it stands in place of the text, and the text comes back without it.
  const shows = Boolean(b.image);
  return h("section.page", h("div.head", h("h1", b.id ? T("Змінити бінд") : T("Новий бінд"))),
    h("form.form.scroll", { oninput: () => { Object.assign(b, { title: title.value, folder: folder.value, group: group.value, text: text.value, enter: enter.checked, ...marks() }); several(); keep(); }, onsubmit: async (e) => {
    e.preventDefault(); const saved = await ask("saveBind", { id: b.id ?? "", title: title.value, folder: folder.value, group: group.value.trim(), text: text.value, hotkey, enter: enter.checked, ...marks(), ...shows && { image: b.image, place: b.place, scale: b.scale, opacity: b.opacity } }); if (saved) {
      state = await call("state"); if (at.folder) at.folder = folder.value.trim(); at.fresh = [...new Set([...at.fresh, ...saved.fresh ?? []])]; close();
      if (saved.silent && !saved.fresh?.length) say(T("Збережено, але зараз цей бінд мовчить: у грі ввімкнено інший профіль."));
    }
  } },
    h("div.two", h("label", T("Назва"), title), h("label", T("Категорія"), folder, h("datalist", { id: "folders" }, [...new Set(state.binds.map((x) => x.folder))].filter(Boolean).map((f) => h("option", { value: f })))), h("label", T("Заголовок у категорії"), group, h("datalist", { id: "groups" }, [...new Set(state.binds.map((x) => x.group))].filter(Boolean).map((g) => h("option", { value: g }))))),
    shows ? pictureField(b) : [h("label", T("Що надіслати в чат"), text), h("div.rowed", h("span.hint", T("Кожен рядок окреме повідомлення. Вставити:")), h("div.chips", (lang === "en" ? ["{name}", "{badge}", "{time}", "{date}"] : ["{ім'я}", "{жетон}", "{час}", "{дата}"]).map((v) => h("button", { type: "button", onclick: add(v) }, v)), h("button", { type: "button", onclick: add(`\n${PAUSE}\n`) }, PAUSE), h("button", { type: "button", onclick: add(ONE_OF), title: T("Запитає варіант перед надсиланням") }, ONE_OF), h("button", { type: "button", onclick: add(FIELD), title: T("Запитає слова перед надсиланням. Назву поля змініть на свою") }, FIELD), h("button", { type: "button", onclick: add("{|}"), title: T("Тут стане курсор, якщо не надсилати одразу") }, "{|}"))), pictureField(b)],
    h("div.field", T("Клавіша"), capture(hotkey, b.id ?? "", (k) => { hotkey = b.hotkey = k; keep(); }, { folder: () => folder.value }), h("p.hint", shows ? T("Перше натискання в грі показує зображення, друге ховає. Бачите його лише ви, а мишка й клавіші працюють у грі, як завжди.") : T("Будь-яка кнопка клавіатури чи миші або дві разом. Поки ви пишете в чаті гри, такі бінди мовчать. Кнопку, якою ви керуєте в грі, краще не брати: гра її теж побачить."))),
    !shows && h("label.check", enter, T("Надсилати одразу. Без позначки текст лишиться в чаті, і Enter натиснете ви")), !shows && alone,
    !shows && h("label.check", step, h("span", T("Надсилати по одному рядку"), " ", h("span.hint", T("Кожне натискання клавіші надсилає наступний рядок. Паузи між рядками тоді не потрібні.")))),
    !shows && !closed("shift") && h("div.check", T("Додавати до лічильника зміни"), counter),
    h("label.check", wheel, h("span", T("Показувати в колесі"), " ", h("span.hint", state.settings.wheelKey ? T`Затисніть у грі ${keysOf(state.settings.wheelKey).join(" + ")}, наведіть на бінд і відпустіть.` : T("Клавішу колеса оберіть у налаштуваннях, «Клавіші та гра».")))),
    !shows && h("div.check", h("label.check", timed, T("Можна надсилати за розкладом, кожні")), every, T("хв"), h("span.hint", T("Запускаєте ви самі, годинником на картці бінда."))),
    !shows && [[shot, state.settings.shotKey, T("Знімок екрана після бінда")], [record, state.settings.recordKey, T("Запис відео після бінда")]].map(([box, key, name]) => h("label.check", box, h("span", name, " ", h("span.hint", key ? T`Dodatok натисне ${keysOf(key).join(" + ")}, клавішу вашої програми.` : T("Спершу вкажіть клавішу вашої програми в налаштуваннях, «Клавіші та гра».")))),),
    h("div.rowed", h("button.btn", T("Зберегти")), h("button.btn.second", { type: "button", onclick: close }, T("Скасувати")), b.id && h("button.btn.second", { type: "button", onclick: () => { capturing?.(); const { id, from, hotkey: _, ...rest } = b; at.edit = { ...rest, title: `${title.value} 2`.slice(0, 60), hotkey: "" }; render(true); } }, T("Дублювати")), b.id && remove)));
}

// ---- Laws
const MARK = { new: T("Нове"), changed: T("Є зміни"), gone: T("Прибрано з форуму") };
async function openLaw(id, hit = -1) {
  const from = book; at.law = id; at.hit = hit;
  // Wherever the rule was opened from, its category opens around it.
  const rule = from === "rules" && state.rules.list.find((l) => l.id === id), part = rule && partOf(rule.title);
  if (part && !at.parts.includes(part)) at.parts = [...at.parts, part];
  const text = await call("law", from, id);
  if (from === book && at.law === id) { lawText = text; render(true); }
}
/** The open text may have changed on the forum. */
async function freshen() {
  if (!lawText || state[book].list.find((l) => l.id === lawText.id)?.changedAt === lawText.changedAt) return false;
  const from = book, text = await call("law", from, lawText.id);
  if (from === book) lawText = text;
  return from === book;
}
let seek = () => {};
const ALL = "laws-found", HERE = "laws-here";
let relist = () => {};
/** A favourite is the text of a paragraph: it is found again wherever the paragraph moves. */
const isStar = (from, id, text) => state.stars.some((s) => s.book === from && s.id === id && s.text === text);
function starButton(from, id, text) {
  const b = h("button.tool.star", { type: "button", onclick: async () => { const r = await ask("star", from, id, text); if (!r) return; state.stars = r.stars; draw(); relist(); } }, icon("star"));
  const draw = () => { const on = isStar(from, id, text); b.setAttribute("aria-pressed", String(on)); b.title = on ? T("Прибрати з обраного") : T("Додати в обране"); b.setAttribute("aria-label", b.title); };
  draw(); return b;
}
const sendLaw = (from, id, text) => h("button.tool", { type: "button", onclick: () => ask("lawSend", from, id, text), title: T("Надіслати в чат гри"), "aria-label": T("Надіслати в чат гри") }, icon("chat"));
function lawsPage() {
  const L = state[book], from = book;
  const input = h("input", { type: "search", value: at.query, placeholder: from === "laws" ? T("Слово, число або 8.6 КК") : T("Слово, число чи символ"), "aria-label": BOOKS[book].search, title: T("Enter: наступний збіг, Shift+Enter: попередній") });
  const items = h("ul.scroll"), total = h("p.total", { role: "status" });
  const marked = (text, title) => h("span.found", snippet(text, marksFor(at.query, title)).map(([hit, t]) => hit ? h("mark", t) : t));
  const topic = (l) => h("li", h("button.name", { onclick: () => openLaw(l.id), "aria-current": at.law === l.id && "true" }, l.title, codeOf(l.title) && h("span.code", codeOf(l.title)), l.kind && h("span.mark", MARK[l.kind])));
  const partName = (part) => ({ general: T("Загальні правила"), crime: T("Крайм дії"), state: T("Держ. структури"), other: T("Інше") })[part];
  /** A category of the rules: a press opens the list of its topics under it, another one closes it. */
  const category = (part) => {
    const own = L.list.filter((l) => partOf(l.title) === part), shown = at.parts.includes(part);
    const press = () => { at.parts = shown ? at.parts.filter((p) => p !== part) : [...at.parts, part]; relist(); items.querySelector(`[data-part="${part}"]`)?.focus(); keep(); };
    return [h("li.part", h("button.fold", { "data-part": part, "aria-expanded": String(shown), onclick: press }, icon("fold"), h("span.title", partName(part), own.some((l) => l.kind) && h("span.mark", MARK.changed)), h("span.count", String(own.length)))),
      ...shown ? own.length ? own.map((l) => { const li = topic(l); li.classList.add("inside"); return li; }) : [h("li.hint.inside", T("Тут поки немає правил."))] : []];
  };
  const starred = (s) => { const title = L.list.find((l) => l.id === s.id)?.title ?? T("Закону вже немає"), short = s.text.replace(/\s+/g, " ").slice(0, 160);
    return h("li.fav", h("button", { onclick: () => { at.goto = s.text; openLaw(s.id); }, title: s.text.slice(0, 600) }, h("small", title), h("span.found", short)), h("div.favs", sendLaw(from, s.id, s.text), starButton(from, s.id, s.text))); };
  const fillList = relist = () => {
    const stars = state.stars.filter((s) => s.book === from), favourites = stars.length ? [h("li.group", h("h2", T("Обране")), h("span.count", String(stars.length))), ...stars.map(starred), from === "laws" && h("li.group", h("h2", T("Усі закони")))].filter(Boolean) : [];
    const words = at.query.trim();
    total.hidden = !words;
    total.textContent = found.total ? T`Знайдено ${plural(found.total, T("місце"), T("місця"), T("місць"))}${found.total > found.found.length ? T`, тут перші ${found.found.length}` : ""}` : T("Нічого не знайдено");
    let last;
    items.replaceChildren(...(words ? found.found.flatMap((f) => [
      f.id !== last && h("li.group", h("h2", f.title), h("span.count", String(found.counts[last = f.id]))),
      h("li", h("button", { onclick: () => openLaw(f.id, f.at), "aria-current": at.law === f.id && at.hit === f.at && "true" }, marked(f.text, f.title)))]).filter(Boolean)
      : favourites.concat(from === "rules" && L.list.length ? PARTS.flatMap(category)
        : L.list.map(topic))));
  };
  input.addEventListener("input", async () => {
    const q = at.query = input.value; at.hit = -1;
    const r = await call("searchLaws", from, q);
    if (from !== book || q !== at.query) return;
    found = r; fillList(); seek(0); keep();
  });
  input.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || !found.total) return;
    e.preventDefault();
    if (!lawText || !found.counts[lawText.id]) { const f = found.found[0]; openLaw(f.id, f.at); } else seek(e.shiftKey ? -1 : 1);
  });
  fillList();
  const fresh = L.list.filter((l) => l.kind).length;
  const readAll = fresh > 0 && h("div.read-all", h("button.btn", { type: "button", title: T("Прибрати позначки про зміни в цьому розділі"), onclick: async () => {
    const r = await ask("acknowledgeAll", from); if (!r) return;
    state = await call("state"); say(T("Ви ознайомилися з усіма змінами."));
    if (from !== book) return;
    if (lawText && state[from].list.some((l) => l.id === lawText.id)) await openLaw(lawText.id); else { lawText = null; at.law = null; }
    render(true);
  } }, T`Ознайомитися з усім (${fresh})`));
  const sync = L.busy ? (L.total ? T`Перевіряю: ${L.done} з ${L.total}` : T("Перевіряю форум")) : L.checkedAt ? T`Звірено ${when.format(L.checkedAt)}` : T("Ще не звірено");
  const inGame = !ALONE && h("div.ingame", h("span", T("Відкривати в грі")), capture(state.settings.lawsKey, state.settings.lawsKey, (k) => ask("set", "lawsKey", k), { everywhere: true }));
  return h("section.laws", h("div.index", readAll, input, total, items, inGame, h("div.sync", h("span", sync))), reader(L));
}
/** The ranges of the open text where the search hits, paragraph by paragraph. Removed words do not count. */
function hitRanges(text, words) {
  return [...text.children].flatMap((p) => {
    const nodes = [], walk = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
    let whole = "";
    while (walk.nextNode()) if (!walk.currentNode.parentElement.closest("del")) { nodes.push([whole.length, walk.currentNode]); whole += walk.currentNode.data; }
    const spot = (i, end) => { const [from, node] = nodes.findLast(([from]) => end ? from < i : from <= i); return [node, i - from]; };
    const ranges = hits(whole, words).map(([a, b]) => { const r = new Range(); r.setStart(...spot(a)); r.setEnd(...spot(b, true)); return r; });
    return ranges.length ? [{ p, ranges }] : [];
  });
}
function reader(L) {
  CSS.highlights.delete(ALL); CSS.highlights.delete(HERE); seek = () => {};
  const trouble = L.problem === "person" ? h("div.alert", h("p", T("Форум просить підтвердити, що ви людина. Відкриється вікно форуму: пройдіть перевірку, далі планшет упорається сам.")), h("button.btn", { onclick: () => call("checkBook", book, true) }, T("Відкрити форум")))
    : L.problem === "offline" ? h("div.alert", h("p", T("Не вдалося прочитати форум. Планшет спробує ще раз за пів години.")), h("button.btn", { onclick: () => call("checkBook", book) }, T("Спробувати зараз")))
      : L.problem === "part" ? h("div.alert", h("p", T("Кілька тем прочитати не вдалося, для них показано попередній текст."))) : null;
  if (!lawText) return h("div.reader", h("div.blank", trouble, h("h1", L.list.length ? BOOKS[book].choose : L.busy ? BOOKS[book].loading : BOOKS[book].none),
    h("p.hint", L.list.length ? BOOKS[book].often : state.user.admin ? T("Перше завантаження з форуму триває кілька хвилин. Планшетом уже можна користуватися.") : T("Тексти надходять із сайту протягом кількох хвилин. Планшетом уже можна користуватися."))));
  const text = h("div.law.scroll", lawText.paragraphs.map((p) => { const kept = p.filter(([k]) => k !== "-").map(([, v]) => v).join(""); return h("p", p.map(([k, v]) => k === "=" ? v : h(k === "+" ? "ins" : "del", v)), kept.trim() && h("span.does", sendLaw(book, lawText.id, kept), starButton(book, lawText.id, kept))); }));
  const wantedText = at.goto; at.goto = "";
  const where = h("span", { role: "status" }), finds = h("div.finds", where, h("button.tool", { onclick: () => seek(-1), title: T("Попередній збіг (Shift+Enter)"), "aria-label": T("Попередній збіг") }, icon("up")), h("button.tool", { onclick: () => seek(1), title: T("Наступний збіг (Enter)"), "aria-label": T("Наступний збіг") }, icon("down")));
  let places = [], now = -1;
  const showPlace = () => {
    where.textContent = places.length ? T`${now + 1} з ${places.length}` : T("Тут збігів немає");
    CSS.highlights.set(HERE, new Highlight(...(places[now]?.ranges ?? [])));
    places[now]?.p.scrollIntoView({ block: "center" });
  };
  /** 0 looks for the words again, 1 and -1 go to the next and the previous place. */
  seek = (step) => {
    if (step) { if (places.length) { now = (now + step + places.length) % places.length; showPlace(); } return; }
    const words = marksFor(at.query, lawText.title);

    places = words.length ? hitRanges(text, words) : [];
    finds.hidden = !words.length;
    CSS.highlights.set(ALL, new Highlight(...places.flatMap((x) => x.ranges)));
    // The search counts the paragraphs of the text as it is now, without the removed ones.
    const wanted = at.hit < 0 ? null : text.children[lawText.paragraphs.map((p, i) => [p, i]).filter(([p]) => p.some(([k]) => k !== "-"))[at.hit]?.[1]];
    const numbers = inLaw(at.query, lawText.title)?.numbers ?? [];
    now = places.length ? Math.max(0, places.findIndex(({ p }) => wanted ? p === wanted : numbers.some((n) => isArticle(p.textContent, n)))) : -1;
    showPlace();
  };
  requestAnimationFrame(() => {
    if (!text.isConnected) return;
    seek(0);
    if (!wantedText) return;
    const i = lawText.paragraphs.findIndex((p) => p.filter(([k]) => k !== "-").map(([, v]) => v).join("") === wantedText);
    if (i < 0) return say(T("Цей пункт на форумі змінився або зник. В обраному лишився його попередній текст."));
    text.children[i].scrollIntoView({ block: "center" }); text.children[i].classList.add("here");
  });
  let step = -1;
  const next = () => { const all = [...text.children].filter((p) => p.querySelector("ins, del")); if (all.length) all[step = (step + 1) % all.length].scrollIntoView({ block: "center", behavior: "smooth" }); };
  const n = plural(lawText.changes, T("місце"), T("місця"), T("місць"));
  finds.hidden = !at.query.trim();
  return h("div.reader", trouble, h("header", h("h1", lawText.title), finds, h("button.link", { onclick: () => call("openLaw", book, lawText.id) }, T("На форумі"))), text,
    lawText.kind && h("div.ack", h("p", lawText.kind === "new" ? BOOKS[book].fresh : lawText.kind === "gone" ? BOOKS[book].gone : [T("Змінено "), n, ": ", h("ins", T("додане")), T(" і "), h("del", T("вилучене")), "."]),
      lawText.kind === "changed" && h("button.btn.second", { onclick: next }, icon("down"), T("До зміни")),
      h("button.btn", { onclick: async () => { const { id, kind } = lawText; await call("acknowledge", book, id); if (kind === "gone") { lawText = null; at.law = null; render(true); } else openLaw(id); } }, T("Ознайомився"))));
}

// ---- The rest
/** The rooms of the developer, by what they are for. The testers have only the records. */
const DESK = [
  [T("Люди"), [["stats", T("Статистика"), T("Хто онлайн і скільки часу"), "profile"], ["blocked", T("Чорний список"), T("Кому закрито доступ"), "cross"], ["testers", T("Бета-тестери"), T("Кому відкрито пробне"), "star"]]],
  [T("Відгуки"), [["ideas", T("Скринька ідей"), T("Пропозиції та діалоги"), "idea"], ["rates", T("Оцінки"), T("Від 1 до 10 і коментарі"), "chat"], ["sets", T("На схвалення"), T("Профілі для магазину"), "cart"]]],
  [T("Керування"), [["sections", T("Розділи"), T("Приховати чи відкрити"), "hide"], ["notices", T("Оголошення"), T("Написати всім"), "explain"], ["pause", T("Технічна перерва"), T("Зупинити для всіх"), "tools"], ["texts", T("Завантажити всі тексти"), T("Закони й правила одним файлом"), "down"]]],
  [T("Записи"), [["journal", T("Журнал дій"), T("Хто що зробив"), "list"], ["user", T("Логи користувачів"), T("Усе, навіть перегляди"), "folder"], ["app", T("Логи Dodatok"), T("Робота програми та помилки"), "gear"]]],
];
const deskOf = () => state.user.admin ? DESK : state.user.tester ? DESK.slice(-1) : [];
function toDesk(id) { at.desk = id; at.block = null; at.talk = 0; render(true); if (id !== "me" && !(id in logs)) openDesk(); }
async function saveTexts() { const r = await ask("textsSave"); if (r?.name) say(T`Збережено файл «${r.name}».`); }
function profilePage() {
  const rooms = deskOf(), here = rooms.find(([, list]) => list.some(([id]) => id === at.desk));
  if (!here) {
    at.desk = "me";
    return h("section.page", h("div.head", h("h1", T("Профіль")), badge(state.user)), h("div.scroll.my-place", myProfile(), rooms.map(([title, list]) => h("section.rooms", h("h2", title), h("div", list.map(([id, name, about, pic]) => {
      const n = state.user[id] ?? 0;
      return h("button.room", { type: "button", onclick: () => id === "texts" ? saveTexts() : toDesk(id) }, icon(pic), h("span", h("strong", name), h("small", id === "pause" && state.user.pause ? T("Зараз триває") : about)), n > 0 && h("span.count", String(n)));
    }))))));
  }
  const name = here[1].find(([id]) => id === at.desk)[1];
  return h("section.page", h("div.head", h("div.rowed", h("button.tool", { type: "button", onclick: () => toDesk("me"), title: T("До профілю"), "aria-label": T("До профілю") }, icon("back")), h("h1", name))),
    h("div.tabs", { role: "group", "aria-label": here[0] }, here[1].filter(([id]) => id !== "texts").map(([id, called]) => h("button", { type: "button", "aria-pressed": String(at.desk === id), onclick: () => toDesk(id) }, called, state.user[id] > 0 && h("span.n", String(state.user[id]))))),
    at.desk in logs ? logTab(at.desk) : desk.error ? h("div.alert", h("p", desk.error), h("button.btn", { onclick: openDesk }, T("Спробувати ще раз"))) : at.desk === "ideas" && at.talk ? deskTalk() : !desk.data ? h("p.hint", T("Завантажую")) : { stats: statsTab, ideas: ideasTab, rates: ratesTab, sets: setsTab, blocked: blockedTab, sections: sectionsTab, notices: noticesTab, pause: pauseTab, testers: testersTab }[at.desk]());
}
/** The owner's account is signed in, but on this computer the administrator's code has not been entered yet. */
function codeBox() {
  if (state.user.code === "set") return h("div.alert", h("p", T("Права адміністратора вимкнено: спершу задайте код адміністратора на сайті.")), h("button.btn", { type: "button", onclick: () => call("adminSite") }, T("Відкрити сайт")));
  const code = h("input", { type: "password", maxlength: "100", autocomplete: "off", "aria-label": T("Код адміністратора"), placeholder: T("Код адміністратора"), onkeydown: (e) => { if (e.key === "Enter") { e.preventDefault(); send(); } } });
  const send = async () => { if (!code.value) return code.focus(); if (await ask("adminCode", code.value)) { say(T("Права адміністратора ввімкнено. На цьому комп'ютері код більше не питатиметься.")); render(true); } else { code.value = ""; code.focus(); } };
  return h("div.alert", h("p", T("Введіть код адміністратора. Це треба зробити один раз на цьому комп'ютері.")), code, h("button.btn", { type: "button", onclick: send }, T("Увімкнути права")));
}
function myProfile() {
  const p = state.profile, field = (k, label, placeholder) => { const i = h("input", { value: p[k], maxlength: "60", placeholder, name: k }); return h("label", label, i); };
  // What is saved stands as plain text, so nobody changes it by accident.
  const writing = at.naming ?? !(p.name.trim() || p.badge.trim()), fact = (label, value) => h("div.fact", h("span.hint", label), h("strong", value || T("не вказано")));
  let later; const save = (e) => { at.naming = true; const data = Object.fromEntries(new FormData(e.currentTarget)); clearTimeout(later); later = setTimeout(() => call("saveProfile", data), 200); };
  return h(writing ? "form.form" : "div.form.facts", writing ? { oninput: save, onsubmit: async (e) => { e.preventDefault(); clearTimeout(later); const data = Object.fromEntries(new FormData(e.target)); if (!await ask("saveProfile", data)) return; say(T("Збережено.")); state = await call("state"); at.naming = !(data.name.trim() || data.badge.trim()); if (at.page === "profile") render(true); } } : {},
    state.user.code && codeBox(),
    h("p.hint", T("Ці дані підставляються в бінди замість {ім'я} та {жетон}.")), ...writing ? [h("div.two", field("name", T("Ім'я в грі"), T("Іван Коваль")), field("badge", T("Ідентифікаційний номер"), "77")), h("div", h("button.btn", T("Зберегти")))]
      : [h("div.two", fact(T("Ім'я в грі"), p.name), fact(T("Ідентифікаційний номер"), p.badge)), h("div", h("button.btn.second", { type: "button", onclick: () => { at.naming = true; render(true); document.querySelector("input[name=name]")?.focus(); } }, T("Змінити дані")))],
    h("div.set", h("div", h("h2", T`Ви увійшли як ${state.user.name}`), h("p.hint", T`Після виходу бінди залишаться на цьому комп'ютері.${state.user.admin ? "" : T(" Розробник і бета-тестери бачать ваше ім'я, версію програми, час користування й журнал дій у Dodatok, зокрема назви біндів і пошукові запити. Тексти біндів, дані профілю й написане в грі до журналу не потрапляють.")}`)), h("button.btn.second", { type: "button", onclick: () => call("signOut") }, T("Вийти"))));
}

// ---- The administrator's desk: statistics, ideas, the black list
let desk = { data: null, error: "", version: 0 };
async function openDesk() {
  const [r, sets] = await Promise.all([call("desk"), at.desk === "sets" && call("setsQueue")]);
  if (sets) queue = Array.isArray(sets.sets) ? { list: sets.sets, total: sets.total, error: "" } : { list: [], total: 0, error: sets.error ?? T("Сайт не відповідає.") };
  if (r?.totals) desk = { data: r, error: "", version: desk.version + 1 }; else desk = { data: null, error: r?.error ?? T("Сайт не відповідає."), version: desk.version + 1 };
  if (at.page === "profile") render();
  // They are read now; those that come later stay new.
  const marks = desk.data?.ratings?.list ?? []; if (at.desk === "rates" && marks.some((r) => r.fresh)) call("ratesSeen", Math.max(...marks.map((r) => r.at)));
}
/** Asks the site to change something and shows the desk anew. */
const change = async (done, ...what) => { if (await ask(...what)) { say(done); at.block = null; await openDesk(); render(true); } };
const personOf = (p, mark) => p.name ? h("div.who", h("div.named", h("button.link", { type: "button", onclick: () => call("discord", p.id), title: T("Відкрити в Discord, щоб написати") }, p.name), mark), h("span.hint", `@${p.username}`)) : h("div.who", h("strong", p.id), h("span.hint", T("ще не було на сайті")));
function statsTab() {
  const { totals: t, people } = desk.data, box = (n, label) => h("div.stat", h("strong", String(n)), h("span", label));
  const about = (p) => [p.online ? T("Зараз онлайн") : T`Офлайн, востаннє ${when.format(p.seen)}`, p.version ? T`версія ${versionName(p.version)}` : p.phone ? T("лише з телефона") : T("стара версія")].join(", ");
  return h("div.scroll.desk", h("div.stats", box(t.online, T("зараз онлайн")), box(t.people, T("усього людей")), box(t.day, T("були за добу")), box(t.fresh, T("нові за тиждень")), box(t.sets, T("профілів у магазині")), box(t.takes, T("встановлень із магазину"))),
    h("p.hint", T("Час іде, поки планшет на екрані або запущено гру.")),
    h("ul.lines-list", people.map((p) => h("li", h(`span.dot${p.online ? ".on" : ""}`), personOf(p, p.phone && h("span.onphone", { role: "img", "aria-label": T("з телефона"), title: T("з телефона") }, icon("phone"))), h("div.times", h("span", T`Сьогодні ${spent(p.today)}, усього ${spent(p.total)}`), h("span.hint", about(p))),
      p.id === state.user.id ? h("span.key", T("Це ви")) : p.blocked ? h("span.key.bad", T("У чорному списку")) : h("div.acts", p.tablets > 0 && sure(T("Вигнати"), T("Точно вигнати?"), () => change(T`${p.name}: сеанс завершено.`, "kick", p.id)),
        h("button.btn.danger", { type: "button", onclick: () => { at.desk = "blocked"; at.block = p.id; render(true); document.querySelector(".desk input:last-of-type")?.focus(); } }, T("У чорний список")))))));
}
// While the statistics are open they stay fresh; a lost connection leaves what is already there.
setInterval(async () => {
  if (at.page !== "profile" || at.desk !== "stats" || !state.user?.admin || document.hidden || document.querySelector("[data-sure]")) return;
  const r = await call("desk");
  if (r?.totals) { desk = { data: r, error: "", version: desk.version + 1 }; render(); }
}, 30_000);
function ideasTab() {
  const { ideas } = desk.data;
  const talk = (i) => { at.talk = i.id; render(true); };
  return ideas.length ? h("ul.scroll.desk.ideas", ideas.map((i) => h(`li${i.done && !i.fresh ? ".done" : ""}`, h("p.lines", worded(i.text)), i.picture && shotSeen(i.picture),
    h("div.rowed", h("span.hint", `${i.name} (@${i.username}), ${when.format(i.at)}`), i.fresh ? h("span.key.new", T("Нова відповідь")) : i.talk && h("span.key", i.talk === "open" ? T("Діалог триває") : T("Діалог завершено")), h("div.rowed.push",
      h("button.btn", { onclick: () => talk(i) }, i.talk ? T("Діалог") : T("Відповісти")),
      h("button.btn.second", { onclick: () => change(i.done ? T("Ідея знову серед нових.") : T("Ідею розглянуто."), "ideaDone", i.id, !i.done) }, i.done ? T("Повернути до нових") : T("Розглянуто")), sure(T("Видалити"), T("Точно видалити?"), () => change(T("Ідею видалено."), "ideaDrop", i.id), "btn.danger"))))))
    : h("div.empty", h("p", T("Ідей ще немає. Щойно хтось надішле свою, вона з'явиться тут, а біля вашої аватарки буде позначка.")));
}
/** What waits for the administrator. */
const waits = () => ["ideas", "rates", "sets"].reduce((n, k) => n + (state.user[k] ?? 0), 0);
/** What people think of the program: the mean, how many gave each mark, and who said what. */
function ratesTab() {
  const { counts = [], list = [] } = desk.data.ratings ?? {}, all = counts.reduce((n, c) => n + c, 0), most = Math.max(1, ...counts), box = (n, label) => h("div.stat", h("strong", n), h("span", label));
  if (!all) return h("div.empty", h("p", T("Оцінок ще немає. Dodatok просить оцінити його після 10 використань, і відповіді з'являться тут.")));
  const mean = counts.reduce((n, c, i) => n + c * (i + 1), 0) / all;
  return h("div.scroll.desk.rates", h("div.stats", box(T`${new Intl.NumberFormat(lang, { maximumFractionDigits: 1 }).format(mean)} з 10`, T("середня оцінка")), box(String(all), T("усього оцінок")), box(String(list.filter((r) => r.text).length), T("із коментарем"))),
    h("div.marks-chart", { role: "img", "aria-label": counts.map((c, i) => `${i + 1}: ${c}`).join(", ") }, counts.map((c, i) => { const bar = h("i"); bar.style.height = `${c / most * 100}%`; return h("div", h("small", c ? String(c) : ""), h("div.column", bar), h("span", String(i + 1))); })),
    h("ul.lines-list", list.map((r) => h("li", h("strong.score", String(r.score)), personOf(r), h("div.times", h("p.lines", r.text || h("span.hint", T("Без коментаря"))), h("span.hint", [when.format(r.at), r.version && T`версія ${versionName(r.version)}`].filter(Boolean).join(", "))), r.fresh && h("span.key.new", T("Нова"))))));
}
/** Sets that wait for the shop: each is read through here and only then stands on the shelf. */
let queue = { list: null, total: 0, error: "" };
function setsTab() {
  if (queue.error) return h("div.alert", h("p", queue.error), h("button.btn", { onclick: openDesk }, T("Спробувати ще раз")));
  if (!queue.list) return h("p.hint", T("Завантажую"));
  const judge = async (s, ok, reason) => {
    const r = await call("setJudge", s.id, { ok, reason, at: s.at });
    if (r?.error) say(r.error, "error"); else { at.refuse = null; say(ok ? T`«${s.title}» тепер у магазині.` : T`«${s.title}» відхилено. Автор побачить причину.`); }
    await openDesk(); render(true);
  };
  const refusing = (s) => {
    const why = h("input.why", { value: at.refuse.why, maxlength: "300", required: true, placeholder: T("Причина, її побачить автор"), "aria-label": T("Причина") }); why.addEventListener("input", () => { at.refuse.why = why.value; });
    return h("form.rowed", { onsubmit: (e) => { e.preventDefault(); judge(s, false, why.value); } }, why, h("button.btn.danger", T("Відхилити")), h("button.btn.second", { type: "button", onclick: () => { at.refuse = null; render(true); } }, T("Скасувати")));
  };
  return queue.list.length ? h("ul.scroll.desk.sets", queue.list.map((s) => h("li", h("div.rowed", h("h2", s.title), h("span.key", T(s.faction)), s.update && h("span.key.new", T("Нова версія"))),
    h("span.hint", `${s.name} (@${s.username}), ${plural(s.binds.length, T("бінд"), T("бінди"), T("біндів"))}, ${when.format(s.at)}`), s.about && h("p", s.about), strangeHint(s.binds),
    h("ul.texts", s.binds.map((b) => h("li", h("div.rowed", h("strong", b.title), strangeKeys({ ...b, keeps: safeKey(b.hotkey ?? "") })), strangeLines(b)))),
    at.refuse?.id === s.id ? refusing(s) : h("div.rowed", h("button.btn", { type: "button", onclick: () => judge(s, true) }, T("Схвалити")), h("button.btn.second", { type: "button", onclick: () => { at.refuse = { id: s.id, why: "" }; render(true); document.querySelector(".why")?.focus(); } }, T("Відхилити"))))),
    queue.total > queue.list.length && h("li.hint", T`Ще чекають: ${queue.total - queue.list.length}`))
    : h("div.empty", h("p", T("Профілів на схвалення немає. Щойно хтось викладе свій у магазин, він з'явиться тут, а біля вашої аватарки буде позначка.")));
}
/** The administrator's side of a talk. */
function deskTalk() {
  const id = at.talk, back = () => { at.talk = 0; openDesk(); render(true); };
  const end = sure(T("Завершити діалог"), T("Точно завершити?"), async () => { if (await ask("ideaEnd", id)) { say(T("Діалог завершено. Його автор більше нічого не бачить, а переписка лишилася тут і в логах.")); render(true); } }, "btn.danger");
  end.hidden = true;
  return h("div.talking", h("div.rowed", h("button.btn.second", { type: "button", onclick: back }, T("До скриньки ідей")), h("div.push", end)), talkBox(id, async () => {
    const r = await call("ideaTalk", id);
    if (!r?.lines) return r;
    end.hidden = r.talk !== "open";
    return { talk: r, who: `${r.name} (@${r.username})`, over: r.talk === "ended" && T("Діалог завершено. Автор його більше не бачить.") };
  }, "ideaSay"));
}
function blockedTab() {
  const who = h("input", { value: at.block ?? "", maxlength: "40", required: true, placeholder: T("Нік або Discord ID") }), why = h("input", { maxlength: "200", placeholder: T("Людина побачить цей текст") });
  const { blocked } = desk.data;
  return h("div.scroll.desk", h("form.form", { onsubmit: (e) => { e.preventDefault(); change(T("Доступ закрито."), "block", who.value, why.value); } }, h("div.two", h("label", T("Кого заблокувати"), who), h("label", T("Причина"), why)),
    h("div.rowed", h("button.btn.danger", T("Заблокувати")), h("span.hint", T("Dodatok закриється для людини протягом хвилини. На сайті сім'ї нічого не зміниться.")))),
    blocked.length ? h("ul.lines-list", blocked.map((p) => h("li", personOf(p), h("span.hint.wide-hint", p.reason || T("Без причини")), h("span.hint", when.format(p.at)), h("button.btn.second", { onclick: () => change(T("Доступ відкрито."), "unblock", p.id) }, T("Розблокувати"))))) : h("p.hint", T("Список порожній.")));
}

/** Which sections everybody has. */
function sectionsTab() {
  return h("div.scroll.desk", h("p.hint", T("Прихований розділ лишається в меню, але користувачі бачать у ньому «В розробці...». Їхні дані зберігаються, а вам він і далі відкривається. Зміна дійде до всіх приблизно за хвилину.")),
    h("ul.lines-list", NAV.map(([id, name, i]) => { const off = hidden(id); return h("li", icon(i), h("div.who", h("strong", name)), h("button.power", { type: "button", "aria-pressed": String(!off), "aria-label": `${name}: ${off ? T("приховано") : T("відкрито")}`, onclick: () => openSection(id, !off) }, off ? T("Приховано") : T("Відкрито для всіх"), h("span.switch.small", h("span")))); })));
}
function noticesTab() {
  const { notices = [] } = desk.data, text = h("textarea", { rows: "3", maxlength: "500", required: true, placeholder: T("Що мають знати всі?") }); text.value = at.notice ?? ""; text.addEventListener("input", () => { at.notice = text.value; });
  return h("div.scroll.desk", h("form.form", { onsubmit: async (e) => { e.preventDefault(); if (await ask("noticeSend", text.value)) { at.notice = ""; say(T("Оголошення надіслано.")); await openDesk(); render(true); } } }, h("label", T("Нове оголошення"), text),
    h("div.rowed", h("button.btn", T("Надіслати всім")), h("span.hint", T("Стоятиме вгорі Dodatok, доки людина не натисне «Прочитано», а потім ще 3 доби на головній. Показується лише найновіше, до 14 днів.")))),
    notices.length ? h("ul.lines-list", notices.map((n) => h("li", h("p.lines.wide-hint", worded(n.text)), h("span.hint", when.format(n.at)), sure(T("Видалити"), T("Прибрати для всіх?"), () => change(T("Оголошення прибрано."), "noticeDrop", n.id), "btn.danger")))) : h("p.hint", T("Оголошень ще не було.")));
}

/** The technical break, and who tests the program through it. */
function openPause() { open("profile"); toDesk("pause"); }
async function turnPause(to) {
  if (!await ask("pause", to)) return;
  say(to ? T("Технічну перерву почато.") : T("Технічну перерву завершено."));
  if (at.page === "profile" && at.desk === "pause") { await openDesk(); render(true); }
}
function pauseTab() {
  const on = Boolean(state.user.pause);
  return h("div.scroll.desk", h(`div.break-card${on ? ".on" : ""}`, gears(), h("div", h("h2", on ? T("Технічна перерва триває") : T("Технічна перерва")), h("p.hint", on ? T("Dodatok зупинено для всіх, крім вас і тестувальників.") : T("Dodatok зупиниться для всіх, крім вас і тестувальників: замість нього буде напис про технічні роботи. Зміна дійде до людей приблизно за хвилину."))),
    on ? sure(T("Завершити перерву"), T("Завершити для всіх?"), () => turnPause(false), "btn") : sure(T("Почати перерву"), T("Зупинити для всіх?"), () => turnPause(true), "btn.danger")));
}
/** Who tests the program: they work through a break and read the logs. */
function testersTab() {
  const { testers = [] } = desk.data, names = h("textarea.nicks", { rows: "2", maxlength: "8000", required: true, placeholder: "nick_one, nick.two", spellcheck: "false" }); names.value = at.testers ?? ""; names.addEventListener("input", () => { at.testers = names.value; });
  return h("div.scroll.desk", h("p.hint", T("Бета-тестери працюють і під час технічної перерви та бачать журнал і логи.")),
    h("form.form", { onsubmit: async (e) => { e.preventDefault(); if (await ask("testersAdd", names.value)) { at.testers = ""; say(T("Тестувальників додано.")); await openDesk(); render(true); } } }, h("label", T("Додати тестувальників"), names),
      h("div.rowed", h("button.btn", T("Додати")), h("span.hint", T("Нік у Discord, той, що з @. Можна кілька: через кому, пробіл або з нового рядка.")))),
    testers.length ? h("ul.lines-list", testers.map((t) => h("li", t.id && t.name ? personOf({ id: t.id, name: t.name, username: t.username }) : h("div.who", h("strong", `@${t.tag}`), h("span.hint", T("ще не заходив у Dodatok"))), h("em.status.tester", "Beta-test"), sure(T("Прибрати"), T("Точно прибрати?"), () => change(T("Статус прибрано."), "testerDrop", t.tag))))) : h("p.hint", T("Тестувальників ще немає.")));
}

// ---- The technical break, as everybody else sees it
/** Three wheels that turn each other. */
function gears() {
  const NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg"); svg.setAttribute("viewBox", "0 0 200 150"); svg.setAttribute("class", "gears"); svg.setAttribute("aria-hidden", "true");
  // One tooth of each wheel passes in the same time, so they stay in mesh.
  for (const [x, y, teeth, back, turn] of [[60, 84, 16, false, 0], [132.4, 57.7, 12, true, 11.5], [146.6, 110.8, 8, false, 32.6]]) {
    const r = teeth * 2.75, g = document.createElementNS(NS, "g"), p = document.createElementNS(NS, "path"), at_ = (a, d) => `${(Math.cos(a) * d).toFixed(2)} ${(Math.sin(a) * d).toFixed(2)}`, step = Math.PI * 2 / teeth;
    let d = ""; for (let i = 0; i < teeth; i++) { const a = i * step; d += `${i ? "L" : "M"}${at_(a, r - 4)}L${at_(a + step * .14, r + 4)}L${at_(a + step * .42, r + 4)}L${at_(a + step * .56, r - 4)}`; }
    const hole = r * .38; p.setAttribute("d", `${d}zM${hole} 0A${hole} ${hole} 0 1 0 ${-hole} 0A${hole} ${hole} 0 1 0 ${hole} 0z`); p.setAttribute("fill-rule", "evenodd");
    g.setAttribute("transform", `translate(${x} ${y}) rotate(${turn})`); p.style.animationDuration = `${teeth * .75}s`; if (back) p.style.animationDirection = "reverse"; g.append(p); svg.append(g);
  }
  return svg;
}
function breakPage() {
  const text = T("Ведуться технічні роботи"); let n = 0;
  // The letters rise one after another; a reader hears the whole phrase.
  const letters = text.split(" ").map((w) => h("span.word", [...w].map((l) => { const s = h("span", l); s.style.setProperty("--n", n++); return s; })));
  return h("div.break", gears(), h("h1", { "aria-label": `${text}, ${T("очікуйте")}` }, letters.flatMap((w, i) => i ? [" ", w] : [w])), h("p.wait", T("очікуйте"), h("span.dots", h("i", "."), h("i", "."), h("i", "."))), h("div.tape"),
    h("p.hint", T("Dodatok запрацює сам, щойно роботи завершаться. Ваші дані на місці.")), state.user.code && codeBox());
}

// ---- The logs: what people do in Dodatok, and how the program itself works
const logs = { journal: { q: "", type: "" }, user: { q: "", type: "" }, app: { q: "", type: "" } };
/** The sorts of acts. The site tells which one an entry is. */
const SORTS = { add: T("Створення"), edit: T("Журнал зміни"), drop: T("Видалення"), send: T("Надсилання"), view: T("Перегляд"), access: T("Доступ"), fault: T("Помилка"), system: T("Програма") };
const SORTS_OF = { journal: ["", "add", "edit", "drop", "send", "access"], user: ["", "add", "edit", "drop", "send", "view", "access"], app: ["", "fault", "system"] };
const moment = new Intl.DateTimeFormat(locale(), { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" });
let refreshLog = () => {};
function logTab(kind) {
  const mine = logs[kind], list = h("ul.log"), more = h("button.btn.second", { type: "button", onclick: () => load(true) }, T("Показати давніші")), hint = h("p.hint", T("Завантажую")), box = h("div.scroll.desk", hint, list, h("div.rowed", more));
  const input = h("input", { type: "search", value: mine.q, maxlength: "100", placeholder: T("Нік, дія, дата, «з телефона» чи «з ПК»"), "aria-label": T("Пошук у логах") });
  let last = null, asked = 0, later;
  const chips = h("div.chips.sorts", { role: "group", "aria-label": T("Вид дії") }, SORTS_OF[kind].map((k) => h("button", { type: "button", "aria-pressed": String(mine.type === k), onclick: (e) => { mine.type = k; for (const b of chips.children) b.ariaPressed = String(b === e.currentTarget); load(); } }, k && h(`i.act.of-${k}`), k ? SORTS[k] : T("Усі дії"))));
  const line = (e) => h("li", h("time", moment.format(e.at)), h(`span.act.of-${SORTS[e.type] ? e.type : "system"}`, SORTS[e.type] ?? SORTS.system), e.who ? h("button.link", { type: "button", title: `@${e.username}`, onclick: () => { input.value = e.username; search(); } }, e.name) : h("span.hint", T("Сервер")), h("p", h("strong", T(e.what)), e.detail && ` ${e.detail}`), h("small", e.phone ? h("span.from-phone", T("з телефона")) : [versionName(e.version), e.who && T("з ПК")].filter(Boolean).join(", ")));
  more.hidden = true;
  async function load(older) {
    const now = ++asked, r = await call("log", kind === "app" ? "app" : "user", input.value.trim(), older && last ? `${last.at}-${last.id}` : "", mine.type || (kind === "journal" ? "acts" : ""));
    if (now !== asked) return;
    if (!r?.events) { hint.hidden = false; hint.textContent = r?.error ?? T("Сайт не відповідає."); return; }
    if (older) list.append(...r.events.map(line)); else list.replaceChildren(...r.events.map(line));
    last = r.events.at(-1) ?? last; more.hidden = !r.more;
    hint.hidden = list.children.length > 0; hint.textContent = input.value.trim() || mine.type ? T("Нічого не знайдено.") : T("Записів ще немає.");
  }
  const search = () => { mine.q = input.value; clearTimeout(later); later = setTimeout(load, 250); };
  input.addEventListener("input", search);
  // New entries come by themselves while the top of the list is on the screen and nothing older was opened.
  refreshLog = () => { if (box.isConnected && !document.hidden && box.scrollTop < 40 && list.children.length <= 100) load(); };
  load();
  return h("div.logs", h("div.sift", input, chips), h("p.hint", kind === "journal" ? T("Що люди створили, змінили, видалили чи надіслали, без переглядів. Усе підряд є в логах.") : kind === "user" ? T("Що люди роблять у Dodatok. Записи надсилає сама програма на їхньому пристрої, тож це підказка, а не доказ. Зберігаються 90 днів.") : T("Запуски, оновлення, звірка з форумом і помилки. Записи зберігаються 90 днів.")), box);
}
setInterval(() => refreshLog(), 10_000);

// ---- Ideas for the administrator, and the talks about them
/** A text somebody wrote: what looks like an address opens in the browser. */
const worded = (text) => linksIn(text).map((p) => typeof p === "string" ? p : h("button.link.away", { type: "button", title: T`Відкрити в браузері: ${p.link}`, onclick: () => call("openLink", p.link) }, p.link));
/** A small screenshot that opens over the whole tablet. */
function shotSeen(id) {
  const img = h("img", { src: `picture://idea/${id}`, alt: T("Скріншот"), onerror: () => { img.replaceWith(h("span.hint", T("Скріншот не завантажився."))); } });
  return h("button.shot", { type: "button", title: T("Відкрити скріншот"), onclick: () => showShot(img.src) }, img);
}
function showShot(src) {
  const img = h("img", { src, alt: T("Скріншот") }), box = h("dialog.shown", { onclose: () => box.remove(), onclick: (e) => { if (e.target !== img) box.close(); } }, h("div.scroll", img), h("button.tool", { type: "button", title: T`Закрити (${"Esc"})`, "aria-label": T("Закрити скріншот") }, icon("cross")));
  // The first press shows every dot of it, the next one the whole of it again.
  img.addEventListener("click", () => box.classList.toggle("full"));
  document.querySelector(".screen").append(box); box.showModal();
}
let rating = null;
/** After ten uses a person is asked for a mark, once. It waits while they are writing something. */
function askRating() {
  if (!state.rate) { rating?.remove(); rating = null; return; }
  if (rating || document.querySelector("dialog[open]") || at.edit || at.shop || at.page === "idea" || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName)) return;
  const text = h("textarea", { rows: "3", maxlength: "500", placeholder: T("Що подобається, а що змінити?") }), go = h("button.btn", { disabled: true }, T("Надіслати")), trouble = h("p.bad", { role: "alert", hidden: true });
  const marks = Array.from({ length: 10 }, (_, i) => h("label", h("input", { type: "radio", name: "score", value: String(i + 1), onchange: () => { go.disabled = false; } }), h("span", String(i + 1))));
  const later = () => { if (!rating) return; const box = rating; rating = null; box.remove(); state.rate = false; call("rateLater"); };
  const form = h("form", { onsubmit: async (e) => {
    e.preventDefault(); go.disabled = true; trouble.hidden = true;
    const r = await call("rate", Number(new FormData(form).get("score")), text.value);
    if (r?.error) { trouble.textContent = r.error; trouble.hidden = false; go.disabled = false; return; }
    state.rate = false; rating?.remove(); rating = null; say(T("Дякуємо за оцінку!"));
  } }, h("h2", { id: "rate-title", tabindex: "-1", autofocus: true }, T("Як вам Dodatok?")), h("fieldset.scores", h("legend", T("Оцінка від 1 до 10")), marks), h("div.ends", h("span", T("погано")), h("span", T("чудово"))),
    h("label", T("Коментар (необов'язково)"), text), trouble, h("p.hint", T("Оцінку, коментар і ваше ім'я побачить лише адміністратор Dodatok.")), h("div.rowed", go, h("button.btn.second", { type: "button", onclick: later }, T("Пізніше"))));
  rating = h("dialog.rate", { "aria-labelledby": "rate-title", oncancel: (e) => { e.preventDefault(); later(); } }, form);
  document.querySelector(".screen").append(rating); rating.showModal();
}
/** What is written and not sent yet, by the talk; "idea" is the new idea. Its words are kept in `at`, so they outlive a restart. */
const drafts = {}, draftOf = (key) => drafts[key] ??= { text: "", shot: "" };
/** The field with a screenshot beneath the words. `takes` gets a file from the button, the clipboard or the mouse. */
function shotField(draft) {
  const box = h("div.shot-field"), file = h("input", { type: "file", accept: PICTURES, hidden: true, onchange: () => { if (file.files[0]) box.take(file.files[0]); file.value = ""; } });
  const show = () => box.replaceChildren(file, ...draft.shot ? [h("span.chosen", h("img", { src: pictureUrl(draft.shot), alt: T("Скріншот") }), h("button.cross", { type: "button", title: T("Прибрати скріншот"), "aria-label": T("Прибрати скріншот"), onclick: () => { draft.shot = ""; show(); } }, icon("cross")))] : [h("button.btn.second", { type: "button", onclick: () => file.click() }, icon("picture"), T("Додати скріншот")), h("span.hint", T("Або вставте його через Ctrl+V."))]);
  box.dataset.takes = ""; box.show = show;
  box.take = async (f) => { const id = await bringIn(f); if (id) { draft.shot = id; show(); } };
  show();
  return box;
}
function ideaPage() {
  const draft = draftOf("idea"), shot = shotField(draft);
  const text = h("textarea", { rows: "6", maxlength: "1000", required: true, placeholder: T("Чого бракує в Dodatok або що зробити зручнішим?") }), go = h("button.btn", T("Надіслати")); text.value = at.idea;
  text.addEventListener("input", () => { at.idea = text.value; keep(); });
  return h("section.page", h("div.head", h("h1", T("Поділитись ідеєю"))), h("form.form.scroll", { onsubmit: async (e) => {
    e.preventDefault(); go.disabled = true;
    const sent = await ask("idea", text.value, draft.shot); go.disabled = false;
    if (sent) { at.idea = ""; draft.shot = ""; say(T("Дякуємо! Ідею надіслано адміністратору.")); if (at.page === "idea") open(at.before); }
  } }, h("label", T("Ваша ідея"), text), shot, h("p.hint", T("Адміністратор побачить текст, скріншот і ваше ім'я. Якщо він відповість, біля вашої аватарки замиготить лампочка.")), h("div.rowed", go, h("button.btn.second", { type: "button", onclick: () => open(at.before) }, T("Скасувати")))));
}
let refreshTalk = () => {};
/** One talk: the idea, the answers under it and the field for the next one. `read` brings {talk, who, over}; only the lines are drawn anew, so nobody loses a half-written answer. */
function talkBox(id, read, send) {
  const draft = draftOf(id), list = h("div.scroll.lines-of", h("p.hint", T("Завантажую"))), shot = shotField(draft), over = h("p.hint"); over.hidden = true;
  const text = h("textarea", { rows: "2", maxlength: "1000", "aria-label": T("Повідомлення"), placeholder: T("Напишіть повідомлення") }), go = h("button.btn", T("Надіслати")); text.value = draft.text;
  text.addEventListener("input", () => { draft.text = text.value; });
  text.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); } });
  const form = h("form.answer-form", { onsubmit: async (e) => {
    e.preventDefault(); if (go.disabled || !text.value.trim() && !draft.shot) return text.focus();
    go.disabled = true; const sent = await ask(send, id, text.value, draft.shot); go.disabled = false;
    if (sent) { draft.text = text.value = ""; draft.shot = ""; shot.show(); text.focus(); }
    load();
  } }, text, h("div.rowed", shot, h("div.push", go))); form.hidden = true;
  const line = (l, name) => h(`div.line${l.mine ? ".mine-line" : ""}`, h("small", name, ", ", when.format(l.at)), l.text && h("p.lines", worded(l.text)), l.picture && shotSeen(l.picture));
  let drawn;
  async function load() {
    const got = await read();
    if (!box.isConnected && drawn !== undefined) return;
    if (!got?.talk) { if (drawn === undefined && got) list.replaceChildren(h("p.hint", got.error ?? T("Сайт не відповідає."))); return; }
    const { talk, who, over: ended } = got, key = JSON.stringify(got);
    if (key === drawn) return;
    const low = drawn === undefined || list.scrollHeight - list.scrollTop - list.clientHeight < 60; drawn = key;
    list.replaceChildren(h("div.line.first", h("small", T("Ідея"), ", ", when.format(talk.at)), h("p.lines", worded(talk.text)), talk.picture && shotSeen(talk.picture)), ...talk.lines.map((l) => line(l, l.mine ? T("Ви") : who)));
    over.textContent = ended || ""; over.hidden = !ended; form.hidden = Boolean(ended);
    // Pictures come later and push the last words down.
    const down = () => { list.scrollTop = list.scrollHeight; };
    if (low) { requestAnimationFrame(down); list.querySelectorAll("img").forEach((i) => i.addEventListener("load", down, { once: true })); }
  }
  const box = h("div.talk-box", list, over, form);
  refreshTalk = () => { if (box.isConnected && !document.hidden) load(); };
  load();
  return box;
}
setInterval(() => refreshTalk(), 5000);
let mineTalk = 0;
/** The author's side. When the administrator ends the talk, the page closes and nothing of it stays. */
function talkPage() {
  const tabs = h("div.tabs"), place = h("div.talking"); let shown = "", talks = [], waiting;
  const read = async (id) => {
    const r = waiting ? { talks: waiting } : await call("talks"); waiting = undefined;
    if (!r?.talks) return r;
    talks = r.talks;
    if (!talks.length) { if (page.isConnected) { for (const k in drafts) if (k !== "idea") delete drafts[k]; open("home"); } return null; }
    if (!talks.some((t) => t.id === mineTalk)) mineTalk = talks[0].id;
    if (id !== mineTalk) { waiting = talks; start(); return null; }
    const key = JSON.stringify([mineTalk, talks.map((t) => t.id)]);
    if (key !== shown) { shown = key; tabs.hidden = talks.length < 2; tabs.replaceChildren(...talks.map((t) => h("button", { type: "button", "aria-pressed": String(t.id === mineTalk), title: t.text, onclick: () => { mineTalk = t.id; start(); } }, t.text.length > 24 ? `${t.text.slice(0, 24)}…` : t.text))); }
    return { talk: talks.find((t) => t.id === id), who: T("Розробник") };
  };
  const start = () => { const id = mineTalk; place.replaceChildren(talkBox(id, () => read(id), "talkSay")); };
  tabs.hidden = true;
  const page = h("section.page", h("div.head", h("h1", T("Діалог із розробником"))), tabs, place, h("p.hint", T("Коли розробник завершить діалог, він зникне у вас, а в розробника збережеться.")));
  start();
  return page;
}
/** What a person changed on top of the look. The wallpaper decides the colour of the text, so it is always readable. */
function dress(s) {
  const look = lookOf(s.look), root = document.documentElement, own = {}, from = (name) => getComputedStyle(root).getPropertyValue(name).trim();
  Object.assign(root.dataset, { look: look.id, nav: state.user && !ALONE ? s.nav || look.nav : "", binds: s.binds || look.binds });
  for (const k of ["--wall", "--ink", "--scheme", "--pen", "--on-pen", "--good", "--bad", "--lamp", "--mark", "--on-mark", "--law-name", "--metal", "--font", "--head", "--big", "--r", "--pill"]) root.style.removeProperty(k);
  // The person's own picture covers the whole tablet; the colour of the wallpaper lies over it as a veil, so words stay readable.
  root.toggleAttribute("data-paper", Boolean(s.paper && !ALONE)); root.style.setProperty("--paper", s.paper && !ALONE ? `url("${pictureUrl(s.paper)}")` : "none"); root.style.setProperty("--veil", percent(s.paperDim));
  for (const [k, v] of [["--card", s.card], ["--cols", columns(s.binds || look.binds, s.card)], ["--see-wall", s.seeWall], ["--see-cards", s.seeCards]]) root.style.setProperty(k, v);
  root.toggleAttribute("data-clear", s.seeWall < .9); winter(!ALONE && s.winter && isWinter());
  root.style.setProperty("--text", s.text); root.style.setProperty("--icons", s.icons);
  if (s.wall || s.pen) {
    const wall = s.wall || from("--wall"), ink = s.wall ? inkOn(wall) : "", pen = penOn(s.pen || from("--pen"), wall);
    if (ink) { const dark = ink === "#f6f7f9"; Object.assign(own, { "--wall": wall, "--ink": ink, "--scheme": dark ? "dark" : "light", "--good": dark ? "#4cd08a" : "#1a8a4a", "--bad": dark ? "#ff8f88" : "#b92c25", "--lamp": dark ? "#ffd23f" : "#a06a00", "--metal": `color-mix(in srgb, ${ink} 22%, ${wall})` }); }
    Object.assign(own, { "--pen": pen, "--on-pen": inkOn(pen), "--mark": `color-mix(in srgb, ${pen} 32%, transparent)`, "--on-mark": ink || "var(--ink)", "--law-name": `color-mix(in srgb, ${pen} 58%, var(--ink))` });
  }
  if (s.font) Object.assign(own, { "--font": `${FONTS[s.font]}, sans-serif`, "--head": `${FONTS[s.font]}, sans-serif`, "--big": 1 });
  if (s.corners) Object.assign(own, { "--r": { sharp: .12, soft: .6, round: 1.2 }[s.corners], "--pill": { sharp: .02, soft: .12, round: 1 }[s.corners] });
  for (const [k, v] of Object.entries(own)) root.style.setProperty(k, v);
  root.style.setProperty("--now", from("--pen"));
}
const row = (title, hint, control) => h("div.set", h("div", h("h2", title), hint && h("p.hint", hint)), control);
/** A slider; what `live` does is seen while it is still being dragged. */
function range(key, min, max, step, show, live) {
  const o = h("output", show(state.settings[key])), i = h("input", { type: "range", min: String(min), max: String(max), step: String(step), oninput: () => { o.textContent = show(Number(i.value)); live?.(Number(i.value)); }, onchange: () => call("set", key, Number(i.value)) });
  i.value = state.settings[key];
  return h("div", i, o);
}
/** A slider of transparency: kept as how solid a thing is, shown as how much is seen through it. */
function clear(key, most, live) {
  const o = h("output"), i = h("input", { type: "range", min: "0", max: String(most), step: ".05", oninput: () => { o.textContent = percent(Number(i.value)); live?.(solid()); }, onchange: () => call("set", key, solid()) }), solid = () => Math.round((1 - i.value) * 100) / 100;
  i.value = 1 - state.settings[key]; o.textContent = percent(Number(i.value));
  return h("div", i, o);
}
const percent = (v) => `${Math.round(v * 100)}%`;
/** The interfaces a person saved: one press puts one on, with all its colours and sizes. */
function savedLooks(s) {
  const name = h("input", { maxlength: "30", placeholder: T("Назва, як-от «Нічний»"), "aria-label": T("Назва інтерфейсу") });
  const saved = s.saved ?? [];
  return h("div.saved", h("div", h("h2", T("Мої інтерфейси")), h("p.hint", T("Усе, що ви змінюєте тут, запам'ятовується одразу. Збережіть під назвою, щоб перемикатися одним натисканням."))),
    h("form", { onsubmit: async (e) => { e.preventDefault(); const r = await ask("keepInterface", name.value); if (r.name) say(T`Інтерфейс «${r.name}» збережено.`); } }, name, h("button.btn", T("Зберегти"))),
    saved.length > 0 && h("ul", saved.map((one) => h("li", { "data-look": one.look, "aria-current": isWorn(s, one) && "true" },
      h("button.wear", { type: "button", onclick: () => call("useInterface", one.name), title: T`Увімкнути «${one.name}»` }, h("i", { style: `background:${one.pen || "var(--pen)"}; box-shadow: 0 0 0 4px ${one.wall || "var(--wall)"}` }), h("span", one.name)),
      h("button.drop", { type: "button", onclick: () => call("dropInterface", one.name), title: T("Видалити"), "aria-label": T`Видалити «${one.name}»` }, "×")))));
}
function interfaceTab() {
  const s = state.settings, now = lookOf(s.look), css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const mini = (l) => h(`span.mini.at-${l.nav}`, { "data-look": l.id }, h("span", h("span.m-nav", h("i"), h("i"), h("i")), h(`span.m-main.${l.binds}`, h("b", T("Біндер")), Array.from({ length: l.binds === "rows" ? 3 : l.binds === "small" ? 6 : 4 }, () => h("i")))));
  const pick = (key, names) => { const el = h("select", { onchange: () => call("set", key, el.value) }, h("option", { value: "", selected: !s[key] }, T("Як у вигляді")), Object.entries(names).map(([v, name]) => h("option", { value: v, selected: s[key] === v }, T(name)))); return el; };
  const colours = (key, list, what) => {
    const own = h("input", { type: "color", value: s[key] || css(`--${key}`), title: T("Свій колір"), "aria-label": T`${what}: свій колір`, oninput: () => dress({ ...s, [key]: own.value }), onchange: () => call("set", key, own.value) });
    return h("div.rowed", h("div.swatches", list.map((c) => h("button", { type: "button", style: `background:${c}`, "aria-pressed": String(s[key] === c), "aria-label": `${what}: ${c}`, onclick: () => call("set", key, c) })), h("span.own", { "aria-pressed": String(Boolean(s[key]) && !list.includes(s[key])) }, own)));
  };
  const wide = (el) => { el.classList.add("wide"); return el; };
  return [
    h("div.looks", LOOKS.map((l) => h("button", { type: "button", "aria-pressed": String(l === now), onclick: () => call("set", "look", l.id) }, mini(l), h("span", T(l.name))))),
    savedLooks(s),
    isWinter() && row(T("Зимовий настрій"), T("Сніг і гірлянда. Після Старого Нового року зникнуть самі."), winterSwitch()),
    row(T("Розмір шрифту"), null, range("text", .85, 1.3, .05, percent, (text) => dress({ ...s, text }))), row(T("Розмір іконок"), null, range("icons", .8, 1.6, .1, percent, (icons) => dress({ ...s, icons }))),
    wide(row(T("Картинка на шпалери"), null, paperField(s))), s.paper && row(T("Затемнення шпалер"), T("Що більше, то легше читати текст."), range("paperDim", 0, .9, .05, percent, (paperDim) => dress({ ...s, paperDim }))),
    wide(row(T("Колір обоїв"), null, colours("wall", WALLS, T("Обої")))), wide(row(T("Колір акценту"), null, colours("pen", PENS, T("Акцент")))),
    row(T("Шрифт"), null, pick("font", FONTS)), row(T("Меню"), null, pick("nav", NAVS)), row(T("Список біндів"), null, pick("binds", LISTS)), row(T("Розмір карток біндів"), T("Більші картки стають по одній у ряд, менші по три й більше."), range("card", .7, 1.5, .05, percent, (card) => dress({ ...s, card }))), row(T("Кути"), null, pick("corners", CORNERS)),
    row(T("Розмір планшета"), null, range("size", .7, 1.4, .05, percent)),
    row(T("Прозорість тла"), T("Крізь шпалери видно гру, а текст і кнопки лишаються чіткими."), clear("seeWall", .95, (seeWall) => dress({ ...s, seeWall }))), row(T("Прозорість карток"), T("Картки біндів, плитки на головній та інші віконця."), clear("seeCards", 1, (seeCards) => dress({ ...s, seeCards }))),
    row(T("Прозорість усієї програми"), T("Разом із текстом і кнопками."), clear("opacity", .6)),
    row(T("Повернути початковий вигляд"), T("Скине все, що ви змінили в цьому розділі, крім обраного вигляду."), h("button.btn.second", { type: "button", onclick: () => call("plainInterface") }, T("Скинути"))),
  ];
}
/** A picture of the person's own on the wallpaper: from a file, dragged in or pasted. */
function paperField(s) {
  const put = async (f) => { const id = f && await bringIn(f); if (id) { await call("set", "paper", id); say(T("Шпалери змінено.")); } };
  const file = h("input", { type: "file", accept: PICTURES, hidden: true, onchange: () => put(file.files[0]) });
  const box = h("div.paper", { "data-takes": "" }, file, s.paper && h("img", { src: pictureUrl(s.paper), alt: T("Ваші шпалери") }),
    h("div", h("div.rowed", h("button.btn", { type: "button", onclick: () => file.click() }, s.paper ? T("Інша картинка") : T("Обрати файл")), s.paper && h("button.btn.second", { type: "button", onclick: () => call("set", "paper", "") }, T("Прибрати"))),
      h("p.hint", T("Або вставте скопійовану картинку через Ctrl+V чи перетягніть її сюди. Вона займе весь планшет, зайве по краях обріжеться."))));
  box.take = put;
  return box;
}
/** Only for the administrator: reads the forum anew on everybody's computer. */
function forumTab() {
  const line = (name, title, often) => {
    const L = state[name], now = L.busy ? (L.total ? T`Перевіряю: ${L.done} з ${L.total}` : T("Перевіряю форум")) : L.problem ? T("Форум не прочитано, планшет спробує ще раз.") : L.checkedAt ? T`У вас звірено ${when.format(L.checkedAt)}` : T("Ще не звірено");
    const go = h("button.btn", { type: "button", disabled: L.busy, onclick: async () => { go.disabled = true; if (await ask("refreshAll", name)) say(T("Готово. Ваш Dodatok перечитає форум, а всі інші отримають тексти із сайту.")); go.disabled = false; } }, T("Оновити для всіх"));
    return row(title, `${often} ${now}`, go);
  };
  return [h("p.hint", T("Кнопка оновлює тексти в усіх користувачів: у тих, хто онлайн, приблизно за хвилину, в інших під час запуску.")),
    line("laws", T("Законодавча база"), T("Сама оновлюється щодня о 00:01.")), line("rules", T("Правила сервера"), T("Самі оновлюються раз на тиждень, у понеділок о 00:01."))];
}
function framelessSwitch() { const box = h("input", { type: "checkbox", "aria-label": T("Гра у вікні без рамок"), onchange: () => call("set", "borderless", box.checked) }); box.checked = state.settings.borderless; return box; }
function settingsPage() {
  const s = state.settings, u = state.update;
  const seconds = (v) => T`${(v / 1000).toLocaleString(locale(), { maximumFractionDigits: 2 })} с`;
  const notify = h("input", { type: "checkbox", onchange: () => call("set", "notifyLaws", notify.checked) }); notify.checked = s.notifyLaws;
  const UPDATE = { none: T("Нові версії завантажуються самі."), latest: T("У вас найновіша версія."), loading: T`Завантажую версію ${u.version}.`, ready: T`Версія ${u.version} готова. Вона встановиться сама, коли ви не граєте.`, failed: T("Не вдалося перевірити оновлення. Планшет спробує ще раз."), elevated: T("Dodatok запущено від імені адміністратора, тож оновлення вимкнено. Закрийте його й відкрийте звичайним запуском.") };
  const framed = h("input", { type: "checkbox", "aria-label": T("Рамка підказки"), onchange: () => call("set", "hintsFrame", framed.checked) }); framed.checked = s.hintsFrame;
  const beep = h("input", { type: "checkbox", "aria-label": T("Звук після бінда"), onchange: () => { call("set", "bindSound", beep.checked); if (beep.checked) blip("sent"); } }); beep.checked = s.bindSound;
  const add = h("button.link", { type: "button", onclick: async () => { add.textContent = T("Перейдіть у вікно гри"); const r = await ask("addGame"); if (r.name) say(T`Додано ${r.name}.`); render(true); } }, T("Додати іншу програму"));
  const tab = (id, name) => h("button", { type: "button", "aria-pressed": String(at.tab === id), onclick: () => { at.tab = id; render(true); } }, name);
  return h("section.page", h("div.head", h("h1", T("Налаштування"))), h("div.tabs", tab("interface", T("Інтерфейс")), tab("game", T("Клавіші та гра")), tab("cloud", T("Копія в хмарі")), tab("move", T("Перенесення за ключем")), state.user.admin && tab("forum", T("Оновлення з форуму"))), h("div.form.scroll", at.tab === "interface" ? interfaceTab() : at.tab === "cloud" ? cloudTab() : at.tab === "move" ? moveTab() : at.tab === "forum" && state.user.admin ? forumTab() : [
    row(T("Показати або приховати планшет"), null, capture(s.showKey, s.showKey, (k) => ask("set", "showKey", k), { clear: false, everywhere: true })), row(T("Увімкнути або вимкнути біндер"), T("Діє в грі та коли планшет відкрито."), capture(s.powerKey, s.powerKey, (k) => ask("set", "powerKey", k), { everywhere: true })),
    row(T("Відкрити закони в грі"), T("Окреме вікно поверх гри, лише для читання законів і правил."), capture(s.lawsKey, s.lawsKey, (k) => ask("set", "lawsKey", k), { everywhere: true })),
    !closed("explain") && row(T("Відкрити «Адвоката Бігля» в грі"), T("Те саме вікно поверх гри: запитайте адвоката й одразу відкрийте статтю під відповіддю."), capture(s.explainKey, s.explainKey, (k) => ask("set", "explainKey", k), { everywhere: true })),
    !closed("fines") && row(T("Відкрити калькулятор покарань у грі"), T("Те саме вікно поверх гри. Друге натискання або Esc закриває його."), capture(s.finesKey, s.finesKey, (k) => ask("set", "finesKey", k), { everywhere: true })),
    !closed("shift") && row(T("Почати або закінчити зміну"), T("Діє в грі. Під час зміни Dodatok рахує бінди, які ви прив'язали до лічильників."), capture(s.shiftKey, s.shiftKey, (k) => ask("set", "shiftKey", k))),
    !closed("binder") && row(T("Колесо біндів"), T`Затисніть клавішу в грі, наведіть мишку на бінд і відпустіть. У колесі до ${WHEEL_MOST} біндів, які ви позначили.`, capture(s.wheelKey, s.wheelKey, (k) => ask("set", "wheelKey", k))),
    !closed("binder") && row(T("Наступний профіль біндів"), T("У грі вмикає наступний профіль, а решту вимикає. Назва з'явиться поверх гри."), capture(s.setKey, s.setKey, (k) => ask("set", "setKey", k))),
    !closed("binder") && row(T("Звук після бінда"), T("Короткий високий звук: бінд надіслано. Низький: надіслати не вдалося."), beep),
    !closed("binder") && row(T("Підказка з клавішами поверх гри"), T("Назви біндів і їхні клавіші. Поки Dodatok відкрито, її можна перетягнути мишкою в будь-яке місце екрана, а в грі мишка проходить крізь неї."), hintsSwitch()),
    !closed("binder") && row(T("Прозорість підказки"), T("Уся підказка разом із текстом: 0% видно повністю, 100% у грі не видно зовсім. Поки Dodatok відкрито, вона лишається ледь помітною, щоб її можна було знайти."), clear("hintsSeen", 1)),
    !closed("binder") && row(T("Тло підказки"), T("0% залишає тільки текст."), range("hintsFill", 0, 1, 0.05, percent)),
    !closed("binder") && row(T("Розмір підказки"), T("Або потягніть підказку за кут, поки Dodatok відкрито. За лівий чи правий край змінюється ширина, за верхній чи нижній висота."), range("hintsScale", 0.6, 2, 0.05, percent)),
    !closed("binder") && (s.hintsWide > 0 || s.hintsTall > 0) && row(T("Ширина й висота підказки"), T("Зараз такі, як ви потягнули."), h("button.btn.second", { type: "button", onclick: async () => { await call("set", "hintsWide", 0); await call("set", "hintsTall", 0); } }, T("Зробити за вмістом"))),
    !closed("binder") && row(T("Рамка підказки"), T("Тонка лінія навколо підказки, у грі теж."), framed),
    !closed("binder") && row(T("Клавіша знімка екрана"), T("Та, якою робить знімок ваша програма, наприклад Steam чи NVIDIA. Dodatok натисне її після позначених біндів."), capture(s.shotKey, s.shotKey, (k) => ask("set", "shotKey", k))),
    !closed("binder") && row(T("Клавіша запису відео"), T("Так само для запису: її натискає Dodatok, а знімає ваша програма."), capture(s.recordKey, s.recordKey, (k) => ask("set", "recordKey", k))),
    row(T("Клавіша чату в грі"), T("Та, якою ви самі відкриваєте чат: літера, цифра чи символ."), capture(s.chatKey, s.chatKey, (k) => ask("set", "chatKey", k), { clear: false, everywhere: "chat" })), 
    row(T("Пауза після відкриття чату"), T("Збільште, якщо зникає початок фрази."), range("openDelay", 0, 10_000, 100, seconds)), row(T("Пауза між повідомленнями"), T("Без паузи всі рядки бінда йдуть одразу. Збільште, якщо сервер вважає це флудом."), range("lineDelay", 0, 10_000, 100, seconds)),
    row(T("Сповіщати Windows про зміни в законах і правилах"), null, notify),
    row(T("Гра у вікні без рамок"), T("Поки гру закрито, Dodatok сам перемикає її з повного екрана на «Вікно без рамок», щоб його було видно поверх гри. Вимкніть, якщо хочете обирати режим у грі самі."), framelessSwitch()),
    row(T("Програми гри"), T("Бінди діють лише в цих програмах. Ті, що додали ви самі, перемкніть у вікно без рамок у їхніх налаштуваннях."), h("div.field", s.games.map((g) => h("div.rowed", g, h("button.link", { type: "button", onclick: () => call("removeGame", g) }, T("Прибрати")))), add)),
    row(T`Версія ${state.version}`, UPDATE[u.status], u.status === "ready" ? h("button.btn", { onclick: () => call("update") }, T("Оновити зараз")) : h("button.btn.second", { onclick: () => call("checkUpdate"), disabled: u.status === "loading" || u.status === "elevated" }, T("Перевірити"))),
    row(T("Вийти з програми"), T("Якщо лише приховати планшет, він і далі працює біля годинника Windows."), h("button.btn.danger", { onclick: () => call("quit") }, T("Вийти")))]));
}
let unread = "";
function newsPage() {
  // The administrator takes an entry away for everyone: the first press asks, the second does it.
  const cross = (n) => {
    const b = h("button.cross", { type: "button", title: T("Прибрати запис для всіх"), "aria-label": T`Прибрати запис: ${T(n.title)}`, onclick: async () => {
      if (!b.dataset.sure) { b.dataset.sure = "1"; b.append(T("Прибрати для всіх?")); setTimeout(() => { delete b.dataset.sure; b.replaceChildren(icon("cross")); }, 4000); return; }
      b.disabled = true; if (await ask("hideNews", n.version)) say(T("Запис прибрано для всіх.")); else b.disabled = false;
    } }, icon("cross"));
    return b;
  };
  return h("section.page", h("div.head", h("h1", T("Що нового?"))), state.news.length ? h("ul.news.form.scroll", state.news.map((n) => h("li", h("div.rowed", h("h2", h(`span.act.of-${n.fix ? "drop" : "add"}`, n.fix ? T("Виправлення") : T("Оновлення")), T(n.title), n.version === unread && h("span.count", T("нове"))), state.user.admin && cross(n)), h("p", T(n.text)), h("small", T`Версія ${n.name}, ${day.format(new Date(n.at))}`)))) : h("div.empty", h("p", T("Поки що нічого нового."))));
}

// ---- Timers
const left = (end) => { const s = Math.max(0, Math.ceil((end - Date.now()) / 1000)), two = (n) => String(n).padStart(2, "0"); return `${s >= 3600 ? `${Math.floor(s / 3600)}:` : ""}${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`; };
const lasts = (s) => left(Date.now() + s * 1000);
const countdown = (end) => h("strong.count-down", { "data-end": String(end) }, left(end));
/** How long something has gone on. */
const goneBy = (from) => { const m = Math.max(0, Math.floor((Date.now() - from) / 60_000)); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`; };
const countUp = (from) => h("strong.count-down", { "data-from": String(from) }, goneBy(from));
setInterval(() => { for (const e of document.querySelectorAll("[data-from]")) e.textContent = goneBy(Number(e.dataset.from)); }, 1000);
setInterval(() => { for (const e of document.querySelectorAll("[data-end]")) e.textContent = left(Number(e.dataset.end)); }, 250);
/** Three soft notes, louder than the game's birds and quieter than its shots. */
/** A tone and a loudness for one short sound: the bind has gone, or it could not. */
const BLIPS = { sent: [[1320, 0, .06], [1760, .05, .08]], failed: [[330, 0, .16]] };
function blip(which) {
  const audio = new AudioContext();
  for (const [pitch, at, long] of BLIPS[which] ?? []) {
    const tone = audio.createOscillator(), volume = audio.createGain(), t = audio.currentTime + at;
    tone.frequency.value = pitch; volume.gain.setValueAtTime(0, t); volume.gain.linearRampToValueAtTime(.16, t + .008); volume.gain.exponentialRampToValueAtTime(.001, t + long);
    tone.connect(volume).connect(audio.destination); tone.start(t); tone.stop(t + long + .01);
  }
  setTimeout(() => audio.close(), 600);
}
function chime() {
  const audio = new AudioContext();
  [0, .28, .56].forEach((at, i) => {
    const tone = audio.createOscillator(), volume = audio.createGain(), t = audio.currentTime + at;
    tone.frequency.value = [660, 880, 1100][i]; volume.gain.setValueAtTime(0, t); volume.gain.linearRampToValueAtTime(.3, t + .02); volume.gain.exponentialRampToValueAtTime(.001, t + .5);
    tone.connect(volume).connect(audio.destination); tone.start(t); tone.stop(t + .52);
  });
  setTimeout(() => audio.close(), 1500);
}
const timersOver = () => h(`ul.over${state.settings.timerPlace.startsWith("bottom") ? ".low" : ""}`, state.said && h("li.said", state.said), state.settings.shiftShow && !closed("shift") && state.shift.from > 0 && h("li.on-shift", h("span", T("Зміна триває")), countUp(state.shift.from), h("small", state.shift.counters.filter((c) => !c.gone).map((c) => `${c.title}: ${state.shift.now.filter((x) => x.id === c.id).length}`).join("  "))), state.timersOn.map((t) => h(`li${t.end ? "" : ".done"}`, h("span", t.title), t.end ? countdown(t.end) : h("strong", T("Час вийшов")))));
function timersPage() {
  if (at.timer) return timerForm(at.timer);
  const s = state.settings, make = (t) => { at.timer = { ...t }; render(true); };
  const sound = h("input", { type: "checkbox", onchange: () => call("set", "timerSound", sound.checked) }); sound.checked = s.timerSound;
  const PLACES = { "top-left": T("Угорі ліворуч"), top: T("Угорі"), "top-right": T("Угорі праворуч"), "bottom-left": T("Унизу ліворуч"), "bottom-right": T("Унизу праворуч") };
  const place = h("select", { "aria-label": T("Де показувати в грі"), onchange: () => call("set", "timerPlace", place.value) }, Object.entries(PLACES).map(([id, name]) => h("option", { value: id, selected: id === s.timerPlace }, name)));
  return h("section.page", h("div.head", h("h1", T("Таймери")), h("button.btn", { onclick: () => make({ title: "", seconds: 600, hotkey: "" }) }, icon("plus"), T("Новий таймер"))),
    state.timers.length ? h("ul.binds.scroll", state.timers.map((t) => h(`li.bind.timer${t.end ? ".live" : ""}`, h("h2", t.title), t.end ? countdown(t.end) : h("strong.count-down", lasts(t.seconds)),
      h("div.foot", h("span.keys", t.hotkey ? keysOf(t.hotkey).map((k) => h("kbd.key", k)) : h("span.key.none", T("Без клавіші"))), h("div.acts", h("button.tool", { onclick: () => call("timer", t.id), title: t.end ? T("Зупинити") : T("Запустити"), "aria-label": `${t.end ? T("Зупинити") : T("Запустити")}: ${t.title}` }, icon(t.end ? "stop" : "play")), h("button.tool", { onclick: () => make(t), title: T("Змінити"), "aria-label": `${T("Змінити")}: ${t.title}` }, icon("edit")))))))
      : h("div.empty", h("p", T("Створіть таймер для затримання, хвилі чи перерви. Відлік буде видно поверх гри, а коли час вийде, пролунає звук."))),
    state.timers.length > 0 && h("div.rowed.under", h("label.check", sound, T("Звук")), h("label.check", T("Де показувати в грі"), place)));
}
function timerForm(t) {
  const back = () => { capturing?.(); at.timer = null; render(true); };
  const title = h("input", { value: t.title, maxlength: "40", placeholder: T("Затримання") }), min = h("input.short", { type: "number", min: "0", max: "1440", value: String(Math.floor(t.seconds / 60)), "aria-label": T("Хвилини") }), sec = h("input.short", { type: "number", min: "0", max: "59", value: String(t.seconds % 60), "aria-label": T("Секунди") });
  let hotkey = t.hotkey;
  return h("section.page", h("div.head", h("h1", t.id ? T("Змінити таймер") : T("Новий таймер"))),
    h("form.form.scroll", { onsubmit: async (e) => { e.preventDefault(); if (await ask("timerSave", { id: t.id, title: title.value, seconds: Number(min.value) * 60 + Number(sec.value), hotkey })) { state = await call("state"); back(); } } },
      h("label", T("Назва"), title), h("div.field", T("Час"), h("div.rowed", min, T("хв"), sec, T("с"))),
      h("div.field", T("Клавіша"), capture(hotkey, t.id ?? "", (k) => { hotkey = k; }), h("p.hint", T("Натискання в грі запускає таймер, друге зупиняє."))),
      h("div.rowed", h("button.btn", T("Зберегти")), h("button.btn.second", { type: "button", onclick: back }, T("Скасувати")), t.id && sure(T("Видалити"), T("Точно видалити?"), async () => { await call("timerDrop", t.id); state = await call("state"); back(); }, "btn.danger.push"))));
}

// ---- Triggers: a word that turns into a text while a person writes in the game
const NEW_TRIGGER = { id: "", word: "", text: "", enter: true };
function triggersPage() {
  const all = state.triggers, groups = [...new Set(all.map((t) => t.group))].filter(Boolean);
  if (at.group && !groups.includes(at.group)) at.group = "";
  // The card being written, kept through a redraw; without one every card is only read.
  if (at.trigger?.id && !all.some((t) => t.id === at.trigger.id)) at.trigger = null;
  const d = at.trigger, close = () => { at.trigger = null; render(true); };
  const focus = (what) => { const field = document.querySelector(`.triggers form ${what}`); field?.focus(); field?.setSelectionRange?.(field.value.length, field.value.length); field?.closest("li").scrollIntoView({ block: "nearest" }); };
  const save = async () => {
    const { was, ...trigger } = at.trigger, to = String(trigger.group ?? "").trim();
    if (!await ask("triggerSave", trigger)) return false;
    state = await call("state"); at.trigger = null; if (at.group && at.group !== to) at.group = to; return true;
  };
  // Another card opens only when what was written in this one is kept.
  const open = async (t, what) => {
    const now = at.trigger; if (now && now.id === t.id) return focus(what);
    if (now && (now.word || now.text) && JSON.stringify([now.word, now.text, now.group, now.enter]) !== now.was && !await save()) return;
    at.trigger = { ...t, was: JSON.stringify([t.word, t.text, t.group, t.enter]) }; render(true); focus(what);
  };
  const add = () => open({ ...NEW_TRIGGER, group: at.group }, ".word");
  function editor() {
    const word = h("input.word", { value: d.word, maxlength: "30", placeholder: T(".тригер"), "aria-label": T("Тригер"), spellcheck: "false" });
    const text = h("textarea", { maxlength: "2000", rows: "1", placeholder: T("Текст заміни..."), "aria-label": T("Текст заміни") }); text.value = d.text;
    const group = h("input.team", { value: d.group, maxlength: "30", placeholder: T("Без групи"), list: "trigger-groups", "aria-label": T("Група") });
    const caret = h("button.tool", { type: "button", "aria-label": T("Залишити курсор тут"), onclick: () => {
      const from = text.selectionStart ?? text.value.length, had = text.value.includes("{|}"), before = text.value.slice(0, from).replaceAll("{|}", ""), after = text.value.slice(from).replaceAll("{|}", "");
      text.value = had && !after && text.value.endsWith("{|}") ? before : `${before}{|}${after}`; d.text = text.value; draw(); text.focus(); text.setSelectionRange(before.length, before.length);
    } }, icon("caret"));
    const enter = h("button.tool", { type: "button", "aria-label": T("Автонадсилання"), onclick: () => { d.enter = !d.enter; draw(); } }, icon("enter"));
    const marks = (lang === "en" ? ["{name}", "{badge}", "{time}", "{date}"] : ["{ім'я}", "{жетон}", "{час}", "{дата}"]).map((v) => h("button", { type: "button", title: T("Вставити:"), onclick: () => { text.setRangeText(v, text.selectionStart, text.selectionEnd, "end"); d.text = text.value; draw(); text.focus(); } }, v));
    function draw() {
      const marked = text.value.includes("{|}"); if (marked) d.enter = false; else if (d.marked) d.enter = true; d.marked = marked;
      caret.setAttribute("aria-pressed", String(marked)); caret.title = T("Залишити курсор тут: поставте його в тексті й натисніть");
      enter.disabled = marked; enter.setAttribute("aria-pressed", String(d.enter)); enter.title = marked ? T("Недоступно разом із місцем курсора") : T("Автонадсилання: Enter одразу після заміни");
    }
    draw();
    const submit = async () => { if (await save()) render(true); };
    return h("form", { oninput: () => { Object.assign(d, { word: word.value, text: text.value, group: group.value }); draw(); }, onsubmit: (e) => { e.preventDefault(); submit(); },
      onkeydown: (e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); } else if (e.key === "Enter" && !e.shiftKey && e.target === text && !e.isComposing) { e.preventDefault(); submit(); } } },
      h("div.write", word, text), h("p.hint.lines", T("Shift + Enter: новий рядок. Кожен рядок піде в чат окремим повідомленням, одне за одним.")), h("div.write", group, h("datalist", { id: "trigger-groups" }, groups.map((g) => h("option", { value: g }))), h("div.chips", marks), h("span.acts", caret, enter, h("button.btn.second", { type: "button", onclick: close }, T("Скасувати")), h("button.btn", d.id ? T("Зберегти") : T("Додати")))));
  }
  const shown = all.filter((t) => !at.group || t.group === at.group), sorted = ["", ...groups].flatMap((g) => shown.filter((t) => t.group === g));
  const texted = (t) => h("p", { title: T("Натисніть, щоб змінити"), onclick: () => open(t, "textarea") }, t.text.split("{|}").flatMap((part, i) => [i > 0 && h("span.caret", { title: T("Тут стане курсор") }), part]));
  const tab = (g, name) => h("button", { "aria-pressed": String(at.group === g), onclick: () => { at.group = g; if (d && !d.id && !d.word) d.group = g; render(true); } }, name);
  const gone = async () => { state = await call("state"); render(true); };
  const crossOff = (t) => {
    const name = `${T("Видалити")}: ${t.word}`;
    const b = h("button.tool.drop", { type: "button", title: T("Видалити"), "aria-label": name, onclick: async () => {
      if (b.dataset.sure) { await call("triggerDrop", t.id); return gone(); }
      b.dataset.sure = "1"; b.replaceChildren(T("Точно видалити?")); b.removeAttribute("aria-label");
      setTimeout(() => { delete b.dataset.sure; b.replaceChildren(icon("close")); b.setAttribute("aria-label", name); }, 4000);
    } }, icon("close"));
    return b;
  };
  // The lamp in a tab turns its group on and off; pressing the name only shows it.
  const works = (g) => !g || !state.mute.includes(g);
  const lamp = (g) => lampDot(g, works(g), async () => { await call("triggersTurn", g, !works(g)); await gone(); });
  const groupTab = (g) => h(`span.closable${works(g) ? "" : ".resting"}`, lamp(g), tab(g, g), h("button.shut", { type: "button", title: T`Видалити групу «${g}»`, "aria-label": T`Видалити групу «${g}»`, "aria-expanded": String(at.dropGroup === g), onclick: () => { at.dropGroup = at.dropGroup === g ? "" : g; render(true); document.querySelector(".dropping .danger")?.focus(); } }, icon("close")));
  const dropping = (g) => {
    const n = all.filter((t) => t.group === g).length, leave = () => { at.dropGroup = ""; render(true); };
    return h("div.alert.dropping", { onkeydown: (e) => { if (e.key === "Escape") { e.stopPropagation(); leave(); } } }, h("p", T`Видалити групу «${g}» повністю? ${plural(n, T("тригер"), T("тригери"), T("тригерів"))} зникне назавжди.`),
      h("button.btn.danger", { onclick: async () => { at.dropGroup = ""; if (await ask("triggersDrop", g)) say(T`Групу «${g}» видалено.`); await gone(); } }, T("Видалити")), h("button.btn.second", { onclick: leave }, T("Скасувати")));
  };
  return h("section.page.trigger-page", h("div.head", h("h1", T("Тригери")), h("button.btn", { type: "button", onclick: add }, icon("plus"), T("Новий тригер"))),
    h("p.hint.about", T("Напишіть у грі слово-тригер, наприклад .бейдж, і натисніть Пробіл, або просто натисніть клавішу тригера. Текст одразу піде в чат цілим.")),
    !state.settings.on && h("p.hint.warn", T("Біндер вимкнено, тож тригери зараз не працюють.")),
    groups.length > 0 && h("div.tabs", tab("", T("Усі")), groups.map(groupTab)), groups.includes(at.dropGroup) && dropping(at.dropGroup),
    !works(at.group) && h("p.hint.warn", T("Цю групу вимкнено, тож її тригери не спрацьовують.")),
    shown.length || d ? h("ul.triggers.scroll", d && !sorted.some((t) => t.id === d.id) && h("li.now", editor()), sorted.map((t) => t.id === d?.id ? h("li.now", editor()) : h(`li${works(t.group) ? "" : ".resting"}`, h("kbd.key", t.word), texted(t), capture(t.hotkey, t.id, (k) => ask("triggerKey", t.id, k), { face: { name: T`Клавіша тригера ${t.word}`, draw: (hotkey) => hotkey ? keysOf(hotkey).map((k) => h("kbd.key", k)) : [h("span.key.none", T("Обрати клавішу"))] } }), t.group && !at.group && h("span.hint", t.group), t.enter && h("span.sent", { title: T("Автонадсилання") }, icon("enter")),
      h("div.acts", h("button.change", { type: "button", onclick: () => open(t, "textarea"), "aria-label": `${T("Змінити")}: ${t.word}` }, icon("edit"), T("Змінити")), crossOff(t))))) : h("div.empty", h("p", T("Немає тригерів"))));
}

// ---- Notes. The first line is the title; everything is saved as it is written.
let refreshNotes = () => {};
function notesPage() {
  const search = h("input", { type: "search", value: at.find, placeholder: T("Пошук у нотатках"), "aria-label": T("Пошук у нотатках") }), items = h("ul.scroll");
  const area = h("textarea.pad", { maxlength: "20000", spellcheck: "false", "aria-label": T("Нотатка"), placeholder: T("Імена, номери авто, справи… Перший рядок стане назвою.") });
  const current = () => state.notes.find((n) => n.id === at.note), titleOf = (n) => n.text.trim().split("\n")[0].slice(0, 80) || T("Порожня нотатка");
  const status = h("span"), drop = sure(T("Видалити"), T("Точно видалити?"), async () => { const id = at.note; clearTimeout(timer); await call("noteDrop", id); state = await call("state"); at.note = ""; render(true); }, "link");
  const fill = () => {
    const words = wordsOf(at.find), all = state.notes.filter((n) => !words.length || hits(n.text, words).length).sort((a, b) => b.at - a.at);
    items.replaceChildren(...all.length ? all.map((n) => h("li", h("button.name", { onclick: () => pick(n.id), "aria-current": n.id === at.note && "true" }, titleOf(n), h("span.found", when.format(n.at))))) : [h("li.hint", words.length ? T("Нічого не знайдено") : T("Нотаток ще немає"))]);
    drop.hidden = !current(); status.textContent = current() ? T`Збережено ${when.format(current().at)}` : "";
  };
  let timer, flying = 0, shown = "", saving = Promise.resolve();
  /** The open note was changed on the phone: it changes here too, unless somebody is writing in it. */
  refreshNotes = () => { if (!area.isConnected || timer || flying || area.value !== shown) return; const text = current()?.text ?? ""; if (at.note && text !== shown) { if (!current()) at.note = ""; area.value = shown = text; } fill(); };
  const save = () => { clearTimeout(timer); timer = 0; const id = at.note, text = shown = area.value; if (!id && !text.trim()) return saving; flying++; return saving = saving.then(async () => { const r = await ask("noteSave", id || made, text).finally(() => { flying--; }); if (r) { if (!id) { made = r.id; if (!at.note) at.note = r.id; } state = await call("state"); if (area.isConnected) fill(); } }); };
  let made = "";
  const pick = async (id) => { if (timer) await save(); at.note = id; made = ""; area.value = shown = current()?.text ?? ""; fill(); area.focus(); keep(); };
  area.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(save, 300); });
  area.addEventListener("blur", () => { if (timer) save(); });
  search.addEventListener("input", () => { at.find = search.value; fill(); });
  if (!current()) at.note = ""; area.value = shown = current()?.text ?? ""; fill();
  return h("section.laws.notes-page", h("div.index", search, h("button.btn.second", { onclick: () => pick("") }, icon("plus"), T("Нова нотатка")), binButton(), items), h("div.reader", area, h("div.sync", status, drop)));
}

// ---- The calculator of penalties
let fines = null;
const tally = { pick: [], half: false, service: false, query: "" };
/** Changes when the texts of the laws do: the numbers are then read from them again. */
const finesKey = () => JSON.stringify([state.laws.checkedAt, state.laws.list.map((l) => [l.id, l.kind, l.changedAt]), state.laws.busy]);
async function loadFines() { const key = finesKey(); if (fines?.key === key || fines?.coming === key) return; fines = { ...fines, coming: key }; const got = await call("fines"); fines = { ...got, key, coming: key }; tally.pick = tally.pick.filter((id) => fines.articles.some((a) => a.id === id)); if (at.page === "fines") render(true); }
const aboutArticle = (a) => a.says ?? [a.stars && T`розшук ${a.stars}`, a.months && T`до ${a.months} міс.`, a.fine && (a.upTo ? T`до ${money(a.fine)}` : money(a.fine)), a.criminal && T`або кримінальний штраф ${money(a.criminal)} (лише прокурор чи суддя)`].filter(Boolean).join(", ");
function finesPage() {
  loadFines();
  const key = !ALONE && h("div.ingame.in-head", h("span", T("Відкривати в грі")), capture(state.settings.finesKey, state.settings.finesKey, (k) => ask("set", "finesKey", k), { everywhere: true }));
  const head = h("div.head", h("h1", T("Калькулятор покарань")), key);
  if (!fines?.articles) return h("section.page", head, h("p.hint", T("Читаю кодекси…")));
  if (!fines.articles.length) return h("section.page", head, h("div.empty", h("p", T("Текстів кодексів ще немає. Вони надійдуть разом із законодавчою базою."))));
  const search = h("input", { type: "search", value: tally.query, placeholder: T("Номер або слово: 10.10 КК, втеча, зброя"), "aria-label": T("Пошук статті") }), list = h("ul.scroll.articles"), picked = h("div.chips.picked"), sum = h("div.tally", { "aria-live": "polite" }), why = h("ul.why");
  const turn_ = (id, on) => { tally.pick = on ? [...tally.pick, id] : tally.pick.filter((x) => x !== id); count(); };
  const fill = () => {
    const found = findArticles(fines.articles, tally.query);
    list.replaceChildren(...found.length ? found.map((a) => { const box = h("input", { type: "checkbox", onchange: () => turn_(a.id, box.checked) }); box.checked = tally.pick.includes(a.id); box.dataset.article = a.id; return h("li", h("label.check", box, h("span", h("strong", a.id), " ", a.title, h("small", aboutArticle(a))))); }) : [h("li.hint", T("Нічого не знайдено"))]);
  };
  const figure = (name, value) => h("div", h("small", name), h("strong", value));
  const send = h("button.btn", { type: "button", onclick: async () => { await ask("finesSend", tally.pick, { half: tally.half, service: tally.service }); } }, T("Надіслати в чат"));
  const wipe = h("button.btn.second", { type: "button", onclick: () => { Object.assign(tally, { pick: [], half: false, service: false, query: "" }); render(true); document.querySelector(".fines input[type=search]")?.focus(); } }, T("Очистити"));
  const option = (k, text) => { const box = h("input", { type: "checkbox", onchange: () => { tally[k] = box.checked; count(); } }); box.checked = tally[k]; return h("label.check", box, text); };
  const half = option("half", T("Визнання провини: строк за КК до половини")), service = option("service", T("Службовий транспорт: штраф за ДК подвійний"));
  function count() {
    const t = totalOf(fines, tally.pick, tally), { bail } = t;
    for (const box of list.querySelectorAll("[data-article]")) box.checked = tally.pick.includes(box.dataset.article);
    picked.hidden = !t.chosen.length; picked.replaceChildren(...t.chosen.map((a) => h("button", { type: "button", title: a.title, "aria-label": T`Прибрати ${a.id}`, onclick: () => turn_(a.id, false) }, `${a.id} ×`)));
    sum.replaceChildren(...t.chosen.length ? [figure(T("Строк"), t.months ? T`до ${t.months} міс.` : T("немає")), figure(T("Штраф"), t.fine ? (t.upTo ? T`до ${money(t.fine)}` : money(t.fine)) : T("немає")), ...t.stars ? [figure(T("Розшук"), String(t.stars))] : [],
      ...bail ? [figure(T("Застава"), bail.held ? T("не дозволена") : `${money(bail.from)} – ${money(bail.to)}`)] : []] : [h("p", T("Позначте статті, і тут з'явиться підсумок."))]);
    const more = [...t.why, ...bail?.held ? [T`Без застави: ${bail.held.join(", ")} (КК ${bail.n})`] : [], ...t.unsaid.length ? [T`Суми в тексті немає: ${t.unsaid.join(", ")}. Прочитайте статтю.`] : []];
    why.hidden = !more.length; why.replaceChildren(...more.map((x) => h("li", x))); send.disabled = wipe.disabled = !t.chosen.length;
  }
  search.addEventListener("input", () => { tally.query = search.value; fill(); });
  fill(); count();
  return h("section.page.fines", head, search, picked, list, h("div.result", sum, why, h("div.rowed", fines.rules.half && half, fines.rules.service && service), h("div.rowed", send, wipe, h("p.hint", T`Із законодавчої бази, ${fines.checkedAt ? when.format(fines.checkedAt) : T("дата невідома")}. ${fines.absent.length ? T`Не знайдено кодексів: ${fines.absent.join(", ")}.` : T("Межі встановлює закон, остаточне рішення за вами.")}`))));
}

// ---- The journal of a shift
const nowCounts = () => state.shift.counters.filter((c) => !c.gone).map((c) => `${c.title}: ${state.shift.now.filter((x) => x.id === c.id).length}`).join(", ");
const PERIODS = { today: T("Сьогодні"), week: T("Цей тиждень"), before: T("Минулий тиждень"), month: T("Цей місяць"), all: T("Увесь час") };
function shiftPage() {
  const s = state.shift, counters = s.counters.filter((c) => !c.gone), list = (at.period ??= "week", shiftsIn(s.done, periodOf(at.period)));
  const live = s.now.length ? s.now.at(-1) : null, lastName = live && s.counters.find((c) => c.id === live.id)?.title;
  const linked = (id) => state.binds.filter((b) => s.links[b.id] === id).map((b) => b.title);
  const row_ = (c) => {
    const mine = s.now.filter((x) => x.id === c.id), sum = mine.reduce((n, x) => n + (x.sum ?? 0), 0), from = linked(c.id);
    const title = h("input", { value: c.title, maxlength: "40", "aria-label": T("Назва лічильника"), onchange: () => ask("counterSave", { ...c, title: title.value }) });
    return h("li", h("div.counted", title, h("small", from.length ? T`Рахує бінди: ${from.join(", ")}` : T("Бінд не прив'язано. Оберіть лічильник у редакторі бінда або дайте клавішу."))),
      s.from > 0 && h("div.stepper", h("button.tool", { onclick: () => call("shiftAdd", c.id, -1), disabled: !mine.length, title: T("Відняти один"), "aria-label": T`${c.title}: відняти один` }, "−"), h("strong", String(mine.length)), h("button.tool", { onclick: () => call("shiftAdd", c.id, 1), title: T("Додати один"), "aria-label": T`${c.title}: додати один` }, "+"), sum > 0 && h("small", money(sum))),
      capture(c.hotkey, c.id, (k) => ask("counterSave", { ...c, hotkey: k })), sure(T("Видалити"), T("Точно видалити?"), () => call("counterDrop", c.id), "link"));
  };
  const show = h("input", { type: "checkbox", onchange: () => call("set", "shiftShow", show.checked) }); show.checked = state.settings.shiftShow;
  const period = h("select", { "aria-label": T("За який час"), onchange: () => { at.period = period.value; render(true); } }, Object.entries(PERIODS).map(([id, name]) => h("option", { value: id, selected: id === at.period }, name)));
  const text = s.text || T("Звіт за {від} – {до}\nЗмін: {змін}, на службі: {час}\n{лічильники}"), made = report(text, s.counters, s.done, periodOf(at.period));
  const form = h("textarea", { rows: "4", maxlength: "4000", spellcheck: "false", "aria-label": T("Шаблон звіту"), onchange: () => call("shiftText", form.value) }); form.value = text;
  return h("section.page", h("div.head", h("h1", T("Журнал зміни")), h("div.ingame.in-head", h("span", T("Клавіша в грі")), capture(state.settings.shiftKey, state.settings.shiftKey, (k) => ask("set", "shiftKey", k)))),
    h("div.form.scroll.shift",
      h("div.rowed.on-duty", h("button.btn", { onclick: async () => { const was = s.from; await call("shiftTurn"); if (was) at.period = "today"; } }, s.from ? T("Закінчити зміну") : T("Почати зміну")), s.from > 0 && [h("span", T("Зміна триває")), countUp(s.from)], live && h("button.btn.second", { onclick: () => call("shiftUndo") }, T`Скасувати останнє: ${lastName}`), h("label.check.push", show, T("Показувати поверх гри"))),
      h("h2", T("Лічильники")), h("ul.counters", counters.map(row_)), h("div.rowed", h("button.btn.second", { onclick: () => ask("counterSave", { title: T("Новий лічильник") }) }, icon("plus"), T("Новий лічильник")), h("p.hint", T("Dodatok не бачить гри: він рахує надіслані бінди й натиснуті клавіші. Той самий бінд за 20 секунд удруге не рахується."))),
      h("h2", T("Звіт")), h("div.rowed", period, h("button.btn", { onclick: async () => { await call("copyText", made); say(T("Звіт скопійовано.")); } }, T("Скопіювати звіт")), s.from > 0 && h("p.hint", T("Поточна зміна потрапить у звіт, коли ви її закінчите."))), h("p.lines.made", made),
      h("details", { open: Boolean(at.template), ontoggle: (e) => { at.template = e.currentTarget.open; } }, h("summary", T("Змінити шаблон звіту")), form, h("p.hint", T("Підставляються {від}, {до}, {змін}, {час}, {лічильники}, а також назва будь-якого лічильника в дужках, наприклад {Затримання}."))),
      list.length > 0 && [h("h2", T("Зміни за цей час")), h("ul.lines-list.past", [...list].reverse().map((d) => h("li", h("div.times", h("strong", `${when.format(d.from)} – ${clockOf(d.to)}`), h("span", [spent(d.to - d.from), ...countsOf(s.counters, [d]).filter((c) => c.n).map((c) => `${c.title}: ${c.n}`)].join(", "))), sure(T("Видалити"), T("Точно видалити?"), () => call("shiftDrop", d.id), "link"))))]));
}

// ---- The bin
const binButton = () => h("button.shop", { onclick: () => open("bin"), title: T("Видалені бінди, профілі й нотатки чекають тут 30 днів") }, icon("trash"), T("Кошик"), state.bin.length > 0 && h("span.n", String(state.bin.length)));
function binPage() {
  const KINDS = { bind: T("Бінд"), set: T("Профіль біндів"), note: T("Нотатка") }, days = (x) => Math.max(1, Math.ceil((x.until - Date.now()) / 86_400_000));
  const back = async (x) => {
    const r = await ask("binBack", x.id); if (!r) return;
    say([T`Повернуто: ${x.title}.`, r.bare?.length > 0 && T`Без клавіші, бо її вже зайнято: ${r.bare.join(", ")}.`, r.waiting && T("Профіль поки вимкнено: його клавіші діють в інших біндах.")].filter(Boolean).join(" "), "info", x.kind === "note" ? "notes" : "binder");
  };
  return h("section.page", h("div.head", h("h1", T("Кошик")), state.bin.length > 0 && sure(T("Очистити кошик"), T("Видалити все назавжди?"), () => call("binEmpty"), "btn.second")),
    h("p.hint", T("Видалене чекає тут 30 днів, лише на цьому комп'ютері.")),
    state.bin.length ? h("ul.lines-list.scroll", state.bin.map((x) => h("li", h("div.times", h("strong", x.title || T("Без назви")), h("span.hint", [KINDS[x.kind], x.kind === "set" && plural(x.count, T("бінд"), T("бінди"), T("біндів")), x.folder && T`профіль «${x.folder}»`, T`ще ${plural(days(x), T("день"), T("дні"), T("днів"))}`].filter(Boolean).join(", "))),
      h("div.acts", h("button.btn", { onclick: () => back(x) }, T("Повернути")), sure(T("Видалити назавжди"), T("Точно видалити?"), () => call("binDrop", x.id), "btn.second"))))) : h("div.empty", h("p", T("Кошик порожній."))));
}

// ---- The copy in the cloud
function cloudTab() {
  const c = state.cloud, busy = (label, name, kind = "btn") => { const b = h(`button.${kind}`, { type: "button", onclick: async () => { b.disabled = true; if (await ask(name) && name === "cloudTake") { say(T("Ваші бінди, нотатки й налаштування відновлено.")); sideKey = null; } state = await call("state"); render(true); } }, label); return b; };
  return [
    h("p.hint", T("Копія зберігає бінди, профіль, нотатки, таймери, тригери, обране й налаштування. Те, що ви змінили на телефоні або на іншому комп'ютері, з'являється тут саме. Зображення з біндів у копію не входять.")),
    !c?.on ? row(T("Копія в хмарі"), T("Зараз усе зберігається лише на цьому комп'ютері."), busy(T("Увімкнути"), "cloudOn"))
      : c.newer ? h("div.alert", h("p", T`У хмарі є інша копія, від ${when.format(c.newer)}. Яку залишити? Інша зникне.`), busy(T("Узяти з хмари"), "cloudTake"), busy(T("Залишити з цього комп'ютера"), "cloudMine", "btn.second"))
        : row(T("Копія в хмарі"), c.problem || (c.at ? T`Збережено ${when.format(c.at)}. Зміни зберігаються самі.` : T("Зберігаю першу копію.")), c.at ? sure(T("Відновити з хмари"), T("Замінити те, що тут?"), async () => { if (await ask("cloudTake")) say(T("Ваші бінди, нотатки й налаштування відновлено.")); state = await call("state"); sideKey = null; render(true); }) : null),
    c?.on && row(T("Вимкнути копію"), T("Копія на сайті видалиться. На комп'ютері все лишиться."), sure(T("Вимкнути й видалити"), T("Точно видалити?"), async () => { if (await ask("cloudOff")) say(T("Копію в хмарі видалено.")); state = await call("state"); render(true); }, "btn.danger")),
    h("p.hint", T("Отримати копію можна лише з вашого облікового запису. У Dodatok її не бачить ніхто інший, навіть адміністратор. Вона лежить у базі сайту незашифрованою, тож паролів туди не пишіть.")),
  ].filter(Boolean);
}

// ---- The interpreter of laws and rules
const VERDICTS = { right: T("Правильно, це дозволено"), wrong: T("Неправильно, це порушення"), depends: T("Залежить від обставин"), info: T("Пояснення"), unknown: T("У текстах немає відповіді") };
/** How many answers are ready. It grows while the page is open, so the line is changed in its place and nobody loses the cursor. */
const loreLine = () => T`Готових відповідей у базі: ${state.lore.count}.` + (state.lore.total > 0 && state.lore.done < state.lore.total ? ` ${T`Опрацьовано частин законів і правил: ${state.lore.done} з ${state.lore.total}.`}` : "");
function explainPage() {
  const busy = Boolean(state.explaining), text = h("textarea", { rows: "4", maxlength: "1000", required: true, placeholder: T("Наприклад: поліцейський обшукав мене без пояснень. Або: що буде за ДМ у зеленій зоні?") }), go = h("button.btn", { disabled: busy }, busy ? T("Читаю статті...") : T("Запитати адвоката"));
  text.value = busy ? state.explaining : at.event; text.readOnly = busy;
  const ready = h("div.ready"); let waiting;
  /** Answers written in advance come up while the person is still typing. */
  const look = async () => {
    const typed = text.value, found = typed.trim().length < 5 ? [] : await call("ready", typed);
    if (typed !== text.value) return;
    ready.replaceChildren(...(found.length ? [h("h2", T("Готові відповіді")), ...found.map((a) => h("details.answer", { "data-verdict": a.verdict }, h("summary", h("strong.verdict", a.question), h("span", a.short)),
      h("p.lines", h("strong", VERDICTS[a.verdict]), a.why && `\n${a.why}`), h("ul.articles", a.articles.map(article))))] : []));
  };
  text.addEventListener("input", () => { at.event = text.value; clearTimeout(waiting); waiting = setTimeout(look, 200); });
  const article = (a) => h("li", h("button.go", { type: "button", title: a.book === "rules" ? T("Відкрити в правилах") : T("Відкрити в законах"), onclick: () => { at.goto = a.text; follow(`${a.book}:${a.id}`); } }, h("small", a.book === "rules" ? T`Правила сервера: ${a.title}` : a.title), h("span", a.text)));
  look();
  return h("section.page", h("div.head", h("h1", T("«Адвокат Бігль»")), !ALONE && h("div.ingame.in-head", h("span", T("Відкривати в грі")), capture(state.settings.explainKey, state.settings.explainKey, (k) => ask("set", "explainKey", k), { everywhere: true }))), h("div.scroll.explain",
    h("form.form", { onsubmit: async (e) => {
      e.preventDefault(); if (busy) return; const asked = text.value; at.refusal = ""; const r = await call("explain", asked);
      if (r?.error) at.refusal = r.error; else if (r) { if (at.event === asked) at.event = ""; say(T`Готово. На сьогодні лишилося питань: ${r.left}.`); }
      state = await call("state"); if (at.page === "explain") render(true);
    } }, h("label", T("Що сталося або що хочете знати?"), text), h("div.rowed", go, h("p.hint", T("Відповідає ШІ від Google, він може помилятися. Перевіряйте статті під відповіддю й не пишіть справжніх особистих даних.")))),
    at.refusal && h("div.alert", { role: "alert" }, h("p", at.refusal)),
    h("p.hint.lore", { hidden: !state.lore.count }, loreLine()),
    ready,
    state.asked.map((a) => h("article.answer", { "data-verdict": a.verdict }, h("header", h("strong.verdict", VERDICTS[a.verdict]), h("small", when.format(a.at)), sure(T("Видалити"), T("Точно видалити?"), () => call("explainDrop", a.key), "link")),
      h("p.asked", a.question), h("p.lines", h("strong", a.short), a.why && `\n${a.why}`), a.articles.length > 0 && h("ul.articles", a.articles.map(article))))));
}

// ---- Settings, binds and profile by a key
let madeKey = null;
function moveTab() {
  if (at.brought) return broughtPart(at.brought);
  const m = state.move, input = h("input", { autocomplete: "off", spellcheck: "false", maxlength: "60", placeholder: "XXXXX-XXXXX-XXXXX-XXXXX", "aria-label": T("Ключ") }), go = h("button.btn", T("Відкрити"));
  const again = async (what) => { state = await call("state"); if (what) say(what); sideKey = null; render(true); };
  const make = async () => { const r = await ask("keyMake"); if (r) { madeKey = { key: r.key, who: state.user.id }; await again(); } };
  const made = m.until && madeKey?.who === state.user.id && madeKey.key;
  return [
    h("p.hint", T("Ключ переносить налаштування, бінди та профіль на інший комп'ютер або до друга. Зображення з біндів, нотатки й таймери не переносяться.")),
    row(T("Експорт"), m.until ? T`Ключ діє до ${when.format(m.until)}. Новий ключ замінить його.` : T("Збереже теперішні дані й дасть ключ. Він діє 30 днів."), m.until ? sure(T("Створити новий ключ"), T("Старий перестане діяти. Створити?"), make) : h("button.btn", { type: "button", onclick: async (e) => { e.target.disabled = true; await make(); e.target.disabled = false; } }, T("Створити ключ"))),
    made && h("div.alert", h("strong.move-key", made), h("button.btn", { type: "button", onclick: async () => { if (await ask("keyCopy")) say(T("Ключ скопійовано.")); } }, T("Скопіювати"))),
    made && h("p.hint.warn", T("Збережіть ключ зараз: після закриття програми його вже не показати. Хто має ключ, той бачить ваші бінди та профіль.")),
    m.until > 0 && row(T("Видалити ключ"), T("Дані за ним зникнуть із сайту. На комп'ютерах усе лишиться."), sure(T("Видалити"), T("Точно видалити?"), async () => { if (await ask("keyDrop")) { madeKey = null; await again(T("Ключ видалено.")); } }, "btn.danger")),
    row(T("Імпорт"), T("Спершу ви побачите, що всередині. Без вашої згоди нічого не зміниться."), h("form.rowed", { onsubmit: async (e) => {
      e.preventDefault(); go.disabled = true; const r = await ask("keyOpen", input.value); go.disabled = false;
      if (r?.offer) { at.brought = { ...r.offer, binds: true, settings: true, profile: r.offer.own }; render(true); }
    } }, input, go)),
    m.back && row(T("Повернути, як було"), T("Поверне бінди, профіль і налаштування, які були до останнього імпорту."), sure(T("Повернути"), T("Замінити те, що тут?"), async () => { if (await ask("keyBack")) await again(T("Повернуто, як було.")); })),
    h("p.hint", T("Дані на сайті зашифровано вашим ключем. Сайт самого ключа не знає, тож відновити його не можна.")),
  ].filter(Boolean);
}
function broughtPart(o) {
  const back = () => { at.brought = null; render(true); };
  const go = h("button.btn", { type: "button", onclick: async () => {
    if (!o.binds && !o.profile && !o.settings) return say(T("Позначте, що перенести."), "error");
    go.disabled = true; const done = await ask("keyTake", { binds: o.binds, profile: o.profile, settings: o.settings });
    at.brought = null; state = await call("state"); sideKey = null; if (done) say(T("Готово. Якщо передумаєте, натисніть «Повернути» на цій сторінці.")); render(true);
  } }, T("Замінити мої дані"));
  return [
    h("div.rowed", h("button.tool", { type: "button", onclick: back, title: T("Назад"), "aria-label": T("Назад") }, icon("back")), h("strong", o.own ? T`Ваші дані від ${when.format(o.at)}` : T`Дані від ${o.name}, ${when.format(o.at)}`)),
    h("div.consents", consent(o, "binds", T`Бінди: ${o.items.length}. Замінять теперішні, крім біндів із зображеннями.`), consent(o, "profile", T("Профіль: ім'я та ідентифікаційний номер")), consent(o, "settings", T("Налаштування й вигляд"))),
    !o.own && h("p.hint.warn", T("Це дані іншої людини. Беріть їх лише в того, кому довіряєте.")), strangeHint(o.items), h("div.rowed", go),
    h("ul.binds.whole", o.items.map((b) => h("li.bind", h("h2", b.title || T("Без назви")), strangeLines(b), h("div.foot", strangeKeys(b), b.folder && h("span.hint", b.folder))))),
  ].filter(Boolean);
}

// ---- The home page. Every open section tells what is going on in it, in the order of the menu.
function homePage() {
  const hour = new Date().getHours(), hello = hour < 5 ? T("Доброї ночі") : hour < 12 ? T("Доброго ранку") : hour < 18 ? T("Доброго дня") : T("Доброго вечора");
  const open_ = (id) => !closed(id), nav = inOrder(NAV, state.settings.order).filter(([id]) => open_(id));
  const line = (text, go, ...rest) => h("li", h("button.go", { onclick: go }, h("span", text), ...rest));
  const none = (text) => h("p.hint", text);
  const shelfOf = (id) => {
    const L = state[id], news = L.list.filter((l) => l.kind);
    return news.length ? h("ul", news.slice(0, 4).map((l) => line(l.title, () => follow(`${id}:${l.id}`), h("span.mark", MARK[l.kind]))), news.length > 4 && line(T`Ще ${news.length - 4}`, () => open(id)))
      : none(L.busy ? T("Перевіряю форум") : L.checkedAt ? T`Змін немає. Звірено ${when.format(L.checkedAt)}` : T("Ще не звірено"));
  };
  const INSIDE = {
    explain: () => state.asked.length ? h("ul", state.asked.slice(0, 3).map((a) => line(a.question.slice(0, 80), () => open("explain"), h("small", a.short.slice(0, 120))))) : none(T("Опишіть подію своїми словами, і «Адвокат Бігль» пояснить її за законами й правилами.")),
    laws: () => shelfOf("laws"), rules: () => shelfOf("rules"),
    binder: () => none(state.binds.length ? T`У вас ${plural(state.binds.length, T("бінд"), T("бінди"), T("біндів"))}` : T("Біндів ще немає")),
    fines: () => none(T("Оберіть статті, і калькулятор складе строк, штраф і заставу за текстом кодексів.")),
    shift: () => state.shift.from ? h("ul", h("li.clocked", h("span", T("Зміна триває")), countUp(state.shift.from)), line(nowCounts(), () => open("shift"))) : none(T("Почніть зміну, і Dodatok рахуватиме затримання, штрафи й виклики для звіту.")),
    timers: () => state.timers.length ? h("ul", [...state.timers].sort((a, b) => Boolean(b.end) - Boolean(a.end)).slice(0, 4).map((t) => h("li.clocked", h("span", t.title), t.end ? countdown(t.end) : h("strong.count-down", lasts(t.seconds)),
      h("button.tool", { onclick: () => call("timer", t.id), title: t.end ? T("Зупинити") : T("Запустити"), "aria-label": `${t.end ? T("Зупинити") : T("Запустити")}: ${t.title}` }, icon(t.end ? "stop" : "play"))))) : none(T("Таймерів ще немає")),
    triggers: () => state.triggers.length ? h("ul", state.triggers.slice(0, 3).map((t) => line(t.word, () => open("triggers"), h("small", t.text.replaceAll("{|}", "").slice(0, 120))))) : none(T("Напишіть у грі .бейдж і пробіл, а з'явиться цілий текст.")),
    notes: () => state.notes.length ? h("ul", [...state.notes].sort((a, b) => b.at - a.at).slice(0, 3).map((n) => { const [title, ...rest] = n.text.trim().split("\n"); return line(title.slice(0, 80) || T("Порожня нотатка"), () => { at.note = n.id; open("notes"); }, rest.length > 0 && h("small", rest.join(" ").slice(0, 120))); })) : none(T("Нотаток ще немає")),
  };
  const tile = (id, title, i, go, inside) => [id, h("section.tile", { "data-tile": id }, h("h2", h("button", { onclick: go }, icon(i), h("span", title))), inside)];
  const stars = state.stars.filter((s) => open_(s.book)).slice(0, 4), told = state.told;
  const all = nav.map(([id, name, i]) => tile(id, name, i, () => open(id), INSIDE[id]()));
  if (stars.length) all.push(["stars", h("section.tile", { "data-tile": "stars" }, h("h2", icon("star"), h("span", T("Обране"))), h("ul", stars.map((s) => h("li.clocked", h("button.go", { onclick: () => { at.goto = s.text; follow(`${s.book}:${s.id}`); }, title: s.text.slice(0, 600) }, h("span", s.text.replace(/\s+/g, " ").slice(0, 160))), sendLaw(s.book, s.id, s.text)))))]);
  const asked = helpFound(guide(), "", closed), first = [...asked[0].list.slice(1, 2), ...(asked[1].need === "binder" ? asked[1].list.slice(0, 2) : asked[0].list.slice(2, 4))];
  all.push(tile("help", T("Питання й відповіді"), "help", () => open("help"), h("ul", first.map(([q]) => line(q, () => { at.ask = ""; at.asked = [q]; open("help"); })), line(T("Усі питання"), () => { at.ask = ""; open("help"); }))));
  // Until a person moves a tile or a section of the menu, they stand as the owner has them.
  const tiles = h("div.home.scroll",
    told && h("section.tile.wide.noticed", h("h2", T("Оголошення"), h("small", when.format(told.at))), h("p.lines", worded(told.text)),
      state.user.admin && sure(T("Видалити"), T("Прибрати для всіх?"), async () => { if (await ask("noticeDrop", told.id)) say(T("Оголошення прибрано.")); }, "btn.danger")),
    inOrder(all, tilesOf(state.settings)).map(([, x]) => x));
  sortableTiles(tiles, (order) => {
    const held = document.activeElement?.closest("[data-tile]")?.dataset.tile;
    if (order) { state.settings.tiles = order; call("set", "tiles", order); }
    render();
    if (order && held) document.querySelector(`[data-tile="${held}"] button`)?.focus({ focusVisible: false });
  });
  return h("section.page", h("div.head", h("h1", `${hello}, ${state.user.name}!`)), tiles);
}

// ---- Questions and answers
const guide = () => helpFor(state.settings, (k) => keysOf(k).join(" + "), WHEEL_MOST);
function helpPage() {
  const search = h("input", { type: "search", value: at.ask, placeholder: T("Пошук в інструкції"), "aria-label": T("Пошук в інструкції") }), body = h("div.scroll.help");
  const fill = () => {
    const found = helpFound(guide(), at.ask, closed), few = at.ask.trim() !== "" && found.flatMap((g) => g.list).length <= 3;
    body.replaceChildren(...found.length ? found.map((g) => h("section", h("h2", g.title), g.list.map(([q, a]) => {
      const one = h("details.answer", { open: few || at.asked.includes(q), ontoggle: () => { if (!at.ask) at.asked = [...at.asked.filter((x) => x !== q), ...one.open ? [q] : []]; } }, h("summary", h("span", q), icon("fold")), h("p.lines", a));
      return one;
    }))) : [h("p.hint", T("Такого питання тут немає. Напишіть нам через «Поділитись ідеєю»."))]);
  };
  search.addEventListener("input", () => { at.ask = search.value; fill(); });
  fill();
  return h("section.page", h("div.head", h("h1", T("Питання й відповіді")), h("button.btn", { type: "button", onclick: () => call("lesson") }, icon("play"), T("Дивитися відеоурок"))), search, body);
}

const soonPage = () => h("section.page", h("div.soon", icon(NAV.find(([id]) => id === at.page)[2]), h("h1", T("В розробці..."))));
const binder = () => at.offer ? offerPage() : at.shop ? shopPage() : at.edit ? editPage() : at.shelf ? shelfPage() : binderPage();
const PAGES = { home: homePage, binder, laws: lawsPage, rules: lawsPage, explain: explainPage, fines: finesPage, shift: shiftPage, bin: binPage, timers: timersPage, triggers: triggersPage, notes: notesPage, profile: profilePage, settings: settingsPage, news: newsPage, idea: ideaPage, talk: talkPage, help: helpPage };
/** The page itself, "В розробці..." where the administrator closed it, or for the administrator the page with a word about that. */
function pageNow() {
  if (closed(at.page)) return soonPage();
  const page = PAGES[at.page]();
  if (!hidden(at.page)) return page;
  const told = h("div.alert.closed", icon("hide"), h("p", T("Цей розділ прихований від користувачів. Вони бачать лише «В розробці...», а відкрито його тільки для вас.")), h("button.btn.second", { onclick: () => openSection(at.page, false) }, T("Відкрити для всіх"))), head = page.querySelector(":scope > .head");
  if (head) { head.after(told); return page; }
  return h("div.told", told, page);
}
async function openSection(id, close) {
  const name = NAV.find(([n]) => n === id)[1];
  if (await ask("closeSection", id, close)) say(close ? T`Розділ «${name}» приховано від користувачів.` : T`Розділ «${name}» відкрито для всіх.`);
}
// What each page shows: it is drawn again only when that changes, so nobody loses a half-written text.
const NEEDS = { help: () => [state.settings.showKey, state.user.closed, state.user.admin], home: () => [new Date().getHours(), state.user, state.told, state.laws, state.rules, state.timers, state.triggers, state.notes, state.stars, state.shift, state.binds.length, state.asked, state.settings.tiles, state.user.closed], binder: () => at.shop ? (at.shop.draft ? "draft" : [shop.version, state.binds]) : at.edit ? 0 : [state.binds, state.shelf, state.off, state.running, state.shown, state.failedKeys, state.settings.on, state.settings.hints, state.scheduled, state.game, state.walk, state.bin.length], laws: () => state.laws, rules: () => state.rules, explain: () => [state.asked, state.explaining, state.settings.explainKey], triggers: () => [state.triggers, state.settings.on], fines: () => [finesKey(), state.settings.finesKey], shift: () => [state.shift, state.settings.shiftKey, state.settings.shiftShow], bin: () => state.bin, timers: () => at.timer ? 0 : [state.timers, state.settings.timerSound, state.settings.timerPlace], notes: () => 0, profile: () => [state.user.id, state.user.name, state.user.admin, state.user.tester, state.user.pause, at.desk === "sections" && state.user.closed, at.desk !== "me" && !(at.desk in logs) && (at.desk === "ideas" && at.talk ? at.talk : [desk.version, state.user.ideas, state.user.rates, state.user.sets])], idea: () => 0, talk: () => 0, settings: () => [state.settings, state.update, at.tab === "forum" && [state.laws, state.rules], at.tab === "cloud" && state.cloud], news: () => state.news };
/** What the administrator wants everybody to know stands above any page until it is read. */
function showNotice() {
  const box = $("notice");
  if (!ALONE && !state.notice && state.cloudOffer) {
    if (box.dataset.id === "cloud") return;
    box.hidden = false; box.dataset.id = "cloud";
    const take = h("button.btn", { onclick: async () => { take.disabled = true; if (await ask("cloudTake")) { say(T("Ваші бінди, нотатки й налаштування відновлено.")); state = await call("state"); sideKey = null; render(true); } take.disabled = false; } }, T("Відновити"));
    return box.replaceChildren(h("p.lines", h("strong", T("У хмарі є ваша копія")), h("br"), T("Повернути з неї бінди, нотатки й налаштування? Те, що зараз тут, буде замінено.")), take, h("button.btn.second", { onclick: () => call("cloudLater") }, T("Не зараз")));
  }
  // The copy starts by itself, but not before the person has read that it will.
  if (!ALONE && !state.notice && state.cloudSoon) {
    if (box.dataset.id === "cloud-soon") return;
    box.hidden = false; box.dataset.id = "cloud-soon"; call("cloudTold");
    return box.replaceChildren(h("p.lines", h("strong", T("Копія в хмарі вмикається сама")), h("br"), T("Ваші бінди, нотатки, таймери, тригери й налаштування зберігатимуться на сайті, щоб не загубитися й бути в телефоні. У Dodatok їх бачите лише ви. Не хочете, натисніть «Вимкнути», і нічого не надішлеться.")),
      h("button.btn", { onclick: () => call("cloudOn") }, T("Зрозуміло")), h("button.btn.second", { onclick: () => call("cloudLater") }, T("Вимкнути")));
  }
  const n = ALONE ? null : state.notice;
  if ((n ? String(n.id) : "") === (box.dataset.id ?? "")) return;
  box.hidden = !n; box.dataset.id = n ? n.id : "";
  box.replaceChildren(...n ? [h("p.lines", h("strong", T("Оголошення")), h("br"), worded(n.text)), h("button.btn", { onclick: () => call("readNotice", n.id) }, T("Прочитано"))] : []);
}
let drawn;
function render(force) {
  dress(state.settings);
  if (!WHEEL) bar(); keep();
  if (TIMERS) { const key = JSON.stringify([state.said, state.timersOn, state.settings.timerPlace, state.settings.shiftShow, state.shift?.from, state.shift?.now, state.shift?.counters]); if (state.user && key !== drawn) { drawn = key; $("view").replaceChildren(timersOver()); } return; }
  if (HINTS) {
    if (!state.user) return;
    const list = hintsOf(), key = JSON.stringify([list.map((b) => [b.title, b.hotkey]), state.hintsLoose, state.settings.hintsFill, state.settings.hintsSeen, state.settings.hintsScale, state.settings.hintsWide, state.settings.hintsTall, state.settings.text, state.settings.hintsFrame, lang]);
    if (key !== drawn) { drawn = key; hintsSize.disconnect(); const box = hintsOver(list); $("view").replaceChildren(box); hintsSize.observe(box); }
    return;
  }
  if (WHEEL) {
    if (!state.wheel) return;
    if (state.wheel.n !== drawn) { drawn = state.wheel.n; $("view").replaceChildren(wheelPage(state.wheel)); }
    return turnWheel(state.wheel);
  }
  if (ASK) { if (state.asking && state.asking.n !== drawn) { drawn = state.asking.n; $("view").replaceChildren(askPage(state.asking)); $("view").querySelector("select, .ask-field")?.focus(); } return; }
  if (!state.user) { $("notice").hidden = true; $("notice").dataset.id = ""; const key = JSON.stringify([state.signing]); sideKey = null; if (key !== drawn) $("view").replaceChildren(gate()); drawn = key; return; }
  if (isFrozen(state.user)) {
    $("notice").hidden = true; $("notice").dataset.id = ""; sideKey = null;
    const key = JSON.stringify(["break", state.user.code]);
    if (force || key !== drawn) $("view").replaceChildren(breakPage()); drawn = key; return;
  }
  if (at.page === "news" && state.newsFresh) unread = state.news[0].version; else if (at.page !== "news") unread = "";
  showNotice();
  if (!ALONE) askRating();
  mark();
  const key = at.page + (closed(at.page) ? "soon" : JSON.stringify([hidden(at.page), NEEDS[at.page]()]));
  const shell = document.querySelector(".shell"), s = ALONE ? null : sidebar();
  // A tile in the hand is not taken away: the page is drawn again when it is let go.
  if (at.page === "home" && document.querySelector(".home[data-sorting]")) return;
  const lore = document.querySelector(".lore"); if (lore) { lore.hidden = !state.lore.count; lore.textContent = loreLine(); }
  if (!force && key === drawn && shell) { if (s && shell.firstChild !== s) shell.firstChild.replaceWith(s); return; }
  drawn = key;
  if (capturing && !force) return;
  const same = !force && shell, places = same ? [...document.querySelectorAll(".scroll")].map((e) => e.scrollTop) : [];
  const typing = same && document.activeElement?.type === "search" ? document.activeElement.selectionStart : -1;
  const page = pageNow();
  if (shell) { if (s && shell.firstChild !== s) shell.firstChild.replaceWith(s); shell.lastChild.replaceWith(page); } else $("view").replaceChildren(h(ALONE ? "div.shell.alone" : "div.shell", s, page));
  document.querySelectorAll(".scroll").forEach((e, i) => { if (places[i]) e.scrollTop = places[i]; });
  if (typing >= 0) { const i = document.querySelector("input[type=search]"); i?.focus(); i?.setSelectionRange(typing, typing); }
}

onState(async (next) => {
  // Whoever comes for the first time begins by choosing a look.
  // After a technical break they go on from where they stopped, as after a new start.
  const thawed = isFrozen(state.user) && next.user && !isFrozen(next.user), came = !state.user && next.user;
  if (came) { trail.length = 0; step = -1; at.page = next.settings.look ? "home" : "settings"; at.tab = "interface"; sideKey = null; }
  state = next;
  if ((came || thawed) && !isFrozen(state.user) && !ASK && !WHEEL && !TIMERS) await restore();
  if (state.user && !isFrozen(state.user) && !WHEEL) await freshen();
  render(); refreshNotes();
});
onNote(({ text, kind, go, open: now, sound }) => sound === true ? chime() : sound ? blip(sound) : now ? (follow(go), begin()) : say(text, kind, go));
/** The lawyer above the game waits for the question at once. */
function begin() { if (ALONE && at.page === "fines") document.querySelector(".fines input[type=search]")?.focus(); if (ALONE && at.page === "explain") { const box = document.querySelector(".explain textarea"); box?.focus(); box?.setSelectionRange(box.value.length, box.value.length); } }
if (!WHEEL) setInterval(bar, 10_000);
if (ALONE) {
  document.title = T("Законодавча база"); document.documentElement.dataset.alone = "";
  if (ASK) document.title = T("Перед надсиланням");
  if (WHEEL) { document.title = T("Колесо біндів"); document.documentElement.dataset.wheel = ""; }
  addEventListener("keydown", (e) => { if (e.key === "Escape" && !WHEEL && (ASK || !e.target.value || e.target.matches("textarea"))) call(ASK ? "askClose" : "hideLaws"); });
}
if (state.user && !isFrozen(state.user) && !ASK && !WHEEL) await restore();
render(true); begin();
