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

document.querySelector("[data-theme-toggle]")?.addEventListener("click", () => {
  const next = shell.dataset.theme === "dark" ? "light" : "dark";
  shell.dataset.theme = next;
  window.localStorage.setItem("faded-theme", next);
});

const savedTheme = window.localStorage.getItem("faded-theme");
if (savedTheme && shell) shell.dataset.theme = savedTheme;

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

const articlePage = document.querySelector("[data-article-title]")?.closest(".article-page");
if (articlePage) {
  const courseData = {
    cs1: ["Computer System I", "CS I", "从机器码、汇编到处理器的基础记录。", "这一章从计算机如何表示信息开始，先建立之后阅读代码时需要的共同语言。"],
    cs2: ["Computer System II", "CS II", "操作系统、内存与并发的学习痕迹。", "这一章从程序如何与操作系统相遇开始，记录内存、进程和并发的第一组概念。"],
    fds: ["Fundamentals of Data Structures", "FDS", "数据结构与算法的纸上推演。", "这一章先把数据结构看作组织问题的方式，再慢慢进入复杂度和实现细节。"],
    ads: ["Advanced Data Structures", "ADS", "课堂、作业，以及还未写完的证明。", "这一章整理高级数据结构课程里的第一个问题，以及从直觉走向证明的过程。"],
    math: ["Discrete Math", "MATH", "离散数学、逻辑和那些漂亮的关系。", "这一章从集合与命题开始，把抽象关系整理成可以反复使用的工具。"],
    physics: ["General Physics I / II", "PHYSICS", "把公式放回真实世界里理解。", "这一章不急着记住公式，先从一个具体现象开始理解它为什么成立。"],
    cli: ["Command Line", "CLI", "终端是另一种安静的工作台。", "这一章记录从终端开始工作时最常用的命令，以及它们背后的文件系统观念."]
  };
  const course = new URLSearchParams(window.location.search).get("course") || "cs1";
  const info = courseData[course] || courseData.cs1;
  document.title = info[0] + " — Chapter 01 — Faded";
  document.querySelector("[data-article-title]").textContent = info[0];
  document.querySelector("[data-article-course]").textContent = info[1];
  document.querySelector("[data-article-summary]").textContent = info[2];
  document.querySelector("[data-article-lead]").textContent = info[3];
  document.querySelector("[data-article-kicker]").textContent = info[1] + " / CHAPTER 01";
  document.querySelector("[data-article-section]").textContent = "Chapter 01 / " + info[0] + " · Getting started";
}

if (page === "notes") {
  const archiveNav = document.querySelector(".archive-nav");
  const notesLink = archiveNav?.querySelector('[data-page-link="notes"]');
  if (archiveNav && notesLink && !archiveNav.querySelector(".archive-subnav")) {
    const noteTree = [
      ["Computer System I", "cs1"],
      ["Computer System II", "cs2"],
      ["FDS", "fds"],
      ["ADS", "ads"],
      ["Discrete Math", "math"],
      ["General Physics I / II", "physics"],
      ["Command Line", "cli"]
    ];
    const currentCourse = new URLSearchParams(window.location.search).get("course");
    const tree = archiveNav.querySelector(".archive-subnav--tutorials") || document.createElement("div");
    tree.className = "archive-subnav";
    tree.innerHTML = '<a class="archive-subnav__index" href="notes.html">All notes <span>7 courses</span></a>' + noteTree.map(([label, id]) => {
      const activeClass = currentCourse === id ? " is-current" : "";
      return '<div class="archive-subnav__course' + activeClass + '"><a href="chapter.html?course=' + id + '">' + label + '</a><a class="archive-subnav__chapter" href="chapter.html?course=' + id + '">Chapter 01</a></div>';
    }).join("");
    notesLink.insertAdjacentElement("afterend", tree);
  }
}

if (page === "notes" && !document.querySelector(".article-page")) {
  shell.dataset.notesView = "overview";
}

if (page === "notes" && document.querySelector(".article-page")) {
  const archiveNav = document.querySelector(".archive-nav");
  const oldTree = archiveNav?.querySelector(".archive-subnav");
  const notesLink = archiveNav?.querySelector('[data-page-link="notes"]');
  const treeData = [
    ["Computer System I", "cs1", ["Machine-level representation", "Memory and assembly"]],
    ["Computer System II", "cs2", ["Processes and system calls", "Memory and concurrency"]],
    ["FDS", "fds", ["Complexity and sequences", "Trees and linked structures"]],
    ["ADS", "ads", ["Balanced search trees", "Graphs and priority queues"]],
    ["Discrete Math", "math", ["Sets and propositions", "Relations and induction"]],
    ["General Physics I / II", "physics", ["Motion and force", "Energy and momentum"]],
    ["Command Line", "cli", ["Files and paths", "Pipes and processes"]]
  ];
  const query = new URLSearchParams(window.location.search);
  const currentCourse = query.get("course") || "cs1";
  const currentChapter = query.get("chapter") || "01";
  oldTree?.remove();

  if (archiveNav && notesLink) {
    const tree = document.createElement("div");
    tree.className = "archive-subnav";
    tree.innerHTML = '<a class="archive-subnav__index" href="notes.html">All notes <span>7 courses</span></a>' + treeData.map(([label, id, chapters]) => {
      const activeClass = currentCourse === id ? " is-current" : "";
      const title = '<a href="chapter.html?course=' + id + '">' + label + '</a>';
      if (currentCourse !== id) return '<div class="archive-subnav__course' + activeClass + '">' + title + '</div>';
      const chapterLinks = chapters.map((chapterTitle, index) => {
        const number = String(index + 1).padStart(2, "0");
        const chapterClass = currentChapter === number ? " is-active" : "";
        return '<a class="archive-subnav__chapter' + chapterClass + '" href="chapter.html?course=' + id + '&chapter=' + number + '">Chapter ' + number + ' / ' + chapterTitle + '</a>';
      }).join("");
      return '<div class="archive-subnav__course' + activeClass + '">' + title + chapterLinks + '</div>';
    }).join("");
    notesLink.insertAdjacentElement("afterend", tree);
  }
}

if (articlePage) {
  const chapterTitles = {
    cs1: ["Machine-level representation", "Memory and assembly"],
    cs2: ["Processes and system calls", "Memory and concurrency"],
    fds: ["Complexity and sequences", "Trees and linked structures"],
    ads: ["Balanced search trees", "Graphs and priority queues"],
    math: ["Sets and propositions", "Relations and induction"],
    physics: ["Motion and force", "Energy and momentum"],
    cli: ["Files and paths", "Pipes and processes"]
  };
  const query = new URLSearchParams(window.location.search);
  const selectedCourse = query.get("course") || "cs1";
  const selectedChapter = query.get("chapter") === "02" ? "02" : "01";
  const chapterTitle = (chapterTitles[selectedCourse] || chapterTitles.cs1)[selectedChapter === "02" ? 1 : 0];
  const chapterSection = document.querySelector("[data-article-section]");
  const chapterKicker = document.querySelector("[data-article-kicker]");
  if (chapterSection) chapterSection.textContent = "Chapter " + selectedChapter + " / " + chapterTitle;
  if (chapterKicker) chapterKicker.textContent = document.querySelector("[data-article-course]").textContent + " / CHAPTER " + selectedChapter;

  const nextLink = document.querySelector(".article-pagination a:last-child");
  if (nextLink) {
    const nextLabel = nextLink.querySelector("b");
    const nextMeta = nextLink.querySelector("small");
    if (selectedChapter === "01") {
      nextLink.href = "chapter.html?course=" + selectedCourse + "&chapter=02";
      nextMeta.textContent = "NEXT CHAPTER";
      nextLabel.textContent = "Chapter 02 / " + (chapterTitles[selectedCourse] || chapterTitles.cs1)[1] + " →";
    } else {
      const courseOrder = ["cs1", "cs2", "fds", "ads", "math", "physics", "cli"];
      const courseLabels = {
        cs1: "Computer System I", cs2: "Computer System II", fds: "FDS",
        ads: "ADS", math: "Discrete Math", physics: "General Physics I / II", cli: "Command Line"
      };
      const nextCourseIndex = courseOrder.indexOf(selectedCourse) + 1;
      const nextCourse = courseOrder[nextCourseIndex];
      if (nextCourse) {
        nextLink.href = "chapter.html?course=" + nextCourse + "&chapter=01";
        nextMeta.textContent = "NEXT COURSE";
        nextLabel.textContent = courseLabels[nextCourse] + " / Chapter 01 / " + (chapterTitles[nextCourse] || [])[0] + " ->";
      } else {
        nextLink.href = "notes.html";
      nextMeta.textContent = "ARCHIVE";
      nextLabel.textContent = "返回课程目录 ↗";
    }
      }
  }
}

if (page === "tutorials" && document.querySelector(".tutorial-page")) {
  const archiveNav = document.querySelector(".archive-nav");
  const tutorialsLink = archiveNav?.querySelector('[data-page-link="tutorials"]');
  if (archiveNav && tutorialsLink) {
    const tutorialTree = [
      ["这个个人网站是怎么搭起来的", "build"],
      ["从一张草图到可以访问的页面", "sketch"],
      ["我的网页设计与开发工作流", "workflow"]
    ];
    const currentArticle = new URLSearchParams(window.location.search).get("article") || "";
    const existingTree = archiveNav.querySelector(".archive-subnav--tutorials");
    if (existingTree) {
      existingTree.querySelectorAll("[data-tutorial-nav]").forEach((link) => {
        const course = link.closest(".archive-subnav__course");
        if (course) course.classList.toggle("is-current", link.dataset.tutorialNav === currentArticle);
      });
    } else {
      const tree = document.createElement("div");
      tree.className = "archive-subnav archive-subnav--tutorials";
      tree.innerHTML = '<a class="archive-subnav__index" href="tutorials.html">All tutorials <span>3 articles</span></a>' + tutorialTree.map(([label, id]) => {
        const activeClass = currentArticle === id ? " is-current" : "";
        return '<div class="archive-subnav__course' + activeClass + '"><a class="archive-subnav__tutorial-title" data-tutorial-nav="' + id + '" href="tutorial.html?article=' + id + '">' + label + '</a></div>';
      }).join("");
      tutorialsLink.insertAdjacentElement("afterend", tree);
    }
  }
}
if (page === "tutorials" && document.querySelector(".tutorial-page")) {
  const tutorialArticles = {
    build: {
      index: "ARTICLE 01 / 03",
      kicker: "TUTORIALS / BUILD LOG",
      title: "这个个人网站是怎么搭起来的",
      summary: "把学习、项目和生活放进同一座房间，也给下一次继续阅读留下线索。",
      tag: "BUILD LOG",
      time: "READING TIME / 08 MIN",
      body: [
        "<p class=\"article-lead\">这篇记录不是一份从零复制的教程，而是一次把学习、项目和生活放进同一座房间的尝试。</p>",
        "<h2 id=\"language\">Chapter 01 / 先建立共同语言</h2>",
        "<p>我先把网站拆成导航栏、入口页、文章页和页脚。导航栏负责回答“我在哪里”，入口页负责回答“这里有什么”，文章页才真正承载完整内容。</p>",
        "<pre><code>&lt;main class=\"archive-page\"&gt; &lt;p class=\"eyebrow\"&gt;01 / NOTES&lt;/p&gt; &lt;h1&gt;把学过的东西留下来。&lt;/h1&gt; &lt;/main&gt;</code></pre>",
        "<p>这段结构很简单，但它让内容和装饰有了边界。之后调整颜色、间距或字体时，不需要重新思考整张页面。</p>",
        "<h2 id=\"growth\">Chapter 02 / 让页面能够继续生长</h2>",
        "<p>入口页只展示摘要，具体的课程、章节和实验放在 Markdown 中。这样一篇文章可以独立更新，也可以被导航栏、卡片或下一篇文章重新连接起来。</p>"
      ].join(""),
      outline: [["01 / Language", "language"], ["02 / Growth", "growth"]],
      next: ["tutorial.html?article=sketch", "NEXT ARTICLE", "从一张草图到可以访问的页面 →"]
    },
    sketch: {
      index: "ARTICLE 02 / 03",
      kicker: "TUTORIALS / WORKFLOW",
      title: "从一张草图到可以访问的页面",
      summary: "先画出阅读路径，再让标题、留白和入口各自承担一件事。",
      tag: "WORKFLOW / NOTES",
      time: "READING TIME / 06 MIN",
      body: [
        "<p class=\"article-lead\">草图不是成品的缩小版，它更像一张路线图：告诉我先看什么、再走向哪里，以及什么内容暂时不必出现。</p>",
        "<h2 id=\"path\">Chapter 01 / 先画阅读路径</h2>",
        "<p>我会先写下页面最小的阅读顺序：先看到这一页在整个档案中的位置，再理解这一组内容为什么值得打开，最后给出一个明确的文章入口。</p>",
        "<ol><li>先确认页面属于哪个档案分支。</li><li>再用一句简介说明它为什么存在。</li><li>最后让入口真正通向一篇完整文章。</li></ol>",
        "<h2 id=\"judgement\">Chapter 02 / 把设计判断留在页面里</h2>",
        "<p>标题需要大，是因为它负责建立方向；简介需要克制，是因为它只负责让人愿意继续看；分隔线和留白则把不同阶段切开。</p>",
        "<pre><code>.entry-title { font-family: \"Noto Serif SC\", serif; font-size: clamp(52px, 7vw, 88px); letter-spacing: -.09em; }</code></pre>"
      ].join(""),
      outline: [["01 / Path", "path"], ["02 / Judgement", "judgement"]],
      next: ["tutorial.html?article=workflow", "NEXT ARTICLE", "我的网页设计与开发工作流 →"]
    },
    workflow: {
      index: "ARTICLE 03 / 03",
      kicker: "TUTORIALS / FIELD NOTE",
      title: "我的网页设计与开发工作流",
      summary: "每一次修改都从一个具体的不舒服开始，最后留下一个可以复用的判断。",
      tag: "TOOLS / FIELD NOTE",
      time: "READING TIME / 07 MIN",
      body: [
        "<p class=\"article-lead\">我把网页当成一组可以反复练习的课程。先观察，再记录，然后做一个足够小的版本。</p>",
        "<h2 id=\"observe\">Chapter 01 / 先记录问题</h2>",
        "<p>我不会一开始就改颜色或加动画，而是先写下问题：导航是否仍然清楚？标题和简介的层级是否一致？鼠标悬停后，用户能否确认这里可以点击？</p>",
        "<p>问题越具体，修改就越容易验证。把“看起来不舒服”拆成几个可以回答的是或否的问题，设计就重新变成了可以推进的事情。</p>",
        "<h2 id=\"structure\">Chapter 02 / 结构先于装饰</h2>",
        "<p>先让 HTML 表达正确的关系，再用 CSS 给它增加性格。Tutorials 的三个入口现在都是整行链接，标题、简介和箭头属于同一个可点击区域，交互就不会只依赖一个很小的图标。</p>",
        "<pre><code>.log-item { display: grid; text-decoration: none; transition: border-color .35s ease, padding-left .35s ease; }</code></pre>",
        "<p>之后再加上珊瑚红的文字填充、轻微放大和箭头旋转。动效的任务不是炫技，而是告诉读者“这里可以继续往下走”。</p>",
        "<h2 id=\"review\">Chapter 03 / 每次留下可回看的版本</h2>",
        "<p>完成一次改动后，我会检查三个尺寸：大屏看节奏，窄屏看溢出，文章页看路径。最后再把这次修改写回 Markdown，让下一次打开项目时，自己仍然知道当时为什么这样做。</p>",
        "<blockquote>好的工作流不是让每一步都完美，而是让下一步总有清楚的起点。</blockquote>"
      ].join(""),
      outline: [["01 / Observe", "observe"], ["02 / Structure", "structure"], ["03 / Review", "review"]],
      next: ["tutorials.html", "ARCHIVE", "返回教程目录 ↗"]
    }
  };

  const selected = new URLSearchParams(window.location.search).get("article") || "build";
  const info = tutorialArticles[selected] || tutorialArticles.build;
  const setText = (selector, value) => {
    const element = document.querySelector(selector);
    if (element) element.textContent = value;
  };

  document.title = info.title + " - Tutorials - Faded";
  setText("[data-tutorial-index]", info.index);
  setText("[data-tutorial-kicker]", info.kicker);
  setText("[data-tutorial-title]", info.title);
  setText("[data-tutorial-summary]", info.summary);
  setText("[data-tutorial-tag]", info.tag);
  setText("[data-tutorial-time]", info.time);

  const body = document.querySelector("[data-tutorial-body]");
  if (body) body.innerHTML = info.body;

  const outline = document.querySelector("[data-tutorial-outline]");
  if (outline) {
    outline.innerHTML = "<span>ON THIS PAGE</span>" + info.outline.map((item) => "<a href=\"#" + item[1] + "\">" + item[0] + "</a>").join("");
  }

  const nextLink = document.querySelector("[data-tutorial-next]");
  if (nextLink) {
    nextLink.href = info.next[0];
    nextLink.querySelector("small").textContent = info.next[1];
    nextLink.querySelector("b").textContent = info.next[2];
  }
}
if (page === "projects" && document.querySelector(".project-page")) {
  const projectShowcases = {
    ipaper: {
      index: "PROJECT 01 / 03",
      kicker: "IPAPER / 01 · READING SPACE",
      title: "IPaper",
      summary: "一份关于阅读、注释与个人知识花园的实验。",
      status: "IN PROGRESS",
      role: "阅读界面 / 注释系统",
      palette: "PLUM / CORAL",
      note: "先把一篇文章读完，再决定哪些地方值得留下。",
      visualClass: "project-visual--ipaper",
      visual: "<div class=\"project-visual__header\"><span>IPAPER / READING ROOM</span><i>01 — 03</i></div><div class=\"project-visual__paper\"><small>READING NOTE / 001</small><h2>一页，几种读法。</h2><p>把高亮、批注和回看的路径放在同一个安静的界面里。</p><div class=\"project-visual__lines\"><b></b><b></b><b></b><b></b></div><em>保存一个值得再次打开的瞬间。</em></div>",
      sections: [["01 / READING", "阅读界面", "从一页内容开始，建立属于自己的阅读节奏。"], ["02 / ANNOTATION", "注释系统", "高亮、短评和关键词会被整理成可以回看的线索。"], ["03 / NEXT", "下一步", "后续会继续补充书架、搜索和个人知识地图。"]],
      next: ["project.html?project=literature", "Literature"]
    },
    literature: {
      index: "PROJECT 02 / 03",
      kicker: "LITERATURE / 02 · TEXT PATH",
      title: "Literature",
      summary: "把散落的阅读片段重新排成一条可以漫游的路径。",
      status: "COLLECTING",
      role: "阅读路径 / 文本收藏",
      palette: "CORAL / GOLD",
      note: "不是建立一个更大的书架，而是找到片段之间的关系。",
      visualClass: "project-visual--literature",
      visual: "<div class=\"project-visual__header\"><span>LITERATURE / FIELD MAP</span><i>02 — 03</i></div><div class=\"project-visual__map\"><span class=\"map-node map-node--one\">一本书</span><span class=\"map-node map-node--two\">一句话</span><span class=\"map-node map-node--three\">一个晚上</span><span class=\"map-node map-node--four\">继续阅读</span><b class=\"map-line map-line--one\"></b><b class=\"map-line map-line--two\"></b><b class=\"map-line map-line--three\"></b></div>",
      sections: [["01 / COLLECT", "收集片段", "把还没准备好归类的文字，先放进同一张桌面。"], ["02 / CONNECT", "建立关系", "通过主题、情绪和时间，让片段彼此靠近。"], ["03 / NEXT", "下一步", "后续会尝试加入可漫游的阅读地图和分享视图。"]],
      next: ["project.html?project=universe", "Small Universe"]
    },
    universe: {
      index: "PROJECT 03 / 03",
      kicker: "SMALL UNIVERSE / 03 · PERSONAL ARCHIVE",
      title: "Small Universe",
      summary: "一个关于个人档案、音乐和空间感的网页实验。",
      status: "PROTOTYPE",
      role: "档案系统 / 音乐空间",
      palette: "MINT / LAVENDER",
      note: "让一张唱片、一段笔记和一次路过，都拥有自己的轨道。",
      visualClass: "project-visual--universe",
      visual: "<div class=\"project-visual__header\"><span>SMALL UNIVERSE / ORBIT 03</span><i>03 — 03</i></div><div class=\"project-visual__orbit\"><span class=\"orbit-ring orbit-ring--one\"></span><span class=\"orbit-ring orbit-ring--two\"></span><span class=\"orbit-ring orbit-ring--three\"></span><b class=\"orbit-core\">FADED</b><i class=\"orbit-dot orbit-dot--one\"></i><i class=\"orbit-dot orbit-dot--two\"></i><i class=\"orbit-dot orbit-dot--three\"></i></div>",
      sections: [["01 / ARCHIVE", "个人档案", "把项目、音乐和生活里的小片段放进一个可以回来的空间。"], ["02 / SOUND", "音乐房间", "每一张唱片都是一段入口，连接到当时的天气、地点和心情。"], ["03 / NEXT", "下一步", "后续会完善播放交互、轨道动画和更多可探索的内容。"]],
      next: ["projects.html", "返回项目目录"]
    }
  };

  const selectedProject = new URLSearchParams(window.location.search).get("project") || "ipaper";
  const info = projectShowcases[selectedProject] || projectShowcases.ipaper;
  const setProjectText = (selector, value) => {
    const element = document.querySelector(selector);
    if (element) element.textContent = value;
  };

  document.title = info.title + " - Projects - Faded";
  setProjectText("[data-project-index]", info.index);
  setProjectText("[data-project-kicker]", info.kicker);
  setProjectText("[data-project-title]", info.title);
  setProjectText("[data-project-summary]", info.summary);
  setProjectText("[data-project-status]", info.status);
  setProjectText("[data-project-info-status]", info.status);
  setProjectText("[data-project-role]", info.role);
  setProjectText("[data-project-palette]", info.palette);
  setProjectText("[data-project-note]", info.note);

  const visual = document.querySelector("[data-project-visual]");
  if (visual) {
    visual.className = "project-visual " + info.visualClass;
    visual.innerHTML = info.visual;
  }

  const sections = document.querySelector("[data-project-sections]");
  if (sections) {
    sections.innerHTML = info.sections.map((section) => "<article><span>" + section[0] + "</span><h2>" + section[1] + "</h2><p>" + section[2] + "</p></article>").join("");
  }

  const nextProject = document.querySelector("[data-project-next]");
  if (nextProject) {
    nextProject.href = info.next[0];
    nextProject.querySelector("b").textContent = info.next[1] + " →";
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