/** Game-menu skin: a gothic action menu over the same local workspace. */

import {
  getLastActivity,
  getRecent,
  getSortedTasks,
  getStats,
} from "../store.js";
import * as actions from "../actions.js";
import {
  button,
  el,
  formatDate,
  homeLink,
  hostname,
  shortExcerpt,
  timeAgo,
} from "../ui.js";

const SECTIONS = [
  { id: "desk", no: "01", title: "The Desk", sub: "Overview" },
  { id: "pins", no: "02", title: "Pinned tools", sub: "Arsenal" },
  { id: "recent", no: "03", title: "Recent work", sub: "Chronicle" },
  { id: "notes", no: "04", title: "Notes", sub: "Grimoire" },
  { id: "tasks", no: "05", title: "To-dos", sub: "Ordeals" },
  { id: "system", no: "06", title: "System", sub: "Local settings" },
];

function pad(value) {
  return String(value).padStart(2, "0");
}

function gameButton(label, onClick, variant = "") {
  return button(label, { class: `game-button${variant ? ` game-button--${variant}` : ""}` }, onClick);
}

function emptyState(message, actionLabel, onAction) {
  const node = el("div", { class: "game-empty" }, el("p", { text: message }));
  if (actionLabel) node.append(gameButton(actionLabel, onAction, "small"));
  return node;
}

function statBlock(value, label) {
  return el(
    "div",
    { class: "game-stat" },
    el("span", { class: "game-stat__value", text: pad(value) }),
    el("span", { class: "game-stat__label", text: label }),
  );
}

function pinRow(pin, index, compact = false) {
  return el(
    "div",
    { class: `game-pin${compact ? " game-pin--compact" : ""}` },
    el("span", { class: "game-pin__no", text: pad(index + 1) }),
    el(
      "div",
      { class: "game-pin__copy" },
      el("p", { class: "game-pin__title", text: pin.title }),
      el("p", { class: "game-pin__meta", text: hostname(pin.url) }),
    ),
    el(
      "div",
      { class: "game-pin__actions" },
      gameButton("Open", () => actions.openPin(pin), "small"),
      compact
        ? null
        : gameButton("Remove", () => actions.unpinToolDialog(pin), "small ghost"),
    ),
  );
}

function recentRow(item) {
  const isNote = item.kind === "note";
  return el(
    "div",
    { class: "game-log" },
    el("span", { class: `game-log__kind game-log__kind--${item.kind}`, text: isNote ? "Note" : "Open" }),
    el(
      "button",
      {
        class: "game-log__title",
        type: "button",
        onclick: () => (isNote ? actions.noteDialog(item.note) : actions.openVisit(item.visit)),
      },
      item.title,
    ),
    el("span", { class: "game-log__time", text: timeAgo(item.time) }),
  );
}

function noteCard(note) {
  return el(
    "article",
    { class: "game-note" },
    el(
      "div",
      { class: "game-note__head" },
      el("p", { class: "game-note__date", text: formatDate(note.time) }),
      el("span", { class: "game-note__mark", "aria-hidden": "true", text: "◆" }),
    ),
    el("h3", { class: "game-note__title", text: note.title }),
    note.body
      ? el("p", { class: "game-note__body", text: shortExcerpt(note.body, 190) })
      : el("p", { class: "game-note__body game-note__body--empty", text: "No inscription yet." }),
    el(
      "div",
      { class: "game-note__actions" },
      gameButton("Read / edit", () => actions.noteDialog(note), "small"),
      gameButton("Delete", () => actions.deleteNoteDialog(note), "small ghost"),
    ),
  );
}

function taskRow(task) {
  const checkbox = el("input", {
    type: "checkbox",
    checked: task.done,
    "data-focus-key": `game-task-${task.id}`,
    "aria-label": `Mark ${task.title} ${task.done ? "not done" : "done"}`,
    onchange: () => actions.toggleTaskAction(task.id),
  });
  return el(
    "div",
    { class: `game-task${task.done ? " is-done" : ""}` },
    el("label", { class: "game-task__label" }, checkbox, el("span", { text: task.title })),
    button(
      "×",
      {
        class: "game-task__delete",
        type: "button",
        "aria-label": `Delete to-do ${task.title}`,
        onclick: () => actions.deleteTaskDialog(task),
      },
    ),
  );
}

function taskForm(idPrefix) {
  const input = el("input", {
    class: "game-input",
    type: "text",
    maxLength: 300,
    placeholder: "Name the next ordeal…",
    "aria-label": "New to-do",
    "data-focus-key": `${idPrefix}-task-new`,
    required: true,
  });
  return el(
    "form",
    {
      class: "game-task-form",
      onsubmit: (event) => {
        event.preventDefault();
        const value = input.value.trim();
        if (!value) return;
        const result = actions.quickAddTask(value);
        if (result.ok) input.value = "";
      },
    },
    input,
    button("Add", { class: "game-button", type: "submit" }),
  );
}

function detailHeader(section) {
  return el(
    "header",
    { class: "game-detail__head" },
    el(
      "div",
      { class: "game-detail__headtop" },
      el(
        "div",
        { class: "game-detail__kicker" },
        el("span", { text: `Section ${section.no}` }),
        el("span", { class: "game-detail__diamond", "aria-hidden": "true", text: "◆" }),
        el("span", { text: section.sub }),
      ),
      el(
        "span",
        { class: "game-detail__seal", "aria-hidden": "true" },
        el("span", { text: section.no }),
        el("i"),
      ),
    ),
    el("h1", { class: "game-detail__title", text: section.title }),
    el("span", { class: "game-detail__rule", "aria-hidden": "true" }),
  );
}

function renderDesk(state, stats, recent, go) {
  const latestNote = [...state.notes].sort((a, b) => b.time - a.time)[0];
  const openTasks = getSortedTasks(state).filter((task) => !task.done);
  const topPins = state.pins.slice(0, 3);

  return el(
    "div",
    { class: "game-desk" },
    el(
      "div",
      { class: "game-desk__intro" },
      el("p", { class: "game-kicker", text: "Local session · no cloud" }),
      el("h2", { class: "game-workspace", text: state.name }),
      el("p", {
        class: "game-copy",
        text:
          "A private chamber for the tools, notes, and oaths you return to. Every record stays in this browser.",
      }),
      el(
        "div",
        { class: "game-actions" },
        gameButton("Pin a tool", actions.pinToolDialog),
        gameButton("Rename", actions.renameWorkspaceDialog, "ghost"),
        gameButton("Appearance", actions.appearanceDialog, "ghost"),
      ),
    ),
    el(
      "div",
      { class: "game-stats" },
      statBlock(stats.pins, "Pinned tools"),
      statBlock(stats.notes, "Notes"),
      statBlock(stats.openTasks, "Open to-dos"),
      statBlock(stats.visits, "Recorded opens"),
    ),
    el(
      "div",
      { class: "game-desk__split" },
      el(
        "section",
        { class: "game-block", "aria-labelledby": "game-quickdraw" },
        el(
          "div",
          { class: "game-block__head" },
          el("h3", { id: "game-quickdraw", text: "Quick draw" }),
          gameButton("All pins", () => go("pins"), "small ghost"),
        ),
        topPins.length
          ? el("div", { class: "game-pin-list" }, ...topPins.map((pin, index) => pinRow(pin, index, true)))
          : emptyState("No tools pinned yet.", "Pin the first", actions.pinToolDialog),
      ),
      el(
        "section",
        { class: "game-block", "aria-labelledby": "game-recent-mini" },
        el(
          "div",
          { class: "game-block__head" },
          el("h3", { id: "game-recent-mini", text: "Chronicle" }),
          el("span", { class: "game-block__meta", text: getLastActivity(state) ? timeAgo(getLastActivity(state)) : "Empty" }),
        ),
        recent.length
          ? el("div", { class: "game-log-list" }, ...recent.slice(0, 4).map(recentRow))
          : emptyState("Your recent work will be recorded here."),
      ),
    ),
    el(
      "div",
      { class: "game-desk__split" },
      el(
        "section",
        { class: "game-block", "aria-labelledby": "game-note-mini" },
        el(
          "div",
          { class: "game-block__head" },
          el("h3", { id: "game-note-mini", text: "Latest inscription" }),
          gameButton("Notes", () => go("notes"), "small ghost"),
        ),
        latestNote
          ? el(
              "div",
              { class: "game-mini-note" },
              el("p", { class: "game-mini-note__title", text: latestNote.title }),
              el("p", { class: "game-mini-note__body", text: shortExcerpt(latestNote.body, 180) || "No body." }),
            )
          : emptyState("No notes kept yet.", "Write a note", () => actions.noteDialog()),
      ),
      el(
        "section",
        { class: "game-block", "aria-labelledby": "game-task-mini" },
        el(
          "div",
          { class: "game-block__head" },
          el("h3", { id: "game-task-mini", text: "Ordeals" }),
          gameButton("All to-dos", () => go("tasks"), "small ghost"),
        ),
        openTasks.length
          ? el(
              "ul",
              { class: "game-task-mini" },
              ...openTasks.slice(0, 4).map((task) =>
                el("li", { text: task.title }),
              ),
            )
          : emptyState("No open ordeals."),
      ),
    ),
  );
}

function renderPins(state) {
  return el(
    "div",
    { class: "game-section" },
    el(
      "div",
      { class: "game-section__bar" },
      el("p", { class: "game-section__note", text: `${state.pins.length} pinned ${state.pins.length === 1 ? "tool" : "tools"}` }),
      gameButton("Pin a tool", actions.pinToolDialog),
    ),
    state.pins.length
      ? el("div", { class: "game-pin-list game-pin-list--full" }, ...state.pins.map((pin, index) => pinRow(pin, index)))
      : emptyState("The arsenal is empty. Pin a browser tool you trust.", "Pin the first tool", actions.pinToolDialog),
  );
}

function renderRecent(state) {
  const recent = getRecent(state, 12);
  return el(
    "div",
    { class: "game-section" },
    el(
      "div",
      { class: "game-section__bar" },
      el("p", { class: "game-section__note", text: "Recorded on this device only" }),
    ),
    recent.length
      ? el("div", { class: "game-log-list game-log-list--full" }, ...recent.map(recentRow))
      : emptyState("No work recorded yet. Edit a note or open a pinned tool."),
  );
}

function renderNotes(state) {
  const notes = [...state.notes].sort((a, b) => b.time - a.time);
  return el(
    "div",
    { class: "game-section" },
    el(
      "div",
      { class: "game-section__bar" },
      el("p", { class: "game-section__note", text: `${notes.length} ${notes.length === 1 ? "inscription" : "inscriptions"}` }),
      gameButton("Add note", () => actions.noteDialog()),
    ),
    notes.length
      ? el("div", { class: "game-note-grid" }, ...notes.map(noteCard))
      : emptyState("The grimoire is blank. Keep an idea or a reminder.", "Write the first note", () => actions.noteDialog()),
  );
}

function renderTasks(state) {
  const tasks = getSortedTasks(state);
  return el(
    "div",
    { class: "game-section" },
    taskForm("game"),
    tasks.length
      ? el("div", { class: "game-task-list" }, ...tasks.map(taskRow))
      : emptyState("No ordeals remain. Add the next small step above."),
  );
}

function renderSystem(state) {
  return el(
    "div",
    { class: "game-section game-system" },
    el(
      "div",
      { class: "game-system__grid" },
      el(
        "section",
        { class: "game-system__card" },
        el("p", { class: "game-system__label", text: "Identity" }),
        el("p", { class: "game-system__value", text: state.name }),
        el("p", { class: "game-system__note", text: "The name shown on every skin." }),
        gameButton("Rename workspace", actions.renameWorkspaceDialog, "small"),
      ),
      el(
        "section",
        { class: "game-system__card" },
        el("p", { class: "game-system__label", text: "Appearance" }),
        el("p", { class: "game-system__value", text: "Theme & wallpaper" }),
        el("p", { class: "game-system__note", text: "Stored in this browser profile." }),
        gameButton("Open appearance", actions.appearanceDialog, "small"),
      ),
      el(
        "section",
        { class: "game-system__card" },
        el("p", { class: "game-system__label", text: "Storage" }),
        el("p", { class: "game-system__value", text: "This browser only" }),
        el("p", { class: "game-system__note", text: "Clearing site data removes this workspace." }),
        el("span", { class: "game-system__status", text: "No account · No sync" }),
      ),
      el(
        "section",
        { class: "game-system__card" },
        el("p", { class: "game-system__label", text: "Interface" }),
        el("p", { class: "game-system__value", text: "Choose a skin" }),
        el("p", { class: "game-system__note", text: "All three skins share this workspace." }),
        el(
          "div",
          { class: "game-system__skins" },
          gameButton("Original", () => actions.switchSkin("original"), "small ghost"),
          gameButton("Game menu", () => actions.switchSkin("game"), "small"),
          gameButton("Terminal", () => actions.switchSkin("terminal"), "small ghost"),
        ),
      ),
    ),
  );
}

export function renderGame(root, { state, ui, render }) {
  const stats = getStats(state);
  const recent = getRecent(state, 8);
  const current = SECTIONS.some((section) => section.id === ui.gameSection)
    ? ui.gameSection
    : "desk";
  ui.gameSection = current;
  const section = SECTIONS.find((item) => item.id === current);
  const isBoot = !ui.gameBooted;
  const swapping = ui.gameTransition;
  ui.gameBooted = true;
  ui.gameTransition = false;

  const clock = el("time", { class: "game-clock__time" });
  const date = el("span", { class: "game-clock__date" });
  const updateClock = () => {
    const now = new Date();
    clock.textContent = now.toLocaleTimeString(undefined, {
      hour: "2-digit",
      minute: "2-digit",
    });
    date.textContent = now.toLocaleDateString(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
  };
  updateClock();

  const sigil = el(
    "span",
    { class: "game-sigil", "aria-hidden": "true" },
    el("span", { text: "M" }),
  );

  const skinSwitch = el(
    "div",
    { class: "game-skins", role: "group", "aria-label": "Workspace skin" },
    ...["original", "game", "terminal"].map((skin) =>
      el(
        "button",
        {
          type: "button",
          class: `game-skins__option${skin === "game" ? " is-current" : ""}`,
          "aria-pressed": skin === "game" ? "true" : "false",
          "data-focus-key": `game-skin-${skin}`,
          onclick: () => actions.switchSkin(skin),
        },
        skin === "game" ? "◆ " : "",
        skin === "original" ? "Original" : skin === "game" ? "Game" : "Terminal",
      ),
    ),
  );

  const top = el(
    "header",
    { class: "game-top" },
    el(
      "div",
      { class: "game-brand" },
      sigil,
      el(
        "div",
        { class: "game-brand__copy" },
        el("p", { class: "game-brand__name", text: "Morpheus" }),
        el("p", { class: "game-brand__sub", text: "Night desk · local session" }),
      ),
    ),
    el(
      "div",
      { class: "game-top__right" },
      homeLink("game-skins__option"),
      el(
        "div",
        { class: "game-clock", "aria-label": "Local date and time" },
        clock,
        date,
      ),
      el(
        "span",
        { class: "game-live" },
        el("i", { "aria-hidden": "true" }),
        "Local",
      ),
      skinSwitch,
    ),
  );

  const menu = el(
    "nav",
    { class: "game-menu", "aria-label": "Workspace sections" },
    el(
      "div",
      { class: "game-menu__label" },
      el("span", { text: "Choose your ground" }),
      el("span", { class: "game-menu__count", text: `${section.no} / 06` }),
    ),
    ...SECTIONS.map((item) =>
      el(
        "button",
        {
          type: "button",
          class: "game-menu__item",
          "aria-current": item.id === current ? "true" : undefined,
          "aria-controls": "game-detail",
          "data-focus-key": `game-nav-${item.id}`,
          onclick: () => {
            if (item.id !== current) ui.gameTransition = true;
            ui.gameSection = item.id;
            ui.gameFocus = item.id;
            render();
          },
        },
        el("span", { class: "game-menu__no", text: item.no }),
        el(
          "span",
          { class: "game-menu__copy" },
          el("span", { class: "game-menu__title", text: item.title }),
          el("span", { class: "game-menu__sub", text: item.sub }),
        ),
        el("span", { class: "game-menu__mark", "aria-hidden": "true", text: "◆" }),
      ),
    ),
    el(
      "p",
      { class: "game-menu__foot" },
      el("span", { text: "↑ ↓ Navigate" }),
      el("span", { text: "1–6 Jump" }),
    ),
  );

  const go = (id) => {
    if (id !== current) ui.gameTransition = true;
    ui.gameSection = id;
    ui.gameFocus = id;
    render();
  };

  let body;
  if (current === "pins") body = renderPins(state);
  else if (current === "recent") body = renderRecent(state);
  else if (current === "notes") body = renderNotes(state);
  else if (current === "tasks") body = renderTasks(state);
  else if (current === "system") body = renderSystem(state);
  else body = renderDesk(state, stats, recent, go);

  const detail = el(
    "section",
    {
      class: `game-detail${swapping ? " is-swapping" : ""}`,
      id: "game-detail",
      "aria-live": "polite",
    },
    el("span", { class: "game-detail__wipe", "aria-hidden": "true" }),
    el(
      "div",
      { class: "game-detail__decor", "aria-hidden": "true" },
      el("span", { class: "game-detail__watermark", text: "M" }),
      el("span", { class: "game-detail__ghost", text: section.sub }),
    ),
    detailHeader(section),
    el("div", { class: `game-detail__body${swapping ? " is-enter" : ""}` }, body),
  );

  const main = el("main", { class: "game-main" }, menu, detail);

  const footer = el(
    "footer",
    { class: "game-foot" },
    el(
      "p",
      { class: "game-foot__hints" },
      el("kbd", { text: "↑" }),
      el("kbd", { text: "↓" }),
      " Navigate",
      el("span", { class: "game-foot__sep", text: "·" }),
      el("kbd", { text: "Enter" }),
      " Select",
      el("span", { class: "game-foot__sep", text: "·" }),
      el("kbd", { text: "1–6" }),
      " Jump",
    ),
    el("p", { class: "game-foot__brand", text: "Morpheus // local only" }),
  );

  const shell = el(
    "div",
    {
      class: `game-shell${isBoot ? " is-boot" : ""}`,
      dataset: { section: current },
    },
    el("div", { class: "game-backdrop", "aria-hidden": "true" }),
    el(
      "div",
      { class: "game-fx", "aria-hidden": "true" },
      el("span", { class: "game-fx__ring" }),
      el("span", { class: "game-fx__ring game-fx__ring--inner" }),
      el("span", { class: "game-fx__beam" }),
      el("span", { class: "game-fx__embers" }),
      el("span", { class: "game-fx__scan" }),
    ),
    top,
    main,
    footer,
  );

  root.replaceChildren(shell);

  if (ui.gameFocus) {
    const target = menu.querySelector(
      `[data-focus-key="game-nav-${ui.gameFocus}"]`,
    );
    ui.gameFocus = null;
    if (target) window.requestAnimationFrame(() => target.focus({ preventScroll: true }));
  }

  const onKeyDown = (event) => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    if (document.getElementById("dialog")?.open) return;
    const target = event.target;
    const tag = target?.tagName;
    if (["INPUT", "TEXTAREA", "SELECT"].includes(tag) || target?.isContentEditable) return;

    const buttons = [...menu.querySelectorAll(".game-menu__item")];
    const index = buttons.indexOf(document.activeElement);

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      let next;
      if (event.key === "ArrowDown") next = index < 0 ? 0 : (index + 1) % buttons.length;
      else next = index <= 0 ? buttons.length - 1 : index - 1;
      buttons[next]?.focus();
      return;
    }

    if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      buttons[event.key === "Home" ? 0 : buttons.length - 1]?.focus();
      return;
    }

    if (/^[1-6]$/.test(event.key)) {
      const destination = SECTIONS[Number(event.key) - 1];
      if (destination) {
        event.preventDefault();
        if (destination.id !== current) ui.gameTransition = true;
        ui.gameSection = destination.id;
        ui.gameFocus = destination.id;
        render();
      }
    }
  };

  window.addEventListener("keydown", onKeyDown);
  const timer = window.setInterval(updateClock, 30_000);

  return () => {
    window.removeEventListener("keydown", onKeyDown);
    window.clearInterval(timer);
  };
}
