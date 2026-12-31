// The tablet works for whoever is signed in on the family's site. It keeps a secret; the person agrees on the site, the browser
// brings a ticket back to this computer (src/doorway.js), and from then on the site answers whose tablet this is.
// The address the browser opens holds only the secret's hash.
import { createHash, randomBytes } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { T } from "../ui/lang.js";

export const newSecret = () => randomBytes(32).toString("base64url");
export const keyOf = (secret) => createHash("sha256").update(secret).digest("base64url");

const fromDiscord = (at) => typeof at === "string" && at.startsWith("https://cdn.discordapp.com/") ? at : "";
/** The photo as in Discord: the still one, and the moving copy and the frame when the person has them. */
function lookOf(u) {
  const moving = fromDiscord(u.moving), src = fromDiscord(u.frame?.src), still = fromDiscord(u.frame?.still);
  return { avatar: fromDiscord(u.avatar), ...(moving ? { moving } : {}), ...(src ? { frame: { src, ...(still ? { still } : {}) } } : {}) };
}

export function createSite({ url, version = "", using = () => false, fetch = globalThis.fetch }) {
  const ask = (secret, method = "GET") => fetch(`${url}/binder/me`, { method, redirect: "manual", headers: { authorization: `Bearer ${secret}`, "x-dodatok": version, "x-dodatok-use": using() ? "1" : "0" }, signal: AbortSignal.timeout(15_000) });
  /** The person; null when the site does not know this tablet; {blocked: reason} when the administrator closed the program to them. Throws when the site gave no clear answer. */
  async function who(secret) {
    const answer = await ask(secret);
    if (answer.status === 401) {
      // A guard that stands before the site during an attack may refuse as well, with a page of its own: that is not the site's answer, and the person stays in.
      const why = await answer.json().catch(() => { throw new Error("somebody before the site answered 401"); });
      return why?.error === "blocked" ? { blocked: String(why.reason ?? "") } : null;
    }
    if (!answer.ok) throw new Error(`the site answered ${answer.status}`);
    const u = await answer.json();
    if (typeof u.id !== "string" || typeof u.name !== "string" || !u.name) throw new Error("the site sent no person");
    return { id: u.id, name: u.name, username: String(u.username ?? ""), ...lookOf(u), ...(u.admin === true ? { admin: true, ideas: Number(u.ideas) || 0, rates: Number(u.rates) || 0, sets: Number(u.sets) || 0 } : {}), ...(u.rated === true ? { rated: true } : {}), ...(u.pause === true ? { pause: true } : {}), ...(u.tester === true ? { tester: true } : {}), ...(["enter", "set"].includes(u.code) ? { code: u.code } : {}), ...(u.refresh ? { refresh: Object.fromEntries(["laws", "rules"].filter((b) => Number.isFinite(u.refresh[b])).map((b) => [b, u.refresh[b]])) } : {}), ...(Array.isArray(u.closed) ? { closed: u.closed.map(String) } : {}), ...(Number.isFinite(u.copy) ? { copy: u.copy } : {}), ...(Number(u.talk?.open) > 0 ? { talk: { open: Number(u.talk.open), fresh: Number(u.talk.fresh) || 0, last: Number(u.talk.last) || 0 } } : {}), ...(Array.isArray(u.judged) && u.judged.length ? { judged: u.judged.slice(0, 5).map((s) => ({ title: String(s.title).slice(0, 60), reason: String(s.reason ?? "").slice(0, 300), at: Number(s.at) || 0 })) } : {}), ...(u.notice?.text ? { notice: { id: Number(u.notice.id), text: String(u.notice.text), at: Number(u.notice.at) } } : {}), ...(Array.isArray(u.hidden) && u.hidden.length ? { hidden: u.hidden.map(String) } : {}) };
  }
  /** The shop, the ideas and the administrator's desk. Returns what the site sent, or {error} in words for the person. */
  async function api(secret, path, method = "GET", body, patience = 20_000) {
    let answer;
    try {
      answer = await fetch(`${url}/binder/${path}`, { method, redirect: "manual", signal: AbortSignal.timeout(patience),
        headers: { authorization: `Bearer ${secret}`, "x-dodatok": version, ...(body ? { "content-type": "application/json" } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
      if (answer.status === 204) return {};
      const data = await answer.json();
      if (answer.ok) return data;
      if (typeof data.error === "string" && answer.status !== 401) return { error: T(data.error) };
    } catch (e) { console.error("site:", e.message); }
    return { error: answer?.status === 401 ? T("Сайт не впізнав планшет. Увійдіть на сайті ще раз.") : T("Сайт не відповідає. Перевірте інтернет і спробуйте ще раз.") };
  }
  /** A screenshot from an idea or a talk. Nothing when the site does not give it to this person. */
  async function picture(secret, id) {
    try {
      const answer = await fetch(`${url}/binder/picture/${Number(id)}`, { redirect: "manual", headers: { authorization: `Bearer ${secret}`, "x-dodatok": version }, signal: AbortSignal.timeout(30_000) }), type = answer.headers.get("content-type") ?? "";
      return answer.ok && ["image/jpeg", "image/png", "image/webp"].includes(type) ? { type, data: Buffer.from(await answer.arrayBuffer()) } : null;
    } catch (e) { console.error("site:", e.message); return null; }
  }
  return {
    who, api, picture,
    page: (secret, port) => `${url}/binder?key=${keyOf(secret)}&port=${port}`,
    home: `${url}/binder`,
    invite: `${url}/dodatok`,
    claim: (secret, ticket) => api(secret, "claim", "POST", { ticket }),
    forget: (secret) => ask(secret, "DELETE").then(() => {}, () => {}),
    /** Asks until the person agrees. A lost connection does not end the waiting, only `signal` or the time does. */
    async wait(secret, { signal, every = 3000, until = Date.now() + 10 * 60_000 }) {
      let trouble;
      while (!signal.aborted && Date.now() < until) {
        try { trouble = undefined; const user = await who(secret); if (user) return user; } catch (e) { trouble = e; }
        await sleep(every, undefined, { signal }).catch(() => {});
      }
      if (signal.aborted) return null;
      throw new Error(trouble ? T("Сайт не відповідає. Перевірте інтернет і спробуйте ще раз.") : T("Час на підключення вийшов. Спробуйте ще раз."));
    },
  };
}
