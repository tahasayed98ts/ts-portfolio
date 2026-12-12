import type { Side } from "@/content/yusi";

/**
 * Where YuSi floats, in viewport pixels (his top-left corner). A `tucked` spot is partly behind the
 * screen edge: he peeks in from there when every full spot would cover something.
 */
export type Spot = { key: string; side: Side; x: number; y: number; tucked: boolean };

/** Things he shouldn't cover: text, controls, real images and the marked mockups and cards. */
const content = [
  "h1", "h2", "h3", "h4", "p", "li", "a", "button", "label", "input", "textarea", "blockquote", "figcaption",
  "[role=tab]", "[role=tabpanel]", "img:not([alt=''])", "video", "[data-yusi]",
].join(",");

/** How much of him hides behind the edge when tucked. */
const tuck = 0.3;

/**
 * Picks the clearest of a few spots down the left and right edges. Each is scored by how much
 * content it would cover, then by preferences: the section's side, the bottom of the screen, fully
 * in view rather than tucked, and (a little) staying where he is, so he doesn't dither.
 */
export function chooseSpot({
  width,
  height,
  preferred,
  current,
  lock,
  ignore,
}: {
  width: number;
  height: number;
  preferred: Side;
  current: Spot | null;
  /** While the chat is open: the bottom of this side, fully in view, beside the chat window. */
  lock?: Side;
  /** YuSi's own elements (him, his tips and the chat). */
  ignore: Element;
}): Spot {
  const vw = document.documentElement.clientWidth;
  const vh = window.innerHeight;
  const phone = vw < 640;
  const margin = phone ? 12 : 20;

  const rows = [
    { key: "bottom", y: vh - margin - height, cost: 0 },
    ...(phone || lock ? [] : [
      { key: "low", y: vh * 0.7 - height / 2, cost: 1 },
      { key: "mid", y: vh * 0.5 - height / 2, cost: 2 },
    ]),
  ];
  const columns = ([
    { side: "left", x: margin, tucked: false },
    { side: "left", x: -Math.round(width * tuck), tucked: true },
    { side: "right", x: vw - margin - width, tucked: false },
    { side: "right", x: vw - Math.round(width * (1 - tuck)), tucked: true },
  ] as const).filter((column) => !lock || (column.side === lock && !column.tucked));

  const boxes = contentBoxes(vw, vh, ignore);
  let best: { spot: Spot; score: number } | null = null;
  for (const column of columns) {
    for (const row of rows) {
      const key = `${column.side}-${column.tucked ? "tucked-" : ""}${row.key}`;
      const covered = coverage(boxes, vw, column.x, row.y, width, height);
      const score =
        covered * 3 +
        row.cost +
        (column.side === preferred ? 0 : 3) +
        (column.tucked ? 5 : 0) -
        (current?.key === key ? 2 : 0);
      if (!best || score < best.score) {
        best = { spot: { key, side: column.side, x: column.x, y: row.y, tucked: column.tucked }, score };
      }
    }
  }
  return best!.spot;
}

type Box = { left: number; top: number; right: number; bottom: number };

function contentBoxes(vw: number, vh: number, ignore: Element): Box[] {
  const boxes: Box[] = [];
  for (const element of document.querySelectorAll(content)) {
    if (ignore.contains(element) || element.closest("header")) continue;
    const r = element.getBoundingClientRect();
    // Skips the hidden and the screen-reader-only (1px) ones, and anything off screen.
    if (r.width < 4 || r.height < 4 || r.bottom < 0 || r.top > vh || r.right < 0 || r.left > vw) continue;
    boxes.push({ left: r.left, top: r.top, right: r.right, bottom: r.bottom });
  }
  return boxes;
}

/** How many of a 5×6 grid of points inside the area fall on content (0 to 30). Points off screen don't count. */
function coverage(boxes: Box[], vw: number, x: number, y: number, width: number, height: number) {
  let hits = 0;
  for (let i = 0; i < 5; i++) {
    const px = x + (width * (i + 0.5)) / 5;
    if (px < 0 || px > vw) continue;
    for (let j = 0; j < 6; j++) {
      const py = y + (height * (j + 0.5)) / 6;
      if (boxes.some((b) => px >= b.left && px <= b.right && py >= b.top && py <= b.bottom)) hits += 1;
    }
  }
  return hits;
}
