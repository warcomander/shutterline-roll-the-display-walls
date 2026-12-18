// Sixty relics to steal and thirty-six tools to steal them with.
// The ledger prices every decision: a gilded relic taken now pays full
// and wakes the gallery; taken after a shutter cycle it pays 65% and
// nobody looks up. Numbers in the title are these arrays, counted.
"use strict";
const RELIC_KINDS = ["ASTROLABE", "JADE COMB", "BRASS KEY", "IVORY FAN", "OPAL EGG", "SILVER MASK",
  "AMBER PIPE", "PEARL ABACUS", "EBONY VIOLIN", "RUBY BROOCH", "GLASS ORRERY", "GOLDEN BEE"];
const RELICS = [];
for (let i = 0; i < 60; i++) {
  RELICS.push({
    name: RELIC_KINDS[i % 12] + " No." + (Math.floor(i / 12) + 1),
    value: 120 + ((i * 137) % 780),
    weight: 1 + (i % 4), // heavy relics slow the thief and clink
  });
}
const TOOL_KINDS = [
  { name: "COIN TOSS", use: "click: guards investigate the clink" },
  { name: "SMOKE PELLET", use: "Q: break every cone for 3s" },
  { name: "OILED HINGE", use: "shutters snap silently" },
  { name: "FELT SLIPPERS", use: "sprint makes half the noise" },
  { name: "MIRROR CARD", use: "peek cone coverage forecast" },
  { name: "WAX KEY", use: "one shutter locks behind you" },
];
const TOOLS = [];
for (let i = 0; i < 36; i++) {
  const base = TOOL_KINDS[i % 6];
  TOOLS.push({ name: base.name + " Mk." + (Math.floor(i / 6) + 1), use: base.use, price: 40 + (i * 23) % 160 });
}
// The priced choice at a gilded plinth. Returns both branches with
// honest numbers so the YOUR CALL panel never bluffs.
function priceYourCall(relic, guardsWatching) {
  return {
    rush: { label: "1 RUSH IT NOW", pay: relic.value, risk: "alarm +" + (18 + guardsWatching * 9) + ", every cone turns" },
    wait: { label: "2 WAIT A SHUTTER CYCLE", pay: Math.round(relic.value * 0.65), risk: "silent, patrols move on" },
  };
}
function ledgerLine(state) {
  return "LOOT " + state.loot + "g · RELICS " + state.relicsTaken + "/60 · TOOLS " + state.toolsOwned + "/36"
    + " · ALARM " + Math.round(state.alarm) + "%";
}
