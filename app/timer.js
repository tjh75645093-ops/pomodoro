import { PHASES, TIMER_STATUS, getState, setState, subscribe } from "./state.js";
import { ICONS, icon } from "./icons.js";

let intervalId = null;
let timerElements = null;

export function initTimer() {
  timerElements = getTimerElements();

  if (!timerElements.root) {
    return;
  }

  wireControls();
  initTimerAccessibility();
  wireReliabilityEvents();
  subscribe(renderTimer);

  if (getState().timerStatus === TIMER_STATUS.RUNNING) {
    startTicker();
  }
}

function getTimerElements() {
  const root = document.querySelector('[data-route="timer"]');
  const actions = root
    ? Array.from(root.querySelectorAll(".controls .round-action"))
    : [];
  const metricValues = root
    ? Array.from(root.querySelectorAll(".data-card .metric-value"))
    : [];

  return {
    root,
    ring: root?.querySelector(".timer-ring"),
    pill: root?.querySelector(".pill"),
    stageText: root?.querySelector(".stage-text"),
    character: root?.querySelector(".timer-character-img"),
    time: root?.querySelector(".time"),
    caption: root?.querySelector(".time-caption"),
    messageCard: root?.querySelector(".message-card"),
    messageTitle: root?.querySelector(".message-title"),
    messageText: root?.querySelector(".message-text"),
    todayPomodoros: metricValues[0],
    todayFocusMinutes: metricValues[1],
    resetAction: actions[0],
    mainAction: actions[1],
    nextAction: actions[2],
  };
}

function wireControls() {
  makeAction(timerElements.resetAction, resetTimer);
  makeAction(timerElements.mainAction, handleMainAction);
  makeAction(timerElements.nextAction, goToNextPhase);
}

function initTimerAccessibility() {
  timerElements.time?.setAttribute("aria-live", "polite");
  timerElements.time?.setAttribute("aria-atomic", "true");
  timerElements.resetAction?.setAttribute("aria-label", "重置当前计时");
  timerElements.mainAction?.setAttribute("aria-label", "开始或暂停计时");
  timerElements.nextAction?.setAttribute("aria-label", "进入下一阶段");
}

function wireReliabilityEvents() {
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      syncRunningTimer();
    }
  });

  window.addEventListener("focus", syncRunningTimer);
}

function handleMainAction() {
  const state = getState();

  if (state.timerStatus === TIMER_STATUS.RUNNING) {
    pauseTimer();
    return;
  }

  if (state.timerStatus === TIMER_STATUS.COMPLETED) {
    goToNextPhase();
    return;
  }

  startTimer();
}

function startTimer() {
  const state = getState();
  const now = Date.now();

  setState({
    timerStatus: TIMER_STATUS.RUNNING,
    timerStartedAt: now,
    timerEndsAt: now + state.remainingSeconds * 1000,
  });

  startTicker();
}

function pauseTimer() {
  tick();
  stopTicker();
  setState({
    timerStatus: TIMER_STATUS.PAUSED,
    timerStartedAt: null,
    timerEndsAt: null,
  });
}

function resetTimer() {
  const state = getState();

  stopTicker();
  setState({
    timerStatus: TIMER_STATUS.IDLE,
    remainingSeconds: getPhaseDurationSeconds(state),
    timerStartedAt: null,
    timerEndsAt: null,
    currentRoundCompleted: false,
  });
}

function startTicker() {
  stopTicker();
  intervalId = window.setInterval(tick, 250);
  tick();
}

function syncRunningTimer() {
  const state = getState();

  if (state.timerStatus === TIMER_STATUS.RUNNING) {
    tick();
  }
}

function stopTicker() {
  if (intervalId !== null) {
    window.clearInterval(intervalId);
    intervalId = null;
  }
}

function tick() {
  const state = getState();

  if (state.timerStatus !== TIMER_STATUS.RUNNING || !state.timerEndsAt) {
    return;
  }

  const remainingSeconds = Math.max(
    0,
    Math.ceil((state.timerEndsAt - Date.now()) / 1000),
  );

  if (remainingSeconds > 0) {
    if (remainingSeconds !== state.remainingSeconds) {
      setState({ remainingSeconds });
    }

    return;
  }

  completeCurrentPhase(state);
}

function completeCurrentPhase(state) {
  stopTicker();

  if (state.phase === PHASES.FOCUS) {
    const todayIndex = getTodayIndex();
    const weeklyPomodoros = [...state.stats.weeklyPomodoros];

    weeklyPomodoros[todayIndex] = (weeklyPomodoros[todayIndex] || 0) + 1;

    const nextStats = {
      ...state.stats,
      todayKey: getTodayKey(),
      todayPomodoros: state.stats.todayPomodoros + 1,
      todayFocusMinutes: state.stats.todayFocusMinutes + state.focusMinutes,
      totalPomodoros: state.stats.totalPomodoros + 1,
      totalFocusMinutes: state.stats.totalFocusMinutes + state.focusMinutes,
      streakDays: Math.max(1, state.stats.streakDays),
      weeklyPomodoros,
      recentRecords: [
        createCompletionRecord(state.focusMinutes),
        ...state.stats.recentRecords,
      ].slice(0, 10),
    };

    if (state.preferences.autoNextPhase) {
      switchPhase(PHASES.BREAK, TIMER_STATUS.RUNNING, nextStats);
      return;
    }

    setState({
      remainingSeconds: 0,
      timerStatus: TIMER_STATUS.COMPLETED,
      timerStartedAt: null,
      timerEndsAt: null,
      currentRoundCompleted: true,
      stats: nextStats,
    });
    return;
  }

  if (state.preferences.autoNextPhase) {
    switchPhase(PHASES.FOCUS, TIMER_STATUS.IDLE);
    return;
  }

  setState({
    remainingSeconds: 0,
    timerStatus: TIMER_STATUS.COMPLETED,
    timerStartedAt: null,
    timerEndsAt: null,
    currentRoundCompleted: false,
  });
}

function goToNextPhase() {
  const state = getState();

  if (state.phase === PHASES.FOCUS) {
    switchPhase(PHASES.BREAK, TIMER_STATUS.IDLE);
    return;
  }

  switchPhase(PHASES.FOCUS, TIMER_STATUS.IDLE);
}

function switchPhase(phase, timerStatus, stats = null) {
  const durationSeconds =
    phase === PHASES.BREAK
      ? getState().breakMinutes * 60
      : getState().focusMinutes * 60;
  const now = Date.now();
  const isRunning = timerStatus === TIMER_STATUS.RUNNING;

  setState({
    phase,
    timerStatus,
    remainingSeconds: durationSeconds,
    timerStartedAt: isRunning ? now : null,
    timerEndsAt: isRunning ? now + durationSeconds * 1000 : null,
    currentRoundCompleted: false,
    ...(stats ? { stats } : {}),
  });

  if (isRunning) {
    startTicker();
  }
}

function renderTimer(state) {
  if (!timerElements?.root) {
    return;
  }

  const durationSeconds = getPhaseDurationSeconds(state);
  const elapsedRatio =
    durationSeconds === 0 ? 0 : 1 - state.remainingSeconds / durationSeconds;
  const progress = Math.round(Math.max(0, Math.min(1, elapsedRatio)) * 100);
  const isBreak = state.phase === PHASES.BREAK;
  const isCompleted = state.timerStatus === TIMER_STATUS.COMPLETED;

  timerElements.time.textContent = formatTime(state.remainingSeconds);
  timerElements.time.setAttribute("aria-label", getTimeAriaLabel(state));
  timerElements.caption.textContent = getCaption(state);
  renderCharacter(state);
  timerElements.ring.style.setProperty("--progress", `${progress}%`);
  timerElements.ring.classList.toggle("orange", isBreak);
  timerElements.ring.classList.toggle("is-break-phase", isBreak);
  timerElements.ring.classList.toggle("paused", state.timerStatus === TIMER_STATUS.PAUSED);
  timerElements.ring.classList.toggle("done", isCompleted);
  timerElements.pill.classList.toggle("orange", isBreak);
  timerElements.pill.classList.toggle("muted", state.timerStatus === TIMER_STATUS.PAUSED);
  timerElements.mainAction.classList.toggle(
    "orange",
    isBreak || (isCompleted && state.phase === PHASES.FOCUS),
  );
  timerElements.messageCard.classList.toggle("warning", isBreak);
  timerElements.messageCard.classList.toggle("complete", isCompleted);
  timerElements.messageCard.classList.toggle(
    "is-completion-extra",
    isCompleted && state.phase === PHASES.FOCUS,
  );
  timerElements.todayPomodoros?.closest(".data-card")?.classList.toggle(
    "is-completion-extra",
    isCompleted && state.phase === PHASES.FOCUS,
  );

  setActionLabel(timerElements.resetAction, "重置");
  setActionLabel(timerElements.mainAction, getMainActionLabel(state));
  setActionIcon(timerElements.mainAction, getMainActionIcon(state));
  setActionLabel(timerElements.nextAction, isBreak ? "开始" : "下一轮");
  timerElements.mainAction?.setAttribute("aria-label", getMainActionAriaLabel(state));
  timerElements.nextAction?.setAttribute(
    "aria-label",
    isBreak ? "开始下一轮专注" : "进入下一阶段",
  );
  setActionDisabled(timerElements.nextAction, !isCompleted && !isBreak);

  if (timerElements.todayPomodoros) {
    timerElements.todayPomodoros.textContent = `${state.stats.todayPomodoros} 个`;
  }

  if (timerElements.todayFocusMinutes) {
    timerElements.todayFocusMinutes.textContent = formatFocusMinutes(
      state.stats.todayFocusMinutes,
    );
  }

  renderCopy(state);
}

function renderCopy(state) {
  if (state.phase === PHASES.BREAK) {
    renderBreakCopy(state);
    return;
  }

  renderFocusCopy(state);
}

function renderCharacter(state) {
  if (!timerElements.character) {
    return;
  }

  if (state.phase === PHASES.BREAK) {
    const breakCharacter = getBreakCharacter();

    timerElements.character.hidden = true;
    timerElements.character.style.display = "none";
    breakCharacter.hidden = false;
    breakCharacter.style.display = "";
    return;
  }

  hideBreakCharacter();
  timerElements.character.hidden = false;
  timerElements.character.style.display = "";

  if (state.timerStatus === TIMER_STATUS.COMPLETED && state.phase === PHASES.FOCUS) {
    timerElements.character.src = "assets/tomato-sweat-transparent.png";
    timerElements.character.alt = "完成番茄仔";
    return;
  }

  if (state.timerStatus === TIMER_STATUS.PAUSED && state.phase === PHASES.FOCUS) {
    timerElements.character.src = "assets/tomato-pause-laptop-transparent.png";
    timerElements.character.alt = "暂停番茄仔";
    return;
  }

  timerElements.character.src = "assets/tomato-laptop-transparent.png";
  timerElements.character.alt = state.phase === PHASES.BREAK ? "休息番茄仔" : "专注番茄仔";
}

function getBreakCharacter() {
  let breakCharacter = timerElements.root.querySelector(".timer-break-character");

  if (!breakCharacter) {
    breakCharacter = document.createElement("div");
    breakCharacter.className = "timer-break-character soft-icon orange";
    breakCharacter.innerHTML = icon("breakCup", "rest-svg");
    timerElements.character.before(breakCharacter);
  }

  return breakCharacter;
}

function hideBreakCharacter() {
  const breakCharacter = timerElements.root.querySelector(".timer-break-character");

  if (breakCharacter) {
    breakCharacter.hidden = true;
    breakCharacter.style.display = "none";
  }
}

function renderFocusCopy(state) {
  if (state.timerStatus === TIMER_STATUS.RUNNING) {
    setPillText("专注中");
    timerElements.stageText.textContent = "专注当下，提升效率";
    timerElements.messageTitle.textContent = "保持专注，你很棒！";
    timerElements.messageText.textContent = `完成当前专注后，将进入 ${state.breakMinutes} 分钟休息。`;
    return;
  }

  if (state.timerStatus === TIMER_STATUS.PAUSED) {
    setPillText("专注已暂停");
    timerElements.stageText.textContent = "当前进度会保留，点击继续即可回到这一轮。";
    timerElements.messageTitle.textContent = "专注已暂停";
    timerElements.messageText.textContent = "休息一下眼睛，准备好后继续。";
    return;
  }

  if (state.timerStatus === TIMER_STATUS.COMPLETED) {
    setPillText("已完成");
    timerElements.stageText.textContent = "这一轮很漂亮，准备休息";
    timerElements.messageTitle.textContent = "专注完成，进入休息";
    timerElements.messageText.textContent = `今日番茄 +1，接下来是 ${state.breakMinutes} 分钟轻松恢复。`;
    return;
  }

  setPillText("专注中");
  timerElements.stageText.textContent = "专注当下，提升效率";
  timerElements.messageTitle.textContent = "准备开始第一轮专注";
  timerElements.messageText.textContent = `点击开始后，将进入 ${state.focusMinutes} 分钟专注。`;
}

function renderBreakCopy(state) {
  if (state.timerStatus === TIMER_STATUS.RUNNING) {
    setPillText("休息中");
    timerElements.stageText.textContent = "放松一下，恢复能量";
    timerElements.messageTitle.textContent = "休息一下，补充能量";
    timerElements.messageText.textContent = "休息结束后，可以开始下一轮专注。";
    return;
  }

  if (state.timerStatus === TIMER_STATUS.PAUSED) {
    setPillText("休息已暂停");
    timerElements.stageText.textContent = "休息时间暂停，准备好后继续。";
    timerElements.messageTitle.textContent = "休息已暂停";
    timerElements.messageText.textContent = "慢慢来，恢复状态也很重要。";
    return;
  }

  if (state.timerStatus === TIMER_STATUS.COMPLETED) {
    setPillText("休息完成");
    timerElements.stageText.textContent = "准备进入下一轮专注";
    timerElements.messageTitle.textContent = "休息完成";
    timerElements.messageText.textContent = "点击下一轮，回到专注状态。";
    return;
  }

  setPillText("休息中");
  timerElements.stageText.textContent = "放松一下，恢复能量";
  timerElements.messageTitle.textContent = "准备休息";
  timerElements.messageText.textContent = `点击开始后，将进入 ${state.breakMinutes} 分钟休息。`;
}

function getMainActionLabel(state) {
  if (state.timerStatus === TIMER_STATUS.RUNNING) {
    return "暂停";
  }

  if (state.timerStatus === TIMER_STATUS.PAUSED) {
    return "继续";
  }

  if (state.timerStatus === TIMER_STATUS.COMPLETED) {
    return state.phase === PHASES.BREAK ? "下一轮" : "休息";
  }

  return state.phase === PHASES.BREAK ? "开始休息" : "开始";
}

function getMainActionAriaLabel(state) {
  if (state.timerStatus === TIMER_STATUS.RUNNING) {
    return "暂停计时";
  }

  if (state.timerStatus === TIMER_STATUS.PAUSED) {
    return "继续计时";
  }

  if (state.timerStatus === TIMER_STATUS.COMPLETED) {
    return state.phase === PHASES.BREAK ? "开始下一轮专注" : "开始休息";
  }

  return state.phase === PHASES.BREAK ? "开始休息计时" : "开始专注计时";
}

function getMainActionIcon(state) {
  return state.timerStatus === TIMER_STATUS.RUNNING
    ? ICONS.pause
    : ICONS.play;
}

function getCaption(state) {
  const label = state.phase === PHASES.BREAK ? "休息时长" : "专注时长";
  const minutes = state.phase === PHASES.BREAK ? state.breakMinutes : state.focusMinutes;

  return `${label} ${minutes} 分钟`;
}

function getPhaseDurationSeconds(state) {
  return (state.phase === PHASES.BREAK ? state.breakMinutes : state.focusMinutes) * 60;
}

function formatTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function getTimeAriaLabel(state) {
  const minutes = Math.floor(state.remainingSeconds / 60);
  const seconds = state.remainingSeconds % 60;
  const phaseText = state.phase === PHASES.BREAK ? "休息" : "专注";

  return `${phaseText}剩余 ${minutes} 分 ${seconds} 秒`;
}

function formatFocusMinutes(totalMinutes) {
  if (totalMinutes < 60) {
    return `${totalMinutes} 分钟`;
  }

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  return minutes > 0 ? `${hours} 时 ${minutes} 分` : `${hours} 小时`;
}

function createCompletionRecord(focusMinutes) {
  const completedAt = new Date();

  return {
    id: `focus-${completedAt.getTime()}`,
    title: "专注完成",
    completedAt: completedAt.toISOString(),
    focusMinutes,
  };
}

function getTodayIndex() {
  const day = new Date().getDay();

  return day === 0 ? 6 : day - 1;
}

function getTodayKey() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function setPillText(label) {
  const textNode = Array.from(timerElements.pill.childNodes).find(
    (node) => node.nodeType === Node.TEXT_NODE,
  );

  if (textNode) {
    textNode.textContent = label;
    return;
  }

  timerElements.pill.append(document.createTextNode(label));
}

function setActionLabel(element, label) {
  if (!element) {
    return;
  }

  const textNode = Array.from(element.childNodes).find(
    (node) => node.nodeType === Node.TEXT_NODE,
  );

  if (textNode) {
    textNode.textContent = label;
  } else {
    element.append(document.createTextNode(label));
  }
}

function setActionIcon(element, iconMarkup) {
  if (!element) {
    return;
  }

  const icon = element.querySelector(".icon");

  if (icon && icon.innerHTML !== iconMarkup) {
    icon.innerHTML = iconMarkup;
  }
}

function setActionDisabled(element, disabled) {
  if (!element) {
    return;
  }

  element.classList.toggle("disabled", disabled);
  element.setAttribute("aria-disabled", String(disabled));
}

function makeAction(element, handler) {
  if (!element) {
    return;
  }

  element.setAttribute("role", "button");
  element.tabIndex = 0;
  element.addEventListener("click", () => {
    if (element.getAttribute("aria-disabled") === "true") {
      return;
    }

    handler();
  });
  element.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();

      if (element.getAttribute("aria-disabled") !== "true") {
        handler();
      }
    }
  });
}
