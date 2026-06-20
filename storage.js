const SETTINGS_STORAGE_KEY = "pomodoro.settings.v1";
const PREFERENCES_STORAGE_KEY = "pomodoro.preferences.v1";
const STATS_STORAGE_KEY = "pomodoro.stats.v1";
const TIMER_SNAPSHOT_STORAGE_KEY = "pomodoro.timerSnapshot.v1";

export const DEFAULT_SETTINGS = Object.freeze({
  focusMinutes: 25,
  breakMinutes: 5,
});

export const DEFAULT_PREFERENCES = Object.freeze({
  soundEnabled: true,
  uiSoundEnabled: false,
  autoNextPhase: false,
});

export const DEFAULT_STATS = Object.freeze({
  todayKey: getTodayKey(),
  todayPomodoros: 0,
  todayFocusMinutes: 0,
  totalPomodoros: 0,
  totalFocusMinutes: 0,
  streakDays: 0,
  weeklyPomodoros: [0, 0, 0, 0, 0, 0, 0],
  recentRecords: [],
});

export function loadSettings() {
  try {
    const rawValue = localStorage.getItem(SETTINGS_STORAGE_KEY);

    if (!rawValue) {
      return { ...DEFAULT_SETTINGS };
    }

    const parsed = JSON.parse(rawValue);

    return normalizeSettings(parsed);
  } catch (error) {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings) {
  const normalizedSettings = normalizeSettings(settings);

  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(normalizedSettings));
  } catch (error) {
    // Restricted browser contexts may reject localStorage writes.
  }

  return normalizedSettings;
}

export function resetSettings() {
  return saveSettings(DEFAULT_SETTINGS);
}

export function loadPreferences() {
  try {
    const rawValue = localStorage.getItem(PREFERENCES_STORAGE_KEY);

    if (!rawValue) {
      return { ...DEFAULT_PREFERENCES };
    }

    return normalizePreferences(JSON.parse(rawValue));
  } catch (error) {
    return { ...DEFAULT_PREFERENCES };
  }
}

export function savePreferences(preferences) {
  const normalizedPreferences = normalizePreferences(preferences);

  try {
    localStorage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(normalizedPreferences));
  } catch (error) {
    // Restricted browser contexts may reject localStorage writes.
  }

  return normalizedPreferences;
}

export function resetPreferences() {
  return savePreferences(DEFAULT_PREFERENCES);
}

export function loadStats() {
  try {
    const rawValue = localStorage.getItem(STATS_STORAGE_KEY);

    if (!rawValue) {
      return { ...DEFAULT_STATS };
    }

    return normalizeStats(JSON.parse(rawValue));
  } catch (error) {
    return { ...DEFAULT_STATS };
  }
}

export function saveStats(stats) {
  const normalizedStats = normalizeStats(stats);

  try {
    localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(normalizedStats));
  } catch (error) {
    // Restricted browser contexts may reject localStorage writes.
  }

  return normalizedStats;
}

export function resetStats() {
  return saveStats(createDefaultStats());
}

export function loadTimerSnapshot(settings) {
  try {
    const rawValue = localStorage.getItem(TIMER_SNAPSHOT_STORAGE_KEY);

    if (!rawValue) {
      return null;
    }

    return normalizeTimerSnapshot(JSON.parse(rawValue), settings);
  } catch (error) {
    clearTimerSnapshot();
    return null;
  }
}

export function saveTimerSnapshot(snapshot) {
  const normalizedSnapshot = normalizeTimerSnapshot(snapshot, snapshot);

  if (!normalizedSnapshot) {
    clearTimerSnapshot();
    return null;
  }

  try {
    localStorage.setItem(TIMER_SNAPSHOT_STORAGE_KEY, JSON.stringify(normalizedSnapshot));
  } catch (error) {
    // Restricted browser contexts may reject localStorage writes.
  }

  return normalizedSnapshot;
}

export function clearTimerSnapshot() {
  try {
    localStorage.removeItem(TIMER_SNAPSHOT_STORAGE_KEY);
  } catch (error) {
    // Restricted browser contexts may reject localStorage writes.
  }
}

function normalizeSettings(settings) {
  return {
    focusMinutes: clampInteger(settings?.focusMinutes, 1, 120, DEFAULT_SETTINGS.focusMinutes),
    breakMinutes: clampInteger(settings?.breakMinutes, 1, 60, DEFAULT_SETTINGS.breakMinutes),
  };
}

function normalizeTimerSnapshot(snapshot, settings) {
  const phase = snapshot?.phase === "break" ? "break" : snapshot?.phase === "focus" ? "focus" : null;
  const timerStatus = ["running", "paused", "completed", "idle"].includes(snapshot?.timerStatus)
    ? snapshot.timerStatus
    : null;

  if (!phase || !timerStatus) {
    return null;
  }

  const focusMinutes = clampInteger(
    snapshot?.focusMinutes ?? settings?.focusMinutes,
    1,
    120,
    DEFAULT_SETTINGS.focusMinutes,
  );
  const breakMinutes = clampInteger(
    snapshot?.breakMinutes ?? settings?.breakMinutes,
    1,
    60,
    DEFAULT_SETTINGS.breakMinutes,
  );
  const maxSeconds = (phase === "break" ? breakMinutes : focusMinutes) * 60;

  return {
    phase,
    timerStatus,
    focusMinutes,
    breakMinutes,
    remainingSeconds: clampInteger(snapshot?.remainingSeconds, 0, maxSeconds, maxSeconds),
    timerStartedAt: normalizeTimestamp(snapshot?.timerStartedAt),
    timerEndsAt: normalizeTimestamp(snapshot?.timerEndsAt),
    currentRoundCompleted: Boolean(snapshot?.currentRoundCompleted),
    savedAt: normalizeTimestamp(snapshot?.savedAt) || Date.now(),
  };
}

function normalizePreferences(preferences) {
  return {
    soundEnabled: toBoolean(preferences?.soundEnabled, DEFAULT_PREFERENCES.soundEnabled),
    uiSoundEnabled: toBoolean(preferences?.uiSoundEnabled, DEFAULT_PREFERENCES.uiSoundEnabled),
    autoNextPhase: toBoolean(preferences?.autoNextPhase, DEFAULT_PREFERENCES.autoNextPhase),
  };
}

function normalizeStats(stats) {
  const todayKey = getTodayKey();
  const storedTodayKey = typeof stats?.todayKey === "string" ? stats.todayKey : todayKey;
  const isToday = storedTodayKey === todayKey;
  const weeklyPomodoros = normalizeWeeklyPomodoros(stats?.weeklyPomodoros);

  return {
    todayKey,
    todayPomodoros: isToday
      ? clampInteger(stats?.todayPomodoros, 0, 999, DEFAULT_STATS.todayPomodoros)
      : 0,
    todayFocusMinutes: isToday
      ? clampInteger(stats?.todayFocusMinutes, 0, 99999, DEFAULT_STATS.todayFocusMinutes)
      : 0,
    totalPomodoros: clampInteger(stats?.totalPomodoros, 0, 999999, DEFAULT_STATS.totalPomodoros),
    totalFocusMinutes: clampInteger(stats?.totalFocusMinutes, 0, 9999999, DEFAULT_STATS.totalFocusMinutes),
    streakDays: clampInteger(stats?.streakDays, 0, 9999, DEFAULT_STATS.streakDays),
    weeklyPomodoros,
    recentRecords: normalizeRecentRecords(stats?.recentRecords),
  };
}

function createDefaultStats() {
  return {
    ...DEFAULT_STATS,
    todayKey: getTodayKey(),
    weeklyPomodoros: [...DEFAULT_STATS.weeklyPomodoros],
    recentRecords: [],
  };
}

function normalizeWeeklyPomodoros(value) {
  const source = Array.isArray(value) ? value : DEFAULT_STATS.weeklyPomodoros;

  return Array.from({ length: 7 }, (_, index) =>
    clampInteger(source[index], 0, 999, DEFAULT_STATS.weeklyPomodoros[index] || 0),
  );
}

function normalizeRecentRecords(value) {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((record) => ({
      id: typeof record?.id === "string" ? record.id : "",
      title: typeof record?.title === "string" ? record.title : "专注完成",
      completedAt: typeof record?.completedAt === "string" ? record.completedAt : "",
      focusMinutes: clampInteger(record?.focusMinutes, 1, 120, DEFAULT_SETTINGS.focusMinutes),
    }))
    .filter((record) => record.id && record.completedAt)
    .slice(0, 10);
}

function toBoolean(value, fallback) {
  return typeof value === "boolean" ? value : fallback;
}

function normalizeTimestamp(value) {
  const number = Number(value);

  return Number.isFinite(number) && number > 0 ? number : null;
}

function clampInteger(value, min, max, fallback) {
  const number = Number.parseInt(value, 10);

  if (Number.isNaN(number)) {
    return fallback;
  }

  return Math.min(Math.max(number, min), max);
}

function getTodayKey() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}
