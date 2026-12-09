// 會考真題附圖：依原題圖形與標示自行重繪的示意圖
import { taiwanShapes, project } from "./sims-kit.js";

const tag = (x, y, t) => `<circle cx="${x}" cy="${y}" r="15" fill="#fff" stroke="#0f172a" stroke-width="2" />
  <text x="${x}" y="${y + 6}" text-anchor="middle" font-size="17" font-weight="900" fill="#0f172a">${t}</text>`;

const taiwanWith = (spots) =>
  taiwanShapes("#e2e8f0", "#475569") + spots.map(([lon, lat, t]) => tag(...project(lon, lat), t)).join("");

function trade() {
  const years = [1600, 1625, 1650, 1675, 1700, 1725, 1750];
  const x = (i) => 130 + i * 64;
  const rows = [
    ["日本與琉球", 60, [22, 22, 13, 7, 16, 10, 8]],
    ["馬尼拉", 124, [22, 22, 7, 5, 13, 13, 13]],
    ["南洋", 194, [22, 22, 13, 5, 13, 22, 36]],
  ];
  const span = (a, b, t) => `<path d="M${x(a)} 16 V28 M${x(a)} 22 H${x(b)} M${x(b)} 16 V28" stroke="#0f172a" stroke-width="1.5" />
    <rect x="${(x(a) + x(b)) / 2 - 14}" y="12" width="28" height="20" fill="#fff" />
    <text x="${(x(a) + x(b)) / 2}" y="27" text-anchor="middle" font-size="15" font-weight="900">${t}</text>`;
  return `<svg viewBox="0 0 560 300" style="max-width:560px;width:100%;" aria-label="1600 到 1750 年中國海外貿易額示意圖，分 Ⅰ、Ⅱ、Ⅲ 三階段">
    <rect width="560" height="300" fill="#fff" />
    ${span(0, 2, "Ⅰ")}${span(2, 4, "Ⅱ")}${span(4, 6, "Ⅲ")}
    ${rows.map(([n, y, rs]) => `<text x="94" y="${y + 5}" text-anchor="end" font-size="14" font-weight="700">${n}</text>
      <line x1="102" y1="${y}" x2="548" y2="${y}" stroke="#94a3b8" stroke-dasharray="4 4" />
      ${rs.map((r, i) => `<circle cx="${x(i)}" cy="${y}" r="${r}" fill="#fff" stroke="#0f172a" stroke-width="1.8" />`).join("")}`).join("")}
    ${years.map((v, i) => (i % 2 === 0 ? `<text x="${x(i)}" y="248" text-anchor="middle" font-size="13" font-weight="700">${v}</text>` : "")).join("")}
    <text x="548" y="264" text-anchor="end" font-size="12">（年）</text>
    <text x="20" y="278" font-size="12">註 1：圓圈大小代表貿易額的多寡</text>
    <text x="20" y="294" font-size="12">註 2：南洋指菲律賓諸島以外的東南亞各地區</text>
  </svg>`;
}

function regions() {
  return `<svg viewBox="0 0 280 300" style="max-width:300px;width:100%;" aria-label="臺灣地圖：甲在北部、乙在東部海岸、丙在南端、丁在西南部">
    <rect width="280" height="300" fill="#fff" />
    ${taiwanWith([[121.55, 25.1, "甲"], [121.45, 23.5, "乙"], [120.8, 22.15, "丙"], [120.22, 23.2, "丁"]])}
  </svg>`;
}

function sugar() {
  const jar = (x, y, s = 1) => `<g transform="translate(${x},${y}) scale(${s})" fill="#57534e" stroke="#292524" stroke-width="2">
    <path d="M0 0 H56 L46 58 H10 Z" /><rect x="-4" y="-8" width="64" height="10" rx="4" /><path d="M14 58 H42 L46 82 H10 Z" /></g>`;
  return `<svg viewBox="0 0 560 320" style="max-width:560px;width:100%;" aria-label="圖一為陶製漏斗狀工具的使用方式，圖二為臺灣地圖標示甲乙丙丁">
    <rect width="560" height="320" fill="#fff" />
    <rect x="4" y="4" width="268" height="284" fill="none" stroke="#334155" />
    <text x="18" y="34" font-size="15" font-weight="700">① 將黏稠的糖汁倒入，</text>
    <text x="36" y="57" font-size="15" font-weight="700">在底下放置漏罐承接糖蜜。</text>
    ${jar(104, 80)}
    <text x="18" y="195" font-size="15" font-weight="700">② 乾燥後倒扣取出糖塊。</text>
    <path d="M112 216 H156 L168 268 H100 Z" fill="#fff" stroke="#292524" stroke-width="2" />
    <path d="M100 268 L108 222 Q134 196 160 222 L168 268" fill="none" stroke="#57534e" stroke-width="5" />
    <text x="138" y="310" text-anchor="middle" font-size="15" font-weight="900">圖（一）</text>
    <g transform="translate(280,0) scale(0.96)">
      ${taiwanWith([[121.45, 24.95, "甲"], [121.0, 24.2, "乙"], [120.35, 23.0, "丙"], [120.85, 22.85, "丁"]])}
    </g>
    <text x="420" y="310" text-anchor="middle" font-size="15" font-weight="900">圖（二）</text>
  </svg>`;
}

export function getKitExamSvg(type) {
  return { examH2_trade: trade, examH3_map: regions, examH5_sugar: sugar }[type]?.() ?? "";
}
