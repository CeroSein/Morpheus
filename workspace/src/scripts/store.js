/**
 * Local-first workspace store.
 *
 * Everything lives in one localStorage record. The workspace is intentionally
 * not synced: clearing site data clears the workspace.
 */

export const STORAGE_KEY = "morpheus.workspace.v1";
export const SKINS = ["original", "game", "terminal"];
export const SKIN_LABELS = {
  original: "Original",
  game: "Game menu",
  terminal: "Terminal",
};
export const THEMES = ["paper", "night"];
export const THEME_LABELS = {
  paper: "Paper (day)",
  night: "Night (dark)",
};
export const TERMINAL_THEMES = [
  "morpheus",
  "dark-plus",
  "light-plus",
  "solarized-dark",
  "monokai",
];
export const TERMINAL_THEME_LABELS = {
  morpheus: "Morpheus",
  "dark-plus": "Dark+ (VS Code)",
  "light-plus": "Light+ (VS Code)",
  "solarized-dark": "Solarized Dark",
  monokai: "Monokai",
};
export const TERMINAL_THEME_INFO = {
  morpheus: { label: "Morpheus", family: "Local", bg: "#080c0d", accent: "#4fe3c1" },
  "dark-plus": { label: "Dark+", family: "VS Code", bg: "#1e1e1e", accent: "#4ec9b0" },
  "light-plus": { label: "Light+", family: "VS Code", bg: "#ffffff", accent: "#007acc" },
  "solarized-dark": { label: "Solarized", family: "Dark", bg: "#002b36", accent: "#2aa198" },
  monokai: { label: "Monokai", family: "Classic", bg: "#272822", accent: "#a6e22e" },
};

const VERSION = 1;
const MAX_PINS = 120;
const MAX_NOTES = 240;
const MAX_TASKS = 400;
const MAX_VISITS = 80;
const MAX_WALLPAPER_LENGTH = 3_500_000;

const listeners = new Set();

function makeId() {
  if (globalThis.crypto && typeof globalThis.crypto.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function text(value, maxLength) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function safeUrl(value) {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.href;
  } catch {
    return null;
  }
}

function timestamp(value, fallback = Date.now()) {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : fallback;
}

function defaultState() {
  return {
    version: VERSION,
    name: "My workspace",
    skin: "original",
    theme: "paper",
    terminalTheme: "morpheus",
    wallpaper: "",
    pins: [],
    notes: [],
    tasks: [],
    visits: [],
  };
}

function normalizePin(raw) {
  if (!raw || typeof raw !== "object") return null;
  const url = safeUrl(raw.url);
  const title = text(raw.title, 100);
  if (!url || !title) return null;
  return {
    id: text(raw.id, 80) || makeId(),
    title,
    url,
    time: timestamp(raw.time),
  };
}

function normalizeNote(raw) {
  if (!raw || typeof raw !== "object") return null;
  const title = text(raw.title, 100);
  if (!title) return null;
  return {
    id: text(raw.id, 80) || makeId(),
    title,
    body: text(raw.body, 12_000),
    time: timestamp(raw.time),
  };
}

function normalizeTask(raw) {
  if (!raw || typeof raw !== "object") return null;
  const title = text(raw.title, 300);
  if (!title) return null;
  return {
    id: text(raw.id, 80) || makeId(),
    title,
    done: Boolean(raw.done),
    time: timestamp(raw.time),
  };
}

function normalizeVisit(raw) {
  if (!raw || typeof raw !== "object") return null;
  const url = safeUrl(raw.url);
  const title = text(raw.title, 100);
  if (!url || !title) return null;
  return {
    id: text(raw.id, 80) || makeId(),
    pinId: text(raw.pinId, 80) || null,
    title,
    url,
    time: timestamp(raw.time),
  };
}

function uniqueBy(items, key) {
  const seen = new Set();
  return items.filter((item) => {
    const value = item[key];
    if (seen.has(value)) return false;
    seen.add(value);
    return true;
  });
}

function normalize(raw) {
  const source = raw && typeof raw === "object" ? raw : {};
  const wallpaper =
    typeof source.wallpaper === "string" &&
    source.wallpaper.startsWith("data:image/") &&
    source.wallpaper.length <= MAX_WALLPAPER_LENGTH
      ? source.wallpaper
      : "";

  return {
    version: VERSION,
    name: text(source.name, 64) || "My workspace",
    skin: SKINS.includes(source.skin) ? source.skin : "original",
    theme: THEMES.includes(source.theme) ? source.theme : "paper",
    terminalTheme: TERMINAL_THEMES.includes(source.terminalTheme)
      ? source.terminalTheme
      : "morpheus",
    wallpaper,
    pins: uniqueBy(
      (Array.isArray(source.pins) ? source.pins : []).map(normalizePin).filter(Boolean),
      "url",
    ).slice(0, MAX_PINS),
    notes: uniqueBy(
      (Array.isArray(source.notes) ? source.notes : []).map(normalizeNote).filter(Boolean),
      "id",
    ).slice(0, MAX_NOTES),
    tasks: uniqueBy(
      (Array.isArray(source.tasks) ? source.tasks : []).map(normalizeTask).filter(Boolean),
      "id",
    ).slice(0, MAX_TASKS),
    visits: uniqueBy(
      (Array.isArray(source.visits) ? source.visits : []).map(normalizeVisit).filter(Boolean),
      "id",
    )
      .sort((a, b) => b.time - a.time)
      .slice(0, MAX_VISITS),
  };
}

function readStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    return normalize(JSON.parse(raw));
  } catch {
    return defaultState();
  }
}

let state = readStorage();

function emit() {
  for (const listener of listeners) {
    try {
      listener(state);
    } catch (error) {
      console.error("Workspace listener failed.", error);
    }
  }
}

function commit(next) {
  const clean = normalize(next);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
  } catch {
    return {
      ok: false,
      error:
        "This browser could not save the change. Storage may be full or blocked for this site.",
    };
  }
  state = clean;
  emit();
  return { ok: true };
}

function update(mutator) {
  const draft = JSON.parse(JSON.stringify(state));
  mutator(draft);
  return commit(draft);
}

export function getState() {
  return state;
}

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function reloadFromStorage() {
  state = readStorage();
  emit();
}

/* ── Workspace ─────────────────────────────────────────────── */

export function renameWorkspace(name) {
  const clean = text(name, 64);
  if (!clean) return { ok: false, error: "Enter a name for this workspace." };
  return update((draft) => {
    draft.name = clean;
  });
}

export function setSkin(skin) {
  if (!SKINS.includes(skin)) return { ok: false, error: "Choose a known workspace skin." };
  return update((draft) => {
    draft.skin = skin;
  });
}

export function setTheme(theme) {
  if (!THEMES.includes(theme)) return { ok: false, error: "Choose a known theme." };
  return update((draft) => {
    draft.theme = theme;
  });
}

export function setTerminalTheme(theme) {
  if (!TERMINAL_THEMES.includes(theme)) {
    return { ok: false, error: "Choose a known terminal palette." };
  }
  return update((draft) => {
    draft.terminalTheme = theme;
  });
}

export function setWallpaper(dataUrl) {
  if (dataUrl && !dataUrl.startsWith("data:image/")) {
    return { ok: false, error: "The wallpaper must be an image from this device." };
  }
  if (dataUrl && dataUrl.length > MAX_WALLPAPER_LENGTH) {
    return { ok: false, error: "That wallpaper is too large for this browser's storage." };
  }
  return update((draft) => {
    draft.wallpaper = dataUrl || "";
  });
}

/* ── Pins ──────────────────────────────────────────────────── */

export function upsertPin(title, url) {
  const cleanTitle = text(title, 100);
  const cleanUrl = safeUrl(url);
  if (!cleanTitle) return { ok: false, error: "Enter a name for this tool." };
  if (!cleanUrl) return { ok: false, error: "Enter a full website address starting with https://" };

  const existing = state.pins.find((pin) => pin.url === cleanUrl);
  const result = update((draft) => {
    const found = draft.pins.find((pin) => pin.url === cleanUrl);
    if (found) {
      found.title = cleanTitle;
      found.time = Date.now();
      return;
    }
    draft.pins.unshift({
      id: makeId(),
      title: cleanTitle,
      url: cleanUrl,
      time: Date.now(),
    });
  });
  return { ...result, updated: Boolean(existing) };
}

export function removePin(id) {
  return update((draft) => {
    draft.pins = draft.pins.filter((pin) => pin.id !== id);
  });
}

function recordVisitUrl(title, url, pinId = null) {
  const cleanUrl = safeUrl(url);
  const cleanTitle = text(title, 100);
  if (!cleanUrl || !cleanTitle) return { ok: false, error: "That tool link is no longer valid." };
  return update((draft) => {
    draft.visits.unshift({
      id: makeId(),
      pinId,
      title: cleanTitle,
      url: cleanUrl,
      time: Date.now(),
    });
    draft.visits = draft.visits.slice(0, MAX_VISITS);
  });
}

export function recordPinVisit(pinId) {
  const pin = state.pins.find((item) => item.id === pinId);
  if (!pin) return { ok: false, error: "That pinned tool is no longer on this desk." };
  return recordVisitUrl(pin.title, pin.url, pin.id);
}

export function recordExternalVisit(visit) {
  return recordVisitUrl(visit.title, visit.url, visit.pinId || null);
}

/* ── Notes ─────────────────────────────────────────────────── */

export function saveNote({ id, title, body }) {
  const cleanTitle = text(title, 100);
  if (!cleanTitle) return { ok: false, error: "Give this note a title." };
  const cleanBody = text(body, 12_000);
  return update((draft) => {
    const existing = id ? draft.notes.find((note) => note.id === id) : null;
    if (existing) {
      existing.title = cleanTitle;
      existing.body = cleanBody;
      existing.time = Date.now();
      return;
    }
    draft.notes.unshift({
      id: id || makeId(),
      title: cleanTitle,
      body: cleanBody,
      time: Date.now(),
    });
  });
}

export function removeNote(id) {
  return update((draft) => {
    draft.notes = draft.notes.filter((note) => note.id !== id);
  });
}

/* ── Tasks ─────────────────────────────────────────────────── */

export function addTask(title) {
  const clean = text(title, 300);
  if (!clean) return { ok: false, error: "Write the to-do first." };
  return update((draft) => {
    draft.tasks.unshift({
      id: makeId(),
      title: clean,
      done: false,
      time: Date.now(),
    });
  });
}

export function toggleTask(id) {
  return update((draft) => {
    const task = draft.tasks.find((item) => item.id === id);
    if (task) task.done = !task.done;
  });
}

export function removeTask(id) {
  return update((draft) => {
    draft.tasks = draft.tasks.filter((task) => task.id !== id);
  });
}

/* ── Selectors ─────────────────────────────────────────────── */

export function getStats(source = state) {
  const openTasks = source.tasks.filter((task) => !task.done).length;
  return {
    pins: source.pins.length,
    notes: source.notes.length,
    tasks: source.tasks.length,
    openTasks,
    doneTasks: source.tasks.length - openTasks,
    visits: source.visits.length,
  };
}

export function getRecent(source = state, limit = 8) {
  const notes = source.notes.map((note) => ({
    kind: "note",
    id: note.id,
    title: note.title,
    time: note.time,
    note,
  }));
  const visits = source.visits.map((visit) => ({
    kind: "visit",
    id: visit.id,
    title: visit.title,
    url: visit.url,
    time: visit.time,
    visit,
  }));
  return [...notes, ...visits].sort((a, b) => b.time - a.time).slice(0, limit);
}

export function getSortedTasks(source = state) {
  return [...source.tasks].sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    return b.time - a.time;
  });
}

export function getLastActivity(source = state) {
  const times = [
    ...source.notes.map((note) => note.time),
    ...source.visits.map((visit) => visit.time),
    ...source.pins.map((pin) => pin.time),
    ...source.tasks.map((task) => task.time),
  ];
  return times.length ? Math.max(...times) : null;
}
