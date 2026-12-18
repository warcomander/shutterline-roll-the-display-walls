// SHUTTERLINE logic tests: honest numbers, cones stopped by cover,
// rolling walls reshape sightlines, detection recovers, YOUR CALL prices.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const src = f => readFileSync(join(here, "../game/src", f), "utf8");
// Load the browser scripts into this scope (they use top-level consts).
const code = ["galleries-24-wings-6-curators-5.js", "guards-8-types-vision-cones.js",
  "relics-60-tools-36-ledger.js", "roll-walls-snap-shutters.js",
  "detection-near-miss-recovery.js"].map(src).join("\n");
const api = new Function(code + `
  return { WINGS, CURATORS, buildGallery, tileBlocked, lineOfSight, GUARD_TYPES,
    makeGuards, guardSees, RELICS, TOOLS, priceYourCall, tryPushPartition,
    trySnapShutter, coneCoverage, tickDetection, caughtByTouch };`)();
let pass = 0, fail = 0;
const ok = (name, cond) => { cond ? pass++ : fail++; console.log((cond ? "PASS " : "FAIL ") + name); };
ok("24 galleries build", Array.from({ length: 24 }, (_, i) => api.buildGallery(i + 1)).every(g => g.relics.length === 3 && g.partitions.length >= 5 && g.shutters.length === 4));
ok("6 wings", api.WINGS.length === 6);
ok("5 curators", api.CURATORS.length === 5);
ok("8 guard types", api.GUARD_TYPES.length === 8);
ok("60 relics", api.RELICS.length === 60);
ok("36 tools", api.TOOLS.length === 36);
const g = api.buildGallery(3), guards = api.makeGuards(g);
ok("guards patrol", guards.length >= 3);
const gd = guards[0]; gd.x = 3.5; gd.y = 3.5; gd.angle = 0;
const open = { x: 6.5, y: 3.5, crouch: false, inShadow: false };
const clearRow = ![4, 5, 6].some(x => api.tileBlocked(g, x, 3));
ok("cone sees in the open (or row blocked by design)", !clearRow || api.guardSees(gd, g, open) > 0);
// Cover proof: wall between guard and thief kills sight.
const g2 = api.buildGallery(3);
g2.partitions = [{ x: 5, y: 3, px: 5, py: 3, slide: 0 }];
ok("rolled wall blocks cone", api.guardSees(gd, g2, open) === 0);
// Push proof: partition moves and sightline opens.
const ev = [], thief = { x: 4.4, y: 3.5, crouch: false, inShadow: false };
const pushed = api.tryPushPartition(g2, thief, 1, 0, ev);
ok("partition rolls one tile + noise event", pushed && g2.partitions[0].x === 6 && ev[0].kind === "roll");
// Shutter proof.
const s = g.shutters[0]; s.open = true;
const near = { x: s.x + 0.5, y: s.y + 1.4, crouch: false, inShadow: false };
ok("shutter snaps shut and blocks tile", api.trySnapShutter(g, near, []) && !s.open && api.tileBlocked(g, s.x, s.y));
// Detection recovery: seen then hidden drains, near miss counted.
const st = { detection: 0.5, mode: "sneak", alarm: 0, nearMisses: 0, nearMissArmed: true, flash: "" };
const far = { x: 1.5, y: 13.5, crouch: true, inShadow: true };
for (let i = 0; i < 40; i++) api.tickDetection(st, g, guards, far, 0.1, []);
ok("detection drains behind cover + near miss", st.detection < 0.1 && st.nearMisses === 1);
// YOUR CALL pricing honest.
const priced = api.priceYourCall(api.RELICS[0], 2);
ok("rush pays full, wait pays 65%", priced.rush.pay === api.RELICS[0].value && priced.wait.pay === Math.round(api.RELICS[0].value * 0.65));
ok("coverage forecast in range", api.coneCoverage(g, guards, far) >= 0 && api.coneCoverage(g, guards, far) <= 100);
ok("touch only catches while chased", !api.caughtByTouch([{ x: far.x, y: far.y }], far, { mode: "sneak" })
  && api.caughtByTouch([{ x: far.x, y: far.y }], far, { mode: "chased" }));
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
