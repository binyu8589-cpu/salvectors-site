/* flag_view.js — 🌀 鞭毛装置解剖图（flag 视图）。
 * 2026-08-24 批0 从 compute.js 搬移（逻辑零变化）。静态解剖+调控图：无代谢通量（无 load）。 */
(function () {
  "use strict";
  const { el, svgEl, _mkDefs, flagTip, _flagTipHtml, tip, moveTip, hideTip, focusable, _flagGene } = window.CPX;

  function renderflagella() {
    const svg = el("cp-cellmap"); svg.innerHTML = "";
    svg.appendChild(_mkDefs());
    const B = svgEl("g", { id: "cp-cellbg" }); svg.appendChild(B);
    const E = svgEl("g", { id: "cp-flagedges" }); svg.appendChild(E);
    const D = svgEl("g", { id: "cp-flagdecor" }); svg.appendChild(D);
    const ti = svgEl("text", { x: 16, y: 17, fill: "#2c5fa8", "font-size": 10.5, "font-weight": 500 });
    ti.textContent = "Flagellum · motility apparatus (basal body + hook + filament + motor + chemotaxis) — how the cell swims · click a gene name for its role";
    D.appendChild(ti);
    const gl = (x, y, g, anc) => {
      const t = svgEl("text", { x, y, "text-anchor": anc || "middle", class: "glabel", id: "fg_" + g });
      t.style.cursor = "pointer"; t.textContent = g;
      t.addEventListener("mouseenter", (ev) => flagTip(ev, g));
      t.addEventListener("mousemove", moveTip); t.addEventListener("mouseleave", hideTip);
      focusable(t, g + " — flagellar-apparatus gene (open dossier)", () => _flagGene(g), () => _flagTipHtml(g));
      D.appendChild(t);
    };
    const sl = (x, y, txt, anc, col) => {
      const t = svgEl("text", { x, y, "text-anchor": anc || "middle", fill: col || "#5a635c", "font-size": 8 });
      t.textContent = txt; D.appendChild(t);
    };
    const cx = 452;
    // 三层膜条
    [["outer membrane OM", 300, "#2a7f62"], ["peptidoglycan PG", 326, "#c9a028"], ["inner membrane IM", 352, "#2a7f62"]].forEach(b => {
      B.appendChild(svgEl("rect", { x: 250, y: b[1] - 6, width: 470, height: 12, rx: 2, fill: "#eef3ef", stroke: b[2], "stroke-width": 1.6 }));
      const t = svgEl("text", { x: 712, y: b[1] + 4, fill: b[2], "font-size": 8.5, "font-weight": 500, "text-anchor": "end" });
      t.textContent = b[0]; B.appendChild(t);
    });
    sl(270, 294, "extracellular · the filament is here", "start", "#7a8580"); sl(270, 382, "cytosol · motor/switch/chemotaxis", "start", "#7a8580");
    // 丝（螺旋）+ 帽
    const fg = svgEl("g", {});
    let fil = "M" + cx + " 272", tx = cx, ty = 82;
    for (let y = 272; y >= 82; y -= 5) { const dx = 15 * Math.sin((272 - y) / 15); fil += " L" + (cx + dx).toFixed(1) + " " + y; tx = cx + dx; ty = y; }
    fg.appendChild(svgEl("path", { d: fil, fill: "none", stroke: "#2a7f62", "stroke-width": 3.4, "stroke-linecap": "round", class: "cp-flow" }));
    fg.appendChild(svgEl("circle", { cx: tx, cy: ty, r: 5, fill: "#7fdccb" })); E.appendChild(fg);
    gl(tx + 30, ty + 3, "fliD", "start"); sl(tx + 30, ty + 14, "filament cap", "start");
    gl(cx + 58, 170, "fliC", "start"); sl(cx + 58, 182, "flagellin · filament body", "start"); gl(cx + 58, 196, "fliS", "start");
    // 钩 + 接头
    E.appendChild(svgEl("path", { d: "M" + cx + " 290 Q" + (cx + 9) + " 281 " + cx + " 272", fill: "none", stroke: "#9aa6a0", "stroke-width": 6, "stroke-linecap": "round" }));
    gl(cx - 46, 278, "flgE", "end"); sl(cx - 46, 289, "hook · universal joint", "end");
    gl(cx + 44, 262, "flgK", "start"); gl(cx + 80, 262, "flgL", "start"); sl(cx + 44, 251, "hook-filament junction", "start");
    // 杆 + 环
    E.appendChild(svgEl("line", { x1: cx, y1: 290, x2: cx, y2: 362, stroke: "#6b7670", "stroke-width": 7, "stroke-linecap": "round" }));
    [[300, 26], [326, 26], [352, 34]].forEach(r => E.appendChild(svgEl("ellipse", { cx, cy: r[0], rx: r[1], ry: 7, fill: "#eef3ef", stroke: "#3a9c84", "stroke-width": 2.4 })));
    gl(cx + 64, 304, "flgH", "start"); sl(cx + 64, 315, "L ring", "start");
    gl(cx + 64, 338, "flgI", "start"); sl(cx + 96, 338, "P ring", "start");
    gl(cx - 64, 349, "fliF", "end"); sl(cx - 64, 360, "MS ring · foundation", "end");
    gl(cx - 96, 320, "flgB", "end"); gl(cx - 96, 306, "flgG", "end"); sl(cx - 96, 295, "rod", "end");
    // C 环 / 开关
    E.appendChild(svgEl("ellipse", { cx, cy: 376, rx: 48, ry: 11, fill: "#eef3ef", stroke: "#3a9c84", "stroke-width": 2, "stroke-dasharray": "6 4" }));
    gl(cx, 392, "fliG"); gl(cx - 30, 392, "fliM", "end"); gl(cx + 30, 392, "fliN", "start"); sl(cx, 403, "C ring / switch (rotor · direction)");
    // 定子（马达）
    E.appendChild(svgEl("circle", { cx: cx - 42, cy: 352, r: 8, fill: "#e2e8e4", stroke: "#9aa6a0" }));
    E.appendChild(svgEl("circle", { cx: cx + 42, cy: 352, r: 8, fill: "#e2e8e4", stroke: "#9aa6a0" }));
    gl(cx - 42, 336, "motA", "middle"); gl(cx + 42, 336, "motB", "middle"); sl(cx, 326, "stator (PMF→torque)");
    // III 型输出装置
    gl(cx + 150, 368, "fliI", "start"); gl(cx + 150, 382, "flhA", "start"); gl(cx + 150, 396, "flhB", "start");
    gl(cx + 192, 368, "fliH", "start"); gl(cx + 192, 382, "fliP", "start"); gl(cx + 192, 396, "fliQ", "start"); gl(cx + 228, 382, "fliR", "start");
    sl(cx + 150, 356, "type III export apparatus", "start");
    // 趋化（左下）
    sl(120, 410, "chemotaxis signaling", "start", "#5a635c");
    [["tar", 130], ["tsr", 168]].forEach(r => gl(r[1], 428, r[0]));
    [["cheA", 130], ["cheW", 170], ["cheY", 210], ["cheZ", 250], ["cheR", 290], ["cheB", 330]].forEach(r => gl(r[1], 448, r[0]));
    E.appendChild(svgEl("path", { d: "M215 442 C 300 440 380 410 " + (cx - 30) + " 394", fill: "none", stroke: "#3a7ca5", "stroke-width": 1.4, "stroke-dasharray": "3 3", "marker-end": "url(#cparrow)" }));
    sl(300, 470, "CheY-P → fliM switches direction", "start", "#3a7ca5");
    // 调控级联（左）
    sl(150, 102, "flagellar regulation cascade (click to expand)", "middle", "#5a635c");
    gl(112, 128, "flhD", "end"); gl(152, 128, "flhC", "start"); sl(132, 140, "master switch class 1", "middle", "#7a8580");
    E.appendChild(svgEl("line", { x1: 132, y1: 144, x2: 132, y2: 162, stroke: "#7a8580", "stroke-width": 1.5, "marker-end": "url(#cparrow)" }));
    gl(108, 178, "fliA", "end"); sl(142, 178, "σ28", "start", "#7a8580"); gl(210, 178, "flgM", "start"); sl(210, 190, "⊣ anti-σ", "start");
    E.appendChild(svgEl("line", { x1: 132, y1: 194, x2: 132, y2: 212, stroke: "#7a8580", "stroke-width": 1.5, "marker-end": "url(#cparrow)" }));
    sl(132, 226, "class 3: filament / motor / chemotaxis", "middle", "#5a635c");
    el("cp-minfo").innerHTML = "<b>🌀 Flagellum · motility apparatus</b>: regulation cascade FlhDC (master switch) → σ28 (FliA) → filament/motor/chemotaxis." +
      "Structural genes are not in the metabolic FBA — this view is anatomy + regulation. The motor is driven by the <b>proton-motive force (PMF)</b>; fliC is among the most abundant proteins (a large proteome burden)." +
      ' <span style="color:var(--accent)">click a gene name → open its dossier</span>.';
  }

  // 原 setview 的 flag 分支：viewBox + 清统计 + KPI 说明行 + 渲染（批0 拆分时一并搬入）
  window.CPVIEWS.flag = {
    render: function () {
      const svg = el("cp-cellmap");
      svg.style.aspectRatio = "";
      svg.setAttribute("viewBox", "0 0 780 495");
      const ms = el("cp-mapstats"); if (ms) ms.innerHTML = "";
      const kp = el("cp-kpis"); if (kp) kp.innerHTML = '<div class="cp-kpi cp-kpi-note">🌀 The flagellar apparatus view is structure + regulation · carries no metabolic flux</div>';
      renderflagella();
    }
  };   // 无 load/reload/stop：解剖图，不载通量、无动画循环
})();
