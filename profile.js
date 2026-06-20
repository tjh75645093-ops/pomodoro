import { PHASES, TIMER_STATUS, getState, setState, subscribe } from "./state.js";
import {
  resetPreferences,
  resetSettings,
  resetStats,
} from "./storage.js";

const AVATAR_STORAGE_KEY = "pomodoro.profileAvatar";
const PROFILE_NAME_STORAGE_KEY = "pomodoro.profileName";
const DEFAULT_PROFILE_NAME = "今天也要好好专注";
const MAX_PROFILE_NAME_LENGTH = 16;

let avatarInput = null;
let profileElements = null;

export function initProfile() {
  profileElements = getProfileElements();
  const avatar = profileElements.avatar;
  const profileName = profileElements.profileName;

  if (!profileElements.root) {
    return;
  }

  initAvatar(avatar);
  initProfileName(profileName);
  initPreferenceToggles();
  initAppInfoActions();
  initResetData();
  subscribe(renderProfile);
}

function getProfileElements() {
  const root = document.querySelector('[data-route="profile"]');
  const profileStats = root ? Array.from(root.querySelectorAll(".profile-stat strong")) : [];
  const focusValues = root ? Array.from(root.querySelectorAll(".profile-focus-card strong")) : [];

  return {
    root,
    avatar: root?.querySelector(".profile-avatar"),
    profileName: root?.querySelector(".profile-name"),
    greeting: root?.querySelector(".profile-copy p"),
    preferenceToggles: root ? Array.from(root.querySelectorAll("[data-preference]")) : [],
    versionAction: root?.querySelector("[data-app-version]"),
    guideAction: root?.querySelector("[data-app-guide]"),
    resetData: root?.querySelector("[data-profile-reset]"),
    totalPomodoros: profileStats[0],
    totalFocusHours: profileStats[1],
    streakDays: profileStats[2],
    focusDuration: focusValues[0],
    focusDurationCaption: root?.querySelector(".profile-focus-card p"),
    sparkline: root?.querySelector(".profile-sparkline"),
  };
}

function initAvatar(avatar) {
  if (!avatar) {
    return;
  }

  avatarInput = createAvatarInput();
  document.body.appendChild(avatarInput);

  avatar.classList.add("is-editable");
  avatar.setAttribute("role", "button");
  avatar.setAttribute("tabindex", "0");
  avatar.setAttribute("aria-label", "更换头像");

  renderAvatar(avatar, getSavedAvatar());

  avatar.addEventListener("click", openAvatarPicker);
  avatar.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openAvatarPicker();
    }
  });

  avatarInput.addEventListener("change", () => {
    const file = avatarInput.files?.[0];

    if (!file || !file.type.startsWith("image/")) {
      avatarInput.value = "";
      return;
    }

    const reader = new FileReader();

    reader.addEventListener("load", () => {
      const imageUrl = String(reader.result || "");

      if (isValidAvatarUrl(imageUrl)) {
        localStorage.setItem(AVATAR_STORAGE_KEY, imageUrl);
        renderAvatar(avatar, imageUrl);
      }

      avatarInput.value = "";
    });

    reader.readAsDataURL(file);
  });
}

function initProfileName(profileName) {
  if (!profileName) {
    return;
  }

  profileName.textContent = getSavedProfileName();
  profileName.classList.add("is-editable");
  profileName.setAttribute("aria-label", "更改用户名字");

  profileName.addEventListener("click", () => {
    editProfileName(profileName);
  });

  profileName.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      editProfileName(profileName);
    }
  });
}

function initPreferenceToggles() {
  profileElements.preferenceToggles.forEach((toggle) => {
    toggle.setAttribute("role", "switch");
    toggle.setAttribute("aria-label", getPreferenceLabel(toggle.dataset.preference));
    makeInteractive(toggle, () => {
      const key = toggle.dataset.preference;
      const state = getState();

      if (!Object.hasOwn(state.preferences, key)) {
        return;
      }

      setState({
        preferences: {
          ...state.preferences,
          [key]: !state.preferences[key],
        },
      });
    });
  });
}

function initAppInfoActions() {
  profileElements.versionAction?.setAttribute("aria-label", "查看当前版本信息");
  makeInteractive(profileElements.versionAction, () => {
    window.alert("番茄钟\n当前版本：v0.1.0\n类型：静态演示版");
  });

  profileElements.guideAction?.setAttribute("aria-label", "进入使用说明");
  makeInteractive(profileElements.guideAction, () => {
    window.alert("使用说明\n1. 点击开始进入专注。\n2. 专注完成后进入休息。\n3. 可在设置中调整专注和休息时长。\n4. 统计和偏好会保存在当前浏览器。");
  });
}

function initResetData() {
  profileElements.resetData?.setAttribute("aria-label", "恢复默认数据");
  makeInteractive(profileElements.resetData, () => {
    const confirmed = window.confirm("确定要恢复默认数据吗？统计和偏好设置会被重置。");

    if (!confirmed) {
      return;
    }

    const settings = resetSettings();
    const preferences = resetPreferences();
    const stats = resetStats();

    setState({
      ...settings,
      phase: PHASES.FOCUS,
      timerStatus: TIMER_STATUS.IDLE,
      remainingSeconds: settings.focusMinutes * 60,
      timerStartedAt: null,
      timerEndsAt: null,
      currentRoundCompleted: false,
      preferences,
      stats,
    });
  });
}

function renderProfile(state) {
  if (!profileElements?.root) {
    return;
  }

  profileElements.preferenceToggles.forEach((toggle) => {
    const enabled = Boolean(state.preferences[toggle.dataset.preference]);

    toggle.classList.toggle("off", !enabled);
    toggle.setAttribute("aria-pressed", String(enabled));
    toggle.setAttribute("aria-checked", String(enabled));
  });

  if (profileElements.totalPomodoros) {
    profileElements.totalPomodoros.textContent = state.stats.totalPomodoros;
  }

  if (profileElements.totalFocusHours) {
    profileElements.totalFocusHours.textContent = formatFocusHours(state.stats.totalFocusMinutes);
  }

  if (profileElements.streakDays) {
    profileElements.streakDays.textContent = state.stats.streakDays;
  }

  if (profileElements.focusDuration) {
    profileElements.focusDuration.textContent = formatDuration(state.focusMinutes);
  }

  if (profileElements.focusDurationCaption) {
    profileElements.focusDurationCaption.textContent = "当前专注时长";
  }

  if (profileElements.greeting) {
    profileElements.greeting.textContent = getGreetingText(state);
  }

  if (profileElements.sparkline) {
    renderSparkline(state.stats.weeklyPomodoros);
  }
}

function getPreferenceLabel(key) {
  if (key === "uiSoundEnabled") {
    return "页面声音";
  }

  if (key === "autoNextPhase") {
    return "自动进入下一阶段";
  }

  return "提示音";
}

function getGreetingText(state) {
  if (state.stats.todayPomodoros > 0) {
    return `Hi，今天已完成 ${state.stats.todayPomodoros} 个番茄。`;
  }

  if (state.timerStatus === TIMER_STATUS.RUNNING) {
    return state.phase === PHASES.BREAK ? "Hi，正在休息恢复能量。" : "Hi，正在专注进行中。";
  }

  return "Hi，准备好开始下一轮番茄了吗？";
}

function renderSparkline(values) {
  const maxValue = Math.max(1, ...values);

  profileElements.sparkline.innerHTML = values
    .slice(0, 7)
    .map((value) => {
      const height = value === 0 ? 12 : Math.round(18 + (value / maxValue) * 52);

      return `<span style="--h:${height}px;"></span>`;
    })
    .join("");
}

function formatDuration(minutes) {
  return `${String(minutes).padStart(2, "0")}:00`;
}

function formatFocusHours(minutes) {
  if (minutes < 60) {
    return "0";
  }

  const hours = minutes / 60;

  return Number.isInteger(hours) ? String(hours) : hours.toFixed(1);
}

function editProfileName(profileName) {
  const currentName = getProfileNameText(profileName);
  const nextName = window.prompt("请输入用户名字", currentName);

  if (nextName === null) {
    return;
  }

  const normalizedName = normalizeProfileName(nextName);

  if (!normalizedName) {
    return;
  }

  localStorage.setItem(PROFILE_NAME_STORAGE_KEY, normalizedName);
  profileName.textContent = normalizedName;
}

function makeInteractive(element, handler) {
  if (!element) {
    return;
  }

  element.setAttribute("role", "button");
  element.tabIndex = 0;
  element.addEventListener("click", handler);
  element.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      handler();
    }
  });
}

function createAvatarInput() {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = "image/*";
  input.hidden = true;
  input.setAttribute("aria-hidden", "true");

  return input;
}

function openAvatarPicker() {
  avatarInput?.click();
}

function getSavedAvatar() {
  try {
    const imageUrl = localStorage.getItem(AVATAR_STORAGE_KEY);

    if (!isValidAvatarUrl(imageUrl)) {
      localStorage.removeItem(AVATAR_STORAGE_KEY);
      return null;
    }

    return imageUrl;
  } catch (error) {
    return null;
  }
}

function getSavedProfileName() {
  try {
    return normalizeProfileName(localStorage.getItem(PROFILE_NAME_STORAGE_KEY)) || DEFAULT_PROFILE_NAME;
  } catch (error) {
    return DEFAULT_PROFILE_NAME;
  }
}

function getProfileNameText(profileName) {
  return normalizeProfileName(profileName?.textContent) || DEFAULT_PROFILE_NAME;
}

function normalizeProfileName(value) {
  if (typeof value !== "string") {
    return "";
  }

  return value.trim().replace(/\s+/g, " ").slice(0, MAX_PROFILE_NAME_LENGTH);
}

function renderAvatar(avatar, imageUrl) {
  let image = avatar.querySelector(".profile-avatar-img");
  const tomato = avatar.querySelector(".tomato");

  if (isValidAvatarUrl(imageUrl)) {
    if (!image) {
      image = document.createElement("img");
      image.className = "profile-avatar-img";
      image.alt = "用户头像";
      image.addEventListener("error", () => {
        clearSavedAvatar();
        renderAvatar(avatar, null);
      });
      avatar.appendChild(image);
    }

    image.src = imageUrl;
    tomato?.setAttribute("hidden", "");
    return;
  }

  image?.remove();
  tomato?.removeAttribute("hidden");
}

function isValidAvatarUrl(value) {
  return typeof value === "string" && value.startsWith("data:image/");
}

function clearSavedAvatar() {
  try {
    localStorage.removeItem(AVATAR_STORAGE_KEY);
  } catch (error) {
    // localStorage may be unavailable in private or restricted contexts.
  }
}
