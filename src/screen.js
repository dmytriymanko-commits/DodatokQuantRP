// The game's own choice of screen, kept in its settings.xml: 0 the whole screen, 1 a window, 2 a borderless window.
// Windows shows nothing above a game that holds the whole screen, so Dodatok changes 0 to 2 while the game is closed:
// an open game keeps its settings in memory and would write over the file. Nothing else in the file is touched.
import { copyFile, readFile, rename, rm, writeFile } from "node:fs/promises";
import { constants } from "node:fs";
import { join } from "node:path";

const FOLDERS = ["GTA V", "GTAV Enhanced"], PLACE = /(<Windowed\s+value=")0("\s*\/>)/;
const GAMES = ["GTA5.exe", "GTA5_Enhanced.exe"];

/** The text with a borderless window, or null when the game does not hold the whole screen or the file looks different. */
export const borderless = (text) => PLACE.test(text) && text.trimEnd().endsWith("</Settings>") ? text.replace(PLACE, (_, before, after) => `${before}2${after}`) : null;

/** Whether one of the games is among the running programs, as `tasklist /FO CSV /NH` prints them. */
export function playing(list, games = []) {
  const names = new Set([...GAMES, ...games].map((n) => n.toLowerCase()));
  return list.split(/\r?\n/).some((line) => names.has(/^"([^"]+)"/.exec(line)?.[1].toLowerCase()));
}

/** Goes through the settings of both editions. The first change leaves the file as it was beside it, as settings.xml.dodatok. */
export async function makeBorderless(documents) {
  const done = { changed: 0, failed: "" };
  for (const folder of FOLDERS) {
    const file = join(documents, "Rockstar Games", folder, "settings.xml"), fresh = `${file}.new`;
    try {
      // latin1 keeps every byte as it is, whatever the file is written in.
      const next = borderless(await readFile(file, "latin1"));
      if (next === null) continue;
      await copyFile(file, `${file}.dodatok`, constants.COPYFILE_EXCL).catch((e) => { if (e.code !== "EEXIST") throw e; });
      await writeFile(fresh, next, "latin1");
      await rename(fresh, file);
      done.changed++;
    } catch (e) {
      if (e.code === "ENOENT") continue;
      done.failed = e.code ?? e.message; await rm(fresh, { force: true }).catch(() => {});
    }
  }
  return done;
}
