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
  ["PWA cache version", /CACHE_NAME = "rusik-nalivay-v13"/.test(worker)],
  ["PWA app shell", /\.\/hard-mode\.js/.test(worker)],
  ["deck attached to GAME_CARDS", /GAME_CARDS\.hard_mode = cards/.test(cards)],
  ["legacy all-mode excludes hard deck", /id: "all"[\s\S]*cardTypes: \["action", "truth", "never", "mini_game", "chaos"\]/.test(app)],
  ["pair storage", /playerPairs: "playerPairs"/.test(app)],
  ["pair configuration UI", /id="pair-setup-content"/.test(app)],
  ["female pairs have the highest selection weight", /category: "female_female"[\s\S]*?weight: 70/.test(app)],
  ["preconfigured pairs have the second selection weight", /category: "fixed_pair"[\s\S]*?weight: 25/.test(app)],
  ["random pairs have the lowest selection weight", /category: "random"[\s\S]*?weight: 5/.test(app)],
  ["pair tasks use whole-pair selection", /const selectedPair = isPairTask[\s\S]*?selectPairForCard\(availablePlayers/.test(app)],
  ["pair tasks expose both active participants", /activeParticipants: isPairTask[\s\S]*?\[activePlayer\.nom, randomPlayer\.nom\]/.test(app)],
  ["pair participant label is rendered", /Участники задания/.test(app) && /participantNames/.test(app)],
  ["old active-player anchored selector removed", !app.includes("function selectPartnerForActivePlayer")],
  ["pair wording without templates is detected", /компания выбирает пару|выберите пару|выбранным игроком/i.test(app)],
  ["truth/action choice screen", /function renderTruthOrActionChoiceScreen\(/.test(app)],
  ["truth/action mode routes to choice", /activeMode\.id === "truth_or_action"/.test(app)],
  ["action comes from Hard Mode", /filter\(\(card\) => card\.kind === "action"\)/.test(app)],
  ["Hard Mode action label", /sourceMode: "hard_mode"/.test(app)],
  ["Hard Mode player choice uses partner token", app.includes("Выбери {randomPlayer.acc}")],
  ["Truth/Action hard tasks also use partner selection", /card.sourceMode === "hard_mode"/.test(app)],
  ["pair setup styles", /pair-setup-box/.test(styles)],
  ["mini-game deck declared", /const MINI_GAME_CARDS_001_035/.test(sourceCards)],
  ["custom set allows hard mode", app.includes('const CARD_TYPES = ["action", "truth", "never", "mini_game", "chaos", "hard_mode"];')],
  ["custom set shows hard mode option", /type: "hard_mode", title: "Жёсткий режим"/.test(app)],
  ["hard mode only uses stages in standalone mode", app.includes('type === "hard_mode" && getActiveGameMode().id === "hard_mode"')],
  ["player list shows names without avatar icons", /player-name/.test(app) && !app.includes("player-avatar") && !styles.includes("player-avatar")],
  ["custom player delete UI removed", !app.includes("reset-custom-players-button") && !app.includes("data-player-id")],
  ["custom player storage note", /localStorage/.test(app) && /очищены данные сайта/.test(app)],
  ["permanent Alan and Liza added", sourceCards.includes('id: "alan"') && sourceCards.includes('id: "liza"')]
];
for (const [label, passed] of checks) {
  console.log(`${passed ? "PASS" : "FAIL"}  ${label}`);
}
assert.ok(checks.every(([, passed]) => passed), "integration checks failed");

const vm = require("node:vm");
const cardContext = { window: {} };
vm.runInNewContext(sourceCards, cardContext);
const miniGames = cardContext.window.GAME_CARDS.mini_game;
const truthCards = cardContext.window.GAME_CARDS.truth;
const defaultPlayers = cardContext.window.DEFAULT_PLAYERS;
assert.equal(miniGames.length, 35, "mini-game deck must keep 35 cards");
assert.equal(new Set(miniGames.map(card => card.id)).size, 35, "mini-game IDs must be unique");
assert.equal(new Set(miniGames.map(card => card.text)).size, 35, "mini-game texts must be unique");
for (const card of miniGames) {
  assert.ok(/кажд|все|по кругу/i.test(card.text), "mini-game must involve the company: " + card.id);
  assert.ok(card.text.length > 100, "mini-game instructions must be specific: " + card.id);
}
assert.equal(truthCards.length, 60, "truth deck must contain 60 prompts");
assert.equal(new Set(truthCards.map(card => card.id)).size, 60, "truth IDs must be unique");
assert.equal(new Set(truthCards.map(card => card.text)).size, 60, "truth prompts must be unique");
assert.ok(truthCards.some(card => /порно/i.test(card.text)), "truth deck must cover porn topics");
assert.ok(truthCards.some(card => /мастурбац/i.test(card.text)), "truth deck must cover masturbation topics");
assert.ok(truthCards.some(card => /фетиш/i.test(card.text)), "truth deck must cover fetish topics");
assert.ok(defaultPlayers.some(player => player.id === "alan" && player.gender === "male"), "Alan must be a permanent male player");
assert.ok(defaultPlayers.some(player => player.id === "liza" && player.gender === "female"), "Liza must be a permanent female player");
assert.equal(defaultPlayers.length, 11, "permanent player roster must contain eleven players");
console.log("PASS: 60 unique adult truths, 35 unique group mini-games and 11 default players.");
console.log(`PASS: all ${checks.length} integration checks.`);
