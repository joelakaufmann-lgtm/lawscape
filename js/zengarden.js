// Tabletop zen garden — rules only, no canvas, so they can be tested.
//
// The tray is a grid of sand cells with a few stones. Dragging the rake across
// a cell combs its grooves in the direction of travel. Each pattern asks for a
// particular combing; the garden is "settled" when most cells match.

export const ZEN = { cols: 14, rows: 9, settleAt: 0.9 };

// Groove directions.
export const SMOOTH = 0;
export const ACROSS = 1;
export const DOWN = 2;
export const FALLING = 3;
export const RISING = 4;

const STONE_SETS = [
  [{ x: 3, y: 2 }, { x: 10, y: 6 }],
  [{ x: 7, y: 4 }],
  [{ x: 2, y: 6 }, { x: 6, y: 2 }, { x: 11, y: 4 }],
];

// Tangent of a circle around (cx, cy), snapped to one of the four groove directions.
function ringDirection(x, y, cx, cy) {
  const angle = Math.atan2(y - cy, x - cx) + Math.PI / 2;
  const turn = ((Math.round(angle / (Math.PI / 4)) % 4) + 4) % 4;
  return [ACROSS, FALLING, DOWN, RISING][turn];
}

export const ZEN_PATTERNS = [
  { id: 'still', name: 'Still Water', hint: 'Comb every row straight across.',
    target: () => ACROSS },
  { id: 'rain', name: 'Falling Rain', hint: 'Comb the left half straight down and the right half across.',
    target: (x, _y, garden) => (x < garden.cols / 2 ? DOWN : ACROSS) },
  { id: 'ripples', name: 'Ripples', hint: 'Circle each stone within two cells; comb the open sand across.',
    target: (x, y, garden) => {
      let best = null, bestDistance = Infinity;
      for (const stone of garden.stones) {
        const distance = Math.hypot(x - stone.x, y - stone.y);
        if (distance < bestDistance) { best = stone; bestDistance = distance; }
      }
      return best && bestDistance <= 2.3 ? ringDirection(x, y, best.x, best.y) : ACROSS;
    } },
];

export function newGarden(patternIndex = 0) {
  const index = ((Math.trunc(patternIndex) % ZEN_PATTERNS.length) + ZEN_PATTERNS.length) % ZEN_PATTERNS.length;
  const garden = {
    cols: ZEN.cols, rows: ZEN.rows, patternIndex: index,
    stones: STONE_SETS[index % STONE_SETS.length].map((stone) => ({ ...stone })),
    cells: new Array(ZEN.cols * ZEN.rows).fill(SMOOTH),
    strokes: 0,
  };
  return garden;
}

export const zenPattern = (garden) => ZEN_PATTERNS[garden.patternIndex];
export const isStone = (garden, x, y) => garden.stones.some((stone) => stone.x === x && stone.y === y);
const inTray = (garden, x, y) => Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < garden.cols && y < garden.rows;

// Direction of a rake stroke from its screen movement (y grows downward).
export function directionFromDrag(dx, dy) {
  if (!dx && !dy) return SMOOTH;
  const turn = ((Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) % 4) + 4) % 4;
  return [ACROSS, FALLING, DOWN, RISING][turn];
}

// The flat brush lifts ridges locally without disturbing neighboring strokes.
export function brush(garden, x, y) {
  if (!inTray(garden, x, y) || isStone(garden,x,y)) return false;
  const index=y*garden.cols+x;
  if (garden.cells[index]===SMOOTH) return false;
  garden.cells[index]=SMOOTH;
  garden.strokes++;
  return true;
}

// Comb one cell. Returns true when the sand changed.
export function rake(garden, x, y, direction) {
  if (!inTray(garden, x, y) || isStone(garden, x, y)) return false;
  if (![ACROSS, DOWN, FALLING, RISING].includes(direction)) return false;
  const index = y * garden.cols + x;
  if (garden.cells[index] === direction) return false;
  garden.cells[index] = direction;
  garden.strokes += 1;
  return true;
}

export function targetAt(garden, x, y) {
  return zenPattern(garden).target(x, y, garden);
}

// Share of sand cells combed the way the pattern asks, 0..1.
export function zenScore(garden) {
  let sand = 0, matched = 0;
  for (let y = 0; y < garden.rows; y++) {
    for (let x = 0; x < garden.cols; x++) {
      if (isStone(garden, x, y)) continue;
      sand += 1;
      if (garden.cells[y * garden.cols + x] === targetAt(garden, x, y)) matched += 1;
    }
  }
  return sand ? matched / sand : 0;
}

export const zenSettled = (garden) => zenScore(garden) >= ZEN.settleAt;
