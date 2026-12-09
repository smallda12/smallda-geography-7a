// 地理 1 上專用互動 SVG 模擬器：比例尺換算、時區換算、等高線與剖面、氣候圖對照
export function mountGeoSim(el, type) {
  const fn = {
    "g1-scale": renderScaleSim,
    "g1-timezone": renderTimezoneSim,
    "g3-contour": renderContourSim,
    "g5-climate": renderClimateSim,
  }[type];
  if (!fn) return false;
  fn(el);
  return true;
}

function renderScaleSim(el) {
  const scales = [
    { label: "1 : 10,000（大比例尺）", denom: 10000, desc: "涵蓋範圍小，街道與建築物細節最清楚（適合街區導覽）。" },
    { label: "1 : 50,000（中比例尺）", denom: 50000, desc: "涵蓋一個鄉鎮市區，道路與主要地標清楚。" },
    { label: "1 : 100,000（較小比例尺）", denom: 100000, desc: "圖上 1 公分＝實際 1 公里，適合看縣市與交通幹線。" },
    { label: "1 : 500,000（小比例尺）", denom: 500000, desc: "涵蓋範圍最大，內容簡略，適合看全臺灣大區域分布。" },
  ];
  let sIdx = 0;
  let cm = 5;

  function draw() {
    const s = scales[sIdx];
    const km = (cm * s.denom) / 100000;
    const gridGap = sIdx === 0 ? 48 : sIdx === 1 ? 30 : sIdx === 2 ? 20 : 12;
    let gridLines = "";
    for (let x = 20; x < 340; x += gridGap) {
      gridLines += `<line x1="${x}" y1="20" x2="${x}" y2="170" stroke="#bae6fd" stroke-width="1" />`;
    }
    for (let y = 20; y < 170; y += gridGap) {
      gridLines += `<line x1="20" y1="${y}" x2="340" y2="${y}" stroke="#bae6fd" stroke-width="1" />`;
    }
    const barW = Math.min(280, cm * 28);
    el.innerHTML = `
      <div class="diagram-panel">
        <div class="diagram-head">
          <div class="diagram-title">📏 比例尺與實際距離換算器</div>
          <div class="diagram-controls">
            ${scales.map((sc, i) => `<button class="sim-btn ${i === sIdx ? "active" : ""}" data-s="${i}">${sc.label.split("（")[0]}</button>`).join("")}
          </div>
        </div>
        <div class="diagram-body">
          <div class="svg-stage">
            <svg viewBox="0 0 360 220" aria-label="比例尺示意圖">
              <rect width="360" height="220" rx="14" fill="#f0f9ff" />
              <rect x="20" y="20" width="320" height="150" rx="8" fill="#ffffff" stroke="#0369a1" stroke-width="1.5" />
              ${gridLines}
              <line x1="40" y1="95" x2="${40 + barW}" y2="95" stroke="#dc2626" stroke-width="4" stroke-linecap="round" />
              <circle cx="40" cy="95" r="6" fill="#0369a1" />
              <circle cx="${40 + barW}" cy="95" r="6" fill="#dc2626" />
              <text x="40" y="80" font-size="13" font-weight="700" fill="#0f172a">起點</text>
              <text x="${40 + barW}" y="80" text-anchor="middle" font-size="13" font-weight="700" fill="#dc2626">終點</text>
              <rect x="40" y="130" width="120" height="24" rx="6" fill="#e0f2fe" />
              <text x="100" y="146" text-anchor="middle" font-size="12.5" font-weight="700" fill="#0369a1">圖上 ${cm} 公分</text>
              <text x="180" y="198" text-anchor="middle" font-size="16" font-weight="900" fill="#0c4a6e">實際距離 ＝ ${km} 公里</text>
            </svg>
          </div>
          <div class="info-readout">
            <h4>調整圖上距離（目前：${cm} 公分）</h4>
            <input type="range" min="1" max="10" value="${cm}" id="scaleCmSlider" style="width:100%;margin:8px 0;" />
            <p><strong>目前比例尺</strong>：${s.label}</p>
            <p><strong>計算式</strong>：${cm} 公分 × ${s.denom.toLocaleString()} ÷ 100,000 ＝ <strong>${km} 公里</strong></p>
            <p><strong>地圖特性</strong>：${s.desc}</p>
            <p class="muted" style="font-size:0.88rem;">💡 口訣：分母愈大，數值愈小（小比例尺），範圍愈大、內容愈簡略。</p>
          </div>
        </div>
      </div>`;
    el.querySelectorAll("[data-s]").forEach((b) =>
      b.addEventListener("click", () => { sIdx = Number(b.dataset.s); draw(); })
    );
    el.querySelector("#scaleCmSlider").addEventListener("input", (e) => {
      cm = Number(e.target.value);
      draw();
    });
  }
  draw();
}

function renderTimezoneSim(el) {
  const cities = [
    { name: "英國倫敦（0°）", lon: 0, offset: 0 },
    { name: "臺灣臺北（120°E）", lon: 120, offset: 8 },
    { name: "日本東京（135°E）", lon: 135, offset: 9 },
    { name: "美國紐約（75°W）", lon: -75, offset: -5 },
  ];
  let taipeiHour = 12;
  let targetIdx = 0;

  function fmtHour(h) {
    let day = "同日";
    let hh = h;
    if (hh < 0) { hh += 24; day = "前一日"; }
    if (hh >= 24) { hh -= 24; day = "隔日"; }
    return `${day} ${String(hh).padStart(2, "0")}:00`;
  }

  function draw() {
    const c = cities[targetIdx];
    const diff = c.offset - 8;
    const targetHour = taipeiHour + diff;
    const cx = 180 + (c.lon / 180) * 130;
    const tpeX = 180 + (120 / 180) * 130;

    el.innerHTML = `
      <div class="diagram-panel">
        <div class="diagram-head">
          <div class="diagram-title">🕒 經度與時區換算器（以臺北 120°E 為基準）</div>
          <div class="diagram-controls">
            ${cities.map((ct, i) => `<button class="sim-btn ${i === targetIdx ? "active" : ""}" data-c="${i}">${ct.name.split("（")[0]}</button>`).join("")}
          </div>
        </div>
        <div class="diagram-body">
          <div class="svg-stage">
            <svg viewBox="0 0 360 220" aria-label="經度與時區示意圖">
              <rect width="360" height="220" rx="14" fill="#f0f9ff" />
              <line x1="30" y1="115" x2="330" y2="115" stroke="#94a3b8" stroke-width="2" />
              <line x1="180" y1="40" x2="180" y2="180" stroke="#0369a1" stroke-width="2" stroke-dasharray="4 4" />
              <text x="180" y="32" text-anchor="middle" font-size="12" font-weight="700" fill="#0369a1">0° 本初經線</text>
              <text x="45" y="135" font-size="11.5" fill="#475569">西經（時間較慢）</text>
              <text x="245" y="135" font-size="11.5" fill="#475569">東經（時間較快）</text>
              <circle cx="${tpeX}" cy="115" r="8" fill="#059669" />
              <text x="${tpeX}" y="98" text-anchor="middle" font-size="12.5" font-weight="900" fill="#059669">臺北</text>
              <circle cx="${cx}" cy="115" r="8" fill="#d97706" />
              <text x="${cx}" y="158" text-anchor="middle" font-size="12.5" font-weight="900" fill="#b45309">${c.name.split("（")[0]}</text>
              <text x="180" y="198" text-anchor="middle" font-size="15" font-weight="900" fill="#0c4a6e">時差：${diff >= 0 ? "+" : ""}${diff} 小時</text>
            </svg>
          </div>
          <div class="info-readout">
            <h4>拖拉滑桿改變臺北時間：${String(taipeiHour).padStart(2, "0")}:00</h4>
            <input type="range" min="0" max="23" value="${taipeiHour}" id="tzSlider" style="width:100%;margin:8px 0;" />
            <p><strong>目標城市</strong>：${c.name}（UTC${c.offset >= 0 ? "+" : ""}${c.offset}）</p>
            <p><strong>當地時間</strong>：<strong style="color:#0369a1;">${fmtHour(targetHour)}</strong></p>
            <p><strong>判斷原則</strong>：地球由西向東自轉，東邊比西邊早看到日出；每跨經度 15° 相差 1 小時。</p><p class="muted" style="font-size:0.88rem;">本模擬器不計夏令時間；英國夏令時間（BST）期間，倫敦比 GMT 快 1 小時。</p>
          </div>
        </div>
      </div>`;
    el.querySelectorAll("[data-c]").forEach((b) =>
      b.addEventListener("click", () => { targetIdx = Number(b.dataset.c); draw(); })
    );
    el.querySelector("#tzSlider").addEventListener("input", (e) => {
      taipeiHour = Number(e.target.value);
      draw();
    });
  }
  draw();
}

function renderContourSim(el) {
  const modes = [
    {
      btn: "緩坡 vs 陡坡",
      heading: "等高線疏密決定坡度陡緩",
      rule: "等高線愈密集代表坡度愈陡峭；等高線愈稀疏代表坡度愈平緩。",
      tip: "爬山想選輕鬆好走的路線，要挑等高線較稀疏的一側。",
      svg: `
        <svg viewBox="0 0 360 220" aria-label="緩坡與陡坡等高線對照">
          <rect width="360" height="220" rx="14" fill="#f0fdf4" />
          <ellipse cx="155" cy="110" rx="115" ry="75" fill="none" stroke="#15803d" stroke-width="2" />
          <ellipse cx="175" cy="110" rx="82" ry="54" fill="none" stroke="#15803d" stroke-width="2" />
          <ellipse cx="195" cy="110" rx="50" ry="34" fill="none" stroke="#15803d" stroke-width="2" />
          <ellipse cx="212" cy="110" rx="22" ry="15" fill="#bbf7d0" stroke="#15803d" stroke-width="2" />
          <text x="212" y="114" text-anchor="middle" font-size="11" font-weight="900" fill="#14532d">山頂</text>
          <text x="68" y="114" text-anchor="middle" font-size="13" font-weight="900" fill="#0369a1">稀疏＝緩坡</text>
          <text x="305" y="114" text-anchor="middle" font-size="13" font-weight="900" fill="#dc2626">密集＝陡坡</text>
          <text x="180" y="205" text-anchor="middle" font-size="13.5" font-weight="700" fill="#0f172a">左緩右陡の山丘等高線圖</text>
        </svg>`,
    },
    {
      btn: "河谷（V字指向高處）",
      heading: "河谷判讀：等高線向高處彎曲",
      rule: "等高線通過河谷時呈 V 字型彎曲，且 V 字尖端指向海拔較高處。",
      tip: "水流會順著河谷由高處往低處流，與 V 字尖端方向相反。",
      svg: `
        <svg viewBox="0 0 360 220" aria-label="河谷等高線示意">
          <rect width="360" height="220" rx="14" fill="#f0f9ff" />
          <path d="M50 40 Q140 50 180 95 Q220 50 310 40" fill="none" stroke="#15803d" stroke-width="2.5" />
          <path d="M40 85 Q135 95 180 140 Q225 95 320 85" fill="none" stroke="#15803d" stroke-width="2.5" />
          <path d="M30 130 Q130 140 180 185 Q230 140 330 130" fill="none" stroke="#15803d" stroke-width="2.5" />
          <path d="M180 48 L180 190" stroke="#0284c7" stroke-width="4" stroke-dasharray="6 4" />
          <polygon points="180,198 173,184 187,184" fill="#0284c7" />
          <text x="70" y="34" font-size="12" font-weight="700" fill="#14532d">300m（高處）</text>
          <text x="70" y="79" font-size="12" font-weight="700" fill="#14532d">200m</text>
          <text x="70" y="124" font-size="12" font-weight="700" fill="#14532d">100m（低處）</text>
          <text x="255" y="175" font-size="13" font-weight="900" fill="#0369a1">河流往低處流 ↓</text>
        </svg>`,
    },
    {
      btn: "山脊（V字指向低處）",
      heading: "山脊判讀：等高線向低處凸出",
      rule: "若等高線呈 V 字型彎曲，但尖端指向海拔較低處，則是凸出的山脊。",
      tip: "山脊的連線常是相鄰兩個流域之間的分水嶺！",
      svg: `
        <svg viewBox="0 0 360 220" aria-label="山脊等高線示意">
          <rect width="360" height="220" rx="14" fill="#fefce8" />
          <path d="M50 165 Q140 155 180 110 Q220 155 310 165" fill="none" stroke="#b45309" stroke-width="2.5" />
          <path d="M40 120 Q135 110 180 65 Q225 110 320 120" fill="none" stroke="#b45309" stroke-width="2.5" />
          <path d="M30 75 Q130 65 180 25 Q230 65 330 75" fill="none" stroke="#b45309" stroke-width="2.5" />
          <text x="70" y="58" font-size="12" font-weight="700" fill="#78350f">300m（高處）</text>
          <text x="70" y="103" font-size="12" font-weight="700" fill="#78350f">200m</text>
          <text x="70" y="148" font-size="12" font-weight="700" fill="#78350f">100m（低處）</text>
          <text x="180" y="200" text-anchor="middle" font-size="13.5" font-weight="900" fill="#9a3412">V 字尖端指向低處 ＝ 山脊</text>
        </svg>`,
    },
  ];
  let idx = 0;
  function draw() {
    const m = modes[idx];
    el.innerHTML = `
      <div class="diagram-panel">
        <div class="diagram-head">
          <div class="diagram-title">⛰️ 等高線地形圖判讀器</div>
          <div class="diagram-controls">
            ${modes.map((it, i) => `<button class="sim-btn ${i === idx ? "active" : ""}" data-i="${i}">${it.btn}</button>`).join("")}
          </div>
        </div>
        <div class="diagram-body">
          <div class="svg-stage">${m.svg}</div>
          <div class="info-readout">
            <h4>${m.heading}</h4>
            <p><strong>判讀原則</strong>：${m.rule}</p>
            <p><strong>生活／考題提示</strong>：${m.tip}</p>
          </div>
        </div>
      </div>`;
    el.querySelectorAll("[data-i]").forEach((b) =>
      b.addEventListener("click", () => { idx = Number(b.dataset.i); draw(); })
    );
  }
  draw();
}

function renderClimateSim(el) {
  const places = [
    {
      name: "臺北（北部平地）",
      temps: [16, 17, 19, 22, 25, 28, 30, 30, 28, 24, 21, 18],
      rains: [90, 140, 170, 170, 230, 300, 240, 320, 310, 150, 80, 75],
      feat: "全年有雨（冬季受東北季風迎風影響，依然濕潤），年溫差約 14°C。",
    },
    {
      name: "高雄（南部平地）",
      temps: [19, 20, 23, 26, 28, 29, 29, 29, 28, 26, 24, 21],
      rains: [18, 22, 38, 68, 170, 380, 390, 410, 220, 45, 22, 15],
      feat: "夏雨冬乾最明顯！冬季處於東北季風背風側乾燥少雨，年均溫高、年溫差較小（約 10°C）。",
    },
    {
      name: "阿里山（中南部山區）",
      temps: [6, 7, 9, 11, 13, 14, 15, 14, 14, 12, 10, 7],
      rains: [70, 100, 150, 230, 490, 660, 690, 740, 420, 110, 45, 45],
      feat: "地勢高（約 2400 公尺），全年氣溫遠低於平地，為夏季避暑勝地；山區多地形雨，年降水量極豐。",
    },
  ];
  let idx = 0;

  function draw() {
    const p = places[idx];
    const maxT = Math.max(...p.temps);
    const minT = Math.min(...p.temps);
    const totalR = p.rains.reduce((a, b) => a + b, 0);
    const bars = p.rains
      .map((r, i) => {
        const h = Math.round((r / 750) * 120);
        const x = 36 + i * 25;
        return `<rect x="${x}" y="${165 - h}" width="16" height="${h}" rx="3" fill="#38bdf8" />
          <text x="${x + 8}" y="182" text-anchor="middle" font-size="10.5" fill="#334155">${i + 1}</text>`;
      })
      .join("");
    const pts = p.temps
      .map((t, i) => `${44 + i * 25},${165 - Math.round((t / 35) * 120)}`)
      .join(" ");

    el.innerHTML = `
      <div class="diagram-panel">
        <div class="diagram-head">
          <div class="diagram-title">🌡️ 臺灣北、南、山區氣候圖對照儀</div>
          <div class="diagram-controls">
            ${places.map((pl, i) => `<button class="sim-btn ${i === idx ? "active" : ""}" data-p="${i}">${pl.name.split("（")[0]}</button>`).join("")}
          </div>
        </div>
        <div class="diagram-body">
          <div class="svg-stage">
            <svg viewBox="0 0 360 215" aria-label="氣候圖">
              <rect width="360" height="215" rx="14" fill="#f8fafc" />
              <line x1="30" y1="165" x2="340" y2="165" stroke="#475569" stroke-width="1.5" />
              <text x="18" y="32" font-size="10.5" fill="#dc2626" font-weight="700">°C</text>
              <text x="336" y="32" font-size="10.5" fill="#0284c7" font-weight="700">mm</text>
              ${bars}
              <polyline points="${pts}" fill="none" stroke="#ef4444" stroke-width="2.5" />
              ${p.temps.map((t, i) => `<circle cx="${44 + i * 25}" cy="${165 - Math.round((t / 35) * 120)}" r="3.5" fill="#dc2626" />`).join("")}
              <text x="180" y="203" text-anchor="middle" font-size="12" font-weight="700" fill="#0f172a">紅線：月均溫（°C）｜藍柱：月降水量（mm）</text>
            </svg>
          </div>
          <div class="info-readout">
            <h4>${p.name}</h4>
            <p><strong>年溫差</strong>：${maxT} − ${minT} ＝ <strong>${maxT - minT}°C</strong></p>
            <p><strong>年降水量（約）</strong>：<strong>${totalR.toLocaleString()} mm</strong></p>
            <p><strong>氣候特徵</strong>：${p.feat}</p>
          </div>
        </div>
      </div>`;
    el.querySelectorAll("[data-p]").forEach((b) =>
      b.addEventListener("click", () => { idx = Number(b.dataset.p); draw(); })
    );
  }
  draw();
}
