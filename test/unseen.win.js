// Runs only on Windows (npm run test:windows), inside Electron: Windows itself says that a window like ours is left out of screenshots.
import { BrowserWindow, app } from "electron";
import assert from "node:assert/strict";
import koffi from "koffi";
import { setTimeout as sleep } from "node:timers/promises";
import { keepUnseen } from "../src/unseen.js";

const EXCLUDED = 0x11, affinityOf = koffi.load("user32.dll").func("bool __stdcall GetWindowDisplayAffinity(intptr_t hwnd, _Out_ uint32_t *affinity)");
const affinity = (w) => { const out = [0]; assert.ok(affinityOf(w.getNativeWindowHandle().readBigInt64LE(), out)); return out[0]; };
const seenIn = keepUnseen(app);
app.whenReady().then(async () => {
  try {
    for (const look of [{ frame: false, transparent: true, hasShadow: false }, { frame: false, transparent: true, focusable: false, skipTaskbar: true }, {}]) {
      const w = new BrowserWindow({ width: 300, height: 200, show: false, ...look });
      w.setOpacity(0.8); await w.loadURL("data:text/html,<body style='background:red'>");
      for (const step of ["show", "hide", "showInactive"]) { w[step](); await sleep(300); if (step !== "hide") assert.equal(affinity(w), EXCLUDED, `${step} ${JSON.stringify(look)}`); }
      // Shown in a stream, and hidden again, also for a window that opens or comes back meanwhile.
      seenIn(true); await sleep(100); assert.equal(affinity(w), 0, "seen at once"); w.hide(); w.show(); await sleep(300); assert.equal(affinity(w), 0, "seen after hiding");
      const late = new BrowserWindow({ width: 200, height: 100 }); await sleep(300); assert.equal(affinity(late), 0, "a new window is seen too");
      seenIn(false); await sleep(100); assert.deepEqual([affinity(w), affinity(late)], [EXCLUDED, EXCLUDED], "hidden again"); late.destroy();
      w.hide(); w.destroy();
    }
    console.log("unseen: ok"); app.exit(0);
  } catch (e) { console.error(e); app.exit(1); }
});
app.on("window-all-closed", () => {});
