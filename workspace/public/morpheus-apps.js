/* Morpheus · shared app switcher and development notice
   One small launcher for every Morpheus site. It links the deployed apps and
   explains any desk marked data-unavailable. No storage, no network calls. */
(() => {
  "use strict";

  if (window.MorpheusApps) return;

  const script = document.currentScript;
  const current = script?.dataset.app || "catalog";

  const apps = [
    { id: "catalog", name: "Catalog", role: "Every department", href: "https://morpheus-cero.pages.dev/" },
    { id: "workspace", name: "Workspace", role: "Pins, notes, recent work", href: "https://morpheus-workspace-cero.pages.dev/" },
    { id: "tools", name: "Tools", role: "Everyday utilities", href: "https://morpheus-tools-cero.pages.dev/" },
    { id: "docs", name: "Docs", role: "Document editing", href: "https://morpheus-docs-cero.pages.dev/" },
    { id: "sheets", name: "Sheets", role: "Spreadsheets", href: "https://morpheus-spreadsheet-cero.pages.dev/" },
    { id: "slides", name: "Slides", role: "Presentations", href: "https://morpheus-slides-cero.pages.dev/" },
    { id: "pdf", name: "PDF", role: "PDF workbench", href: "https://morpheus-pdf-cero.pages.dev/" },
    { id: "draw", name: "Whiteboard", role: "Freeform drawing", href: "https://morpheus-draw-cero.pages.dev/" },
  ];

  const style = document.createElement("style");
  style.dataset.morpheusApps = "";
  style.textContent = `
    .m-strike {
      position: relative;
      display: inline-block;
    }

    .m-strike::after {
      content: "";
      position: absolute;
      top: 54%;
      right: -3%;
      left: -3%;
      height: 2px;
      background: currentColor;
      transform-origin: left center;
      animation: m-strike-draw 640ms cubic-bezier(0.2, 0.8, 0.2, 1) 180ms both;
      pointer-events: none;
    }

    @keyframes m-strike-draw {
      from { transform: scaleX(0) rotate(-0.8deg); }
      to { transform: scaleX(1) rotate(-0.8deg); }
    }

    @media (prefers-reduced-motion: reduce) {
      .m-strike::after {
        animation: none;
        transform: scaleX(1) rotate(-0.8deg);
      }
    }

    .m-apps {
      position: fixed;
      right: max(16px, env(safe-area-inset-right));
      bottom: max(16px, env(safe-area-inset-bottom));
      z-index: 1200;
      color: #0a0a0a;
      font-family: ui-monospace, "SFMono-Regular", "Cascadia Mono", "Courier New", monospace;
      font-size: 11px;
      line-height: 1.3;
    }

    .m-apps__toggle {
      display: flex;
      align-items: center;
      gap: 8px;
      min-height: 38px;
      padding: 9px 13px;
      border: 2px solid #0a0a0a;
      background: #f3eee3;
      box-shadow: 4px 4px 0 #0a0a0a;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.09em;
      text-transform: uppercase;
      cursor: pointer;
      list-style: none;
      user-select: none;
    }

    .m-apps__toggle::-webkit-details-marker { display: none; }

    .m-apps__toggle:hover,
    .m-apps[open] .m-apps__toggle {
      background: #0a0a0a;
      color: #f3eee3;
    }

    .m-apps__dot {
      width: 7px;
      height: 7px;
      flex: none;
      background: #ff2c77;
    }

    .m-apps__panel {
      position: absolute;
      right: 0;
      bottom: calc(100% + 12px);
      width: min(286px, calc(100vw - 32px));
      max-height: min(70vh, 520px);
      padding: 7px;
      overflow: auto;
      border: 2px solid #0a0a0a;
      background: #f3eee3;
      box-shadow: 6px 6px 0 #0a0a0a;
    }

    .m-apps__title {
      padding: 7px 9px 8px;
      border-bottom: 1px solid rgba(10, 10, 10, 0.28);
      font-size: 9px;
      font-weight: 700;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      opacity: 0.64;
    }

    .m-apps__link {
      display: grid;
      grid-template-columns: 1fr auto;
      gap: 1px 10px;
      padding: 8px 9px;
      color: inherit;
      text-decoration: none;
    }

    .m-apps__link + .m-apps__link { border-top: 1px dotted rgba(10, 10, 10, 0.22); }

    .m-apps__link:hover {
      background: #0a0a0a;
      color: #f3eee3;
    }

    .m-apps__link[aria-current="page"] {
      background: #0a0a0a;
      color: #f3eee3;
    }

    .m-apps__link[aria-current="page"] .m-apps__role { opacity: 0.7; }

    .m-apps__name {
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
    }

    .m-apps__role {
      grid-column: 1;
      font-size: 9.5px;
      opacity: 0.62;
    }

    .m-apps__open {
      grid-column: 2;
      grid-row: 1 / span 2;
      align-self: center;
      font-size: 12px;
      opacity: 0.4;
    }

    .m-apps__note {
      padding: 9px;
      border-top: 1px solid rgba(10, 10, 10, 0.28);
      font-size: 9.5px;
      line-height: 1.45;
      opacity: 0.7;
    }

    .m-status {
      width: min(540px, calc(100vw - 32px));
      max-height: calc(100vh - 40px);
      padding: 0;
      overflow: auto;
      border: 2px solid #0a0a0a;
      background: #f3eee3;
      color: #0a0a0a;
      box-shadow: 8px 8px 0 #ff2c77;
      font-family: ui-monospace, "SFMono-Regular", "Cascadia Mono", "Courier New", monospace;
    }

    .m-status::backdrop {
      background: rgba(10, 10, 10, 0.66);
      backdrop-filter: blur(2px);
    }

    .m-status__form { padding: clamp(20px, 4vw, 30px); }

    .m-status__eyebrow {
      font-size: 9.5px;
      font-weight: 700;
      letter-spacing: 0.12em;
      text-transform: uppercase;
    }

    .m-status__title {
      max-width: 16ch;
      margin-top: 8px;
      font-family: "Arial Black", "Helvetica Neue", Arial, sans-serif;
      font-size: clamp(1.6rem, 5vw, 2.3rem);
      font-weight: 900;
      line-height: 0.96;
      letter-spacing: -0.02em;
      text-transform: uppercase;
    }

    .m-status__copy {
      margin-top: 15px;
      font-family: Georgia, "Times New Roman", serif;
      font-size: 15px;
      line-height: 1.5;
    }

    .m-status__copy strong { color: #c2185b; }

    .m-status__meta {
      margin-top: 12px;
      padding-top: 10px;
      border-top: 1px solid #0a0a0a;
      font-size: 11px;
      line-height: 1.5;
      opacity: 0.72;
    }

    .m-status__actions {
      display: flex;
      flex-wrap: wrap;
      gap: 9px;
      margin-top: 20px;
    }

    .m-status__button {
      display: inline-flex;
      align-items: center;
      min-height: 38px;
      padding: 9px 13px;
      border: 1px solid #0a0a0a;
      background: transparent;
      color: inherit;
      font: inherit;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-decoration: none;
      text-transform: uppercase;
      cursor: pointer;
    }

    .m-status__button:hover {
      background: #0a0a0a;
      color: #f3eee3;
    }

    .m-status__button--bright {
      background: #ff2c77;
      color: #0a0a0a;
    }

    .m-status__button--bright:hover {
      background: #0a0a0a;
      color: #f3eee3;
    }

    @media (max-width: 540px) {
      .m-apps {
        right: 12px;
        bottom: max(12px, env(safe-area-inset-bottom));
      }

      .m-apps__toggle {
        min-height: 42px;
        padding: 9px 11px;
      }

      .m-apps__panel {
        width: min(270px, calc(100vw - 24px));
      }
    }
  `;
  document.head.append(style);

  /* The launcher. A details element keeps it keyboard-friendly with no JS
     beyond opening and closing the panel. */
  const dock = document.createElement("details");
  dock.className = "m-apps";

  const toggle = document.createElement("summary");
  toggle.className = "m-apps__toggle";
  toggle.innerHTML = '<span class="m-apps__dot" aria-hidden="true"></span><span>Morpheus apps</span>';

  const panel = document.createElement("nav");
  panel.className = "m-apps__panel";
  panel.setAttribute("aria-label", "Morpheus apps");

  const title = document.createElement("p");
  title.className = "m-apps__title";
  title.textContent = "Every open desk";
  panel.append(title);

  apps.forEach((app) => {
    const link = document.createElement("a");
    link.className = "m-apps__link";
    link.href = app.href;
    if (app.id === current) link.setAttribute("aria-current", "page");

    const name = document.createElement("span");
    name.className = "m-apps__name";
    name.textContent = app.name;

    const role = document.createElement("span");
    role.className = "m-apps__role";
    role.textContent = app.role;

    const arrow = document.createElement("span");
    arrow.className = "m-apps__open";
    arrow.setAttribute("aria-hidden", "true");
    arrow.textContent = app.id === current ? "●" : "↗";

    link.append(name, role, arrow);
    panel.append(link);
  });

  const note = document.createElement("p");
  note.className = "m-apps__note";
  note.innerHTML =
    "Six tools are open. The other eighteen departments are <strong>Under Development &amp; Stay Tuned</strong>.";
  panel.append(note);

  dock.append(toggle, panel);
  document.body.append(dock);

  document.addEventListener("click", (event) => {
    if (dock.open && !dock.contains(event.target)) dock.open = false;
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && dock.open) dock.open = false;
  });

  /* The development notice. */
  const dialog = document.createElement("dialog");
  dialog.className = "m-status";
  dialog.id = "morpheus-development-status";
  dialog.setAttribute("aria-labelledby", "morpheus-development-title");
  dialog.innerHTML = `
    <form method="dialog" class="m-status__form">
      <p class="m-status__eyebrow">Morpheus · work in progress</p>
      <h2 class="m-status__title" id="morpheus-development-title">Under Development &amp; Stay Tuned</h2>
      <p class="m-status__copy">
        <strong data-m-status-name>This department</strong> is still on the bench. It stays in
        the catalog so you can see where it belongs, but it does not open until it has passed
        the desk test.
      </p>
      <p class="m-status__meta">
        Six tools are open now: Docs, Sheets, Slides, PDF, Whiteboard, and Tools. Every other
        department is Under Development &amp; Stay Tuned.
      </p>
      <div class="m-status__actions">
        <button class="m-status__button" value="close" type="submit">Keep browsing</button>
        <a class="m-status__button m-status__button--bright" href="https://morpheus-cero.pages.dev/#apps">
          See the open apps <span aria-hidden="true">&rarr;</span>
        </a>
      </div>
    </form>
  `;
  document.body.append(dialog);

  const nameSlot = dialog.querySelector("[data-m-status-name]");

  function showStatus(name) {
    if (nameSlot) nameSlot.textContent = name || "This department";
    if (typeof dialog.showModal === "function") dialog.showModal();
    else window.alert("Under Development & Stay Tuned");
  }

  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });

  document.addEventListener("click", (event) => {
    const trigger = event.target.closest("[data-unavailable]");
    if (!trigger) return;
    event.preventDefault();
    showStatus(trigger.dataset.unavailable);
  });

  document.querySelectorAll("[data-unavailable]").forEach((trigger) => {
    trigger.setAttribute("aria-haspopup", "dialog");
    trigger.setAttribute("title", "Under Development & Stay Tuned");
  });

  window.MorpheusApps = { apps, showStatus, closeStatus: () => dialog.close() };
})();
