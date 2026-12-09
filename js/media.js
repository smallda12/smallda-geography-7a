// 語音摘要（雙人對談 Podcast）與影片摘要＋互動現象模擬整合視圖
// 文字、音檔、模擬器清單都從各單元資料檔的 media／simulators 取得
import { mountSimulator } from "./diagrams.js";

function audioType(src) {
  return /\.m4a$/i.test(src) ? "audio/mp4" : /\.mp3$/i.test(src) ? "audio/mpeg" : "";
}

export function renderAudioView(container, chapter, onJumpSection) {
  const m = chapter.media;
  const sources = [m.audioSrc, m.audioFallback].filter(Boolean);
  container.innerHTML = `
    <div class="audio-player-card">
      <div class="hero-badges">
        <span class="badge badge-emerald">🎧 ${m.audioBadge || "NotebookLM 雙人對談語音摘要"}</span>
        <span class="badge badge-sky">聽覺學習模式</span>
      </div>
      <h2 style="color:#fff;margin:4px 0 6px;">用聽的複習：${chapter.code}〈${chapter.title}〉精華對談</h2>
      <p style="color:#cbd5e1;margin:0 0 8px;font-size:0.93rem;">${m.audioDesc}</p>
      <audio id="audioEl" controls preload="metadata">
        ${sources.map((src) => `<source src="${src}" type="${audioType(src)}" />`).join("")}
        您的瀏覽器不支援音訊播放。
      </audio>
      <div class="speed-row">
        <span style="font-size:0.85rem;color:#94a3b8;">播放語速：</span>
        ${[0.75, 1, 1.25, 1.5, 2]
          .map((r) => `<button class="speed-btn ${r === 1 ? "active" : ""}" data-rate="${r}">${r}x</button>`)
          .join("")}
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <div>
          <span class="section-pill">聆聽重點導航</span>
          <h2>📋 邊聽邊對照・${m.audioOutline.length} 段重點提要</h2>
        </div>
      </div>
      <div class="outline-grid">
        ${m.audioOutline
          .map(
            (item) => `
          <div class="concept-box">
            <h4>${item.title}</h4>
            <p style="margin:0 0 10px;font-size:0.92rem;">${item.desc}</p>
            <button class="btn-outline" data-jump="${item.sectionId || `sec-${item.section}`}">📖 查看 ${item.section} 圖解重點</button>
          </div>
        `
          )
          .join("")}
      </div>
    </div>
  `;

  const audioEl = container.querySelector("#audioEl");
  container.querySelectorAll(".speed-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      audioEl.playbackRate = Number(btn.dataset.rate);
      container.querySelectorAll(".speed-btn").forEach((x) => x.classList.remove("active"));
      btn.classList.add("active");
    });
  });
  container.querySelectorAll("[data-jump]").forEach((btn) => {
    btn.addEventListener("click", () => onJumpSection(btn.dataset.jump));
  });
}

export function renderVideoView(container, chapter) {
  const m = chapter.media;
  const sims = chapter.simulators;
  container.innerHTML = `
    <div class="card">
      <div class="card-header">
        <div>
          <span class="section-pill">單元影片摘要</span>
          <h2>🎬 ${chapter.code}〈${chapter.title}〉視覺導讀影片</h2>
          <p class="muted" style="margin:4px 0 0;">先看這支重點摘要影片，建立完整影像印象，再動手玩下方的互動現象模擬器！</p>
        </div>
      </div>
      <div class="video-wrap">
        <video id="videoEl" controls playsinline preload="metadata" poster="${m.poster}">
          <source src="${m.videoSrc}" type="video/mp4" />
          ${m.videoVtt ? `<track kind="subtitles" src="${m.videoVtt}" srclang="zh-Hant" label="中文字幕" default />` : ""}
          您的瀏覽器不支援影片播放。
        </video>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <div>
          <span class="section-pill">動手做模擬</span>
          <h2>🔍 ${m.simsHeading || "地理概念・即時互動模擬器"}</h2>
          <p class="muted" style="margin:4px 0 0;">${m.simsIntro}</p>
        </div>
        <div class="diagram-controls" id="simSwitcher">
          ${sims.map((x, i) => `<button class="sim-btn ${i === 0 ? "active" : ""}" data-sim="${x.id}">${x.label}</button>`).join("")}
        </div>
      </div>
      <div id="simMount"></div>
    </div>

    <div class="card">
      <div class="card-header">
        <div>
          <span class="section-pill">多元延伸閱讀</span>
          <h2>📺 精選公開地理教育影片入口</h2>
          <p class="muted" style="margin:4px 0 0;">${m.resourcesIntro || "點擊直接前往 YouTube 觀看均一教育平台、公共電視與博物館的延伸影片。"}</p>
        </div>
      </div>
      <div class="video-cards-grid">
        ${chapter.videoResources
          .map(
            (v) => `
          <div class="yt-card">
            <div>
              <span class="section-pill">${v.tag}</span>
              <h4>${v.title}</h4>
              <p class="muted" style="font-size:0.8rem;margin:4px 0 8px;">來源：${v.source}</p>
              <p>${v.desc}</p>
            </div>
            <a class="btn-primary" href="${v.queryUrl}" target="_blank" rel="noopener noreferrer">▶ 前往 YouTube 探索影片</a>
          </div>
        `
          )
          .join("")}
      </div>
    </div>
  `;

  const simMount = container.querySelector("#simMount");
  mountSimulator(simMount, sims[0].id);
  container.querySelectorAll("#simSwitcher [data-sim]").forEach((btn) => {
    btn.addEventListener("click", () => {
      container.querySelectorAll("#simSwitcher [data-sim]").forEach((x) => x.classList.remove("active"));
      btn.classList.add("active");
      mountSimulator(simMount, btn.dataset.sim);
    });
  });
}
