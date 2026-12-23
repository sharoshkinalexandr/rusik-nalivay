const assert = require("node:assert/strict");
const fs = require("node:fs");
const app = fs.readFileSync("app.js", "utf8");
const index = fs.readFileSync("index.html", "utf8");
const worker = fs.readFileSync("service-worker.js", "utf8");
const cards = fs.readFileSync("hard-mode.js", "utf8");

const checks = [
  ["mode registered", /id: "hard_mode"/.test(app)],
  ["expected deck count", /hard_mode: 60/.test(app)],
  ["stage storage key", /hardStage: "hardStage"/.test(app)],
  ["stage is loaded", /readStorage\(STORAGE_KEYS\.hardStage, 1\)/.test(app)],
  ["stage is persisted", /writeStorage\(STORAGE_KEYS\.hardStage, getHardStage\(\)\)/.test(app)],
  ["current stage filter", /card\.stage === getHardStage\(\)/.test(app)],
  ["transition screen", /function renderHardStageCompleteScreen\(/.test(app)],
  ["stage reset", /state\.hardStage = 1/.test(app)],
  ["card kind visible", /cardKindLabel/.test(app)],
  ["hard-mode script order", /cards\.js[\s\S]*hard-mode\.js[\s\S]*app\.js/.test(index)],
  ["PWA cache version", /CACHE_NAME = "rusik-nalivay-v10"/.test(worker)],
  ["PWA app shell", /\.\/hard-mode\.js/.test(worker)],
  ["deck attached to GAME_CARDS", /GAME_CARDS\.hard_mode = cards/.test(cards)],
  ["legacy all-mode excludes hard deck", /id: "all"[\s\S]*cardTypes: \["action", "truth", "never", "mini_game", "chaos"\]/.test(app)]
];
for (const [label, passed] of checks) {
  console.log(`${passed ? "PASS" : "FAIL"}  ${label}`);
}
assert.ok(checks.every(([, passed]) => passed), "integration checks failed");
console.log(`PASS: all ${checks.length} integration checks.`);
