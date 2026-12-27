/** The new scale of a box of this size whose corner was pulled by dx and dy: the middle of what both sides ask for, from 0.6 to 2. */
export const pulled = (from, dx, dy, width, height) => Math.round(Math.min(2, Math.max(0.6, from * (1 + (dx / width + dy / height) / 2))) * 100) / 100;
