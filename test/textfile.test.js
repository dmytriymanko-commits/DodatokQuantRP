import assert from "node:assert/strict";
import { test } from "node:test";
import { textFile, textName } from "../src/textfile.js";

const topic = (id, title, now) => [id, { id, title, url: `https://forum.test/${id}`, now, seen: now, changedAt: 0 }];
test("all laws and rules go into one file, without what is gone from the forum", () => {
  const at = Date.parse("2027-01-01T23:30:00Z"), books = { laws: { topics: Object.fromEntries([topic("b", "Кодекс 10", ["10.1 Б"]), topic("a", "Кодекс 2", ["2.1 А", "2.2 А"]), topic("c", "Скасований", [])]) }, rules: { topics: Object.fromEntries([topic("r", "Загальні правила", ["1.1 П"])]) } };
  const text = textFile(books, at);
  assert.match(text, /ЗАКОНОДАВЧА БАЗА \(2\)\n1\. Кодекс 2\n2\. Кодекс 10\n/); assert.match(text, /ПРАВИЛА СЕРВЕРА \(1\)/); assert.match(text, /https:\/\/forum\.test\/a\n=+\n\n2\.1 А\n2\.2 А\n/);
  assert.ok(text.includes("1.1 П")); assert.ok(!text.includes("Скасований")); assert.match(text, /2 січня 2027/); assert.equal(textName(at), "Quant-RP-zakony-i-pravyla-2027-01-02.txt");
  assert.equal(textFile({ laws: { topics: {} }, rules: { topics: {} } }), "");
});
