const SCREENS = {
  START: "start",
  CHOICE: "choice",
  PLAYERS: "players",
  GAME: "game",
  PENALTY: "penalty",
  FINISHED: "finished",
  MENU: "menu"
};

const STORAGE_KEYS = {
  usedCards: "usedCards",
  usedChaosCards: "usedChaosCards",
  hardStage: "hardStage",
  selectedPlayers: "selectedPlayers",
  customPlayers: "customPlayers",
  playerPairs: "playerPairs",
  selectedGameMode: "selectedGameMode",
  customGameModeTypes: "customGameModeTypes",
  activePlayerTurnIndex: "activePlayerTurnIndex",
  gameStats: "gameStats",
  storageVersion: "storageVersion"
};

const STORAGE_VERSION = "rusik-final-cards-v1";
const PLAYER_CASES = ["nom", "gen", "dat", "acc", "inst", "prep"];
const EXPECTED_CARD_COUNTS = {
  action: 150,
  truth: 60,
  never: 40,
  mini_game: 35,
  chaos: 15,
  hard_mode: 60
};
const CARD_TYPES = ["action", "truth", "never", "mini_game", "chaos", "hard_mode"];
const DEFAULT_CUSTOM_GAME_MODE_TYPES = ["action", "truth", "never", "mini_game"];
const GAME_MODE_ORDER = [
  "all",
  "truth_or_action",
  "truth_only",
  "never_only",
  "mini_games_only",
  "chaos_only",
  "hard_mode",
  "custom"
];
const GAME_MODES = {
  all: {
    id: "all",
    title: "Все карточки",
    description: "Действия, правда, я никогда не, мини-игры и редкий хаос.",
    cardTypes: ["action", "truth", "never", "mini_game", "chaos"],
    weights: {
      action: 55,
      truth: 18,
      never: 10,
      mini_game: 12,
      chaos: 5
    }
  },
  truth_or_action: {
    id: "truth_or_action",
    title: "Правда или действие",
    description: "Сначала выбери: вопрос из «Правды» или случайное задание из «Жёсткого режима».",
    cardTypes: ["action", "truth"],
    weights: {
      action: 60,
      truth: 40
    }
  },
  truth_only: {
    id: "truth_only",
    title: "Только правда",
    description: "Только личные вопросы.",
    cardTypes: ["truth"],
    weights: {
      truth: 100
    }
  },
  never_only: {
    id: "never_only",
    title: "Я никогда не...",
    description: "Только карточки “Я никогда не”.",
    cardTypes: ["never"],
    weights: {
      never: 100
    }
  },
  mini_games_only: {
    id: "mini_games_only",
    title: "Мини-игры",
    description: "Пошлые командные раунды, в которых участвует каждый игрок.",
    cardTypes: ["mini_game"],
    weights: {
      mini_game: 100
    }
  },
  chaos_only: {
    id: "chaos_only",
    title: "Хаос",
    description: "Только штрафные и хаос-карточки.",
    cardTypes: ["chaos"],
    weights: {
      chaos: 100
    }
  },
  hard_mode: {
    id: "hard_mode",
    title: "Жёсткий режим",
    description: "60 карточек в пяти ступенях с постепенным повышением интенсивности.",
    cardTypes: ["hard_mode"],
    weights: { hard_mode: 100 }
  },
  custom: {
    id: "custom",
    title: "Свой набор",
    description: "Игрок сам выбирает, какие типы карточек включить.",
    cardTypes: [],
    weights: {}
  }
};
const CARD_TYPE_OPTIONS = [
  { type: "action", title: "Действия" },
  { type: "truth", title: "Правда" },
  { type: "never", title: "Я никогда не..." },
  { type: "mini_game", title: "Мини-игры" },
  { type: "chaos", title: "Хаос" },
  { type: "hard_mode", title: "Жёсткий режим" }
];
const TIMER_SOUND_FILE = "./sounds/timer-end.mp3";
const TIMER_END_VIBRATION = [300, 150, 300, 150, 500];
const TIMER_FALLBACK_TONES = [
  { start: 0, duration: 0.24, frequency: 760 },
  { start: 0.7, duration: 0.24, frequency: 760 },
  { start: 1.4, duration: 0.24, frequency: 760 },
  { start: 2.15, duration: 1.25, frequency: 460 }
];

const DEFAULT_STATS = {
  totalShown: 0,
  action: 0,
  truth: 0,
  never: 0,
  mini_game: 0,
  chaos: 0,
  hard_mode: 0
};

const app = document.getElementById("app");

let state = {
  usedCards: [],
  usedChaosCards: [],
  hardStage: 1,
  selectedPlayers: [],
  playerPairs: [],
  selectedGameMode: "all",
  customGameModeTypes: [...DEFAULT_CUSTOM_GAME_MODE_TYPES],
  activePlayerTurnIndex: 0,
  gameStats: { ...DEFAULT_STATS }
};

let currentScreen = SCREENS.START;
let previousScreen = SCREENS.START;
let currentCard = null;
let currentPenaltyCard = null;
let currentPlayer = null;
let currentRandomPlayer = null;
let currentRandomPlayer2 = null;
let menuConfirmReset = false;

let timerInterval = null;
let timerInitial = 0;
let timerRemaining = 0;
let timerDone = false;
let audioContext = null;
let timerEndAudio = null;
let timerEndAudioReady = false;
let timerEndAudioFailed = false;

function initApp() {
  loadGameState();
  refreshPlayers(false);
  validateCards();
  setupAudioUnlock();
  setupTimerAudioFile();
  renderStartScreen();
  registerServiceWorker();
}

function renderStartScreen() {
  closeMenu();
  pauseTimer();
  currentScreen = SCREENS.START;
  app.innerHTML = `
    <section class="screen centered">
      <div class="brand">
        <div class="brand-row">
          <img class="brand-logo" src="./icons/icon-192.png" alt="" width="76" height="76">
          <p class="subtitle">Закрытая игра для своих</p>
        </div>
        <h1>Русик, наливай!</h1>
      </div>
      <div class="button-row">
        <button class="primary" id="startButton" type="button">Начать</button>
      </div>
      <p class="fineprint">Работает офлайн после первого запуска</p>
    </section>
  `;

  document.getElementById("startButton").addEventListener("click", renderPlayersScreen);
}

function renderGameModeSelector() {
  const selectedMode = getSelectedGameMode();
  const customTypes = new Set(getCustomGameModeTypes());
  const modeOptions = GAME_MODE_ORDER.map((modeId) => {
    const mode = GAME_MODES[modeId];

    return `
      <label class="game-mode-option">
        <input type="radio" name="game-mode" value="${escapeHtml(mode.id)}" ${selectedMode === mode.id ? "checked" : ""}>
        <span>
          <strong>${escapeHtml(mode.title)}</strong>
          <small>${escapeHtml(mode.description)}</small>
        </span>
      </label>
    `;
  }).join("");
  const customOptions = CARD_TYPE_OPTIONS.map((option) => `
    <label>
      <input type="checkbox" name="custom-game-type" value="${escapeHtml(option.type)}" ${customTypes.has(option.type) ? "checked" : ""}>
      ${escapeHtml(option.title)}
    </label>
  `).join("");

  return `
    <div class="game-mode-box">
      <h3>Выбери игру</h3>
      ${modeOptions}
      <div id="custom-mode-options" class="custom-mode-options ${selectedMode === "custom" ? "" : "hidden"}">
        ${customOptions}
      </div>
    </div>
  `;
}

function renderPlayersScreen() {
  closeMenu();
  pauseTimer();
  currentScreen = SCREENS.PLAYERS;

  refreshPlayers(false);
  const savedPlayers = new Set(getSelectedPlayers());
  const playerItems = getAllPlayers().map((player) => {
    const initial = String(player.nom || "?").trim().charAt(0).toUpperCase();
    const isFemale = player.gender === "female";
    const genderSymbol = isFemale ? "♀" : "♂";
    return '<div class="player-option">' +
      '<label class="player-check">' +
        '<input type="checkbox" name="player" value="' + escapeHtml(player.id) + '" ' + (savedPlayers.has(player.id) ? "checked" : "") + '>' +
        '<span class="player-avatar ' + (isFemale ? "female" : "male") + '" aria-hidden="true">' +
          '<span class="player-avatar-initial">' + escapeHtml(initial) + '</span>' +
          '<span class="player-avatar-symbol">' + genderSymbol + '</span>' +
        '</span>' +
        '<span class="player-name">' + escapeHtml(player.nom) + '</span>' +
      '</label>' +
    '</div>';
  }).join("");

  app.innerHTML = `
    <section class="screen">
      <div class="topline">
        <span>Игроки</span>
        <span id="playerCount">0 выбрано</span>
      </div>
      <h1>Кто сегодня играет?</h1>
      <p class="subtitle">Нужно минимум двое. Остальное игра возьмёт на себя.</p>
      <div class="player-grid">${playerItems}</div>
      <div class="custom-player-box">
        <h3>Добавить игрока</h3>
        <input id="custom-player-name" type="text" placeholder="Имя игрока" autocomplete="off">
        <select id="custom-player-gender" aria-label="Пол игрока">
          <option value="male">Мужской</option>
          <option value="female">Женский</option>
        </select>
        <button id="add-custom-player-button" class="secondary" type="button">Добавить</button>
        <p id="custom-player-message" class="custom-player-message"></p>
        <p class="player-storage-note">Добавленные игроки сохраняются на этом устройстве, пока не очищены данные сайта.</p>
      </div>
      <div class="pair-setup-box">
        <h3>Закрепить пары</h3>
        <p>Пары будут чаще выпадать друг другу в заданиях, где нужно выбрать партнёра.</p>
        <div id="pair-setup-content">${renderPlayerPairsSetup()}</div>
      </div>
      ${renderGameModeSelector()}
      <p class="hint" id="playersHint">Выберите минимум двух игроков</p>
      <div class="button-row two">
        <button class="secondary" id="selectAllButton" type="button">Выбрать всех</button>
        <button class="ghost" id="clearAllButton" type="button">Снять всех</button>
      </div>
      <div class="button-row">
        <button class="primary" id="playButton" type="button">Играть</button>
      </div>
    </section>
  `;

  const checkboxes = [...document.querySelectorAll("input[name='player']")];
  const playButton = document.getElementById("playButton");
  const hint = document.getElementById("playersHint");
  const playerCount = document.getElementById("playerCount");
  const customNameInput = document.getElementById("custom-player-name");
  const modeRadios = [...document.querySelectorAll("input[name='game-mode']")];
  const customModeOptions = document.getElementById("custom-mode-options");
  const customTypeCheckboxes = [...document.querySelectorAll("input[name='custom-game-type']")];
  const pairSetupContent = document.getElementById("pair-setup-content");

  function syncSetupState() {
    const selected = checkboxes.filter((box) => box.checked).map((box) => box.value);
    const selectedModeInput = modeRadios.find((box) => box.checked);
    const selectedMode = saveSelectedGameMode(selectedModeInput ? selectedModeInput.value : "all");
    const selectedCustomTypes = customTypeCheckboxes.filter((box) => box.checked).map((box) => box.value);

    saveSelectedPlayers(selected);
    const selectedIds = new Set(selected);
    savePlayerPairs(getPlayerPairs().filter((pair) => selectedIds.has(pair.firstId) && selectedIds.has(pair.secondId)));
    pairSetupContent.innerHTML = renderPlayerPairsSetup();
    saveCustomGameModeTypes(selectedCustomTypes);
    playerCount.textContent = `${selected.length} выбрано`;

    if (customModeOptions) {
      customModeOptions.classList.toggle("hidden", selectedMode !== "custom");
    }

    if (selected.length < 2) {
      playButton.disabled = true;
      hint.textContent = "Выберите минимум двух игроков";
      return;
    }

    if (selectedMode === "custom" && selectedCustomTypes.length === 0) {
      playButton.disabled = true;
      hint.textContent = "Выберите хотя бы один тип карточек";
      return;
    }

    playButton.disabled = false;
    hint.textContent = `Готово. Режим: ${getActiveGameMode().title}.`;
  }

  checkboxes.forEach((box) => box.addEventListener("change", syncSetupState));
  modeRadios.forEach((box) => box.addEventListener("change", syncSetupState));
  customTypeCheckboxes.forEach((box) => box.addEventListener("change", syncSetupState));
  document.getElementById("selectAllButton").addEventListener("click", () => {
    checkboxes.forEach((box) => {
      box.checked = true;
    });
    syncSetupState();
  });
  document.getElementById("clearAllButton").addEventListener("click", () => {
    checkboxes.forEach((box) => {
      box.checked = false;
    });
    syncSetupState();
  });
  document.getElementById("add-custom-player-button").addEventListener("click", addCustomPlayer);
  pairSetupContent.addEventListener("click", handlePlayerPairSetupClick);
  customNameInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      addCustomPlayer();
    }
  });
  playButton.addEventListener("click", () => {
    if (getSelectedPlayers().length < 2) {
      hint.textContent = "Выберите минимум двух игроков";
      return;
    }
    if (getActiveGameMode().cardTypes.length === 0) {
      hint.textContent = "Выберите хотя бы один тип карточек";
      return;
    }
    resetActivePlayerTurnQueue();
    normalizeActivePlayerTurnIndex();
    showNextCard();
  });

  syncSetupState();
}

function renderPlayerPairsSetup() {
  const selectedPlayers = getSelectedPlayerObjects();
  const pairs = getActivePlayerPairs();
  const pairedIds = new Set(pairs.flatMap((pair) => [pair.firstId, pair.secondId]));
  const availablePlayers = selectedPlayers.filter((player) => !pairedIds.has(player.id));

  let controls = "";
  if (availablePlayers.length >= 2) {
    const firstOptions = availablePlayers.map((player, index) => (
      '<option value="' + escapeHtml(player.id) + '"' + (index === 0 ? " selected" : "") + '>' +
      escapeHtml(player.nom) + "</option>"
    )).join("");
    const secondOptions = availablePlayers.map((player, index) => (
      '<option value="' + escapeHtml(player.id) + '"' + (index === 1 ? " selected" : "") + '>' +
      escapeHtml(player.nom) + "</option>"
    )).join("");
    controls =
      '<div class="pair-setup-controls">' +
        '<label>Первый игрок<select id="pair-player-one">' + firstOptions + "</select></label>" +
        '<label>Второй игрок<select id="pair-player-two">' + secondOptions + "</select></label>" +
      "</div>" +
      '<button class="secondary pair-add-button" type="button" data-pair-action="add">Закрепить пару</button>';
  } else if (selectedPlayers.length < 2) {
    controls = '<p class="pair-setup-hint">Сначала выберите минимум двух игроков.</p>';
  } else if (availablePlayers.length === 1) {
    controls = '<p class="pair-setup-hint">Остался один свободный игрок. Для новой пары нужен ещё один участник.</p>';
  } else {
    controls = '<p class="pair-setup-hint">Все выбранные игроки уже объединены в пары.</p>';
  }

  const pairItems = pairs.map((pair) => {
    const first = getPlayerByReference(pair.firstId);
    const second = getPlayerByReference(pair.secondId);
    if (!first || !second) return "";
    return (
      '<div class="player-pair-item">' +
        "<strong>" + escapeHtml(first.nom) + " + " + escapeHtml(second.nom) + "</strong>" +
        '<button class="remove-player-button" type="button" data-pair-action="remove" data-first-id="' +
        escapeHtml(pair.firstId) + '" data-second-id="' + escapeHtml(pair.secondId) + '">Убрать</button>' +
      "</div>"
    );
  }).join("");

  const list = pairs.length
    ? '<div class="player-pairs-list">' + pairItems + "</div>"
    : '<p class="pair-setup-hint">Пока пары не закреплены.</p>';

  return controls + list;
}

function handlePlayerPairSetupClick(event) {
  const button = event.target && event.target.closest
    ? event.target.closest("[data-pair-action]")
    : null;
  if (!button) return;

  const pairs = getPlayerPairs();
  if (button.dataset.pairAction === "add") {
    const firstId = document.getElementById("pair-player-one")?.value || "";
    const secondId = document.getElementById("pair-player-two")?.value || "";
    if (!firstId || !secondId || firstId === secondId) return;
    savePlayerPairs(pairs.concat([{ firstId, secondId }]));
  } else if (button.dataset.pairAction === "remove") {
    const firstId = button.dataset.firstId;
    const secondId = button.dataset.secondId;
    savePlayerPairs(pairs.filter((pair) => !(
      (pair.firstId === firstId && pair.secondId === secondId) ||
      (pair.firstId === secondId && pair.secondId === firstId)
    )));
  }

  const container = document.getElementById("pair-setup-content");
  if (container) container.innerHTML = renderPlayerPairsSetup();
}

function normalizePlayerPairs(pairs) {
  if (!Array.isArray(pairs)) return [];

  const validIds = new Set(getAllPlayers().map((player) => player.id));
  const pairedIds = new Set();
  const normalized = [];

  pairs.forEach((pair) => {
    const firstId = String(pair && (pair.firstId || pair[0]) || "").trim();
    const secondId = String(pair && (pair.secondId || pair[1]) || "").trim();
    if (!firstId || !secondId || firstId === secondId) return;
    if (!validIds.has(firstId) || !validIds.has(secondId)) return;
    if (pairedIds.has(firstId) || pairedIds.has(secondId)) return;
    pairedIds.add(firstId);
    pairedIds.add(secondId);
    normalized.push({ firstId, secondId });
  });

  return normalized;
}

function getPlayerPairs() {
  return normalizePlayerPairs(state.playerPairs);
}

function getActivePlayerPairs() {
  const selectedIds = new Set(getSelectedPlayers());
  return getPlayerPairs().filter((pair) => (
    selectedIds.has(pair.firstId) && selectedIds.has(pair.secondId)
  ));
}

function savePlayerPairs(pairs) {
  state.playerPairs = normalizePlayerPairs(pairs);
  saveGameState();
}

function renderTruthOrActionChoiceScreen(activePlayer) {
  closeMenu();
  pauseTimer();
  currentScreen = SCREENS.CHOICE;
  currentCard = null;
  currentPenaltyCard = null;

  const shown = getCurrentModeUsedCardsCount();
  const total = getCurrentModeTotalCards();
  app.innerHTML =
    '<section class="screen">' +
      '<div class="topline">' +
        '<span>Игра: Правда или действие</span>' +
        '<button class="ghost" id="menuButton" type="button">Меню</button>' +
      "</div>" +
      '<article class="card-shell">' +
        '<div class="stats-grid">' +
          '<div class="stat"><span>Карточки режима</span><strong>' + shown + " / " + total + "</strong></div>" +
          '<div class="stat"><span>Сейчас ходит</span><strong>' + escapeHtml(activePlayer.nom) + "</strong></div>" +
        "</div>" +
        '<div><div class="card-type">Твой выбор</div>' +
          '<h1 class="card-title">Правда или действие?</h1>' +
          '<p class="card-text">Выбери сам: откровенный вопрос или случайное задание из «Жёсткого режима».</p>' +
        "</div>" +
      "</article>" +
      '<div class="button-row two">' +
        '<button class="secondary" id="truthChoiceButton" type="button">Правда</button>' +
        '<button class="primary" id="actionChoiceButton" type="button">Действие</button>' +
      "</div>" +
    "</section>";

  document.getElementById("truthChoiceButton").addEventListener("click", () => {
    showTruthOrActionCard("truth", activePlayer);
  });
  document.getElementById("actionChoiceButton").addEventListener("click", () => {
    showTruthOrActionCard("action", activePlayer);
  });
  document.getElementById("menuButton").addEventListener("click", () => {
    menuConfirmReset = false;
    renderMenu();
  });
}

function pickTruthOrActionCard(choice) {
  const sourceCards = choice === "truth"
    ? (GAME_CARDS.truth || [])
    : (GAME_CARDS.hard_mode || []).filter((card) => card.kind === "action");

  if (!sourceCards.length) return null;

  const sourceIds = new Set(sourceCards.map((card) => card.id));
  let available = sourceCards.filter((card) => !getUsedCards().includes(card.id));

  if (!available.length) {
    state.usedCards = getUsedCards().filter((cardId) => !sourceIds.has(cardId));
    saveGameState();
    available = [...sourceCards];
  }

  const picked = pickRandom(available);
  if (!picked) return null;

  return choice === "action"
    ? { ...picked, type: "action", kind: "action", stage: null, sourceMode: "hard_mode" }
    : picked;
}

function showTruthOrActionCard(choice, activePlayer) {
  const rawCard = pickTruthOrActionCard(choice);
  if (!rawCard) {
    renderFinishedScreen();
    return;
  }

  const card = prepareCardForDisplay(rawCard, activePlayer);
  markCardAsUsed(card);
  renderGameScreen(card);
}

function renderGameScreen(card) {
  closeMenu();
  currentScreen = SCREENS.GAME;
  currentCard = card;
  currentPenaltyCard = null;
  setupTimerForCard(card);

  const mode = getActiveGameMode();
  const selectedPlayers = getSelectedPlayerObjects();
  const turnNumber = getDisplayedTurnNumber(selectedPlayers);
  const remaining = getRemainingMainCardsCount();
  const shown = getCurrentModeUsedCardsCount();
  const total = getCurrentModeTotalCards();
  const cardKindLabel = card.kind
    ? (CARD_TYPE_LABELS[card.kind] || card.kind)
    : (CARD_TYPE_LABELS[card.type] || card.type);
  const isPairTask = Boolean(card.isPairTask && Array.isArray(card.activeParticipants) && card.activeParticipants.length > 1);
  const participantNames = Array.isArray(card.activeParticipants) && card.activeParticipants.length
    ? card.activeParticipants.join(" + ")
    : card.activePlayer;
  const participantLabel = isPairTask ? "Участники задания" : "Активный игрок";
  const stageLabel = card.stage
    ? ` · Ступень ${card.stage}: ${getHardStageName(card.stage)}`
    : (card.sourceMode === "hard_mode" ? " · Жёсткая колода" : "");

  app.innerHTML = `
    <section class="screen">
      <div class="topline">
        <span>Игра: ${escapeHtml(mode.title)}</span>
        <button class="ghost" id="menuButton" type="button">Меню</button>
      </div>
      <article class="card-shell" id="activeCard">
        <div class="stats-grid">
          <div class="stat">
            <span>Карточка режима</span>
            <strong>${shown} / ${total}</strong>
          </div>
          <div class="stat">
            <span>Осталось в режиме</span>
            <strong>${remaining}</strong>
          </div>
          <div class="stat">
            <span>${escapeHtml(participantLabel)}</span>
            <strong>${escapeHtml(participantNames)}</strong>
          </div>
          <div class="stat">
            <span>Ход игрока</span>
            <strong>${turnNumber} / ${selectedPlayers.length}</strong>
          </div>
        </div>
        <div>
          <div class="card-type">${escapeHtml(`${cardKindLabel}${stageLabel}`)}</div>
          <h1 class="card-title">${escapeHtml(card.title)}</h1>
        </div>
        ${renderDrinkNotice(card)}
        <p class="card-text">${escapeHtml(card.resolvedText)}</p>
        ${card.timer ? renderTimerMarkup(card.timer) : ""}
      </article>
      <div class="action-bar">
        <button class="primary" id="completeButton" type="button">Выполнено</button>
        <button class="danger" id="penaltyButton" type="button">Отказ / штраф</button>
        <button class="secondary" id="nextButton" type="button">Следующая</button>
      </div>
    </section>
  `;

  document.getElementById("completeButton").addEventListener("click", completeCard);
  document.getElementById("penaltyButton").addEventListener("click", showPenalty);
  document.getElementById("nextButton").addEventListener("click", showNextCard);
  document.getElementById("menuButton").addEventListener("click", () => {
    menuConfirmReset = false;
    renderMenu();
  });
  wireTimerControls(card);
}

function renderPenaltyScreen(card) {
  closeMenu();
  currentScreen = SCREENS.PENALTY;
  currentPenaltyCard = card;
  setupTimerForCard(card);

  app.innerHTML = `
    <section class="screen">
      <div class="topline">
        <span>Отказ засчитан</span>
        <span>${escapeHtml(card.activePlayer)}</span>
      </div>
      <article class="card-shell penalty" id="activeCard">
        <div>
          <div class="card-type">${escapeHtml(CARD_TYPE_LABELS[card.type] || card.type)}</div>
          <h1 class="card-title">${escapeHtml(card.title)}</h1>
        </div>
        ${renderDrinkNotice(card)}
        <p class="card-text">${escapeHtml(card.resolvedText)}</p>
        ${card.timer ? renderTimerMarkup(card.timer) : ""}
      </article>
      <div class="button-row two">
        <button class="primary" id="completePenaltyButton" type="button">Штраф выполнен</button>
        <button class="secondary" id="nextPenaltyButton" type="button">Следующая карточка</button>
      </div>
    </section>
  `;

  document.getElementById("completePenaltyButton").addEventListener("click", completePenalty);
  document.getElementById("nextPenaltyButton").addEventListener("click", showNextCard);
  wireTimerControls(card);
}

function renderHardStageCompleteScreen() {
  closeMenu();
  pauseTimer();
  currentScreen = SCREENS.FINISHED;

  const stage = getHardStage();
  const stageName = getHardStageName(stage);
  const nextStage = stage + 1;
  const nextStageName = getHardStageName(nextStage);
  const total = getCurrentModeTotalCards();
  const shown = getCurrentModeUsedCardsCount();

  app.innerHTML = `
    <section class="screen">
      <div class="empty-state">
        <p class="card-type">Жёсткий режим · ступень ${stage} из 5</p>
        <h1>«${escapeHtml(stageName)}» завершена</h1>
        <p class="subtitle">Все ${total} карточек ступени сыграны. Следующая ступень усилит откровенность и близость.</p>
      </div>
      <div class="stat">
        <span>Карточки этой ступени</span>
        <strong>${shown} / ${total}</strong>
      </div>
      <div class="button-row">
        <button class="primary" id="nextHardStageButton" type="button">Перейти к ступени ${nextStage} — ${escapeHtml(nextStageName)}</button>
        <button class="secondary" id="repeatHardStageButton" type="button">Повторить эту ступень</button>
        <button class="ghost" id="chooseModeButton" type="button">Выбрать другой режим</button>
      </div>
    </section>
  `;

  document.getElementById("nextHardStageButton").addEventListener("click", () => {
    state.hardStage = nextStage;
    saveGameState();
    showNextCard();
  });
  document.getElementById("repeatHardStageButton").addEventListener("click", () => {
    const stageIds = getCurrentModeCardIds();
    state.usedCards = getUsedCards().filter(cardId => !stageIds.has(cardId));
    saveGameState();
    showNextCard();
  });
  document.getElementById("chooseModeButton").addEventListener("click", renderPlayersScreen);
}

function renderFinishedScreen() {
  closeMenu();
  pauseTimer();
  currentScreen = SCREENS.FINISHED;
  const mode = getActiveGameMode();

  app.innerHTML = `
    <section class="screen">
      <div class="empty-state">
        <p class="card-type">${escapeHtml(mode.title)}</p>
        <h1>Карточки этого режима закончились</h1>
        <p class="subtitle">Можно перемешать только этот режим, выбрать другую игру или сбросить всю историю карточек.</p>
      </div>
      ${renderStatsList()}
      <div class="button-row">
        <button class="primary" id="reshuffleButton" type="button">Перемешать этот режим заново</button>
        <button class="secondary" id="chooseModeButton" type="button">Выбрать другую игру</button>
        <button class="secondary" id="resetHistoryButton" type="button">Сбросить всю историю</button>
        <button class="ghost" id="finishGameButton" type="button">Закончить игру</button>
      </div>
    </section>
  `;

  document.getElementById("reshuffleButton").addEventListener("click", () => {
    resetUsedCardsForCurrentMode();
    showNextCard();
  });
  document.getElementById("chooseModeButton").addEventListener("click", renderPlayersScreen);
  document.getElementById("resetHistoryButton").addEventListener("click", () => {
    resetHistoryOnly();
    showNextCard();
  });
  document.getElementById("finishGameButton").addEventListener("click", renderStartScreen);
}

function renderMenu() {
  if (currentScreen !== SCREENS.MENU) {
    previousScreen = currentScreen;
  }

  pauseTimer();
  currentScreen = SCREENS.MENU;
  removeMenuOverlay();

  const overlay = document.createElement("div");
  overlay.className = "modal-backdrop";
  overlay.id = "menuOverlay";
  overlay.innerHTML = `
    <section class="menu-sheet" role="dialog" aria-modal="true" aria-labelledby="menuTitle">
      <h2 id="menuTitle">Меню</h2>
      ${renderStatsList()}
      ${menuConfirmReset ? `
        <div class="confirm-box">
          <p>Точно сбросить историю? Уже выпавшие карточки снова смогут появляться.</p>
          <div class="button-row two">
            <button class="danger" id="confirmResetButton" type="button">Да, сбросить</button>
            <button class="ghost" id="cancelResetButton" type="button">Отмена</button>
          </div>
        </div>
      ` : ""}
      <div class="menu-actions">
        <button class="primary" id="continueButton" type="button">Продолжить игру</button>
        <button class="secondary" id="menuResetButton" type="button">Сбросить историю карточек</button>
        <button class="secondary" id="choosePlayersButton" type="button">Выбрать игроков заново</button>
        <button class="ghost" id="homeButton" type="button">На главный экран</button>
      </div>
    </section>
  `;

  document.body.appendChild(overlay);

  document.getElementById("continueButton").addEventListener("click", closeMenu);
  document.getElementById("menuResetButton").addEventListener("click", () => {
    menuConfirmReset = true;
    renderMenu();
  });
  document.getElementById("choosePlayersButton").addEventListener("click", renderPlayersScreen);
  document.getElementById("homeButton").addEventListener("click", renderStartScreen);

  const confirmButton = document.getElementById("confirmResetButton");
  const cancelButton = document.getElementById("cancelResetButton");

  if (confirmButton) {
    confirmButton.addEventListener("click", () => {
      resetHistoryOnly();
      menuConfirmReset = false;
      closeMenu();
      showNextCard();
    });
  }

  if (cancelButton) {
    cancelButton.addEventListener("click", () => {
      menuConfirmReset = false;
      renderMenu();
    });
  }
}

function getSelectedPlayers() {
  const selected = Array.isArray(state.selectedPlayers) ? state.selectedPlayers : [];
  const existingIds = new Set(getAllPlayers().map((player) => player.id));
  return selected.filter((playerId) => existingIds.has(playerId));
}

function saveSelectedPlayers(players) {
  state.selectedPlayers = normalizeSelectedPlayers(players);
  normalizeActivePlayerTurnIndex(false);
  saveGameState();
}

function loadActivePlayerTurnIndex() {
  try {
    const rawValue = localStorage.getItem(STORAGE_KEYS.activePlayerTurnIndex);
    const parsed = Number(rawValue);

    if (!Number.isInteger(parsed) || parsed < 0) {
      return 0;
    }

    return parsed;
  } catch (error) {
    console.warn("Failed to load active player turn index:", error);
    return 0;
  }
}

function getActivePlayerTurnIndex() {
  const index = Number(state.activePlayerTurnIndex);
  return Number.isInteger(index) && index >= 0 ? index : 0;
}

function saveActivePlayerTurnIndex(index) {
  state.activePlayerTurnIndex = Number.isInteger(index) && index >= 0 ? index : 0;

  try {
    localStorage.setItem(STORAGE_KEYS.activePlayerTurnIndex, String(state.activePlayerTurnIndex));
  } catch (error) {
    console.warn("Failed to save active player turn index:", error);
  }
}

function normalizeActivePlayerTurnIndex(shouldSave = true) {
  const players = getSelectedPlayerObjects();
  const currentIndex = getActivePlayerTurnIndex();
  let nextIndex = currentIndex;

  if (!players.length || currentIndex >= players.length) {
    nextIndex = 0;
  }

  state.activePlayerTurnIndex = nextIndex;

  if (shouldSave && nextIndex !== currentIndex) {
    saveActivePlayerTurnIndex(nextIndex);
  }
}

function resetActivePlayerTurnQueue() {
  saveActivePlayerTurnIndex(0);
}

function getNextActivePlayer() {
  const players = getSelectedPlayerObjects();

  if (!players.length) {
    saveActivePlayerTurnIndex(0);
    return null;
  }

  normalizeActivePlayerTurnIndex(false);
  const index = getActivePlayerTurnIndex();
  const player = players[index] || players[0];
  const nextIndex = (index + 1) % players.length;

  saveActivePlayerTurnIndex(nextIndex);
  return player;
}

function getDisplayedTurnNumber(players) {
  const selectedPlayers = Array.isArray(players) ? players.filter(Boolean) : getSelectedPlayerObjects();

  if (!selectedPlayers.length) {
    return 0;
  }

  const index = getActivePlayerTurnIndex();
  return index === 0 ? selectedPlayers.length : Math.min(index, selectedPlayers.length);
}

function getSelectedGameMode() {
  return GAME_MODES[state.selectedGameMode] ? state.selectedGameMode : "all";
}

function saveSelectedGameMode(modeId) {
  const normalizedModeId = GAME_MODES[modeId] ? modeId : "all";
  state.selectedGameMode = normalizedModeId;
  saveGameState();
  return normalizedModeId;
}

function getCustomGameModeTypes() {
  return normalizeGameModeTypes(state.customGameModeTypes, [...DEFAULT_CUSTOM_GAME_MODE_TYPES], true);
}

function saveCustomGameModeTypes(types) {
  state.customGameModeTypes = normalizeGameModeTypes(types, [], true);
  saveGameState();
  return state.customGameModeTypes;
}

function normalizeGameModeTypes(types, fallback = [], allowEmpty = false) {
  if (!Array.isArray(types)) {
    return [...fallback];
  }

  const uniqueTypes = [];
  types.forEach((type) => {
    if (CARD_TYPES.includes(type) && !uniqueTypes.includes(type)) {
      uniqueTypes.push(type);
    }
  });

  if (!uniqueTypes.length && !allowEmpty) {
    return [...fallback];
  }

  return uniqueTypes;
}

function getSavedSelectedGameMode() {
  try {
    const rawValue = localStorage.getItem(STORAGE_KEYS.selectedGameMode);
    const modeId = rawValue ? rawValue.replaceAll('"', "") : "all";
    return GAME_MODES[modeId] ? modeId : "all";
  } catch (error) {
    console.warn("Failed to load selected game mode:", error);
    return "all";
  }
}

function getSavedCustomGameModeTypes() {
  try {
    const rawValue = localStorage.getItem(STORAGE_KEYS.customGameModeTypes);

    if (!rawValue) {
      return [...DEFAULT_CUSTOM_GAME_MODE_TYPES];
    }

    const parsed = JSON.parse(rawValue);
    return normalizeGameModeTypes(parsed, [...DEFAULT_CUSTOM_GAME_MODE_TYPES], true);
  } catch (error) {
    console.warn("Failed to load custom game mode types:", error);
    return ["action", "truth"];
  }
}

function getActiveGameMode() {
  const mode = GAME_MODES[getSelectedGameMode()] || GAME_MODES.all;

  if (mode.id !== "custom") {
    return mode;
  }

  const selectedTypes = getCustomGameModeTypes();
  const weights = {};

  selectedTypes.forEach((type) => {
    weights[type] = 100 / selectedTypes.length;
  });

  return {
    id: "custom",
    title: "Свой набор",
    description: "Пользовательский набор карточек.",
    cardTypes: selectedTypes,
    weights
  };
}

function getCustomPlayers() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.customPlayers);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.filter((player) => player && player.isCustom && player.id && player.nom)
      : [];
  } catch (error) {
    console.warn("Failed to load custom players:", error);
    return [];
  }
}

function saveCustomPlayers(players) {
  try {
    localStorage.setItem(STORAGE_KEYS.customPlayers, JSON.stringify(players));
  } catch (error) {
    console.warn("Failed to save custom players:", error);
  }
}

function getAllPlayers() {
  return [...DEFAULT_PLAYERS, ...getCustomPlayers()];
}

function refreshPlayers(shouldRender = true) {
  PLAYERS = getAllPlayers();
  window.PLAYERS = PLAYERS;

  const existingIds = new Set(PLAYERS.map((player) => player.id));
  state.selectedPlayers = normalizeSelectedPlayers(state.selectedPlayers)
    .filter((playerId) => existingIds.has(playerId));
  state.playerPairs = normalizePlayerPairs(state.playerPairs);
  normalizeActivePlayerTurnIndex(false);
  saveGameState();

  if (shouldRender && currentScreen === SCREENS.PLAYERS) {
    renderPlayersScreen();
  }
}

function normalizeSelectedPlayers(players) {
  if (!Array.isArray(players)) {
    return [];
  }

  const allPlayers = getAllPlayers();
  const byId = new Map(allPlayers.map((player) => [player.id, player.id]));
  const byName = new Map(allPlayers.map((player) => [player.nom.toLowerCase(), player.id]));

  return players
    .map((value) => {
      const rawValue = String(value || "").trim();
      return byId.get(rawValue) || byName.get(rawValue.toLowerCase()) || null;
    })
    .filter(Boolean);
}

function getSelectedPlayerObjects() {
  const selectedIds = new Set(getSelectedPlayers());
  return getAllPlayers().filter((player) => selectedIds.has(player.id));
}

function getPlayerByReference(playerReference) {
  if (playerReference && typeof playerReference === "object") {
    return playerReference;
  }

  const value = String(playerReference || "").trim();
  if (!value) {
    return null;
  }

  return getAllPlayers().find((player) => (
    player.id === value || player.nom.toLowerCase() === value.toLowerCase()
  )) || null;
}

function getRandomPlayer(availablePlayers = getSelectedPlayerObjects()) {
  const players = Array.isArray(availablePlayers) ? availablePlayers.filter(Boolean) : [];
  return getRandomArrayItem(players) || DEFAULT_PLAYERS[0];
}

function getRandomOtherPlayer(currentPlayer, availablePlayers = getSelectedPlayerObjects()) {
  const players = Array.isArray(availablePlayers) ? availablePlayers.filter(Boolean) : [];
  const current = getPlayerByReference(currentPlayer);
  const candidates = players.filter((player) => player.id !== (current && current.id));
  return getRandomArrayItem(candidates) || current || players[0] || DEFAULT_PLAYERS[0];
}

function getRandomTwoPlayers(currentPlayer, availablePlayers = getSelectedPlayerObjects()) {
  const players = Array.isArray(availablePlayers) ? availablePlayers.filter(Boolean) : [];
  const current = getPlayerByReference(currentPlayer) || getRandomPlayer(players);
  const first = getRandomOtherPlayer(current, players);
  const second = getRandomThirdPlayer(current, first, players);
  return [first, second];
}

function cardNeedsPair(card) {
  const text = card && typeof card.text === "string" ? card.text : "";
  return text.includes("{randomPlayer") ||
    /выбери игрока|выберите пару|компания выбирает пару|компания выбирает двух девушек|выбранным игроком/i.test(text);
}

function cardRequiresFemalePair(card) {
  return Boolean(card && typeof card.text === "string" &&
    /компания выбирает двух девушек/i.test(card.text));
}

function getPairKey(firstId, secondId) {
  return [String(firstId), String(secondId)].sort().join("::");
}

function selectPairForCard(availablePlayers, options = {}) {
  const players = Array.isArray(availablePlayers) ? availablePlayers.filter(Boolean) : [];

  if (players.length < 2) {
    return {
      player: players[0] || null,
      randomPlayer: players[0] || null,
      selectionType: "fallback"
    };
  }

  const allowRareLeraMalePair = Math.random() < 0.01;
  const candidatePairs = [];

  for (let firstIndex = 0; firstIndex < players.length; firstIndex += 1) {
    for (let secondIndex = firstIndex + 1; secondIndex < players.length; secondIndex += 1) {
      const first = players[firstIndex];
      const second = players[secondIndex];

      if (!isPairAllowedByLeraRule(first, second, allowRareLeraMalePair)) {
        continue;
      }

      candidatePairs.push({
        first,
        second,
        category: getPairCategory(first, second),
        key: getPairKey(first.id, second.id)
      });
    }
  }

  const pairs = candidatePairs.length
    ? candidatePairs
    : players.flatMap((first, index) => players.slice(index + 1).map((second) => ({
        first,
        second,
        category: getPairCategory(first, second),
        key: getPairKey(first.id, second.id)
      })));

  const femalePairs = pairs.filter((pair) => pair.category === "female_female");
  const fixedPairKeys = new Set(getActivePlayerPairs().map((pair) => (
    getPairKey(pair.firstId, pair.secondId)
  )));
  const fixedPairs = pairs.filter((pair) => (
    pair.category !== "female_female" && fixedPairKeys.has(pair.key)
  ));
  const randomPairs = pairs.filter((pair) => (
    pair.category !== "female_female" && !fixedPairKeys.has(pair.key)
  ));

  let selectedCategory;
  if (options.femaleOnly && femalePairs.length > 0) {
    selectedCategory = {
      category: "female_female",
      pairs: femalePairs
    };
  } else {
    const categoryWeights = [];

    if (femalePairs.length > 0) {
      categoryWeights.push({
        category: "female_female",
        weight: 70,
        pairs: femalePairs
      });
    }

    if (fixedPairs.length > 0) {
      categoryWeights.push({
        category: "fixed_pair",
        weight: 25,
        pairs: fixedPairs
      });
    }

    if (randomPairs.length > 0) {
      categoryWeights.push({
        category: "random",
        weight: 5,
        pairs: randomPairs
      });
    }

    selectedCategory = getWeightedRandomCategory(categoryWeights);
  }

  const selectedPair = selectedCategory
    ? getRandomArrayItem(selectedCategory.pairs)
    : getRandomArrayItem(pairs);

  if (!selectedPair) {
    return {
      player: players[0],
      randomPlayer: players[1],
      selectionType: "fallback"
    };
  }

  const [player, randomPlayer] = Math.random() < 0.5
    ? [selectedPair.first, selectedPair.second]
    : [selectedPair.second, selectedPair.first];

  return {
    player,
    randomPlayer,
    selectionType: selectedCategory ? selectedCategory.category : "random"
  };
}

function getPairCategory(first, second) {
  if (first && second && first.gender === "female" && second.gender === "female") {
    return "female_female";
  }

  if (first && second && first.gender === "male" && second.gender === "male") {
    return "male_male";
  }

  return "mixed";
}

function isRareLeraMalePair(first, second) {
  const firstIsLera = first && first.id === "lera";
  const secondIsLera = second && second.id === "lera";

  if (!firstIsLera && !secondIsLera) {
    return false;
  }

  const other = firstIsLera ? second : first;

  if (!other || other.gender !== "male") {
    return false;
  }

  if (other.id === "sasha") {
    return false;
  }

  return true;
}

function isPairAllowedByLeraRule(first, second, allowRareLeraMalePair) {
  const firstIsLera = first && first.id === "lera";
  const secondIsLera = second && second.id === "lera";

  if (!firstIsLera && !secondIsLera) {
    return true;
  }

  const other = firstIsLera ? second : first;

  if (!other || other.gender !== "male") {
    return true;
  }

  if (other.id === "sasha") {
    return true;
  }

  return allowRareLeraMalePair;
}

function selectPartnerForActivePlayer(activePlayer, availablePlayers) {
  const active = getPlayerByReference(activePlayer);
  const players = (Array.isArray(availablePlayers) ? availablePlayers : getSelectedPlayerObjects())
    .filter((player) => player && (!active || player.id !== active.id));

  if (!active) {
    return getRandomArrayItem(players) || null;
  }
  if (!players.length) {
    return active;
  }

  const fixedPair = getPlayerPairs().find((pair) => (
    (pair.firstId === active.id && players.some((player) => player.id === pair.secondId)) ||
    (pair.secondId === active.id && players.some((player) => player.id === pair.firstId))
  ));
  if (fixedPair) {
    const partnerId = fixedPair.firstId === active.id ? fixedPair.secondId : fixedPair.firstId;
    const fixedPartner = players.find((player) => player.id === partnerId);
    if (fixedPartner && active.gender === "female" && fixedPartner.gender === "female") {
      return fixedPartner;
    }
    if (fixedPartner && Math.random() < 0.85) {
      return fixedPartner;
    }
  }

  const allowRareLeraMalePair = Math.random() < 0.01;
  let candidates = players.filter((candidate) => (
    isPairAllowedByLeraRule(active, candidate, allowRareLeraMalePair)
  ));

  if (!candidates.length) candidates = players;

  const femaleCandidates = candidates.filter((candidate) => candidate.gender === "female");
  const maleCandidates = candidates.filter((candidate) => candidate.gender === "male");

  if (active.gender === "male") {
    if (femaleCandidates.length > 0 && maleCandidates.length > 0) {
      return Math.random() < 0.10
        ? getRandomArrayItem(maleCandidates)
        : getRandomArrayItem(femaleCandidates);
    }
    if (femaleCandidates.length > 0) return getRandomArrayItem(femaleCandidates);
    return getRandomArrayItem(maleCandidates) || getRandomArrayItem(candidates) || active;
  }

  if (active.gender === "female") {
    if (femaleCandidates.length > 0 && maleCandidates.length > 0) {
      return Math.random() < 0.70
        ? getRandomArrayItem(femaleCandidates)
        : getRandomArrayItem(maleCandidates);
    }
    if (femaleCandidates.length > 0) return getRandomArrayItem(femaleCandidates);
    return getRandomArrayItem(maleCandidates) || getRandomArrayItem(candidates) || active;
  }

  return getRandomArrayItem(candidates) || active;
}

function getWeightedRandomCategory(items) {
  if (!Array.isArray(items) || !items.length) {
    return null;
  }

  const totalWeight = items.reduce((sum, item) => sum + item.weight, 0);
  let random = Math.random() * totalWeight;

  for (const item of items) {
    random -= item.weight;

    if (random <= 0) {
      return item;
    }
  }

  return items[items.length - 1];
}

function getRandomArrayItem(items) {
  if (!Array.isArray(items) || !items.length) {
    return null;
  }

  return items[Math.floor(Math.random() * items.length)];
}

function getRandomThirdPlayer(player, randomPlayer, availablePlayers) {
  const players = Array.isArray(availablePlayers) ? availablePlayers.filter(Boolean) : [];
  const excludedIds = new Set([
    player && player.id,
    randomPlayer && randomPlayer.id
  ]);
  const candidates = players.filter((candidate) => !excludedIds.has(candidate.id));

  if (candidates.length > 0) {
    return getRandomArrayItem(candidates);
  }

  return randomPlayer || player || players[0] || DEFAULT_PLAYERS[0];
}

function debugPairDistribution(iterations = 1000) {
  const availablePlayers = getSelectedPlayerObjects();
  const stats = {
    female_female: 0,
    mixed: 0,
    male_male: 0,
    lera_with_sasha: 0,
    lera_with_other_male: 0,
    lera_with_female: 0
  };

  for (let index = 0; index < iterations; index += 1) {
    const pair = selectPairForCard(availablePlayers);

    if (!pair.player || !pair.randomPlayer) {
      continue;
    }

    const category = getPairCategory(pair.player, pair.randomPlayer);
    stats[category] += 1;

    const includesLera = pair.player.id === "lera" || pair.randomPlayer.id === "lera";

    if (includesLera) {
      const other = pair.player.id === "lera" ? pair.randomPlayer : pair.player;

      if (other.id === "sasha") {
        stats.lera_with_sasha += 1;
      } else if (other.gender === "female") {
        stats.lera_with_female += 1;
      } else if (other.gender === "male") {
        stats.lera_with_other_male += 1;
      }
    }
  }

  console.table(stats);
  return stats;
}

window.debugPairDistribution = debugPairDistribution;

function createPlayerFromName(name, gender) {
  const cleanName = String(name || "").trim();

  const player = {
    id: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    gender,
    nom: cleanName,
    gen: cleanName,
    dat: cleanName,
    acc: cleanName,
    inst: cleanName,
    prep: cleanName,
    isCustom: true
  };

  const lower = cleanName.toLowerCase();
  const last = lower.slice(-1);
  const base = cleanName.slice(0, -1);
  const beforeLast = lower.slice(-2, -1);
  const softLetters = ["г", "к", "х", "ж", "ч", "ш", "щ"];

  if (last === "а") {
    const genEnding = softLetters.includes(beforeLast) ? "и" : "ы";

    player.gen = base + genEnding;
    player.dat = base + "е";
    player.acc = base + "у";
    player.inst = base + "ой";
    player.prep = base + "е";
  } else if (last === "я") {
    player.gen = base + "и";
    player.dat = base + "е";
    player.acc = base + "ю";
    player.inst = base + "ей";
    player.prep = base + "е";
  } else if (gender === "male" && last === "й") {
    player.gen = base + "я";
    player.dat = base + "ю";
    player.acc = base + "я";
    player.inst = base + "ем";
    player.prep = base + "е";
  } else if (gender === "male" && /[бвгджзклмнпрстфхцчшщ]$/.test(lower)) {
    player.gen = cleanName + "а";
    player.dat = cleanName + "у";
    player.acc = cleanName + "а";
    player.inst = cleanName + "ом";
    player.prep = cleanName + "е";
  }

  return player;
}

function addCustomPlayer() {
  const input = document.querySelector("#custom-player-name");
  const genderSelect = document.querySelector("#custom-player-gender");
  const message = document.querySelector("#custom-player-message");

  const name = input.value.trim();
  const gender = genderSelect.value;

  if (!name) {
    message.textContent = "Введите имя игрока";
    return;
  }

  const allPlayers = getAllPlayers();
  const exists = allPlayers.some((player) => player.nom.toLowerCase() === name.toLowerCase());

  if (exists) {
    message.textContent = "Такой игрок уже есть";
    return;
  }

  const customPlayers = getCustomPlayers();
  const newPlayer = createPlayerFromName(name, gender);

  customPlayers.push(newPlayer);
  saveCustomPlayers(customPlayers);
  refreshPlayers();

  const refreshedMessage = document.querySelector("#custom-player-message");
  if (refreshedMessage) {
    refreshedMessage.textContent = "Игрок добавлен";
  }
}

function removeCustomPlayer(playerId) {
  const customPlayers = getCustomPlayers().filter((player) => player.id !== playerId);
  saveCustomPlayers(customPlayers);

  state.selectedPlayers = getSelectedPlayers().filter((id) => id !== playerId);
  normalizeActivePlayerTurnIndex(false);
  saveGameState();
  refreshPlayers();
}

function resetCustomPlayers() {
  saveCustomPlayers([]);

  const defaultIds = new Set(DEFAULT_PLAYERS.map((player) => player.id));
  state.selectedPlayers = getSelectedPlayers().filter((id) => defaultIds.has(id));
  normalizeActivePlayerTurnIndex(false);
  saveGameState();
  refreshPlayers();
}

function pickWeightedCardType() {
  return selectCardTypeForMode();
}

function getAvailableCardsForMode() {
  const mode = getActiveGameMode();
  const availableCardsByType = {};

  mode.cardTypes.forEach((type) => {
    availableCardsByType[type] = getAvailableCards(type);
  });

  return availableCardsByType;
}

function selectCardTypeForMode() {
  const mode = getActiveGameMode();
  const availableCardsByType = getAvailableCardsForMode();
  const availableTypes = mode.cardTypes.filter((type) => (
    availableCardsByType[type] && availableCardsByType[type].length > 0
  ));

  if (!availableTypes.length) {
    return null;
  }

  const totalWeight = availableTypes.reduce((sum, type) => sum + (mode.weights[type] || 1), 0);
  let roll = Math.random() * totalWeight;

  for (const type of availableTypes) {
    roll -= mode.weights[type] || 1;
    if (roll <= 0) {
      return type;
    }
  }

  return availableTypes[availableTypes.length - 1];
}

function getAvailableCards(type) {
  const used = getUsedCards();
  const cards = GAME_CARDS[type] || [];

  if (type === "hard_mode" && getActiveGameMode().id === "hard_mode") {
    return cards.filter((card) => card.stage === getHardStage() && !used.includes(card.id));
  }
  return cards.filter((card) => !used.includes(card.id));
}

function pickNextCard() {
  const weightedType = pickWeightedCardType();

  if (!weightedType) {
    return null;
  }

  const available = getAvailableCards(weightedType);
  return pickRandom(available) || null;
}

function markCardAsUsed(card) {
  if (!state.usedCards.includes(card.id)) {
    state.usedCards.push(card.id);
  }

  incrementStats(card.type);
  saveGameState();
}

function getUsedCards() {
  return Array.isArray(state.usedCards) ? state.usedCards : [];
}

function resetUsedCards() {
  state.usedCards = [];
  saveGameState();
}

function resetUsedCardsForCurrentMode() {
  const activeCardIds = getCurrentModeCardIds();
  state.usedCards = getUsedCards().filter((cardId) => !activeCardIds.has(cardId));
  saveGameState();
}

function getCurrentModeCardIds() {
  const mode = getActiveGameMode();
  const activeCardIds = new Set();

  if (mode.id === "truth_or_action") {
    (GAME_CARDS.truth || []).forEach((card) => activeCardIds.add(card.id));
    (GAME_CARDS.hard_mode || [])
      .filter((card) => card.kind === "action")
      .forEach((card) => activeCardIds.add(card.id));
    return activeCardIds;
  }

  if (mode.id === "hard_mode") {
    (GAME_CARDS.hard_mode || [])
      .filter((card) => card.stage === getHardStage())
      .forEach((card) => activeCardIds.add(card.id));
    return activeCardIds;
  }

  mode.cardTypes.forEach((type) => {
    const cards = GAME_CARDS[type] || [];
    cards.forEach((card) => activeCardIds.add(card.id));
  });

  return activeCardIds;
}

function showNextCard() {
  closeMenu();
  pauseTimer();

  if (getSelectedPlayers().length < 2) {
    renderPlayersScreen();
    return;
  }

  const activeMode = getActiveGameMode();
  if (activeMode.cardTypes.length === 0) {
    renderPlayersScreen();
    return;
  }

  if (activeMode.id === "truth_or_action") {
    const activePlayer = getNextActivePlayer();
    if (!activePlayer) {
      renderPlayersScreen();
      return;
    }
    renderTruthOrActionChoiceScreen(activePlayer);
    return;
  }

  const rawCard = pickNextCard();
  if (!rawCard) {
    if (activeMode.id === "hard_mode" && getHardStage() < 5) {
      renderHardStageCompleteScreen();
    } else {
      renderFinishedScreen();
    }
    return;
  }

  const activePlayer = getNextActivePlayer();
  if (!activePlayer) {
    renderPlayersScreen();
    return;
  }

  const card = prepareCardForDisplay(rawCard, activePlayer);
  markCardAsUsed(card);
  renderGameScreen(card);
}

function completeCard() {
  showNextCard();
}

function showPenalty() {
  const activeCard = document.getElementById("activeCard");

  if (activeCard) {
    activeCard.classList.add("shake");
  }

  window.setTimeout(() => {
    const rawCard = pickPenaltyCard();

    if (!rawCard) {
      const fallbackPenalty = {
        id: "chaos_empty",
        type: "chaos",
        title: CARD_TYPE_LABELS.chaos,
        timer: null,
        text: "Штрафные карточки пока не добавлены. Продолжайте игру обычной следующей карточкой."
      };
      const emptyPenaltyCard = prepareCardForDisplay(
        fallbackPenalty,
        currentCard ? currentCard.activePlayerId || currentCard.activePlayer : null
      );
      renderPenaltyScreen(emptyPenaltyCard);
      return;
    }

    const penaltyCard = prepareCardForDisplay(rawCard, currentCard ? currentCard.activePlayerId || currentCard.activePlayer : null);
    markPenaltyAsUsed(penaltyCard);
    renderPenaltyScreen(penaltyCard);
  }, activeCard ? 220 : 0);
}

function completePenalty() {
  showNextCard();
}

function startTimer(seconds) {
  if (!seconds) {
    return;
  }

  unlockAudioContext();

  if (timerRemaining <= 0) {
    timerInitial = seconds;
    timerRemaining = seconds;
    timerDone = false;
  }

  if (timerInterval) {
    return;
  }

  timerInterval = window.setInterval(() => {
    timerRemaining = Math.max(0, timerRemaining - 1);
    updateTimerView();

    if (timerRemaining <= 0) {
      finishTimer();
    }
  }, 1000);

  updateTimerView();
}

function pauseTimer() {
  if (timerInterval) {
    window.clearInterval(timerInterval);
    timerInterval = null;
  }

  updateTimerView();
}

function resetTimer() {
  pauseTimer();
  timerRemaining = timerInitial;
  timerDone = false;
  updateTimerView();
}

function finishTimer() {
  pauseTimer();
  timerRemaining = 0;
  timerDone = true;
  updateTimerView();
  playTimerSound();
  vibrateOnTimerEnd();

  const activeCard = document.getElementById("activeCard");
  if (activeCard) {
    activeCard.classList.remove("timer-flash");
    void activeCard.offsetWidth;
    activeCard.classList.add("timer-flash");
  }
}

function playTimerSound() {
  if (timerEndAudio && timerEndAudioReady && !timerEndAudioFailed) {
    timerEndAudio.currentTime = 0;
    const playPromise = timerEndAudio.play();

    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(() => playTimerFallbackSound());
    }
    return;
  }

  playTimerFallbackSound();
}

function playTimerFallbackSound() {
  try {
    const context = getAudioContext();

    TIMER_FALLBACK_TONES.forEach((tone, index) => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const startsAt = context.currentTime + tone.start;
      const endsAt = startsAt + tone.duration;

      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(tone.frequency, startsAt);

      if (index === TIMER_FALLBACK_TONES.length - 1) {
        oscillator.frequency.exponentialRampToValueAtTime(230, endsAt);
      }

      gain.gain.setValueAtTime(0.001, startsAt);
      gain.gain.exponentialRampToValueAtTime(0.24, startsAt + 0.04);
      gain.gain.setValueAtTime(0.24, Math.max(startsAt + 0.05, endsAt - 0.08));
      gain.gain.exponentialRampToValueAtTime(0.001, endsAt);

      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(startsAt);
      oscillator.stop(endsAt);
    });
  } catch (error) {
    console.warn("Timer fallback sound failed", error);
  }
}

function vibrateOnTimerEnd() {
  if ("vibrate" in navigator) {
    navigator.vibrate(TIMER_END_VIBRATION);
  }
}

function saveGameState() {
  writeStorage(STORAGE_KEYS.usedCards, state.usedCards);
  writeStorage(STORAGE_KEYS.usedChaosCards, state.usedChaosCards);
  writeStorage(STORAGE_KEYS.hardStage, getHardStage());
  writeStorage(STORAGE_KEYS.selectedPlayers, state.selectedPlayers);
  writeStorage(STORAGE_KEYS.playerPairs, normalizePlayerPairs(state.playerPairs));
  writeStorage(STORAGE_KEYS.activePlayerTurnIndex, getActivePlayerTurnIndex());
  try {
    localStorage.setItem(STORAGE_KEYS.selectedGameMode, getSelectedGameMode());
    localStorage.setItem(STORAGE_KEYS.customGameModeTypes, JSON.stringify(getCustomGameModeTypes()));
  } catch (error) {
    console.warn("Failed to save game mode:", error);
  }
  writeStorage(STORAGE_KEYS.gameStats, state.gameStats);
  writeStorage(STORAGE_KEYS.storageVersion, STORAGE_VERSION);
}

function normalizeHardStage(value) {
  const stage = Number(value);
  return Number.isInteger(stage) && stage >= 1 && stage <= 5 ? stage : 1;
}

function getHardStage() {
  return normalizeHardStage(state.hardStage);
}

function getHardStageName(stage = getHardStage()) {
  const names = window.HARD_MODE_STAGE_NAMES || {
    1: "Искра", 2: "Раздевание", 3: "Сближение", 4: "Интим", 5: "Разврат"
  };
  return names[stage] || `Ступень ${stage}`;
}

function loadGameState() {
  const selectedPlayers = normalizeSelectedPlayers(readStorage(STORAGE_KEYS.selectedPlayers, []));
  const playerPairs = normalizePlayerPairs(readStorage(STORAGE_KEYS.playerPairs, []));
  const selectedGameMode = getSavedSelectedGameMode();
  const customGameModeTypes = getSavedCustomGameModeTypes();
  const activePlayerTurnIndex = loadActivePlayerTurnIndex();
  const hardStage = normalizeHardStage(readStorage(STORAGE_KEYS.hardStage, 1));
  const storedVersion = readStorage(STORAGE_KEYS.storageVersion, null);

  if (storedVersion !== STORAGE_VERSION) {
    state = {
      usedCards: [],
      usedChaosCards: [],
      selectedPlayers,
      playerPairs,
      selectedGameMode,
      customGameModeTypes,
      activePlayerTurnIndex,
      hardStage,
      gameStats: { ...DEFAULT_STATS }
    };
    normalizeActivePlayerTurnIndex(false);
    saveGameState();
    return;
  }

  state = {
    usedCards: readStorage(STORAGE_KEYS.usedCards, []),
    usedChaosCards: readStorage(STORAGE_KEYS.usedChaosCards, []),
    selectedPlayers,
    playerPairs,
    selectedGameMode,
    customGameModeTypes,
    activePlayerTurnIndex,
    hardStage,
    gameStats: {
      ...DEFAULT_STATS,
      ...readStorage(STORAGE_KEYS.gameStats, {})
    }
  };
  normalizeActivePlayerTurnIndex(false);
}

function resetGameState() {
  state.usedCards = [];
  state.usedChaosCards = [];
  state.selectedPlayers = [];
  state.selectedGameMode = "all";
  state.customGameModeTypes = [...DEFAULT_CUSTOM_GAME_MODE_TYPES];
  state.activePlayerTurnIndex = 0;
  state.gameStats = { ...DEFAULT_STATS };
  saveGameState();
}

function validateCards() {
  const ids = new Set();
  const textOwners = new Map();
  const warnings = [];
  const allowedTypes = Object.keys(EXPECTED_CARD_COUNTS);
  const totalCount = Object.values(GAME_CARDS).reduce((sum, cards) => (
    sum + (Array.isArray(cards) ? cards.length : 0)
  ), 0);
  const expectedTotal = Object.values(EXPECTED_CARD_COUNTS).reduce((sum, count) => sum + count, 0);

  if (totalCount !== expectedTotal) {
    warnings.push(`Total cards: expected ${expectedTotal}, got ${totalCount}`);
  }

  Object.entries(EXPECTED_CARD_COUNTS).forEach(([type, expectedCount]) => {
    const cards = GAME_CARDS[type];
    const actualCount = Array.isArray(cards) ? cards.length : 0;

    if (actualCount !== expectedCount) {
      warnings.push(`${type}: expected ${expectedCount}, got ${actualCount}`);
    }
  });

  Object.entries(GAME_CARDS).forEach(([type, cards]) => {
    if (!Array.isArray(cards)) {
      warnings.push(`Тип ${type} должен быть массивом`);
      return;
    }

    cards.forEach((card, index) => {
      const label = `${type}[${index}]`;
      const requiredFields = ["id", "type", "title", "timer", "text"];

      if (!card || typeof card !== "object") {
        warnings.push(`${label}: card must be an object`);
        return;
      }

      requiredFields.forEach((field) => {
        if (!Object.prototype.hasOwnProperty.call(card, field)) {
          warnings.push(`${label}: missing ${field}`);
        }
      });

      if (!card.id) {
        warnings.push(`${label}: нет id`);
      } else if (typeof card.id !== "string") {
        warnings.push(`${label}: id must be a string`);
      } else if (ids.has(card.id)) {
        warnings.push(`${label}: id ${card.id} повторяется`);
      } else {
        ids.add(card.id);
      }

      if (!card.type) {
        warnings.push(`${label}: нет type`);
      }

      if (card.type && (typeof card.type !== "string" || !allowedTypes.includes(card.type))) {
        warnings.push(`${label}: invalid type ${card.type}`);
      }

      if (card.type !== type) {
        warnings.push(`${label}: type не совпадает с массивом`);
      }

      if (!card.title) {
        warnings.push(`${label}: нет title`);
      }

      if (card.title && typeof card.title !== "string") {
        warnings.push(`${label}: title must be a string`);
      }

      if (!card.text) {
        warnings.push(`${label}: нет text`);
      }

      if (card.text && typeof card.text !== "string") {
        warnings.push(`${label}: text must be a string`);
      } else if (typeof card.text === "string") {
        const normalizedText = card.text.trim();

        if (!normalizedText) {
          warnings.push(`${label}: text is empty`);
        } else if (textOwners.has(normalizedText)) {
          warnings.push(`${label}: duplicate text with ${textOwners.get(normalizedText)}`);
        } else {
          textOwners.set(normalizedText, card.id || label);
        }
      }

      if (card.timer !== null && (typeof card.timer !== "number" || !Number.isFinite(card.timer))) {
        warnings.push(`${label}: timer должен быть null или числом`);
      }
    });
  });

  if (warnings.length) {
    console.warn("Проблемы в базе карточек:", warnings);
  }
}

function registerServiceWorker() {
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker
        .register("./service-worker.js")
        .catch((error) => {
          console.warn("Service worker registration failed:", error);
        });
    });
  } else {
    console.warn("Service worker is not supported in this browser.");
  }
}

function prepareCardForDisplay(card, preferredPlayer) {
  const availablePlayers = getSelectedPlayerObjects();
  const isHardModeCard = card && (card.type === "hard_mode" || card.sourceMode === "hard_mode");
  const displayText = isHardModeCard
    ? String(card.text || "")
      .replace(/Выбери игрока/gi, "Выбери {randomPlayer.acc}")
      .replace(/Компания выбирает пару\./gi, "Участники задания: {player.nom} и {randomPlayer.nom}.")
      .replace(/Выберите пару\./gi, "Участники задания: {player.nom} и {randomPlayer.nom}.")
      .replace(/Компания выбирает двух девушек\./gi, "Участники задания: {player.nom} и {randomPlayer.nom}.")
    : String(card && card.text || "");
  const templateCard = { ...card, text: displayText };
  const isPairTask = cardNeedsPair(templateCard);
  const selectedPair = isPairTask
    ? selectPairForCard(availablePlayers, { femaleOnly: cardRequiresFemalePair(card) })
    : null;
  const activePlayer = (selectedPair && selectedPair.player) ||
    getPlayerByReference(preferredPlayer) ||
    getRandomPlayer(availablePlayers);
  const randomPlayer = (selectedPair && selectedPair.randomPlayer) ||
    getRandomOtherPlayer(activePlayer, availablePlayers);

  const randomPlayer2 = getRandomThirdPlayer(activePlayer, randomPlayer, availablePlayers);
  currentPlayer = activePlayer;
  currentRandomPlayer = randomPlayer;
  currentRandomPlayer2 = randomPlayer2;
  const resolvedText = resolveCardTemplate(displayText, {
    player: getPlayerForms(activePlayer),
    randomPlayer: getPlayerForms(randomPlayer),
    randomPlayer2: getPlayerForms(randomPlayer2)
  });

  return {
    ...card,
    activePlayer: activePlayer.nom,
    activePlayerId: activePlayer.id,
    isPairTask,
    activeParticipants: isPairTask
      ? [activePlayer.nom, randomPlayer.nom]
      : [activePlayer.nom],
    resolvedText
  };
}

function pickPenaltyCard() {
  const chaosCards = GAME_CARDS.chaos || [];

  if (!chaosCards.length) {
    return null;
  }

  let available = chaosCards.filter((card) => !state.usedChaosCards.includes(card.id));

  if (!available.length) {
    state.usedChaosCards = [];
    available = [...chaosCards];
  }

  return pickRandom(available);
}

function resolveCardTemplate(text, players) {
  let resolved = String(text || "");

  Object.entries(players).forEach(([token, forms]) => {
    PLAYER_CASES.forEach((caseName) => {
      resolved = resolved.replaceAll(`{${token}.${caseName}}`, forms[caseName]);
    });
    resolved = resolved.replaceAll(`{${token}}`, forms.nom);
  });

  return resolved.replaceAll(
    "{allPlayers}",
    getSelectedPlayerObjects().map((player) => player.nom).join(", ")
  );
}

function getPlayerForms(playerReference) {
  const player = getPlayerByReference(playerReference);
  const name = player ? player.nom : String(playerReference || "");
  const fallback = {
    nom: name,
    gen: name,
    dat: name,
    acc: name,
    inst: name,
    prep: name
  };

  if (player) {
    return {
      ...fallback,
      ...Object.fromEntries(PLAYER_CASES.map((caseName) => [caseName, player[caseName] || name]))
    };
  }

  const formsMap = typeof PLAYER_FORMS === "object" ? PLAYER_FORMS : {};

  return {
    ...fallback,
    ...(formsMap[name] || {})
  };
}

function markPenaltyAsUsed(card) {
  if (!state.usedChaosCards.includes(card.id)) {
    state.usedChaosCards.push(card.id);
  }

  incrementStats(card.type);
  saveGameState();
}

function incrementStats(type) {
  state.gameStats = {
    ...DEFAULT_STATS,
    ...state.gameStats
  };
  state.gameStats.totalShown += 1;

  if (Object.prototype.hasOwnProperty.call(state.gameStats, type)) {
    state.gameStats[type] += 1;
  }
}

function resetHistoryOnly() {
  state.usedCards = [];
  state.usedChaosCards = [];
  state.hardStage = 1;
  state.gameStats = { ...DEFAULT_STATS };
  saveGameState();
}

function getTotalMainCardsCount() {
  return getCurrentModeTotalCards();
}

function getRemainingMainCardsCount() {
  return Math.max(0, getCurrentModeTotalCards() - getCurrentModeUsedCardsCount());
}

function getCurrentModeTotalCards() {
  const mode = getActiveGameMode();

  if (mode.id === "truth_or_action") {
    const truthCount = (GAME_CARDS.truth || []).length;
    const actionCount = (GAME_CARDS.hard_mode || []).filter((card) => card.kind === "action").length;
    return truthCount + actionCount;
  }

  if (mode.id === "hard_mode") {
    return (GAME_CARDS.hard_mode || []).filter(card => card.stage === getHardStage()).length;
  }
  return mode.cardTypes.reduce((sum, type) => {
    const cards = GAME_CARDS[type] || [];
    return sum + cards.length;
  }, 0);
}

function getCurrentModeUsedCardsCount() {
  const activeCardIds = getCurrentModeCardIds();
  return getUsedCards().filter((cardId) => activeCardIds.has(cardId)).length;
}

function setupTimerForCard(card) {
  pauseTimer();
  timerInitial = card.timer || 0;
  timerRemaining = timerInitial;
  timerDone = false;
}

function renderDrinkNotice(card) {
  const playerName = card && card.activePlayer ? card.activePlayer : "";
  return `<div class="drink-notice">Перед выполнением: ${escapeHtml(playerName)} делает глоток.</div>`;
}

function renderTimerMarkup(seconds) {
  return `
    <section class="timer-panel" aria-label="Таймер">
      <div class="timer-display">
        <span class="meta">Таймер</span>
        <strong id="timerValue">${seconds}</strong>
      </div>
      <div class="timer-message" id="timerMessage">Готов к старту</div>
      <div class="timer-actions">
        <button class="primary" id="timerStartButton" type="button">Старт</button>
        <button class="secondary" id="timerPauseButton" type="button">Пауза</button>
        <button class="ghost" id="timerResetButton" type="button">Сброс</button>
      </div>
    </section>
  `;
}

function wireTimerControls(card) {
  if (!card.timer) {
    return;
  }

  document.getElementById("timerStartButton").addEventListener("click", () => startTimer(card.timer));
  document.getElementById("timerPauseButton").addEventListener("click", pauseTimer);
  document.getElementById("timerResetButton").addEventListener("click", resetTimer);
  updateTimerView();
}

function updateTimerView() {
  const timerValue = document.getElementById("timerValue");
  const timerMessage = document.getElementById("timerMessage");

  if (!timerValue || !timerMessage) {
    return;
  }

  timerValue.textContent = String(timerRemaining);

  if (timerDone) {
    timerMessage.textContent = "Время вышло";
  } else if (timerInterval) {
    timerMessage.textContent = "Идёт отсчёт";
  } else if (timerRemaining !== timerInitial) {
    timerMessage.textContent = "Пауза";
  } else {
    timerMessage.textContent = "Готов к старту";
  }
}

function renderStatsList() {
  const stats = {
    ...DEFAULT_STATS,
    ...state.gameStats
  };

  return `
    <ul class="stats-list">
      <li><span>Показано всего</span><strong>${stats.totalShown}</strong></li>
      <li><span>Действие</span><strong>${stats.action}</strong></li>
      <li><span>Правда</span><strong>${stats.truth}</strong></li>
      <li><span>Я никогда не</span><strong>${stats.never}</strong></li>
      <li><span>Мини-игры</span><strong>${stats.mini_game}</strong></li>
      <li><span>Штрафы</span><strong>${stats.chaos}</strong></li>
      <li><span>Жёсткий режим</span><strong>${stats.hard_mode}</strong></li>
    </ul>
  `;
}

function readStorage(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch (error) {
    console.warn(`Не удалось прочитать ${key} из localStorage`, error);
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.warn(`Не удалось сохранить ${key} в localStorage`, error);
  }
}

function pickRandom(items) {
  return getRandomArrayItem(items);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function setupTimerAudioFile() {
  if (typeof Audio !== "function") {
    return;
  }

  timerEndAudio = new Audio(TIMER_SOUND_FILE);
  timerEndAudio.preload = "auto";
  timerEndAudio.addEventListener("canplaythrough", () => {
    timerEndAudioReady = true;
    timerEndAudioFailed = false;
  }, { once: true });
  timerEndAudio.addEventListener("error", () => {
    timerEndAudioReady = false;
    timerEndAudioFailed = true;
  }, { once: true });
  timerEndAudio.load();
}

function setupAudioUnlock() {
  if (typeof window.addEventListener !== "function") {
    return;
  }

  const unlock = () => unlockAudioContext();
  window.addEventListener("pointerdown", unlock, { once: true, passive: true });
  window.addEventListener("keydown", unlock, { once: true });
}

function getAudioContext() {
  if (!audioContext) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      throw new Error("Web Audio API is not supported");
    }
    audioContext = new AudioContextClass();
  }

  return audioContext;
}

function unlockAudioContext() {
  try {
    const context = getAudioContext();

    if (context.state === "suspended") {
      context.resume();
    }
  } catch (error) {
    console.warn("Не удалось подготовить звук таймера", error);
  }
}

function closeMenu() {
  removeMenuOverlay();

  if (currentScreen === SCREENS.MENU) {
    currentScreen = previousScreen;
  }
}

function removeMenuOverlay() {
  const overlay = document.getElementById("menuOverlay");

  if (overlay) {
    overlay.remove();
  }
}

document.addEventListener("DOMContentLoaded", initApp);
