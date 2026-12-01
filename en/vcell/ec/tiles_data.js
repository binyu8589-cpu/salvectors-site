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
    id: "carb", title: "Sugar metabolism · ten glycolysis steps / pentose phosphate / ED / glycogen / gluconeogenesis",
    viewBox: [0, 0, 920, 985], aspect: "920 / 985",
    icZones: ["gly", "ppp", "ed"],
    zones: [
      // imp 区名右移让开 ext.Glc 节点圆（原左上角落被节点圆遮「Omp」三字符），文案同步收短
      { id: "imp", label: "Sugar uptake · OmpF/C porins + PTS (step ①)", lx: 130, ly: 45, x: 60, y: 28, w: 330, h: 106, col: "#2c5fa8", icz: null },
      { id: "gly", label: "Ten glycolysis steps (textbook backbone)", x: 255, y: 180, w: 230, h: 665, col: "#2a7f62", icz: "gly" },
      { id: "glg", label: "glycogen", x: 92, y: 205, w: 170, h: 165, col: "#8a6d3b", icz: "gly" },
      { id: "ppp", label: "Pentose-phosphate pathway · NADPH source", x: 560, y: 192, w: 330, h: 300, col: "#0e7c66", icz: "ppp" },
      // ED 区名挪到左下角：左上角被 EDA→G3P 出边弧穿过（区名让线）
      { id: "ed", label: "ED pathway", lx: 566, ly: 580, x: 560, y: 500, w: 170, h: 88, col: "#6b7d2a", icz: "ed" },
      { id: "ana", label: "Anaplerosis · gluconeogenesis junction", x: 545, y: 740, w: 190, h: 75, col: "#7a8580", icz: "tca" },
      { id: "led", label: "Energy ledger (live)", x: 775, y: 585, w: 130, h: 160, col: "#b8860b", icz: null }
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
      Glc: "glucose", G6P: "G6P", F6P: "F6P", FBP: "FBP", DHAP: "DHAP", G3P: "G3P",
      "13dpg": "1,3-BPG", "3PG": "3PG", "2PG": "2PG", PEP: "PEP", Pyr: "pyruvate",
      G1P: "G1P", ADPg: "ADP-glucose", Glyc: "glycogen",
      "6PGL": "6-phosphogluconolactone", "6PGC": "6-phosphogluconate", Ru5P: "Ru5P", R5P: "R5P (→ nucleotides)",
      X5P: "X5P", S7P: "S7P", E4P: "E4P (→ aromatics)", KDPG: "KDPG", OAA: "OAA(→TCA)"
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
      { l: "µ growth", g: true, more: "Specific growth rate 1/h (pFBA objective)" },
      { l: "sugar uptake", pick: ["EX_glc__D_e", "GLCptspp"], more: "glucose uptake exchange flux" },
      { l: "Glycolysis GAPD", pick: ["GAPD", "PGI"], more: "G3P dehydrogenation = total downstream sugar-carbon flux" },
      { l: "PPP zwf", pick: ["G6PDH2r"], more: "Pentose-phosphate pathway · NADPH source" },
      { l: "ED edd", pick: ["EDD"], more: "ED pathway entry (bacteria-specific backup degradation route)" },
      { l: "glycogen glgC", pick: ["GLGC"], more: "ADP-glucose synthesis = committed step of glycogen synthesis" }
    ],
    probes: ["EX_glc__D_e", "GLCt2pp"],
    pools: [
      { id: "ATP", label: "net ATP yield", col: "#c9a028", at: [840, 618], types: ["atp"] },
      { id: "NADH", label: "net NADH yield", col: "#8b5e9e", at: [840, 668], types: ["nadh"] },
      { id: "NADPH", label: "NADPH produced", col: "#0e7c66", at: [840, 718], types: ["nadph"] }
    ],
    desc: {
      ptsG: ["PTS glucose permease", "Glc (outside) + PEP → G6P + Pyr (inside)", "group translocation: phosphorylated while crossing the membrane, PEP is the phosphate donor (step ①); ptsG/ptsH/ptsI/crr complex"],
      glk: ["hexokinase (alternative)", "Glc + ATP → G6P + ADP", "non-PTS entry; permanently 0 flux while the glucose PTS dominates (honest gray)"],
      pgm: ["phosphoglucose mutase", "G6P ⇌ G1P", "routes G6P into glycogen synthesis; a different enzyme from glycolysis’s gpmA/gpmM"],
      gpmA: ["phosphoglycerate mutase", "3PG ⇌ 2PG", "glycolysis step ⑧; gpmA/gpmM isozymes"],
      glgC: ["ADP-glucose pyrophosphorylase", "G1P + ATP → ADP-glucose + PPi", "committed step of glycogen synthesis (allosterically activated by FBP)"],
      glgA: ["glycogen synthase", "ADP-glucose → glycogen (+n) + ADP", "chain elongation"],
      glgP: ["glycogen phosphorylase", "glycogen + Pi → G1P", "degradation direction (amber dashed); glycogen→G1P→G6P re-enters glycolysis"],
      pgl: ["6-phosphogluconolactonase", "6PGL → 6PGC", "step 2 of the oxidative PPP branch"],
      gnd: ["6-phosphogluconate dehydrogenase", "6PGC → Ru5P + CO₂ + NADPH", "step 3 of the oxidative PPP branch: decarboxylation that yields NADPH"],
      rpe: ["ribulose-5-phosphate epimerase", "Ru5P ⇌ X5P", "entry of the non-oxidative rearrangement"],
      rpiA: ["ribose-5-phosphate isomerase", "Ru5P ⇌ R5P", "supplies R5P for nucleic acids (PRPP); rpiA/rpiB isozymes"],
      tktA: ["transketolase", "X5P+R5P⇌S7P+G3P ｜ X5P+E4P⇌F6P+G3P", "non-oxidative PPP rearrangement; tktA/tktB isozymes"],
      talA: ["transaldolase", "G3P + S7P ⇌ F6P + E4P", "pulls the PPP back into the glycolysis trunk"],
      ppsA: ["PEP synthetase", "Pyr + ATP → PEP + AMP + Pi", "the most expensive step of gluconeogenesis (effectively costs 2 ATP)"],
      fbp: ["fructose-1,6-bisphosphatase", "FBP + H₂O → F6P + Pi", "the key gluconeogenesis step: bypasses the irreversible PFK"],
      pck: ["PEP carboxykinase", "OAA + ATP → PEP + CO₂ + ADP", "obligatory for gluconeogenesis on acetate/fatty-acid carbon sources; the OAA comes from the energy map"]
    }
  },

  // ════════════════════════ 能量 · TCA（标杆 2）════════════════════════
  energy: {
    id: "energy", title: "Energy · TCA cycle / glyoxylate shunt / respiratory-chain dome / mixed-acid fermentation",
    viewBox: [0, 0, 1080, 860], aspect: "1080 / 860",
    icZones: ["tca", "glx", "ferm"],
    zones: [
      { id: "dome", label: "respiratory chain · oxidative phosphorylation (inner-membrane dome · click a box to knock out · quinone pool Q: UQ₈ aerobic / MQ anaerobic)", x: 70, y: 28, w: 950, h: 196, col: "#2c5fa8", icz: null },
      { id: "hub", label: "pyruvate hub", x: 110, y: 250, w: 220, h: 300, col: "#8a6d3b", icz: "gly" },
      { id: "tca", label: "TCA cycle (8-step ring)", x: 440, y: 300, w: 360, h: 340, col: "#2c5fa8", icz: "tca" },
      { id: "glx", label: "glyoxylate shunt", x: 560, y: 415, w: 130, h: 112, col: "#3a7ca5", icz: "glx" },
      { id: "anap", label: "anaplerosis · malic enzyme", x: 110, y: 555, w: 220, h: 105, col: "#7a8580", icz: "tca" },
      { id: "ferm", label: "mixed-acid fermentation (activated under anoxia · regenerates NAD⁺)", x: 70, y: 665, w: 400, h: 172, col: "#8a6d3b", icz: "ferm" }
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
      O2: "O₂ (click to toggle aerobic/anaerobic)", Pyr: "pyruvate (from sugar metabolism)", AcCoA: "acetyl-CoA", PEP: "PEP (from sugar metabolism)",
      OAA: "OAA", Cit: "citrate", ICit: "isocitrate", aKG: "αKG", ScCoA: "succinyl-CoA",
      Succ: "Succinate", Fum: "fumarate", Mal: "malate", Glyox: "glyoxylate",
      For: "formate", ForX: "→ extracellular", Lac: "lactate", AcP: "acetyl phosphate", Ac: "acetate", Acd: "acetaldehyde", EtOH: "ethanol"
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
      { rid: "ACALD", nadh: -1 }, { rid: "ALCD2x", nadh: -1 }, { rid: "ACKr", atp: 1, note: "reversed, consumes ATP" }
    ],
    kpis: [
      { l: "µ growth", g: true, more: "Specific growth rate 1/h (pFBA objective)" },
      { l: "TCA CS", pick: ["CS"], more: "Citrate synthase = TCA entry flux" },
      { l: "respiratory chain Nuo", pick: ["NADH16pp", "NADH5"], more: "NADH dehydrogenase (Complex I) = main electron-transfer route" },
      { l: "ATP synthase", pick: ["ATPS4rpp"], more: "oxidative phosphorylation ATP yield (negative = reversed under anoxia, consuming ATP to preserve PMF)" },
      { l: "O₂ uptake", pick: ["EX_o2_e"], more: "terminal oxidase O₂ consumption (0 = anaerobic)" },
      { l: "fermentation PFL", pick: ["PFL", "LDH_D"], more: "pyruvate formate-lyase = anaerobic fermentation entry" }
    ],
    probes: ["EX_o2_e", "EX_ac_e", "EX_lac__D_e", "EX_etoh_e", "EX_for_e", "NADH17pp"],
    pools: [
      { id: "ATP", label: "substrate-level ATP", col: "#c9a028", at: [960, 300], types: ["atp"] },
      { id: "NADH", label: "net NADH yield", col: "#8b5e9e", at: [960, 350], types: ["nadh"] },
      { id: "FADH₂", label: "FADH₂ produced", col: "#c97b2a", at: [960, 400], types: ["fadh2"] }
    ],
    // 呼吸链匣（IM 上，data-rid 可敲除）——主承运实线 / 备选灰注。
    // 醌载体口径：有氧主链（NuoⅠ/Cyo/Cyd/SUCDi）承运泛醌 UQ₈；MQ（甲萘醌）只在无氧臂
    // （ndh 的 NADH17pp 偶联/Tor/Frd）——池标签与方程按此区分（旧版全标 MQ 名不副实）。
    rails: [
      { rid: "NADH16pp", g: "nuoA-N", x: 150, y: 118, w: 92, label: "Nuo Ⅰ", sub: "pumps 4H⁺ · UQ", col: "#2c5fa8", main: 1 },
      { rid: "NADH5", g: "ndh", x: 150, y: 162, w: 92, label: "ndh Ⅱ", sub: "no H⁺ pump · alternative", col: "#9aa6a0" },
      { rid: "CYTBO3_4pp", g: "cyoA", x: 320, y: 118, w: 92, label: "Cyo bo₃", sub: "pumps 4H⁺ · O₂", col: "#2c5fa8", main: 1 },
      { rid: "CYTBDpp", g: "cydA", x: 320, y: 162, w: 92, label: "cyd bd", sub: "microaerobic affinity · alternative", col: "#9aa6a0" },
      { rid: "ATPS4rpp", g: "atpA", x: 442, y: 118, w: 92, label: "F₁F₀ ATP synthase", sub: "4H⁺/ATP (can reverse)", col: "#c9a028", main: 1 },
      { rid: "THD2pp", g: "pntA", x: 556, y: 162, w: 92, label: "PntAB transhydrogenase", sub: "NADH⇌NADPH", col: "#8b5e9e" },
      // Nar 绑泛醌醇型 NO3R1pp（无氧+NO₃⁻ 实测载流支 10.0；同酶 MQ 型 NO3R2pp pFBA 下 0——绑错支则轨道恒灭）
      { rid: "NO3R1pp", g: "narG", x: 672, y: 118, w: 92, label: "Nar", sub: "Q→NO₃⁻ · pumps 2H⁺", col: "#5a8f3a", ea: "no3" },
      { rid: "TMAOR1pp", g: "torA", x: 770, y: 118, w: 92, label: "Tor", sub: "periplasmic TMAO · no pumping", col: "#5a8f3a", ea: "tmao" },
      { rid: "FRD2", g: "frdA", x: 868, y: 118, w: 92, label: "Frd", sub: "MQ→fumarate (anaerobic)", col: "#8a6d3b" }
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
      aceE: ["pyruvate dehydrogenase complex", "Pyr + CoA + NAD → AcCoA + CO₂ + NADH", "the gateway from sugar carbon into the TCA under aerobic conditions; aceE/aceF/lpd three-subunit complex"],
      pflB: ["pyruvate formate-lyase", "Pyr → formate + AcCoA", "active anaerobically (inactivated by O₂) — yields no NADH and costs no ATP, the cheapest fermentative source of AcCoA"],
      acnA: ["aconitase", "citrate ⇌ isocitrate", "TCA steps 2/3 (via the cis-aconitate intermediate); acnA/acnB isozymes"],
      icd: ["isocitrate dehydrogenase", "ICit + NADP → aKG + CO₂ + NADPH", "the first oxidative decarboxylation of the TCA"],
      sucA: ["αKG dehydrogenase complex", "aKG + CoA + NAD → ScCoA + CO₂ + NADH", "the second oxidative decarboxylation of the TCA; sucA/sucB/lpd"],
      sucC: ["succinyl-CoA synthetase", "ScCoA + Pi ⇌ Succ + ATP", "the TCA’s only substrate-level phosphorylation step; the database writes this step opposite to the synthesis direction — the map is corrected to the synthesis direction; sucC/sucD"],
      sdhA: ["succinate dehydrogenase (SUCDi)", "Succ + FAD ⇌ Fum + FADH₂", "where the TCA meets the respiratory chain: Complex II (FADH₂ electrons enter the quinone pool directly)"],
      fumA: ["fumarase", "Fum + H₂O ⇌ Mal", "a single hydration step; fumA (aerobic)/fumC isozymes"],
      mdh: ["malate dehydrogenase", "Mal + NAD ⇌ OAA + NADH", "closes the loop by regenerating OAA — the bookend of the TCA"],
      aceA: ["isocitrate lyase", "isocitrate → glyoxylate + succinate", "first step of the glyoxylate shunt: the key to growing on acetate/fatty acids (skips two decarboxylations to keep the carbon)"],
      aceB: ["malate synthase", "glyoxylate + AcCoA → malate", "the shunt’s second step; aceB/glcB isozymes"],
      ppc: ["PEP carboxylase", "PEP + CO₂ → OAA", "anaplerosis: tops the loop back up after TCA intermediates are drawn off for amino-acid synthesis"],
      pck: ["PEP carboxykinase", "OAA + ATP → PEP + CO₂", "the starting point of gluconeogenesis (required on the acetate carbon source); amber dashed"],
      maeA: ["malic enzyme", "Mal + NAD → Pyr + CO₂ + NADH", "branches back to pyruvate; maeA (NAD)/maeB (NADP)"],
      ldhA: ["D-lactate dehydrogenase", "Pyr + NADH → lactate + NAD⁺", "fermentative branch: regenerates NAD⁺"],
      pta: ["phosphotransacetylase", "AcCoA ⇌ acetyl phosphate", "reversible; forward in overflow metabolism (glucose), reverse in acetate assimilation"],
      ackA: ["acetate kinase", "acetyl phosphate ⇌ acetate + ATP", "makes ATP in overflow metabolism / spends ATP in assimilation — the database writes this step opposite to the synthesis direction, corrected to the synthesis direction on the map"],
      adhE: ["acetaldehyde/ethanol dehydrogenase", "acetyl-CoA → acetaldehyde → ethanol (two linked steps)", "the bifunctional end enzyme of fermentation; net consumption of 2 NADH to regenerate NAD⁺"],
      focA: ["formate channel", "formate → extracellular", "can be further split into H₂+CO₂ (Fhl); one of the anaerobic outlets"],
      "nuoA-N": ["NADH dehydrogenase I (Complex I)", "NADH + UQ + 4H⁺(inner) → NAD⁺ + UQH₂ + 4H⁺(outer)", "main NADH entry · pumps 4H⁺ (transfers electrons to ubiquinone UQ₈ under aerobic conditions); the 14-subunit nuoA-N large complex"],
      ndh: ["NADH dehydrogenase II", "NADH + Q → NAD⁺ + QH₂", "backup dehydrogenase: no H⁺ pumping (cheaper to express) — couples to either quinone (UQ type = NADH5 / MQ type = NADH17pp); permanently 0 under glucose pFBA (honest gray)"],
      cyoA: ["cytochrome bo₃ oxidase", "UQH₂ + ½O₂ + 4H⁺(inner) → UQ + H₂O + 4H⁺(outer)", "the main aerobic terminal oxidase · pumps 4H⁺"],
      cydA: ["cytochrome bd oxidase", "UQH₂ + ½O₂ → UQ + H₂O", "high O₂ affinity · no H⁺ pumping; induced under microaerobic/nitrogen-stress conditions (backup gray)"],
      atpA: ["F₁F₀ ATP synthase", "ADP + Pi + 4H⁺(outer) ⇌ ATP + 4H⁺(inner)", "PMF → ATP; when the PMF falls short under anoxia it reverses, spending ATP to pump H⁺ and hold the membrane potential"],
      pntA: ["membrane-bound transhydrogenase", "NADH + NADP ⇌ NAD + NADPH", "PMF-driven NADPH supply"],
      narG: ["nitrate reductase Nar", "QH₂ + NO₃⁻ + 2H⁺(inner) → Q + NO₂⁻ + H₂O + 2H⁺(outer)", "the main anaerobic alternate-acceptor route with NO₃⁻ · pumps 2H⁺ (the map draws the ubiquinol-type NO3R1pp · the same enzyme’s MQ type = NO3R2pp; click the NO₃⁻ badge to supply the acceptor)"],
      torA: ["TMAO reductase Tor", "MQH₂ + TMAO → MQ + TMA", "periplasmic-side reaction · no H⁺ pumping (honestly no H⁺ particles)"],
      frdA: ["fumarate reductase", "MQH₂ + Fum → MQ + Succ", "anaerobic reverse respiration: fumarate serves as the electron acceptor (the mirror image of SUCDi)"]
    }
  },

  // ════════════════════════ 膜·壁·LPS（批2）════════════════════════
  env: {
    id: "env", title: "Membrane·wall·LPS · peptidoglycan assembly / lipid A-LPS / fatty acids / phospholipids",
    viewBox: [0, 0, 1080, 900], aspect: "1080 / 900",
    icZones: ["wall", "fa", "pl"],
    zones: [
      { id: "glcn", label: "amino-sugar precursors · F6P→UDP-GlcNAc (cytosol)", x: 60, y: 28, w: 400, h: 240, col: "#2a7f62", icz: "wall" },
      { id: "dal", label: "D-Ala branch (rich in antibiotic targets)", x: 490, y: 28, w: 280, h: 240, col: "#8a6d3b", icz: "wall" },
      { id: "pg", label: "peptidoglycan monomer assembly murA-F → lipid I/II (cytosolic face)", x: 60, y: 292, w: 710, h: 250, col: "#2c5fa8", icz: "wall" },
      { id: "wall", label: "membrane flip · cross-linking into the wall (periplasm)", x: 60, y: 566, w: 400, h: 300, col: "#7a3b9c", icz: "wall" },
      { id: "lps", label: "lipid A→KDO₂-lipid A→LPS (→ outer-membrane outer leaflet)", x: 490, y: 566, w: 290, h: 300, col: "#c0392b", icz: "wall" },
      { id: "fa", label: "fatty-acid synthesis · malonyl-ACP elongation cycle", x: 800, y: 28, w: 220, h: 508, col: "#b8860b", icz: "fa" },
      // pl 区名收短：全名尾部「(→内膜)」压到右上角「总图」chip（既有 2.7×11px 碰撞）
      { id: "pl", label: "phospholipids · PA→CDP-DAG→PE/PG/CL", x: 800, y: 566, w: 220, h: 300, col: "#0e7c66", icz: "pl" }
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
      F6P: "F6P (from sugar metabolism)", GlcN6P: "GlcN-6P", GlcN1P: "GlcN-1P", AcGlcN1P: "GlcNAc-1P", UDPGNAc: "UDP-GlcNAc ★ branch point",
      LAla: "L-Ala", DAla: "D-Ala", DADA: "D-Ala-D-Ala", DGlu: "D-Glu", mDAP: "mDAP (from amino acids)", LGlu: "L-Glu (from the Glu pool)",
      MurNAcE: "UDP-MurNAc-enol", UDPMurNAc: "UDP-MurNAc", MurCp: "+L-Ala", MurDp: "+D-Glu", MurEp: "+mDAP", MurFp: "+D-Ala₂", LipidI: "lipid I", LipidII: "lipid II",
      MurJ: "flippase MurJ", PG: "peptidoglycan strand", LT: "transpeptidation cross-link (penicillin target)",
      UDPGNAc2: "UDP-GlcNAc", LipidA: "lipid A", KDOLipA: "KDO₂-lipid A", LPS: "LPS → outer-membrane outer leaflet",
      AcCoA: "acetyl-CoA", MalCoA: "malonyl-CoA", MalACP: "malonyl-ACP", AcACP: "acetyl-ACP",
      "3OH140": "3-OH-C14-ACP", "3HMR": "3-HMR-ACP", PalmACP: "palmitoyl-ACP", UnsatACP: "unsaturated acyl-ACP (schematic)",
      G3P: "glycerol-3-P", LPA: "lyso-PA", PA: "phosphatidate PA", CDPDAG: "CDP-DAG", PS: "PS", PE: "PE", PG: "PG(→CL)"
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
      { rid: "UAGCVT", note: "fosfomycin target" }, { rid: "UHGADA", note: "★ antimicrobial target" },
      { rid: "UAMAS", atp: -1 }, { rid: "UAMAGS", atp: -1 }, { rid: "UAAGDS", atp: -1 },
      { rid: "UGMDDS", atp: -1 }, { rid: "PAPPT3", note: "anchored on C55" }, { rid: "UAGPT3", note: "+GlcNAc" },
      { rid: "ALAALAr", atp: -1 }, { rid: "UAPGR", nadph: -1 },
      { rid: "ACCOAC", atp: -1 }, { rid: "3OAS140", note: "−CO₂" }, { rid: "3OAR140", nadph: -1 },
      { rid: "EAR140x", nadh: -1 }, { rid: "MCOATA", note: "ACP acyl transfer" }
    ],
    kpis: [
      { l: "µ growth", g: true, more: "Specific growth rate 1/h (pFBA objective)" },
      { l: "UDP-GlcNAc pool", pick: ["GF6PTA"], more: "F6P→GlcN-6P = shared entry flux of wall/LPS" },
      { l: "peptidoglycan assembly", pick: ["UAGCVT"], more: "murA step = wall commitment step (fosfomycin target)" },
      { l: "LPS branch", pick: ["UHGADA"], more: "lpxC step = lipid A commitment step (antimicrobial target)" },
      { l: "fatty acids acc", pick: ["ACCOAC"], more: "acetyl-CoA carboxylation = fatty-acid synthesis entry" },
      { l: "phospholipids plsB", pick: ["G3PAT160"], more: "G3P acylation = phospholipid backbone entry" }
    ],
    probes: ["BIOMASS_Ec_iML1515_core_75p37M"],
    pools: [
      { id: "ATP", label: "assembly consumes ATP", col: "#c9a028", at: [140, 812], types: ["atp"] },
      { id: "NADPH", label: "reducing equivalents", col: "#0e7c66", at: [140, 862], types: ["nadph", "nadh"] }
    ],
    desc: {
      glmS: ["glutamine fructose-6-phosphate aminotransferase", "F6P + Gln → GlcN-6P + Glu", "amino-sugar entry: installs the glutamine nitrogen onto the sugar; the shared precursor of wall and LPS"],
      glmM: ["phosphoglucosamine mutase", "GlcN-6P → GlcN-1P", "moves the phosphate from position 6 to 1, readying the sugar to take UDP"],
      glmU: ["bifunctional enzyme (acetyltransferase + uridylyltransferase)", "GlcN-1P→GlcNAc-1P→UDP-GlcNAc", "two linked steps: N-acetylation first, then UTP attachment — UDP-GlcNAc is the grand branch point of wall/LPS"],
      alr: ["alanine racemase", "L-Ala ⇌ D-Ala", "supplies the peptidoglycan D-Ala at positions 4/5; the D-cycloserine target (alr/dadX double copy)"],
      ddlB: ["D-Ala-D-Ala ligase", "2 D-Ala + ATP → D-Ala-D-Ala", "assembles the dipeptide (the vanA-type resistance step also sits here); the substrate of murF"],
      murI: ["glutamate racemase", "L-Glu ⇌ D-Glu", "supplies the peptidoglycan D-Glu at position 3 (installed by murD)"],
      murA: ["UDP-NAG enolpyruvyl transferase", "UDP-GlcNAc + PEP → UDP-MurNAc", "the wall commitment step; covalent target of fosfomycin (Cys115) — single-gene at this step (murA)"],
      murB: ["UDP-MurNAc dehydrogenase", "UDP-MurNAc + NADPH → UDP-MurNAc-lactyl", "reduces the enolpyruvyl group into the lactyl ether; NADPH supplies the hydride"],
      murC: ["UDP-MurNAc-L-Ala ligase", "UDP-MurNAc + L-Ala + ATP → +L-Ala", "step 1 of pentapeptide assembly (murD/E/F each add one amino acid afterwards)"],
      murD: ["UDP-MurNAc-L-Ala-D-Glu ligase", "+D-Glu + ATP", "step 2: the D-Glu comes from murI racemization"],
      murE: ["UDP-MurNAc-tripeptide-mDAP ligase", "+mDAP + ATP", "step 3: mDAP comes from the DAP pathway of the amino-acid map — the key arm of the cross-bridge"],
      murF: ["UDP-MurNAc-pentapeptide synthetase", "+D-Ala-D-Ala + ATP", "step 4: the dipeptide is attached to complete the pentapeptide; every ligation step costs 1 ATP"],
      mraY: ["phospho-NAM-pentapeptide translocase", "UDP-MurNAc-pentapeptide + C55-P → lipid I", "anchors the finished monomer onto the membrane carrier C55-prenol — from cytosol into membrane assembly"],
      murG: ["NAG transferase", "lipid I + UDP-GlcNAc → lipid II", "adds the second sugar to form the disaccharide unit (the basic repeat unit of the wall)"],
      murJ: ["lipid II flippase", "lipid II (inner-membrane inner leaflet) → periplasmic side", "flips the wall monomer across the inner membrane — cross-linking happens on the periplasmic side (this rid, MPTG, is the representative cross-linking step)"],
      lpxA: ["UDP-NAG acyltransferase", "UDP-GlcNAc + 3-OH-C14-ACP → UDP-3-O-acyl-GlcNAc", "first step of LPS (reversible); the acyl chain comes from the fatty-acid loop"],
      lpxC: ["UDP-3-O-acyl-NAG deacetylase", "removes the N-acetyl group → lipid A backbone", "★ the lipid A commitment step (irreversible) — a hot spot of antimicrobial drug development (a Zn²⁺ enzyme)"],
      waaA: ["KDO transferase", "CMP-KDO + lipid A → KDO-lipid A", "attaches KDO, the first sugar of the core oligosaccharide (kdsA makes KDO, kdsB makes CMP-KDO)"],
      msbA: ["ABC-transporter flippase", "KDO₂-lipid A (inner-membrane inner leaflet) → outer membrane", "spends ATP to carry the complete LPS to the periplasm/outer membrane — the LPS version of a “flippase”"],
      lptD: ["LPS assembly protein (outer membrane)", "KDO₂-lipid A → outer-membrane outer leaflet", "the end of the LPT machinery (lptCAB inner-membrane pump → lptA bridge → lptDE outer-membrane insertion)"],
      accABCD: ["acetyl-CoA carboxylase complex", "AcCoA + ATP + HCO₃⁻ → malonyl-CoA", "entry of fatty-acid synthesis (the four accABCD subunits); makes the two-carbon donor for chain elongation"],
      fabD: ["malonyl-CoA-ACP transacylase", "malonyl-CoA + ACP → malonyl-ACP", "loads malonyl onto the ACP carrier (carrier protein acpP runs through the whole loop)"],
      fabH: ["β-ketoacyl-ACP synthase III", "acetyl-CoA + malonyl-ACP → acetoacetyl-ACP", "the initiating condensation: primed with acetyl-CoA (fabB/F handle the later elongation)"],
      fabB: ["β-ketoacyl-ACP synthase I", "acyl-ACP + malonyl-ACP → +2C → β-ketoacyl-ACP", "the elongation condensation step (key enzyme of unsaturated synthesis; highly sensitive to cerulenin)"],
      fabG: ["β-ketoacyl-ACP reductase", "3-keto → 3-hydroxy(NADPH)", "the first reduction; the only NADPH demand point in the elongation loop"],
      fabZ: ["β-hydroxyacyl-ACP dehydratase", "3-hydroxy → trans-2-enoyl", "the dehydration step (fabA is the isozyme and also runs the unsaturated-branch isomerization)"],
      fabA: ["β-hydroxyacyl-ACP dehydratase/isomerase", "trans-2-enoyl → cis-3-enoyl", "the unsaturated fatty-acid branch — bifunctional dehydration + isomerization (fabZ only dehydrates, no isomerization; unique to T2DECAI)"],
      fabI: ["enoyl-ACP reductase", "enoyl → saturated acyl(NADH)", "closes each round of the loop; the triclosan target — completes one +2C elongation"],
      cdsA: ["phosphatidate cytidylyltransferase", "PA + CTP → CDP-DAG", "the branch center of the phospholipids: CDP-DAG splits into the PE route and the PG/CL route"],
      pssA: ["PS synthase", "CDP-DAG + Ser → PS", "serine is installed as the polar head — entry of the PE route"],
      psd: ["PS decarboxylase", "PS → PE + CO₂", "the polar head becomes ethanolamine; PE is the inner membrane’s dominant phospholipid (~75%)"],
      pgsA: ["PG phosphate synthase", "CDP-DAG + Gly3P → PGP", "entry of the PG/CL route (pgpA/B dephosphorylate to PG; clsA makes cardiolipin CL)"],
      plsB: ["glycerol-3-phosphate acyltransferase", "G3P + acyl-ACP → lyso-PA", "first step of the phospholipid backbone: the first chain goes onto the glycerol backbone"],
      plsC: ["1-acylglycerol-3-phosphate acyltransferase", "lyso-PA + acyl-ACP → PA", "the second chain is added to give phosphatidic acid PA (plsX/plsY are a backup route, permanently 0)"]
    }
  },

  // ════════════════════════ 氨基酸合成（批2）════════════════════════
  aa: {
    id: "aa", title: "Amino-acid synthesis · 6 precursor families → 20 amino acids (commitment steps / key enzymes)",
    viewBox: [0, 0, 1160, 980], aspect: "1160 / 980",
    icZones: ["aa1", "aa2"],
    zones: [
      { id: "gln", label: "Glutamate family · αKG→Glu (nitrogen hub) →Gln/Pro/Arg", x: 60, y: 28, w: 520, h: 250, col: "#2a7f62", icz: "aa1" },
      { id: "asp", label: "Aspartate family · Asp→(Thr/Lys/Met/Ile)·Asn", x: 60, y: 294, w: 520, h: 388, col: "#2c5fa8", icz: "aa1" },
      { id: "pyr", label: "Pyruvate family · Ala / valine / leucine / isoleucine", x: 610, y: 28, w: 300, h: 330, col: "#8a6d3b", icz: "aa2" },
      { id: "ser", label: "Serine family · 3PG→Ser→Gly/Cys (one-carbon + sulfur assimilation)", x: 60, y: 706, w: 520, h: 250, col: "#0e7c66", icz: "aa2" },
      { id: "aro", label: "Aromatics · shikimate route PEP+E4P→Phe/Tyr/Trp", x: 610, y: 706, w: 300, h: 250, col: "#7a3b9c", icz: "aa2" },
      { id: "his", label: "Histidine · PRPP+ATP→His (unique pathway)", x: 930, y: 352, w: 200, h: 330, col: "#c0392b", icz: "aa2" }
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
      aKG: "αKG(←TCA)", Glu: "glutamate Glu ★ nitrogen hub", Gln: "glutamine Gln", Glu5P: "Glu-5-P", GluSA: "glutamate semialdehyde", NAGSA: "N-acetylglutamate semialdehyde",
      AcGlu: "N-acetylglutamate", AcG5P: "N-acetylglutamate-5-P", AcOrn: "N-acetylornithine",
      Orn: "ornithine", Citr: "citrulline", ArgSuc: "argininosuccinate", Arg: "arginine Arg", Pro: "proline Pro", P5C: "P5C",
      Asp: "aspartate Asp", AspP: "Asp-4-P", ASA: "aspartate semialdehyde ASA", HSer: "homoserine", Thr: "threonine Thr", HSerP: "O-phosphohomoserine",
      Met: "methionine Met", HCys: "homocysteine", Cyst: "cystathionine", SuchMS: "O-succinylhomoserine", DHDP: "dihydrodipicolinate", DAP: "mDAP (→ wall!)", Lys: "lysine Lys",
      Ile: "isoleucine Ile", Asn: "asparagine Asn", "2ob": "2-ketobutyrate",
      Pyr: "pyruvate (from glycolysis)", Ala: "alanine Ala", ActL: "acetolactate", DHVal: "dihydroxyisovalerate", Val: "valine Val",
      KIV: "α-ketoisovalerate", IlePre: "isoleucine precursor", IPMA: "isopropylmalate", Leu: "leucine Leu",
      PG3: "3PG (from glycolysis)", PSer: "phosphoserine", Ser: "serine Ser", Gly: "glycine Gly", OAS: "O-acetylserine", Cys: "cysteine Cys",
      PEP: "PEP", E4P: "E4P(←PPP)", DAHP: "DAHP", SKM: "shikimate", EPSP: "EPSP", Chor: "chorismate★", Phe: "phenylalanine", Tyr: "tyrosine", Trp: "tryptophan Trp",
      PRPP: "PRPP (from nucleotides)", PRATP: "PR-ATP", PRFP: "PR-aminoimidazole", IG3P: "IG3P", His: "histidine His"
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
      { rid: "GLNS", atp: -1, note: "nitrogen fixed into glutamine" }, { rid: "GLU5K", atp: -1 }, { rid: "ACGK", atp: -1 },
      { rid: "ASPK", atp: -1 }, { rid: "ASAD", nadph: -1, note: "★ sole ASA source" },
      { rid: "HSK", atp: -1 }, { rid: "HSDy", nadph: -1 }, { rid: "SHSL1", note: "via Cys" }, { rid: "METS", note: "B12/THF" },
      { rid: "DHDPRy", nadph: -1 }, { rid: "ACLS", note: "2 Pyr" },
      { rid: "KARA2", nadph: -1 }, { rid: "IPMD", nadh: 1, note: "leucine loop yields energy" },
      { rid: "PGCD", nadh: 1 }, { rid: "DDPA", note: "PEP+E4P" },
      { rid: "HISTD", nadh: 2 }
    ],
    kpis: [
      { l: "µ growth", g: true, more: "Specific growth rate 1/h (pFBA objective)" },
      { l: "nitrogen hub GLUDy", pick: ["GLUDy"], more: "αKG→Glu = entry point for all amino-acid nitrogen" },
      { l: "★ASAD", pick: ["ASAD"], more: "asd step = the shared commitment step of the Thr/Met/Lys/Ile families" },
      { l: "Lys branch", pick: ["DAPDC"], more: "mDAP→Lys (mDAP is also the wall cross-link bridge)" },
      { l: "aromatics aroG", pick: ["DDPA"], more: "shikimate route entry (glyphosate-target family)" },
      { l: "transamination ilvE", pick: ["VALTA"], more: "branched-chain amino-acid transamination assembly" }
    ],
    probes: ["GLUDy", "ASPTA"],
    pools: [
      { id: "ATP", label: "consumes ATP", col: "#c9a028", at: [640, 420], types: ["atp"] },
      { id: "NADPH", label: "consumes NADPH", col: "#0e7c66", at: [640, 480], types: ["nadph"] },
      { id: "NADH", label: "net NADH yield", col: "#8b5e9e", at: [640, 540], types: ["nadh"] }
    ],
    desc: {
      gdhA: ["glutamate dehydrogenase", "αKG + NH₄ + NADPH → Glu", "fixes NH₄ onto αKG — the total entry point for the nitrogen of all amino acids (the nitrogen pool behind transamination)"],
      glnA: ["glutamine synthetase", "Glu + NH₄ + ATP → Gln", "the “activated storage form” of nitrogen; on glucose its flux is even larger than gdhA’s (also feeds purines/His/carbamoyl-P)"],
      proB: ["glutamate-5-kinase", "Glu + ATP → Glu-5-P", "entry of the proline route (downstream proA dehydrogenates to the semialdehyde, proC reduces it to Pro)"],
      proA: ["glutamate semialdehyde dehydrogenase", "Glu-5-P → glutamate semialdehyde", "step 2; the semialdehyde cyclizes spontaneously into P5C (Δ¹-pyrroline-5-carboxylate)"],
      proC: ["P5C reductase", "P5C + NADPH → Pro", "the finishing step (a key compatible solute for osmotic regulation)"],
      argA: ["N-acetylglutamate synthase", "Glu + acetyl-CoA → N-acetylglutamate", "entry of the arginine route (acetylation protects the amino group from cyclizing — the only footbridge through Orn)"],
      argB: ["N-acetylglutamate kinase", "N-acetylglutamate + ATP → phosphorylation", "step 2 (spends ATP)"],
      argC: ["N-acetylglutamate semialdehyde dehydrogenase", "→ N-acetylglutamate semialdehyde", "step 3"],
      argD: ["acetylornithine transaminase", "N-acetylglutamate semialdehyde + α-ketoglutarate ⇌ N-acetylornithine + Glu", "step 4, transamination; ornithine is freed by the deacetylation of the next step, argE"],
      argE: ["N-acylornithine deacylase", "N-acetylornithine + H₂O → acetate + ornithine", "deacetylation is the finish — ornithine is truly free only at this step (a lethal step)"],
      argF: ["ornithine carbamoyltransferase", "Orn + carbamoyl phosphate → citrulline", "the midpoint of arginine synthesis; carbamoyl-P comes from carAB (glutamine supplies the nitrogen)"],
      argG: ["argininosuccinate synthetase", "citrulline + Asp + ATP → argininosuccinate", "the second-to-last step (spends 1 ATP)"],
      argH: ["argininosuccinate lyase", "argininosuccinate → Arg + fumarate", "the finishing step; the released Fum returns to the TCA — the side branch of the “arginine cycle”"],
      thrA: ["aspartate kinase I/homoserine dehydrogenase (bifunctional)", "Asp + ATP → Asp-4-P | ASA + NADPH ⇌ homoserine", "each active domain gets its own edge; thrA (kinase I · Asp→Asp-4-P on this map)/metL (only its dehydrogenase domain is drawn here)/lysC are isozymes"],
      asd: ["aspartate semialdehyde dehydrogenase ★", "Asp-4-P + NADPH → ASA", "★ essential: ASA is the sole branch point of the Thr/Met/Lys/Ile families — knock it out and all four die"],
      thrB: ["homoserine kinase", "homoserine + ATP → O-phosphohomoserine", "the step before the Thr finish; ASA→homoserine is carried by the dehydrogenase activity of thrA/metL, not by thrB"],
      thrC: ["threonine synthase", "O-phosphohomoserine → Thr", "the Thr finishing step"],
      metA: ["homoserine O-succinyltransferase", "homoserine + succinyl-CoA → O-succinylhomoserine", "entry of the Met branch — succinylated first, or it cannot condense with Cys"],
      metB: ["cystathionine γ-synthase", "O-succinylhomoserine + Cys → cystathionine", "uses Cys from the serine family to carry sulfur into the Met route"],
      metC: ["cystathionine β-lyase", "cystathionine → homocysteine", "the midpoint of the transsulfuration route"],
      metE: ["methionine synthase (B12-independent)", "homocysteine + methyl-THF → Met", "the finishing step (metH is the B12-dependent version; the two are isozymes)"],
      dapA: ["dihydrodipicolinate synthase", "ASA + pyruvate → DHDP", "entry of the Lys/DAP route (bacteria-specific — mammals lack this route, an antimicrobial target)"],
      dapB: ["dihydrodipicolinate reductase", "DHDP + NADPH → THDP", "NADPH supplies the hydride"],
      lysA: ["mDAP decarboxylase", "mDAP → Lys", "the Lys finishing step; mDAP doubles as the peptidoglycan cross-bridge (interlinked with the wall map)"],
      ilvA: ["threonine deaminase", "Thr → 2-ketobutyrate + NH₄", "entry of the Ile route: converts Thr into Ile’s keto-acid skeleton"],
      asnA: ["asparagine synthase A", "Asp + NH₄ + ATP → Asn", "asnA/asnB isozymes (KO is viable — honestly non-essential)"],
      alaA: ["alanine transaminase", "pyruvate + Glu → Ala", "the simplest one-step transamination (alaA/alaC isozymes as the backstop · avtA is the old name of alaA)"],
      ilvB: ["acetolactate synthase I", "2 pyruvate → acetolactate + CO₂", "the shared Val/Leu entry (a THAM-layer target: same family as the sulfonylurea herbicides)"],
      ilvC: ["keto-acid reductoisomerase", "acetolactate → dihydroxyisovalerate", "NADPH supplies the hydride; the Val and Ile precursors part ways here"],
      ilvD: ["dihydroxy-acid dehydratase", "dihydroxy acid → keto acid", "one step each for Val/Ile (DHAD1/DHAD2)"],
      ilvE: ["branched-chain amino-acid transaminase", "keto acid + Glu → Val/Leu/Ile", "the shared finishing transamination of the three branched-chain amino acids"],
      leuA: ["isopropylmalate synthase", "α-ketoisovalerate + acetyl-CoA → isopropylmalate", "entry of the leucine route (+1 acetyl group = 2 extra carbons)"],
      leuB: ["isopropylmalate dehydrogenase", "IPMA → → → α-ketoisocaproate", "an oxidative decarboxylation chain (leuC/leuD isomerize in step; ilvE finishes)"],
      serA: ["phosphoglycerate dehydrogenase", "3PG + NAD → 3-phosphohydroxypyruvate", "entry of the serine route (a side branch off glycolytic 3PG; the product is feedback-inhibited by Ser)"],
      serB: ["phosphoserine phosphatase", "P-serine → Ser", "the finishing dephosphorylation"],
      glyA: ["serine hydroxymethyltransferase", "Ser + THF → Gly + methyl-THF", "the main source of one-carbon units (both purines and thymidylate depend on it) — the real reaction is GHMT2r"],
      cysE: ["serine acetyltransferase", "Ser + AcCoA → O-acetylserine", "entry of the cysteine route (attaches an activated acetyl group onto serine)"],
      cysK: ["cysteine synthase A", "OAS + S²⁻ → Cys", "the finishing step of sulfate assimilation (S²⁻ comes from the sulfate-reduction chain cysJIH); cysM is the isozyme"],
      aroG: ["DAHP synthase (Phe-sensitive)", "PEP + E4P → DAHP", "entry of the shikimate pathway; the three isozymes aroG/F/H are feedback-inhibited by Phe/Tyr/Trp respectively"],
      aroB: ["DHQ synthase", "DAHP → 3-dehydroquinate", "step 2 (cyclization) — the three aroB/aroD/aroE steps DAHP→DHQ→DHS→shikimate are folded into this segment; aroE consumes NADPH"],
      aroA: ["EPSP synthase", "shikimate-3-P + PEP → EPSP (SKMK phosphorylation step folded in)", "★ the glyphosate (Roundup) target — the obligatory step of the aromatic trunk"],
      aroC: ["chorismate synthase", "EPSP → chorismate", "the finish: chorismate = the grand branch point of the Phe/Tyr/Trp families"],
      pheA: ["chorismate mutase/prephenate dehydratase (bifunctional)", "chorismate → prephenate → phenylpyruvate", "the Phe branch (bifunctional pheA catalyzes two linked steps)"],
      tyrA: ["chorismate mutase/prephenate dehydrogenase (bifunctional)", "chorismate → prephenate → 4-hydroxyphenylpyruvate", "the Tyr branch (feedback-inhibited by the end product Tyr)"],
      trpE: ["anthranilate synthase", "chorismate + Gln → anthranilate", "entry of the Trp branch (a complex five-step cascade folded into the trpDCBA operon)"],
      hisG: ["ATP phosphoribosyltransferase", "PRPP + ATP → PR-ATP", "entry of the histidine route (swallows the whole ATP ring to build the imidazole — the most “expensive” amino acid)"],
      hisI: ["PR-ATP pyrophosphohydrolase/cyclase", "PR-ATP → PR-aminoimidazole", "two linked steps: ring opening + cyclization"],
      hisA: ["phosphoribosylaminoimidazole carboxylation/isomerization", "PRFP → ProFAR", "the isomerization step"],
      hisD: ["histidinol dehydrogenase", "two oxidation steps → histidine", "the finishing double oxidation (2 NAD) — the hisB/C/H/F steps are folded in"]
    }
  },

  // ════════════════════════ 核酸 · 核苷酸（批2）════════════════════════
  nuc: {
    id: "nuc", title: "Nucleotides · de novo purine/pyrimidine synthesis → (d)NTP pools → DNA nucleoid",
    viewBox: [0, 0, 1160, 900], aspect: "1160 / 900",
    icZones: ["nuc"],
    zones: [
      { id: "ppp", label: "PRPP pyrophosphorylation · sugar-backbone entry (R5P from the PPP)", x: 60, y: 28, w: 300, h: 140, col: "#0e7c66", icz: "nuc" },
      { id: "pur", label: "De novo purines · PRPP→IMP→AMP/GMP (10+2 steps)", x: 60, y: 192, w: 520, h: 400, col: "#2c5fa8", icz: "nuc" },
      { id: "pyr", label: "De novo pyrimidines · carbamoyl-P→UMP→CTP", x: 610, y: 192, w: 520, h: 330, col: "#7a3b9c", icz: "nuc" },
      { id: "red", label: "Ribonucleotide reduction · NTP→dNTP (DNA-only)", x: 60, y: 616, w: 520, h: 250, col: "#c0392b", icz: "nuc" },
      { id: "dna", label: "DNA nucleoid · (d)NTP pools → replication/transcription", x: 610, y: 548, w: 520, h: 318, col: "#6a1b9a", icz: "nuc" }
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
      R5P: "ribose-5-P (from pentose phosphate)", PRPP: "PRPP ★ main entry",
      PRA: "PRA", GAR: "GAR", FGAM: "FGAM", AIR: "AIR", CAIR: "CAIR", SAICAR: "SAICAR", AICAR: "AICAR", FAICAR: "FAICAR",
      IMP: "IMP ★ purine hub", Adenylo: "adenylosuccinate", XMP: "XMP", AMP: "AMP", GMP: "GMP",
      CbmP: "carbamoyl phosphate", AspC: "carbamoylaspartate", DHO: "dihydroorotate", Orotate: "orotate", OMP: "OMP", UMP: "UMP",
      UDP: "UDP", UTP: "UTP", CTP: "CTP",
      ATP: "ATP", dATP: "dATP", CTP: "CTP", dCTP: "dCTP", GTP: "GTP", dGTP: "dGTP", dUTP: "dUTP", dUMP: "dUMP", dTMP: "dTMP", dTDP: "dTDP",
      dNTP: "dNTP pool", ATP2: "ATP (energy + RNA)", GTP2: "GTP(RNA)", CTP2: "CTP(RNA)", UTP2: "UTP(RNA)", DNA: "DNA nucleoid", RNA: "RNA"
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
      { rid: "PRPPS", atp: -1, note: "AMP released" }, { rid: "GLUPRT", note: "Gln supplies nitrogen" },
      { rid: "PRAGSr", atp: -1 }, { rid: "PRASCSi", atp: -1 }, { rid: "ADSS", note: "driven by GTP" },
      { rid: "GMPS", atp: -1, note: "finished with NH₄" }, { rid: "IMPD", nadh: 1 },
      { rid: "ASPCT", note: "carbamoyl-P + Asp" }, { rid: "DHORD2", note: "Q8 type" }, { rid: "DHORD5", note: "MQ type" }, { rid: "DHORDfum", note: "fumarate type", dy: 12 },
      { rid: "UMPK", atp: -1 }, { rid: "CTPS2", atp: -1, note: "Gln supplies nitrogen" },
      { rid: "RNTR1c2", note: "flavodoxin supplies the reducing equivalents" }, { rid: "TMDS", note: "5-FU/MTX target zone" }, { rid: "DTMPK", atp: -1 }
    ],
    kpis: [
      { l: "µ growth", g: true, more: "Specific growth rate 1/h (pFBA objective)" },
      { l: "PRPP entry", pick: ["PRPPS"], more: "shared sugar-backbone entry of purines and pyrimidines" },
      { l: "purine hub IMP", pick: ["ADSS"], more: "purA step = IMP→AMP branch (AMP final assembly)" },
      { l: "pyrimidine UMP", pick: ["OMPDC"], more: "pyrF step = pyrimidine-ring decarboxylation finish" },
      { l: "CTP synthesis", pick: ["CTPS2"], more: "pyrG = the only source of RNA cytidylates" },
      { l: "dNTP reduction", pick: ["RNTR1c2","RNTR2c2","RNTR3c2","RNTR4c2"], more: "ribonucleotide reduction = the only source of DNA precursors" }
    ],
    probes: ["ADK1", "NDPK1"],
    pools: [
      { id: "ATP", label: "consumes ATP", col: "#c9a028", at: [660, 620], types: ["atp"] },
      { id: "NADH", label: "net NADH yield", col: "#8b5e9e", at: [660, 680], types: ["nadh"] }
    ],
    desc: {
      prs: ["PRPP synthetase", "R5P + ATP → PRPP + AMP", "pyrophosphorylates ribose phosphate — the common entry of the purine/pyrimidine/histidine routes"],
      purF: ["amidophosphoribosyltransferase", "PRPP + Gln → PRA", "the very first step of the purines: glutamine donates the first nitrogen (committed step, feedback-inhibited by AMP/GMP)"],
      purD: ["GAR synthetase", "PRA + Gly + ATP → GAR", "glycine enters (the C+N of positions 4 and 5)"],
      purN: ["GAR formyltransferase", "GAR + formyl-THF → FGAM", "a one-carbon unit enters (carried on THF)"],
      purM: ["FGAM cyclase", "FGAM + ATP → AIR", "imidazole-ring closure (spends ATP)"],
      purE: ["AIR carboxylase", "AIR → CAIR", "carboxylation (the source of purine-ring C6)"],
      purC: ["SAICAR synthetase", "CAIR + Asp + ATP → SAICAR", "aspartate enters (another 1 ATP spent)"],
      purB: ["adenylosuccinate lyase", "SAICAR → AICAR + fumarate", "ring opening (bifunctional: also covers the last step of the IMP→AMP branch)"],
      purH: ["AICAR formyltransferase", "AICAR + formyl-THF → FAICAR", "the second one-carbon unit"],
      purA: ["adenylosuccinate synthetase", "IMP + Asp + GTP → adenylosuccinate", "first step of the AMP branch (GTP-powered — cross-activation with the GMP branch)"],
      guaB: ["IMP dehydrogenase", "IMP + NAD → XMP", "first step of the GMP branch (the mycophenolic acid target)"],
      guaA: ["GMP synthetase", "XMP + NH₄ + ATP → GMP", "the GMP finishing step (the amrinone drug-target family)"],
      pyrB: ["aspartate carbamoyltransferase", "carbamoyl phosphate + Asp → carbamoylaspartate", "the pyrimidine commitment step (E. coli’s most famous allosteric enzyme — inhibited by CTP, activated by ATP)"],
      pyrC: ["dihydroorotase", "cyclization → dihydroorotate", "pyrimidine-ring closure"],
      pyrD: ["dihydroorotate dehydrogenase", "DHO → orotate (one enzyme, three variants: Q8-type DHORD2 / MQ-type DHORD5 / fumarate-type DHORDfum)", "aerobic uses the Q8 variant; with anoxia + NO₃⁻/TMAO electrons pass through the MQ-type quinone; anaerobic fermentation uses the fumarate variant — three branches in parallel, the flux carried by whichever branch the current condition makes available"],
      pyrE: ["orotate phosphoribosyltransferase", "orotate + PRPP → OMP", "attaches the sugar backbone"],
      pyrF: ["OMP decarboxylase ★", "OMP → UMP + CO₂", "★ the pyrimidine finishing step (one of the most catalytically efficient enzymes known; the 5-fluoroorotate prodrug target)"],
      pyrH: ["UMP kinase", "UMP + ATP → UDP", "phosphorylation (ndk takes it up to UTP)"],
      ndk: ["nucleoside diphosphate kinase", "NDP + ATP ⇌ NTP + ADP", "the universal NDP→NTP step (eight NDPK isozymes; always carries flux)"],
      pyrG: ["CTP synthase ★", "UTP + Gln + ATP → CTP", "★ the only source of RNA cytidylate (glutamine donates the amide nitrogen)"],
      nrdD: ["ribonucleotide reductase (class III·nrdD)", "NTP + flavodoxin (fldA/fldB·regenerated by fpr) → dNTP", "reduces the ribose 2'-OH directly in one step — the model's fewest-step solutions often transfer electrons through this route; iML1515 also has nrdAB (class II · thioredoxin-derived hydrogen) with the same function, and together the two classes are the sole source of DNA precursors"],
      dut: ["dUTP pyrophosphatase", "dUTP → dUMP + PPi", "keeps uracil out of DNA (dUMP is then methylated to dTMP by thyA)"],
      thyA: ["thymidylate synthase", "dUMP + methyl-THF → dTMP", "the only source of DNA’s T (the 5-FU/methotrexate target zone)"],
      tmk: ["thymidylate kinase", "dTMP + ATP → dTDP", "dTDP→dTTP→DNA (the substrate assembly line for DNA polymerization)"],
      adk: ["adenylate kinase", "AMP + ATP ⇌ 2 ADP", "AMP↔ADP interconversion (a key enzyme of energy-charge homeostasis; flux is always large and positive)"],
      gmk: ["GMP kinase", "GMP + ATP → GDP", "guanylate phosphorylation (the RNA/energy GTP assembly line)"]
    }
  },

  // ════════════════════════ 维生素·辅酶（批3）════════════════════════
  // 全部 10 条维生素/辅酶装配线教科书展开（ic 总图 cof 带的特写版）。生理通量 1.8e-6(生物素)~
  // 3e-3(血红素) → cof:1 低阈值(sens 1e-6)。三列按起点分族：左=GTP 起源(叶酸/硫胺素/核黄素/
  // Moco 都从 GTP 或 HMP-P 噻唑环起步)，中=氮碱基/氨基酸起源(NAD←Asp/泛酸←Asp+Val/PLP←Thr)，
  // 右=莽草酸+MEP 起源(异戊二烯←Pyr+G3P/血红素←Glu/SAM←Met)。MQ 中段 menF/C/E/B 不在 iML1515
  // （ic 已缩入 tooltip），此图照实只画 menA/ubiE 两真 rid 步。
  vit: {
    id: "vit", title: "Vitamins·cofactors · folate/thiamine/pantothenate-CoA/riboflavin/NAD/PLP/isoprenoids/heme/SAM/Moco",
    viewBox: [0, 0, 1080, 1150], aspect: "1080 / 1150",
    icZones: ["cof"], cof: 1,
    zones: [
      { id: "fol", label: "Folate B9 · GTP→DHF→THF (sulfonamide/trimethoprim target zone)", x: 60, y: 28, w: 360, h: 302, col: "#2a7f62", icz: "cof" },
      { id: "thi", label: "Thiamine B1 · thiazole + pyrimidine rings→TPP", x: 60, y: 350, w: 360, h: 210, col: "#8a6d3b", icz: "cof" },
      { id: "rbf", label: "Riboflavin B2 · GTP+Ru5P→FMN/FAD", x: 60, y: 580, w: 360, h: 220, col: "#3a7ca5", icz: "cof" },
      { id: "moc", label: "Molybdenum cofactor Moco · GTP→cPMP→Moco (permanently gray = not in biomass)", x: 60, y: 820, w: 360, h: 140, col: "#9aa6a0", icz: "cof" },
      { id: "nad", label: "NAD · Asp→quinolinate→NAD (largest cofactor demand)", x: 440, y: 28, w: 300, h: 272, col: "#8b5e9e", icz: "cof" },
      { id: "pan", label: "Pantothenate B5→CoA · 7-step assembly line (lipid-lowering drug targets)", x: 440, y: 320, w: 300, h: 320, col: "#b8860b", icz: "cof" },
      { id: "plp", label: "Pyridoxal PLP B6 · Thr→PLP (transaminase cofactor)", x: 440, y: 660, w: 300, h: 300, col: "#c0392b", icz: "cof" },
      { id: "isp", label: "Isoprenoids MEP · Pyr+G3P→IPP→UQ/MQ/C55", x: 760, y: 28, w: 300, h: 492, col: "#0e7c66", icz: "cof" },
      { id: "hem", label: "Heme · Glu→tetrapyrrole→heme (lead-poisoning target zone)", x: 760, y: 540, w: 300, h: 300, col: "#7a3b9c", icz: "cof" },
      { id: "sam", label: "SAM · Met→SAM→methylation→SAH/SRH recycling", x: 760, y: 860, w: 300, h: 260, col: "#2c5fa8", icz: "cof" }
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
      GTP: "GTP (from nucleotides)", AHD: "2,5-diamino-6-hydroxy RTP", DHNpt: "dihydroneopterin-P", H2HP: "6-hydroxymethylpterin-P",
      Chor: "chorismate (from aromatics)",
      PABA: "PABA★sulfonamide substrate", AdCh: "aminodeoxychorismate", DHPT: "dihydropteroate", DHF: "DHF", THF: "THF ★ one-carbon carrier",
      AIR: "AIR (from purines)", HMP: "HMP-P pyrimidine ring", HMPP: "HMP-PP", Thz: "thiazole ring-P", TMP: "TMP", TPP: "TPP ★ decarboxylation cofactor",
      GTP2: "GTP", ArPP: "ArPP (deaminated)", DBP: "3,4-dihydroxy-2-butanone-P", DmLz: "lumazine", RBF: "riboflavin B2", FMN: "FMN(→FAD)",
      GTP3: "GTP", cPMP: "cPMP", Moco: "Moco(→Nar/Tor)",
      Asp: "Asp (from amino acids)", Iasp: "iminoaspartate", QA: "quinolinate", NaMN: "nicotinate mononucleotide", NaAD: "NaAD", NAD: "NAD ★ largest cofactor pool", NADP: "NADP (reducing power)",
      Asp2: "Asp", bAla: "β-alanine", KIV: "α-KIV", DHP: "ketopantoate", KP: "pantoate", Pan: "pantothenate B5", PPan: "4'-phosphopantothenate", PPCys: "4'-P-pantothenoylcysteine",
      Pan4P: "phosphopantetheine", dPCoA: "dephospho-CoA", CoA: "CoA ★ acyl carrier",
      Thr: "Thr (from amino acids)", "4HThr": "4-phosphohydroxythreonine", PHThr: "phosphohydroxy-2-oxobutyrate", "OH PB": "4-hydroxythreonine", DXP2: "DXP(←MEP)", PLP: "PLP ★ transamination cofactor",
      Pyr: "Pyr (from glycolysis)", G3P: "G3P (from glycolysis)", DXP: "DXP", MEP: "MEP", CDPME: "CDP-ME", cMEPP: "MEcPP",
      HMBPP: "HMBPP", IPP: "IPP/DMAPP", octDP: "octaprenyl-PP", PHB: "p-hydroxybenzoate (from chorismate)", UQ: "UQ ★ respiratory chain",
      DHNA: "DHNA (from chorismate)", MQ: "MQ (anaerobic respiration)", GPP: "GPP→FPP", C55: "C55-UP (→ wall carrier)",
      Glu: "Glu (from amino acids)", GSA: "glutamate-1-semialdehyde", ALA: "ALA", PBG: "porphobilinogen", HMB: "hydroxymethylbilane", UPG: "uroporphyrinogen III", CPG: "coproporphyrinogen",
      PPG: "protoporphyrin 9", Heme: "heme ★ cytochromes", Siro: "siroheme (→ sulfite reduction)",
      Met: "Met (from amino acids)", SAM: "SAM ★ methyl donor", AHC: "S-adenosylhomocysteine",
      SRH: "SRH (S-ribosylhomocysteine)", DPD: "DPD (AI-2 precursor)"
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
      { rid: "DHFR", nadph: -1, note: "★ TMP target · THF regeneration" }, { rid: "DHFS", atp: -1 },
      { rid: "HPPK2", atp: -1 }, { rid: "ADCS", note: "Gln supplies nitrogen" },
      { rid: "THZPSN3", nadph: -1, note: "SAM radical" }, { rid: "AMPMS2", note: "SAM radical" },
      { rid: "PANTS", atp: -1 }, { rid: "DPR", nadph: -1 }, { rid: "PNTK", atp: -1, note: "★ lipid-lowering drug target" },
      { rid: "PPNCL2", ctp: -1, note: "Cys enters" }, { rid: "PTPATi", atp: -1 }, { rid: "DPCOAK", atp: -1 },
      { rid: "GTPCII2", note: "rate-limiting step" }, { rid: "RBFSb", note: "2 lumazine disproportionation" }, { rid: "RBFK", atp: -1, dy: 22 },
      { rid: "ASPO6", note: "FAD takes the electrons" }, { rid: "NNDPR", note: "PRPP enters · decarboxylation" }, { rid: "NNATr", atp: -1 }, { rid: "NADS1", atp: -1, note: "NH₄ supplies nitrogen" }, { rid: "NADK", atp: -1 },   // nadE 按 NADS1=NH₄ 计量（同图 CTPS2/GLUPRT 才是真 Gln 底物）
      { rid: "OHPBAT", note: "transamination (direction-corrected)" }, { rid: "PDX5PS", note: "Thr+DXP" },
      { rid: "DXPS", note: "Pyr+G3P" }, { rid: "DXPRIi", note: "★ fosmidomycin target" }, { rid: "OCTDPS", note: "5×IPP" },
      { rid: "GLUTRR", nadph: -1, note: "tRNA¹Glu" }, { rid: "PPBNGS", note: "★ lead-poisoning target" }, { rid: "HMBS", note: "★ lead-poisoning target" }, { rid: "FCLT", note: "Fe²⁺ insertion" },
      { rid: "METAT", atp: -1, note: "all methylation reactions" }, { rid: "RHCCE", note: "also AI-2 signaling" }
    ],
    kpis: [
      { l: "µ growth", g: true, more: "Specific growth rate 1/h (pFBA objective)" },
      { l: "folate starting point", pick: ["GTPCI"], more: "folE step = de novo THF synthesis entry" },
      { l: "THF regeneration", pick: ["DHFR"], more: "folA step = backbone of the THF cycle (trimethoprim target · 40× larger than de novo)" },
      { l: "CoA assembly", pick: ["PNTK"], more: "coaA step = pantothenate→CoA commitment step (lipid-lowering drug target)" },
      { l: "NAD assembly", pick: ["NADS1"], more: "nadE step = NAD amidation finish" },
      { l: "heme", pick: ["PPBNGS"], more: "hemB step = tetrapyrrole entry (classic lead-poisoning target)" }
    ],
    probes: ["EX_glc__D_e", "BIOMASS_Ec_iML1515_core_75p37M"],
    pools: [
      { id: "ATP", label: "assembly consumes ATP", col: "#c9a028", at: [130, 1010], types: ["atp"] },
      { id: "NADPH", label: "reducing equivalents", col: "#0e7c66", at: [260, 1010], types: ["nadph"] }
    ],
    desc: {
      folE: ["GTP cyclohydrolase I", "GTP → 2,5-diamino-6-hydroxyribosylamine RTP", "the folate starting point: tears open the GTP purine ring and rebuilds it into a pterin"],
      nudB: ["dihydroneopterin triphosphate pyrophosphatase", "DHNtp → DHN-P", "the pyrophosphate-removal step (mutT/nudB isozymes)"],
      folB: ["dihydroneopterin aldolase", "DHN-P ⇌ 6-hydroxymethyl-7,8-dihydropterin-P", "side-chain rearrangement (includes an uncommon aldol rearrangement)"],
      folK: ["6-hydroxymethylpterin pyrophosphokinase", "6-CH₂OH-H₂P + ATP → 6-CH₂O-PP-H₂P", "installs the pyrophosphate-activated handle on the pterin, ready to condense with PABA"],
      folP: ["dihydropteroate synthase ★", "6-O-PP-dihydropterin + PABA → dihydropteroate", "★ sulfonamides (SMX) compete for the PABA site — the classic bacteriostatic rather than bactericidal target"],
      folC: ["dihydrofolate synthase", "dihydropteroate + Glu + ATP → DHF", "adds the glutamate tail to finish de novo synthesis (also the glutamate-chain cycling enzyme of THF→5,10-CH₂-THF)"],
      folA: ["dihydrofolate reductase ★", "DHF + NADPH → THF", "★ the direct target of trimethoprim (TMP) — the backbone of the THF recycling loop, with 40× the flux of de novo synthesis (purines/thymidylate/methionine all depend on it to keep going)"],
      pabA: ["p-aminobenzoate synthase", "chorismate + Gln → 4-amino-4-deoxychorismate", "makes PABA (chorismate comes from the aromatic pathway — sulfonamides are substrate analogs of it)"],
      pabC: ["aminodeoxychorismate lyase", "4-amino-4-deoxychorismate → PABA", "the PABA finishing step (the three subunits pabA/pabB/pabC work together; pabB supplies the benzene-ring half, and this step is carried jointly by pabB and pabA)"],
      thiC: ["HMP-P synthase", "AIR (purine intermediate) → HMP-P", "a [4Fe-4S] SAM radical enzyme — rearranges a purine into the thiazole-pyrimidine ring (the pyrimidine half of thiamine comes from a purine!)"],
      thiD: ["HMP kinase", "HMP-P → HMP-PP", "a phosphorylation relay"],
      thiE: ["thiamine monophosphate synthase", "HMP-PP + thiazole-P → TMP", "the two-ring condensation step — the final assembly of the thiamine molecule"],
      thiL: ["thiamine monophosphate kinase", "TMP + ATP → TPP", "adds the second phosphate to give the active cofactor TPP (the decarboxylation cofactor of the pyruvate/αKG dehydrogenases)"],
      thiF: ["sulfur-carrier sulfur activating enzyme", "ThiS-AMP + Cys → ThiS-SH", "loads sulfur onto the sulfur-carrier protein ThiS (a ubiquitin-homologous fold!), which the thiG thiazole ring consumes"],
      thiG: ["thiazole synthase", "glycine/Tyr-derived imine + ThiS-SH → thiazole-P", "the main enzyme of thiazole-ring assembly (on the TYRL side, tyramine is cleaved to donate the glycine residue)"],
      thiH: ["thiazole [4Fe-4S] radical enzyme", "Tyr → p-cresol + glycine", "Cα-Cβ cleavage generates a glycine radical — one of the carbon skeletons of the thiazole ring"],
      thiI: ["sulfurtransferase", "ThiS-SH → sulfur into the thiazole ring", "passes the activated sulfur into the thiazole ring (also handles tRNA sulfur modification — one enzyme, two jobs)"],
      thiS: ["sulfur carrier protein", "(a thiamine-specific ubiquitin homolog)", "the sulfur carrier: after thiF adenylylates its C-terminal glycine it picks up sulfur — one of the oldest pieces of evidence for homology with eukaryotic ubiquitin"],
      ribA: ["GTP cyclohydrolase II", "GTP → 2,5-diamino-6-hydroxy RTP + formate", "the riboflavin starting point and rate-limiting enzyme (also a competitor of the Trp pathway — both consume GTP)"],
      ribD: ["diaminohydroxyribose deaminase/reductase (bifunctional)", "ArPP → 3,4-dihydroxy-2-butanone-4-P", "two linked steps: ring-opening deamination + reduction (N-terminal deaminase/C-terminal reductase)"],
      ribB: ["3,4-dihydroxy-2-butanone-4-P synthase", "Ru5P → 3,4-dihydroxy-2-butanone-4-P + formate", "the four carbons of the oxazole ring come from Ru5P (another outlet of the pentose-phosphate branch)"],
      ribE: ["riboflavin synthase", "2 lumazine → riboflavin + ArPP (recycled)", "the last step’s disproportionation: two identical molecules exchange fragments with each other"],
      ribC: ["riboflavin kinase/FAD synthetase (bifunctional)", "riboflavin + ATP → FMN → FAD", "two linked steps (→FAD goes through FMNAT; here ribC is displayed as the RBFSb disproportionation step)"],
      ribF: ["riboflavin kinase", "riboflavin + ATP → FMN", "the FMN production line (the cofactor of respiratory-chain Complex I)"],
      moaA: ["cPMP synthase [3Fe-4S]", "GTP → cyclic pyranopterin monophosphate cPMP", "a SAM radical enzyme — shares the folate origin (GTP-pterin chemistry), but its endpoint is the molybdenum prosthetic group"],
      mobA: ["Moco-GMP transferase", "cPMP→MPT→Moco + GTP", "the molybdenum-cofactor loading step (the TorD chaperone hands the finished product to the TMAO reductase) — permanently 0 on glucose (core biomass does not include MQ/Moco)"],
      nadB: ["L-aspartate oxidase", "Asp + FAD → quinolinate (via iminoaspartate)", "the first step of NAD de novo: oxidizes Asp into the ring — the FAD electrons are recovered on the NadC side"],
      nadA: ["quinolinate synthase [4Fe-4S]", "iminoaspartate + DHAP → quinolinate", "pyridine-ring closure (the nicotinamide ring of NAD is assembled from the two precursors Asp + DHAP)"],
      nadC: ["quinolinate phosphoribosyltransferase/decarboxylase", "quinolinate + PRPP → nicotinate mononucleotide NaMN", "attaches ribose phosphate and decarboxylates"],
      nadD: ["NaMN adenylyltransferase", "NaMN + ATP → NaAD", "installs the AMP half (the nadR/nadD two-enzyme system; NMNAT is the salvage branch)"],
      nadE: ["NAD synthase ★", "NaAD + NH₄ + ATP → NAD", "★ the amidation finish — the last step of the NAD pool (0.0018/gDW·the largest cofactor demand) (the model meters it as NH₄ · the in-vivo amide donor is Gln)"],
      nadK: ["NAD kinase", "NAD + ATP → NADP", "builds the NADP pool (reductive biosynthesis · used by fatty acids/glutathione)"],
      panD: ["aspartate-1-decarboxylase", "Asp → β-alanine + CO₂", "the pantothenate half (β-alanine) — a rare self-cleaving activation enzyme catalyzed with cofactor B12"],
      panB: ["ketopantoate hydroxymethyltransferase", "α-KIV (valine precursor) + methylene-THF → ketopantoate", "the other pantothenate half (the pantoate skeleton) comes from branched-chain amino-acid precursors"],
      panE: ["ketopantoate reductase", "ketopantoate + NADPH → pantoate", "follows panB; pantoate and β-alanine are joined by panC"],
      panC: ["pantothenate synthetase", "pantoate + β-alanine + ATP → pantothenate", "the step that joins the two halves (PanATP releases AMP)"],
      coaA: ["pantothenate kinase ★", "pantothenate + ATP → 4'-phosphopantothenate", "★ the CoA commitment step (the pantethine lipid-lowering drug-target family); feedback-inhibited by CoA"],
      dfp: ["phosphopantothenoylcysteine decarboxylase (bifunctional)", "4'-phosphopantothenate → 4'-P-pantothenoylcysteine → phosphopantetheine", "two linked steps: CTP installs cysteine first, then decarboxylation"],
      coaD: ["phosphopantetheine transferase", "phosphopantetheine + ATP → dephospho-CoA", "attaches the adenosine half"],
      coaE: ["dephospho-CoA kinase", "dPCoA + ATP → CoA", "the CoA finishing phosphorylation (the last step of the 7-step assembly line)"],
      pdxA: ["4-phosphohydroxythreonine dehydrogenase", "Thr → 4-phosphohydroxythreonine", "the amino-acid half of PLP comes from threonine (half of the pdxA/pdxS two-enzyme complex)"],
      thrB: ["4-hydroxythreonine kinase (broad substrate)", "4-hydroxythreonine + ATP → 4-phosphohydroxythreonine", "iML1515 books the 4HT phosphorylation of the PLP branch under thrB (main reaction = homoserine kinase · one enzyme, two jobs); pdxA/pdxJ carry the PDX5PS synthase step"],
      serC: ["phosphohydroxy-2-oxobutyrate transaminase", "4-phosphohydroxy-2-oxobutyrate + Glu ⇌ 4-hydroxythreonine", "the transamination step (the written direction is opposite to synthesis · read negative flux in the map’s synthesis direction); serC also runs the PSERT step of serine synthesis — one enzyme, two routes"],
      pdxJ: ["PLP synthase", "4-phosphohydroxy-2-oxobutyrate (after transamination) + DXP → PLP", "B6-ring closure: the glutamate half + the isoprenoid half (DXP comes from the MEP lane) condense into the pyridine ring"],
      dxs: ["DXP synthase", "Pyr + G3P → DXP", "entry of the MEP pathway (ThPP-dependent — it draws on exactly this map’s TPP pool)"],
      dxr: ["DXP reductoisomerase", "DXP → MEP", "★ the fosmidomycin target — step 2 of the MEP pathway and its rate limiter"],
      ispD: ["MEP cytidylyltransferase", "MEP + CTP → CDP-ME", "attaches the cytidine half"],
      ispE: ["CDP-ME kinase", "CDP-ME + ATP → phosphorylation", "the second phosphorylation"],
      ispF: ["MEcPP synthase", "CDP-ME-2P → MEcPP", "cyclizes into the cyclic diphosphate"],
      ispG: ["MEcPP reductase [4Fe-4S]", "MEcPP → HMBPP", "ring-opening reduction (an iron-sulfur enzyme; in plants this step is a herbicide target)"],
      ispH: ["HMBPP reductase [4Fe-4S]", "HMBPP → IPP/DMAPP", "the final reduction — yields the isoprene units (IPP + its isomer DMAPP)"],
      ispB: ["octaprenyl-diphosphate synthase", "FPP + 5×IPP → octaprenyl-PP (8 units total)", "C40 side-chain polymerization — the hydrophobic tail shared by UQ/MQ"],
      ubiA: ["p-hydroxybenzoate prenyltransferase", "PHB + octDP → coenzyme Q intermediate", "the UQ benzene ring starts here (PHB comes from chorismate — yet another outlet of the shikimate pathway)"],
      ubiD: ["octaprenyl decarboxylase", "decarboxylates to mature the UQ ring", "the UQ ring maturation step"],
      menA: ["DHNA prenyltransferase", "DHNA + octDP → demethylmenaquinol", "the MQ naphthoquinone ring starts here (DHNA comes from chorismate; the menF/C/E/B middle section is absent from iML1515 and is collapsed here)"],
      ubiE: ["SAM-dependent methyltransferase", "demethyl-MQ + SAM → MQ", "the MQ finishing methylation (ubiE is bifunctional: it also handles the O-methylation of UQ)"],
      ispA: ["geranyl/farnesyl transferase", "IPP + DMAPP → GPP → FPP", "short-chain elongation (→C15 FPP; the universal isoprenoid assembly)"],
      ispU: ["undecaprenyl-diphosphate synthase", "FPP + 8 IPP → C55-UP", "C55 bactoprenol — the carrier that ferries peptidoglycan monomers across the inner membrane (the key lipid of wall assembly)"],
      hemA: ["glutamyl-tRNA reductase", "Glu-tRNA^Glu + NADPH → glutamate-1-semialdehyde", "the tetrapyrrole starting point: hijacks the glutamate riding on tRNA (the common ancestral route of heme/chlorophyll/vitamin B12)"],
      hemL: ["glutamate-1-semialdehyde aminomutase", "GSA → ALA", "transaminated into δ-aminolevulinate ALA (the sole entry molecule of the tetrapyrroles)"],
      hemB: ["porphobilinogen synthase ★", "2 ALA → porphobilinogen PBG", "★ the classic lead-poisoning target (ALAD·lead inhibiting this step causes anemia); two ALA molecules condense"],
      hemC: ["porphobilinogen deaminase ★", "4 porphobilinogen + H₂O → hydroxymethylbilane", "★ the second lead-poisoning target; tetramerization (four pyrrole units joined head-to-tail)"],
      hemD: ["uroporphyrinogen III synthase", "hydroxymethylbilane → uroporphyrinogen III", "ring closure (flipping one pyrrole decides the type III isomer — nature uses type III almost exclusively)"],
      hemE: ["uroporphyrinogen decarboxylase", "uroporphyrinogen III → coproporphyrinogen III", "four decarboxylations"],
      hemG: ["coproporphyrinogen oxidase", "coproporphyrinogen III → protoporphyrin 9", "three oxidations (→ protoporphyrin Ⅸ; hemY is the isozyme)"],
      hemH: ["ferrochelatase ★", "protoporphyrin 9 + Fe²⁺ → heme", "★ the iron-insertion finish (yfeX/efeB isozymes) — heme = the shared prosthetic group of cytochromes/catalase/peroxidases; the model also carries a parallel cysG triple (UPP3MT→SHCHD2→SHCHF) that makes the siroheme-family sheme"],
      cysG: ["siroheme synthase (SAM methyltransferase + iron insertion)", "uroporphyrinogen III → siroheme", "the branching step: two SAM methylations + iron insertion — the prosthetic group of the sulfite/nitrite reductases (UPP3MT = the first methylation)"],
      metK: ["SAM synthetase", "Met + ATP → SAM", "the universal donor of every methylation reaction (DNA/protein/lipid/neurotransmitter-type modifications all need it) — all three phosphates of ATP go into SAM"],
      mtn: ["5'-methylthioadenosine nucleosidase (MTAN)", "SAH + H₂O → adenine + S-ribosylhomocysteine (SRH)", "the true byproduct of SAM methylation is SAH — this enzyme cleaves it; MTA instead comes from polyamine synthesis (speD/E), and this enzyme also cleaves MTA (MTAN/5DOAN)"],
      luxS: ["S-ribosylhomocysteine lyase", "SRH → homocysteine + DPD (AI-2)", "recycles homocysteine (metE re-methylates it back to Met; see the aa map) and releases the AI-2 quorum-sensing signal"]
    }
  }
};
