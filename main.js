import { getState, setState, subscribe } from "./state.js";
import { initRouter } from "./router.js";
import { initTimer } from "./timer.js";
import { initProfile } from "./profile.js";
import { initSettings } from "./settings.js";
import { initStats } from "./stats.js";
import { initFeedback } from "./feedback.js";
import {
  clearTimerSnapshot,
  loadPreferences,
  loadSettings,
  loadStats,
  loadTimerSnapshot,
  savePreferences,
  saveStats,
  saveTimerSnapshot,
} from "./storage.js";
import { TIMER_STATUS } from "./state.js";

let lastPersistedPreferences = "";
let lastPersistedStats = "";
let lastPersistedTimerSnapshot = "";

function render(state) {
  // Later steps will replace the static demo screens with state-driven views.
  window.__pomodoroState = state;
  persistState(state);
}

function initApp() {
  hydrateStoredState();
  subscribe(render);
  initRouter();
  initTimer();
  initSettings();
  initStats();
  initProfile();
  initFeedback();
  console.info("[Pomodoro] initialized state", getState());
}

function hydrateStoredState() {
  const settings = loadSettings();
  const timerSnapshot = loadTimerSnapshot(settings);
  const restoredTimer = getRestoredTimerState(timerSnapshot, settings);

  setInitialState({
    ...settings,
    ...restoredTimer,
    preferences: loadPreferences(),
    stats: loadStats(),
  });
}

function setInitialState(nextState) {
  setState(nextState);
}

function persistState(state) {
  const preferencesKey = JSON.stringify(state.preferences);
  const statsKey = JSON.stringify(state.stats);

  if (preferencesKey !== lastPersistedPreferences) {
    savePreferences(state.preferences);
    lastPersistedPreferences = preferencesKey;
  }

  if (statsKey !== lastPersistedStats) {
    saveStats(state.stats);
    lastPersistedStats = statsKey;
  }

  persistTimerSnapshot(state);
}

function persistTimerSnapshot(state) {
  if (state.timerStatus === TIMER_STATUS.IDLE && !state.currentRoundCompleted) {
    clearTimerSnapshot();
    lastPersistedTimerSnapshot = "";
    return;
  }

  const snapshot = {
    phase: state.phase,
    timerStatus: state.timerStatus,
    focusMinutes: state.focusMinutes,
    breakMinutes: state.breakMinutes,
    remainingSeconds: state.remainingSeconds,
    timerStartedAt: state.timerStartedAt,
    timerEndsAt: state.timerEndsAt,
    currentRoundCompleted: state.currentRoundCompleted,
    savedAt: Date.now(),
  };
  const snapshotKey = JSON.stringify(snapshot);

  if (snapshotKey !== lastPersistedTimerSnapshot) {
    saveTimerSnapshot(snapshot);
    lastPersistedTimerSnapshot = snapshotKey;
  }
}

function getRestoredTimerState(snapshot, settings) {
  if (!snapshot) {
    return {
      phase: "focus",
      timerStatus: TIMER_STATUS.IDLE,
      remainingSeconds: settings.focusMinutes * 60,
      timerStartedAt: null,
      timerEndsAt: null,
      currentRoundCompleted: false,
    };
  }

  if (snapshot.timerStatus === TIMER_STATUS.RUNNING && snapshot.timerEndsAt) {
    const remainingSeconds = Math.max(0, Math.ceil((snapshot.timerEndsAt - Date.now()) / 1000));

    return {
      ...snapshot,
      remainingSeconds,
      timerStatus: TIMER_STATUS.RUNNING,
      timerStartedAt: snapshot.timerStartedAt,
      timerEndsAt: snapshot.timerEndsAt,
    };
  }

  return snapshot;
}

initApp();
