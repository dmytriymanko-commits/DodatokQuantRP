// Runs only on Windows (npm run test:windows), inside Electron for its clipboard: types into a real window through the real keyboard code.
import { ClipboardItem, app, clipboard, nativeImage } from "electron";
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { mkdtempSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { createClip } from "../src/clip.js";
import { createKeyboard, event, rawClip, send } from "../src/keys.js";
import { createSender } from "../src/sender.js";
import { createTyped, expand, expansion } from "../src/triggers.js";

const out = join(mkdtempSync(join(tmpdir(), "typing-")), "out.txt"), script = `${out}.ps1`;
writeFileSync(out, "");
// Like the chat of the game: T opens the line, Enter sends it.
writeFileSync(script, `\ufeffAdd-Type -AssemblyName System.Windows.Forms
$f = New-Object Windows.Forms.Form; $f.TopMost = $true; $f.KeyPreview = $true
$b = New-Object Windows.Forms.TextBox; $b.Width = 250; $b.Enabled = $false; $f.Controls.Add($b)
$f.Add_KeyDown({ param($s, $e)
  if (-not $b.Enabled -and $e.KeyCode -eq 'T') { $b.Enabled = $true; [void]$b.Focus(); $e.SuppressKeyPress = $true }
  elseif ($b.Enabled -and $e.KeyCode -eq 'Return') { [IO.File]::AppendAllText('${out}', $b.Text + [char]10); $b.Text = ''; $b.Enabled = $false; $e.SuppressKeyPress = $true } })
$f.Add_Shown({ $f.Activate() }); [void]$f.ShowDialog()`);
const chat = spawn("powershell.exe", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", script], { stdio: "inherit" });
let failed = 0, typedOnes = 0;
// Electron becomes ready only after this file has been read to its end, so nothing here waits outside the function.
app.whenReady().then(async () => { try {
  const keyboard = createKeyboard({ games: () => ["powershell.exe"], clipboard: createClip(clipboard, ClipboardItem, rawClip), onTyped: () => typedOnes++ });
  for (let i = 0; i < 100 && !keyboard.inGame(); i++) await sleep(200);
  assert.ok(keyboard.inGame(), `the window in front is ${keyboard.frontName()}`);
  assert.equal(keyboard.needsAdmin(), false);
  assert.equal(keyboard.ownsScreen(), false, "a window does not hold the whole screen");
  const said = ["/me дістає кайданки, п'ять їх: €100 «ґ» Її", "Друге повідомлення! T t Enter"];
  const sender = createSender({ keyboard, sleep });
  const say = async (lines) => {
    writeFileSync(out, "");
    assert.equal(await sender.send({ id: "1", enter: true, text: lines.join("\n") }, {}, { chatKey: "T", openDelay: 0, lineDelay: 0 }), undefined);
    await sleep(800);
    assert.deepEqual(readFileSync(out, "utf8").trim().split("\n"), lines);
  };
  keyboard.press("T"); await sleep(150); await keyboard.write(said[0], false); await sleep(60); keyboard.press("Enter"); await sleep(500);
  assert.equal(readFileSync(out, "utf8").trim(), said[0]); console.log("typed:", said[0]);
  // Whole hotkeys for other programs: the same window answers to them.
  writeFileSync(out, ""); await keyboard.chord("T"); await sleep(200); await keyboard.write("знімок", false); await sleep(60); await keyboard.chord("Enter"); await sleep(500);
  assert.equal(readFileSync(out, "utf8").trim(), "знімок"); console.log("chord: ok");
  await clipboard.writeText("моє");
  await say([...said, "довге ".repeat(40).trim(), "Останнє"]); console.log("sent at once");
  await sleep(1500); assert.equal(await clipboard.readText(), "моє", "the person's own copy is back");
  await clipboard.write([new ClipboardItem({ "image/png": new Blob([nativeImage.createFromBitmap(Buffer.alloc(16, 255), { width: 2, height: 2 }).toPNG()], { type: "image/png" }) })]);
  await say(["Із картинкою в буфері"]); await sleep(1500);
  assert.ok((await clipboard.read()).some((i) => i.types.includes("image/png")), "a picture too");
  // Copied files stay copied, and the text still goes in whole.
  const shell = (line) => execFileSync("powershell.exe", ["-NoProfile", "-Command", line], { windowsHide: true, encoding: "utf8" }).trim();
  shell(`Set-Clipboard -Path '${script}'`); await sleep(300); assert.ok(keyboard.inGame(), "the chat is still in front");
  await say(["Із файлом у буфері", "і другий рядок"]); await sleep(1800);
  assert.equal(shell("(Get-Clipboard -Format FileDropList).FullName"), realpathSync.native(script), "a copied file too");
  assert.equal(typedOnes, 0, "nothing went letter by letter");
  console.log("the clipboard is as it was");
  assert.equal(keyboard.down().size, 0);
  send([event("E")]); send([event("R")]); await sleep(60);
  assert.deepEqual([...keyboard.down()].sort(), ["E", "R"], "sees two keys held together");
  send([event("E", true), event("R", true)]); await sleep(60);
  assert.equal(keyboard.down().size, 0);
  for (const keys of ["Alt", "1", "Alt+1"]) { const held = keyboard.chord(keys); await sleep(25); assert.deepEqual([...keyboard.down()].sort(), keys.split("+").sort(), keys); await held; await sleep(60); assert.equal(keyboard.down().size, 0); }
  console.log("Alt and digits: seen");
  // Triggers: a word typed with real keys and a space become a text, in the same window.
  const typed = createTyped({ letter: keyboard.letter }), rules = [{ word: ".ok", text: "Так, прийнято", enter: true }, { word: ".no", text: "Ні, {|}дякую" }];
  const tap = async (key) => { let found = null; for (const up of [false, true]) { send([event(key, up)]); await sleep(30); found = typed.step(keyboard.down(), rules, { opens: key === "T" ? "T" : "" }) ?? found; } return found; };
  {
    writeFileSync(out, ""); typed.reset(); typed.step(new Set(), rules);
    let found; for (const key of ["T", ".", "O", "K", "Space"]) found = await tap(key);
    assert.equal(found?.word, ".ok"); assert.equal(await expand({ keyboard, sleep }, found, expansion(found, {})), true); await sleep(500);
    typed.reset(); typed.step(new Set(), rules);
    for (const key of ["T", "A", "Space", ".", "N", "O", "Space"]) found = await tap(key);
    assert.equal(found?.word, ".no"); assert.equal(await expand({ keyboard, sleep }, found, expansion(found, {})), false);
    await sleep(200); await keyboard.write("ні, ", false); await sleep(100); keyboard.press("Enter"); await sleep(500);
    assert.deepEqual(readFileSync(out, "utf8").trim().split("\n"), ["Так, прийнято", "a Ні, ні, дякую"]);
  }
  console.log("triggers: ok");
} catch (e) { console.error(e); failed = 1; } finally { chat.kill(); }
app.exit(failed); });
