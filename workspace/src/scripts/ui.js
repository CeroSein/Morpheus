/** Shared DOM, dialog, formatting, and image helpers. */

const propsAsProperties = new Set([
  "value",
  "checked",
  "disabled",
  "selected",
  "required",
  "placeholder",
  "type",
  "name",
  "id",
  "maxLength",
  "minLength",
  "rows",
  "accept",
  "autocomplete",
  "spellcheck",
  "multiple",
  "readOnly",
]);

export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value == null || value === false) continue;
    if (key === "class") node.className = value;
    else if (key === "text") node.textContent = value;
    else if (key === "dataset") Object.assign(node.dataset, value);
    else if (key === "style" && typeof value === "object") Object.assign(node.style, value);
    else if (key.startsWith("on") && typeof value === "function") {
      node.addEventListener(key.slice(2).toLowerCase(), value);
    } else if (propsAsProperties.has(key)) node[key] = value;
    else node.setAttribute(key, value === true ? "" : value);
  }
  append(node, children);
  return node;
}

export function append(parent, children) {
  for (const child of children.flat(Infinity)) {
    if (child == null || child === false || child === "") continue;
    parent.append(child.nodeType ? child : document.createTextNode(String(child)));
  }
  return parent;
}

export function homeLink(className) {
  return el("a", { class: className, href: "https://morpheus-cero.pages.dev/" }, "Morpheus Home");
}

export function button(label, props = {}, onClick) {
  const node = el(
    "button",
    { ...props, type: props.type || "button", onclick: onClick || props.onclick },
    label,
  );
  return node;
}

export function clear(node) {
  node.replaceChildren();
  return node;
}

export function hostname(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function slugify(value) {
  return (
    String(value)
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "workspace"
  );
}

export function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  const options = { month: "short", day: "numeric" };
  if (date.getFullYear() !== new Date().getFullYear()) options.year = "numeric";
  return date.toLocaleDateString(undefined, options);
}

export function formatTime(value) {
  if (!value) return "—";
  return new Date(value).toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function timeAgo(value) {
  if (!value) return "—";
  const diff = Date.now() - value;
  if (diff < 45_000) return "just now";
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr${hours === 1 ? "" : "s"} ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "yesterday";
  if (days < 7) return `${days} days ago`;
  return formatDate(value);
}

export function todayLine() {
  return new Date().toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function shortExcerpt(value, length = 150) {
  const clean = String(value || "").replace(/\s+/g, " ").trim();
  if (clean.length <= length) return clean;
  return `${clean.slice(0, length - 1).trimEnd()}…`;
}

export function openExternal(url) {
  const link = document.createElement("a");
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.hidden = true;
  document.body.append(link);
  link.click();
  link.remove();
}

export async function imageToWallpaper(file) {
  if (!file || !["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
    throw new Error("type");
  }

  let source;
  let release = () => {};
  if (typeof createImageBitmap === "function") {
    source = await createImageBitmap(file);
    release = () => source.close?.();
  } else {
    source = await new Promise((resolve, reject) => {
      const image = new Image();
      const url = URL.createObjectURL(file);
      image.onload = () => {
        URL.revokeObjectURL(url);
        resolve(image);
      };
      image.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error("read"));
      };
      image.src = url;
    });
    release = () => {};
  }

  try {
    const width = source.width || source.naturalWidth;
    const height = source.height || source.naturalHeight;
    const factor = Math.min(1, 1600 / Math.max(width, height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width * factor));
    canvas.height = Math.max(1, Math.round(height * factor));
    const context = canvas.getContext("2d");
    context.drawImage(source, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.78);
  } finally {
    release();
  }
}

/* ── Toast ─────────────────────────────────────────────────── */

let toastNode;
let toastTimer;

export function toast(message, tone = "info") {
  if (!toastNode) toastNode = document.getElementById("toast");
  if (!toastNode) return;
  window.clearTimeout(toastTimer);
  toastNode.textContent = message;
  toastNode.dataset.tone = tone;
  toastNode.classList.add("is-visible");
  toastTimer = window.setTimeout(() => {
    toastNode.classList.remove("is-visible");
  }, tone === "error" ? 6000 : 3600);
}

/* ── Dialog ────────────────────────────────────────────────── */

let dialog;
let form;
let titleNode;
let eyebrowNode;
let bodyNode;
let errorNode;
let submitNode;
let cancelNode;
let closeNode;
let dialogInitialized = false;

class FormError extends Error {}

function initDialog() {
  if (dialogInitialized) return;
  dialog = document.getElementById("dialog");
  form = document.getElementById("dialog-form");
  titleNode = document.getElementById("dialog-title");
  eyebrowNode = document.getElementById("dialog-eyebrow");
  bodyNode = document.getElementById("dialog-body");
  errorNode = document.getElementById("dialog-error");
  submitNode = document.getElementById("dialog-submit");
  cancelNode = document.getElementById("dialog-cancel");
  closeNode = document.getElementById("dialog-close");

  cancelNode.addEventListener("click", () => dialog.close());
  closeNode.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener("cancel", (event) => {
    if (dialog.hasAttribute("aria-busy")) event.preventDefault();
  });
  dialog.addEventListener("close", () => {
    dialog.removeAttribute("aria-busy");
    errorNode.textContent = "";
    form.onsubmit = null;
  });
  dialogInitialized = true;
}

function setBusy(busy, label) {
  submitNode.disabled = busy;
  cancelNode.disabled = busy;
  closeNode.disabled = busy;
  dialog.toggleAttribute("aria-busy", busy);
  if (busy) {
    submitNode.dataset.idleLabel = submitNode.textContent;
    submitNode.textContent = label || "Saving…";
  } else if (submitNode.dataset.idleLabel) {
    submitNode.textContent = submitNode.dataset.idleLabel;
    delete submitNode.dataset.idleLabel;
  }
}

/**
 * Open the shared dialog.
 *
 * `onSubmit` may return `{ ok: false, error }` to keep the dialog open.
 * Returning anything else closes it.
 */
export function openDialog({
  title,
  eyebrow = "",
  submitLabel = "Save",
  cancelLabel = "Cancel",
  content = [],
  onSubmit,
  wide = false,
  tone = "primary",
  busyLabel = "Saving…",
}) {
  initDialog();
  if (dialog.open) dialog.close();

  eyebrowNode.textContent = eyebrow;
  titleNode.textContent = title;
  errorNode.textContent = "";
  submitNode.textContent = submitLabel;
  cancelNode.textContent = cancelLabel;
  submitNode.className = `dialog__button dialog__button--${tone}`;
  dialog.classList.toggle("dialog--wide", Boolean(wide));
  clear(bodyNode).append(...(Array.isArray(content) ? content : [content]));

  form.onsubmit = async (event) => {
    event.preventDefault();
    errorNode.textContent = "";
    setBusy(true, busyLabel);
    try {
      const result = await onSubmit?.();
      if (result && result.ok === false) {
        throw new FormError(result.error || "Could not save this change.");
      }
      dialog.close();
    } catch (error) {
      errorNode.textContent =
        error instanceof FormError
          ? error.message
          : "Something went wrong while saving. Please try again.";
      if (!(error instanceof FormError)) console.error(error);
    } finally {
      setBusy(false);
    }
  };

  dialog.showModal();

  window.requestAnimationFrame(() => {
    const first = bodyNode.querySelector("input:not([type=hidden]), textarea, select, button");
    first?.focus();
  });
}

export function openForm({
  title,
  eyebrow = "",
  submitLabel = "Save",
  cancelLabel = "Cancel",
  intro = "",
  fields = [],
  onSubmit,
  wide = false,
  tone = "primary",
  busyLabel = "Saving…",
}) {
  const controls = fields.map(makeControl);
  const content = [];
  if (intro) content.push(el("p", { class: "dialog__intro", text: intro }));
  content.push(...controls.map((control) => control.node));

  openDialog({
    title,
    eyebrow,
    submitLabel,
    cancelLabel,
    wide,
    tone,
    busyLabel,
    content,
    onSubmit: async () => {
      const values = {};
      for (const control of controls) {
        const value = control.read();
        const problem = control.validate(value);
        if (problem) {
          control.focus();
          throw new FormError(problem);
        }
        values[control.name] = value;
      }
      return onSubmit(values);
    },
  });
}

export function confirmAction({
  title,
  eyebrow = "Please confirm",
  message,
  confirmLabel = "Delete",
  onConfirm,
}) {
  openDialog({
    title,
    eyebrow,
    submitLabel: confirmLabel,
    tone: "danger",
    content: el("p", { class: "dialog__message", text: message }),
    onSubmit: async () => onConfirm(),
  });
}

function makeControl(field) {
  const {
    name,
    label,
    type = "text",
    value = "",
    placeholder = "",
    hint = "",
    required = true,
    maxLength,
    options = [],
    accept,
    rows = 5,
    validate,
  } = field;

  let input;
  const node = el("div", { class: "ui-field" });

  if (type === "select") {
    input = el("select", { class: "ui-field__select", name, id: `field-${name}` });
    for (const option of options) {
      const item = el("option", { value: option.value }, option.label);
      if (String(option.value) === String(value)) item.selected = true;
      input.append(item);
    }
  } else if (type === "textarea") {
    input = el("textarea", {
      class: "ui-field__textarea",
      name,
      id: `field-${name}`,
      placeholder,
      rows,
      maxLength: maxLength ?? undefined,
      value,
    });
  } else if (type === "checkbox") {
    input = el("input", {
      class: "ui-field__input",
      type: "checkbox",
      name,
      id: `field-${name}`,
      checked: Boolean(value),
    });
    node.classList.add("ui-field--check");
    node.append(input, el("label", { class: "ui-field__label", for: `field-${name}` }, label));
    if (hint) node.append(el("span", { class: "ui-field__hint", text: hint }));
    return {
      node,
      name,
      read: () => input.checked,
      validate: () => (required && !input.checked ? "Tick the box to continue." : null),
      focus: () => input.focus(),
    };
  } else {
    input = el("input", {
      class: "ui-field__input",
      type,
      name,
      id: `field-${name}`,
      placeholder,
      maxLength: maxLength ?? undefined,
      value,
      accept,
      autocomplete: type === "url" ? "url" : "off",
      spellcheck: false,
    });
  }

  input.required = Boolean(required) && type !== "file";
  node.append(el("label", { class: "ui-field__label", for: `field-${name}` }, label), input);
  if (hint) node.append(el("span", { class: "ui-field__hint", text: hint }));

  return {
    node,
    name,
    read: () => {
      if (type === "file") return input.files?.[0] || null;
      if (type === "checkbox") return input.checked;
      return input.value;
    },
    validate: (current) => {
      if (typeof validate === "function") {
        const custom = validate(current);
        if (custom) return custom;
      }
      if (!required) return null;
      if (type === "file") return input.files?.length ? null : "Choose a file to continue.";
      if (type === "select") return current ? null : "Choose an option to continue.";
      return String(current ?? "").trim() ? null : "Fill in this field to continue.";
    },
    focus: () => input.focus(),
  };
}
