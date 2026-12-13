/* Morpheus · Magazine skin
   Search, small honest interactions, and a watching eye. */
(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  /* ---------- Search the catalog ---------- */

  const searchForm = $("[data-search]");
  const searchInput = searchForm ? $("input", searchForm) : null;
  const status = $("[data-search-status]");
  const topbar = $(".topbar");
  const departments = $$(".dept");
  const indexSection = $("#desks");

  const normalize = (value) =>
    value
      .toLowerCase()
      .replace(/[^\w\s-]/g, " ")
      .replace(/\s+/g, " ")
      .trim();

  let searchTimer = 0;

  function announce(message) {
    if (!status) return;
    status.textContent = message;
    if (topbar) topbar.classList.toggle("is-searching", Boolean(message));
  }

  function runSearch(value, options = {}) {
    const query = normalize(value);
    const { scroll = false } = options;

    if (!query) {
      departments.forEach((dept) => {
        dept.classList.remove("is-hit", "is-muted");
      });
      announce("");
      return;
    }

    const tokens = query.split(" ").filter(Boolean);
    let hits = 0;

    departments.forEach((dept) => {
      const haystack = normalize(`${dept.dataset.name || ""} ${dept.dataset.tasks || ""}`);
      const matches = tokens.every((token) => haystack.includes(token));
      dept.classList.toggle("is-hit", matches);
      dept.classList.toggle("is-muted", !matches);
      if (matches) hits += 1;
    });

    if (hits === 0) {
      announce(`No desk matches “${value.trim()}”. Try another task, or browse all 24 desks.`);
      return;
    }

    const label = hits === 1 ? "desk covers" : "desks cover";
    announce(
      `${hits} ${label} “${value.trim()}”. Six tools are open; the rest are Under Development & Stay Tuned.`,
    );

    if (scroll && indexSection) {
      indexSection.scrollIntoView({
        behavior: reduceMotion.matches ? "auto" : "smooth",
        block: "start",
      });
      const firstHit = departments.find((dept) => dept.classList.contains("is-hit"));
      const focusTarget = firstHit?.querySelector(".dept__hit") || firstHit;
      if (focusTarget) {
        window.setTimeout(() => {
          focusTarget.setAttribute("tabindex", "-1");
          focusTarget.focus({ preventScroll: true });
        }, reduceMotion.matches ? 0 : 450);
      }
    }
  }

  if (searchForm && searchInput) {
    searchForm.addEventListener("submit", (event) => {
      event.preventDefault();
      runSearch(searchInput.value, { scroll: true });
    });

    searchInput.addEventListener("input", () => {
      window.clearTimeout(searchTimer);
      searchTimer = window.setTimeout(() => runSearch(searchInput.value), 160);
    });

    searchInput.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        searchInput.value = "";
        runSearch("");
        searchInput.blur();
      }
    });
  }

  /* "/" jumps to search, the way a desk should behave. */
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

  /* Task words everywhere feed the same search. */
  $$("[data-task]").forEach((button) => {
    button.addEventListener("click", () => {
      const task = button.dataset.task || "";
      if (searchInput) {
        searchInput.value = task;
        runSearch(task, { scroll: true });
      }
    });
  });

  /* ---------- The list ---------- */

  const joinForm = $("[data-join]");
  const joinStatus = joinForm ? $(".join__status", joinForm.parentElement) : null;

  if (joinForm && joinStatus) {
    const joinInput = $("input", joinForm);
    joinForm.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!joinInput) return;
      if (!joinInput.value.trim() || !joinInput.checkValidity()) {
        joinStatus.textContent = "Enter an email address the desk can reach.";
        joinInput.focus();
        return;
      }
      joinStatus.textContent = "Noted. We will write when new tools open.";
      joinForm.reset();
    });
  }

  /* ---------- One question at a time ---------- */

  const faqItems = $$(".faq details");
  faqItems.forEach((item) => {
    item.addEventListener("toggle", () => {
      if (!item.open) return;
      faqItems.forEach((other) => {
        if (other !== item) other.open = false;
      });
    });
  });

  /* ---------- Rail: where am I ---------- */

  const navLinks = $$(".rail__link");
  const navTargets = navLinks
    .map((link) => {
      const id = link.getAttribute("href");
      return id && id.startsWith("#") ? document.getElementById(id.slice(1)) : null;
    })
    .filter(Boolean);

  if ("IntersectionObserver" in window && navTargets.length) {
    const setActive = () => {
      let current = null;
      for (const section of navTargets) {
        if (section.getBoundingClientRect().top <= window.innerHeight * 0.42) {
          current = section;
        }
      }
      navLinks.forEach((link) => {
        const isActive =
          current && link.getAttribute("href") === `#${current.id}`;
        link.classList.toggle("is-active", Boolean(isActive));
        if (isActive) link.setAttribute("aria-current", "page");
        else link.removeAttribute("aria-current");
      });
    };

    let ticking = false;
    window.addEventListener(
      "scroll",
      () => {
        if (ticking) return;
        ticking = true;
        window.requestAnimationFrame(() => {
          setActive();
          ticking = false;
        });
      },
      { passive: true },
    );
    setActive();
  }

  /* ---------- The eye follows the pointer ---------- */

  const poster = $(".poster");
  const posterEye = $(".poster__eye");

  if (poster && posterEye && !reduceMotion.matches) {
    const watchCircles = $$("circle", posterEye).filter((circle) => {
      const cx = Number(circle.getAttribute("cx"));
      const cy = Number(circle.getAttribute("cy"));
      return cx > 260 && cx < 330 && cy > 425 && cy < 478;
    });

    let frame = 0;
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;

    const tick = () => {
      currentX += (targetX - currentX) * 0.18;
      currentY += (targetY - currentY) * 0.18;
      watchCircles.forEach((circle) => {
        circle.setAttribute("transform", `translate(${currentX.toFixed(2)} ${currentY.toFixed(2)})`);
      });
      if (Math.abs(targetX - currentX) > 0.05 || Math.abs(targetY - currentY) > 0.05) {
        frame = window.requestAnimationFrame(tick);
      } else {
        frame = 0;
      }
    };

    poster.addEventListener("pointermove", (event) => {
      const rect = poster.getBoundingClientRect();
      const relX = (event.clientX - rect.left) / rect.width - 0.5;
      const relY = (event.clientY - rect.top) / rect.height - 0.5;
      targetX = Math.max(-9, Math.min(9, relX * 22));
      targetY = Math.max(-8, Math.min(8, relY * 18));
      if (!frame) frame = window.requestAnimationFrame(tick);
    });

    poster.addEventListener("pointerleave", () => {
      targetX = 0;
      targetY = 0;
      if (!frame) frame = window.requestAnimationFrame(tick);
    });
  }

  /* ---------- Reveal the spread ---------- */

  if (reduceMotion.matches || !("IntersectionObserver" in window)) return;

  const revealTargets = [
    ...$$(".pick"),
    $(".index-head"),
    $(".index-grid"),
    $(".manifesto__grid"),
    $(".promise-grid"),
    $(".route"),
    $(".build__head"),
    $(".build__grid"),
    $(".build-note"),
    ...$$(".questions > *"),
    ...$$(".faq details"),
    $(".footer__top"),
  ].filter(Boolean);

  revealTargets.forEach((element) => element.classList.add("reveal"));

  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        revealObserver.unobserve(entry.target);
      });
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
  );

  revealTargets.forEach((element) => revealObserver.observe(element));
})();
