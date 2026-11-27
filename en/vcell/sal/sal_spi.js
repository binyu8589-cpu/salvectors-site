/* sal_spi.js — 💉 药物递送视图（spi 视图, W3 装置解剖 + W6 工程菌株载药六步 + W7 PRO/EU 切换与机制通路）。
 * 对标 E. coli 鞭毛装置视图（flag_view.js 模式）：静态解剖+机制图，无代谢通量（无 load）。
 * 上半 = SPI-1(侵袭)/SPI-2(胞内生存) T3SS 双注射装置——E. coli 没有这套装置，
 * 沙门氏菌属的标志性毒力岛，共 111 个 regime-C 无 ortholog 基因的主体。
 * 中带 = 工程菌株载药六步切面场景，PRO/EU 双系统可切换（W7）：
 *   PRO 原核（方案 A = LLO 破膜 + DTA 锁核糖体；重绘自公司 BP 2025-08 p27）
 *   EU  真核（方案 B = LLO + 质粒 DNA + RNAP mRNA 胞质表达 GSDMD-N 焦亡；重绘自 BP p24/p59）
 * 下带 = 宿主侧杀伤机制通路（W7）：DTA→EF2→蛋白合成抑制→核毒性应激/线粒体损伤→GSDME 焦亡 +
 *   TLR4/TLR5/TLR2(旁路)→MYD88→NF-κB 免疫激活 + NAIP·NLRC4 炎症小体→Caspase-1 + CTL Granzyme B 汇入
 *   （重绘自 BP p49 人体 IIT RNA-seq 机制图;S1b 补 TLR4/TLR5/炎症小体主轴——BP 原图只有 TLR2 一臂）。
 *   对外文案用中性「方案 A/方案 B」指代载药系统（PRO/EU 表达系统;内部管线代号不进公开面）。
 * SPI 基因与工程载荷(LLO/DTA)全不在 STM_v1_0（GEM KO 无意义）→
 * 基因点击 jumpEsm 跳 W2 ESM 卡；机制带成员为宿主(肿瘤细胞)侧基因——只做 tooltip 不跳 ESM。 */
(function () {
  "use strict";
  const { el, svgEl, esc, apiFetch, _mkDefs, spiTip, _spiTipHtml, tip, moveTip, hideTip, focusable, jumpEsm, syncHash } = window.SCPX;

  // 当前载药系统场景："pro" | "eu"（SVG chip 切换后整图重绘）
  let _mode = "pro";
  let _INF = null;      // W15 感染状态机响应缓存(确定性输出,一次取回后零请求重绘)
  let _INF_BAD = false; // 取数失败标记(避免反复请求)
  let _INF_TRIES = 0;

  // 异步取感染状态机 → 数据到达时若仍在本视图,填充 g#sp-inf(视图已切换则静默丢弃)。
  // 冷服务器上 MISS 会排队等计算锁(可能拿到"计算忙"的 {ok:false})→ 有限重试,不永久弃画。
  function ensureInf() {
    if (_INF || _INF_BAD) { drawInf(); return; }
    const m = document.cookie.match(/(?:^|; )vcell_token=([^;]*)/);
    const tok = m ? decodeURIComponent(m[1]) : "";
    apiFetch("/sal/api/infection", { headers: { "X-Auth-Token": tok } })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((j) => {
        if (!j || j.ok === false || !j.data || !j.data.available) throw new Error("unavailable");
        _INF = j.data; drawInf();
      })
      .catch(() => {
        // P4a 复核: 快照态的合成缺(漏斗确定性 404——构建子集未含 infection 时必同果)不空转
        // 3 轮重试,直接落 _INF_BAD 降级注记;live/offline 的「计算忙」排队重试路径不变。
        if (window.CMCORE && CMCORE.snapState && CMCORE.snapState() === "snapshot") {
          _INF_BAD = true; drawInf();
          return;
        }
        if (++_INF_TRIES <= 3) setTimeout(ensureInf, 4000 * _INF_TRIES);
        else { _INF_BAD = true; drawInf(); }
      });
  }

  function drawInf() {
    const host = document.getElementById("cp-cellmap");
    if (!host) return;
    const g = host.querySelector("g#sp-inf");
    const miss = host.querySelector("text#sp-inf-miss");
    if (!g) return;                                   // 视图已切走(或首次 render 尚未建组)
    while (g.firstChild) g.removeChild(g.firstChild);
    if (!_INF) {                                      // 失败 → 显示缺数提示
      if (miss) miss.style.display = "";
      return;
    }
    if (miss) miss.style.display = "none";
    const d = _INF;
    const TX0 = 60, TX1 = 1000, TMAX = 336, PY0 = 1980, PY1 = 2032, VMIN = 3e5, VMAX = 1e7;
    const tx = (h) => TX0 + Math.log10(h) / Math.log10(TMAX) * (TX1 - TX0);
    const vy = (v) => PY1 - (Math.log10(Math.max(v, VMIN)) - Math.log10(VMIN))
      / (Math.log10(VMAX) - Math.log10(VMIN)) * (PY1 - PY0);
    const NS = "http://www.w3.org/2000/svg";
    const add = (name, attrs, txt) => {
      const e = document.createElementNS(NS, name);
      for (const k in attrs) e.setAttribute(k, attrs[k]);
      if (txt != null) e.textContent = txt;
      g.appendChild(e); return e;
    };
    // 值轴(载量 log) + 刻度
    [["10⁵", 1e5], ["10⁶", 1e6], ["10⁷", 1e7]].forEach(([lab, v]) => {
      add("line", { x1: TX0, y1: vy(v).toFixed(1), x2: TX1, y2: vy(v).toFixed(1), stroke: "#eef0f2", "stroke-width": 1 });
      add("text", { x: TX0 - 5, y: (vy(v) + 3).toFixed(1), "text-anchor": "end", "font-size": 7.5, fill: "#55606e" }, lab);
    });
    // 状态窗底色 + 标签(tooltip = 该状态的 GEM μ 与 SalCom 程序中位)
    const SWTCH = { systemic: "#e8ecef", colonize: "rgba(179,58,46,0.07)", scv: "rgba(122,59,156,0.09)" };
    d.states.forEach((st) => {
      const h0 = Math.max(st.window[0], 1.0), h1 = st.window[1];
      add("rect", { x: tx(h0).toFixed(1), y: PY0, width: (tx(h1) - tx(h0)).toFixed(1), height: PY1 - PY0, fill: SWTCH[st.key] || "#eee" });
      const muBits = (st.salcom && st.salcom.programs
        ? Object.values(st.salcom.programs).map((p) => `${p.zh}@${p.cond}=${p.median_tpm != null ? p.median_tpm + " TPM" : "—"}`).join(" · ")
        : "");
      const tipHtml = `<b>${esc(st.zh)} (${st.window[0]}–${st.window[1]} h, MC sampling window)</b><br>` +
        `<span class='rx'>μ = ${st.mu} /h</span> · ${esc(st.gem_medium)}${st.mu_eff_note ? "<br>" + esc(st.mu_eff_note) : ""}` +
        `<br><span style='color:#6b6b6b'>SalCom program activity (database): ${esc(muBits)}</span>`;
      const r = add("rect", { x: tx(h0).toFixed(1), y: PY0, width: (tx(h1) - tx(h0)).toFixed(1), height: PY1 - PY0, fill: "transparent", style: "cursor:help" });
      r.addEventListener("mouseenter", (ev) => tip(ev, tipHtml));
      r.addEventListener("mousemove", moveTip); r.addEventListener("mouseleave", hideTip);
      add("text", { x: (tx(h0) + 4).toFixed(1), y: PY0 + 13, "font-size": 6.6, fill: "#6d7873" }, st.zh);
    });
    // MC 带(P5→P95) + P50 线(log 轴跳过 t=0 点——log10(0)=-Inf)
    const idx = d.t.map((h, i) => i).filter((i) => d.t[i] > 0);
    const path = (arr) => idx.map((i, k) => (k ? "L" : "M") + tx(d.t[i]).toFixed(1) + " " + vy(arr[i]).toFixed(1) + " ").join("");
    const rev = idx.slice().reverse();
    add("path", { d: path(d.b_tum.p95) + rev.map((i) => "L" + tx(d.t[i]).toFixed(1) + " " + vy(d.b_tum.p5[i]).toFixed(1) + " ").join("") + "Z", fill: "rgba(58,124,165,0.16)", stroke: "none" });
    add("path", { d: path(d.b_tum.p50), fill: "none", stroke: "#1f4e66", "stroke-width": 1.8 });
    // 实测锚点(红空心圆,D2=定标/D7·D14=留出检验)
    d.anchors.forEach((a) => {
      const c = add("circle", { cx: tx(a.h).toFixed(1), cy: vy(a.measured).toFixed(1), r: 3, fill: "#fff", stroke: "#b03a2e", "stroke-width": 1.4, style: "cursor:help" });
      const dev = a.fold_dev != null ? `×${a.fold_dev}` : "—";
      c.appendChild(document.createElementNS(NS, "title")).textContent =
        `${a.label}: measured ${a.measured.toExponential(1)} copies/g · model P50 ${(+a.model_p50).toExponential(1)}(residual ${dev})[${a.role === "calibration" ? "calibration point" : "held-out test"}]`;
    });
    add("text", { x: TX1 + 6, y: (PY0 + 8).toFixed(1), "font-size": 7, fill: "#55606e" }, "copies/g");
    add("text", { x: TX0 + 6, y: PY1 + 12, "font-size": 7.4, fill: "#55606e" },
      "P50 line = three-compartment ODE × GEM µ × SalCom program activity · band = parameter Monte-Carlo (200 draws, fixed seed) · red circles = measured anchors (D2 calibration / D7·D14 held-out tests) · directional prediction, wet-lab validation needed");
  }

  function render() {
    const svg = el("cp-cellmap"); svg.innerHTML = "";
    svg.style.aspectRatio = "";
    svg.setAttribute("viewBox", "0 0 1040 2052");   // W8: +200 = 底部体外入侵验证条; W10b: 源图 +78; W13: +64 = 治疗时程条; W15: +100 = 感染状态机模型曲线
    svg.appendChild(_mkDefs());
    const B = svgEl("g", { id: "cp-cellbg" }); svg.appendChild(B);
    const E = svgEl("g", { id: "cp-spiedges" }); svg.appendChild(E);
    const D = svgEl("g", { id: "cp-spidecor" }); svg.appendChild(D);
    const ms = el("cp-mapstats"); if (ms) ms.innerHTML = "";
    const kp = el("cp-kpis"); if (kp) kp.innerHTML = '<div class="cp-kpi cp-kpi-note">Drug-delivery anatomy (SPI-1/2 apparatus + engineered-strain payload PRO/EU switching + host-side mechanism pathways + infection state-machine model curves) · no metabolic flux · click a gene for ESM</div>';

    const gl = (x, y, g, anc, sz) => {
      const t = svgEl("text", { x, y, "text-anchor": anc || "middle", class: "glabel", "font-size": sz || 9, id: "sp_" + g });
      t.style.cursor = "pointer"; t.textContent = g;
      t.addEventListener("mouseenter", (ev) => spiTip(ev, g));
      t.addEventListener("mousemove", moveTip); t.addEventListener("mouseleave", hideTip);
      focusable(t, g + " — SPI injection apparatus / payload gene (check ESM protein essentiality)", () => jumpEsm(g), () => _spiTipHtml(g));
      D.appendChild(t);
      return t;
    };
    const sl = (x, y, txt, anc, col, sz) => {
      const t = svgEl("text", { x, y, "text-anchor": anc || "middle", fill: col || "#5a635c", "font-size": sz || 8 });
      t.textContent = txt; D.appendChild(t);
    };
    const arrow = (d, col, dash) => E.appendChild(svgEl("path", { d, fill: "none", stroke: col || "#7a8580", "stroke-width": 1.5, "stroke-dasharray": dash || "", "marker-end": "url(#cparrow)" }));
    const box = (x, y, w, h, col, fill) => B.appendChild(svgEl("rect", { x, y, width: w, height: h, rx: 6, fill: fill || "#eef3ef", stroke: col || "#3a9c84", "stroke-width": 1.3, opacity: 0.55 }));

    const ti = svgEl("text", { x: 16, y: 17, fill: "#a35242", "font-size": 10.5, "font-weight": 500 });
    ti.textContent = "Salmonella-specific · drug delivery — the SPI-1/SPI-2 dual T3SS injection apparatus (top) × how the engineered-strain oncolytic vector delivers its payload (middle band) × host-side killing mechanisms (bottom band)";
    D.appendChild(ti);

    // ============ 左半：SPI-1 ============
    sl(250, 44, "SPI-1 · invasion (intestinal epithelial cells)", "middle", "#a35242", 10);
    // 三层膜
    [["outer membrane OM", 300, "#2a7f62"], ["peptidoglycan PG", 322, "#c9a028"], ["host cell membrane", 388, "#7a3b9c"]].forEach(b => {
      B.appendChild(svgEl("rect", { x: 60, y: b[1] - 5, width: 380, height: 10, rx: 2, fill: "#eef3ef", stroke: b[2], "stroke-width": 1.4 }));
      const t = svgEl("text", { x: 483, y: b[1] + 3, fill: b[2], "font-size": 8, "font-weight": 500, "text-anchor": "end" });   // 483≠448:端标注全让到条右缘(x440)外,不再被缘线切字
      t.textContent = b[0]; B.appendChild(t);
    });
    // 菌体侧基座 + 针 + 转位子（穿宿主膜）
    E.appendChild(svgEl("ellipse", { cx: 170, cy: 336, rx: 40, ry: 10, fill: "#eef3ef", stroke: "#3a9c84", "stroke-width": 2 }));   // PrgH/K/L 内膜基座
    E.appendChild(svgEl("ellipse", { cx: 170, cy: 312, rx: 16, ry: 8, fill: "#eef3ef", stroke: "#3a9c84", "stroke-width": 1.8 }));  // PrgK 内环
    E.appendChild(svgEl("line", { x1: 170, y1: 300, x2: 170, y2: 230, stroke: "#6b7670", "stroke-width": 5, "stroke-linecap": "round" })); // 针杆
    E.appendChild(svgEl("path", { d: "M170 230 L170 206", stroke: "#6b7670", "stroke-width": 2.4, "stroke-linecap": "round" }));    // 针尖段
    E.appendChild(svgEl("ellipse", { cx: 170, cy: 300, rx: 26, ry: 6, fill: "#e2e8e4", stroke: "#9aa6a0", "stroke-width": 1.6 }));  // InvG OM secretin
    E.appendChild(svgEl("ellipse", { cx: 170, cy: 366, rx: 22, ry: 7, fill: "#f3e6f2", stroke: "#7a3b9c", "stroke-width": 1.6 }));  // SipB/C 宿主膜孔
    E.appendChild(svgEl("circle", { cx: 170, cy: 200, r: 5, fill: "#f3e6f2", stroke: "#7a3b9c", "stroke-width": 1.4 }));            // 尖端复合体
    gl(226, 312, "prgH prgK", "start"); sl(226, 342, "inner-membrane basal ring", "start");   // 342=PG 条(y315-327)下方、基座椭圆右侧空带——323 时压 PG 条
    gl(262, 290, "invG", "start"); sl(262, 279, "outer-membrane secretin", "start");   // 上移 10px:invG 原位 y300 压 OM 条
    gl(120, 262, "prgI", "end"); sl(120, 251, "needle·~80 nm", "end");
    gl(120, 240, "prgJ", "end"); sl(64, 240, "inner rod · needle-base junction", "end");   // LT2 注记无 prgL(ESM 不可解析)→ 改针-基座接头的公认结构 prgJ(可解析·轨道有)
    gl(120, 196, "sipD", "end"); sl(64, 196, "needle-tip switch", "end");
    gl(240, 366, "sipB sipC", "start"); sl(240, 355, "translocon pore · host membrane", "start");
    gl(170, 424, "invC", "middle"); sl(170, 435, "type III export ATPase", "middle");
    gl(248, 412, "sicA", "start"); sl(248, 423, "export chaperone", "start");
    // 效应蛋白（宿主胞质方向,右下）
    sl(320, 424, "effector proteins → host cytosol", "start", "#7a3b9c");
    gl(320, 444, "sopE", "start"); gl(368, 444, "sopE2", "start"); gl(420, 444, "sipA", "start"); gl(468, 444, "sptP", "start");
    sl(320, 456, "GEF Rac/Cdc42↑", "start", "#5a635c"); sl(400, 456, "actin remodeling → membrane-ruffling uptake", "start", "#5a635c");
    arrow("M170 373 L170 416", "#7a8580");
    // SPI-1 调控级联（左上）
    box(16, 56, 340, 118, "#a35242", "#fdf5f2");   // 48→16/300→340:类3 说明行加宽后不溢出盒
    sl(198, 72, "regulation cascade (environmental signals: low oxygen · high osmolarity · bile-salt removal → induction)", "middle", "#a35242", 8.5);   // 三个信号并列;胆盐存在时是抑制(Eade 2016 destabilize HilD)
    gl(86, 96, "hilD", "end"); gl(142, 96, "hilC", "middle"); gl(198, 96, "rtsA", "start");
    sl(142, 108, "three activators in mutual feedback", "middle", "#5a635c");
    arrow("M142 114 L142 130", "#a35242");
    gl(120, 142, "hilA", "end"); sl(154, 142, "class 2 master activation", "start", "#5a635c");
    arrow("M142 148 L142 162", "#a35242");
    sl(142, 172, "invF·sicA → class-3 effector genes (effector transcription; needle/apparatus/translocon pore belong to class 2)", "middle", "#5a635c");   // 针(PrgI)是 HilA 直控的类2 装置基因,旧文「类3(针/转位/效应)」划错层

    // ============ 右半：SPI-2 ============
    sl(790, 44, "SPI-2 · intracellular survival (inside the macrophage SCV)", "middle", "#7a3b9c", 10);
    // SCV 囊泡（大椭圆）包住小菌体
    E.appendChild(svgEl("ellipse", { cx: 790, cy: 300, rx: 235, ry: 165, fill: "#f7f0f6", stroke: "#7a3b9c", "stroke-width": 1.8, "stroke-dasharray": "7 5" }));
    sl(790, 146, "SCV · Salmonella-containing vacuole (acid pH≈4.5)", "middle", "#7a3b9c");   // 缩短+上移:原 152 全文两端压椭圆虚线(Mg²⁺ 限制见下方级联盒)
    // 菌体（小杆菌）
    B.appendChild(svgEl("rect", { x: 610, y: 250, width: 150, height: 74, rx: 34, fill: "#fdfefb", stroke: "#2a7f62", "stroke-width": 1.8 }));
    sl(650, 268, "bacterium (inside the SCV)", "middle", "#2a7f62");   // 左移让开 SPI-2 针线(x700 竖穿,原 x685 被穿字);SPI-2 阶段菌居 SCV(入胞质仅属方案 A(PRO) ④ LLO 裂解后)——旧文「胞质内」与本图底注自相矛盾
    [["inner membrane IM", 300, "#2a7f62"]].forEach(b => {
      B.appendChild(svgEl("rect", { x: 620, y: b[1] - 4, width: 130, height: 8, rx: 2, fill: "#eef3ef", stroke: b[2], "stroke-width": 1.2 }));
    });
    // SPI-2 装置：IM 基座 → 菌体外 → 穿 SCV 膜 → 效应蛋白进宿主胞质
    E.appendChild(svgEl("ellipse", { cx: 700, cy: 300, rx: 30, ry: 9, fill: "#eef3ef", stroke: "#3a9c84", "stroke-width": 1.8 }));    // Ssa 基座
    E.appendChild(svgEl("line", { x1: 700, y1: 292, x2: 700, y2: 240, stroke: "#6b7670", "stroke-width": 4.4, "stroke-linecap": "round" }));
    E.appendChild(svgEl("path", { d: "M700 240 L700 196 L780 178", fill: "none", stroke: "#6b7670", "stroke-width": 3.6, "stroke-linecap": "round" }));  // 长针穿 SCV 膜
    E.appendChild(svgEl("ellipse", { cx: 786, cy: 176, rx: 20, ry: 7, fill: "#f3e6f2", stroke: "#7a3b9c", "stroke-width": 1.6 }));   // SseC/D 宿主膜孔
    gl(752, 296, "ssaC", "start"); sl(752, 285, "secretin", "start");
    gl(650, 232, "ssaG", "end"); sl(650, 221, "needle", "end");
    gl(636, 200, "sseB", "end"); sl(600, 192, "tip", "end");
    gl(838, 176, "sseC sseD", "start"); sl(838, 165, "translocon pore · SCV membrane", "start");
    gl(700, 322, "ssaN", "middle"); sl(700, 334, "export ATPase", "middle");
    // SPI-2 效应（宿主胞质,SCV 外右上）
    sl(830, 210, "effector proteins", "start", "#7a3b9c");
    gl(830, 228, "sseJ", "start"); gl(884, 228, "sifA", "start"); gl(830, 246, "spiC", "start"); gl(884, 246, "sspH1", "start");
    sl(830, 258, "phospholipase/SIF filaments · maintain the SCV membrane", "start", "#5a635c");
    arrow("M780 176 L826 220", "#7a8580", "3 3");
    // SPI-2 调控级联（右下：SCV 酸 pH 信号）
    // 盒改不透明+后绘(E 组,画在 SCV 椭圆之后)——半透明盒(旧 box,B 组先绘)会被椭圆下弧虚线横穿
    E.appendChild(svgEl("rect", { x: 600, y: 404, width: 388, height: 118, rx: 6, fill: "#f7f0f6", stroke: "#7a3b9c", "stroke-width": 1.3 }));
    sl(794, 420, "regulation cascade (SCV signals: acid pH↓ · Mg²⁺ limitation)", "middle", "#7a3b9c", 8.5);
    gl(662, 444, "phoQ", "end"); sl(700, 444, "senses acid/Mg²⁺", "start", "#5a635c"); gl(756, 444, "phoP", "start");
    sl(756, 456, "master switch of intracellular survival", "middle", "#5a635c");
    gl(662, 478, "mgtA mgtC", "end"); sl(740, 478, "Mg²⁺ uptake/survival", "start", "#5a635c");
    arrow("M796 450 L796 464", "#7a3b9c");
    gl(830, 478, "ssrA ssrB", "start"); sl(830, 490, "two-component · class-3 master switch (the whole SPI-2 set)", "start", "#5a635c");
    sl(600, 510, "The bacterium replicates inside the SCV: SPI-2 effectors remodel the vacuole membrane (avoiding lysosomal fusion) — the molecular basis of the intracellular lifestyle.", "start", "#7a8580");

    // ============ 中带：工程菌株载药六步（PRO/EU 可切换）============
    // 场景切换 chip（SVG 按钮,点击整图重绘）
    const chip = (x, w2, key, lab, tipTxt) => {
      const on = _mode === key;
      const g = svgEl("g", { style: "cursor:pointer", id: "cp-spi-mode-" + key });
      g.appendChild(svgEl("rect", { x, y: 544, width: w2, height: 17, rx: 8.5, fill: on ? "#a35242" : "#eef4f8", stroke: on ? "#a35242" : "#b9c6cf", "stroke-width": 0.9 }));
      const t = svgEl("text", { x: x + w2 / 2, y: 556, "font-size": 8.2, "font-weight": 600, fill: on ? "#fff" : "#34433d", "text-anchor": "middle" });
      t.textContent = lab; g.appendChild(t);
      const _run = () => { if (_mode !== key) { _mode = key; render(); syncHash(); } };
      const _tipH = () => "<b>" + esc(lab) + "</b><br><span class='rx'>" + (key === "pro" ? "Engineered strain · scheme A (PRO)" : "Engineered strain · scheme B (EU)") + "</span><br><span style='color:#6b6b6b'>" + tipTxt + "</span>";
      g.addEventListener("mouseenter", (ev) => tip(ev, _tipH()));
      g.addEventListener("mousemove", moveTip); g.addEventListener("mouseleave", hideTip);
      focusable(g, "payload-system scenario switch:" + lab, _run, _tipH);
      D.appendChild(g);
    };
    chip(620, 150, "pro", "PRO prokaryotic · plan A", "the bacterium expresses/secretes the drug protein itself (LLO+DTA) · preclinical stage");
    chip(780, 150, "eu", "EU eukaryotic · plan B", "delivers plasmid DNA + RNAP mRNA; the tumor-cell cytosol makes the drug itself (GSDMD-N pyroptosis) · early development");

    // —— 小元件绘制器（Salmonella 杆菌 / LLO 马蹄 / DTA 药物蛋白 / 质粒 / RNAP mRNA / GSDMD-N）——
    // W8: 第二参数段加 anim 类（sp-bob/sp-drift,见 lab.html keyframes）——外包 g 挂类,
    // 不碰元素自身的 transform 属性（CSS transform 会覆盖 attribute transform,必须分层）。
    const _anim = (e, cls) => { if (!cls) { E.appendChild(e); return; } const g = svgEl("g", { class: cls }); g.appendChild(e); E.appendChild(g); };
    const rod = (x, y, ang, sc, anim) => {          // Salmonella 杆菌 + 周生鞭毛
      const g = svgEl("g", { transform: `translate(${x},${y}) rotate(${ang || 0}) scale(${sc || 1})` });
      g.appendChild(svgEl("rect", { x: -11, y: -3.5, width: 22, height: 7, rx: 3.5, fill: "#ef7a8f", stroke: "#c0392b", "stroke-width": 1 }));
      g.appendChild(svgEl("path", { d: "M-11 -1 C-16 -4 -19 2 -24 -1", fill: "none", stroke: "#c0392b", "stroke-width": 0.8 }));
      g.appendChild(svgEl("path", { d: "M-11 1.5 C-16 4.5 -20 -2.5 -25 1.5", fill: "none", stroke: "#c0392b", "stroke-width": 0.8 }));
      _anim(g, anim);
    };
    const llo = (x, y, rot) => { const e = svgEl("path", { d: "M-4.6 -2.2 A5.2 5.2 0 1 0 4.6 -2.2", fill: "none",
      stroke: "#6a3fa0", "stroke-width": 4.4, "stroke-linecap": "round", transform: `translate(${x},${y}) rotate(${rot || 0})`, class: "sp-llo" }); _anim(e); };   // W8: LLO 破膜孔全体呼吸脉冲
    const dta = (x, y, rot, sc, anim) => _anim(svgEl("ellipse", { cx: 0, cy: 0, rx: 6.4 * (sc || 1), ry: 3.8 * (sc || 1),
      fill: "#a8cfe8", stroke: "#5a92c0", "stroke-width": 0.9, transform: `translate(${x},${y}) rotate(${rot || 0})` }), anim);
    const plasmid = (x, y, r, anim) => _anim(svgEl("circle", { cx: x, cy: y, r: r || 4.6, fill: "none", stroke: "#2a9d8f", "stroke-width": 1.8 }), anim);
    const mrna = (x, y, anim) => _anim(svgEl("rect", { x: x - 3.4, y: y - 2.6, width: 6.8, height: 5.2, rx: 1.2, fill: "#e07b39", stroke: "#b05f22", "stroke-width": 0.7 }), anim);
    const gsdmd = (x, y) => E.appendChild(svgEl("path", { d: `M${x - 6} ${y + 4} L${x} ${y - 5} L${x + 6} ${y + 4} Z`,
      fill: "#e9c46a", stroke: "#b8860b", "stroke-width": 0.9 }));
    const badge = (x, y, txt, tipTxt) => {
      const t = svgEl("text", { x, y, fill: "#a35242", "font-size": 9, "font-weight": 700 });
      t.textContent = txt; D.appendChild(t);
      if (tipTxt) { t.style.cursor = "help";
        t.addEventListener("mouseenter", (ev) => tip(ev, tipTxt));
        t.addEventListener("mousemove", moveTip); t.addEventListener("mouseleave", hideTip); }
    };

    // 肿瘤细胞切面框架（两场景共用 y648-920）
    const cellFrame = () => {
      B.appendChild(svgEl("rect", { x: 30, y: 648, width: 980, height: 272, rx: 14, fill: "#f4faf6" }));
      B.appendChild(svgEl("line", { x1: 30, y1: 640, x2: 1010, y2: 640, stroke: "#4f6d99", "stroke-width": 2 }));
      B.appendChild(svgEl("line", { x1: 30, y1: 648, x2: 1010, y2: 648, stroke: "#a8b8d4", "stroke-width": 1.2 }));
      sl(1000, 632, "tumor cell membrane", "end", "#4f6d99", 8);   // 「细胞外」小标删:EU 图例第 5 行(GSDMD-N 端)与其同位相撞,膜线自身已可辨内外
      sl(44, 668, "cytoplasm", "start", "#9fb8ab", 7.5);
      B.appendChild(svgEl("ellipse", { cx: 150, cy: 852, rx: 92, ry: 46, fill: "none", stroke: "#9fd4c0", "stroke-width": 1.5, "stroke-dasharray": "6 4" }));
      sl(150, 850, "nucleus", "middle", "#7fbfa8", 8);
      B.appendChild(svgEl("path", { d: "M85 876 C105 866 125 886 145 876 C165 866 185 886 205 876", fill: "none", stroke: "#7fbfa8", "stroke-width": 1.4 }));
      B.appendChild(svgEl("circle", { cx: 190, cy: 706, r: 19, fill: "#fbe9ee", stroke: "#d98aa0", "stroke-width": 1.4, "stroke-dasharray": "3 2.5" }));
      E.appendChild(svgEl("circle", { cx: 184, cy: 702, r: 2, fill: "#c0392b" })); E.appendChild(svgEl("circle", { cx: 194, cy: 709, r: 1.7, fill: "#c0392b" }));
      sl(190, 742, "lysosome", "middle", "#b06a80", 7.5);
      arrow("M210 716 L268 748", "#b06a80", "4 3");
    };
    // 内吞杯 + 菌群（共用开场 ①②）—— W8: 膜外菌 bobbing + 内吞杯描边呼吸
    const uptake = () => {
      rod(255, 588, -8, 0, "sp-bob"); rod(300, 572, 12, 0, "sp-bob"); rod(350, 592, -14, 0, "sp-bob"); rod(405, 578, 6, 0, "sp-bob");
      B.appendChild(svgEl("path", { d: "M336 648 C336 704 424 704 424 648 Z", fill: "#f4faf6", stroke: "#4f6d99", "stroke-width": 1.6, class: "sp-cup" }));
      rod(380, 674, 14);
      B.appendChild(svgEl("circle", { cx: 330, cy: 782, r: 62, fill: "#fdf3f5", stroke: "#c98da8", "stroke-width": 2.4 }));
      B.appendChild(svgEl("circle", { cx: 330, cy: 782, r: 55, fill: "none", stroke: "#e5bcc9", "stroke-width": 1 }));
      rod(302, 762, -15); rod(352, 798, 20);
      sl(330, 864, "SCV, the bacteria-containing vacuole", "middle", "#8a4a5e", 8);
      llo(391, 752, -55); llo(395, 780, -90); llo(389, 808, -125);
      llo(348, 730, 150); llo(292, 822, 30);
      badge(415, 742, "③ LLO membrane lysis", "<b>③ LLO membrane lysis</b><br><span class='rx'>LLO = a Listeria O-family pore-forming toxin — activated by acid pH (pH≈4.5, the SCV)</span><br><span style='color:#6b6b6b'>Polymerizes into pores on the phagosomal/SCV membrane → the vacuole lyses, and the bacterium with its payload enters the cytosol.</span>");
      // 裂解囊泡 → 释放
      B.appendChild(svgEl("circle", { cx: 560, cy: 790, r: 62, fill: "#fdf3f5", stroke: "#c98da8", "stroke-width": 2.2, "stroke-dasharray": "40 13" }));
      arrow("M400 786 L492 790", "#8a4a5e");
      sl(560, 868, "SCV lysed by LLO · bacterium enters the cytosol", "middle", "#8a4a5e", 8);
    };
    // 循环箭头（共用结尾 ⑥）—— W8: 虚线流动动画
    const cycle = (labelX) => {
      B.appendChild(svgEl("rect", { x: 918, y: 630, width: 46, height: 24, fill: "#fff" }));
      rod(941, 643, 35);
      E.appendChild(svgEl("path", { d: "M958 655 C918 585 760 558 566 584", fill: "none", stroke: "#a35242", "stroke-width": 1.6, "stroke-dasharray": "6 5", "marker-end": "url(#cparrow)", class: "sp-cycle" }));
      badge(labelX, 612, "⑥ bacterial release → cyclic infection → tumor resolution", "<b>⑥ Cyclic amplification and tumor resolution</b><br><span class='rx'>Some bacteria are released by cell lysis/squeezing → re-infect neighboring tumor cells (in-vivo cyclic amplification)</span><br><span style='color:#6b6b6b'>Magnitude: ~10⁷ CFU/ml of live bacteria were recovered from the tumor-lysate secretions of human cases — payload delivery is still ongoing.</span>");
    };

    if (_mode === "pro") {
      /* —— PRO 原核（方案 A = LLO + DTA）· 重绘自 BP p27 —— */
      sl(16, 534, "Engineered strain · scheme A six-step payload scenario (PRO: LLO membrane lysis + diphtheria toxin DTA · colon cancer/sarcoma/triple-negative breast cancer · preclinical stage)", "start", "#a35242", 10.5);
      box(16, 558, 128, 66, "#a35242", "#fdf5f2");
      rod(38, 574, 0, 0.8); sl(56, 577, "Salmonella (engineered strain)", "start", "#4a5550", 7.5);
      llo(38, 594, 20); sl(56, 597, "LLO membrane-lysis protein", "start", "#4a5550", 7.5);
      dta(38, 612, -12, 0.9); sl(56, 615, "DTA drug protein", "start", "#4a5550", 7.5);
      cellFrame(); uptake();
      badge(440, 692, "② endocytosis → endocytic vesicle/SCV", "<b>② Endocytosis</b><br><span class='rx'>The SPI-1 needle injects SopE/SipA into the host cell → actin membrane ruffles → macropinocytic uptake</span><br><span style='color:#6b6b6b'>The FITC channel of the micrographs in the bottom band shows exactly this step's result (extracellular bacteria washed away; green dots = already invaded).</span>");
      badge(232, 622, "① colonization of hypoxic regions (O₂<1%) · invasion → inducing uptake", "<b>① Hypoxic colonization (magnitude)</b><br><span class='rx'>Selectivity: 7 days after injection, tumor:organ ~10³–10⁴× (preclinical animal-study visual readings, ± half an order of magnitude)</span><br><span style='color:#6b6b6b'>Dose: human trials used IV infusion of (1–8)×10⁸ CFU/dose; preclinical animals 2.2×10⁸ CFU/kg as a single IV push.</span><br><span style='color:#6b6b6b'>The oxygen gate — growth under hypoxia (&lt;1% O₂) vs clearance at normal O₂ — is an FNR-type switch (literature mechanism).</span>");
      rod(545, 772, 30); dta(585, 812, 15, 0, "sp-drift"); dta(538, 818, -25, 0, "sp-drift");
      dta(625, 762, 20, 0, "sp-drift"); dta(652, 744, -15, 0, "sp-drift"); rod(648, 796, -20);
      badge(618, 714, "④ into the cytosol · releasing DTA in sync", "<b>④ Release into the cytosol</b><br><span class='rx'>The SCV membrane is lysed by LLO → the bacterium enters the cytosol and DTA is released in sync with bacterial lysis/secretion</span><br><span style='color:#6b6b6b'>DTA (diphtheria toxin A chain) cannot enter cells on its own — delivery by the bacterium is the key design of this plan.</span>");
      arrow("M660 752 L722 700", "#5a92c0", "3 3");
      badge(700, 666, "⑤ DTA halts protein synthesis", "<b>⑤ Protein synthesis arrest</b><br><span class='rx'>DTA + NAD⁺ → ADP-ribosylates EF2 (elongation factor 2) → ribosomes lock up</span><br><span style='color:#6b6b6b'>A single catalytic event suffices to kill one cell — catalytic (not stoichiometric) toxicology.</span>");
      sl(700, 684, "DTA + NAD⁺ → ADP-ribose → EF2 ⊣ ribosome → protein synthesis arrest", "start", "#8a3a3a", 7.8);
      E.appendChild(svgEl("path", { d: "M700 838 C740 826 780 850 820 838 C860 826 900 850 940 838", fill: "none", stroke: "#3a3f45", "stroke-width": 1.6 }));
      sl(692, 858, "mRNA", "start", "#5a6268", 7.5);
      E.appendChild(svgEl("ellipse", { cx: 820, cy: 830, rx: 34, ry: 21, fill: "#c3cad0", stroke: "#8f9aa2", "stroke-width": 1.3 }));
      E.appendChild(svgEl("rect", { x: 805, y: 800, width: 8, height: 8, rx: 2, fill: "#8e6fae" }));
      E.appendChild(svgEl("rect", { x: 817, y: 798, width: 8, height: 8, rx: 2, fill: "#d9a03c" }));
      E.appendChild(svgEl("rect", { x: 829, y: 800, width: 8, height: 8, rx: 2, fill: "#5a92c0" }));
      dta(782, 808, -20);
      E.appendChild(svgEl("path", { d: "M790 812 L806 820 M802 814 L810 826", stroke: "#c0392b", "stroke-width": 1.4, fill: "none" }));
      sl(820, 872, "ribosomes locked up", "middle", "#5a6268", 7.5);
      arrow("M845 812 L884 758", "#c0392b");
      B.appendChild(svgEl("rect", { x: 872, y: 730, width: 86, height: 24, rx: 6, fill: "#fdecea", stroke: "#c0392b", "stroke-width": 1.3 }));
      sl(915, 746, "cell death", "middle", "#c0392b", 8.5);
      cycle(468);
    } else {
      /* —— EU 真核（方案 B = LLO + 质粒 + RNAP mRNA → 胞质表达 GSDMD-N 焦亡）· 重绘自 BP p24/p59 —— */
      sl(16, 534, "Engineered strain · scheme B six-step payload scenario (EU: GSDMD-N terminus · pyroptosis · early development)", "start", "#a35242", 10.5);
      box(16, 548, 128, 84, "#a35242", "#fdf5f2");
      rod(36, 562, 0, 0.7); sl(54, 565, "Salmonella (engineered strain)", "start", "#4a5550", 7.2);
      llo(36, 579, 20); sl(54, 582, "LLO membrane-lysis protein", "start", "#4a5550", 7.2);
      plasmid(36, 595, 4); sl(54, 598, "drug plasmid DNA", "start", "#4a5550", 7.2);
      mrna(36, 611); sl(54, 614, "RNAP helper mRNA", "start", "#4a5550", 7.2);
      gsdmd(36, 627); sl(54, 630, "GSDMD-N terminus", "start", "#4a5550", 7.2);
      cellFrame(); uptake();
      badge(440, 692, "② endocytosis → endocytic vesicle/SCV", "<b>② Endocytosis</b><br><span class='rx'>The SPI-1 needle injects SopE/SipA into the host cell → actin membrane ruffles → macropinocytic uptake</span><br><span style='color:#6b6b6b'>The FITC channel of the micrographs in the bottom band shows exactly this step's result (extracellular bacteria washed away; green dots = already invaded).</span>");
      badge(232, 622, "① colonization of hypoxic regions (O₂<1%) · invasion → inducing uptake", "<b>① Hypoxic colonization (magnitude)</b><br><span class='rx'>Selectivity: 7 days after injection, tumor:organ ~10³–10⁴× (preclinical animal-study visual readings, ± half an order of magnitude)</span><br><span style='color:#6b6b6b'>Dose: human trials used IV infusion of (1–8)×10⁸ CFU/dose; preclinical animals 2.2×10⁸ CFU/kg as a single IV push.</span><br><span style='color:#6b6b6b'>The oxygen gate — growth under hypoxia (&lt;1% O₂) vs clearance at normal O₂ — is an FNR-type switch (literature mechanism).</span>");
      // ④ 入胞质:同步释放质粒 DNA + RNAP mRNA（W8: 释放组微漂移动画）
      plasmid(545, 772, 0, "sp-drift"); plasmid(566, 788, 0, "sp-drift"); plasmid(532, 792, 0, "sp-drift"); plasmid(556, 806, 0, "sp-drift");
      mrna(588, 762, "sp-drift"); mrna(604, 780, "sp-drift"); mrna(590, 800, "sp-drift");
      rod(630, 796, -20);
      badge(614, 714, "④ into the cytosol · releasing plasmid DNA + RNAP mRNA", "<b>④ Release into the cytosol</b><br><span class='rx'>The SCV membrane is lysed by LLO → the bacterium enters the cytosol, releasing the drug plasmid DNA + RNAP helper mRNA in sync</span><br><span style='color:#6b6b6b'>Two-piece design: the mRNA is translated into RNA polymerase first, and the polymerase then transcribes the drug gene on the plasmid.</span>");
      arrow("M660 752 L722 700", "#5a92c0", "3 3");
      // ⑤ RNAP 翻译成熟 → 转录质粒 → 胞质合成 GSDMD-N(无需入核) → 膜打孔焦亡
      badge(700, 666, "⑤ cytosolic expression of the eukaryotic drug (no nuclear entry needed)", "<b>⑤ Cytosolic expression</b><br><span class='rx'>RNAP mRNA is translated first → transcribes the drug plasmid → cytosolic ribosomes produce GSDMD-N</span><br><span style='color:#6b6b6b'>The plasmid never enters the nucleus; expression loops within the cytosol — the eukaryotic drug is made by the tumor cell itself (payload scales with expression).</span>");
      sl(700, 684, "RNAP mRNA translated first → transcribes the plasmid drug gene → cytosolic ribosomes produce GSDMD-N", "start", "#8a5a22", 7.8);
      // RNAP 小工厂: 大椭圆 + 三色方块(同 PRO 核糖体画法) + 质粒模板圈
      plasmid(706, 826, 7);
      E.appendChild(svgEl("ellipse", { cx: 756, cy: 822, rx: 32, ry: 20, fill: "#c3cad0", stroke: "#8f9aa2", "stroke-width": 1.3 }));
      E.appendChild(svgEl("rect", { x: 742, y: 794, width: 8, height: 8, rx: 2, fill: "#e07b39" }));
      sl(756, 852, "RNAP + ribosomes", "middle", "#5a6268", 7.5);
      arrow("M716 822 L736 822", "#b8860b", "2 2");
      gsdmd(800, 780); gsdmd(826, 762); gsdmd(816, 800);
      sl(812, 748, "GSDMD-N terminus", "middle", "#8a6508", 7.5);
      arrow("M790 812 L804 788", "#b8860b");
      // 焦亡: 膜打孔 + 气泡渗出 + 裂解
      llo(930, 700, 100); llo(944, 726, 130); llo(922, 730, 80);
      sl(972, 716, "membrane pore", "start", "#6a3fa0", 7.5);
      E.appendChild(svgEl("circle", { cx: 946, cy: 762, r: 7, fill: "none", stroke: "#c0392b", "stroke-width": 1.2 }));
      E.appendChild(svgEl("circle", { cx: 960, cy: 786, r: 4.5, fill: "none", stroke: "#c0392b", "stroke-width": 1.1 }));
      B.appendChild(svgEl("rect", { x: 872, y: 816, width: 96, height: 24, rx: 6, fill: "#fdecea", stroke: "#c0392b", "stroke-width": 1.3 }));
      sl(920, 832, "pyroptotic lysis", "middle", "#c0392b", 8.5);
      arrow("M824 786 L866 820", "#c0392b");
      sl(560, 660, "the plasmid never enters the nucleus — expression loops within the cytosol (the RNA polymerase is translated directly and activates transcription)", "middle", "#5a635c", 7.3);
      cycle(468);
    }
    // —— 量级层(一行摘要,悬停见来源口径;数字与 ①⑥ 徽标 tooltip 一致)——
    { const mag = (x, w, lab, tipTxt) => {
        const g = svgEl("g", { style: "cursor:help" });
        g.appendChild(svgEl("rect", { x, y: 928, width: w, height: 13, rx: 6.5, fill: "#fdf5f2", stroke: "#d9a89e", "stroke-width": 0.8 }));
        const t = svgEl("text", { x: x + w / 2, y: 937.5, "font-size": 7.8, "font-weight": 600, fill: "#8a3a2e", "text-anchor": "middle" });
        t.textContent = lab; g.appendChild(t);
        g.addEventListener("mouseenter", (ev) => tip(ev, tipTxt));
        g.addEventListener("mousemove", moveTip); g.addEventListener("mouseleave", hideTip);
        D.appendChild(g);
      };
      sl(16, 924, "Magnitude:", "start", "#8a3a2e", 8);
      mag(52, 128, "dose (1–8)×10⁸ CFU/dose", "<b>Dose magnitude</b><br><span class='rx'>Human IV infusion plans: three tiers of (1–2)×10⁸ / (2–4)×10⁸ / (4–8)×10⁸ CFU/dose (intratumoral injection: (1–2)×10⁷–(1–2)×10⁸ CFU/ml/dose)</span><br><span style='color:#6b6b6b'>Preclinical animals: 2.2×10⁸ CFU/kg as a single intravenous injection.</span>");
      mag(190, 140, "selectivity 10³–10⁴× (day 7)", "<b>Selectivity magnitude</b><br><span class='rx'>7 days after injection, tumor:organ ~10³–10⁴× (preclinical animal-study visual readings, ± half an order of magnitude)</span><br><span style='color:#6b6b6b'>Data convention: preclinical animal study, magnitude-level confidence only.</span>");
      mag(340, 148, "intratumoral live bacteria ~10⁷ CFU/ml", "<b>Intratumoral live-bacteria magnitude</b><br><span class='rx'>~10⁷ CFU/ml of live bacteria recovered from the tumor-lysate secretions of human cases (counted on identification media)</span><br><span style='color:#6b6b6b'>That is the step-⑥ cyclic amplification phase; payload delivery is still ongoing.</span>");
    }
    sl(16, 950, "Schematic scenario (not a flux map) · hypoxic colonization = oxygen-dependent targeting of the engineered strain · LLO/DTA/plasmid are engineering elements, outside STM_v1_0",
      "start", "#5a635c", 8);

    // ============ 下带：宿主侧杀伤机制通路（W7 · 重绘自公司 BP p49；S1b 补宿主识别主轴）============
    // 语义:菌入 SCV → LLO 破膜释 DTA → EF2 ADP-核糖化 → 蛋白合成抑制 →
    //   ①核毒性应激 ZAKα→p38/JNK→IL-1β/IL-18  ②线粒体损伤 BAX/BAK1/VDAC1/CYCS→Caspase-3 → GSDME↑ → 焦亡;
    //   识别主轴 TLR4(LPS)/TLR5(鞭毛蛋白)/TLR2(脂蛋白·旁路)→MYD88→IRAK1/4·TRAF6→NF-κB→促炎基因→巨噬激活;
    //   NAIP·NLRC4 炎症小体(胞质鞭毛蛋白/T3SS 针蛋白)→Caspase-1→IL-1β/IL-18+GSDMD 焦亡; CTL Granzyme B → GSDME。
    // 成员为宿主(肿瘤细胞)侧基因/通路蛋白——不在 STM_v1_0,不做 ESM 跳转,只 tooltip。
    const hgene = (x, y, w2, txt, up, tipTxt, h) => {   // 宿主侧基因盒(up=↑上调红标)
      const g = svgEl("g", { style: "cursor:help" });
      const hh = h || 20;
      g.appendChild(svgEl("rect", { x, y, width: w2, height: hh, rx: 5, fill: "#eef2f7", stroke: "#5a92c0", "stroke-width": 1 }));
      const t = svgEl("text", { x: x + w2 / 2, y: y + hh / 2 + 3.2, "font-size": 7.6, "font-weight": 600, fill: "#2c3e50", "text-anchor": "middle" });
      t.textContent = txt + (up ? " ↑" : ""); g.appendChild(t);
      if (up) t.setAttribute("fill", "#c0392b");
      g.addEventListener("mouseenter", (ev) => tip(ev, "<b>" + esc(txt) + "</b>" + (up ? "(up-regulated during in-vivo infection)" : "") + "<br><span style='color:#6b6b6b'>" + tipTxt + "</span>"));
      g.addEventListener("mousemove", moveTip); g.addEventListener("mouseleave", hideTip);
      E.appendChild(g);
      return g;
    };
    const hlab = (x, y, txt, col, sz, anc) => sl(x, y, txt, anc || "middle", col || "#5a6b6b", sz || 7.8);

    sl(16, 968, "Host-side killing mechanisms — DTA halts protein synthesis → pyroptosis + immune activation (from transcriptomic mechanism analysis of infected tumor cells · academic redraw)", "start", "#a35242", 10.5);
    // 肿瘤细胞框
    B.appendChild(svgEl("rect", { x: 30, y: 990, width: 980, height: 556, rx: 14, fill: "#f4faf6" }));
    B.appendChild(svgEl("line", { x1: 30, y1: 982, x2: 1010, y2: 982, stroke: "#4f6d99", "stroke-width": 2 }));
    B.appendChild(svgEl("line", { x1: 30, y1: 990, x2: 1010, y2: 990, stroke: "#a8b8d4", "stroke-width": 1.2 }));
    sl(1000, 974, "tumor cell membrane", "end", "#4f6d99", 8); sl(36, 1002, "extracellular", "start", "#5a635c", 7.5);
    hlab(48, 1014, "cytosol", "#9fb8ab", 7.5, "start");
    // 细胞核(右上)
    B.appendChild(svgEl("circle", { cx: 905, cy: 1118, r: 62, fill: "#f7f0f6", stroke: "#7a3b9c", "stroke-width": 1.5, "stroke-dasharray": "6 4" }));
    hlab(905, 1108, "nucleus", "#7a3b9c", 9);
    hlab(905, 1124, "pro-inflammatory gene transcription", "#7a3b9c", 7.4);
    hlab(905, 1138, "(driven by NF-κB)", "#5a635c", 6.8);
    // 左:SCV(含菌+DTA) + LLO 孔
    E.appendChild(svgEl("circle", { cx: 208, cy: 1146, r: 56, fill: "#fdf3f5", stroke: "#c98da8", "stroke-width": 2 }));
    rod(190, 1130, -14, 0.9); rod(228, 1162, 18, 0.9);
    dta(196, 1168, 10, 0.9); dta(222, 1134, -18, 0.9); dta(210, 1150, 0, 0.9);
    llo(258, 1122, -60); llo(262, 1150, -90); llo(256, 1178, -120);
    hlab(208, 1222, "SCV · LLO membrane lysis", "#8a4a5e", 7.6);
    // 菌(胞质,已逃逸) + 标注
    rod(92, 1268, 22, 1.15);
    hlab(96, 1300, "bacterium enters the cytosol", "#c0392b", 7.6);
    // 宿主识别区(F4-02 体检补全): 膜上三受体 TLR4(LPS)/TLR5(鞭毛蛋白)/TLR2(脂蛋白·旁路)
    // → 胞质适配子 MYD88 → IRAK 级联 → NF-κB;另有 NAIP·NLRC4 炎症小体主轴(胞质感应
    // 鞭毛蛋白/T3SS 针蛋白 → Caspase-1 → IL-1β/IL-18 成熟 + GSDMD 焦亡)——沙门先天
    // 识别的教科书主轴,TLR2 不再是唯一画出的识别方式。TRIF(TLR4 内体支→IRF3/IFN)
    // 走 TLR4 tooltip 注记不另画盒;文献锚(Broz & Dixit 2016 炎症小体 / Miao 2010
    // NLRC4 感应 T3SS 针蛋白 / Zhao 2016 NAIP 配体特异性)只留本注释,UI 只写公认机制。
    const fork = (cx) => E.appendChild(svgEl("path", { d: "M" + cx + " 996 L" + cx + " 988 M" + (cx - 6) + " 991 L" + cx + " 983 L" + (cx + 6) + " 991 M" + (cx - 9) + " 994 L" + (cx - 15) + " 987 M" + (cx + 9) + " 994 L" + (cx + 15) + " 987", stroke: "#5a92c0", "stroke-width": 1.3, fill: "none" }));   // 叉落位膜带(y982-990)内——原 y966-986 压机制带标题的教训
    fork(114); fork(174); fork(243);
    hgene(88, 998, 52, "TLR4", false, "LPS (lipopolysaccharide) receptor — the classic recognition axis for bacterial outer-membrane LPS; converges into the pro-inflammatory program through the dual adaptors MYD88 (cytosolic branch) and TRIF (endosomal branch → IRF3/IFN)");
    hgene(148, 998, 52, "TLR5", false, "flagellin (FliC) receptor — the motility element of Salmonella's peritrichous flagella is its ligand; converges into NF-κB via MYD88");
    hgene(208, 998, 70, "TLR2·bypass", true, "bypass recognition (main axis = TLR4/TLR5): bacterial lipoproteins → MYD88 → NF-κB, reinforcing the main-axis signal");
    arrow("M235 1098 C320 1068 304 1032 268 1020", "#5a92c0", "3 3");   // SCV 菌脂蛋白 → TLR2(曲线绕 MYD88 盒右侧:直走廊被 TLR2/MYD88 两盒夹死,采样距盒 ≥9px)
    hlab(306, 1072, "lipoproteins", "#5a92c0", 7, "middle");
    hgene(206, 1050, 66, "MYD88", false, "cytosolic adaptor downstream of TLR/IL-1R (three receptors converge)");   // 适配子本在胞质:放膜下更准,也给三受体汇流留线位
    arrow("M258 1018 L258 1048", "#5a92c0");                     // TLR2 → MYD88(垂直短线)
    arrow("M178 1018 C192 1040 204 1050 204 1056", "#5a92c0");   // TLR5 → MYD88
    arrow("M118 1018 C130 1046 160 1066 204 1068", "#5a92c0");   // TLR4 → MYD88
    hgene(376, 998, 132, "IRAK1·IRAK4·TRAF6", true, "TLR/IL-1R kinase cascade (strongly up-regulated during in-vivo infection)");
    arrow("M272 1054 C320 1046 352 1020 374 1008", "#5a92c0");   // MYD88 → IRAK
    hgene(520, 998, 64, "NF-κB", true, "master pro-inflammatory transcription factor");
    arrow("M508 1008 L518 1008", "#5a92c0");
    arrow("M584 1000 C680 962 800 986 862 1082", "#7a3b9c", "4 3");
    // —— NAIP·NLRC4 炎症小体主轴(胞质感应:逃逸菌的鞭毛蛋白/T3SS 针蛋白 PrgJ) ——
    arrow("M106 1262 C300 1240 480 1210 598 1106", "#5a92c0", "3 3");   // 胞质菌 → 炎症小体(虚线=感应而非酶促)
    hlab(280, 1256, "flagellin · T3SS needle protein (sensed inside the cytosol)", "#6b6b6b", 7, "start");
    hgene(600, 1090, 150, "NAIP·NLRC4 inflammasome", false, "cytosolic sensors: NAIP recognizes the T3SS needle protein (PrgJ) and flagellin; NLRC4 assembles the inflammasome — the host's direct surveillance of SPI-1/SPI-2 apparatus", 22);
    hgene(620, 1126, 110, "Caspase-1", false, "inflammasome caspase — cleaves IL-1β/IL-18 precursors to maturity and cuts GSDMD to form pores");
    arrow("M675 1112 L675 1124", "#c0392b");
    arrow("M700 1128 C770 1104 830 1078 862 1062", "#c0392b");          // → IL-1β·IL-18 成熟释放
    arrow("M690 1146 C750 1186 816 1232 832 1282", "#c0392b", "4 3");   // → GSDMD 焦亡支(虚线=与既有 GSDME 支区分;控制点右移避开 Caspase-3 盒角)
    hlab(782, 1196, "GSDMD", "#a35242", 6.8, "start");
    // 中心枢纽:蛋白合成抑制 + 核糖体
    arrow("M264 1140 L360 1136", "#c0392b");
    hgene(364, 1108, 118, "protein synthesis inhibition", false, "DTA catalyzes ADP-ribosylation of EF2 (consuming NAD⁺) → elongation factor 2 inactivated → ribosomes lock up", 26);
    E.appendChild(svgEl("path", { d: "M372 1148 C392 1142 412 1152 432 1146 C452 1140 468 1150 478 1146", fill: "none", stroke: "#3a3f45", "stroke-width": 1.2 }));
    E.appendChild(svgEl("ellipse", { cx: 424, cy: 1146, rx: 20, ry: 12, fill: "#c3cad0", stroke: "#8f9aa2", "stroke-width": 1 }));
    hlab(424, 1172, "EF2 ⊣ ribosome", "#5a6268", 6.8);
    // 分支① 核毒性应激(上右)
    arrow("M484 1106 L520 1068", "#c0392b");
    hgene(524, 1044, 118, "ribotoxic stress response (RSR)", false, "Ribotoxic Stress Response — stress from damaged ribosomes", 22);
    arrow("M644 1055 L668 1055", "#c0392b");
    hgene(672, 1044, 62, "ZAKα", false, "RSR sensor kinase");
    arrow("M736 1055 L758 1055", "#c0392b");
    hgene(762, 1044, 76, "p38·JNK", false, "MAPK stress cascade");
    arrow("M840 1055 L862 1055", "#c0392b");
    hgene(866, 1044, 100, "IL-1β·IL-18", true, "inflammatory cytokine maturation and release (high serum IFN-γ in patients; IL6/8/TNF-α weak)");
    // 分支② 线粒体损伤(下右)
    arrow("M484 1148 L524 1264", "#c0392b");
    hgene(528, 1252, 112, "mitochondrial damage", false, "protein synthesis arrest → mitochondrial function collapses", 24);
    E.appendChild(svgEl("ellipse", { cx: 556, cy: 1292, rx: 20, ry: 9, fill: "#f4a261", stroke: "#c96a1b", "stroke-width": 1 }));
    E.appendChild(svgEl("path", { d: "M540 1292 C546 1286 552 1298 558 1292 C564 1286 570 1298 574 1292", fill: "none", stroke: "#c96a1b", "stroke-width": 0.9 }));
    hgene(544, 1306, 128, "BAX·BAK1·VDAC1·CYCS", true, "mitochondrial apoptosis-pathway members (up-regulated during in-vivo infection)");
    arrow("M676 1310 C716 1296 722 1254 724 1232", "#c0392b");   // BAX 箱 → Caspase-3
    arrow("M612 1252 L648 1220 L676 1218", "#c0392b");
    hgene(680, 1206, 84, "Caspase-3", false, "executioner caspase of apoptosis");
    arrow("M764 1216 L786 1258", "#c0392b");
    // 汇合:GSDME → 焦亡
    hgene(700, 1266, 82, "GSDME", true, "pyroptosis executioner protein — caspase-3 cuts its N-terminus to pore the cell membrane");
    arrow("M782 1276 L820 1290", "#c0392b");
    hgene(824, 1280, 104, "pyroptosis", false, "Pyroptosis — inflammatory lytic death (tumor-antigen release → immune activation)", 24);
    // IL-1β/巨噬激活(右下;黄色曲线绕核右侧走,不穿核圆)
    arrow("M936 1066 C992 1160 984 1320 924 1394", "#c9a028", "4 3");
    hgene(812, 1398, 118, "macrophage activation", false, "M1 polarization + antigen presentation — co-driven by the IL-1β/IL-18 and NF-κB programs", 22);
    arrow("M905 1182 L898 1394", "#7a3b9c", "3 3");
    // CTL Granzyme B → GSDME(底部左→右)
    E.appendChild(svgEl("circle", { cx: 96, cy: 1400, r: 30, fill: "#fdf6e3", stroke: "#c9a028", "stroke-width": 1.6 }));
    E.appendChild(svgEl("circle", { cx: 96, cy: 1392, r: 10, fill: "#7fb3d5", stroke: "#4a7fa5", "stroke-width": 1 }));
    hlab(96, 1448, "CTL(CD8⁺ T)", "#8a6508", 7.4);
    hgene(160, 1390, 96, "Granzyme B", false, "cytotoxic T-lymphocyte granzyme — cleaves GSDME directly");
    arrow("M258 1400 L696 1332", "#c9a028", "5 3");
    hlab(430, 1378, "immune synergy: CTL killing converges on the same pyroptosis executioner", "#8a6508", 7.2);
    // EU 捷径注记(左下)
    const eu = _mode === "eu";
    hgene(300, 1444, 258, eu ? "current EU-system scenario: GSDMD-N pores the membrane directly → the same pyroptosis endpoint"
                             : "EU system (plan B): plasmid → cytosolic expression of GSDMD-N → the same pyroptosis endpoint", false,
      "plan B uses GSDMD-N pyroptosis and does not pass through DTA/EF2 — the DTA branch of this figure corresponds to PRO (plan A); the pyroptosis endpoint is shared by both systems", 24);
    arrow("M560 1444 L700 1400 L820 1330", "#8e44ad", "4 3");
    // PAI 桥接(本视图 ↔ 基因组轨道)
    const pai = svgEl("text", { x: 16, y: 1532, fill: "#7a3b9c", "font-size": 9, "font-weight": 700, style: "cursor:pointer", "text-decoration": "underline" });
    pai.textContent = "The invasion/lysis/translocation apparatus genes on this page = the SPI-1/SPI-2 islands → jump to the genome to-scale tracks (real GFF3 coordinates × SalCom TPM expression states)";
    const _paiRun = () => { if (window.SALPANEL && SALPANEL.jumpPai) SALPANEL.jumpPai(); };
    const _paiTip = "<b>Pathogenicity islands = the genomic origin of the carrier arsenal</b><br><span style='color:#6b6b6b'>Jump to the genome-coordinate panel on the right of the whole-cell map: SPI-1 (62c) / SPI-2 (30c) to-scale tracks + expression state</span>";
    pai.addEventListener("mouseenter", (ev) => tip(ev, _paiTip));
    pai.addEventListener("mousemove", moveTip); pai.addEventListener("mouseleave", hideTip);
    focusable(pai, "jump to the genomic to-scale island tracks", _paiRun, _paiTip);
    D.appendChild(pai);
    sl(16, 1560, "The mechanism band = an academic redraw of transcriptomic mechanism analysis of infected tumor cells · members are host (tumor-cell) side pathway proteins, outside the STM_v1_0 GEM · this figure is a mechanism schematic, not a quantitative model",
      "start", "#5a635c", 8);

    // ============ 底带：体外入侵验证（W8 曾为手绘示意 → W10b 改源图转录,salmonella/build_invasion_imgs.py）============
    // 三通道语义: 白光=细胞形态 / FITC=EGFP 标记菌(绿=已侵入胞内,膜外菌被洗去) / MERGE=叠加。
    // 两张源图由 builder 从验证报告 PDF 裁出(gitignored,可再生;裁剪框已避开源页公司标识)。
    // display 宽高 = 裁剪纵横比 × 245(invasion_a 1943×882 / b 1629×943),改 CROPS 需同步这里。
    sl(16, 1592, "In-vitro invasion validation — EGFP-labeled bacteria invading tumor cells (real fluorescence micrographs · bright-field / FITC / MERGE channels · 7 solid-tumor cell lines)", "start", "#a35242", 10.5);
    const INV_IMGS = [
      { href: "img/invasion_a.jpg", x: 16, y: 1604, w: 540, h: 245, cap: "breast cancer · colon cancer · neuroblastoma · melanoma (4 lines)" },
      { href: "img/invasion_b.jpg", x: 585, y: 1604, w: 424, h: 245, cap: "osteosarcoma · gastric cancer · lung cancer (3 lines)" },
    ];
    INV_IMGS.forEach((m) => {
      const g = svgEl("g", { style: "cursor:help" });
      const img = svgEl("image", { x: m.x, y: m.y, width: m.w, height: m.h, preserveAspectRatio: "xMidYMid meet" });
      img.setAttribute("href", m.href);
      g.appendChild(img);
      g.appendChild(svgEl("rect", { x: m.x, y: m.y, width: m.w, height: m.h, fill: "none", stroke: "#9aa6a0", "stroke-width": 0.8 }));
      const cap = svgEl("text", { x: m.x + m.w / 2, y: m.y + m.h + 13, "font-size": 8, fill: "#5a6b6b", "text-anchor": "middle" });
      cap.textContent = m.cap; g.appendChild(cap);
      g.addEventListener("mouseenter", (ev) => tip(ev, "<b>In-vitro invasion validation · EGFP three-channel fluorescence micrographs</b><br><span style='color:#6b6b6b'>White light = cell morphology / FITC = GFP-labeled bacteria (green dots = bacteria already inside host cells, extracellular bacteria washed away) / MERGE = overlay. Invasion mechanism = upper half: the SPI-1 needle injects SopE/SipA → membrane ruffling. Source images: fluorescence microscopy transcripts of the carrier-platform validation experiment.</span>"));
      g.addEventListener("mousemove", moveTip); g.addEventListener("mouseleave", hideTip);
      D.appendChild(g);
    });
    const invMiss = svgEl("text", { x: 16, y: 1735, "font-size": 9, fill: "#a35242", style: "display:none" });
    invMiss.textContent = "Microscopy images are not part of the static snapshot.";
    D.appendChild(invMiss);
    const invProbe = new Image();
    invProbe.onerror = () => { invMiss.style.display = ""; };
    invProbe.src = INV_IMGS[0].href;
    sl(16, 1878, "Images = transcription of the in-vitro invasion validation source images (7 lines × bright-field/FITC/MERGE aligned on the same fields); a plan-A in-vitro killing assay (NC control vs plan A, crystal violet) was also completed.",
      "start", "#5a635c", 8);

    // ============ 底部：治疗时程条(W13;log 时间轴,锚点=可核数字,表达态两相=文献态示意)============
    sl(16, 1892, "Treatment time course (log time axis) — post-injection events; the two expression phases are literature-state schematics, switching with cell entry/acid pH, not exact time points", "start", "#a35242", 10);
    {
      const TX0 = 60, TX1 = 1000, TMAX = 336;   // 1 h → D14(336 h)
      const tx = (h) => TX0 + Math.log10(h) / Math.log10(TMAX) * (TX1 - TX0);
      // 两相表达态渐变带(SPI-1 绯红 → SPI-2 紫,交叠过渡=切换非硬时点)
      const defs2 = svgEl("defs");
      defs2.innerHTML = '<linearGradient id="spPhase" x1="0" y1="0" x2="1" y2="0">' +
        '<stop offset="0" stop-color="rgba(179,58,46,0.30)"/><stop offset="0.45" stop-color="rgba(179,58,46,0.10)"/>' +
        '<stop offset="0.62" stop-color="rgba(122,59,156,0.10)"/><stop offset="1" stop-color="rgba(122,59,156,0.30)"/></linearGradient>';
      svg.appendChild(defs2);
      B.appendChild(svgEl("rect", { x: TX0, y: 1902, width: TX1 - TX0, height: 15, rx: 4, fill: "url(#spPhase)", stroke: "#d8cfe2", "stroke-width": 0.7 }));
      sl(TX0 + 8, 1912.5, "invasion / endocytosis phase · SPI-1 state", "start", "#8a3a2e", 7.8);
      sl(TX1 - 8, 1912.5, "intracellular survival phase · SPI-2 state", "end", "#5e3a78", 7.8);
      // 轴 + 刻度
      B.appendChild(svgEl("line", { x1: TX0, y1: 1930, x2: TX1, y2: 1930, stroke: "#5a635c", "stroke-width": 1 }));
      [[1, "1h"], [4, "4h"], [24, "D1"], [48, "D2"], [168, "D7"], [336, "D14"]].forEach(([h, lab]) => {
        const x = tx(h);
        B.appendChild(svgEl("line", { x1: x.toFixed(1), y1: 1927, x2: x.toFixed(1), y2: 1933, stroke: "#5a635c", "stroke-width": 0.9 }));
        sl(x, 1944, lab, "middle", "#55606e", 7.5);
      });
      // 事件锚点(可核数字): 1–4h 发热 / D2 富集 / D7 选择性峰值 / D14 持续滞留
      const ev = (h, lab, tipTxt, below) => {
        const x = tx(h);
        const g = svgEl("g", { style: "cursor:help" });
        g.appendChild(svgEl("path", { d: `M${x.toFixed(1)} 1924 L${(x + 4).toFixed(1)} 1930 L${x.toFixed(1)} 1936 L${(x - 4).toFixed(1)} 1930 Z`, fill: "#b03a2e", stroke: "#fff", "stroke-width": 0.8 }));
        const t = svgEl("text", { x: x.toFixed(1), y: below ? 1945 : 1900, "font-size": 8, "font-weight": 600, fill: "#b03a2e", "text-anchor": "middle" });
        t.textContent = lab; g.appendChild(t);
        g.addEventListener("mouseenter", (ev2) => tip(ev2, tipTxt));
        g.addEventListener("mousemove", moveTip); g.addEventListener("mouseleave", hideTip);
        D.appendChild(g);
      };
      ev(2, "1–4 h transient fever", "<b>1–4 hours after injection</b><br><span class='rx'>Human trials recorded transient fever (37.5–38.8°C), recoverable with antipyretics</span><br><span style='color:#6b6b6b'>The earliest clinical observation point; bacteria are still in the blood/organ distribution phase.</span>", true);
      ev(48, "D2 rapid tumor enrichment", "<b>Day 2</b><br><span class='rx'>Rapid intratumoral enrichment begins; organ distribution drops to near the detection limit</span><br><span style='color:#6b6b6b'>The organ-distribution time course is from preclinical animal-study readings (D2/D7/D14 × 7 organs).</span>");
      ev(168, "D7 selectivity peak", "<b>Day 7</b><br><span class='rx'>tumor:organ ~10³–10⁴× (± half an order of magnitude) — the quantitative face of oxygen-gated selectivity</span>");
      ev(336, "D14 sustained retention", "<b>Day 14</b><br><span class='rx'>sustained intratumoral retention (on the order of ~9×10⁵ copies/g)</span><br><span style='color:#6b6b6b'>Long-term retention = the payload window; normal organs are already cleared, and the toxicity window is narrowed by the oxygen gate.</span>");
    }

    // ============ 底部：感染状态机模型曲线(W15;[计算]叠加层——时程条从"文献态示意"变"可算")============
    sl(16, 1970, "Infection state machine · bacterial-load model curve — blood/organ distribution → tumor colonization (hypoxic, SPI-1 state) → intracellular survival (SCV, SPI-2 state); per-state µ = GEM medium solution, program activity = SalCom measurements", "start", "#a35242", 10);
    svg.appendChild(svgEl("g", { id: "sp-inf" }));            // 异步填充(drawInf)
    const infMiss = svgEl("text", { x: 16, y: 2010, "font-size": 9, fill: "#a35242", style: "display:none", id: "sp-inf-miss" });
    infMiss.textContent = "The infection state-machine model curve is unavailable — /sal/api/infection did not respond (needs the STM_v1_0 GEM and the tumor-microenvironment μ-field lookup table)";
    D.appendChild(infMiss);
    ensureInf();

    el("cp-minfo").innerHTML = "<b>SPI-1 × SPI-2 · the dual injection apparatus = the molecular basis of drug delivery (the watershed between Salmonella and E. coli)</b>:" +
      "SPI-1 = the invasion apparatus — the hilD/hilC/rtsA→hilA→invF cascade lights up, the needle pierces the intestinal epithelial membrane and injects the SopE/SipA effectors → membrane-ruffling uptake (enteritis begins)." +
      "SPI-2 = the intracellular-survival apparatus — after the macrophage swallows the bacterium into the SCV, acid pH/Mg²⁺ limitation lights it up via PhoPQ+SsrAB; the long needle pierces the vacuole membrane and injects SseJ/SifA → remodels the vacuole and avoids lysosomes (the basis of systemic infection)." +
      "<b>Delivery application</b>: the oncolytic vector (engineered strain) reuses this invade-endocytose-lyse-release pipeline — <b>PRO</b> (plan A): the bacterium expresses LLO+DTA directly and locks up ribosomes; <b>EU</b> (plan B): delivers plasmid + RNAP mRNA and the tumor-cell cytosol makes GSDMD-N itself, pyroptosis. The full host-side pathways are in the middle-bottom band; the six-step scenario carries animation (extracellular swimming / endocytic-cup breathing / LLO pore pulsing / cyclic arrows flowing), the magnitude badges show dose/selectivity/intratumoral-bacteria conventions on hover, in-vitro invasion validation is in the bottom-band micrographs, and at the very bottom is the treatment time course (log time axis, anchors = checkable numbers) + the <b>infection state-machine model curve</b> (three-compartment ODE × per-state GEM µ × SalCom program activity, MC band, overlaid on the measured anchors, D2 calibration / D7·D14 held-out tests — directional prediction)." +
      "Virulence genes and the engineering payload are entirely outside the STM_v1_0 metabolic model — knockout is meaningless; the ESM-2 protein probe is their only essentiality signal." +
      ' <span style="color:var(--accent)">click a gene name → open the ESM card</span>; the metabolic side of the SCV niche (salmochelin iron scavenging / B12 / 1,2-propanediol × tetrathionate respiration) sits in the <b>SCV band</b> at the bottom of the main map.';
  }

  window.SCPVIEWS.spi = {
    render,
    // 载药场景 pro|eu 进深链（批5c·B8 可选段 car=）：getter 供核心 syncHash 编码,setter 供恢复路径回放
    mode: () => _mode,
    setMode: (k) => { if ((k === "pro" || k === "eu") && _mode !== k) { _mode = k; render(); } }
  };   // 解剖图：无 load/reload/stop
})();
