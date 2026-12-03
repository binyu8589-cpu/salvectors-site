/* sal_vec.js — 治疗载体视图（vec 视图）：载药六步切面场景(PRO/EU 双系统可切换) + 宿主(肿瘤)细胞响应机制带。
 * 内容自 sal_spi.js 原中带/下带整块迁入,组内坐标逐字节未动,viewBox 以 y=508 顶部偏移裁切。
 * 对外文案用中性「方案 A/方案 B」指代载药系统（PRO/EU 表达系统;内部管线代号不进公开面）。
 * 机制带成员为宿主(肿瘤细胞)侧基因/通路蛋白——不在 STM_v1_0,不做 ESM 跳转,只 tooltip。 */
(function () {
  "use strict";
  const { el, svgEl, esc, _mkDefs, tip, moveTip, hideTip, focusable, syncHash } = window.SCPX;

  // 当前载药系统场景："pro" | "eu"（SVG chip / 仪表轨片切换后整图重绘）;宿主机制带默认收起(披露不藏:标题条常显)
  let _mode = "pro";
  let _hostOpen = false;

  // F2 仪表轨镜像: rail 片与 SVG 片共用同一入口(pick 同步深链 car= 段;深链恢复路径走 setMode)
  function pickMode(k) {
    if ((k === "pro" || k === "eu") && _mode !== k) { _mode = k; render(); syncHash(); }
  }
  function _syncRail() {
    const vr = document.getElementById("cp-vecrail");
    if (vr) { vr.hidden = false; vr.querySelectorAll("[data-car]").forEach((b) => b.classList.toggle("on", b.dataset.car === _mode)); }
  }

  function render() {
    const svg = el("cp-cellmap"); svg.innerHTML = "";
    svg.style.aspectRatio = "";
    svg.setAttribute("viewBox", _hostOpen ? "0 508 1040 1082" : "0 508 1040 536");   // 顶部偏移 508 = 迁入坐标零改写;宿主带展开时向下扩窗
    svg.appendChild(_mkDefs());
    const B = svgEl("g", { id: "cp-cellbg" }); svg.appendChild(B);
    const E = svgEl("g", { id: "cp-spiedges" }); svg.appendChild(E);
    const D = svgEl("g", { id: "cp-spidecor" }); svg.appendChild(D);
    const ms = el("cp-mapstats"); if (ms) ms.innerHTML = "";
    const kp = el("cp-kpis"); if (kp) kp.innerHTML = '<div class="cp-kpi cp-kpi-note">Therapeutic-vector principle schematic (six payload steps · Scheme A/B switching + the host-response mechanism band) · no metabolic flux · hover the magnitude badges for conventions</div>';
    _syncRail();   // 每次重绘同步仪表轨片的高亮态(SVG 片与 rail 片永指同一方案)

    const sl = (x, y, txt, anc, col, sz) => {
      const t = svgEl("text", { x, y, "text-anchor": anc || "middle", fill: col || "#5a635c", "font-size": sz || 8 });
      t.textContent = txt; D.appendChild(t);
    };
    const arrow = (d, col, dash) => E.appendChild(svgEl("path", { d, fill: "none", stroke: col || "#7a8580", "stroke-width": 1.5, "stroke-dasharray": dash || "", "marker-end": "url(#cparrow)" }));
    const box = (x, y, w, h, col, fill) => B.appendChild(svgEl("rect", { x, y, width: w, height: h, rx: 6, fill: fill || "#eef3ef", stroke: col || "#3a9c84", "stroke-width": 1.3, opacity: 0.55 }));

    // 视图标题（自 sal_spi.js 迁出中/下带后,顶部偏移让出的 508-526 空带归本标题）
    sl(16, 520, "Therapeutic vector — the six-step payload scenario (Scheme A/B) × the host (tumor-cell) response mechanisms", "start", "#a35242", 10.5);

    // ============ 中带：载药六步（PRO/EU 可切换）============
    // 场景切换 chip（SVG 按钮,点击整图重绘）
    const chip = (x, w2, key, lab, tipTxt) => {
      const on = _mode === key;
      const g = svgEl("g", { style: "cursor:pointer", id: "cp-spi-mode-" + key });
      g.appendChild(svgEl("rect", { x, y: 544, width: w2, height: 17, rx: 8.5, fill: on ? "#a35242" : "#eef4f8", stroke: on ? "#a35242" : "#b9c6cf", "stroke-width": 0.9 }));
      const t = svgEl("text", { x: x + w2 / 2, y: 556, "font-size": 8.2, "font-weight": 600, fill: on ? "#fff" : "#34433d", "text-anchor": "middle" });
      t.textContent = lab; g.appendChild(t);
      const _run = () => pickMode(key);
      const _tipH = () => "<b>" + esc(lab) + "</b><br><span class='rx'>" + (key === "pro" ? "YB1-v3.0-PRO" : "YB1-v3.0-EU") + "</span><br><span style='color:#6b6b6b'>" + tipTxt + "</span>";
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
      sl(16, 534, "YB1-v3.0-PRO six-step payload scenario (plan A: LLO membrane lysis + diphtheria toxin DTA · colon cancer/sarcoma/triple-negative breast cancer · preclinical stage)", "start", "#a35242", 10.5);
      box(16, 558, 128, 66, "#a35242", "#fdf5f2");
      rod(38, 574, 0, 0.8); sl(56, 577, "Salmonella(YB1)", "start", "#4a5550", 7.5);
      llo(38, 594, 20); sl(56, 597, "LLO membrane-lysis protein", "start", "#4a5550", 7.5);
      dta(38, 612, -12, 0.9); sl(56, 615, "DTA drug protein", "start", "#4a5550", 7.5);
      cellFrame(); uptake();
      badge(440, 692, "② endocytosis → endocytic vesicle/SCV", "<b>② Endocytosis</b><br><span class='rx'>The SPI-1 needle injects SopE/SipA into the host cell → actin membrane ruffles → macropinocytic uptake</span><br><span style='color:#6b6b6b'>The FITC channel of the micrographs in the bottom band shows exactly this step's result (extracellular bacteria washed away; green dots = already invaded).</span>");
      badge(232, 622, "① colonization of hypoxic regions (O₂<1%) · invasion → inducing uptake", "<b>① Hypoxic colonization (magnitude)</b><br><span class='rx'>Selectivity: 7 days after injection, tumor:organ ~10³–10⁴× (visual readings of the targeting-validation chart, ± half an order of magnitude)</span><br><span style='color:#6b6b6b'>Dose: human trials used IV infusion of (1–8)×10⁸ CFU/dose; preclinical animals 2.2×10⁸ CFU/kg as a single IV push.</span><br><span style='color:#6b6b6b'>For the oxygen gate — growth under hypoxia (&lt;1% O₂) vs clearance at normal O₂ — see the ⓪ banner of the tumor-crosstalk tab.</span>");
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
      sl(16, 534, "YB1-v3.0-EU six-step payload scenario (plan B: GSDMD-N terminus · pyroptosis · early development)", "start", "#a35242", 10.5);
      box(16, 548, 128, 84, "#a35242", "#fdf5f2");
      rod(36, 562, 0, 0.7); sl(54, 565, "Salmonella(YB1)", "start", "#4a5550", 7.2);
      llo(36, 579, 20); sl(54, 582, "LLO membrane-lysis protein", "start", "#4a5550", 7.2);
      plasmid(36, 595, 4); sl(54, 598, "drug plasmid DNA", "start", "#4a5550", 7.2);
      mrna(36, 611); sl(54, 614, "RNAP helper mRNA", "start", "#4a5550", 7.2);
      gsdmd(36, 627); sl(54, 630, "GSDMD-N terminus", "start", "#4a5550", 7.2);
      cellFrame(); uptake();
      badge(440, 692, "② endocytosis → endocytic vesicle/SCV", "<b>② Endocytosis</b><br><span class='rx'>The SPI-1 needle injects SopE/SipA into the host cell → actin membrane ruffles → macropinocytic uptake</span><br><span style='color:#6b6b6b'>The FITC channel of the micrographs in the bottom band shows exactly this step's result (extracellular bacteria washed away; green dots = already invaded).</span>");
      badge(232, 622, "① colonization of hypoxic regions (O₂<1%) · invasion → inducing uptake", "<b>① Hypoxic colonization (magnitude)</b><br><span class='rx'>Selectivity: 7 days after injection, tumor:organ ~10³–10⁴× (visual readings of the targeting-validation chart, ± half an order of magnitude)</span><br><span style='color:#6b6b6b'>Dose: human trials used IV infusion of (1–8)×10⁸ CFU/dose; preclinical animals 2.2×10⁸ CFU/kg as a single IV push.</span><br><span style='color:#6b6b6b'>For the oxygen gate — growth under hypoxia (&lt;1% O₂) vs clearance at normal O₂ — see the ⓪ banner of the tumor-crosstalk tab.</span>");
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
      mag(190, 140, "selectivity 10³–10⁴× (day 7)", "<b>Selectivity magnitude</b><br><span class='rx'>7 days after injection, tumor:organ ~10³–10⁴× (visual readings of the targeting-validation chart, ± half an order of magnitude)</span><br><span style='color:#6b6b6b'>The full bar chart of the same data is on the tumor-crosstalk tab, “Targeting validation”.</span>");
      mag(340, 148, "intratumoral live bacteria ~10⁷ CFU/ml", "<b>Intratumoral live-bacteria magnitude</b><br><span class='rx'>~10⁷ CFU/ml of live bacteria recovered from the tumor-lysate secretions of human cases (counted on identification media)</span><br><span style='color:#6b6b6b'>That is the step-⑥ cyclic amplification phase; payload delivery is still ongoing.</span>");
    }
    sl(16, 950, "schematic scenario (not a flux map) · hypoxic colonization = YB1's oxygen-dependent targeting (quantitative reasoning on the /sal/lab tumor-crosstalk tab) · LLO/DTA/plasmid are YB1 engineering elements, outside STM_v1_0",
      "start", "#5a635c", 8);

    // ============ 下带：宿主侧响应机制通路（默认收起;标题条常显=披露不藏）============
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

    // 宿主标题条（常显;点击展开/收起机制带——默认收起降显著度,内容不藏。click 归 focusable 单绑,避免双绑翻倍）
    const _hostHead = svgEl("text", { x: 16, y: 968, fill: "#a35242", "font-size": 10.5, "font-weight": 500, style: "cursor:pointer" });
    _hostHead.textContent = (_hostOpen ? "▾ " : "▸ ") + "Host (tumor-cell) response mechanisms — a literature-curated schematic (from transcriptomic mechanism analysis of infected tumor cells · academic redrawing)";
    const _hostRun = () => { _hostOpen = !_hostOpen; render(); };
    focusable(_hostHead, "expand or collapse the host-response mechanism band", _hostRun, () => "<b>Host (tumor-cell) response mechanisms</b><br><span style='color:#6b6b6b'>DTA halts protein synthesis → pyroptosis + immune activation; members are host-side pathway proteins — hover for notes.</span>");
    D.appendChild(_hostHead);
    if (_hostOpen) {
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
      hgene(88, 998, 52, "TLR4", false, "LPS (lipopolysaccharide) receptor — the classic recognition axis for YB1's outer-membrane LPS; converges into the pro-inflammatory program through the dual adaptors MYD88 (cytosolic branch) and TRIF (endosomal branch → IRF3/IFN)");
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
      sl(16, 1560, "The mechanism band = an academic redraw of transcriptomic mechanism analysis of infected tumor cells · members are host (tumor-cell) side pathway proteins, outside the STM_v1_0 GEM · this figure is a mechanism schematic, not a quantitative model",
        "start", "#5a635c", 8);
    }
    // PAI 桥接(本视图 ↔ 基因组轨道;jumpPai 会切回代谢总览图,属预期)
    const pai = svgEl("text", { x: 16, y: _hostOpen ? 1578 : 1032, fill: "#7a3b9c", "font-size": 9, "font-weight": 700, style: "cursor:pointer", "text-decoration": "underline" });
    pai.textContent = "The membrane-lysis / translocation element genes = the SPI-1/SPI-2 pathogenicity islands → click to open the to-scale genome tracks (reference-genome real coordinates × expression activity)";
    const _paiRun = () => { if (window.SALPANEL && SALPANEL.jumpPai) SALPANEL.jumpPai(); };
    const _paiTip = "<b>Pathogenicity islands = the genomic origin of this view's membrane-lysis / translocation elements</b><br><span style='color:#6b6b6b'>jump to the genome-coordinate panel on the right of the metabolic overview: SPI-1 (62c)/SPI-2 (30c) to-scale tracks + expression states</span>";
    pai.addEventListener("mouseenter", (ev) => tip(ev, _paiTip));
    pai.addEventListener("mousemove", moveTip); pai.addEventListener("mouseleave", hideTip);
    focusable(pai, "jump to the genomic to-scale island tracks", _paiRun, _paiTip);
    D.appendChild(pai);

    el("cp-minfo").innerHTML = "<b>Carrier YB1-v3.0 — delivers its payload through the SPI injection apparatus's «invasion–endocytosis–membrane lysis–intracellular release» pipeline</b>: <b>plan A</b> (PRO) has the bacterium express LLO+DTA directly and lock the ribosome; <b>plan B</b> (EU) delivers a plasmid + RNAP mRNA so the tumor cell's own cytosol produces GSDMD-N pyroptosis. Dose/selectivity/intratumoral live-bacteria magnitudes = the magnitude-badge hover readings (preclinical readings, magnitude-level confidence only); the host (tumor) cell response mechanism band is a literature-curated schematic (click the title bar to expand/collapse). The engineered payload and host-side pathway proteins are outside the STM_v1_0 metabolic model; for the genomic source of the apparatus genes see the «Injection apparatus» view. Directional prediction, wet validation needed.";
  }

  window.SCPVIEWS.vec = {
    render,
    // 载药场景 pro|eu 进深链（可选段 car=）：getter 供核心 syncHash 编码,setter 供恢复路径回放,pick=仪表轨片入口(F2;与 SVG 片同语义,连深链一起回写)
    mode: () => _mode,
    setMode: (k) => { if ((k === "pro" || k === "eu") && _mode !== k) { _mode = k; render(); } },
    pick: pickMode
  };   // 原理图：无 load/reload/stop
})();
