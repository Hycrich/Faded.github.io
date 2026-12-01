(() => {
  const experience = document.querySelector("[data-blog-experience]");
  if (!experience) return;

  const boat = experience.querySelector("[data-blog-boat]");
  const dockLine = experience.querySelector("[data-blog-dock-line]");
  const reader = experience.querySelector("[data-blog-reader]");
  const cards = [...experience.querySelectorAll("[data-blog-card]")];
  let docked = false;
  let wakeTimer;
  let closeTimer;

  const entries = {
    song: {
      label: "08 / 06 / 2026 · LISTENING",
      title: "今天的歌，适合在<br><em>黄昏之后听</em>",
      meta: "LISTENING NOTE / 06 MIN",
      lead: "有些歌不适合在白天打开。它们需要一点慢下来的光线，和一段不用急着抵达的路。",
      paragraphs: [
        "今天回家的路上，我把播放列表交给了一首很旧的歌。车窗外的颜色一点点变暗，歌里的鼓点却像是替我记住了沿途的树、站牌和没有说出口的话。",
        "我想把这段声音留下来，不是因为它特别完整，恰恰是因为它允许心情保持模糊。很多时候，记录并不是为了得到结论，而是为了让某个瞬间在以后还能被重新听见。"
      ],
      quote: "让一首歌替你保留一小段还没有命名的黄昏。"
    },
    mars: {
      label: "07 / 31 / 2026 · IMAGE NOTE",
      title: "一颗红色星球，<br><em>和一首慢歌</em>",
      meta: "IMAGE NOTE / 08 MIN",
      image: "assets/site-icon.png",
      lead: "我喜欢那些看起来像是来自另一个星球的声音：不急着解释，只是把空间拉得更远一点。",
      paragraphs: [
        "这张图的红色很像一盏被关小的灯。它把黑色的背景、白色的字和低频的回声都聚在一起，像是一场只为自己保留的演出。",
        "图片和文字放在同一张卡片里时，信息不必全部说完。剩下一点空白，让观看的人把自己的夜晚也放进去。"
      ],
      quote: "图像负责点亮远处，文字负责把人带回身边。"
    },
    becoming: {
      label: "07 / 28 / 2026 · LETTER",
      title: "写给还在慢慢<br><em>成形的自己</em>",
      meta: "LETTER / 05 MIN",
      lead: "你不需要在每一次出发前都已经知道自己会变成谁。",
      paragraphs: [
        "有一段时间，我把拖延理解成一种失败。后来才发现，很多事情只是需要更长的酝酿期：一个页面、一种表达方式，甚至是一个愿意重新开始的早晨。",
        "慢一点并不意味着停在原地。只要还在观察、记录和试着把下一步写清楚，变化就已经发生了。"
      ],
      quote: "不要催促一颗还在发芽的种子证明自己。"
    },
    room: {
      label: "07 / 14 / 2026 · FIELD NOTE",
      title: "把网页当作一间<br><em>可以回来的房间</em>",
      meta: "FIELD NOTE / 07 MIN",
      image: "assets/site-icon.png",
      lead: "个人网站不只是作品集，也可以是一间把日常光线收进去的房间。",
      paragraphs: [
        "我希望这里保留一些不够正式的东西：一张听过的唱片、一段还没有完成的代码、某天晚上突然觉得好看的颜色。它们不一定马上有用，但会在未来成为回来的路标。",
        "所以入口页不必急着把所有内容讲完。让每一张卡片先像一扇半开的门，等有人愿意走近，再把里面的灯打开。"
      ],
      quote: "好的空间不是把人带走，而是让人知道随时可以回来。"
    }
  };

  reader.innerHTML = `
    <div class="blog-reader__scrim" data-reader-close></div>
    <article class="blog-reader__panel" role="dialog" aria-modal="true" aria-labelledby="blog-reader-title">
      <button class="blog-reader__close" type="button" data-reader-close aria-label="关闭文章">×</button>
      <div class="blog-reader__content">
        <small data-reader-label></small>
        <h2 id="blog-reader-title" data-reader-title></h2>
        <div class="reader-meta"><span data-reader-meta></span><span>FADED / BLOG</span></div>
        <img class="reader-image" data-reader-image alt="" hidden>
        <p data-reader-lead></p>
        <div data-reader-body></div>
        <blockquote data-reader-quote></blockquote>
      </div>
    </article>`;

  const panel = reader.querySelector(".blog-reader__panel");
  const setReaderContent = (entry) => {
    reader.querySelector("[data-reader-label]").textContent = entry.label;
    reader.querySelector("[data-reader-title]").innerHTML = entry.title;
    reader.querySelector("[data-reader-meta]").textContent = entry.meta;
    reader.querySelector("[data-reader-lead]").textContent = entry.lead;
    reader.querySelector("[data-reader-body]").innerHTML = entry.paragraphs.map((text) => `<p>${text}</p>`).join("");
    reader.querySelector("[data-reader-quote]").textContent = entry.quote;
    const image = reader.querySelector("[data-reader-image]");
    if (entry.image) {
      image.src = entry.image;
      image.hidden = false;
    } else {
      image.removeAttribute("src");
      image.hidden = true;
    }
  };

  const openReader = (card) => {
    const entry = entries[card.dataset.blogCard];
    if (!entry) return;
    const rect = card.getBoundingClientRect();
    reader.style.setProperty("--reader-left", `${rect.left}px`);
    reader.style.setProperty("--reader-top", `${rect.top}px`);
    reader.style.setProperty("--reader-width", `${rect.width}px`);
    reader.style.setProperty("--reader-height", `${rect.height}px`);
    setReaderContent(entry);
    reader.classList.add("is-visible");
    reader.setAttribute("aria-hidden", "false");
    document.body.classList.add("blog-reader-open");
    requestAnimationFrame(() => reader.classList.add("is-expanded"));
  };

  const closeReader = () => {
    if (!reader.classList.contains("is-visible")) return;
    reader.classList.remove("is-expanded");
    document.body.classList.remove("blog-reader-open");
    window.clearTimeout(closeTimer);
    closeTimer = window.setTimeout(() => {
      reader.classList.remove("is-visible");
      reader.setAttribute("aria-hidden", "true");
    }, 680);
  };

  cards.forEach((card) => {
    card.addEventListener("click", () => openReader(card));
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




