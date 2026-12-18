// The inversion, physical and readable: the thief cannot darken the
// room, but the room itself moves. Rolling display partitions are
// cover you push; shutters are doors you snap. Every guard cone is a
// door you choose to close — or leave open for the gold.
"use strict";
// Push a partition one tile. Rolling is loud: nearby guards hear the
// castors and come to look, which is itself a tool.
function tryPushPartition(gallery, player, dx, dy, events) {
  const tx = Math.floor(player.x + dx * 0.7), ty = Math.floor(player.y + dy * 0.7);
  const part = gallery.partitions.find(p => p.x === tx && p.y === ty);
  if (!part) return false;
  const nx = tx + Math.round(dx), ny = ty + Math.round(dy);
  if (tileBlocked(gallery, nx, ny)) return false;
  if (gallery.relics.some(r => !r.taken && r.x === nx && r.y === ny)) return false;
  part.px = part.x; part.py = part.y; part.x = nx; part.y = ny; part.slide = 1;
  events.push({ kind: "roll", x: nx + 0.5, y: ny + 0.5, radius: 4.5 });
  return true;
}
// Snap the nearest shutter open or shut. A closed shutter cuts cones
// and patrol routes alike; guards reroute around it or wait.
function trySnapShutter(gallery, player, events) {
  let best = null, bestD = 1.6;
  for (const s of gallery.shutters) {
    const d = Math.hypot(s.x + 0.5 - player.x, s.y + 0.5 - player.y);
    if (d < bestD) { bestD = d; best = s; }
  }
  if (!best) return false;
  best.open = !best.open;
  events.push({ kind: "snap", x: best.x + 0.5, y: best.y + 0.5, radius: 3, open: best.open });
  return true;
}
// The shutter cycle: every 12 seconds the museum clock flips every
// shutter at once — doors you closed open, doors you left open shut,
// cones and patrol routes rewrite themselves. The countdown is on the
// rail, so every rush is a wager against the clock: grab the gold
// before the snap, or wait for the board you want.
const SHUTTER_CYCLE_SECONDS = 12;
function tickShutterCycle(state, gallery, dt, events) {
  state.cycleT = (state.cycleT === undefined ? SHUTTER_CYCLE_SECONDS : state.cycleT) - dt;
  if (state.cycleT > 0) return false;
  state.cycleT = SHUTTER_CYCLE_SECONDS;
  for (const s of gallery.shutters) s.open = !s.open;
  events.push({ kind: "cycle", radius: 99 });
  return true;
}
// Cone coverage forecast: what share of the exit route is watched in
// the next seconds if patrols keep their habits. The mirror card
// shows it as a bar; patience is priced against it.
function coneCoverage(gallery, guards, player) {
  const ex = gallery.exit.x + 0.5, ey = gallery.exit.y + 0.5;
  let watched = 0, total = 0;
  for (let i = 0; i <= 10; i++) {
    const t = i / 10, x = player.x + (ex - player.x) * t, y = player.y + (ey - player.y) * t;
    if (tileBlocked(gallery, Math.floor(x), Math.floor(y))) continue;
    total++;
    const probe = { x, y, crouch: false, inShadow: false };
    if (guards.some(gd => guardSees(gd, gallery, probe) > 0)) watched++;
  }
  return total ? Math.round((watched / total) * 100) : 0;
}
