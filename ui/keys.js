/** A bind from somebody else keeps these keys. Letters, space, arrows and the like the player presses all the time: alone or with Shift they would send binds by accident. Digits and Alt are allowed by the owner's wish. */
const QUIET = /^(\d|Alt|F\d{1,2}|num.+|Insert|Home|End|PageUp|PageDown|Delete|Pause|ScrollLock|Mouse\d+)$/;
export const safeKey = (hotkey) => { const parts = hotkey.split(/\+(?=.)/); return parts.some((k) => QUIET.test(k)) || (parts.length > 1 && parts.some((k) => k === "Ctrl" || k === "Alt")); };
