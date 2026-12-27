// "Адвокат Бігль": a person tells in their own words what happened. The articles that may fit are found here, in the library of this computer;
// the site gives them to the AI together with the question, and the answer names them by number. Their text is always shown from the library.
import { inLaw, isArticle } from "../ui/codes.js";

/** Enough for the closest articles with their neighbours; the less there is to read, the sooner the answer comes. The site takes up to 130 000. */
export const TEXTS_MAX = 60_000, PARTS_MAX = 600;
export const ASKED_MAX = 20;
// People say it one way, laws another. Each line is the beginnings of words that mean about the same.
const ALIKE = [
  ["коп", "мент", "поліц", "полісмен", "офіцер", "правоохор", "силов", "законник"], ["машин", "тачк", "авто", "транспорт"], ["вбив", "убив", "вбит", "убит", "застрел", "завал", "вбивс"], ["вкра", "укра", "краді", "викра", "поцуп", "угон", "угна", "викрад"],
  ["обшук", "обиск", "огляд", "обшма"], ["затрим", "арешт", "зловил", "закри", "наручник", "взяли"], ["зброя", "зброї", "зброю", "ствол", "пістол", "автомат"], ["швидк", "перевищ", "гнав", "гонк"], ["посвідч", "докум", "паспорт", "жетон"],
  ["гроші", "грошей", "бабк", "хабар", "підкуп"], ["образ", "обізва", "лайк", "лаяв", "мат"], ["лікар", "медик", "швидка", "ems"], ["грабу", "пограб", "розбій", "ограб"], ["адвокат", "захисник"], ["штраф", "покаран", "розшук"], ["заруч", "полон"], ["тікав", "втік", "втеч", "утік", "переслід", "погон"],
  // Short names from the rules of role-play servers. "=" is for a whole word only, so that "бан" does not find a bank.
  ["=дм", "=dm", "deathmatch", "дезматч", "безпричинн"], ["=дб", "=db", "drive", "драйвб", "=давити", "давив", "переїха"], ["=рк", "=rk", "revenge", "=помста", "помст"], ["=пг", "=pg", "powergam", "павергейм", "повергейм"],
  ["=мг", "=mg", "metagam", "метагейм"], ["=нрп", "=nonrp", "=nrp", "нонрп", "нерольов"], ["=рп", "=rp", "roleplay", "рольов", "відіграш", "відігр"], ["=фрп", "=frp", "fearrp", "=страх", "страху"], ["=зз", "=зелена", "=зелену", "=зеленій", "=зеленої"],
  ["=бан", "=бани", "=бану", "=ban", "забан", "блокув", "заблок"], ["=мут", "=муту", "=mute", "замут"], ["=варн", "варну", "=warn", "поперед"], ["=кік", "=kick", "кікну"], ["деморг", "jail"], ["адмін", "=адм", "модер", "хелпер"], ["=чит", "чити", "читер", "cheat", "стороннє", "сторонн"], ["багоюз", "=баг", "=баги", "=багу"], ["=ooc", "=оос"], ["=ic", "=іс"], ["тімкіл", "teamkill", "=тк"], ["мультиак", "твінк", "твін"], ["скарг", "оскарж", "репорт"],
];
const WHOLE = new Set(ALIKE.flat().filter((x) => x[0] === "=").map((x) => x.slice(1)));
/** Whether a word of a text goes with what is looked for: "=бан" is that word, "обшук" any word that begins so. */
export const fits = (word, seek) => seek[0] === "=" ? word === seek.slice(1) : word.startsWith(seek);
/** What to look for from a person's words, one for each word that says something. */
export const seeksOf = (question) => [...new Map(words(question).filter((w) => WHOLE.has(w) || w.length > 2 && !COMMON.has(w)).map((w) => WHOLE.has(w) ? [`=${w}`, w] : [stem(w), w]))];
/** These speak of players and administration, not of characters, so the rules of the server come first. */
const OF_RULES = /^(правил|адмін|модер|хелпер|бан$|бану$|бани$|забан|мут$|муту$|замут|варн|кік|деморг|скарг|репорт|чит$|чити|читер|баг|нонрп|нерольов|рольов|гравц|гравец|метагейм|павергейм|мультиак|твін|(дм|дб|рк|пг|мг|рп|нрп|фрп|зз|тк|dm|db|rk|pg|mg|rp|nrp|frp|ooc|ic|оос)$)/;
const aboutRules = (question) => words(question).some((w) => OF_RULES.test(w));
export const words = (text) => String(text).toLowerCase().replace(/['’ʼ`′]/g, "").match(/[\p{L}\p{N}]+/gu) ?? [];
export const COMMON = new Set("але або без буде був була були було вже він вона вони все від для його йому коли мене мені між мій моя навіть над нас нам ніж під після при про раз свій себе так там тебе тим тобі той тому тут хоча хто цей через чого чому щоб ще що якщо який яка яке які яких мав має мали може можна треба чи таке такий така такі означає значить".split(" "));
/** The beginning of a word stands for all its endings. */
export const stem = (w) => w.length <= 4 ? w : w.slice(0, Math.min(6, w.length - 2));

/** Other beginnings that mean about the same as this word. */
export const alikeOf = (word) => ALIKE.filter((line) => line.some((x) => fits(word, x))).flat();

/** The paragraphs that go with a question: all of them if they fit, otherwise the closest ones with their neighbours, in the order of the books. */
export function partsFor(books, question, most = TEXTS_MAX, count = PARTS_MAX) {
  const all = [];
  for (const [book, laws] of Object.entries(books)) for (const t of Object.values(laws.topics)) t.now.forEach((text, at) => { if (text.trim()) all.push({ book, id: t.id, at, title: t.title, text }); });
  const cost = (p) => p.title.length + p.text.length;
  if (all.length <= count && all.reduce((n, p) => n + cost(p), 0) <= most) return all;
  const asked = new Set(seeksOf(question).map(([s]) => s));
  for (const w of words(question)) for (const x of alikeOf(w)) asked.add(x);
  const seeks = [...asked], bodies = all.map((p) => words(p.text)), titles = new Map(all.map((p) => [`${p.book}:${p.id}`, words(p.title)]));
  const seen = seeks.map((s) => bodies.map((ws) => ws.filter((w) => fits(w, s)).length));
  const worth = seen.map((row) => Math.log(1 + all.length / (1 + row.filter(Boolean).length)));
  const score = all.map((p, i) => seeks.reduce((n, s, k) => n + worth[k] * (seen[k][i] ? 1 + Math.min(seen[k][i], 3) / 6 : 0) + (titles.get(`${p.book}:${p.id}`).some((w) => fits(w, s)) ? worth[k] / 4 : 0), 0) / (1 + bodies[i].length / 400));
  // "8.6 КК" in the question means that very article.
  const refs = new Map([...titles.keys()].map((key) => [key, inLaw(question, all.find((p) => `${p.book}:${p.id}` === key).title)?.numbers ?? []]));
  all.forEach((p, i) => { if (refs.get(`${p.book}:${p.id}`).some((n) => isArticle(p.text, n))) score[i] += 1000; });
  const taken = new Set(); let room = most;
  const take = (i) => { const p = all[i]; if (!p || taken.has(i) || taken.size >= count || cost(p) > room) return; taken.add(i); room -= cost(p); };
  const near = (i, j) => all[j]?.book === all[i].book && all[j]?.id === all[i].id;
  const best = [...score.keys()].filter((i) => score[i] > 0).sort((a, b) => score[b] - score[a]);
  const fill = (list, share) => { const floor = room - most * share, few = taken.size + count * share; for (const i of list) { if (room <= floor || taken.size >= few) break; take(i); for (const j of [i - 1, i + 1]) if (near(i, j)) take(j); } };
  // The laws are many times longer, so the rules of the server have a part of the room kept for them.
  fill(best.slice(0, 3), 1 / 4); fill(best.filter((i) => all[i].book === "rules"), aboutRules(question) ? 1 / 2 : 1 / 4); fill(best, 1);
  return [...taken].sort((a, b) => a - b).map((i) => all[i]);
}

const VERDICTS = ["right", "wrong", "depends", "info", "unknown"];
/** What the site answered, with the articles from this computer; null when it makes no sense. */
export function answerOf(r, parts) {
  if (!VERDICTS.includes(r?.verdict) || typeof r.short !== "string" || !Array.isArray(r.articles)) return null;
  return { verdict: r.verdict, short: r.short.slice(0, 600), why: String(r.why ?? "").slice(0, 4000), articles: r.articles.map((n) => parts[n - 1]).filter(Boolean).slice(0, 8).map(({ book, id, title, text }) => ({ book, id, title, text })) };
}
