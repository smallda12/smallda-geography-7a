// 第 1 課〈位置、地圖與座標系統〉專屬互動模擬器：比例尺、經緯度、世界時鐘
export function mountG1Sim(el, type) {
  const render = { "g1-scale": renderScale, "g1-coord": renderCoord, "g1-time": renderTime }[type];
  if (render) render(el);
}

const num = (n) => n.toLocaleString("zh-TW");
const dist = (cm) => (cm >= 100000 ? `${num(+(cm / 100000).toFixed(2))} 公里` : `${num(+(cm / 100).toFixed(1))} 公尺`);

function panel(el, title, controls, stage, readout) {
  el.innerHTML = `
    <div class="diagram-panel">
      <div class="diagram-head">
        <div class="diagram-title">${title}</div>
        <div class="diagram-controls">${controls}</div>
      </div>
      <div class="diagram-body">
        <div class="svg-stage" data-stage>${stage}</div>
        <div class="info-readout">${readout}</div>
      </div>
    </div>`;
}

/* ---------- 比例尺量距離 ---------- */
const SCALES = [
  { d: 1000, use: "看校園或街廓的細部" },
  { d: 15000, use: "看車站周邊的街道" },
  { d: 100000, use: "看一個鄉鎮到另一個鄉鎮" },
  { d: 500000, use: "看大範圍的縣市分布" },
];

function renderScale(el) {
  let s = 1;
  let cm = 4;
  panel(
    el,
    "📏 比例尺量距離｜換比例尺、拉距離",
    SCALES.map((x, i) => `<button class="sim-btn" data-s="${i}">1：${num(x.d)}</button>`).join(""),
    "",
    `<h4>拖拉滑桿改變「圖上距離」</h4>
     <input type="range" min="1" max="10" step="1" value="${cm}" data-cm style="width:100%;" aria-label="圖上距離（公分）" />
     <div data-out></div>`
  );
  function update() {
    const sc = SCALES[s];
    const x2 = 30 + cm * 30;
    el.querySelector("[data-stage]").innerHTML = `
      <svg viewBox="0 0 360 200" aria-label="圖上距離 ${cm} 公分">
        <rect width="360" height="200" rx="14" fill="#f0fdfa" />
        <text x="180" y="34" text-anchor="middle" font-size="17" font-weight="900" fill="#115e59">比例尺 1：${num(sc.d)}</text>
        <line x1="30" y1="92" x2="${x2}" y2="92" stroke="#e11d48" stroke-width="5" />
        <circle cx="30" cy="92" r="9" fill="#0f766e" /><circle cx="${x2}" cy="92" r="9" fill="#0f766e" />
        <text x="30" y="74" text-anchor="middle" font-size="14" font-weight="900">甲</text>
        <text x="${x2}" y="74" text-anchor="middle" font-size="14" font-weight="900">乙</text>
        <rect x="30" y="112" width="300" height="26" fill="#fef3c7" stroke="#92400e" />
        ${Array.from({ length: 11 }, (_, i) => `<line x1="${30 + i * 30}" y1="112" x2="${30 + i * 30}" y2="122" stroke="#92400e" /><text x="${30 + i * 30}" y="134" text-anchor="middle" font-size="10">${i}</text>`).join("")}
        <text x="180" y="168" text-anchor="middle" font-size="19" font-weight="900" fill="#0f172a">實際距離 ${dist(cm * sc.d)}</text>
        <text x="180" y="188" text-anchor="middle" font-size="11" fill="#475569">尺規為示意，螢幕上的長度不等於真正公分</text>
      </svg>`;
    el.querySelector("[data-out]").innerHTML = `
      <p><strong>算法</strong>：${cm} 公分 × ${num(sc.d)} ＝ ${num(cm * sc.d)} 公分 ＝ ${dist(cm * sc.d)}</p>
      <p><strong>圖上 1 公分</strong>：代表實際 ${dist(sc.d)}</p>
      <p><strong>同一張 20 公分寬的地圖</strong>：左右大約涵蓋 ${dist(20 * sc.d)}，適合${sc.use}。</p>
      <p style="margin-bottom:0;">分母愈小，比例尺愈<strong>大</strong>、內容愈詳細。</p>`;
    el.querySelectorAll("[data-s]").forEach((b) => b.classList.toggle("active", Number(b.dataset.s) === s));
  }
  el.querySelector("[data-cm]").addEventListener("input", (e) => { cm = Number(e.target.value); update(); });
  el.querySelectorAll("[data-s]").forEach((b) => b.addEventListener("click", () => { s = Number(b.dataset.s); update(); }));
  update();
}

/* ---------- 經緯度定位器 ---------- */
const CITIES = [
  { name: "臺北", lat: 25, lon: 121.5 },
  { name: "倫敦", lat: 51.5, lon: 0 },
  { name: "基多", lat: 0, lon: -78.5 },
  { name: "雪梨", lat: -34, lon: 151 },
  { name: "紐約", lat: 40.5, lon: -74 },
];
const px = (lon) => 20 + (lon + 180);
const py = (lat) => 14 + (90 - lat);

export function describeCoord(lat, lon) {
  const a = Math.abs(lat);
  const o = Math.abs(lon);
  const ns = lat > 0 ? "N" : lat < 0 ? "S" : "";
  const ew = lon === 0 || o === 180 ? "" : lon > 0 ? "E" : "W";
  return {
    text: `（${a}°${ns}，${o}°${ew}）`,
    ns: lat > 0 ? "北半球（北緯）" : lat < 0 ? "南半球（南緯）" : "正好在赤道上",
    ew: lon === 0 ? "正好在本初經線上" : o === 180 ? "正好在 180 度經線上" : lon > 0 ? "東半球（東經）" : "西半球（西經）",
    zone: a < 23.5 ? "熱帶" : a === 23.5 ? "熱帶與溫帶的分界（回歸線）" : a < 66.5 ? "溫帶" : a === 66.5 ? "溫帶與寒帶的分界（極圈）" : "寒帶",
  };
}

function renderCoord(el) {
  let lat = 25;
  let lon = 121.5;
  panel(
    el,
    "🌐 經緯度定位器｜點地圖或拉滑桿",
    CITIES.map((c, i) => `<button class="sim-btn" data-c="${i}">${c.name}</button>`).join(""),
    "",
    `<label>緯度（上北下南）<input type="range" min="-90" max="90" step="0.5" data-lat style="width:100%;" /></label>
     <label>經度（左西右東）<input type="range" min="-180" max="180" step="0.5" data-lon style="width:100%;" /></label>
     <div data-out></div>`
  );
  const stage = el.querySelector("[data-stage]");
  const latR = el.querySelector("[data-lat]");
  const lonR = el.querySelector("[data-lon]");
  const band = (top, bottom, fill) => `<rect x="20" y="${py(top)}" width="360" height="${top - bottom}" fill="${fill}" />`;
  const hline = (v, label, dash = "4 3", w = 0.8) => `<line x1="20" y1="${py(v)}" x2="380" y2="${py(v)}" stroke="#334155" stroke-width="${w}" stroke-dasharray="${dash}" /><text x="382" y="${py(v) + 3}" font-size="8">${label}</text>`;
  function update() {
    const d = describeCoord(lat, lon);
    stage.innerHTML = `
      <svg viewBox="0 0 420 216" aria-label="經緯線網格，目前位置 ${d.text}" style="cursor:crosshair;">
        <rect width="420" height="216" rx="10" fill="#fff" />
        ${band(90, 66.5, "#dbeafe")}${band(66.5, 23.5, "#dcfce7")}${band(23.5, -23.5, "#fde68a")}${band(-23.5, -66.5, "#dcfce7")}${band(-66.5, -90, "#dbeafe")}
        ${[-180, -120, -60, 0, 60, 120, 180].map((v) => `<line x1="${px(v)}" y1="14" x2="${px(v)}" y2="194" stroke="#64748b" stroke-width="${v === 0 ? 1.8 : 0.6}" /><text x="${px(v)}" y="205" text-anchor="middle" font-size="8">${Math.abs(v)}°${v === 0 || Math.abs(v) === 180 ? "" : v > 0 ? "E" : "W"}</text>`).join("")}
        ${hline(66.5, "66.5°N")}${hline(23.5, "23.5°N")}${hline(0, "赤道", "0", 1.8)}${hline(-23.5, "23.5°S")}${hline(-66.5, "66.5°S")}
        ${CITIES.map((c) => `<circle cx="${px(c.lon)}" cy="${py(c.lat)}" r="2.8" fill="#334155" /><text x="${px(c.lon)}" y="${py(c.lat) - 5}" text-anchor="middle" font-size="9" font-weight="700">${c.name}</text>`).join("")}
        <circle cx="${px(lon)}" cy="${py(lat)}" r="6" fill="#e11d48" stroke="#fff" stroke-width="2" />
        <text x="20" y="10" font-size="8" fill="#475569">黃＝熱帶　綠＝溫帶　藍＝寒帶（示意網格，未畫海陸）</text>
      </svg>`;
    el.querySelector("[data-out]").innerHTML = `
      <h4 style="margin-top:8px;">${d.text}</h4>
      <p><strong>南北</strong>：${d.ns}</p>
      <p><strong>東西</strong>：${d.ew}</p>
      <p style="margin-bottom:0;"><strong>氣候帶</strong>：${d.zone}</p>`;
    latR.value = lat;
    lonR.value = lon;
    el.querySelectorAll("[data-c]").forEach((b) => {
      const c = CITIES[Number(b.dataset.c)];
      b.classList.toggle("active", c.lat === lat && c.lon === lon);
    });
  }
  stage.addEventListener("click", (e) => {
    const svg = stage.querySelector("svg");
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    const half = (v) => Math.round(v * 2) / 2;
    lon = Math.max(-180, Math.min(180, half(pt.x - 200)));
    lat = Math.max(-90, Math.min(90, half(104 - pt.y)));
    update();
  });
  latR.addEventListener("input", () => { lat = Number(latR.value); update(); });
  lonR.addEventListener("input", () => { lon = Number(lonR.value); update(); });
  el.querySelectorAll("[data-c]").forEach((b) =>
    b.addEventListener("click", () => { ({ lat, lon } = CITIES[Number(b.dataset.c)]); update(); })
  );
  update();
}

/* ---------- 世界時鐘 ---------- */
const ZONES = [
  { name: "舊金山", off: -8 },
  { name: "紐約", off: -5 },
  { name: "倫敦", off: 0 },
  { name: "阿布達比", off: 4 },
  { name: "臺北", off: 8 },
  { name: "東京", off: 9 },
  { name: "奧克蘭", off: 12 },
];

export function localTime(taipeiHour, off) {
  const raw = taipeiHour + off - 8;
  const hour = ((raw % 24) + 24) % 24;
  const day = raw < 0 ? "前一天" : raw >= 24 ? "隔天" : "同一天";
  return { hour, day };
}

function renderTime(el) {
  let h = 8;
  panel(
    el,
    "🕗 世界時鐘｜撥動臺北時間",
    [8, 14, 20, 0].map((v) => `<button class="sim-btn" data-h="${v}">臺北 ${v} 時</button>`).join(""),
    "",
    `<h4>拖拉滑桿改變臺北時間</h4>
     <input type="range" min="0" max="23" step="1" data-range style="width:100%;" aria-label="臺北時間（時）" />
     <div data-out></div>`
  );
  const range = el.querySelector("[data-range]");
  function update() {
    el.querySelector("[data-stage]").innerHTML = `
      <svg viewBox="0 0 360 250" aria-label="臺北 ${h} 時的世界各城市時間">
        <rect width="360" height="250" rx="14" fill="#f0fdfa" />
        ${ZONES.map((z, i) => {
          const t = localTime(h, z.off);
          const day = t.hour >= 6 && t.hour < 18;
          const y = 10 + i * 33;
          const me = z.name === "臺北";
          return `<rect x="12" y="${y}" width="336" height="29" rx="8" fill="${day ? "#fef3c7" : "#1e293b"}" stroke="${me ? "#e11d48" : "none"}" stroke-width="3" />
            <g fill="${day ? "#0f172a" : "#f8fafc"}" font-size="14" font-weight="900">
              <text x="24" y="${y + 20}">${day ? "☀️" : "🌙"} ${z.name}</text>
              <text x="146" y="${y + 20}" font-size="12">GMT${z.off >= 0 ? "+" : "−"}${Math.abs(z.off)}</text>
              <text x="266" y="${y + 20}" text-anchor="end">${String(t.hour).padStart(2, "0")}：00</text>
              <text x="338" y="${y + 20}" text-anchor="end" font-size="12">${t.day}</text>
            </g>`;
        }).join("")}
      </svg>`;
    const lon = localTime(h, 0);
    el.querySelector("[data-out]").innerHTML = `
      <p><strong>換算</strong>：臺北比倫敦早 8 小時。臺北 ${h} 時，倫敦是${lon.day === "同一天" ? "" : lon.day} ${lon.hour} 時。</p>
      <p><strong>規則</strong>：愈往東的時區，時間愈早到；相鄰時區差 1 小時。</p>
      <p style="margin-bottom:0;" class="muted">本模擬器用時區標準時間，不計夏令時間。</p>`;
    range.value = h;
    el.querySelectorAll("[data-h]").forEach((b) => b.classList.toggle("active", Number(b.dataset.h) === h));
  }
  range.addEventListener("input", () => { h = Number(range.value); update(); });
  el.querySelectorAll("[data-h]").forEach((b) => b.addEventListener("click", () => { h = Number(b.dataset.h); update(); }));
  update();
}
