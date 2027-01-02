// What a person carries to another computer, or gives a friend, by a key: settings, binds and profile. The site keeps it locked:
// it gets only a name made from the key and what is locked with another part of it, never the key itself.
import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";
import { gunzipSync, gzipSync } from "node:zlib";
import { copyOf, takeCopy } from "./copy.js";
import { vetted } from "./stranger.js";

// No I, L, O, U: they are easy to mistake for others when a key is read aloud.
const LETTERS = "0123456789ABCDEFGHJKMNPQRSTVWXYZ", LENGTH = 20, OPENED_MAX = 8 * 1024 * 1024;
export const newKey = () => Array.from(randomBytes(LENGTH), (b) => LETTERS[b & 31]).join("").match(/.{5}/g).join("-");
/** The key as it was made, however it was typed; empty when it cannot be one. */
export function readKey(typed) {
  const key = String(typed ?? "").toUpperCase().replace(/[\s\p{Pd}]/gu, "").replace(/O/g, "0").replace(/[IL]/g, "1");
  return key.length === LENGTH && [...key].every((c) => LETTERS.includes(c)) ? key : "";
}
const part = (key, what) => Buffer.from(hkdfSync("sha256", readKey(key), "dodatok", what, 32));
/** The name under which the site keeps it. */
export const nameOf = (key) => part(key, "name").toString("base64url");
export function lock(key, data) {
  const iv = randomBytes(12), cipher = createCipheriv("aes-256-gcm", part(key, "lock"), iv);
  const locked = Buffer.concat([cipher.update(gzipSync(JSON.stringify(data))), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), locked]).toString("base64url");
}
/** Null when it was locked with another key or changed on the way. */
export function unlock(key, locked) {
  try {
    const all = Buffer.from(String(locked), "base64url"), open = createDecipheriv("aes-256-gcm", part(key, "lock"), all.subarray(0, 12), { authTagLength: 16 });
    open.setAuthTag(all.subarray(12, 28));
    return JSON.parse(gunzipSync(Buffer.concat([open.update(all.subarray(28)), open.final()]), { maxOutputLength: OPENED_MAX }).toString());
  } catch { return null; }
}

export function packOf(me, settings) { const { v, binds, off, profile, settings: s } = copyOf(me, settings); return { v, binds, off, profile, settings: s }; }
/** Puts the chosen parts in place of what is here; notes, timers, favourites and binds with pictures stay. Somebody else's binds bring no keys that would get in the way. False when it is not a pack. */
export function takePack(me, settings, pack, parts, own = true) {
  if (pack?.v !== 1 || !Array.isArray(pack.binds)) return false;
  const here = copyOf(me, settings), binds = own ? pack.binds : vetted(pack.binds, true).binds;
  // The keys of the program itself are a habit of its person, so a friend's do not come along.
  const { showKey, powerKey, lawsKey, explainKey, wheelKey, setKey, shotKey, recordKey, finesKey, shiftKey, chatKey, ...looks } = pack.settings ?? {}, theirs = own ? pack.settings : { ...here.settings, ...looks };
  return takeCopy(me, settings, { ...here, ...parts.binds && { binds, off: pack.off ?? [] }, ...parts.profile && { profile: pack.profile }, ...parts.settings && { settings: theirs } });
}
