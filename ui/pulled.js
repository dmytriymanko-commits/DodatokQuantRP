/** The new scale of a box of this size whose corner was pulled by dx and dy: the middle of what both sides ask for, from 0.6 to 2. */
export const pulled = (from, dx, dy, width, height) => Math.round(Math.min(2, Math.max(0.6, from * (1 + (dx / width + dy / height) / 2))) * 100) / 100;

/** The least width of the hint with keys, in its own points, and the least height: one row of keys between two lines of words. */
export const HINT_LEAST = 120;
export const leastTall = (row, line) => Math.ceil(16 + 2 * line + row);
/** The new width or height of the hint after its side was pulled outwards by d. */
export const stretched = (from, d, scale, least, most) => Math.round(Math.min(most, Math.max(least, from + d / scale)));
const COLUMN = 160, NARROW = 100, GAP = 16, ROW_GAP = 4;
/** How n keys lie in the hint. `wide` and `tall` are its size inside, 0 where it follows the keys; `row` is the height of one key, `line` that of a line of words.
 * The width says how many columns there are; when the height is too small for them, the columns get narrower, and what still has no place is only counted. */
export function hintGrid(n, { wide = 0, tall = 0, row, line, most = 42, natural = 14 }) {
  const all = Math.min(n, most), fit = (one) => wide ? Math.max(1, Math.floor((wide + GAP) / (one + GAP))) : Infinity;
  const rowsIn = (h) => tall ? Math.max(1, Math.floor((h + ROW_GAP) / (row + ROW_GAP))) : Infinity;
  const lay = (rowsMost) => {
    let cols = wide ? Math.min(fit(COLUMN), all) : Math.ceil(all / Math.min(rowsMost, tall ? all : natural, all));
    if (Math.ceil(all / cols) > rowsMost) cols = Math.min(fit(NARROW), Math.ceil(all / rowsMost));
    const rows = Math.min(rowsMost, Math.ceil(all / cols));
    return { rows, cols, shown: Math.min(all, rows * cols) };
  };
  const first = lay(rowsIn(tall));
  return first.shown < n && tall ? lay(rowsIn(tall - line)) : first;
}
