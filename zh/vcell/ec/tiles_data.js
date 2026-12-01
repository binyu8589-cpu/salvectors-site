/* tiles_data.js — 分层图数据（批1 起的教科书级模块特写）。
 * schema（每视图）：
 *   id/title/viewBox/aspect/icZones(→ic 互跳的分区) · zones(胶囊分区;lx/ly?=区名显式位) · nodes("区.代谢物"→[x,y])
 *   nlab(代谢物中文名) · edges({a,b,g(显示基因),rid(通量+KO+必需性四合一键),m(分区),
 *     bow?(扇形偏移) dash?(糖异生/备选琥珀虚线) step?(①..⑩ 教科书步号) lx/ly?=基因标签显式位+anchor?(跨区长边中点出胶囊时钉回)})
 *   badges(每步 ATP/NADH/NADPH/GTP/FADH₂ 记账角标,系数×真实通量实时求和) · kpis(本视图6项)
 *   probes(只取值不画图不可敲的探针 rid——不进边数组=不被必需性扫描) · desc(手工中文酶名,方程/EC走 /api/rxn/meta)
 *   pools(能量账本实时汇总条) · rails/particles(energy 视图:呼吸链匣+化学粒子轨道)
 * 约定沿用 ic：`_t*` 伪 rid=仅绘图结构边；FLIP_RXNS 纠 BiGG 反写方向；零通量=诚实灰。 */
window.TILES = {

  // ════════════════════════ 糖代谢（标杆 1）════════════════════════
  carb: {
    id: "carb", title: "糖代谢 · 糖酵解十步 / 戊糖磷酸 / ED / 糖原 / 糖异生",
    viewBox: [0, 0, 920, 985], aspect: "920 / 985",
    icZones: ["gly", "ppp", "ed"],
    zones: [
      // imp 区名右移让开 ext.Glc 节点圆（原左上角落被节点圆遮「Omp」三字符），文案同步收短
      { id: "imp", label: "糖摄入 · OmpF/C 孔道 + PTS(步①)", lx: 130, ly: 45, x: 60, y: 28, w: 330, h: 106, col: "#2c5fa8", icz: null },
      { id: "gly", label: "糖酵解十步（教科书主干）", x: 255, y: 180, w: 230, h: 665, col: "#2a7f62", icz: "gly" },
      { id: "glg", label: "糖原", x: 92, y: 205, w: 170, h: 165, col: "#8a6d3b", icz: "gly" },
      { id: "ppp", label: "戊糖磷酸支路 · 产 NADPH", x: 560, y: 192, w: 330, h: 300, col: "#0e7c66", icz: "ppp" },
      // ED 区名挪到左下角：左上角被 EDA→G3P 出边弧穿过（区名让线）
      { id: "ed", label: "ED 途径", lx: 566, ly: 580, x: 560, y: 500, w: 170, h: 88, col: "#6b7d2a", icz: "ed" },
      { id: "ana", label: "回补 · 糖异生衔接", x: 545, y: 740, w: 190, h: 75, col: "#7a8580", icz: "tca" },
      { id: "led", label: "能量账本（实时）", x: 775, y: 585, w: 130, h: 160, col: "#b8860b", icz: null }
    ],
    nodes: {
      "ext.Glc": [110, 40], "per.Glc": [110, 92],
      "gly.G6P": [310, 215], "gly.F6P": [310, 290], "gly.FBP": [310, 365],
      "gly.DHAP": [300, 442], "gly.G3P": [385, 442],
      "gly.13dpg": [385, 517], "gly.3PG": [385, 592], "gly.2PG": [385, 667],
      "gly.PEP": [385, 742], "gly.Pyr": [385, 817],
      "glg.G1P": [150, 240], "glg.ADPg": [150, 310], "glg.Glyc": [235, 352],
      "ppp.6PGL": [615, 225], "ppp.6PGC": [615, 300], "ppp.Ru5P": [660, 375],
      "ppp.R5P": [725, 325], "ppp.X5P": [725, 425], "ppp.S7P": [815, 255], "ppp.E4P": [815, 330],
      "ed.KDPG": [640, 545],
      "ana.OAA": [600, 775]
    },
    nlab: {
      Glc: "葡萄糖", G6P: "G6P", F6P: "F6P", FBP: "FBP", DHAP: "DHAP", G3P: "G3P",
      "13dpg": "1,3-BPG", "3PG": "3PG", "2PG": "2PG", PEP: "PEP", Pyr: "丙酮酸",
      G1P: "G1P", ADPg: "ADP-葡萄糖", Glyc: "糖原",
      "6PGL": "6-磷酸葡萄糖酸内酯", "6PGC": "6-磷酸葡萄糖酸", Ru5P: "Ru5P", R5P: "R5P(→核酸)",
      X5P: "X5P", S7P: "S7P", E4P: "E4P(→芳香族)", KDPG: "KDPG", OAA: "OAA(→TCA)"
    },
    edges: [
      // —— 摄入：孔道扩散 + PTS 穿膜磷酸化（十步之①）+ 己糖激酶备选 ——
      { a: "ext.Glc", b: "per.Glc", g: "", rid: "_t_porin", m: "imp" },
      { a: "per.Glc", b: "gly.G6P", g: "ptsG", rid: "GLCptspp", m: "imp", step: "①" },
      { a: "per.Glc", b: "gly.G6P", g: "glk", rid: "HEX1", m: "imp", bow: 30 },
      // —— 糖酵解主干（②-⑩）——
      { a: "gly.G6P", b: "gly.F6P", g: "pgi", rid: "PGI", m: "gly", step: "②" },
      { a: "gly.F6P", b: "gly.FBP", g: "pfkA", rid: "PFK", m: "gly", step: "③", bow: 14 },
      { a: "gly.FBP", b: "gly.DHAP", g: "fbaA", rid: "FBA", m: "gly", step: "④", bow: -12 },
      { a: "gly.FBP", b: "gly.G3P", g: "fbaA", rid: "FBA", m: "gly", bow: 12 },
      { a: "gly.DHAP", b: "gly.G3P", g: "tpiA", rid: "TPI", m: "gly", step: "⑤" },
      { a: "gly.G3P", b: "gly.13dpg", g: "gapA", rid: "GAPD", m: "gly", step: "⑥" },
      { a: "gly.13dpg", b: "gly.3PG", g: "pgk", rid: "PGK", m: "gly", step: "⑦" },
      { a: "gly.3PG", b: "gly.2PG", g: "gpmA", rid: "PGM", m: "gly", step: "⑧" },
      { a: "gly.2PG", b: "gly.PEP", g: "eno", rid: "ENO", m: "gly", step: "⑨" },
      { a: "gly.PEP", b: "gly.Pyr", g: "pykF", rid: "PYK", m: "gly", step: "⑩", bow: 14 },
      // —— 糖异生反向（琥珀虚线）——
      { a: "gly.FBP", b: "gly.F6P", g: "fbp", rid: "FBP", m: "gly", dash: 1, bow: -14 },
      { a: "gly.Pyr", b: "gly.PEP", g: "ppsA", rid: "PPS", m: "gly", dash: 1, bow: -14 },
      // —— 糖原支 ——
      { a: "gly.G6P", b: "glg.G1P", g: "pgm", rid: "PGMT", m: "glg" },
      { a: "glg.G1P", b: "glg.ADPg", g: "glgC", rid: "GLGC", m: "glg" },
      { a: "glg.ADPg", b: "glg.Glyc", g: "glgA", rid: "GLCS1", m: "glg" },
      { a: "glg.Glyc", b: "glg.G1P", g: "glgP", rid: "GLCP", m: "glg", dash: 1 },
      // —— 戊糖磷酸支路（氧化 + 非氧化重组）——
      { a: "gly.G6P", b: "ppp.6PGL", g: "zwf", rid: "G6PDH2r", m: "ppp" },
      { a: "ppp.6PGL", b: "ppp.6PGC", g: "pgl", rid: "PGL", m: "ppp" },
      { a: "ppp.6PGC", b: "ppp.Ru5P", g: "gnd", rid: "GND", m: "ppp", bow: -16 },
      { a: "ppp.Ru5P", b: "ppp.R5P", g: "rpiA", rid: "RPI", m: "ppp" },
      { a: "ppp.Ru5P", b: "ppp.X5P", g: "rpe", rid: "RPE", m: "ppp" },
      { a: "ppp.X5P", b: "gly.G3P", g: "tktA", rid: "TKT1", m: "ppp", bow: 18 },
      { a: "ppp.R5P", b: "ppp.S7P", g: "tktA", rid: "TKT1", m: "ppp", bow: 18 },
      { a: "gly.G3P", b: "ppp.E4P", g: "talA", rid: "TALA", m: "ppp" },
      { a: "ppp.S7P", b: "gly.F6P", g: "talA", rid: "TALA", m: "ppp", bow: -20 },
      { a: "ppp.X5P", b: "gly.F6P", g: "tktA", rid: "TKT2", m: "ppp", bow: 34 },
      { a: "ppp.E4P", b: "gly.G3P", g: "tktA", rid: "TKT2", m: "ppp", bow: -20 },
      // —— ED 途径 ——
      // edd/eda 标签显式钉回 ED 胶囊内（跨区长边中点落在胶囊外；两 eda 平行出边标签并排挂 KDPG 下方）
      { a: "ppp.6PGC", b: "ed.KDPG", g: "edd", rid: "EDD", m: "ed", bow: 12, lx: 648, ly: 524, anchor: "start" },
      { a: "ed.KDPG", b: "gly.G3P", g: "eda", rid: "EDA", m: "ed", bow: 10, lx: 604, ly: 548 },
      { a: "ed.KDPG", b: "gly.Pyr", g: "eda", rid: "EDA", m: "ed", bow: -10, lx: 604, ly: 562 },
      // —— 回补/糖异生衔接（OAA 属能量图，互跳）——
      { a: "gly.PEP", b: "ana.OAA", g: "ppc", rid: "PPC", m: "ana", bow: -16 },
      { a: "ana.OAA", b: "gly.PEP", g: "pck", rid: "PPCK", m: "ana", dash: 1, bow: 14 }
    ],
    badges: [
      { rid: "GLCptspp", note: "−PEP" }, { rid: "PFK", atp: -1 }, { rid: "GAPD", nadh: 1 },
      { rid: "PGK", atp: 1 }, { rid: "PYK", atp: 1 }, { rid: "PPS", atp: -2, note: "ATP→AMP", dy: 22 },
      { rid: "GLGC", atp: -1 }, { rid: "G6PDH2r", nadph: 1 }, { rid: "GND", nadph: 1, note: "−CO₂" }
    ],
    kpis: [
      { l: "µ 生长", g: true, more: "比生长速率 1/h（pFBA 目标）" },
      { l: "摄糖", pick: ["EX_glc__D_e", "GLCptspp"], more: "葡萄糖摄取交换通量" },
      { l: "糖酵解 GAPD", pick: ["GAPD", "PGI"], more: "G3P 脱氢 = 下游糖碳总通量" },
      { l: "PPP zwf", pick: ["G6PDH2r"], more: "戊糖磷酸支路 · 产 NADPH" },
      { l: "ED edd", pick: ["EDD"], more: "ED 途径入口（细菌特有备用降解路）" },
      { l: "糖原 glgC", pick: ["GLGC"], more: "ADP-葡萄糖合成 = 糖原合成承诺步" }
    ],
    probes: ["EX_glc__D_e", "GLCt2pp"],
    pools: [
      { id: "ATP", label: "ATP 净产", col: "#c9a028", at: [840, 618], types: ["atp"] },
      { id: "NADH", label: "NADH 净产", col: "#8b5e9e", at: [840, 668], types: ["nadh"] },
      { id: "NADPH", label: "NADPH 产", col: "#0e7c66", at: [840, 718], types: ["nadph"] }
    ],
    desc: {
      ptsG: ["PTS 葡萄糖透性酶", "Glc(外) + PEP → G6P + Pyr(内)", "基团转位：穿膜同时磷酸化，PEP 是磷酸供体（步①）；ptsG/ptsH/ptsI/crr 复合"],
      glk: ["己糖激酶(备选)", "Glc + ATP → G6P + ADP", "非 PTS 入口；葡萄糖 PTS 主导时恒 0 通量（诚实灰）"],
      pgm: ["磷酸葡萄糖变位酶", "G6P ⇌ G1P", "把 G6P 引向糖原合成；与糖酵解的 gpmA/gpmM 是两个不同的酶"],
      gpmA: ["磷酸甘油酸变位酶", "3PG ⇌ 2PG", "糖酵解第⑧步；gpmA/gpmM 同工酶"],
      glgC: ["ADP-葡萄糖焦磷酸化酶", "G1P + ATP → ADP-葡萄糖 + PPi", "糖原合成承诺步（受 FBP 别构激活）"],
      glgA: ["糖原合酶", "ADP-葡萄糖 → 糖原(+n) + ADP", "链延伸"],
      glgP: ["糖原磷酸化酶", "糖原 + Pi → G1P", "降解方向（琥珀虚线）；糖原→G1P→G6P 再入糖酵解"],
      pgl: ["6-磷酸葡萄糖酸内酯酶", "6PGL → 6PGC", "PPP 氧化支第 2 步"],
      gnd: ["6-磷酸葡萄糖酸脱氢酶", "6PGC → Ru5P + CO₂ + NADPH", "PPP 氧化支第 3 步：脱羧产 NADPH"],
      rpe: ["核酮糖-5-磷酸差向异构酶", "Ru5P ⇌ X5P", "非氧化重组入口"],
      rpiA: ["核糖-5-磷酸异构酶", "Ru5P ⇌ R5P", "R5P 供核酸(PRPP)；rpiA/rpiB 同工酶"],
      tktA: ["转酮醇酶", "X5P+R5P⇌S7P+G3P ｜ X5P+E4P⇌F6P+G3P", "PPP 非氧化重组；tktA/tktB 同工酶"],
      talA: ["转醛醇酶", "G3P + S7P ⇌ F6P + E4P", "把 PPP 拉回糖酵解主干"],
      ppsA: ["PEP 合成酶", "Pyr + ATP → PEP + AMP + Pi", "糖异生最贵一步（相当于耗 2 ATP）"],
      fbp: ["果糖-1,6-二磷酸酶", "FBP + H₂O → F6P + Pi", "糖异生关键步：绕过不可逆的 PFK"],
      pck: ["PEP 羧激酶", "OAA + ATP → PEP + CO₂ + ADP", "乙酸/脂肪酸碳源上的糖异生必经；OAA 由能量图来"]
    }
  },

  // ════════════════════════ 能量 · TCA（标杆 2）════════════════════════
  energy: {
    id: "energy", title: "能量 · TCA 循环 / 乙醛酸支路 / 呼吸链穹顶 / 混合酸发酵",
    viewBox: [0, 0, 1080, 860], aspect: "1080 / 860",
    icZones: ["tca", "glx", "ferm"],
    zones: [
      { id: "dome", label: "呼吸链 · 氧化磷酸化（内膜穹顶 · 点匣可敲除 · 醌池 Q：有氧 UQ₈/无氧 MQ）", x: 70, y: 28, w: 950, h: 196, col: "#2c5fa8", icz: null },
      { id: "hub", label: "丙酮酸枢纽", x: 110, y: 250, w: 220, h: 300, col: "#8a6d3b", icz: "gly" },
      { id: "tca", label: "TCA 循环（8 步环）", x: 440, y: 300, w: 360, h: 340, col: "#2c5fa8", icz: "tca" },
      { id: "glx", label: "乙醛酸支路", x: 560, y: 415, w: 130, h: 112, col: "#3a7ca5", icz: "glx" },
      { id: "anap", label: "回补 · 苹果酸酶", x: 110, y: 555, w: 220, h: 105, col: "#7a8580", icz: "tca" },
      { id: "ferm", label: "混合酸发酵（无氧时激活 · 再生 NAD⁺）", x: 70, y: 665, w: 400, h: 172, col: "#8a6d3b", icz: "ferm" }
    ],
    nodes: {
      "ext.O2": [520, 52],
      "hub.Pyr": [200, 300], "hub.AcCoA": [200, 420], "anap.PEP": [200, 600],
      "tca.OAA": [620, 320], "tca.Cit": [726, 364], "tca.ICit": [770, 470], "tca.aKG": [726, 576],
      "tca.ScCoA": [620, 620], "tca.Succ": [514, 576], "tca.Fum": [470, 470], "tca.Mal": [514, 364],
      "glx.Glyox": [622, 468],
      "ferm.For": [100, 690], "ferm.ForX": [100, 790],
      "ferm.Lac": [130, 740], "ferm.AcP": [250, 700], "ferm.Ac": [250, 770],
      "ferm.Acd": [370, 700], "ferm.EtOH": [370, 770]
    },
    nlab: {
      O2: "O₂(点击切换有氧/无氧)", Pyr: "丙酮酸(←糖代谢)", AcCoA: "乙酰CoA", PEP: "PEP(←糖代谢)",
      OAA: "OAA", Cit: "柠檬酸", ICit: "异柠檬酸", aKG: "αKG", ScCoA: "琥珀酰CoA",
      Succ: "琥珀酸", Fum: "延胡索酸", Mal: "苹果酸", Glyox: "乙醛酸",
      For: "甲酸", ForX: "→ 胞外", Lac: "乳酸", AcP: "乙酰磷酸", Ac: "乙酸", Acd: "乙醛", EtOH: "乙醇"
    },
    edges: [
      // —— 丙酮酸枢纽：有氧门户 PDH / 无氧裂解 PFL ——
      { a: "hub.Pyr", b: "hub.AcCoA", g: "aceE", rid: "PDH", m: "hub", bow: 14 },
      { a: "hub.Pyr", b: "hub.AcCoA", g: "pflB", rid: "PFL", m: "hub", bow: -14, dash: 1 },
      { a: "hub.Pyr", b: "ferm.For", g: "pflB", rid: "PFL", m: "ferm", bow: 10 },
      // —— TCA 八步环（AcCoA/OAA 双入 Cit）——
      { a: "hub.AcCoA", b: "tca.Cit", g: "gltA", rid: "CS", m: "tca", bow: 30 },
      { a: "tca.OAA", b: "tca.Cit", g: "gltA", rid: "CS", m: "tca" },
      { a: "tca.Cit", b: "tca.ICit", g: "acnA", rid: "ACONTa", m: "tca" },
      { a: "tca.ICit", b: "tca.aKG", g: "icd", rid: "ICDHyr", m: "tca" },
      { a: "tca.aKG", b: "tca.ScCoA", g: "sucA", rid: "AKGDH", m: "tca" },
      { a: "tca.ScCoA", b: "tca.Succ", g: "sucC", rid: "SUCOAS", m: "tca" },
      { a: "tca.Succ", b: "tca.Fum", g: "sdhA", rid: "SUCDi", m: "tca" },
      { a: "tca.Fum", b: "tca.Mal", g: "fumA", rid: "FUM", m: "tca" },
      { a: "tca.Mal", b: "tca.OAA", g: "mdh", rid: "MDH", m: "tca" },
      // —— 乙醛酸支路（乙酸碳源点亮）：绕过两步脱羧 ——
      { a: "tca.ICit", b: "glx.Glyox", g: "aceA", rid: "ICL", m: "glx", bow: 10 },
      { a: "tca.ICit", b: "tca.Succ", g: "aceA", rid: "ICL", m: "glx", bow: -18 },
      { a: "glx.Glyox", b: "tca.Mal", g: "aceB", rid: "MALS", m: "glx", bow: -10 },
      { a: "hub.AcCoA", b: "tca.Mal", g: "aceB", rid: "MALS", m: "glx", bow: 24 },
      // —— 回补 / 苹果酸酶 ——
      { a: "anap.PEP", b: "tca.OAA", g: "ppc", rid: "PPC", m: "anap" },
      { a: "tca.OAA", b: "anap.PEP", g: "pck", rid: "PPCK", m: "anap", dash: 1, bow: 12 },
      { a: "tca.Mal", b: "hub.Pyr", g: "maeA", rid: "ME1", m: "anap", bow: 16 },
      { a: "tca.Mal", b: "hub.Pyr", g: "maeB", rid: "ME2", m: "anap", bow: -14 },
      // —— 混合酸发酵出口 ——
      { a: "hub.Pyr", b: "ferm.Lac", g: "ldhA", rid: "LDH_D", m: "ferm" },
      { a: "hub.AcCoA", b: "ferm.AcP", g: "pta", rid: "PTAr", m: "ferm" },
      { a: "ferm.AcP", b: "ferm.Ac", g: "ackA", rid: "ACKr", m: "ferm" },
      { a: "hub.AcCoA", b: "ferm.Acd", g: "adhE", rid: "ACALD", m: "ferm", bow: -12 },
      { a: "ferm.Acd", b: "ferm.EtOH", g: "adhE", rid: "ALCD2x", m: "ferm" },
      { a: "ferm.For", b: "ferm.ForX", g: "focA", rid: "FORt2pp", m: "ferm" }
    ],
    badges: [
      { rid: "PDH", nadh: 1 }, { rid: "ICDHyr", nadph: 1 }, { rid: "AKGDH", nadh: 1 },   // icd=iML1515 ICDHyr 按 NADP/NADPH 计量（旧版误记 nadh，NADH 账本多算 ~6.9）
      { rid: "SUCOAS", atp: 1 }, { rid: "SUCDi", fadh2: 1 }, { rid: "MDH", nadh: 1 },   // sucC/sucD=ADP/ATP 型（琥珀酰CoA 合成酶），旧版误记 GDP/GTP 漏进 ATP 账本
      { rid: "PFL", note: "0 ATP" }, { rid: "LDH_D", nadh: -1 },
      { rid: "ACALD", nadh: -1 }, { rid: "ALCD2x", nadh: -1 }, { rid: "ACKr", atp: 1, note: "反向耗ATP" }
    ],
    kpis: [
      { l: "µ 生长", g: true, more: "比生长速率 1/h（pFBA 目标）" },
      { l: "TCA CS", pick: ["CS"], more: "柠檬酸合酶 = TCA 入口通量" },
      { l: "呼吸链 Nuo", pick: ["NADH16pp", "NADH5"], more: "NADH 脱氢酶(复合体Ⅰ) = 电子传递主路" },
      { l: "ATP 合酶", pick: ["ATPS4rpp"], more: "氧化磷酸化产 ATP（负值=无氧反转耗 ATP 保 PMF）" },
      { l: "O₂ 摄取", pick: ["EX_o2_e"], more: "末端氧化酶耗氧（无氧=0）" },
      { l: "发酵 PFL", pick: ["PFL", "LDH_D"], more: "丙酮酸甲酸裂解酶 = 无氧发酵入口" }
    ],
    probes: ["EX_o2_e", "EX_ac_e", "EX_lac__D_e", "EX_etoh_e", "EX_for_e", "NADH17pp"],
    pools: [
      { id: "ATP", label: "底物级 ATP", col: "#c9a028", at: [960, 300], types: ["atp"] },
      { id: "NADH", label: "NADH 净产", col: "#8b5e9e", at: [960, 350], types: ["nadh"] },
      { id: "FADH₂", label: "FADH₂ 产", col: "#c97b2a", at: [960, 400], types: ["fadh2"] }
    ],
    // 呼吸链匣（IM 上，data-rid 可敲除）——主承运实线 / 备选灰注。
    // 醌载体口径：有氧主链（NuoⅠ/Cyo/Cyd/SUCDi）承运泛醌 UQ₈；MQ（甲萘醌）只在无氧臂
    // （ndh 的 NADH17pp 偶联/Tor/Frd）——池标签与方程按此区分（旧版全标 MQ 名不副实）。
    rails: [
      { rid: "NADH16pp", g: "nuoA-N", x: 150, y: 118, w: 92, label: "Nuo Ⅰ", sub: "泵4H⁺ · UQ", col: "#2c5fa8", main: 1 },
      { rid: "NADH5", g: "ndh", x: 150, y: 162, w: 92, label: "ndh Ⅱ", sub: "不泵H⁺ · 备选", col: "#9aa6a0" },
      { rid: "CYTBO3_4pp", g: "cyoA", x: 320, y: 118, w: 92, label: "Cyo bo₃", sub: "泵4H⁺ · O₂", col: "#2c5fa8", main: 1 },
      { rid: "CYTBDpp", g: "cydA", x: 320, y: 162, w: 92, label: "cyd bd", sub: "微氧亲和 · 备选", col: "#9aa6a0" },
      { rid: "ATPS4rpp", g: "atpA", x: 442, y: 118, w: 92, label: "F₁F₀ ATP合酶", sub: "4H⁺/ATP（可反转）", col: "#c9a028", main: 1 },
      { rid: "THD2pp", g: "pntA", x: 556, y: 162, w: 92, label: "PntAB 转氢", sub: "NADH⇌NADPH", col: "#8b5e9e" },
      // Nar 绑泛醌醇型 NO3R1pp（无氧+NO₃⁻ 实测载流支 10.0；同酶 MQ 型 NO3R2pp pFBA 下 0——绑错支则轨道恒灭）
      { rid: "NO3R1pp", g: "narG", x: 672, y: 118, w: 92, label: "Nar", sub: "Q→NO₃⁻ · 泵2H⁺", col: "#5a8f3a", ea: "no3" },
      { rid: "TMAOR1pp", g: "torA", x: 770, y: 118, w: 92, label: "Tor", sub: "周质TMAO · 不泵", col: "#5a8f3a", ea: "tmao" },
      { rid: "FRD2", g: "frdA", x: 868, y: 118, w: 92, label: "Frd", sub: "MQ→延胡索酸(无氧)", col: "#8a6d3b" }
    ],
    // 化学粒子轨道（通量门控；gate=rid 真通量>0.01 才亮）
    particles: [
      { id: "en_etr_nadh", d: "M150,196 C150,210 128,206 122,196", col: "#c0392b", n: 2, sp: 0.012, gate: "NADH16pp" },
      { id: "en_etr_q1", d: "M242,135 C258,135 268,135 282,135", col: "#c0392b", n: 2, sp: 0.012, gate: "NADH16pp" },
      { id: "en_etr_o2", d: "M520,66 C520,90 420,96 372,112", col: "#7a3b9c", n: 2, sp: 0.011, gate: "CYTBO3_4pp" },
      { id: "en_hp_nuo", d: "M170,116 L170,80", col: "#b8860b", n: 2, sp: 0.013, gate: "NADH16pp" },
      { id: "en_hp_cyo", d: "M340,116 L340,80", col: "#b8860b", n: 2, sp: 0.013, gate: "CYTBO3_4pp" },
      { id: "en_hp_nar", d: "M692,116 L692,80", col: "#b8860b", n: 1, sp: 0.012, gate: "NO3R1pp" },
      { id: "en_hp_atp", d: "M488,116 L488,80", col: "#b8860b", n: 3, sp: 0.011, gate: "ATPS4rpp", revflux: 1 },
      // MQ 馈线粒子：只门控 MQ 型承运支（NADH17pp/TMAOR1pp/NO3R2pp——NO3R1pp 走 UQ，不在此线）
      { id: "en_qfeed_mq", d: "M272,146 C300,160 340,168 372,162", col: "#5a8f3a", n: 2, sp: 0.010, gateAny: ["NADH17pp", "TMAOR1pp", "NO3R2pp"] }
    ],
    desc: {
      aceE: ["丙酮酸脱氢酶复合体", "Pyr + CoA + NAD → AcCoA + CO₂ + NADH", "有氧下糖碳进 TCA 的门户；aceE/aceF/lpd 三亚基复合体"],
      pflB: ["丙酮酸甲酸裂解酶", "Pyr → 甲酸 + AcCoA", "无氧活性（遇 O₂ 失活）——不产 NADH、不耗 ATP，发酵最省的 AcCoA 来源"],
      acnA: ["乌头酸酶", "柠檬酸 ⇌ 异柠檬酸", "TCA 第 2/3 步（经顺乌头酸中间体）；acnA/acnB 同工酶"],
      icd: ["异柠檬酸脱氢酶", "ICit + NADP → aKG + CO₂ + NADPH", "TCA 第一次氧化脱羧"],
      sucA: ["αKG 脱氢酶复合体", "aKG + CoA + NAD → ScCoA + CO₂ + NADH", "TCA 第二次氧化脱羧；sucA/sucB/lpd"],
      sucC: ["琥珀酰CoA 合成酶", "ScCoA + Pi ⇌ Succ + ATP", "TCA 唯一底物水平磷酸化步；该步数据库书写方向与合成方向相反，图上已按合成方向校正；sucC/sucD"],
      sdhA: ["琥珀酸脱氢酶(SUCDi)", "Succ + FAD ⇌ Fum + FADH₂", "TCA 与呼吸链的交点：复合体Ⅱ（FADH₂ 电子直接进醌池）"],
      fumA: ["延胡索酸酶", "Fum + H₂O ⇌ Mal", "水合一步；fumA(有氧)/fumC 同工酶"],
      mdh: ["苹果酸脱氢酶", "Mal + NAD ⇌ OAA + NADH", "闭环再生 OAA——TCA 的书挡"],
      aceA: ["异柠檬酸裂合酶", "ICit → 乙醛酸 + 琥珀酸", "乙醛酸支路第一步：乙酸/脂肪酸上生长的钥匙（绕过两步脱羧保碳）"],
      aceB: ["苹果酸合酶", "乙醛酸 + AcCoA → Mal", "支路第二步；aceB/glcB 同工酶"],
      ppc: ["PEP 羧化酶", "PEP + CO₂ → OAA", "回补反应：抽走 TCA 中间体合成氨基酸后补环"],
      pck: ["PEP 羧激酶", "OAA + ATP → PEP + CO₂", "糖异生起点（乙酸碳源必需）；琥珀虚线"],
      maeA: ["苹果酸酶", "Mal + NAD → Pyr + CO₂ + NADH", "分流回丙酮酸；maeA(NAD)/maeB(NADP)"],
      ldhA: ["D-乳酸脱氢酶", "Pyr + NADH → 乳酸 + NAD⁺", "发酵支：再生 NAD⁺"],
      pta: ["磷酸转乙酰酶", "AcCoA ⇌ 乙酰磷酸", "可逆；溢流（葡萄糖）正向、乙酸同化反向"],
      ackA: ["乙酸激酶", "乙酰磷酸 ⇌ 乙酸 + ATP", "溢流产 ATP / 同化耗 ATP——该步数据库书写方向与合成方向相反，图上已按合成方向校正"],
      adhE: ["乙醛/乙醇脱氢酶", "AcCoA→乙醛→乙醇（两步连催）", "发酵末端双功能酶；净耗 2 NADH 再生 NAD⁺"],
      focA: ["甲酸通道", "甲酸 → 胞外", "可进一步裂解为 H₂+CO₂（Fhl）；无氧出口之一"],
      "nuoA-N": ["NADH 脱氢酶Ⅰ(复合体Ⅰ)", "NADH + UQ + 4H⁺(内) → NAD⁺ + UQH₂ + 4H⁺(外)", "主 NADH 入口 · 泵 4H⁺（有氧时将电子传递给泛醌 UQ₈）；nuoA-N 14 亚基大复合体"],
      ndh: ["NADH 脱氢酶Ⅱ", "NADH + Q → NAD⁺ + QH₂", "备用脱氢酶：不泵 H⁺（省表达成本）——两种醌偶联（UQ 型=NADH5 / MQ 型=NADH17pp）；葡萄糖 pFBA 下恒 0（诚实灰）"],
      cyoA: ["细胞色素bo₃ 氧化酶", "UQH₂ + ½O₂ + 4H⁺(内) → UQ + H₂O + 4H⁺(外)", "有氧主末端氧化酶 · 泵 4H⁺"],
      cydA: ["细胞色素bd 氧化酶", "UQH₂ + ½O₂ → UQ + H₂O", "高 O₂ 亲和 · 不泵 H⁺；微氧/氮胁迫下诱导（备选灰）"],
      atpA: ["F₁F₀ ATP 合酶", "ADP + Pi + 4H⁺(外) ⇌ ATP + 4H⁺(内)", "PMF → ATP；无氧不足时反转耗 ATP 泵 H⁺ 保膜势"],
      pntA: ["膜联转氢酶", "NADH + NADP ⇌ NAD + NADPH", "用 PMF 驱动的 NADPH 供给"],
      narG: ["硝酸盐还原酶 Nar", "QH₂ + NO₃⁻ + 2H⁺(内) → Q + NO₂⁻ + H₂O + 2H⁺(外)", "无氧+NO₃⁻ 交替受体主路 · 泵 2H⁺（图面画泛醌醇型 NO3R1pp·同酶 MQ 型=NO3R2pp；点 NO₃⁻ 徽标供受体）"],
      torA: ["TMAO 还原酶 Tor", "MQH₂ + TMAO → MQ + TMA", "周质侧反应 · 不泵 H⁺（诚实无 H⁺ 粒子）"],
      frdA: ["延胡索酸还原酶", "MQH₂ + Fum → MQ + Succ", "无氧反向呼吸：延胡索酸当电子受体（与 SUCDi 互为镜像）"]
    }
  },

  // ════════════════════════ 膜·壁·LPS（批2）════════════════════════
  env: {
    id: "env", title: "膜·壁·LPS · 肽聚糖装配 / 脂质A-LPS / 脂肪酸 / 磷脂",
    viewBox: [0, 0, 1080, 900], aspect: "1080 / 900",
    icZones: ["wall", "fa", "pl"],
    zones: [
      { id: "glcn", label: "氨基糖前体 · F6P→UDP-GlcNAc（胞质）", x: 60, y: 28, w: 400, h: 240, col: "#2a7f62", icz: "wall" },
      { id: "dal", label: "D-Ala 支路（抗生素靶富集）", x: 490, y: 28, w: 280, h: 240, col: "#8a6d3b", icz: "wall" },
      { id: "pg", label: "肽聚糖单体装配 murA-F → 脂质I/II（胞质面）", x: 60, y: 292, w: 710, h: 250, col: "#2c5fa8", icz: "wall" },
      { id: "wall", label: "穿膜翻转 · 交联成壁（周质）", x: 60, y: 566, w: 400, h: 300, col: "#7a3b9c", icz: "wall" },
      { id: "lps", label: "脂质A→KDO₂-脂质A→LPS（→外膜外叶）", x: 490, y: 566, w: 290, h: 300, col: "#c0392b", icz: "wall" },
      { id: "fa", label: "脂肪酸合成 · 丙二酰ACP 延伸环", x: 800, y: 28, w: 220, h: 508, col: "#b8860b", icz: "fa" },
      // pl 区名收短：全名尾部「(→内膜)」压到右上角「总图」chip（既有 2.7×11px 碰撞）
      { id: "pl", label: "磷脂 · PA→CDP-DAG→PE/PG/CL", x: 800, y: 566, w: 220, h: 300, col: "#0e7c66", icz: "pl" }
    ],
    nodes: {
      "glcn.F6P": [110, 70], "glcn.GlcN6P": [110, 130], "glcn.GlcN1P": [110, 190], "glcn.AcGlcN1P": [240, 190],
      "glcn.UDPGNAc": [370, 130],
      "dal.LAla": [530, 70], "dal.DAla": [530, 130], "dal.DADA": [620, 130], "dal.DGlu": [530, 190], "dal.mDAP": [620, 190], "dal.LGlu": [530, 250],
      "pg.MurNAcE": [130, 330], "pg.UDPMurNAc": [110, 395], "pg.MurCp": [230, 330], "pg.MurDp": [230, 440], "pg.MurEp": [350, 440], "pg.MurFp": [350, 330],
      "pg.LipidI": [470, 370], "pg.LipidII": [590, 370],
      "wall.MurJ": [130, 640], "wall.PG": [280, 700], "wall.LT": [280, 780],
      "lps.UDPGNAc2": [530, 640], "lps.LipidA": [620, 640], "lps.KDOLipA": [700, 640], "lps.LPS": [740, 720],
      "fa.AcCoA": [850, 70], "fa.MalCoA": [960, 70], "fa.MalACP": [960, 140], "fa.AcACP": [960, 210],
      "fa.3OH140": [905, 290], "fa.3HMR": [850, 360],
      "fa.PalmACP": [905, 430], "fa.UnsatACP": [905, 500],
      "pl.G3P": [850, 620], "pl.LPA": [850, 690], "pl.PA": [940, 690], "pl.CDPDAG": [940, 760], "pl.PS": [850, 830], "pl.PE": [940, 830], "pl.PG": [850, 760]
    },
    nlab: {
      F6P: "F6P(←糖代谢)", GlcN6P: "GlcN-6P", GlcN1P: "GlcN-1P", AcGlcN1P: "GlcNAc-1P", UDPGNAc: "UDP-GlcNAc ★分叉",
      LAla: "L-Ala", DAla: "D-Ala", DADA: "D-Ala-D-Ala", DGlu: "D-Glu", mDAP: "mDAP(←氨基酸)", LGlu: "L-Glu(←Glu 池)",
      MurNAcE: "UDP-MurNAc-烯醇", UDPMurNAc: "UDP-MurNAc", MurCp: "+L-Ala", MurDp: "+D-Glu", MurEp: "+mDAP", MurFp: "+D-Ala₂", LipidI: "脂质I", LipidII: "脂质II",
      MurJ: "翻转酶 MurJ", PG: "肽聚糖链", LT: "转肽交联(青霉素靶)",
      UDPGNAc2: "UDP-GlcNAc", LipidA: "脂质A", KDOLipA: "KDO₂-脂质A", LPS: "LPS →外膜外叶",
      AcCoA: "乙酰CoA", MalCoA: "丙二酰CoA", MalACP: "丙二酰ACP", AcACP: "乙酰ACP",
      "3OH140": "3-OH-C14-ACP", "3HMR": "3-HMR-ACP", PalmACP: "棕榈酰ACP", UnsatACP: "不饱和脂酰ACP(示意)",
      G3P: "甘油3P", LPA: "溶血PA", PA: "磷脂酸 PA", CDPDAG: "CDP-DAG", PS: "PS", PE: "PE", PG: "PG(→CL)"
    },
    edges: [
      // —— 氨基糖前体：F6P → UDP-GlcNAc（壁与 LPS 的共同入口）——
      { a: "glcn.F6P", b: "glcn.GlcN6P", g: "glmS", rid: "GF6PTA", m: "glcn" },
      { a: "glcn.GlcN6P", b: "glcn.GlcN1P", g: "glmM", rid: "PGAMT", m: "glcn" },
      { a: "glcn.GlcN1P", b: "glcn.AcGlcN1P", g: "glmU", rid: "G1PACT", m: "glcn" },
      { a: "glcn.AcGlcN1P", b: "glcn.UDPGNAc", g: "glmU", rid: "UAGDP", m: "glcn" },
      // —— D-Ala 支路：L-Ala→D-Ala→D-Ala-D-Ala；D-Glu 由 Glu 差向（murI）——
      { a: "dal.LAla", b: "dal.DAla", g: "alr", rid: "ALAR", m: "dal", bow: 14 },
      { a: "dal.DAla", b: "dal.DADA", g: "ddlB", rid: "ALAALAr", m: "dal" },
      { a: "dal.LGlu", b: "dal.DGlu", g: "murI", rid: "GLUR", m: "dal" },
      // —— 肽聚糖单体五步装配（murA/murB 先修饰糖；murC-F 逐个加氨基酸，边端点=该步装入的残基）——
      { a: "glcn.UDPGNAc", b: "pg.MurNAcE", g: "murA", rid: "UAGCVT", m: "pg", bow: -30 },
      { a: "pg.MurNAcE", b: "pg.UDPMurNAc", g: "murB", rid: "UAPGR", m: "pg" },
      { a: "pg.UDPMurNAc", b: "pg.MurCp", g: "murC", rid: "UAMAS", m: "pg" },
      { a: "pg.MurCp", b: "pg.MurDp", g: "murD", rid: "UAMAGS", m: "pg" },
      { a: "pg.MurDp", b: "pg.MurEp", g: "murE", rid: "UAAGDS", m: "pg" },
      { a: "pg.MurEp", b: "pg.MurFp", g: "murF", rid: "UGMDDS", m: "pg", bow: 14 },
      { a: "pg.MurFp", b: "pg.LipidI", g: "mraY", rid: "PAPPT3", m: "pg" },
      { a: "dal.DGlu", b: "pg.MurDp", g: "", rid: "_t_glu_add", m: "pg", bow: 18 },
      { a: "dal.mDAP", b: "pg.MurEp", g: "", rid: "_t_mdap_add", m: "pg", bow: 18 },
      { a: "dal.DADA", b: "pg.MurFp", g: "", rid: "_t_dada_add", m: "pg", bow: -18 },
      { a: "glcn.UDPGNAc", b: "pg.LipidII", g: "", rid: "_t_gn2lii", m: "pg" },
      { a: "pg.LipidI", b: "pg.LipidII", g: "murG", rid: "UAGPT3", m: "pg" },
      // —— 穿膜 + 交联（周质侧；结构显示非计量步）——
      { a: "pg.LipidII", b: "wall.MurJ", g: "murJ", rid: "MPTG", m: "wall", bow: -14 },
      { a: "wall.MurJ", b: "wall.PG", g: "", rid: "_t_pgsyn", m: "wall" },
      { a: "wall.PG", b: "wall.LT", g: "", rid: "_t_cross", m: "wall" },
      // —— LPS 支：UDP-GlcNAc → 脂质A → KDO₂-脂质A → LPS → 外膜 ——
      { a: "glcn.UDPGNAc", b: "lps.UDPGNAc2", g: "lpxA", rid: "UAGAAT", m: "lps", bow: 30 },
      { a: "lps.UDPGNAc2", b: "lps.LipidA", g: "lpxC", rid: "UHGADA", m: "lps", step: "★" },
      { a: "lps.LipidA", b: "lps.KDOLipA", g: "waaA", rid: "MOAT2", m: "lps" },
      { a: "lps.KDOLipA", b: "lps.LPS", g: "msbA", rid: "K2L4Aabcpp", m: "lps" },
      { a: "lps.LPS", b: "lps.LPS", g: "", rid: "_t_lpo", m: "lps" },
      { a: "lps.KDOLipA", b: "lps.LPS", g: "lptD", rid: "K2L4Aabctex", m: "lps", bow: -16 },
      // —— 脂肪酸延伸环（缩合→还原→脱水→再还原；以 C14 链为代表）——
      { a: "fa.AcCoA", b: "fa.MalCoA", g: "accABCD", rid: "ACCOAC", m: "fa" },
      { a: "fa.MalCoA", b: "fa.MalACP", g: "fabD", rid: "MCOATA", m: "fa" },
      { a: "fa.AcCoA", b: "fa.AcACP", g: "fabH", rid: "ACOATA", m: "fa", bow: -26 },
      { a: "fa.MalACP", b: "fa.3OH140", g: "fabB", rid: "3OAS140", m: "fa", bow: 16 },
      { a: "fa.AcACP", b: "fa.3OH140", g: "", rid: "_t_ks", m: "fa" },
      { a: "fa.3OH140", b: "fa.3HMR", g: "fabG", rid: "3OAR140", m: "fa" },
      { a: "fa.3OH140", b: "fa.3HMR", g: "fabZ", rid: "3HAD140", m: "fa", bow: 22 },
      { a: "fa.3HMR", b: "fa.PalmACP", g: "fabI", rid: "EAR140x", m: "fa", bow: -18 },
      { a: "fa.PalmACP", b: "fa.UnsatACP", g: "fabA", rid: "T2DECAI", m: "fa", dash: 1 },   // T2DECAI=反式→顺式异构（fabA 专属·不饱和支；fabZ 只做脱水——GPR 核对修正）
      { a: "fa.3HMR", b: "fa.MalACP", g: "", rid: "_t_cycle", m: "fa", dash: 1 },
      // —— 磷脂：G3P 酰化 → PA → CDP-DAG → PE/PG ——
      { a: "fa.PalmACP", b: "pl.LPA", g: "", rid: "_t_acyl", m: "fa" },
      { a: "pl.G3P", b: "pl.LPA", g: "plsB", rid: "G3PAT160", m: "pl" },
      { a: "pl.LPA", b: "pl.PA", g: "plsC", rid: "AGPAT160", m: "pl" },
      { a: "pl.PA", b: "pl.CDPDAG", g: "cdsA", rid: "DASYN160", m: "pl" },
      { a: "pl.CDPDAG", b: "pl.PS", g: "pssA", rid: "PSSA160", m: "pl" },
      { a: "pl.PS", b: "pl.PE", g: "psd", rid: "PSD160", m: "pl" },
      { a: "pl.CDPDAG", b: "pl.PG", g: "pgsA", rid: "PGSA160", m: "pl", bow: 16 },
      { a: "pl.PG", b: "pl.PE", g: "", rid: "_t_im", m: "pl" }
    ],
    badges: [
      { rid: "G1PACT", note: "−CoA" }, { rid: "UAGDP", note: "−PPi" },
      { rid: "UAGCVT", note: "磷霉素靶" }, { rid: "UHGADA", note: "★抗菌靶" },
      { rid: "UAMAS", atp: -1 }, { rid: "UAMAGS", atp: -1 }, { rid: "UAAGDS", atp: -1 },
      { rid: "UGMDDS", atp: -1 }, { rid: "PAPPT3", note: "锚C55" }, { rid: "UAGPT3", note: "+GlcNAc" },
      { rid: "ALAALAr", atp: -1 }, { rid: "UAPGR", nadph: -1 },
      { rid: "ACCOAC", atp: -1 }, { rid: "3OAS140", note: "−CO₂" }, { rid: "3OAR140", nadph: -1 },
      { rid: "EAR140x", nadh: -1 }, { rid: "MCOATA", note: "ACP 转酰" }
    ],
    kpis: [
      { l: "µ 生长", g: true, more: "比生长速率 1/h（pFBA 目标）" },
      { l: "UDP-GlcNAc 池", pick: ["GF6PTA"], more: "F6P→GlcN-6P = 壁/LPS 共同入口通量" },
      { l: "肽聚糖装配", pick: ["UAGCVT"], more: "murA 步 = 胞壁承诺步（磷霉素靶）" },
      { l: "LPS 支", pick: ["UHGADA"], more: "lpxC 步 = 脂质A 承诺步（抗菌靶）" },
      { l: "脂肪酸 acc", pick: ["ACCOAC"], more: "乙酰CoA 羧化 = FA 合成入口" },
      { l: "磷脂 plsB", pick: ["G3PAT160"], more: "G3P 酰化 = 磷脂骨架入口" }
    ],
    probes: ["BIOMASS_Ec_iML1515_core_75p37M"],
    pools: [
      { id: "ATP", label: "装配耗 ATP", col: "#c9a028", at: [140, 812], types: ["atp"] },
      { id: "NADPH", label: "还原当量", col: "#0e7c66", at: [140, 862], types: ["nadph", "nadh"] }
    ],
    desc: {
      glmS: ["谷氨酰胺果糖-6-磷酸转氨酶", "F6P + Gln → GlcN-6P + Glu", "氨基糖入口：把谷氨酰胺的氮装到糖上；壁与 LPS 共同前体"],
      glmM: ["磷酸葡萄糖胺变位酶", "GlcN-6P → GlcN-1P", "把磷酸基从 6 位挪到 1 位，准备接 UDP"],
      glmU: ["双功能酶（乙酰化+尿苷酰化）", "GlcN-1P→GlcNAc-1P→UDP-GlcNAc", "两步连催：先 N-乙酰化再接 UTP——UDP-GlcNAc 是壁/LPS 的总分叉点"],
      alr: ["丙氨酸消旋酶", "L-Ala ⇌ D-Ala", "供肽聚糖第 4/5 位 D-Ala；D-环丝氨酸靶（alr/dadX 双拷贝）"],
      ddlB: ["D-Ala-D-Ala 连接酶", "2 D-Ala + ATP → D-Ala-D-Ala", "二肽组装（vanA 型耐药也在此步）；murF 的底物"],
      murI: ["谷氨酸消旋酶", "L-Glu ⇌ D-Glu", "供肽聚糖第 3 位 D-Glu（murD 装入）"],
      murA: ["UDP-NAG 烯醇丙酮酸转移酶", "UDP-GlcNAc + PEP → UDP-MurNAc", "胞壁承诺步；磷霉素共价靶（Cys115）——该步单基因（murA）"],
      murB: ["UDP-MurNAc 脱氢酶", "UDP-MurNAc + NADPH → UDP-MurNAC-乳酰", "把烯醇丙酮酸还原成乳酰醚；NADPH 供氢"],
      murC: ["UDP-MurNAc-L-Ala 连接酶", "UDP-MurNAc + L-Ala + ATP → +L-Ala", "五肽装配第 1 步（后续 murD/E/F 各加一氨基酸）"],
      murD: ["UDP-MurNAc-L-Ala-D-Glu 连接酶", "+D-Glu + ATP", "第 2 步：D-Glu 由 murI 差向供给"],
      murE: ["UDP-MurNAc-三肽-mDAP 连接酶", "+mDAP + ATP", "第 3 步：mDAP 由氨基酸图 DAP 通路供给——交联桥的关键臂"],
      murF: ["UDP-MurNAc-五肽合成酶", "+D-Ala-D-Ala + ATP", "第 4 步：装上二肽完成五肽；每步连接都耗 1 ATP"],
      mraY: ["磷酸-NAM-五肽转位酶", "UDP-MurNAc-五肽 + C55-P → 脂质I", "把完成体锚到膜上载体 C55-异戊二烯醇——从胞质进入膜装配"],
      murG: ["NAG 转移酶", "脂质I + UDP-GlcNAc → 脂质II", "加上第二个糖形成双糖单位（壁的基本重复单元）"],
      murJ: ["脂质II 翻转酶", "脂质II（内膜内叶）→ 周质侧", "把壁单体翻过内膜——交联在周质侧进行（此 rid=MPTG 交联代表步）"],
      lpxA: ["UDP-NAG 乙酰转移酶", "UDP-GlcNAc + 3-OH-C14-ACP → UDP-3-O-酰基-GlcNAc", "LPS 第一步（可逆）；脂酰由脂肪酸环供给"],
      lpxC: ["UDP-3-O-酰基-NAG 脱乙酰酶", "去 N-乙酰基 → 脂质A 骨架", "★脂质A 承诺步（不可逆）——抗菌靶研发热点（Zn²⁺酶）"],
      waaA: ["KDO 转移酶", "CMP-KDO + 脂质A → KDO-脂质A", "接上核心寡糖第一糖 KDO（kdsA 供 KDO、kdsB 供 CMP-KDO）"],
      msbA: ["ABC 转运翻转酶", "KDO₂-脂质A（内膜内叶）→ 外膜", "耗 ATP 把完整 LPS 运往周质/外膜——LPS 版『翻转酶』"],
      lptD: ["LPS 装配蛋白（外膜）", "KDO₂-脂质A → 外膜外叶", "LPT 机器末端（lptCAB 内膜泵→lptA 桥→lptDE 外膜插入）"],
      accABCD: ["乙酰CoA 羧化酶复合体", "AcCoA + ATP + HCO₃⁻ → 丙二酰CoA", "FA 合成入口（accABCD 四亚基）；产链延伸的二碳供体"],
      fabD: ["丙二酰CoA-ACP 转酰酶", "丙二酰CoA + ACP → 丙二酰-ACP", "把丙二酰装到 ACP 载体上（载体蛋白 acpP 贯穿全环）"],
      fabH: ["β-酮脂酰ACP合酶Ⅲ", "乙酰CoA + 丙二酰ACP → 乙酰乙酰-ACP", "起始缩合：用乙酰CoA 起头（fabB/F 管后续延伸）"],
      fabB: ["β-酮脂酰ACP合酶Ⅰ", "脂酰ACP + 丙二酰ACP → +2C → 3-酮脂酰ACP", "延伸缩合步（不饱和合成关键酶；浅蓝霉素高敏感）"],
      fabG: ["β-酮脂酰ACP还原酶", "3-酮 → 3-羟（NADPH）", "还原第一步；延伸环里唯一 NADPH 需求点"],
      fabZ: ["β-羟脂酰ACP脱水酶", "3-羟 → 反式-2-烯酰", "脱水步（fabA 同工且管不饱和分支异构化）"],
      fabA: ["β-羟脂酰ACP脱水异构酶", "反式-2-烯酰 → 顺式-3-烯酰", "不饱和脂肪酸支——脱水兼异构双功能（fabZ 只脱水不异构；T2DECAI 专属）"],
      fabI: ["烯酰ACP还原酶", "烯酰 → 饱和脂酰（NADH）", "每次循环收尾；三氯生靶——完成一个 +2C 延伸"],
      cdsA: ["磷酸胞苷转移酶", "PA + CTP → CDP-DAG", "磷脂分叉中心：CDP-DAG 一分为 PE 路线与 PG/CL 路线"],
      pssA: ["PS 合酶", "CDP-DAG + Ser → PS", "丝氨酸装入极性头——PE 路线入口"],
      psd: ["PS 脱羧酶", "PS → PE + CO₂", "极性头换成乙醇胺；PE 是内膜主体磷脂（~75%）"],
      pgsA: ["PG 磷酸合酶", "CDP-DAG + Gly3P → PGP", "PG/CL 路线入口（pgpA/B 去磷酸成 PG；clsA 成心磷脂 CL）"],
      plsB: ["甘油3磷酸酰基转移酶", "G3P + 脂酰-ACP → 溶血PA", "磷脂骨架第一步：甘油骨架接第一条链"],
      plsC: ["1-酰基甘油3磷酸酰基转移酶", "溶血PA + 脂酰-ACP → PA", "接第二条链成磷脂酸 PA（plsX/plsY 是备用路线，恒 0）"]
    }
  },

  // ════════════════════════ 氨基酸合成（批2）════════════════════════
  aa: {
    id: "aa", title: "氨基酸合成 · 6 前体家族 → 20 氨基酸（承诺步/关键酶）",
    viewBox: [0, 0, 1160, 980], aspect: "1160 / 980",
    icZones: ["aa1", "aa2"],
    zones: [
      { id: "gln", label: "谷氨酸族 · αKG→Glu（氮枢纽）→Gln/Pro/Arg", x: 60, y: 28, w: 520, h: 250, col: "#2a7f62", icz: "aa1" },
      { id: "asp", label: "天冬氨酸族 · Asp→(Thr/Lys/Met/Ile)·Asn", x: 60, y: 294, w: 520, h: 388, col: "#2c5fa8", icz: "aa1" },
      { id: "pyr", label: "丙酮酸族 · Ala / 缬氨酸 / 亮氨酸 / 异亮氨酸", x: 610, y: 28, w: 300, h: 330, col: "#8a6d3b", icz: "aa2" },
      { id: "ser", label: "丝氨酸族 · 3PG→Ser→Gly/Cys（一碳+硫同化）", x: 60, y: 706, w: 520, h: 250, col: "#0e7c66", icz: "aa2" },
      { id: "aro", label: "芳香族 · 莽草酸路径 PEP+E4P→Phe/Tyr/Trp", x: 610, y: 706, w: 300, h: 250, col: "#7a3b9c", icz: "aa2" },
      { id: "his", label: "组氨酸 · PRPP+ATP→His（独特路径）", x: 930, y: 352, w: 200, h: 330, col: "#c0392b", icz: "aa2" }
    ],
    nodes: {
      "gln.aKG": [110, 80], "gln.Glu": [230, 80], "gln.Gln": [350, 60], "gln.Glu5P": [230, 150], "gln.GluSA": [310, 150],
      "gln.NAGSA": [390, 150], "gln.Orn": [470, 150], "gln.Citr": [510, 90], "gln.ArgSuc": [530, 180], "gln.Arg": [550, 120],
      // arg 乙酰化支三中间体：鸟氨酸在 ACODA(argE) 去乙酰后才真正游离（致死步）
      "gln.AcGlu": [320, 110], "gln.AcG5P": [400, 105], "gln.AcOrn": [430, 195],
      "gln.Pro": [350, 230], "gln.P5C": [310, 200],
      "asp.Asp": [110, 400], "asp.AspP": [220, 400], "asp.ASA": [310, 400], "asp.HSer": [400, 400], "asp.Thr": [540, 400],
      "asp.HSerP": [480, 430], "asp.Met": [540, 620], "asp.HCys": [400, 620], "asp.Cyst": [320, 620],
      "asp.SuchMS": [400, 500],
      "asp.DHDP": [310, 300], "asp.DAP": [400, 300], "asp.Lys": [480, 300], "asp.Ile": [480, 560], "asp.Asn": [200, 560],
      "asp.2ob": [550, 470],
      "pyr.Pyr": [660, 80], "pyr.Ala": [740, 60], "pyr.ActL": [720, 160], "pyr.DHVal": [800, 160], "pyr.Val": [860, 100],
      "pyr.KIV": [800, 240], "pyr.IlePre": [860, 280], "pyr.IPMA": [680, 320], "pyr.Leu": [680, 240],
      "ser.PG3": [110, 760], "ser.PSer": [230, 760], "ser.Ser": [350, 760], "ser.Gly": [470, 730], "ser.OAS": [470, 820], "ser.Cys": [470, 880],
      "aro.PEP": [650, 760], "aro.E4P": [650, 830], "aro.DAHP": [740, 790], "aro.SKM": [790, 730], "aro.EPSP": [825, 775],
      "aro.Chor": [870, 812],
      "aro.Phe": [880, 740], "aro.Tyr": [880, 850],
      "aro.Trp": [830, 900],
      "his.PRPP": [980, 400], "his.PRATP": [980, 470], "his.PRFP": [1030, 540], "his.IG3P": [1030, 610], "his.His": [1000, 660]
    },
    nlab: {
      aKG: "αKG(←TCA)", Glu: "谷氨酸 Glu ★氮枢纽", Gln: "谷氨酰胺 Gln", Glu5P: "Glu-5-P", GluSA: "Glu半醛", NAGSA: "N-乙酰Glu半醛",
      AcGlu: "N-乙酰Glu", AcG5P: "N-乙酰Glu-5-P", AcOrn: "N-乙酰鸟氨酸",
      Orn: "鸟氨酸", Citr: "瓜氨酸", ArgSuc: "精氨琥珀酸", Arg: "精氨酸 Arg", Pro: "脯氨酸 Pro", P5C: "P5C",
      Asp: "天冬氨酸 Asp", AspP: "Asp-4-P", ASA: "天冬半醛 ASA", HSer: "高丝氨酸", Thr: "苏氨酸 Thr", HSerP: "O-P-高丝氨酸",
      Met: "甲硫氨酸 Met", HCys: "同型半胱氨酸", Cyst: "胱硫醚", SuchMS: "O-琥珀酰高丝氨酸", DHDP: "二氢吡啶二羧酸", DAP: "mDAP(→壁!)", Lys: "赖氨酸 Lys",
      Ile: "异亮氨酸 Ile", Asn: "天冬酰胺 Asn", "2ob": "2-酮丁酸",
      Pyr: "丙酮酸(←糖酵解)", Ala: "丙氨酸 Ala", ActL: "乙酰乳酸", DHVal: "二羟异戊酸", Val: "缬氨酸 Val",
      KIV: "α-酮异戊酸", IlePre: "异亮氨酸前体", IPMA: "异丙基苹果酸", Leu: "亮氨酸 Leu",
      PG3: "3PG(←糖酵解)", PSer: "磷酸丝氨酸", Ser: "丝氨酸 Ser", Gly: "甘氨酸 Gly", OAS: "O-乙酰丝氨酸", Cys: "半胱氨酸 Cys",
      PEP: "PEP", E4P: "E4P(←PPP)", DAHP: "DAHP", SKM: "莽草酸", EPSP: "EPSP", Chor: "分支酸★", Phe: "苯丙氨酸", Tyr: "酪氨酸", Trp: "色氨酸 Trp",
      PRPP: "PRPP(←核酸)", PRATP: "PR-ATP", PRFP: "PR-氨咪唑", IG3P: "IG3P", His: "组氨酸 His"
    },
    edges: [
      // —— 谷氨酸族：氮枢纽 + Pro + Arg 链 ——
      { a: "gln.aKG", b: "gln.Glu", g: "gdhA", rid: "GLUDy", m: "gln" },
      { a: "gln.Glu", b: "gln.Gln", g: "glnA", rid: "GLNS", m: "gln" },
      { a: "gln.Glu", b: "gln.Glu5P", g: "proB", rid: "GLU5K", m: "gln" },
      { a: "gln.Glu5P", b: "gln.GluSA", g: "proA", rid: "G5SD", m: "gln" },
      { a: "gln.GluSA", b: "gln.P5C", g: "", rid: "_t_p5c", m: "gln", dash: 1 },
      { a: "gln.P5C", b: "gln.Pro", g: "proC", rid: "P5CR", m: "gln" },
      // arg 五步：Glu→(argA)→AcGlu→(argB)→AcG5P→(argC)→NAGSA→(argD)→AcOrn→(argE)→Orn——
      // 乙酰基挂链到 argE 才卸下；脯氨酸支自 Glu5P 独立分叉，两支不共享中段
      { a: "gln.Glu", b: "gln.AcGlu", g: "argA", rid: "ACGS", m: "gln", bow: 26 },
      { a: "gln.AcGlu", b: "gln.AcG5P", g: "argB", rid: "ACGK", m: "gln" },
      { a: "gln.AcG5P", b: "gln.NAGSA", g: "argC", rid: "AGPR", m: "gln" },
      { a: "gln.NAGSA", b: "gln.AcOrn", g: "argD", rid: "ACOTA", m: "gln" },
      { a: "gln.AcOrn", b: "gln.Orn", g: "argE", rid: "ACODA", m: "gln" },
      { a: "gln.Orn", b: "gln.Citr", g: "argF", rid: "OCBT", m: "gln" },
      { a: "gln.Citr", b: "gln.ArgSuc", g: "argG", rid: "ARGSS", m: "gln" },
      { a: "gln.ArgSuc", b: "gln.Arg", g: "argH", rid: "ARGSL", m: "gln", bow: -16 },
      // —— 天冬氨酸族：Asp → ASPK/ASAD → Thr/Met/Lys/Ile + Asn ——
      { a: "asp.Asp", b: "asp.AspP", g: "thrA", rid: "ASPK", m: "asp" },
      { a: "asp.AspP", b: "asp.ASA", g: "asd", rid: "ASAD", m: "asp", step: "★" },
      // Thr/Met 分叉：ASA→(thrA 脱氢域 HSDy)→HSer；HSer→(metA)→O-琥珀酰高丝氨酸→(metB)→胱硫醚；
      // HSer→(thrB)→O-P-HSer→(thrC)→Thr——thrB 收 Thr 侧、metA/metB 走 Met 侧，底物不共用
      { a: "asp.ASA", b: "asp.HSer", g: "thrA", rid: "HSDy", m: "asp" },
      { a: "asp.HSer", b: "asp.SuchMS", g: "metA", rid: "HSST", m: "asp" },
      { a: "asp.SuchMS", b: "asp.Cyst", g: "metB", rid: "SHSL1", m: "asp" },
      { a: "asp.HSerP", b: "asp.Thr", g: "thrC", rid: "THRS", m: "asp", bow: -14 },
      { a: "asp.HSer", b: "asp.HSerP", g: "thrB", rid: "HSK", m: "asp", bow: 14 },
      { a: "asp.Cyst", b: "asp.HCys", g: "metC", rid: "CYSTL", m: "asp" },
      { a: "asp.HCys", b: "asp.Met", g: "metE", rid: "METS", m: "asp" },
      { a: "asp.ASA", b: "asp.DHDP", g: "dapA", rid: "DHDPS", m: "asp", bow: 20 },
      { a: "asp.DHDP", b: "asp.DAP", g: "dapB", rid: "DHDPRy", m: "asp" },
      { a: "asp.DAP", b: "asp.Lys", g: "lysA", rid: "DAPDC", m: "asp" },
      { a: "asp.Thr", b: "asp.2ob", g: "ilvA", rid: "THRD_L", m: "asp" },
      { a: "asp.2ob", b: "asp.Ile", g: "ilvB", rid: "ACHBS", m: "asp" },
      { a: "asp.Asp", b: "asp.Asn", g: "asnA", rid: "ASNS2", m: "asp", bow: 30 },
      // —— 丙酮酸族：Ala + 支链 ——
      { a: "pyr.Pyr", b: "pyr.Ala", g: "alaA", rid: "ALATA_L", m: "pyr" },
      { a: "pyr.Pyr", b: "pyr.ActL", g: "ilvB", rid: "ACLS", m: "pyr" },
      { a: "pyr.ActL", b: "pyr.DHVal", g: "ilvC", rid: "KARA2", m: "pyr" },
      { a: "pyr.DHVal", b: "pyr.KIV", g: "ilvD", rid: "DHAD1", m: "pyr" },
      { a: "pyr.KIV", b: "pyr.Val", g: "ilvE", rid: "VALTA", m: "pyr" },
      { a: "pyr.ActL", b: "pyr.IPMA", g: "leuA", rid: "IPPS", m: "pyr", bow: 20 },
      { a: "pyr.IPMA", b: "pyr.Leu", g: "leuB", rid: "IPMD", m: "pyr" },
      { a: "pyr.KIV", b: "pyr.IlePre", g: "ilvD", rid: "DHAD2", m: "pyr" },
      { a: "pyr.IlePre", b: "asp.Ile", g: "ilvE", rid: "ILETA", m: "pyr" },
      // —— 丝氨酸族 ——
      { a: "ser.PG3", b: "ser.PSer", g: "serA", rid: "PGCD", m: "ser" },
      { a: "ser.PSer", b: "ser.Ser", g: "serB", rid: "PSP_L", m: "ser" },
      { a: "ser.Ser", b: "ser.Gly", g: "glyA", rid: "GHMT2r", m: "ser" },
      { a: "ser.Ser", b: "ser.OAS", g: "cysE", rid: "SERAT", m: "ser", bow: 18 },
      { a: "ser.OAS", b: "ser.Cys", g: "cysK", rid: "CYSS", m: "ser" },
      { a: "ser.Ser", b: "ser.Ser", g: "", rid: "_t_serhub", m: "ser" },
      // —— 芳香族（莽草酸路径）——
      { a: "aro.PEP", b: "aro.DAHP", g: "aroG", rid: "DDPA", m: "aro" },
      { a: "aro.E4P", b: "aro.DAHP", g: "", rid: "_t_e4p", m: "aro" },
      { a: "aro.DAHP", b: "aro.SKM", g: "aroB", rid: "DHQS", m: "aro" },
      // 主路两步实线：SKM→(aroA·草甘膦靶)→EPSP→(aroC)→Chor——aroE/DHQTi 是 SKM 的上游(与 aroB 同段缩入)，不画在下游
      { a: "aro.SKM", b: "aro.EPSP", g: "aroA", rid: "PSCVT", m: "aro" },
      { a: "aro.EPSP", b: "aro.Chor", g: "aroC", rid: "CHORS", m: "aro" },
      { a: "aro.Chor", b: "aro.Phe", g: "pheA", rid: "PPNDH", m: "aro", bow: -14 },
      { a: "aro.Chor", b: "aro.Tyr", g: "tyrA", rid: "PPND", m: "aro", bow: 14 },
      { a: "aro.Chor", b: "aro.Trp", g: "trpE", rid: "ANS", m: "aro", bow: -24 },
      // —— 组氨酸（独立路径）——
      { a: "his.PRPP", b: "his.PRATP", g: "hisG", rid: "ATPPRT", m: "his" },
      { a: "his.PRATP", b: "his.PRFP", g: "hisI", rid: "PRAMPC", m: "his" },
      { a: "his.PRFP", b: "his.IG3P", g: "hisA", rid: "PRMICI", m: "his" },
      { a: "his.IG3P", b: "his.His", g: "hisD", rid: "HISTD", m: "his" }
    ],
    badges: [
      { rid: "GLNS", atp: -1, note: "固氮入谷氨酰胺" }, { rid: "GLU5K", atp: -1 }, { rid: "ACGK", atp: -1 },
      { rid: "ASPK", atp: -1 }, { rid: "ASAD", nadph: -1, note: "★ASA 唯一源" },
      { rid: "HSK", atp: -1 }, { rid: "HSDy", nadph: -1 }, { rid: "SHSL1", note: "经 Cys" }, { rid: "METS", note: "B12/THF" },
      { rid: "DHDPRy", nadph: -1 }, { rid: "ACLS", note: "2 Pyr" },
      { rid: "KARA2", nadph: -1 }, { rid: "IPMD", nadh: 1, note: "亮氨酸环产能" },
      { rid: "PGCD", nadh: 1 }, { rid: "DDPA", note: "PEP+E4P" },
      { rid: "HISTD", nadh: 2 }
    ],
    kpis: [
      { l: "µ 生长", g: true, more: "比生长速率 1/h（pFBA 目标）" },
      { l: "氮枢纽 GLUDy", pick: ["GLUDy"], more: "αKG→Glu = 全部氨基酸氮的入口" },
      { l: "★ASAD", pick: ["ASAD"], more: "asd 步 = Thr/Met/Lys/Ile 四族总承诺步" },
      { l: "Lys 支", pick: ["DAPDC"], more: "mDAP→Lys（mDAP 同时是壁交联桥）" },
      { l: "芳香 aroG", pick: ["DDPA"], more: "莽草酸路径入口（草甘膦靶家族）" },
      { l: "转氨 ilvE", pick: ["VALTA"], more: "支链氨基酸转氨装配" }
    ],
    probes: ["GLUDy", "ASPTA"],
    pools: [
      { id: "ATP", label: "ATP 耗", col: "#c9a028", at: [640, 420], types: ["atp"] },
      { id: "NADPH", label: "NADPH 耗", col: "#0e7c66", at: [640, 480], types: ["nadph"] },
      { id: "NADH", label: "NADH 净产", col: "#8b5e9e", at: [640, 540], types: ["nadh"] }
    ],
    desc: {
      gdhA: ["谷氨酸脱氢酶", "αKG + NH₄ + NADPH → Glu", "把 NH₄ 固定到 αKG 上——所有氨基酸氮的总入口（转氨的氮源池）"],
      glnA: ["谷氨酰胺合成酶", "Glu + NH₄ + ATP → Gln", "氮的『活化储存形式』；葡萄糖下通量比 gdhA 还大（同时供嘌呤/His/氨甲酰P）"],
      proB: ["谷氨酸-5-激酶", "Glu + ATP → Glu-5-P", "脯氨酸路线入口（下游 proA 脱氢成半醛，proC 还原成 Pro）"],
      proA: ["谷氨酸半醛脱氢酶", "Glu-5-P → Glu 半醛", "第二步；半醛自发环化成 P5C（Δ¹-吡咯啉-5-羧酸）"],
      proC: ["P5C 还原酶", "P5C + NADPH → Pro", "收尾步（渗透压调节的关键相容溶质）"],
      argA: ["N-乙酰谷氨酸合酶", "Glu + AcCoA → N-乙酰Glu", "精氨酸路线入口（乙酰化保护氨基避免环化——走 Orn 的独木桥）"],
      argB: ["N-乙酰谷氨酸激酶", "N-乙酰Glu + ATP → 磷酸化", "第二步（耗 ATP）"],
      argC: ["N-乙酰谷氨酸半醛脱氢酶", "→ N-乙酰Glu半醛", "第三步"],
      argD: ["乙酰鸟氨酸转氨酶", "N-乙酰Glu半醛 + αKG ⇌ N-乙酰鸟氨酸 + Glu", "第四步转氨；鸟氨酸的游离由下一步 argE 去乙酰完成"],
      argE: ["N-酰基鸟氨酸脱酰酶", "N-乙酰鸟氨酸 + H₂O → 乙酸 + 鸟氨酸", "去乙酰收尾——鸟氨酸到这一步才真正游离（致死步）"],
      argF: ["鸟氨酸氨甲酰转移酶", "Orn + 氨甲酰P → 瓜氨酸", "精氨酸合成中线；氨甲酰P 来自 carAB（谷氨酰胺供氮）"],
      argG: ["精氨琥珀酸合酶", "瓜氨酸 + Asp + ATP → 精氨琥珀酸", "倒数第二步（耗 1 ATP）"],
      argH: ["精氨琥珀酸裂解酶", "精氨琥珀酸 → Arg + 延胡索酸", "收尾；释放的 Fum 回 TCA——『精氨酸循环』支路"],
      thrA: ["天冬氨酸激酶Ⅰ/高丝氨酸脱氢酶（双功能）", "Asp + ATP → Asp-4-P ｜ ASA + NADPH ⇌ 高丝氨酸", "两个活性域各画一条边；thrA（激酶Ⅰ·本图 Asp→Asp-4-P）/metL（本图仅画脱氢域）/lysC 同工"],
      asd: ["天冬半醛脱氢酶 ★", "Asp-4-P + NADPH → ASA", "★必需：ASA 是 Thr/Met/Lys/Ile 四族唯一分叉点——敲除全死"],
      thrB: ["高丝氨酸激酶", "高丝氨酸 + ATP → O-磷酸高丝氨酸", "Thr 收尾前一步；ASA→高丝氨酸由 thrA/metL 的脱氢活性承担，不是 thrB"],
      thrC: ["苏氨酸合酶", "O-P-高丝氨酸 → Thr", "Thr 收尾"],
      metA: ["高丝氨酸-O-转琥珀酰酶", "高丝氨酸 + 琥珀酰CoA → O-琥珀酰高丝氨酸", "Met 支入口——先琥珀酰化才能与 Cys 缩合"],
      metB: ["胱硫醚γ合酶", "O-琥珀酰高丝氨酸 + Cys → 胱硫醚", "借丝氨酸族的 Cys 把硫带入 Met 路线"],
      metC: ["胱硫醚β裂解酶", "胱硫醚 → 同型半胱氨酸", "转硫路线中线"],
      metE: ["甲硫氨酸合酶（B12 非依赖）", "同型半胱氨酸 + 甲基-THF → Met", "收尾（metH 是 B12 依赖版；两者同工）"],
      dapA: ["二氢吡啶二羧酸合酶", "ASA + 丙酮酸 → DHDP", "Lys/DAP 路线入口（细菌特有——哺乳动物无此路，抗菌靶）"],
      dapB: ["二氢吡啶二羧酸还原酶", "DHDP + NADPH → THDP", "NADPH 供氢"],
      lysA: ["mDAP 脱羧酶", "mDAP → Lys", "Lys 收尾；mDAP 同时是肽聚糖交联桥（与壁图互跳）"],
      ilvA: ["苏氨酸脱氨酶", "Thr → 2-酮丁酸 + NH₄", "Ile 路线入口：把 Thr 转成 Ile 的酮酸骨架"],
      asnA: ["天冬酰胺合酶 A", "Asp + NH₄ + ATP → Asn", "asnA/asnB 同工（KO 不死——诚实非必需）"],
      alaA: ["丙氨酸转氨酶", "丙酮酸 + Glu → Ala", "最简单的一步转氨（alaA/alaC 同工兜底·avtA=alaA 旧名）"],
      ilvB: ["乙酰乳酸合酶Ⅰ", "2 丙酮酸 → 乙酰乳酸 + CO₂", "缬/亮共用入口（THAM 层靶：磺酰脲类除草剂同家族）"],
      ilvC: ["酮酸还原异构酶", "乙酰乳酸 → 二羟异戊酸", "NADPH 供氢；Val 与 Ile 前体在此分家"],
      ilvD: ["二羟酸脱水酶", "二羟酸 → 酮酸", "Val/Ile 各一步（DHAD1/DHAD2）"],
      ilvE: ["支链氨基酸转氨酶", "酮酸 + Glu → Val/Leu/Ile", "支链三氨基酸共同收尾转氨"],
      leuA: ["异丙基苹果酸合酶", "α-酮异戊酸 + 乙酰CoA → 异丙基苹果酸", "亮氨酸路线入口（+1 个乙酰基 = 多 2 个碳）"],
      leuB: ["异丙基苹果酸脱氢酶", "IPMA → → → α-酮异己酸", "氧化脱羧链（leuC/leuD 异构化并进；ilvE 收尾）"],
      serA: ["磷酸甘油酸脱氢酶", "3PG + NAD → 3-磷酸羟基丙酮酸", "丝氨酸路线入口（糖酵解 3PG 侧支；产物受 Ser 抑制）"],
      serB: ["磷酸丝氨酸磷酸酶", "P-丝氨酸 → Ser", "收尾去磷酸"],
      glyA: ["丝氨酸羟甲基转移酶", "Ser + THF → Gly + 甲基-THF", "一碳单位主来源（嘌呤/胸苷酸都靠它）——真反应 GHMT2r"],
      cysE: ["丝氨酸乙酰转移酶", "Ser + AcCoA → O-乙酰丝氨酸", "半胱氨酸路线入口（把丝氨酸接上活化的乙酰基）"],
      cysK: ["半胱氨酸合酶 A", "OAS + S²⁻ → Cys", "硫酸同化收尾（S²⁻ 来自硫酸还原链 cysJIH）；cysM 同工"],
      aroG: ["DAHP 合酶（Phe 敏感）", "PEP + E4P → DAHP", "莽草酸路径入口；aroG/F/H 三种同工酶分别受 Phe/Tyr/Trp 抑制"],
      aroB: ["DHQ 合酶", "DAHP → 3-脱氢奎宁酸", "第二步（环化）——aroB/aroD/aroE 三步 DAHP→DHQ→DHS→莽草酸缩入此段，aroE 用 NADPH"],
      aroA: ["EPSP 合酶", "莽草酸-3-P + PEP → EPSP（SKMK 磷酸化步缩入）", "★草甘膦（Roundup）靶——芳香族总通道的必经步"],
      aroC: ["分支酸合酶", "EPSP → 分支酸", "收尾：分支酸 = Phe/Tyr/Trp 三族总分叉点"],
      pheA: ["分支酸变位酶/预苯酸脱水酶（双功能）", "分支酸 → 预苯酸 → 苯丙酮酸", "Phe 支（pheA 双功能连催）"],
      tyrA: ["分支酸变位酶/预苯酸脱氢酶（双功能）", "分支酸 → 预苯酸 → 4-羟基苯丙酮酸", "Tyr 支（终产物 Tyr 反馈抑制）"],
      trpE: ["邻氨基苯甲酸合酶", "分支酸 + Gln → 邻氨基苯甲酸", "Trp 支入口（复杂五步缩入 trpDCBA 操纵子）"],
      hisG: ["ATP 磷酸核糖转移酶", "PRPP + ATP → PR-ATP", "组氨酸路线入口（把 ATP 整个环吃进去做咪唑环——最『贵』的氨基酸）"],
      hisI: ["PR-ATP 焦磷酸水解酶/环化", "PR-ATP → PR-氨咪唑", "开环 + 环化两步连催"],
      hisA: ["磷酸核糖氨基咪唑羧化异构", "PRFP → ProFAR", "异构步"],
      hisD: ["组氨酸醇脱氢酶", "氧化两步 → 组氨酸", "收尾双氧化（2 NAD）——hisB/C/H/F 各步缩入"]
    }
  },

  // ════════════════════════ 核酸 · 核苷酸（批2）════════════════════════
  nuc: {
    id: "nuc", title: "核酸 · 嘌呤/嘧啶从头合成 → (d)NTP 池 → DNA 拟核",
    viewBox: [0, 0, 1160, 900], aspect: "1160 / 900",
    icZones: ["nuc"],
    zones: [
      { id: "ppp", label: "PRPP 焦磷酸化 · 糖骨架入口（←PPP 的 R5P）", x: 60, y: 28, w: 300, h: 140, col: "#0e7c66", icz: "nuc" },
      { id: "pur", label: "嘌呤从头 · PRPP→IMP→AMP/GMP（10+2 步）", x: 60, y: 192, w: 520, h: 400, col: "#2c5fa8", icz: "nuc" },
      { id: "pyr", label: "嘧啶从头 · 氨甲酰P→UMP→CTP", x: 610, y: 192, w: 520, h: 330, col: "#7a3b9c", icz: "nuc" },
      { id: "red", label: "核糖核苷酸还原 · NTP→dNTP（DNA 专用）", x: 60, y: 616, w: 520, h: 250, col: "#c0392b", icz: "nuc" },
      { id: "dna", label: "DNA 拟核 · (d)NTP 池 → 复制/转录", x: 610, y: 548, w: 520, h: 318, col: "#6a1b9a", icz: "nuc" }
    ],
    nodes: {
      "ppp.R5P": [130, 80], "ppp.PRPP": [260, 80],
      "pur.PRA": [110, 240], "pur.GAR": [210, 240], "pur.FGAM": [310, 240], "pur.AIR": [410, 240],
      "pur.CAIR": [410, 330], "pur.SAICAR": [310, 330], "pur.AICAR": [210, 330], "pur.FAICAR": [110, 330],
      "pur.IMP": [150, 440], "pur.Adenylo": [280, 500], "pur.XMP": [130, 540], "pur.AMP": [400, 540], "pur.GMP": [200, 540],
      "pyr.CbmP": [670, 240], "pyr.AspC": [670, 330], "pyr.DHO": [770, 330], "pyr.Orotate": [860, 330],
      "pyr.OMP": [960, 330], "pyr.UMP": [940, 260], "pyr.UDP": [900, 200], "pyr.UTP": [990, 200], "pyr.CTP": [1070, 200],
      "red.ATP": [110, 660], "red.dATP": [210, 660], "red.CTP": [330, 660], "red.dCTP": [430, 660],
      "red.GTP": [110, 760], "red.dGTP": [210, 760], "red.UTP": [330, 760], "red.dUTP": [430, 760],
      "red.dUMP": [350, 830], "red.dTMP": [430, 830], "red.dTDP": [510, 830],
      "dna.dNTP": [760, 620], "dna.ATP2": [960, 620], "dna.GTP2": [1060, 620], "dna.CTP2": [1060, 700], "dna.UTP2": [960, 700],
      "dna.DNA": [830, 800], "dna.RNA": [930, 800]
    },
    nlab: {
      R5P: "核糖-5P(←戊糖磷酸)", PRPP: "PRPP ★总入口",
      PRA: "PRA", GAR: "GAR", FGAM: "FGAM", AIR: "AIR", CAIR: "CAIR", SAICAR: "SAICAR", AICAR: "AICAR", FAICAR: "FAICAR",
      IMP: "IMP ★嘌呤枢纽", Adenylo: "腺苷酸代琥珀酸", XMP: "XMP", AMP: "AMP", GMP: "GMP",
      CbmP: "氨甲酰磷酸", AspC: "氨基甲酰天冬氨酸", DHO: "二氢乳清酸", Orotate: "乳清酸", OMP: "OMP", UMP: "UMP",
      UDP: "UDP", UTP: "UTP", CTP: "CTP",
      ATP: "ATP", dATP: "dATP", CTP: "CTP", dCTP: "dCTP", GTP: "GTP", dGTP: "dGTP", dUTP: "dUTP", dUMP: "dUMP", dTMP: "dTMP", dTDP: "dTDP",
      dNTP: "dNTP 池", ATP2: "ATP(能量+RNA)", GTP2: "GTP(RNA)", CTP2: "CTP(RNA)", UTP2: "UTP(RNA)", DNA: "DNA 拟核", RNA: "RNA"
    },
    edges: [
      // —— PRPP 入口 ——
      { a: "ppp.R5P", b: "ppp.PRPP", g: "prs", rid: "PRPPS", m: "ppp" },
      { a: "ppp.PRPP", b: "pur.PRA", g: "purF", rid: "GLUPRT", m: "pur", bow: 30 },
      { a: "ppp.PRPP", b: "pyr.Orotate", g: "pyrE", rid: "ORPT", m: "pyr", bow: -20 },
      // —— 嘌呤从头 10 步（Gln 供氮开环）——
      { a: "pur.PRA", b: "pur.GAR", g: "purD", rid: "PRAGSr", m: "pur" },
      { a: "pur.GAR", b: "pur.FGAM", g: "purN", rid: "GARFT", m: "pur" },
      { a: "pur.FGAM", b: "pur.AIR", g: "purM", rid: "PRAIS", m: "pur" },
      { a: "pur.AIR", b: "pur.CAIR", g: "purE", rid: "AIRC3", m: "pur" },
      { a: "pur.CAIR", b: "pur.SAICAR", g: "purC", rid: "PRASCSi", m: "pur" },
      { a: "pur.SAICAR", b: "pur.AICAR", g: "purB", rid: "ADSL2r", m: "pur" },
      { a: "pur.AICAR", b: "pur.FAICAR", g: "purH", rid: "AICART", m: "pur" },   // purH 双功能①甲酰转移（AICAR+甲酰THF→FAICAR；原误绑 purC/ADSL1r——2026-08-28 GPR 核对修正）
      { a: "pur.FAICAR", b: "pur.IMP", g: "purH", rid: "IMPC", m: "pur" },       // purH 双功能②环化水解（FAICAR→IMP；原绑 AICART 实为①的反应）
      { a: "pur.IMP", b: "pur.Adenylo", g: "purA", rid: "ADSS", m: "pur" },
      { a: "pur.IMP", b: "pur.XMP", g: "guaB", rid: "IMPD", m: "pur" },
      { a: "pur.XMP", b: "pur.GMP", g: "guaA", rid: "GMPS", m: "pur" },
      { a: "pur.Adenylo", b: "pur.AMP", g: "purB", rid: "ADSL1r", m: "pur" },
      // —— 嘧啶从头 ——
      { a: "pyr.CbmP", b: "pyr.AspC", g: "pyrB", rid: "ASPCT", m: "pyr" },
      { a: "pyr.AspC", b: "pyr.DHO", g: "pyrC", rid: "DHORTS", m: "pyr" },
      { a: "pyr.DHO", b: "pyr.Orotate", g: "pyrD", rid: "DHORD2", m: "pyr" },
      { a: "pyr.DHO", b: "pyr.Orotate", g: "pyrD", rid: "DHORD5", m: "pyr" },
      { a: "pyr.DHO", b: "pyr.Orotate", g: "pyrD", rid: "DHORDfum", m: "pyr" },
      { a: "pyr.Orotate", b: "pyr.OMP", g: "pyrE", rid: "ORPT", m: "pyr", bow: -14 },
      { a: "pyr.OMP", b: "pyr.UMP", g: "pyrF", rid: "OMPDC", m: "pyr", step: "★" },
      { a: "pyr.UMP", b: "pyr.UDP", g: "pyrH", rid: "UMPK", m: "pyr" },
      { a: "pyr.UDP", b: "pyr.UTP", g: "ndk", rid: "NDPK1", m: "pyr" },
      { a: "pyr.UTP", b: "pyr.CTP", g: "pyrG", rid: "CTPS2", m: "pyr", step: "★" },
      // —— 核糖核苷酸还原（DNA 前体）：nrdD Ⅲ类 NTP→dNTP，四种底物各一条横支（黄素氧还蛋白供氢）——
      { a: "red.ATP", b: "red.dATP", g: "nrdD", rid: "RNTR1c2", m: "red" },
      { a: "red.GTP", b: "red.dGTP", g: "nrdD", rid: "RNTR2c2", m: "red" },
      { a: "red.CTP", b: "red.dCTP", g: "nrdD", rid: "RNTR3c2", m: "red" },
      { a: "red.UTP", b: "red.dUTP", g: "nrdD", rid: "RNTR4c2", m: "red" },
      { a: "red.dUTP", b: "red.dUMP", g: "dut", rid: "DUTPDP", m: "red" },
      { a: "red.dUMP", b: "red.dTMP", g: "thyA", rid: "TMDS", m: "red" },
      { a: "red.dTMP", b: "red.dTDP", g: "tmk", rid: "DTMPK", m: "red" },
      { a: "red.dTDP", b: "dna.dNTP", g: "ndk", rid: "NDPK4", m: "red" },
      { a: "red.dATP", b: "dna.dNTP", g: "", rid: "_t_dntp1", m: "red" },
      { a: "red.dGTP", b: "dna.dNTP", g: "", rid: "_t_dntp2", m: "red" },
      { a: "red.dCTP", b: "dna.dNTP", g: "", rid: "_t_dntp4", m: "red" },
      // —— 池 → DNA/RNA ——
      { a: "pur.AMP", b: "dna.ATP2", g: "adk", rid: "ADK1", m: "dna" },
      { a: "pur.GMP", b: "dna.GTP2", g: "gmk", rid: "GK1", m: "dna" },
      { a: "pyr.CTP", b: "dna.CTP2", g: "", rid: "_t_ctp", m: "dna" },
      { a: "pyr.UTP", b: "dna.UTP2", g: "", rid: "_t_utp", m: "dna" },
      { a: "dna.dNTP", b: "dna.DNA", g: "", rid: "_t_dnasyn", m: "dna" },
      { a: "dna.ATP2", b: "dna.RNA", g: "", rid: "_t_rna1", m: "dna" },
      { a: "dna.CTP2", b: "dna.RNA", g: "", rid: "_t_rna2", m: "dna" }
    ],
    badges: [
      { rid: "PRPPS", atp: -1, note: "AMP 出" }, { rid: "GLUPRT", note: "Gln 供氮" },
      { rid: "PRAGSr", atp: -1 }, { rid: "PRASCSi", atp: -1 }, { rid: "ADSS", note: "GTP 驱动" },
      { rid: "GMPS", atp: -1, note: "NH₄ 收尾" }, { rid: "IMPD", nadh: 1 },
      { rid: "ASPCT", note: "氨甲酰P+Asp" }, { rid: "DHORD2", note: "Q8 型" }, { rid: "DHORD5", note: "MQ 型" }, { rid: "DHORDfum", note: "延胡索酸型", dy: 12 },
      { rid: "UMPK", atp: -1 }, { rid: "CTPS2", atp: -1, note: "Gln 供氮" },
      { rid: "RNTR1c2", note: "黄素氧还蛋白供氢" }, { rid: "TMDS", note: "5-FU/MTX 靶区" }, { rid: "DTMPK", atp: -1 }
    ],
    kpis: [
      { l: "µ 生长", g: true, more: "比生长速率 1/h（pFBA 目标）" },
      { l: "PRPP 入口", pick: ["PRPPS"], more: "嘌呤+嘧啶共同糖骨架入口" },
      { l: "嘌呤枢纽 IMP", pick: ["ADSS"], more: "purA 步 = IMP→AMP 分支（AMP 总装）" },
      { l: "嘧啶 UMP", pick: ["OMPDC"], more: "pyrF 步 = 嘧啶环脱羧收尾" },
      { l: "CTP 合成", pick: ["CTPS2"], more: "pyrG = RNA 胞苷酸唯一来源" },
      { l: "dNTP 还原", pick: ["RNTR1c2","RNTR2c2","RNTR3c2","RNTR4c2"], more: "核糖核苷酸还原 = DNA 前体唯一来源" }
    ],
    probes: ["ADK1", "NDPK1"],
    pools: [
      { id: "ATP", label: "ATP 耗", col: "#c9a028", at: [660, 620], types: ["atp"] },
      { id: "NADH", label: "NADH 净产", col: "#8b5e9e", at: [660, 680], types: ["nadh"] }
    ],
    desc: {
      prs: ["PRPP 合成酶", "R5P + ATP → PRPP + AMP", "把磷酸核糖焦磷酸化——嘌呤/嘧啶/组氨酸三条路的共同入口"],
      purF: ["酰胺磷酸核糖转移酶", "PRPP + Gln → PRA", "嘌呤从第一步：谷氨酰胺供第一个氮（承诺步，受 AMP/GMP 反馈抑制）"],
      purD: ["GAR 合成酶", "PRA + Gly + ATP → GAR", "甘氨酸进来（第 4、5 位 C+N）"],
      purN: ["GAR 甲酰转移酶", "GAR + 甲酰-THF → FGAM", "一碳单位进来（THF 携带）"],
      purM: ["FGAM 环化酶", "FGAM + ATP → AIR", "咪唑环闭合（耗 ATP）"],
      purE: ["AIR 羧化酶", "AIR → CAIR", "羧化（嘌呤环 C6 来源）"],
      purC: ["SAICAR 合成酶", "CAIR + Asp + ATP → SAICAR", "天冬氨酸进来（又耗 1 ATP）"],
      purB: ["腺苷酸代琥珀酸裂解酶", "SAICAR → AICAR + 延胡索酸", "开链（双功能：也管 IMP→AMP 分支最后一步）"],
      purH: ["AICAR 甲酰转移酶", "AICAR + 甲酰-THF → FAICAR", "第二个一碳单位"],
      purA: ["腺苷酸代琥珀酸合酶", "IMP + Asp + GTP → 腺苷酸代琥珀酸", "AMP 分支第一步（GTP 供能——与 GMP 分支交叉激活）"],
      guaB: ["IMP 脱氢酶", "IMP + NAD → XMP", "GMP 分支第一步（霉酚酸靶）"],
      guaA: ["GMP 合成酶", "XMP + NH₄ + ATP → GMP", "GMP 收尾（氨力农药物靶家族）"],
      pyrB: ["天冬氨酸氨甲酰转移酶", "氨甲酰P + Asp → 氨甲酰天冬氨酸", "嘧啶承诺步（大肠杆菌最著名的别构酶——CTP 抑制/ATP 激活）"],
      pyrC: ["二氢乳清酸酶", "环化 → 二氢乳清酸", "嘧啶环闭合"],
      pyrD: ["二氢乳清酸脱氢酶", "DHO → 乳清酸（同酶三支：Q8 型 DHORD2 / MQ 型 DHORD5 / 延胡索酸型 DHORDfum）", "有氧走 Q8 型；无氧供 NO₃⁻/TMAO 时经 MQ 型醌传递；无氧发酵走延胡索酸型——三支并行，通量由当前条件下可用的分支承载"],
      pyrE: ["乳清酸磷酸核糖转移酶", "乳清酸 + PRPP → OMP", "接上糖骨架"],
      pyrF: ["OMP 脱羧酶 ★", "OMP → UMP + CO₂", "★嘧啶收尾（催化效率最高的酶之一；5-氟乳清酸前药靶）"],
      pyrH: ["UMP 激酶", "UMP + ATP → UDP", "磷酸化（ndk 再上 UTP）"],
      ndk: ["核苷二磷酸激酶", "NDP + ATP ⇌ NTP + ADP", "通用 NDP→NTP（八种 NDPK 同工；恒有通量）"],
      pyrG: ["CTP 合酶 ★", "UTP + Gln + ATP → CTP", "★RNA 胞苷酸唯一来源（谷氨酰胺供氨）"],
      nrdD: ["核糖核苷酸还原酶（Ⅲ类·nrdD）", "NTP + 黄素氧还蛋白（fldA/fldB·fpr 再生）→ dNTP", "一步直接还原核糖 2'-OH——模型最省步数的解常经此路传递；iML1515 另有 nrdAB（Ⅱ类·硫氧还蛋白供氢）同功能，两类共同构成 DNA 前体唯一来源"],
      dut: ["dUTP 焦磷酸酶", "dUTP → dUMP + PPi", "防止尿嘧啶进 DNA（dUMP 再由 thyA 甲基化成 dTMP）"],
      thyA: ["胸苷酸合酶", "dUMP + 甲基-THF → dTMP", "DNA 的 T 唯一来源（5-FU/甲氨蝶呤靶区）"],
      tmk: ["胸苷酸激酶", "dTMP + ATP → dTDP", "dTDP→dTTP→DNA（DNA 聚合底物装配线）"],
      adk: ["腺苷酸激酶", "AMP + ATP ⇌ 2 ADP", "AMP↔ADP 互转（能量电荷守恒的关键酶；通量恒正大）"],
      gmk: ["GMP 激酶", "GMP + ATP → GDP", "鸟苷酸磷酸化（RNA/能量 GTP 装配线）"]
    }
  },

  // ════════════════════════ 维生素·辅酶（批3）════════════════════════
  // 全部 10 条维生素/辅酶装配线教科书展开（ic 总图 cof 带的特写版）。生理通量 1.8e-6(生物素)~
  // 3e-3(血红素) → cof:1 低阈值(sens 1e-6)。三列按起点分族：左=GTP 起源(叶酸/硫胺素/核黄素/
  // Moco 都从 GTP 或 HMP-P 噻唑环起步)，中=氮碱基/氨基酸起源(NAD←Asp/泛酸←Asp+Val/PLP←Thr)，
  // 右=莽草酸+MEP 起源(异戊二烯←Pyr+G3P/血红素←Glu/SAM←Met)。MQ 中段 menF/C/E/B 不在 iML1515
  // （ic 已缩入 tooltip），此图照实只画 menA/ubiE 两真 rid 步。
  vit: {
    id: "vit", title: "维生素·辅酶 · 叶酸/硫胺素/泛酸CoA/核黄素/NAD/PLP/异戊二烯/血红素/SAM/Moco",
    viewBox: [0, 0, 1080, 1150], aspect: "1080 / 1150",
    icZones: ["cof"], cof: 1,
    zones: [
      { id: "fol", label: "叶酸 B9 · GTP→DHF→THF（磺胺/甲氧苄啶靶区）", x: 60, y: 28, w: 360, h: 302, col: "#2a7f62", icz: "cof" },
      { id: "thi", label: "硫胺素 B1 · 噻唑+嘧啶双环→TPP", x: 60, y: 350, w: 360, h: 210, col: "#8a6d3b", icz: "cof" },
      { id: "rbf", label: "核黄素 B2 · GTP+Ru5P→FMN/FAD", x: 60, y: 580, w: 360, h: 220, col: "#3a7ca5", icz: "cof" },
      { id: "moc", label: "钼辅因子 Moco · GTP→cPMP→Moco（恒灰=不掺生物质）", x: 60, y: 820, w: 360, h: 140, col: "#9aa6a0", icz: "cof" },
      { id: "nad", label: "NAD · Asp→喹啉酸→NAD（最大辅酶需求）", x: 440, y: 28, w: 300, h: 272, col: "#8b5e9e", icz: "cof" },
      { id: "pan", label: "泛酸 B5→CoA · 7 步装配线（降血脂靶）", x: 440, y: 320, w: 300, h: 320, col: "#b8860b", icz: "cof" },
      { id: "plp", label: "吡哆醛 PLP B6 · Thr→PLP（转氨酶辅酶）", x: 440, y: 660, w: 300, h: 300, col: "#c0392b", icz: "cof" },
      { id: "isp", label: "异戊二烯 MEP · Pyr+G3P→IPP→UQ/MQ/C55", x: 760, y: 28, w: 300, h: 492, col: "#0e7c66", icz: "cof" },
      { id: "hem", label: "血红素 · Glu→四吡咯→血红素（铅中毒靶区）", x: 760, y: 540, w: 300, h: 300, col: "#7a3b9c", icz: "cof" },
      { id: "sam", label: "SAM · Met→SAM→甲基化→SAH/SRH 回收", x: 760, y: 860, w: 300, h: 260, col: "#2c5fa8", icz: "cof" }
    ],
    nodes: {
      // —— 叶酸（蝶啶支 GTP 起源，PABA 支←分支酸；folP/folA 双靶星标）——
      "fol.GTP": [110, 70], "fol.AHD": [110, 140], "fol.DHNpt": [110, 210], "fol.H2HP": [110, 280],
      "fol.AdCh": [390, 280], "fol.PABA": [390, 210], "fol.DHPT": [230, 280], "fol.DHF": [180, 190], "fol.THF": [330, 130],
      "fol.Chor": [390, 150],
      // —— 硫胺素（HMP 嘧啶 + 噻唑环缩合）——
      "thi.AIR": [110, 395], "thi.HMP": [110, 470], "thi.HMPP": [230, 470], "thi.Thz": [230, 395],
      "thi.TMP": [310, 440], "thi.TPP": [310, 520],
      // —— 核黄素（GTP+Ru5P 双起点；两分子鲁米嗪歧化）——
      "rbf.GTP2": [110, 625], "rbf.ArPP": [110, 700], "rbf.DBP": [230, 640], "rbf.DmLz": [230, 730],
      "rbf.RBF": [330, 690], "rbf.FMN": [330, 770],
      // —— Moco（GTP→cPMP→Moco；葡萄糖恒 0 通量）——
      "moc.GTP3": [110, 865], "moc.cPMP": [230, 865], "moc.Moco": [330, 930],
      // —— NAD（Asp 起点；喹啉酸环化）——
      "nad.Asp": [490, 58], "nad.Iasp": [490, 113], "nad.QA": [490, 168], "nad.NaMN": [490, 223], "nad.NaAD": [490, 280] ,
      "nad.NAD": [640, 245], "nad.NADP": [680, 140],
      // —— 泛酸→CoA（Asp+Val 双起点；β-丙氨酸+泛解酸）——
      "pan.Asp2": [490, 360], "pan.bAla": [490, 430], "pan.KP": [490, 500], "pan.Pan": [600, 435],
      // panB/panE 两步补边：α-KIV+甲叉THF→酮泛解酸→(NADPH)→泛解酸；KP 节点=模型 pant__R(泛解酸)
      "pan.KIV": [460, 600], "pan.DHP": [540, 600],
      "pan.PPan": [600, 500], "pan.PPCys": [600, 565], "pan.Pan4P": [680, 500], "pan.dPCoA": [680, 430], "pan.CoA": [680, 360],
      // —— PLP（Thr 起点；4-磷酸羟基苏氨酸路线）——
      "plp.Thr": [490, 700], "plp.4HThr": [490, 770], "plp.PHThr": [580, 830], "plp.OH PB": [680, 770],
      "plp.DXP2": [580, 930], "plp.PLP": [680, 890],
      // —— 异戊二烯 MEP（Pyr+G3P 双起点 → IPP/DMAPP → 三分支）——
      "isp.Pyr": [810, 70], "isp.G3P": [890, 70], "isp.DXP": [850, 140], "isp.MEP": [850, 210],
      "isp.CDPME": [850, 280], "isp.cMEPP": [850, 350], "isp.HMBPP": [940, 350], "isp.IPP": [940, 280],
      "isp.octDP": [990, 210], "isp.PHB": [810, 440], "isp.UQ": [990, 440],
      "isp.DHNA": [810, 500], "isp.MQ": [990, 500],
      "isp.GPP": [880, 470], "isp.C55": [950, 500],
      // —— 血红素（Glu→ALA→PBG→四吡咯）——
      "hem.Glu": [810, 585], "hem.GSA": [810, 655], "hem.ALA": [810, 725], "hem.PBG": [900, 725],
      "hem.HMB": [960, 700], "hem.UPG": [900, 655], "hem.CPG": [990, 655], "hem.PPG": [990, 585], "hem.Heme": [990, 725],
      "hem.Siro": [900, 790],
      // —— SAM（Met 起源；SAH/SRH 回收）——
      "sam.Met": [810, 905], "sam.SAM": [900, 905], "sam.AHC": [990, 905],
      "sam.SRH": [870, 985], "sam.DPD": [965, 985]
    },
    nlab: {
      GTP: "GTP(←核酸)", AHD: "2,5-二氨基-6-羟 RTP", DHNpt: "二氢新蝶呤-P", H2HP: "6-羟甲基蝶呤-P",
      Chor: "分支酸(←芳香族)",
      PABA: "PABA★磺胺底物", AdCh: "氨基脱氧分支酸", DHPT: "二氢蝶酸", DHF: "DHF", THF: "THF ★一碳载体",
      AIR: "AIR(←嘌呤)", HMP: "HMP-P 嘧啶环", HMPP: "HMP-PP", Thz: "噻唑环-P", TMP: "TMP", TPP: "TPP ★脱羧辅酶",
      GTP2: "GTP", ArPP: "ArPP(脱氨)", DBP: "3,4-二羟基丁酮-P", DmLz: "鲁米嗪", RBF: "核黄素 B2", FMN: "FMN(→FAD)",
      GTP3: "GTP", cPMP: "cPMP", Moco: "Moco(→Nar/Tor)",
      Asp: "Asp(←氨基酸)", Iasp: "亚氨基琥珀酸", QA: "喹啉酸", NaMN: "烟酸单核苷酸", NaAD: "NaAD", NAD: "NAD ★最大辅酶池", NADP: "NADP(还原力)",
      Asp2: "Asp", bAla: "β-丙氨酸", KIV: "α-KIV", DHP: "酮泛解酸", KP: "泛解酸", Pan: "泛酸 B5", PPan: "4'-P-泛酸", PPCys: "4'-P-泛酰半胱氨酸",
      Pan4P: "泛酰磷酸", dPCoA: "脱磷酰-CoA", CoA: "CoA ★酰基载体",
      Thr: "Thr(←氨基酸)", "4HThr": "4-磷酸羟基苏氨酸", PHThr: "磷酸羟基苏酮酸", "OH PB": "4-羟基苏氨酸", DXP2: "DXP(←MEP)", PLP: "PLP ★转氨辅酶",
      Pyr: "Pyr(←糖酵解)", G3P: "G3P(←糖酵解)", DXP: "DXP", MEP: "MEP", CDPME: "CDP-ME", cMEPP: "MEcPP",
      HMBPP: "HMBPP", IPP: "IPP/DMAPP", octDP: "八异戊二烯-PP", PHB: "对羟基苯甲酸(←分支酸)", UQ: "UQ ★呼吸链",
      DHNA: "DHNA(←分支酸)", MQ: "MQ(无氧呼吸)", GPP: "GPP→FPP", C55: "C55-UP(→壁载体)",
      Glu: "Glu(←氨基酸)", GSA: "Glu-1-半醛", ALA: "ALA", PBG: "胆色素原", HMB: "羟甲基胆色烷", UPG: "尿卟啉原Ⅲ", CPG: "粪卟啉原",
      PPG: "原卟啉 9", Heme: "血红素 ★细胞色素", Siro: "西罗血红素(→亚硫酸还原)",
      Met: "Met(←氨基酸)", SAM: "SAM ★甲基供体", AHC: "S-腺苷高半胱氨酸",
      SRH: "SRH(核糖高半胱氨酸)", DPD: "DPD(AI-2 前体)"
    },
    edges: [
      // —— 叶酸：GTP→(folE)→(mutT/nudB)→(folB)→(folK)→6HP-PP；PABA 支 (pabA/pabB→pabC) 汇入 folP——
      { a: "fol.GTP", b: "fol.AHD", g: "folE", rid: "GTPCI", m: "fol" },
      { a: "fol.AHD", b: "fol.DHNpt", g: "nudB", rid: "DNTPPA", m: "fol" },
      { a: "fol.DHNpt", b: "fol.H2HP", g: "folB", rid: "DHNPA2r", m: "fol" },
      { a: "fol.H2HP", b: "fol.DHPT", g: "folK", rid: "HPPK2", m: "fol" },
      { a: "fol.PABA", b: "fol.DHPT", g: "folP", rid: "DHPS2", m: "fol", step: "★" },
      { a: "fol.DHPT", b: "fol.DHF", g: "folC", rid: "DHFS", m: "fol" },
      { a: "fol.DHF", b: "fol.THF", g: "folA", rid: "DHFR", m: "fol", step: "★" },
      { a: "fol.Chor", b: "fol.AdCh", g: "pabA", rid: "ADCS", m: "fol", bow: -26 },
      { a: "fol.AdCh", b: "fol.PABA", g: "pabC", rid: "ADCL", m: "fol" },
      // 磺胺竞争 PABA 位点（folP★）；甲氧苄啶封 DHFR（folA★）——两药联用封叶酸双步
      // —— 硫胺素：AIR→HMP-P（thiC 自由基）→HMPP（thiD）；噻唑环（thiF/G/H/I/S+tyrA 侧）→thiE 缩合→thiL——
      { a: "thi.AIR", b: "thi.HMP", g: "thiC", rid: "AMPMS2", m: "thi" },
      { a: "thi.HMP", b: "thi.HMPP", g: "thiD", rid: "PMPK", m: "thi" },
      { a: "thi.Thz", b: "thi.TMP", g: "thiE", rid: "TMPPP", m: "thi" },
      { a: "thi.HMPP", b: "thi.TMP", g: "thiE", rid: "TMPPP", m: "thi", bow: -22 },
      { a: "thi.TMP", b: "thi.TPP", g: "thiL", rid: "TMPK", m: "thi" },
      { a: "thi.Thz", b: "thi.TMP", g: "thiG", rid: "TYRL", m: "thi", bow: 22 },
      { a: "thi.Thz", b: "thi.TMP", g: "thiF", rid: "THZPSN3", m: "thi", bow: 40 },
      { a: "thi.Thz", b: "thi.TMP", g: "thiH", rid: "THZPSN3", m: "thi", bow: 58 },
      { a: "thi.Thz", b: "thi.TMP", g: "thiI", rid: "THZPSN3", m: "thi", bow: 76 },
      { a: "thi.Thz", b: "thi.TMP", g: "thiS", rid: "THZPSN3", m: "thi", bow: 94 },
      // —— 核黄素：GTPCII2(ribA)→脱氨(ribD)→DB4PS(ribB)→鲁米嗪(ribE)→核黄素(ribC 歧化)→FMN(ribF)——
      { a: "rbf.GTP2", b: "rbf.ArPP", g: "ribA", rid: "GTPCII2", m: "rbf" },
      { a: "rbf.ArPP", b: "rbf.DBP", g: "ribD", rid: "DHPPDA2", m: "rbf" },
      { a: "rbf.DBP", b: "rbf.DmLz", g: "ribE", rid: "RBFSa", m: "rbf" },
      { a: "rbf.DmLz", b: "rbf.RBF", g: "ribC", rid: "RBFSb", m: "rbf" },
      { a: "rbf.RBF", b: "rbf.FMN", g: "ribF", rid: "RBFK", m: "rbf" },
      { a: "rbf.DBP", b: "rbf.DmLz", g: "ribB", rid: "DB4PS", m: "rbf", bow: 30 },
      // —— Moco：GTP→cPMP（moaA/moaC）→Moco（mobA 装载）——恒灰=core biomass 不掺——
      { a: "moc.GTP3", b: "moc.cPMP", g: "moaA", rid: "CPMPS", m: "moc" },
      { a: "moc.cPMP", b: "moc.Moco", g: "mobA", rid: "MOGDS", m: "moc" },
      // —— NAD：nadB/nadA/nadC 各归其位：Asp→(nadB)→亚氨基琥珀酸→(nadA·环化)→喹啉酸→(nadC·PRPP 进·脱羧)→NaMN→(nadD)→NaAD→(nadE)→NAD——
      // nadA 产物是喹啉酸不是 NaMN；nadC 是 QA→NaMN，无 NaMN→NAD 直达弧
      { a: "nad.Asp", b: "nad.Iasp", g: "nadB", rid: "ASPO6", m: "nad" },
      { a: "nad.Iasp", b: "nad.QA", g: "nadA", rid: "QULNS", m: "nad" },
      { a: "nad.QA", b: "nad.NaMN", g: "nadC", rid: "NNDPR", m: "nad" },
      { a: "nad.NaMN", b: "nad.NaAD", g: "nadD", rid: "NNATr", m: "nad" },
      { a: "nad.NaAD", b: "nad.NAD", g: "nadE", rid: "NADS1", m: "nad", step: "★" },
      { a: "nad.NAD", b: "nad.NADP", g: "nadK", rid: "NADK", m: "nad" },
      // —— 泛酸→CoA：panD(β-Ala)+panB/panE→panC→coaA→dfp 双步→coaD→coaE——
      { a: "pan.Asp2", b: "pan.bAla", g: "panD", rid: "ASP1DC", m: "pan" },
      { a: "pan.KIV", b: "pan.DHP", g: "panB", rid: "MOHMT", m: "pan" },
      { a: "pan.DHP", b: "pan.KP", g: "panE", rid: "DPR", m: "pan" },
      { a: "pan.KP", b: "pan.Pan", g: "panC", rid: "PANTS", m: "pan" },
      { a: "pan.bAla", b: "pan.Pan", g: "", rid: "_t_bala", m: "pan" },
      { a: "pan.Pan", b: "pan.PPan", g: "coaA", rid: "PNTK", m: "pan", step: "★" },
      { a: "pan.PPan", b: "pan.PPCys", g: "dfp", rid: "PPNCL2", m: "pan" },
      { a: "pan.PPCys", b: "pan.Pan4P", g: "dfp", rid: "PPCDC", m: "pan" },
      { a: "pan.Pan4P", b: "pan.dPCoA", g: "coaD", rid: "PTPATi", m: "pan" },
      { a: "pan.dPCoA", b: "pan.CoA", g: "coaE", rid: "DPCOAK", m: "pan" },
      // —— PLP：Thr→4HThr→4HTHRK 磷酸化（thrB 广底物·iML1515 的 GPR；pdxA 只做 PDX5PS）→OHPBAT（serC 转氨·负通量 FLIP）→pdxJ 合酶——
      { a: "plp.Thr", b: "plp.4HThr", g: "thrB", rid: "4HTHRK", m: "plp" },
      { a: "plp.4HThr", b: "plp.PHThr", g: "", rid: "_t_pht", m: "plp" },
      { a: "plp.OH PB", b: "plp.PHThr", g: "serC", rid: "OHPBAT", m: "plp", bow: -20 },
      { a: "plp.PHThr", b: "plp.PLP", g: "pdxJ", rid: "PDX5PS", m: "plp" },
      { a: "plp.DXP2", b: "plp.PLP", g: "pdxA", rid: "PDX5PS", m: "plp", bow: 26 },
      // —— 异戊二烯 MEP：DXPS→DXPRIi→MEPCT→CDPMEK→MECDPS→MECDPDH5→DMPPS→(ispB/octDP)→三分支——
      { a: "isp.Pyr", b: "isp.DXP", g: "dxs", rid: "DXPS", m: "isp", bow: -14 },
      { a: "isp.G3P", b: "isp.DXP", g: "dxs", rid: "DXPS", m: "isp", bow: 14 },
      { a: "isp.DXP", b: "isp.MEP", g: "dxr", rid: "DXPRIi", m: "isp" },
      { a: "isp.MEP", b: "isp.CDPME", g: "ispD", rid: "MEPCT", m: "isp" },
      { a: "isp.CDPME", b: "isp.cMEPP", g: "ispF", rid: "MECDPS", m: "isp" },
      { a: "isp.CDPME", b: "isp.cMEPP", g: "ispE", rid: "CDPMEK", m: "isp", bow: 22 },
      { a: "isp.cMEPP", b: "isp.HMBPP", g: "ispG", rid: "MECDPDH5", m: "isp" },
      { a: "isp.HMBPP", b: "isp.IPP", g: "ispH", rid: "DMPPS", m: "isp" },
      { a: "isp.IPP", b: "isp.octDP", g: "ispB", rid: "OCTDPS", m: "isp" },
      { a: "isp.PHB", b: "isp.UQ", g: "ubiA", rid: "HBZOPT", m: "isp", bow: -18 },
      { a: "isp.PHB", b: "isp.UQ", g: "ubiD", rid: "OPHBDC", m: "isp", bow: -36 },
      { a: "isp.octDP", b: "isp.UQ", g: "", rid: "_t_uqoct", m: "isp" },
      { a: "isp.DHNA", b: "isp.MQ", g: "menA", rid: "DHNAOT4", m: "isp", bow: 20 },
      { a: "isp.DHNA", b: "isp.MQ", g: "ubiE", rid: "AMMQLT8", m: "isp", bow: 40 },
      { a: "isp.octDP", b: "isp.MQ", g: "", rid: "_t_mqoct", m: "isp" },
      { a: "isp.IPP", b: "isp.GPP", g: "ispA", rid: "GRTT", m: "isp", bow: -22 },
      { a: "isp.GPP", b: "isp.C55", g: "ispU", rid: "UDCPDPS", m: "isp", bow: -16 },
      // —— 血红素：hemA→hemL→ALA→hemB→PBG→hemC→hemD→UPG→hemE→hemG→hemH 插铁；cysG 支西罗血红素——
      { a: "hem.Glu", b: "hem.GSA", g: "hemA", rid: "GLUTRR", m: "hem" },
      { a: "hem.GSA", b: "hem.ALA", g: "hemL", rid: "G1SAT", m: "hem" },
      { a: "hem.ALA", b: "hem.PBG", g: "hemB", rid: "PPBNGS", m: "hem", step: "★" },
      // hemC/hemD 拆两步：4 PBG→(hemC)→羟甲基胆色烷→(hemD·致死步 UPP3S)→尿卟啉原Ⅲ
      { a: "hem.PBG", b: "hem.HMB", g: "hemC", rid: "HMBS", m: "hem" },
      { a: "hem.HMB", b: "hem.UPG", g: "hemD", rid: "UPP3S", m: "hem" },
      { a: "hem.UPG", b: "hem.CPG", g: "hemE", rid: "UPPDC1", m: "hem" },
      { a: "hem.CPG", b: "hem.PPG", g: "hemG", rid: "PPPGO3", m: "hem" },
      { a: "hem.PPG", b: "hem.Heme", g: "hemH", rid: "FCLT", m: "hem", step: "★" },
      { a: "hem.UPG", b: "hem.Siro", g: "cysG", rid: "UPP3MT", m: "hem", bow: 40 },
      // —— SAM：metK→SAM；甲基化副产物 SAH→(mtn)→腺嘌呤+SRH→(luxS)→HCys+DPD（AI-2 兼）——
      { a: "sam.Met", b: "sam.SAM", g: "metK", rid: "METAT", m: "sam" },
      { a: "sam.AHC", b: "sam.SRH", g: "mtn", rid: "AHCYSNS", m: "sam", bow: 14 },
      { a: "sam.SRH", b: "sam.DPD", g: "luxS", rid: "RHCCE", m: "sam" },
      { a: "sam.SAM", b: "sam.AHC", g: "", rid: "_t_sammet", m: "sam" }
    ],
    badges: [
      { rid: "DHFR", nadph: -1, note: "★TMP 靶 · THF 再生" }, { rid: "DHFS", atp: -1 },
      { rid: "HPPK2", atp: -1 }, { rid: "ADCS", note: "Gln 供氮" },
      { rid: "THZPSN3", nadph: -1, note: "SAM 自由基" }, { rid: "AMPMS2", note: "SAM 自由基" },
      { rid: "PANTS", atp: -1 }, { rid: "DPR", nadph: -1 }, { rid: "PNTK", atp: -1, note: "★降血脂靶" },
      { rid: "PPNCL2", ctp: -1, note: "Cys 进" }, { rid: "PTPATi", atp: -1 }, { rid: "DPCOAK", atp: -1 },
      { rid: "GTPCII2", note: "限速步" }, { rid: "RBFSb", note: "2 鲁米嗪歧化" }, { rid: "RBFK", atp: -1, dy: 22 },
      { rid: "ASPO6", note: "FAD 重电子" }, { rid: "NNDPR", note: "PRPP 进·脱羧" }, { rid: "NNATr", atp: -1 }, { rid: "NADS1", atp: -1, note: "NH₄ 供氮" }, { rid: "NADK", atp: -1 },   // nadE 按 NADS1=NH₄ 计量（同图 CTPS2/GLUPRT 才是真 Gln 底物）
      { rid: "OHPBAT", note: "转氨（方向校正）" }, { rid: "PDX5PS", note: "Thr+DXP" },
      { rid: "DXPS", note: "Pyr+G3P" }, { rid: "DXPRIi", note: "★磷酰胺霉素" }, { rid: "OCTDPS", note: "5×IPP" },
      { rid: "GLUTRR", nadph: -1, note: "tRNA¹Glu" }, { rid: "PPBNGS", note: "★铅中毒靶" }, { rid: "HMBS", note: "★铅中毒靶" }, { rid: "FCLT", note: "插 Fe²⁺" },
      { rid: "METAT", atp: -1, note: "全部甲基化" }, { rid: "RHCCE", note: "AI-2 信号兼" }
    ],
    kpis: [
      { l: "µ 生长", g: true, more: "比生长速率 1/h（pFBA 目标）" },
      { l: "叶酸起点", pick: ["GTPCI"], more: "folE 步 = THF 从头合成入口" },
      { l: "THF 再生", pick: ["DHFR"], more: "folA 步 = THF 循环主干（甲氧苄啶靶·比从头大 40×）" },
      { l: "CoA 装配", pick: ["PNTK"], more: "coaA 步 = 泛酸→CoA 承诺步（降血脂靶）" },
      { l: "NAD 装配", pick: ["NADS1"], more: "nadE 步 = NAD 收尾酰胺化" },
      { l: "血红素", pick: ["PPBNGS"], more: "hemB 步 = 四吡咯入口（铅中毒经典靶）" }
    ],
    probes: ["EX_glc__D_e", "BIOMASS_Ec_iML1515_core_75p37M"],
    pools: [
      { id: "ATP", label: "装配耗 ATP", col: "#c9a028", at: [130, 1010], types: ["atp"] },
      { id: "NADPH", label: "还原当量", col: "#0e7c66", at: [260, 1010], types: ["nadph"] }
    ],
    desc: {
      folE: ["GTP 环水解酶Ⅰ", "GTP → 2,5-二氨基-6-羟核糖胺 RTP", "叶酸起点：把 GTP 嘌呤环撕开重组成蝶啶"],
      nudB: ["二氢新蝶呤三磷酸磷酸酶", "DHNtp → DHN-P", "脱焦磷酸步（mutT/nudB 同工）"],
      folB: ["二氢新蝶呤醛缩酶", "DHN-P ⇌ 6-羟甲基-7,8-二氢蝶呤-P", "侧链重排（含一个不常见的 aldol 重排）"],
      folK: ["6-羟甲基蝶呤焦磷酸化酶", "6-CH₂OH-H₂P + ATP → 6-CH₂O-PP-H₂P", "给蝶啶装上焦磷酸活化的手柄，准备与 PABA 缩合"],
      folP: ["二氢蝶酸合酶 ★", "6-O-PP-二氢蝶呤 + PABA → 二氢蝶酸", "★磺胺类(SMX)竞争 PABA 位点——抑菌而非杀菌的经典靶"],
      folC: ["二氢叶酸合成酶", "二氢蝶酸 + Glu + ATP → DHF", "接上谷氨酸尾巴收尾从头合成（也是 THF→5,10-CH₂-THF 的谷氨酸链循环酶）"],
      folA: ["二氢叶酸还原酶 ★", "DHF + NADPH → THF", "★甲氧苄啶(TMP)直接靶——THF 再生循环主干，通量比从头合成大 40 倍（嘌呤/胸苷酸/甲硫氨酸都靠它续命）"],
      pabA: ["对氨基苯甲酸合酶", "分支酸 + Gln → 4-氨基-4-脱氧分支酸", "PABA 生产（分支酸来自芳香族路径——磺胺是它的底物类似物）"],
      pabC: ["氨基脱氧分支酸裂解酶", "4-氨基-4-脱氧分支酸 → PABA", "PABA 收尾（pabA/pabB/pabC 三亚基协作；pabB 供苯环半截，该步由 pabB 与 pabA 共同承载）"],
      thiC: ["HMP-P 合酶", "AIR（嘌呤中间体）→ HMP-P", "[4Fe-4S] SAM 自由基酶——把嘌呤重排成噻唑嘧啶环（硫胺素的嘧啶半边来自嘌呤！）"],
      thiD: ["HMP 激酶", "HMP-P → HMP-PP", "磷酸化接力"],
      thiE: ["硫胺素单磷酸合酶", "HMP-PP + 噻唑-P → TMP", "两环缩合步——硫胺素分子的最终组装"],
      thiL: ["硫胺素单磷酸激酶", "TMP + ATP → TPP", "补上第二个磷酸成活性辅酶 TPP（丙酮酸/αKG 脱氢酶的脱羧辅酶）"],
      thiF: ["硫载体硫活化酶", "ThiS-AMP + Cys → ThiS-SH", "把硫装到硫载体蛋白 ThiS 上（泛素同源折叠！），thiG 噻唑环要用"],
      thiG: ["噻唑环合酶", "甘氨酸/Tyr 衍生物 + ThiS-SH → 噻唑-P", "噻唑环装配主酶（TYRL 侧为酪胺裂解供甘氨酸残基）"],
      thiH: ["噻唑环 [4Fe-4S] 自由基酶", "Tyr → 对甲酚+甘氨酸", "Cα-Cβ 裂解产甘氨酸自由基——噻唑环的碳架之一"],
      thiI: ["硫转移酶", "ThiS-SH → 硫给噻唑环", "把活化的硫递进噻唑环（兼管 tRNA 硫修饰——一酶两用）"],
      thiS: ["硫载体蛋白", "（硫胺素专属的 ubiquitin 同源物）", "硫的载体：C 端甘氨酸被 thiF 腺苷酰化后接硫——与真核泛素同源的最古老证据之一"],
      ribA: ["GTP 环水解酶Ⅱ", "GTP → 2,5-二氨基-6-羟 RTP + 甲酸", "核黄素起点兼限速酶（也是 Trp 通路的竞争者——共同吃 GTP）"],
      ribD: ["二氨基羟 ribose 脱氨酶/还原酶（双功能）", "ArPP → 3,4-二羟基丁酮-P", "开环脱氨+还原两步连催（N-端脱氨/C-端还原）"],
      ribB: ["3,4-二羟基丁酮-P 合酶", "Ru5P → 3,4-二羟基丁酮-P + 甲酸", "噁唑环的 4 碳来自 Ru5P（戊糖磷酸支路的另一个出口）"],
      ribE: ["核黄素合酶", "2 鲁米嗪 → 核黄素 + ArPP(回收)", "最后一步的歧化反应：两个相同的分子互相交换片段"],
      ribC: ["核黄素激酶/FAD 合成酶（双功能）", "核黄素 + ATP → FMN → FAD", "两步连催（→FAD 走 FMNAT；此处 ribC 按 RBFSb 歧化步显示）"],
      ribF: ["核黄素激酶", "核黄素 + ATP → FMN", "FMN 生产线（呼吸链复合体Ⅰ的辅酶）"],
      moaA: ["cPMP 合酶 [3Fe-4S]", "GTP → 环吡喃蝶呤单磷酸 cPMP", "SAM 自由基酶——与叶酸同一起源（GTP-蝶呤化学），但终点走向钼辅基"],
      mobA: ["Moco-GMP 转移酶", "cPMP→MPT→Moco + GTP", "钼辅因子装载步（TorD 伴侣把成品递给 TMAO 还原酶）——葡萄糖下恒 0（core biomass 不掺 MQ/Moco）"],
      nadB: ["L-天冬氨酸氧化酶", "Asp + FAD → 喹啉酸(经亚氨基琥珀酸)", "NAD 从头第一步：把 Asp 氧化环化——FAD 重电子由 NadC 侧回收"],
      nadA: ["喹啉酸合酶 [4Fe-4S]", "亚氨基琥珀酸 + DHAP → 喹啉酸", "吡啶环闭合（NAD 的烟酰胺环从 Asp+DHAP 两个前体拼出）"],
      nadC: ["喹啉酸磷酸核糖转移酶/脱羧酶", "喹啉酸 + PRPP → 烟酸单核苷酸 NaMN", "接上核糖磷酸并脱羧"],
      nadD: ["NaMN 腺苷酰转移酶", "NaMN + ATP → NaAD", "装上 AMP 半截（nadR/nadD 双酶系统；NMNAT 是补救支）"],
      nadE: ["NAD 合酶 ★", "NaAD + NH₄ + ATP → NAD", "★酰胺化收尾——NAD 池（0.0018/gDW·最大辅酶需求）的最后一步（模型按 NH₄ 计量·体内酰胺供体为 Gln）"],
      nadK: ["NAD 激酶", "NAD + ATP → NADP", "生成 NADP 池（还原力合成·脂肪酸/谷胱甘肽都用）"],
      panD: ["天冬氨酸-1-脱羧酶", "Asp → β-丙氨酸 + CO₂", "泛酸的半边（β-丙氨酸）——一种罕见的用辅酶 B12 催化的自切割激活酶"],
      panB: ["酮泛解酸羟甲基转移酶", "α-KIV(缬氨酸前体) + 甲叉-THF → 酮泛解酸", "泛酸的另半边（泛解酸骨架）从支链氨基酸前体来"],
      panE: ["酮泛解酸还原酶", "酮泛解酸 + NADPH → 泛解酸", "接在 panB 之后；泛解酸与 β-丙氨酸由 panC 拼合"],
      panC: ["泛酸合成酶", "泛解酸 + β-丙氨酸 + ATP → 泛酸", "两半拼合步（PanATP 走 AMP 出）"],
      coaA: ["泛酸激酶 ★", "泛酸 + ATP → 4'-P-泛酸", "★CoA 承诺步（降血脂药泛硫乙胺靶家族）；受 CoA 反馈抑制"],
      dfp: ["磷酸泛酰半胱氨酸脱羧酶（双功能）", "4'P-泛酸→4'P-泛酰半胱氨酸→泛酰磷酸", "两步连催：先 CTP 装半胱氨酸再脱羧"],
      coaD: ["磷酸泛酰转移酶", "泛酰磷酸 + ATP → 脱磷酰-CoA", "接上腺苷半截"],
      coaE: ["脱磷酰-CoA 激酶", "dPCoA + ATP → CoA", "CoA 收尾磷酸化（7 步装配线的最后一步）"],
      pdxA: ["4-磷酸羟基苏氨酸脱氢酶", "Thr → 4-磷酸羟基苏氨酸", "PLP 的氨基酸半边来自苏氨酸（pdxA/pdxS 复合双酶系统的一半）"],
      thrB: ["4-羟基苏氨酸激酶（广底物）", "4-羟基苏氨酸 + ATP → 4-磷酸羟基苏氨酸", "iML1515 把 PLP 支的 4HT 磷酸化记在 thrB（主反应=高丝氨酸激酶·一酶两用）；pdxA/pdxJ 负责 PDX5PS 合酶步"],
      serC: ["磷酸羟基苏酮酸转氨酶", "4-磷酸羟基苏酮酸 + Glu ⇌ 4-羟基苏氨酸", "转氨步（书写方向与合成方向相反·负通量按图面合成向读）；serC 同时管丝氨酸合成的 PSERT 步——一酶两路"],
      pdxJ: ["PLP 合酶", "4-磷酸羟基苏酮酸(转氨后) + DXP → PLP", "B6 环闭合：谷氨酸半边+异戊二烯半边（DXP 来自 MEP 泳道）缩合成吡啶环"],
      dxs: ["DXP 合酶", "Pyr + G3P → DXP", "MEP 通路入口（ThPP 依赖——用的正是本图 TPP 池）"],
      dxr: ["DXP 还原异构酶", "DXP → MEP", "★磷酰胺霉素(Fosmidomycin)靶——MEP 第二步、限速"],
      ispD: ["MEP 胞苷酰转移酶", "MEP + CTP → CDP-ME", "接上胞苷半截"],
      ispE: ["CDP-ME 激酶", "CDP-ME + ATP → 磷酸化", "第二次磷酸化"],
      ispF: ["MEcPP 合酶", "CDP-ME-2P → MEcPP", "环化成环二磷酸"],
      ispG: ["MEcPP 还原酶 [4Fe-4S]", "MEcPP → HMBPP", "开环还原（铁硫酶；植物里这步是除草剂靶）"],
      ispH: ["HMBPP 还原酶 [4Fe-4S]", "HMBPP → IPP/DMAPP", "最后的还原——产出异戊二烯单位（IPP+其异构体 DMAPP）"],
      ispB: ["八异戊二烯焦磷酸合酶", "FPP + 5×IPP → 八异戊二烯-PP（共 8 单位）", "C40 侧链聚合——UQ/MQ 共用的疏水尾巴"],
      ubiA: ["对羟基苯甲酸异戊二烯转移酶", "PHB + octDP → 辅酶 Q 中间体", "UQ 苯环起步（PHB 来自分支酸——莽草酸路径的又一个出口）"],
      ubiD: ["八异戊二烯脱羧酶", "去羧成熟 UQ 苯环", "UQ 环成熟步"],
      menA: ["DHNA 异戊二烯转移酶", "DHNA + octDP → 去甲基甲萘醌醇", "MQ 萘醌环起步（DHNA 来自分支酸；menF/C/E/B 中段不在 iML1515，缩略）"],
      ubiE: ["SAM 依赖甲基转移酶", "去甲基-MQ + SAM → MQ", "MQ 收尾甲基化（ubiE 双功能：也管 UQ 的氧甲基化）"],
      ispA: ["香叶基/法尼基转移酶", "IPP + DMAPP → GPP → FPP", "短链延伸（→C15 FPP；类异戊二烯的通用装配）"],
      ispU: ["十一异戊二烯焦磷酸合酶", "FPP + 8 IPP → C55-UP", "C55 细菌萜醇——肽聚糖单体穿越内膜的载体（壁装配的关键脂）"],
      hemA: ["谷氨酰-tRNA 还原酶", "Glu-tRNA¹Glu + NADPH → Glu-1-半醛", "四吡咯起点：直接劫持 tRNA 上的谷氨酸（血红素/叶绿素/维生素B12 的共同祖先路线）"],
      hemL: ["谷氨酸-1-半醛转氨酶", "GSA → ALA", "转氨成 δ-氨基乙酰丙酸 ALA（四吡咯的唯一入口分子）"],
      hemB: ["胆色素原合酶 ★", "2 ALA → 胆色素原 PBG", "★铅中毒经典靶（ALAD·铅抑制此步造成贫血）；两分子 ALA 缩合"],
      hemC: ["胆色素原脱氨酶 ★", "4 胆色素原 + H₂O → 羟甲基胆色烷", "★铅中毒靶之二；四聚体化（四个吡咯单元首尾相接）"],
      hemD: ["尿卟啉原Ⅲ合酶", "羟甲基胆色烷 → 尿卟啉原Ⅲ", "环闭合（ flipping 一个吡咯 决定Ⅲ型异构体——自然界几乎只用Ⅲ型）"],
      hemE: ["尿卟啉原脱羧酶", "尿卟啉原Ⅲ → 粪卟啉原Ⅲ", "四次脱羧"],
      hemG: ["粪卟啉原氧化酶", "粪卟啉原Ⅲ → 原卟啉 9", "三次氧化（→原卟啉Ⅸ；hemY 是同工）"],
      hemH: ["亚铁螯合酶 ★", "原卟啉 9 + Fe²⁺ → 血红素(heme)", "★插铁收尾（yfeX/efeB 同工）——血红素 = 细胞色素/过氧化氢酶/过氧化物酶的共同辅基；模型里另有一条 cysG 三连(UPP3MT→SHCHD2→SHCHF)产 siroheme 系 sheme 的平行线"],
      cysG: ["西罗血红素合酶（SAM 甲基转移+铁插入）", "尿卟啉原Ⅲ → 西罗血红素", "分支步：两次 SAM 甲基化+插铁——亚硫酸/亚硝酸还原酶的辅基（UPP3MT=第一步甲基化）"],
      metK: ["SAM 合成酶", "Met + ATP → SAM", "全部甲基化反应的总供体（DNA/蛋白/脂质/神经递质类修饰都要它）——ATP 全部三个磷酸都进了 SAM"],
      mtn: ["5'-甲硫腺苷核苷酶（MTAN）", "SAH + H₂O → 腺嘌呤 + S-核糖高半胱氨酸（SRH）", "SAM 甲基化的真正副产物是 SAH——本酶切开它；MTA 另来自多胺合成（speD/E），本酶也切 MTA（MTAN/5DOAN）"],
      luxS: ["S-核糖高半胱氨酸裂解酶", "SRH → 高半胱氨酸 + DPD（AI-2）", "回收高半胱氨酸（metE 重新甲基化回 Met，见 aa 图）并放出 AI-2 群体感应信号"]
    }
  }
};
