const albumData = [
  ["Midnight Walk", 261.63, "#ee6b55", "midnight walk"], ["Sunday Light", 293.66, "#e9a23b", "sunday light"],
  ["Blue Hour", 329.63, "#82b89c", "blue hour"], ["Small Things", 349.23, "#a887df", "small things"],
  ["New Page", 392, "#dd718c", "new page"], ["Sunroom", 440, "#d9bd63", "sun room"],
  ["Soft Focus", 493.88, "#e87453", "soft focus"], ["Window Seat", 523.25, "#7ca6bf", "window seat"],
  ["After Rain", 587.33, "#d989aa", "after rain"], ["Sunday Club", 659.25, "#9d96df", "sunday club"],
  ["First Bloom", 698.46, "#e89b4e", "first bloom"], ["Slow Motion", 783.99, "#79bca8", "slow motion"],
  ["Apricot Sky", 880, "#e57963", "apricot sky"], ["Polaroid", 987.77, "#c593d4", "polaroid"],
  ["Half Awake", 1046.5, "#d2a85d", "half awake"], ["Letters", 1174.66, "#75a9a0", "letters"],
  ["Almost Home", 1318.51, "#df7487", "almost home"], ["Paper Boat", 1396.91, "#a69bd3", "paper boat"],
  ["Golden Days", 1567.98, "#e4a84c", "golden days"], ["See You Soon", 1760, "#75b5b5", "see you soon"]
];

const shell = document.querySelector(".site-shell");
const page = shell?.dataset.page;
let audioContext;
let activeAlbum;
let statusTimer;

document.querySelectorAll("[data-page-link]").forEach((link) => {
  link.classList.toggle("is-active", link.dataset.pageLink === page);
});

const themeToggle = document.querySelector("[data-theme-toggle]");
if (shell && themeToggle) {
  let bloomTimer;
  function applyTheme(theme) {
    shell.dataset.theme = theme;
    const dark = theme === "dark";
    const action = dark ? "切换到浅色模式" : "切换到深色模式";
    themeToggle.title = action;
    if (themeToggle.matches('[role="switch"]')) {
      themeToggle.setAttribute("aria-checked", String(dark));
    } else {
      themeToggle.setAttribute("aria-label", action);
    }
  }

  applyTheme(localStorage.getItem("faded-theme") === "dark" ? "dark" : "light");
  themeToggle.addEventListener("click", () => {
    const next = shell.dataset.theme === "dark" ? "light" : "dark";
    shell.classList.add("theme-interactive");
    applyTheme(next);
    if (themeToggle.classList.contains("intro-theme")) {
      themeToggle.classList.add("is-blooming");
      clearTimeout(bloomTimer);
      bloomTimer = setTimeout(() => themeToggle.classList.remove("is-blooming"), 1250);
    }
    localStorage.setItem("faded-theme", next);
  });
}

const bannerMessage = document.querySelector(".top-strip span:nth-child(2)");
if (bannerMessage) {
  const textNode = [...bannerMessage.childNodes].find((node) => node.nodeType === Node.TEXT_NODE);
  const originalText = textNode?.textContent.trim();
  if (textNode && originalText) {
    const typingText = document.createElement("span");
    typingText.className = "top-strip__typing";
    typingText.setAttribute("aria-label", originalText);
    textNode.replaceWith(typingText);

    let index = 0;
    let deleting = false;
    let stopped = false;
    let timer;

    const stopTyping = () => {
      if (stopped) return;
      stopped = true;
      window.clearTimeout(timer);
      typingText.textContent = originalText;
      typingText.classList.add("is-static");
      window.removeEventListener("wheel", handleWheel);
      window.removeEventListener("scroll", handleScroll);
    };

    const handleWheel = (event) => {
      if (event.deltaY < 0) stopTyping();
    };

    let lastScrollY = window.scrollY;
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      if (currentScrollY < lastScrollY) stopTyping();
      lastScrollY = currentScrollY;
    };

    const tick = () => {
      if (stopped) return;
      if (!deleting) {
        index += 1;
        typingText.textContent = originalText.slice(0, index);
        if (index === originalText.length) {
          deleting = true;
          timer = window.setTimeout(tick, 1100);
          return;
        }
      } else {
        index -= 1;
        typingText.textContent = originalText.slice(0, index);
        if (index === 0) {
          deleting = false;
          timer = window.setTimeout(tick, 260);
          return;
        }
      }
      timer = window.setTimeout(tick, deleting ? 55 : 90);
    };

    window.addEventListener("wheel", handleWheel, { passive: true });
    window.addEventListener("scroll", handleScroll, { passive: true });
    tick();
  }

}
// Decorative layered flowers live outside the clipped album cover.
function albumFlowers() {
  const palette = [
    ["#ffc640", "#ef921c", "#49312b"],
    ["#ff7141", "#d93543", "#76273b"],
    ["#a8daf1", "#629fc9", "#edc56a"],
    ["#f9afce", "#da5a92", "#733459"],
    ["#cec2ee", "#9980c9", "#edb75b"],
  ];
  return '<span class="album-blooms" aria-hidden="true">' + palette.map(([light, shade, center], index) => {
    const petals = Array.from({ length: 24 }, (_, n) => {
      const inner = n >= 12;
      return '<ellipse cx="50" cy="' + (inner ? 30 : 25) + '" rx="' + (inner ? 7 : 8) +
        '" ry="' + (inner ? 17 : 23) + '" fill="' + (inner ? light : shade) +
        '" transform="rotate(' + ((n % 12) * 30 + (inner ? 15 : 0)) + ' 50 50)"/>';
    }).join("");
    return '<span class="album-bloom album-bloom--' + (index + 1) + '"><svg viewBox="0 0 100 100" focusable="false">' +
      petals + '<circle cx="50" cy="50" r="' + (index === 0 ? 17 : 10) + '" fill="' + center +
      '"/><circle cx="46" cy="46" r="2" fill="' + light + '" opacity=".6"/><circle cx="54" cy="51" r="1.5" fill="' +
      light + '" opacity=".5"/></svg></span>';
  }).join("") + '</span>';
}

// Reuse the music room flowers on the homepage navigation cards.
document.querySelectorAll(".route-card").forEach(card => {
  card.insertAdjacentHTML("beforeend", albumFlowers());
});

const albumWall = document.querySelector("#albumWall");
if (albumWall) {
  const musicStatus = document.querySelector("#musicStatus");
  const butterfly = document.querySelector("#butterfly");

  const additionalTitles = [
    "Quiet Steps", "Lemon Tree", "River Bend", "Moon Paper", "Warm Linen",
    "Glass Lake", "Peach Tea", "Cloud Atlas", "Evening Mail", "Night Train",
    "Summer Porch", "Honey Dew", "Silver Tide", "Violet Ink", "Rose Petals",
    "Dune Song", "Open Road", "Lake House", "Pink Moon", "Star Map",
    "Morning Bell", "Meadow Wind", "Sea Glass", "Dusk Waltz", "Garden Gate",
    "Butter Cup", "Copper Sky", "Snow Globe", "Rain Dance", "Velvet Night",
    "Little Lantern", "Amber Leaves", "Mint Breeze", "Lilac Lane", "Coral Bay",
    "Wheat Field", "Cedar Grove", "Blue Harbor", "Cherry Soda", "Plum Jam",
    "Quiet Cafe", "Maple Shade", "Green Ribbon", "Evening Star", "Paper Kite",
    "Sun Dial", "Orange Peel", "Ocean Mist", "Rose Water", "Dream Diary",
    "Candle Glow", "Golden Hour", "Willow Song", "Moon River", "Wild Berry",
    "Woven Straw", "Fireside Chat", "Blue Note", "Blush Sky", "Indigo Sea",
    "City Lights", "Apple Cider", "Hidden Cove", "Lavender Hill", "Soft Echo",
    "Lemon Cake", "Warm Bricks", "Cloud Nine", "Satin Bow", "Twilight Bus",
    "Last Stop", "Kitchen Light", "Porch Swing", "Sleepy Town", "Silk Thread",
    "Honey Toast", "Ember Glow", "Star Ferry", "Night Bloom", "Home Again"
  ];
  const additionalAlbums = additionalTitles.map((title, index) => {
    const [, tone, color] = albumData[index % albumData.length];
    return [title, tone, color, title.toLowerCase()];
  });

  albumData.concat(additionalAlbums).forEach(([title, tone, color, displayTitle], index) => {
    const card = document.createElement("button");
    const number = String(index + 1).padStart(2, "0");
    const words = displayTitle.split(" ");
    card.className = "album-card album-card--" + number;
    card.type = "button";
    card.dataset.tone = tone;
    card.dataset.color = color;
    card.setAttribute("aria-label", "播放 " + title);
    card.innerHTML = '<span class="album-cover"><i>' + number + '</i><b>' + words[0] + '<br>' + (words[1] || "") + '</b></span><span class="album-label">' + title.toUpperCase() + '</span>';
    card.addEventListener("click", () => playAlbum(card, title, tone, color, musicStatus));
    albumWall.appendChild(card);
  });

  function moveButterfly() {
    const wall = albumWall.getBoundingClientRect();
    const cards = [...albumWall.children].filter(card => {
      const center = card.getBoundingClientRect().top + card.offsetHeight / 2;
      return center > wall.top && center < wall.bottom;
    });
    if (!butterfly || !cards.length) return;
    const card = cards[Math.floor(Math.random() * cards.length)];
    const section = document.querySelector(".music-room").getBoundingClientRect();
    const bounds = card.getBoundingClientRect();
    butterfly.style.setProperty("--fly-x", bounds.left - section.left + bounds.width * .7 + "px");
    butterfly.style.setProperty("--fly-y", bounds.top - section.top - 8 + "px");
    butterfly.style.setProperty("--fly-rotate", Math.round(Math.random() * 20 - 10) + "deg");
  }

  moveButterfly();
  window.setInterval(moveButterfly, 5200);
  window.addEventListener("resize", moveButterfly, { passive: true });
}

function playAlbum(card, title, tone, color, status) {
  activeAlbum?.classList.remove("is-playing");
  window.clearTimeout(statusTimer);
  activeAlbum = card;
  card.classList.add("is-playing");
  shell.style.setProperty("--music-accent", color);
  status.textContent = "正在播放 · " + title.toUpperCase();

  if (window.AudioContext || window.webkitAudioContext) {
    audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
    const now = audioContext.currentTime;
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(Number(tone), now);
    oscillator.frequency.exponentialRampToValueAtTime(Number(tone) * 1.5, now + .42);
    gain.gain.setValueAtTime(.0001, now);
    gain.gain.exponentialRampToValueAtTime(.12, now + .03);
    gain.gain.exponentialRampToValueAtTime(.0001, now + .72);
    oscillator.connect(gain).connect(audioContext.destination);
    oscillator.start(now);
    oscillator.stop(now + .75);
  }

  statusTimer = window.setTimeout(() => {
    card.classList.remove("is-playing");
    status.textContent = "旋律停在这里 · 再选一张唱片吧";
  }, 1600);
}

const revealObserver = new IntersectionObserver((entries, currentObserver) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add("is-visible");
    currentObserver.unobserve(entry.target);
  });
}, { threshold: .12 });

document.querySelectorAll(".reveal").forEach((item) => revealObserver.observe(item));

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
