// NotebookLM 風格翻牌學習卡、單元互動測驗（Quiz）與歷屆會考實戰評量
import { getExamSvg } from "./diagrams.js";

const KEYS = ["A", "B", "C", "D"];

// 各單元的小節代碼（第 1 章是 1-1～1-4，跨科主題是 跨‧1 等），篩選按鈕依資料產生
function secCodes(chapter) {
  return ["all", ...chapter.sections.map((s) => s.code)];
}

/* ==================== 1. 翻牌學習卡 ==================== */
export function renderFlashcardsView(container, chapter, progress, onSaveProgress) {
  let filterSec = "all";
  let onlyReview = false;
  let deck = [...chapter.flashcards];
  let idx = 0;
  let flipped = false;

  function rebuildDeck(keepIdx = false) {
    deck = chapter.flashcards.filter((c) => {
      if (filterSec !== "all" && c.sec !== filterSec) return false;
      if (onlyReview && progress.mastered.includes(c.id)) return false;
      return true;
    });
    if (!keepIdx || idx >= deck.length) idx = 0;
    flipped = false;
  }

  function render() {
    const masteredCount = chapter.flashcards.filter((c) => progress.mastered.includes(c.id)).length;
    const totalAll = chapter.flashcards.length;
    const pct = Math.round((masteredCount / totalAll) * 100);
    const cur = deck[idx];

    container.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <span class="section-pill">NotebookLM 風格・主動回憶</span>
            <h2>🃏 互動翻牌學習卡（已熟練 ${masteredCount} / ${totalAll} 張）</h2>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn-outline" id="fcShuffle">🔀 隨機洗牌</button>
            <button class="btn-outline" id="fcResetAll">↺ 重設熟練紀錄</button>
          </div>
        </div>

        <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>

        <div class="subnav">
          ${secCodes(chapter)
            .map((s) => `<button class="subnav-btn ${filterSec === s ? "active" : ""}" data-sec="${s}">${s === "all" ? "全部" + (chapter.unitWord === "單元" ? "小節" : "章節") : s + (chapter.secSuffix ?? " 節")}</button>`)
            .join("")}
          <button class="subnav-btn ${onlyReview ? "active" : ""}" id="fcToggleUnmastered">🎯 只練尚未熟練</button>
        </div>

        ${
          !cur
            ? `<div style="text-align:center;padding:48px 16px;">
                <div style="font-size:3rem;">🎉</div>
                <h3>太棒了！這個範圍的學習卡你已經全部熟練！</h3>
                <button class="btn-primary" id="fcShowAll">重新複習全部卡片</button>
              </div>`
            : `
          <div class="fc-stage">
            <div class="fc-perspective">
              <div class="fc-card ${flipped ? "flipped" : ""}" id="fcCard" role="button" tabindex="0" aria-label="點擊翻面查看解答">
                <div class="fc-face fc-front">
                  <div class="fc-meta">
                    <span>📌 ${cur.sec} 必背觀念</span>
                    <span>第 ${idx + 1} / ${deck.length} 張 ${progress.mastered.includes(cur.id) ? "｜✅ 已熟練" : ""}</span>
                  </div>
                  <div class="fc-q">${cur.q}</div>
                  <div class="fc-meta" style="justify-content:center;color:#a16207;">👆 點擊卡片（或按空白鍵）翻面看解答</div>
                </div>
                <div class="fc-face fc-back">
                  <div class="fc-meta">
                    <span>💡 核心解答</span>
                    <span>第 ${idx + 1} / ${deck.length} 張</span>
                  </div>
                  <div class="fc-a">${cur.a}</div>
                  <div class="fc-meta" style="justify-content:center;color:#fdba74;">點擊可翻回題目面</div>
                </div>
              </div>
            </div>

            <div class="fc-actions">
              <button class="btn-outline" id="fcPrev">← 上一張</button>
              <button class="btn-again" id="fcAgain">🔁 還不熟（下次再練）</button>
              <button class="btn-good" id="fcGood">✅ 我會了！</button>
              <button class="btn-outline" id="fcNext">下一張 →</button>
            </div>
          </div>
        `
        }
      </div>
    `;

    container.querySelectorAll("[data-sec]").forEach((b) =>
      b.addEventListener("click", () => {
        filterSec = b.dataset.sec;
        rebuildDeck();
        render();
      })
    );
    container.querySelector("#fcToggleUnmastered").addEventListener("click", () => {
      onlyReview = !onlyReview;
      rebuildDeck();
      render();
    });
    container.querySelector("#fcShuffle").addEventListener("click", () => {
      for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
      }
      idx = 0;
      flipped = false;
      render();
    });
    container.querySelector("#fcResetAll").addEventListener("click", () => {
      progress.mastered = [];
      onSaveProgress();
      onlyReview = false;
      rebuildDeck();
      render();
    });

    const showAllBtn = container.querySelector("#fcShowAll");
    if (showAllBtn) {
      showAllBtn.addEventListener("click", () => {
        onlyReview = false;
        filterSec = "all";
        rebuildDeck();
        render();
      });
      return;
    }

    const cardEl = container.querySelector("#fcCard");
    cardEl.addEventListener("click", () => {
      flipped = !flipped;
      cardEl.classList.toggle("flipped", flipped);
    });
    cardEl.addEventListener("keydown", (e) => {
      if (e.code === "Space" || e.code === "Enter") {
        e.preventDefault();
        flipped = !flipped;
        cardEl.classList.toggle("flipped", flipped);
      }
    });
    container.querySelector("#fcPrev").addEventListener("click", () => {
      idx = (idx - 1 + deck.length) % deck.length;
      flipped = false;
      render();
    });
    container.querySelector("#fcNext").addEventListener("click", () => {
      idx = (idx + 1) % deck.length;
      flipped = false;
      render();
    });
    container.querySelector("#fcGood").addEventListener("click", () => {
      if (!progress.mastered.includes(cur.id)) progress.mastered.push(cur.id);
      onSaveProgress();
      if (onlyReview) {
        rebuildDeck(true);
      } else {
        idx = (idx + 1) % deck.length;
        flipped = false;
      }
      render();
    });
    container.querySelector("#fcAgain").addEventListener("click", () => {
      progress.mastered = progress.mastered.filter((x) => x !== cur.id);
      onSaveProgress();
      idx = (idx + 1) % deck.length;
      flipped = false;
      render();
    });
  }

  render();
}

/* ==================== 2. 單元互動測驗（Quiz） ==================== */
export function renderQuizView(container, chapter, progress, onSaveProgress) {
  let filterSec = "all";
  let questions = [...chapter.quiz];
  let idx = 0;
  let answers = {}; // id -> selectedIndex
  let showHint = false;
  let finished = false;

  function applyFilter(sec, customList = null) {
    filterSec = sec;
    questions = customList || (sec === "all" ? [...chapter.quiz] : chapter.quiz.filter((q) => q.sec === sec));
    idx = 0;
    answers = {};
    showHint = false;
    finished = false;
    render();
  }

  function render() {
    if (finished) {
      const correct = questions.filter((q) => answers[q.id] === q.answer).length;
      const score = Math.round((correct / questions.length) * 100);
      if (filterSec === "all" && (progress.quizBest === null || score > progress.quizBest)) {
        progress.quizBest = score;
        onSaveProgress();
      }
      const wrongList = questions.filter((q) => answers[q.id] !== q.answer);

      container.innerHTML = `
        <div class="card" style="text-align:center;">
          <div style="font-size:3rem;">${score >= 85 ? "🏆" : score >= 60 ? "👏" : "💪"}</div>
          <h2>單元測驗完成！得分：${score} 分</h2>
          <p class="muted">共答對 ${correct} / ${questions.length} 題</p>
          <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin:18px 0;">
            ${wrongList.length ? `<button class="btn-again" id="qzRetryWrong">🎯 只重練錯題（${wrongList.length} 題）</button>` : ""}
            <button class="btn-primary" id="qzRestart">↺ 重新測驗</button>
          </div>
          ${
            wrongList.length
              ? `<div style="text-align:left;margin-top:20px;">
                  <h3>❌ 錯題回顧與解析</h3>
                  ${wrongList
                    .map(
                      (q) => `
                    <div class="explain-box" style="margin-bottom:12px;">
                      <div style="font-weight:800;margin-bottom:4px;">[${q.sec}] ${q.stem}</div>
                      <div style="color:#059669;font-weight:700;">正確答案：(${KEYS[q.answer]}) ${q.options[q.answer]}</div>
                      <div style="margin-top:4px;font-size:0.92rem;">${q.explain}</div>
                    </div>
                  `
                    )
                    .join("")}
                </div>`
              : ""
          }
        </div>
      `;
      const retryBtn = container.querySelector("#qzRetryWrong");
      if (retryBtn) retryBtn.addEventListener("click", () => applyFilter("wrong", wrongList));
      container.querySelector("#qzRestart").addEventListener("click", () => applyFilter("all"));
      return;
    }

    const q = questions[idx];
    const picked = answers[q.id];
    const answered = picked !== undefined;
    const pct = Math.round(((idx + (answered ? 1 : 0)) / questions.length) * 100);

    container.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <span class="section-pill">NotebookLM 風格・即時回饋測驗</span>
            <h2>✍️ 單元互動測驗（第 ${idx + 1} / ${questions.length} 題）</h2>
          </div>
          <div class="subnav" style="margin:0;">
            ${secCodes(chapter)
              .map((s) => `<button class="subnav-btn ${filterSec === s ? "active" : ""}" data-qsec="${s}">${s === "all" ? `全${chapter.unitWord || "章"} ${chapter.quiz.length} 題` : s}</button>`)
              .join("")}
          </div>
        </div>

        <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>

        <span class="section-pill">${q.sec} 觀念檢測</span>
        <div class="q-stem">${q.stem}</div>

        <div class="opt-list">
          ${q.options
            .map((opt, oi) => {
              let cls = "opt-btn";
              if (answered) {
                if (oi === q.answer) cls += " correct";
                else if (oi === picked) cls += " wrong";
              }
              return `<button class="${cls}" data-opt="${oi}" ${answered ? "disabled" : ""}>
                <span class="opt-key">${KEYS[oi]}</span>
                <span>${opt}</span>
              </button>`;
            })
            .join("")}
        </div>

        ${!answered && !showHint ? `<div style="margin-top:14px;"><button class="btn-outline" id="qzHintBtn">💡 需要一點提示</button></div>` : ""}
        ${showHint && !answered ? `<div class="hint-box"><strong>💡 小提示：</strong>${q.hint}</div>` : ""}

        ${
          answered
            ? `<div class="explain-box">
                <div style="font-weight:900;color:${picked === q.answer ? "#059669" : "#e11d48"};margin-bottom:4px;">
                  ${picked === q.answer ? "✅ 答對了！觀念很穩喔！" : `❌ 再想想喔！正確答案是 (${KEYS[q.answer]})`}
                </div>
                <div>${q.explain}</div>
              </div>`
            : ""
        }

        <div style="display:flex;justify-content:space-between;margin-top:18px;gap:10px;">
          <button class="btn-outline" id="qzPrev" ${idx === 0 ? "disabled" : ""}>← 上一題</button>
          <button class="btn-primary" id="qzNext" ${!answered ? "disabled" : ""}>
            ${idx === questions.length - 1 ? "看測驗成績 🏆" : "下一題 →"}
          </button>
        </div>
      </div>
    `;

    container.querySelectorAll("[data-qsec]").forEach((b) =>
      b.addEventListener("click", () => applyFilter(b.dataset.qsec))
    );
    container.querySelectorAll("[data-opt]").forEach((b) =>
      b.addEventListener("click", () => {
        answers[q.id] = Number(b.dataset.opt);
        render();
      })
    );
    const hb = container.querySelector("#qzHintBtn");
    if (hb) hb.addEventListener("click", () => { showHint = true; render(); });
    container.querySelector("#qzPrev").addEventListener("click", () => {
      if (idx > 0) { idx--; showHint = false; render(); }
    });
    container.querySelector("#qzNext").addEventListener("click", () => {
      if (idx < questions.length - 1) { idx++; showHint = false; render(); }
      else { finished = true; render(); }
    });
  }

  render();
}

/* ==================== 3. 歷屆會考實戰評量（題數依單元資料） ==================== */
export function renderExamView(container, chapter, progress, onSaveProgress) {
  let filterSec = "all";
  let list = [...chapter.exams];
  let picks = {};
  // 第 1 章資料沒有 examInfo，沿用原本的說明文字
  const ex = {
    pill: "歷屆國中教育會考真題＋素養實戰",
    heading: `${chapter.code}會考實戰評量`,
    intro: "收錄 109～115 年歷屆會考真題與原創素養練習，搭配原創高解析向量配圖。作答後點「交卷批改」立即看詳解與精熟度！",
    retryTip: "建議回到「脈絡重點」與「學習卡」把本課的年代、史料與重要名詞再複習一次！",
    ...(chapter.examInfo || {}),
  };
  let submitted = false;

  function setFilter(sec) {
    filterSec = sec;
    list = sec === "all" ? [...chapter.exams] : chapter.exams.filter((e) => e.sec === sec);
    picks = {};
    submitted = false;
    render();
  }

  function render() {
    const answeredCount = Object.keys(picks).length;
    const correctCount = submitted ? list.filter((e) => picks[e.id] === e.answer).length : 0;
    const pct = submitted ? Math.round((correctCount / list.length) * 100) : 0;

    container.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <span class="section-pill">${ex.pill}</span>
            <h2>🏆 ${ex.heading}（共 ${list.length} 題）</h2>
            <p class="muted" style="margin:4px 0 0;">${ex.intro}</p>
          </div>
          <div class="subnav" style="margin:0;">
            ${secCodes(chapter)
              .filter((s) => s === "all" || chapter.exams.some((e) => e.sec === s))
              .map((s) => `<button class="subnav-btn ${filterSec === s ? "active" : ""}" data-esec="${s}">${s === "all" ? `全部 ${chapter.exams.length} 題` : s}</button>`)
              .join("")}
          </div>
        </div>

        ${
          submitted
            ? `<div class="callout ${pct >= 80 ? "callout-tip" : "callout-trap"}" style="justify-content:space-between;align-items:center;flex-wrap:wrap;">
                <div>
                  <strong>🏁 批改完成！答對 ${correctCount} / ${list.length} 題（正確率 ${pct}%）</strong>
                  <div style="font-size:0.9rem;">${pct >= 85 ? "達會考精熟水準（A++ 實力）！" : pct >= 60 ? "基礎穩固！檢視下方紅色錯題詳解可快速衝上精熟！" : ex.retryTip}</div>
                </div>
                <button class="btn-primary" id="exReset">↺ 重新挑戰</button>
              </div>`
            : `<div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;background:#f8fafc;padding:12px 16px;border-radius:12px;border:1px solid #e2e8f0;margin-bottom:18px;">
                <div>目前作答進度：<strong>${answeredCount} / ${list.length} 題</strong></div>
                <button class="btn-primary" id="exSubmit">📝 交卷批改並看逐題解析</button>
              </div>`
        }

        <div style="display:flex;flex-direction:column;gap:18px;">
          ${list
            .map((e, i) => {
              const sel = picks[e.id];
              return `
                <article style="border:1.5px solid #e2e8f0;border-radius:16px;padding:18px;background:#fff;">
                  <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px;">
                    <span class="badge" style="background:#0f172a;color:#fde68a;">${e.year}</span>
                    <span class="section-pill" style="margin:0;">${e.sec}</span>
                    <span class="muted" style="font-size:0.85rem;">第 ${i + 1} 題</span>
                  </div>
                  <div class="q-stem" style="margin-top:4px;">${e.stem}</div>
                  ${e.svgType ? `<div class="q-svg-box">${getExamSvg(e.svgType)}</div>` : ""}
                  <div class="opt-list">
                    ${e.options
                      .map((opt, oi) => {
                        let cls = "opt-btn";
                        if (submitted) {
                          if (oi === e.answer) cls += " correct";
                          else if (oi === sel) cls += " wrong";
                        } else if (oi === sel) {
                          cls += " active";
                        }
                        const activeStyle = !submitted && oi === sel ? "border-color:#a16207;background:#fff7ed;" : "";
                        return `<button class="${cls}" style="${activeStyle}" data-eid="${e.id}" data-eopt="${oi}" ${submitted ? "disabled" : ""}>
                          <span class="opt-key" style="${!submitted && oi === sel ? "background:#a16207;color:#fff;" : ""}">${KEYS[oi]}</span>
                          <span>${opt}</span>
                        </button>`;
                      })
                      .join("")}
                  </div>
                  ${
                    submitted
                      ? `<div class="explain-box">
                          <div style="font-weight:900;color:${sel === e.answer ? "#059669" : "#e11d48"};margin-bottom:4px;">
                            ${sel === e.answer ? "✅ 回答正確！" : sel === undefined ? `⚠️ 未作答｜正確答案：(${KEYS[e.answer]})` : `❌ 答錯了｜正確答案：(${KEYS[e.answer]})`}
                          </div>
                          <div>${e.explain}</div>
                        </div>`
                      : ""
                  }
                </article>
              `;
            })
            .join("")}
        </div>
      </div>
    `;

    container.querySelectorAll("[data-esec]").forEach((b) =>
      b.addEventListener("click", () => setFilter(b.dataset.esec))
    );
    container.querySelectorAll("[data-eid]").forEach((b) =>
      b.addEventListener("click", () => {
        picks[b.dataset.eid] = Number(b.dataset.eopt);
        render();
      })
    );
    const subBtn = container.querySelector("#exSubmit");
    if (subBtn) {
      subBtn.addEventListener("click", () => {
        submitted = true;
        if (filterSec === "all") {
          const c = list.filter((e) => picks[e.id] === e.answer).length;
          const p = Math.round((c / list.length) * 100);
          if (progress.examBest === null || p > progress.examBest) {
            progress.examBest = p;
            onSaveProgress();
          }
        }
        render();
        window.scrollTo({ top: 180, behavior: "smooth" });
      });
    }
    const rstBtn = container.querySelector("#exReset");
    if (rstBtn) rstBtn.addEventListener("click", () => setFilter(filterSec));
  }

  render();
}
