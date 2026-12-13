/* Morpheus · One-bit desktop skin
   A small system: clock, search, shelves, and one saved note. */
(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  /* ---------- System clock ---------- */

  const clocks = $$("[data-clock]");
  const dateLine = $("[data-date]");

  function setClock() {
    const now = new Date();
    const time = new Intl.DateTimeFormat(undefined, {
      hour: "numeric",
      minute: "2-digit",
    }).format(now);
    clocks.forEach((clock) => {
      clock.textContent = time;
      if (clock instanceof HTMLTimeElement) clock.dateTime = now.toISOString();
    });
    if (dateLine) {
      dateLine.textContent = new Intl.DateTimeFormat(undefined, {
        weekday: "long",
        month: "long",
        day: "numeric",
      }).format(now);
    }
  }

  setClock();
  window.setInterval(setClock, 30000);

  /* ---------- Window boot order ---------- */

  $$(".window").forEach((windowEl, index) => {
    windowEl.style.setProperty("--boot", String(index));
  });

  /* ---------- Search and shelves ---------- */

  const searchForm = $("[data-search]");
  const searchInput = searchForm ? $("input", searchForm) : null;
  const searchMessage = $("[data-search-message]");
  const indexStatus = $("[data-index-status]");
  const familyStatus = $("[data-family-status]");
  const filterLabel = $("[data-filter-label]");
  const familyButtons = $$("[data-family]");
  const files = $$(".file");
  const indexWindow = $("#desks");
  const indexHeading = $("#index-title");
  const showAllButton = $("[data-show-all]");

  const familyNames = {
    docs: "Documents",
    pictures: "Pictures",
    sound: "Sound",
    motion: "Motion & 3D",
    code: "Code",
    plans: "Plans & everyday",
  };

  const normalize = (value) =>
    value
      .toLowerCase()
      .replace(/[^\w\s-]/g, " ")
      .replace(/\s+/g, " ")
      .trim();

  let activeFamily = null;
  let searchTimer = 0;
  let focusTimer = 0;

  function syncFamilyButtons() {
    familyButtons.forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.family === activeFamily));
    });
  }

  function defaultMessages() {
    return {
      hero: "24 desks open. 6 tools live. 18 Under Development & Stay Tuned.",
      index: "24 desks open. 6 tools live.",
      family: "Open a shelf to filter the index. Six tools are live.",
    };
  }

  function applyFilters(options = {}) {
    const query = typeof options.query === "string" ? options.query : searchInput ? searchInput.value : "";
    const family = options.family === undefined ? activeFamily : options.family;
    const tokens = normalize(query).split(" ").filter(Boolean);
    const familyName = family ? familyNames[family] || family : "";

    let hits = 0;
    files.forEach((file) => {
      const haystack = normalize(`${file.dataset.name || ""} ${file.dataset.tasks || ""}`);
      const matchesQuery = tokens.length === 0 || tokens.every((token) => haystack.includes(token));
      const matchesFamily = !family || file.dataset.family === family;
      const match = matchesQuery && matchesFamily;
      file.classList.toggle("is-hit", match && (tokens.length > 0 || Boolean(family)));
      file.classList.toggle("is-muted", !match && (tokens.length > 0 || Boolean(family)));
      if (match) hits += 1;
    });

    const defaults = defaultMessages();
    const scope = familyName ? `the ${familyName} shelf` : "the index";
    const hasFilter = tokens.length > 0 || Boolean(family);

    if (!hasFilter) {
      if (searchMessage) searchMessage.textContent = defaults.hero;
      if (indexStatus) indexStatus.textContent = defaults.index;
      if (familyStatus) familyStatus.textContent = defaults.family;
      if (filterLabel) filterLabel.textContent = "All desks";
    } else {
      const quoted = query.trim();
      const countText = `${hits} ${hits === 1 ? "desk" : "desks"}`;
      if (hits > 0) {
        const heroMessage = tokens.length
          ? `${countText} match “${quoted}” on ${scope}. 6 tools live; the rest Under Development & Stay Tuned.`
          : `${countText} on ${scope}. 6 tools live; the rest Under Development & Stay Tuned.`;
        if (searchMessage) searchMessage.textContent = heroMessage;
        if (indexStatus) indexStatus.textContent = tokens.length ? `${countText} match “${quoted}”.` : `${countText} on this shelf.`;
        if (familyStatus) {
          familyStatus.textContent = family
            ? `Showing the ${familyName} shelf — ${hits} desks, 6 tools live overall.`
            : "Searching every shelf. Nothing to install.";
        }
        if (filterLabel) filterLabel.textContent = tokens.length ? quoted : familyName;
      } else {
        const miss = tokens.length
          ? `No desk matches “${quoted}” on ${scope}. Try another task.`
          : `The ${familyName} shelf is quiet right now.`;
        if (searchMessage) searchMessage.textContent = miss;
        if (indexStatus) indexStatus.textContent = tokens.length ? "No matching desk. Try another task." : "No desks on this shelf yet.";
        if (familyStatus) familyStatus.textContent = miss;
        if (filterLabel) filterLabel.textContent = tokens.length ? quoted : familyName;
      }
    }

    if (options.scroll && indexWindow) {
      indexWindow.scrollIntoView({
        behavior: reduceMotion.matches ? "auto" : "smooth",
        block: "start",
      });
      window.clearTimeout(focusTimer);
      focusTimer = window.setTimeout(
        () => {
          const firstHit = files.find((file) => file.classList.contains("is-hit"));
          if (firstHit) {
            firstHit.focus({ preventScroll: true });
          } else if (indexHeading) {
            indexHeading.setAttribute("tabindex", "-1");
            indexHeading.focus({ preventScroll: true });
          }
        },
        reduceMotion.matches ? 0 : 420,
      );
    }
  }

  if (searchForm && searchInput) {
    searchForm.addEventListener("submit", (event) => {
      event.preventDefault();
      activeFamily = null;
      syncFamilyButtons();
      applyFilters({ query: searchInput.value, scroll: true });
    });

    searchInput.addEventListener("input", () => {
      activeFamily = null;
      syncFamilyButtons();
      window.clearTimeout(searchTimer);
      searchTimer = window.setTimeout(() => {
        applyFilters({ query: searchInput.value });
      }, 140);
    });

    searchInput.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      if (!searchInput.value && !activeFamily) return;
      searchInput.value = "";
      activeFamily = null;
      syncFamilyButtons();
      applyFilters({ query: "" });
      event.stopPropagation();
    });
  }

  /* "/" focuses the finder. */
  document.addEventListener("keydown", (event) => {
    if (event.key !== "/" || !searchInput) return;
    const target = event.target;
    if (
      target instanceof HTMLElement &&
      (target.closest("input, textarea, select") || target.isContentEditable)
    ) {
      return;
    }
    event.preventDefault();
    searchInput.focus();
    searchInput.select();
  });

  /* Quick tasks are just searches with a head start. */
  $$("[data-task]").forEach((button) => {
    button.addEventListener("click", () => {
      const task = button.dataset.task || "";
      if (!searchInput) return;
      searchInput.value = task;
      activeFamily = null;
      syncFamilyButtons();
      applyFilters({ query: task, scroll: true });
    });
  });

  /* Folder shelves filter the index. */
  familyButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const family = button.dataset.family;
      if (!family) return;
      activeFamily = activeFamily === family ? null : family;
      syncFamilyButtons();
      if (searchInput) searchInput.value = "";
      applyFilters({ query: "", family: activeFamily, scroll: true });
    });
  });

  if (showAllButton) {
    showAllButton.addEventListener("click", () => {
      activeFamily = null;
      syncFamilyButtons();
      if (searchInput) searchInput.value = "";
      applyFilters({ query: "" });
      if (searchInput) searchInput.focus();
    });
  }

  /* ---------- One saved note ---------- */

  const pinButton = $("[data-pin]");
  const pinStatus = $("[data-pin-status]");
  const STORAGE_KEY = "morpheus-onebit-note";

  const readStoredNote = () => {
    try {
      return window.localStorage.getItem(STORAGE_KEY) === "1";
    } catch (error) {
      return false;
    }
  };

  const storeNote = (pinned) => {
    try {
      if (pinned) window.localStorage.setItem(STORAGE_KEY, "1");
      else window.localStorage.removeItem(STORAGE_KEY);
      return true;
    } catch (error) {
      return false;
    }
  };

  let notePinned = readStoredNote();

  function renderNote() {
    if (!pinButton || !pinStatus) return;
    pinButton.setAttribute("aria-pressed", String(notePinned));
    pinButton.textContent = notePinned ? "Note pinned" : "Pin this note";
    if (!notePinned) {
      pinStatus.textContent = "Not saved. Notes live in this browser.";
      return;
    }
    const today = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(new Date());
    pinStatus.textContent = `Pinned in this browser · ${today}. No account, no cloud.`;
  }

  if (pinButton) {
    renderNote();
    pinButton.addEventListener("click", () => {
      const next = !notePinned;
      if (!storeNote(next)) {
        if (pinStatus) pinStatus.textContent = "This browser blocked local storage. The note was not saved.";
        return;
      }
      notePinned = next;
      renderNote();
    });
  }

  /* ---------- One answer open at a time ---------- */

  const faqItems = $$(".help details");
  faqItems.forEach((item) => {
    item.addEventListener("toggle", () => {
      if (!item.open) return;
      faqItems.forEach((other) => {
        if (other !== item) other.open = false;
      });
    });
  });
})();
