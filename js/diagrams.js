// 地理 1 上互動模擬器與會考向量配圖路由
import { mountGeoSim } from "./sims-geo.js";
import { mountKitSim } from "./sims-kit.js";
import { getKitExamSvg } from "./exam-figs.js";

export function mountSimulator(container, type) {
  if (!container) return;
  if (mountGeoSim(container, type)) return;
  mountKitSim(container, type);
}

export function getExamSvg(type) {
  return getKitExamSvg(type);
}
