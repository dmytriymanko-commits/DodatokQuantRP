// What the administrator reads in "Логи користувача" and "Логи Dodatok". Entries wait on the disk until the site takes them,
// so nothing is lost without the internet. Texts of binds, the profile and whatever is typed in the game never come here.
import { homedir } from "node:os";
import { LOOKS } from "../ui/looks.js";

export const ACTS = {
  signIn: "Увійшов у Dodatok", signOut: "Вийшов з облікового запису", show: "Показав планшет", hide: "Приховав планшет", quit: "Закрив програму",
  page: "Відкрив розділ", folder: "Відкрив категорію біндів", law: "Читає", search: "Шукає", lawsOpen: "Відкрив закони в грі", lawsClose: "Закрив закони в грі", explainOpen: "Відкрив «Адвоката Бігля» в грі", explainClose: "Закрив «Адвоката Бігля» в грі", finesOpen: "Відкрив калькулятор у грі", finesClose: "Закрив калькулятор у грі", finesSend: "Надіслав підсумок калькулятора", shift: "Почав або закінчив зміну", bin: "Кошик",
  power: "Увімкнув або вимкнув біндер", pin: "Змінив розташування поверх вікон", language: "Змінив мову", stream: "Змінив видимість на демонстрації", setting: "Змінив налаштування", plain: "Скинув інтерфейс", keep: "Зберіг інтерфейс", use: "Увімкнув свій інтерфейс", drop: "Видалив свій інтерфейс",
  fire: "Надіслав бінд", picture: "Показав зображення", stop: "Зупинив бінд", schedule: "Увімкнув або зупинив розклад", bindNew: "Створив бінд", bindEdit: "Змінив бінд", bindDrop: "Видалив бінд", fileSave: "Зберіг бінди у файл", fileLoad: "Завантажив бінди з файлу",
  shelf: "Папка завантажених", shop: "Відкрив магазин", shopLook: "Переглянув профіль у магазині", shopTake: "Встановив профіль із магазину", shopOff: "Прибрав профіль магазину зі своїх біндів", shopShare: "Виклав профіль у магазин", shopDrop: "Видалив профіль із магазину",
  profile: "Змінив свій профіль", idea: "Надіслав ідею", rate: "Оцінив Dodatok", rateLater: "Відклав оцінку", acknowledge: "Ознайомився зі змінами", check: "Запустив перевірку форуму", refresh: "Оновив для всіх з форуму", forum: "Відкрив на форумі", update: "Натиснув «Оновити зараз»", checkUpdate: "Перевірив оновлення", game: "Змінив програми гри", asAdmin: "Перезапускає від імені адміністратора",
  keyMake: "Створив ключ перенесення", keyDrop: "Видалив ключ перенесення", keyTake: "Переніс дані за ключем", keyBack: "Повернув дані до перенесення",
  explain: "Запитав «Адвоката Бігля»", bindSet: "Увімкнув або вимкнув набір", bindMove: "Змінив порядок біндів", setGive: "Створив код набору", setTake: "Відкрив набір за кодом",
  adminCode: "Ввів код адміністратора", block: "Заблокував людину", unblock: "Розблокував людину", kick: "Вигнав людину", hideNews: "Прибрав запис зі «Що нового?»", section: "Приховав або відкрив розділ", noticeSend: "Надіслав оголошення всім", noticeDrop: "Прибрав оголошення", pause: "Технічна перерва", testers: "Тестувальники", notice: "Прочитав оголошення", timer: "Таймер", trigger: "Тригери", note: "Блокнот", star: "Змінив обране", lawSend: "Надіслав статтю в чат", cloud: "Копія в хмарі", ideaDone: "Позначив ідею", ideaDrop: "Видалив ідею", setJudge: "Розглянув профіль для магазину", discord: "Відкрив людину в Discord",
};
export const SYSTEM = {
  start: "Програму запущено", stop: "Програму закрито", broken: "Попередній запуск обірвався", updated: "Програму оновлено", update: "Оновлення", error: "Помилка", refused: "Дію не виконано", window: "Збій вікна",
  forum: "Звірка з форумом", forumFailed: "Форум не прочитано", lore: "Базу знань не доповнено", pause: "Технічна перерва", bind: "Бінд не надіслано", keys: "Клавіші зайняті іншою програмою", gameOn: "Гру знайдено", gameOff: "Гру закрито", rights: "Гру запущено від імені адміністратора", borderless: "У грі ввімкнено вікно без рамок", borderlessFailed: "Вікно без рамок у грі не ввімкнено", wholeScreen: "Гра займає екран повністю, поверх неї нічого не видно",
};
/** Texts that come from the site's own side. */
export const SERVER = ["Сайт запущено", "Помилка на сайті", "Діалог: ідея", "Діалог: відповідь адміністратора", "Діалог: повідомлення", "Діалог завершено"];

const PAGES = { home: "Головна", binder: "Біндер", laws: "Законодавча база", rules: "Правила сервера", explain: "«Адвокат Бігль»", timers: "Таймери", triggers: "Тригери", notes: "Блокнот", shift: "Журнал зміни", fines: "Калькулятор покарань", bin: "Кошик", profile: "Профіль", settings: "Налаштування", news: "Що нового?", idea: "Поділитись ідеєю", talk: "Діалог із розробником", help: "Питання й відповіді" };
const SETTINGS = {
  look: "вигляд", wall: "колір обоїв", paper: "картинка на обоях", paperDim: "затемнення обоїв", pen: "колір акценту", font: "шрифт", nav: "меню", binds: "список біндів", corners: "кути", size: "розмір планшета", opacity: "прозорість програми", card: "розмір карток біндів", seeWall: "прозорість тла", seeCards: "прозорість карток", text: "розмір шрифту", icons: "розмір іконок", order: "порядок розділів", tiles: "порядок плиток на головній",
  borderless: "гра у вікні без рамок", hints: "підказка поверх гри", hintsFill: "тло підказки", hintsSeen: "прозорість підказки", hintsScale: "розмір підказки", hintsWide: "ширина підказки", hintsTall: "висота підказки", hintsFrame: "рамка підказки", winter: "зимовий настрій", openDelay: "пауза після відкриття чату", lineDelay: "пауза між повідомленнями", notifyLaws: "сповіщення про закони", timerSound: "звук таймерів", bindSound: "звук після бінда", timerPlace: "місце таймерів", shotKey: "клавіша знімка екрана", recordKey: "клавіша запису", showKey: "клавіша планшета", powerKey: "клавіша біндера", lawsKey: "клавіша законів", explainKey: "клавіша «Адвоката Бігля»", setKey: "клавіша наступного профілю", wheelKey: "клавіша колеса", chatKey: "клавіша чату",
};
const quoted = (s) => s ? `«${s}»` : "";
const valueOf = (key, v) => key === "order" || key === "tiles" ? "" : key === "look" ? LOOKS.find((l) => l.id === v)?.name ?? "" : key === "paper" ? (v ? "своя" : "без картинки") : typeof v === "boolean" ? (v ? "увімкнено" : "вимкнено") : v === "" ? "без значення" : String(v);

/**
 * What a call from the tablet means, asked before it runs: a deleted bind still has its name then.
 * Returns the entry, or a function that makes it from the result. Nothing for calls that are not a person's act.
 */
export function actOf(name, args, { binds = [], titleOf = () => "" } = {}) {
  const [a, b] = args, bind = quoted(binds.find((x) => x.id === (a?.id ?? a))?.title);
  switch (name) {
    case "saveBind": return [binds.some((x) => x.id === a?.id) ? "bindEdit" : "bindNew", `${quoted(a?.title)}${a?.hotkey ? `, клавіша ${a.hotkey}` : ""}${a?.folder ? `, категорія «${a.folder}»` : ""}`];
    case "bindOnly": return ["bindSet", a ? `${quoted(a)}: лише він` : "усі бінди"];
    case "bindSet": return ["bindSet", `${quoted(a)}: ${b ? "увімкнено" : "вимкнено"}`];
    case "bindEnter": return ["bindEdit", bind];
    case "bindKey": return ["bindEdit", `${bind}, ${b ? `клавіша ${b}` : "без клавіші"}`];
    case "bindMove": return ["bindMove", bind];
    case "setGive": return ["setGive", quoted(a)];
    case "setTake": return (r) => ["setTake", quoted(r?.title)];
    case "deleteBind": return ["bindDrop", bind];
    case "bindsDrop": return ["bindDrop", `профіль ${quoted(a)}, біндів: ${binds.filter((x) => x.folder === a).length}`];
    case "stop": return ["stop", ""];
    case "binBack": return ["bin", "повернув видалене"];
    case "binDrop": return ["bin", "видалив назавжди"];
    case "binEmpty": return ["bin", "очистив"];
    case "schedule": return ["schedule", bind];
    case "scheduleStop": return ["schedule", "зупинено всі"];
    case "bindsSave": return ["fileSave", a ? quoted(a) : "усі"];
    case "keyMake": case "keyDrop": case "keyTake": case "keyBack": return [name, ""];
    case "explain": return ["explain", ""];
    case "adminCode": return ["adminCode", ""];
    case "bindsAdd": return (r) => ["fileLoad", `додано ${r?.added ?? 0}`];
    case "shelfOn": case "shelfOff": case "shelfDrop": return ["shelf", { shelfOn: "увімкнув", shelfOff: "прибрав із біндера", shelfDrop: "видалив" }[name]];
    case "shelfKeep": return ["shelf", `поклав ${quoted(a)}`];
    case "shop": return ["shop", ""];
    case "shopSet": return (r) => ["shopLook", quoted(r?.title)];
    case "shopInstall": return (r) => ["shopTake", `${quoted(r?.folder) || `№${a}`}, додано ${r?.added ?? 0}`];
    case "shopUninstall": return ["shopOff", quoted(binds.find((x) => x.from === a)?.folder)];
    case "shopShare": return ["shopShare", `${quoted(a?.title)}, ${a?.faction ?? ""}`];
    case "shopDelete": return ["shopDrop", `№${a}`];
    case "saveProfile": return ["profile", ""];
    case "rate": return ["rate", `${Number(a) || ""}`];
    case "rateLater": return ["rateLater", ""];
    case "idea": return ["idea", ""];
    case "acknowledgeAll": return (r) => ["acknowledge", `${PAGES[a] ?? ""}, усі: ${r?.count ?? 0}`];
    case "acknowledge": return ["acknowledge", quoted(titleOf(a, b))];
    case "checkBook": return ["check", PAGES[a] ?? ""];
    case "refreshAll": return ["refresh", PAGES[a] ?? ""];
    case "openLaw": return ["forum", quoted(titleOf(a, b))];
    case "update": return ["update", ""];
    case "checkUpdate": return ["checkUpdate", ""];
    case "asAdmin": return ["asAdmin", ""];
    case "addGame": return (r) => ["game", `додано ${r?.name ?? ""}`];
    case "removeGame": return ["game", `прибрано ${a}`];
    case "set": return SETTINGS[a] && ["setting", [SETTINGS[a], valueOf(a, b)].filter(Boolean).join(": ")];
    case "keepInterface": return (r) => ["keep", quoted(r?.name)];
    case "useInterface": return ["use", quoted(a)];
    case "dropInterface": return ["drop", quoted(a)];
    case "plainInterface": return ["plain", ""];
    case "language": return ["language", a === "en" ? "англійська" : "українська"];
    case "quit": return ["quit", ""];
    case "block": return ["block", String(a)];
    case "unblock": return ["unblock", String(a)];
    case "kick": return ["kick", String(a)];
    case "discord": return ["discord", String(a)];
    case "hideNews": return ["hideNews", `версія ${a}`];
    case "closeSection": return ["section", `${PAGES[a] ?? a}: ${b ? "приховано" : "відкрито"}`];
    case "noticeSend": return ["noticeSend", ""];
    case "pause": return ["pause", a ? "почав" : "завершив"];
    case "testersAdd": return ["testers", "додав"];
    case "testerDrop": return ["testers", `прибрав ${a}`];
    case "noticeDrop": return ["noticeDrop", ""];
    case "readNotice": return ["notice", ""];
    case "setJudge": return ["setJudge", `№${a}, ${b?.ok ? "схвалено" : "відхилено"}`];
    case "ideaDone": return ["ideaDone", b ? "розглянуто" : "знову нова"];
    case "ideaDrop": return ["ideaDrop", ""];
    case "timerSave": return ["timer", a?.id ? "змінив" : "створив"];
    case "timerDrop": return ["timer", "видалив"];
    case "triggerSave": return ["trigger", a?.id ? "змінив" : "створив"];
    case "triggerKey": return ["trigger", b ? `клавіша ${b}` : "без клавіші"];
    case "triggerDrop": return ["trigger", "видалив"];
    case "triggersTurn": return ["trigger", `${b ? "увімкнув" : "вимкнув"} групу ${quoted(a)}`];
    case "triggersDrop": return ["trigger", `видалив групу ${quoted(a)}`];
    case "noteDrop": return ["note", "видалив нотатку"];
    case "star": return ["star", quoted(titleOf(a, b))];
    case "lawSend": return ["lawSend", quoted(titleOf(a, b))];
    case "cloudOn": return ["cloud", "увімкнув"];
    case "cloudTake": return ["cloud", "відновив із хмари"];
    case "cloudMine": return ["cloud", "залишив свою копію"];
    case "cloudLater": return ["cloud", "відмовився від копії"];
    case "cloudOff": return ["cloud", "вимкнув і видалив копію"];
  }
}
/** What changed between two places where the person was. */
export function movesOf(before, now, titleOf = () => "") {
  const page = (v) => v?.news ? "news" : v?.page, moves = [];
  if (page(now) !== page(before) && PAGES[page(now)]) moves.push(["page", PAGES[page(now)]]);
  if (now?.folder && now.folder !== before?.folder) moves.push(["folder", quoted(now.folder)]);
  for (const [book, { law, query } = {}] of Object.entries(now?.books ?? {})) {
    const was = before?.books?.[book];
    if (law && law !== was?.law) moves.push(["law", quoted(titleOf(book, law))]);
    if (query && query !== was?.query) moves.push(["search", `${PAGES[book]}: ${query}`]);
  }
  return moves;
}

/** A path on the disk names the Windows account, which is often a person's real name. */
export const scrub = (text) => String(text).replaceAll(homedir(), "~").replace(/[A-Z]:[\\/]+Users[\\/]+[^\\/\s"']+/gi, "~");

const MOST = 2000, BATCH = 200, SAME = 10_000, AGAIN = 10 * 60_000;
/** Settings, a search or the profile change many times in a row: only where they ended is worth a line. */
const LAST = new Set(["setting", "search", "profile"]);
export function createJournal({ store, person, send, clock = Date.now }) {
  store.data.waiting ??= [];
  const waiting = () => store.data.waiting, errors = new Map();
  let sending = null, saving;
  const save = () => { clearTimeout(saving); saving = setTimeout(() => store.save(), 2000); };
  function put(entry) { waiting().push(entry); if (waiting().length > MOST) waiting().splice(0, waiting().length - MOST); save(); }
  return {
    act(code, detail = "") {
      const who = person();
      if (!who || !ACTS[code]) return;
      const last = waiting().findLast((e) => e.kind === "user"), topic = LAST.has(code) ? `${code} ${detail.split(":")[0]}` : undefined, at = clock();
      if (topic && last?.topic === topic && last.who === who && at - last.at < SAME && !sending) { last.detail = detail; last.at = at; return save(); }
      put({ kind: "user", who, at, what: ACTS[code], detail: String(detail).slice(0, 300), topic });
    },
    /** The same trouble again and again, such as no internet, is written once in ten minutes. */
    sys(code, detail = "") {
      const text = scrub(detail).slice(0, 300), at = clock(), key = `${code} ${text}`;
      if (["error", "forumFailed", "refused"].includes(code)) {
        if (at - (errors.get(key) ?? -Infinity) < AGAIN) return;
        errors.set(key, at); if (errors.size > 200) errors.delete(errors.keys().next().value);
      }
      put({ kind: "app", at, what: SYSTEM[code] ?? code, detail: text });
    },
    /** Another person's acts wait until that person is signed in here again. */
    flush() {
      return sending ??= (async () => {
        // Without this an empty journal would finish before `sending` is set, and nothing would ever be sent again.
        await null;
        try {
          for (;;) {
            const who = person(), batch = who ? waiting().filter((e) => !e.who || e.who === who).slice(0, BATCH) : [];
            if (!batch.length) return;
            if ((await send(batch.map(({ kind, at, what, detail }) => ({ kind, at, what, detail }))))?.error) return;
            const gone = new Set(batch); store.data.waiting = waiting().filter((e) => !gone.has(e)); save();
          }
        } finally { sending = null; }
      })();
    },
    save() { clearTimeout(saving); store.save(); },
  };
}

/** What the browser inside reports as an error though nothing is wrong: a size settled one frame later. */
export const harmless = (message) => /^(Uncaught )?(Error: )?ResizeObserver loop (completed with undelivered notifications|limit exceeded)\.?$/.test(String(message).trim());
