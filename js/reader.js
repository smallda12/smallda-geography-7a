// 脈絡重點閱讀版面：單欄、一次一個重點、延伸內容收合。
// 只重排已經畫好的畫面，不改課文資料；七科網站共用同一支。
const MODE_KEY = "kangxuan_reader_mode_v1"; // step：一次一個｜all：整頁

function getMode() {
  try {
    return localStorage.getItem(MODE_KEY) === "all" ? "all" : "step";
  } catch {
    return "step";
  }
}

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text) n.textContent = text;
  return n;
}

function foldable(title, nodes) {
  const d = el("details", "reader-more");
  d.appendChild(el("summary", "", title));
  nodes[0].before(d);
  nodes.forEach((n) => d.appendChild(n));
  return d;
}

function buildPager(grid) {
  const boxes = [...grid.children];
  if (boxes.length < 2) return null;
  let idx = 0;

  const bar = el("div", "reader-bar");
  const chips = el("div", "reader-steps");
  const modeBtn = el("button", "reader-mode");
  modeBtn.type = "button";
  bar.append(chips, modeBtn);

  const nav = el("div", "reader-nav");
  const prev = el("button", "reader-btn", "← 上一個");
  const next = el("button", "reader-btn primary", "下一個 →");
  const count = el("span", "reader-count");
  prev.type = next.type = "button";
  nav.append(prev, count, next);

  const dots = boxes.map((box, i) => {
    const b = el("button", "reader-step", String(i + 1));
    b.type = "button";
    b.title = box.querySelector("h4")?.textContent.trim() || `重點 ${i + 1}`;
    b.setAttribute("aria-label", b.title);
    b.addEventListener("click", () => {
      idx = i;
      paint();
    });
    chips.appendChild(b);
    return b;
  });

  function paint() {
    const step = getMode() === "step";
    boxes.forEach((box, i) => (box.hidden = step && i !== idx));
    dots.forEach((d, i) => d.classList.toggle("active", i === idx));
    chips.hidden = nav.hidden = !step;
    modeBtn.textContent = step ? "📄 整頁看" : "👣 一次看一個";
    count.textContent = `${idx + 1} / ${boxes.length}`;
    prev.disabled = idx === 0;
    next.disabled = idx === boxes.length - 1;
  }

  prev.addEventListener("click", () => {
    idx--;
    paint();
  });
  next.addEventListener("click", () => {
    idx++;
    paint();
    bar.scrollIntoView({ block: "nearest", behavior: "smooth" });
  });

  grid.before(bar);
  grid.after(nav);
  return { paint, modeBtn };
}

export function enhanceReader(container) {
  const pagers = [];
  container.querySelectorAll("article.card").forEach((art) => {
    art.classList.add("reader");
    const grid = art.querySelector(":scope > .outline-grid");
    if (!grid) return;
    grid.classList.add("reader-points");

    // 易錯提醒是考點，移到重點與整理表後面，不要埋在最底下
    const trap = art.querySelector(":scope > .callout-trap");
    const table = art.querySelector(":scope > .table-wrap");
    (table || grid).after(trap || "");

    const pager = buildPager(grid);
    if (pager) pagers.push(pager);

    // 延伸內容預設收合
    const sim = art.querySelector(":scope > [data-sim-slot]");
    if (sim) foldable("🧪 動手操作", [sim]);
    const exp = art.querySelector(":scope > .concept-box");
    if (exp) {
      const h = exp.querySelector("h4");
      foldable(h ? h.textContent.trim() : "🔍 動動腦", [exp]);
      h?.remove();
    }
    const extra = art.querySelector(":scope > .outline-grid:not(.reader-points)");
    if (extra) {
      const h = extra.previousElementSibling;
      const title = h && h.tagName === "H3" ? h.textContent.trim() : "🌐 延伸閱讀";
      if (h && h.tagName === "H3") h.remove();
      foldable(title, [extra]);
    }
    const fig2 = art.querySelectorAll(":scope > figure.illus-figure")[1];
    if (fig2) foldable("🖼️ 圖解", [fig2]);
  });

  const paintAll = () => pagers.forEach((p) => p.paint());
  pagers.forEach((p) =>
    p.modeBtn.addEventListener("click", () => {
      try {
        localStorage.setItem(MODE_KEY, getMode() === "step" ? "all" : "step");
      } catch {}
      paintAll();
    })
  );
  paintAll();
}
