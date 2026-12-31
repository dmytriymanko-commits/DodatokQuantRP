/** The sections in the person's own order. One that is new to them stands at the end. */
export function inOrder(sections, order = []) {
  const place = ([id]) => { const i = order.indexOf(id); return i < 0 ? order.length : i; };
  return [...sections].sort((a, b) => place(a) - place(b));
}
/** The tiles of the home page as the owner of Dodatok has them: so everybody begins. */
const FIRST_TILES = ["binder", "laws", "explain", "timers", "rules", "notes"];
/** The person's own order of the tiles; who only arranged the menu keeps the tiles as in the menu. */
export const tilesOf = ({ tiles = [], order = [] }) => tiles.length || order.length ? tiles : FIRST_TILES;
/** The list with one thing moved to another place. */
export function moved(list, from, to) { const out = [...list]; out.splice(to, 0, ...out.splice(from, 1)); return out; }

/**
 * Lets the buttons of a menu change places while the mouse holds one: only up and down, or only sideways where they stand in a row.
 * `onmove(from, to)` is called once it is let go. Alt with an arrow does the same from the keyboard.
 */
export function sortable(menu, onmove) {
  const items = () => [...menu.children];
  menu.addEventListener("pointerdown", (e) => {
    const item = e.target.closest("button"), all = items(), from = all.indexOf(item);
    if (e.button !== 0 || from < 0 || all.length < 2) return;
    const boxes = all.map((x) => x.getBoundingClientRect()), row = Math.abs(boxes[1].top - boxes[0].top) < 4;
    const start = (b) => row ? b.left : b.top, size = (b) => row ? b.width : b.height, at = (ev) => row ? ev.clientX : ev.clientY, shift = (px) => px ? `translate${row ? "X" : "Y"}(${px}px)` : "";
    const gap = start(boxes[1]) - start(boxes[0]) - size(boxes[0]), low = start(boxes[0]) - start(boxes[from]), high = start(boxes.at(-1)) + size(boxes.at(-1)) - start(boxes[from]) - size(boxes[from]);
    let to = from, dragging = false;
    const move = (ev) => {
      const by = at(ev) - at(e);
      if (!dragging) { if (Math.abs(by) < 6) return; dragging = true; menu.dataset.sorting = "1"; item.classList.add("held"); item.setPointerCapture(e.pointerId); }
      const px = Math.min(high, Math.max(low, by)), near = start(boxes[from]) + px, far = near + size(boxes[from]);
      // The edge that goes first decides, so a wide button also passes a narrow one.
      to = boxes.filter((b, i) => i !== from && start(b) + size(b) / 2 < (i < from ? near : far)).length;
      const step = size(boxes[from]) + gap;
      all.forEach((x, i) => { x.style.transform = shift(i === from ? px : i > from && i <= to ? -step : i < from && i >= to ? step : 0); });
    };
    const end = (ev) => {
      for (const [name, fn] of [["pointermove", move], ["pointerup", end], ["pointercancel", end]]) removeEventListener(name, fn);
      if (!dragging) return;
      delete menu.dataset.sorting; item.classList.remove("held"); all.forEach((x) => { x.style.transform = ""; });
      // The click that follows a move does not open the section.
      const quiet = (c) => { c.stopPropagation(); c.preventDefault(); };
      addEventListener("click", quiet, { capture: true, once: true }); setTimeout(() => removeEventListener("click", quiet, true));
      if (ev.type === "pointerup" && to !== from) onmove(from, to);
    };
    for (const [name, fn] of [["pointermove", move], ["pointerup", end], ["pointercancel", end]]) addEventListener(name, fn);
  });
  menu.addEventListener("keydown", (e) => {
    const from = items().indexOf(e.target.closest("button")), to = from + ({ ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[e.key] ?? 0);
    if (!e.altKey || from < 0 || to === from || to < 0 || to >= items().length) return;
    e.preventDefault(); onmove(from, to);
  });
}

/** Stands the tiles in this order. An odd last one takes the whole row, so no hole is left beside it. */
export function stand(tiles) { tiles.forEach((x, i) => { x.style.order = i + 1; x.classList.toggle("full", tiles.length % 2 === 1 && i === tiles.length - 1); }); }
/**
 * Lets the tiles of a page in two columns change places while the mouse holds one, in any direction. The rest make way at once.
 * `onend(ids)` is called when it is let go, with the new order or null. Alt with an arrow does the same from the keyboard.
 */
export function sortableTiles(box, onend) {
  const tiles = () => [...box.querySelectorAll(":scope > [data-tile]")].sort((a, b) => a.style.order - b.style.order);
  const ids = () => tiles().map((x) => x.dataset.tile), spot = (x) => ({ left: x.offsetLeft, top: x.offsetTop, width: x.offsetWidth, height: x.offsetHeight });
  stand([...box.querySelectorAll(":scope > [data-tile]")]);
  box.addEventListener("pointerdown", (e) => {
    const item = e.target.closest("[data-tile]");
    if (e.button !== 0 || !item || tiles().length < 2) return;
    const before = ids().join(), point = (ev) => { const b = box.getBoundingClientRect(); return { x: ev.clientX - b.left + box.scrollLeft, y: ev.clientY - b.top + box.scrollTop }; };
    const home = spot(item), first = point(e), grip = { x: first.x - home.left, y: first.y - home.top };
    let dragging = false, last = null, over = null;
    const follow = (p) => { const s = spot(item); item.style.transform = `translate(${p.x - Math.min(grip.x, s.width - 12) - s.left}px, ${p.y - Math.min(grip.y, s.height - 8) - s.top}px)`; };
    const step = () => {
      const p = point(last), hit = tiles().find((x) => { const s = spot(x); return p.x >= s.left && p.x < s.left + s.width && p.y >= s.top && p.y < s.top + s.height; }) ?? null;
      // A tile is passed once on entering it: when it is taller than the held one, the two would otherwise swap back and forth.
      if (hit && hit !== item && hit !== over) {
        const list = tiles(), was = new Map(list.map((x) => [x, spot(x)]));
        stand(moved(list, list.indexOf(item), list.indexOf(hit)));
        for (const x of list) { const a = was.get(x), b = spot(x); if (x !== item && (a.left !== b.left || a.top !== b.top)) x.animate([{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px)` }, { transform: "none" }], { duration: matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 170, easing: "ease-out" }); }
      }
      over = hit; follow(p);
    };
    const move = (ev) => {
      last = ev;
      if (!dragging) { if (Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) < 6) return; dragging = true; box.dataset.sorting = "1"; item.classList.add("held"); item.setPointerCapture(e.pointerId); }
      const b = box.getBoundingClientRect(); if (ev.clientY < b.top + 30) box.scrollTop -= 14; else if (ev.clientY > b.bottom - 30) box.scrollTop += 14;
      step();
    };
    const end = (ev) => {
      for (const [name, fn] of [["pointermove", move], ["pointerup", end], ["pointercancel", end]]) removeEventListener(name, fn);
      if (!dragging) return;
      delete box.dataset.sorting; item.classList.remove("held"); item.style.transform = "";
      const quiet = (c) => { c.stopPropagation(); c.preventDefault(); };
      addEventListener("click", quiet, { capture: true, once: true }); setTimeout(() => removeEventListener("click", quiet, true));
      onend(ev.type === "pointerup" && ids().join() !== before ? ids() : null);
    };
    for (const [name, fn] of [["pointermove", move], ["pointerup", end], ["pointercancel", end]]) addEventListener(name, fn);
  });
  box.addEventListener("keydown", (e) => {
    const list = tiles(), from = list.indexOf(e.target.closest("[data-tile]")), to = from + ({ ArrowUp: -2, ArrowLeft: -1, ArrowDown: 2, ArrowRight: 1 }[e.key] ?? 0);
    if (!e.altKey || from < 0 || to === from || to < 0 || to >= list.length) return;
    e.preventDefault(); onend(moved(list, from, to).map((x) => x.dataset.tile));
  });
}
