/** Original skin: a paper desk with catalogue-era colour blocks. */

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
  todayLine,
} from "../ui.js";

function sectionNumber(value) {
  return String(value).padStart(2, "0");
}

function emptyState(message, actionLabel, onAction) {
  const node = el(
    "div",
    { class: "orig-empty" },
    el("p", { class: "orig-empty__text", text: message }),
  );
  if (actionLabel) {
    node.append(
      button(actionLabel, { class: "orig-link orig-link--strong" }, onAction),
    );
  }
  return node;
}

function panel({ title, no, tint, action, children, id }) {
  return el(
    "section",
    {
      class: `orig-panel orig-panel--${tint}`,
      "aria-labelledby": `orig-${id}-title`,
    },
    el(
      "header",
      { class: "orig-panel__head" },
      el("span", { class: "orig-panel__no", text: no }),
      el("h2", { class: "orig-panel__title", id: `orig-${id}-title`, text: title }),
      action || el("span", { class: "orig-panel__spacer" }),
    ),
    el("div", { class: "orig-panel__body" }, children),
  );
}

function pinRow(pin, index) {
  return el(
    "li",
    { class: "orig-pin" },
    el("span", { class: "orig-pin__no", text: sectionNumber(index + 1) }),
    el(
      "div",
      { class: "orig-pin__copy" },
      el(
        "a",
        {
          class: "orig-pin__title",
          href: pin.url,
          target: "_blank",
          rel: "noopener noreferrer",
          onclick: (event) => {
            event.preventDefault();
            actions.openPin(pin);
          },
        },
        el("span", { text: pin.title }),
        el("span", { class: "orig-pin__arrow", "aria-hidden": "true", text: "↗" }),
      ),
      el("span", { class: "orig-pin__meta", text: `${hostname(pin.url)} · opened ${timeAgo(pin.time)}` }),
    ),
    button(
      "Unpin",
      {
        class: "orig-link orig-pin__remove",
        "aria-label": `Remove ${pin.title} from pinned tools`,
      },
      () => actions.unpinToolDialog(pin),
    ),
  );
}

function recentRow(item) {
  const kind = item.kind === "note" ? "Note" : "Tool";
  const action = () =>
    item.kind === "note" ? actions.noteDialog(item.note) : actions.openVisit(item.visit);
  return el(
    "li",
    { class: "orig-recent" },
    el("span", { class: `orig-recent__kind orig-recent__kind--${item.kind}`, text: kind }),
    button(
      item.title,
      {
        class: "orig-recent__title",
        "aria-label": item.kind === "note" ? `Edit note ${item.title}` : `Open ${item.title} again`,
      },
      action,
    ),
    el("span", { class: "orig-recent__time", text: timeAgo(item.time) }),
  );
}

function noteCard(note) {
  return el(
    "article",
    { class: "orig-note" },
    el(
      "div",
      { class: "orig-note__top" },
      button(note.title, { class: "orig-note__title" }, () => actions.noteDialog(note)),
      el("span", { class: "orig-note__time", text: formatDate(note.time) }),
    ),
    note.body
      ? el("p", { class: "orig-note__body", text: shortExcerpt(note.body, 170) })
      : el("p", { class: "orig-note__body orig-note__body--empty", text: "No note body yet." }),
    el(
      "div",
      { class: "orig-note__actions" },
      button("Edit", { class: "orig-link" }, () => actions.noteDialog(note)),
      button("Delete", { class: "orig-link orig-link--danger" }, () =>
        actions.deleteNoteDialog(note),
      ),
    ),
  );
}

function taskRow(task) {
  const checkbox = el("input", {
    type: "checkbox",
    checked: task.done,
    "data-focus-key": `task-${task.id}`,
    "aria-label": `Mark ${task.title} ${task.done ? "not done" : "done"}`,
    onchange: () => actions.toggleTaskAction(task.id),
  });
  return el(
    "li",
    { class: `orig-task${task.done ? " is-done" : ""}` },
    el("label", { class: "orig-task__label" }, checkbox, el("span", { text: task.title })),
    button(
      "Delete",
      {
        class: "orig-link orig-link--danger orig-task__remove",
        "aria-label": `Delete to-do ${task.title}`,
      },
      () => actions.deleteTaskDialog(task),
    ),
  );
}

export function renderOriginal(root, { state, ui }) {
  const stats = getStats(state);
  const recent = getRecent(state, 6);
  const tasks = getSortedTasks(state);
  const notes = [...state.notes].sort((a, b) => b.time - a.time);
  const lastActivity = getLastActivity(state);
  const isBoot = !ui.originalBooted;
  ui.originalBooted = true;

  const brandMark = el("span", { class: "orig-brand__mark", "aria-hidden": "true" });

  const brand = el(
    "a",
    { class: "orig-brand", href: "#orig-main", "aria-label": "Morpheus workspace, back to top" },
    brandMark,
    el("span", { text: "MORPHEUS" }),
  );

  const skinbar = el(
    "div",
    { class: "orig-skinbar" },
    el("span", { class: "orig-skinbar__label", text: "Skin" }),
    el("span", { class: "orig-skinbar__current", "aria-current": "true" }, "Original"),
    button("Game menu", { class: "orig-skinbar__link", "data-focus-key": "skin-game" }, () =>
      actions.switchSkin("game"),
    ),
    button("Terminal", { class: "orig-skinbar__link", "data-focus-key": "skin-terminal" }, () =>
      actions.switchSkin("terminal"),
    ),
    homeLink("orig-skinbar__link"),
    el("span", { class: "orig-skinbar__date", text: todayLine() }),
  );

  const tickerWords = [
    "Local-only workspace",
    "No account",
    "No sync",
    "Pinned tools",
    "Recent work",
    "Notes",
    "To-dos",
    "Open again",
  ];
  const tickerGroup = () =>
    el(
      "span",
      { class: "orig-ticker__group" },
      ...tickerWords.map((word) => el("span", { class: "orig-ticker__item", text: word })),
    );
  const ticker = el(
    "div",
    { class: "orig-ticker", "aria-hidden": "true" },
    el("div", { class: "orig-ticker__track" }, tickerGroup(), tickerGroup()),
  );

  const header = el(
    "header",
    { class: "orig-masthead" },
    el(
      "div",
      { class: "orig-masthead__bar" },
      brand,
      el("p", { class: "orig-masthead__kicker", text: "Personal workspace · local only" }),
      el(
        "div",
        { class: "orig-masthead__tools" },
        el(
          "span",
          { class: "orig-status" },
          el("span", { class: "orig-status__dot", "aria-hidden": "true" }),
          "Saved in this browser",
        ),
        button("Appearance", { class: "orig-button orig-button--ghost" }, actions.appearanceDialog),
        button("Pin tool", { class: "orig-button orig-button--bright" }, actions.pinToolDialog),
      ),
    ),
    skinbar,
    ticker,
  );

  const hero = el(
    "section",
    { class: "orig-hero", "aria-labelledby": "orig-workspace-name" },
    el(
      "div",
      { class: "orig-hero__copy" },
      el(
        "div",
        { class: "orig-eyebrow" },
        el("span", { class: "orig-eyebrow__num", text: "01" }),
        el("span", { class: "orig-eyebrow__text", text: "Personal workspace" }),
      ),
      el("h1", { class: "orig-title", id: "orig-workspace-name", text: state.name }),
      el("p", {
        class: "orig-lede",
        text:
          "Pins, recent work, notes, and to-dos for the tools you return to. Everything on this desk stays in this browser.",
      }),
      el(
        "div",
        { class: "orig-hero__actions" },
        button("Rename workspace", { class: "orig-button" }, actions.renameWorkspaceDialog),
        el("span", { class: "orig-stamp", text: "No account · No sync" }),
      ),
    ),
    el(
      "aside",
      { class: "orig-record", "aria-label": "Desk record" },
      el(
        "div",
        { class: "orig-record__head" },
        el("span", { text: "Desk record" }),
        el("span", { text: "No. 001" }),
      ),
      el(
        "dl",
        { class: "orig-record__list" },
        el("div", {}, el("dt", { text: "Owner" }), el("dd", { text: "This browser" })),
        el("div", {}, el("dt", { text: "Pinned tools" }), el("dd", { text: sectionNumber(stats.pins) })),
        el("div", {}, el("dt", { text: "Notes" }), el("dd", { text: sectionNumber(stats.notes) })),
        el("div", {}, el("dt", { text: "Open to-dos" }), el("dd", { text: sectionNumber(stats.openTasks) })),
        el(
          "div",
          {},
          el("dt", { text: "Last activity" }),
          el("dd", { text: lastActivity ? timeAgo(lastActivity) : "No activity yet" }),
        ),
      ),
      el(
        "div",
        { class: "orig-record__foot" },
        el("span", { class: "orig-record__serial", text: "MORPHEUS · DESK 1996-M" }),
        el("span", { class: "orig-barcode", role: "img", "aria-label": "Decorative barcode" }),
      ),
    ),
  );

  const pinsPanel = panel({
    id: "pins",
    no: "02",
    title: "Pinned tools",
    tint: "sage",
    action: button("+ Pin tool", { class: "orig-link orig-link--strong" }, actions.pinToolDialog),
    children: state.pins.length
      ? el(
          "ol",
          { class: "orig-pin-list" },
          ...state.pins.map((pin, index) => pinRow(pin, index)),
        )
      : emptyState("No tools pinned yet. Add a favourite link and it will be waiting here.", "Pin your first tool", actions.pinToolDialog),
  });

  const recentPanel = panel({
    id: "recent",
    no: "03",
    title: "Recent work",
    tint: "sky",
    action: el("span", { class: "orig-panel__meta", text: "Open again" }),
    children: recent.length
      ? el("ol", { class: "orig-recent-list" }, ...recent.map(recentRow))
      : emptyState("Notes you edit and pinned tools you open will appear here."),
  });

  const notesPanel = panel({
    id: "notes",
    no: "04",
    title: "Notes",
    tint: "peach",
    action: button("+ Add note", { class: "orig-link orig-link--strong" }, () => actions.noteDialog()),
    children: notes.length
      ? el("div", { class: "orig-note-list" }, ...notes.map(noteCard))
      : emptyState("Keep an idea, a link, or a reminder on this desk.", "Add your first note", () => actions.noteDialog()),
  });

  const taskInput = el("input", {
    class: "orig-task-input",
    type: "text",
    maxLength: 300,
    placeholder: "Add a to-do…",
    "aria-label": "New to-do",
    "data-focus-key": "task-new",
    required: true,
  });
  const taskForm = el(
    "form",
    {
      class: "orig-task-form",
      onsubmit: (event) => {
        event.preventDefault();
        const value = taskInput.value.trim();
        if (!value) return;
        const result = actions.quickAddTask(value);
        if (result.ok) taskInput.value = "";
      },
    },
    taskInput,
    button("Add", { class: "orig-button orig-button--dark", type: "submit" }),
  );

  const tasksPanel = panel({
    id: "tasks",
    no: "05",
    title: "To-dos",
    tint: "salmon",
    action: el("span", { class: "orig-panel__meta", text: `${stats.openTasks} open` }),
    children: [
      taskForm,
      tasks.length
        ? el("ul", { class: "orig-task-list" }, ...tasks.map(taskRow))
        : emptyState("Your to-do list is clear. Add the next small step above."),
    ],
  });

  const footer = el(
    "footer",
    { class: "orig-footer" },
    el(
      "div",
      { class: "orig-footer__copy" },
      el("p", { class: "orig-footer__brand", text: "MORPHEUS WORKSPACE" }),
      el("p", {
        class: "orig-footer__note",
        text: "Saved in this browser. Clearing site data removes this workspace.",
      }),
    ),
    el(
      "div",
      { class: "orig-footer__links" },
      button("Appearance", { class: "orig-link" }, actions.appearanceDialog),
      button("Game menu", { class: "orig-link" }, () => actions.switchSkin("game")),
      button("Terminal", { class: "orig-link" }, () => actions.switchSkin("terminal")),
    ),
    el("span", { class: "orig-footer__serial", text: "MWS-001 · LOCAL EDITION" }),
  );

  const main = el(
    "main",
    { class: "orig-main", id: "orig-main" },
    hero,
    el(
      "div",
      { class: "orig-grid" },
      pinsPanel,
      recentPanel,
      notesPanel,
      tasksPanel,
    ),
    footer,
  );

  const shell = el(
    "div",
    { class: `orig-shell${isBoot ? " orig-shell--boot" : ""}` },
    header,
    main,
  );
  root.replaceChildren(shell);
}
