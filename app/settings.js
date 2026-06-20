import { PHASES, TIMER_STATUS, getState, setState, subscribe } from "./state.js";
import { DEFAULT_SETTINGS, loadSettings, resetSettings, saveSettings } from "./storage.js";

const LIMITS = Object.freeze({
  focusMinutes: { min: 1, max: 120 },
  breakMinutes: { min: 1, max: 60 },
});

let settingsElements = null;
let draftSettings = null;

export function initSettings() {
  settingsElements = getSettingsElements();

  if (!settingsElements.root) {
    return;
  }

  const savedSettings = loadSettings();
  draftSettings = { ...savedSettings };
  applySettingsToState(savedSettings);
  wireSteppers();
  wireActions();
  subscribe(renderSettings);
}

function getSettingsElements() {
  const root = document.querySelector('[data-route="settings"]');
  const rows = root ? Array.from(root.querySelectorAll("[data-setting]")) : [];

  return {
    root,
    rows,
    saveButton: root?.querySelector("[data-settings-save]"),
    resetButton: root?.querySelector("[data-settings-reset]"),
    helperText: root?.querySelector(".helper-text"),
  };
}

function wireSteppers() {
  settingsElements.rows.forEach((row) => {
    row.querySelectorAll("[data-step]").forEach((button) => {
      button.setAttribute("aria-label", getStepAriaLabel(row.dataset.setting, button.dataset.step));
      makeInteractive(button, () => {
        const key = row.dataset.setting;
        const amount = Number.parseInt(button.dataset.step, 10);

        updateDraftValue(key, amount);
      });
    });
  });
}

function wireActions() {
  settingsElements.saveButton?.setAttribute("aria-label", "保存专注和休息时长设置");
  settingsElements.resetButton?.setAttribute("aria-label", "恢复默认专注和休息时长");

  makeInteractive(settingsElements.saveButton, () => {
    const savedSettings = saveSettings(draftSettings);

    draftSettings = { ...savedSettings };
    applySettingsToState(savedSettings);
    setHelperText("设置已保存");
  });

  makeInteractive(settingsElements.resetButton, () => {
    const defaultSettings = resetSettings();

    draftSettings = { ...defaultSettings };
    applySettingsToState(defaultSettings);
    setHelperText(`恢复为：专注 ${DEFAULT_SETTINGS.focusMinutes} 分钟，休息 ${DEFAULT_SETTINGS.breakMinutes} 分钟`);
  });
}

function updateDraftValue(key, amount) {
  if (!Object.hasOwn(LIMITS, key)) {
    return;
  }

  const limit = LIMITS[key];
  draftSettings = {
    ...draftSettings,
    [key]: clampInteger((draftSettings?.[key] ?? DEFAULT_SETTINGS[key]) + amount, limit.min, limit.max),
  };

  renderDraftSettings();
  setHelperText("调整后点击保存设置生效");
}

function applySettingsToState(settings) {
  const state = getState();
  const shouldUpdateRemaining = state.timerStatus === TIMER_STATUS.IDLE;
  const nextState = {
    focusMinutes: settings.focusMinutes,
    breakMinutes: settings.breakMinutes,
  };

  if (shouldUpdateRemaining) {
    nextState.remainingSeconds =
      state.phase === PHASES.BREAK ? settings.breakMinutes * 60 : settings.focusMinutes * 60;
  }

  setState(nextState);
}

function renderSettings() {
  if (!draftSettings) {
    draftSettings = {
      focusMinutes: getState().focusMinutes,
      breakMinutes: getState().breakMinutes,
    };
  }

  renderDraftSettings();
}

function renderDraftSettings() {
  settingsElements.rows.forEach((row) => {
    const key = row.dataset.setting;
    const value = draftSettings?.[key];
    const valueElement = row.querySelector("[data-value]");
    const limit = LIMITS[key];

    if (!limit || !valueElement) {
      return;
    }

    valueElement.textContent = value;
    valueElement.setAttribute("aria-label", `${getSettingLabel(key)}当前为 ${value} 分钟`);
    setStepperDisabled(row.querySelector('[data-step="-1"]'), value <= limit.min);
    setStepperDisabled(row.querySelector('[data-step="1"]'), value >= limit.max);
  });
}

function getStepAriaLabel(key, step) {
  const action = Number.parseInt(step, 10) > 0 ? "增加" : "减少";

  return `${action}${getSettingLabel(key)}`;
}

function getSettingLabel(key) {
  return key === "breakMinutes" ? "休息时长" : "专注时长";
}

function setHelperText(text) {
  if (settingsElements.helperText) {
    settingsElements.helperText.textContent = text;
  }
}

function setStepperDisabled(element, disabled) {
  if (!element) {
    return;
  }

  element.classList.toggle("is-disabled", disabled);
  element.setAttribute("aria-disabled", String(disabled));
}

function makeInteractive(element, handler) {
  if (!element) {
    return;
  }

  element.setAttribute("role", "button");
  element.tabIndex = 0;
  element.addEventListener("click", () => {
    if (element.getAttribute("aria-disabled") !== "true") {
      handler();
    }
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

function clampInteger(value, min, max) {
  return Math.min(Math.max(value, min), max);
}
