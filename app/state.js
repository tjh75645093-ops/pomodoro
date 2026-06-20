export const PAGES = Object.freeze({
  TIMER: "timer",
  SETTINGS: "settings",
  STATS: "stats",
  PROFILE: "profile",
});

export const PHASES = Object.freeze({
  FOCUS: "focus",
  BREAK: "break",
});

export const TIMER_STATUS = Object.freeze({
  IDLE: "idle",
  RUNNING: "running",
  PAUSED: "paused",
  COMPLETED: "completed",
});

const DEFAULT_SETTINGS = Object.freeze({
  focusMinutes: 25,
  breakMinutes: 5,
});

const DEFAULT_PREFERENCES = Object.freeze({
  soundEnabled: true,
  uiSoundEnabled: false,
  autoNextPhase: false,
});

const DEFAULT_STATS = Object.freeze({
  todayKey: "",
  todayPomodoros: 0,
  todayFocusMinutes: 0,
  totalPomodoros: 0,
  totalFocusMinutes: 0,
  streakDays: 0,
  weeklyPomodoros: [0, 0, 0, 0, 0, 0, 0],
  recentRecords: [],
});

const subscribers = new Set();

let state = createInitialState();

export function createInitialState() {
  return {
    currentPage: PAGES.TIMER,
    phase: PHASES.FOCUS,
    timerStatus: TIMER_STATUS.IDLE,
    focusMinutes: DEFAULT_SETTINGS.focusMinutes,
    breakMinutes: DEFAULT_SETTINGS.breakMinutes,
    remainingSeconds: DEFAULT_SETTINGS.focusMinutes * 60,
    timerStartedAt: null,
    timerEndsAt: null,
    currentRoundCompleted: false,
    stats: { ...DEFAULT_STATS },
    preferences: { ...DEFAULT_PREFERENCES },
  };
}

export function getState() {
  return cloneState(state);
}

export function setState(updater) {
  const nextState =
    typeof updater === "function" ? updater(cloneState(state)) : updater;

  state = normalizeState({
    ...state,
    ...nextState,
  });

  notify();
  return getState();
}

export function resetState() {
  state = createInitialState();
  notify();
  return getState();
}

export function subscribe(listener) {
  subscribers.add(listener);
  listener(getState());

  return () => {
    subscribers.delete(listener);
  };
}

function notify() {
  const snapshot = getState();
  subscribers.forEach((listener) => listener(snapshot));
}

function normalizeState(nextState) {
  const focusMinutes = clampInteger(nextState.focusMinutes, 1, 120);
  const breakMinutes = clampInteger(nextState.breakMinutes, 1, 60);
  const maxSeconds =
    nextState.phase === PHASES.BREAK ? breakMinutes * 60 : focusMinutes * 60;

  return {
    ...nextState,
    focusMinutes,
    breakMinutes,
    remainingSeconds: clampInteger(nextState.remainingSeconds, 0, maxSeconds),
    stats: {
      ...DEFAULT_STATS,
      ...nextState.stats,
      weeklyPomodoros: Array.isArray(nextState.stats?.weeklyPomodoros)
        ? [...nextState.stats.weeklyPomodoros]
        : [...DEFAULT_STATS.weeklyPomodoros],
      recentRecords: Array.isArray(nextState.stats?.recentRecords)
        ? [...nextState.stats.recentRecords]
        : [],
    },
    preferences: {
      ...DEFAULT_PREFERENCES,
      ...nextState.preferences,
    },
  };
}

function clampInteger(value, min, max) {
  const number = Number.parseInt(value, 10);

  if (Number.isNaN(number)) {
    return min;
  }

  return Math.min(Math.max(number, min), max);
}

function cloneState(value) {
  return {
    ...value,
    stats: {
      ...value.stats,
      weeklyPomodoros: [...value.stats.weeklyPomodoros],
      recentRecords: value.stats.recentRecords.map((record) => ({ ...record })),
    },
    preferences: { ...value.preferences },
  };
}
