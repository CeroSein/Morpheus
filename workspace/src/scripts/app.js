/** Workspace boot: pick a skin, render it, and keep local state in sync. */

import { STORAGE_KEY, initializeStorage, getState, reloadFromStorage, subscribe } from "./store.js";
import { renderGame } from "./skins/game.js";
import { renderOriginal } from "./skins/original.js";
import { renderTerminal } from "./skins/terminal.js";

const app = document.getElementById("app");

export const ui = {
  gameSection: "desk",
  gameFocus: null,
  gameBooted: false,
  gameTransition: false,
  originalBooted: false,
  terminalView: "desk",
  terminalLastView: null,
  terminalLog: [],
  terminalHistory: [],
  terminalFocus: false,
  terminalBooted: false,
  terminalCollapsed: false,
  terminalSidebarOpen: false,
  terminalThemeOpen: false,
  terminalFocusPalette: false,
};

let cleanup = null;
let lastSkin = getState().skin;

function captureFocus() {
  const active = document.activeElement;
  if (!active || !app.contains(active)) return null;
  return {
    key: active.dataset?.focusKey || null,
    start: typeof active.selectionStart === "number" ? active.selectionStart : null,
    end: typeof active.selectionEnd === "number" ? active.selectionEnd : null,
  };
}

function restoreFocus(snapshot) {
  if (!snapshot?.key) return;
  const target = [...app.querySelectorAll("[data-focus-key]")].find(
    (node) => node.dataset.focusKey === snapshot.key,
  );
  if (!target || target.disabled) return;
  target.focus({ preventScroll: true });
  if (snapshot.start != null && typeof target.setSelectionRange === "function") {
    try {
      target.setSelectionRange(snapshot.start, snapshot.end ?? snapshot.start);
    } catch {
      /* Selection is not supported on this input type. */
    }
  }
}

function render() {
  if (cleanup) {
    try {
      cleanup();
    } catch (error) {
      console.error("Workspace cleanup failed.", error);
    }
    cleanup = null;
  }

  const state = getState();
  const focusSnapshot = captureFocus();
  const changedSkin = lastSkin !== state.skin;
  lastSkin = state.skin;

  document.documentElement.dataset.skin = state.skin;
  document.documentElement.dataset.theme = state.theme;
  document.documentElement.dataset.termTheme = state.terminalTheme;
  document.body.dataset.skin = state.skin;
  document.body.style.setProperty(
    "--wallpaper",
    state.wallpaper ? `url("${state.wallpaper.replace(/"/g, "%22")}")` : "none",
  );
  document.title = `${state.name} — Morpheus Workspace`;
  app.className = `app app--${state.skin}`;
  app.setAttribute("aria-label", `${state.name} workspace`);

  const context = { state, ui, render };
  if (state.skin === "game") cleanup = renderGame(app, context) || null;
  else if (state.skin === "terminal") cleanup = renderTerminal(app, context) || null;
  else cleanup = renderOriginal(app, context) || null;

  restoreFocus(focusSnapshot);
  if (changedSkin) {
    window.requestAnimationFrame(() => app.focus({ preventScroll: true }));
  }
}

async function start() {
  try {
    await initializeStorage();
  } catch (error) {
    console.error("Workspace storage unavailable.", error);
    app.querySelector(".boot__line").textContent =
      "Could not open workspace storage. Allow site storage, then reload to retry.";
    return;
  }
  subscribe(render);
  const refresh = () => reloadFromStorage().catch(console.error);
  window.addEventListener("storage", (event) => {
    if (event.key === STORAGE_KEY || event.key === null) refresh();
  });
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) refresh();
  });
  lastSkin = getState().skin;
  render();
}

start();
