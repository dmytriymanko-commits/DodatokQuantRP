// The administrator has answered an idea: when to say it, and where the person will really see it.

/** An answer nobody told this person about yet. `told` is the last message they heard of. */
export const unheard = (talk, told = 0) => talk?.fresh > 0 && talk.last > (told || 0);

/** A window that is merely open may stand behind the game, and Windows keeps its own notifications away from games. */
export const wayToTell = ({ focused, inGame }) => focused ? "window" : inGame ? "game" : "windows";
