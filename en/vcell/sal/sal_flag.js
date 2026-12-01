/* sal_flag.js — 🌀 鞭毛装置解剖图（flag 视图, W3 沙门氏菌）。
 * 自 E. coli flag_view.js 移植 + 沙门特化：FliC/FljB 相变异（hin 位点重组酶倒位 H 区段——
 * 相 1 fliC ON ⇄ 相 2 fljB ON + FljA ⊣ fliC）+ 周生鞭毛注记。静态解剖+调控图：无代谢通量。
 * 基因点击 → jumpEsm（ESM 卡）：鞭毛结构基因不在 STM_v1_0（GEM KO 无意义），ESM 是唯一必需性信号。 */
(function () {
  "use strict";
  const { el, svgEl, _mkDefs, flagTip, _flagTipHtml, tip, moveTip, hideTip, focusable, _flagGene } = window.SCPX;

  function renderflagella() {
    const svg = el("cp-cellmap"); svg.innerHTML = "";
    svg.appendChild(_mkDefs());
    const B = svgEl("g", { id: "cp-cellbg" }); svg.appendChild(B);
    const E = svgEl("g", { id: "cp-flagedges" }); svg.appendChild(E);
    const D = svgEl("g", { id: "cp-flagdecor" }); svg.appendChild(D);
    const ti = svgEl("text", { x: 16, y: 17, fill: "#a35242", "font-size": 10.5, "font-weight": 500 });
    ti.textContent = "Flagellum · motility apparatus (basal body + hook + filament + motor + chemotaxis) · FliC/FljB phase variation · click a gene name to query ESM";
    D.appendChild(ti);
    // 诚实档水印:随裁剪截图走;次级承载(主承载=轨内 vc-refnote),非交互不进 focusable。
    // 位置=画布右下角(y480 实测零文本相交):右上 y17 的题带在 en 树标题更长,实测相交。
    const wm = svgEl("text", { x: 764, y: 480, "text-anchor": "end", "font-size": 9, fill: "#7a8580" });
    wm.textContent = "Computed · research reference"; D.appendChild(wm);
    const gl = (x, y, g, anc) => {
      // 无 id:fliC/fljB 在丝侧与相变异盒各挂一次,重复 DOM id 非法且未来 getElementById 只会命中其一
      const t = svgEl("text", { x, y, "text-anchor": anc || "middle", class: "glabel" });
      t.style.cursor = "pointer"; t.textContent = g;
      t.addEventListener("mouseenter", (ev) => flagTip(ev, g));
      t.addEventListener("mousemove", moveTip); t.addEventListener("mouseleave", hideTip);
      focusable(t, g + " — flagellar-apparatus gene (check ESM protein essentiality)", () => _flagGene(g), () => _flagTipHtml(g));
      D.appendChild(t);
    };
    const sl = (x, y, txt, anc, col, sz) => {
      const t = svgEl("text", { x, y, "text-anchor": anc || "middle", fill: col || "#5a635c", "font-size": sz || 8 });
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
    gl(cx + 58, 170, "fliC", "start"); sl(cx + 58, 182, "flagellin · phase 1", "start"); gl(cx + 58, 196, "fliS", "start");
    gl(cx + 58, 214, "fljB", "start"); sl(cx + 58, 226, "phase 2 · hin inversion", "start");
    // 钩 + 接头
    E.appendChild(svgEl("path", { d: "M" + cx + " 290 Q" + (cx + 9) + " 281 " + cx + " 272", fill: "none", stroke: "#9aa6a0", "stroke-width": 6, "stroke-linecap": "round" }));
    gl(cx - 46, 278, "flgE", "end"); sl(cx - 46, 289, "hook · universal joint", "end");
    gl(cx + 44, 262, "flgK", "start"); gl(cx + 80, 262, "flgL", "start"); sl(cx + 44, 251, "hook-filament junction", "start");
    // 杆 + 环
    E.appendChild(svgEl("line", { x1: cx, y1: 290, x2: cx, y2: 362, stroke: "#6b7670", "stroke-width": 7, "stroke-linecap": "round" }));
    [[300, 26], [326, 26], [352, 34]].forEach(r => E.appendChild(svgEl("ellipse", { cx, cy: r[0], rx: r[1], ry: 7, fill: "#eef3ef", stroke: "#3a9c84", "stroke-width": 2.4 })));
    gl(cx + 64, 304, "flgH", "start"); sl(cx + 64, 315, "L ring", "start");
    gl(cx + 64, 341, "flgI", "start"); sl(cx + 96, 341, "P ring", "start");   // 341=PG-IM 间隙(y332-346):338 时压 PG 下缘
    gl(cx - 64, 368, "fliF", "end"); sl(cx - 64, 380, "MS ring · foundation", "end");   // 移到 IM 条(y346-358)下方:349/360 都压条
    gl(cx - 96, 341, "flgB", "end"); gl(cx - 96, 315, "flgG", "end"); sl(cx - 96, 288, "rod", "end");   // 各归其膜间隙:306/320/295 分压 OM/PG 条
    // C 环 / 开关
    E.appendChild(svgEl("ellipse", { cx, cy: 376, rx: 48, ry: 11, fill: "#eef3ef", stroke: "#3a9c84", "stroke-width": 2, "stroke-dasharray": "6 4" }));
    gl(cx, 392, "fliG"); gl(cx - 30, 392, "fliM", "end"); gl(cx + 30, 392, "fliN", "start"); sl(cx, 403, "C ring / switch (rotor · direction)");
    // 定子（马达）
    E.appendChild(svgEl("circle", { cx: cx - 42, cy: 352, r: 8, fill: "#e2e8e4", stroke: "#9aa6a0" }));
    E.appendChild(svgEl("circle", { cx: cx + 42, cy: 352, r: 8, fill: "#e2e8e4", stroke: "#9aa6a0" }));
    gl(cx - 42, 342, "motA", "middle"); gl(cx + 42, 342, "motB", "middle");   // 342=PG-IM 间隙(336 时压 PG 下缘)
    sl(cx, 355, "stator (PMF→torque)", "middle", "#5a635c", 7.5);   // 7.5px 缩字放两定子圆之间·IM 条内(y348-357 不碰条缘):326 时被 PG 条横穿
    // III 型输出装置
    gl(cx + 150, 368, "fliI", "start"); gl(cx + 150, 382, "flhA", "start"); gl(cx + 150, 396, "flhB", "start");
    gl(cx + 192, 368, "fliH", "start"); gl(cx + 192, 382, "fliP", "start"); gl(cx + 192, 396, "fliQ", "start"); gl(cx + 228, 382, "fliR", "start");
    sl(cx + 143, 382, "type III export apparatus", "end");   // 移到基因列左侧行首:356 时压 IM 条
    sl(660, 120, "peritrichous flagella", "start", "#a35242");
    sl(660, 132, " (same layout as E. coli", "start", "#5a635c");
    sl(660, 143, "· multiple poles, multiple filaments)", "start", "#5a635c");
    // 趋化（左下）
    sl(120, 410, "chemotaxis signaling", "start", "#5a635c");
    [["tar", 130], ["tsr", 168]].forEach(r => gl(r[1], 428, r[0]));
    [["cheA", 130], ["cheW", 170], ["cheY", 210], ["cheZ", 250], ["cheR", 290], ["cheB", 330]].forEach(r => gl(r[1], 448, r[0]));
    E.appendChild(svgEl("path", { d: "M215 442 C 300 440 380 410 " + (cx - 30) + " 394", fill: "none", stroke: "#3a7ca5", "stroke-width": 1.4, "stroke-dasharray": "3 3", "marker-end": "url(#cparrow)" }));
    sl(300, 470, "CheY-P → fliM switches direction", "start", "#3a7ca5");
    // 调控级联（左）+ 相变异开关
    sl(150, 102, "flagellar regulation cascade (click to expand)", "middle", "#5a635c");
    gl(112, 128, "flhD", "end"); gl(152, 128, "flhC", "start"); sl(132, 140, "master switch class 1", "middle", "#7a8580");
    E.appendChild(svgEl("line", { x1: 132, y1: 144, x2: 132, y2: 162, stroke: "#7a8580", "stroke-width": 1.5, "marker-end": "url(#cparrow)" }));
    gl(108, 178, "fliA", "end"); sl(142, 178, "σ28", "start", "#7a8580"); gl(210, 178, "flgM", "start"); sl(210, 190, "⊣ anti-σ", "start");
    E.appendChild(svgEl("line", { x1: 132, y1: 194, x2: 132, y2: 212, stroke: "#7a8580", "stroke-width": 1.5, "marker-end": "url(#cparrow)" }));
    sl(132, 226, "class 3: filament / motor / chemotaxis", "middle", "#5a635c");
    // 沙门氏菌相变异盒（hin 倒位）
    B.appendChild(svgEl("rect", { x: 40, y: 258, width: 190, height: 92, rx: 8, fill: "#fdf5f2", stroke: "#a35242", "stroke-width": 1.3, "stroke-dasharray": "5 4", opacity: 0.9 }));
    sl(135, 274, "phase variation (Salmonella-specific)", "middle", "#a35242");
    gl(86, 296, "fliC", "end"); sl(124, 296, "ON ⇄ OFF", "start", "#5a635c");
    gl(190, 296, "fljB", "start"); sl(190, 308, "phase 2", "middle", "#5a635c");
    gl(86, 322, "fljA", "end"); sl(140, 322, "⊣ fliC (phase 2)", "start", "#5a635c");   // 缩短:原文止于 x≈244,与盒内 hin(x190)叠字
    gl(190, 322, "hin", "start"); sl(190, 334, "invertase", "middle", "#5a635c");
    el("cp-minfo").innerHTML = "<b>Flagellum · motility apparatus</b>: regulation cascade FlhDC (master switch) → σ28 (FliA) → filament/motor/chemotaxis; <b>FliC/FljB phase variation</b> (the hin-inverted H segment — the population switches filament type at random, evading immune recognition)." +
      "Structural genes are not in the STM_v1_0 metabolic FBA — this view is anatomy + regulation; knockout is meaningless." +
      ' <span style="color:var(--accent)">click a gene name → open the ESM protein-essentiality card</span>.';
  }

  window.SCPVIEWS.flag = {
    render: function () {
      const svg = el("cp-cellmap");
      svg.style.aspectRatio = "";
      svg.setAttribute("viewBox", "0 0 780 495");
      const ms = el("cp-mapstats"); if (ms) ms.innerHTML = "";
      const kp = el("cp-kpis"); if (kp) kp.innerHTML = '<div class="cp-kpi cp-kpi-note">The flagellar apparatus view is structure + regulation · carries no metabolic flux · click a gene to query ESM</div>';
      renderflagella();
    }
  };
})();
