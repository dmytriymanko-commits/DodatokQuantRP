import { BrowserWindow, ClipboardItem, Menu, Notification, Tray, app, clipboard, dialog, globalShortcut, ipcMain, nativeImage, protocol, safeStorage, screen, session, shell } from "electron";
import { randomUUID } from "node:crypto";
import { release } from "node:os";
import { format } from "node:util";
import { execFile } from "node:child_process";
import { readFile, stat, writeFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { openDoor } from "./doorway.js";
import { LINKS_MAX, LINK_KINDS, preview, vetted } from "./stranger.js";
import { textFile, textName } from "./textfile.js";
import { FILE_LIMIT, addBinds, fileName, readBinds, toFile } from "./bindfile.js";
import { STARTER, asks, choose, cleanBind, fieldsOf, isStepped, missing, ownFolders, putIn, steps, withoutRank, untouched } from "./binds.js";
import { binBind, binList, binNote, binSet, emptyBin, takeBack, tidyBin } from "./bin.js";
import * as Shift from "./shift.js";
import { linesOf, readCodes, totalOf } from "../ui/fines.js";
import { DEFAULTS, LIMITS, SITE, SUPPORT, settingsFrom } from "./config.js";
import { NOTES_MAX, NOTE_MAX, STARS_MAX, STAR_MAX, TIMER_PLACES, cloudByDefault, cloudStarts, copyOf, printOf, takeCopy } from "./copy.js";
import { merge, textPrint, worded } from "./merge.js";
import { LAWS_URL, NeedsPerson, createForum } from "./forum.js";
import { knownHotkey, isChatKey, byAltGr, chatKeys, silentKey, createWatcher, hotkeyFrom, isGlobal, opensChat, partsOf, writes } from "./hotkeys.js";
import { harmless, actOf, createJournal, movesOf } from "./journal.js";
import * as Laws from "./laws.js";
import { makeBorderless, playing } from "./screen.js";
import { PIECES_MAX, messagesOf } from "./lawchat.js";
import { noticeOf } from "./notices.js";
import { NAMES, NEWS, hasFresh, shownAs, visibleNews } from "./news.js";
import { PICTURE_LIMIT, createPictures, isPicture, kindOf, pageOf, spot, typeOf } from "./pictures.js";
import { forSite, toPng } from "./convert.js";
import { download } from "./protocol.js";
import { createClip } from "./clip.js";
import { lock, nameOf, newKey, packOf, readKey, takePack, unlock } from "./move.js";
import { dropSet, clashes, isOn, neighbours, nextSet, onlySet, placed, readCode, settle, turnSet, wake, working } from "./sets.js";
import { ASKED_MAX, answerOf, partsFor } from "./explain.js";
import { cardsIn, piecesOf, readyFor, tidyCards, topicsOf } from "./lore.js";
import { freshVerdicts, unheard, wayToTell } from "./told.js";
import { keepUnseen } from "./unseen.js";
import { createHold, overAll } from "./over.js";
import * as Shelf from "./shelf.js";
import { createSender } from "./sender.js";
import { install, packed } from "./shop.js";
import { createSite, newSecret } from "./site.js";
import { safeLink } from "../ui/links.js";
import * as Rating from "./rating.js";
import { DURING_BREAK, isFrozen } from "../ui/pause.js";
import { openStore, spoiledLately } from "./store.js";
import { createSchedule, minutes } from "./schedule.js";
import { TIMERS_MAX, cleanTimer, createTimers } from "./timers.js";
import { TRIGGERS_MAX, cleanTrigger, createTyped, expand, expansion, asBind, asRest, forTrigger, sendAtOnce, tidyMute, triggersAtWork, turnGroup } from "./triggers.js";
import { startUpdates } from "./updates.js";
import { LANGS, T, setLang } from "../ui/lang.js";
import { WHEEL, WHEEL_MOST, spokeOf } from "../ui/wheel.js";
import { PLAIN, SIZES, interfaceValue, keepInterface, useInterface, wear } from "../ui/looks.js";

const ROOT = app.getAppPath(), SIZE = { width: 1040, height: 700 }, LAWS_SIZE = { width: 900, height: 640 }, ASK_SIZE = { width: 680, height: 400 }, TIMERS_SIZE = { width: 250, height: 300 }, HINTS_SIZE = { width: 240, height: 300 };
const setFiles = (...extensions) => [{ name: T("Профіль біндів"), extensions }];
const LORE_AGAIN = 60 * 60_000, LORE_LOOK = 10 * 60_000, LORE_GAP = 20_000, BOOK_AGAIN = 30 * 60_000, SITE_EVERY = 60_000, GLANCE = 5000, SAID = 12_000, WALK_ENDS = 10 * 60_000;
// Only for the tests: an installed program takes no orders from its surroundings.
const testing = app.isPackaged ? {} : process.env;
if (testing.BINDER_DATA) app.setPath("userData", testing.BINDER_DATA);
protocol.registerSchemesAsPrivileged([{ scheme: "picture", privileges: { standard: true, secure: true } }]);
app.setAppUserModelId("ua.lilbeagle.dodatok");
const seenIn = keepUnseen(app);
if (!app.requestSingleInstanceLock()) app.quit(); else app.whenReady().then(start);

async function start() {
  const store = openStore(join(app.getPath("userData"), "binder.json"), () => ({ settings: {}, people: {}, session: null, place: null }), (e) => { console.error("save:", e.message); note(T("Не вдалося зберегти зміни на диск. Перевірте, чи є на ньому місце."), "error"); });
  // Up to 1.2.4 the profile held a rank: what the person wrote there moves into the texts of their binds.
  for (const p of Object.values(store.data.people ?? {})) if (p.profile && "rank" in p.profile) {
    for (const b of p.binds ?? []) b.text = withoutRank(b.text, p.profile.rank ?? "") || b.text;
    delete p.profile.rank; store.save();
  }
  for (const p of Object.values(store.data.people ?? {})) if (!p.ownFolders) { p.binds = ownFolders(p.binds ?? []); p.ownFolders = true; store.save(); }
  // The windows of the program need neither the camera nor the place nor anything else a page may ask for.
  session.defaultSession.setPermissionRequestHandler((_, __, answer) => answer(false));
  session.defaultSession.setPermissionCheckHandler(() => false);
  const settings = store.data.settings = settingsFrom(store.data.settings, Object.values(store.data.people ?? {}).some((p) => [...p.binds ?? [], ...p.timers ?? []].some((x) => opensChat(x.hotkey ?? "", "F6"))));
  setLang(settings.lang);
  const pictures = createPictures(join(app.getPath("userData"), "pictures"));
  if (!spoiledLately(join(app.getPath("userData"), "binder.json"))) pictures.tidy(JSON.stringify(store.data));
  // Screenshots of the ideas lie on the site. The last ones are remembered for as long as their reader is signed in.
  let shots = new Map();
  async function shotOf(id) {
    const mine = shots, key = String(id);
    if (!user || !/^\d{1,12}$/.test(key)) return null;
    if (!mine.has(key)) {
      const got = await site.picture(secretNow(), key);
      if (!got) return null;
      mine.set(key, got); if (mine.size > 20) mine.delete(mine.keys().next().value);
    }
    return mine.get(key);
  }
  protocol.handle("picture", async ({ url }) => {
    const { host, pathname, searchParams } = new URL(url), id = pathname.slice(1);
    if (host === "idea") { const shot = await shotOf(id); return shot ? new Response(shot.data, { headers: { "content-type": shot.type, "cache-control": "no-store" } }) : new Response(null, { status: 404 }); }
    const data = isPicture(id) && pictures.read(id);
    if (!data) return new Response(null, { status: 404 });
    if (host === "show") return new Response(pageOf(id, Number(searchParams.get("place")), Number(searchParams.get("opacity") ?? 1)), { headers: { "content-type": "text/html; charset=utf-8", "content-security-policy": "default-src 'none'; img-src picture:; style-src 'unsafe-inline'" } });
    return new Response(data, { headers: { "content-type": typeOf(id) } });
  });
  const site = createSite({ url: SITE, version: app.getVersion(), using: () => Boolean(win?.isVisible() || lawsWin?.isVisible() || keyboard.found()) });
  // What the person is looking through before adding it: a file, a profile of the shop.
  let offered = null, looked = null;
  let user = store.data.session?.user ?? null, signing = null, win, lawsWin, askWin, wheelWin, timersWin, hintsWin, hintsLoose = false, asking = null, tray, quitting = false, handed = false, lastUse = Date.now();
  let inGame = false, failedKeys = [], registered = "", actions = {}, watched = new Set();
  // ---- The journal for the administrator
  const journal = createJournal({
    store: openStore(join(app.getPath("userData"), "journal.json"), () => ({ waiting: [] }), () => {}),
    person: () => user?.id, send: (events) => site.api(secretNow(), "log", "POST", { events }),
  });
  const { act, sys } = journal, complain = console.error;
  console.error = (...what) => { complain(...what); sys("error", format(...what.map((w) => w instanceof Error ? w.message : w))); };
  process.on("uncaughtExceptionMonitor", (e) => { sys("error", e.message); journal.save(); });
  process.on("unhandledRejection", (e) => console.error("promise:", e));
  if (store.data.awake) sys("broken", "збій, вимкнений комп'ютер або завершений процес");
  if (store.data.version && store.data.version !== app.getVersion()) sys("updated", `${store.data.version}, тепер ${app.getVersion()}`);
  sys("start", `${process.platform === "win32" ? "Windows" : process.platform} ${release()}`);
  Object.assign(store.data, { awake: true, version: app.getVersion() }); store.save();
  const titleOf = (book, id) => books[book]?.library.data.topics[id]?.title ?? "";

  // Two books come from the forum: the laws and the rules of the server.
  const place = testing.BINDER_FORUM ? { listUrl: testing.BINDER_FORUM, gap: 50, patience: 4000 } : {};
  const books = Object.fromEntries(["laws", "rules"].map((name) => [name, {
    library: openStore(join(app.getPath("userData"), `${name}.json`), Laws.emptyLaws), forum: createForum({ ...place, rules: name === "rules" }), lastTry: 0,
    state: { busy: false, problem: "", done: 0, total: 0 },
  }]));

  // The ready answers about both books, written on the site.
  const lore = openStore(join(app.getPath("userData"), "lore.json"), () => ({ at: 0, cards: [] }));
  const loreNow = { asked: 0, learning: false, again: false, next: 0, done: 0, total: 0 };

  const keyboard = process.platform === "win32"
    ? await import("./keys.js").then((k) => k.createKeyboard({ games: () => settings.games, clipboard: createClip(clipboard, ClipboardItem, k.rawClip), onTyped: () => sys("bind", "Буфер обміну зайнятий іншою програмою, тож текст надруковано по літерах.") }))
    : (await import("./nokeys.js")).createKeyboard();
  const watcher = createWatcher();
  const sender = createSender({ keyboard, sleep, onState: ({ problem, left, done }) => { if (done || problem) bindSound(done); if (left) watcher.chatLeftOpen(Date.now()); if (problem) { note(problem, "error"); sys("bind", problem); } push(); }, onSent: afterBind });
  /** A very short sound: high when the bind has gone, low when it could not. In the game nothing else would tell. */
  const bindSound = (good) => { if (settings.bindSound) win?.webContents.send("note", { sound: good ? "sent" : "failed" }); };
  /** Another program takes the picture or the film; Dodatok only presses its key, once the message is on the screen. */
  function afterBind(bind) {
    if (bind.part) return;
    countBind(bind);
    const keys = [["screenshotAfterBind", settings.shotKey], ["recordAfterBind", settings.recordKey]].filter(([flag, key]) => key && bind.flags?.includes(flag));
    if (keys.length) setTimeout(async () => { for (const [, key] of keys) if (keyboard.inGame()) await keyboard.chord(key); }, 700);
  }

  // ---- Binds that go by themselves
  const schedule = createSchedule({
    ready: () => Boolean(user && !frozen() && settings.on && inGame && !asking && !wheel && !choosing && !sender.running() && !keyboard.needsAdmin() && !watcher.typing(Date.now())),
    async send(id) {
      const bind = mine().binds.find((b) => b.id === id);
      const why = !bind ? "" : missing(bind.text, mine().profile).length ? T("Заповніть профіль.") : unfit(bind);
      if (!bind || why || shutBinder()) { schedule.stop(id); if (why) note(T`Розклад «${bind.title}» зупинено. ${why}`, "error"); return push(); }
      act("fire", `«${bind.title}», за розкладом`); push();
      await sender.send(bind, mine().profile, settings);
    },
  });
  /** Why a bind cannot send itself, in words. */
  const unfit = (bind) => bind.image ? T("Зображення не надсилається в чат.") : asks(bind.text) ? T("Бінд, який перед надсиланням щось питає, сам не надсилається.") : isStepped(bind) ? T("Бінд, що йде по рядку, сам не надсилається.") : bind.enter === false ? T("Увімкніть у бінді «Надсилати одразу».") : "";
  /** The administrator has hidden "Біндер": its new parts wait together with it. */
  const shutBinder = () => !user?.admin && (user?.closed ?? ["binder"]).includes("binder");

  /** A technical break: the program stands still for everybody but the administrator and the testers. */
  const frozen = () => isFrozen(user);
  /** This person's binds and profile. */
  function mine() {
    if (!user) throw new Error("not signed in");
    return sendAtOnce(store.data.people[user.id] ??= { profile: { name: "", badge: "" }, binds: STARTER.map((b) => ({ enter: true, ...b, id: randomUUID() })), ownFolders: true, newsRead: "" });
  }

  // ---- What the tablet shows
  function snapshot() {
    const base = { version: shownAs(app.getVersion()), names: NAMES, user, signing: Boolean(signing), settings };
    if (!user) return base;
    const me = mine(); Shelf.adopt(me, Date.now()); tidyBin(me, Date.now());
    return {
      ...base, bin: binList(me), shift: Shift.shiftOf(me), walk: walk && { id: walk.id, at: walk.at, of: walk.of }, timers: me.timers ?? [], triggers: me.triggers ?? [], mute: me.mute ?? [], timersOn: timers.shown(), said: said?.text ?? "", hintsLoose, notes: me.notes ?? [], stars: me.stars ?? [], cloud: me.cloud ? { on: me.cloud.on, at: me.cloud.at, newer: me.cloud.newer, problem: me.cloud.problem } : null, rate: Rating.isDue(me) && !user.rated && !user.admin && !frozen(), asked: me.asked ?? [], lore: { count: lore.data.cards.length, ...(user.admin ? { done: loreNow.done, total: loreNow.total } : {}) }, inStream: inStream(), streamStays: keepsStream(), explaining: explaining?.who === user.id ? explaining.question : "", move: { until: me.keyUntil > Date.now() ? me.keyUntil : 0, back: Boolean(me.before) }, cloudOffer: Boolean(user.copy && !me.cloud && !me.cloudAsked), cloudSoon: cloudByDefault(me, user.copy), view: me.view, off: me.off ?? [], shelf: Shelf.shelfList(me), binds: me.binds, profile: me.profile, running: sender.running(), shown: picture?.id ?? null, asking, scheduled: schedule.list(), wheel: wheel && { n: wheel.n, pick: wheel.pick, items: wheel.items.map(({ title, image }) => ({ title, image })) }, failedKeys,
      game: { active: inGame, found: keyboard.found(), needsAdmin: keyboard.needsAdmin(), ownsScreen },
      ...noticeOf(user.notice, me), news: visibleNews(user.hidden), newsFresh: hasFresh(visibleNews(user.hidden), me.newsRead), update: updates.state,
      ...Object.fromEntries(Object.entries(books).map(([name, { state, library }]) => [name, { ...state, checkedAt: library.data.checkedAt, list: Laws.list(library.data) }])),
    };
  }
  let pushing;
  function push() { seenIn(inStream()); clearTimeout(pushing); pushing = setTimeout(() => { showHints(); const now = snapshot(); for (const w of windows()) w.webContents.send("state", now); }, 15); }
  const windows = () => [win, lawsWin, askWin, wheelWin, timersWin, hintsWin].filter((w) => w && !w.isDestroyed());
  function note(text, kind = "info", go) { win?.webContents.send("note", { text, kind, go }); }

  // ---- The window
  /** The place where a window stood, if a screen is still there. */
  function placeOf(key) {
    const place = store.data[key];
    // The hint is small and may stand in any corner.
    const seen = place && screen.getAllDisplays().some(({ workArea: a, bounds: all }) => key === "hintsPlace" ? place.x > all.x - 100 && place.x < all.x + all.width - 30 && place.y > all.y - 30 && place.y < all.y + all.height - 20
      : place.x > a.x - 400 && place.x < a.x + a.width - 200 && place.y >= a.y - 20 && place.y < a.y + a.height - 100);
    return seen ? place : {};
  }
  const sizes = new WeakMap();
  function makeWindow(size, key, title, hash) {
    const w = new BrowserWindow({
      ...scaled(size), ...(key ? placeOf(key) : {}), title, frame: false, transparent: true, resizable: false, maximizable: false, fullscreenable: false, show: false, hasShadow: false,
      icon: join(ROOT, "build/icon.png"), webPreferences: { preload: join(ROOT, "src/preload.cjs"), contextIsolation: true, sandbox: true, autoplayPolicy: "no-user-gesture-required" },
    });
    sizes.set(w, size); w.setOpacity(settings.opacity);
    w.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
    w.webContents.on("will-navigate", (event) => event.preventDefault());
    w.webContents.on("did-finish-load", () => { w.webContents.setZoomFactor(settings.size); push(); });
    w.webContents.on("render-process-gone", (_, d) => sys("window", `${title}: ${d.reason}`));
    w.webContents.on("console-message", (e) => { if (e.level === "error" && !harmless(e.message)) sys("error", `${title}: ${e.message}`); });
    if (key) w.on("moved", () => { const [x, y] = w.getPosition(); store.data[key] = { x, y }; store.save(); });
    w.on("focus", () => { lastUse = Date.now(); hotkeys(); hintsSoon(); });
    w.on("blur", () => { lastUse = Date.now(); hotkeys(); hintsSoon(); });
    w.loadFile(join(ROOT, "ui/index.html"), { hash });
    return w;
  }
  function createWindow(hidden) {
    win = makeWindow(SIZE, "place", "Dodatok", "");
    // Above a game in a borderless window, not only above ordinary windows.
    stayOnTop();
    win.on("close", (event) => { if (!quitting) { event.preventDefault(); hide(); } });
    if (!hidden) win.once("ready-to-show", show);
  }
  const scaled = (size) => ({ width: Math.round(size.width * settings.size), height: Math.round(size.height * settings.size) });
  function resize() {
    for (const w of windows()) { w.setResizable(true); w.setSize(...Object.values(scaled(sizes.get(w)))); w.setResizable(false); w.webContents.setZoomFactor(settings.size); }
    placeTimers();
  }
  const fade = () => { for (const w of windows()) w.setOpacity(settings.opacity); };

  // ---- The laws and the lawyer, in one window above the game. Each has a key; an article under an answer opens beside it.
  let shownThere = "laws";
  function openLaws(what) {
    const me = mine(), was = me.view?.laws ?? {}, book = [was.page, was.book].find((b) => Object.hasOwn(books, b ?? "")) ?? "laws", page = what === "laws" ? book : what;
    shownThere = what;
    const appear = () => { lawsWin.show(); lawsWin.setAlwaysOnTop(true, "screen-saver"); lawsWin.moveTop(); lawsWin.focus(); act(`${shownThere}Open`); };
    if (lawsWin && !lawsWin.isDestroyed()) { lawsWin.webContents.send("note", { open: true, go: page }); return appear(); }
    me.view = { ...me.view, laws: { ...was, page, book } };
    lawsWin = makeWindow(LAWS_SIZE, "lawsPlace", T("Законодавча база"), "laws");
    lawsWin.once("ready-to-show", appear);
    lawsWin.on("close", (event) => { if (!quitting && user) { event.preventDefault(); hideLaws(); } });
  }
  function hideLaws() { if (!lawsWin || lawsWin.isDestroyed()) return; const back = lawsWin.isFocused(); lawsWin.hide(); act(`${shownThere}Close`); if (back) keyboard.focusGame(); }
  /** The key of what is shown closes the window, the other key turns to its own page. */
  const toggleLaws = (what) => lawsWin && !lawsWin.isDestroyed() && lawsWin.isVisible() && shownThere === what ? hideLaws() : openLaws(what);

  // ---- A bind with "{?A|B}" or "{!name}" asks first, in a small window above the game
  let askings = 0;
  function askFor(bind) {
    asking = { n: ++askings, id: bind.id, title: bind.title, text: bind.text }; push();
    const appear = () => { if (!asking) return; askWin.show(); askWin.setAlwaysOnTop(true, "screen-saver"); askWin.moveTop(); askWin.focus(); };
    if (askWin && !askWin.isDestroyed()) return appear();
    askWin = makeWindow(ASK_SIZE, "askPlace", T("Перед надсиланням"), "ask");
    askWin.once("ready-to-show", appear);
    askWin.on("close", (event) => { if (!quitting && user) { event.preventDefault(); closed.askClose(); } });
  }

  // ---- Timers, and the small list of them above the game
  const timers = createTimers({
    list: () => user ? mine().timers ?? [] : [], onChange() { store.save(); showTimers(); push(); },
    onEnd(t, late) {
      const text = late > 60_000 ? T`Таймер «${t.title}» закінчився, поки Dodatok був закритий.` : T`Час вийшов: ${t.title}`;
      note(text); if (settings.timerSound) win.webContents.send("note", { sound: true });
      if (inGame || win.isVisible() || !Notification.isSupported()) return;
      const n = new Notification({ title: "Dodatok", body: text, icon: join(ROOT, "build/icon.png"), silent: settings.timerSound }); n.on("click", show); n.show();
    },
  });
  function placeTimers() {
    if (!timersWin || timersWin.isDestroyed()) return;
    const { bounds: s } = screen.getDisplayNearestPoint(screen.getCursorScreenPoint()), { width, height } = scaled(TIMERS_SIZE), [line, side = ""] = settings.timerPlace.split("-");
    timersWin.setBounds({ x: Math.round(side === "left" ? s.x + 16 : side === "right" ? s.x + s.width - width - 16 : s.x + (s.width - width) / 2), y: Math.round(line === "top" ? s.y + 16 : s.y + s.height - height - 16), width, height });
  }
  /** A message above the game for a while, in the same place as the timers. */
  let said = null;
  function tellInGame(text) {
    clearTimeout(said?.timer);
    said = { text, timer: setTimeout(() => { said = null; showTimers(); push(); }, SAID) };
    showTimers(); push();
  }
  const overGame = () => Boolean(user && !frozen() && inGame && (said || timers.shown().length || (settings.shiftShow && !barred("shift") && mine().shift?.from)));
  function showTimers() {
    if (!overGame()) { if (timersWin && !timersWin.isDestroyed()) timersWin.hide(); return; }
    const appear = () => { if (!overGame()) return; placeTimers(); overAll(timersWin); };
    if (timersWin && !timersWin.isDestroyed()) return timersWin.isVisible() ? undefined : appear();
    timersWin = makeWindow(TIMERS_SIZE, "", T("Таймери"), "timers");
    timersWin.setFocusable(false); timersWin.setIgnoreMouseEvents(true); timersWin.setSkipTaskbar(true);
    timersWin.once("ready-to-show", appear);
  }

  // ---- The journal of a shift
  const barred = (section) => !user?.admin && (user?.closed ?? []).includes(section);
  /** A bind that has gone whole adds to its counter. */
  function countBind(bind) {
    if (!user || barred("shift")) return;
    const me = mine(), to = me.shift?.links[bind.id];
    if (to && Shift.count(me, to, { by: bind.id, sum: bind.sum })) { store.save(); push(); }
  }
  function countOne(id) {
    const r = Shift.count(mine(), id);
    if (!r) return tellInGame(T("Спершу почніть зміну."));
    tellInGame(`${r.title}: ${r.n}`); store.save(); push();
  }
  function turnShift() {
    const me = mine(), now = Shift.shiftOf(me).from ? Shift.finish(me) : Shift.begin(me) && null;
    act("shift", now ? "закінчив" : "почав"); store.save(); showTimers(); hotkeys(true); push();
    return now;
  }
  function shiftByKey() { tellInGame(turnShift() ? T("Зміну закінчено. Звіт чекає в Dodatok.") : T("Зміну почато.")); }

  // ---- A bind that goes one line at a press. What was typed for it stays until its last line.
  let walk = null;
  const walking = (bind) => walk?.id === bind.id && walk.text === bind.text && Date.now() - walk.at_ < WALK_ENDS;
  async function stepOn(bind) {
    if (sender.running() || walk?.busy) return;
    const mineNow = walk, lines = steps(mineNow.ready, mine().profile).filter((x) => x.say), last = mineNow.at >= lines.length - 1;
    // Nothing is left to say once the answers are in: the next press asks again.
    if (!lines.length) { walk = null; push(); return note(T("У бінді немає тексту для чату."), "error"); }
    mineNow.busy = true;
    const problem = await sender.send({ ...bind, sum: mineNow.sum, steps: [lines[mineNow.at]], part: !last }, mine().profile, settings);
    mineNow.busy = false;
    if (problem || walk !== mineNow) return;
    tellInGame(T`${bind.title}: ${mineNow.at + 1} з ${lines.length}`);
    if (last) walk = null; else { walk.at++; walk.at_ = Date.now(); }
    push();
  }

  // ---- The keys of the binds, almost transparent, above the game. The mouse goes through it, except while a window of
  // the program is in front: then it is carried to any place on the screen, and stays there.
  let hintsTimer;
  const hintsSoon = () => { clearTimeout(hintsTimer); hintsTimer = setTimeout(showHints, 150); };
  function showHints() {
    const own = windows().some((w) => w.isFocused());
    if (quitting) return;
    if (!user || frozen() || !settings.on || !settings.hints || shutBinder() || !(inGame || own) || !working(mine()).some((b) => b.hotkey)) { if (hintsWin && !hintsWin.isDestroyed()) hintsWin.hide(); return; }
    const hold = () => { hintsWin.setIgnoreMouseEvents(!own); hintsWin.setFocusable(own); hintsWin.setSkipTaskbar(true); if (hintsLoose !== own) { hintsLoose = own; push(); } };
    if (hintsWin && !hintsWin.isDestroyed()) {
      const hidden = !hintsWin.isVisible();
      if (hidden || hintsLoose !== own) hold();
      if (hidden) overAll(hintsWin);
      return;
    }
    const placed = "x" in placeOf("hintsPlace");
    hintsWin = makeWindow(HINTS_SIZE, "hintsPlace", T("Підказка"), "hints");
    if (!placed) { const { workArea: s } = screen.getDisplayNearestPoint(screen.getCursorScreenPoint()); hintsWin.setPosition(s.x + 16, Math.round(s.y + s.height * 0.25)); }
    hintsWin.on("close", (event) => { if (!quitting && user) event.preventDefault(); });
    hold(); hintsWin.once("ready-to-show", showHints);
  }

  // ---- The copy in the cloud, on unless the person turned it off. Nobody else's program can ask for it.
  let copying = false, copyFailed = 0;
  const startedAt = Date.now();
  /** After everything here was replaced at once: from the cloud or by a key. */
  const renewed = () => { store.save(); resize(); fade(); trayMenu(); hotkeys(true); showTimers(); push(); };
  /** What a key opened, until the person agrees to it, and the last key made here; neither is ever written down. */
  let brought = null, lastKey = null;
  /** The question the AI is answering now. */
  let explaining = null;
  async function saveCopy() {
    const who = user?.id, me = user && mine();
    if (me && !frozen() && cloudStarts(me, user.copy, startedAt)) { me.cloud = { on: true }; me.cloudAsked = true; store.save(); push(); }
    const { cloud } = me ?? {};
    if (!cloud?.on || frozen() || cloud.newer || copying || Date.now() - copyFailed < 5 * 60_000) return;
    if (user.copy > (cloud.base ?? Infinity)) return takeChanges(cloud);
    const data = copyOf(me, settings), print = printOf(data);
    if (print === cloud.print) return;
    copying = true;
    const r = await site.api(secretNow(), "copy", "POST", { base: cloud.base, data }).finally(() => { copying = false; });
    if (user?.id !== who || me.cloud !== cloud) return;
    cloud.problem = r.error ?? ""; copyFailed = r.error ? Date.now() : 0;
    if (r.newer) { if (cloud.base) return takeChanges(cloud); cloud.newer = r.newer; } else if (r.at) Object.assign(cloud, { base: r.at, at: r.at, print, last: data });
    store.save(); push();
  }
  /** Something was changed on the phone or on another computer. It joins what was changed here since; only when it is not known what both had before, the person is asked. */
  async function takeChanges(cloud) {
    // A bind on its way into the game is not swapped under its feet.
    if (copying || sender.running()) return;
    const me = mine(), who = user.id;
    copying = true;
    const r = await site.api(secretNow(), "copy").finally(() => { copying = false; });
    if (user?.id !== who || me.cloud !== cloud) return;
    if (r.error) { cloud.problem = r.error; copyFailed = Date.now(); store.save(); return push(); }
    cloud.problem = ""; copyFailed = 0;
    // The copy was deleted elsewhere: here nothing goes away, and the copy is no longer kept.
    if (!r.at) { me.cloud = null; delete user.copy; store.save(); return push(); }
    const here = copyOf(me, settings), { read: _, ...old } = here, untouched = [printOf(here), printOf(old)].includes(cloud.print);
    const all = cloud.last ? merge(cloud.last, here, r.data) : untouched ? r.data : null;
    if (!all || !takeCopy(me, settings, all)) { cloud.newer = r.at; store.save(); return push(); }
    const data = copyOf(me, settings);
    // Goes up only what the site does not have yet.
    Object.assign(cloud, { base: r.at, at: r.at, last: data, print: worded(all) === worded(r.data) ? printOf(data) : "" });
    const can = new Set(me.binds.filter((b) => b.flags?.includes("schedulable")).map((b) => b.id));
    for (const id of Object.keys(schedule.list())) if (!can.has(id)) schedule.stop(id);
    readThere(); renewed();
  }
  /** What was read on the phone or on another computer is read here as well. */
  function readThere() {
    const read = user && mine().read;
    if (read) for (const [name, { library }] of Object.entries(books)) if (Laws.readElsewhere(library.data, (id, texts) => read[name]?.[id] === textPrint(texts))) library.save();
  }
  /** Notes in the copy what this person has just read, before it is marked here. */
  function haveRead(name, ids) {
    const me = mine(), { topics } = books[name].library.data, all = (me.read ??= {})[name] ??= {};
    for (const id of ids) if (topics[id]) { delete all[id]; all[id] = textPrint(topics[id].now); }
    store.save();
  }

  // ---- The wheel: hold its key, point with the mouse, let go
  let wheel = null, turns = 0;
  function makeWheel() { if (!wheelWin || wheelWin.isDestroyed()) wheelWin = makeWindow(WHEEL, "wheelPlace", T("Колесо біндів"), "wheel"); return wheelWin; }
  function openWheel() {
    if (wheel || asking) return;
    const items = working(mine()).filter((b) => b.flags?.includes("showInWheel")).slice(0, WHEEL_MOST);
    if (!items.length) return note(T("У колесі ще немає біндів. Відкрийте бінд і позначте «Показувати в колесі»."), "error", "binder");
    const w = makeWheel(), { width, height } = scaled(WHEEL), at = screen.getCursorScreenPoint(), { bounds: s } = screen.getDisplayNearestPoint(at);
    const x = Math.round(Math.min(s.x + s.width - width, Math.max(s.x, at.x - width / 2))), y = Math.round(Math.min(s.y + s.height - height, Math.max(s.y, at.y - height / 2)));
    w.setBounds({ x, y, width, height });
    wheel = { n: ++turns, items, pick: -1, keys: partsOf(settings.wheelKey), middle: { x: x + width / 2, y: y + height / 2 } }; push();
    // The game lets the mouse go only when it is not in front.
    w.show(); w.setAlwaysOnTop(true, "screen-saver"); w.moveTop(); w.focus();
    wheel.timer = setInterval(turnWheel, 15);
  }
  function turnWheel() {
    const down = keyboard.down(), at = screen.getCursorScreenPoint(), { middle, items, keys } = wheel;
    if (down.has("Escape")) return closeWheel(false);
    const pick = spokeOf((at.x - middle.x) / settings.size, (at.y - middle.y) / settings.size, items.length);
    if (pick !== wheel.pick) { wheel.pick = pick; push(); }
    if (!keys.every((k) => down.has(k))) closeWheel(true);
  }
  async function closeWheel(take) {
    const { timer, items, pick } = wheel; clearInterval(timer);
    wheel = null; wheelWin.hide(); push();
    const there = await keyboard.focusGame();
    if (take && there && items[pick]) await fire(items[pick].id);
  }

  // ---- A picture above the game. The mouse and the keys go through it.
  let picture = null;
  /** In the game the tablet is hidden, so what went wrong is said above the game too. */
  const tellHere = (text) => { note(text, "error"); if (inGame) tellInGame(text); };
  function hidePicture(id) {
    if (!picture || (id && picture.id !== id)) return;
    clearTimeout(picture.timer); const w = picture.win; picture = null;
    if (!w.isDestroyed()) w.destroy();
    push();
  }
  /** `glance` is for a look without the game: there is no key to close it then, so it goes by itself. */
  function showPicture(bind, glance) {
    hidePicture();
    if (!pictures.has(bind.image)) return tellHere(T`Файл зображення «${bind.title}» зник. Оберіть його ще раз.`);
    const w = new BrowserWindow({
      ...spot(screen.getDisplayNearestPoint(screen.getCursorScreenPoint()).bounds, bind.place, bind.scale), title: "Dodatok", frame: false, transparent: true, resizable: false, focusable: false, skipTaskbar: true, show: false, hasShadow: false,
      webPreferences: { sandbox: true, contextIsolation: true, javascript: false },
    });
    const mine = picture = { id: bind.id, win: w, glance };
    w.setIgnoreMouseEvents(true);
    w.once("ready-to-show", () => { if (picture !== mine) return; overAll(w); setTimeout(() => { if (picture === mine && w.isVisible()) overAll(w); }, 400); });
    w.loadURL(`picture://show/${bind.image}?place=${bind.place}&opacity=${bind.opacity ?? 1}`).catch((e) => { if (picture === mine) { hidePicture(); console.error("picture:", e.message); tellHere(T`Не вдалося показати зображення «${bind.title}».`); } });
    if (glance) mine.timer = setTimeout(() => hidePicture(bind.id), GLANCE);
    act("picture", `«${bind.title}»`); noteScreen(); push();
  }

  /** Counts a use, and says to the tablet when it is time to ask for a mark. */
  function used() { if (!user || frozen() || !Rating.noteUse(mine(), Date.now())) return; store.save(); push(); }
  function show() { used(); if (!win.isVisible()) act("show"); win.show(); stayOnTop(); win.moveTop(); win.focus(); }
  function stayOnTop() { win.setAlwaysOnTop(settings.onTop, settings.onTop ? "screen-saver" : "normal"); }
  /** Whether this person lets the windows into streams and screenshots; off until they say so, and off again after every start.
   * Only the developer and the testers, who show the program at work, keep what they chose. */
  let streamed = "";
  const keepsStream = () => Boolean(user?.admin || user?.tester || user?.code), inStream = () => Boolean(user) && (keepsStream() ? Boolean(store.data.inStream) : streamed === user.id);
  function pin() { settings.onTop = !settings.onTop; stayOnTop(); store.save(); trayMenu(); push(); act("pin", settings.onTop ? "поверх вікон" : "як звичайне вікно"); }
  function hide() { const back = win.isFocused(); win.hide(); act("hide"); if (back) keyboard.focusGame(); }
  /** When other windows may cover the tablet, the key first brings it to the front. */
  const toggle = () => win.isVisible() && (settings.onTop || win.isFocused()) ? hide() : show();
  function power(on = !settings.on) { settings.on = on; if (!on) { sender.stop(); schedule.stop(); hidePicture(); } store.save(); hotkeys(); trayMenu(); push(); act("power", on ? "увімкнув" : "вимкнув"); }

  function trayMenu() {
    tray.setContextMenu(Menu.buildFromTemplate([
      { label: T("Показати або приховати планшет"), accelerator: settings.showKey, click: toggle },
      { label: T("Біндер увімкнено"), type: "checkbox", checked: settings.on, click: () => power() },
      { label: T("Поверх інших вікон"), type: "checkbox", checked: settings.onTop, click: pin },
      { type: "separator" }, { label: T("Вийти з програми"), click: () => app.quit() },
    ]));
  }

  // ---- Hotkeys. Those of the binds belong to the program only while the game is in front.
  /** The binds whose keys count. Whoever cannot open "Біндер" and never had it sends nothing by accident. */
  const atWork = () => shutBinder() && untouched(mine().binds) ? [] : working(mine());
  const held = createHold(() => keyboard.down());
  /** Keys that keep silent while the player writes in the chat, and whether they do now. */
  let quiet = new Set(), silent = false, hushed = null;
  /** A key that Windows hands to the program. Nobody can see the chat, so whoever is not writing any more presses once again. */
  function pressed(key) {
    if (!held.press(key)) return;
    if (quiet.has(key) && inGame && !sender.running() && watcher.typing(Date.now())) {
      if (hushed?.key !== key || Date.now() - hushed.at > 5000) { hushed = { key, at: Date.now() }; return tellInGame(T("Ви пишете в чаті, тож ця клавіша мовчить. Якщо чат закрито, натисніть її ще раз.")); }
      watcher.chatSent();
    }
    hushed = null;
    actions[key]?.();
  }
  function hotkeys(again = false) {
    const wanted = {}; quiet = new Set();
    if (settings.showKey) wanted[settings.showKey] = toggle;
    const works = user && !frozen();
    if (works && (inGame || windows().some((w) => w.isFocused()))) {
      if (settings.lawsKey) wanted[settings.lawsKey] = () => toggleLaws("laws");
      if (settings.explainKey && (user.admin || !(user.closed ?? []).includes("explain"))) wanted[settings.explainKey] = () => toggleLaws("explain");
      if (settings.finesKey && !barred("fines")) wanted[settings.finesKey] = () => toggleLaws("fines");
    }
    if (works && settings.powerKey && (inGame || win?.isFocused())) wanted[settings.powerKey] = () => power();
    if (works && settings.on && settings.wheelKey && inGame && !shutBinder()) { wanted[settings.wheelKey] = openWheel; quiet.add(settings.wheelKey); makeWheel(); }
    if (works && settings.on && settings.setKey && inGame && !shutBinder()) { wanted[settings.setKey] = turnProfile; quiet.add(settings.setKey); }
    if (works && settings.on && inGame) for (const b of atWork().sort((x, y) => Boolean(x.folder) - Boolean(y.folder))) if (b.hotkey && !wanted[b.hotkey]) { wanted[b.hotkey] = () => fire(b.id); quiet.add(b.hotkey); }
    if (works && settings.on && inGame) for (const t of mine().timers ?? []) if (t.hotkey && !wanted[t.hotkey]) { wanted[t.hotkey] = () => timers.toggle(t.id); quiet.add(t.hotkey); }
    if (works && settings.on && inGame && !shutTriggers()) for (const t of triggersAtWork(mine())) if (t.hotkey && !wanted[t.hotkey]) { wanted[t.hotkey] = () => fireTrigger(t.id); quiet.add(t.hotkey); }
    if (works && inGame && !barred("shift")) {
      if (settings.shiftKey && !wanted[settings.shiftKey]) { wanted[settings.shiftKey] = shiftByKey; quiet.add(settings.shiftKey); }
      if (settings.on) for (const c of mine().shift?.counters ?? []) if (c.hotkey && !wanted[c.hotkey]) { wanted[c.hotkey] = () => countOne(c.id); quiet.add(c.hotkey); }
    }
    // While a new key is being chosen, the old ones must reach the form.
    if (choosing) for (const k of Object.keys(wanted)) delete wanted[k];
    actions = wanted;
    // While the player types, the keys that write go back to the chat.
    const lent = silent ? [...quiet].filter(writes) : [], own = Object.keys(wanted).filter((k) => isGlobal(k) && !lent.includes(k)), now = [...Object.keys(wanted), "", ...lent].join("|");
    if (now === registered && !again) return;
    registered = now;
    globalShortcut.unregisterAll();
    const failed = own.filter((k) => { try { return !globalShortcut.register(k, () => pressed(k)); } catch { return true; } });
    // Keys Windows does not hold for the program are watched for while the game is in front, and the game sees them too.
    watched = new Set(Object.keys(wanted).filter((k) => !isGlobal(k) || (inGame && failed.includes(k))));
    // Outside the game only two keys are tried, so what failed in the game stays known.
    if (inGame || failed.length) {
      const now = failed.filter((k) => !watched.has(k));
      if (now.length && now.join() !== failedKeys.join()) sys("keys", now.join(", "));
      failedKeys = now;
    }
  }
  /** The key in the game: the next set of binds, and its name above the game for a while. */
  function turnProfile() {
    const to = nextSet(mine());
    if (to === null) return tellInGame(T("Для перемикання потрібен хоча б один профіль біндів."));
    closed.bindOnly(to); tellInGame(T`Профіль: ${to || T("Усі")}`); act("bindSet", to ? `«${to}»: лише він, клавішею` : "усі бінди, клавішею");
  }
  // ---- Triggers: a word and a space in any line of the game become a text
  const typed = createTyped({ letter: keyboard.letter });
  let expanding = false;
  const shutTriggers = () => !user?.admin && (user?.closed ?? []).includes("triggers");
  const triggersNow = () => user && !frozen() && settings.on && !choosing && !shutTriggers() ? triggersAtWork(mine()) : [];
  async function replaceWord(trigger) {
    const empty = missing(trigger.text, mine().profile);
    if (empty.length) return tellInGame(T`Заповніть у профілі: ${empty.map((name) => T(name === "жетон" ? "ідентифікаційний номер" : name)).join(", ")}.`);
    if (keyboard.needsAdmin()) return note(T("Гру запущено від імені адміністратора, тому Windows не пропускає текст. Перезапустіть біндер так само."), "error", "settings");
    const what = expansion(trigger, mine().profile);
    if (!what) return;
    const how = forTrigger(settings); let sent = false;
    expanding = true;
    try { if (sent = await expand({ keyboard, sleep }, trigger, what, how)) watcher.chatSent(); }
    catch (e) { console.error(e); note(T("Не вдалося надіслати текст у гру."), "error"); }
    finally { expanding = false; }
    if (sent && what.rest.length) await sender.send(asRest(trigger, what.rest, how.lineDelay), mine().profile, how);
  }
  /** The key of a trigger: the chat opens, the whole text goes in at once, then Enter. */
  async function fireTrigger(id) {
    const t = triggersNow().find((x) => x.id === id);
    if (!t) return;
    const empty = missing(t.text, mine().profile);
    if (empty.length) return tellInGame(T`Заповніть у профілі: ${empty.map((name) => T(name === "жетон" ? "ідентифікаційний номер" : name)).join(", ")}.`);
    if (keyboard.needsAdmin()) return note(T("Гру запущено від імені адміністратора, тому Windows не пропускає текст. Перезапустіть біндер так само."), "error", "settings");
    typed.reset();
    await sender.send(asBind(t), mine().profile, forTrigger(settings));
  }
  let choosing = false;
  function watchKeys() {
    held.look();
    const triggers = inGame ? triggersNow() : [];
    if (!inGame || (!triggers.length && !watched.size && !quiet.size && !schedule.size && !Object.keys(actions).some((k) => k.startsWith("Alt+")))) return;
    const down = keyboard.down(), busy = expanding || Boolean(sender.running()), now = Date.now(), writing = watcher.typing(now);
    const hotkey = watcher.step(down, expanding ? [] : Object.keys(actions), { chatKey: settings.chatKey, sending: busy, now });
    if (watcher.typing(now) !== silent) { silent = !silent; hotkeys(); }
    if (triggers.length) {
      const done = typed.step(down, triggers, { opens: chatKeys(settings.chatKey).filter((k) => !writing || silentKey(k)), clicked: keyboard.clicked(), busy, unseen: !writing });
      if (done) return void replaceWord(done);
    }
    if (watched.has(hotkey) || byAltGr(hotkey, down)) actions[hotkey]?.();
  }
  /** `folder`: the set a bind is in; without it every bind that works now holds its key. `null`: no bind counts, only the program and the timers. */
  function takenKeys(except, folder) {
    const taken = { [settings.showKey]: T("показати або приховати планшет"), [settings.powerKey]: T("увімкнути або вимкнути біндер"), [settings.lawsKey]: T("відкрити закони в грі"), [settings.explainKey]: T("відкрити «Адвоката Бігля» в грі"), [settings.wheelKey]: T("відкрити колесо біндів"), [settings.setKey]: T("наступний профіль біндів"), [settings.finesKey]: T("відкрити калькулятор покарань у грі"), [settings.shiftKey]: T("почати або закінчити зміну"), [settings.shotKey]: T("знімок екрана після бінда"), [settings.recordKey]: T("запис після бінда") };
    for (const b of folder === undefined ? atWork() : folder === null ? [] : neighbours(mine(), folder)) if (b.hotkey && b.id !== except) taken[b.hotkey] = `«${b.title}»`;
    for (const t of mine().timers ?? []) if (t.hotkey && t.id !== except) taken[t.hotkey] = T`таймер «${t.title}»`;
    for (const t of mine().triggers ?? []) if (t.hotkey && t.id !== except) taken[t.hotkey] = T`тригер ${t.word}`;
    for (const c of mine().shift?.counters ?? []) if (c.hotkey && c.id !== except) taken[c.hotkey] = T`лічильник «${c.title}»`;
    delete taken[""]; delete taken[except];
    return taken;
  }
  function watchGame() {
    const now = keyboard.inGame();
    if (now) lastUse = Date.now();
    if (now === inGame) return;
    if (picture && !picture.glance) now ? overAll(picture.win) : picture.win.hide();
    inGame = now; watcher.reset(); silent = false; typed.reset(); hotkeys(); showTimers(); push();
  }

  /** Kept while the tablet is in front, so the person can read about it there. */
  let ownsScreen = false;
  function noteScreen() {
    if (!inGame) return;
    const now = keyboard.ownsScreen();
    if (now !== ownsScreen) { ownsScreen = now; if (now) sys("wholeScreen"); push(); }
  }
  let gameWas = false, rightsWas = false;
  function noteGame() {
    const now = keyboard.found(), rights = keyboard.needsAdmin();
    if (now !== gameWas) sys(now ? "gameOn" : "gameOff");
    if (gameWas && !now) screenDue = true;
    if (rights && !rightsWas) sys("rights");
    gameWas = now; rightsWas = rights; if (!now) ownsScreen = false; noteScreen();
  }

  /** Due at the start, after each game and when the person switches it on; waits until no game runs. */
  let screenDue = true, screenBusy = false;
  async function tidyScreen() {
    if (!screenDue || screenBusy || !settings.borderless || keyboard.found()) return;
    screenBusy = true;
    try {
      const list = await new Promise((yes, no) => execFile("tasklist", ["/FO", "CSV", "/NH"], { windowsHide: true, maxBuffer: 4e6 }, (e, out) => e ? no(e) : yes(out)));
      if (playing(list, settings.games) || !settings.borderless) return;
      screenDue = false;
      const { changed, failed } = await makeBorderless(app.getPath("documents"));
      if (changed) { sys("borderless"); note(T("У грі ввімкнено «Вікно без рамок», тож Dodatok буде видно поверх неї. Вимкнути це можна в налаштуваннях, «Клавіші та гра».")); }
      if (failed) sys("borderlessFailed", failed);
    } catch (e) { screenDue = false; sys("borderlessFailed", e.code ?? e.message); }
    finally { screenBusy = false; }
  }

  async function fire(id) {
    const bind = user && !frozen() && settings.on && mine().binds.find((b) => b.id === id);
    if (!bind) return;
    if (bind.image) return picture?.id === id ? hidePicture() : showPicture(bind);
    const empty = missing(bind.text, mine().profile);
    if (empty.length) { sys("bind", `«${bind.title}»: порожній профіль`); bindSound(false); }
    if (empty.length) return note(T`Заповніть у профілі: ${empty.map((name) => T(name === "жетон" ? "ідентифікаційний номер" : name)).join(", ")}.`, "error", "profile");
    if (keyboard.needsAdmin()) { bindSound(false); return note(T("Гру запущено від імені адміністратора, тому Windows не пропускає текст. Перезапустіть біндер так само."), "error", "settings"); }
    if (isStepped(bind) && walking(bind)) return stepOn(bind);
    if (sender.running() !== id && asks(bind.text)) return askFor(bind);
    await sendNow(bind);
  }
  /** `whole`: the text as it stands in the bind, before the answers were put in. */
  async function sendNow(bind, whole = bind.text) {
    const { id } = bind;
    if (isStepped(bind)) { walk = { id, text: whole, ready: bind.text, sum: bind.sum, at: 0, at_: Date.now(), of: steps(bind.text, mine().profile).filter((x) => x.say).length }; act("fire", `«${bind.title}», по рядку`); return stepOn(bind); }
    act(sender.running() === id ? "stop" : "fire", `«${bind.title}»${bind.hotkey ? `, клавіша ${bind.hotkey}` : ""}`);
    await sender.send(bind, mine().profile, settings);
  }

  // ---- Laws and rules
  let reading = Promise.resolve();
  /** The administrator asked everybody to read this book, and this computer has not done it yet. */
  const asked = (name) => { const at = user?.refresh?.[name]; return at && at !== books[name].library.data.asked ? at : 0; };
  /** The laws once a day, the rules once a week; when the forum did not open, again in half an hour. */
  const booksOnTime = () => { if (user?.admin) for (const [name, b] of Object.entries(books)) {
    const at = asked(name), due = (name === "rules" ? Laws.isWeekDue : Laws.isDue)(b.library.data.checkedAt);
    if ((at && at !== b.tried) || ((at || due) && Date.now() - b.lastTry > BOOK_AGAIN)) checkBook(name);
  } };
  /** The books are read one after another, so the forum gets one page at a time. */
  function checkBook(name, withPerson = false) {
    const book = Object.hasOwn(books, name) && books[name];
    if (!book || book.state.busy || !user?.admin) return;
    book.lastTry = Date.now(); book.tried = user.refresh?.[name];
    Object.assign(book.state, { busy: true, problem: "", done: 0, total: 0 }); push();
    reading = reading.then(() => readBook(name, book, withPerson)).catch((e) => console.error("book:", e));
  }
  async function readBook(name, { library, forum, state }, withPerson) {
    const news = [], called = name === "rules" ? "Правила сервера" : "Законодавча база";
    let ids = [], refused = [], missed = 0;
    const answers = user?.refresh?.[name];
    try {
      for await (const step of forum.read({ withPerson })) {
        if (step.list) { ids = step.list; refused = step.refused; state.total = ids.length; push(); continue; }
        state.done++;
        try { const what = Laws.put(library.data, step.topic); if (what) news.push([what, step.topic]); }
        catch (e) { missed++; console.error("law:", step.topic.title, e.message); }
        push();
      }
      for (const title of Laws.finish(library.data, ids, Date.now(), refused)) news.push(["gone", { title }]);
      if (missed) state.problem = "part";
      library.data.asked = answers;
      sys("forum", `${called}: тем ${ids.length}, змін ${news.length}${missed ? `, не прочитано ${missed}` : ""}`);
    } catch (e) { console.error(`${name}:`, e.message); state.problem = e instanceof NeedsPerson ? "person" : "offline"; sys("forumFailed", `${called}: ${state.problem === "person" ? "форум просить підтвердити, що це людина" : e.message}`); }
    library.save(); state.busy = false; fillBooks(); push();
    // What is new goes on to everybody at once.
    loreNow.again = true; loreNow.next = 0;
    if (news.length) announce(name, news);
  }
  function announce(name, news) {
    const one = name === "rules" ? { new: T("Нові правила"), changed: T("Змінилися правила"), gone: T("Правила прибрали з форуму") } : { new: T("Новий закон"), changed: T("Змінився закон"), gone: T("Закон прибрали з форуму") };
    const title = news.length === 1 ? one[news[0][0]] : name === "rules" ? T`Зміни в правилах сервера: ${news.length}` : T`Змінилися закони: ${news.length}`;
    const text = news.slice(0, 3).map(([, t]) => t.title).join(", ") + (news.length > 3 ? T(" та інші") : "");
    const go = news.length === 1 && news[0][1].id ? `${name}:${news[0][1].id}` : name;
    note(`${title}. ${text}`, "law", go);
    if (!settings.notifyLaws || !Notification.isSupported()) return;
    const n = new Notification({ title, body: text, icon: join(ROOT, "build/icon.png") });
    n.on("click", () => { show(); win.webContents.send("note", { go, open: true }); });
    n.show();
  }

  /** Read again only when the texts have changed: after the forum was read or the site sent newer ones. */
  let fines = null;
  function finesNow() {
    const topics = Object.values(books.laws.library.data.topics).filter((t) => t.now?.length), key = textPrint(topics.flatMap((t) => [t.title, ...t.now]));
    if (fines?.key !== key) fines = { key, ...readCodes(topics) };
    return { ...fines, checkedAt: books.laws.library.data.checkedAt };
  }

  // ---- The ready knowledge about laws and rules
  /** The books this person may open. */
  const openBooks = () => Object.fromEntries(Object.entries(books).filter(([name]) => user.admin || !user.closed?.includes(name)).map(([name, { library }]) => [name, library.data]));
  /** Takes the books and the newest ready answers from the site, at the start and then every ten minutes. */
  async function loreOnTime() {
    if (!user || frozen()) return;
    if (user.admin) teachLore().catch((e) => console.error("lore:", e));
    if (Date.now() - loreNow.asked < LORE_LOOK) return;
    loreNow.asked = Date.now(); await takeLore();
  }
  async function takeLore() {
    const r = await site.api(secretNow(), `lore?at=${lore.data.texts ? lore.data.at : 0}`);
    if (r.error) return;
    Object.assign(lore.data, { whole: r.whole === true, read: r.read ?? {} });
    if (Array.isArray(r.cards)) Object.assign(lore.data, { at: Number(r.at) || 0, cards: tidyCards(r.cards), texts: Array.isArray(r.texts) ? r.texts : [] }); lore.save(); fillBooks(); push();
  }
  /** Only the administrator's Dodatok reads the forum. Everybody else gets the books from the site, with the same marks for what has changed. */
  function fillBooks() {
    for (const [name, { state, library }] of Object.entries(books)) {
      const { data } = library, at = Number(lore.data.read?.[name]) || 0, topics = topicsOf(lore.data.texts, name);
      if (state.busy) continue;
      if (user?.admin || !lore.data.whole || !at || !topics.length) { if (Laws.lend(data, topics)) library.save(); continue; }
      if (data.site === lore.data.at && data.checkedAt === at) continue;
      const news = Laws.sync(data, topics, at); data.site = lore.data.at; library.save();
      if (news.length) announce(name, news);
    }
    readThere();
  }
  /** The administrator's Dodatok gives the site what is new in the books, one piece at a time, so that the AI writes ready answers. */
  async function teachLore() {
    if (loreNow.learning || Date.now() < loreNow.next || Object.values(books).some((b) => b.state.busy || !b.library.data.checkedAt)) return;
    loreNow.learning = true; loreNow.again = false; loreNow.next = Date.now() + LORE_AGAIN;
    const who = user.id;
    try {
      const pieces = piecesOf(openBooks()); if (!pieces.length) return;
      const plan = await site.api(secretNow(), "admin/lore/plan", "POST", { pieces: pieces.map(({ book, id, piece, print }) => ({ book, id, piece, print })), read: Object.fromEntries(Object.entries(books).map(([name, { library }]) => [name, library.data.checkedAt])) });
      if (plan.error || !Array.isArray(plan.missing)) return;
      Object.assign(loreNow, { total: pieces.length, done: pieces.length - plan.missing.length }); push();
      // First the texts, for everybody at once; the answers take longer.
      for (const n of plan.bare ?? []) {
        if (user?.id !== who || !user.admin) return;
        const r = await site.api(secretNow(), "admin/lore/text", "POST", pieces[n]); if (r.error) { sys("lore", r.error); break; }
      }
      let left = plan.left;
      // The rules of the server are few and asked about most, so they do not wait behind all the laws.
      for (const n of [...plan.missing].sort((a, b) => (pieces[b]?.book === "rules") - (pieces[a]?.book === "rules") || a - b)) {
        if (!left || loreNow.again || user?.id !== who || !user.admin) break;
        const r = await site.api(secretNow(), "admin/lore", "POST", pieces[n], 90_000);
        if (r.error) { sys("lore", r.error); break; }
        left = r.left; loreNow.done++; push();
        await sleep(LORE_GAP);
      }
      if (user?.id === who) await takeLore();
    } finally { loreNow.learning = false; }
  }

  // ---- The site
  const seal = (secret) => safeStorage.isEncryptionAvailable() ? safeStorage.encryptString(secret).toString("base64") : "";
  /** The key opens only for the Windows account that locked it, so a copied file connects nobody. */
  function secretNow() { try { return safeStorage.decryptString(Buffer.from(store.data.session.secret, "base64")); } catch { return ""; } }
  function leave() { walk = null; sender.stop(); schedule.stop(); hidePicture(); if (wheel) { clearInterval(wheel.timer); wheel = null; } wheelWin?.destroy(); wheelWin = null; timersWin?.destroy(); timersWin = null; hintsWin?.destroy(); hintsWin = null; timers.forget(); user = null; shots = new Map(); lawsWin?.destroy(); lawsWin = null; askWin?.destroy(); askWin = asking = null; store.data.session = null; offered = looked = null; store.save(); hotkeys(); push(); }
  /** Says it where the person will really see it: in the window, above the game, or through Windows. */
  function sayWhereSeen(text, go, clicked) {
    const way = wayToTell({ focused: win.isFocused(), inGame });
    if (way === "window") note(text, "info", go);
    else if (way === "game") tellInGame(text);
    else if (Notification.isSupported()) { const a = new Notification({ title: "Dodatok", body: text, icon: join(ROOT, "build/icon.png") }); a.on("click", () => { show(); clicked?.(); }); a.show(); }
  }
  /** An announcement of the administrator: it stands on the tablet until it is read, and Windows shows it once when the tablet is hidden. */
  function tell(before) {
    if (!frozen() && unheard(user.talk, mine().talkTold)) {
      mine().talkTold = user.talk.last; store.save();
      sayWhereSeen(T("Розробник відповів на вашу ідею."), "talk", () => { if (user?.talk) win.webContents.send("note", { open: true, go: "talk" }); });
    }
    const judged = frozen() ? [] : freshVerdicts(user.judged, mine().judgedTold);
    if (judged.length) {
      mine().judgedTold = judged.at(-1).at; store.save();
      sayWhereSeen(judged.map((s) => s.reason ? T`Профіль «${s.title}» не схвалено для магазину. Причина: ${s.reason}` : T`Профіль «${s.title}» схвалено. Він уже в магазині.`).join("\n"));
    }
    const { notice } = user;
    if (!notice || notice.id === before.notice?.id || !noticeOf(notice, mine()).notice || win.isVisible() || !Notification.isSupported()) return;
    const n = new Notification({ title: T("Оголошення Dodatok"), body: notice.text, icon: join(ROOT, "build/icon.png") });
    n.on("click", show); n.show();
  }
  function shut(reason) { leave(); note(T`Адміністратор закрив вам доступ до Dodatok.${reason ? T` Причина: ${reason}` : ""}`, "error"); }
  /** The break has begun or ended for this person: whatever was running stops, and the keys fall silent or work again. */
  function turnBreak() {
    if (frozen()) { sender.stop(); schedule.stop(); hidePicture(); closed.askClose(); if (wheel) { clearInterval(wheel.timer); wheel = null; } if (wheelWin && !wheelWin.isDestroyed()) wheelWin.hide(); if (lawsWin && !lawsWin.isDestroyed() && lawsWin.isVisible()) hideLaws(); }
    else if (!win.isVisible() && Notification.isSupported()) { const n = new Notification({ title: "Dodatok", body: T("Технічні роботи завершено. Dodatok знову працює."), icon: join(ROOT, "build/icon.png") }); n.on("click", show); n.show(); }
    hotkeys(true); showTimers(); sys("pause", frozen() ? "програму зупинено" : "програма знову працює");
  }
  async function confirmSession() {
    if (!user) return;
    const secret = secretNow();
    if (!secret) return leave();
    try {
      const now = await site.who(secret), before = user;
      if (!user) return;
      if (now?.blocked !== undefined) return shut(now.blocked);
      if (!now) { leave(); return note(T("Сайт більше не знає цього планшета. Увійдіть на сайті ще раз."), "error"); }
      if (JSON.stringify(now) !== JSON.stringify(user)) { user = store.data.session.user = now; store.save(); if (isFrozen(before) !== frozen()) turnBreak(); else hotkeys(); push(); booksOnTime(); }
      tell(before);
    } catch (e) { console.error("site:", e.message); /* Without the internet the person stays in. */ }
  }

  /** Words to the site, with a screenshot the person has chosen before. */
  async function withShot(path, text, shot) {
    let picture;
    if (shot) {
      const bytes = isPicture(shot) && pictures.read(shot), small = bytes && await forSite(bytes, shot.split(".")[1]);
      if (!small) return { error: T("Не вдалося відкрити це зображення. Збережіть його як PNG або JPG і спробуйте ще раз.") };
      picture = small.toString("base64");
    }
    return site.api(secretNow(), path, "POST", { text: String(text), ...(picture ? { picture } : {}) }, picture ? 90_000 : undefined);
  }

  // ---- What the tablet may ask for. Without a signed-in person only these work.
  const open = {
    state: () => snapshot(),
    hide, pin, hideLaws,
    quit: () => app.quit(),
    language(to) {
      if (!Object.hasOwn(LANGS, to) || to === settings.lang) return;
      settings.lang = to; setLang(to); store.save(); trayMenu();
      for (const w of windows()) w.webContents.reload();
    },
    async signIn() {
      signing?.abort();
      const secret = newSecret(), mineNow = signing = new AbortController();
      let door; push();
      try {
        door = await openDoor((ticket) => site.claim(secret, ticket));
        if (mineNow.signal.aborted) return;
        await shell.openExternal(site.page(secret, door.port));
        const who = await site.wait(secret, { signal: mineNow.signal });
        if (!who) return;
        if (who.blocked !== undefined) return shut(who.blocked);
        user = who; store.data.session = { user, secret: seal(secret) }; mine(); store.save(); hotkeys(); act("signIn"); show(); booksOnTime();
      } catch (e) { return { error: e.message }; }
      finally { door?.close(); if (signing === mineNow) signing = null; push(); }
    },
    cancelSignIn() { signing?.abort(); },
  };
  const closed = {
    support: () => { shell.openExternal(SUPPORT); },
    /** The page where Dodatok can be downloaded; its address is copied too, ready to be sent to a friend. */
    async invite() { act("invite", "Запросив друга"); await clipboard.writeText(site.invite); await shell.openExternal(site.invite); },
    async signOut() { const secret = secretNow(); act("signOut"); await Promise.race([journal.flush(), sleep(3000)]); leave(); if (secret) site.forget(secret); },
    power: () => power(),
    async fire(id) {
      if (sender.running() === id) return sender.stop();
      if (!settings.on) return { error: T("Біндер вимкнено. Увімкніть його кнопкою вгорі.") };
      const bind = mine().binds.find((b) => b.id === id);
      if (bind?.image) return picture?.id === id ? hidePicture() : showPicture(bind, !await keyboard.focusGame());
      if (!await keyboard.focusGame()) return { error: T("Гру не знайдено. Відкрийте Quant RP, а потім поверніться до планшета.") };
      await fire(id);
    },
    stop: () => sender.stop(),
    askClose() { if (!asking) return; asking = null; askWin?.hide(); push(); keyboard.focusGame(); },
    async askDone(picks, typed) {
      const bind = asking && mine().binds.find((b) => b.id === asking.id);
      asking = null; askWin?.hide(); push();
      if (!bind || !Array.isArray(picks)) return;
      if (!await keyboard.focusGame()) return note(T("Гру не знайдено. Відкрийте Quant RP, а потім поверніться до планшета."), "error");
      const words = Object.fromEntries(fieldsOf(bind.text).map((name, i) => [name, typed?.[i]]));
      await sendNow({ ...bind, text: putIn(choose(bind.text, picks.map(Number)), words), sum: Shift.sumIn(words) }, bind.text);
    },
    saveBind(input) {
      const me = mine(), { bind, error } = cleanBind(input, takenKeys(input.id, String(input.folder ?? "").trim()), settings.chatKey);
      if (error) return { error };
      if (bind.image && !pictures.has(bind.image)) return { error: T("Оберіть зображення.") };
      const flags = (on, name) => on ? [name] : [], marks = [...flags(input.wheel, "showInWheel"), ...flags(input.scheduled && !bind.image, "schedulable"), ...flags(input.shot && !bind.image, "screenshotAfterBind"), ...flags(input.record && !bind.image, "recordAfterBind"), ...flags(input.step && !bind.image, "stepByStep")];
      if (input.wheel && isOn(me, bind.folder) && working(me).filter((b) => b.id !== bind.id && b.flags?.includes("showInWheel")).length >= WHEEL_MOST) return { error: T`У колесі вже ${WHEEL_MOST} біндів. Приберіть звідти зайвий.` };
      if (marks.includes("schedulable") && unfit({ ...bind, flags: marks })) return { error: unfit({ ...bind, flags: marks }) };
      if (marks.includes("schedulable")) bind.every = minutes(input.every);
      schedule.stop(bind.id); hidePicture(bind.id);
      const at = me.binds.findIndex((b) => b.id === bind.id), fresh = Boolean(bind.folder) && !me.binds.some((b) => b.folder === bind.folder);
      if (at < 0) me.binds.push({ ...bind, id: randomUUID(), ...marks.length && { flags: marks } }); else {
        const { from, flags: old = [], link, image } = me.binds[at], flags = [...old.filter((f) => !["showInWheel", "schedulable", "screenshotAfterBind", "recordAfterBind", "stepByStep"].includes(f)), ...marks];
        me.binds[at] = { ...bind, from, ...flags.length && { flags }, ...image === bind.image && { link } };
      }
      if (input.count !== undefined) Shift.link(me, at < 0 ? me.binds.at(-1).id : bind.id, String(input.count));
      if (walk?.id === bind.id) walk = null;
      if (fresh && !isOn(me, "")) settle(me, [bind.folder]);
      wake(me); store.save(); hotkeys(true); push();
      return { fresh: fresh ? [bind.folder] : [], silent: !isOn(me, bind.folder) };
    },
    /** A key chosen right on the card of a bind; "" takes it away. */
    bindKey(id, hotkey) {
      const b = mine().binds.find((x) => x.id === id), key = hotkey ? knownHotkey(hotkey) : "";
      if (!b || (hotkey && !key)) return;
      if (opensChat(key, settings.chatKey)) return { error: T`Клавіша ${settings.chatKey} відкриває чат гри. Оберіть іншу.` };
      const by = key && takenKeys(id, b.folder)[key];
      if (by) return { error: T`Ця клавіша вже зайнята: ${by}.` };
      b.hotkey = key; store.save(); hotkeys(true); push();
    },
    /** Takes a picture of any format: as it is, or as Windows draws it. */
    async pictureKeep(bytes, name) {
      if (!(bytes instanceof Uint8Array)) return;
      if (bytes.byteLength > PICTURE_LIMIT) return { error: T("Зображення завелике. Оберіть файл до 25 МБ.") };
      try {
        const png = kindOf(bytes) ? null : await toPng(bytes, String(name)), id = pictures.put(png ?? bytes);
        return id ? { id } : { error: T("Не вдалося відкрити це зображення. Збережіть його як PNG або JPG і спробуйте ще раз.") };
      } catch (e) { console.error("picture:", e.message); return { error: T("Не вдалося зберегти зображення на диск.") }; }
    },
    /** The hint is as large as what it shows. `still`: while its left or upper side is pulled, the opposite one keeps its place. */
    hintsFit(width, height, still) {
      if (!hintsWin || hintsWin.isDestroyed() || !(width > 0 && height > 0)) return;
      const size = { width: Math.min(2400, Math.ceil(width)), height: Math.min(1600, Math.ceil(height)) };
      const real = scaled(size), [x, y] = hintsWin.getPosition(), [w, h] = hintsWin.getSize(), at = { x, y, ...placeOf("hintsPlace") }, { bounds: s } = screen.getDisplayNearestPoint(at);
      if (still?.right) at.x = x + w - real.width;
      if (still?.bottom) at.y = y + h - real.height;
      if (still?.right || still?.bottom) { store.data.hintsPlace = { x: at.x, y: at.y }; store.save(); }
      // A longer list by the edge moves in, and goes back to its place when it is short again.
      sizes.set(hintsWin, size); hintsWin.setResizable(true);
      hintsWin.setBounds({ x: Math.max(s.x, Math.min(at.x, s.x + s.width - real.width)), y: Math.max(s.y, Math.min(at.y, s.y + s.height - real.height)), ...real }); hintsWin.setResizable(false);
    },
    /** Turns a whole set on or off. */
    bindSet(folder, on) {
      const me = mine(), done = turnSet(me, String(folder), on === true);
      for (const b of me.binds) if (!isOn(me, b.folder)) { schedule.stop(b.id); hidePicture(b.id); }
      store.save(); hotkeys(true); push();
      return done;
    },
    /** Switches to one set: its keys work, all others fall silent; "" is all binds together. */
    bindOnly(folder) {
      const me = mine();
      if (!onlySet(me, String(folder))) return;
      for (const b of me.binds) if (!isOn(me, b.folder)) { schedule.stop(b.id); hidePicture(b.id); }
      store.save(); hotkeys(true); push();
      return { twice: clashes(me) };
    },
    bindEnter(id) { const b = mine().binds.find((x) => x.id === id); if (!b || b.image) return; b.enter = b.enter === false; if (!b.enter) schedule.stop(id); store.save(); push(); },
    bindMove(id, target) { const me = mine(); me.binds = placed(me.binds, id, target); store.save(); hotkeys(true); push(); },
    /** Leaves a copy of the set on the site under a short code. */
    setGive(folder) {
      const binds = packed(mine().binds, [String(folder)]);
      return binds.length ? site.api(secretNow(), "set", "POST", { title: String(folder), binds }) : { error: T("У цьому наборі немає текстових біндів.") };
    },
    async setTake(typed) {
      const code = readCode(typed);
      if (!code) return { error: T("Код має 8 літер і цифр. Перевірте, чи все скопійовано.") };
      const set = await site.api(secretNow(), `set/${code}`);
      if (set.error) return set;
      if (!Array.isArray(set.binds)) return { error: T("Набір не прочитано.") };
      looked = { ...set, id: `code:${code}` };
      return { ...looked, code: true };
    },
    deleteBind(id) { hidePicture(id); schedule.stop(id); if (sender.running() === id) sender.stop(); const me = mine(); if (walk?.id === id) walk = null; binBind(me, id); me.binds = me.binds.filter((b) => b.id !== id); wake(me); store.save(); hotkeys(true); push(); },
    bindsDrop(folder) {
      const gone = dropSet(mine(), String(folder ?? "")); binSet(mine(), String(folder ?? ""), gone);
      for (const { id } of gone) { hidePicture(id); schedule.stop(id); if (sender.running() === id) sender.stop(); }
      if (gone.length) { store.save(); hotkeys(true); push(); }
      return { gone: gone.length };
    },
    schedule(id) {
      const bind = mine().binds.find((b) => b.id === id);
      if (!bind) return;
      if (schedule.has(id)) { schedule.stop(id); return push(); }
      if (!settings.on) return { error: T("Біндер вимкнено. Увімкніть його кнопкою вгорі.") };
      const why = unfit(bind) || (missing(bind.text, mine().profile).length ? T("Заповніть профіль.") : "");
      if (why) return { error: why };
      schedule.start(id, bind.every); push();
    },
    scheduleStop() { schedule.stop(); push(); },
    choosing(on) { choosing = Boolean(on); hotkeys(true); },
    hotkey(codes, except, everywhere, folder) {
      if (everywhere === "chat") {
        const { hotkey, error } = hotkeyFrom(codes);
        return error ? { error } : isChatKey(hotkey) ? { hotkey } : { error: T("Для чату підійде одна літера, цифра чи символ.") };
      }
      const got = hotkeyFrom(codes, everywhere);
      if (opensChat(got.hotkey, settings.chatKey)) return { error: T`Клавіша ${settings.chatKey} відкриває чат гри. Оберіть іншу.` };
      const by = got.hotkey && takenKeys(except, typeof folder === "string" ? folder.trim() : undefined)[got.hotkey];
      return by ? { error: T`Ця клавіша вже зайнята: ${by}.` } : got;
    },
    async bindsSave(folder) {
      const text = toFile(mine().binds, folder, pictures);
      if (text.length > FILE_LIMIT) return { error: T("Зображень забагато для одного файлу. Збережіть категорії окремо.") };
      const { canceled, filePath } = await dialog.showSaveDialog(win, { title: T("Зберегти профіль біндів"), defaultPath: join(app.getPath("documents"), fileName(folder)), filters: setFiles("protocol") });
      if (canceled || !filePath) return { canceled: true };
      try { await writeFile(filePath, text); } catch (e) { console.error("bind file:", e.message); return { error: T("Не вдалося зберегти файл. Оберіть інше місце.") }; }
      return { name: basename(filePath) };
    },
    /** The laws and the rules in one file, for the developer alone. */
    async textsSave() {
      if (!user?.admin) return { error: T("Це може лише розробник.") };
      const text = textFile(Object.fromEntries(Object.entries(books).map(([name, { library }]) => [name, library.data])));
      if (!text) return { error: T("Текстів ще немає. Зачекайте, доки Dodatok прочитає форум.") };
      const { canceled, filePath } = await dialog.showSaveDialog(win, { title: T("Завантажити всі тексти"), defaultPath: join(app.getPath("downloads"), textName()), filters: [{ name: "TXT", extensions: ["txt"] }] });
      if (canceled || !filePath) return { canceled: true };
      try { await writeFile(filePath, text); } catch (e) { console.error("texts file:", e.message); return { error: T("Не вдалося зберегти файл. Оберіть інше місце.") }; }
      return { name: basename(filePath) };
    },
    async bindsLoad() {
      const { canceled, filePaths } = await dialog.showOpenDialog(win, { title: T("Завантажити профіль біндів"), properties: ["openFile"], filters: setFiles("protocol", "bb", "json") });
      if (canceled || !filePaths[0]) return { canceled: true };
      let text;
      try {
        if ((await stat(filePaths[0])).size > FILE_LIMIT) return { error: T("Файл завеликий для профілю біндів.") };
        text = await readFile(filePaths[0], "utf8");
      } catch (e) { console.error("bind file:", e.message); return { error: T("Не вдалося прочитати файл.") }; }
      const file = readBinds(text);
      if (file.error) return file;
      offered = { ...file, name: basename(filePaths[0]) };
      const items = preview(file.list);
      return { offer: { name: offered.name, items, far: Math.min(items.filter((b) => b.host).length, LINKS_MAX), left: file.left ?? [] } };
    },
    /** Adds the file the person has just looked through; its keys and the pictures from other sites only with their word. */
    async bindsAdd({ keys, links } = {}) {
      const file = offered;
      offered = null;
      if (!file) return { canceled: true };
      const { binds: list, bare } = vetted(file.list, keys === true), pictured = list.filter((b) => b?.link), failed = [];
      const near = pictured.filter((b) => b.link.startsWith("data:")), far = pictured.filter((b) => !b.link.startsWith("data:")), wanted = links === true ? far.slice(0, LINKS_MAX) : [];
      if (wanted.length) note(T`Завантажую зображення: ${wanted.length}`);
      await Promise.all([...near, ...wanted].map(async (b) => {
        const bytes = await download(b.link), kind = bytes && kindOf(bytes);
        if (!kind || (wanted.includes(b) && !LINK_KINDS.includes(kind))) return void failed.push(b.title);
        // As large as it was drawn, if the screen has the room: small print must stay readable.
        const image = nativeImage.createFromBuffer(bytes).getSize(), { bounds, scaleFactor } = screen.getPrimaryDisplay();
        Object.assign(b, { picture: bytes, scale: b.scale ?? (image.width ? Math.max(image.width / scaleFactor / bounds.width, image.height / scaleFactor / bounds.height) : 0.6) });
      }));
      if (!user) return { canceled: true };
      const me = mine(), { binds, ...done } = addBinds(list, me.binds, { pictures, takenIn: (folder) => takenKeys(undefined, !folder || me.binds.some((b) => b.folder === folder) ? folder : null), chatKey: settings.chatKey });
      const spokes = binds?.filter((b) => b.flags?.includes("showInWheel")).length ?? 0, unasked = far.length - wanted.length;
      Object.assign(done, { failed, bare, unasked, left: spokes > WHEEL_MOST ? [...file.left ?? [], T`у колесі лише перші ${WHEEL_MOST} біндів з ${spokes}`] : file.left });
      if (done.error) return failed.length ? { error: T`Не вдалося завантажити зображення: ${failed.join(", ")}.` } : unasked ? { error: T("У файлі лише зображення за посиланнями. Дозвольте їх завантажити.") } : done;
      const before = new Set(me.binds.map((b) => b.folder)), had = new Set(me.binds.map((b) => b.id));
      Shelf.adopt(me, Date.now()); Shelf.shelve(me, { id: `file:${file.name}`, title: file.name.replace(/\.[^.]+$/, ""), from: "file", binds: binds.filter((b) => !had.has(b.id)), at: Date.now(), more: true });
      me.binds = binds; done.fresh = done.folders.filter((f) => f && !before.has(f)); done.waiting = settle(me, done.fresh); store.save(); hotkeys(true); push();
      return done;
    },
    /** The folder of downloaded profiles: puts one to work, bringing its binds back if they were taken out. */
    shelfOn(id) {
      const me = mine(), had = new Set(me.binds.map((b) => b.folder)), done = Shelf.bringBack(me, String(id), (folder) => ({ ...takenKeys(undefined, had.has(folder) ? folder : null), [settings.chatKey]: T("чат гри") }));
      if (!done) return { error: T("Цього профілю вже немає в папці.") };
      Shelf.workWith(me, done.folders);
      for (const b of me.binds) if (!isOn(me, b.folder)) { schedule.stop(b.id); hidePicture(b.id); }
      store.save(); hotkeys(true); push();
      return done;
    },
    /** Takes its binds out of the binder; the folder keeps them as they are now. */
    shelfOff(id) {
      const me = mine(), gone = Shelf.takeOut(me, String(id));
      for (const one of gone) { schedule.stop(one); hidePicture(one); if (sender.running() === one) sender.stop(); }
      wake(me); store.save(); hotkeys(true); push();
      return { gone: gone.length };
    },
    shelfDrop(id) { Shelf.discard(mine(), String(id)); store.save(); push(); },
    /** A category the person made or loaded before there was a folder. */
    shelfKeep(folder) {
      const me = mine(), binds = me.binds.filter((b) => b.folder === String(folder));
      if (!folder || !binds.length) return;
      Shelf.shelve(me, { id: `own:${folder}`, title: folder, from: "own", binds, at: Date.now() }); store.save(); push();
    },
    shop: () => site.api(secretNow(), "shop"),
    async shopSet(id) { const set = await site.api(secretNow(), `shop/${Number(id)}`); looked = set.error ? null : { ...set, id: Number(id) }; return set; },
    /** Installs exactly what the person looked through, even if its author has changed it since. */
    async shopInstall(id, keys) {
      if (String(looked?.id) !== String(id)) return { error: T("Відкрийте профіль ще раз.") };
      const secret = secretNow(), { binds: list, bare } = vetted(looked.binds, keys === true);
      const me = mine(), { binds, ...done } = install(me.binds, { ...looked, binds: list }, { taken: takenKeys(undefined, null), chatKey: settings.chatKey });
      done.fresh = me.binds.some((b) => b.folder === done.folder) ? [] : [done.folder];
      Shelf.adopt(me, Date.now()); Shelf.shelve(me, { id: `shop:${looked.id}`, title: looked.title || done.folder, from: typeof looked.id === "number" ? "shop" : "code", binds: binds.filter((b) => b.from === looked.id), at: Date.now() });
      me.binds = binds; done.waiting = settle(me, isOn(me, "") ? [done.folder] : done.fresh); wake(me); store.save(); hotkeys(true); push();
      if (typeof looked.id === "number") site.api(secret, `shop/${Number(id)}/take`, "POST");
      return { ...done, bare };
    },
    shopUninstall(id) { const me = mine(); me.binds = me.binds.filter((b) => b.from !== id); wake(me); store.save(); hotkeys(true); push(); },
    shopShare: ({ id, faction, title, about, folders }) => site.api(secretNow(), "shop", "POST", { id: id || undefined, faction, title, about, binds: packed(mine().binds, folders) }),
    shopDelete: (id) => site.api(secretNow(), `shop/${Number(id)}`, "DELETE"),
    idea: (text, shot) => withShot("idea", text, shot),
    async rate(score, text) {
      const who = user.id, r = await site.api(secretNow(), "rating", "POST", { score: Number(score), text: String(text ?? "") });
      if (r.error || user?.id !== who) return r;
      Rating.rated(mine()); user = store.data.session.user = { ...user, rated: true }; store.save(); push(); return r;
    },
    rateLater() { Rating.putOff(mine()); store.save(); push(); },
    async ratesSeen(until) {
      const r = await site.api(secretNow(), "admin/ratings/seen", "POST", { until: Number(until) || 0 });
      if (!r.error && user?.admin && user.rates) confirmSession();
      return r;
    },
    /** The person's open talks about their ideas. When all are ended, the lamp goes out at once. */
    async talks() {
      const r = await site.api(secretNow(), "talk");
      if (user && Array.isArray(r.talks)) {
        const { talk, ...rest } = user, now = r.talks.length ? { open: r.talks.length, fresh: 0 } : undefined;
        if (talk?.open !== now?.open || talk?.fresh !== now?.fresh) { user = store.data.session.user = now ? { ...rest, talk: now } : rest; store.save(); push(); }
      }
      return r;
    },
    talkSay: (id, text, shot) => withShot(`talk/${Number(id)}`, text, shot),
    async ideaTalk(id) { const r = await site.api(secretNow(), `admin/talk/${Number(id)}`); if (!r.error && user?.ideas > 0) confirmSession(); return r; },
    ideaSay: (id, text, shot) => withShot(`admin/talk/${Number(id)}`, text, shot),
    ideaEnd: (id) => site.api(secretNow(), `admin/talk/${Number(id)}/end`, "POST", {}),
    openLink(url) { const safe = safeLink(url); if (safe) shell.openExternal(safe); },
    // The site itself checks that only the administrator gets these.
    async desk() {
      const got = await site.api(secretNow(), "admin");
      if (user?.admin && Number.isInteger(got.waiting) && got.waiting !== user.ideas) { user = store.data.session.user = { ...user, ideas: got.waiting }; store.save(); push(); }
      return got;
    },
    block: (who, reason) => site.api(secretNow(), "admin/block", "POST", { who: String(who), reason: String(reason) }),
    async hideNews(version) {
      const r = await site.api(secretNow(), `admin/news/${encodeURIComponent(version)}`, "DELETE");
      if (r.error || !user) return r;
      user = store.data.session.user = { ...user, hidden: [...new Set([...(user.hidden ?? []), String(version)])] }; store.save(); push();
      return r;
    },
    async refreshAll(name) {
      const r = await site.api(secretNow(), `admin/refresh/${encodeURIComponent(name)}`, "POST", {});
      if (!r.error) { await confirmSession(); booksOnTime(); }
      return r;
    },
    /** The administrator's rights open on this computer after the code. It goes only to the site and is kept nowhere. */
    async adminCode(code) { const r = await site.api(secretNow(), "code", "POST", { code: String(code) }); if (!r.error) await confirmSession(); return r; },
    lesson() { act("lesson", "Відкрив відеоурок"); return shell.openExternal(`${site.home}#lesson`); },
    adminSite: () => shell.openExternal(site.home),
    readNotice(id) { Object.assign(mine(), { noticeRead: Number(id), noticeAt: Date.now() }); store.save(); push(); },
    async closeSection(id, closed) {
      const r = await site.api(secretNow(), `admin/section/${encodeURIComponent(id)}`, "POST", { closed: closed === true });
      if (!r.error) await confirmSession();
      return r;
    },
    async noticeSend(text) { const r = await site.api(secretNow(), "admin/notice", "POST", { text: String(text) }); if (!r.error) await confirmSession(); return r; },
    async noticeDrop(id) { const r = await site.api(secretNow(), `admin/notice/${Number(id)}`, "DELETE"); if (!r.error) await confirmSession(); return r; },
    /** Stops the program for everybody but the testers, or lets it go on. */
    async pause(on) { const r = await site.api(secretNow(), "admin/break", "POST", { on: on === true }); if (!r.error) await confirmSession(); return r; },
    testersAdd: (names) => site.api(secretNow(), "admin/testers", "POST", { names: String(names).slice(0, 8000) }),
    testerDrop: (name) => site.api(secretNow(), `admin/testers/${encodeURIComponent(name)}`, "DELETE"),
    kick: (id) => site.api(secretNow(), `admin/kick/${encodeURIComponent(id)}`, "POST", {}),
    /** Opens the person in Discord: the program if there is one, or the browser. */
    async discord(id) {
      if (!/^\d{17,20}$/.test(id)) return;
      try { await shell.openExternal(`discord://-/users/${id}`); } catch { await shell.openExternal(`https://discord.com/users/${id}`); }
    },
    unblock: (id) => site.api(secretNow(), `admin/block/${encodeURIComponent(id)}`, "DELETE"),
    async setsQueue() {
      const got = await site.api(secretNow(), "admin/shop");
      if (user?.admin && Number.isInteger(got.total) && got.total !== user.sets) { user = store.data.session.user = { ...user, sets: got.total }; store.save(); push(); }
      return got;
    },
    setJudge: (id, { ok, reason, at }) => site.api(secretNow(), `admin/shop/${Number(id)}`, "POST", { ok: ok === true, reason: String(reason ?? ""), at: Number(at) }),
    ideaDone: (id, done) => site.api(secretNow(), `admin/idea/${Number(id)}`, "POST", { done: done === true }),
    ideaDrop: (id) => site.api(secretNow(), `admin/idea/${Number(id)}`, "DELETE"),
    saveProfile(p) {
      mine().profile = Object.fromEntries(["name", "badge"].map((k) => [k, String(p[k] ?? "").trim().slice(0, 60)]));
      store.save(); push();
    },
    /** Shows the windows in streams, recordings and screenshots, or hides them there again. */
    stream() { const on = !inStream(); if (keepsStream()) { store.data.inStream = on; store.save(); } else streamed = on ? user.id : ""; push(); act("stream", inStream() ? "видно" : "приховано"); },
    set(key, value) {
      if (key in LIMITS) { const [min, max] = LIMITS[key]; if (!Number.isFinite(value)) return; settings[key] = Math.min(max, Math.max(min, value)); }
      else if (key === "look" || key in PLAIN) {
        const kept = interfaceValue(key, value);
        if (kept === undefined) return;
        if (key === "look") wear(settings, kept); else settings[key] = kept;
      }
      else if (key === "order" || key === "tiles") { if (!Array.isArray(value) || value.length > 20 || !value.every((v) => typeof v === "string" && /^[a-z]{1,20}$/.test(v))) return; settings[key] = value; }
      else if (["notifyLaws", "timerSound", "bindSound", "hints", "hintsFrame", "winter", "borderless", "shiftShow"].includes(key)) { settings[key] = Boolean(value); if (key === "shiftShow") showTimers(); if (key === "borderless") { screenDue = settings.borderless; tidyScreen(); } }
      else if (key === "paper") { if (value !== "" && !pictures.has(value)) return; settings.paper = value; }
      else if (key === "timerPlace") { if (!TIMER_PLACES.includes(value)) return; settings.timerPlace = value; placeTimers(); }
      else if (key === "chatKey") { if (!isChatKey(value)) return { error: T("Для чату підійде одна літера, цифра чи символ.") }; const by = Object.entries(takenKeys()).find(([k]) => opensChat(k, value))?.[1]; if (by) return { error: T`Ця клавіша вже зайнята: ${by}.` }; const b = mine().binds.find((x) => opensChat(x.hotkey, value)); if (b) return { error: T`Цю клавішу вже має бінд «${b.title}».` }; settings.chatKey = value; }
      else if (["showKey", "powerKey", "lawsKey", "explainKey", "wheelKey", "setKey", "shotKey", "recordKey", "finesKey", "shiftKey"].includes(key)) {
        if (!value && key === "showKey") return;
        const by = value && takenKeys(settings[key])[value];
        if (by) return { error: T`Ця клавіша вже зайнята: ${by}.` };
        settings[key] = String(value);
      } else return;
      store.save(); hotkeys(true); trayMenu();
      if (key === "size") resize();
      if (key === "opacity") fade();
      push();
    },
    keepInterface(name) {
      const kept = keepInterface(settings, name);
      if (!kept) return { error: T("Збережено вже 12 інтерфейсів. Видаліть зайвий.") };
      store.save(); push();
      return { name: kept };
    },
    useInterface(name) { if (useInterface(settings, name)) { store.save(); resize(); fade(); push(); } },
    dropInterface(name) { settings.saved = (settings.saved ?? []).filter((s) => s.name !== name); store.save(); push(); },
    plainInterface() {
      const sizes = Object.fromEntries(SIZES.map((k) => [k, DEFAULTS[k]]));
      Object.assign(settings, PLAIN, settings.look === DEFAULTS.look && { corners: DEFAULTS.corners }, { ...sizes, paper: "", paperDim: DEFAULTS.paperDim });
      store.save(); resize(); fade(); push();
    },
    /** Remembers whichever program the person switches to in the next seconds. */
    async addGame() {
      const own = keyboard.frontName();
      for (let i = 0; i < 40; i++) {
        await sleep(250);
        const name = keyboard.frontName();
        if (!name || name === own || /^(explorer|searchhost|shellexperiencehost)\.exe$/i.test(name)) continue;
        if (!settings.games.some((g) => g.toLowerCase() === name.toLowerCase())) settings.games.push(name);
        store.save(); push();
        return { name };
      }
      return { error: T("Нічого не вибрано. Натисніть ще раз і за 10 секунд перейдіть у вікно гри.") };
    },
    removeGame(name) { settings.games = settings.games.filter((g) => g !== name); store.save(); push(); },
    asAdmin() {
      app.releaseSingleInstanceLock();
      // The new one reads the file while this one is still closing: it has to find everything there, and nobody writes over it later.
      store.data.awake = false; store.save(); sys("stop"); journal.save();
      execFile("powershell.exe", ["-NoProfile", "-Command", "Start-Process -FilePath $env:BINDER_EXE -Verb RunAs"], { env: { ...process.env, BINDER_EXE: process.execPath }, windowsHide: true }, (e) => {
        if (!e) { handed = true; return app.quit(); }
        store.data.awake = true; store.save(); app.requestSingleInstanceLock(); note(T("Windows не дала дозволу. Біндер працює, як і раніше."), "error");
      });
    },
    timerSave(input) {
      const me = mine(), all = me.timers ??= [], old = all.find((t) => t.id === input?.id), { timer, error } = cleanTimer(input, takenKeys(old?.id));
      if (error) return { error };
      if (opensChat(timer.hotkey, settings.chatKey)) return { error: T`Клавіша ${settings.chatKey} відкриває чат гри. Оберіть іншу.` };
      if (!old && all.length >= TIMERS_MAX) return { error: T`Таймерів уже ${TIMERS_MAX}. Видаліть зайвий.` };
      if (old) Object.assign(old, timer); else all.push({ ...timer, id: randomUUID() });
      store.save(); hotkeys(true); push();
    },
    timerDrop(id) { const me = mine(); me.timers = (me.timers ?? []).filter((t) => t.id !== id); store.save(); hotkeys(true); showTimers(); push(); },
    timer: (id) => timers.toggle(id),
    triggerSave(input) {
      const me = mine(), all = me.triggers ??= [], old = all.find((t) => t.id === input?.id), { trigger, error } = cleanTrigger(input, all.filter((t) => t !== old));
      if (error) return { error };
      if (!old && all.length >= TRIGGERS_MAX) return { error: T`Тригерів уже ${TRIGGERS_MAX}. Видаліть зайвий.` };
      if (old) Object.assign(old, trigger); else all.push({ ...trigger, id: randomUUID() });
      tidyMute(me); typed.reset(); store.save(); hotkeys(true); push();
    },
    triggersDrop(group) {
      const me = mine(), all = me.triggers ?? [], left = all.filter((t) => !group || t.group !== String(group));
      if (left.length < all.length) { me.triggers = left; tidyMute(me); store.save(); hotkeys(true); push(); }
      return { gone: all.length - left.length };
    },
    triggerDrop(id) { const me = mine(); me.triggers = (me.triggers ?? []).filter((t) => t.id !== id); tidyMute(me); store.save(); hotkeys(true); push(); },
    /** Turns a group of triggers on or off, words and keys alike. */
    triggersTurn(group, on) { if (turnGroup(mine(), String(group), on === true)) { typed.reset(); store.save(); hotkeys(true); push(); } },
    /** The key that sends a trigger without its word; "" takes it away. */
    triggerKey(id, hotkey) {
      const me = mine(), t = (me.triggers ?? []).find((x) => x.id === id), key = hotkey ? knownHotkey(hotkey) : "";
      if (!t || (hotkey && !key)) return;
      if (opensChat(key, settings.chatKey)) return { error: T`Клавіша ${settings.chatKey} відкриває чат гри. Оберіть іншу.` };
      // Of any set, also one that rests now: it would take the key when it is switched on.
      const by = key && (takenKeys(id)[key] ?? me.binds.filter((b) => b.hotkey === key).map((b) => `«${b.title}»`)[0]);
      if (by) return { error: T`Ця клавіша вже зайнята: ${by}.` };
      t.hotkey = key; store.save(); hotkeys(true); push();
    },
    /** Saved as it is written. Returns the id: a new note gets one with its first letter. */
    noteSave(id, text) {
      const me = mine(), all = me.notes ??= [], old = all.find((n) => n.id === id), now = { text: String(text ?? "").slice(0, NOTE_MAX), at: Date.now() };
      if (!old && all.length >= NOTES_MAX) return { error: T`Нотаток уже ${NOTES_MAX}. Видаліть зайві.` };
      const n = old ?? { id: randomUUID() }; Object.assign(n, now); if (!old) all.push(n);
      store.save(); push(); return { id: n.id };
    },
    noteDrop(id) { const me = mine(); binNote(me, id); me.notes = (me.notes ?? []).filter((n) => n.id !== id); store.save(); push(); },
    star(book, id, text) {
      if (!Object.hasOwn(books, book)) return;
      const me = mine(), all = me.stars ??= [], one = { book, id: String(id), text: String(text).slice(0, STAR_MAX) }, at = all.findIndex((s) => s.book === one.book && s.id === one.id && s.text === one.text);
      if (at < 0 && all.length >= STARS_MAX) return { error: T`В обраному вже ${STARS_MAX} пунктів. Приберіть зайві.` };
      if (at < 0) all.push(one); else all.splice(at, 1);
      store.save(); push(); return { stars: all };
    },
    /** Begins a bind that goes line by line from its first line again. */
    stepReset() { if (!walk?.busy) { walk = null; push(); } },
    binBack(id) {
      const me = mine(), done = takeBack(me, String(id), { notesMax: NOTES_MAX, busy: (key, folder) => opensChat(key, settings.chatKey) || Boolean(takenKeys(undefined, !folder || me.binds.some((b) => b.folder === folder) ? folder : null)[key]) });
      if (!done) return { error: T("Цього в кошику вже немає.") };
      if (done.full) return { error: T`Нотаток уже ${NOTES_MAX}. Видаліть зайві.` };
      if (done.fresh) done.waiting = settle(me, [done.fresh]).length > 0;
      store.save(); hotkeys(true); push(); return done;
    },
    binDrop(id) { emptyBin(mine(), String(id)); store.save(); push(); },
    binEmpty() { emptyBin(mine()); store.save(); push(); },
    shiftTurn() { turnShift(); },
    shiftAdd(id, by) { const me = mine(); if (by > 0 ? Shift.count(me, String(id)) : Shift.undo(me, String(id))) { store.save(); push(); } },
    shiftUndo() { if (Shift.undo(mine())) { store.save(); push(); } },
    counterSave(input) {
      const s = Shift.shiftOf(mine()), old = s.counters.find((c) => c.id === input?.id), { counter, error } = Shift.cleanCounter(input, takenKeys(old?.id));
      if (error) return { error };
      if (opensChat(counter.hotkey, settings.chatKey)) return { error: T`Клавіша ${settings.chatKey} відкриває чат гри. Оберіть іншу.` };
      if (!old && s.counters.filter((c) => !c.gone).length >= Shift.COUNTERS_MAX) return { error: T`Лічильників уже ${Shift.COUNTERS_MAX}. Видаліть зайвий.` };
      if (old) Object.assign(old, counter); else s.counters.push({ id: randomUUID(), ...counter });
      store.save(); hotkeys(true); push();
    },
    counterDrop(id) { Shift.dropCounter(mine(), String(id)); store.save(); hotkeys(true); push(); },
    shiftText(text) { Shift.shiftOf(mine()).text = String(text ?? "").slice(0, Shift.TEMPLATE_MAX); store.save(); push(); },
    shiftDrop(id) { const s = Shift.shiftOf(mine()); s.done = s.done.filter((d) => d.id !== id); store.save(); push(); },
    copyText: (text) => clipboard.writeText(String(text).slice(0, 20_000)),
    /** The articles with penalties, read from the laws as they stand now. */
    fines: () => finesNow(),
    async finesSend(ids, how) {
      const total = totalOf(finesNow(), Array.isArray(ids) ? ids.map(String) : [], how ?? {}), id = "fines";
      if (sender.running() === id) return sender.stop();
      if (!total.chosen.length) return { error: T("Спершу оберіть статтю.") };
      if (!settings.on) return { error: T("Біндер вимкнено. Увімкніть його кнопкою вгорі.") };
      if (!await keyboard.focusGame()) return { error: T("Гру не знайдено. Відкрийте Quant RP, а потім поверніться до планшета.") };
      if (keyboard.needsAdmin()) return { error: T("Гру запущено від імені адміністратора, тому Windows не пропускає текст. Перезапустіть біндер так само.") };
      // A long list of articles is cut into messages like an article itself; only the first line is a command, and it is ours.
      const [first, ...rest] = linesOf(total), said = messagesOf(rest.join(" "));
      if (!said) return { error: T("Забагато статей для чату. Приберіть зайві.") };
      if (lawsWin && !lawsWin.isDestroyed() && lawsWin.isVisible()) lawsWin.hide();
      act("finesSend"); await sender.send({ id, title: "", text: [first, ...said].join("\n"), hotkey: "", enter: true }, {}, settings);
    },
    async lawSend(_book, _id, text) {
      const say = messagesOf(text), id = `law:${say?.[0] ?? ""}`;
      if (sender.running() === id) return sender.stop();
      if (!say) return { error: T`Пункт задовгий для чату: понад ${PIECES_MAX} повідомлень. Скопіюйте потрібну частину.` };
      if (!say.length) return;
      if (!settings.on) return { error: T("Біндер вимкнено. Увімкніть його кнопкою вгорі.") };
      if (!await keyboard.focusGame()) return { error: T("Гру не знайдено. Відкрийте Quant RP, а потім поверніться до планшета.") };
      if (keyboard.needsAdmin()) return { error: T("Гру запущено від імені адміністратора, тому Windows не пропускає текст. Перезапустіть біндер так само.") };
      await sender.send({ id, title: "", text: say.join("\n"), hotkey: "", enter: true }, {}, settings);
    },
    async cloudOn() { mine().cloud = { on: true, ...user.copy && { newer: user.copy } }; mine().cloudAsked = true; store.save(); push(); await saveCopy(); },
    async cloudTake() {
      const who = user.id, r = await site.api(secretNow(), "copy");
      if (r.error || user?.id !== who) return r;
      const me = mine();
      if (!r.at) { me.cloud = { on: true }; store.save(); push(); return { error: T("Копії в хмарі вже немає.") }; }
      sender.stop(); schedule.stop(); hidePicture();
      if (!takeCopy(me, settings, r.data)) return { error: T("Копію не вдалося прочитати. Ваші дані лишилися, як були.") };
      me.cloudAsked = true; const last = copyOf(me, settings); me.cloud = { on: true, base: r.at, at: r.at, last, print: printOf(last) };
      readThere(); renewed();
    },
    async cloudMine() { const { cloud } = mine(); if (!cloud?.newer) return; cloud.base = cloud.newer; delete cloud.newer; store.save(); push(); await saveCopy(); },
    async cloudOff() { const who = user.id, r = await site.api(secretNow(), "copy", "DELETE"); if (r.error) return r; if (user?.id === who) { mine().cloud = null; delete user.copy; store.save(); push(); } },
    /** Asks what the laws and rules say about something told in a person's own words. The question is kept only on this computer. */
    async explain(text) {
      const who = user.id, me = mine(), question = String(text ?? "").trim().slice(0, 1000);
      if (question.length < 5) return { error: T("Опишіть подію або питання.") };
      if (explaining) return { error: T("«Адвокат Бігль» ще відповідає на попереднє питання.") };
      const bare = () => !Object.values(openBooks()).some((b) => Object.values(b.topics).some((t) => t.now.length));
      if (!Object.keys(openBooks()).length) return { error: T("Розділи із законами й правилами зараз закрито, тож «Адвокату Біглю» нема на що спиратися.") };
      if (bare()) { await takeLore(); if (user?.id !== who) return; }
      if (bare()) return { error: T("Закони й правила ще завантажуються із сайту. Спробуйте за кілька хвилин.") };
      const parts = partsFor(openBooks(), question);
      if (!parts.length) return { error: T("У законах і правилах не знайдено нічого схожого. Опишіть подію іншими словами.") };
      explaining = { who, question }; push();
      try {
        const r = await site.api(secretNow(), "explain", "POST", { question, parts: parts.map(({ book, title, text }) => ({ title: `${book === "rules" ? "Правила сервера" : "Закон"}. ${title}`, text })) }, 150_000);
        if (r.error) return r;
        const answer = answerOf(r, parts);
        if (!answer) return { error: T("«Адвокат Бігль» відповів нерозбірливо. Спробуйте ще раз або опишіть інакше.") };
        me.asked = [{ key: randomUUID(), at: Date.now(), question, ...answer }, ...me.asked ?? []].slice(0, ASKED_MAX); store.save();
        return { left: Number(r.left) || 0 };
      } finally { explaining = null; push(); }
    },
    /** The ready answers for what is being typed. Nothing leaves this computer. */
    ready: (text) => user ? readyFor(cardsIn(lore.data.cards, openBooks()), String(text ?? "").slice(0, 1000)) : [],
    explainDrop(id) { const me = mine(); me.asked = (me.asked ?? []).filter((a) => a.key !== id); store.save(); push(); },
    /** Locks the settings, binds and profile with a new key and leaves them on the site. An earlier key stops working. */
    async keyMake() {
      const who = user.id, me = mine(), key = newKey(), r = await site.api(secretNow(), "key", "POST", { id: nameOf(key), data: lock(key, packOf(me, settings)) });
      if (r.error || user?.id !== who) return r;
      lastKey = { key, who }; me.keyUntil = r.until; store.save(); push();
      return { key };
    },
    async keyCopy() { if (lastKey?.who === user.id) await clipboard.writeText(lastKey.key); },
    async keyDrop() { const who = user.id, r = await site.api(secretNow(), "key", "DELETE"); if (r.error || user?.id !== who) return r; lastKey = null; delete mine().keyUntil; store.save(); push(); },
    /** Opens what a key holds. Nothing changes yet. */
    async keyOpen(typed) {
      brought = null;
      const who = user.id, key = readKey(typed);
      if (!key) return { error: T("Ключ має 20 літер і цифр. Перевірте, чи скопійовано його повністю.") };
      const r = await site.api(secretNow(), `key/${nameOf(key)}`);
      if (r.error || user?.id !== who) return r;
      const pack = unlock(key, r.data);
      if (pack?.v !== 1 || !Array.isArray(pack.binds)) return { error: T("Дані за цим ключем не вдалося прочитати.") };
      brought = { pack, who, own: r.own === true };
      return { offer: { own: brought.own, name: String(r.name ?? ""), at: Number(r.at), items: preview(pack.binds) } };
    },
    /** Puts the chosen parts in place of what is here and remembers what was, for one step back. */
    keyTake(parts) {
      const me = mine(), before = packOf(me, settings);
      if (brought?.who !== user.id) return { error: T("Впишіть ключ ще раз.") };
      sender.stop(); schedule.stop(); hidePicture();
      if (!takePack(me, settings, brought.pack, { binds: parts?.binds === true, profile: parts?.profile === true, settings: parts?.settings === true }, brought.own)) return { error: T("Дані за цим ключем не вдалося прочитати.") };
      brought = null; me.before = before; renewed();
    },
    keyBack() {
      const me = mine();
      if (!me.before) return;
      sender.stop(); schedule.stop(); hidePicture();
      takePack(me, settings, me.before, { binds: true, profile: true, settings: true }); delete me.before; renewed();
    },
    cloudTold() { const me = mine(); if (me.cloudTold || !cloudByDefault(me, user.copy)) return; me.cloudTold = Date.now(); store.save(); },
    cloudLater() { mine().cloudAsked = true; store.save(); push(); },
    readNews() { mine().newsRead = NEWS[0].version; store.save(); push(); },
    checkBook: (name, withPerson) => checkBook(name, withPerson === true),
    law: (name, id) => Laws.read(books[name].library.data, id),
    searchLaws: (name, q) => Laws.search(books[name].library.data, String(q).slice(0, 200)),
    acknowledgeAll(name) { const { library } = books[name]; haveRead(name, Object.values(library.data.topics).filter((t) => t.changedAt).map((t) => t.id)); const count = Laws.acknowledgeAll(library.data); if (count) { library.save(); push(); } return { count }; },
    acknowledge(name, id) { const { library } = books[name]; haveRead(name, [id]); Laws.acknowledge(library.data, id); library.save(); push(); },
    openLaw(name, id) { const url = books[name].library.data.topics[id]?.url; if (url?.startsWith(`${new URL(LAWS_URL).origin}/`)) shell.openExternal(url); },
    update: () => updates.install(),
    checkUpdate: () => updates.check(),
    /** Where the person is: the section, the category, the open law, a half-written bind. The next start begins there. */
    view(which, what) { if (!["main", "laws"].includes(which) || JSON.stringify(what ?? null).length > 20_000) return; const me = mine(); for (const [code, detail] of movesOf(me.view?.[which], what, titleOf)) act(code, detail); if (which === "laws") shownThere = ["explain", "fines"].includes(what?.page) ? what.page : "laws"; me.view = { ...me.view, [which]: what }; store.save(); },
    log: (kind, q, before, type) => site.api(secretNow(), `admin/log?${new URLSearchParams({ kind: String(kind), q: String(q), before: String(before ?? ""), type: String(type ?? "") })}`),
  };
  ipcMain.handle("call", async (event, name, ...args) => {
    if (!windows().some((w) => w.webContents === event.sender)) return;
    lastUse = Date.now();
    const run = Object.hasOwn(open, name) ? open[name] : user && Object.hasOwn(closed, name) && (!frozen() || DURING_BREAK.has(name)) ? closed[name] : null;
    if (!run) return;
    const what = actOf(name, args, { binds: user ? mine().binds : [], titleOf });
    if (Array.isArray(what) && name === "quit") act(...what);
    const result = await run(...args);
    if (what && result?.error) sys("refused", `${name}: ${result.error}`);
    else if (what && !result?.canceled && name !== "quit") act(...(typeof what === "function" ? what(result) : what));
    return result;
  });

  let updateWas = "none";
  function noteUpdate() {
    const { status, version } = updates?.state ?? {};
    if (status && status !== updateWas && status !== "failed") { updateWas = status; sys("update", { latest: "найновіша версія", loading: `завантажується ${version}`, ready: `${version} готова до встановлення` }[status]); }
    push();
  }
  const updates = startUpdates({
    packaged: app.isPackaged, elevated: keyboard.elevated, busyAt: () => lastUse, onState: noteUpdate,
    beforeInstall() { quitting = true; store.data.hiddenOnce = !win.isVisible(); store.save(); },
  });
  const hidden = store.data.hiddenOnce; delete store.data.hiddenOnce;
  tray = new Tray(nativeImage.createFromPath(join(ROOT, "build/icon.png")).resize({ width: 32, height: 32 }));
  tray.setToolTip("Dodatok"); tray.on("click", toggle); trayMenu();
  createWindow(hidden);
  app.on("second-instance", show);
  app.on("before-quit", () => { quitting = true; });
  app.on("will-quit", () => { globalShortcut.unregisterAll(); if (handed) return; sys("stop"); journal.save(); store.data.awake = false; store.save(); });
  hotkeys(true);
  setInterval(watchGame, 250); setInterval(watchKeys, 15); setInterval(schedule.tick, 1000); setInterval(timers.tick, 250); setInterval(saveCopy, 20_000);
  setInterval(noteGame, 5000); setTimeout(tidyScreen, 4000); setInterval(tidyScreen, 20_000); setTimeout(journal.flush, 3000); setInterval(journal.flush, 20_000);
  seenIn(inStream());
  used(); confirmSession(); setInterval(confirmSession, SITE_EVERY);
  setTimeout(() => { booksOnTime(); loreOnTime(); setInterval(() => { booksOnTime(); loreOnTime(); }, 20_000); }, 5000);
}
