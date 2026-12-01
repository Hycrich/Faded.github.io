document.addEventListener("DOMContentLoaded", () => {
  const home = document.querySelector(".faded-home");
  if (home) {
    document.body.classList.add("is-home");
    setupHome(home);
    return;
  }
  setupContentPage();
});

function setupHome(home) {
  const themeButton = home.querySelector("[data-theme-toggle]");
  const savedTheme = window.localStorage.getItem("faded-theme");
  if (savedTheme === "dark") home.dataset.theme = "dark";
  themeButton?.addEventListener("click", () => {
    const nextTheme = home.dataset.theme === "dark" ? "light" : "dark";
    home.dataset.theme = nextTheme;
    window.localStorage.setItem("faded-theme", nextTheme);
    themeButton.setAttribute("aria-label", nextTheme === "dark" ? "Switch to light mode" : "Switch to dark mode");
  });

  const revealItems = home.querySelectorAll(".reveal-on-scroll");
  if (!("IntersectionObserver" in window)) revealItems.forEach((item) => item.classList.add("is-visible"));
  else {
    const observer = new IntersectionObserver((entries, currentObserver) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        currentObserver.unobserve(entry.target);
      });
    }, { threshold: 0.12 });
    revealItems.forEach((item) => observer.observe(item));
  }
  setupAlbums(home);
  setupButterfly(home);
}

function setupAlbums(home) {
  const albums = [...home.querySelectorAll(".album-card")];
  const status = home.querySelector("[data-music-status]");
  let audioContext;
  let activeCard;
  let activeTimer;
  const playTone = (frequency) => {
    if (!(window.AudioContext || window.webkitAudioContext)) return;
    audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
    const now = audioContext.currentTime;
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(frequency, now);
    oscillator.frequency.exponentialRampToValueAtTime(frequency * 1.5, now + 0.42);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.12, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);
    oscillator.connect(gain).connect(audioContext.destination);
    oscillator.start(now);
    oscillator.stop(now + 0.75);
  };
  albums.forEach((card) => {
    card.addEventListener("click", () => {
      activeCard?.classList.remove("is-playing");
      window.clearTimeout(activeTimer);
      activeCard = card;
      card.classList.add("is-playing");
      home.style.setProperty("--music-accent", card.dataset.color);
      status.textContent = "Playing 路 " + card.querySelector(".album-label").textContent;
      card.setAttribute("aria-pressed", "true");
      playTone(Number(card.dataset.tone));
      activeTimer = window.setTimeout(() => {
        card.classList.remove("is-playing");
        card.removeAttribute("aria-pressed");
        status.textContent = "The melody pauses here 路 choose another record";
      }, 1600);
    });
  });
}

function setupButterfly(home) {
  const butterfly = home.querySelector(".faded-butterfly");
  const albums = [...home.querySelectorAll(".album-card")];
  const musicSection = home.querySelector(".music-section");
  if (!butterfly || !albums.length || !musicSection) return;
  const wall = home.querySelector(".album-wall");
  const move = () => {
    const viewport = wall.getBoundingClientRect();
    const visible = albums.filter(card => {
      const center = card.getBoundingClientRect().top + card.offsetHeight / 2;
      return center > viewport.top && center < viewport.bottom;
    });
    if (!visible.length) return;
    const sectionRect = musicSection.getBoundingClientRect();
    const cardRect = visible[Math.floor(Math.random() * visible.length)].getBoundingClientRect();
    butterfly.style.setProperty("--butterfly-x", (cardRect.left - sectionRect.left + cardRect.width * 0.66) + "px");
    butterfly.style.setProperty("--butterfly-y", (cardRect.top - sectionRect.top - 10) + "px");
    butterfly.style.setProperty("--butterfly-rot", (Math.random() * 22 - 11) + "deg");
    butterfly.classList.remove("is-flying");
    window.requestAnimationFrame(() => butterfly.classList.add("is-flying"));
  };
  move();
  window.setInterval(move, 5200);
  window.addEventListener("resize", move, { passive: true });
}

function setupContentPage() {
  const content = document.querySelector(".md-content__inner");
  if (!content) return;
  document.body.classList.add("is-content-page");
  const path = window.location.pathname;
  const pageInfo = path.includes("/Notes/")
    ? ["NOTES / STUDY ARCHIVE", "A reusable map of things I have learned."]
    : path.includes("/Projects/")
      ? ["PROJECTS / WORK IN PROGRESS", "A record of ideas becoming small experiments."]
      : path.includes("/blog/")
        ? ["BLOG / SIGNALS", "A collection of sounds, images, and everyday signals."]
        : path.includes("/tutorials/")
          ? ["TUTORIAL / BUILD LOG", "A record of building, debugging, and learning."]
          : path.includes("/about/")
            ? ["ABOUT / PROFILE", "A small profile of the person behind this site."]
            : ["FADED / ARCHIVE", "Things that are slowly taking shape."];
  const heading = content.querySelector("h1");
  const kicker = document.createElement("div");
  kicker.className = "page-kicker";
  kicker.textContent = pageInfo[0];
  content.prepend(kicker);
  if (heading) {
    const intro = document.createElement("p");
    intro.className = "page-intro";
    intro.textContent = pageInfo[1];
    heading.insertAdjacentElement("afterend", intro);
  }

  const progress = document.createElement("div");
  progress.className = "reading-progress";
  progress.setAttribute("role", "progressbar");
  progress.setAttribute("aria-label", "Reading progress");
  progress.setAttribute("aria-valuemin", "0");
  progress.setAttribute("aria-valuemax", "100");
  const progressTrack = document.createElement("div");
  progressTrack.className = "reading-progress-track";
  document.body.prepend(progressTrack);
  document.body.prepend(progress);
  const updateProgress = () => {
    const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
    const amount = scrollableHeight > 0 ? Math.min(window.scrollY / scrollableHeight, 1) : 0;
    progress.style.transform = "scaleX(" + amount + ")";
    progress.setAttribute("aria-valuenow", String(Math.round(amount * 100)));
  };
  window.addEventListener("scroll", updateProgress, { passive: true });
  window.addEventListener("resize", updateProgress);
  updateProgress();
  const sidebar = document.querySelector(".md-sidebar--primary");
  const sidebarScroll = sidebar?.querySelector(".md-sidebar__scrollwrap");
  if (sidebarScroll && !sidebarScroll.querySelector(".faded-sidebar-scroll-indicator")) {
    const indicator = document.createElement("span");
    indicator.className = "faded-sidebar-scroll-indicator";
    indicator.setAttribute("aria-hidden", "true");
    sidebar.append(indicator);

    const updateSidebarIndicator = () => {
      const maxScroll = Math.max(0, sidebarScroll.scrollHeight - sidebarScroll.clientHeight);
      const travel = Math.max(0, sidebarScroll.clientHeight - indicator.offsetHeight - 24);
      const ratio = maxScroll > 0 ? sidebarScroll.scrollTop / maxScroll : 0;
      indicator.style.setProperty("--sidebar-scroll-offset", `${ratio * travel}px`);
      indicator.classList.toggle("is-scrollable", maxScroll > 0);
    };

    sidebarScroll.addEventListener("scroll", updateSidebarIndicator, { passive: true });
    window.addEventListener("resize", updateSidebarIndicator);
    window.requestAnimationFrame(updateSidebarIndicator);
  }
}

// Use one short handle per scroll axis, inset into the visible surface.
(() => {
  if (window.fadedEdgeScrollbars) return;
  window.fadedEdgeScrollbars = true;
  const entries = new Map();
  let pending = 0;
  let animateUntil = 0;
  const schedule = () => { if (!pending) pending = requestAnimationFrame(update); };
  const resizeObserver = new ResizeObserver(schedule);
  function add(element) {
    if (entries.has(element)) return;
    element.classList.add('edge-scroll-ready');
    const handles = ['y', 'x'].map(axis => {
      const track = document.createElement('div');
      track.className = 'edge-scroll-track' + (axis === 'x' ? ' edge-scroll-track--horizontal' : '');
      track.hidden = true;
      track.tabIndex = 0;
      track.setAttribute('role', 'scrollbar');
      track.setAttribute('aria-label', axis === 'y' ? '垂直滚动' : '水平滚动');
      track.setAttribute('aria-orientation', axis === 'y' ? 'vertical' : 'horizontal');
      track.setAttribute('aria-valuemin', '0');
      track.setAttribute('aria-valuemax', '100');
      const thumb = document.createElement('div');
      thumb.className = 'edge-scroll-thumb';
      track.append(thumb);
      document.body.append(track);
      const handle = { axis, track, thumb, travel: 0, max: 0, offset: 0 };
      const scrollKey = axis === 'y' ? 'scrollTop' : 'scrollLeft';
      const coordinate = event => axis === 'y' ? event.clientY : event.clientX;
      let drag = null;
      track.addEventListener('pointerdown', event => {
        if (event.button !== 0 || !handle.travel) return;
        event.preventDefault();
        if (event.target !== thumb) element[scrollKey] = Math.max(0, Math.min(1, (coordinate(event) - handle.offset - 18) / handle.travel)) * handle.max;
        drag = { at: coordinate(event), scroll: element[scrollKey] };
        track.setPointerCapture(event.pointerId);
        track.classList.add('is-dragging');
        schedule();
      });
      track.addEventListener('pointermove', event => {
        if (!drag) return;
        element[scrollKey] = drag.scroll + (coordinate(event) - drag.at) / handle.travel * handle.max;
        schedule();
      });
      const stop = () => { drag = null; track.classList.remove('is-dragging'); };
      track.addEventListener('lostpointercapture', stop);
      track.addEventListener('pointercancel', stop);
      track.addEventListener('pointerup', stop);
      track.addEventListener('wheel', event => {
        event.preventDefault();
        element[scrollKey] += (axis === 'x' ? event.deltaX || event.deltaY : event.deltaY) * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? element.clientHeight : 1);
        schedule();
      }, { passive: false });
      track.addEventListener('keydown', event => {
        const size = axis === 'y' ? element.clientHeight : element.clientWidth;
        const values = { Home: -Infinity, End: Infinity, PageDown: size * .9, PageUp: -size * .9, ArrowDown: 40, ArrowRight: 40, ArrowUp: -40, ArrowLeft: -40 };
        if (!(event.key in values)) return;
        event.preventDefault();
        const delta = values[event.key];
        element[scrollKey] = delta === Infinity ? handle.max : delta === -Infinity ? 0 : element[scrollKey] + delta;
        schedule();
      });
      return handle;
    });
    entries.set(element, handles);
    resizeObserver.observe(element);
  }
  function scan() {
    add(document.scrollingElement);
    document.querySelectorAll('body *').forEach(element => {
      if (element.closest('.edge-scroll-track')) return;
      const style = getComputedStyle(element);
      if (/(auto|scroll)/.test(style.overflowX + style.overflowY)) add(element);
    });
    schedule();
  }
  function update() {
    pending = 0;
    const modalOpen = document.body.classList.contains('blog-reader-open');
    for (const [element, handles] of entries) {
      if (!element.isConnected) {
        handles.forEach(({ track }) => track.remove());
        entries.delete(element);
        resizeObserver.unobserve(element);
        continue;
      }
      const root = element === document.scrollingElement;
      const style = getComputedStyle(element);
      const rect = root ? { top: 0, left: 0, right: innerWidth, bottom: innerHeight, width: innerWidth, height: innerHeight } : element.getBoundingClientRect();
      const visible = style.visibility !== 'hidden' && style.display !== 'none' && rect.width > 0 && rect.height > 0 && (!modalOpen || element.closest('.blog-reader'));
      handles.forEach(handle => {
        const vertical = handle.axis === 'y';
        const overflow = vertical ? style.overflowY : style.overflowX;
        const size = vertical ? element.clientHeight : element.clientWidth;
        handle.max = (vertical ? element.scrollHeight : element.scrollWidth) - size;
        const length = Math.max(0, (vertical ? rect.height : rect.width) - 24);
        const thumbLength = Math.min(36, length);
        handle.travel = length - thumbLength;
        handle.offset = (vertical ? rect.top : rect.left) + 12;
        handle.track.hidden = !visible || handle.max <= 1 || length < 12 || (!root && !/(auto|scroll)/.test(overflow)) || (root && /hidden|clip/.test(overflow));
        if (handle.track.hidden) return;
        const ratio = Math.max(0, Math.min(1, (vertical ? element.scrollTop : element.scrollLeft) / handle.max));
        Object.assign(handle.track.style, vertical ? { top: `${rect.top + 12}px`, left: `${rect.right - 20}px`, height: `${length}px` } : { top: `${rect.bottom - 20}px`, left: `${rect.left + 12}px`, width: `${length}px` });
        handle.thumb.style[vertical ? 'height' : 'width'] = `${thumbLength}px`;
        handle.thumb.style.transform = `translate${vertical ? 'Y' : 'X'}(${ratio * handle.travel}px)`;
        handle.track.setAttribute('aria-valuenow', String(Math.round(ratio * 100)));
      });
    }
    if (performance.now() < animateUntil) schedule();
  }
  document.addEventListener('scroll', schedule, { capture: true, passive: true });
  window.addEventListener('resize', scan);
  document.addEventListener('load', schedule, true);
  document.addEventListener('transitionrun', event => {
    if (event.target.closest('.edge-scroll-track')) return;
    animateUntil = performance.now() + 1000;
    schedule();
  });
  const observer = new MutationObserver(records => {
    if (records.every(record => record.target.closest?.('.edge-scroll-track') || (record.type === 'childList' && [...record.addedNodes, ...record.removedNodes].every(node => node.nodeType === 1 && node.matches('.edge-scroll-track'))))) return;
    if (records.some(record => record.type === 'childList')) scan();
    else schedule();
  });
  scan();
  observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'hidden'] });
})();