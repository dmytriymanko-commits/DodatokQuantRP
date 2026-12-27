// Runs only on Windows (npm run test:windows), inside Electron: the picture of a bind really lies above a window as large as the game, and is drawn.
import { BrowserWindow, app, protocol, screen } from "electron";
import assert from "node:assert/strict";
import koffi from "koffi";
import { setTimeout as sleep } from "node:timers/promises";
import { overAll } from "../src/over.js";
import { pageOf, spot } from "../src/pictures.js";

const user = koffi.load("user32.dll"), GetWindow = user.func("intptr_t __stdcall GetWindow(intptr_t, uint32_t)"), styleOf = user.func("intptr_t __stdcall GetWindowLongPtrW(intptr_t, int)");
const hwnd = (w) => w.getNativeWindowHandle().readBigInt64LE(), topmost = (w) => Boolean(BigInt(styleOf(hwnd(w), -20)) & 8n);
/** Whether `a` lies above `b`: Windows is asked for each next window below. */
const above = (a, b) => { for (let h = BigInt(GetWindow(hwnd(a), 2)); h; h = BigInt(GetWindow(h, 2))) if (h === hwnd(b)) return true; return false; };
const RED = "<svg xmlns='http://www.w3.org/2000/svg' width='400' height='300'><rect width='400' height='300' fill='#d21e28'/></svg>", ID = `${"a".repeat(32)}.svg`;
protocol.registerSchemesAsPrivileged([{ scheme: "picture", privileges: { standard: true, secure: true } }]);
app.on("window-all-closed", () => {});
app.whenReady().then(async () => {
  try {
    protocol.handle("picture", ({ url }) => new URL(url).host === "show"
      ? new Response(pageOf(ID, 4, 1), { headers: { "content-type": "text/html; charset=utf-8", "content-security-policy": "default-src 'none'; img-src picture:; style-src 'unsafe-inline'" } })
      : new Response(RED, { headers: { "content-type": "image/svg+xml" } }));
    const area = screen.getPrimaryDisplay().bounds, game = new BrowserWindow({ ...area, frame: false, backgroundColor: "#203040" });
    await game.loadURL("data:text/html,game"); game.focus(); await sleep(300);
    const make = async (before) => {
      const w = new BrowserWindow({ ...spot(area, 4, .5), frame: false, transparent: true, resizable: false, focusable: false, skipTaskbar: true, show: false, hasShadow: false, webPreferences: { sandbox: true, contextIsolation: true, javascript: false } });
      w.setIgnoreMouseEvents(true); if (before) w.setAlwaysOnTop(true, "screen-saver");
      const ready = new Promise((r) => w.once("ready-to-show", r)); w.loadURL(`picture://show/${ID}`);
      await Promise.race([ready, sleep(8000).then(() => { throw new Error("never ready to show"); })]);
      return w;
    };
    // As it was before 1.38.0, only for the record.
    const old = await make(true); old.showInactive(); old.moveTop(); await sleep(300);
    console.log("before:", { topmost: topmost(old), above: above(old, game) }); game.moveTop(); game.focus(); await sleep(300); console.log("before, after the game came forward:", { above: above(old, game) });
    old.hide(); old.showInactive(); await sleep(300); console.log("before, shown again:", { topmost: topmost(old), above: above(old, game) }); old.destroy();
    const w = await make(false);
    for (let i = 0; i < 2; i++) {
      overAll(w); await sleep(400);
      assert.ok(w.isVisible() && topmost(w) && above(w, game), `above the game, time ${i + 1}`);
      game.moveTop(); game.focus(); await sleep(300); assert.ok(above(w, game), "and stays there");
      w.hide(); await sleep(100);
    }
    overAll(w); await sleep(500);
    const shot = await w.webContents.capturePage(), { width, height } = shot.getSize(), [b, g, r] = shot.toBitmap().subarray((Math.floor(height / 2) * width + Math.floor(width / 2)) * 4);
    assert.ok(r > 170 && g < 80 && b < 90, `the picture is drawn: ${r},${g},${b}`);
    console.log("over the game: ok"); app.exit(0);
  } catch (e) { console.error(e); app.exit(1); }
});
