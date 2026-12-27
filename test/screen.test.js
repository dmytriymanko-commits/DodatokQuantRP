import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { borderless, makeBorderless, playing } from "../src/screen.js";
import { settingsFrom } from "../src/config.js";

const xml = (n) => `\uFEFF<?xml version="1.0" encoding="UTF-8"?>\r\n\r\n<Settings>\r\n  <video>\r\n    <ScreenWidth value="1920" />\r\n    <Windowed value="${n}" />\r\n    <VSync value="0" />\r\n  </video>\r\n  <VideoCardDescription>Карта</VideoCardDescription>\r\n</Settings>\r\n`;

test("only the whole screen becomes a borderless window", () => {
  assert.equal(borderless(xml(0)), xml(2));
  for (const text of [xml(1), xml(2), "", "<Settings></Settings>", xml(0).slice(0, 120)]) assert.equal(borderless(text), null);
  assert.equal(settingsFrom({}).borderless, true, "on for everybody"); assert.equal(settingsFrom({ borderless: false }).borderless, false, "unless the person said no");
});

test("a running game is seen by its name", () => {
  const list = '"System","4","Services","0","20 K"\r\n"gta5.exe","77","Console","1","9 K"\r\n';
  assert.ok(playing(list)); assert.ok(!playing('"explorer.exe","1"\r\n')); assert.ok(playing('"ragemp_v.exe","1"', ["ragemp_v.exe"])); assert.ok(!playing(""));
});

test("changes the files of both editions and keeps the first ones", async () => {
  const docs = mkdtempSync(join(tmpdir(), "screen-")), at = (f) => join(docs, "Rockstar Games", f);
  assert.deepEqual(await makeBorderless(docs), { changed: 0, failed: "" }, "no game here"); assert.ok(!existsSync(at("")));
  for (const f of ["GTA V", "GTAV Enhanced"]) { mkdirSync(at(f), { recursive: true }); writeFileSync(join(at(f), "settings.xml"), xml(0)); }
  assert.deepEqual(await makeBorderless(docs), { changed: 2, failed: "" });
  assert.equal(readFileSync(join(at("GTA V"), "settings.xml"), "utf8"), xml(2)); assert.equal(readFileSync(join(at("GTA V"), "settings.xml.dodatok"), "utf8"), xml(0));
  assert.deepEqual(await makeBorderless(docs), { changed: 0, failed: "" }, "nothing twice");
  writeFileSync(join(at("GTA V"), "settings.xml"), xml(0).replace("1920", "1280"));
  assert.equal((await makeBorderless(docs)).changed, 1, "chosen anew in the game"); assert.equal(readFileSync(join(at("GTA V"), "settings.xml.dodatok"), "utf8"), xml(0), "the very first file stays");
});
