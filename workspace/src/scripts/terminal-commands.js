/** Terminal command parser for the Terminal skin. */

import {
  addTask,
  getRecent,
  getSortedTasks,
  recordPinVisit,
  renameWorkspace,
  saveNote,
  setSkin,
  setTerminalTheme,
  setTheme,
  TERMINAL_THEMES,
  TERMINAL_THEME_LABELS,
  toggleTask,
  upsertPin,
} from "./store.js";
import { hostname, openExternal, slugify, timeAgo } from "./ui.js";
import * as actions from "./actions.js";

const VIEWS = ["desk", "pins", "recent", "notes", "tasks"];

function line(text, tone = "") {
  return { text, tone };
}

function helpLines() {
  return [
    line("Commands", "accent"),
    line("  help                          this list"),
    line("  ls                            workspace summary"),
    line("  view <desk|pins|recent|notes|tasks>"),
    line("  pin \"Name\" <url>              pin a tool"),
    line("  pins                          list pinned tools"),
    line("  open <n>                      open pinned tool n"),
    line("  note Title | Body             save a note"),
    line("  notes                         list notes"),
    line("  todo <text>                   add a to-do"),
    line("  todos                         list to-dos"),
    line("  done <n>                      toggle to-do n"),
    line("  recent                        list recent work"),
    line("  rename <name>                 rename the workspace"),
    line("  skin <original|game|terminal> switch interface"),
    line("  theme <paper|night>           set the Original theme"),
    line("  palette <name>                set terminal colors"),
    line("  palettes                      list terminal palettes"),
    line("  settings                      open appearance"),
    line("  clear                         clear this terminal"),
    line("  whoami · date · echo <text>", "muted"),
  ];
}

function lsLines(state) {
  const slug = slugify(state.name);
  const openTasks = state.tasks.filter((task) => !task.done).length;
  return [
    line(`~/${slug}`, "accent"),
    line("├── desk.md"),
    line(`├── pins/          ${String(state.pins.length).padStart(2, "0")}`, "muted"),
    line(`├── notes/         ${String(state.notes.length).padStart(2, "0")}`, "muted"),
    line(`├── todo.txt       ${String(openTasks).padStart(2, "0")} open`, "muted"),
    line(`├── recent.log     ${String(state.visits.length).padStart(2, "0")}`, "muted"),
    line("└── morpheus.config", "muted"),
  ];
}

function pinLines(state) {
  if (!state.pins.length) {
    return [line("No pinned tools.", "muted"), line("Try: pin \"Name\" https://example.com", "muted")];
  }
  return state.pins.map((pin, index) =>
    line(
      `${String(index + 1).padStart(2, "0")}  ${pin.title.padEnd(28).slice(0, 28)}  ${hostname(pin.url)}`,
    ),
  );
}

function noteLines(state) {
  if (!state.notes.length) return [line("No notes yet.", "muted"), line("Try: note Title | Body", "muted")];
  return [...state.notes]
    .sort((a, b) => b.time - a.time)
    .map((note, index) =>
      line(`${String(index + 1).padStart(2, "0")}  ${note.title}  ·  ${timeAgo(note.time)}`),
    );
}

function todoLines(state) {
  const tasks = getSortedTasks(state);
  if (!tasks.length) return [line("No to-dos. The list is clear.", "muted")];
  return tasks.map((task, index) =>
    line(
      `${String(index + 1).padStart(2, "0")}  [${task.done ? "x" : " "}]  ${task.title}`,
      task.done ? "muted" : "",
    ),
  );
}

function recentLines(state) {
  const recent = getRecent(state, 10);
  if (!recent.length) return [line("No recent work recorded.", "muted")];
  return recent.map((item) =>
    line(
      `${timeAgo(item.time).padEnd(12)}  ${item.kind === "note" ? "note" : "open"}  ${item.title}`,
      item.kind === "note" ? "" : "muted",
    ),
  );
}

function parsePinArgument(argument) {
  const quoted = argument.match(/^"([^"]+)"\s+(\S+)$/);
  if (quoted) return { title: quoted[1].trim(), url: quoted[2] };
  const bare = argument.match(/^(\S+)$/);
  if (bare) {
    try {
      const url = new URL(bare[1]);
      return { title: url.hostname.replace(/^www\./, ""), url: bare[1] };
    } catch {
      return null;
    }
  }
  return null;
}

/**
 * Execute one command. Returns `{ lines, clear?, skipRender?, focus? }`.
 * Store mutations render the app on their own; the renderer redraws once more
 * so the command output is visible in the new terminal session.
 */
export async function executeCommand(raw, { state, ui }) {
  const command = raw.trim().split(/\s+/)[0].toLowerCase();
  const argument = raw.trim().slice(command.length).trim();

  switch (command) {
    case "help":
    case "?":
      return { lines: helpLines() };

    case "clear":
      return { clear: true, focus: true };

    case "ls":
      return { lines: lsLines(state) };

    case "pwd":
      return { lines: [line(`~/${slugify(state.name)}`, "accent")] };

    case "whoami":
      return {
        lines: [
          line("local-user", "accent"),
          line("A browser profile. No account, no cloud, no sync.", "muted"),
        ],
      };

    case "date":
      return {
        lines: [
          line(
            new Date().toLocaleString(undefined, {
              weekday: "long",
              year: "numeric",
              month: "long",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            }),
          ),
        ],
      };

    case "echo":
      return { lines: [line(argument || "")] };

    case "view":
    case "cd": {
      const destination = argument.toLowerCase().replace(/\/$/, "");
      if (!VIEWS.includes(destination)) {
        return { lines: [line(`Unknown view: ${argument || "(none)"}`, "error")], error: true };
      }
      ui.terminalView = destination;
      return { lines: [line(`Opened ${destination}.`, "success")] };
    }

    case "pin": {
      if (!argument) {
        return { lines: [line('Usage: pin "Name" https://example.com', "error")], error: true };
      }
      const parsed = parsePinArgument(argument);
      if (!parsed) {
        return { lines: [line("Could not read that pin. Use a quoted name and an http(s) URL.", "error")], error: true };
      }
      const result = upsertPin(parsed.title, parsed.url);
      if (!result.ok) return { lines: [line(result.error, "error")], error: true };
      return {
        lines: [
          line(
            `${result.updated ? "Updated" : "Pinned"} “${parsed.title}” → ${hostname(parsed.url)}`,
            "success",
          ),
        ],
      };
    }

    case "pins":
      return { lines: pinLines(state) };

    case "open": {
      const index = Number(argument) - 1;
      const pin = state.pins[index];
      if (!Number.isInteger(index) || !pin) {
        return { lines: [line(`No pinned tool at position ${argument || "?"}. Try: pins`, "error")], error: true };
      }
      const result = recordPinVisit(pin.id);
      openExternal(pin.url);
      return {
        lines: [
          line(
            result.ok ? `Opening ${pin.title} → ${hostname(pin.url)}` : result.error,
            result.ok ? "success" : "error",
          ),
        ],
        error: !result.ok,
      };
    }

    case "note": {
      if (!argument) {
        return { lines: [line("Usage: note Title | Body", "error")], error: true };
      }
      const separator = argument.indexOf("|");
      const title = (separator === -1 ? argument : argument.slice(0, separator)).trim();
      const body = separator === -1 ? "" : argument.slice(separator + 1).trim();
      const result = await saveNote({ title, body });
      if (!result.ok) return { lines: [line(result.error, "error")], error: true };
      return { lines: [line(`Saved note “${title}”.`, "success")] };
    }

    case "notes":
      return { lines: noteLines(state) };

    case "todo": {
      if (!argument) {
        return { lines: [line("Usage: todo Buy milk", "error")], error: true };
      }
      const result = addTask(argument);
      if (!result.ok) return { lines: [line(result.error, "error")], error: true };
      return { lines: [line(`Added to-do: ${argument}`, "success")] };
    }

    case "todos":
    case "tasks":
      return { lines: todoLines(state) };

    case "done": {
      const tasks = getSortedTasks(state);
      const index = Number(argument) - 1;
      const task = tasks[index];
      if (!Number.isInteger(index) || !task) {
        return { lines: [line(`No to-do at position ${argument || "?"}. Try: todos`, "error")], error: true };
      }
      const result = toggleTask(task.id);
      if (!result.ok) return { lines: [line(result.error, "error")], error: true };
      return {
        lines: [
          line(
            task.done ? `Reopened: ${task.title}` : `Completed: ${task.title}`,
            "success",
          ),
        ],
      };
    }

    case "recent":
      return { lines: recentLines(state) };

    case "rename": {
      if (!argument) {
        return { lines: [line("Usage: rename My workspace", "error")], error: true };
      }
      const result = renameWorkspace(argument);
      if (!result.ok) return { lines: [line(result.error, "error")], error: true };
      return { lines: [line(`Workspace renamed to “${argument}”.`, "success")] };
    }

    case "skin": {
      const aliases = {
        original: "original",
        orig: "original",
        game: "game",
        menu: "game",
        terminal: "terminal",
        term: "terminal",
        shell: "terminal",
      };
      const destination = aliases[argument.toLowerCase()];
      if (!destination) {
        return { lines: [line("Usage: skin <original|game|terminal>", "error")], error: true };
      }
      const result = actions.switchSkin(destination);
      if (!result.ok) return { lines: [line(result.error, "error")], error: true };
      return { lines: [line(`Skin switched to ${destination}.`, "success")], skipRender: true, focus: false };
    }

    case "theme": {
      const destination = argument.toLowerCase() === "dark" ? "night" : argument.toLowerCase();
      if (!["paper", "night"].includes(destination)) {
        return { lines: [line("Usage: theme <paper|night>", "error")], error: true };
      }
      const result = setTheme(destination);
      if (!result.ok) return { lines: [line(result.error, "error")], error: true };
      return { lines: [line(`Original theme set to ${destination}.`, "success")] };
    }

    case "palettes":
      return {
        lines: [
          line("Terminal palettes", "accent"),
          ...TERMINAL_THEMES.map((id) =>
            line(`  ${id.padEnd(18)} ${TERMINAL_THEME_LABELS[id]}`),
          ),
          line("Type: palette dark-plus", "muted"),
        ],
      };

    case "palette": {
      const aliases = {
        dark: "dark-plus",
        "dark+": "dark-plus",
        vsdark: "dark-plus",
        light: "light-plus",
        "light+": "light-plus",
        vslight: "light-plus",
        solarized: "solarized-dark",
        solar: "solarized-dark",
        mono: "monokai",
        teal: "morpheus",
        local: "morpheus",
      };
      const requested = argument.toLowerCase().replace(/_/g, "-");
      const destination = aliases[requested] || requested;
      if (!TERMINAL_THEMES.includes(destination)) {
        return {
          lines: [
            line("Unknown terminal palette.", "error"),
            line(`Choose: ${TERMINAL_THEMES.join(", ")}`, "muted"),
          ],
          error: true,
        };
      }
      const result = setTerminalTheme(destination);
      if (!result.ok) return { lines: [line(result.error, "error")], error: true };
      return {
        lines: [
          line(`Terminal palette set to ${TERMINAL_THEME_LABELS[destination]}.`, "success"),
        ],
      };
    }

    case "settings":
    case "appearance":
    case "wallpaper":
      actions.appearanceDialog();
      return { lines: [], skipRender: true, focus: false };

    case "sudo":
      return { lines: [line("No root here. This workspace never leaves the browser.", "warn")] };

    case "exit":
      return { lines: [line("There is nowhere else to go. The desk is local.", "muted")] };

    default:
      return {
        lines: [
          line(`command not found: ${command}`, "error"),
          line("Type `help` to see what this shell can do.", "muted"),
        ],
        error: true,
      };
  }
}
