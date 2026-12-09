// 真正的視覺化 SVG 互動心智圖引擎：
// 支援「放射狀雙側心智圖（XMind 風）」與「左到右階層樹（NotebookLM 風）」
// 具備彩色三次貝茲曲線連線、主分支 +/- 收合展開、第 3 層關鍵詞微分支、縮放平移、點擊高亮路徑與右側／下方詳解卡

function estWidth(text, fontSize = 14, pad = 28) {
  let units = 0;
  for (const ch of text) {
    units += /[\u0000-\u00ff]/.test(ch) ? 0.58 : 1.04;
  }
  return Math.max(76, Math.round(units * fontSize + pad));
}

function bezier(x1, y1, x2, y2) {
  const dx = Math.abs(x2 - x1) * 0.52;
  const cx1 = x2 >= x1 ? x1 + dx : x1 - dx;
  const cx2 = x2 >= x1 ? x2 - dx : x2 + dx;
  return `M ${x1} ${y1} C ${cx1} ${y1}, ${cx2} ${y2}, ${x2} ${y2}`;
}

function esc(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function renderMindmapView(container, chapter, onJumpSection) {
  const mm = chapter.mindmap;
  // 中心節點文字與寬度依單元名稱調整（第 1 章維持原樣）
  const rootText = mm.rootLabel || `🧬 ${chapter.code} ${chapter.title}`;
  const rootW = Math.max(240, estWidth(rootText, 18.5, 44));
  const unitWord = chapter.unitWord || "章";
  const openMap = Object.fromEntries(mm.branches.map((b) => [b.id, true]));
  let layout = "radial"; // 'radial' | 'tree'
  let showLevel3 = false; // 預設 2 層全景大字好讀，點按鈕展開第 3 層關鍵字細葉
  let fitView = true;     // 預設適應視窗寬度，一眼看完整張心智圖
  let zoom = 1.0;
  let selected = {
    branch: mm.branches[0],
    node: mm.branches[0].children[0],
  };

  function buildRadialSvg() {
    const leftBranches = mm.branches.slice(0, 2);
    const rightBranches = mm.branches.slice(2);

    const LEAF_H = 44;
    const LEAF_GAP = 18;
    const BRANCH_GAP = 46;

    function measureSide(branches) {
      const blocks = branches.map((b) => {
        const isOpen = openMap[b.id];
        const leaves = isOpen ? b.children : [];
        let h = 60;
        if (leaves.length > 0) {
          h = leaves.length * LEAF_H + (leaves.length - 1) * LEAF_GAP;
        }
        return { b, isOpen, leaves, h: Math.max(64, h) };
      });
      const totalH =
        blocks.reduce((acc, blk) => acc + blk.h, 0) +
        Math.max(0, blocks.length - 1) * BRANCH_GAP;
      return { blocks, totalH };
    }

    const leftM = measureSide(leftBranches);
    const rightM = measureSide(rightBranches);
    const contentH = Math.max(leftM.totalH, rightM.totalH, 500);
    const PAD_Y = 54;
    const H = contentH + PAD_Y * 2;
    const CY = H / 2;

    const ROOT_W = rootW;
    const ROOT_H = 74;
    const B_GAP_X = 82;
    const L_GAP_X = 68;
    const S_GAP_X = 38;

    // Fixed comfortable width for larger readable radial 3-level map
    const HALF_W = showLevel3 ? 780 : 540;
    const W = HALF_W * 2 + ROOT_W;
    const CX = W / 2;

    const paths = [];
    const nodes = [];

    function placeSide(measure, dir) {
      // dir = -1 (left) or +1 (right)
      let curY = (H - measure.totalH) / 2;
      measure.blocks.forEach(({ b, isOpen, leaves, h }) => {
        const by = curY + h / 2;
        const bw = estWidth(b.label, 16.5, 40);
        const bh = 48;
        const rootEdgeX = CX + dir * (ROOT_W / 2);
        const bxCenter = rootEdgeX + dir * (B_GAP_X + bw / 2);
        const bxInner = bxCenter - dir * (bw / 2);
        const bxOuter = bxCenter + dir * (bw / 2);
        const isBranchActive = selected.branch.id === b.id;

        // Curve root -> branch
        paths.push(
          `<path d="${bezier(rootEdgeX, CY, bxInner, by)}" fill="none" stroke="${b.color}" stroke-width="${isBranchActive ? 5 : 3.4}" stroke-linecap="round" opacity="${isBranchActive ? 1 : 0.72}" />`
        );

        // Place leaves
        if (isOpen && leaves.length > 0) {
          const leavesTotalH = leaves.length * LEAF_H + (leaves.length - 1) * LEAF_GAP;
          let ly = by - leavesTotalH / 2 + LEAF_H / 2;
          leaves.forEach((leaf) => {
            const lw = estWidth(leaf.label, 15.5, 34);
            const lh = 40;
            const lxCenter = bxOuter + dir * (L_GAP_X + lw / 2);
            const lxInner = lxCenter - dir * (lw / 2);
            const lxOuter = lxCenter + dir * (lw / 2);
            const isSel = selected.node && selected.node.id === leaf.id;

            paths.push(
              `<path d="${bezier(bxOuter + dir * 14, by, lxInner, ly)}" fill="none" stroke="${b.color}" stroke-width="${isSel ? 3.8 : 2.2}" stroke-linecap="round" opacity="${isSel ? 1 : 0.58}" />`
            );

            // Level 3 compact keyword ribbon
            if (showLevel3 && leaf.subs && leaf.subs.length) {
              const subText = leaf.subs.join(" · ");
              const sw = estWidth(subText, 13.5, 26);
              const sh = 30;
              const sxCenter = lxOuter + dir * (S_GAP_X + sw / 2);
              const sxInner = sxCenter - dir * (sw / 2);
              paths.push(
                `<path d="${bezier(lxOuter, ly, sxInner, ly)}" fill="none" stroke="${b.color}" stroke-width="1.8" stroke-dasharray="5 3" opacity="${isSel ? 0.95 : 0.48}" />`
              );
              nodes.push(`
                <g class="mm-svg-node" data-branch="${b.id}" data-leaf="${leaf.id}" style="cursor:pointer;">
                  <rect x="${sxCenter - sw / 2}" y="${ly - sh / 2}" width="${sw}" height="${sh}" rx="15"
                    fill="${isSel ? b.color + "22" : "#ffffff"}" stroke="${b.color}" stroke-width="${isSel ? 2 : 1.2}" opacity="0.96" />
                  <text x="${sxCenter}" y="${ly + 5}" text-anchor="middle" font-size="13.5" font-weight="${isSel ? 800 : 600}" fill="${isSel ? "#0f172a" : "#334155"}">${esc(subText)}</text>
                </g>
              `);
            }

            // Level 2 leaf node
            nodes.push(`
              <g class="mm-svg-node" data-branch="${b.id}" data-leaf="${leaf.id}" style="cursor:pointer;">
                <rect x="${lxCenter - lw / 2}" y="${ly - lh / 2}" width="${lw}" height="${lh}" rx="20"
                  fill="${isSel ? b.color : "#ffffff"}" stroke="${b.color}" stroke-width="${isSel ? 3 : 2}"
                  filter="${isSel ? "url(#mmShadow)" : ""}" />
                <text x="${lxCenter}" y="${ly + 6}" text-anchor="middle" font-size="15.5" font-weight="800" fill="${isSel ? "#ffffff" : "#0f172a"}">${esc(leaf.label)}</text>
              </g>
            `);

            ly += LEAF_H + LEAF_GAP;
          });
        }

        // Level 1 branch node + collapse toggle circle
        const toggleX = bxOuter + dir * 14;
        nodes.push(`
          <g class="mm-svg-branch" data-select-branch="${b.id}" style="cursor:pointer;">
            <rect x="${bxCenter - bw / 2}" y="${by - bh / 2}" width="${bw}" height="${bh}" rx="16"
              fill="${b.color}" stroke="${isBranchActive ? "#0f172a" : "#ffffff"}" stroke-width="${isBranchActive ? 2.8 : 1.5}" filter="url(#mmShadow)" />
            <text x="${bxCenter}" y="${by + 6}" text-anchor="middle" font-size="16.5" font-weight="900" fill="#ffffff">${esc(b.label)}</text>
          </g>
          <g class="mm-svg-toggle" data-toggle="${b.id}" style="cursor:pointer;">
            <circle cx="${toggleX}" cy="${by}" r="13" fill="#ffffff" stroke="${b.color}" stroke-width="2.2" />
            <text x="${toggleX}" y="${by + 5.5}" text-anchor="middle" font-size="16" font-weight="900" fill="${b.color}">${isOpen ? "−" : "+"}</text>
          </g>
        `);

        curY += h + BRANCH_GAP;
      });
    }

    placeSide(leftM, -1);
    placeSide(rightM, 1);

    // Center Root Node
    nodes.push(`
      <g filter="url(#mmShadow)">
        <rect x="${CX - ROOT_W / 2}" y="${CY - ROOT_H / 2}" width="${ROOT_W}" height="${ROOT_H}" rx="22" fill="url(#mmRootGrad)" stroke="#fdba74" stroke-width="3" />
        <text x="${CX}" y="${CY - 6}" text-anchor="middle" font-size="13.5" font-weight="700" fill="#fed7aa">國中歷史 1 上</text>
        <text x="${CX}" y="${CY + 20}" text-anchor="middle" font-size="18.5" font-weight="900" fill="#ffffff">${esc(rootText)}</text>
      </g>
    `);

    return { W, H, svgInner: paths.join("") + nodes.join("") };
  }

  function buildTreeSvg() {
    // NotebookLM 風格：由左到右水平階層心智圖（大字寬距版）
    const LEAF_H = 44;
    const LEAF_GAP = 16;
    const BRANCH_GAP = 34;

    const blocks = mm.branches.map((b) => {
      const isOpen = openMap[b.id];
      const leaves = isOpen ? b.children : [];
      const h = leaves.length > 0 ? leaves.length * LEAF_H + (leaves.length - 1) * LEAF_GAP : 56;
      return { b, isOpen, leaves, h: Math.max(60, h) };
    });

    const totalH = blocks.reduce((a, x) => a + x.h, 0) + (blocks.length - 1) * BRANCH_GAP;
    const PAD = 42;
    const H = totalH + PAD * 2;
    const CY = H / 2;

    const rootX = 32;
    const rootW = Math.max(230, estWidth(rootText, 18, 40));
    const rootH = 70;
    const rootRight = rootX + rootW;

    const branchX = rootRight + 86;
    const W = Math.max(showLevel3 ? 1360 : 940, branchX + 592);
    const paths = [];
    const nodes = [];

    let curY = PAD;
    blocks.forEach(({ b, isOpen, leaves, h }) => {
      const by = curY + h / 2;
      const bw = estWidth(b.label, 16.5, 40);
      const bh = 46;
      const bRight = branchX + bw;
      const isBranchActive = selected.branch.id === b.id;

      paths.push(
        `<path d="${bezier(rootRight, CY, branchX, by)}" fill="none" stroke="${b.color}" stroke-width="${isBranchActive ? 4.5 : 3.2}" opacity="${isBranchActive ? 1 : 0.72}" />`
      );

      if (isOpen && leaves.length > 0) {
        const leavesTotalH = leaves.length * LEAF_H + (leaves.length - 1) * LEAF_GAP;
        let ly = by - leavesTotalH / 2 + LEAF_H / 2;
        const leafX = bRight + 82;

        leaves.forEach((leaf) => {
          const lw = estWidth(leaf.label, 15.5, 34);
          const lh = 40;
          const isSel = selected.node && selected.node.id === leaf.id;

          paths.push(
            `<path d="${bezier(bRight + 14, by, leafX, ly)}" fill="none" stroke="${b.color}" stroke-width="${isSel ? 3.5 : 2.1}" opacity="${isSel ? 1 : 0.6}" />`
          );

          if (showLevel3 && leaf.subs && leaf.subs.length) {
            const subText = leaf.subs.join(" · ");
            const sw = estWidth(subText, 13.5, 26);
            const sh = 30;
            const subX = leafX + lw + 46;
            paths.push(
              `<path d="${bezier(leafX + lw, ly, subX, ly)}" fill="none" stroke="${b.color}" stroke-width="1.8" stroke-dasharray="5 3" opacity="${isSel ? 0.95 : 0.48}" />`
            );
            nodes.push(`
              <g class="mm-svg-node" data-branch="${b.id}" data-leaf="${leaf.id}" style="cursor:pointer;">
                <rect x="${subX}" y="${ly - sh / 2}" width="${sw}" height="${sh}" rx="15" fill="${isSel ? b.color + "22" : "#ffffff"}" stroke="${b.color}" stroke-width="${isSel ? 2 : 1.2}" />
                <text x="${subX + sw / 2}" y="${ly + 5}" text-anchor="middle" font-size="13.5" font-weight="${isSel ? 800 : 600}" fill="${isSel ? "#0f172a" : "#334155"}">${esc(subText)}</text>
              </g>
            `);
          }

          nodes.push(`
            <g class="mm-svg-node" data-branch="${b.id}" data-leaf="${leaf.id}" style="cursor:pointer;">
              <rect x="${leafX}" y="${ly - lh / 2}" width="${lw}" height="${lh}" rx="20" fill="${isSel ? b.color : "#ffffff"}" stroke="${b.color}" stroke-width="${isSel ? 3 : 2}" filter="${isSel ? "url(#mmShadow)" : ""}" />
              <text x="${leafX + lw / 2}" y="${ly + 6}" text-anchor="middle" font-size="15.5" font-weight="800" fill="${isSel ? "#ffffff" : "#0f172a"}">${esc(leaf.label)}</text>
            </g>
          `);

          ly += LEAF_H + LEAF_GAP;
        });
      }

      nodes.push(`
        <g class="mm-svg-branch" data-select-branch="${b.id}" style="cursor:pointer;">
          <rect x="${branchX}" y="${by - bh / 2}" width="${bw}" height="${bh}" rx="16" fill="${b.color}" stroke="${isBranchActive ? "#0f172a" : "#ffffff"}" stroke-width="${isBranchActive ? 2.6 : 1.5}" filter="url(#mmShadow)" />
          <text x="${branchX + bw / 2}" y="${by + 6}" text-anchor="middle" font-size="16.5" font-weight="900" fill="#ffffff">${esc(b.label)}</text>
        </g>
        <g class="mm-svg-toggle" data-toggle="${b.id}" style="cursor:pointer;">
          <circle cx="${bRight + 14}" cy="${by}" r="13" fill="#ffffff" stroke="${b.color}" stroke-width="2.2" />
          <text x="${bRight + 14}" y="${by + 5.5}" text-anchor="middle" font-size="16" font-weight="900" fill="${b.color}">${isOpen ? "−" : "+"}</text>
        </g>
      `);

      curY += h + BRANCH_GAP;
    });

    nodes.push(`
      <g filter="url(#mmShadow)">
        <rect x="${rootX}" y="${CY - rootH / 2}" width="${rootW}" height="${rootH}" rx="20" fill="url(#mmRootGrad)" stroke="#fdba74" stroke-width="3" />
        <text x="${rootX + rootW / 2}" y="${CY - 5}" text-anchor="middle" font-size="13.5" font-weight="700" fill="#99f6e4">國中自然 1 上</text>
        <text x="${rootX + rootW / 2}" y="${CY + 19}" text-anchor="middle" font-size="18" font-weight="900" fill="#ffffff">${esc(rootText)}</text>
      </g>
    `);

    return { W, H, svgInner: paths.join("") + nodes.join("") };
  }

  function draw() {
    const graph = layout === "radial" ? buildRadialSvg() : buildTreeSvg();
    const svgStyle = fitView
      ? "width:100%;height:auto;display:block;margin:0 auto;"
      : `width:${Math.round(graph.W * zoom)}px;min-width:100%;height:auto;display:block;margin:0 auto;`;

    container.innerHTML = `
      <div class="card">
        <div class="mindmap-toolbar">
          <div>
            <span class="section-pill">視覺化互動心智圖</span>
            <h2>🧠 ${chapter.code}〈${chapter.title}〉全${unitWord}心智圖</h2>
            <p class="muted" style="margin:4px 0 0;">點擊心智圖中任一分支或概念節點，下方立即顯示白話解說與會考提醒；點圓形 <strong>＋／−</strong> 可收合展開分支，按「🏷️ 關鍵字細葉」可再展開第三層！</p>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
            <button class="sim-btn ${layout === "radial" ? "active" : ""}" id="mmRadial">🌸 放射狀心智圖</button>
            <button class="sim-btn ${layout === "tree" ? "active" : ""}" id="mmTree">🌿 階層樹狀（NotebookLM 風）</button>
            <button class="sim-btn ${showLevel3 ? "active" : ""}" id="mmToggleL3">🏷️ 關鍵字細葉</button>
            <button class="sim-btn ${fitView ? "active" : ""}" id="mmFit" title="一鍵縮放適應視窗全景">⤢ 全覽</button>
            <button class="btn-outline" id="mmZoomOut" title="縮小">－</button>
            <button class="btn-outline" id="mmZoomReset" title="100% 原始尺寸">${fitView ? "自動" : Math.round(zoom * 100) + "%"}</button>
            <button class="btn-outline" id="mmZoomIn" title="放大">＋</button>
            <button class="btn-outline" id="mmExpandAll">全展</button>
            <button class="btn-outline" id="mmCollapseAll">全收</button>
          </div>
        </div>

        <div class="mindmap-svg-viewport" id="mmViewport" style="cursor:${fitView ? "default" : "grab"};">
          <svg
            id="mmSvg"
            viewBox="0 0 ${graph.W} ${graph.H}"
            style="${svgStyle}"
            role="img"
            aria-label="${chapter.code}${chapter.title}互動心智圖"
          >
            <defs>
              <linearGradient id="mmRootGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#431407" />
                <stop offset="100%" stop-color="#9a3412" />
              </linearGradient>
              <filter id="mmShadow" x="-15%" y="-15%" width="130%" height="140%">
                <feDropShadow dx="0" dy="3" stdDeviation="4" flood-color="#0f172a" flood-opacity="0.16" />
              </filter>
            </defs>
            ${graph.svgInner}
          </svg>
        </div>

        <div class="mm-detail-bar" style="border-left:5px solid ${selected.branch.color};">
          <div class="mm-detail-main">
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:6px;">
              <span class="section-pill" style="margin:0;background:${selected.branch.color}20;color:${selected.branch.color};">${selected.branch.label}</span>
              <h3 style="margin:0;font-size:1.18rem;">${selected.node.label}</h3>
            </div>
            <p style="margin:4px 0 10px;">${selected.node.detail}</p>
            <div class="callout callout-trap" style="margin:0;">
              <div class="callout-ico">🎯</div>
              <div><strong>會考必考提醒：</strong>${selected.node.examTip}</div>
            </div>
          </div>
          <div class="mm-detail-cta">
            <button class="btn-primary" id="mmJumpBtn">📖 前往「${selected.branch.label}」重點</button>
          </div>
        </div>
      </div>
    `;

    // 工具列事件
    container.querySelector("#mmRadial").addEventListener("click", () => { layout = "radial"; draw(); });
    container.querySelector("#mmTree").addEventListener("click", () => { layout = "tree"; draw(); });
    container.querySelector("#mmToggleL3").addEventListener("click", () => { showLevel3 = !showLevel3; draw(); });
    container.querySelector("#mmFit").addEventListener("click", () => { fitView = true; zoom = 1.0; draw(); });
    container.querySelector("#mmZoomOut").addEventListener("click", () => { fitView = false; zoom = Math.max(0.65, +(zoom - 0.15).toFixed(2)); draw(); });
    container.querySelector("#mmZoomReset").addEventListener("click", () => { fitView = false; zoom = 1.0; draw(); });
    container.querySelector("#mmZoomIn").addEventListener("click", () => { fitView = false; zoom = Math.min(1.6, +(zoom + 0.15).toFixed(2)); draw(); });
    container.querySelector("#mmExpandAll").addEventListener("click", () => {
      mm.branches.forEach((b) => (openMap[b.id] = true));
      draw();
    });
    container.querySelector("#mmCollapseAll").addEventListener("click", () => {
      mm.branches.forEach((b) => (openMap[b.id] = false));
      draw();
    });

    // 畫布滑鼠拖曳平移
    const vp = container.querySelector("#mmViewport");
    if (vp) {
      let dragging = false, startX = 0, startY = 0, sl = 0, st = 0;
      vp.addEventListener("mousedown", (e) => {
        if (e.target.closest(".mm-svg-node, .mm-svg-branch, .mm-svg-toggle")) return;
        dragging = true;
        startX = e.pageX;
        startY = e.pageY;
        sl = vp.scrollLeft;
        st = vp.scrollTop;
        vp.style.cursor = "grabbing";
      });
      window.addEventListener("mouseup", () => {
        if (dragging) { dragging = false; vp.style.cursor = fitView ? "default" : "grab"; }
      });
      vp.addEventListener("mousemove", (e) => {
        if (!dragging) return;
        e.preventDefault();
        vp.scrollLeft = sl - (e.pageX - startX);
        vp.scrollTop = st - (e.pageY - startY);
      });
    }

    // SVG 節點互動
    container.querySelectorAll("[data-toggle]").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        const id = el.dataset.toggle;
        openMap[id] = !openMap[id];
        draw();
      });
    });
    container.querySelectorAll("[data-select-branch]").forEach((el) => {
      el.addEventListener("click", () => {
        const b = mm.branches.find((x) => x.id === el.dataset.selectBranch);
        if (b) {
          openMap[b.id] = true;
          selected = { branch: b, node: b.children[0] };
          draw();
        }
      });
    });
    container.querySelectorAll("[data-leaf]").forEach((el) => {
      el.addEventListener("click", () => {
        const b = mm.branches.find((x) => x.id === el.dataset.branch);
        const leaf = b.children.find((c) => c.id === el.dataset.leaf);
        selected = { branch: b, node: leaf };
        draw();
      });
    });
    container.querySelector("#mmJumpBtn").addEventListener("click", () => {
      onJumpSection(selected.branch.sectionId);
    });

    if (vp && !fitView && layout === "radial" && vp.scrollWidth > vp.clientWidth) {
      vp.scrollLeft = Math.round((vp.scrollWidth - vp.clientWidth) / 2);
    }
  }

  draw();
}
