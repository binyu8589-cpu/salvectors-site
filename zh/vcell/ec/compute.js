/* compute.js — /lab 的交互计算面板。
 * 完全独立于 webapp.py：直接调用 web_server.py 暴露的 /api/* 计算端点
 * （/api/map /sim /sl /dfba /regulator /dossier /design /prioritize /transfer
 *   /validate /drugtargets /antibiotic /evolve /tumor /spatial 等），
 * 原生渲染到 lab.html 的浅色主题里，不使用 iframe。
 * 暴露 window.CP，由 lab.html 的 mode-tabs 与各面板 onclick 调用。
 * 公共工具单源 = cellmap_core.js（两树逐字节复制，改单侧即红——tests/test_cellmap_core.py）。 */
window.CP = (function () {
  "use strict";

  // 公共工具单源=cellmap_core.js——本文件不再持有这批定义，CPX 导出面（同名引用）不变
  const { el, NS, svgEl, esc, num, api, apiURL, apiFetch, probeBackend, t, applyI18n, i18nBoot,
          _fabs, _kpiPick, hashEncode, _placeTip,
          tipRect, _mkDefs, _orthoPath, _curveBus, _fanBow, _fanBowPt } = window.CMCORE;

  function spin(id, msg) { const e = el(id); if (e) e.innerHTML = '<div class="cp-spin">' + esc(msg || "计算中…") + "</div>"; }
  function errBox(id, e) { const x = el(id); if (x) x.innerHTML = '<div class="cp-err">出错：' + esc(_errMsg(e)) + "</div>"; }
  // P4a: 快照合成回包只留诚实句(token 留给机器)。实际抛出是 String(err)="Error: snapshot_mode｜…"
  // ——正则须吞掉 "Error: " 前缀;en 树分隔符是 ASCII "|"(_snapSynth 两套字面量),两者都收。
  function _errMsg(e) { return String(e).replace(/^(?:Error:\s*)?snapshot_(mode|unavailable)[｜|]/, ""); }

  // ==================================================================
  // 细胞图：代谢拓扑数据（事实性基因/反应映射，移植自领域知识，非依赖 webapp）
  // ==================================================================

  // ★ 通量符号翻转表：这些反应的 BiGG 书写方向 = 降解/逆生化，而所有视图都按"生化合成正向"画箭头
  // （OAA→Asp、aKG→Glu、ScCoA→Succ、Pyr→Ala、4pAsp→ASA、Thr→Ile）。葡萄糖下 pFBA 给的是负通量
  // （细胞正在合成），不翻号就会被渲染成红逆流。渲染处统一用 (FLIP?-1:1)*f 取有效符号，幅值仍用 |f|。
  // 2026-08-18 补全批新增 6 个 BiGG 反写：AGPR(NAGP→NAGSA·产物写左侧) AIRC3(CAIR→AIR) IMPC(FAICAR→IMP)
  // IPPMIa(2IPPm→3C2HMP·Leu 异构反向) ORPT(乳清酸+PRPP→OMP·补救方向正写) PGAMT(GlcN1P→GlcN6P 反写)
  const FLIP_RXNS  = new Set(["ASPTA","GLUDy","SUCOAS","ALATA_L","ASAD","ILETA","RPI","ACKr","AGPR","AIRC3","IMPC","IPPMIa","ORPT","PGAMT",
    "PGK","PGM","PGMT","LDH_D","ACALD","ALCD2x",
    "ACOTA","VALTA","KARA1","DHORTS",
    "OHPBAT","GLUR","HSDy"]);  // 批1 分层图新增 6 个 BiGG 反写：PGK/PGM(糖酵解书写反向) PGMT(糖原降解向) LDH_D/ACALD/ALCD2x(发酵步 BiGG 按氧化向书写)；均不在 ic 边数组中  // ic/分层图 按反应-ID（RPI=BiGG 反写 R5P→Ru5P；ACKr 画成溢流向 AcP→Ac 但 BiGG 正向=Ac→AcP，不翻则乙酸碳源下同化流被画成合成流）  // 批2 再+4：ACOTA(乙酰鸟氨酸转氨按分解向书写) VALTA/KARA1(缬氨酸装配按降解向) DHORTS(嘧啶环化按分解向)——葡萄糖 pFBA 下全为负通量  // 批3 +1：OHPBAT(serC 转氨按降解向书写·pFBA -3.9e-4)  // T1a +1：GLUR(murI 谷氨酸消旋·BiGG 写 glu_D⇌glu_L，图按 L→D 供肽聚糖合成向画·pFBA 负)  // T1b +1：HSDy(thrA/metL 脱氢域·BiGG 写 hom→aspsa，图按 ASA→高丝氨酸合成向画·pFBA -0.61)
  const DESC = {
    pgi:["磷酸葡萄糖异构酶","G6P ⇌ F6P","糖酵解第2步；敲除后碳流可改经戊糖磷酸通路"], pfkA:["磷酸果糖激酶","F6P → FBP","糖酵解关键限速、不可逆承诺步"], fbaA:["果糖二磷酸醛缩酶","FBP → G3P + DHAP","将六碳糖裂解为两个三碳糖"], tpiA:["丙糖磷酸异构酶","DHAP ⇌ G3P","让两个3碳都进下游产能"], gapA:["甘油醛3磷酸脱氢酶","G3P → 1,3-BPG","糖酵解产能/NADH关键步、几乎唯一"], pgk:["磷酸甘油酸激酶","1,3-BPG → 3PG","糖酵解产第一个 ATP"], eno:["烯醇化酶","2PG → PEP","糖酵解倒数第二步"], pykF:["丙酮酸激酶","PEP → 丙酮酸","产生 ATP；存在 pps 替代途径"], zwf:["葡萄糖6磷酸脱氢酶","G6P → 6PG","戊糖磷酸支路入口、产 NADPH"], "aceEF-lpd":["丙酮酸脱氢酶复合体","丙酮酸 → 乙酰CoA + CO₂","糖酵解通向 TCA 的门户（aceE-E1/aceF-E2/lpd-E3 三酶复合）"], gltA:["柠檬酸合酶","乙酰CoA + OAA → 柠檬酸","TCA 循环第一步"], acnAB:["乌头酸酶","柠檬酸 → 异柠檬酸","TCA；acnA/acnB 两同工酶互为备份"], icd:["异柠檬酸脱氢酶","异柠檬酸 → αKG","TCA、产 NADPH"], sucAB:["α酮戊二酸脱氢酶","αKG → 琥珀酰CoA","TCA 产能步"], fumA:["延胡索酸酶","延胡索酸 → 苹果酸","TCA"], mdh:["苹果酸脱氢酶","苹果酸 → OAA","TCA、再生草酰乙酸"], ppc:["磷酸烯醇丙酮酸羧化酶","PEP → OAA","回补反应、给 TCA 补中间体"], glmS:["谷氨酰胺-F6P 转氨酶","F6P → 氨基葡萄糖6P","把糖引向细胞壁 + LPS 的氨基糖前体"], murA:["UDP-GlcNAc 烯醇丙酮酸转移酶","→ 肽聚糖前体","细胞壁合成第1步（磷霉素 fosfomycin 靶点）"], murE:["UDP-MurNAc-三肽合成酶","肽聚糖肽链延伸","细胞壁合成"], lpxC:["脂质A 去乙酰酶","→ 脂质A","外膜 LPS 合成承诺步、抗菌药靶点"], kdsA:["KDO-8-磷酸合成酶","→ KDO","LPS 核心糖"], fabD:["丙二酰CoA-ACP 转酰酶","丙二酰CoA → 丙二酰ACP","脂肪酸合成，供膜磷脂"], fabB:["β-酮脂酰ACP 合成酶I","脂肪酸链延伸","膜脂肪酸合成"], prs:["PRPP 合成酶","核糖5P → PRPP","核苷酸合成总起点"], purF:["谷氨酰胺 PRPP 转氨酶","PRPP → 嘌呤前体","嘌呤合成承诺步"], pyrB:["天冬氨酸转氨甲酰酶","天冬氨酸 → 嘧啶前体","嘧啶合成承诺步"],
    edd:["6磷酸葡萄糖酸脱水酶","6PG → KDPG","ED 通路：替代糖降解入口（细菌特有）"], eda:["KDPG 醛缩酶","KDPG → G3P + 丙酮酸","ED 通路：直接产 3 碳 + 丙酮酸"],
    aceA:["异柠檬酸裂合酶","ICit → 乙醛酸 + 琥珀酸","乙醛酸支路：让菌在乙酸/脂肪酸上生长（绕过 TCA 脱羧）"], aceB:["苹果酸合酶","乙醛酸 + 乙酰CoA → 苹果酸","乙醛酸支路第二步、回补 TCA"],
    pta:["磷酸转乙酰酶","乙酰CoA ⇌ 乙酰磷酸","可逆：葡萄糖下随溢流向分泌乙酸；乙酸为碳源时反向（Ac→AcP→AcCoA）同化"], ackA:["乙酸激酶","乙酰磷酸 ⇌ 乙酸","可逆：正向（Ac→AcP）同化乙酸耗 ATP；溢流时反向 AcP→Ac 产 ATP"], ldhA:["乳酸脱氢酶","丙酮酸 + NADH → 乳酸","无氧发酵产乳酸、再生 NAD⁺"], pflB:["丙酮酸甲酸裂解酶","丙酮酸 → 甲酸 + 乙酰CoA","无氧下裂解丙酮酸（遇 O₂ 失活）"], adhE:["乙醛/乙醇脱氢酶","乙酰CoA → 乙醇","发酵产乙醇、再生 NAD⁺"],
    atpA:["F1F0 ATP 合酶 α 亚基","ADP + Pi + H⁺ → ATP","质子动力势驱动合成 ATP（内膜，能量主来源）"], gdhA:["谷氨酸脱氢酶","αKG + NH₃ → 谷氨酸","氮同化枢纽：αKG 摄氨成谷氨酸、再转给其它氨基酸"], aspC:["天冬氨酸转氨酶","OAA → 天冬氨酸","合成天冬氨酸族氨基酸前体"],
    // 氨基酸从头合成（承诺步 / 关键酶）—— 氨基酸合成图 tile 用
    glnA:["谷氨酰胺合成酶","Glu + NH₃ → Gln","氮同化中心：Gln 是细胞氮源转运体"], proA:["γ-谷氨酰磷酸还原酶","Glu → Pro","脯氨酸合成"], argA:["氨基酸 N-乙酰转移酶","Glu → N-乙酰谷氨酸","精氨酸合成承诺步"],
    asnA:["天冬酰胺合成酶","Asp + NH₃ → Asn","天冬酰胺合成"], thrA:["天冬氨酸激酶 I（双功能）","Asp → 天冬氨酰磷酸 → Thr","苏氨酸合成承诺步（受 Thr 反馈抑制）"], ilvA:["苏氨酸脱水酶","Thr → Ile","异亮氨酸合成入口"], dapA:["二氢吡啶二羧酸合酶","Asp 半醛 → DHDP","赖氨酸合成承诺步（细菌特有 DAP 通路 · 抗菌靶点）"], metA:["高丝氨酸转琥珀酰酶","Asp → 高丝氨酸 → Met","甲硫氨酸合成承诺步"],
    alaA:["丙氨酸转氨酶","Pyr → Ala","丙氨酸合成"], ilvB:["乙酰乳酸合酶催化亚基","Pyr → 乙酰乳酸","支链氨基酸 Val/Leu 承诺步（除草剂靶点）"], ilvC:["二羟酸还原异构酶","乙酰乳酸 → 缬氨酸前体","缬氨酸合成"], leuA:["α-异丙基苹果酸合酶","→ Leu","亮氨酸合成承诺步"],
    serA:["3-磷酸甘油酸脱氢酶","3PG → 3-磷酸羟基丙酮酸","丝氨酸合成承诺步"], glyA:["丝氨酸羟甲基转移酶","Ser + THF → Gly + 5,10-CH₂-THF","供一碳单位给核苷酸/甲硫氨酸"], cysE:["丝氨酸乙酰转移酶","Ser → O-乙酰丝氨酸","半胱氨酸合成"],
    aroG:["DAHP 合成酶","PEP + E4P → DAHP","莽草酸/芳香氨基酸承诺步（抗菌/除草剂靶点）"], pheA:["分支酸变位酶","分支酸 → Phe","苯丙氨酸合成（受 Phe 反馈抑制）"], tyrA:["预苯酸脱氢酶","分支酸 → Tyr","酪氨酸合成"], trpE:["邻氨基苯甲酸合酶","分支酸 → Trp","色氨酸合成承诺步"],
    hisG:["ATP 磷酸核糖转移酶","PRPP → His","组氨酸合成承诺步"] };
  const MDESC = { Glc:"葡萄糖 · 碳源，糖酵解起点", G6P:"G6P 葡萄糖6磷酸 · 糖酵解与戊糖磷酸支路分叉点", F6P:"F6P 果糖6磷酸", FBP:"FBP 果糖1,6二磷酸", G3P:"G3P 甘油醛3磷酸 · 3碳糖", TPG:"3PG 3磷酸甘油酸", PEP:"PEP 磷酸烯醇丙酮酸 · 高能中间体、产 ATP", Pyr:"丙酮酸 · 糖酵解终点，通向 TCA/发酵", SPG:"6PG 6磷酸葡萄糖酸 · 戊糖磷酸支路", AcCoA:"乙酰CoA · 进 TCA，也是脂肪酸合成前体", OAA:"OAA 草酰乙酸 · TCA 节点", Cit:"柠檬酸", ICit:"异柠檬酸", aKG:"αKG α酮戊二酸 · 谷氨酸前体", ScCoA:"琥珀酰CoA", Mal:"苹果酸", R5P:"核糖5磷酸 · 核酸的糖骨架", PRPP:"PRPP · 嘌呤+嘧啶合成共同起点", GlcN6P:"氨基葡萄糖6P · 细胞壁与 LPS 氨基糖前体", UDPNAG:"UDP-GlcNAc · 关键分叉：肽聚糖壁 / 外膜 LPS", Wall:"肽聚糖 · 细胞壁主体（β-内酰胺类靶）", LPS:"LPS 脂多糖 · 外膜外层、内毒素", FA:"脂肪酸 · 膜磷脂疏水尾", PUR:"嘌呤 · A/G → DNA/RNA/ATP", PYR:"嘧啶 · C/T/U → DNA/RNA", DNA:"DNA / RNA · 遗传物质",
    KDPG:"KDPG 2酮3脱氧6磷酸葡萄糖酸 · ED 通路中间体", Glyox:"乙醛酸 · 乙醛酸支路中间体（C₂ 单元）", Succ:"琥珀酸 · TCA / 乙醛酸支路产物",
    Ac:"乙酸 · 溢流代谢分泌到培养基（高生长率下）", Lac:"乳酸 · 混合酸发酵产物", EtOH:"乙醇 · 发酵产物", For:"甲酸 · PFL 裂解产物（→ H₂+CO₂）",
    NADH:"NADH · 还原力；呼吸链(NADH 脱氢酶 nuo)氧化驱动质子动力势", ATP:"ATP · 能量货币；ATP 合酶由质子动力势合成（内膜）",
    Glu:"谷氨酸 · 氮代谢枢纽、多数氨基酸的氮源", Asp:"天冬氨酸 · 天冬氨酸族/芳香族氨基酸前体" };


  // 代谢物语义分类（事实性：iML1515 生物量前体 / 碳源 / 分泌产物）——给代谢物节点加生物学含义，
  // 不只是“小圆点”。优先级：碳源 > 分泌产物 > 生物量前体。
  const CSRC = { M9_glucose: "Glc", M9_acetate: "Ac", M9_succinate: "Succ", M9_glycerol: "G3P" };
  const CSRC_NAME = { M9_glucose: "葡萄糖", M9_acetate: "乙酸", M9_succinate: "琥珀酸", M9_glycerol: "甘油(→G3P)" };
  const BIOMASS = new Set(["G6P", "F6P", "FBP", "G3P", "DHAP", "3PG", "TPG", "PEP", "Pyr", "AcCoA", "OAA", "Cit", "aKG", "ScCoA", "Mal", "R5P", "Ru5P", "E4P", "S7P", "PRPP", "PRA", "IMP", "Glu", "Asp", "GlcN6P", "UDPNAG", "FA", "PUR", "PYR", "DNA"]);
  const BYPROD = new Set(["Ac", "Lac", "EtOH", "For", "Succ", "Glyox", "ActP"]);
  function nodeClass(k, medium) {
    if (CSRC[medium] === k) return "csrc";
    if (BYPROD.has(k)) return "byprod";
    if (BIOMASS.has(k)) return "biomass";
    return null;
  }

  // KPI defs（批1 起每视图自带 6 项；本默认组=旧全局六项的基因名键版，供 env/nuc/aa 旧视图等无 defs 调用方）
  const DEFAULT_KPIS = [
    { l: "µ 生长", g: true, more: "比生长速率 1/h（pFBA 目标）" },
    { l: "糖酵解通量（gapA）", pick: ["gapA", "GAPD"], more: "gapA/GAPD 通量代表下游糖碳的总通量" },
    { l: "TCA gltA", pick: ["gltA", "CS"], more: "柠檬酸合酶 = TCA 入口通量" },
    { l: "ATP 合酶", pick: ["atpA", "ATPS4rpp"], more: "ATPS4rpp = 氧化磷酸化产 ATP" },
    { l: med => med === "M9_acetate" ? "乙酸同化" : "乙酸溢流", pick: ["ackA", "pta", "ACKr", "PTAr"],
      more: "ackA/pta 乙酸代谢（方向随碳源翻转）" },
    { l: "PPP zwf", pick: ["zwf", "G6PDH2r"], more: "G6PDH2r = 戊糖磷酸支路 · 产 NADPH" }
  ];

  // ---- 多模块镜头数据（复用全细胞预计算 wholecell_placement.json，不再各自重算）----
  // 每基因: ess(ESM 必需性 p) · fb(GECKO 蛋白组预算占比) · deg(STRING PPI 度) · fold(AF 结构类) · mw/c
  let _LENS = {}, _lensLoading = null;
  function _loadLens() {
    if (_lensLoading) return _lensLoading;
    _lensLoading = api("/api/wholecell/layout").then(j => {
      const data = (j && (j.data || j)) || {};
      for (const p of (data.proteins || [])) {
        if (!p.n) continue;
        _LENS[p.n] = { ess: p.ess, fb: p.fb, deg: p.deg, fold: p.fold, mw: p.mw, c: p.c, plddt: p.plddt };
      }
      return _LENS;
    }).catch(() => _LENS);
    return _lensLoading;
  }
  // 「敲除该反应步→致死」的 GEM 真值（FBA ground-truth），按生理条件（碳源×O₂）分桶——必需性
  // 不是静态属性：无氧下 gapA(ED 旁路失效)·eno·Fe³⁺ 变必需；乙酸/琥珀酸上糖异生步 GAPD(+FUM/SUCDi)
  // 变必需；乙酸/琥珀酸+无氧根本不可生长（null，敲除无意义）。
  // 由 salvagent/build_ic_essential.py 一次性预计算并直写 static/ec_gen_lethal.js(无手贴)——与 /api/map 点酶名敲除走的是同一条 map_state
  // 求解路径（medium+o2 全透传），故预计算值 = 点击值，零歧义。覆盖 compute.js 全部边数组（IC_*.rid）。
  // 替换原先按 ESM 序列 p>0.5 判必需：ESM 只看序列、不知同工酶，会与点击 KO 打架——
  // proA ESM=0.00 但 KO 致死；asnA ESM=0.74 但 asnB 顶上、KO 不死；gapA ESM 高但（有氧葡萄糖）ED 旁路、KO 可活。
  // 数据 = salvagent/static/ec_gen_lethal.js(builder 直写,勿在此手改);这里只做 Set 包装
  // (null=该条件下细胞不可生长,敲除无意义)。
  const LETHAL_RIDS = {};
  (window.EC_GEN && window.EC_GEN.LETHAL_RIDS
    ? Object.entries(window.EC_GEN.LETHAL_RIDS)
    : (console.error("ec_gen_lethal.js 缺失——跑 salvagent/build_ic_essential.py 生成 /static/ec_gen_lethal.js"), []))
    .forEach(([k, v]) => { LETHAL_RIDS[k] = v == null ? null : new Set(v); });
  const _G2RID = {};   // 基因名/复合体名 → 反应 id（IC_* 用 rid 字段）
  const _RID2G = {};   // 反应 id → 基因名（反向表）：KO 集统一存 rid（ic/分层图同款纪律），
                        // 摘要行要把 rid 令牌翻回人话酶名（fabH 敲了不该显示 OGMEACPS）。ic_map.js/tiles.js 各自填充。
  function _condKey() {            // 当前生理条件键：碳源 × O₂ × 交替受体(ea·仅无氧) —— 与 LETHAL_RIDS/build_ic_essential.py 的键一致
    let med = "M9_glucose";
    const sel = el("cp-medium");
    if (sel && sel.value) med = sel.value;
    return med + "|" + COND.o2 + (COND.o2 === "anoxic" && COND.ea ? "|" + COND.ea : "");
  }
  function _condName() {           // 人话条件名，tooltip 用（"乙酸·无氧+NO₃⁻"）
    const k = _condKey().split("|");
    const ea = k[2] === "no3" ? "+NO₃⁻" : k[2] === "tmao" ? "+TMAO" : "";
    return (CSRC_NAME[k[0]] || k[0]) + "·" + (k[1] === "anoxic" ? "无氧" : "有氧") + ea;
  }
  function _isEss(g) {            // = 当前条件（碳源×O₂）下点这个酶名（敲除其反应步）细胞会不会死 —— GEM 真值，与点击 KO 一致
    const rid = _G2RID[g];
    const s = LETHAL_RIDS[_condKey()];
    return !!(rid && s && s.has && s.has(rid));
  }
  function _refreshEssLabels() {  // 条件（碳源/O₂）变了 → 琥珀必需酶名按当前条件重刷（medium 切换不重建 DOM）
    // KO 标记与 KO 集单源重刷:此前只有点击路径(toggleIC/toggleTile)给元素加 .ko,而每次重解/切
    // 视图回来都会重建或复位 class(loadCircuit 的 sty 复位边、重建标签)——红边配黑标读作「未敲」。
    // KO 集统一存 rid:data-rid 同名命中;标签文本/映射兜底基因级令牌。重刷后 KO 视觉恒与 KO 集一致。
    document.querySelectorAll("#cp-cellmap [data-rid]").forEach(t => {
      t.classList.toggle("ko", KO.has(t.getAttribute("data-rid") || ""));
    });
    document.querySelectorAll("#cp-cellmap .glabel").forEach(t => {
      const g = t.textContent, rid = t.getAttribute("data-rid") || "";
      if (KO.has(rid) || KO.has(g) || (_G2RID[g] && KO.has(_G2RID[g]))) { t.classList.add("ko"); return; }
      t.classList.toggle("ess", _isEss(g));
    });
  }
  // 分区键/结构置信度 → 用户可见中文（wholecell_placement 的原始英文键不直出）。
  const _COMP_ZH = { cytoplasm: "胞质", inner_membrane: "内膜", periplasm: "周质", outer_membrane: "外膜", secreted: "胞外分泌" };
  const _FOLD_ZH = { "high-confidence fold": "高置信折叠", "moderate-confidence fold": "中置信折叠",
                     "low-confidence (membrane/flexible?)": "低置信（膜/柔性）", "partially-disordered": "部分无序" };
  function _lensTip(g, ridOv) {  // 拼到基因 tooltip 末尾的多模块画像（ridOv=分层图按 rid 直判必需性）
    const L = _LENS[g];
    const parts = [];
    // 必需性主行 = GEM 真值（当前条件下点这个酶名敲除会不会死），与点击 KO 一致；ESM p 降为辅助（序列预测，非敲除真值）
    const cond = LETHAL_RIDS[_condKey()];
    const rid = ridOv || _G2RID[g];
    const ess = !!(rid && cond && cond.has && cond.has(rid));
    parts.push(cond === null ? '<span style="color:#c0392b">⚠ ' + esc(_condName()) + '下细胞不可生长（敲除无意义）</span>'
              : ess ? '<span style="color:#d97706">必需（' + esc(_condName()) + '下敲除致死）</span>'
              : '非必需（' + esc(_condName()) + '下敲除可活）');
    if (L && L.ess != null) parts.push('ESM 序列 p=' + num(L.ess, 2));
    if (L && L.fb != null && L.fb > 0.001) parts.push('蛋白组预算 ' + (L.fb * 100).toFixed(1) + '%');
    if (L && L.deg != null) parts.push('PPI 度 ' + L.deg);
    if (L && L.fold) parts.push(_FOLD_ZH[L.fold] || esc(L.fold));   // 分隔符统一由 join 负责，段内不再自带「· 」前缀（旧版双分隔「· ·」）
    if (L && L.mw) parts.push(L.mw + ' kDa');
    if (L && L.c && L.c !== "cytoplasm") { const cz = _COMP_ZH[L.c]; parts.push(cz || esc(L.c)); }
    return parts.length ? '<br><span style="color:#5a6b6b;font-size:.78rem">' + parts.join(' · ') + '</span>' : '';
  }

  // ---- 镜头数据：仅喂 tooltip（_lensTip 多模块画像）。切换镜头的下拉已删（工具栏精简），
  // _LENS 仍由 /api/wholecell/layout 加载，悬停酶名可看 ESM p / 蛋白组预算 / PPI 度。 ----

  const KO = new Set(); let lastAct = null; let mapInit = false; let curView = "ic";   // BASEG/BASE_IC/BASE_TILES 归各视图文件自管（onMedium 清）
  let _hashFlushed = false;   // 视图首渲+首刷已发出(initMap 自渲 或 applyHashState 的 deferred 路径 flushed)——幂等早退的前置条件,见 applyHashState
  function _koNames() { return [...KO].map(t => t + (_RID2G[t] ? "(" + _RID2G[t] + ")" : "")).join("、"); }   // KO 存 rid → 摘要 rid 为主、酶名括注（无映射原样：探针/结构匣/基因级回退）

  // ---- 全局生理条件（批1）：O₂ × 交替电子受体 —— 所有细胞图视图共享（碳源在 #cp-medium）。
  // 原 ic 私有 icO2/icEA 升格；lab.html 的条件 pill 条与 ic 图内 O₂ 节点/EA 徽标都汇到这里。
  const COND = { o2: "air", ea: "" };        // o2: "air"|"anoxic"; ea: ""|"no3"|"tmao"（仅无氧下有意义）
  function _updateCondPills() {              // 条件 pill 高亮（lab.html 批1 加的 #cp-o2pill 等；缺省容忍）
    const o2p = el("cp-o2pill");
    if (o2p) { o2p.classList.toggle("anoxic", COND.o2 === "anoxic");
      o2p.querySelector(".cp-pill-v") && (o2p.querySelector(".cp-pill-v").textContent = COND.o2 === "anoxic" ? "无氧" : "有氧"); }
    [["cp-ea-no3", "no3"], ["cp-ea-tmao", "tmao"]].forEach(([id, k]) => {
      const p = el(id); if (p) p.classList.toggle("on", COND.ea === k);
    });
  }
  function setCond(o2, ea) {                 // 条件变更 → 当前视图重载（通量/必需性全变）+ 必需标签重刷
    COND.o2 = o2; COND.ea = ea;
    _updateCondPills();
    const V = window.CPVIEWS && CPVIEWS[curView];
    if (V && V.load) V.load();
    _refreshEssLabels();
    syncHash();                              // 条件进深链（toggleO2/toggleEA/条件 pill 全走这里）
  }
  function toggleO2() { setCond(COND.o2 === "air" ? "anoxic" : "air", ""); }        // 回有氧 → EA 自动断供
  function toggleEA(ea) { if (COND.o2 !== "anoxic") return; setCond("anoxic", COND.ea === ea ? "" : ea); }

  // —— 深链状态编解码（批5c·纯函数,无 DOM 依赖——fast 单测直跑锁定格式）——
  // hash = "#<mode>?v=&med=&o2=&ea=&ko="。旧式无 ? 深链(#map)=仅 mode,行为不变。
  // 无效 ko token 静默丢弃+console.warn（用户定案 A）;非法 o2/ea 值同样丢弃、不报错——
  // 链接失效（rid 随 build 漂移）不该变成页面报错。
  const CP_EA_SET = new Set(["no3", "tmao"]);   // 本端合法交替受体（salmonella 侧另有 tet/dmso）

  function hashParse(hash, rids) {
    const s = String(hash || "").replace(/^#/, "");
    const qi = s.indexOf("?");
    const out = { mode: (qi >= 0 ? s.slice(0, qi) : s) || null, v: "", med: "", o2: "", ea: "", car: "", ko: [] };
    if (qi < 0) return out;
    const p = new URLSearchParams(s.slice(qi + 1));
    out.v = p.get("v") || "";
    out.med = p.get("med") || "";
    const o2 = p.get("o2");
    out.o2 = (o2 === "anoxic" || o2 === "air") ? o2 : "";
    const ea = p.get("ea");
    out.ea = (out.o2 === "anoxic" && CP_EA_SET.has(ea)) ? ea : "";   // 受体只在无氧下有意义
    const car = p.get("car");
    out.car = (car === "pro" || car === "eu") ? car : "";
    const allow = new Set(rids || []);
    (p.get("ko") || "").split(",").forEach(t => {
      t = t.trim();
      if (!t || out.ko.indexOf(t) >= 0) return;
      if (!allow.has(t)) { console.warn("[深链] 无效反应 id 已忽略: " + t); return; }
      out.ko.push(t);
    });
    return out;
  }
  // 深链回写：mode+视图/培养基/O₂/EA/已敲反应 → location.hash（replaceState,不污染历史栈）。
  // 挂点 = setview/setCond/reset/medium change/toggleIC/toggleTile/两页 switchMode。
  // mode 取当前高亮 mode-tab（DOM 为真值,核心不反向依赖页面脚本）;仅细胞图模式携带 query。
  // 尾部顺手把活动签滚进可视区：≤860px 标签行是横向 scrollport(端帽已摘,皮肤侧),switchMode
  // 与 boot 深链恢复都汇经这里——活动签停在视口外(如 #drug 直进)时自动滚到位。
  // ★ 只动标签行自身的横向 scrollport,绝不碰文档滚动:scrollIntoView 会沿祖先链逐层滚,
  //   手机竖排页面上连 document 一起拽——每次 KO 点击/条件切换都把页面纵向拽回标签行
  //   (390×844 实测 scrollY 1200→93)。改用 getBoundingClientRect 相对几何直写 scrollLeft
  //   (不用 offsetLeft:标签行的 offsetParent 未必是 lane 自身),越界 8px 贴边,界内零动作。
  // (与 sal_core._tabIntoView 同构;两树核心各自持有,cellmap_core 单源不含页面级 DOM 约定。)
  function _tabIntoView() {
    const tab = document.querySelector(".mode-tab.on");
    if (!tab) return;
    try {
      const lane = tab.parentElement;
      if (!lane || lane.scrollWidth <= lane.clientWidth + 1) return;
      const lr = lane.getBoundingClientRect(), tr = tab.getBoundingClientRect();
      const x0 = tr.left - lr.left + lane.scrollLeft, x1 = x0 + tr.width;   // tab 在 lane 内容坐标系
      if (x0 < lane.scrollLeft) lane.scrollLeft = Math.max(0, x0 - 8);
      else if (x1 > lane.scrollLeft + lane.clientWidth) lane.scrollLeft = x1 - lane.clientWidth + 8;
    } catch (_e) {}
  }
  function syncHash(modeOverride) {
    const tab = document.querySelector(".mode-tab.on");
    const mode = modeOverride || (tab ? (tab.dataset.mode || tab.dataset.m || null) : null);
    if (!mode) return;
    const st = { mode, v: "", med: "", o2: "", ea: "", ko: [] };
    if (mode === "map") {
      const sel = el("cp-medium");
      st.v = curView;
      st.med = (sel && sel.value) || "";
      st.o2 = COND.o2;
      st.ea = COND.o2 === "anoxic" ? COND.ea : "";
      st.ko = [...KO];
    }
    const h = hashEncode(st);
    if (location.hash !== h) history.replaceState(null, "", location.pathname + location.search + h);
    _tabIntoView();
    applySnapBanner();                           // 横幅文案随模式 tab(见下;switchMode/boot 恢复全汇经)
  }
  // 快照横幅按模式 tab 分发：横幅是页面级单件,默认文案写的是细胞图视角——切到扰动模拟/
  // 药靶/设计/档案 tab 后,首句与详情仍在教细胞图的账。键单源 i18n.js;lab.html 横幅块内
  // hidden 载体对账(tests/test_api_funnel.py 死键门)。map 档 lead 复用 ec.snapLead(首句
  // 本就是细胞图口径);chat/肿瘤(导出面剥 tab)等未知模式整体退回 ec.snapLead/snapBanner。
  // 挂点 = syncHash 尾(switchMode/条件/重置/boot 深链恢复全汇经),判决(探测落定)晚于首切
  // 时 snapshotUI 显示横幅会 applyI18n(bn)——data-i18n 属性已被本函数同步改写,en 树回涂
  // 同值。zh 默认 applyI18n 零 DOM 改动 → textContent 必须经 t() 直写(与 _applyHint 同款;
  // 与 sal_core.applySnapBanner 同构,两树核心各自持有,cellmap_core 单源不含页面级 DOM 约定)。
  const _SNAP_BN = {
    map:    { lead: "ec.snapLead", more: "ec.snapMapBanner" },
    sim:    { lead: "ec.snapSimLead", more: "ec.snapSimBanner" },
    drug:   { lead: "ec.snapDrugLead", more: "ec.snapDrugBanner" },
    design: { lead: "ec.snapDesignLead", more: "ec.snapDesignBanner" },
    gene:   { lead: "ec.snapGeneLead", more: "ec.snapGeneBanner" },
  };
  const _SNAP_BN_DEF = { lead: "ec.snapLead", more: "ec.snapBanner" };
  function applySnapBanner() {
    const bn = el("vc-snap-banner");
    if (!bn) return;
    const tab = document.querySelector(".mode-tab.on");
    const mode = tab ? ((tab.dataset.mode || tab.dataset.m) || "") : "";
    const k = _SNAP_BN[mode] || _SNAP_BN_DEF;
    const lead = bn.querySelector(".vc-snaplead"), more = bn.querySelector(".vc-snapmore span");
    if (lead) { lead.setAttribute("data-i18n", k.lead); lead.textContent = t(k.lead); }
    if (more) { more.setAttribute("data-i18n", k.more); more.textContent = t(k.more); }
  }
  // boot 恢复（批5c）：switchMode(mode) 之后按 view→medium→COND→KO 顺序回放 URL 状态。
  // lab.html 在 switchMode 前置位 CPX._bootPending（initMap 的 setview("ic") 见位即让位——
  // 否则它多发一次 ic 求解,回包晚于目标视图的 load 时会跨视图竞写 cp-kpis/cp-minfo）。
  // 视图先定：此后 medium/COND 联动触发的所有 load 都属同一视图,seq 守卫(_lcSeq/_ltSeq)
  // 保证只留最后一包。KO 逐个 toggleIC(defer) 回填,末尾一次 reloadView 刷通量（省 N-1 次求解）。
  function applyHashState(st) {
    const sel = el("cp-medium");
    const V = window.CPVIEWS && CPVIEWS[st.v];
    // 幂等化（hashchange 监听可随时重入,2026-12 批）:与当前态全同 → 只做归一化回写,零请求零重绘。
    // ★ 首载例外:_hashFlushed=false = 视图的首次 render+load 还没发生过(initMap 因 _bootPending 让位,
    //   首渲+首刷押在本函数的 deferred 路径上)。此时「与当前态全同」不代表「已载入」——默认态深链
    //   (#map?v=ic / #map?v=ic&med=M9_glucose&o2=air,即裸页落定后地址栏的那串)若在此早退,
    //   setview/load 永不发生 → 空图+生长徽标停在占位。所以首载 flushed 前禁用幂等早退,函数尾
    //   必走 setview(defer)+reloadView 把 deferred load 刷掉并置位;此后同态重入恢复零请求幂等。
    //   (不能用页面回填的 _bootPending 当此闸:hashchange 恢复路径每次都会重置它,会把幂等早退
    //   一并打死;_hashFlushed 是本文件自持的「首载已发」事实。)
    const _med0 = sel ? sel.value : "";
    const _o2 = st.o2 || COND.o2, _ea = _o2 === "anoxic" ? (st.ea || "") : "";
    const _same = st.v === curView && (!st.med || st.med === _med0) && _o2 === COND.o2 && _ea === COND.ea
      && st.ko.length === KO.size && st.ko.every(k => KO.has(k));
    if (_same && _hashFlushed) { syncHash(); return; }
    setview(V ? st.v : "ic", true, true);        // 不清 KO、暂缓 load（KO 回填后统一刷）
    let _medChanged = false;
    if (st.med && sel && sel.querySelector('option[value="' + st.med + '"]')) {
      if (sel.value !== st.med) { sel.value = st.med; sel.dispatchEvent(new Event("change")); _medChanged = true; }   // 复用既有 listener 联动(自带 reload+syncHash)
    }
    if (st.o2 || st.ea || st.med) {   // URL 带条件段 → 显式归位（缺 ea 段=关;缺 o2 段=保持联动结果）
      const o2 = st.o2 || COND.o2, ea = st.ea || "";
      if (o2 !== COND.o2 || ea !== COND.ea) setCond(o2, ea);
    }
    const _want = new Set(st.ko); let _koChanged = false;   // KO 集语义回填:重入时已激活的不翻回、缺的补上(盲 toggle 会把已有 KO 反向清掉)
    [...KO].forEach(rid => { if (!_want.has(rid) && window.CPX.toggleIC) { window.CPX.toggleIC(rid, { defer: true }); _koChanged = true; } });
    st.ko.forEach(rid => { if (!KO.has(rid) && window.CPX.toggleIC) { window.CPX.toggleIC(rid, { defer: true }); _koChanged = true; } });
    if (!_medChanged) reloadView();   // 培养基/条件路径已在各自 listener 里刷过;KO 回填/换视图后这里统一刷通量(首载让位时也是本行把 deferred 的首次 load 真正发出去)
    syncHash();                                  // 归一化回写（非法段已在 parse 丢弃）
    _hashFlushed = true;   // 首渲+首刷已发出——此后 hashchange 同态重入恢复幂等早退(上方 _same 短路生效)
    // (不动 CPX._bootPending:EC initMap 在 lens await 之后才消费它,此处清掉会让挂起的 initMap 复苏后再多发一次 ic 求解——源注「不必清」)
  }

  // 代谢物节点的语义光晕（碳源/生物量前体/分泌产物），画在节点圆点之前（让圆点压在光晕上）
  function nodeHalo(group, k, c, medium) {
    const cls = nodeClass(k, medium);
    if (!cls) return;
    if (cls === "csrc") {                       // 碳源：蓝实心晕 + 外圈虚线
      group.appendChild(svgEl("circle", { cx: c[0], cy: c[1], r: 9, fill: "#dbeafe", stroke: "#2c5fa8", "stroke-width": 1.4, class: "halo" }));
      group.appendChild(svgEl("circle", { cx: c[0], cy: c[1], r: 12.5, fill: "none", stroke: "#2c5fa8", "stroke-width": 1, "stroke-dasharray": "1.5 3", opacity: .45 }));
    } else if (cls === "biomass") {             // 生物量前体：金色细环
      group.appendChild(svgEl("circle", { cx: c[0], cy: c[1], r: 7, fill: "none", stroke: "#c9a028", "stroke-width": 1.5, class: "halo" }));
    } else {                                    // 分泌产物：琥珀虚线环
      group.appendChild(svgEl("circle", { cx: c[0], cy: c[1], r: 7, fill: "none", stroke: "#b8860b", "stroke-width": 1.3, "stroke-dasharray": "2.5 2", class: "halo" }));
    }
  }
  // KPI 条（批1 defs 制）：每视图 6 项 [{l:string|fn(med), pick:[键…]|g:true(生长), more}]，相对 WT 涨跌上色
  function renderKpis(d, base, defs, cofV) {   // cofV=true（批3 维生素视图）：KPI 数值按辅酶量级显示
    const box = el("cp-kpis"); if (!box) return;
    defs = defs || DEFAULT_KPIS;
    const cof = !!cofV;
    const med = el("cp-medium").value;
    const csrcName = CSRC_NAME[med] || "";
    const F = (d && d.fluxes) || {}, BF = (base && base.fluxes) || {};
    const tile = (def) => {
      const label = typeof def.l === "function" ? def.l(med) : def.l;
      const more = typeof def.more === "function" ? def.more(med) : (def.more || label);
      const val = def.g ? (d && typeof d.growth === "number" ? d.growth : 0) : _kpiPick(F, ...(def.pick || []));
      const baseVal = def.g ? (base ? base.growth : null) : (base ? _kpiPick(BF, ...(def.pick || [])) : null);
      let arrow = "", col = "#2a7f62";
      if (baseVal != null && baseVal > 1e-6) {
        const r = val / baseVal;
        if (r < 0.05) { col = "#c0392b"; arrow = " ✕"; }
        else if (r > 1.06) { col = "#0d7a5f"; arrow = " ↑"; }
        else if (r < 0.94) { col = "#8a6d1a"; arrow = " ↓"; }
      }
      const txt = def.g ? (val >= 10 ? val.toFixed(1) : val.toFixed(2))   // 生长卡:所有视图统一 2 位小数(辅酶视图的 4 位格式只给通量 KPI,µ 不该跟着降档)
                    : cof ? (val >= 0.01 ? val.toFixed(4) : val.toExponential(1))
                    : (val >= 10 ? val.toFixed(1) : val.toFixed(2));
      return '<div class="cp-kpi" title="' + esc(more) + '"><div class="cp-kpi-v" style="color:' + col + '">' + txt + '<span class="cp-kpi-u">' + arrow + '</span></div><div class="cp-kpi-l">' + esc(label) + '</div></div>';
    };
    box.innerHTML = defs.map(tile).join("") +
      (csrcName ? '<div class="cp-kpi cp-kpi-csrc"><div class="cp-kpi-v" style="color:#2c5fa8;font-size:.92rem">' + esc(csrcName) + '</div><div class="cp-kpi-l">当前碳源</div></div>' : "");
  }

  function showTip(ev, g) {
    const d = DESC[g];
    tip(ev, (d ? ("<b>" + esc(g) + "</b> · " + esc(d[0]) + '<br><span class="rx">' + esc(d[1]) + "</span><br><span style='color:#6b6b6b'>" + esc(d[2]) + "</span>") : ("<b>" + esc(g) + "</b><br><span style='color:#6b6b6b'>点 = 敲除这步反应 → 看细胞响应</span>")) + _lensTip(g));
  }
  function tip(ev, html) { const t = el("cp-tip"); t.innerHTML = html; t.style.display = "block"; moveTip(ev); }

  function moveTip(ev) { _placeTip(ev.clientX + 12, ev.clientY + 12); }

  function hideTip() { el("cp-tip").style.display = "none"; }
  // SVG/任意元素键盘可达（批5c）：tabindex+role+aria-label+Enter/Space+click 触发——click 也归本助手
  // 所有（SVG 文本没有原生 click 语义,裸 addEventListener('click') 的旧写法一律收编到这里,避免双绑）。
  // focus → 包围盒锚定 tooltip(走 tipRect,与鼠标同款定位),blur → 收起。tipHtml 给函数=focus 时现算(条件/必需态最新)。
  function focusable(node, ariaLabel, onRun, tipHtml) {
    if (!node) return;
    node.setAttribute("tabindex", "0");
    node.setAttribute("role", "button");
    node.setAttribute("aria-label", String(ariaLabel || "").slice(0, 120));
    const _run = (ev) => { ev.preventDefault(); if (onRun) onRun(); };
    node.addEventListener("click", _run);
    node.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" || ev.key === " " || ev.key === "Spacebar") _run(ev);
    });
    if (tipHtml) {
      node.addEventListener("focus", () => tipRect(node.getBoundingClientRect(), typeof tipHtml === "function" ? tipHtml() : tipHtml));
      node.addEventListener("blur", hideTip);
    }
  }

  // ---- 图面加载提示（取数 choke point：ic/分层图首包落地前画布没有通量）----
  // 快照态首帧空窗还要叠加探测判决等待（漏斗挂起等判决,可达数秒）——渲染后取数前在
  // #cp-cellmap 顶层放一行提示,WT 基线回包(紧接着的通量上色即首绘)即摘;失败换诚实句,
  // 由各视图 load 的 5 秒自动重试循环接管(重试重发取数,提示随新回合回到载入文案)。
  // 措辞随快照判决:snapshot=预计算、live=求解;判决在途(pending)用中性句,两种模式都诚实。
  // (与 sal_core 同构;两树核心各自持有,cellmap_core 单源不含页面级 DOM 约定。)
  let _hintView = null;   // 已完成 WT 首绘的视图——换视图再给一次首绘提示
  function _mapHintText() {
    const st = (window.CMCORE && CMCORE.snapState) ? CMCORE.snapState() : "live";
    return st === "snapshot" ? "载入预计算结果…"
         : st === "live" ? "正在求解代谢通量…"
         : "载入通量数据…";   // pending/未知:判决未定,中性措辞
  }
  function _mapHintShow() {
    const svg = el("cp-cellmap");
    if (!svg) return;
    let n = svg.querySelector("#cp-loadhint");
    if (!n) {
      n = svgEl("text", { id: "cp-loadhint", class: "cp-loadhint", "text-anchor": "middle" });
      svg.appendChild(n);   // 最后入树 = 顶层（SVG 按文档序压盖）
    }
    const vb = svg.viewBox && svg.viewBox.baseVal;
    const w = (vb && vb.width) || 1040, h = (vb && vb.height) || 1420;
    // 锚点 = 视口可见窗的画布坐标中心：≤860px 画布按 1:1 平移(min-width 1040),画布几何
    // 中心在滚动视口之外——提示要落在读者眼前,不是画布中点。窗算不出(面板隐藏/无 wrap)
    // 时退回画布中心。字号按 css-px 定标(16px ÷ 缩放反算回单位;隐藏时按 0.75 缩放兜底)。
    // (与 sal_core 同构;两树核心各自持有,cellmap_core 单源不含页面级 DOM 约定。)
    const sr = svg.getBoundingClientRect();
    const wrap = svg.closest("#cp-mapwrap");
    const wr = wrap ? wrap.getBoundingClientRect() : sr;
    const sc = sr.width ? sr.width / w : 0.75;
    const x0 = Math.max(0, (wr.left - sr.left) / sc), x1 = Math.min(w, Math.max(0, (wr.right - sr.left) / sc));
    const y0 = Math.max(0, (wr.top - sr.top) / sc), y1 = Math.min(h, Math.max(0, (wr.bottom - sr.top) / sc));
    n.setAttribute("x", ((x0 + x1) / 2 || w / 2).toFixed(0));
    n.setAttribute("y", (y1 > y0 ? y0 + (y1 - y0) * 0.35 : h * 0.3).toFixed(0));   // 上三分带:手机上画布在首屏折叠线下,滚到画布即见
    const cw = sr.width || Math.round(w * 0.75);
    n.setAttribute("font-size", (16 * w / Math.max(1, cw)).toFixed(1));
    n.textContent = _mapHintText();
    n.classList.remove("is-fail");
  }
  function _mapHintDone() {
    const svg = el("cp-cellmap");
    const n = svg && svg.querySelector("#cp-loadhint");
    if (n) n.remove();
    _hintView = curView;   // 本视图 WT 已首绘——后续取数回合(切条件/KO)不再打扰
  }
  function _mapHintFail() {
    const svg = el("cp-cellmap");
    const n = svg && svg.querySelector("#cp-loadhint");
    if (!n) return;
    n.textContent = "通量数据载入失败——稍后自动重试。";
    n.classList.add("is-fail");
  }

  async function fetchMapGenes(ko, genes, medium, o2, ea) {
    // P4a 快照通道: 配置了 VC_SNAPSHOT_ROOT 时给漏斗带快照描述符(live 态漏斗整体忽略)——
    // cond 键与 _condKey 同款(medium|o2|ea,'|' 于文件名规则转 '_'),view=当前视图(快照文件
    // 按视图 token 集构建,manifest 新鲜度门 map_tokens_sha256 防漂移)。bundle 懒加载在途时
    // 给信息框一拍加载提示(取数回包后即被 KO 摘要覆盖)。
    const snap = (window.VC_SNAPSHOT_ROOT || "") ? { species: "ec", view: curView,
      cond: medium + "|" + (o2 != null ? "anoxic" : "air") + (ea ? "|" + ea : ""), ko: ko || "" } : null;
    if (snap && ko && window.CMCORE.snapBundleLoading && CMCORE.snapBundleLoading("ec", curView, snap.cond)) {
      const mi = el("cp-minfo");
      if (mi && !mi.dataset.busyNote) mi.innerHTML = '<span class="cp-spin">读取预计算敲除结果…</span>';
    }
    const _hint = !ko && _hintView !== curView;   // 只挂 WT 首绘回合（KO 回合有既有 busy 注记）
    if (_hint) _mapHintShow();
    try {
      const r = await api("/api/map?ko=" + encodeURIComponent(ko) + "&genes=" + encodeURIComponent(genes.join(",")) + "&medium=" + medium + (o2 != null ? "&o2=" + o2 : "") + (ea ? "&ea=" + ea : ""), snap ? { snapshot: snap } : undefined);
      if (_hint) _mapHintDone();
      return r.data;
    } catch (e) {
      if (_hint) _mapHintFail();
      throw e;
    }
  }

  function updateGrowth(d, base) {
    const r = base.growth > 0 ? d.growth / base.growth : 0;
    const pc = Math.round(Math.max(0, Math.min(1, r)) * 100);
    const blob = el("cp-cellblob");
    const sc = (0.4 + 0.6 * Math.max(0, Math.min(1, r))).toFixed(2);
    blob.setAttribute("transform", "translate(21 17) scale(" + sc + ") translate(-21 -17)");
    blob.setAttribute("fill", d.dead ? "#c0392b" : pc < 80 ? "#c9a028" : "#2a7f62");
    el("cp-glab").textContent = d.dead ? "致死" : "生长 " + num(d.growth) + "（野生型的 " + pc + "%）";
    const mi = el("cp-minfo");
    if (lastAct) {
      const d0 = DESC[lastAct.g] || (window.CPX && CPX.TDESC || {})[lastAct.g] || [lastAct.g, "", ""];   // TDESC=分层图视图的中文酶名表(tiles 注册)
      // KO 语义明示：rid 路径(图上点击)=敲反应步——同工酶/复合体一起失活；无 rid(基因令牌)=敲单个基因，同工酶可补偿
      const hit = lastAct.rid
        ? "敲除反应步 <b>" + esc(lastAct.rid) + "</b>（" + esc(lastAct.g) + (d0[0] && d0[0] !== lastAct.g ? "·" + esc(d0[0]) : "") + "催化）"
        : "敲除基因 <b>" + esc(lastAct.g) + "</b>" + (d0[0] && d0[0] !== lastAct.g ? "（" + esc(d0[0]) + "）" : "");
      mi.innerHTML = lastAct.on
        ? (hit + " → " + (d.dead ?'<b style="color:var(--error)">致死</b>' : pc >= 97 ? "<b>生长几乎不变</b>（旁路/同工酶补偿）" : "生长掉到 <b>" + pc + "%</b>"))
        : ("恢复了 <b>" + esc(lastAct.rid || lastAct.g) + "</b>");
      if (KO.size) mi.innerHTML += "　｜已敲除反应(" + KO.size + ")：" + esc(_koNames());
    } else if (KO.size) {   // auditB-2: 深链回填/换培养基后 lastAct=null 而 KO 非空——cp-minfo 不动则残留上一轮摘要;按当前 KO 集重拼(措辞=renderFluxStats 摘要头,替换表已有键)
      mi.innerHTML = "扰动摘要 · 已敲除反应 " + esc(_koNames());
    }
    // KO 空且无 lastAct → 不在此动 cp-minfo:ic 视图由 loadCircuit 成功尾部回写 IC_INTRO 介绍长文(ic_map.js)
  }

  function renderFluxStats(items, d, base, cof) {   // cof=true（批3 维生素视图）通量 1e-6~1e-4：跳过阈值/断线阈值/显示精度全部降一档
    const hasBase = base && base.fluxes;
    const zth = cof ? 1e-7 : 0.05, dth = cof ? 1e-6 : 0.3;   // 零通量跳过阈 / 升降判定阈
    const fx = v => cof ? Number(v.toPrecision(3)).toExponential(1) : num(v);   // cof: 2.4e-4 式科学计数
    const bg = (hasBase && base.growth) || 0;
    const pc = bg > 0 ? Math.round(Math.max(0, Math.min(1, d.growth / bg)) * 100) : null;
    const verdict = d.dead ?'<b style="color:var(--error)">致死</b>'
      : (pc == null ? '生长 ' + num(d.growth)
        : (KO.size ? (pc >= 97 ? '<b>生长几乎不变</b>（旁路/同工酶补偿）' : '生长 ' + num(d.growth) + '（野生型的 ' + pc + '%）')
                   : '生长 ' + num(d.growth) + '（WT 基线）'));
    let up = 0, dn = 0, broken = 0;
    // 同酶去重：一反应多条边（CS/PFL 两端各画一次）与一酶两 rid（glmU/purH/dxs）会在 top6 重复占位。
    // 同 g 合并为一条、保留通量更大的代表边——数字仍是单个真实反应通量，不做跨反应求和（虚构数值）。
    const byG = new Map();
    for (const it of items) {
      const kf = Math.abs((d.fluxes || {})[it.k] || 0);
      const bf = hasBase ? Math.abs(base.fluxes[it.k] || 0) : 0;
      if (bf < zth && kf < zth) continue;            // 两边都没通量，跳过
      const prev = byG.get(it.g);
      if (prev) {
        if (Math.max(bf, kf) > Math.max(prev.bf, prev.kf))
          byG.set(it.g, { g: it.g, name: it.name || prev.name, bf, kf, delta: hasBase ? kf - bf : 0 });
        continue;
      }
      byG.set(it.g, { g: it.g, name: it.name || "", bf, kf, delta: hasBase ? kf - bf : 0 });
    }
    const movers = [...byG.values()];
    if (hasBase && KO.size) {   // 升降/断线计数按去重后的行（=用户看到的行数）计
      for (const m of movers) {
        const delta = m.kf - m.bf;
        if (m.kf < zth) broken++; else if (delta > dth) up++; else if (delta < -dth) dn++;
      }
    }
    movers.sort((x, y) => (hasBase && KO.size) ? Math.abs(y.delta) - Math.abs(x.delta) : y.kf - x.kf);
    const enz = it => it.name ? " · " + esc(it.name) : "";
    const top = movers.slice(0, 6);
    const maxF = Math.max(cof ? 1e-7 : 0.001, ...top.map(x => Math.max(x.bf, x.kf)));
    const bw = v => Math.max(2, Math.round((Math.abs(v) / maxF) * 100));
    const rows = top.map(x => {
      const fluxTxt = (hasBase && KO.size) ? (fx(x.bf) + " → " + fx(x.kf)) : fx(x.kf);
      let t = "", col = "#9aa6a0";
      if (hasBase && KO.size) {
        if (x.kf < zth) { t = ' <b style="color:var(--error)">✕ 已中断</b>'; col = "#c0392b"; }
        else if (x.delta > dth) { t = ' <span style="color:#0d7a5f">↑</span>'; col = "#0d7a5f"; }
        else if (x.delta < -dth) { t = ' <span style="color:#8a6d1a">↓</span>'; col = "#8a6d1a"; }
      }
      const bar = (hasBase && KO.size)
        ? '<div class="cp-fbar" title="灰色为野生型 · 彩色为敲除后"><i style="width:' + bw(x.bf) + '%;background:#c2c9c4"></i><i style="width:' + bw(x.kf) + '%;background:' + col + '"></i></div>'
        : "";
      return '<div class="v" style="font-size:.88rem">▸ <b>' + esc(x.g) + '</b>' + enz(x) + "　" + fluxTxt + t + bar + '</div>';
    }).join("");
    let h = '<div class="cp-card" style="margin-top:8px"><div class="gh">' + (KO.size ? ('扰动摘要 · 已敲除反应 ' + esc(_koNames())) : 'WT 基线通量摘要') + ' <small>iML1515 pFBA 重算</small></div>';
    h += '<div style="font-size:1rem;font-weight:600;margin:4px 0">' + verdict + '</div>';
    if (KO.size && hasBase) h += '<div class="cp-muted" style="margin-bottom:4px">通量重排：<b style="color:#0d7a5f">↑ ' + up + '</b> · <b style="color:#8a6d1a">↓ ' + dn + '</b> · <b style="color:var(--error)">✕ ' + broken + ' 已中断</b>　<small>下方条形：灰色为野生型 ｜ 彩色为敲除后（绿=上调·琥珀=下调·红=中断）</small></div>';
    h += '<div class="k">' + (KO.size ? '重排 top' : '最活跃步骤') + '</div>' + (rows || '<div class="cp-muted">无明显通量。</div>');
    h += '<div class="cp-muted">' + (KO.size ? '数字为绝对通量，箭头为相对野生型的变化。' : 'WT 稳态下各步通量（图上的粗细/颜色=流量大小与方向）。') + '</div></div>';
    return h;
  }

  function reset() {
    KO.clear(); lastAct = null;
    document.querySelectorAll("#cp-cellmap .glabel.ko").forEach(g => g.classList.remove("ko"));   // IC 视图的酶名/元件 / 分层图基因名
    const V = window.CPVIEWS && CPVIEWS[curView];
    if (V) { if (V.reset) V.reset(); else if (V.load) V.load(); }   // ic.reset=清粒子+loadCircuit；tiles.reset=loadtiles；flag=无通量
    syncHash();   // 已敲反应清空 → 深链同步抹掉 ko 段
  }

  function renderDfba(d) {
    const tr = d.trajectory;
    const W = 520, H = 116, pad = 12, tmax = tr[tr.length - 1].t || 1, bmax = Math.max(...tr.map(p => p.biomass)) || 1;
    const bx = p => pad + (p.t / tmax) * (W - 2 * pad);
    const bp = tr.map((p, i) => (i ? "L" : "M") + bx(p).toFixed(1) + " " + (H - pad - (p.biomass / bmax) * (H - 2 * pad)).toFixed(1)).join(" ");
    const gp = tr.map((p, i) => (i ? "L" : "M") + bx(p).toFixed(1) + " " + (H - pad - (p.glucose / 10) * (H - 2 * pad)).toFixed(1)).join(" ");
    return "<b>动态时程 dFBA</b> · 葡萄糖 " + num(d.t_depletion, 1) + " h 耗尽、终末生物量 " + num(d.final_biomass) +
      '<svg width="' + W + '" height="' + H + '" style="display:block;margin-top:6px;max-width:100%"><path d="' + bp + '" fill="none" stroke="#2a7f62" stroke-width="2.2"/><path d="' + gp + '" fill="none" stroke="#c9a028" stroke-width="1.6" stroke-dasharray="3 3"/></svg>' +
      '<div class="cp-muted"><span style="color:#2a7f62">━</span> 生物量　<span style="color:#c9a028">┈</span> 葡萄糖</div>';
  }
  async function dfba() {
    const ms = el("cp-mapstats"); if (ms) ms.innerHTML = "";
    const mi = el("cp-minfo"); mi.innerHTML = '<span class="cp-spin">动态时程模拟中（cobra 逐步推进 ~10s）…</span>';
    try {
      const d = (await api("/api/dfba?medium=" + el("cp-medium").value)).data; mi.innerHTML = renderDfba(d);
    } catch (e) { mi.innerHTML = "时程出错：" + esc(String(e)); }
  }

  function renderEvolve(d, g) {
    const tr = d.trajectory, W = 520, H = 116, pad = 12, gmax = d.wt || 1;
    const bx = p => pad + (p.gen / (tr.length - 1)) * (W - 2 * pad);
    const path = tr.map((p, i) => (i ? "L" : "M") + bx(p).toFixed(1) + " " + (H - pad - (p.growth / gmax) * (H - 2 * pad)).toFixed(1)).join(" ");
    return "<b>适应性进化：敲除 " + esc(g) + "</b> → 未进化 <b style='color:#c9a028'>" + num(d.unevolved_pct) + "%</b> WT → 进化后 <b style='color:#2a7f62'>" + num(d.evolved_pct) + "%</b> WT" +
      '<svg width="' + W + '" height="' + H + '" style="display:block;margin-top:6px;max-width:100%"><path d="' + path + '" fill="none" stroke="#2a7f62" stroke-width="2.4" class="cp-flow"/></svg>' +
      '<div class="cp-muted">' + esc(d.note || "") + "</div>";
  }
  async function evolve() {
    const ms = el("cp-mapstats"); if (ms) ms.innerHTML = "";
    const mi = el("cp-minfo"); const g = (lastAct && lastAct.g) || "gapA";
    mi.innerHTML = '<span class="cp-spin">适应性进化模拟中（MOMA→FBA）…</span>';
    try {
      const d = (await api("/api/evolve?ko=" + encodeURIComponent(g) + "&medium=" + el("cp-medium").value)).data;
      if (!d.found) { mi.innerHTML = "进化：" + esc(g) + " 无法解析（换个代谢基因）"; return; }
      mi.innerHTML = renderEvolve(d, g);
    } catch (e) { mi.innerHTML = "进化出错：" + esc(String(e)); }
  }



  async function initMap() {
    if (mapInit) return; mapInit = true;
    // medium listener 先挂再等 lens：深链恢复在 boot 里紧跟 switchMode 触发,#cp-medium 的 change
    // 事件不能因为 _loadLens 未回包而落空（salmonella 侧的 SCV 自动无氧联动也挂在 listener 里）。
    el("cp-medium").addEventListener("change", () => { lastAct = null; Object.values(window.CPVIEWS || {}).forEach(v => v.onMedium && v.onMedium()); reloadView(); syncHash(); });
    await _loadLens();
    // 深链恢复路径（lab.html 已置 CPX._bootPending）已按 URL 选好视图并回填 KO——
    // 这里再 setview("ic") 会把它清掉/多发一次 ic 求解。标记只在本函数消费,不必清（mapInit 单次）。
    if (!(window.CPX && CPX._bootPending)) { setview("ic"); _hashFlushed = true; }   // 自渲路径即已 flush;恢复路径由 applyHashState 落终置位
  }

  function reloadView() {
    const V = window.CPVIEWS && CPVIEWS[curView];
    if (V && V.reload) V.reload();   // 鞭毛 = 解剖图，与碳源无关 → 无 reload
  }

  // ---- rAF 生命周期：mode 切走/页面隐藏 → 暂停当前视图的动画循环（页面可见时 display:none
  // 不停 rAF，粒子/鞭毛/离子场会 60fps 空转）；回到 map 模式或页面恢复可见 → 续走。
  // 各链全部逐帧增量（无 dt 累计）——暂停期相位冻结、恢复即续走、不补帧。只停/续，不重拉数据
  // （不烧 cobra LP）；各视图的 resume 由视图文件自注册，核心不做视图分发硬编码。
  function animStop() { const V = window.CPVIEWS && CPVIEWS[curView]; if (V && V.stop) V.stop(); }
  function animResume() { const V = window.CPVIEWS && CPVIEWS[curView]; if (V && V.resume) V.resume(); }

  // ==================================================================
  // D1: 细胞图多视图（移植自 webapp.py）—— 鞭毛装置解剖图 + 按位置分层通路图。
  // 渲染进同一个 #cp-cellmap（切换前清空），不复用 ic 视图的 DOM/坐标。
  // 浅色主题、cp- id、api() 带 X-Auth-Token；evo2 fetch 仅 Salmonella 才发（此服务=跳过）。
  // ==================================================================

  // 鞭毛装置基因的角色（tooltip 用；这些结构基因不在 GEM/DESC 里）
  const FDESC = {
    fliC: "鞭毛蛋白·丝主体（最丰富蛋白之一）", fliD: "丝帽", fliS: "丝分子伴侣",
    flgE: "钩·万向节", flgK: "钩-丝接头", flgL: "钩-丝接头",
    flgB: "杆（近端）", flgG: "杆（远端）", flgH: "L 环（外膜）", flgI: "P 环（肽聚糖）", fliF: "MS 环·地基（内膜）",
    fliG: "C 环/开关（转子）", fliM: "C 环/开关", fliN: "C 环/开关",
    motA: "定子（PMF→扭矩）", motB: "定子（锚定）",
    fliI: "III型输出 ATP 酶", fliH: "III型输出", flhA: "III型输出", flhB: "III型输出",
    fliP: "III型输出", fliQ: "III型输出", fliR: "III型输出",
    tar: "趋化受体（吸引物）", tsr: "趋化受体（丝氨酸）",
    cheA: "趋化激酶", cheW: "适配蛋白", cheY: "响应调控子→马达", cheZ: "CheY 去磷酸化", cheR: "受体甲基化", cheB: "受体去甲基化",
    flhD: "总开关 class1", flhC: "总开关 class1", fliA: "σ28", flgM: "anti-σ（抑制 σ28）"
  };

  function setview(v, keepKO, deferLoad) {
    const prev = window.CPVIEWS && CPVIEWS[curView];
    curView = v;
    // 视图切换只清「上一步动作」叙述;KO 集是用户态,随子图切换保留(与深链 #…&ko= 同语义,
    // 各视图 load 每次按 KO 集重涂 .ko 样式)——清空只走 复原(reset)/showOnMap 跳转。
    lastAct = null;
    if (prev && prev.stop) prev.stop();   // 离开原视图 → 停其动画循环（ic=粒子/鞭毛/离子场；render 时重启）
    hideTip();   // 整棵替换 SVG 不触发 mouseleave——旧 tooltip 会无限期停留（F2）
    document.querySelectorAll(".cp-viewchip").forEach(c => c.classList.toggle("on", c.dataset.v === v));
    // 视图专属模块显隐：鞭毛=解剖图（无代谢通量）→ 隐藏 条件 pills(O₂/EA/数值) 与 通量图例（对解剖图无意义）
    const isFlag = (v === "flag");
    [["cp-condrow"], ["cp-maplegend"]].forEach(([id]) => { const n = el(id); if (n) n.style.display = isFlag ? "none" : ""; });
    if (isFlag) {   // 解剖视图不载代谢——前视图带来的生长徽标(KO 后缩小变色/致死红)是残留读数;
                    // 复位为中性占位(切回代谢视图由 updateGrowth 立即覆写,无闪损)  [sal_core F1 同款]
      const gl = el("cp-glab"), bl = el("cp-cellblob");
      if (gl) { const L = (window.CMCORE && CMCORE.t) ? CMCORE.t("ec.growth.na") : ""; gl.textContent = (L && L.indexOf("ec.growth.") !== 0) ? L : "生长 —"; }
      if (bl) { bl.setAttribute("fill", "#63c47f"); bl.setAttribute("transform", "translate(21 17) scale(1) translate(-21 -17)"); }
    }
    // auditB-3: ic 专属图例行（Zn²⁺ 泵灰线/结构连接/空心圈字形/红点反向走括注）在 tiles 视图残留——
    // 呼吸链四色解码两视图共用,拆 lg-ic 行随视图显隐（flag 整条图例已隐,行级 none 与之正交）
    document.querySelectorAll("#cp-maplegend .lg-ic").forEach(n => { n.style.display = v === "ic" ? "" : "none"; });
    // 「数值」开关只作用于分层图 tiles——ic（默认首视图）下是死控件，与 flag 同款隐藏；
    // 切视图即复位开关状态，不复位 = 上一个分层图的开/关被静默带进下一个。
    const ft = el("cp-fluxtoggle"); if (ft) ft.style.display = (isFlag || v === "ic") ? "none" : "";
    if (window.CPX.resetFluxNums) window.CPX.resetFluxNums();
    _applyHint(v);   // 读图指南随视图重写（原为 ic 专属静态文案，切到 flag/tiles 后教的是另一视图的操作）
    const svg = el("cp-cellmap");
    svg.style.aspectRatio = "";                        // 离开 ic 竖版时复位（ic 视图在 renderCircuit 里重设）
    svg.setAttribute("aria-label", "细胞代谢图 · 当前视图 " + v);   // 键盘/读图锚（不给 role=img——会吞掉子元素的可聚焦性）
    const V = window.CPVIEWS && CPVIEWS[v];
    if (V && V.render) V.render(v);
    if (!deferLoad && V && V.load) V.load();   // 两段式：render 建 DOM，load 拉数据刷样式（flag 解剖图无 load）;deferLoad=恢复路径 KO 回填后统一 reloadView
    if (!deferLoad) syncHash();                // 视图进深链
  }

  // 读图指南随视图切换(与沙门树 sal_core._applyHint 同构):文案单源 = i18n.js 的 ec.hint.{ic|flag|tiles}.{lead,body}
  // (t() 取值,zh/en 同批);页面 .cp-hint 内 ic 两条为 data-i18n 载体,flag/tiles 的载体 hidden(对账门用)。
  // 六个 tiles 视图(carb/energy/env/nuc/aa/vit)共用同一套交互 → 共用 tiles 键。
  function _applyHint(v) {
    const k = (v === "ic" || v === "flag") ? v : "tiles";
    // (flag 档案卡走快照 dossier 整表 dump 后,曾有的快照 snapLead 变体已退役——lead 两态同文)
    const box = document.querySelector(".cp-hint");
    const lead = box && box.querySelector(".cp-hint-lead"), body = box && box.querySelector(".cp-hint-body");
    let L = window.CMCORE && CMCORE.t("ec.hint." + k + ".lead"), Bd = window.CMCORE && CMCORE.t("ec.hint." + k + ".body");
    // 键缺失时 t() 原样返回键名——旧写法在此静默保留上一视图的文案(串台指南,用户实测踩到)。
    // 现改为退回 ic 文案(ic 键与页面 data-i18n 载体有对账门,恒在);连 ic 都缺才整块隐藏。
    if (!L || L.indexOf("ec.hint.") === 0 || !Bd || Bd.indexOf("ec.hint.") === 0) {
      console.warn("[读图指南] i18n 缺键（退回 ic 文案）: " + "ec.hint." + k);
      L = window.CMCORE && CMCORE.t("ec.hint.ic.lead");
      Bd = window.CMCORE && CMCORE.t("ec.hint.ic.body");
      if (!L || L.indexOf("ec.hint.") === 0 || !Bd || Bd.indexOf("ec.hint.") === 0) {
        if (box) box.hidden = true;   // 全缺:宁可没有指南,不给错误指南
        return;
      }
    }
    if (box) box.hidden = false;
    if (lead) lead.textContent = L;
    if (body) body.textContent = Bd;
  }

  function _flagTipHtml(g) {   // html 构造与 ev 解耦：键盘 focus 的 tipRect 通道复用（批5c）
    const d = FDESC[g];
    return d ? ("<b>" + esc(g) + "</b> · 鞭毛装置 · " + esc(d) + "<br><span style='color:#6b6b6b'>点击查看基因档案 →</span>")
             : ("<b>" + esc(g) + "</b><br><span style='color:#6b6b6b'>点击查看基因档案 →</span>");
  }
  function flagTip(ev, g) { tip(ev, _flagTipHtml(g)); }
  function _flagGene(g) {  // 点鞭毛基因 → 跳档案
    if (window.switchMode) window.switchMode("gene");
    setTimeout(() => { const i = el("cp-gene"); if (i) i.value = g; gene(); }, 90);
  }

  // —— 标签防碰撞（渲染后贪心微调）——
  // 只动可点基因标签(.cp-ic-g)/总线标签(.cp-ic-blab)/节点标签(.cp-ic-nlab)/徽标，不动分区注释文字。
  // 障碍 = 代谢物节点圆(12px 命中区) + IM 呼吸复合体框 + 离子泵基因/离子符号 + 已放置的标签。
  // 每个标签尝试 8 个候选偏移(0,±10..±36)，取第一个与所有障碍无碰撞且位移最小的；全撞则保持原位（宁重叠不错位离边）。
  function _declashLabels(svg, W, H, extraCls) {   // 批1 参数化：分层图传自己的画布尺寸与标签类（ic 调用点不传=原默认）
    const CLS = "cp-ic-g|cp-ic-blab|cp-ic-nlab" + (extraCls ? "|" + extraCls : "");
    const BX = W || 1040, BY = H || 1420;
    const tags = [], solids = [];
    // 固定障碍：节点圆（含隐形 hit 区）+ 呼吸复合体框/账本池
    svg.querySelectorAll(".node, .cp-ic-railbox, .cp-tile-pool").forEach(n => {
      try { const b = n.getBBox(); if (b.width) solids.push({ x: b.x - 1, y: b.y - 1, w: b.width + 2, h: b.height + 2 }); } catch (e) {}
    });
    svg.querySelectorAll("text").forEach(t => {
      if (!new RegExp("(" + CLS + ")").test(t.getAttribute("class") || "")) return;
      let b; try { b = t.getBBox(); } catch (e) { return; }
      if (!b.width) return;
      tags.push({ t, x: b.x, y: b.y, w: b.width, h: b.height, anc: t.getAttribute("text-anchor") || "start" });
    });
    // 离子泵基因名/离子符号/复合体说明等一切固定文字都是障碍（可点标签避让它们，它们自己不动）
    svg.querySelectorAll("text").forEach(t => {
      if (new RegExp("(" + CLS + ")").test(t.getAttribute("class") || "")) return;
      let b; try { b = t.getBBox(); } catch (e) { return; }
      if (b.width) solids.push({ x: b.x, y: b.y, w: b.width, h: b.height });
    });
    // box↔box 相交检测（坐标均为左上角 + 宽高）
    const isect = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
    // 标签间碰撞（含已挪好的）：贪心按 y 扫描，先放上面的优先
    tags.sort((a, b) => a.y - b.y);
    const placed = [];
    const CANDS = [[0, 0], [10, 0], [-10, 0], [0, -11], [0, 11], [18, 0], [-18, 0], [0, -20], [0, 20], [26, 0], [-26, 0], [0, -30], [0, 30], [36, 0], [-36, 0], [0, 40], [0, -40], [48, 0], [-48, 0], [0, 52]];
    tags.forEach(tag => {
      for (const [dx, dy] of CANDS) {
        const box = { x: tag.x + dx, y: tag.y + dy, w: tag.w, h: tag.h };
        if (box.x < 4 || box.y < 4 || box.x + box.w > BX - 4 || box.y + box.h > BY - 4) continue;   // 画布边
        if (solids.some(s => isect(box, s)) || placed.some(q => isect(box, q))) continue;
        if (dx || dy) { tag.t.setAttribute("x", +tag.t.getAttribute("x") + dx); tag.t.setAttribute("y", +tag.t.getAttribute("y") + dy); }
        placed.push(box);
        return;
      }
      placed.push({ x: tag.x, y: tag.y, w: tag.w, h: tag.h });   // 全撞：保持原位
    });
  }


  // ==================================================================
  // 档案
  // ==================================================================
  function essPill(s) { s = s || ""; if (s.indexOf("HIGH-CONFIDENCE") >= 0 || s.indexOf("essential (GEM") >= 0) return '<span class="cp-pill ess">必需</span>'; if (s.indexOf("DISAGREE") >= 0) return '<span class="cp-pill dis">分歧</span>'; if (s.indexOf("dispensable") >= 0 || s.indexOf("non-essential") >= 0) return '<span class="cp-pill non">非必需</span>'; return '<span class="cp-pill non">部分覆盖</span>'; }
  function renderGene(d, inline) {
    const s = d.synthesis || {}, m = d.modules || {};
    let h = '<div class="cp-card"><div class="gh">' + esc(d.name) + ' <small>' + esc(d.bnum || "") + "</small></div>";
    h += '<div class="k">必需性</div><div class="v">' + essPill(s.essentiality) + " " + esc(s.essentiality || "") + "</div>";
    if (s.conditional_essentiality) h += '<div class="k">条件必需</div><div class="v">' + esc(s.conditional_essentiality) + "</div>";
    const loc = (m.localization || {}).localization;
    h += '<div class="k">定位 / 折叠</div><div class="v">' + esc(loc || "—") + " · " + esc(s.fold || "—") + "</div>";
    if (s.druggability) h += '<div class="k">可成药口袋</div><div class="v"><span class="cp-pill ' + (s.druggability.druggable ? "drug" : "non") + '">' + (s.druggability.druggable ? "可成药" : "不可成药") + "</span> fpocket " + esc(s.druggability.best) + "</div>";
    const ps = (m.ppi || {}).partners || [];
    if (ps.length) h += '<div class="k">互作 / 复合物</div><div class="v">' + ps.slice(0, 8).map(p => '<span class="cp-tag">' + esc(p.name) + "</span>").join("") + "</div>";
    if (s.target_read) h += '<div class="cp-target">★ 靶点判读：' + esc(s.target_read) + "</div>";
    // D2 跨 tab：面板内 → 跳扰动/细胞图；对话内联(inline) → 不放依赖面板输入框的 chip（用户可自行 /sim）
    if (!inline) {
      h += '<div class="cp-chips" style="margin-top:10px">'
        + '<button class="cp-chip" onclick="CP._geneToSim()">扰动：模拟敲除 ' + esc(d.name) + '</button>'
        + '<button class="cp-chip" onclick="CP._geneToMap()">定位到细胞图</button></div>';
    }
    h += '<div class="cp-muted">基因档案汇总各模块证据并综合判读；各子项标注各自证据等级与覆盖范围。</div></div>';
    return h;
  }
  const _SNAP_DOSSIER_NOTE = '<div class="cp-muted">快照站仅含预计算基因的档案——该基因不在其中，全基因组档案需连接实时服务。</div>';
  async function gene() {
    const g = el("cp-gene").value.trim(); if (!g) return; spin("cp-geneout", "计算基因档案中（首次查询需加载模块，稍候）…");
    try {
      // P4a 快照通道:档案走整表 dump(预计算基因集 = flag 视图 FDESC ∪ 表达芯片 GEX;live 态
      // 漏斗整体忽略本描述符,行为不变;描述符按「根已配置」附带,pending 态由漏斗挂起等判决)。
      // dump 形态 = {基因:卡},live = 单卡——按形态取卡,共用同一渲染器。
      const snap = (window.VC_SNAPSHOT_ROOT || "") ? { snapshot: { dump: "dossier" } } : undefined;
      const d = await api("/api/dossier?gene=" + encodeURIComponent(g), snap);
      if (!d.ok) { el("cp-geneout").innerHTML = '<div class="cp-err">没找到 ' + esc(g) + "</div>"; return; }
      const dd = d.data || {};
      const card = dd.bnum ? dd : dd[g];
      if (!card) { el("cp-geneout").innerHTML = _SNAP_DOSSIER_NOTE; return; }
      el("cp-geneout").innerHTML = renderGene(card);
    }
    catch (e) {
      // 快照态但地板未含 dossier(旧地板):同样给预计算集口径的诚实注记,不给带 token 的红错
      if (/snapshot_(mode|unavailable)/.test(String(e))) { el("cp-geneout").innerHTML = _SNAP_DOSSIER_NOTE; return; }
      errBox("cp-geneout", e);
    }
  }
  // D2 跨 tab 动作：档案 → 扰动/细胞图（读 cp-gene 当前值，避免字符串插值传基因名）
  function _geneToSim() {
    const g = (el("cp-gene").value || "").trim();
    if (!g) return;
    if (window.switchMode) window.switchMode("sim");
    setTimeout(() => { const k = el("cp-ko"); if (k) k.value = g; sim(); }, 90);
  }
  function _geneToMap() { if (window.switchMode) window.switchMode("map"); }

  // ==================================================================
  // 扰动 / 合成致死
  // ==================================================================
  function bar(wt, pert) {
    const pc = wt > 0 ? Math.max(0, Math.min(100, Math.round(pert / wt * 100))) : 0;
    const col = pc < 5 ? "#c0392b" : pc < 80 ? "#c9a028" : "#2a7f62";
    return '<div class="cp-bar"><i style="background:' + col + ";width:" + pc + '%"></i><span>生长 ' + num(wt) + " → " + num(pert) + "（" + pc + "%）</span></div>";
  }
  function renderSim(d) {
    let h = '<div class="cp-card"><div class="gh">扰动：敲 ' + esc(d.kos.join(", ")) + ' <small>' + esc(d.medium) + "</small></div>";
    h += '<div style="font-size:1rem;font-weight:600;margin:8px 0 2px">' + esc(d.verdict) + "</div>" + bar(d.wt_growth, d.perturbed_growth);
    if (d.flux_rerouting && d.flux_rerouting.length) { h += '<div class="k">细胞怎么重排代谢来补偿</div>' + d.flux_rerouting.map(x => '<div class="v" style="font-size:.9rem">▸ <b>' + esc(x.genes) + "</b> 通量 " + num(x.wt_flux) + " → " + num(x.new_flux) + "（Δ" + (x.delta > 0 ? "+" : "") + num(x.delta) + "）</div>").join(""); }
    else h += '<div class="cp-muted">无明显通量重排（该基因不载流、或替代途径已在承载通量）。基因敲除：同工酶/旁路可补偿（例 asnA 由同工酶 asnB 替代；反应级 KO 见细胞图）。</div>';
    if (d.unresolved && d.unresolved.length) h += '<div class="cp-muted">没认出：' + esc(d.unresolved.join(", ")) + "（可能非代谢基因）</div>";
    h += '<div class="cp-muted">↑ 由 iML1515 通量平衡分析（pFBA）计算，非数据库检索。</div></div>';
    return h;
  }
  async function sim() {
    const k = el("cp-ko").value.trim(); if (!k) return; spin("cp-simout", "细胞响应模拟中…");
    try {
      const d = (await api("/api/sim?kos=" + encodeURIComponent(k) + "&medium=M9_glucose")).data;
      el("cp-simout").innerHTML = renderSim(d);
    } catch (e) {
      // 快照态:单 token 的预计算敲除结果就在细胞图上——给一键跳转卡而非红错(内部 token 不进 UI)。
      // 句式与 jumpBtn 同构(模板静段拆键,en 树按 zh_en_map 片段映射;词序经片段重组)。
      if (/snapshot_(mode|unavailable)/.test(String(e))) {
        const toks = k.split(/[\s,，、]+/).filter(Boolean);
        if (toks.length === 1) {
          const gid = toks[0].replace(/[^A-Za-z0-9_.:-]/g, "");   // onclick 内联:只放行标识符字符
          el("cp-simout").innerHTML = gid
            ? `<div class="cp-card"><div class="cp-muted">静态快照不含实时求解。单基因敲除的预计算结果在细胞图：</div>`
              + `<div class="cp-chips" style="margin-top:8px"><button class="cp-chip" onclick="CP.showOnMap('${esc(gid)}')">查看 ${esc(toks[0])} 敲除后的细胞图 →</button></div></div>`
            : `<div class="cp-card"><div class="cp-muted">静态快照不含实时求解——需连接实时服务。</div></div>`;
        } else {
          el("cp-simout").innerHTML = '<div class="cp-card"><div class="cp-muted">组合敲除与合成致死求解需连接实时服务。</div></div>';
        }
        return;
      }
      errBox("cp-simout", e);
    }
  }
  function renderSl(d, a, b) {
    return '<div class="cp-card" style="margin-top:10px"><b>' + esc(a) + " × " + esc(b) + "</b>：单敲各 " + num(d.single_a_ratio) + " / " + num(d.single_b_ratio) + "，双敲 " + num(d.double_ratio) + ' → <b style="color:' + (d.synthetic_lethal ? "var(--error)" : "var(--text-secondary)") + '">' + esc(d.verdict) + "</b></div>";
  }
  async function sl() {
    const a = el("cp-sla").value.trim(), b = el("cp-slb").value.trim(); if (!a || !b) return; spin("cp-slout", "算三次 FBA 中…");
    try {
      const d = (await api("/api/sl?a=" + encodeURIComponent(a) + "&b=" + encodeURIComponent(b) + "&medium=M9_glucose")).data;
      el("cp-slout").innerHTML = renderSl(d, a, b);
    } catch (e) { errBox("cp-slout", e); }
  }

  // ==================================================================
  // 药物靶点
  // ==================================================================
  function renderAbx(d, name) {
    const dead = d.growth_ratio != null && d.growth_ratio < 0.05;
    return '<div class="cp-card"><div style="font-size:1.02rem"><b>' + esc(name) + "</b> → 分子靶点 <b>" + esc((d.targets || []).join(" / ")) + '</div><div class="cp-muted">作用机制：' + esc(d.moa) + '</div><div style="font-size:1.2rem;font-weight:700;color:' + (dead ? "var(--error)" : "var(--warning)") + '">' + (dead ? "细胞死亡（生长比 <5%）" : esc(d.verdict)) + "　生长比 " + num(d.growth_ratio) + "</div>" + (d.flux_rerouting && d.flux_rerouting.length ? '<div class="cp-muted">致死胁迫下的通量重排：' + d.flux_rerouting.map(x => esc(x.genes) + " " + num(x.wt_flux) + "→" + num(x.new_flux)).join("、") + "</div>" : "") + "</div>";
  }
  async function abx(name) { spin("cp-abxout", "给药模拟中…敲除分子靶点、重算通量…"); try {
    const d = (await api("/api/antibiotic?name=" + encodeURIComponent(name))).data;
    el("cp-abxout").innerHTML = renderAbx(d, name);
  } catch (e) { errBox("cp-abxout", e); } }
  function renderTargets(d) {
    let h = '<div class="cp-card">找到 <b>' + d.n_essential + '</b> 个必需基因（=候选抗菌靶点）· top：<table class="cp-ptab"><tr><th>基因</th><th>KO 生长</th><th>ESM 序列 p</th><th>已知药 / 新靶</th></tr>';
    for (const x of d.top) h += "<tr><td><b>" + esc(x.gene) + "</b></td><td>" + num(x.ko_growth) + "</td><td>" + (x.esm_prob != null ? num(x.esm_prob) : "-") + "</td><td>" + (x.known_drug ? esc(x.known_drug) : '<span style="color:var(--warning)">新靶候选</span>') + "</td></tr>";
    h += '</table><div class="cp-muted">' + esc(d.note) + "</div></div>"; return h;
  }
  async function targets() { spin("cp-tgtout", "扫描全部必需基因（首次~60s）…"); try {
    const d = (await api("/api/drugtargets")).data; el("cp-tgtout").innerHTML = renderTargets(d);
  } catch (e) { errBox("cp-tgtout", e); } }
  function renderValidate(d) {
    const c = d.confusion, acc = Math.round(d.accuracy * 100);
    return '<div class="cp-card"><b>验证 · ' + esc(d.ground_truth || "DEG") + "</b><br><span style='color:var(--accent);font-size:1.05rem;font-weight:700'>" + esc(d.model) + " 准确率 " + acc + "%、MCC " + num(d.mcc) + '</span><br>混淆矩阵：TP ' + c.TP + " · FP " + c.FP + " · FN " + c.FN + " · TN " + c.TN + "（共 " + d.n_model_genes_scored + " 基因）<br>敏感性 " + num(d.sensitivity) + " · 特异性 " + num(d.specificity) + " · MCC <b>" + num(d.mcc) + "</b><br><span class='cp-muted'>" + esc(d.note || "") + "</span></div>";
  }
  async function validate() { spin("cp-valout", "对标真实敲除实验（DEG Keio）…"); try {
    const d = (await api("/api/validate")).data; el("cp-valout").innerHTML = renderValidate(d);
  } catch (e) { errBox("cp-valout", e); } }

  // ==================================================================
  // 肿瘤互作
  // ==================================================================
  // 共用坐标轴（刻度 + 网格 + 轴标题）—— 给手画 SVG 图补横纵坐标和单位
  // xticks/yticks: [{f:0..1, l:"标签"}]（f=0 在左/下，f=1 在右/上）
  function _axes(W, H, L, R, T, B, xticks, yticks, xtitle, ytitle) {
    const xL = L, xR = W - R, yT = T, yB = H - B, PW = xR - xL, PH = yB - yT; let s = "";
    yticks.forEach(t => { const y = yB - t.f * PH;
      s += '<line x1="' + xL + '" y1="' + y.toFixed(1) + '" x2="' + xR + '" y2="' + y.toFixed(1) + '" stroke="#eef0f2"/>';
      s += '<text x="' + (xL - 6) + '" y="' + (y + 3).toFixed(1) + '" text-anchor="end" font-size="10" fill="#6b7785">' + t.l + '</text>'; });
    xticks.forEach(t => { const x = xL + t.f * PW;
      s += '<text x="' + x.toFixed(1) + '" y="' + (yB + 14) + '" text-anchor="middle" font-size="10" fill="#6b7785">' + t.l + '</text>'; });
    s += '<line x1="' + xL + '" y1="' + yB + '" x2="' + xR + '" y2="' + yB + '" stroke="#9aa4b2"/>';
    s += '<line x1="' + xL + '" y1="' + yT + '" x2="' + xL + '" y2="' + yB + '" stroke="#9aa4b2"/>';
    s += '<text x="' + ((xL + xR) / 2).toFixed(1) + '" y="' + (H - 5) + '" text-anchor="middle" font-size="11" fill="#4a5563">' + xtitle + '</text>';
    s += '<text transform="translate(13,' + ((yT + yB) / 2).toFixed(1) + ') rotate(-90)" text-anchor="middle" font-size="11" fill="#4a5563">' + ytitle + '</text>';
    return s;
  }
  function renderTumor(d) {
    const S = d.scenarios, W = 560, H = 240, L = 46, R = 18, T = 14, B = 42;
    const tmax = Math.max(...[].concat(S.alone, S.wt, S.engineered).map(p => p.tumor)) || 1, tend = S.alone[S.alone.length - 1].t;
    const bx = p => L + (p.t / tend) * (W - L - R);
    const yv = v => (H - B) - v * (H - T - B);
    const P = (arr, key, mx, col, w, dash) => { let p = ""; arr.forEach((q, i) => { p += (i ? "L" : "M") + bx(q).toFixed(1) + " " + yv(q[key] / mx).toFixed(1) + " "; }); return '<path d="' + p + '" fill="none" stroke="' + col + '" stroke-width="' + w + '"' + (dash ? ' stroke-dasharray="3 3" opacity="0.8"' : "") + "/>"; };
    const bmax = Math.max(...S.engineered.map(p => p.bact)) || 1;
    const ax = _axes(W, H, L, R, T, B, [{f:0,l:"0"},{f:.5,l:(tend/2).toFixed(0)},{f:1,l:tend.toFixed(0)}], [{f:0,l:"0"},{f:.5,l:(tmax/2).toFixed(1)},{f:1,l:tmax.toFixed(1)}], "时间（模拟步）", "肿瘤负荷（归一化）");
    const svg = '<svg width="' + W + '" height="' + H + '" style="max-width:100%;margin-top:8px;background:#fff;border:1px solid var(--border);border-radius:8px">' + ax + P(S.engineered, "bact", bmax, "#3a7ca5", 1.6, 1) + P(S.wt, "tumor", tmax, "#c9a028", 2) + P(S.alone, "tumor", tmax, "#aeb9c4", 2.4) + P(S.engineered, "tumor", tmax, "#2a7f62", 3.4) + "</svg>";
    return '<div style="font-size:.95rem"><b>最终肿瘤负荷（相对单独）：</b>单独 <b>100%</b> · +野生型 <b>' + d.tumor_vs_alone.wt + '%</b> · +工程 <b style="color:var(--accent)">' + d.tumor_vs_alone.engineered + "%</b></div>" + svg + '<div class="cp-muted"><span style="color:#aeb9c4">━</span> 单独　<span style="color:#c9a028">━</span> +野生型　<span style="color:#2a7f62">━</span> +工程(payload)　<span style="color:#3a7ca5">┈</span> 菌载（独立尺度）</div><div class="cp-muted">' + esc(d.note) + "</div>";
  }
  async function tumor() { spin("cp-tumout", "动态共培养模拟中（STM 每步重解 × 3 情景，~5s）…"); try {
    const d = (await api("/api/tumor?dose=" + encodeURIComponent(el("cp-dose").value) + "&kill=" + encodeURIComponent(el("cp-kill").value) + "&tgrowth=" + encodeURIComponent(el("cp-tgrowth").value))).data; el("cp-tumout").innerHTML = renderTumor(d);
  } catch (e) { errBox("cp-tumout", e); } }
  function renderSpatial(d) {
    const sh = d.shells, N = d.n_shells, W = 560, H = 240, L = 46, R = 18, T = 14, B = 42;
    const bx = i => L + (i / (N - 1)) * (W - L - R); const ny = v => (H - B) - v * (H - T - B);
    const prof = (vals, mx, col, w) => { const m = mx || Math.max(...vals) || 1; let p = ""; vals.forEach((v, i) => { p += (i ? "L" : "M") + bx(i).toFixed(1) + " " + ny(v / m).toFixed(1) + " "; }); return '<path d="' + p + '" fill="none" stroke="' + col + '" stroke-width="' + w + '"/>'; };
    const bfin = d.frames[d.frames.length - 1].B;
    const ax = _axes(W, H, L, R, T, B, [{f:0,l:"0"},{f:.5,l:((N-1)/2).toFixed(0)},{f:1,l:String(N-1)}], [{f:0,l:"0"},{f:.5,l:"0.5"},{f:1,l:"1"}], "壳层（0＝边缘 → 坏死核）", "归一化值");
    const svg = '<svg width="' + W + '" height="' + H + '" style="max-width:100%;margin-top:8px;background:#fff;border:1px solid var(--border);border-radius:8px">' + ax + prof(sh.map(s => s.o2), null, "#3a7ca5", 2) + prof(sh.map(s => s.flow), 1, "#aeb9c4", 2) + prof(sh.map(s => s.fnr), 1, "#c0392b", 2.4) + prof(bfin, null, "#2a7f62", 3) + "</svg>";
    return '<div style="font-size:.95rem"><b>核 : 边缘 定植选择性 = ' + num(d.core_rim_ratio) + " : 1</b>（真实 YB1 靶向 10³–10⁵ 量级）· <b style='color:var(--accent)'>" + Math.round(d.final_core_frac * 100) + "%</b> 的菌在缺氧核</div>" + svg + '<div class="cp-muted"><span style="color:#3a7ca5">━</span> O2　<span style="color:#aeb9c4">━</span> 血流　<span style="color:#c0392b">━</span> FNR/T3SS　<span style="color:#2a7f62">━</span> 菌分布（各归一化到自身最大值）</div><div class="cp-muted">' + esc(d.note) + "</div>";
  }
  async function spatial() { spin("cp-spatout", "空间定植模拟中（每壳 STM FBA + 反应-扩散-趋化）…"); try {
    const d = (await api("/api/spatial?chi=" + encodeURIComponent(el("cp-chi").value) + "&clear=" + encodeURIComponent(el("cp-clear").value))).data; el("cp-spatout").innerHTML = renderSpatial(d);
  } catch (e) { errBox("cp-spatout", e); } }
  function renderVessel(rv, which, imgHtml) {
    return '<div style="font-size:.95rem"><b>真实瘤血管 O₂ 场 · ' + esc(which) + '</b> —— 跑在本机 live-imaging 真实成像数据上</div>'
      + imgHtml
      + '<div class="cp-muted"><span style="color:#1f4e79">深蓝</span> = 缺氧低 O₂ → <span style="color:#8fb6c9">浅白</span> = 灌注良好（菌被免疫清除）；<span style="color:#2a7f62">绿色覆盖</span> = FNR/T3SS 翻开（菌选择性定植）。O₂ 单位=空气饱和度归一（1.0≈190 µM @37°C）；FNR 开关区间 0–10% 空气饱和（体内恒化实测）；两阈值口径：缺氧 = O₂<0.2 空气饱和（≈38 µM）、FNR 门中点默认 K=0.08（8% 空气饱和≈15 µM，取区间偏上段·靠关闭端一侧）。该结构缺氧占 <b>' + Math.round((rv.hypoxic_frac || 0) * 100) + '%</b>。真实 Kirchhoff 血管拓扑：<b>' + (rv.retention_edges || 0) + '/' + (rv.n_edges || 0) + '（' + Math.round((rv.retention_frac || 0) * 100) + '%）</b>血管边是零流滞留死端（异常瘤血管，菌物理陷在这）。</div>';
  }
  let _vesselWhich = "shoulder";   // 滑块 onchange 调 CP.vessel() 时复用最近一次 chip 选择
  async function vessel(which) {
    which = which || _vesselWhich; _vesselWhich = which;
    spin("cp-vesselout", "算真实血管 O₂ 场 + T3SS 定植…");
    const vp = "?which=" + encodeURIComponent(which) + "&o2k=" + encodeURIComponent(el("cp-o2k").value) + "&fnrthr=" + encodeURIComponent(el("cp-fnrthr").value);
    try {
      const d = await api("/api/realvessel" + vp);
      if (!d || d.ok === false || !d.data) { el("cp-vesselout").innerHTML = '<div class="cp-err">真实血管数据不可用：' + esc((d && d.error) || "无结果") + '<br><span class="cp-muted">需要 live-imaging 处理产物（o2_field_*.npy）—— tumor_realvessel.py 依赖 ~/live-imaging/data/processed。</span></div>'; return; }
      // PNG 不能用 <img src>（带不了 X-Auth-Token → 鉴权下 401，同嵌入细胞图当年的坑）：fetch 带 header → blob URL。
      // 且要校验 content-type 是 image/*——装饰器把异常吞成 200+JSON，r.ok 永远真，会拿 JSON blob 当图。
      let imgHtml = "";
      try {
        const r = await apiFetch("/api/vesselimg" + vp, { headers: { "X-Auth-Token": (window.AUTH_TOKEN || "") } });
        if (r.ok && (r.headers.get("content-type") || "").indexOf("image/") === 0) imgHtml = '<img src="' + URL.createObjectURL(await r.blob()) + '" style="max-width:100%;border-radius:8px;margin-top:8px;border:1px solid var(--border)" alt="real tumor vessel O2 field">';
      } catch (e) { /* PNG 取失败：仅显示统计文字 */ }
      el("cp-vesselout").innerHTML = renderVessel(d.data, which, imgHtml);
      document.querySelectorAll("#cp-tumor .cp-vesselchip").forEach(c => c.classList.toggle("on", c.dataset.v === which));
    } catch (e) { errBox("cp-vesselout", e); }
  }

  // ==================================================================
  // 产物设计 / 优先级 / 迁移
  // ==================================================================
  function gs(t) { return (t || []).map(x => (x.genes || []).join("/")).filter(Boolean); }
  function renderDesign(d) {
    let h = '<div class="cp-card"><div class="gh">过产 ' + esc(d.product) + ' <small>模型最大产率 ' + num(d.pmax) + "</small></div>";
    h += '<div class="k">过表达 (OE) 靶点</div><div class="v">' + gs(d.oe_targets).slice(0, 8).map(x => '<span class="cp-pill oe">' + esc(x) + "</span>").join("") + "</div>";
    h += '<div class="k">敲竞争支路</div><div class="v">' + gs(d.competing_ko).slice(0, 6).map(x => '<span class="cp-pill ko">' + esc(x) + "</span>").join("") + "</div>";
    const gc = d.growth_coupled_ko || []; if (gc.length) h += '<div class="k">生长偶联 KO</div><div class="v">' + gc.slice(0, 4).map(x => '<span class="cp-tag">' + esc((x.ko_genes || []).join(" + ")) + "</span>").join("") + "</div>";
    h += '<div class="cp-muted">' + esc(d.note || "") + "</div></div>"; return h;
  }
  async function design() { const pr = el("cp-prod").value.trim(); if (!pr) return; spin("cp-designout", "算设计中…"); try {
    const d = await api("/api/design?product=" + encodeURIComponent(pr)); if (!d.ok) { el("cp-designout").innerHTML = '<div class="cp-err">' + esc(pr) + " 不可产 / 无此交换反应</div>"; return; } el("cp-designout").innerHTML = renderDesign(d.data);
  } catch (e) { errBox("cp-designout", e); } }
  function renderPrioritize(d) {
    let h = '<div class="cp-card"><b>' + d.n_scored + "</b> 代谢基因 · 跨模块分歧 <b>" + d.n_disagreement + "</b>（稳健 <b>" + d.n_robust + "</b>）· 最该先测：<table class='cp-ptab'><tr><th>基因</th><th>类别</th><th title='GEM 最小培养基/丰富培养基单敲生长'>GEM 最小/丰富</th><th>ESM p</th></tr>";
    for (const x of d.top) h += "<tr><td><b>" + esc(x.gene) + "</b></td><td>" + (x.robust ? '<span style="color:var(--warning)">稳健分歧</span>' : esc(x.category)) + "</td><td>" + num(x.gem_min) + " / " + num(x.gem_rich) + "</td><td>" + num(x.esm_prob) + "</td></tr>";
    h += '</table><div class="cp-muted">' + esc(d.note) + "</div></div>"; return h;
  }
  async function prioritize() { spin("cp-prioout", "排序中（GEM 最小/丰富培养基 × ESM 序列，首次 ~30-60s）…"); try {
    const d = (await api("/api/prioritize")).data; el("cp-prioout").innerHTML = renderPrioritize(d);
  } catch (e) { errBox("cp-prioout", e); } }
  function renderTransfer(d) {
    const gr = Math.round(100 * d.n_gem_and_salmonella / (d.n_gem_essential || 1));
    return '<div class="cp-card"><b>E. coli 实验必需 ' + d.n_ecoli_essential + " · Salmonella 实验必需 " + d.n_salmonella_essential + "</b>（DEG）<br>保守必需 " + d.n_conserved + " · 分歧 E.coli 独 " + d.n_ecoli_only + " / Salmonella 独 " + d.n_salmonella_only + "<br><b style='color:var(--accent)'>iML1515 判必需 " + d.n_gem_essential + "，其中 Salmonella 也必需 " + d.n_gem_and_salmonella + " → 迁移率 " + gr + "%</b><br><span class='cp-muted'>GEM 判必需但 Salmonella 不：</span>" + (d.gem_essential_not_salmonella || []).map(esc).join("、") + "<br><span class='cp-muted'>Salmonella 必需但 GEM 漏判：</span>" + (d.salmonella_essential_gem_misses || []).map(esc).join("、") + '<div class="cp-muted">' + esc(d.note) + "</div></div>";
  }
  async function transfer() { spin("cp-xferout", "迁移分析中（iML1515 富培养基必需性，首次 ~60s）…"); try {
    const d = (await api("/api/transfer")).data; el("cp-xferout").innerHTML = renderTransfer(d);
  } catch (e) { errBox("cp-xferout", e); } }

  // ==================================================================
  // 面板首次激活时初始化（chips / 地图）
  // ==================================================================
  const GEX = ["lpxC", "murA", "gapA", "ompA", "atpA", "tolC", "dnaA", "secA"];
  const PEX = [["EX_succ_e", "琥珀酸"], ["EX_lac__D_e", "D-乳酸"], ["EX_ac_e", "乙酸"], ["EX_etoh_e", "乙醇"]];
  const SEX = ["pfkA", "acnA,acnB", "pgi", "tpiA", "gapA"];
  const ABX = ["磷霉素 Fosfomycin", "青霉素/氨苄 Ampicillin", "磺胺 Sulfamethoxazole", "三氯生 Triclosan"];
  const built = {};
  function buildChips(boxId, items, fn) { if (built[boxId]) return; built[boxId] = true; const b = el(boxId); if (!b) return; b.innerHTML = items.map((x, i) => { const label = Array.isArray(x) ? x[1] : x; return '<button type="button" class="cp-chip" onclick="' + fn + "(" + i + ')">' + esc(label) + "</button>"; }).join(""); }   // span→button(批5c):示例 chip 进 Tab 序,Enter/Space 天然成立

  function activate(mode) {
    if (mode === "map") initMap();
    else if (mode === "gene") buildChips("cp-genechips", GEX, "CP._geneChip");
    else if (mode === "sim") buildChips("cp-simchips", SEX, "CP._simChip");
    else if (mode === "design") buildChips("cp-prodchips", PEX, "CP._prodChip");
    // 抗生素逐药 chips 已下线（演示面过重）；/abx 斜杠命令与 /api/antibiotic 端点保留
  }
  function _geneChip(i) { el("cp-gene").value = GEX[i]; gene(); }
  function _simChip(i) { el("cp-ko").value = SEX[i]; sim(); }
  function _prodChip(i) { el("cp-prod").value = PEX[i][0]; design(); }
  function _abxChip(i) { abx(ABX[i]); }

  // ==================================================================
  // 斜杠命令 → 直连计算端点（零 LLM、零轮询），结果 HTML 供 /lab 对话内联渲染。
  // 复用上面提取的 renderX(d) —— 与交互面板同一套渲染，保证对话/面板观感一致。
  // ==================================================================
  const enc = encodeURIComponent;
  // 产物中文名 → BiGG 交换反应 id（/design 友好输入）
  const PROD_ALIAS = [["琥珀酸|succinate", "EX_succ_e"], ["乳酸|lactate", "EX_lac__D_e"], ["乙酸|醋酸|acetate", "EX_ac_e"], ["乙醇|ethanol", "EX_etoh_e"]];
  function resolveProd(s) { if (!s) return ""; if (s.startsWith("EX_")) return s; for (const [pat, id] of PROD_ALIAS) if (new RegExp(pat, "i").test(s)) return id; return s; }

  // /burden · /cond 渲染（C 轴：酶蛋白组预算 / 条件必需性 上 web + 对话可达）
  function renderBurden(d) {
    const top = d.top || [];
    const mx = top.length ? (top[0].frac_budget || 1) : 1;
    const rows = top.map((x, i) =>
      '<div class="v" style="font-size:.88rem">' + (i + 1) + '. <b>' + esc(x.name) + '</b>　<div class="cp-fbar" style="margin-top:2px"><i style="width:' + Math.max(3, x.frac_budget / mx * 100).toFixed(1) + '%;background:#b8860b"></i></div><span class="cp-muted">蛋白组预算 ' + (x.frac_budget * 100).toFixed(1) + '%</span></div>'
    ).join("");
    return '<div class="cp-card"><div class="gh">酶蛋白组预算 top（eciML1515 GECKO 真实 kcat·MW）</div>' + rows +
      '<div class="cp-muted">' + esc(d.note || "") + '　→ 悬停细胞图酶名可看该酶的预算占比。</div>' + jumpBtn("map") + '</div>';
  }
  function renderCond(d) {
    if (!d.found) return '<div class="cp-err">' + esc(d.note || "非代谢基因，无法判条件必需性") + '</div>';
    const bc = d.by_condition || {};
    const rows = Object.keys(bc).map(med => {
      const c = bc[med];
      const tag = c.essential ? '<b style="color:var(--error)">必需</b>' : (c.essential === false ? '<span style="color:#1a8a4f">可活</span>' : '<span class="cp-muted">—</span>');
      return '<div class="v" style="font-size:.86rem">' + esc(med) + ' · 生长 ' + num(c.wt) + ' → ' + num(c.ko) + ' ' + tag + '</div>';
    }).join("");
    const tag = d.conditional ? ' <b style="color:#b8860b">条件必需</b>（仅部分碳源必需）'
      : (d.essential_in && d.essential_in.length ? ' <b style="color:var(--error)">广谱必需</b>' : ' <span style="color:#1a8a4f">各条件均可活</span>');
    return '<div class="cp-card"><div class="gh">条件必需性 · ' + esc(d.gene) + tag + '（跨碳源 / 缺氧）</div>' + rows +
      '<div class="cp-muted">iML1515 逐条件 FBA + 单基因 KO。必需 = KO 后生长 < 1% WT。</div></div>';
  }

  // 每条命令：n=最少词数(0/1/2) · tab=对应面板标签页(供"在面板打开"跳转) ·
  //          url(a)->endpoint · render(d,a)->HTML · label(a)->标题；
  //          run(a)=自定义执行(覆盖 url+render，如 /map 要取 base+KO 两次通量)
  const TAB_LABEL = { map: "细胞图", sim: "扰动模拟", gene: "档案", drug: "药物靶点", design: "产物设计" };
  // 跳转 chip：切到对应面板；tab=map 且给了 ko → 顺带在细胞图上敲掉该基因
  function jumpBtn(tab, ko) {
    const koAttr = (tab === "map" && ko) ? ` data-ko="${esc(ko)}"` : "";
    return `<div class="cp-chips" style="margin-top:10px"><button class="cp-chip cp-jumptab" data-tab="${esc(tab)}"${koAttr}>在「${esc(TAB_LABEL[tab] || tab)}」面板打开 →</button></div>`;
  }
  const SLASH = {
    "/map":         { n: 1, tab: "map", run: (a) => CPX.mapRunSlash(a) },   // 实现在 ic_map.js（批0拆分）
    "/sim":         { n: 1, tab: "sim",    url: a => "/api/sim?kos=" + enc(a.raw) + "&medium=M9_glucose", render: d => renderSim(d), label: a => "扰动 · 敲 " + a.raw },
    "/sl":          { n: 2, tab: "sim",    url: a => "/api/sl?a=" + enc(a.p[0]) + "&b=" + enc(a.p[1]) + "&medium=M9_glucose", render: d => renderSl(d), label: a => "合成致死 · " + a.p[0] + " × " + a.p[1] },
    "/dossier":     { n: 1, tab: "gene",   url: a => "/api/dossier?gene=" + enc(a.raw), ok: true, render: d => renderGene(d, true), label: a => "基因档案 · " + a.raw },
    "/gene":        { alias: "/dossier" },
    "/design":      { n: 1, tab: "design", url: a => "/api/design?product=" + enc(resolveProd(a.raw)), ok: true, render: d => renderDesign(d), label: a => "过产设计 · " + a.raw },
    "/abx":         { n: 1, tab: "drug",   url: a => "/api/antibiotic?name=" + enc(a.raw), render: (d, a) => renderAbx(d, a.raw), label: a => "给药 · " + a.raw },
    "/antibiotic":  { alias: "/abx" },
    "/drugtargets": { n: 0, tab: "drug",   url: () => "/api/drugtargets", render: d => renderTargets(d), label: () => "药物靶点扫描" },
    "/targets":     { alias: "/drugtargets" },
    "/validate":    { n: 0, tab: "drug",   url: () => "/api/validate", render: d => renderValidate(d), label: () => "必需性验证 · DEG Keio" },
    "/prioritize":  { n: 0, tab: "design", url: () => "/api/prioritize", render: d => renderPrioritize(d), label: () => "实验优先级排序" },
    "/transfer":    { n: 0, tab: "design", url: () => "/api/transfer", render: d => renderTransfer(d), label: () => "Salmonella 必需性迁移" },
    "/tumor":       { n: 0, tab: "tumor",  url: () => "/api/tumor", render: d => renderTumor(d), label: () => "溶瘤菌 × 肿瘤互作" },
    "/spatial":     { n: 0, tab: "tumor",  url: () => "/api/spatial", render: d => renderSpatial(d), label: () => "肿瘤空间定植" },
    "/vessel":      { n: 1, tab: "tumor",  url: a => "/api/realvessel?which=" + enc(a.raw || "shoulder"), ok: true, render: (d, a) => renderVessel(d, a.raw || "shoulder", '<img src="/api/vesselimg?which=' + enc(a.raw || "shoulder") + '" style="max-width:100%;border-radius:8px;margin-top:8px;border:1px solid var(--border)" alt="real tumor vessel O2 field">') + jumpBtn("tumor"), label: a => "真实瘤血管 · " + (a.raw || "shoulder") },
    "/evolve":      { n: 1, tab: "map",    url: a => "/api/evolve?ko=" + enc(a.raw) + "&medium=M9_glucose", render: (d, a) => renderEvolve(d, a.raw), label: a => "适应性进化 · " + a.raw },
    "/dfba":        { n: 0, tab: "map",    url: () => "/api/dfba?medium=M9_glucose", render: d => renderDfba(d), label: () => "动态 dFBA 时程" },
    "/burden":      { n: 0, tab: "map",    url: () => "/api/burden", render: d => renderBurden(d), label: () => "酶蛋白组预算 top" },
    "/cond":        { n: 1, tab: "sim",    url: a => "/api/cond?gene=" + enc(a.raw), ok: true, render: d => renderCond(d), label: a => "条件必需性 · " + a.raw },
  };


  // 解析命令（跟别名），返回 SLASH 项或 null。
  function resolveSlash(cmd) {
    let def = SLASH[cmd];
    if (!def) return null;
    let guard = 0;
    while (def.alias && guard++ < 8) def = SLASH[def.alias];
    return def;
  }

  // 执行计算命令：fetch 端点 → 渲染 → {ok,label,html} 或 {ok:false,error|usage}
  async function runSlash(cmd, argStr) {
    const def = resolveSlash(cmd);
    if (!def) return { ok: false, error: "未知计算命令：" + cmd };
    const a = { raw: (argStr || "").trim(), p: (argStr || "").trim().split(/\s+/).filter(Boolean) };
    if (def.n === 1 && !a.raw) return { ok: false, usage: cmd + " 需要一个参数，例：" + cmd + " gapA" };
    if (def.n === 2 && a.p.length < 2) return { ok: false, usage: cmd + " 需要两个基因，例：" + cmd + " acnA acnB" };
    try {
      if (def.run) return await def.run(a);                       // 自定义执行（/map）
      const r = await api(def.url(a));
      if (r && r.ok === false) return { ok: false, error: r.error || "计算服务返回失败" };
      const d = r && r.data;
      if (!d) return { ok: false, error: (r && r.error) ? r.error : "无数据返回" };
      if (d.found === false) return { ok: false, error: d.note || ("无法解析：" + (a.raw || "")) };
      const tab = def.tab ? jumpBtn(def.tab, def.tab === "map" ? a.raw : null) : "";
      return { ok: true, label: def.label(a), html: def.render(d, a) + tab };
    } catch (e) { return { ok: false, error: "请求失败：" + String(e) }; }
  }

  // section 动作按钮（找靶点 / 看准确率 / …）= 展开/收回切换：
  //   首次点 → 跑到完成并标记；之后点 → 折叠/展开（不重算、不清空）。
  //   修掉「再次点击 → spin 把长结果清成小转圈 → .compute-root 高度塌缩 → 滚动跳顶」的问题。
  async function toggle(outId, runFn, btn) {
    const out = el(outId);
    if (!out || out.dataset.busy === "1") return;
    if (out.dataset.ran !== "1") {                 // 首次：运行到完成
      out.dataset.busy = "1";
      try { await runFn(); } finally { out.dataset.busy = "0"; }
      out.dataset.ran = "1";
      if (btn) btn.classList.add("open");          // 运行后 = 展开（▼ + 高亮）
      return;
    }
    const hide = out.style.display !== "none";     // 之后：纯折叠/展开
    out.style.display = hide ? "none" : "";
    if (btn) btn.classList.toggle("open", !hide);  // 展开=▼ / 折叠=▶
    if (hide && btn && btn.scrollIntoView) btn.scrollIntoView({ block: "nearest" });
  }

  // 从 /map（或 /evolve）内联卡、对话动作卡跳到「细胞图」标签页，并把该基因在
  // 全细胞代谢总图（ic 视图）上敲掉 —— 让用户看到可视化通量重排。
  // 输入是基因名（如 gapA）或反应 id（如 GAPD）：基因名经 _G2RID 映射到反应步。
  function showOnMap(token) {
    if (window.switchMode) window.switchMode("map");
    setTimeout(() => {
      const X = window.CPX || {};
      // 先解析 rid（token=rid 本身 / ic 基因名 / tile 边 rid），再定属主视图
      const rid = (X.IC_RIDS || []).includes(token) ? token
                : (X._G2RID || {})[token] || ((X.RID_OWNER || {})[token] ? token : null);
      const owner = rid ? (X.RID_OWNER || {})[rid] : null;   // 分层图属主（批1 起 tile rid 优先），无则 ic 兜底
      setview(owner || "ic");
      setTimeout(() => {
        reset();
        if (rid && owner && CPVIEWS[owner] && CPVIEWS[owner].toggle) {   // → 属主分层图特写里敲
          CPVIEWS[owner].toggle(rid);
        } else if (rid && X.toggleIC) {                                  // 兜底 → 全细胞总图
          X.toggleIC(rid);
        }
      }, 90);
    }, 130);
  }

  // ---- 标签行滚动渐隐（≤860px 皮肤把 .mode-tabs 变成横向 scrollport）----
  // 皮肤侧的渐隐类按实测溢出态挂/摘：滚到底的那侧不渐隐(可达内容永不虚化),无溢出
  // (桌面/宽平板)两类全摘零样式。scroll 用 passive 监听;宽度变化(转屏/i18n 文案互换)
  // 由 resize + ResizeObserver 兜底重测。(与 sal_core._watchTabsLane 同构,两树核心各自持有。)
  function _watchTabsLane() {
    const lane = document.querySelector(".mode-tabs");
    if (!lane) return;
    const upd = () => {
      const over = lane.scrollWidth > lane.clientWidth + 1;
      lane.classList.toggle("vc-lane-l", over && lane.scrollLeft > 1);
      lane.classList.toggle("vc-lane-r", over && lane.scrollLeft < lane.scrollWidth - lane.clientWidth - 1);
    };
    lane.addEventListener("scroll", upd, { passive: true });
    window.addEventListener("resize", upd);
    if (window.ResizeObserver) new ResizeObserver(upd).observe(lane);
    upd();
  }

  // ---- 视图注册表 + 内部共享层（批0 拆分）----
  // compute.js = 核心 + 共享基建；ic_map.js / flag_view.js / tiles.js 各自注册进 window.CPVIEWS，
  // 并经 window.CPX 取用共享件。CPX 仅供这些视图文件内部使用（非对外 API）。
  window.CPVIEWS = {};
  window.CPX = {
    el, svgEl, esc, num, api, spin, errBox, enc, FLIP_RXNS, DESC, MDESC,
    CSRC, CSRC_NAME, nodeClass, _fabs, _kpiPick, LETHAL_RIDS, _G2RID, _RID2G,
    _condKey, _condName, _isEss, _refreshEssLabels, _lensTip, _loadLens,
    KO, nodeHalo, renderKpis, showTip, tip, moveTip, tipRect, hideTip, focusable,
    fetchMapGenes, updateGrowth, renderFluxStats, reset, reloadView, setview, animStop, animResume,
    COND, setCond, toggleO2, toggleEA, DEFAULT_KPIS,
    curView: () => curView, setLastAct: (g, on, rid) => { lastAct = { g, on, rid: rid || null }; },   // rid=反应级令牌（图上点击）；缺省=基因级（扰动面板/基因回退）
    _lastAct: () => lastAct,   // 读端:ic_map loadCircuit 判「无敲除态」以回写介绍长文（同 sal_core 的同名出口）
    _mkDefs, FDESC, flagTip, _flagTipHtml, _flagGene, _orthoPath, _curveBus, _fanBow, _fanBowPt, _declashLabels, jumpBtn,
    hashEncode, hashParse, syncHash, applyHashState, applySnapBanner, applyHint: _applyHint };

  _watchTabsLane();   // 本脚在 body 尾加载,标签行已在 DOM——直接实测挂渐隐类

  return { activate, gene, sim, sl, design, prioritize, transfer, abx, targets, validate, tumor, spatial, vessel, dfba, evolve, reset, setview, animStop, animResume, toggleO2, toggleEA, resolveSlash, runSlash, toggle, showOnMap, _geneChip, _simChip, _prodChip, _abxChip, _geneToSim, _geneToMap, _flagGene, koList: () => [...KO].map(t => _RID2G[t] || t) };
})();   // regulator/abxMap/toggleO2/toggleEA 由 ic_map.js 注册后补挂到 CP（实现随 ic 视图搬移）
