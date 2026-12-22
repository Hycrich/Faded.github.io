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

  // Each row follows one supplied photograph: stage wash, highlight, two beam colors.
  const palettes = [
    ["bc1807", "ffcf48", "ff6823", "fff2a3"], // Ember and molten gold
    ["f24516", "ffc174", "ffe444", "dceeff"], // Flame, yellow spots and ice-white lasers
    ["9b35e9", "fff192", "41f394", "47dafa"], // Rainbow fan
    ["9656dc", "ffed9c", "f596e5", "9cf5f5"], // Pastel prism
    ["b5060e", "ff582a", "ff2334", "ffb361"], // Saturated scarlet
    ["8e26ca", "ff97ea", "d339d4", "c5ceff"], // Magenta and violet
    ["a2a4af", "fff9ee", "effaff", "dedce4"], // Silver and cool white
    ["1da98b", "caffd4", "55f1c2", "c6ffff"], // Mint and aqua
    ["c57a12", "ffdc54", "ffaa1c", "e1f1ff"], // Amber and white fans
    ["c09e70", "fffbe9", "fff4bf", "ffffff"], // Ivory overhead wash
  ].map(row => row.map(hex => hex.match(/../g).map(channel => parseInt(channel,16)/255)));

  function cardLighting(number) {
    if(number === 58) return null;
    const date = concerts[number - 1][0];
    if (["2025.11.28", "2025.11.29", "2025.11.30"].includes(date)) {
      return {
        slot: "haikou", arrangement: "paired",
        primary: [.43,.31,.78], accent: [1,.70,.74],
        beamA: [.37,.85,.97], beamB: [.70,.49,.98]
      };
    }
    const slot = (number < 58 ? number - 1 : number - 2) % palettes.length;
    const [primary, accent, beamA, beamB] = palettes[slot];
    return { primary, accent, beamA, beamB, slot, arrangement: ["fan","paired","sweep"][(number-1)%3] };
  }

  const park = document.querySelector(".park-visit");
  const previewBase = new URL("../park/previews/", document.currentScript.src);
  const dialog = document.createElement("dialog");
  dialog.className = "concert-detail";
  dialog.setAttribute("aria-labelledby", "concert-detail-title");
  dialog.innerHTML = `
    <div class="concert-detail__stage"></div>
    <header class="concert-detail__banner">
      <span class="concert-detail__date"></span>
      <h2 id="concert-detail-title"></h2>
      <button class="concert-detail__close" type="button" aria-label="关闭场馆详情" autofocus><span class="theme-bouquet" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span><span class="theme-face" aria-hidden="true">×</span></button>
    </header>
    <p class="concert-detail__notice" hidden>这场演出的场馆尚未建模，暂时无法进入漫游。</p>`;
  (wall.closest(".site-shell, .faded-home") || document.body).append(dialog);

  const stage = dialog.querySelector(".concert-detail__stage");
  const notice = dialog.querySelector(".concert-detail__notice");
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
      coastalPark.querySelector(".park-online").remove();
      coastalPark.querySelector(".park-seasons")?.remove();
      const enter = coastalPark.querySelector(".park-enter");
      enter.disabled = true;
      enter.hidden = false;
      coastalPark.querySelector(".park-hint").textContent = "正在载入海岸舞台…";
    }
    const [,venue] = concerts[number - 1];
    coastalPark.setAttribute("aria-label", venue + "漫游");
    coastalPark.concertLook = cardLighting(number);
    coastalPark.dataset.scene = number === 58 ? "sunrise" : "concert";
    stage.append(coastalPark);
    return firstVisit ? "coastal-visit" : "coastal-open";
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
      park.concertLook = cardLighting(number);
      stage.append(park);
    }
    const [date,venue] = concerts[number - 1];
    const coastalEvent = park && number > 13 && date >= "2021" && !/(体育场|足球场)$/.test(venue)
      ? showCoastal(number) : null;
    const model = stage.querySelector(".park-visit");
    notice.hidden = !!model;
    dialog.classList.toggle("concert-detail--info", !model);
    dialog.toggleAttribute("data-lighting-preview", !!model?.concertLook);
    if(model?.concertLook){
      const prefix = model === park ? "park" : "coastal";
      const still = slot => `url("${new URL(prefix+"-"+slot+".webp?v=park2-cards",previewBase)}")`;
      dialog.style.setProperty("--day-preview",still("day"));
      dialog.style.setProperty("--night-preview",still(model === park ? number - 1 : model.concertLook.slot));
    }
    dialog.showModal();
    if (placeholder) park.dispatchEvent(new Event("concert-view-change"));
    if (coastalEvent) {
      coastalPark.querySelector("canvas").setAttribute("aria-label", "场馆漫游，WASD 移动，左右方向键转头，上下方向键升降");
      coastalPark.dispatchEvent(new Event(coastalEvent, {bubbles:true}));
    }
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
      delete park.concertLook;
      placeholder.replaceWith(park);
      park.dispatchEvent(new Event("concert-view-change"));
      placeholder = null;
    }
    coastalPark?.remove();
    selected.focus({ preventScroll: true });
    closing = false;
  }

  wall.querySelectorAll(".album-card").forEach((card, index) => {
    const [date, venue] = concerts[index];
    card.setAttribute("aria-haspopup", "dialog");
    card.setAttribute("aria-label", date + " " + venue + " · 查看场次");
  });
  wall.addEventListener("click", event => {
    const card = event.target.closest(".album-card");
    if (card) open(card);
  });
  closeButton.addEventListener("click", close);
  dialog.addEventListener("cancel", event => { event.preventDefault(); close(); });
})();
