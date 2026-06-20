import { PHASES, TIMER_STATUS, subscribe } from "./state.js";

const TITLE_RESET_DELAY = 3000;
const FOCUS_COMPLETE_TITLE = "专注完成 - 番茄钟";
const BREAK_COMPLETE_TITLE = "休息完成 - 番茄钟";

let previousState = null;
let audioContext = null;
let originalTitle = "";
let titleResetTimer = null;

export function initFeedback() {
  originalTitle = document.title;
  subscribe(handleFeedback);
}

function handleFeedback(state) {
  if (!previousState) {
    previousState = state;
    return;
  }

  if (didFocusComplete(previousState, state)) {
    notifyStageComplete("focus", state.preferences.soundEnabled);
  }

  if (didBreakComplete(previousState, state)) {
    notifyStageComplete("break", state.preferences.soundEnabled);
  }

  previousState = state;
}

function didFocusComplete(previous, current) {
  return current.stats.totalPomodoros > previous.stats.totalPomodoros;
}

function didBreakComplete(previous, current) {
  const manualBreakComplete =
    previous.phase === PHASES.BREAK &&
    previous.timerStatus === TIMER_STATUS.RUNNING &&
    current.phase === PHASES.BREAK &&
    current.timerStatus === TIMER_STATUS.COMPLETED;
  const autoBreakComplete =
    previous.phase === PHASES.BREAK &&
    previous.timerStatus === TIMER_STATUS.RUNNING &&
    current.phase === PHASES.FOCUS &&
    current.timerStatus === TIMER_STATUS.IDLE;

  return manualBreakComplete || autoBreakComplete;
}

function notifyStageComplete(type, soundEnabled) {
  if (soundEnabled) {
    playCompletionTone(type);
  }

  flashTitle(type);
}

function playCompletionTone(type) {
  try {
    const context = getAudioContext();
    const now = context.currentTime;
    const frequencies =
      type === "break"
        ? [523.25, 659.25, 783.99, 659.25, 523.25, 659.25, 783.99, 659.25]
        : [659.25, 783.99, 987.77, 783.99, 659.25, 783.99, 987.77, 783.99];

    frequencies.forEach((frequency, index) => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const startAt = now + index * 0.72;

      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(frequency, startAt);
      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.exponentialRampToValueAtTime(0.18, startAt + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.58);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start(startAt);
      oscillator.stop(startAt + 0.6);
    });
  } catch (error) {
    // Browsers can block audio until user interaction; the timer flow should continue.
  }
}

function getAudioContext() {
  if (!audioContext) {
    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;

    audioContext = new AudioContextConstructor();
  }

  if (audioContext.state === "suspended") {
    audioContext.resume();
  }

  return audioContext;
}

function flashTitle(type) {
  window.clearTimeout(titleResetTimer);
  document.title = type === "break" ? BREAK_COMPLETE_TITLE : FOCUS_COMPLETE_TITLE;
  titleResetTimer = window.setTimeout(() => {
    document.title = originalTitle;
  }, TITLE_RESET_DELAY);
}
