// Detection with a way back: suspicion fills inside a cone, faster
// up close and sprinting, slower crouched in shadow; break the line
// of sight behind a rolled wall and it drains. A cone that grazes
// you and loses you is a NEAR MISS — the alarm ticks, then forgives.
"use strict";
function tickDetection(state, gallery, guards, player, dt, events) {
  let seen = 0, seer = null;
  for (const gd of guards) {
    const v = guardSees(gd, gallery, player);
    if (v > seen) { seen = v; seer = gd; }
  }
  const noise = player.sprinting ? 1.6 : player.crouch ? 0.55 : 1;
  if (seen > 0) {
    state.detection = Math.min(1, state.detection + seen * noise * dt * 0.85);
    if (seer) { seer.lastSeen = { x: player.x, y: player.y }; seer.suspicion = state.detection; }
    if (state.detection >= 1 && state.mode === "sneak") {
      state.mode = "chased"; state.alarm = Math.min(100, state.alarm + 25);
      for (const gd of guards) { gd.state = "chase"; gd.lastSeen = { x: player.x, y: player.y }; }
      events.push({ kind: "alarm" });
    }
  } else {
    if (state.detection > 0.35 && state.detection < 1 && state.nearMissArmed) {
      state.nearMisses++; state.alarm = Math.min(100, state.alarm + 4);
      state.nearMissArmed = false; state.flash = "NEAR MISS — cone grazed you, alarm +4";
      events.push({ kind: "near-miss" });
    }
    state.detection = Math.max(0, state.detection - dt * (state.mode === "chased" ? 0.12 : 0.3));
    if (state.detection < 0.2) state.nearMissArmed = true;
    if (state.mode === "chased" && state.detection <= 0.05) {
      state.mode = "sneak"; state.flash = "LOST THEM — behind cover, breathe";
      for (const gd of guards) if (gd.state === "chase") { gd.state = "search"; gd.searchT = 3; }
    }
  }
  // Noise events pull guards to investigate the spot, not the thief.
  for (const ev of events) {
    if (ev.radius) for (const gd of guards) {
      if (gd.state === "patrol" && Math.hypot(gd.x - ev.x, gd.y - ev.y) < ev.radius) {
        gd.state = "investigate"; gd.heardAt = { x: ev.x, y: ev.y };
      }
    }
  }
  return seen;
}
// Caught only by touch while chased — cones alone never end a run.
function caughtByTouch(guards, player, state) {
  return state.mode === "chased" && guards.some(gd => Math.hypot(gd.x - player.x, gd.y - player.y) < 0.55);
}
