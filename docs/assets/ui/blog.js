(() => {
  const experience = document.querySelector("[data-blog-experience]");
  if (!experience) return;

  const boat = experience.querySelector("[data-blog-boat]");
  const dockLine = experience.querySelector("[data-blog-dock-line]");
  const reader = experience.querySelector("[data-blog-reader]");
  const panel = reader.querySelector(".blog-reader__panel");
  const cards = [...experience.querySelectorAll("[data-blog-card]")];
  let docked = false;
  let wakeTimer;
  let closeTimer;
  let pendingArticle;
  let activeCard;

  const openReader = async (card) => {
    pendingArticle?.abort();
    const request = new AbortController();
    pendingArticle = request;
    try {
      const response = await fetch(card.href, { signal: request.signal });
      if (!response.ok) throw new Error("Article unavailable");
      const document = new DOMParser().parseFromString(await response.text(), "text/html");
      const title = document.querySelector(".article-heading h1");
      const body = document.querySelector(".article-body");
      if (!title || !body) throw new Error("Article markup unavailable");
      if (request.signal.aborted) return;

      // MkDocs resolves Markdown links relative to the article's own URL.
      for (const element of body.querySelectorAll("[href], [src]")) {
        for (const attribute of ["href", "src"]) {
          if (element.hasAttribute(attribute)) {
            element.setAttribute(attribute, new URL(element.getAttribute(attribute), response.url).href);
          }
        }
      }
      body.querySelectorAll("img").forEach((image) => image.classList.add("reader-image"));
      reader.querySelector("[data-reader-label]").textContent = card.dataset.readerLabel;
      reader.querySelector("#blog-reader-title").replaceChildren(...title.childNodes);
      reader.querySelector("[data-reader-meta]").textContent = card.dataset.readerMeta;
      reader.querySelector("[data-reader-body]").replaceChildren(...body.childNodes);
    } catch (error) {
      if (error.name !== "AbortError" && !request.signal.aborted) location.assign(card.href);
      return;
    } finally {
      if (pendingArticle === request) pendingArticle = undefined;
    }

    activeCard = card;
    window.clearTimeout(closeTimer);
    const rect = card.getBoundingClientRect();
    reader.style.setProperty("--reader-left", `${rect.left}px`);
    reader.style.setProperty("--reader-top", `${rect.top}px`);
    reader.style.setProperty("--reader-width", `${rect.width}px`);
    reader.style.setProperty("--reader-height", `${rect.height}px`);
    reader.classList.add("is-visible");
    reader.setAttribute("aria-hidden", "false");
    document.body.classList.add("blog-reader-open");
    requestAnimationFrame(() => {
      reader.classList.add("is-expanded");
      panel.querySelector("button").focus();
    });
  };

  const closeReader = () => {
    pendingArticle?.abort();
    if (!reader.classList.contains("is-visible")) return;
    reader.classList.remove("is-expanded");
    document.body.classList.remove("blog-reader-open");
    window.clearTimeout(closeTimer);
    closeTimer = window.setTimeout(() => {
      reader.classList.remove("is-visible");
      reader.setAttribute("aria-hidden", "true");
      activeCard?.focus({ preventScroll: true });
    }, 680);
  };

  cards.forEach((card) => {
    card.addEventListener("click", (event) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      openReader(card);
    });
    card.addEventListener("pointerenter", () => card.classList.add("is-hovered"));
    card.addEventListener("pointerleave", () => card.classList.remove("is-hovered"));
  });

  reader.querySelectorAll("[data-reader-close]").forEach((element) => element.addEventListener("click", closeReader));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeReader();
  });

  const wakeBoat = () => {
    if (!boat) return;
    boat.classList.remove("is-waking");
    window.clearTimeout(wakeTimer);
    requestAnimationFrame(() => boat.classList.add("is-waking"));
    wakeTimer = window.setTimeout(() => boat.classList.remove("is-waking"), 900);
  };

  const isAtBottom = () => window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;

  const dockBoat = () => {
    if (docked || !dockLine) return;
    docked = true;
    experience.classList.add("is-bottom");
    if (boat) {
      const boatRect = boat.getBoundingClientRect();
      const lineRect = dockLine.getBoundingClientRect();
      boat.style.setProperty("--dock-distance", `${lineRect.top - boatRect.top + 18}px`);
      boat.classList.add("is-docked");
    }
  };

  const undockBoat = () => {
    if (!docked) return;
    docked = false;
    experience.classList.remove("is-bottom");
    if (boat) boat.classList.remove("is-docked");
  };

  window.addEventListener("wheel", (event) => {
    if (document.body.classList.contains("blog-reader-open")) return;
    if (Math.abs(event.deltaY) > 1) wakeBoat();
    if (event.deltaY < 0 && docked) undockBoat();
    if (event.deltaY > 0 && isAtBottom()) {
      event.preventDefault();
      dockBoat();
    }
  }, { passive: false });

  window.addEventListener("scroll", () => {
    if (docked && !isAtBottom()) undockBoat();
  }, { passive: true });
})();
