const app = document.getElementById("app");

const templates = {
  landing: document.getElementById("landing-template"),
  choice: document.getElementById("choice-template"),
  brain: document.getElementById("brain-template"),
  bubbles: document.getElementById("bubbles-template"),
  history: document.getElementById("history-template"),
  decision: document.getElementById("decision-template"),
};

const actions = {
  "go-choice": "choice",
  "go-brain": "brain",
  "go-bubbles": "bubbles",
  "go-history": "history",
  "go-decision": "decision",
};

const STORAGE_KEY = "spill-it.history.v2";
const DAY_MS = 7 * 24 * 60 * 60 * 1000;

const brainPlaceholders = [
  "okay… just spill it",
  "go ahead, I’m listening",
  "no need to filter anything",
  "just let it all out",
  "messy thoughts are welcome here",
];

const supportiveMessages = [
  "that’s a lot… no wonder you feel this way",
  "okay, I see what’s going on",
  "you’ve been carrying quite a bit",
  "we’ll sort this out slowly",
  "this is a good start",
];

const moodRules = [
  {
    emoji: "😕",
    label: "conflicted",
    keywords: ["confused", "don't know", "dont know", "unsure"],
  },
  {
    emoji: "😔",
    label: "drained",
    keywords: ["tired of", "sad", "down"],
  },
  {
    emoji: "😣",
    label: "overwhelmed",
    keywords: ["overwhelmed", "too much", "tired"],
  },
  {
    emoji: "😤",
    label: "frustrated",
    keywords: ["angry", "annoyed"],
  },
];

const bubbleTones = [
  { bg: "rgba(255, 228, 230, 0.95)", border: "rgba(244, 63, 94, 0.15)" },
  { bg: "rgba(250, 232, 255, 0.94)", border: "rgba(168, 85, 247, 0.14)" },
  { bg: "rgba(224, 242, 254, 0.94)", border: "rgba(59, 130, 246, 0.14)" },
  { bg: "rgba(237, 233, 254, 0.96)", border: "rgba(139, 92, 246, 0.14)" },
  { bg: "rgba(240, 253, 250, 0.95)", border: "rgba(20, 184, 166, 0.14)" },
];

const bubbleSlots = [
  { left: [6, 18], top: [10, 18] },
  { left: [28, 42], top: [18, 28] },
  { left: [54, 70], top: [8, 18] },
  { left: [66, 84], top: [28, 40] },
  { left: [10, 24], top: [42, 54] },
  { left: [34, 50], top: [48, 60] },
  { left: [58, 78], top: [50, 62] },
  { left: [14, 30], top: [66, 78] },
  { left: [40, 58], top: [70, 82] },
  { left: [62, 84], top: [74, 86] },
];

const letGoMessages = [
  "not everything deserves your energy",
  "you can let this go",
  "this can rest for now",
  "you don’t have to carry this",
  "it’s okay to release this",
];

const focusMessages = [
  "start here, nothing else matters yet",
  "just this one for now",
  "one step is enough",
];

const quickWinMessages = [
  "How about starting here?",
  "This could be fun!",
  "Pick me!",
  "I’m ready!",
  "Start here and feel good!",
  "Little wins start big things!",
  "This one looks ready for you!",
  "Give me a try!",
  "A small step, a happy feeling!",
  "Let’s tackle this one!",
  "Here’s a bubble waiting for you!",
  "Why not start with this?",
  "A fun one to begin with!",
  "This bubble is cheering for you!",
  "Handle me first and keep rolling!",
];

const decisionQuestionPools = {
  peace: [
    "does this option bring you calm?",
    "will this feel peaceful tomorrow?",
    "does this help your mind soften?",
    "does this lower the noise a little?",
    "would this let you breathe easier?",
    "does this make your body feel safer?",
    "would choosing this feel steady?",
    "does this give you any quiet?",
    "would this bring a little more ease?",
    "does this feel like relief?",
  ],
  growth: [
    "does this challenge you in a positive way?",
    "will this help you learn?",
    "does this move you forward gently?",
    "would this help you become more of yourself?",
    "does this stretch you in a good way?",
    "will this help you grow through it?",
    "does this support your next chapter?",
    "does this ask for courage that matters?",
    "would this help future-you?",
    "does this expand you without breaking you?",
  ],
  overthinking: [
    "will this make you worry unnecessarily?",
    "is this decision based on facts or fear?",
    "are you making this heavier than it needs to be?",
    "does this loop in your mind too much?",
    "are you overexplaining this to yourself?",
    "is the fear louder than the truth here?",
    "would this still matter in a week?",
    "are you spiraling around this choice?",
    "is there evidence, or just worry?",
    "is your mind working overtime on this?",
  ],
};

const decisionLines = [
  "you already knew, didn’t you?",
  "this one feels lighter",
  "be honest… this feels right",
  "this takes a bit more courage",
  "this is the direction you lean toward",
];

const stickerEmojis = ["🧠", "💭", "🌫️", "💗", "✨", "🎈", "🌸", "🌟", "🥰", "💌"];
const dragScale = 1.05;

const state = {
  screen: "landing",
  transitioning: false,
  bubbles: [],
  mood: { emoji: "😐", label: "neutral" },
  historyEntries: [],
  currentSessionId: null,
  supportCopy: "",
  focusCopy: "",
  focusBubbleId: null,
  floatNote: "",
  noteTimer: null,
  drag: null,
  activeDropZone: null,
  pendingTimers: new Set(),
  suppressBubbleClickUntil: 0,
  quickWin: {
    open: false,
    closing: false,
    bubbleId: null,
    encouragement: "",
    timer: null,
    seenIds: [],
  },
  decision: {
    topic: "",
    stage: "input",
    options: [],
    draft: "",
    questionIndex: 0,
    answeredCount: 0,
    questions: {
      peace: "",
      growth: "",
      overthinking: "",
    },
    answers: {
      peace: null,
      growth: null,
      overthinking: null,
    },
    scores: {},
    result: "",
    personalityLine: "",
    reaction: "",
  },
};

let bubbleIdCounter = 0;

function randomItem(items) {
  return items[Math.floor(Math.random() * items.length)];
}

function randomInRange(min, max) {
  return min + Math.random() * (max - min);
}

function toDayKey(timestamp) {
  const date = new Date(timestamp);
  return date.toISOString().slice(0, 10);
}

function formatDayLabel(timestamp) {
  return new Date(timestamp).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

function loadHistoryEntries() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((entry) => entry && typeof entry.date === "number");
  } catch (_) {
    return [];
  }
}

function pruneHistoryEntries(entries) {
  const cutoff = Date.now() - DAY_MS;
  return entries.filter((entry) => entry.date >= cutoff);
}

function persistHistoryEntries() {
  const cleaned = pruneHistoryEntries(state.historyEntries);
  state.historyEntries = cleaned;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cleaned));
  } catch (_) {
    // Ignore storage failures.
  }
}

function refreshHistoryFromStorage() {
  state.historyEntries = pruneHistoryEntries(loadHistoryEntries());
  persistHistoryEntries();
}

function createHistorySession({ thoughts, mood }) {
  const session = {
    id: `session-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    date: Date.now(),
    updatedAt: Date.now(),
    thoughts: [...thoughts],
    mood: mood.label,
    moodEmoji: mood.emoji,
    actCount: 0,
    decideCount: 0,
    letGoCount: 0,
  };

  state.currentSessionId = session.id;
  state.historyEntries.push(session);
  persistHistoryEntries();
  return session;
}

function updateCurrentHistorySession(patch) {
  if (!state.currentSessionId) return null;
  const session = state.historyEntries.find((entry) => entry.id === state.currentSessionId);
  if (!session) return null;

  Object.assign(session, patch, { updatedAt: Date.now() });
  persistHistoryEntries();
  return session;
}

function getHistorySession() {
  return state.historyEntries.find((entry) => entry.id === state.currentSessionId) ?? null;
}

function incrementCurrentHistoryCount(field) {
  const session = getHistorySession();
  if (!session || typeof session[field] !== "number") return;

  session[field] += 1;
  session.updatedAt = Date.now();
  persistHistoryEntries();
}

function initFloatingStickers() {
  const layer = document.querySelector(".sticker-layer");
  if (!layer || layer.childElementCount) return;

  const count = 10;
  const stickers = Array.from({ length: count }, (_, index) => {
    const sticker = document.createElement("span");
    sticker.className = "floating-sticker";
    sticker.textContent = stickerEmojis[index % stickerEmojis.length];
    sticker.style.left = `${Math.random() * 88 + 4}%`;
    sticker.style.top = `${Math.random() * 86 + 4}%`;
    sticker.style.setProperty("--sticker-size", `${18 + Math.random() * 14}px`);
    sticker.style.setProperty("--sticker-duration", `${18 + Math.random() * 10}s`);
    sticker.style.animationDelay = `${Math.random() * -16}s`;
    return sticker;
  });

  layer.replaceChildren(...stickers);
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function nextBubbleId() {
  bubbleIdCounter += 1;
  return `bubble-${bubbleIdCounter}`;
}

function splitThoughts(text) {
  return text
    .split(/[.,\n]+/)
    .map((part) => part.trim())
    .filter(Boolean)
    .slice(0, 15);
}

function detectMood(text) {
  const normalized = text.toLowerCase();

  for (const rule of moodRules) {
    if (rule.keywords.some((keyword) => normalized.includes(keyword))) {
      return { emoji: rule.emoji, label: rule.label };
    }
  }

  return { emoji: "😐", label: "neutral" };
}

function shortenThought(text) {
  const limit = 58;
  if (text.length <= limit) return text;
  return `${text.slice(0, limit - 1).trimEnd()}…`;
}

function buildBubbles(text) {
  return splitThoughts(text).map((thought, index) => {
    const slot = bubbleSlots[index % bubbleSlots.length];
    const tone = randomItem(bubbleTones);

    return {
      id: nextBubbleId(),
      text: thought,
      zone: "free",
      x: randomInRange(slot.left[0], slot.left[1]),
      y: randomInRange(slot.top[0], slot.top[1]),
      bg: tone.bg,
      border: tone.border,
      floatDelay: `${Math.random() * 2.8}s`,
    };
  });
}

function getBubbleById(id) {
  return state.bubbles.find((bubble) => bubble.id === id);
}

function getFreeBubbleCount() {
  return state.bubbles.filter((bubble) => bubble.zone === "free").length;
}

function normalizeDecisionOption(option) {
  return option.trim().replace(/\s+/g, " ");
}

function normalizeDecisionKey(option) {
  return option.toLowerCase();
}

function resetDecisionState(topic = "") {
  state.decision = {
    topic,
    stage: "input",
    options: [],
    draft: "",
    questionIndex: 0,
    answeredCount: 0,
    questions: {
      peace: "",
      growth: "",
      overthinking: "",
    },
    answers: {
      peace: null,
      growth: null,
      overthinking: null,
    },
    scores: {},
    result: "",
    personalityLine: "",
    reaction: "",
  };
}

function setDecisionStage(stage) {
  state.decision.stage = stage;
  renderDecisionScreen();
}

function getDecisionQuestionKey(index) {
  return ["peace", "growth", "overthinking"][index] ?? null;
}

function getDecisionAnsweredCount() {
  return Object.values(state.decision.answers).filter(Boolean).length;
}

function pickDecisionQuestions() {
  return Object.fromEntries(
    Object.entries(decisionQuestionPools).map(([key, pool]) => [
      key,
      randomItem(pool),
    ]),
  );
}

function buildDecisionScores(options) {
  return Object.fromEntries(options.map((option) => [option, 0]));
}

function scoreDecisionAnswer(questionKey, chosenOption) {
  const score = state.decision.scores[chosenOption];
  if (typeof score !== "number") return;

  if (questionKey === "peace") {
    state.decision.scores[chosenOption] += 2;
  } else if (questionKey === "growth") {
    state.decision.scores[chosenOption] += 2;
  } else if (questionKey === "overthinking") {
    state.decision.scores[chosenOption] += 1;
  }

  state.decision.answers[questionKey] = chosenOption;
}

function finalizeDecisionResult() {
  const entries = Object.entries(state.decision.scores);
  if (!entries.length) {
    state.decision.result = "";
    state.decision.personalityLine = randomItem(decisionLines);
    return;
  }

  const winner = entries.reduce((best, current) => {
    if (!best) return current;
    if (current[1] > best[1]) return current;
    return best;
  }, null);

  state.decision.result = winner?.[0] ?? "";
  state.decision.personalityLine = randomItem(decisionLines);
}

function appendDecisionOptions(rawValue) {
  const nextOptions = rawValue
    .split(/[,\n]+/)
    .map(normalizeDecisionOption)
    .filter(Boolean);

  if (!nextOptions.length) return;

  const existingKeys = new Set(state.decision.options.map(normalizeDecisionKey));

  nextOptions.forEach((option) => {
    const key = normalizeDecisionKey(option);
    if (existingKeys.has(key)) return;
    existingKeys.add(key);
    state.decision.options.push(option);
  });

  state.decision.scores = buildDecisionScores(state.decision.options);
}

function openDecisionMode(topic = "") {
  resetDecisionState(topic);
  goTo("decision");
}

function scheduleBubbleTask(callback, delay) {
  const timerId = window.setTimeout(() => {
    state.pendingTimers.delete(timerId);
    callback();
  }, delay);

  state.pendingTimers.add(timerId);
  return timerId;
}

function clearPendingBubbleTasks() {
  state.pendingTimers.forEach((timerId) => window.clearTimeout(timerId));
  state.pendingTimers.clear();
}

function render(screenName) {
  const template = templates[screenName];
  if (!template) return;

  document.body.dataset.screen = screenName;
  app.replaceChildren(template.content.cloneNode(true));
  state.screen = screenName;

  if (screenName === "brain") {
    prepareBrainScreen();
  }

  if (screenName === "bubbles") {
    prepareBubbleScreen();
  }

  if (screenName === "decision") {
    prepareDecisionScreen();
  }

  if (screenName === "history") {
    renderHistoryScreen();
  }
}

function renderDecisionScreen() {
  if (state.screen !== "decision") return;
  prepareDecisionScreen();
}

function renderHistoryScreenIfVisible() {
  if (state.screen !== "history") return;
  renderHistoryScreen();
}

function prepareBrainScreen() {
  const textarea = app.querySelector("[data-role='brain-input']");
  if (!textarea) return;

  textarea.value = "";
  textarea.placeholder = randomItem(brainPlaceholders);

  window.requestAnimationFrame(() => {
    textarea.focus({ preventScroll: true });
  });
}

function createBubbleElement(bubble, options = {}) {
  const bubbleEl = document.createElement("div");
  const isModalBubble = Boolean(options.modal);
  const isFocused = !isModalBubble && state.focusBubbleId && state.focusBubbleId === bubble.id;
  const shouldDim = !isModalBubble && state.focusBubbleId && !isFocused;

  bubbleEl.className = "thought-bubble";
  bubbleEl.dataset.bubbleId = bubble.id;
  bubbleEl.dataset.zone = bubble.zone;
  bubbleEl.style.setProperty("--bubble-bg", bubble.bg);
  bubbleEl.style.setProperty("--bubble-border", bubble.border);
  bubbleEl.style.setProperty("--float-delay", bubble.floatDelay);
  bubbleEl.style.setProperty("--bubble-scale", bubble.zone === "free" ? "1" : "0.92");

  if (isModalBubble) {
    bubbleEl.classList.add("thought-bubble--modal");
    bubbleEl.style.left = "auto";
    bubbleEl.style.top = "auto";
  } else if (bubble.zone === "free") {
    bubbleEl.classList.add("thought-bubble--free");
    bubbleEl.style.left = `${bubble.x}%`;
    bubbleEl.style.top = `${bubble.y}%`;
  } else {
    bubbleEl.classList.add("thought-bubble--zone");
  }

  if (isFocused) {
    bubbleEl.classList.add("thought-bubble--focused");
  } else if (shouldDim) {
    bubbleEl.classList.add("thought-bubble--dimmed");
  }

  const text = document.createElement("span");
  text.className = "thought-bubble__float";
  text.textContent = shortenThought(bubble.text);

  bubbleEl.appendChild(text);
  return bubbleEl;
}

function prepareBubbleScreen() {
  const card = app.querySelector(".bubble-card");
  const badge = app.querySelector("[data-role='mood-badge']");
  const support = app.querySelector("[data-role='support-copy']");
  const counter = app.querySelector("[data-role='bubble-count']");
  const focusCopy = app.querySelector("[data-role='focus-copy']");
  const modal = app.querySelector("[data-role='quick-modal']");
  const modalCopy = app.querySelector("[data-role='quick-copy']");
  const modalStage = app.querySelector("[data-role='quick-stage']");
  const field = app.querySelector("[data-role='bubble-field']");
  const zoneAct = app.querySelector("[data-role='zone-act']");
  const zoneDecide = app.querySelector("[data-role='zone-decide']");
  const note = app.querySelector("[data-role='float-note']");
  const quickBubble = state.quickWin.bubbleId ? getBubbleById(state.quickWin.bubbleId) : null;

  if (state.quickWin.open && !quickBubble) {
    state.quickWin.open = false;
    state.quickWin.closing = false;
    state.quickWin.bubbleId = null;
    state.quickWin.encouragement = "";
  }

  if (badge) {
    badge.textContent = `${state.mood.emoji} ${state.mood.label}`;
  }

  if (support) {
    support.textContent = state.supportCopy;
  }

  if (focusCopy) {
    focusCopy.textContent = state.focusCopy;
    focusCopy.hidden = !state.focusCopy || state.quickWin.open;
  }

  if (counter) {
    const count = getFreeBubbleCount();
    counter.textContent = `${count} thoughts out of your head 🧠✨`;
  }

  if (card) {
    card.classList.toggle("bubble-card--quick-open", state.quickWin.open);
  }

  if (field) {
    const freeBubbles = state.bubbles.filter(
      (bubble) => bubble.zone === "free" && !(state.quickWin.open && bubble.id === state.quickWin.bubbleId),
    );
    field.replaceChildren(...freeBubbles.map(createBubbleElement));
  }

  if (zoneAct) {
    const actBubbles = state.bubbles.filter((bubble) => bubble.zone === "act");
    zoneAct.replaceChildren(...actBubbles.map(createBubbleElement));
  }

  if (zoneDecide) {
    const decideBubbles = state.bubbles.filter((bubble) => bubble.zone === "decide");
    zoneDecide.replaceChildren(...decideBubbles.map(createBubbleElement));
  }

  if (note) {
    note.textContent = state.floatNote;
    note.classList.toggle("is-visible", Boolean(state.floatNote));
  }

  if (modal) {
    modal.hidden = !state.quickWin.open;
    modal.classList.toggle("is-visible", state.quickWin.open);
    modal.classList.toggle("is-closing", state.quickWin.closing);
  }

  if (modalCopy) {
    modalCopy.textContent = state.quickWin.encouragement;
  }

  if (modalStage) {
    modalStage.replaceChildren();
    if (quickBubble && state.quickWin.open) {
      modalStage.appendChild(createBubbleElement(quickBubble, { modal: true }));
    }
  }
}

function renderDecisionOptionChips(container) {
  container.replaceChildren();

  state.decision.options.forEach((option) => {
    const chip = document.createElement("span");
    chip.className = "decision-chip";
    chip.textContent = option;
    container.appendChild(chip);
  });
}

function renderDecisionQuestionOptions(container) {
  container.replaceChildren();

  state.decision.options.forEach((option) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "decision-option-card";
    button.dataset.action = "decision-pick-option";
    button.dataset.option = option;

    const name = document.createElement("span");
    name.className = "decision-option-card__text";
    name.textContent = option;

    button.appendChild(name);
    container.appendChild(button);
  });
}

function renderDecisionResult() {
  const resultLine = app.querySelector("[data-role='decision-line']");
  const resultOption = app.querySelector("[data-role='decision-result-option']");
  const reactions = app.querySelectorAll("[data-action='decision-react']");
  if (resultLine) {
    resultLine.textContent = state.decision.personalityLine;
  }
  if (resultOption) {
    resultOption.textContent = state.decision.result ? `your strongest option: ${state.decision.result}` : "";
  }
  reactions.forEach((button) => {
    button.classList.toggle("is-selected", button.dataset.reaction === state.decision.reaction);
  });
}

function prepareDecisionScreen() {
  const badge = app.querySelector("[data-role='mood-badge']");
  const topic = app.querySelector("[data-role='decision-topic']");
  const inputPanel = app.querySelector("[data-step='input']");
  const questionsPanel = app.querySelector("[data-step='questions']");
  const resultPanel = app.querySelector("[data-step='result']");
  const input = app.querySelector("[data-role='decision-input']");
  const chips = app.querySelector("[data-role='decision-chips']");
  const progress = app.querySelector("[data-role='decision-progress']");
  const question = app.querySelector("[data-role='decision-question']");
  const options = app.querySelector("[data-role='decision-options']");
  const answeredCount = getDecisionAnsweredCount();
  const canShowResult = state.decision.stage === "result" && answeredCount >= 3;

  if (badge) {
    badge.textContent = `${state.mood.emoji} ${state.mood.label}`;
  }

  if (topic) {
    topic.textContent = state.decision.topic || "start with whatever feels closest right now";
  }

  if (inputPanel) {
    inputPanel.hidden = state.decision.stage !== "input";
  }

  if (questionsPanel) {
    questionsPanel.hidden = state.decision.stage !== "questions";
  }

  if (resultPanel) {
    resultPanel.hidden = !canShowResult;
    resultPanel.classList.toggle("is-visible", false);
    if (canShowResult) {
      window.requestAnimationFrame(() => {
        resultPanel.classList.add("is-visible");
      });
    }
  }

  if (input) {
    input.value = state.decision.draft;
    if (state.decision.stage === "input") {
      window.requestAnimationFrame(() => {
        input.focus({ preventScroll: true });
      });
    }
  }

  if (chips) {
    renderDecisionOptionChips(chips);
  }

  if (state.decision.stage === "questions") {
    const questionKey = getDecisionQuestionKey(state.decision.questionIndex);
    if (progress) {
      progress.textContent = `question ${state.decision.questionIndex + 1} of 3`;
    }
    if (question) {
      question.textContent = state.decision.questions[questionKey] || "";
    }
    if (options) {
      renderDecisionQuestionOptions(options);
    }
  }

  if (state.decision.stage === "result") {
    if (answeredCount < 3) return;
    renderDecisionResult();
  }
}

function groupHistoryEntries(entries) {
  const groups = new Map();

  entries
    .slice()
    .sort((a, b) => b.date - a.date)
    .forEach((entry) => {
      const key = toDayKey(entry.date);
      const existing = groups.get(key);

      if (!existing) {
        groups.set(key, {
          key,
          label: formatDayLabel(entry.date),
          date: entry.date,
          mood: entry.mood,
          moodEmoji: entry.moodEmoji,
          thoughts: [...entry.thoughts],
          actCount: entry.actCount,
          decideCount: entry.decideCount,
          letGoCount: entry.letGoCount,
          entries: [entry],
        });
        return;
      }

      existing.date = Math.max(existing.date, entry.date);
      existing.entries.push(entry);
      existing.thoughts.push(...entry.thoughts);
      existing.actCount += entry.actCount;
      existing.decideCount += entry.decideCount;
      existing.letGoCount += entry.letGoCount;
      if (entry.date >= existing.date) {
        existing.mood = entry.mood;
        existing.moodEmoji = entry.moodEmoji;
      }
    });

  return Array.from(groups.values()).sort((a, b) => b.date - a.date).slice(0, 7);
}

function buildHistoryInsight(entries) {
  if (!entries.length) {
    return "your patterns will start showing up here once you spill a little more.";
  }

  const moodCounts = entries.reduce((acc, entry) => {
    acc[entry.mood] = (acc[entry.mood] || 0) + 1;
    return acc;
  }, {});

  const mostFrequentMood = Object.entries(moodCounts).sort((a, b) => b[1] - a[1])[0]?.[0];
  const totals = entries.reduce(
    (acc, entry) => {
      acc.thoughts += entry.thoughts.length;
      acc.letGo += entry.letGoCount;
      acc.act += entry.actCount;
      acc.decide += entry.decideCount;
      return acc;
    },
    { thoughts: 0, letGo: 0, act: 0, decide: 0 },
  );

  const letGoRate = totals.thoughts ? totals.letGo / totals.thoughts : 0;

  if (mostFrequentMood === "overwhelmed") {
    return "you’ve been feeling overwhelmed a lot this week";
  }

  if (totals.decide > totals.act) {
    return "you tend to overthink decisions";
  }

  if (letGoRate < 0.2 && totals.thoughts >= 6) {
    return "you’re holding onto many things";
  }

  if (letGoRate >= 0.35) {
    return "you’re getting better at letting things go";
  }

  return "you’re noticing your patterns more clearly now";
}

function renderHistoryScreen() {
  const insight = app.querySelector("[data-role='history-insight']");
  const list = app.querySelector("[data-role='history-list']");
  const entries = groupHistoryEntries(state.historyEntries);

  if (insight) {
    insight.textContent = buildHistoryInsight(state.historyEntries);
  }

  if (!list) return;

  if (!entries.length) {
    list.innerHTML = `
      <div class="history-empty">
        nothing here yet. spill a little and your patterns will start to show.
      </div>
    `;
    return;
  }

  list.replaceChildren();

  entries.forEach((entry) => {
    const card = document.createElement("article");
    card.className = "history-item";

    const top = document.createElement("div");
    top.className = "history-item__top";

    const title = document.createElement("div");
    title.className = "history-item__title";
    title.textContent = entry.label;

    const mood = document.createElement("div");
    mood.className = "history-item__mood";
    mood.textContent = `${entry.moodEmoji} ${entry.mood}`;

    top.append(title, mood);

    const stats = document.createElement("div");
    stats.className = "history-item__stats";
    stats.innerHTML = `
      <span>${entry.thoughts.length} thoughts</span>
      <span>acted ${entry.actCount}</span>
      <span>decided ${entry.decideCount}</span>
      <span>let go ${entry.letGoCount}</span>
    `;

    const summary = document.createElement("p");
    summary.className = "history-item__summary";
    summary.textContent = `you let go of ${entry.letGoCount} things`;

    card.append(top, stats, summary);
    list.appendChild(card);
  });
}

function goTo(screenName) {
  if (state.transitioning || state.screen === screenName) return;

  const currentScreen = app.querySelector(".screen");
  if (!currentScreen) {
    render(screenName);
    requestAnimationFrame(() => {
      const nextScreen = app.querySelector(".screen");
      if (nextScreen) nextScreen.classList.add("active");
    });
    return;
  }

  state.transitioning = true;
  currentScreen.classList.remove("active");
  window.setTimeout(() => {
    render(screenName);
    requestAnimationFrame(() => {
      const nextScreen = app.querySelector(".screen");
      if (nextScreen) nextScreen.classList.add("active");
      state.transitioning = false;
    });
  }, 220);
}

function handleBrainSubmit() {
  const textarea = app.querySelector("[data-role='brain-input']");
  const rawText = textarea?.value ?? "";

  state.bubbles = buildBubbles(rawText);
  state.mood = detectMood(rawText);
  state.supportCopy = randomItem(supportiveMessages);
  state.focusCopy = "";
  state.focusBubbleId = null;
  state.floatNote = "";
  state.activeDropZone = null;
  createHistorySession({
    thoughts: splitThoughts(rawText),
    mood: state.mood,
  });

  goTo("bubbles");
}

function handleDecisionAddOption() {
  const input = app.querySelector("[data-role='decision-input']");
  if (!input) return;

  appendDecisionOptions(input.value);
  state.decision.draft = "";
  input.value = "";
  renderDecisionScreen();
}

function handleDecisionStartQuestions() {
  if (!state.decision.options.length) return;

  state.decision.questionIndex = 0;
  state.decision.answeredCount = 0;
  state.decision.questions = pickDecisionQuestions();
  state.decision.answers = {
    peace: null,
    growth: null,
    overthinking: null,
  };
  state.decision.scores = buildDecisionScores(state.decision.options);
  state.decision.reaction = "";
  state.decision.result = "";
  state.decision.personalityLine = "";
  state.decision.stage = "questions";
  renderDecisionScreen();
}

function handleDecisionPickOption(option) {
  const questionKey = getDecisionQuestionKey(state.decision.questionIndex);
  if (!questionKey || !option) return;

  scoreDecisionAnswer(questionKey, option);
  state.decision.answeredCount = getDecisionAnsweredCount();

  if (state.decision.answeredCount >= 3) {
    finalizeDecisionResult();
    state.decision.stage = "result";
  } else {
    state.decision.questionIndex += 1;
  }

  renderDecisionScreen();
}

function handleDecisionReaction(reaction) {
  state.decision.reaction = reaction;
  renderDecisionScreen();
}

function handleBackToThoughts() {
  if (state.screen === "decision") {
    goTo("bubbles");
  }
}

function openDecisionFromBubble(bubbleId) {
  const bubble = getBubbleById(bubbleId);
  if (!bubble || bubble.zone !== "decide") return;

  openDecisionMode(bubble.text);
}

function resetBubbleSession() {
  state.bubbles = [];
  state.focusCopy = "";
  state.focusBubbleId = null;
  state.floatNote = "";
  state.activeDropZone = null;
  state.drag = null;
  state.quickWin.open = false;
  state.quickWin.closing = false;
  state.quickWin.bubbleId = null;
  state.quickWin.encouragement = "";
  state.quickWin.seenIds = [];
  if (state.quickWin.timer) {
    window.clearTimeout(state.quickWin.timer);
    state.quickWin.timer = null;
  }
  clearPendingBubbleTasks();

  if (state.noteTimer) {
    window.clearTimeout(state.noteTimer);
    state.noteTimer = null;
  }
}

function showTransientNote(message) {
  state.floatNote = message;

  const note = app.querySelector("[data-role='float-note']");
  if (note) {
    note.textContent = message;
    note.classList.add("is-visible");
  }

  if (state.noteTimer) {
    window.clearTimeout(state.noteTimer);
  }

  state.noteTimer = window.setTimeout(() => {
    state.floatNote = "";
    const currentNote = app.querySelector("[data-role='float-note']");
    if (currentNote) {
      currentNote.classList.remove("is-visible");
      currentNote.textContent = "";
    }
    state.noteTimer = null;
  }, 2000);
}

function showFloatingToast(message, anchorRect) {
  const toast = document.createElement("div");
  toast.className = "floating-toast";
  toast.textContent = message;

  const left = anchorRect.left + anchorRect.width / 2;
  const top = anchorRect.top - 12;

  toast.style.left = `${left}px`;
  toast.style.top = `${top}px`;

  document.body.appendChild(toast);

  window.requestAnimationFrame(() => {
    toast.classList.add("is-visible");
  });

  window.setTimeout(() => {
    toast.classList.remove("is-visible");
    window.setTimeout(() => {
      toast.remove();
    }, 260);
  }, 2000);
}

function clearZoneHighlights() {
  state.activeDropZone = null;
  app.querySelectorAll("[data-drop-zone]").forEach((zoneEl) => {
    zoneEl.classList.remove("drop-zone--active");
  });
}

function setActiveDropZone(zoneName) {
  if (state.activeDropZone === zoneName) return;
  state.activeDropZone = zoneName;

  app.querySelectorAll("[data-drop-zone]").forEach((zoneEl) => {
    zoneEl.classList.toggle(
      "drop-zone--active",
      zoneEl.dataset.dropZone === zoneName,
    );
  });
}

function getDropZoneFromPoint(clientX, clientY) {
  const pointEl = document.elementFromPoint(clientX, clientY);
  const zoneEl = pointEl?.closest?.("[data-drop-zone]");
  return zoneEl?.dataset.dropZone ?? null;
}

function getDropZoneElement(zoneName) {
  return app.querySelector(`[data-drop-zone="${zoneName}"]`);
}

function getClientPoint(event) {
  if (event.touches && event.touches.length) {
    return event.touches[0];
  }

  if (event.changedTouches && event.changedTouches.length) {
    return event.changedTouches[0];
  }

  return event;
}

function getZoneStack(zoneName) {
  return app.querySelector(`[data-role='zone-${zoneName}']`);
}

function renderBubbleScreen() {
  if (state.screen === "bubbles") {
    prepareBubbleScreen();
  }
}

function getFocusCandidates() {
  return state.bubbles.filter((bubble) => bubble.zone === "act" || bubble.zone === "decide");
}

function pickFocusBubble() {
  const candidates = getFocusCandidates();
  if (!candidates.length) return null;

  const candidateIds = new Set(candidates.map((bubble) => bubble.id));
  state.quickWin.seenIds = state.quickWin.seenIds.filter((id) => candidateIds.has(id));

  let pool = candidates.filter((bubble) => !state.quickWin.seenIds.includes(bubble.id));
  if (!pool.length) {
    state.quickWin.seenIds = [];
    pool = candidates;
  }

  return randomItem(pool);
}

function closeQuickWinModal(callback) {
  if (!state.quickWin.open && !state.quickWin.closing) {
    if (callback) callback();
    return;
  }

  if (state.quickWin.timer) {
    window.clearTimeout(state.quickWin.timer);
    state.quickWin.timer = null;
  }

  state.quickWin.closing = true;
  renderBubbleScreen();

  state.quickWin.timer = window.setTimeout(() => {
    state.quickWin.open = false;
    state.quickWin.closing = false;
    state.quickWin.bubbleId = null;
    state.quickWin.encouragement = "";
    state.quickWin.timer = null;
    state.focusBubbleId = null;
    state.focusCopy = "";
    if (state.screen === "bubbles") {
      renderBubbleScreen();
    }
    if (callback) callback();
  }, 220);
}

function openQuickWinModal() {
  const bubble = pickFocusBubble();
  if (!bubble) return;

  if (state.quickWin.timer) {
    window.clearTimeout(state.quickWin.timer);
    state.quickWin.timer = null;
  }

  state.quickWin.open = true;
  state.quickWin.closing = false;
  state.quickWin.bubbleId = bubble.id;
  state.quickWin.encouragement = randomItem(quickWinMessages);
  state.quickWin.seenIds.push(bubble.id);
  state.focusBubbleId = bubble.id;
  state.focusCopy = state.quickWin.encouragement;

  renderBubbleScreen();
}

function focusOneBubble() {
  openQuickWinModal();
}

function animateBubbleDrop(bubbleEl, toLeft, toTop, options = {}) {
  const duration = options.duration ?? 260;
  bubbleEl.style.transition =
    `left ${duration}ms ease-out, top ${duration}ms ease-out, transform ${duration}ms ease-out, opacity ${duration}ms ease-out, filter ${duration}ms ease-out`;
  bubbleEl.style.left = `${toLeft}px`;
  bubbleEl.style.top = `${toTop}px`;
  bubbleEl.style.transform = options.transform ?? "scale(0.92)";
  bubbleEl.style.filter = options.filter ?? "";
  if (options.opacity !== undefined) {
    bubbleEl.style.opacity = `${options.opacity}`;
  }
}

function commitBubbleToZone(bubbleId, zoneName) {
  const bubble = getBubbleById(bubbleId);
  if (!bubble) return;

  if (state.quickWin.bubbleId === bubbleId) {
    state.quickWin.open = false;
    state.quickWin.closing = false;
    state.quickWin.bubbleId = null;
    state.quickWin.encouragement = "";
  }
  bubble.zone = zoneName;
  if (zoneName !== "free") {
    bubble.x = null;
    bubble.y = null;
  }
  state.focusBubbleId = null;
  state.focusCopy = "";
  clearZoneHighlights();
  if (zoneName === "act") {
    incrementCurrentHistoryCount("actCount");
  } else if (zoneName === "decide") {
    incrementCurrentHistoryCount("decideCount");
  }
  renderBubbleScreen();
}

function commitBubbleToFree(bubbleId, xPercent, yPercent) {
  const bubble = getBubbleById(bubbleId);
  if (!bubble) return;

  bubble.zone = "free";
  bubble.x = xPercent;
  bubble.y = yPercent;
  state.focusBubbleId = null;
  state.focusCopy = "";
  clearZoneHighlights();
  renderBubbleScreen();
}

function removeBubble(bubbleId) {
  if (state.quickWin.bubbleId === bubbleId) {
    state.quickWin.open = false;
    state.quickWin.closing = false;
    state.quickWin.bubbleId = null;
    state.quickWin.encouragement = "";
  }
  incrementCurrentHistoryCount("letGoCount");
  state.bubbles = state.bubbles.filter((bubble) => bubble.id !== bubbleId);
  state.focusBubbleId = null;
  state.focusCopy = "";
  clearZoneHighlights();
  renderBubbleScreen();
}

function handleBubbleDrop(event) {
  if (!state.drag) return;

  const drag = state.drag;
  const bubble = getBubbleById(drag.bubbleId);
  const bubbleEl = drag.element;
  const point = getClientPoint(event);
  const dragHalfWidth = (drag.width * dragScale) / 2;
  const dragHalfHeight = (drag.height * dragScale) / 2;

  if (!bubble || !bubbleEl) {
    state.drag = null;
    clearZoneHighlights();
    return;
  }

  const targetZone = getDropZoneFromPoint(point.clientX, point.clientY);
  const freeField = app.querySelector("[data-role='bubble-field']");

  bubbleEl.style.pointerEvents = "none";

  if (drag.moved) {
    state.suppressBubbleClickUntil = Date.now() + 260;
  }

  if (targetZone === "letgo") {
    const letGoZone = getDropZoneElement("letgo");
    const zoneRect = letGoZone?.getBoundingClientRect();
    const endLeft = zoneRect
      ? zoneRect.left + zoneRect.width / 2 - dragHalfWidth
      : point.clientX - dragHalfWidth;
    const endTop = zoneRect
      ? zoneRect.top + zoneRect.height / 2 - dragHalfHeight - 28
      : point.clientY - dragHalfHeight - 30;
    animateBubbleDrop(
      bubbleEl,
      endLeft,
      endTop,
      { transform: "translateY(-30px) scale(0.88)", opacity: 0, filter: "blur(2px)", duration: 760 },
    );

    showFloatingToast(randomItem(letGoMessages), zoneRect || bubbleEl.getBoundingClientRect());

    scheduleBubbleTask(() => {
      removeBubble(bubble.id);
    }, 760);
  } else if (targetZone === "act" || targetZone === "decide") {
    const zoneStack = getZoneStack(targetZone);
    const zoneRect = zoneStack?.getBoundingClientRect();
    const targetLeft = zoneRect
      ? zoneRect.left + zoneRect.width / 2 - dragHalfWidth
      : point.clientX - dragHalfWidth;
    const targetTop = zoneRect
      ? zoneRect.top + zoneRect.height / 2 - dragHalfHeight
      : point.clientY - dragHalfHeight;

    animateBubbleDrop(bubbleEl, targetLeft, targetTop, { transform: "scale(0.92)", opacity: 1 });

    scheduleBubbleTask(() => {
      commitBubbleToZone(bubble.id, targetZone);
    }, 260);
  } else {
    const freeRect = freeField?.getBoundingClientRect();
    const left = freeRect
      ? clamp(
          point.clientX - dragHalfWidth,
          freeRect.left + 10,
          freeRect.right - drag.width * dragScale - 10,
        )
      : point.clientX - dragHalfWidth;
    const top = freeRect
      ? clamp(
          point.clientY - dragHalfHeight,
          freeRect.top + 10,
          freeRect.bottom - drag.height * dragScale - 10,
        )
      : point.clientY - dragHalfHeight;

    animateBubbleDrop(bubbleEl, left, top, { transform: "scale(1)", opacity: 1 });

    const xPercent = freeRect ? ((left - freeRect.left) / freeRect.width) * 100 : bubble.x;
    const yPercent = freeRect ? ((top - freeRect.top) / freeRect.height) * 100 : bubble.y;

    scheduleBubbleTask(() => {
      commitBubbleToFree(bubble.id, xPercent, yPercent);
    }, 220);
  }

  state.drag = null;
}

function startBubbleDrag(event) {
  if (state.screen !== "bubbles" || state.transitioning || state.pendingTimers.size > 0) return;
  if (event.type === "mousedown" && event.button !== 0) return;

  const bubbleEl = event.target.closest("[data-bubble-id]");
  if (!bubbleEl) return;

  const bubbleId = bubbleEl.dataset.bubbleId;
  const bubble = getBubbleById(bubbleId);
  if (!bubble || bubble.zone === "removed") return;

  const point = getClientPoint(event);

  state.focusBubbleId = null;
  state.focusCopy = "";
  app.querySelectorAll(".thought-bubble").forEach((bubbleNode) => {
    bubbleNode.classList.remove("thought-bubble--focused", "thought-bubble--dimmed");
  });

  const rect = bubbleEl.getBoundingClientRect();
  const scaledHalfWidth = (rect.width * dragScale) / 2;
  const scaledHalfHeight = (rect.height * dragScale) / 2;

  state.drag = {
    bubbleId,
    element: bubbleEl,
    moved: false,
    width: rect.width,
    height: rect.height,
  };

  bubbleEl.classList.add("is-dragging");
  bubbleEl.style.position = "fixed";
  bubbleEl.style.left = `${point.clientX - scaledHalfWidth}px`;
  bubbleEl.style.top = `${point.clientY - scaledHalfHeight}px`;
  bubbleEl.style.width = `${rect.width}px`;
  bubbleEl.style.height = `${rect.height}px`;
  bubbleEl.style.transform = `scale(${dragScale})`;
  bubbleEl.style.transition = "transform 120ms ease, box-shadow 120ms ease, filter 120ms ease";
  bubbleEl.style.zIndex = "40";
  bubbleEl.style.pointerEvents = "none";

  if (event.type === "touchstart") {
    event.preventDefault();
  }
}

function handleBubblePointerMove(event) {
  if (!state.drag) return;

  const drag = state.drag;
  const bubbleEl = drag.element;
  if (!bubbleEl) return;

  const point = getClientPoint(event);
  const left = point.clientX - (drag.width * dragScale) / 2;
  const top = point.clientY - (drag.height * dragScale) / 2;

  drag.moved = true;
  bubbleEl.style.left = `${left}px`;
  bubbleEl.style.top = `${top}px`;
  bubbleEl.style.transform = `scale(${dragScale})`;

  const activeZone = getDropZoneFromPoint(point.clientX, point.clientY);
  setActiveDropZone(activeZone);

  if (event.cancelable && event.type === "touchmove") {
    event.preventDefault();
  }
}

function handleBubblePointerUp(event) {
  if (!state.drag) return;

  handleBubbleDrop(event);
}

function handleBubblePointerCancel(event) {
  if (!state.drag) return;

  state.drag = null;
  clearZoneHighlights();
  renderBubbleScreen();
}

function handleBubbleAction(action) {
  if (action === "one-thing") {
    focusOneBubble();
    return;
  }

  if (action === "start-over") {
    resetBubbleSession();
    goTo("brain");
  }
}

app.addEventListener("click", (event) => {
  const actionButton = event.target.closest("[data-action]");
  if (!actionButton) return;

  const action = actionButton.dataset.action;

  if (action === "done-brain") {
    handleBrainSubmit();
    return;
  }

  if (action === "one-thing" || action === "start-over") {
    handleBubbleAction(action);
    return;
  }

  if (action === "close-quick-modal") {
    closeQuickWinModal();
    return;
  }

  if (action === "go-decision") {
    openDecisionMode("");
    return;
  }

  if (action === "decision-add-option") {
    handleDecisionAddOption();
    return;
  }

  if (action === "decision-start-questions") {
    handleDecisionStartQuestions();
    return;
  }

  if (action === "decision-react") {
    handleDecisionReaction(actionButton.dataset.reaction || "");
    return;
  }

  if (action === "back-to-thoughts") {
    handleBackToThoughts();
    return;
  }

  if (action === "decision-pick-option") {
    handleDecisionPickOption(actionButton.dataset.option || "");
    return;
  }

  const targetScreen = actions[action];

  if (targetScreen) goTo(targetScreen);
});

app.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && state.screen === "bubbles" && state.quickWin.open) {
    event.preventDefault();
    closeQuickWinModal();
    return;
  }

  const target = event.target;
  if (!(target instanceof HTMLInputElement)) return;

  if (target.dataset.role === "decision-input" && event.key === "Enter") {
    event.preventDefault();
    handleDecisionAddOption();
  }
});

app.addEventListener("input", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLInputElement)) return;

  if (target.dataset.role === "decision-input") {
    state.decision.draft = target.value;
  }
});

app.addEventListener("click", (event) => {
  const bubbleEl = event.target.closest("[data-bubble-id]");
  if (!bubbleEl || state.screen !== "bubbles") return;
  if (Date.now() < state.suppressBubbleClickUntil) return;

  openDecisionFromBubble(bubbleEl.dataset.bubbleId || "");
});

refreshHistoryFromStorage();
initFloatingStickers();

app.addEventListener("mousedown", startBubbleDrag);
app.addEventListener("touchstart", startBubbleDrag, { passive: false });
window.addEventListener("mousemove", handleBubblePointerMove);
window.addEventListener("touchmove", handleBubblePointerMove, { passive: false });
window.addEventListener("mouseup", handleBubblePointerUp);
window.addEventListener("touchend", handleBubblePointerUp);
window.addEventListener("touchcancel", handleBubblePointerCancel);

render(state.screen);
requestAnimationFrame(() => {
  const screen = app.querySelector(".screen");
  if (screen) screen.classList.add("active");
});
