// The administrator has answered an idea: when to say it, and where the person will really see it.

/** An answer nobody told this person about yet. `told` is the last message they heard of. */
export const unheard = (talk, told = 0) => talk?.fresh > 0 && talk.last > (told || 0);

/** Decisions about the person's sets for the shop that nobody told them about yet, the oldest first. */
export const freshVerdicts = (judged = [], told = 0) => judged.filter((s) => s.at > (told || 0)).sort((a, b) => a.at - b.at);

/** A window that is merely open may stand behind the game, and Windows keeps its own notifications away from games. */
export const wayToTell = ({ focused, inGame }) => focused ? "window" : inGame ? "game" : "windows";
