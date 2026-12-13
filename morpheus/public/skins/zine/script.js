/* Morpheus · Hand-drawn zine skin
   Search the shelves, open one answer, leave a note. */
(() => {
  "use strict";

  document.documentElement.classList.add("js");

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const scrollBehavior = () => (reduceMotion.matches ? "auto" : "smooth");

  /* ---------- Search the field guide ---------- */

  const searchForm = $("[data-search]");
  const searchInput = searchForm ? $("input", searchForm) : null;
  const searchMessage = $("[data-search-message]");
  const indexStatus = $("[data-index-status]");
  const index = $("#desks");
  const indexTitle = $("#index-title");
  const emptyNote = $("[data-empty]");
  const showAllButton = $("[data-show-all]");
  const families = $$(".family");
  const desks = $$(".desk");

  const defaultIndexStatus = indexStatus ? indexStatus.textContent.trim() : "";
  const defaultSearchMessage = searchMessage ? searchMessage.textContent.trim() : "";

  families.forEach((family) => {
    family.dataset.total = String($$(".desk", family).length);
    family.dataset.label = $(".family__head h3", family)?.textContent.trim() || "shelf";
  });

  const normalize = (value = "") =>
    value
      .toLowerCase()
      .replace(/[^\w\s-]/g, " ")
      .replace(/\s+/g, " ")
      .trim();

  const countLabel = (count, total) =>
    count === total ? `${total} ${total === 1 ? "desk" : "desks"}` : `${count} of ${total}`;

  function applyFilter(query = "") {
    const tokens = normalize(query).split(" ").filter(Boolean);
    const hasQuery = tokens.length > 0;
    let matches = 0;

    families.forEach((family) => {
      let familyMatches = 0;
      $$(".desk", family).forEach((desk) => {
        const haystack = normalize(`${desk.dataset.name || ""} ${desk.dataset.tasks || ""}`);
        const match = !hasQuery || tokens.every((token) => haystack.includes(token));
        desk.hidden = !match;
        desk.classList.toggle("is-match", match && hasQuery);
        if (match) familyMatches += 1;
      });

      const count = $(".family__count", family);
      if (count) count.textContent = countLabel(familyMatches, Number(family.dataset.total) || 0);
      family.hidden = hasQuery && familyMatches === 0;
      matches += familyMatches;
    });

    const cleanQuery = query.trim().replace(/\s+/g, " ");

    if (!hasQuery) {
      if (indexStatus) indexStatus.textContent = defaultIndexStatus;
      if (searchMessage) searchMessage.textContent = defaultSearchMessage;
      if (emptyNote) emptyNote.hidden = true;
      return matches;
    }

    if (searchMessage) {
      searchMessage.textContent =
        matches > 0
          ? `${matches} ${matches === 1 ? "desk" : "desks"} match “${cleanQuery}” — 6 tools open, 18 Under Development & Stay Tuned.`
          : `No desk matches “${cleanQuery}” yet. Try another task, or browse all 24 desks.`;
    }

    if (indexStatus) {
      indexStatus.textContent =
        matches > 0
          ? `${matches} ${matches === 1 ? "desk" : "desks"} match “${cleanQuery}”.`
          : `No desk matches “${cleanQuery}”. 24 desks drawn, 6 tools inked.`;
    }

    if (emptyNote) emptyNote.hidden = matches > 0;
    return matches;
  }

  function focusIndexResult() {
    const firstMatch = desks.find((desk) => !desk.hidden);
    if (firstMatch) {
      firstMatch.focus({ preventScroll: true });
      return;
    }
    if (indexTitle) {
      indexTitle.setAttribute("tabindex", "-1");
      indexTitle.focus({ preventScroll: true });
    }
  }

  function searchAndShow(query, options = {}) {
    applyFilter(query);
    if (!options.scroll || !index) return;
    index.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
    window.setTimeout(focusIndexResult, reduceMotion.matches ? 0 : 380);
  }

  if (searchForm && searchInput) {
    searchForm.addEventListener("submit", (event) => {
      event.preventDefault();
      searchAndShow(searchInput.value, { scroll: true });
    });

    let searchTimer = 0;
    searchInput.addEventListener("input", () => {
      window.clearTimeout(searchTimer);
      searchTimer = window.setTimeout(() => applyFilter(searchInput.value), 130);
    });

    searchInput.addEventListener("keydown", (event) => {
      if (event.key !== "Escape" || !searchInput.value) return;
      searchInput.value = "";
      applyFilter("");
      event.stopPropagation();
    });
  }

  /* Quick tasks are searches with a head start. */
  $$("[data-task]").forEach((button) => {
    button.addEventListener("click", () => {
      if (!searchInput) return;
      searchInput.value = button.dataset.task || "";
      searchAndShow(searchInput.value, { scroll: true });
    });
  });

  /* The search sticker in the top bar brings the finder into view. */
  $$("[data-focus-search]").forEach((button) => {
    button.addEventListener("click", () => {
      if (!searchInput) return;
      searchInput.scrollIntoView({ behavior: scrollBehavior(), block: "center" });
      window.setTimeout(
        () => searchInput.focus({ preventScroll: true }),
        reduceMotion.matches ? 0 : 360,
      );
    });
  });

  /* A desk opens its app when one is live. The unavailable ones are buttons;
     the shared app script explains that they are Under Development. */

  if (showAllButton) {
    showAllButton.addEventListener("click", () => {
      if (searchInput) searchInput.value = "";
      applyFilter("");
      if (index) index.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
    });
  }

  /* ---------- One answer open at a time ---------- */

  const faqItems = $$(".faq details");
  faqItems.forEach((item) => {
    item.addEventListener("toggle", () => {
      if (!item.open) return;
      faqItems.forEach((other) => {
        if (other !== item) other.open = false;
      });
    });
  });

  /* ---------- The note list ---------- */

  const joinForm = $("[data-join]");
  const joinStatus = $("[data-join-status]");

  if (joinForm) {
    joinForm.noValidate = true;
    const emailInput = $("input[type='email']", joinForm);

    const clearStatus = () => {
      if (joinStatus) joinStatus.textContent = "";
      if (emailInput) emailInput.removeAttribute("aria-invalid");
    };

    if (emailInput) {
      emailInput.addEventListener("input", clearStatus);
    }

    joinForm.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!emailInput) return;

      const value = emailInput.value.trim();
      const looksComplete = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);

      if (!looksComplete) {
        if (joinStatus) {
          joinStatus.textContent = "That address looks unfinished. Add a full email, like you@example.com.";
        }
        emailInput.setAttribute("aria-invalid", "true");
        emailInput.focus();
        return;
      }

      clearStatus();
      if (joinStatus) {
        joinStatus.textContent =
          "This is a sketch, so nothing was sent. When new tools open, the note will arrive once — no noise.";
      }
      joinForm.reset();
    });
  }

  /* ---------- Rail scrollspy ---------- */

  const railLinks = $$(".rail__link");
  const sections = railLinks
    .map((link) => {
      const href = link.getAttribute("href") || "";
      return href.startsWith("#") ? document.querySelector(href) : null;
    })
    .filter(Boolean);

  function setCurrentSection(id) {
    railLinks.forEach((link) => {
      const isCurrent = link.getAttribute("href") === `#${id}`;
      link.classList.toggle("is-active", isCurrent);
      if (isCurrent) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
  }

  if ("IntersectionObserver" in window && sections.length > 0) {
    const spy = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible?.target.id) setCurrentSection(visible.target.id);
      },
      { rootMargin: "-18% 0px -58% 0px", threshold: [0, 0.2, 0.5] },
    );
    sections.forEach((section) => spy.observe(section));
  }
})();
