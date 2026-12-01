(() => {
  const wall = document.querySelector(".album-wall");
  if (!wall) return;

  // Newest first: each row corresponds to the visible album number.
  const concerts = [
    ["2026.11.15", "南京汤山音乐谷"],
    ["2026.11.14", "南京汤山音乐谷"],
    ["2026.11.08", "南京汤山音乐谷"],
    ["2026.11.07", "南京汤山音乐谷"],
    ["2026.10.25", "南京汤山音乐谷"],
    ["2026.10.24", "南京汤山音乐谷"],
    ["2026.10.06", "南京汤山音乐谷"],
    ["2026.10.05", "南京汤山音乐谷"],
    ["2026.10.03", "南京汤山音乐谷"],
    ["2026.10.02", "南京汤山音乐谷"],
    ["2026.09.27", "南京汤山音乐谷"],
    ["2026.09.26", "南京汤山音乐谷"],
    ["2026.09.25", "南京汤山音乐谷"],
    ["2026.02.08", "深圳大运中心体育场"],
    ["2026.02.07", "深圳大运中心体育场"],
    ["2026.02.06", "深圳大运中心体育场"],
    ["2026.01.02", "广西体育中心体育场"],
    ["2025.11.30", "海口长影环球奇幻乐园"],
    ["2025.11.29", "海口长影环球奇幻乐园"],
    ["2025.11.28", "海口长影环球奇幻乐园"],
    ["2025.10.06", "南京汤山音乐谷"],
    ["2025.10.05", "南京汤山音乐谷"],
    ["2025.10.04", "南京汤山音乐谷"],
    ["2025.08.31", "苏州奥体中心体育场"],
    ["2025.08.30", "苏州奥体中心体育场"],
    ["2025.08.29", "苏州奥体中心体育场"],
    ["2025.06.28", "沈阳奥体中心体育场"],
    ["2025.06.14", "郑州奥体中心体育场"],
    ["2025.06.01", "成都东安湖体育场"],
    ["2025.05.31", "成都东安湖体育场"],
    ["2025.05.17", "青岛市民健身中心体育场"],
    ["2025.05.04", "佛山千灯湖音乐秀场"],
    ["2025.05.03", "佛山千灯湖音乐秀场"],
    ["2025.05.02", "佛山千灯湖音乐秀场"],
    ["2025.04.06", "西安奥体中心体育场"],
    ["2025.04.05", "西安奥体中心体育场"],
    ["2025.03.23", "长沙贺龙体育场"],
    ["2025.03.22", "长沙贺龙体育场"],
    ["2025.03.09", "福州奥体中心体育场"],
    ["2025.03.08", "福州奥体中心体育场"],
    ["2024.11.30", "深圳大运中心体育场"],
    ["2024.11.29", "深圳大运中心体育场"],
    ["2024.11.10", "武汉五环中心体育场"],
    ["2024.10.26", "杭州奥体中心体育场"],
    ["2024.10.06", "贵阳观山湖公园广场"],
    ["2024.10.05", "贵阳观山湖公园广场"],
    ["2024.10.04", "贵阳观山湖公园广场"],
    ["2024.09.08", "国家体育场"],
    ["2024.09.07", "国家体育场"],
    ["2024.08.24", "重庆奥体中心体育场"],
    ["2024.08.11", "合肥体育中心体育场"],
    ["2024.08.10", "合肥体育中心体育场"],
    ["2024.07.21", "南昌国际体育中心体育场"],
    ["2024.07.20", "南昌国际体育中心体育场"],
    ["2024.05.26", "香港中环海滨活动中心"],
    ["2024.05.25", "香港中环海滨活动中心"],
    ["2024.05.24", "香港中环海滨活动中心"],
    ["2024.05.04", "烟台牟平区里蹦岛"],
    ["2024.05.02", "烟台牟平区里蹦岛"],
    ["2024.05.01", "烟台牟平区里蹦岛"],
    ["2023.12.03", "广州大学城体育场"],
    ["2023.12.02", "广州大学城体育场"],
    ["2023.10.21", "南京奥体中心体育场"],
    ["2023.09.29", "上海虹口足球场"],
    ["2023.09.28", "上海虹口足球场"],
    ["2023.09.27", "上海虹口足球场"],
    ["2023.09.10", "国家体育场"],
    ["2023.09.09", "国家体育场"],
    ["2023.06.24", "长沙马栏山鸭嘴公园"],
    ["2023.06.23", "长沙马栏山鸭嘴公园"],
    ["2023.06.22", "长沙马栏山鸭嘴公园"],
    ["2023.05.28", "武汉园博园"],
    ["2023.05.27", "武汉园博园"],
    ["2023.05.02", "成都露天音乐公园"],
    ["2023.05.01", "成都露天音乐公园"],
    ["2023.04.30", "成都露天音乐公园"],
    ["2023.04.09", "杭州白马湖公园"],
    ["2023.04.08", "杭州白马湖公园"],
    ["2023.04.07", "杭州白马湖公园"],
    ["2021.12.05", "海口长影环球奇幻乐园"],
    ["2021.12.04", "海口长影环球奇幻乐园"],
    ["2021.12.03", "海口长影环球奇幻乐园"],
    ["2021.11.28", "海口长影环球奇幻乐园"],
    ["2021.11.27", "海口长影环球奇幻乐园"],
    ["2021.11.26", "海口长影环球奇幻乐园"],
    ["2019.11.17", "海口五源河体育场"],
    ["2019.11.16", "海口五源河体育场"],
    ["2019.11.15", "海口五源河体育场"],
    ["2018.09.09", "国家体育场"],
    ["2018.09.08", "国家体育场"],
    ["2017.10.14", "北京五棵松体育馆"],
    ["2017.10.13", "北京五棵松体育馆"],
    ["2016.09.16", "深圳春茧体育馆"],
    ["2016.08.21", "上海梅奔体育馆"],
    ["2016.07.02", "北京五棵松体育馆"],
    ["2015.08.02", "上海大舞台"],
    ["2015.08.01", "上海大舞台"],
    ["2015.07.31", "上海大舞台"],
    ["2014.09.07", "北京五棵松体育馆"],
    ["2014.09.06", "北京五棵松体育馆"]
  ];

  // Performance palettes and cue arrangements are keyed by concert date, independent of card order.
  const looks = new Map([
    ["2021.11.26", "e64642", "ffb454", "fan"],
    ["2021.11.27", "df3049", "ff789e", "paired"],
    ["2021.11.28", "ff6949", "f6d38f", "sweep"],
    ["2021.12.03", "c82a56", "f38a59", "paired"],
    ["2021.12.04", "f35632", "f5baca", "sweep"],
    ["2021.12.05", "ff3739", "ffe2a0", "fan"],
    ["2023.04.07", "ff9140", "f7d686", "fan"],
    ["2023.04.08", "fca440", "94d9dc", "paired"],
    ["2023.04.09", "ff7350", "ffd7ad", "sweep"],
    ["2023.04.30", "b36afb", "ff514f", "paired"],
    ["2023.05.01", "f84762", "9778ff", "sweep"],
    ["2023.05.02", "e04a79", "ffd8f2", "fan"],
    ["2023.05.27", "45bbbf", "a0cfff", "sweep"],
    ["2023.05.28", "488de3", "9df2c9", "paired"],
    ["2023.06.22", "ff9651", "f99db5", "paired"],
    ["2023.06.23", "f8738e", "ffb14a", "fan"],
    ["2023.06.24", "f89c56", "e0a5fa", "sweep"],
    ["2024.05.01", "ffb12e", "d7edff", "fan"],
    ["2024.05.02", "ffce42", "fae6b7", "sweep"],
    ["2024.05.24", "679af2", "f3adcf", "sweep"],
    ["2024.05.25", "997ce8", "99efff", "paired"],
    ["2024.05.26", "3da6da", "ffd1ae", "fan"],
    ["2024.10.04", "4c81c8", "e7e6ca", "paired"],
    ["2024.10.05", "52a5b2", "ffbe72", "sweep"],
    ["2024.10.06", "526cb7", "f6c1df", "fan"],
    ["2025.05.02", "9f64ec", "ed95c3", "sweep"],
    ["2025.05.03", "c65dbd", "8cdaf3", "paired"],
    ["2025.05.04", "985aeb", "ffd981", "fan"],
    ["2025.10.04", "e99439", "c9baff", "paired"],
    ["2025.10.05", "aa72e4", "fbbf69", "sweep"],
    ["2025.10.06", "e45660", "fbc362", "fan"],
    ["2025.11.28", "f2494a", "fbb56d", "paired"],
    ["2025.11.29", "ee6c50", "d6aaff", "sweep"],
    ["2025.11.30", "e7474f", "ffe7a3", "fan"],
    ["2026.09.25", "fa8248", "b7aaff", "sweep"],
    ["2026.09.26", "9069d2", "8ee7ff", "paired"],
    ["2026.09.27", "ed5969", "f3ce85", "fan"],
    ["2026.10.02", "e43144", "ffd77e", "fan"],
    ["2026.10.03", "f87941", "f9aac0", "sweep"],
    ["2026.10.05", "7d72e3", "a2dbff", "paired"],
    ["2026.10.06", "cc577a", "ffd398", "fan"],
    ["2026.10.24", "d86e58", "d5b2ed", "paired"],
    ["2026.10.25", "f79945", "ffde92", "sweep"],
    ["2026.11.07", "8287ef", "f7a8cf", "sweep"],
    ["2026.11.08", "aa5ad9", "a3dfea", "paired"],
    ["2026.11.14", "ef625e", "c0dcff", "fan"],
    ["2026.11.15", "ff783e", "ffe3a1", "paired"],
  ].map(([date, primary, accent, arrangement]) => {
    const rgb = hex => hex.match(/../g).map(channel => parseInt(channel, 16) / 255);
    return [date, { primary: rgb(primary), accent: rgb(accent), arrangement,
      daytimeFoil: !date.startsWith("2024.05.0") }];
  }));

  const park = document.querySelector(".park-visit");
  const homeCanvasLabel = park?.querySelector("canvas").getAttribute("aria-label");
  const dialog = document.createElement("dialog");
  dialog.className = "concert-detail";
  dialog.setAttribute("aria-labelledby", "concert-detail-title");
  dialog.innerHTML = `
    <div class="concert-detail__stage"></div>
    <header class="concert-detail__banner">
      <span class="concert-detail__date"></span>
      <h2 id="concert-detail-title"></h2>
      <button class="concert-detail__close" type="button" aria-label="关闭场馆详情" autofocus><span class="theme-bouquet" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span><span class="theme-face" aria-hidden="true">×</span></button>
    </header>`;
  (wall.closest(".site-shell, .faded-home") || document.body).append(dialog);

  const stage = dialog.querySelector(".concert-detail__stage");
  const closeButton = dialog.querySelector(".concert-detail__close");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let selected, placeholder, closing = false, animation;

  let coastalPark;
  function showCoastal(number) {
    const firstVisit = !coastalPark;
    if (firstVisit) {
      coastalPark = park.cloneNode(true);
      coastalPark.className = "park-visit coastal-visit";
      coastalPark.removeAttribute("aria-labelledby");
      coastalPark.querySelector(".park-title").remove();
      coastalPark.querySelector(".park-next").remove();
      const enter = coastalPark.querySelector(".park-enter");
      enter.disabled = true;
      enter.hidden = false;
      coastalPark.querySelector(".park-hint").textContent = "正在载入海岸舞台…";
    }
    const [date,venue] = concerts[number - 1];
    coastalPark.setAttribute("aria-label", venue + "漫游");
    coastalPark.concertLook = looks.get(date);
    coastalPark.dataset.scene = number === 58 ? "sunrise" : "concert";
    stage.append(coastalPark);
    coastalPark.dispatchEvent(new Event(firstVisit ? "coastal-visit" : "coastal-open", {bubbles:true}));
  }

  function sourceTransform() {
    const cover = selected.querySelector(".album-cover").getBoundingClientRect();
    // Layout dimensions stay fixed while the dialog is animating.
    const x = cover.left - dialog.offsetLeft;
    const y = cover.top - dialog.offsetTop;
    return `translate(${x}px, ${y}px) scale(${cover.width / dialog.offsetWidth}, ${cover.height / dialog.offsetHeight})`;
  }

  function open(card) {
    if (dialog.open) return;
    selected = card;
    const number = Number(card.querySelector(".album-cover i").textContent);
    dialog.querySelector(".concert-detail__date").textContent = concerts[number - 1][0];
    dialog.querySelector("#concert-detail-title").textContent = concerts[number - 1][1];
    dialog.style.setProperty("--concert-color", card.dataset.color);
    if (number <= 13 && park) {
      placeholder = document.createElement("div");
      placeholder.style.height = park.offsetHeight + "px";
      park.before(placeholder);
      park.concertLook = looks.get(concerts[number - 1][0]);
      stage.append(park);
    }
    dialog.showModal();
    const [date,venue] = concerts[number - 1];
    if (park && number > 13 && date >= "2021" && !/(体育场|足球场)$/.test(venue)) showCoastal(number);
    stage.querySelector("canvas")?.setAttribute("aria-label", "场馆漫游，WASD 移动，左右方向键转头，上下方向键升降");
    if (!reducedMotion.matches) {
      animation = dialog.animate([{ transform: sourceTransform() }, { transform: "none" }],
        { duration: 490, easing: "cubic-bezier(.2,.8,.2,1)" });
    }
  }

  async function close() {
    if (closing || !dialog.open) return;
    closing = true;
    stage.querySelector(".park-visit")?.dispatchEvent(new Event("concert-exit"));
    if (!reducedMotion.matches) {
      const from = getComputedStyle(dialog).transform;
      animation?.cancel();
      animation = dialog.animate([{ transform: from }, { transform: sourceTransform() }],
        { duration: 300, easing: "cubic-bezier(.4,0,.6,1)", fill: "forwards" });
      await animation.finished;
    }
    dialog.close();
    animation?.cancel();
    if (placeholder) {
      if (homeCanvasLabel) park.querySelector("canvas").setAttribute("aria-label",homeCanvasLabel);
      delete park.concertLook;
      placeholder.replaceWith(park);
      placeholder = null;
    }
    coastalPark?.remove();
    selected.focus({ preventScroll: true });
    closing = false;
  }

  wall.addEventListener("click", event => {
    const card = event.target.closest(".album-card");
    if (card) open(card);
  });
  closeButton.addEventListener("click", close);
  dialog.addEventListener("cancel", event => { event.preventDefault(); close(); });
})();
