/** Terminal skin: an IDE-like workspace with a working local shell. */

import {
  getRecent,
  getSortedTasks,
  getStats,
  TERMINAL_THEME_INFO,
} from "../store.js";
import * as actions from "../actions.js";
import { executeCommand } from "../terminal-commands.js";
import {
  button,
  el,
  formatDate,
  homeLink,
  hostname,
  shortExcerpt,
  slugify,
  timeAgo,
} from "../ui.js";

const VIEWS = [
  { id: "desk", label: "desk.md" },
  { id: "pins", label: "pins/" },
  { id: "recent", label: "recent.log" },
  { id: "notes", label: "notes/" },
  { id: "tasks", label: "todo.txt" },
];

function pad(value) {
  return String(value).padStart(2, "0");
}

function termButton(label, onClick, variant = "") {
  return button(
    label,
    { class: `term-button${variant ? ` term-button--${variant}` : ""}` },
    onClick,
  );
}

function paletteSwatch(themeId) {
  const info = TERMINAL_THEME_INFO[themeId] || TERMINAL_THEME_INFO.morpheus;
  return el("span", {
    class: "term-palette__swatch",
    "aria-hidden": "true",
    style: `--sw-bg:${info.bg};--sw-accent:${info.accent}`,
  });
}

function emptyState(message, hint, actionLabel, onAction) {
  const node = el(
    "div",
    { class: "term-empty" },
    el("p", { class: "term-empty__message", text: message }),
  );
  if (hint) node.append(el("p", { class: "term-empty__hint", text: hint }));
  if (actionLabel) node.append(termButton(actionLabel, onAction));
  return node;
}

function codeBlock(lines) {
  return el(
    "div",
    { class: "term-code" },
    ...lines.map((line, index) =>
      el(
        "div",
        { class: `term-code__line${line.tone ? ` term-code__line--${line.tone}` : ""}` },
        el("span", { class: "term-code__no", "aria-hidden": "true", text: pad(index + 1) }),
        el("span", { class: "term-code__text", text: line.text || " " }),
      ),
    ),
  );
}

function viewHead(kicker, title, subtitle, actionsList = []) {
  return el(
    "header",
    { class: "term-view-head" },
    el(
      "div",
      { class: "term-view-head__copy" },
      el("p", { class: "term-kicker", text: kicker }),
      el("h1", { class: "term-view-title", text: title }),
      subtitle ? el("p", { class: "term-view-sub", text: subtitle }) : null,
    ),
    actionsList.length
      ? el("div", { class: "term-view-actions" }, ...actionsList)
      : null,
  );
}

function pinRow(pin, index) {
  return el(
    "div",
    { class: "term-row" },
    el("span", { class: "term-row__idx", text: pad(index + 1) }),
    el(
      "div",
      { class: "term-row__main" },
      el("span", { class: "term-row__title", text: pin.title }),
      el("span", { class: "term-row__meta", text: hostname(pin.url) }),
    ),
    el(
      "div",
      { class: "term-row__actions" },
      termButton("open", () => actions.openPin(pin), "inline"),
      termButton("unpin", () => actions.unpinToolDialog(pin), "inline danger"),
    ),
  );
}

function recentRow(item) {
  const isNote = item.kind === "note";
  return el(
    "div",
    { class: "term-row term-row--log" },
    el("span", { class: `term-tag term-tag--${item.kind}`, text: isNote ? "note" : "open" }),
    el(
      "div",
      { class: "term-row__main" },
      el(
        "button",
        {
          type: "button",
          class: "term-row__title term-row__title--button",
          onclick: () => (isNote ? actions.noteDialog(item.note) : actions.openVisit(item.visit)),
        },
        item.title,
      ),
      el("span", { class: "term-row__meta", text: timeAgo(item.time) }),
    ),
    el(
      "div",
      { class: "term-row__actions" },
      termButton(isNote ? "edit" : "reopen", () =>
        isNote ? actions.noteDialog(item.note) : actions.openVisit(item.visit), "inline"),
    ),
  );
}

function noteCard(note, index) {
  return el(
    "article",
    { class: "term-note" },
    el(
      "header",
      { class: "term-note__head" },
      el("span", { class: "term-note__file", text: `note-${pad(index + 1)}.md` }),
      el("span", { class: "term-note__time", text: formatDate(note.time) }),
    ),
    el("h2", { class: "term-note__title", text: note.title }),
    el("p", {
      class: `term-note__body${note.body ? "" : " term-note__body--empty"}`,
      text: note.body ? shortExcerpt(note.body, 190) : "No body yet.",
    }),
    el(
      "div",
      { class: "term-note__actions" },
      termButton("edit", () => actions.noteDialog(note), "inline"),
      termButton("delete", () => actions.deleteNoteDialog(note), "inline danger"),
    ),
  );
}

function taskRow(task) {
  const checkbox = el("input", {
    type: "checkbox",
    checked: task.done,
    "data-focus-key": `term-task-${task.id}`,
    "aria-label": `Mark ${task.title} ${task.done ? "not done" : "done"}`,
    onchange: () => actions.toggleTaskAction(task.id),
  });
  return el(
    "div",
    { class: `term-task${task.done ? " is-done" : ""}` },
    el("label", { class: "term-task__label" }, checkbox, el("span", { text: task.title })),
    button(
      "del",
      {
        class: "term-button term-button--inline term-button--danger",
        type: "button",
        "aria-label": `Delete to-do ${task.title}`,
        onclick: () => actions.deleteTaskDialog(task),
      },
    ),
  );
}

function taskComposer() {
  const input = el("input", {
    class: "term-input",
    type: "text",
    maxLength: 300,
    placeholder: "add a to-do and press Enter…",
    "aria-label": "New to-do",
    "data-focus-key": "term-task-new",
    required: true,
  });
  return el(
    "form",
    {
      class: "term-task-form",
      onsubmit: (event) => {
        event.preventDefault();
        const value = input.value.trim();
        if (!value) return;
        const result = actions.quickAddTask(value);
        if (result.ok) input.value = "";
      },
    },
    el("span", { class: "term-task-form__prompt", "aria-hidden": "true", text: "$" }),
    input,
    button("add", { class: "term-button", type: "submit" }),
  );
}

export function renderTerminal(root, { state, ui, render }) {
  const slug = slugify(state.name);
  const stats = getStats(state);
  const recent = getRecent(state, 12);
  const tasks = getSortedTasks(state);
  const notes = [...state.notes].sort((a, b) => b.time - a.time);
  const currentView = VIEWS.some((view) => view.id === ui.terminalView)
    ? ui.terminalView
    : "desk";
  const viewChanged = Boolean(ui.terminalLastView) && ui.terminalLastView !== currentView;
  ui.terminalLastView = currentView;
  ui.terminalView = currentView;

  if (!ui.terminalLog.length) {
    ui.terminalLog = [
      {
        type: "output",
        lines: [
          { text: "MORPHEUS WORKSPACE  v1.0", tone: "accent" },
          { text: "local-first session · no account · no sync", tone: "muted" },
          { text: `mounted “${state.name}” at ~/${slug}`, tone: "muted" },
          { text: "type `help` to list commands", tone: "muted" },
        ],
      },
    ];
  }

  let sidebar;
  let scrim;
  let themeMenu = null;

  function closeSidebar() {
    ui.terminalSidebarOpen = false;
    sidebar?.classList.remove("is-open");
    if (scrim) scrim.hidden = true;
  }

  function setSidebar(open) {
    ui.terminalSidebarOpen = open;
    sidebar?.classList.toggle("is-open", open);
    if (scrim) scrim.hidden = !open;
  }

  function openView(id, focusTab = true) {
    ui.terminalView = id;
    if (focusTab) ui.terminalFocusTab = id;
    closeSidebar();
    render();
  }

  const treeItem = (label, meta, onClick, extraClass = "") =>
    el(
      "button",
      {
        type: "button",
        class: `term-tree__item${extraClass ? ` ${extraClass}` : ""}`,
        title: meta,
        onclick: onClick,
      },
      el("span", { class: "term-tree__item-name", text: label }),
      el("span", { class: "term-tree__item-meta", text: meta }),
    );

  const tree = el(
    "div",
    { class: "term-tree" },
    el(
      "button",
      {
        type: "button",
        class: "term-tree__root",
        onclick: () => openView("desk"),
      },
      el("span", { class: "term-tree__chevron", "aria-hidden": "true", text: "▾" }),
      el("span", { text: `~/${slug}` }),
    ),
    el(
      "div",
      { class: "term-tree__group" },
      el(
        "details",
        { class: "term-tree__details", open: true },
        el(
          "summary",
          { class: "term-tree__summary" },
          el("span", { class: "term-tree__chevron", "aria-hidden": "true", text: "▾" }),
          el("span", { text: "workspace/" }),
        ),
        el(
          "div",
          { class: "term-tree__items" },
          el(
            "button",
            {
              type: "button",
              class: `term-tree__view${currentView === "desk" ? " is-current" : ""}`,
              "data-focus-key": "term-tree-desk",
              onclick: () => openView("desk"),
            },
            "desk.md",
          ),
          el(
            "details",
            { class: "term-tree__sub", open: true },
            el(
              "summary",
              { class: "term-tree__summary term-tree__summary--sub" },
              el("span", { class: "term-tree__chevron", "aria-hidden": "true", text: "▾" }),
              el("span", { text: "pins/" }),
              el("span", { class: "term-tree__count", text: pad(stats.pins) }),
            ),
            el(
              "div",
              { class: "term-tree__items" },
              ...(state.pins.length
                ? state.pins.map((pin) =>
                    treeItem(pin.title, "↗", () => {
                      closeSidebar();
                      actions.openPin(pin);
                    }, "term-tree__item--pin"),
                  )
                : [el("p", { class: "term-tree__empty", text: "empty" })]),
            ),
          ),
          el(
            "details",
            { class: "term-tree__sub", open: true },
            el(
              "summary",
              { class: "term-tree__summary term-tree__summary--sub" },
              el("span", { class: "term-tree__chevron", "aria-hidden": "true", text: "▾" }),
              el("span", { text: "notes/" }),
              el("span", { class: "term-tree__count", text: pad(stats.notes) }),
            ),
            el(
              "div",
              { class: "term-tree__items" },
              ...(notes.length
                ? notes.map((note) =>
                    treeItem(note.title, ".md", () => {
                      closeSidebar();
                      actions.noteDialog(note);
                    }, "term-tree__item--note"),
                  )
                : [el("p", { class: "term-tree__empty", text: "empty" })]),
            ),
          ),
          el(
            "button",
            {
              type: "button",
              class: `term-tree__view${currentView === "recent" ? " is-current" : ""}`,
              "data-focus-key": "term-tree-recent",
              onclick: () => openView("recent"),
            },
            "recent.log",
          ),
          el(
            "button",
            {
              type: "button",
              class: `term-tree__view${currentView === "tasks" ? " is-current" : ""}`,
              "data-focus-key": "term-tree-tasks",
              onclick: () => openView("tasks"),
            },
            "todo.txt",
            el("span", { class: "term-tree__count", text: pad(stats.openTasks) }),
          ),
        ),
      ),
      el(
        "button",
        {
          type: "button",
          class: "term-tree__config",
          onclick: () => actions.appearanceDialog(),
        },
        el("span", { class: "term-tree__chevron", "aria-hidden": "true", text: "›" }),
        "morpheus.config",
      ),
    ),
  );

  const sidebarHead = el(
    "div",
    { class: "term-sidebar__head" },
    el("span", { text: "Explorer" }),
    button(
      "×",
      {
        class: "term-sidebar__close",
        type: "button",
        "aria-label": "Close file explorer",
        onclick: closeSidebar,
      },
    ),
  );

  sidebar = el(
    "aside",
    {
      class: `term-sidebar${ui.terminalSidebarOpen ? " is-open" : ""}`,
      id: "term-sidebar",
      "aria-label": "File explorer",
    },
    sidebarHead,
    el("div", { class: "term-sidebar__body" }, tree),
    el(
      "div",
      { class: "term-sidebar__foot" },
      el("span", { class: "term-live-dot", "aria-hidden": "true" }),
      el("span", { text: "local-only · UTF-8" }),
    ),
  );

  scrim = el("div", {
    class: "term-sidebar-scrim",
    hidden: !ui.terminalSidebarOpen,
    onclick: closeSidebar,
  });

  const currentPalette = TERMINAL_THEME_INFO[state.terminalTheme]
    ? state.terminalTheme
    : "morpheus";
  const paletteInfo = TERMINAL_THEME_INFO[currentPalette];

  const paletteToggle = el(
    "button",
    {
      type: "button",
      class: "term-palette__toggle",
      "data-focus-key": "term-palette-button",
      "aria-haspopup": "menu",
      "aria-expanded": ui.terminalThemeOpen ? "true" : "false",
      "aria-controls": "term-palette-menu",
      title: `Color theme: ${paletteInfo.label}`,
      onclick: () => {
        ui.terminalThemeOpen = !ui.terminalThemeOpen;
        ui.terminalFocusPalette = ui.terminalThemeOpen ? "first" : "toggle";
        render();
      },
    },
    paletteSwatch(currentPalette),
    el("span", { class: "term-palette__name", text: paletteInfo.label }),
    el("span", { class: "term-palette__caret", "aria-hidden": "true", text: "▾" }),
  );

  if (ui.terminalThemeOpen) {
    themeMenu = el(
      "div",
      {
        class: "term-palette__menu",
        id: "term-palette-menu",
        role: "menu",
        "aria-label": "Terminal color theme",
      },
      ...Object.entries(TERMINAL_THEME_INFO).map(([id, info]) =>
        el(
          "button",
          {
            type: "button",
            class: `term-palette__option${id === currentPalette ? " is-current" : ""}`,
            role: "menuitemradio",
            "aria-checked": id === currentPalette ? "true" : "false",
            onclick: () => {
              ui.terminalThemeOpen = false;
              ui.terminalFocusPalette = "toggle";
              actions.switchTerminalTheme(id);
            },
          },
          paletteSwatch(id),
          el(
            "span",
            { class: "term-palette__option-copy" },
            el("span", { text: info.label }),
            el("span", { class: "term-palette__option-family", text: info.family }),
          ),
          id === currentPalette
            ? el("span", { class: "term-palette__check", "aria-hidden": "true", text: "✓" })
            : null,
        ),
      ),
    );

    themeMenu.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        ui.terminalThemeOpen = false;
        ui.terminalFocusPalette = "toggle";
        render();
        return;
      }
      if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      const options = [...themeMenu.querySelectorAll(".term-palette__option")];
      const index = options.indexOf(document.activeElement);
      let next = index;
      if (event.key === "ArrowDown") next = index < 0 ? 0 : (index + 1) % options.length;
      else if (event.key === "ArrowUp") next = index <= 0 ? options.length - 1 : index - 1;
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = options.length - 1;
      options[next]?.focus();
    });
  }

  const palette = el(
    "div",
    { class: "term-palette" },
    paletteToggle,
    themeMenu,
  );

  const titlebar = el(
    "header",
    { class: "term-titlebar" },
    el(
      "div",
      { class: "term-titlebar__left" },
      homeLink("term-bar-button"),
      el(
        "span",
        { class: "term-dots", "aria-hidden": "true" },
        el("i", {}),
        el("i", {}),
        el("i", {}),
      ),
      el("span", { class: "term-titlebar__title", text: `morpheus@workspace:~/${slug}` }),
    ),
    el(
      "div",
      { class: "term-titlebar__right" },
      button(
        "Files",
        {
          class: "term-bar-button term-bar-button--files",
          type: "button",
          onclick: () => setSidebar(!ui.terminalSidebarOpen),
        },
      ),
      palette,
      button(
        "Appearance",
        {
          class: "term-bar-button",
          type: "button",
          onclick: actions.appearanceDialog,
        },
      ),
      el(
        "div",
        { class: "term-skins", role: "group", "aria-label": "Workspace skin" },
        ...["original", "game", "terminal"].map((skin) =>
          el(
            "button",
            {
              type: "button",
              class: `term-skins__option${skin === "terminal" ? " is-current" : ""}`,
              "aria-pressed": skin === "terminal" ? "true" : "false",
              "data-focus-key": `term-skin-${skin}`,
              title: skin === "terminal" ? "Terminal skin" : skin === "game" ? "Game menu skin" : "Original skin",
              onclick: () => actions.switchSkin(skin),
            },
            skin === "terminal" ? "term" : skin === "game" ? "game" : "orig",
          ),
        ),
      ),
    ),
  );

  const tablist = el(
    "div",
    { class: "term-tabs", role: "tablist", "aria-label": "Workspace files" },
    ...VIEWS.map((view) =>
      el(
        "button",
        {
          type: "button",
          role: "tab",
          id: `term-tab-${view.id}`,
          class: `term-tab${view.id === currentView ? " is-current" : ""}`,
          "aria-selected": view.id === currentView ? "true" : "false",
          "aria-controls": "term-editor",
          tabindex: view.id === currentView ? 0 : -1,
          "data-focus-key": `term-tab-${view.id}`,
          onclick: () => openView(view.id, true),
        },
        view.label,
      ),
    ),
  );

  tablist.addEventListener("keydown", (event) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const index = VIEWS.findIndex((view) => view.id === currentView);
    let next = index;
    if (event.key === "ArrowLeft") next = index <= 0 ? VIEWS.length - 1 : index - 1;
    else if (event.key === "ArrowRight") next = (index + 1) % VIEWS.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = VIEWS.length - 1;
    openView(VIEWS[next].id, true);
  });

  const crumbs = el(
    "div",
    { class: "term-crumbs" },
    el("span", { text: `~/${slug}` }),
    el("span", { class: "term-crumbs__sep", "aria-hidden": "true", text: "/" }),
    el("span", { class: "term-crumbs__current", text: VIEWS.find((view) => view.id === currentView)?.label || "" }),
  );

  let viewContent;
  if (currentView === "pins") {
    viewContent = el(
      "div",
      { class: "term-view" },
      viewHead("pins/", "Pinned tools", `${stats.pins} links kept on this device.`, [
        termButton("+ pin tool", actions.pinToolDialog, "accent"),
      ]),
      state.pins.length
        ? el("div", { class: "term-rows" }, ...state.pins.map(pinRow))
        : emptyState(
            "No pinned tools.",
            'Use the desktop button, or run: pin "Name" https://example.com',
            "Pin the first tool",
            actions.pinToolDialog,
          ),
    );
  } else if (currentView === "recent") {
    viewContent = el(
      "div",
      { class: "term-view" },
      viewHead("recent.log", "Recent work", "Launches and note edits recorded in this browser."),
      recent.length
        ? el("div", { class: "term-rows" }, ...recent.map(recentRow))
        : emptyState("No recent work.", "Open a pinned tool or edit a note to start this log."),
    );
  } else if (currentView === "notes") {
    viewContent = el(
      "div",
      { class: "term-view" },
      viewHead("notes/", "Notes", `${stats.notes} notes saved locally.`, [
        termButton("+ note", () => actions.noteDialog(), "accent"),
      ]),
      notes.length
        ? el("div", { class: "term-note-grid" }, ...notes.map(noteCard))
        : emptyState(
            "No notes yet.",
            "Run: note Title | Body",
            "Write the first note",
            () => actions.noteDialog(),
          ),
    );
  } else if (currentView === "tasks") {
    viewContent = el(
      "div",
      { class: "term-view" },
      viewHead("todo.txt", "To-dos", `${stats.openTasks} open · ${stats.doneTasks} done`),
      taskComposer(),
      tasks.length
        ? el("div", { class: "term-task-list" }, ...tasks.map(taskRow))
        : emptyState("The list is clear.", "Run: todo Buy milk"),
    );
  } else {
    const lastActivity = recent[0];
    const readme = [
      { text: `# ${state.name}`, tone: "accent" },
      { text: "// a local-first workspace. nothing here is uploaded.", tone: "muted" },
      { text: "" },
      { text: "## status" },
      { text: `pins       ${pad(stats.pins)}` },
      { text: `notes      ${pad(stats.notes)}` },
      { text: `open todos ${pad(stats.openTasks)}` },
      { text: `opened     ${pad(stats.visits)}` },
      { text: `last move  ${lastActivity ? timeAgo(lastActivity.time) : "—"}`, tone: "muted" },
      { text: "" },
      { text: "## try" },
      { text: 'pin "Name" https://example.com', tone: "key" },
      { text: "note Title | Body", tone: "key" },
      { text: "todo Buy milk", tone: "key" },
      { text: "open 1", tone: "key" },
      { text: "help", tone: "key" },
    ];
    viewContent = el(
      "div",
      { class: "term-view" },
      viewHead("desk.md", state.name, "An IDE for your tools, notes, and to-dos."),
      el(
        "div",
        { class: "term-desk-grid" },
        el(
          "div",
          { class: "term-desk-main" },
          codeBlock(readme),
          el(
            "div",
            { class: "term-quick" },
            termButton("Pin tool", actions.pinToolDialog, "accent"),
            termButton("Add note", () => actions.noteDialog()),
            termButton("Rename", actions.renameWorkspaceDialog),
            termButton("Appearance", actions.appearanceDialog),
          ),
        ),
        el(
          "aside",
          { class: "term-desk-side", "aria-label": "Recent activity" },
          el(
            "div",
            { class: "term-desk-side__head" },
            el("span", { text: "recent.log" }),
            termButton("view", () => openView("recent"), "inline"),
          ),
          recent.length
            ? el(
                "div",
                { class: "term-mini-log" },
                ...recent.slice(0, 6).map((item) =>
                  el(
                    "button",
                    {
                      type: "button",
                      class: "term-mini-log__row",
                      onclick: () =>
                        item.kind === "note" ? actions.noteDialog(item.note) : actions.openVisit(item.visit),
                    },
                    el("span", { class: `term-tag term-tag--${item.kind}`, text: item.kind === "note" ? "note" : "open" }),
                    el("span", { class: "term-mini-log__title", text: item.title }),
                    el("span", { class: "term-mini-log__time", text: timeAgo(item.time) }),
                  ),
                ),
              )
            : el("p", { class: "term-mini-log__empty", text: "No activity yet." }),
        ),
      ),
    );
  }

  if (viewChanged) viewContent.classList.add("term-view--enter");

  const editor = el(
    "section",
    {
      class: "term-editor",
      id: "term-editor",
      role: "tabpanel",
      "aria-labelledby": `term-tab-${currentView}`,
      tabindex: "0",
    },
    viewContent,
  );

  const log = el("div", {
    class: "term-log",
    id: "term-log",
    role: "log",
    "aria-live": "polite",
    "aria-label": "Terminal output",
  });

  for (const entry of ui.terminalLog.slice(-120)) {
    if (entry.type === "input") {
      log.append(
        el(
          "div",
          { class: "term-entry term-entry--input" },
          el("span", { class: "term-entry__prompt", text: `➜ ~/${slug}` }),
          el("span", { class: "term-entry__command", text: entry.text }),
        ),
      );
    } else {
      log.append(
        el(
          "div",
          { class: `term-entry term-entry--output${entry.error ? " is-error" : ""}` },
          ...(entry.lines || []).map((item) =>
            el("div", {
              class: `term-output${item.tone ? ` term-output--${item.tone}` : ""}`,
              text: item.text || " ",
            }),
          ),
        ),
      );
    }
  }

  const commandInput = el("input", {
    class: "term-prompt__input",
    id: "term-input",
    type: "text",
    autocomplete: "off",
    spellcheck: false,
    "aria-label": "Terminal command",
    "data-focus-key": "term-input",
    placeholder: "type help…",
  });

  const promptForm = el(
    "form",
    { class: "term-prompt" },
    el("span", { class: "term-prompt__sigil", "aria-hidden": "true", text: "➜" }),
    el("span", { class: "term-prompt__path", text: `~/${slug}` }),
    el("span", { class: "term-prompt__dollar", "aria-hidden": "true", text: "$" }),
    commandInput,
  );

  let historyIndex = ui.terminalHistory.length;

  promptForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const value = commandInput.value.trim();
    if (!value) return;

    if (ui.terminalHistory[ui.terminalHistory.length - 1] !== value) {
      ui.terminalHistory.push(value);
      if (ui.terminalHistory.length > 60) ui.terminalHistory.shift();
    }
    ui.terminalLog.push({ type: "input", text: value });
    const result = await executeCommand(value, { state, ui });

    if (result.clear) ui.terminalLog = [];
    if (result.lines?.length) {
      ui.terminalLog.push({ type: "output", lines: result.lines, error: result.error });
    }
    ui.terminalLog = ui.terminalLog.slice(-120);

    if (result.skipRender) return;
    ui.terminalFocus = result.focus !== false;
    render();
  });

  commandInput.addEventListener("keydown", (event) => {
    if (event.key === "ArrowUp") {
      if (!ui.terminalHistory.length) return;
      event.preventDefault();
      historyIndex = Math.max(0, historyIndex - 1);
      commandInput.value = ui.terminalHistory[historyIndex] || "";
      commandInput.setSelectionRange(commandInput.value.length, commandInput.value.length);
    } else if (event.key === "ArrowDown") {
      if (!ui.terminalHistory.length) return;
      event.preventDefault();
      historyIndex = Math.min(ui.terminalHistory.length, historyIndex + 1);
      commandInput.value = ui.terminalHistory[historyIndex] || "";
      commandInput.setSelectionRange(commandInput.value.length, commandInput.value.length);
    } else if (event.key === "Escape") {
      commandInput.value = "";
    }
  });

  const consoleHead = el(
    "header",
    { class: "term-console__head" },
    el(
      "span",
      { class: "term-console__title" },
      el("span", { class: "term-console__dot", "aria-hidden": "true" }),
      "Terminal — local shell",
    ),
    el(
      "div",
      { class: "term-console__actions" },
      termButton("clear", () => {
        ui.terminalLog = [];
        ui.terminalFocus = true;
        render();
      }, "inline"),
      termButton(ui.terminalCollapsed ? "▴" : "▾", () => {
        ui.terminalCollapsed = !ui.terminalCollapsed;
        const panel = document.getElementById("term-console-panel");
        const main = document.getElementById("term-main");
        panel?.classList.toggle("is-collapsed", ui.terminalCollapsed);
        main?.classList.toggle("term-main--collapsed", ui.terminalCollapsed);
      }, "inline"),
    ),
  );

  const consolePanel = el(
    "section",
    {
      class: `term-console${ui.terminalCollapsed ? " is-collapsed" : ""}`,
      id: "term-console-panel",
      "aria-label": "Terminal",
    },
    consoleHead,
    log,
    promptForm,
  );

  const main = el(
    "main",
    {
      class: `term-main${ui.terminalCollapsed ? " term-main--collapsed" : ""}`,
      id: "term-main",
    },
    tablist,
    crumbs,
    editor,
    consolePanel,
  );

  const statusbar = el(
    "footer",
    { class: "term-statusbar" },
    el(
      "div",
      { class: "term-statusbar__left" },
      el("span", { class: "term-statusbar__branch", text: "⎇ local-only" }),
      el("span", { class: "term-statusbar__hint", text: "Ctrl+` terminal" }),
    ),
    el(
      "div",
      { class: "term-statusbar__right" },
      el("span", { text: `${stats.pins} pins` }),
      el("span", { text: `${stats.notes} notes` }),
      el("span", { text: `${stats.openTasks} open` }),
      el("span", { text: "UTF-8" }),
      el("span", { text: "LF" }),
      el(
        "span",
        { class: "term-statusbar__palette" },
        paletteSwatch(currentPalette),
        el("span", { text: paletteInfo.label }),
      ),
      el("span", { class: "term-statusbar__brand", text: "MORPHEUS" }),
    ),
  );

  const shell = el(
    "div",
    { class: "term-shell" },
    titlebar,
    el("div", { class: "term-body" }, scrim, sidebar, main),
    statusbar,
  );

  root.replaceChildren(shell);

  const onShortcut = (event) => {
    if (document.getElementById("dialog")?.open) return;
    if ((event.ctrlKey || event.metaKey) && event.key === "`") {
      event.preventDefault();
      commandInput.focus();
    } else if (event.key === "Escape" && ui.terminalThemeOpen) {
      event.preventDefault();
      ui.terminalThemeOpen = false;
      ui.terminalFocusPalette = "toggle";
      render();
    } else if (event.key === "Escape" && ui.terminalSidebarOpen) {
      closeSidebar();
    }
  };
  window.addEventListener("keydown", onShortcut);

  const onPointerDown = (event) => {
    if (!ui.terminalThemeOpen || palette.contains(event.target)) return;
    ui.terminalThemeOpen = false;
    ui.terminalFocusPalette = false;
    themeMenu?.remove();
    themeMenu = null;
    paletteToggle.setAttribute("aria-expanded", "false");
  };
  document.addEventListener("pointerdown", onPointerDown, true);

  window.requestAnimationFrame(() => {
    log.scrollTop = log.scrollHeight;
    if (ui.terminalFocus) {
      commandInput.focus({ preventScroll: true });
      ui.terminalFocus = false;
    } else if (!ui.terminalBooted) {
      if (window.matchMedia("(min-width: 901px)").matches) {
        commandInput.focus({ preventScroll: true });
      }
      ui.terminalBooted = true;
    }
    if (ui.terminalFocusTab) {
      const target = root.querySelector(`[data-focus-key="term-tab-${ui.terminalFocusTab}"]`);
      ui.terminalFocusTab = null;
      target?.focus({ preventScroll: true });
    }
    if (ui.terminalFocusPalette) {
      const mode = ui.terminalFocusPalette;
      ui.terminalFocusPalette = false;
      const target =
        mode === "first"
          ? root.querySelector(".term-palette__option")
          : root.querySelector('[data-focus-key="term-palette-button"]');
      target?.focus({ preventScroll: true });
    }
  });

  return () => {
    window.removeEventListener("keydown", onShortcut);
    document.removeEventListener("pointerdown", onPointerDown, true);
  };
}
