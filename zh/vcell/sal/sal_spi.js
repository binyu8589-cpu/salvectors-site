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
      const tipHtml = `<b>${esc(st.zh)}（${st.window[0]}–${st.window[1]} h,MC 采样窗）</b><br>` +
        `<span class='rx'>μ = ${st.mu} /h</span> · ${esc(st.gem_medium)}${st.mu_eff_note ? "<br>" + esc(st.mu_eff_note) : ""}` +
        `<br><span style='color:#6b6b6b'>SalCom 程序活性(数据库): ${esc(muBits)}</span>`;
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
        `${a.label}: 实测 ${a.measured.toExponential(1)} copies/g · 模型 P50 ${(+a.model_p50).toExponential(1)}(残差 ${dev})[${a.role === "calibration" ? "定标点" : "留出检验"}]`;
    });
    add("text", { x: TX1 + 6, y: (PY0 + 8).toFixed(1), "font-size": 7, fill: "#55606e" }, "copies/g");
    add("text", { x: TX0 + 6, y: PY1 + 12, "font-size": 7.4, fill: "#55606e" },
      "P50 线=三室 ODE × GEM μ × SalCom 程序活性 · 带=参数 MC(200,种子固定) · 红圈=实测锚(D2 定标 / D7·D14 留出检验) · 方向性预测,需湿验证");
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
    const kp = el("cp-kpis"); if (kp) kp.innerHTML = '<div class="cp-kpi cp-kpi-note">药物递送解剖图（SPI-1/2 装置 + 工程菌株载药 PRO/EU 切换 + 宿主侧机制通路 + 感染状态机模型曲线）· 不载代谢通量 · 点基因查 ESM</div>';

    const gl = (x, y, g, anc, sz) => {
      const t = svgEl("text", { x, y, "text-anchor": anc || "middle", class: "glabel", "font-size": sz || 9, id: "sp_" + g });
      t.style.cursor = "pointer"; t.textContent = g;
      t.addEventListener("mouseenter", (ev) => spiTip(ev, g));
      t.addEventListener("mousemove", moveTip); t.addEventListener("mouseleave", hideTip);
      focusable(t, g + " — SPI 注射装置/载药基因（查 ESM 蛋白必需性）", () => jumpEsm(g), () => _spiTipHtml(g));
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
    ti.textContent = "沙门氏菌专属 · 药物递送 —— SPI-1/SPI-2 T3SS 双注射装置（上半）× 工程菌株溶瘤载体载药原理（中带）× 宿主侧杀伤机制（下带）";
    D.appendChild(ti);

    // ============ 左半：SPI-1 ============
    sl(250, 44, "SPI-1 · 侵袭（肠道上皮细胞）", "middle", "#a35242", 10);
    // 三层膜
    [["外膜 OM", 300, "#2a7f62"], ["肽聚糖 PG", 322, "#c9a028"], ["宿主细胞膜", 388, "#7a3b9c"]].forEach(b => {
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
    gl(226, 312, "prgH prgK", "start"); sl(226, 342, "内膜基座环", "start");   // 342=PG 条(y315-327)下方、基座椭圆右侧空带——323 时压 PG 条
    gl(262, 290, "invG", "start"); sl(262, 279, "外膜 secretin", "start");   // 上移 10px:invG 原位 y300 压 OM 条
    gl(120, 262, "prgI", "end"); sl(120, 251, "针·~80nm", "end");
    gl(120, 240, "prgJ", "end"); sl(64, 240, "内杆·针-基座接头", "end");   // LT2 注记无 prgL(ESM 不可解析)→ 改针-基座接头的公认结构 prgJ(可解析·轨道有)
    gl(120, 196, "sipD", "end"); sl(64, 196, "针尖开关", "end");
    gl(240, 366, "sipB sipC", "start"); sl(240, 355, "转位子孔·宿主膜", "start");
    gl(170, 424, "invC", "middle"); sl(170, 435, "III型输出 ATP 酶", "middle");
    gl(248, 412, "sicA", "start"); sl(248, 423, "输出伴侣", "start");
    // 效应蛋白（宿主胞质方向,右下）
    sl(320, 424, "效应蛋白 → 宿主胞质", "start", "#7a3b9c");
    gl(320, 444, "sopE", "start"); gl(368, 444, "sopE2", "start"); gl(420, 444, "sipA", "start"); gl(468, 444, "sptP", "start");
    sl(320, 456, "GEF Rac/Cdc42↑", "start", "#5a635c"); sl(400, 456, "肌动蛋白重排→膜皱褶内吞", "start", "#5a635c");
    arrow("M170 373 L170 416", "#7a8580");
    // SPI-1 调控级联（左上）
    box(16, 56, 340, 118, "#a35242", "#fdf5f2");   // 48→16/300→340:类3 说明行加宽后不溢出盒
    sl(198, 72, "调控级联（环境信号：低氧·高渗·去胆盐 → 诱导）", "middle", "#a35242", 8.5);   // 三个信号并列;胆盐存在时是抑制(Eade 2016 destabilize HilD)
    gl(86, 96, "hilD", "end"); gl(142, 96, "hilC", "middle"); gl(198, 96, "rtsA", "start");
    sl(142, 108, "三激活子互 feedback", "middle", "#5a635c");
    arrow("M142 114 L142 130", "#a35242");
    gl(120, 142, "hilA", "end"); sl(154, 142, "class2 总激活", "start", "#5a635c");
    arrow("M142 148 L142 162", "#a35242");
    sl(142, 172, "invF·sicA → 类3 效应基因（效应子转录；针/装置/转位孔属类2）", "middle", "#5a635c");   // 针(PrgI)是 HilA 直控的类2 装置基因,旧文「类3(针/转位/效应)」划错层

    // ============ 右半：SPI-2 ============
    sl(790, 44, "SPI-2 · 胞内生存（巨噬细胞 SCV 内）", "middle", "#7a3b9c", 10);
    // SCV 囊泡（大椭圆）包住小菌体
    E.appendChild(svgEl("ellipse", { cx: 790, cy: 300, rx: 235, ry: 165, fill: "#f7f0f6", stroke: "#7a3b9c", "stroke-width": 1.8, "stroke-dasharray": "7 5" }));
    sl(790, 146, "SCV · 沙门含菌囊泡（酸 pH≈4.5）", "middle", "#7a3b9c");   // 缩短+上移:原 152 全文两端压椭圆虚线(Mg²⁺ 限制见下方级联盒)
    // 菌体（小杆菌）
    B.appendChild(svgEl("rect", { x: 610, y: 250, width: 150, height: 74, rx: 34, fill: "#fdfefb", stroke: "#2a7f62", "stroke-width": 1.8 }));
    sl(650, 268, "细菌（SCV 内）", "middle", "#2a7f62");   // 左移让开 SPI-2 针线(x700 竖穿,原 x685 被穿字);SPI-2 阶段菌居 SCV(入胞质仅属方案 A(PRO) ④ LLO 裂解后)——旧文「胞质内」与本图底注自相矛盾
    [["内膜 IM", 300, "#2a7f62"]].forEach(b => {
      B.appendChild(svgEl("rect", { x: 620, y: b[1] - 4, width: 130, height: 8, rx: 2, fill: "#eef3ef", stroke: b[2], "stroke-width": 1.2 }));
    });
    // SPI-2 装置：IM 基座 → 菌体外 → 穿 SCV 膜 → 效应蛋白进宿主胞质
    E.appendChild(svgEl("ellipse", { cx: 700, cy: 300, rx: 30, ry: 9, fill: "#eef3ef", stroke: "#3a9c84", "stroke-width": 1.8 }));    // Ssa 基座
    E.appendChild(svgEl("line", { x1: 700, y1: 292, x2: 700, y2: 240, stroke: "#6b7670", "stroke-width": 4.4, "stroke-linecap": "round" }));
    E.appendChild(svgEl("path", { d: "M700 240 L700 196 L780 178", fill: "none", stroke: "#6b7670", "stroke-width": 3.6, "stroke-linecap": "round" }));  // 长针穿 SCV 膜
    E.appendChild(svgEl("ellipse", { cx: 786, cy: 176, rx: 20, ry: 7, fill: "#f3e6f2", stroke: "#7a3b9c", "stroke-width": 1.6 }));   // SseC/D 宿主膜孔
    gl(752, 296, "ssaC", "start"); sl(752, 285, "secretin", "start");
    gl(650, 232, "ssaG", "end"); sl(650, 221, "针", "end");
    gl(636, 200, "sseB", "end"); sl(600, 192, "尖端", "end");
    gl(838, 176, "sseC sseD", "start"); sl(838, 165, "转位子孔·SCV 膜", "start");
    gl(700, 322, "ssaN", "middle"); sl(700, 334, "输出 ATP 酶", "middle");
    // SPI-2 效应（宿主胞质,SCV 外右上）
    sl(830, 210, "效应蛋白", "start", "#7a3b9c");
    gl(830, 228, "sseJ", "start"); gl(884, 228, "sifA", "start"); gl(830, 246, "spiC", "start"); gl(884, 246, "sspH1", "start");
    sl(830, 258, "磷脂酶/SIF 丝·SCV 膜维持", "start", "#5a635c");
    arrow("M780 176 L826 220", "#7a8580", "3 3");
    // SPI-2 调控级联（右下：SCV 酸 pH 信号）
    // 盒改不透明+后绘(E 组,画在 SCV 椭圆之后)——半透明盒(旧 box,B 组先绘)会被椭圆下弧虚线横穿
    E.appendChild(svgEl("rect", { x: 600, y: 404, width: 388, height: 118, rx: 6, fill: "#f7f0f6", stroke: "#7a3b9c", "stroke-width": 1.3 }));
    sl(794, 420, "调控级联（SCV 内信号：酸 pH↓ · Mg²⁺ 限制）", "middle", "#7a3b9c", 8.5);
    gl(662, 444, "phoQ", "end"); sl(700, 444, "感应酸/Mg²⁺", "start", "#5a635c"); gl(756, 444, "phoP", "start");
    sl(756, 456, "胞内生存总开关", "middle", "#5a635c");
    gl(662, 478, "mgtA mgtC", "end"); sl(740, 478, "Mg²⁺ 摄取/生存", "start", "#5a635c");
    arrow("M796 450 L796 464", "#7a3b9c");
    gl(830, 478, "ssrA ssrB", "start"); sl(830, 490, "双组分·class3 总开关（SPI-2 全套）", "start", "#5a635c");
    sl(600, 510, "菌体在 SCV 内复制：SPI-2 效应改造囊泡膜（避开溶酶体融合）——胞内生活方式的分子基础。", "start", "#7a8580");

    // ============ 中带：工程菌株载药六步（PRO/EU 可切换）============
    // 场景切换 chip（SVG 按钮,点击整图重绘）
    const chip = (x, w2, key, lab, tipTxt) => {
      const on = _mode === key;
      const g = svgEl("g", { style: "cursor:pointer", id: "cp-spi-mode-" + key });
      g.appendChild(svgEl("rect", { x, y: 544, width: w2, height: 17, rx: 8.5, fill: on ? "#a35242" : "#eef4f8", stroke: on ? "#a35242" : "#b9c6cf", "stroke-width": 0.9 }));
      const t = svgEl("text", { x: x + w2 / 2, y: 556, "font-size": 8.2, "font-weight": 600, fill: on ? "#fff" : "#34433d", "text-anchor": "middle" });
      t.textContent = lab; g.appendChild(t);
      const _run = () => { if (_mode !== key) { _mode = key; render(); syncHash(); } };
      const _tipH = () => "<b>" + esc(lab) + "</b><br><span class='rx'>" + (key === "pro" ? "工程菌株 · 方案 A（PRO）" : "工程菌株 · 方案 B（EU）") + "</span><br><span style='color:#6b6b6b'>" + tipTxt + "</span>";
      g.addEventListener("mouseenter", (ev) => tip(ev, _tipH()));
      g.addEventListener("mousemove", moveTip); g.addEventListener("mouseleave", hideTip);
      focusable(g, "载药系统场景切换：" + lab, _run, _tipH);
      D.appendChild(g);
    };
    chip(620, 150, "pro", "PRO 原核 · 方案 A", "菌直接表达/分泌药物蛋白（LLO+DTA）· 临床前研究阶段");
    chip(780, 150, "eu", "EU 真核 · 方案 B", "递送质粒 DNA+RNAP mRNA,肿瘤细胞胞质自己造药（GSDMD-N 焦亡）· 早期研发");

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
      sl(1000, 632, "肿瘤细胞膜", "end", "#4f6d99", 8);   // 「细胞外」小标删:EU 图例第 5 行(GSDMD-N 端)与其同位相撞,膜线自身已可辨内外
      sl(44, 668, "胞质 Cytoplasm", "start", "#9fb8ab", 7.5);
      B.appendChild(svgEl("ellipse", { cx: 150, cy: 852, rx: 92, ry: 46, fill: "none", stroke: "#9fd4c0", "stroke-width": 1.5, "stroke-dasharray": "6 4" }));
      sl(150, 850, "核", "middle", "#7fbfa8", 8);
      B.appendChild(svgEl("path", { d: "M85 876 C105 866 125 886 145 876 C165 866 185 886 205 876", fill: "none", stroke: "#7fbfa8", "stroke-width": 1.4 }));
      B.appendChild(svgEl("circle", { cx: 190, cy: 706, r: 19, fill: "#fbe9ee", stroke: "#d98aa0", "stroke-width": 1.4, "stroke-dasharray": "3 2.5" }));
      E.appendChild(svgEl("circle", { cx: 184, cy: 702, r: 2, fill: "#c0392b" })); E.appendChild(svgEl("circle", { cx: 194, cy: 709, r: 1.7, fill: "#c0392b" }));
      sl(190, 742, "溶酶体", "middle", "#b06a80", 7.5);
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
      sl(330, 864, "SCV 含菌囊泡", "middle", "#8a4a5e", 8);
      llo(391, 752, -55); llo(395, 780, -90); llo(389, 808, -125);
      llo(348, 730, 150); llo(292, 822, 30);
      badge(415, 742, "③ LLO 破膜", "<b>③ LLO 破膜</b><br><span class='rx'>LLO = 李斯特菌 O 家族成孔毒素——酸 pH(pH≈4.5,SCV)激活</span><br><span style='color:#6b6b6b'>在吞噬体/SCV 膜聚合成孔 → 囊泡裂解,菌与其 payload 入胞质。</span>");
      // 裂解囊泡 → 释放
      B.appendChild(svgEl("circle", { cx: 560, cy: 790, r: 62, fill: "#fdf3f5", stroke: "#c98da8", "stroke-width": 2.2, "stroke-dasharray": "40 13" }));
      arrow("M400 786 L492 790", "#8a4a5e");
      sl(560, 868, "SCV 被 LLO 裂解 · 菌入胞质", "middle", "#8a4a5e", 8);
    };
    // 循环箭头（共用结尾 ⑥）—— W8: 虚线流动动画
    const cycle = (labelX) => {
      B.appendChild(svgEl("rect", { x: 918, y: 630, width: 46, height: 24, fill: "#fff" }));
      rod(941, 643, 35);
      E.appendChild(svgEl("path", { d: "M958 655 C918 585 760 558 566 584", fill: "none", stroke: "#a35242", "stroke-width": 1.6, "stroke-dasharray": "6 5", "marker-end": "url(#cparrow)", class: "sp-cycle" }));
      badge(labelX, 612, "⑥ 菌释放 → 循环感染 → 肿瘤消解", "<b>⑥ 循环扩增与肿瘤消解</b><br><span class='rx'>部分菌经细胞裂解/挤出释放 → 再感染邻近肿瘤细胞(体内循环扩增)</span><br><span style='color:#6b6b6b'>量级:人体病例的肿瘤溶解分泌物中检出 ~10⁷ CFU/ml 活菌——载荷递送仍在进行。</span>");
    };

    if (_mode === "pro") {
      /* —— PRO 原核（方案 A = LLO + DTA）· 重绘自 BP p27 —— */
      sl(16, 534, "工程菌株 · 方案 A 载药六步场景（PRO：LLO 破膜 + 白喉毒素 DTA · 结肠癌/肉瘤/三阴乳腺癌 · 临床前研究阶段）", "start", "#a35242", 10.5);
      box(16, 558, 128, 66, "#a35242", "#fdf5f2");
      rod(38, 574, 0, 0.8); sl(56, 577, "Salmonella（工程菌株）", "start", "#4a5550", 7.5);
      llo(38, 594, 20); sl(56, 597, "LLO 破膜蛋白", "start", "#4a5550", 7.5);
      dta(38, 612, -12, 0.9); sl(56, 615, "DTA 药物蛋白", "start", "#4a5550", 7.5);
      cellFrame(); uptake();
      badge(440, 692, "② 内吞 → 吞噬小泡/SCV", "<b>② 内吞</b><br><span class='rx'>SPI-1 针体向宿主细胞注入 SopE/SipA → 肌动蛋白膜皱褶 → 大胞饮内吞</span><br><span style='color:#6b6b6b'>底带显微实拍的 FITC 通道即这一步的结果(膜外菌已洗去,绿点=已侵入胞内)。</span>");
      badge(232, 622, "① 缺氧区(O₂<1%)定植 · 入侵 → 诱导内吞", "<b>① 缺氧定植(量级)</b><br><span class='rx'>选择性:注射后第 7 天肿瘤:器官 ~10³–10⁴×(临床前动物实验目测读数,±半数量级)</span><br><span style='color:#6b6b6b'>剂量:人体试验静滴方案 (1–8)×10⁸ CFU/dose;临床前动物 2.2×10⁸ CFU/kg 单次静推。</span><br><span style='color:#6b6b6b'>低氧(&lt;1% O₂)生长/常氧清除的氧气门控为 FNR 型开关(文献机制)。</span>");
      rod(545, 772, 30); dta(585, 812, 15, 0, "sp-drift"); dta(538, 818, -25, 0, "sp-drift");
      dta(625, 762, 20, 0, "sp-drift"); dta(652, 744, -15, 0, "sp-drift"); rod(648, 796, -20);
      badge(618, 714, "④ 入胞质 · 同步释放 DTA", "<b>④ 入胞质释放</b><br><span class='rx'>SCV 膜被 LLO 裂解 → 菌入胞质,DTA 随菌体裂解/分泌同步释放</span><br><span style='color:#6b6b6b'>DTA(白喉毒素 A 链)自身不带入胞能力——由菌体递送是本方案的关键设计。</span>");
      arrow("M660 752 L722 700", "#5a92c0", "3 3");
      badge(700, 666, "⑤ DTA 中断蛋白合成", "<b>⑤ 蛋白合成中止</b><br><span class='rx'>DTA + NAD⁺ → ADP-核糖化 EF2(延伸因子 2)→ 核糖体锁死</span><br><span style='color:#6b6b6b'>1 次催化即足以杀灭 1 个细胞——催化性(非化学计量)毒理学。</span>");
      sl(700, 684, "DTA + NAD⁺ → ADP-核糖 → EF2 ⊣ 核糖体 → 蛋白合成中止", "start", "#8a3a3a", 7.8);
      E.appendChild(svgEl("path", { d: "M700 838 C740 826 780 850 820 838 C860 826 900 850 940 838", fill: "none", stroke: "#3a3f45", "stroke-width": 1.6 }));
      sl(692, 858, "mRNA", "start", "#5a6268", 7.5);
      E.appendChild(svgEl("ellipse", { cx: 820, cy: 830, rx: 34, ry: 21, fill: "#c3cad0", stroke: "#8f9aa2", "stroke-width": 1.3 }));
      E.appendChild(svgEl("rect", { x: 805, y: 800, width: 8, height: 8, rx: 2, fill: "#8e6fae" }));
      E.appendChild(svgEl("rect", { x: 817, y: 798, width: 8, height: 8, rx: 2, fill: "#d9a03c" }));
      E.appendChild(svgEl("rect", { x: 829, y: 800, width: 8, height: 8, rx: 2, fill: "#5a92c0" }));
      dta(782, 808, -20);
      E.appendChild(svgEl("path", { d: "M790 812 L806 820 M802 814 L810 826", stroke: "#c0392b", "stroke-width": 1.4, fill: "none" }));
      sl(820, 872, "核糖体被锁死", "middle", "#5a6268", 7.5);
      arrow("M845 812 L884 758", "#c0392b");
      B.appendChild(svgEl("rect", { x: 872, y: 730, width: 86, height: 24, rx: 6, fill: "#fdecea", stroke: "#c0392b", "stroke-width": 1.3 }));
      sl(915, 746, "细胞死亡", "middle", "#c0392b", 8.5);
      cycle(468);
    } else {
      /* —— EU 真核（方案 B = LLO + 质粒 + RNAP mRNA → 胞质表达 GSDMD-N 焦亡）· 重绘自 BP p24/p59 —— */
      sl(16, 534, "工程菌株 · 方案 B 载药六步场景（EU：GSDMD-N 端 · 细胞焦亡 · 早期研发）", "start", "#a35242", 10.5);
      box(16, 548, 128, 84, "#a35242", "#fdf5f2");
      rod(36, 562, 0, 0.7); sl(54, 565, "Salmonella（工程菌株）", "start", "#4a5550", 7.2);
      llo(36, 579, 20); sl(54, 582, "LLO 破膜蛋白", "start", "#4a5550", 7.2);
      plasmid(36, 595, 4); sl(54, 598, "药物质粒 DNA", "start", "#4a5550", 7.2);
      mrna(36, 611); sl(54, 614, "RNAP 辅助 mRNA", "start", "#4a5550", 7.2);
      gsdmd(36, 627); sl(54, 630, "GSDMD-N 端", "start", "#4a5550", 7.2);
      cellFrame(); uptake();
      badge(440, 692, "② 内吞 → 吞噬小泡/SCV", "<b>② 内吞</b><br><span class='rx'>SPI-1 针体向宿主细胞注入 SopE/SipA → 肌动蛋白膜皱褶 → 大胞饮内吞</span><br><span style='color:#6b6b6b'>底带显微实拍的 FITC 通道即这一步的结果(膜外菌已洗去,绿点=已侵入胞内)。</span>");
      badge(232, 622, "① 缺氧区(O₂<1%)定植 · 入侵 → 诱导内吞", "<b>① 缺氧定植(量级)</b><br><span class='rx'>选择性:注射后第 7 天肿瘤:器官 ~10³–10⁴×(临床前动物实验目测读数,±半数量级)</span><br><span style='color:#6b6b6b'>剂量:人体试验静滴方案 (1–8)×10⁸ CFU/dose;临床前动物 2.2×10⁸ CFU/kg 单次静推。</span><br><span style='color:#6b6b6b'>低氧(&lt;1% O₂)生长/常氧清除的氧气门控为 FNR 型开关(文献机制)。</span>");
      // ④ 入胞质:同步释放质粒 DNA + RNAP mRNA（W8: 释放组微漂移动画）
      plasmid(545, 772, 0, "sp-drift"); plasmid(566, 788, 0, "sp-drift"); plasmid(532, 792, 0, "sp-drift"); plasmid(556, 806, 0, "sp-drift");
      mrna(588, 762, "sp-drift"); mrna(604, 780, "sp-drift"); mrna(590, 800, "sp-drift");
      rod(630, 796, -20);
      badge(614, 714, "④ 入胞质 · 释放质粒 DNA + RNAP mRNA", "<b>④ 入胞质释放</b><br><span class='rx'>SCV 膜被 LLO 裂解 → 菌入胞质,同步释放药物质粒 DNA + RNAP 辅助 mRNA</span><br><span style='color:#6b6b6b'>两件套设计:mRNA 先翻译出 RNA 聚合酶,聚合酶再转录质粒上的药物基因。</span>");
      arrow("M660 752 L722 700", "#5a92c0", "3 3");
      // ⑤ RNAP 翻译成熟 → 转录质粒 → 胞质合成 GSDMD-N(无需入核) → 膜打孔焦亡
      badge(700, 666, "⑤ 胞质表达真核药物(无需入核)", "<b>⑤ 胞质表达</b><br><span class='rx'>RNAP mRNA 先翻译成熟 → 转录药物质粒 → 胞质核糖体造出 GSDMD-N</span><br><span style='color:#6b6b6b'>质粒不进核,胞质内闭环表达——真核药物由肿瘤细胞自己制造(载药量随表达放大)。</span>");
      sl(700, 684, "RNAP mRNA 先翻译成熟 → 转录质粒药物基因 → 胞质核糖体造出 GSDMD-N", "start", "#8a5a22", 7.8);
      // RNAP 小工厂: 大椭圆 + 三色方块(同 PRO 核糖体画法) + 质粒模板圈
      plasmid(706, 826, 7);
      E.appendChild(svgEl("ellipse", { cx: 756, cy: 822, rx: 32, ry: 20, fill: "#c3cad0", stroke: "#8f9aa2", "stroke-width": 1.3 }));
      E.appendChild(svgEl("rect", { x: 742, y: 794, width: 8, height: 8, rx: 2, fill: "#e07b39" }));
      sl(756, 852, "RNAP+核糖体", "middle", "#5a6268", 7.5);
      arrow("M716 822 L736 822", "#b8860b", "2 2");
      gsdmd(800, 780); gsdmd(826, 762); gsdmd(816, 800);
      sl(812, 748, "GSDMD-N 端", "middle", "#8a6508", 7.5);
      arrow("M790 812 L804 788", "#b8860b");
      // 焦亡: 膜打孔 + 气泡渗出 + 裂解
      llo(930, 700, 100); llo(944, 726, 130); llo(922, 730, 80);
      sl(972, 716, "膜孔", "start", "#6a3fa0", 7.5);
      E.appendChild(svgEl("circle", { cx: 946, cy: 762, r: 7, fill: "none", stroke: "#c0392b", "stroke-width": 1.2 }));
      E.appendChild(svgEl("circle", { cx: 960, cy: 786, r: 4.5, fill: "none", stroke: "#c0392b", "stroke-width": 1.1 }));
      B.appendChild(svgEl("rect", { x: 872, y: 816, width: 96, height: 24, rx: 6, fill: "#fdecea", stroke: "#c0392b", "stroke-width": 1.3 }));
      sl(920, 832, "细胞焦亡裂解", "middle", "#c0392b", 8.5);
      arrow("M824 786 L866 820", "#c0392b");
      sl(560, 660, "质粒不进核——胞质内闭环表达(RNA 聚合酶直接翻译成熟并激活转录)", "middle", "#5a635c", 7.3);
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
      sl(16, 924, "量级:", "start", "#8a3a2e", 8);
      mag(52, 128, "剂量 (1–8)×10⁸ CFU/dose", "<b>剂量量级</b><br><span class='rx'>人体试验静滴方案:(1–2)×10⁸ / (2–4)×10⁸ / (4–8)×10⁸ CFU/dose 三档(瘤内注射方案为 (1–2)×10⁷–(1–2)×10⁸ CFU/ml/dose)</span><br><span style='color:#6b6b6b'>临床前动物:2.2×10⁸ CFU/kg 单次静脉注射。</span>");
      mag(190, 140, "选择性 10³–10⁴× (第7天)", "<b>选择性量级</b><br><span class='rx'>注射后第 7 天肿瘤:器官 ~10³–10⁴×(临床前动物实验目测读数,±半数量级)</span><br><span style='color:#6b6b6b'>数据口径:临床前动物实验,仅量级可信。</span>");
      mag(340, 148, "瘤内活菌 ~10⁷ CFU/ml", "<b>瘤内活菌量级</b><br><span class='rx'>人体病例的肿瘤溶解分泌物中检出 ~10⁷ CFU/ml 活菌(鉴定培养基计数)</span><br><span style='color:#6b6b6b'>即第⑥步循环扩增阶段,载荷递送仍在进行。</span>");
    }
    sl(16, 950, "示意场景（非通量图）· 缺氧定植 = 工程菌株氧气依赖靶向 · LLO/DTA/质粒为工程元件，不在 STM_v1_0 内",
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
      g.addEventListener("mouseenter", (ev) => tip(ev, "<b>" + esc(txt) + "</b>" + (up ? "（感染体内上调）" : "") + "<br><span style='color:#6b6b6b'>" + tipTxt + "</span>"));
      g.addEventListener("mousemove", moveTip); g.addEventListener("mouseleave", hideTip);
      E.appendChild(g);
      return g;
    };
    const hlab = (x, y, txt, col, sz, anc) => sl(x, y, txt, anc || "middle", col || "#5a6b6b", sz || 7.8);

    sl(16, 968, "宿主侧杀伤机制 —— DTA 中断蛋白合成 → 焦亡 + 免疫激活（源于感染肿瘤细胞的转录组机制分析 · 学术重绘）", "start", "#a35242", 10.5);
    // 肿瘤细胞框
    B.appendChild(svgEl("rect", { x: 30, y: 990, width: 980, height: 556, rx: 14, fill: "#f4faf6" }));
    B.appendChild(svgEl("line", { x1: 30, y1: 982, x2: 1010, y2: 982, stroke: "#4f6d99", "stroke-width": 2 }));
    B.appendChild(svgEl("line", { x1: 30, y1: 990, x2: 1010, y2: 990, stroke: "#a8b8d4", "stroke-width": 1.2 }));
    sl(1000, 974, "肿瘤细胞膜", "end", "#4f6d99", 8); sl(36, 1002, "细胞外", "start", "#5a635c", 7.5);
    hlab(48, 1014, "胞质", "#9fb8ab", 7.5, "start");
    // 细胞核(右上)
    B.appendChild(svgEl("circle", { cx: 905, cy: 1118, r: 62, fill: "#f7f0f6", stroke: "#7a3b9c", "stroke-width": 1.5, "stroke-dasharray": "6 4" }));
    hlab(905, 1108, "核", "#7a3b9c", 9);
    hlab(905, 1124, "促炎基因转录", "#7a3b9c", 7.4);
    hlab(905, 1138, "(NF-κB 驱动)", "#5a635c", 6.8);
    // 左:SCV(含菌+DTA) + LLO 孔
    E.appendChild(svgEl("circle", { cx: 208, cy: 1146, r: 56, fill: "#fdf3f5", stroke: "#c98da8", "stroke-width": 2 }));
    rod(190, 1130, -14, 0.9); rod(228, 1162, 18, 0.9);
    dta(196, 1168, 10, 0.9); dta(222, 1134, -18, 0.9); dta(210, 1150, 0, 0.9);
    llo(258, 1122, -60); llo(262, 1150, -90); llo(256, 1178, -120);
    hlab(208, 1222, "SCV · LLO 破膜", "#8a4a5e", 7.6);
    // 菌(胞质,已逃逸) + 标注
    rod(92, 1268, 22, 1.15);
    hlab(96, 1300, "菌入胞质", "#c0392b", 7.6);
    // 宿主识别区(F4-02 体检补全): 膜上三受体 TLR4(LPS)/TLR5(鞭毛蛋白)/TLR2(脂蛋白·旁路)
    // → 胞质适配子 MYD88 → IRAK 级联 → NF-κB;另有 NAIP·NLRC4 炎症小体主轴(胞质感应
    // 鞭毛蛋白/T3SS 针蛋白 → Caspase-1 → IL-1β/IL-18 成熟 + GSDMD 焦亡)——沙门先天
    // 识别的教科书主轴,TLR2 不再是唯一画出的识别方式。TRIF(TLR4 内体支→IRF3/IFN)
    // 走 TLR4 tooltip 注记不另画盒;文献锚(Broz & Dixit 2016 炎症小体 / Miao 2010
    // NLRC4 感应 T3SS 针蛋白 / Zhao 2016 NAIP 配体特异性)只留本注释,UI 只写公认机制。
    const fork = (cx) => E.appendChild(svgEl("path", { d: "M" + cx + " 996 L" + cx + " 988 M" + (cx - 6) + " 991 L" + cx + " 983 L" + (cx + 6) + " 991 M" + (cx - 9) + " 994 L" + (cx - 15) + " 987 M" + (cx + 9) + " 994 L" + (cx + 15) + " 987", stroke: "#5a92c0", "stroke-width": 1.3, fill: "none" }));   // 叉落位膜带(y982-990)内——原 y966-986 压机制带标题的教训
    fork(114); fork(174); fork(243);
    hgene(88, 998, 52, "TLR4", false, "LPS(脂多糖)受体——菌株外膜 LPS 的经典识别主轴;经 MYD88(胞质支)与 TRIF(内体支→IRF3/IFN)双适配子汇入促炎程序");
    hgene(148, 998, 52, "TLR5", false, "鞭毛蛋白(FliC)受体——沙门周生鞭毛的运动元件即其配体;经 MYD88 汇入 NF-κB");
    hgene(208, 998, 70, "TLR2·旁路", true, "旁路识别(主轴=TLR4/TLR5):菌脂蛋白→MYD88→NF-κB,对主轴信号做加强");
    arrow("M235 1098 C320 1068 304 1032 268 1020", "#5a92c0", "3 3");   // SCV 菌脂蛋白 → TLR2(曲线绕 MYD88 盒右侧:直走廊被 TLR2/MYD88 两盒夹死,采样距盒 ≥9px)
    hlab(306, 1072, "脂蛋白", "#5a92c0", 7, "middle");
    hgene(206, 1050, 66, "MYD88", false, "TLR/IL-1R 下游胞质适配子(三受体汇合)");   // 适配子本在胞质:放膜下更准,也给三受体汇流留线位
    arrow("M258 1018 L258 1048", "#5a92c0");                     // TLR2 → MYD88(垂直短线)
    arrow("M178 1018 C192 1040 204 1050 204 1056", "#5a92c0");   // TLR5 → MYD88
    arrow("M118 1018 C130 1046 160 1066 204 1068", "#5a92c0");   // TLR4 → MYD88
    hgene(376, 998, 132, "IRAK1·IRAK4·TRAF6", true, "TLR/IL-1R 激酶级联(感染体内显著上调)");
    arrow("M272 1054 C320 1046 352 1020 374 1008", "#5a92c0");   // MYD88 → IRAK
    hgene(520, 998, 64, "NF-κB", true, "促炎主转录因子");
    arrow("M508 1008 L518 1008", "#5a92c0");
    arrow("M584 1000 C680 962 800 986 862 1082", "#7a3b9c", "4 3");
    // —— NAIP·NLRC4 炎症小体主轴(胞质感应:逃逸菌的鞭毛蛋白/T3SS 针蛋白 PrgJ) ——
    arrow("M106 1262 C300 1240 480 1210 598 1106", "#5a92c0", "3 3");   // 胞质菌 → 炎症小体(虚线=感应而非酶促)
    hlab(280, 1256, "鞭毛蛋白 · T3SS 针蛋白(胞质内感应)", "#6b6b6b", 7, "start");
    hgene(600, 1090, 150, "NAIP·NLRC4 炎症小体", false, "胞质感应器:NAIP 识别 T3SS 针蛋白(PrgJ)与鞭毛蛋白,NLRC4 组装炎症小体——宿主对 SPI-1/SPI-2 装置的直接侦察", 22);
    hgene(620, 1126, 110, "Caspase-1", false, "炎症小体下游半胱天冬酶——切 IL-1β/IL-18 前体成熟,并切 GSDMD 打孔");
    arrow("M675 1112 L675 1124", "#c0392b");
    arrow("M700 1128 C770 1104 830 1078 862 1062", "#c0392b");          // → IL-1β·IL-18 成熟释放
    arrow("M690 1146 C750 1186 816 1232 832 1282", "#c0392b", "4 3");   // → GSDMD 焦亡支(虚线=与既有 GSDME 支区分;控制点右移避开 Caspase-3 盒角)
    hlab(782, 1196, "GSDMD", "#a35242", 6.8, "start");
    // 中心枢纽:蛋白合成抑制 + 核糖体
    arrow("M264 1140 L360 1136", "#c0392b");
    hgene(364, 1108, 118, "蛋白合成抑制", false, "DTA 催化 EF2 的 ADP-核糖化(消耗 NAD⁺)→延伸因子2 失活→核糖体锁死", 26);
    E.appendChild(svgEl("path", { d: "M372 1148 C392 1142 412 1152 432 1146 C452 1140 468 1150 478 1146", fill: "none", stroke: "#3a3f45", "stroke-width": 1.2 }));
    E.appendChild(svgEl("ellipse", { cx: 424, cy: 1146, rx: 20, ry: 12, fill: "#c3cad0", stroke: "#8f9aa2", "stroke-width": 1 }));
    hlab(424, 1172, "EF2 ⊣ 核糖体", "#5a6268", 6.8);
    // 分支① 核毒性应激(上右)
    arrow("M484 1106 L520 1068", "#c0392b");
    hgene(524, 1044, 118, "核毒性应激 RSR", false, "Ribotoxic Stress Response——核糖体受损伤应激", 22);
    arrow("M644 1055 L668 1055", "#c0392b");
    hgene(672, 1044, 62, "ZAKα", false, "RSR 传感激酶");
    arrow("M736 1055 L758 1055", "#c0392b");
    hgene(762, 1044, 76, "p38·JNK", false, "MAPK 应激级联");
    arrow("M840 1055 L862 1055", "#c0392b");
    hgene(866, 1044, 100, "IL-1β·IL-18", true, "炎性因子成熟与释放(患者血清 IFN-γ 高、IL6/8/TNF-α 弱)");
    // 分支② 线粒体损伤(下右)
    arrow("M484 1148 L524 1264", "#c0392b");
    hgene(528, 1252, 112, "线粒体损伤", false, "蛋白合成中止→线粒体功能崩塌", 24);
    E.appendChild(svgEl("ellipse", { cx: 556, cy: 1292, rx: 20, ry: 9, fill: "#f4a261", stroke: "#c96a1b", "stroke-width": 1 }));
    E.appendChild(svgEl("path", { d: "M540 1292 C546 1286 552 1298 558 1292 C564 1286 570 1298 574 1292", fill: "none", stroke: "#c96a1b", "stroke-width": 0.9 }));
    hgene(544, 1306, 128, "BAX·BAK1·VDAC1·CYCS", true, "线粒体凋亡通路成员(感染体内上调)");
    arrow("M676 1310 C716 1296 722 1254 724 1232", "#c0392b");   // BAX 箱 → Caspase-3
    arrow("M612 1252 L648 1220 L676 1218", "#c0392b");
    hgene(680, 1206, 84, "Caspase-3", false, "凋亡执行半胱天冬酶");
    arrow("M764 1216 L786 1258", "#c0392b");
    // 汇合:GSDME → 焦亡
    hgene(700, 1266, 82, "GSDME", true, "焦亡执行蛋白——Caspase-3 切其 N 端打孔于细胞膜");
    arrow("M782 1276 L820 1290", "#c0392b");
    hgene(824, 1280, 104, "细胞焦亡", false, "Pyroptosis——炎性裂解死亡(瘤抗原释放→免疫激活)", 24);
    // IL-1β/巨噬激活(右下;黄色曲线绕核右侧走,不穿核圆)
    arrow("M936 1066 C992 1160 984 1320 924 1394", "#c9a028", "4 3");
    hgene(812, 1398, 118, "巨噬细胞激活", false, "M1 极化+抗原呈递——IL-1β/IL-18 与 NF-κB 程序共同驱动", 22);
    arrow("M905 1182 L898 1394", "#7a3b9c", "3 3");
    // CTL Granzyme B → GSDME(底部左→右)
    E.appendChild(svgEl("circle", { cx: 96, cy: 1400, r: 30, fill: "#fdf6e3", stroke: "#c9a028", "stroke-width": 1.6 }));
    E.appendChild(svgEl("circle", { cx: 96, cy: 1392, r: 10, fill: "#7fb3d5", stroke: "#4a7fa5", "stroke-width": 1 }));
    hlab(96, 1448, "CTL(CD8⁺ T)", "#8a6508", 7.4);
    hgene(160, 1390, 96, "Granzyme B", false, "细胞毒 T 淋巴细胞颗粒酶——直接剪切 GSDME");
    arrow("M258 1400 L696 1332", "#c9a028", "5 3");
    hlab(430, 1378, "免疫协同:CTL 杀伤汇入同一焦亡执行分子", "#8a6508", 7.2);
    // EU 捷径注记(左下)
    const eu = _mode === "eu";
    hgene(300, 1444, 258, eu ? "EU 系统当前场景:GSDMD-N 直接打孔 → 同一焦亡终点"
                             : "EU 系统(方案 B):质粒→胞质表达 GSDMD-N → 同一焦亡终点", false,
      "方案 B 走 GSDMD-N 焦亡,不经过 DTA/EF2——本图的 DTA 分支对应 PRO(方案 A);焦亡终点两系统共享", 24);
    arrow("M560 1444 L700 1400 L820 1330", "#8e44ad", "4 3");
    // PAI 桥接(本视图 ↔ 基因组轨道)
    const pai = svgEl("text", { x: 16, y: 1532, fill: "#7a3b9c", "font-size": 9, "font-weight": 700, style: "cursor:pointer", "text-decoration": "underline" });
    pai.textContent = "本页入侵/破膜/转位装置的基因 = SPI-1/SPI-2 致病岛 → 点此跳转基因组 to-scale 轨道（GFF3 实坐标 × SalCom TPM 表达态）";
    const _paiRun = () => { if (window.SALPANEL && SALPANEL.jumpPai) SALPANEL.jumpPai(); };
    const _paiTip = "<b>致病岛 = 载体武器库的基因组来源</b><br><span style='color:#6b6b6b'>跳到全细胞总图右侧的基因组坐标面板:SPI-1(62c)/SPI-2(30c) to-scale 轨道+表达态</span>";
    pai.addEventListener("mouseenter", (ev) => tip(ev, _paiTip));
    pai.addEventListener("mousemove", moveTip); pai.addEventListener("mouseleave", hideTip);
    focusable(pai, "跳转基因组致病岛 to-scale 轨道", _paiRun, _paiTip);
    D.appendChild(pai);
    sl(16, 1560, "机制带 = 感染肿瘤细胞转录组机制分析的学术重绘 · 成员为宿主(肿瘤细胞)侧通路蛋白,不在 STM_v1_0 GEM · 本图为机制示意,非定量模型",
      "start", "#5a635c", 8);

    // ============ 底带：体外入侵验证（W8 曾为手绘示意 → W10b 改源图转录,salmonella/build_invasion_imgs.py）============
    // 三通道语义: 白光=细胞形态 / FITC=EGFP 标记菌(绿=已侵入胞内,膜外菌被洗去) / MERGE=叠加。
    // 两张源图由 builder 从验证报告 PDF 裁出(gitignored,可再生;裁剪框已避开源页公司标识)。
    // display 宽高 = 裁剪纵横比 × 245(invasion_a 1943×882 / b 1629×943),改 CROPS 需同步这里。
    sl(16, 1592, "体外入侵验证 —— EGFP 标记菌侵入肿瘤细胞（荧光显微实拍 · 白光 / FITC / MERGE 三通道 · 7 种实体瘤细胞系）", "start", "#a35242", 10.5);
    const INV_IMGS = [
      { href: "img/invasion_a.jpg", x: 16, y: 1604, w: 540, h: 245, cap: "乳腺癌 · 结肠癌 · 神经母细胞瘤 · 黑色素瘤（4 系）" },
      { href: "img/invasion_b.jpg", x: 585, y: 1604, w: 424, h: 245, cap: "骨肉瘤 · 胃癌 · 肺癌（3 系）" },
    ];
    INV_IMGS.forEach((m) => {
      const g = svgEl("g", { style: "cursor:help" });
      const img = svgEl("image", { x: m.x, y: m.y, width: m.w, height: m.h, preserveAspectRatio: "xMidYMid meet" });
      img.setAttribute("href", m.href);
      g.appendChild(img);
      g.appendChild(svgEl("rect", { x: m.x, y: m.y, width: m.w, height: m.h, fill: "none", stroke: "#9aa6a0", "stroke-width": 0.8 }));
      const cap = svgEl("text", { x: m.x + m.w / 2, y: m.y + m.h + 13, "font-size": 8, fill: "#5a6b6b", "text-anchor": "middle" });
      cap.textContent = m.cap; g.appendChild(cap);
      g.addEventListener("mouseenter", (ev) => tip(ev, "<b>体外入侵验证 · EGFP 三通道荧光显微实拍</b><br><span style='color:#6b6b6b'>白光=细胞形态 / FITC=绿色荧光标记菌（绿点=已侵入胞内,膜外菌已被洗去）/ MERGE=叠加。入侵机制 = 上半 SPI-1 针注入 SopE/SipA → 膜皱褶内吞。源图为载体平台验证实验的荧光显微实拍转录。</span>"));
      g.addEventListener("mousemove", moveTip); g.addEventListener("mouseleave", hideTip);
      D.appendChild(g);
    });
    const invMiss = svgEl("text", { x: 16, y: 1735, "font-size": 9, fill: "#a35242", style: "display:none" });
    invMiss.textContent = "显微图未随静态快照发布";
    D.appendChild(invMiss);
    const invProbe = new Image();
    invProbe.onerror = () => { invMiss.style.display = ""; };
    invProbe.src = INV_IMGS[0].href;
    sl(16, 1878, "图 = 体外入侵验证源图转录（7 系 × 白光/FITC/MERGE 同视野对齐）;另完成方案 A 体外杀伤实验（NC 对照 vs 方案 A,结晶紫）。",
      "start", "#5a635c", 8);

    // ============ 底部：治疗时程条(W13;log 时间轴,锚点=可核数字,表达态两相=文献态示意)============
    sl(16, 1892, "治疗时程（log 时间轴）—— 注射后事件;表达态两相 = 文献态示意，切换随入胞/酸 pH，非精确时点", "start", "#a35242", 10);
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
      sl(TX0 + 8, 1912.5, "入侵 / 内吞期 · SPI-1 态", "start", "#8a3a2e", 7.8);
      sl(TX1 - 8, 1912.5, "胞内存活期 · SPI-2 态", "end", "#5e3a78", 7.8);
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
      ev(2, "1–4h 一过性发热", "<b>注射后 1–4 小时</b><br><span class='rx'>人体试验记录:一过性发热(37.5–38.8°C),退烧药可恢复</span><br><span style='color:#6b6b6b'>最早的临床观察时点;菌体仍处于血流/脏器分布阶段。</span>", true);
      ev(48, "D2 肿瘤快速富集", "<b>第 2 天</b><br><span class='rx'>肿瘤内快速富集开始;正常器官分布降至检测下限附近</span><br><span style='color:#6b6b6b'>器官分布时程为临床前动物实验读数(D2/D7/D14 × 7 器官)。</span>");
      ev(168, "D7 选择性峰值", "<b>第 7 天</b><br><span class='rx'>肿瘤:器官 ~10³–10⁴×(±半数量级)——氧气门控选择性的定量体现</span>");
      ev(336, "D14 持续滞留", "<b>第 14 天</b><br><span class='rx'>肿瘤内持续滞留(~9×10⁵ copies/g 量级)</span><br><span style='color:#6b6b6b'>长时滞留 = 载药窗口;正常器官已清空,毒性窗口由氧气门控收窄。</span>");
    }

    // ============ 底部：感染状态机模型曲线(W15;[计算]叠加层——时程条从"文献态示意"变"可算")============
    sl(16, 1970, "感染状态机 · 菌载模型曲线 —— 血流/脏器分布 → 肿瘤定植(缺氧,SPI-1 态) → 胞内存活(SCV,SPI-2 态);每状态 μ=GEM 培养基解,程序活性=SalCom 实测", "start", "#a35242", 10);
    svg.appendChild(svgEl("g", { id: "sp-inf" }));            // 异步填充(drawInf)
    const infMiss = svgEl("text", { x: 16, y: 2010, "font-size": 9, fill: "#a35242", style: "display:none", id: "sp-inf-miss" });
    infMiss.textContent = "感染状态机模型曲线不可用 — /sal/api/infection 未响应(需 STM_v1_0 GEM 与 tumor_bac_surface.npz)";
    D.appendChild(infMiss);
    ensureInf();

    el("cp-minfo").innerHTML = "<b>SPI-1 × SPI-2 · 双注射装置 = 药物递送的分子基础（沙门氏菌 vs E. coli 的分水岭）</b>：" +
      "SPI-1 = 侵袭性装置——hilD/hilC/rtsA→hilA→invF 级联点亮，针穿肠道上皮细胞膜、注入 SopE/SipA 效应蛋白 → 膜皱褶内吞（肠炎起跑）。" +
      "SPI-2 = 胞内生存装置——巨噬细胞把菌吞进 SCV 后，酸 pH/Mg²⁺ 限制经 PhoPQ+SsrAB 点亮，长针穿囊泡膜注入 SseJ/SifA → 改造囊泡、避开溶酶体（systemic 感染的基础）。" +
      "<b>递送应用</b>：溶瘤载体（工程菌株）复用这套「入侵-内吞-破膜-胞内释药」流程——<b>PRO</b>(方案 A) 菌直接表达 LLO+DTA、锁死核糖体；<b>EU</b>(方案 B) 递质粒+RNAP mRNA、肿瘤细胞胞质自己造 GSDMD-N 焦亡。宿主侧完整通路见中下带；六步场景已挂动画（膜外菌游动/内吞杯呼吸/LLO 孔脉冲/循环箭头流动），量级徽标悬停见剂量/选择性/瘤内活菌口径，体外入侵验证见底带显微实拍图，最底部为治疗时程（log 时间轴,锚点=可核数字）+ <b>感染状态机模型曲线</b>（三室 ODE×每状态 GEM μ×SalCom 程序活性,MC 带,实测锚点旁叠加,D2 定标/D7·D14 留出检验——方向性预测）。" +
      "毒力基因与工程载荷全不在 STM_v1_0 代谢模型里——KO 无意义；ESM-2 蛋白探针是它们的唯一必需性信号。" +
      ' <span style="color:var(--accent)">点基因名 → 查 ESM 卡</span>；SCV 生态位的代谢侧（salmochelin 铁争夺/B12/1,2-丙二醇×四硫酸盐呼吸）在主图底部 <b>SCV 带</b>。';
  }

  window.SCPVIEWS.spi = {
    render,
    // 载药场景 pro|eu 进深链（批5c·B8 可选段 car=）：getter 供核心 syncHash 编码,setter 供恢复路径回放
    mode: () => _mode,
    setMode: (k) => { if ((k === "pro" || k === "eu") && _mode !== k) { _mode = k; render(); } }
  };   // 解剖图：无 load/reload/stop
})();
