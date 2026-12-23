const assert = require("node:assert/strict");
const fs = require("node:fs");
const app = fs.readFileSync("app.js", "utf8");
const index = fs.readFileSync("index.html", "utf8");
const worker = fs.readFileSync("service-worker.js", "utf8");
const cards = fs.readFileSync("hard-mode.js", "utf8");
const sourceCards = fs.readFileSync("cards.js", "utf8");
const styles = fs.readFileSync("styles.css", "utf8");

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
  ["PWA cache version", /CACHE_NAME = "rusik-nalivay-v11"/.test(worker)],
  ["PWA app shell", /\.\/hard-mode\.js/.test(worker)],
  ["deck attached to GAME_CARDS", /GAME_CARDS\.hard_mode = cards/.test(cards)],
  ["legacy all-mode excludes hard deck", /id: "all"[\s\S]*cardTypes: \["action", "truth", "never", "mini_game", "chaos"\]/.test(app)],
  ["pair storage", /playerPairs: "playerPairs"/.test(app)],
  ["pair configuration UI", /id="pair-setup-content"/.test(app)],
  ["fixed pair preference", /Math\.random\(\) < 0\.85/.test(app)],
  ["female-female pair is fixed", /active\.gender === "female" && fixedPartner\.gender === "female"/.test(app)],
  ["truth/action choice screen", /function renderTruthOrActionChoiceScreen\(/.test(app)],
  ["truth/action mode routes to choice", /activeMode\.id === "truth_or_action"/.test(app)],
  ["action comes from Hard Mode", /filter\(\(card\) => card\.kind === "action"\)/.test(app)],
  ["Hard Mode action label", /sourceMode: "hard_mode"/.test(app)],
  ["Hard Mode player choice uses partner token", app.includes("Выбери {randomPlayer.acc}")],
  ["Truth/Action hard tasks also use partner selection", /card.sourceMode === "hard_mode"/.test(app)],
  ["pair setup styles", /pair-setup-box/.test(styles)],
  ["mini-game deck declared", /const MINI_GAME_CARDS_001_035/.test(sourceCards)]
];
for (const [label, passed] of checks) {
  console.log(`${passed ? "PASS" : "FAIL"}  ${label}`);
}
assert.ok(checks.every(([, passed]) => passed), "integration checks failed");

const vm = require("node:vm");
const cardContext = { window: {} };
vm.runInNewContext(sourceCards, cardContext);
const miniGames = cardContext.window.GAME_CARDS.mini_game;
assert.equal(miniGames.length, 35, "mini-game deck must keep 35 cards");
for (const card of miniGames) {
  assert.ok(/кажд|все|по кругу/i.test(card.text), "mini-game must involve the company: " + card.id);
}
console.log("PASS: all 35 mini-games are written for group participation.");
console.log(`PASS: all ${checks.length} integration checks.`);
