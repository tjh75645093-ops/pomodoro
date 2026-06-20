import { subscribe } from "./state.js";
import { metricIcon, tomatoBadge } from "./icons.js";

const WEEK_LABELS = ["一", "二", "三", "四", "五", "六", "日"];

let statsElements = null;

export function initStats() {
  statsElements = getStatsElements();

  if (!statsElements.root) {
    return;
  }

  subscribe(renderStats);
}

function getStatsElements() {
  const root = document.querySelector('[data-route="stats"]');
  const chips = root ? Array.from(root.querySelectorAll(".stats-chip strong")) : [];
  const cards = root ? Array.from(root.querySelectorAll(".plain-card")) : [];

  return {
    root,
    heroTitle: root?.querySelector(".stats-hero h3"),
    heroText: root?.querySelector(".stats-hero p"),
    todayPomodoros: chips[0],
    todayFocusMinutes: chips[1],
    streakDays: chips[2],
    chart: root?.querySelector(".chart"),
    recordCard: cards[1],
    recordList: root?.querySelector(".record-list"),
    emptyCard: cards[2],
  };
}

function renderStats(state) {
  if (!statsElements?.root) {
    return;
  }

  renderHero(state);
  renderChart(state);
  renderRecords(state);
}

function renderHero(state) {
  const todayPomodoros = state.stats.todayPomodoros;
  const yesterdayPomodoros = getYesterdayPomodoros(state.stats.weeklyPomodoros);
  const difference = todayPomodoros - yesterdayPomodoros;

  statsElements.heroTitle.textContent =
    todayPomodoros > 0 ? "今天状态很好" : "准备开始今天的专注";
  statsElements.heroText.textContent = getHeroText(todayPomodoros, difference);
  statsElements.todayPomodoros.textContent = todayPomodoros;
  statsElements.todayFocusMinutes.textContent = state.stats.todayFocusMinutes;
  statsElements.streakDays.textContent = state.stats.streakDays;
}

function renderChart(state) {
  const values = state.stats.weeklyPomodoros;
  const maxValue = Math.max(1, ...values);
  const todayIndex = getTodayIndex();

  statsElements.chart.innerHTML = values
    .map((value, index) => {
      const height = value === 0 ? 12 : Math.round(24 + (value / maxValue) * 80);
      const className = index === todayIndex ? "bar active" : index < todayIndex ? "bar past" : "bar";

      return `<div class="bar-item"><div class="${className}" style="--h:${height}px;"></div><span>${WEEK_LABELS[index]}</span></div>`;
    })
    .join("");
}

function renderRecords(state) {
  const records = state.stats.recentRecords;
  const hasRecords = records.length > 0;

  statsElements.recordCard.hidden = !hasRecords;
  statsElements.emptyCard.hidden = hasRecords;

  if (!hasRecords) {
    return;
  }

  statsElements.recordList.innerHTML = records.map(renderRecord).join("");
}

function renderRecord(record, index) {
  const icon = index === 0 ? getTomatoIcon() : getClockIcon();

  return `
    <div class="record">
      <div class="record-main">
        ${icon}
        <div><p class="record-title">${escapeHtml(record.title)}</p><p class="record-sub">${formatRecordTime(record.completedAt)}</p></div>
      </div>
      <span class="record-value">${record.focusMinutes} 分钟</span>
    </div>
  `;
}

function getHeroText(todayPomodoros, difference) {
  if (todayPomodoros === 0) {
    return "今天还没有完成番茄，开始第一轮专注吧。";
  }

  if (difference > 0) {
    return `已完成 ${todayPomodoros} 个番茄，比昨天多 ${difference} 个。`;
  }

  if (difference < 0) {
    return `已完成 ${todayPomodoros} 个番茄，比昨天少 ${Math.abs(difference)} 个。`;
  }

  return `已完成 ${todayPomodoros} 个番茄，和昨天一样稳定。`;
}

function getYesterdayPomodoros(values) {
  const todayIndex = getTodayIndex();
  const yesterdayIndex = todayIndex === 0 ? 6 : todayIndex - 1;

  return values[yesterdayIndex] || 0;
}

function getTodayIndex() {
  const day = new Date().getDay();

  return day === 0 ? 6 : day - 1;
}

function formatRecordTime(value) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "刚刚";
  }

  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();
  const time = `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;

  return isToday ? `今天 ${time}` : `${date.getMonth() + 1}月${date.getDate()}日 ${time}`;
}

function getTomatoIcon() {
  return tomatoBadge();
}

function getClockIcon() {
  return metricIcon("clock");
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
