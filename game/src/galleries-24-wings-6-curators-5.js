// SHUTTERLINE world data: 24 galleries in 6 museum wings, 5 curators.
// A gallery is a top-down floor: fixed walls, rolling display partitions
// the thief can push, shutters that snap open or shut, relic plinths,
// guard patrol routes and one green exit. Layouts are seeded so every
// gallery is the same every run, and patrols can be learned.
"use strict";
const WINGS = [
  { name: "MARBLE HALL",   floor: "#e8e2d2", tile: "#ddd3ba", wall: "#3d4a63", accent: "#c9973f" },
  { name: "GLASS ATRIUM",  floor: "#dcebe8", tile: "#c9ddd8", wall: "#2e5a5e", accent: "#3fa7a0" },
  { name: "VELVET VAULT",  floor: "#e9d8dd", tile: "#dbc2ca", wall: "#5e2e3e", accent: "#b04a6a" },
  { name: "BRASS ARCHIVE", floor: "#ece0c4", tile: "#ddcda3", wall: "#5a4a26", accent: "#c9973f" },
  { name: "NIGHT GARDEN",  floor: "#d8e6d2", tile: "#c2d6b8", wall: "#33502e", accent: "#6aa84f" },
  { name: "OBSERVATORY",   floor: "#d9deee", tile: "#c3cae2", wall: "#33395e", accent: "#7a86c9" },
];
const CURATORS = ["CURATOR VANE", "CURATOR OKAFOR", "CURATOR LINDQVIST", "CURATOR MARSH", "THE HEAD CURATOR"];
const COLS = 22, ROWS = 15;
function seededRandom(seed) {
  let s = seed >>> 0;
  return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
// Build gallery n (1..24): border walls, room dividers with door gaps,
// rolling partitions in open floor, shutter gates in divider gaps,
// relics on plinths, patrol loops, exit on the far wall.
function buildGallery(n) {
  const rnd = seededRandom(9000 + n * 7919);
  const wing = WINGS[Math.floor((n - 1) / 4) % 6];
  const walls = new Set(), partitions = [], shutters = [], relics = [], patrols = [];
  const key = (x, y) => x + "," + y;
  for (let x = 0; x < COLS; x++) { walls.add(key(x, 0)); walls.add(key(x, ROWS - 1)); }
  for (let y = 0; y < ROWS; y++) { walls.add(key(0, y)); walls.add(key(COLS - 1, y)); }
  // Two vertical dividers with two gaps each; one gap gets a shutter.
  const dividers = [7, 14];
  for (const dx of dividers) {
    const gaps = [2 + Math.floor(rnd() * 4), 9 + Math.floor(rnd() * 4)];
    for (let y = 1; y < ROWS - 1; y++) if (!gaps.includes(y)) walls.add(key(dx, y));
    shutters.push({ x: dx, y: gaps[0], open: true, id: shutters.length });
    shutters.push({ x: dx, y: gaps[1], open: rnd() > 0.5, id: shutters.length });
  }
  // Horizontal stub walls for cover pockets.
  for (let i = 0; i < 5; i++) {
    const sx = 2 + Math.floor(rnd() * 17), sy = 2 + Math.floor(rnd() * 11), len = 2 + Math.floor(rnd() * 3);
    for (let k = 0; k < len; k++) if (sx + k < COLS - 1 && !dividers.includes(sx + k)) walls.add(key(sx + k, sy));
  }
  const free = (x, y) => !walls.has(key(x, y)) && !partitions.some(p => p.x === x && p.y === y)
    && !shutters.some(s => s.x === x && s.y === y);
  // Rolling display partitions: pushable cover that reshapes sightlines.
  let tries = 0;
  while (partitions.length < 7 && tries++ < 300) {
    const x = 2 + Math.floor(rnd() * 18), y = 2 + Math.floor(rnd() * 11);
    if (free(x, y) && !(x < 4 && y > ROWS - 5)) partitions.push({ x, y, px: x, py: y, slide: 0 });
  }
  // Relic plinths: 3 per gallery, one gilded (the YOUR CALL prize).
  tries = 0;
  while (relics.length < 3 && tries++ < 300) {
    const x = 9 + Math.floor(rnd() * 11), y = 1 + Math.floor(rnd() * 13);
    if (free(x, y) && !relics.some(r => r.x === x && r.y === y))
      relics.push({ x, y, taken: false, gilded: relics.length === 0, idx: (n * 3 + relics.length) % 60 });
  }
  // Patrol loops: rectangles guards walk and re-walk, learnable.
  const guardCount = 3 + Math.floor(n / 4);
  for (let g = 0; g < guardCount; g++) {
    const cx = 4 + Math.floor(rnd() * 15), cy = 3 + Math.floor(rnd() * 9);
    const w = 2 + Math.floor(rnd() * 3), h = 2 + Math.floor(rnd() * 3);
    patrols.push([[cx - w, cy - h], [cx + w, cy - h], [cx + w, cy + h], [cx - w, cy + h]]
      .map(([x, y]) => [Math.max(1, Math.min(COLS - 2, x)), Math.max(1, Math.min(ROWS - 2, y))]));
  }
  return {
    n, wing, walls, partitions, shutters, relics, patrols,
    start: { x: 1.5, y: ROWS - 2.5 }, exit: { x: COLS - 2, y: 1 },
    curator: n % 5 === 0 ? CURATORS[Math.floor(n / 5) - 1] : null,
  };
}
function tileBlocked(g, x, y) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return true;
  if (g.walls.has(x + "," + y)) return true;
  if (g.partitions.some(p => p.x === x && p.y === y)) return true;
  if (g.shutters.some(s => s.x === x && s.y === y && !s.open)) return true;
  return false;
}
// Sight blockers are the same tiles: a closed shutter or a rolled
// partition cuts a vision cone exactly where the player expects.
function lineOfSight(g, x0, y0, x1, y1) {
  const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 4);
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    if (tileBlocked(g, Math.floor(x0 + (x1 - x0) * t), Math.floor(y0 + (y1 - y0) * t))) return false;
  }
  return true;
}
