import { PAGES, setState } from "./state.js";

const ROUTES = new Set([
  PAGES.TIMER,
  PAGES.SETTINGS,
  PAGES.STATS,
  PAGES.PROFILE,
]);

export function initRouter() {
  document.body.classList.add("app-mode");
  wireNavigation();
  window.addEventListener("hashchange", renderRouteFromHash);
  renderRouteFromHash();
}

function renderRouteFromHash() {
  const route = getRouteFromHash();
  const demoState = getDemoStateFromQuery();

  if (demoState) {
    document.querySelectorAll("[data-route]").forEach((section) => {
      section.hidden = true;
    });

    document.querySelectorAll("[data-demo-state]").forEach((section) => {
      section.hidden = section.dataset.demoState !== demoState;
    });
  } else {
    document.querySelectorAll("[data-route]").forEach((section) => {
      section.hidden = section.dataset.route !== route;
    });

    document.querySelectorAll("[data-demo-state]").forEach((section) => {
      section.hidden = true;
    });
  }

  updateActiveNavigation(route);
  setState({ currentPage: route });
}

function wireNavigation() {
  document.querySelectorAll(".bottom-nav").forEach((element) => {
    element.setAttribute("aria-label", "底部导航");
  });

  document.querySelectorAll(".settings-link").forEach((element) => {
    element.setAttribute("aria-label", "打开设置");
    makeInteractive(element, () => navigateTo(PAGES.SETTINGS));
  });

  document.querySelectorAll(".back-button").forEach((element) => {
    element.setAttribute("aria-label", "返回计时页");
    makeInteractive(element, () => navigateTo(PAGES.TIMER));
  });

  document.querySelectorAll(".empty-action").forEach((element) => {
    element.setAttribute("aria-label", "去开始第一轮专注");
    makeInteractive(element, () => navigateTo(PAGES.TIMER));
  });

  document.querySelectorAll(".bottom-nav .nav-item").forEach((element) => {
    const route = getRouteFromNavLabel(element.textContent);

    if (route) {
      element.setAttribute("aria-label", `切换到${element.textContent.trim()}页`);
      makeInteractive(element, () => navigateTo(route));
    }
  });
}

function navigateTo(route) {
  if (!ROUTES.has(route)) {
    return;
  }

  if (window.location.hash === `#${route}`) {
    renderRouteFromHash();
    return;
  }

  window.location.hash = route;
}

function getRouteFromHash() {
  const route = window.location.hash.replace("#", "").split("&")[0];
  const queryRoute = new URLSearchParams(window.location.search).get("route");

  if (ROUTES.has(route)) {
    return route;
  }

  if (ROUTES.has(queryRoute)) {
    return queryRoute;
  }

  return PAGES.TIMER;
}

function getDemoStateFromQuery() {
  const demoState = new URLSearchParams(window.location.search).get("state");
  const allowedDemoStates = new Set(["paused", "completed", "break"]);

  return allowedDemoStates.has(demoState) ? demoState : null;
}

function getRouteFromNavLabel(label) {
  const text = label.trim();

  if (text === "计时") {
    return PAGES.TIMER;
  }

  if (text === "统计") {
    return PAGES.STATS;
  }

  if (text === "我的") {
    return PAGES.PROFILE;
  }

  return null;
}

function updateActiveNavigation(route) {
  document.querySelectorAll(".bottom-nav .nav-item").forEach((element) => {
    const navRoute = getRouteFromNavLabel(element.textContent);
    const isActive = navRoute === route || (route === PAGES.SETTINGS && navRoute === PAGES.TIMER);

    element.classList.toggle("active", isActive);
    element.setAttribute("aria-current", isActive ? "page" : "false");
  });
}

function makeInteractive(element, handler) {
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
