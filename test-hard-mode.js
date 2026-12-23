const assert = require("node:assert/strict");

global.window = {
  GAME_CARDS: { action: [], truth: [], never: [], mini_game: [], chaos: [] },
  CARD_TYPE_LABELS: {}
};
require("./hard-mode.js");

const cards = global.window.GAME_CARDS.hard_mode;
assert.equal(cards.length, 60, "must have 60 cards");
assert.equal(new Set(cards.map(card => card.id)).size, 60, "IDs must be unique");
assert.deepEqual(
  cards.reduce((acc, card) => { acc[card.stage] = (acc[card.stage] || 0) + 1; return acc; }, {}),
  {1:9,2:13,3:13,4:11,5:14},
  "stage distribution must be 9/13/13/11/14"
);

for (const card of cards) {
  assert.equal(card.type, "hard_mode");
  assert.ok(card.title && card.text);
  assert.ok(["action", "truth", "mini_game"].includes(card.kind));
  assert.ok(Number.isInteger(card.stage) && card.stage >= 1 && card.stage <= 5);
  assert.ok(card.timer === null || (Number.isInteger(card.timer) && card.timer > 0));
  for (const match of card.text.matchAll(/\{([^}]+)\}/g)) {
    const [root, field] = match[1].split(".");
    assert.ok(["player", "randomPlayer", "randomPlayer2", "allPlayers"].includes(root),
      `unknown template root in ${card.id}: ${match[0]}`);
    if (field) assert.ok(["nom", "gen", "dat", "acc", "inst", "prep"].includes(field),
      `unknown template field in ${card.id}: ${match[0]}`);
  }
}
assert.equal(global.window.HARD_MODE_STAGE_NAMES[5], "Разврат");
assert.equal(global.window.CARD_TYPE_LABELS.hard_mode, "Жёсткий режим");
console.log("PASS: 60 cards, unique IDs, all five stage counts, templates, timers and labels.");
