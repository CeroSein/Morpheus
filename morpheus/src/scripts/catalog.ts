import gsap from "gsap";

function boot() {
  const form = document.getElementById("catalog-search-form") as
    | HTMLFormElement
    | null;
  const input = document.getElementById("catalog-search") as
    | HTMLInputElement
    | null;
  const countEl = document.getElementById("index-count");
  const countLabel = document.getElementById("index-count-label");
  const list = document.getElementById("index-list");
  const empty = document.getElementById("index-empty");
  const emptyClear = document.getElementById("index-empty-clear");
  const clearButton = document.getElementById("search-clear");
  const cardWrap = document.querySelector(".index-wrap");
  const card = document.getElementById("index-card");
  const tickerTrack = document.getElementById("ticker-track");
  const pauseButton = document.getElementById("ticker-pause") as
    | HTMLButtonElement
    | null;
  const developmentDialog = document.getElementById(
    "development-dialog",
  ) as HTMLDialogElement | null;
  const developmentName = developmentDialog?.querySelector<HTMLElement>(
    "[data-development-name]",
  );

  if (!form || !input || !countEl || !countLabel || !list || !empty) {
    return;
  }

  const items = Array.from(
    list.querySelectorAll<HTMLLIElement>(".index-list__item"),
  );
  const reduced = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  let debounceTimer: number | undefined;

  const normalize = (value: string) =>
    value.toLowerCase().replace(/\s+/g, " ").trim();

  const readQuery = () => normalize(input.value);

  const updateClear = () => {
    if (clearButton) {
      clearButton.hidden = input.value.length === 0;
    }
  };

  const syncUrl = (query: string) => {
    const url = new URL(window.location.href);
    if (query) {
      url.searchParams.set("q", input.value.trim());
    } else {
      url.searchParams.delete("q");
    }
    window.history.replaceState({}, "", url.toString());
  };

  const pulseCard = () => {
    if (reduced || !cardWrap) {
      return;
    }
    gsap.fromTo(
      cardWrap,
      { y: 0 },
      {
        y: -4,
        duration: 0.09,
        repeat: 1,
        yoyo: true,
        ease: "power2.out",
        clearProps: "y",
      },
    );
  };

  const focusIndexTitle = () => {
    const heading = document.getElementById("index-title");
    if (!heading) {
      return;
    }
    heading.setAttribute("tabindex", "-1");
    heading.focus({ preventScroll: true });
  };

  const revealIndex = () => {
    if (!card || !window.matchMedia("(max-width: 980px)").matches) {
      return;
    }
    card.scrollIntoView({
      behavior: reduced ? "auto" : "smooth",
      block: "center",
    });
  };

  const animateVisible = () => {
    if (reduced) {
      return;
    }
    const visible = items.filter((item) => !item.hidden);
    if (visible.length === 0) {
      return;
    }
    gsap.fromTo(
      visible,
      { opacity: 0.15, y: 3 },
      {
        opacity: 1,
        y: 0,
        duration: 0.2,
        stagger: 0.008,
        overwrite: true,
        clearProps: "opacity,transform",
      },
    );
  };

  const applyFilter = ({
    animate = true,
    sync = true,
  }: { animate?: boolean; sync?: boolean } = {}) => {
    const query = readQuery();
    const tokens = query ? query.split(" ") : [];
    let count = 0;

    items.forEach((item) => {
      const haystack = item.dataset.search ?? "";
      const match = tokens.every((token) => haystack.includes(token));
      item.hidden = !match;
      if (match) {
        count += 1;
      }
    });

    countEl.textContent = String(count);
    if (query) {
      countLabel.textContent = count === 1 ? "match" : "matches";
    } else {
      countLabel.textContent = "departments";
    }

    card?.classList.toggle("is-filtered", Boolean(query));
    empty.hidden = count !== 0;
    if (animate) {
      animateVisible();
    }
    if (sync) {
      syncUrl(query);
    }
  };

  const clearSearch = () => {
    input.value = "";
    updateClear();
    applyFilter({ animate: true });
    input.focus();
  };

  input.addEventListener("input", () => {
    updateClear();
    window.clearTimeout(debounceTimer);
    debounceTimer = window.setTimeout(() => {
      applyFilter({ animate: true });
    }, 140);
  });

  input.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && input.value) {
      event.preventDefault();
      clearSearch();
    }
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    window.clearTimeout(debounceTimer);
    applyFilter({ animate: true });
    pulseCard();
    revealIndex();
    focusIndexTitle();
  });

  document.querySelectorAll<HTMLButtonElement>(".task-link").forEach((button) => {
    button.addEventListener("click", () => {
      input.value = button.dataset.task ?? "";
      updateClear();
      applyFilter({ animate: true });
      pulseCard();
      revealIndex();
      focusIndexTitle();
    });
  });

  document.querySelectorAll<HTMLButtonElement>(".desk-task").forEach((button) => {
    button.addEventListener("click", () => {
      input.value = button.dataset.task ?? "";
      updateClear();
      applyFilter({ animate: true });
      pulseCard();
      card?.scrollIntoView({
        behavior: reduced ? "auto" : "smooth",
        block: "center",
      });
      focusIndexTitle();
    });
  });

  clearButton?.addEventListener("click", clearSearch);
  emptyClear?.addEventListener("click", clearSearch);

  list
    .querySelectorAll<HTMLButtonElement>("[data-development]")
    .forEach((button) => {
      button.addEventListener("click", () => {
        if (!developmentDialog) {
          window.alert("Under Development & Stay Tuned");
          return;
        }
        if (developmentName) {
          developmentName.textContent =
            button.dataset.development || "This department";
        }
        developmentDialog.showModal();
      });
    });

  developmentDialog?.addEventListener("click", (event) => {
    if (event.target === developmentDialog) {
      developmentDialog.close();
    }
  });

  developmentDialog
    ?.querySelectorAll<HTMLElement>("[data-dialog-close]")
    .forEach((link) => {
      link.addEventListener("click", () => developmentDialog.close());
    });

  document.addEventListener("keydown", (event) => {
    if (
      event.key !== "/" ||
      event.metaKey ||
      event.ctrlKey ||
      event.altKey
    ) {
      return;
    }
    const target = event.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.tagName === "SELECT" ||
        target.isContentEditable)
    ) {
      return;
    }
    event.preventDefault();
    input.focus();
    input.select();
  });

  const initialQuery = new URLSearchParams(window.location.search).get("q");
  if (initialQuery) {
    input.value = initialQuery;
  }
  updateClear();
  applyFilter({ animate: false, sync: false });

  if (tickerTrack && !reduced) {
    const tween = gsap.to(tickerTrack, {
      xPercent: -50,
      duration: 34,
      ease: "none",
      repeat: -1,
    });
    const ticker = tickerTrack.closest(".ticker") as HTMLElement | null;
    ticker?.classList.add("ticker--animated");
    ticker?.addEventListener("mouseenter", () => tween.timeScale(0.25));
    ticker?.addEventListener("mouseleave", () => tween.timeScale(1));

    let paused = false;
    pauseButton?.addEventListener("click", () => {
      paused = !paused;
      if (paused) {
        tween.pause();
      } else {
        tween.play();
      }
      pauseButton.setAttribute("aria-pressed", String(paused));
      pauseButton.setAttribute(
        "aria-label",
        paused ? "Play the task ticker" : "Pause the task ticker",
      );
    });
  }

  if (!reduced && "IntersectionObserver" in window) {
    const revealEls = Array.from(
      document.querySelectorAll<HTMLElement>("[data-reveal]"),
    );
    const pending = revealEls.filter(
      (el) => el.getBoundingClientRect().top > window.innerHeight * 0.92,
    );
    if (pending.length > 0) {
      pending.forEach((el) => el.classList.add("reveal"));
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) {
              return;
            }
            entry.target.classList.add("reveal--in");
            observer.unobserve(entry.target);
          });
        },
        { threshold: 0.08, rootMargin: "0px 0px -8% 0px" },
      );
      pending.forEach((el) => observer.observe(el));
    }
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot, { once: true });
} else {
  boot();
}
