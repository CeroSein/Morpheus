/** Shared workspace actions used by every skin. */

import {
  addTask,
  getState,
  removeNote,
  removePin,
  removeTask,
  renameWorkspace,
  recordExternalVisit,
  recordPinVisit,
  saveNote,
  setSkin,
  setTerminalTheme,
  setTheme,
  setWallpaper,
  TERMINAL_THEMES,
  TERMINAL_THEME_LABELS,
  toggleTask,
  upsertPin,
} from "./store.js";
import {
  confirmAction,
  imageToWallpaper as resizeWallpaper,
  openExternal,
  openForm,
  toast,
} from "./ui.js";

function validateWebsite(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return "Use an http:// or https:// website address.";
    }
  } catch {
    return "Enter a full website address, starting with https://";
  }
  return null;
}

export function renameWorkspaceDialog() {
  openForm({
    title: "Name your workspace",
    eyebrow: "Desk record",
    submitLabel: "Save name",
    intro: "This name stays on this device and appears on every skin.",
    fields: [
      {
        name: "name",
        label: "Workspace name",
        value: getState().name,
        maxLength: 64,
        required: true,
      },
    ],
    onSubmit: ({ name }) => {
      const result = renameWorkspace(name);
      if (result.ok) toast("Workspace renamed.");
      return result;
    },
  });
}

export function pinToolDialog() {
  openForm({
    title: "Pin a tool",
    eyebrow: "Pinned tools",
    submitLabel: "Pin tool",
    intro: "Add any browser tool by name and website. The link stays on this device.",
    fields: [
      {
        name: "title",
        label: "Tool name",
        placeholder: "Example: Image editor",
        maxLength: 100,
        required: true,
      },
      {
        name: "url",
        label: "Website",
        type: "url",
        placeholder: "https://",
        maxLength: 2048,
        required: true,
        hint: "Only http and https links can be pinned.",
        validate: validateWebsite,
      },
    ],
    onSubmit: ({ title, url }) => {
      let href;
      try {
        href = new URL(url).href;
      } catch {
        return { ok: false, error: "Enter a full website address starting with https://" };
      }
      const result = upsertPin(title, href);
      if (result.ok) {
        toast(result.updated ? "Pin updated on this desk." : "Tool pinned to this desk.");
      }
      return result;
    },
  });
}

export function unpinToolDialog(pin) {
  confirmAction({
    title: "Remove pinned tool?",
    eyebrow: "Pinned tools",
    message: `“${pin.title}” will leave this desk. The website itself is not changed.`,
    confirmLabel: "Remove pin",
    onConfirm: () => {
      const result = removePin(pin.id);
      if (result.ok) toast("Pin removed.");
      return result;
    },
  });
}

export function openPin(pin) {
  const result = recordPinVisit(pin.id);
  openExternal(pin.url);
  if (!result.ok) toast(result.error, "error");
  return result;
}

export function openVisit(visit) {
  const result = recordExternalVisit(visit);
  openExternal(visit.url);
  if (!result.ok) toast(result.error, "error");
  return result;
}

export function noteDialog(note = null) {
  openForm({
    title: note ? "Edit note" : "Add a note",
    eyebrow: "Notes",
    submitLabel: note ? "Save note" : "Add note",
    wide: true,
    fields: [
      {
        name: "title",
        label: "Title",
        value: note?.title || "",
        maxLength: 100,
        required: true,
      },
      {
        name: "body",
        label: "Note",
        type: "textarea",
        value: note?.body || "",
        maxLength: 12_000,
        required: false,
        placeholder: "Write the thought, link, or reminder…",
        rows: 8,
      },
    ],
    onSubmit: async ({ title, body }) => {
      const result = await saveNote({ id: note?.id, title, body });
      if (result.ok) toast(note ? "Note saved." : "Note added.");
      return result;
    },
  });
}

export function deleteNoteDialog(note) {
  confirmAction({
    title: "Delete this note?",
    eyebrow: "Notes",
    message: `“${note.title}” will be removed from this browser. This cannot be undone.`,
    confirmLabel: "Delete note",
    onConfirm: async () => {
      const result = await removeNote(note.id);
      if (result.ok) toast("Note deleted.");
      return result;
    },
  });
}

export function quickAddTask(title) {
  const result = addTask(title);
  if (!result.ok) toast(result.error, "error");
  return result;
}

export function toggleTaskAction(id) {
  const result = toggleTask(id);
  if (!result.ok) toast(result.error, "error");
  return result;
}

export function deleteTaskDialog(task) {
  confirmAction({
    title: "Delete this to-do?",
    eyebrow: "To-dos",
    message: `“${task.title}” will be removed from this browser. This cannot be undone.`,
    confirmLabel: "Delete to-do",
    onConfirm: () => {
      const result = removeTask(task.id);
      if (result.ok) toast("To-do deleted.");
      return result;
    },
  });
}

export function appearanceDialog() {
  const state = getState();
  const fields = [
    {
      name: "theme",
      label: "Theme",
      type: "select",
      value: state.theme,
      options: [
        { value: "paper", label: "Paper — day desk" },
        { value: "night", label: "Night — dark desk" },
      ],
      hint: "Themes colour the Original skin. Game and Terminal keep their own palettes.",
      required: true,
    },
    {
      name: "wallpaper",
      label: "Personal wallpaper",
      type: "file",
      accept: "image/png,image/jpeg,image/webp",
      required: false,
      hint: "JPG, PNG or WebP. Resized and stored in this browser only.",
    },
    {
      name: "terminalTheme",
      label: "Terminal palette",
      type: "select",
      value: state.terminalTheme,
      options: TERMINAL_THEMES.map((id) => ({
        value: id,
        label: TERMINAL_THEME_LABELS[id],
      })),
      hint: "Separate from the Original paper/night theme. Applies to the Terminal skin.",
      required: true,
    },
  ];

  if (state.wallpaper) {
    fields.push({
      name: "removeWallpaper",
      label: "Remove the current wallpaper",
      type: "checkbox",
      value: false,
      required: false,
    });
  }

  openForm({
    title: "Workspace appearance",
    eyebrow: "Local settings",
    submitLabel: "Save appearance",
    wide: true,
    busyLabel: "Saving appearance…",
    intro: "Theme and wallpaper belong to this browser profile. Clearing site data removes them.",
    fields,
    onSubmit: async ({ theme, wallpaper, removeWallpaper, terminalTheme }) => {
      let nextWallpaper;
      if (wallpaper) {
        try {
          nextWallpaper = await resizeWallpaper(wallpaper);
        } catch {
          return {
            ok: false,
            error: "Could not read that image. Choose a JPG, PNG or WebP file.",
          };
        }
      } else if (removeWallpaper) {
        nextWallpaper = "";
      }

      if (nextWallpaper !== undefined) {
        const wallpaperResult = await setWallpaper(nextWallpaper);
        if (!wallpaperResult.ok) return wallpaperResult;
      }
      const themeResult = setTheme(theme);
      if (!themeResult.ok) return themeResult;
      const paletteResult = setTerminalTheme(terminalTheme);
      if (!paletteResult.ok) return paletteResult;
      toast("Appearance saved.");
      return { ok: true };
    },
  });
}

export function switchTerminalTheme(theme) {
  const result = setTerminalTheme(theme);
  if (!result.ok) {
    toast(result.error, "error");
    return result;
  }
  toast(`Terminal palette: ${TERMINAL_THEME_LABELS[theme] || theme}.`);
  return result;
}

export function switchSkin(skin) {
  const labels = { original: "Original", game: "Game menu", terminal: "Terminal" };
  const result = setSkin(skin);
  if (!result.ok) {
    toast(result.error, "error");
    return result;
  }
  toast(`Skin: ${labels[skin] || skin}.`);
  window.requestAnimationFrame(() => {
    document.getElementById("app")?.focus({ preventScroll: true });
  });
  return result;
}
