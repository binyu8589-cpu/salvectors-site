/* sal_spi.js — 注射装置视图（spi 视图）：SPI-1(侵袭)/SPI-2(胞内生存) T3SS 双注射装置解剖 + 调控级联 + 体外入侵验证显微带 + 治疗时程条 + 感染状态机模型曲线。E. coli 没有这套装置——沙门氏菌属的标志性毒力岛,共 111 个 regime-C 无 ortholog 基因的主体。载药六步场景与宿主(肿瘤)响应机制带已拆往 sal_vec.js「治疗载体」视图;两视图经「致病岛」链接共享 jumpPai 基因组轨道跳转。
 * SPI 基因全不在 STM_v1_0（GEM KO 无意义）→ 基因点击 jumpEsm 跳 ESM 卡。 */
(function () {
  "use strict";
  const { el, svgEl, esc, apiFetch, _mkDefs, spiTip, _spiTipHtml, tip, moveTip, hideTip, focusable, jumpEsm, syncHash } = window.SCPX;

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
    const TX0 = 60, TX1 = 1000, TMAX = 336, PY0 = 1012, PY1 = 1064, VMIN = 3e5, VMAX = 1e7;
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
      "P50 = model median · band = parameter uncertainty range · red circles = measured points (D2 calibration / D7·D14 tests) · directional prediction, wet-lab validation needed");
  }

  function render() {
    const svg = el("cp-cellmap"); svg.innerHTML = "";
    svg.style.aspectRatio = "";
    svg.setAttribute("viewBox", "0 0 1040 1088");   // 注射装置:解剖 0-534 + 显微验证/时程/菌载曲线经 Δ 平移
    svg.appendChild(_mkDefs());
    const B = svgEl("g", { id: "cp-cellbg" }); svg.appendChild(B);
    const E = svgEl("g", { id: "cp-spiedges" }); svg.appendChild(E);
    const D = svgEl("g", { id: "cp-spidecor" }); svg.appendChild(D);
    const ms = el("cp-mapstats"); if (ms) ms.innerHTML = "";
    const kp = el("cp-kpis"); if (kp) kp.innerHTML = '<div class="cp-kpi cp-kpi-note">Injection-apparatus anatomy (SPI-1/2 T3SS + regulatory cascades) × in-vitro invasion-validation micrographs × treatment time course and infection-burden model curve · no metabolic flux · click a gene for ESM</div>';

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
    ti.textContent = "Salmonella-specific · injection systems — anatomy of the dual SPI-1/SPI-2 T3SS injection apparatus × in-vitro invasion validation × treatment time course and infection-burden model curve";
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
    sl(650, 268, "bacterium (inside the SCV)", "middle", "#2a7f62");   // 左移让开 SPI-2 针线(x700 竖穿,原 x685 被穿字);SPI-2 阶段菌居 SCV(入胞质仅发生在治疗载体视图方案 A ④ LLO 裂解后)——旧文「胞质内」与本图底注自相矛盾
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

    // PAI 桥接(本视图 ↔ 基因组轨道)
    const pai = svgEl("text", { x: 16, y: 544, fill: "#7a3b9c", "font-size": 9, "font-weight": 700, style: "cursor:pointer", "text-decoration": "underline" });
    pai.textContent = "The invasion/lysis/translocation apparatus genes on this page = the SPI-1/SPI-2 islands → jump to the genome to-scale tracks (always visible in the right column of the metabolic-overview panel)";
    const _paiRun = () => { if (window.SALPANEL && SALPANEL.jumpPai) SALPANEL.jumpPai(); };
    const _paiTip = "<b>The islets are the genomic source of this view's injection-apparatus genes (the YB1 vector reuses the same apparatus)</b><br><span style='color:#6b6b6b'>Jump to the right column of the genome-coordinate panel on the right of the metabolic overview: to-scale SPI-1 (62c) / SPI-2 (30c) tracks + expression state</span>";
    pai.addEventListener("mouseenter", (ev) => tip(ev, _paiTip));
    pai.addEventListener("mousemove", moveTip); pai.addEventListener("mouseleave", hideTip);
    focusable(pai, "jump to the genomic to-scale island tracks", _paiRun, _paiTip);
    D.appendChild(pai);

    // ============ 底带：体外入侵验证（W8 曾为手绘示意 → W10b 改源图转录,salmonella/build_invasion_imgs.py）============
    // 三通道语义: 白光=细胞形态 / FITC=EGFP 标记菌(绿=已侵入胞内,膜外菌被洗去) / MERGE=叠加。
    // 两张源图由 builder 从验证报告 PDF 裁出(gitignored,可再生;裁剪框已避开源页公司标识)。
    // display 宽高 = 裁剪纵横比 × 245(invasion_a 1943×882 / b 1629×943),改 CROPS 需同步这里。
    // 图在/缺两态(2026-12-01 拍板:图**随站发布**——静态导出同载图文件):占位=加载中的降级态,
    // <image> onload 成功才显形并盖掉占位(图注/tooltip 仅在图在时挂);真缺文件时占位换成
    // 「显微图文件缺失」诚实句——不用 onerror 画占位:Chrome 裂图图标会撑满 preserveAspectRatio 框。
    sl(16, 584, "In-vitro invasion validation — EGFP-labeled bacteria invading tumor cells (7 solid-tumor cell lines · bright-field / FITC / MERGE channels)", "start", "#a35242", 10.5);
    const INV_IMGS = [
      { href: "img/invasion_a.jpg", x: 16, y: 596, w: 540, h: 245, cap: "breast cancer · colon cancer · neuroblastoma · melanoma (4 lines)" },
      { href: "img/invasion_b.jpg", x: 585, y: 596, w: 424, h: 245, cap: "osteosarcoma · gastric cancer · lung cancer (3 lines)" },
    ];
    INV_IMGS.forEach((m, _ii) => {
      const g = svgEl("g");
      // 缺图/加载中态:素底占位 + 居中一句说明(两态都不显示浏览器裂图图标);id 按索引后缀化,避免同 id 重复
      const ph = svgEl("g", { id: "sp-inv-ph" + _ii });
      ph.appendChild(svgEl("rect", { x: m.x, y: m.y, width: m.w, height: m.h, rx: 4, fill: "#f6f4f1", stroke: "#d8d4cf", "stroke-width": 0.8 }));
      const pht = svgEl("text", { x: m.x + m.w / 2, y: m.y + m.h / 2 - 4, "font-size": 9, fill: "#8a8f8c", "text-anchor": "middle" });
      pht.textContent = "Loading fluorescence micrographs…"; ph.appendChild(pht);
      const phs = svgEl("text", { x: m.x + m.w / 2, y: m.y + m.h / 2 + 12, "font-size": 7.5, fill: "#a9aeab", "text-anchor": "middle" });
      phs.textContent = m.cap + " · source: carrier-platform validation report"; ph.appendChild(phs);
      g.appendChild(ph);
      const img = svgEl("image", { x: m.x, y: m.y, width: m.w, height: m.h, preserveAspectRatio: "xMidYMid meet", style: "display:none" });
      img.setAttribute("href", m.href);
      g.appendChild(img);
      const cap = svgEl("text", { x: m.x + m.w / 2, y: m.y + m.h + 13, "font-size": 8, fill: "#5a6b6b", "text-anchor": "middle", style: "display:none" });
      cap.textContent = m.cap; g.appendChild(cap);   // 图注只在图在时显示(占位框内已有系别)
      const _invTip = "<b>In-vitro invasion validation · EGFP three-channel fluorescence micrographs</b><br><span style='color:#6b6b6b'>bright-field = cell morphology / FITC = green-fluorescent bacteria (green dots = already invaded; extracellular bacteria washed away) / MERGE = overlay. Invasion mechanism = the upper SPI-1 needle injects SopE/SipA → membrane-ruffling uptake. Source images: real fluorescence micrographs from the carrier-platform validation experiment.</span>";
      const _onImg = () => { img.style.display = ""; ph.style.display = "none"; cap.style.display = ""; g.style.cursor = "help";
        g.addEventListener("mouseenter", (ev) => tip(ev, _invTip)); g.addEventListener("mousemove", moveTip); g.addEventListener("mouseleave", hideTip); };
      img.addEventListener("load", _onImg);
      img.addEventListener("error", () => { pht.textContent = "Micrograph file missing"; });   // 真缺文件 → 占位换诚实句(不闪「加载中」)
      D.appendChild(g);
    });
    // 兼容旧探针路径(缺图时不再画红字——占位已在框内换诚实句;元素保留供导出手术锚定)
    const invMiss = svgEl("text", { x: 16, y: 727, "font-size": 9, fill: "#a35242", style: "display:none" });
    invMiss.textContent = "Micrograph file missing";
    D.appendChild(invMiss);
    const invProbe = new Image();
    invProbe.onerror = () => { invMiss.style.display = "none"; };
    invProbe.src = INV_IMGS[0].href;
    sl(16, 870, "The in-vitro invasion validation = 7 cell lines × bright-field/FITC/MERGE aligned on the same fields (real fluorescence micrographs); a scheme-A in-vitro killing experiment (NC control vs scheme A, crystal violet) was also completed.",
      "start", "#5a635c", 8);

    // ============ 底部：治疗时程条(W13;log 时间轴,锚点=可核数字,表达态两相=文献态示意)============
    sl(16, 924, "Treatment time course (log time axis) — post-injection events; the two expression phases are literature-state schematics, switching with cell entry/acid pH, not exact time points", "start", "#a35242", 10);
    {
      const TX0 = 60, TX1 = 1000, TMAX = 336;   // 1 h → D14(336 h)
      const tx = (h) => TX0 + Math.log10(h) / Math.log10(TMAX) * (TX1 - TX0);
      // 两相表达态渐变带(SPI-1 绯红 → SPI-2 紫,交叠过渡=切换非硬时点)
      const defs2 = svgEl("defs");
      defs2.innerHTML = '<linearGradient id="spPhase" x1="0" y1="0" x2="1" y2="0">' +
        '<stop offset="0" stop-color="rgba(179,58,46,0.30)"/><stop offset="0.45" stop-color="rgba(179,58,46,0.10)"/>' +
        '<stop offset="0.62" stop-color="rgba(122,59,156,0.10)"/><stop offset="1" stop-color="rgba(122,59,156,0.30)"/></linearGradient>';
      svg.appendChild(defs2);
      B.appendChild(svgEl("rect", { x: TX0, y: 934, width: TX1 - TX0, height: 15, rx: 4, fill: "url(#spPhase)", stroke: "#d8cfe2", "stroke-width": 0.7 }));
      sl(TX0 + 8, 944.5, "invasion / endocytosis phase · SPI-1 state", "start", "#8a3a2e", 7.8);
      sl(TX1 - 8, 944.5, "intracellular survival phase · SPI-2 state", "end", "#5e3a78", 7.8);
      // 轴 + 刻度
      B.appendChild(svgEl("line", { x1: TX0, y1: 962, x2: TX1, y2: 962, stroke: "#5a635c", "stroke-width": 1 }));
      [[1, "1h"], [4, "4h"], [24, "D1"], [48, "D2"], [168, "D7"], [336, "D14"]].forEach(([h, lab]) => {
        const x = tx(h);
        B.appendChild(svgEl("line", { x1: x.toFixed(1), y1: 959, x2: x.toFixed(1), y2: 965, stroke: "#5a635c", "stroke-width": 0.9 }));
        sl(x, 976, lab, "middle", "#55606e", 7.5);
      });
      // 事件锚点(可核数字): 1–4h 发热 / D2 富集 / D7 选择性峰值 / D14 持续滞留
      const ev = (h, lab, tipTxt, below) => {
        const x = tx(h);
        const g = svgEl("g", { style: "cursor:help" });
        g.appendChild(svgEl("path", { d: `M${x.toFixed(1)} 956 L${(x + 4).toFixed(1)} 962 L${x.toFixed(1)} 968 L${(x - 4).toFixed(1)} 962 Z`, fill: "#b03a2e", stroke: "#fff", "stroke-width": 0.8 }));
        const t = svgEl("text", { x: x.toFixed(1), y: below ? 977 : 932, "font-size": 8, "font-weight": 600, fill: "#b03a2e", "text-anchor": "middle" });
        t.textContent = lab; g.appendChild(t);
        g.addEventListener("mouseenter", (ev2) => tip(ev2, tipTxt));
        g.addEventListener("mousemove", moveTip); g.addEventListener("mouseleave", hideTip);
        D.appendChild(g);
      };
      ev(2, "1–4 h transient fever", "<b>1–4 hours after injection</b><br><span class='rx'>Human trials recorded transient fever (37.5–38.8°C), recoverable with antipyretics</span><br><span style='color:#6b6b6b'>The earliest clinical observation point; bacteria are still in the blood/organ distribution phase.</span>", true);
      ev(48, "D2 rapid tumor enrichment", "<b>Day 2</b><br><span class='rx'>Rapid intratumoral enrichment begins; organ distribution drops to near the detection limit</span><br><span style='color:#6b6b6b'>The full organ-distribution bar chart is on the tumor-crosstalk tab, “Targeting validation” (D2/D7/D14 × 7 organs).</span>");
      ev(168, "D7 selectivity peak", "<b>Day 7</b><br><span class='rx'>tumor:organ ~10³–10⁴× (± half an order of magnitude) — the quantitative face of oxygen-gated selectivity</span>");
      ev(336, "D14 sustained retention", "<b>Day 14</b><br><span class='rx'>sustained intratumoral retention (on the order of ~9×10⁵ copies/g)</span><br><span style='color:#6b6b6b'>Long-term retention = the payload window; normal organs are already cleared, and the toxicity window is narrowed by the oxygen gate.</span>");
    }

    // ============ 底部：感染状态机模型曲线(W15;[计算]叠加层——时程条从"文献态示意"变"可算")============
    sl(16, 1002, "Infection state machine · bacterial-load model curve — blood/organ distribution → tumor colonization (hypoxic, SPI-1 state) → intracellular survival (SCV, SPI-2 state); per-state µ = GEM medium solution, program activity = SalCom measurements", "start", "#a35242", 10);
    svg.appendChild(svgEl("g", { id: "sp-inf" }));            // 异步填充(drawInf)
    const infMiss = svgEl("text", { x: 16, y: 1042, "font-size": 9, fill: "#a35242", style: "display:none", id: "sp-inf-miss" });
    infMiss.textContent = "The infection-burden model curve is not part of this snapshot";
    D.appendChild(infMiss);
    ensureInf();

    el("cp-minfo").innerHTML = "<b>SPI-1 × SPI-2 · the dual injection apparatus — the molecular basis of invasion and intracellular survival (the watershed between Salmonella and E. coli)</b>:" +
      "SPI-1 = the invasion apparatus — the hilD/hilC/rtsA→hilA→invF cascade activates it; the needle pierces the gut epithelial membrane and injects the SopE/SipA effectors → membrane ruffling and uptake (the start of enteritis)." +
      "SPI-2 = the intracellular-survival apparatus — after a macrophage swallows the bacterium into the SCV, acidic pH / Mg²⁺ limitation activates it via PhoPQ+SsrAB; the long needle pierces the vacuolar membrane and injects SseJ/SifA → remodelling the vacuole and dodging lysosomes (the basis of systemic infection)." +
      "The in-vitro invasion-validation micrographs are measured evidence of apparatus function (EGFP-labeled bacteria · bright-field/FITC/MERGE channels); the treatment time course is a literature-state schematic, and the infection-burden curve is a model computation overlaid on it (D2 calibration / D7·D14 tests; directional prediction, wet-lab validation needed)." +
      "Virulence genes are outside the STM_v1_0 metabolic model — knockout is meaningless; the ESM-2 protein probe is their only essentiality signal." +
 ' <span style="color:var(--accent)">click a gene name → open its ESM card</span>; the metabolic side of the SCV niche (salmochelin iron uptake / B12 / 1,2-propanediol × tetrathionate respiration) is in the <b>SCV band</b> at the bottom of the metabolic overview; the payload principle is on the «therapeutic vector» view chip.';
  }

  window.SCPVIEWS.spi = { render };   // 解剖图：无 load/reload/stop;载药场景 mode/setMode 已迁 sal_vec.js
})();
