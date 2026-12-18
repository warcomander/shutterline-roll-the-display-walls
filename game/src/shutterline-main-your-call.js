// SHUTTERLINE main: title, HUD, YOUR CALL panel, input, game loop.
// ROLL THE DISPLAY WALLS, SNAP THE SHUTTERS — EVERY GUARD'S CONE IS
// A DOOR YOU CLOSE, OR LEAVE OPEN FOR THE GOLD.
// 24 galleries, 8 guard types, 60 relics, 36 tools, 6 wings, 5 curators.
"use strict";
const canvas = document.getElementById("game"), ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
const state = {
  galleryN: 1, loot: 0, relicsTaken: 0, toolsOwned: 6, alarm: 0,
  detection: 0, mode: "sneak", nearMisses: 0, nearMissArmed: true,
  flash: "", screen: "play", yourCall: null, smokeT: 0, coins: 5, time: 0, cycleT: 12,
};
let gallery = buildGallery(1), guards = makeGuards(gallery);
let player = { x: gallery.start.x, y: gallery.start.y, crouch: false, sprinting: false, inShadow: false };
const keys = {}, events = [];
let audio = null;
function beep(freq, dur, gain) {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain();
    o.frequency.value = freq; g.gain.value = gain || 0.04;
    o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + dur);
  } catch (e) { /* silent offline is fine */ }
}
function loadGallery(n) {
  state.galleryN = ((n - 1) % 24) + 1;
  gallery = buildGallery(state.galleryN); guards = makeGuards(gallery);
  player = { x: gallery.start.x, y: gallery.start.y, crouch: false, sprinting: false, inShadow: false };
  state.detection = 0; state.mode = "sneak"; state.yourCall = null; state.screen = "play";
  state.flash = "GALLERY " + state.galleryN + "/24 · " + gallery.wing.name
    + (gallery.curator ? " · " + gallery.curator + " IS HERE" : "");
}
addEventListener("keydown", e => {
  keys[e.key.toLowerCase()] = true;
  if (e.key === "Enter" && state.screen !== "play") loadGallery(state.galleryN + (state.screen === "win" ? 1 : 0));
  if (state.yourCall && (e.key === "1" || e.key === "2")) answerYourCall(e.key === "1");
  if (e.key.toLowerCase() === "e") trySnapShutter(gallery, player, events);
  if (e.key.toLowerCase() === "q" && state.smokeT <= 0) { state.smokeT = 3; state.flash = "SMOKE — cones broken 3s"; }
});
addEventListener("keyup", e => { keys[e.key.toLowerCase()] = false; });
canvas.addEventListener("click", e => {
  // Coin toss: guards investigate the clink, not you.
  if (state.coins <= 0) return;
  const r = canvas.getBoundingClientRect();
  const x = (e.clientX - r.left - OX) / TILE, y = (e.clientY - r.top - OY) / TILE;
  if (x > 0 && x < COLS && y > 0 && y < ROWS && !tileBlocked(gallery, Math.floor(x), Math.floor(y))) {
    state.coins--; events.push({ kind: "coin", x, y, radius: 5 }); beep(1560, 0.12, 0.05);
    state.flash = "COIN CLINKS — heads turn";
  }
});
function answerYourCall(rush) {
  const call = state.yourCall; if (!call) return;
  const relic = RELICS[call.relic.idx];
  const priced = priceYourCall(relic, guards.filter(g => guardSees(g, gallery, player) > 0).length);
  call.relic.taken = true; state.relicsTaken++;
  state.loot += rush ? priced.rush.pay : priced.wait.pay;
  if (rush) {
    // Alarm charged = alarm forecast on the panel (18 + 9 per watching cone).
    const watching = guards.filter(g => guardSees(g, gallery, player) > 0).length;
    state.alarm = Math.min(100, state.alarm + 18 + watching * 9); state.detection = Math.max(state.detection, 0.55);
    for (const gd of guards) { gd.state = "investigate"; gd.heardAt = { x: player.x, y: player.y }; }
    state.flash = "RUSHED THE " + relic.name + " +" + priced.rush.pay + "g — EVERY CONE TURNS";
    beep(880, 0.2, 0.06);
  } else {
    state.flash = "WAITED A CYCLE +" + priced.wait.pay + "g — nobody looked up";
    beep(520, 0.15, 0.04);
  }
  state.yourCall = null;
}
function tick(dt) {
  state.time += dt;
  if (state.screen !== "play") return;
  const dx = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0);
  const dy = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0);
  player.crouch = !!(keys.c || keys.control);
  player.sprinting = !!keys.shift && !player.crouch;
  const speed = (player.crouch ? 1.7 : player.sprinting ? 5.2 : 3.4) * (1 - Math.min(0.3, state.relicsTaken * 0.02));
  if (dx || dy) {
    const len = Math.hypot(dx, dy), mx = dx / len * speed * dt, my = dy / len * speed * dt;
    // Walking into a partition rolls it — cover moves with you.
    if (Math.abs(dx) >= Math.abs(dy)) tryPushPartition(gallery, player, Math.sign(dx), 0, events);
    else tryPushPartition(gallery, player, 0, Math.sign(dy), events);
    if (!tileBlocked(gallery, Math.floor(player.x + mx + Math.sign(mx) * 0.3), Math.floor(player.y))) player.x += mx;
    if (!tileBlocked(gallery, Math.floor(player.x), Math.floor(player.y + my + Math.sign(my) * 0.3))) player.y += my;
    if (player.sprinting && Math.random() < dt * 3)
      events.push({ kind: "sprint", x: player.x, y: player.y, radius: 2.6 });
  }
  if (tickShutterCycle(state, gallery, dt, events)) {
    state.flash = "SHUTTER CYCLE — every door flips, every patrol reroutes";
    beep(440, 0.25, 0.06);
  }
  for (const p of gallery.partitions) if (p.slide > 0) p.slide = Math.max(0, p.slide - dt * 4);
  if (state.smokeT > 0) state.smokeT -= dt;
  for (const gd of guards) tickGuard(gd, gallery, player, dt, events);
  const seen = state.smokeT > 0 ? 0 : tickDetection(state, gallery, guards, player, dt, events);
  for (const ev of events) {
    if (ev.kind === "footstep") {
      const d = Math.hypot(ev.x - player.x, ev.y - player.y);
      if (d < 6) beep(180, 0.05, Math.max(0.005, 0.05 - d * 0.007)); // footsteps tell distance
    }
    if (ev.kind === "roll") beep(120, 0.18, 0.05);
    if (ev.kind === "snap") beep(700, 0.08, 0.05);
    if (ev.kind === "alarm") beep(990, 0.4, 0.08);
    if (ev.kind === "near-miss") beep(1320, 0.12, 0.05);
  }
  events.length = 0;
  // Relics: plain ones pocket quietly; the gilded one asks YOUR CALL.
  for (const r of gallery.relics) {
    if (!r.taken && Math.hypot(r.x + 0.5 - player.x, r.y + 0.5 - player.y) < 0.7) {
      if (r.gilded && !state.yourCall) state.yourCall = { relic: r };
      else if (!r.gilded) {
        r.taken = true; state.relicsTaken++; state.loot += RELICS[r.idx].value;
        state.flash = "POCKETED " + RELICS[r.idx].name + " +" + RELICS[r.idx].value + "g";
        beep(1040, 0.1, 0.04);
      }
    }
  }
  if (caughtByTouch(guards, player, state)) {
    state.screen = "caught"; state.flash = "CAUGHT — the curator keeps the haul. Enter: retry gallery";
  }
  if (Math.floor(player.x) === gallery.exit.x && Math.floor(player.y) === gallery.exit.y) {
    state.screen = "win";
    state.flash = "UNSEEN OUT — gallery " + state.galleryN + " cleared, loot " + state.loot
      + "g, near misses " + state.nearMisses + ". Enter: next gallery";
    beep(660, 0.3, 0.06);
  }
  return seen;
}
function drawHUD(t) {
  ctx.fillStyle = "#171c2e"; ctx.fillRect(0, 0, 1280, 84);
  ctx.textAlign = "left"; ctx.fillStyle = "#f7dc6f"; ctx.font = "bold 30px sans-serif";
  ctx.fillText("SHUTTERLINE", 24, 38);
  ctx.fillStyle = "#e8e2d2"; ctx.font = "bold 15px sans-serif";
  ctx.fillText("ROLL THE WALLS · SNAP THE SHUTTERS · EVERY CONE IS A DOOR YOU CLOSE", 24, 62);
  ctx.textAlign = "right"; ctx.fillStyle = "#abebc6"; ctx.font = "bold 16px sans-serif";
  ctx.fillText("24 GALLERIES · 8 GUARD TYPES · 60 RELICS · 36 TOOLS · 6 WINGS · 5 CURATORS", 1256, 34);
  ctx.fillStyle = "#e8e2d2"; ctx.font = "15px sans-serif";
  ctx.fillText(ledgerLine(state) + " · COINS " + state.coins, 1256, 58);
  // Right rail: detection, forecast, patrol intent, YOUR CALL.
  const rx = OX + COLS * TILE + 16, rw = 1280 - rx - 16;
  ctx.fillStyle = "#171c2e"; ctx.fillRect(rx, OY, rw, ROWS * TILE);
  ctx.textAlign = "left"; let y = OY + 30;
  ctx.fillStyle = "#f7dc6f"; ctx.font = "bold 17px sans-serif";
  ctx.fillText("GALLERY " + state.galleryN + "/24", rx + 14, y); y += 22;
  ctx.fillStyle = "#e8e2d2"; ctx.font = "14px sans-serif";
  ctx.fillText(gallery.wing.name + (gallery.curator ? " · " + gallery.curator : ""), rx + 14, y); y += 30;
  ctx.fillStyle = "#fff"; ctx.font = "bold 14px sans-serif"; ctx.fillText("DETECTION", rx + 14, y); y += 8;
  ctx.fillStyle = "#333"; ctx.fillRect(rx + 14, y, rw - 28, 16);
  ctx.fillStyle = state.detection > 0.6 ? "#e74c3c" : state.detection > 0.25 ? "#e67e22" : "#f1c40f";
  ctx.fillRect(rx + 14, y, (rw - 28) * state.detection, 16); y += 38;
  const cov = coneCoverage(gallery, guards, player);
  ctx.fillStyle = "#fff"; ctx.font = "bold 14px sans-serif";
  ctx.fillText("EXIT ROUTE WATCHED " + cov + "%", rx + 14, y); y += 8;
  ctx.fillStyle = "#333"; ctx.fillRect(rx + 14, y, rw - 28, 12);
  ctx.fillStyle = cov > 50 ? "#e74c3c" : "#3fa7a0"; ctx.fillRect(rx + 14, y, (rw - 28) * cov / 100, 12); y += 34;
  ctx.fillStyle = "#fff"; ctx.font = "bold 14px sans-serif";
  ctx.fillText("SHUTTER CYCLE FLIPS IN " + Math.ceil(state.cycleT) + "s", rx + 14, y); y += 8;
  ctx.fillStyle = "#333"; ctx.fillRect(rx + 14, y, rw - 28, 12);
  ctx.fillStyle = state.cycleT < 3 ? "#e74c3c" : "#f7dc6f";
  ctx.fillRect(rx + 14, y, (rw - 28) * Math.max(0, state.cycleT) / 12, 12); y += 34;
  ctx.fillStyle = "#f7dc6f"; ctx.font = "bold 14px sans-serif"; ctx.fillText("PATROL INTENT", rx + 14, y); y += 20;
  ctx.font = "13px sans-serif";
  for (const gd of guards.slice(0, 6)) {
    ctx.fillStyle = gd.type.color; ctx.fillRect(rx + 14, y - 11, 12, 12);
    ctx.fillStyle = "#e8e2d2"; ctx.fillText(gd.type.name + " " + guardIntent(gd), rx + 32, y); y += 20;
  }
  y += 8;
  if (state.yourCall) {
    const relic = RELICS[state.yourCall.relic.idx];
    const priced = priceYourCall(relic, guards.filter(g => guardSees(g, gallery, player) > 0).length);
    ctx.fillStyle = "#7d6608"; ctx.fillRect(rx + 8, y - 18, rw - 16, 118);
    ctx.strokeStyle = "#f7dc6f"; ctx.lineWidth = 3; ctx.strokeRect(rx + 8, y - 18, rw - 16, 118);
    ctx.fillStyle = "#fff"; ctx.font = "bold 19px sans-serif"; ctx.fillText("YOUR CALL", rx + 18, y + 6);
    ctx.font = "bold 14px sans-serif"; ctx.fillText(relic.name + " · " + relic.value + "g", rx + 18, y + 28);
    ctx.font = "14px sans-serif";
    ctx.fillText(priced.rush.label + " +" + priced.rush.pay + "g", rx + 18, y + 52);
    ctx.fillText(priced.rush.risk, rx + 18, y + 70);
    ctx.fillText(priced.wait.label + " +" + priced.wait.pay + "g", rx + 18, y + 92);
    y += 118;
  } else {
    ctx.fillStyle = "#9fb3c8"; ctx.font = "13px sans-serif";
    for (const line of ["WASD move · Shift sprint (loud)", "C crouch · walk into wall = ROLL it",
      "E snap shutter · Q smoke", "Click = coin toss distraction",
      "Amber cone = watched · red = hunted", "Break sight behind cover to recover"])
      { ctx.fillText(line, rx + 14, y); y += 20; }
  }
  // Ledger rail fills the sidebar: haul, tools, alarm, near misses.
  y += 14;
  ctx.fillStyle = "#f7dc6f"; ctx.font = "bold 14px sans-serif"; ctx.fillText("HAUL LEDGER", rx + 14, y); y += 20;
  ctx.fillStyle = "#e8e2d2"; ctx.font = "13px sans-serif";
  for (const line of ["Loot " + state.loot + "g · relics " + state.relicsTaken + "/60",
    "Tools " + state.toolsOwned + "/36 · coins " + state.coins,
    "Alarm " + Math.round(state.alarm) + "% · near misses " + state.nearMisses,
    "Roll walls · snap shutters (E)", "Smoke Q · coin click · crouch C"])
    { ctx.fillText(line, rx + 14, y); y += 19; }
  if (state.flash) {
    ctx.fillStyle = "rgba(16,19,31,.88)"; ctx.fillRect(OX, OY + ROWS * TILE + 8, COLS * TILE, 34);
    ctx.fillStyle = "#f7dc6f"; ctx.font = "bold 16px sans-serif"; ctx.textAlign = "center";
    ctx.fillText(state.flash, OX + COLS * TILE / 2, OY + ROWS * TILE + 31);
  }
  if (state.screen !== "play") {
    ctx.fillStyle = "rgba(16,19,31,.72)"; ctx.fillRect(OX, OY, COLS * TILE, ROWS * TILE);
    ctx.fillStyle = state.screen === "win" ? "#abebc6" : "#f1948a";
    ctx.font = "bold 44px sans-serif"; ctx.textAlign = "center";
    ctx.fillText(state.screen === "win" ? "UNSEEN OUT" : "CAUGHT", OX + COLS * TILE / 2, OY + 280);
    ctx.fillStyle = "#fff"; ctx.font = "18px sans-serif";
    ctx.fillText(state.flash, OX + COLS * TILE / 2, OY + 320);
  }
}
// Screenshot staging: ?shot=cover|roll|call|escape freezes a real
// mid-game moment (same code paths, posed positions) for the dossier.
function stageShot(name) {
  loadGallery(name === "escape" ? 5 : name === "call" ? 4 : 3);
  const gilded = gallery.relics.find(r => r.gilded);
  if (name === "cover" || name === "call") {
    player.x = gilded.x - 0.4; player.y = gilded.y + 0.5;
    state.yourCall = { relic: gilded }; state.detection = 0.42; state.alarm = 31; state.cycleT = 4;
    state.loot = 1240; state.relicsTaken = 4; state.nearMisses = 2;
    state.flash = name === "call"
      ? "YOUR CALL — rush it loud, or wait one shutter cycle for 65%"
      : "NEAR MISS — cone grazed you · roll a wall, snap a shutter, close the door";
    if (name === "call") { state.detection = 0.68; state.alarm = 47; state.loot = 1985; }
    guards[0].x = player.x + 4.2; guards[0].y = player.y + 2.2; guards[0].angle = Math.PI + 0.35;
    if (guards[1]) { guards[1].x = player.x - 3.2; guards[1].y = player.y + 3.4; guards[1].angle = -0.9; }
    if (guards[2]) { guards[2].x = 18.5; guards[2].y = 10.5; guards[2].angle = Math.PI; }
  } else if (name === "roll") {
    const p = gallery.partitions[0];
    player.x = p.x - 0.6; player.y = p.y + 0.5;
    tryPushPartition(gallery, player, 1, 0, events); events.length = 0;
    state.detection = 0.18; state.flash = "ROLLING THE DISPLAY WALL — castors sing, heads turn";
    guards[0].x = p.x + 3; guards[0].y = p.y + 0.5; guards[0].angle = Math.PI;
  } else if (name === "escape") {
    player.x = gallery.exit.x - 1.4; player.y = gallery.exit.y + 0.5;
    state.loot = 2860; state.relicsTaken = 7; state.flash = "EXIT IN SIGHT — one shutter between you and the night";
    const s = gallery.shutters[0]; s.open = false;
  }
}
if (params.get("shot")) stageShot(params.get("shot"));
else loadGallery(1);
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!params.get("shot")) tick(dt);
  drawGallery(ctx, gallery, guards, player, state, now);
  drawHUD(now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
