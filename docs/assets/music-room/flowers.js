// Grow each sleeve's arrangement on its first hover or keyboard focus.
(() => {
  const palettes = [
    ["#ffe7aa", "#f39f56", "#ab5d48", "#794627"],
    ["#f5cfda", "#df80aa", "#aa77ac", "#e5b258"],
    ["#d3eef2", "#83bbd1", "#878ac6", "#efc869"],
    ["#fff1ca", "#c9da94", "#7fb6a1", "#a77245"],
    ["#ffcfb7", "#ea8471", "#c25666", "#f2bc6a"],
    ["#e2d6fa", "#b098d4", "#8188c3", "#efc890"]
  ];
  // Anchors run clockwise around the sleeve, clear of its lower title.
  const anchors = [[5, 8], [34, 1], [69, 2], [96, 22],
                   [98, 62], [88, 89], [9, 88], [1, 49]];

  function flowerSvg(petals, light, shade, center) {
    const width = petals <= 6 ? 16 : 10;
    const ring = Array.from({length: petals}, (_, i) =>
      `<g transform="rotate(${360 * i / petals} 50 50)">
        <ellipse cx="50" cy="28" rx="${width}" ry="23" fill="${shade}"/>
        <ellipse cx="50" cy="30" rx="${width * .68}" ry="17" fill="${light}"/>
      </g>`).join("");
    return `<svg viewBox="0 0 100 100" focusable="false">${ring}
      <circle cx="50" cy="50" r="11" fill="${center}"/>
      <circle cx="47" cy="47" r="2" fill="#fff4d8"/></svg>`;
  }

  function decorate(event) {
    const card = event.target.closest?.(".album-wall .album-card");
    if (!card || card.querySelector(".sleeve-flowers")) return;
    const index = Number(card.querySelector(".album-cover i").textContent) - 1;
    const count = 2 + index % 4;
    const colors = palettes[(index + Math.floor(index / 6)) % palettes.length];
    const start = (index * 3 + Math.floor(index / 8)) % anchors.length;
    const direction = index % 2 ? -1 : 1;
    const layer = document.createElement("span");
    layer.className = "sleeve-flowers";
    layer.setAttribute("aria-hidden", "true");

    for (let i = 0; i < count; i++) {
      const offset = Math.round(i * anchors.length / count);
      const [x, y] = anchors[(start + direction * offset + anchors.length) % anchors.length];
      const flower = document.createElement("span");
      flower.className = "sleeve-flower";
      flower.style.left = x + "%";
      flower.style.top = y + "%";
      flower.style.width = (i === 0 ? 31 + index % 9 : 17 + (index + i * 7) % 12) + "%";
      flower.style.setProperty("--turn", (direction * (18 + i * 13)) + "deg");
      flower.style.setProperty("--delay", (i * (48 + index % 5 * 14)) + "ms");
      const petals = [5, 8, 12, 6][(Math.floor(index / 3) + i) % 4];
      flower.innerHTML = flowerSvg(petals, colors[i % 2], colors[1 + i % 2], colors[3]);
      layer.appendChild(flower);
    }
    card.appendChild(layer);
  }

  document.addEventListener("pointerover", decorate, { passive: true });
  document.addEventListener("focusin", decorate);
})();
