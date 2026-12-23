const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const context = {
  console,
  document: {
    getElementById: () => ({}),
    addEventListener: () => {}
  },
  localStorage: {
    getItem: () => null,
    setItem: () => {},
    removeItem: () => {}
  },
  navigator: {}
};
context.window = context;
vm.createContext(context);

vm.runInContext(fs.readFileSync("cards.js", "utf8"), context, { filename: "cards.js" });
vm.runInContext(fs.readFileSync("hard-mode.js", "utf8"), context, { filename: "hard-mode.js" });
vm.runInContext(fs.readFileSync("app.js", "utf8"), context, { filename: "app.js" });

const result = vm.runInContext(`
(() => {
  state.selectedPlayers = ["rusik", "inna", "lera", "sasha", "vova"];
  state.playerPairs = [{ firstId: "rusik", secondId: "sasha" }];
  const players = getSelectedPlayerObjects();

  const counts = { female_female: 0, fixed_pair: 0, random: 0 };
  const iterations = 10000;
  for (let index = 0; index < iterations; index += 1) {
    const pair = selectPairForCard(players);
    counts[pair.selectionType] += 1;
  }

  const femaleOnly = selectPairForCard(players, { femaleOnly: true });
  const pairCard = prepareCardForDisplay({
    id: "pair_test",
    type: "hard_mode",
    text: "Компания выбирает пару. Каждый выполняет задание по очереди."
  }, "rusik");
  const femaleCard = prepareCardForDisplay({
    id: "female_pair_test",
    type: "hard_mode",
    text: "Компания выбирает двух девушек. Сядьте лицом друг к другу."
  }, "rusik");
  const choosePlayerCard = prepareCardForDisplay({
    id: "choose_player_test",
    type: "hard_mode",
    text: "Выбери игрока и скажи ему комплимент."
  }, "rusik");
  const chaosPairCard = prepareCardForDisplay({
    id: "chaos_pair_test",
    type: "chaos",
    text: "{player.nom}, компания выбирает одного человека. Ты должен поцеловать его в щёку."
  }, "rusik");
  const chaosRightCard = prepareCardForDisplay({
    id: "chaos_right_test",
    type: "chaos",
    text: "{player.nom}, держи руку на колене человека справа."
  }, "rusik");
  const phraseOnlyCardDetected = cardNeedsPair({
    text: "Сними одну вещь и обменяйся ею с выбранным игроком."
  });

  return {
    counts,
    iterations,
    femaleOnlyGender: [femaleOnly.player.gender, femaleOnly.randomPlayer.gender],
    pairCard,
    femaleCard,
    choosePlayerCard,
    chaosPairCard,
    chaosRightCard,
    chaosRightTargetForm: getPlayerForms(chaosRightCard.activeParticipants[1]).gen,
    phraseOnlyCardDetected
  };
})()
`, context);

assert.ok(result.counts.female_female > 0, "female pairs must be selected");
assert.ok(result.counts.fixed_pair > 0, "preconfigured pairs must be selected");
assert.ok(result.counts.random > 0, "random pairs must remain possible");
for (const category of Object.keys(result.counts)) {
  const ratio = result.counts[category] / result.iterations;
  const expected = category === "female_female" ? 0.70 : category === "fixed_pair" ? 0.25 : 0.05;
  assert.ok(Math.abs(ratio - expected) < 0.025,
    `${category} selection ratio ${ratio.toFixed(3)} differs from expected ${expected}`);
}

assert.equal(result.femaleOnlyGender.join(","), "female,female",
  "a card explicitly requiring two women must choose two women when available");
assert.equal(result.pairCard.isPairTask, true, "pair wording without placeholders must be recognized");
assert.equal(result.pairCard.activeParticipants.length, 2, "both pair participants must be assigned");
for (const name of result.pairCard.activeParticipants) {
  assert.ok(result.pairCard.resolvedText.includes(name), "both assigned names must appear in pair-card text");
}
assert.deepEqual(result.femaleCard.activeParticipants.length, 2);
assert.equal(result.femaleCard.activeParticipants.every(name =>
  ["Инна", "Лера", "Юля", "Оля", "Оливия", "Лиза"].includes(name)), true,
  "female-only card must display two selected women");
assert.equal(result.choosePlayerCard.isPairTask, true, "choose-player hard-mode task must be paired");
assert.ok(result.choosePlayerCard.resolvedText.includes("Выбери "),
  "choose-player text must be converted to an assigned participant");
assert.equal(result.chaosPairCard.isPairTask, true, "person-selected chaos penalties must assign a second participant");
for (const name of result.chaosPairCard.activeParticipants) {
  assert.ok(result.chaosPairCard.resolvedText.includes(name), "chaos pair names must appear in penalty text");
}
assert.equal(result.chaosRightCard.isPairTask, true, "right-side person prompts must be assigned as pair tasks");
assert.ok(result.chaosRightCard.resolvedText.includes(result.chaosRightTargetForm),
  "right-side person placeholder must resolve to the assigned second participant");
assert.equal(result.phraseOnlyCardDetected, true,
  "a task mentioning a selected player without a token must still be recognized as a pair task");

console.log("PASS: weighted pair selection follows 70/25/5, respects female-only cards, and displays both participants.");
