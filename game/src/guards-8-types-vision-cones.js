// Eight guard types. Every guard is a classic stealth guard first:
// a body you can see against the floor, a vision cone that stops at
// cover, a patrol you can learn, footsteps you can hear. Types differ
// in cone shape, speed, pause habit and what raises their suspicion.
"use strict";
const GUARD_TYPES = [
  { name: "WATCHMAN",   color: "#c0392b", range: 5.2, fov: 1.15, speed: 1.15, pause: 1.2, note: "standard cone, steady patrol" },
  { name: "LANTERNMAN", color: "#d35400", range: 6.4, fov: 0.8,  speed: 0.95, pause: 0.6, note: "long narrow lantern beam" },
  { name: "DOG HANDLER",color: "#8e44ad", range: 4.2, fov: 1.5,  speed: 1.3,  pause: 0.4, note: "wide cone, hears sprinting" },
  { name: "CURATOR'S AIDE", color: "#2471a3", range: 5.6, fov: 1.0, speed: 1.0, pause: 2.2, note: "long pauses at plinths" },
  { name: "NIGHT PORTER", color: "#117a65", range: 4.8, fov: 1.3, speed: 1.45, pause: 0.3, note: "fast legs, short looks" },
  { name: "ARCHIVIST",  color: "#7d6608", range: 6.0, fov: 0.95, speed: 0.85, pause: 1.8, note: "slow, deep stare" },
  { name: "TWIN PATROL",color: "#a93226", range: 5.0, fov: 1.05, speed: 1.2,  pause: 0.9, note: "checks behind on turns" },
  { name: "HEAD CURATOR", color: "#1b2631", range: 7.0, fov: 1.25, speed: 1.25, pause: 1.0, note: "boss cone, instant suspicion" },
];
function makeGuards(gallery) {
  return gallery.patrols.map((route, i) => {
    const type = GUARD_TYPES[(gallery.n + i) % (gallery.curator ? 8 : 7)];
    return {
      type, route, wp: i % route.length,
      x: route[i % route.length][0] + 0.5, y: route[i % route.length][1] + 0.5,
      angle: 0, state: "patrol", suspicion: 0, pauseT: 0, stepT: Math.random(),
      lastSeen: null, searchT: 0, heardAt: null,
    };
  });
}
// One guard tick: follow the patrol, pause and look, investigate a
// noise or a glimpse, chase on full suspicion, then search and give
// up — detection always leaves a recovery route behind cover.
function tickGuard(gd, gallery, player, dt, events) {
  const target = gd.state === "chase" && gd.lastSeen ? gd.lastSeen
    : gd.state === "investigate" && gd.heardAt ? gd.heardAt
    : { x: gd.route[gd.wp][0] + 0.5, y: gd.route[gd.wp][1] + 0.5 };
  const dx = target.x - gd.x, dy = target.y - gd.y, dist = Math.hypot(dx, dy);
  if (gd.pauseT > 0) {
    gd.pauseT -= dt;
    gd.angle += Math.sin(performance.now() / 700 + gd.wp) * dt * 0.7; // look around
    return;
  }
  if (dist < 0.15) {
    if (gd.state === "investigate") { gd.state = "patrol"; gd.heardAt = null; gd.pauseT = 1.4; }
    else if (gd.state === "chase") { gd.state = "search"; gd.searchT = 3; }
    else { gd.wp = (gd.wp + 1) % gd.route.length; gd.pauseT = gd.type.pause; }
    return;
  }
  if (gd.state === "search") {
    gd.searchT -= dt; gd.angle += dt * 1.6;
    if (gd.searchT <= 0) { gd.state = "patrol"; gd.suspicion = 0.3; }
    return;
  }
  const sp = gd.type.speed * (gd.state === "chase" ? 1.55 : 1);
  const nx = gd.x + (dx / dist) * sp * dt, ny = gd.y + (dy / dist) * sp * dt;
  if (!tileBlocked(gallery, Math.floor(nx), Math.floor(gd.y))) gd.x = nx;
  if (!tileBlocked(gallery, Math.floor(gd.x), Math.floor(ny))) gd.y = ny;
  gd.angle = Math.atan2(dy, dx);
  gd.stepT -= dt * sp;
  if (gd.stepT <= 0) { gd.stepT = 0.42; events.push({ kind: "footstep", x: gd.x, y: gd.y }); }
}
// Can this guard see the thief right now? Cone + range + cover, with
// crouching and shadow shrinking the effective range.
function guardSees(gd, gallery, player) {
  const dx = player.x - gd.x, dy = player.y - gd.y, dist = Math.hypot(dx, dy);
  const range = gd.type.range * (player.crouch ? 0.62 : 1) * (player.inShadow ? 0.7 : 1);
  if (dist > range) return 0;
  let da = Math.atan2(dy, dx) - gd.angle;
  while (da > Math.PI) da -= Math.PI * 2;
  while (da < -Math.PI) da += Math.PI * 2;
  if (Math.abs(da) > gd.type.fov / 2 && dist > 0.8) return 0;
  if (!lineOfSight(gallery, gd.x, gd.y, player.x, player.y)) return 0;
  return Math.max(0.15, 1 - dist / range); // closer = seen faster
}
function guardIntent(gd) {
  const next = gd.route[(gd.wp + 1) % gd.route.length];
  const then = gd.route[(gd.wp + 2) % gd.route.length];
  const compass = ([x, y]) => (y < gd.y - 1 ? "N" : y > gd.y + 1 ? "S" : "") + (x < gd.x - 1 ? "W" : x > gd.x + 1 ? "E" : "") || "HERE";
  return gd.state.toUpperCase() + " → " + compass(next) + " THEN " + compass(then);
}
