// Museum art where lighting is information: cool floor is safe,
// amber cone is watched, red cone is hunting you. Cover has a bold
// top face and a cast shadow, guards wear high-contrast caps, the
// exit glows green, relics glitter gold. Readable at thumbnail size.
"use strict";
const TILE = 40, OX = 24, OY = 92;
function drawGallery(ctx, gallery, guards, player, state, t) {
  const wing = gallery.wing;
  ctx.fillStyle = "#10131f"; ctx.fillRect(0, 0, 1280, 800);
  // Floor checker with carpet runner to the exit.
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    ctx.fillStyle = (x + y) % 2 ? wing.floor : wing.tile;
    ctx.fillRect(OX + x * TILE, OY + y * TILE, TILE, TILE);
  }
  ctx.fillStyle = "rgba(160,40,50,.35)";
  ctx.fillRect(OX + TILE, OY + (ROWS - 2) * TILE + 8, (COLS - 2) * TILE, 24);
  // Paintings on divider walls, statues and plants as dressing.
  for (const k of gallery.walls) {
    const [x, y] = k.split(",").map(Number);
    ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.fillRect(OX + x * TILE + 4, OY + y * TILE + 6, TILE, TILE);
    ctx.fillStyle = wing.wall; ctx.fillRect(OX + x * TILE, OY + y * TILE, TILE, TILE);
    ctx.fillStyle = wing.accent; ctx.fillRect(OX + x * TILE, OY + y * TILE, TILE, 5);
    if ((x * 7 + y * 13) % 5 === 0 && x > 0 && x < COLS - 1) {
      ctx.fillStyle = "#f4ecd8"; ctx.fillRect(OX + x * TILE + 9, OY + y * TILE + 11, 22, 18);
      ctx.fillStyle = ["#7a86c9", "#b04a6a", "#3fa7a0", "#c9973f"][(x + y) % 4];
      ctx.beginPath(); ctx.arc(OX + x * TILE + 20, OY + y * TILE + 20, 6, 0, 7); ctx.fill();
    }
  }
  // Exit: green arch, always visible, always the goal.
  const ex = OX + gallery.exit.x * TILE, ey = OY + gallery.exit.y * TILE;
  ctx.fillStyle = "#1e8449"; ctx.fillRect(ex, ey, TILE, TILE);
  ctx.fillStyle = "#abebc6"; ctx.font = "bold 13px sans-serif"; ctx.textAlign = "center";
  ctx.fillText("EXIT", ex + 20, ey + 25);
  // Shutters: slatted gates, teal open / barred shut, labelled.
  for (const s of gallery.shutters) {
    const sx = OX + s.x * TILE, sy = OY + s.y * TILE;
    ctx.fillStyle = s.open ? "rgba(63,167,160,.35)" : "#14665e";
    ctx.fillRect(sx + 2, sy + 2, TILE - 4, TILE - 4);
    ctx.strokeStyle = "#0b3d39"; ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(sx + 4, sy + 8 + i * 8); ctx.lineTo(sx + TILE - 4, sy + 8 + i * 8); ctx.stroke(); }
    ctx.fillStyle = "#fff"; ctx.font = "bold 9px sans-serif";
    ctx.fillText(s.open ? "OPEN" : "SHUT", sx + 20, sy + 37);
  }
  // Rolling partitions: tall display walls on castors, push arrows.
  for (const p of gallery.partitions) {
    const slide = p.slide > 0 ? p.slide : 0;
    const px = OX + (p.x + (p.px - p.x) * slide) * TILE, py = OY + (p.y + (p.py - p.y) * slide) * TILE;
    ctx.fillStyle = "rgba(0,0,0,.3)"; ctx.fillRect(px + 5, py + 8, TILE, TILE);
    ctx.fillStyle = "#8a5a2b"; ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
    ctx.fillStyle = "#c9973f"; ctx.fillRect(px + 6, py + 6, TILE - 12, TILE - 16);
    ctx.fillStyle = "#5a3a17"; ctx.font = "bold 15px sans-serif";
    ctx.fillText("⇄", px + 20, py + 27);
    ctx.fillStyle = "#2b2b2b";
    ctx.beginPath(); ctx.arc(px + 10, py + TILE - 3, 4, 0, 7); ctx.arc(px + TILE - 10, py + TILE - 3, 4, 0, 7); ctx.fill();
  }
  // Relic plinths with glitter; gilded one wears a crown ring.
  for (const r of gallery.relics) {
    if (r.taken) continue;
    const rx = OX + r.x * TILE, ry = OY + r.y * TILE;
    ctx.fillStyle = "#6e6259"; ctx.fillRect(rx + 8, ry + 22, 24, 14);
    ctx.fillStyle = r.gilded ? "#f7dc6f" : "#d5d8dc";
    ctx.beginPath(); ctx.arc(rx + 20, ry + 16 + Math.sin(t / 300 + r.x) * 2, r.gilded ? 11 : 8, 0, 7); ctx.fill();
    ctx.strokeStyle = r.gilded ? "#b7950b" : "#909497"; ctx.lineWidth = 3; ctx.stroke();
    if (r.gilded) { ctx.fillStyle = "#7d6608"; ctx.font = "bold 10px sans-serif"; ctx.fillText("GILDED", rx + 20, ry + 39); }
  }
  // Vision cones first (under bodies): amber calm, orange suspicious,
  // red hunting. Cone edges stop at cover by raycast.
  for (const gd of guards) drawCone(ctx, gallery, gd, state);
  // Guards: red coat, cap, facing nose, suspicion mark.
  for (const gd of guards) {
    const gx = OX + gd.x * TILE, gy = OY + gd.y * TILE;
    ctx.fillStyle = "rgba(0,0,0,.3)"; ctx.beginPath(); ctx.ellipse(gx, gy + 13, 13, 5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#c0392b"; ctx.beginPath(); ctx.arc(gx, gy, 15, 0, 7); ctx.fill();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = gd.type.color; ctx.beginPath(); ctx.arc(gx, gy + 9, 6, 0, 7); ctx.fill();
    ctx.fillStyle = "#f5cba7"; ctx.beginPath(); ctx.arc(gx, gy - 2, 8, 0, 7); ctx.fill();
    ctx.fillStyle = "#1b2631"; ctx.beginPath(); ctx.arc(gx, gy - 6, 8, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = "#1b2631"; ctx.lineWidth = 4; ctx.beginPath();
    ctx.moveTo(gx, gy); ctx.lineTo(gx + Math.cos(gd.angle) * 20, gy + Math.sin(gd.angle) * 20); ctx.stroke();
    if (gd.state === "chase" || state.detection > 0.6) {
      ctx.fillStyle = "#c0392b"; ctx.font = "bold 22px sans-serif"; ctx.fillText("!", gx, gy - 22);
    } else if (gd.state === "investigate" || state.detection > 0.25) {
      ctx.fillStyle = "#d35400"; ctx.font = "bold 20px sans-serif"; ctx.fillText("?", gx, gy - 22);
    }
  }
  // Thief: teal hood, loot sack grows with the haul, crouch squash.
  const px = OX + player.x * TILE, py = OY + player.y * TILE;
  ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.beginPath(); ctx.ellipse(px, py + 13, 13, 5, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "#117a8b"; ctx.beginPath(); ctx.arc(px, py, player.crouch ? 11 : 14, 0, 7); ctx.fill();
  ctx.fillStyle = "#f5cba7"; ctx.beginPath(); ctx.arc(px, py - 2, 8, 0, 7); ctx.fill();
  ctx.fillStyle = "#0b5345"; ctx.beginPath(); ctx.arc(px, py - 5, 9, Math.PI * 0.9, Math.PI * 2.1); ctx.fill();
  ctx.fillStyle = "#f7dc6f"; ctx.beginPath(); ctx.arc(px + 13, py + 8, 5 + Math.min(6, state.relicsTaken), 0, 7); ctx.fill();
  ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(px, py, 17, 0, 7); ctx.stroke();
}
function drawCone(ctx, gallery, gd, state) {
  const gx = OX + gd.x * TILE, gy = OY + gd.y * TILE;
  const hot = gd.state === "chase" ? "rgba(220,40,40,.42)"
    : state.detection > 0.25 ? "rgba(240,140,30,.40)" : "rgba(250,200,60,.34)";
  ctx.fillStyle = hot; ctx.beginPath(); ctx.moveTo(gx, gy);
  const rays = 26;
  for (let i = 0; i <= rays; i++) {
    const a = gd.angle - gd.type.fov / 2 + (gd.type.fov * i) / rays;
    let d = gd.type.range;
    for (let s = 0.2; s <= gd.type.range; s += 0.2) {
      if (tileBlocked(gallery, Math.floor(gd.x + Math.cos(a) * s), Math.floor(gd.y + Math.sin(a) * s))) { d = s; break; }
    }
    ctx.lineTo(gx + Math.cos(a) * d * TILE, gy + Math.sin(a) * d * TILE);
  }
  ctx.closePath(); ctx.fill();
}
