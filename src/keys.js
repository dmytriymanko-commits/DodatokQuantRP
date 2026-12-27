// Everything that talks to Windows directly: which window is in front, and pressing keys in it.
import koffi from "koffi";
import { basename } from "node:path/win32";
import { setTimeout as sleep } from "node:timers/promises";
import { VIRTUAL, partsOf } from "./hotkeys.js";

const user = koffi.load("user32.dll"), kernel = koffi.load("kernel32.dll"), adv = koffi.load("advapi32.dll");
const GetForegroundWindow = user.func("intptr_t __stdcall GetForegroundWindow()");
const SetForegroundWindow = user.func("bool __stdcall SetForegroundWindow(intptr_t)");
const OpenClipboard = user.func("bool __stdcall OpenClipboard(intptr_t)"), CloseClipboard = user.func("bool __stdcall CloseClipboard()");
const IsWindow = user.func("bool __stdcall IsWindow(intptr_t)");
const IsIconic = user.func("bool __stdcall IsIconic(intptr_t)");
const ShowWindow = user.func("bool __stdcall ShowWindow(intptr_t, int)");
const GetWindowThreadProcessId = user.func("uint32_t __stdcall GetWindowThreadProcessId(intptr_t, void*)");
const SendInput = user.func("uint32_t __stdcall SendInput(uint32_t, void*, int)");
const MapVirtualKeyW = user.func("uint32_t __stdcall MapVirtualKeyW(uint32_t, uint32_t)");
const GetKeyboardLayout = user.func("intptr_t __stdcall GetKeyboardLayout(uint32_t)");
const ToUnicodeEx = user.func("int __stdcall ToUnicodeEx(uint32_t, uint32_t, void*, void*, int, uint32_t, intptr_t)");
const GetAsyncKeyState = user.func("int16_t __stdcall GetAsyncKeyState(int)");
const OpenProcess = kernel.func("intptr_t __stdcall OpenProcess(uint32_t, bool, uint32_t)");
const CloseHandle = kernel.func("bool __stdcall CloseHandle(intptr_t)");
const QueryFullProcessImageNameW = kernel.func("bool __stdcall QueryFullProcessImageNameW(intptr_t, uint32_t, void*, void*)");
const OpenProcessToken = adv.func("bool __stdcall OpenProcessToken(intptr_t, uint32_t, void*)");
const GetTokenInformation = adv.func("bool __stdcall GetTokenInformation(intptr_t, int, void*, uint32_t, void*)");

const SHQueryUserNotificationState = koffi.load("shell32.dll").func("int32_t __stdcall SHQueryUserNotificationState(_Out_ int32_t *state)");

const VIRTUALS = [...VIRTUAL];
const UP = 2, UNICODE = 4, EXTENDED = 1;
const INPUT = 40; // sizeof(INPUT) on 64-bit Windows
/** The bytes of keyboard INPUT structures. */
export function inputs(events) {
  const b = Buffer.alloc(INPUT * events.length);
  events.forEach(({ vk = 0, scan = 0, flags = 0 }, i) => {
    b.writeUInt32LE(1, i * INPUT); b.writeUInt16LE(vk, i * INPUT + 8); b.writeUInt16LE(scan, i * INPUT + 10); b.writeUInt32LE(flags, i * INPUT + 12);
  });
  return b;
}
export const send = (events) => {
  if (SendInput(events.length, inputs(events), INPUT) !== events.length) throw new Error("Windows did not accept the keys");
};
const VK = { Enter: 0x0d, Ctrl: 0x11, Left: 0x25 };
const code = (key) => VK[key] ?? VIRTUAL.get(key) ?? key.toUpperCase().charCodeAt(0);
// Games read scan codes, ordinary windows read virtual keys, so both are given.
export const event = (key, up) => ({ vk: code(key), scan: MapVirtualKeyW(code(key), 0), flags: (up ? UP : 0) | (key === "Left" || key === "numdiv" ? EXTENDED : 0) });
const MODIFIERS = [[0xa0, 0], [0xa1, 0], [0xa2, 0], [0xa3, EXTENDED], [0xa4, 0], [0xa5, EXTENDED], [0x5b, EXTENDED], [0x5c, EXTENDED]];
const held = () => MODIFIERS.filter(([vk]) => GetAsyncKeyState(vk) & 0x8000);

function pidOf(hwnd) { const b = Buffer.alloc(4); GetWindowThreadProcessId(hwnd, b); return b.readUInt32LE(); }
const names = new Map();
function exeOf(pid) {
  if (names.has(pid)) return names.get(pid);
  const h = OpenProcess(0x1000, false, pid);
  if (!h) return "";
  const text = Buffer.alloc(2048), size = Buffer.alloc(4); size.writeUInt32LE(1024);
  const ok = QueryFullProcessImageNameW(h, 0, text, size);
  CloseHandle(h);
  const name = ok ? basename(text.toString("utf16le", 0, size.readUInt32LE() * 2)) : "";
  if (names.size > 200) names.clear(); // process numbers are reused
  if (name) names.set(pid, name);
  return name;
}
/** Windows ignores keys sent from an ordinary program to one that runs as administrator. */
function elevated(pid) {
  const h = OpenProcess(0x1000, false, pid);
  if (!h) return true;
  const token = Buffer.alloc(8);
  const ok = OpenProcessToken(h, 8, token);
  CloseHandle(h);
  if (!ok) return true;
  const t = token.readBigInt64LE(), value = Buffer.alloc(4), size = Buffer.alloc(4);
  const read = GetTokenInformation(t, 20, value, 4, size);
  CloseHandle(t);
  return !read || value.readUInt32LE() !== 0;
}

export function createKeyboard({ games, clipboard }) {
  let game; // the last game window that was in front
  const isGame = (name) => games().some((g) => g.toLowerCase() === name.toLowerCase());
  const front = () => {
    const hwnd = GetForegroundWindow();
    if (!hwnd) return {};
    const pid = pidOf(hwnd);
    return { hwnd, pid, name: exeOf(pid) };
  };
  const self = elevated(process.pid);
  const inGame = () => {
    const f = front();
    if (!f.name || !isGame(f.name)) return false;
    if (game?.hwnd !== f.hwnd) game = { ...f, elevated: elevated(f.pid) };
    return true;
  };
  // The clipboard answers later, so what is done with it goes in turn.
  let owned, lent, returning, turn = Promise.resolve();
  const inTurn = (work) => (turn = turn.then(work).catch((e) => { console.error(e); owned = null; return false; }));
  const giveBack = () => inTurn(async () => {
    // Whatever was copied in the meantime stays.
    if (owned && await clipboard.readText() === lent) await owned();
    owned = null;
  });
  /** Puts the text into the clipboard. False when something there would be lost or another program holds it. */
  const lend = (text) => inTurn(async () => {
    if (owned && await clipboard.readText() !== lent) owned = null;
    owned ??= await clipboard.keep();
    if (!owned) return false;
    await clipboard.writeText(text); lent = text;
    if (await clipboard.readText() === text) return true;
    owned = null;
    return false;
  });
  /** Programs that watch the clipboard may open it after a change, and a paste at that moment brings nothing. Waits until it is free. */
  const settled = async () => {
    for (let i = 0, free = 0; i < 40 && free < 2; i++) { await sleep(5); if (OpenClipboard(0)) { CloseClipboard(); free++; } else free = 0; }
  };
  return {
    inGame, elevated: self,
    frontName: () => front().name ?? "",
    found: () => Boolean(game && IsWindow(game.hwnd)),
    /** The names of all keys and mouse buttons that are down now. */
    down: () => new Set(VIRTUALS.filter(([, vk]) => GetAsyncKeyState(vk) & 0x8000).map(([name]) => name)),
    /** What a key writes in the layout the window in front has now. A sign that waits for the next letter gives nothing. */
    letter(name, { shift = false, altGr = false } = {}) {
      const vk = VIRTUAL.get(name);
      if (!vk || vk < 0x20) return "";
      const state = Buffer.alloc(256), text = Buffer.alloc(16);
      if (shift) state[0x10] = 0x80;
      if (altGr) state[0x11] = state[0x12] = 0x80;
      // 4: only asks, and leaves the keyboard as it was.
      const n = ToUnicodeEx(vk, MapVirtualKeyW(vk, 0), state, text, 8, 4, GetKeyboardLayout(GetWindowThreadProcessId(GetForegroundWindow(), null)));
      return n > 0 ? text.toString("utf16le", 0, n * 2) : "";
    },
    /** Whether a mouse button is held: a click moves the cursor of the text. */
    clicked: () => Boolean((GetAsyncKeyState(1) | GetAsyncKeyState(2)) & 0x8000),
    needsAdmin: () => Boolean(game && IsWindow(game.hwnd) && game.elevated && !self),
    /** Whether the game holds the whole screen for itself (not a window as large as the screen): Windows then draws nothing above it. */
    ownsScreen() { const state = [0]; return inGame() && SHQueryUserNotificationState(state) === 0 && state[0] === 3; },
    async focusGame() {
      if (!game || !IsWindow(game.hwnd)) return false;
      if (IsIconic(game.hwnd)) ShowWindow(game.hwnd, 9);
      SetForegroundWindow(game.hwnd);
      for (let i = 0; i < 20; i++) { if (inGame()) { await sleep(120); return true; } await sleep(40); }
      return false;
    },
    /** Presses a whole hotkey for another program, such as the one that takes pictures of the screen. */
    async chord(hotkey) {
      const all = partsOf(hotkey).map((k) => VIRTUAL.get(k)).filter(Boolean).map((vk) => ({ vk, scan: MapVirtualKeyW(vk, 0), flags: (vk >= 0x21 && vk <= 0x2e) || vk === 0x6f ? EXTENDED : 0 }));
      if (!all.length) return;
      send(all); await sleep(60); send(all.reverse().map((e) => ({ ...e, flags: e.flags | UP })));
    },
    press(key) { send([event(key)]); send([event(key, true)]); },
    /** Waits until the fingers leave the keys of the bind, Ctrl, Alt and Shift, or lifts the last three for them. */
    async releaseModifiers(hotkey = "") {
      const own = partsOf(hotkey).map((k) => VIRTUAL.get(k)).filter(Boolean);
      // A letter that is still held would write itself into the chat.
      for (let i = 0; i < 150 && own.some((vk) => GetAsyncKeyState(vk) & 0x8000); i++) await sleep(20);
      for (let i = 0; i < 25 && held().length; i++) await sleep(20);
      const left = held();
      if (left.length) send(left.map(([vk, ext]) => ({ vk, scan: MapVirtualKeyW(vk, 0), flags: UP | ext })));
    },
    /** At once through the clipboard, which gets back what the person had there, or letter by letter. */
    async write(text, instant) {
      clearTimeout(returning);
      if (instant && await lend(text)) {
        await settled();
        send([event("Ctrl"), event("V")]); send([event("V", true), event("Ctrl", true)]);
        // A slow game reads the clipboard late: given back too early, it would send the person's own copy into the chat.
        returning = setTimeout(giveBack, 1500);
        return void await sleep(90);
      }
      for (let i = 0; i < text.length; i++) {
        const scan = text.charCodeAt(i);
        send([{ scan, flags: UNICODE }, { scan, flags: UNICODE | UP }]);
        // The game reads its messages once a frame; a long text sent at once loses letters.
        if (i % 4 === 3) await sleep(8);
      }
    },
  };
}
