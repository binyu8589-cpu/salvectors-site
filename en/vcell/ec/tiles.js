/* tiles.js — 分层通路图（批1 新框架：carb/energy/env/nuc/aa/vit，数据在 tiles_data.js 的 window.TILES）。
 * 2026-08-24 批0 从 compute.js 搬移；2026-08-28 删除旧 NET 迷你图渲染块（rendertiles/loadtiles/
 * toggletile/NET + 核心 showTipN/drawCellBg/_nodeBadge/degreeOf/FLIP_GENES）——批2 起五视图全部
 * 走 rid 键新框架，旧路径已无任何调用方。经 window.CPX 取共享件，注册进 window.CPVIEWS。 */
(function () {
  "use strict";
  const { el, svgEl, esc, num, api, tip, MDESC, DESC, FLIP_RXNS, KO,
          fetchMapGenes, updateGrowth, renderKpis, renderFluxStats,
          nodeHalo, _mkDefs, moveTip, hideTip, focusable,
          setLastAct, _fanBow, _fanBowPt, syncHash } = window.CPX;
  const CPX = window.CPX;
  const COND = CPX.COND;

  // ══════════════════════════════════════════════════════════════════
  // 批1 新框架：教科书级分层图（数据在 tiles_data.js 的 window.TILES）
  // rid=通量+KO+data-rid+必需性四合一键（ic 同款纪律）：_t* 伪 rid 仅绘图、
  // 探针只进采集器、FLIP_RXNS 纠向、相对升降阈值、零通量诚实灰。
  // ══════════════════════════════════════════════════════════════════
  const T = window.TILES || {};
  let BASE_TILES = {};          // "view|medium|o2|ea" → WT {growth, fluxes}
  let fluxNums = true;          // 通量数值标签开关（工具栏「数值」）
  let _LASTD = null;            // {d, base, V, vid} 供 tooltip/粒子/账本取当前值
  let _RM = null, _rmLoading = null;   // /api/rxn/meta 懒加载（方程/EC/基因表）

  function rxnMeta() {
    if (_rmLoading) return _rmLoading;
    _rmLoading = api("/api/rxn/meta").then(j => { _RM = (j && j.data) || {}; return _RM; }).catch(() => { _RM = {}; return _RM; });
    return _rmLoading;
  }
  function tileRids(V) {        // 采集器：边 rid（真 KO 步）+ 探针（只读值）
    const s = new Set();
    V.edges.forEach(e => { if (e.rid && !e.rid.startsWith("_t")) s.add(e.rid); });
    (V.rails || []).forEach(r => s.add(r.rid));
    (V.probes || []).forEach(p => s.add(p));
    return [...s];
  }
  function essRid(rid) { const s = CPX.LETHAL_RIDS[CPX._condKey()]; return !!(s && s.has && s.has(rid)); }
  function zcol(V, m) { const z = V.zones.find(z => z.id === m); return z ? z.col : "#2a7f62"; }
  const _eff = (rid, F) => (FLIP_RXNS.has(rid) ? -1 : 1) * (F[rid] == null ? 0 : F[rid]);

  // —— 互跳：zone 🌐 chip ↔ ic 分区闪框 ——
  function flashRect(x, y, w, h) {
    const svg = el("cp-cellmap");
    const r = svgEl("rect", { x, y, width: w, height: h, fill: "none", stroke: "#7b1fa2", "stroke-width": 2.6, "stroke-dasharray": "6 4", class: "cp-zoneflash" });
    svg.appendChild(r); setTimeout(() => r.remove(), 2600);
  }
  CPX.jumpTo = function (view, zone) {
    CPX.setview(view);
    setTimeout(() => {
      if (view === "ic") {           // ic 分区没有矩形——用其节点坐标算包围盒闪框
        const IN = CPX.IC_NODES || {}; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, n = 0;
        for (const k in IN) if (k.indexOf(zone + ".") === 0) { const p = IN[k]; x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); n++; }
        if (n) flashRect(x0 - 26, y0 - 22, x1 - x0 + 52, y1 - y0 + 44);
      } else {
        const V = T[view]; const z = V && V.zones.find(q => q.id === zone);
        if (z) flashRect(z.x, z.y, z.w, z.h);
      }
    }, 430);
  };
  // 手工衔接 chip（视图间 handoff；坐标是各视图画布系）
  const CHIPS = {
    carb: [
      { x: 385, y: 872, label: "→ Energy·TCA/fermentation", view: "energy", zone: "hub", col: "#2c5fa8" },
      { x: 600, y: 830, label: "→ OAA into TCA", view: "energy", zone: "tca", col: "#2c5fa8" }
    ],
    energy: [
      { x: 96, y: 300, label: "← Sugar metabolism", view: "carb", zone: "gly", col: "#2a7f62" },
      { x: 96, y: 600, label: "← Sugar metabolism·PEP", view: "carb", zone: "ana", col: "#2a7f62" }
    ]
  };

  function renderTile(vid) {
    const V = T[vid]; if (!V) return;
    const svg = el("cp-cellmap");
    svg.innerHTML = "";
    const W = V.viewBox[2], H = V.viewBox[3];
    svg.setAttribute("viewBox", V.viewBox.join(" "));
    svg.style.aspectRatio = V.aspect;
    svg.appendChild(_mkDefs());
    const G = svgEl("g", { id: "cp-tilebg" }); svg.appendChild(G);
    const E = svgEl("g", { id: "cp-tileedges" }); svg.appendChild(E);
    const N = svgEl("g", { id: "cp-tilenodes" }); svg.appendChild(N);
    const D = svgEl("g", { id: "cp-tiledecor" }); svg.appendChild(D);
    const P = svgEl("g", { id: "cp-tileparticles" }); svg.appendChild(P);
    const L = svgEl("g", { id: "cp-tilelabels" }); svg.appendChild(L);   // 可交互基因标签画在最上层:后绘边的 14px
                                                                         // 透明命中线在文档序上压住先绘标签(SVG 无 z-index),
                                                                         // 物理点击/键盘焦点会落到命中线(F2-14 同款)。

    // —— 标题 ——
    const ti = svgEl("text", { x: 14, y: 17, fill: "#2c5fa8", "font-size": 11, "font-weight": 600 });
    ti.textContent = V.title; G.appendChild(ti);
    rxnMeta();   // 预热方程/EC 表（懒加载一次，悬停即取）

    // —— 分区胶囊 + 🌐 互跳 chip ——
    V.zones.forEach(z => {
      G.appendChild(svgEl("rect", { id: "tz_" + z.id, x: z.x, y: z.y, width: z.w, height: z.h, rx: 12,
        fill: z.col, "fill-opacity": 0.055, stroke: z.col, "stroke-opacity": 0.4, "stroke-width": 1.4 }));
      // 区名默认挂胶囊左上角；lx/ly=显式位（角落被边线穿过时挪名让线，如 ED 区名让 EDA 出边）
      const zx = z.lx != null ? z.lx : z.x + 9, zy = z.ly != null ? z.ly : z.y + 15;
      const zl = svgEl("text", { x: zx, y: zy, fill: z.col, "font-size": 9, "font-weight": 600 });
      zl.textContent = z.label; G.appendChild(zl);
      const iz = z.icz || null;   // zone 级跳转：→ ic 对应分区（无映射则不显示）
      if (iz) {
        const c = svgEl("text", { x: z.x + z.w - 9, y: z.y + 15, "text-anchor": "end", fill: z.col, "font-size": 10, "font-weight": 600, class: "cp-tile-chip" });
        c.textContent = "Overview"; c.style.cursor = "pointer";   // 学术图不加 emoji：emoji 徽记改文字（语义不变）
        const _chTip = "See this zone's position and upstream/downstream links in the <b>metabolic overview</b>";
        c.addEventListener("mouseenter", ev => tip(ev, _chTip));
        c.addEventListener("mousemove", moveTip); c.addEventListener("mouseleave", hideTip);
        focusable(c, z.label + " — jump to the matching zone of the metabolic overview", () => CPX.jumpTo("ic", iz), _chTip);
        G.appendChild(c);
      }
    });
    // 手工衔接 chips
    (CHIPS[vid] || []).forEach(c => {
      const g = svgEl("g", { class: "cp-tile-handoff", transform: "translate(" + c.x + " " + c.y + ")" });
      g.style.cursor = "pointer";
      const r = svgEl("rect", { x: -6, y: -11, width: c.label.length * 10 + 12, height: 20, rx: 9, fill: "#fff", stroke: c.col, "stroke-width": 1.3 });
      const t = svgEl("text", { x: 4, y: 3, fill: c.col, "font-size": 9.5, "font-weight": 600 });
      t.textContent = c.label;
      g.appendChild(r); g.appendChild(t); D.appendChild(g);
      focusable(g, c.label + " — jump to the matching zone of that view", () => CPX.jumpTo(c.view, c.zone));
    });

    // —— 平行对自动扇开（ic _parBow 纪律；显式 bow 优先）——
    const pc = {}, seen = {};
    V.edges.forEach(e => { const k = e.a + ">" + e.b; pc[k] = (pc[k] || 0) + 1; });
    V.edges.forEach(e => {
      const k = e.a + ">" + e.b; seen[k] = (seen[k] || 0) + 1;
      if (e.bow == null && pc[k] > 1) e.bow = (seen[k] % 2 ? 1 : -1) * (13 + 13 * ((seen[k] - 1) >> 1));
    });

    // —— 边（酶步）——
    const posOf = {};           // rid → 标签/角标/数值的锚点（fan 曲线参数化定位）
    V.edges.forEach(e => {
      if (!V.nodes[e.a] || !V.nodes[e.b]) return;
      const p = V.nodes[e.a], q = V.nodes[e.b];
      const col = zcol(V, e.m);
      const gen = e.g && !e.rid.startsWith("_t");
      let el2, lab = null, mid;
      if (e.bow != null && e.bow !== 0) {
        const d = "M" + p[0] + " " + p[1] + " " + _fanBowPath(p, q, e.bow);
        el2 = svgEl("path", { d, fill: "none", class: "edge", "data-rid": e.rid });
        E.appendChild(el2);
        mid = _fanBowPt(p, q, e.bow, 0.5);
      } else {
        el2 = svgEl("line", { x1: p[0], y1: p[1], x2: q[0], y2: q[1], class: "edge", "data-rid": e.rid });
        E.appendChild(el2);
        mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      }
      if (e.rid.startsWith("_t")) { el2.setAttribute("stroke", "#c2c9c4"); el2.setAttribute("stroke-width", 1.3); el2.style.cursor = "default"; return; }
      el2.style.stroke = e.dash ? "#b8860b" : col; el2.style.strokeWidth = 1.8;   // dash=糖异生/备选方向 → 琥珀（与图例一致）
      el2.setAttribute("marker-end", "url(#cparrow)");
      if (e.dash) { el2.setAttribute("stroke-dasharray", "5 3"); el2.dataset.dash = "1"; }
      // 命中线（加粗点击/悬停热区）
      const hit = svgEl("line", { x1: p[0], y1: p[1], x2: q[0], y2: q[1], class: "hit", "stroke-width": 14 });
      E.appendChild(hit);
      // 酶名标签（步号 + 基因名；紫=当前条件 KO 致死）
      if (gen) {
        const vert = Math.abs(q[1] - p[1]) >= Math.abs(q[0] - p[0]);
        // lx/ly=标签显式位：跨区长边中点落在所属胶囊外时钉回胶囊内（如 ED edd/eda），配 anchor 定对齐
        const lx = e.lx != null ? e.lx : (vert ? mid[0] + 12 : mid[0]);
        const ly = e.lx != null ? e.ly : (vert ? mid[1] : mid[1] + 13);
        const anchor = e.anchor || (e.lx != null ? "middle" : (vert ? "start" : "middle"));
        const t = svgEl("text", { x: lx, y: ly, class: "cp-tile-g" + (essRid(e.rid) ? " ess" : ""),
                                  "data-rid": e.rid, "text-anchor": anchor });
        t.style.cursor = "pointer";
        t.textContent = (e.step || "") + e.g;
        t.addEventListener("mouseenter", ev => tileTipRid(ev, e, V));
        t.addEventListener("mousemove", moveTip); t.addEventListener("mouseleave", hideTip);
        focusable(t, e.g + " — " + ((V.desc[e.g] || DESC[e.g] || [])[0] || "metabolic enzyme") + "(knock out / restore this reaction step)", () => toggleTile(e.rid), () => tileTipRidHtml(e, V));
        L.appendChild(t);   // 顶层标签层:命中线同循环先入 E,后绘边命中线会压住先绘标签(SVG 无 z-index)
        hit.addEventListener("click", () => toggleTile(e.rid));
        hit.addEventListener("mouseenter", ev => tileTipRid(ev, e, V));
        hit.addEventListener("mousemove", moveTip); hit.addEventListener("mouseleave", hideTip);
        // 通量数值标签（load 时填值；默认只在 top 通量边显示；显式位标签的数值挂其上方同锚）
        const fl = svgEl("text", { x: e.lx != null ? lx : (vert ? mid[0] + 12 : mid[0]),
                                   y: e.lx != null ? ly - 11 : (vert ? mid[1] + 15 : mid[1] - 9),
                                   class: "cp-tile-flab", "data-rid": e.rid, "text-anchor": anchor });
        fl.textContent = ""; E.appendChild(fl);
        // 记账角标锚（基因标签对侧）
        posOf[e.rid] = { mid, vert, p, q, bow: e.bow };
      }
    });

    // —— 代谢物节点 ——
    Object.keys(V.nodes).forEach(k => {
      const c = V.nodes[k], met = k.split(".")[1], zm = k.split(".")[0];
      const h = svgEl("g", {});
      nodeHalo(h, met, c, el("cp-medium").value);
      h.appendChild(svgEl("circle", { cx: c[0], cy: c[1], r: 3.7, fill: zcol(V, zm), stroke: "#fff", "stroke-width": 1, class: "node" }));
      const t = svgEl("text", { x: c[0], y: c[1] - 9, "text-anchor": "middle", class: "cp-tile-nlab", fill: "#3a4a46" });
      t.textContent = V.nlab[met] || met;
      h.appendChild(t);
      const hit = svgEl("circle", { cx: c[0], cy: c[1], r: 12, fill: "transparent", class: "hit" });
      if (vid === "energy" && met === "O2") { hit.style.cursor = "pointer"; focusable(hit, "O₂ oxygen · respiration mode switch (aerobic/anaerobic)", () => CPX.toggleO2(), "<b>O₂ · oxygen regulation</b><br><span class='rx'>click to toggle aerobic ↔ anaerobic (pFBA recomputed)</span>"); }
      hit.addEventListener("mouseenter", ev => tileTipNode(ev, k, V));
      hit.addEventListener("mousemove", moveTip); hit.addEventListener("mouseleave", hideTip);
      h.appendChild(hit);
      N.appendChild(h);
    });

    // —— 记账角标（每步 ATP/NADH/…；位置=基因标签对侧，load 时按通量点亮/置灰）——
    (V.badges || []).forEach(b => {
      const a = posOf[b.rid]; if (!a) return;
      const t = svgEl("text", { id: "bdg_" + b.rid, class: "cp-badge", "text-anchor": a.vert ? "end" : "middle",
                                x: (a.vert ? a.mid[0] - 12 : a.mid[0]) + (b.dx || 0), y: (a.vert ? a.mid[1] + 3 : a.mid[1] + 24) + (b.dy || 0), "font-size": 8.5, "font-weight": 700 });   // dx/dy=徽标微调（平行边两徽标同排互撞时错行）
      t.textContent = badgeTxt(b);
      D.appendChild(t);
    });

    // —— 能量账本池（实时 Σ 系数×通量）——
    (V.pools || []).forEach(pl => {
      const g = svgEl("g", { transform: "translate(" + pl.at[0] + " " + pl.at[1] + ")" });
      g.appendChild(svgEl("rect", { x: -56, y: -15, width: 112, height: 44, rx: 8, class: "cp-tile-pool", fill: "#fff", stroke: pl.col, "stroke-width": 1.4 }));
      const l = svgEl("text", { x: 0, y: -3, "text-anchor": "middle", fill: pl.col, "font-size": 8, "font-weight": 600 });
      l.textContent = pl.label;
      const v = svgEl("text", { id: "pool_v_" + pl.id, x: 0, y: 12, "text-anchor": "middle", fill: pl.col, "font-size": 11, "font-weight": 700 });
      v.textContent = "—";
      const w = svgEl("text", { id: "pool_w_" + pl.id, x: 0, y: 24, "text-anchor": "middle", fill: "#5a635c", "font-size": 7.5 });
      w.textContent = "";
      g.appendChild(l); g.appendChild(v); g.appendChild(w);
      g.addEventListener("mouseenter", ev => tip(ev, "<b>" + pl.label + "</b> is the reaction steps' pFBA fluxes summed with their stoichiometric coefficients<br><span style='color:#6b6b6b'>large number = current value (including knockouts), small = wild-type baseline. Reversible reactions flip sign automatically when flow reverses.</span>"));
      g.addEventListener("mousemove", moveTip); g.addEventListener("mouseleave", hideTip);
      D.appendChild(g);
    });

    // —— 视图特设装饰（呼吸链穹顶等）——
    if (V.rails) renderRails(V, D, G);

    // —— 粒子轨道（淡虚线；load 按通量门控放粒子）——
    (V.particles || []).forEach(pt => {
      D.appendChild(svgEl("path", { id: pt.id, d: pt.d, fill: "none", stroke: pt.col, "stroke-width": 1, "stroke-dasharray": "2 4", opacity: 0.4 }));
    });

    // —— 图例行 ——
    // 边色=分区、角标=记账、红字=反向流——三套编码都在此行解码；色样一律读 V.zones/BCOL 现值（勿手抄 hex）
    const mi = el("cp-minfo");
    const zoneChips = (V.zones || []).map(z =>
      "<span style='white-space:nowrap'><i style='display:inline-block;width:9px;height:9px;border-radius:2px;background:" + z.col + ";vertical-align:-1px'></i> " + esc(_zoneShort(z.label)) + "</span>").join(" · ");
    const badgeChips = Object.keys(BCOL).map(k =>
      "<span style='white-space:nowrap;color:" + BCOL[k] + "'>●" + BADGE_ZH[k] + "</span>").join(" ");
    mi.innerHTML = "<b>" + esc(V.title) + "</b> · click an enzyme name / box = knock out that step → iML1515 re-routes live" +
      " | <span style='color:#8a6508'>amber dashed</span> = gluconeogenesis/alternative direction | <span style='color:#5a635c'>gray</span> = zero-flux backup | <span style='color:#d97706'>amber</span> = knockout lethal in the current condition" +
      " | <span style='color:#c0392b'>red number</span> = this reversible reaction currently runs backwards | edge color = parent zone (small swatches below; where a zone color matches the knocked-out red, this legend row disambiguates)" +
      "<br><span style='font-size:.72rem;color:#5a6b6b'>" + zoneChips + "</span>" +
      "<br><span style='font-size:.72rem;color:#5a6b6b'>Badge bookkeeping: " + badgeChips + "(coefficient × live flux, summed · hover for equation + EC)</span>";

    CPX._declashLabels(svg, W, H, "cp-tile-g|cp-tile-nlab|cp-tile-flab");
    _LASTD = null;
  }
  function _fanBowPath(p, q, bow) { return _fanBow(p, q, bow).replace(/^M[^ ]+ [^ ]+ /, ""); }
  function badgeTxt(b) {
    const s = [];
    if (b.atp) s.push((b.atp > 0 ? "+" : "−") + Math.abs(b.atp) + "ATP");
    if (b.nadh) s.push((b.nadh > 0 ? "+" : "−") + "NADH");
    if (b.nadph) s.push((b.nadph > 0 ? "+" : "−") + "NADPH");
    if (b.gtp) s.push("+GTP");
    if (b.fadh2) s.push("+FADH₂");
    if (b.note) s.push(b.note);
    return s.join(" ");
  }
  // gtp 支路现无数据使用(iML1515 琥珀酰CoA合成酶为 ATP 型,SUCOAS 已记 atp);留给真正的 GTP 反应,勿再给 SUCOAS 挂 GTP
  const BCOL = { atp: "#8a6d1a", nadh: "#8b5e9e", nadph: "#0e7c66", gtp: "#3a7ca5", fadh2: "#c97b2a", note: "#4a5550" };
  const BADGE_ZH = { atp: "ATP", nadh: "NADH", nadph: "NADPH", gtp: "GTP", fadh2: "FADH₂", note: "Annotations" };
  function _zoneShort(label) {   // 分区图例小样的短标签：截取主名（「糖酵解十步（教科书主干）」→「糖酵解十步」）
    return (label || "").split(/[·（(]/)[0].trim();
  }
  function badgeCol(b) { return BCOL[b.atp ? "atp" : b.nadh ? "nadh" : b.nadph ? "nadph" : b.gtp ? "gtp" : b.fadh2 ? "fadh2" : "note"]; }

  // —— 呼吸链穹顶（energy 特设：IM 双线 + H⁺ 池 + MQ + 电子轨 + EA 徽标 + P/O 实时）——
  function renderRails(V, D, G) {
    // IM 双线 + 周质/胞质标注
    G.appendChild(svgEl("line", { x1: 84, y1: 112, x2: 1010, y2: 112, stroke: "#2a7f62", "stroke-width": 1.6 }));
    G.appendChild(svgEl("line", { x1: 84, y1: 186, x2: 1010, y2: 186, stroke: "#2a7f62", "stroke-width": 1.6 }));
    const pl = svgEl("text", { x: 92, y: 106, fill: "#7a8580", "font-size": 8 }); pl.textContent = "periplasmic side (H⁺ pumped out)"; G.appendChild(pl);
    const cl = svgEl("text", { x: 92, y: 198, fill: "#7a8580", "font-size": 8 }); cl.textContent = "cytosolic side"; G.appendChild(cl);
    // H⁺ 池
    for (let i = 0; i < 26; i++) G.appendChild(svgEl("circle", { cx: 96 + i * 16, cy: 66, r: 2, fill: "#b8860b", opacity: 0.5 }));
    const hp = svgEl("text", { x: 92, y: 56, "text-anchor": "start", fill: "#8a6508", "font-size": 9, "font-weight": 600 });
    hp.textContent = "H⁺ pool · proton-motive force (PMF)"; G.appendChild(hp);   // 左置：右端 P/O→ATP/O₂ 横幅加宽后与 x1010 右对齐版相撞
    // MQ 菱形
    const mq = svgEl("path", { d: "M272 125 l9 10 -9 10 -9 -10 z", fill: "#5a8f3a", opacity: 0.85, id: "cp-mq" });
    G.appendChild(mq);
    const mql = svgEl("text", { x: 272, y: 156, "text-anchor": "middle", fill: "#47792f", "font-size": 7.5 }); mql.textContent = "quinone pool Q"; G.appendChild(mql);   // 泛称：有氧主链承运 UQ₈、MQ 只在无氧臂（UQ/MQ 区分在穹顶标题与各酶方程，不写死 MQ）
    const lamp = svgEl("circle", { id: "cp-mqlamp", cx: 288, cy: 118, r: 3.4, fill: "#dfe8df" }); G.appendChild(lamp);
    // 复合体匣（data-rid 可敲）
    V.rails.forEach(r => {
      const g = svgEl("g", { "data-rid": r.rid, id: "rail_" + r.rid, style: "cursor:pointer" });
      g.appendChild(svgEl("rect", { x: r.x, y: r.y, width: r.w, height: 30, rx: 6, fill: r.col, "fill-opacity": 0.13, stroke: r.col, "stroke-width": 1.5 }));
      const t = svgEl("text", { x: r.x + r.w / 2, y: r.y + 13, "text-anchor": "middle", fill: r.col, "font-size": 9, "font-weight": 700 });
      t.textContent = r.label;
      const st = svgEl("text", { x: r.x + r.w / 2, y: r.y + 24, "text-anchor": "middle", fill: "#7a8580", "font-size": 7 });
      st.textContent = r.sub;
      g.appendChild(t); g.appendChild(st);
      g.addEventListener("mouseenter", ev => railTip(ev, r, V));
      g.addEventListener("mousemove", moveTip); g.addEventListener("mouseleave", hideTip);
      focusable(g, r.label + " — respiratory-chain complex (knock out / restore this reaction step)", () => toggleTile(r.rid), () => railTipHtml(r, V));
      D.appendChild(g);
    });
    // EA 供氮徽标（无氧下可点开）
    [["no3", 672, "NO₃⁻"], ["tmao", 770, "TMAO"]].forEach(a => {
      const g = svgEl("g", { id: "cp-ea-" + a[0], style: "cursor:pointer", transform: "translate(" + a[1] + " 78)" });
      const r = svgEl("rect", { x: -18, y: -10, width: 36, height: 18, rx: 8, fill: "#eef3ef", stroke: "#5a8f3a", "stroke-width": 1.2 });
      const t = svgEl("text", { x: 0, y: 3, "text-anchor": "middle", fill: "#47792f", "font-size": 8.5, "font-weight": 700 });
      t.textContent = a[2];
      g.appendChild(r); g.appendChild(t); D.appendChild(g);
      const _eaTip = "Click " + (a[0] === "no3" ? "supply nitrate (enabling Nar respiration)" : "supply TMAO (enabling Tor respiration)") + "<br><span style='color:#6b6b6b'>only active under anoxia; click again to switch off</span>";
      g.addEventListener("mouseenter", ev => tip(ev, _eaTip));
      g.addEventListener("mousemove", moveTip); g.addEventListener("mouseleave", hideTip);
      focusable(g, a[2] + " — alternate electron acceptor (supply/cut off under anoxia)", () => CPX.toggleEA(a[0]), _eaTip);
    });
    // O₂ 节点点击 = 全局 O₂ 开关（粒子/匣亮度在 load 里门控）
    // P/O 实时 chip + 呼吸横幅
    const ban = svgEl("rect", { id: "cp-respiban", x: 905, y: 34, width: 106, height: 46, rx: 8, fill: "#eef4fb", stroke: "#2c5fa8", "stroke-width": 1.2 });
    D.appendChild(ban);
    D.appendChild(svgEl("text", { id: "cp-respiban-main", x: 958, y: 52, "text-anchor": "middle", "font-size": 9.5, "font-weight": 700, fill: "#2c5fa8" }));
    D.appendChild(svgEl("text", { id: "cp-respiban-sub", x: 958, y: 68, "text-anchor": "middle", "font-size": 7.5, fill: "#7a8580" }));
  }
  // tooltip 通量行自适应格式：|f|≥0.01 两位小数；更低到 1e-9 用 2 位有效数字科学计数
  // （cof/vit 视图生理通量 1e-6~1e-4，定式两位小数会显 0.00=假零）；|f|≤1e-9 才是 0.00（语义零）
  function fluxTxt(f) {
    const a = Math.abs(f);
    if (!(a > 1e-9)) return "0.00";
    return a >= 0.01 ? num(f, 2) : f.toExponential(1);
  }
  // 通量行：图面边已按 FLIP_RXNS 翻正画向——tooltip 同口径显图示方向值，FLIP 边加注来源
  function fluxLine(rid, F) {
    if (!F || F[rid] == null) return "";
    const flipped = FLIP_RXNS.has(rid);
    return "<br>flux " + fluxTxt(flipped ? -F[rid] : F[rid]) + (flipped ? "(drawn direction)" : "");
  }
  function railTipHtml(r, V) {   // html 构造与 ev 解耦：键盘 focus 的 tipRect 通道复用（批5c）
    const d0 = V.desc[r.g];
    const M = _RM && _RM[r.rid];
    let h = "<b>" + r.label + "</b> · " + (d0 ? esc(d0[0]) : "") +
      '<br><span class="rx">' + esc(d0 ? d0[1] : (M && M.e) || r.rid) + "</span>";
    if (d0 && d0[2]) h += '<br><span style="color:#6b6b6b">' + esc(d0[2]) + "</span>";
    if (M && M.ec && M.ec.length) h += '<br><span style="color:#5a6b6b">EC ' + M.ec.join(" · ") + "</span>";
    h += fluxLine(r.rid, _LASTD && _LASTD.d.fluxes);
    h += essLine(r.rid);
    return h;
  }
  function railTip(ev, r, V) { tip(ev, railTipHtml(r, V)); }

  // —— tooltip：基因（方程/EC/基因表 自动来自 /api/rxn/meta）——
  function essLine(rid) {
    const cond = CPX.LETHAL_RIDS[CPX._condKey()];
    if (cond === null) return '<br><span style="color:#c0392b">⚠ ' + esc(CPX._condName()) + ': the cell cannot grow (knockout is meaningless)</span>';
    return essRid(rid) ? '<br><span style="color:#d97706">essential (' + esc(CPX._condName()) + 'knockout is lethal under this condition)</span>'
                       : '<br><span style="color:#6b6b6b">non-essential (' + esc(CPX._condName()) + 'knockout is viable under this condition)</span>';
  }
  function tileTipRidHtml(e, V) {   // html 构造与 ev 解耦：键盘 focus 的 tipRect 通道复用（批5c）
    const d0 = V.desc[e.g] || DESC[e.g];
    const M = _RM && _RM[e.rid];
    let h = "<b>" + esc(e.g) + "</b> · " + (d0 ? esc(d0[0]) : (M && M.n ? esc(M.n) : e.rid)) +
      '<br><span class="rx">' + esc(d0 ? d0[1] : ((M && M.e) || e.rid)) + "</span>";
    if (d0 && d0[2]) h += '<br><span style="color:#6b6b6b">' + esc(d0[2]) + "</span>";
    if (M) {
      if (M.ec && M.ec.length) h += '<br><span style="color:#5a6b6b">EC ' + esc(M.ec.join(" · ")) + "</span>";
      if (M.g && M.g.length) h += '<br><span style="color:#5a6b6b">gene ' + esc(M.g.join(" ")) + (M.rv ? " · reversible" : "") + "</span>";
    }
    h += fluxLine(e.rid, _LASTD && _LASTD.d.fluxes);
    h += CPX._lensTip(e.g, e.rid);   // 必需性行含在 lensTip 里（rid 覆写版）
    return h;
  }
  function tileTipRid(ev, e, V) { tip(ev, tileTipRidHtml(e, V)); }
  function tileTipNode(ev, k, V) {
    const met = k.split(".")[1], zm = k.split(".")[0];
    const z = V.zones.find(q => q.id === zm);
    tip(ev, "<b>" + esc(V.nlab[met] || met) + "</b>" + (z ? ' · <span style="color:' + z.col + '">' + esc(z.label) + "</span>" : "") +
      '<br><span style="color:#6b6b6b">metabolite node · hover the connected enzyme names for equation/EC</span>');
  }

  // —— 数据通：sty / 数值标签 / 角标 / 账本 / 粒子 ——
  function styleRidTile(rid, F, B, sens, cof) {
    const f = F[rid] == null ? 0 : F[rid];
    const w0 = B[rid] == null ? 0 : B[rid];
    const eff = _eff(rid, F), af = Math.abs(eff);
    const weff = _eff(rid, B), waf = Math.abs(weff);
    const scale = cof ? 300 : 1;   // 批3：cof 视图生理通量 1e-6~1e-4，线宽/粒子速度 ×300 视觉标度（与 ic cof 带同款）
    document.querySelectorAll('#cp-cellmap [data-rid="' + rid + '"]').forEach(n => {
      if (n.tagName === "text") { n.classList.toggle("ko", KO.has(rid)); return; }
      if (KO.has(rid)) { n.classList.add("ko"); n.classList.remove("cp-flow", "off"); n.style.stroke = "var(--error)"; n.style.strokeWidth = "2.6px"; n.setAttribute("stroke-dasharray", "4 4"); n.removeAttribute("marker-end"); n.removeAttribute("marker-start"); return; }
      n.classList.remove("ko");
      if (n.dataset.dash) n.setAttribute("stroke-dasharray", "5 3"); else n.removeAttribute("stroke-dasharray");
      if (af < sens) { n.classList.add("off"); n.classList.remove("cp-flow"); n.style.stroke = ""; n.style.strokeWidth = "1.5"; n.removeAttribute("marker-end"); n.removeAttribute("marker-start"); return; }
      n.classList.remove("off"); n.classList.add("cp-flow");
      const up = af > waf * 1.4 + sens, dn = af < waf * 0.6 - sens;
      const base = n.dataset.basecol || (n.dataset.basecol = n.style.stroke || "#2a7f62");
      n.style.stroke = up ? "#0d7a5f" : dn ? "#8a6d1a" : base;
      n.style.strokeWidth = (1.5 + Math.min(5.5, (af * scale) / 3.4)) + "px";
      const rev = eff < 0;
      n.setAttribute("marker-end", rev ? "" : "url(#cparrow)");
      n.setAttribute("marker-start", rev ? "url(#cparrow)" : "");
      n.style.animationDuration = Math.max(0.4, Math.min(3, 7 / Math.max(af * scale, 0.05))) + "s";
      n.style.animationDirection = rev ? "reverse" : "normal";
    });
  }
  function updateFluxLabels(V, F) {
    const acts = V.edges.filter(e => e.g && !e.rid.startsWith("_t")).map(e => ({ rid: e.rid, af: Math.abs(_eff(e.rid, F)) }));
    acts.sort((a, b) => b.af - a.af);
    const show = new Set();
    if (fluxNums) acts.slice(0, 10).forEach(a => { if (a.af > 0) show.add(a.rid); });
    document.querySelectorAll('#cp-cellmap .cp-tile-flab').forEach(t => {
      const rid = t.getAttribute("data-rid");
      const eff = _eff(rid, F);
      if (KO.has(rid)) { t.textContent = "0.0"; t.style.fill = "var(--error)"; t.style.display = ""; return; }
      if (!show.has(rid)) { t.style.display = "none"; return; }
      t.style.display = "";
      t.style.fill = eff < 0 ? "#c0392b" : "#2a7f62";
      const ae = Math.abs(eff);
      t.textContent = V.cof ? (ae >= 0.01 ? ae.toFixed(4) : ae.toExponential(1))   // 批3：cof 视图通量 1e-6~1e-4，四位小数/科学计数
                        : (ae >= 10 ? ae.toFixed(1) : ae.toFixed(2));
    });
  }
  function updateBadges(V, F) {
    const bsens = V.cof ? 1e-6 : 0.01;   // 批3：cof 视图生理通量 1e-6~1e-4，角标点亮阈值同步降
    (V.badges || []).forEach(b => {
      const t = el("bdg_" + b.rid); if (!t) return;
      const af = Math.abs(_eff(b.rid, F));
      const on = af >= bsens && !KO.has(b.rid);
      t.setAttribute("fill", on ? badgeCol(b) : "#c2c9c4");
      t.style.opacity = on ? 1 : 0.55;
    });
  }
  function poolSum(V, types, F) {
    let s = 0;
    (V.badges || []).forEach(b => { types.forEach(t => { if (b[t]) s += b[t] * _eff(b.rid, F); }); });
    return s;
  }
  function updatePools(V, d, base) {
    (V.pools || []).forEach(pl => {
      const v = el("pool_v_" + pl.id), w = el("pool_w_" + pl.id);
      if (!v) return;
      const cur = poolSum(V, pl.types, d.fluxes || {});
      v.textContent = (cur >= 0 ? "+" : "−") + (V.cof ? Math.abs(cur).toFixed(4) : Math.abs(cur).toFixed(1));   // 批3：cof 视图账本同走四位小数
      if (w) w.textContent = base ? "WT " + (V.cof ? poolSum(V, pl.types, base.fluxes || {}).toFixed(4) : poolSum(V, pl.types, base.fluxes || {}).toFixed(1)) : "";
    });
  }

  // —— 粒子（energy；getPointAtLength 统一轨，与 ic 配方同款但本文件独立 rAF）——
  let _pt = [], _ptRAF = null;
  function stopTileParticles() { if (_ptRAF) cancelAnimationFrame(_ptRAF); _ptRAF = null; _pt.forEach(p => p.c && p.c.remove()); _pt = []; }
  function syncTileParticles(V, F) {
    stopTileParticles();
    const lay = document.querySelector("#cp-cellmap #cp-tileparticles"); if (!lay) return;
    const gsens = V.cof ? 1e-6 : 0.01;   // 批3：cof 视图粒子门同步降阈
    (V.particles || []).forEach(cfg => {
      const gates = cfg.gateAny || [cfg.gate];
      const on = gates.some(g => Math.abs(F[g] || 0) > gsens && !KO.has(g));
      if (!on) return;
      const track = el(cfg.id); if (!track) return;
      let len; try { len = track.getTotalLength(); } catch (e) { return; }
      const rev = cfg.revflux ? ((F[cfg.gate] || 0) < 0) : false;
      for (let i = 0; i < (cfg.n || 2); i++) {
        const c = svgEl("circle", { r: 2.6, fill: cfg.col, opacity: 0.92 });
        lay.appendChild(c);
        _pt.push({ node: track, len, c, t: i / (cfg.n || 2), sp: (cfg.sp || 0.011) * (rev ? -1 : 1) });
      }
    });
    if (_pt.length) _ptRAF = requestAnimationFrame(function loop() {
      _pt.forEach(p => {
        p.t += p.sp; if (p.t > 1) p.t -= 1; if (p.t < 0) p.t += 1;
        const q = p.node.getPointAtLength(p.t * p.len);
        p.c.setAttribute("cx", q.x.toFixed(1)); p.c.setAttribute("cy", q.y.toFixed(1));
      });
      _ptRAF = _pt.length ? requestAnimationFrame(loop) : null;
    });
  }

  let _ltSeq = 0;   // F3(体检): 竞态守卫
  async function loadTile(vid) {
    if (CPX.curView() !== vid) return;   // W7: 已切走的视图不回写(setview 竞态——慢回包会盖掉当前视图的 KPI/注记)
    const V = T[vid]; if (!V) return;
    const seq = ++_ltSeq;
    const medium = el("cp-medium").value;
    const o2v = COND.o2 === "anoxic" ? 0 : null;
    const eav = COND.o2 === "anoxic" ? COND.ea : "";
    const rids = tileRids(V);
    const key = vid + "|" + medium + "|" + COND.o2 + "|" + COND.ea;
    let base = null, d = null;
    try {
      if (!BASE_TILES[key]) BASE_TILES[key] = await fetchMapGenes("", rids, medium, o2v, eav);
      if (seq !== _ltSeq || CPX.curView() !== vid) return;   // await 期间可能已切视图/已发新请求
      base = BASE_TILES[key];
      // P4a: 快照仅单 token KO bundle——组合敲除不求解(保留 WT 通量+红 KO 标),由 loadCircuit 同款注记兜底
      d = (KO.size && !(KO.size > 1 && window.CMCORE && CMCORE.snapState && CMCORE.snapState() === "snapshot")) ? await fetchMapGenes([...KO].join(","), rids, medium, o2v, eav) : base;
      if (seq !== _ltSeq || CPX.curView() !== vid) return;
    } catch (e) {
      // F1/F2 契约: 失败保留当前显示 + 红字提示 + 自动重试,不回退 WT 冒充结果
      if (seq !== _ltSeq || CPX.curView() !== vid) return;
      const rawMsg = String((e && e.message) || e);
      if (rawMsg.indexOf("snapshot_unavailable") === 0) {   // P4a: 快照不含此条件/敲除 → 注记,不空转重试
        const mi = el("cp-minfo");
        if (mi) mi.innerHTML = '<span style="color:#b8860b">⚠ ' + esc((window.CMCORE && CMCORE.t) ? CMCORE.t("ec.snapUnavail") : rawMsg) + "</span>";
        return;
      }
      const mi = el("cp-minfo");
      if (mi && !mi.dataset.busyNote) {
        mi.dataset.busyNote = "1";
        mi.innerHTML = '<span style="color:var(--error)">✕ solve failed (' + esc(String((e && e.message) || e)) +
          ') — keeping the current display; retrying automatically in 5 s.</span>';
      }
      setTimeout(() => { const m = el("cp-minfo"); if (m) delete m.dataset.busyNote; if (CPX.curView() === vid) loadTile(vid); }, 5000);
      return;
    }
    if (!base || !base.fluxes || !d || !d.fluxes) {
      const mi = el("cp-minfo");
      if (mi && !mi.dataset.busyNote) {
        mi.dataset.busyNote = "1";
        mi.innerHTML = '<span style="color:#b8860b">the metabolic solve is busy; please wait — retrying in 5 s.</span>';
      }
      setTimeout(() => { const m = el("cp-minfo"); if (m) delete m.dataset.busyNote; if (CPX.curView() === vid) loadTile(vid); }, 5000);
      return;
    }
    const F = d.fluxes || {}, B = base.fluxes || {};
    _LASTD = { d, base, V, vid };
    const sens = V.cof ? 1e-6 : 0.01;
    V.edges.forEach(e => { if (e.rid && !e.rid.startsWith("_t")) styleRidTile(e.rid, F, B, sens, V.cof); });
    (V.rails || []).forEach(r => styleRailTile(r, F));
    updateFluxLabels(V, F);
    updateBadges(V, F);
    updatePools(V, d, base);
    updateBanner(V, F, d);
    CPX._declashLabels(el("cp-cellmap"), V.viewBox[2], V.viewBox[3], "cp-tile-g|cp-tile-nlab|cp-tile-flab");   // 数值标签此刻才有宽度——重跑防撞
    updateGrowth(d, base);
    if (KO.size > 1 && window.CMCORE && CMCORE.snapState && CMCORE.snapState() === "snapshot") { const mi = el("cp-minfo"); if (mi) mi.innerHTML += '<br><span style="color:#b8860b">⚠ ' + esc((window.CMCORE && CMCORE.t) ? CMCORE.t("ec.snapKoMulti") : "") + "</span>"; }   // P4a: 组合敲除快照不求解,如实注记
    CPX.renderKpis(d, base, V.kpis, V.cof);
    el("cp-mapstats").innerHTML = renderFluxStats(
      V.edges.filter(e => e.g && !e.rid.startsWith("_t")).map(e => {
        const d0 = V.desc[e.g] || DESC[e.g];
        return { g: (e.step || "") + e.g, k: e.rid, name: d0 ? d0[0] : "" };
      }), d, base, V.cof);
    syncTileParticles(V, F);
    document.querySelectorAll("#cp-cellmap .cp-tile-g").forEach(t => t.classList.toggle("ess", essRid(t.getAttribute("data-rid"))));
  }
  function styleRailTile(r, F) {
    const g = el("rail_" + r.rid); if (!g) return;
    const box = g.querySelector("rect");
    const af = Math.abs(_eff(r.rid, F));
    const ko = KO.has(r.rid);
    box.classList.toggle("ko", ko);
    if (ko) { box.setAttribute("stroke", "var(--error)"); box.setAttribute("stroke-dasharray", "4 3"); g.style.opacity = 1; return; }
    box.removeAttribute("stroke-dasharray"); box.setAttribute("stroke", r.col);
    g.style.opacity = af > 0.01 ? 1 : 0.45;           // 零通量备选匣半透明（诚实灰）
  }
  function updateBanner(V, F, d) {   // energy：呼吸横幅 + P/O + MQ 灯 + EA 徽标态
    const bm = el("cp-respiban-main"); if (!bm) return;
    const o2f = Math.abs(F.EX_o2_e || 0), atpf = F.ATPS4rpp || 0;
    let main = "aerobic respiration", sub = "";   // 学术图不加 emoji：呼吸横幅状态靠文字+底色承载
    if (COND.o2 === "anoxic") {
      main = COND.ea === "no3" ? "nitrate respiration" : COND.ea === "tmao" ? "TMAO respiration" : "anaerobic fermentation";
    }
    if (o2f > 0.01) sub = "ATP/O₂ ≈ " + (o2f > 0 ? (Math.abs(atpf) / o2f).toFixed(2) : "—");   // 数值=每 O₂ 产 ATP 数（≈2×经典 P/O——P/O 按每 2e⁻ 计）
    else sub = "ATP synthase " + num(atpf, 1) + (atpf < -0.01 ? "(reversed, consuming ATP to preserve PMF)" : "");
    bm.textContent = main;
    el("cp-respiban-sub").textContent = sub;
    const lamp = el("cp-mqlamp");
    if (lamp) { const mqOn = Math.abs(F.NADH17pp || 0) > 0.01 || Math.abs(F.TMAOR1pp || 0) > 0.01 || Math.abs(F.NO3R2pp || 0) > 0.01;
      lamp.setAttribute("fill", mqOn ? "#5a8f3a" : "#dfe8df"); }
    [["no3", COND.o2 === "anoxic" && COND.ea === "no3"], ["tmao", COND.o2 === "anoxic" && COND.ea === "tmao"]].forEach(a => {
      const b = el("cp-ea-" + a[0]); if (b) b.style.opacity = a[1] ? 1 : (COND.o2 === "anoxic" ? 0.55 : 0.3);
    });
  }

  function toggleTile(rid, opts) {
    const V = T[CPX.curView()]; if (!V) return;
    const e = V.edges.find(x => x.rid === rid) || (V.rails || []).find(x => x.rid === rid);
    const on = !KO.has(rid);
    on ? KO.add(rid) : KO.delete(rid);
    document.querySelectorAll('#cp-cellmap [data-rid="' + rid + '"]').forEach(n => n.classList.toggle("ko", KO.has(rid)));
    setLastAct(e ? e.g : rid, on, rid && !rid.startsWith("_t") ? rid : null);   // 分层图点击同属反应步 KO；_t* 伪 rid 仅绘图→按基因级措辞
    syncHash();   // KO 集进深链
    if (opts && opts.defer) return;   // URL 恢复批量回填：只改内存/DOM,调用方末尾统一 load
    loadTile(V.id);
  }

  // —— 注册 + rid 属主（chat showOnMap 优先路由到属主视图；先注册者得）——
  Object.keys(T).forEach(k => {
    window.CPVIEWS[k] = {
      render: function (v) { renderTile(v || k); },
      load: function () { loadTile(k); },
      reload: function () { loadTile(k); },
      reset: function () { loadTile(k); },
      stop: function () { stopTileParticles(); },
      resume: function () { if (_LASTD) syncTileParticles(_LASTD.V, (_LASTD.d && _LASTD.d.fluxes) || {}); },   // B7: 暂停后从上次回包重播粒子（不重拉数据）
      toggle: function (rid) { toggleTile(rid); },
      onMedium: function () { BASE_TILES = {}; }
    };
    const rids = tileRids(T[k]).filter(r => (T[k].probes || []).indexOf(r) < 0);
    rids.forEach(r => { if (!CPX.RID_OWNER) CPX.RID_OWNER = {}; if (!CPX.RID_OWNER[r]) CPX.RID_OWNER[r] = k; });
    // tile 独有基因名(pck/glgC/…)也补进共享 _G2RID —— chat 跳转与 _isEss 兜底才能解析（ic 基因先占）
    T[k].edges.forEach(e => { if (e.g && !e.rid.startsWith("_t") && CPX._G2RID && !CPX._G2RID[e.g]) CPX._G2RID[e.g] = e.rid; });
    // 反表 _RID2G（rid→酶名）：分层图也按 rid 存 KO，摘要需翻回酶名（ic 先占的 rid 保持 ic 命名）
    T[k].edges.forEach(e => { if (e.g && !e.rid.startsWith("_t") && CPX._RID2G && !CPX._RID2G[e.rid]) CPX._RID2G[e.rid] = e.g; });
    (T[k].rails || []).forEach(r => { if (r.g && CPX._RID2G && !CPX._RID2G[r.rid]) CPX._RID2G[r.rid] = r.g; });
    if (!CPX.TDESC) CPX.TDESC = {};
    Object.assign(CPX.TDESC, T[k].desc || {});   // 中文酶名表 → 核心 updateGrowth 叙述行
  });
  window.CP.toggleFluxNums = function () {   // 工具栏「数值」开关
    fluxNums = !fluxNums;
    const V = T[CPX.curView()];
    if (V) updateFluxLabels(V, (_LASTD && _LASTD.d.fluxes) || {});
    const b = el("cp-fluxtoggle"); if (b) b.classList.toggle("on", fluxNums);
  };
  window.CPX.resetFluxNums = function () {   // 核心切视图时调（B7/F1-09）：开关状态不静默带进下一个分层图（默认开）
    fluxNums = true;
    const b = el("cp-fluxtoggle"); if (b) b.classList.add("on");
  };

})();
