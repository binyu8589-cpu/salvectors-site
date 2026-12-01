/* sal_map.js — 🧫 沙门氏菌 全细胞总图（ic 首视图, W3 → W3.6 双层构图重构 2026-09-01）。
 * W3.6 设计契约：与 E. coli 图并排必须一眼可辨——
 *  · 两层视觉语义：肠杆菌【共有核心】只留骨架代表边（糖酵解/TCA 主干 + 药靶/故事基因 ≈60 条,
 *    细线·低存在感·沿用各通路色, 注明"同构详见 E.coli 图"）——嘌呤扇/辅酶全链/mur-lpx 中游/氨基酸族中游
 *    等 E. coli 重复细节全部收缩为 _ic* 结构短柱；【沙门专属】三带全彩加粗放大：
 *    🧬 肠道糖入口(m:"gut" 青蓝) · 🌬 无氧呼吸臂(Nar/Tor 紫 + Ttr teal=W8 新入图·沙门特有 / Frd) ·
 *    🩸 胞内生存带(m:"scv" 绯红, salmochelin/B12/⬡pdu 微区室, r112) —— 带=底色 tint + 虚线框 + 加粗酶名(e.sal→stroke+0.8/字重600)。
 * W11 (2026-09-14) 乙醇胺臂(eut)+第四次同型假阴性更正: refs/README W8 曾记「eut 全模型家族缺」——
 *    实际 ETHAtex/ETHAt2pp(eutH)+ETHAAL(eutBC)+EX_etha_e 都在(STM_v1_0/iNTS/Seif 三族同有,
 *    GPR 用 STM2457/2458 编号,按 eut 基因名搜=假阴性)。肠道营养入口带加乙醇胺行,ETHAAL 挂
 *    B12 补丁辅酶周转;M9_etha 新培养基:有氧 µ=0.32/无氧死(需受体),NO₃⁻/S₄O₆²⁻ 救,TMAO/DMSO 不救
 *    (Price-Carter 乙醇胺×四硫酸盐教科书故事);M9_SCV 重新入基因级 SGD 扫描(W10 fork 看门狗兜底)。
 * W8 (2026-09-09) 三件事: ① ttr 更正入库——W3.5 曾误记"ttr 不在 STM_v1_0",实际 TETDHpp1/2/3+EX_tet_e
 *    都在 → 第三无氧臂 Ttr + M9_SCV 换四硫酸盐受体+宿主铁禁运(痕量 Fe³⁺,salmochelin 点亮/iroC 必需);
 *  ② B12 支=结构性死端(PPDD 不含钴胺素/adocbl 无消费者)如实注记;iNTS_SL1344 查证见 refs/README;
 *    → W9 (2026-09-10) B12 补丁模型落地(STM_v1_0_b12.xml,build_b12_patch.py):PPDD 辅酶周转
 *    (1% 自杀失活)+CBL2RED 再活化+环损汇 → 摄取/de novo 支点亮(µ 0.235→0.233);SAL_B12=0 回退;
 *  ③ LPS/肽聚糖解剖归位(旧版 x940 画到细胞外)——MurJ/MsbA=内膜翻转酶归位 x870,周质节点入带。
 *  · rid 纪律不变：所有非 _ rid 经 STM_v1_0 验证；保留边集覆盖 builder acceptance 关键词
 *    （GF6PTA/UHGADA/ASAD/CS/PRPPS 致死 · GAPD/PGI 非致死）；被收缩的步骤其 GEM 真值仍可从
 *    /sal/lab 扰动面板与 ESM 卡查询（图上不再逐条画）。
 *  · 包膜身份层(W3.5)保留并加强：SCV 宿主腔淡紫洗底 + 周生鞭毛×6 + SPI-1 针×3 + SPI-2 穿腔针 +
 *    O-抗原毛刷 + 菌毛×4 + 拟核/肽聚糖网纹。
 * ⚠ build_sal_ic_essential.py 的扫描窗锚定本文件的 IC_EDGES…IC_RIDS 区段——勿打散顺序。
 * ⚠ 改动边集后必须重跑 build_sal_ic_essential.py——builder 直写 static/sal_gen_lethal.js,
 *    sal_core.js 经 window.SAL_GEN 读取(无手贴;陈旧性由 tests/test_builders_staleness.py 守门)。 */
(function () {
  "use strict";
  // 致病岛 TPM / cp-expr / 基因组轨道数据由 builder 直写(sal_gen_expr.js /
  // sal_gen_cpexpr.js / sal_gen_tracks.js → window.SAL_GEN);缺文件时 console.error
  // 指路 + 空对象降级,不静默。
  const SAL_GEN = window.SAL_GEN || {};
  if (!SAL_GEN.SPI_EXPR) console.error("sal_gen_expr.js missing — run salmonella/build_spi_expr.py to generate /sal/static/sal_gen_expr.js");
  const SPI_EXPR = SAL_GEN.SPI_EXPR || { cond: {}, expr: {} };
  // cp-expr——SCV 带各 rid 的 SalCom 场景 TPM 读数(肠腔/胞内),驱动"表达-但-零通量"虚线脉冲。
  // 由 salmonella/build_cp_expr.py 生成(salcom_tpm.json → /sal/static/sal_gen_cpexpr.js),
  // 阈值/场景映射见该脚本;miss = SalCom(SL1344)↔LT2 联接缺口基因(iroN 株间分歧/btuR/frdAB),
  // tooltip 如实注记。
  if (!SAL_GEN.CP_EXPR) console.error("sal_gen_cpexpr.js missing — run salmonella/build_cp_expr.py to generate /sal/static/sal_gen_cpexpr.js");
  const CP_EXPR = SAL_GEN.CP_EXPR || {};
  if (!SAL_GEN.SPI_TRACKS) console.error("sal_gen_tracks.js missing — run salmonella/build_spi_tracks.py to generate /sal/static/sal_gen_tracks.js");
  const SPI_TRACKS = SAL_GEN.SPI_TRACKS || { tracks: {}, plasmid: null };
  const { el, svgEl, esc, num, api,
          DESC, MDESC, FLIP_RXNS,
          KO, fetchMapGenes, updateGrowth, renderKpis, renderFluxStats,
          _refreshEssLabels, _esmTip, _isEss, _flagGene, tip, moveTip, hideTip, focusable, jumpEsm, _scvMode,
          _curveBus, _fanBow, _fanBowPt, _declashLabels, flagTip, _flagTipHtml, spiTip, _spiTipHtml,
          setLastAct, _lastAct, setview, toggleO2, toggleEA, syncHash } = window.SCPX;   // O₂/EA 开关=核心全局条件(批1)
  const COND = window.SCPX.COND;

  // ==================================================================
  // 🔌 全细胞总图（ic 视图）—— W3.6 双层构图：宿主吞噬体(SCV)内的病原体肖像
  // 画布 viewBox 0 0 1040 1660 竖版杆菌：OM 胶囊 x150 y40 w740 h1430 rx180；IM x170 y60 w700 h1390 rx165；
  // 两侧 x<150 / x>890 = 周生鞭毛/SPI-1 针/菌毛位；y1470+ = SCV 宿主腔(淡紫洗底, 虚线膜框全菌)。
  // 分区（上→下）：顶部呼吸穹顶(85-235, 含 Nar/Ttr/Tor 无氧臂) → 🧬 肠道营养入口带(左 258-600, teal·W11 加乙醇胺行) +
  //   糖酵解柱(470 列)/PPP/芳香族 → TCA 环(645,700)+乙醛酸支 → 发酵条(560-700 列)+分泌外排(左壁) →
  //   氨基酸骨干(右上 770-835) + 壁·LPS 柱(742-884 列 790-990, W8 周质节点贴内膜带 x884) + 拟核(420-660, 1030-1140) →
  //   🩸 胞内生存带(186-866, 1184-1448, crimson：salmochelin/B12/⬡pdu 微区室) → 底极主鞭毛。
  // 两层语义：共有核心=各通路色细线低存在感；沙门专属带=彩色 tint+加粗(e.sal)。_ 前缀=结构连接(无通量/KO)。
  // ==================================================================

  // 通路 / 分区配色（酶标签、边、节点默认色）—— 取代旧的模块芯片
  const IC_MODCOLOR = {
    gly:"#2a7f62", ppp:"#0e7c66", ed:"#6b7d2a", tca:"#2c5fa8", glx:"#3a7ca5",
    ferm:"#8a6d3b", fa:"#c98a4b", nuc:"#7b1fa2", aa1:"#5a8f3a", aa2:"#5a8f3a",
    wall:"#8a6508", ext:"#2c5fa8", per:"#8a6508", tr:"#5a635c", cof:"#8b5e9e", pl:"#c96b8a",
    scv:"#a35242",   // W3 SCV 厌氧生活方式带——沙门氏菌专属
    gut:"#1f6f8b",   // W3.5 肠道糖入口带（麦芽糊精/半乳糖——宿主肠道场景碳源,沙门差异化叙事）
  };

  // 代谢物节点坐标（key="通路.代谢物"）—— W3.6 双层构图；只画保留代表边的节点。
  const IC_NODES = {
    // 分泌外排（左壁外侧 x120·与发酵条贴膜短跳）+ 葡萄糖摄入（左 y610）+ O₂（右上）
    "ext.Ac":[120,970], "ext.EtOH":[120,910], "ext.For":[120,850], "ext.Lac":[120,790],
    "ext.Glc":[70,610], "ext.O2":[985,105],
    // 🧬 肠道糖入口带（沙门专属·teal tint x34-364 y258-600, W11 加乙醇胺行）
    "gut.Malt":[70,300], "gut.MaltP":[175,300], "gut.MaltC":[265,300],
    "gut.MQase":[265,365], "gut.MZase":[265,425],
    "gut.Gal":[70,470], "gut.GalP":[175,470], "gut.GalC":[265,470], "gut.GK":[265,525],
    "gut.Etha":[70,568], "gut.EthaP":[175,568], "gut.EthaC":[265,568],   // W11 乙醇胺(eut)——磷脂水解·B12 依赖
    "per.Glc":[140,610],
    // 糖酵解柱（共有核心骨架）+ PPP + 芳香族代表支
    "gly.G6P":[470,310], "gly.F6P":[470,375], "gly.FBP":[470,440], "gly.G3P":[470,505],
    "gly.PG3":[470,570], "gly.PEP":[470,635], "gly.Pyr":[470,700],
    "ppp.6PG":[565,350], "ppp.Ru5P":[645,350], "ppp.R5P":[645,420], "ppp.E4P":[565,420],
    "aa2.DAHP":[618,455], "aa2.Aro":[690,485], "aa2.Trp":[762,485],
    // TCA 环（共有核心）——乙醛酸支缩为环内弦（Glyox 挂环心）
    "tca.AcCoA":[488,662], "tca.Cit":[640,645], "tca.ICit":[712,678], "tca.aKG":[728,748],
    "tca.ScCoA":[688,802], "tca.Succ":[612,808], "tca.Fum":[560,762], "tca.Mal":[552,700],
    "tca.OAA":[585,672], "tr.viaxii":[230,520],
    "glx.Glyox":[645,728],
    // 脂肪酸/膜磷脂块（贴 AcCoA——脂肪酸合成的碳源就是乙酰CoA；消除长对角线）
    "fa.MalCoA":[402,575], "fa.FA":[402,640], "pl.PA":[402,700], "pl.PL":[438,748],
    // 发酵/溢流条（贴左膜·混合酸发酵模块;产物短跳穿膜分泌）
    "ferm.Lac":[262,790], "ferm.For":[262,850], "ferm.AcCoA":[352,790],
    "ferm.AcP":[352,850], "ferm.EtOH":[262,910], "ferm.Ac":[352,910],
    "ferm.Acald":[262,700],   // W11 乙醛(eut 裂解产物/发酵枢纽)——乙醇胺碳汇入 AcCoA 的接驳点
    // 氨基酸骨干代表支（Glu/Asp 族入口·asd 故事基因）
    "aa1.Glu":[770,590], "aa1.Gln":[770,645], "aa1.Asp":[835,590], "aa1.4pAsp":[835,645],
    "aa1.ASA":[835,700], "aa1.DAP":[775,700], "aa1.Lys":[775,755],
    // 辅酶·抗菌靶工具带（压缩代表：磺胺 folP / 磷酰胺霉素 dxr / 无氧载体 MQ）
    "cof.GTP":[628,510], "cof.DHF":[700,510], "cof.THF":[768,510],
    "cof.DXP":[628,560], "cof.MEcPP":[700,560],
    "cof.DHNA":[628,610], "cof.MQ":[700,610],
    // 壁·LPS 柱（压缩 glmS→murA→五肽 stub→LipidII→周质交联；lpxC/KDO 分支）
    // W8 解剖归位: 胞质合成段收在 y≤990(不压基因组面板 y1000+);MurJ/MsbA 翻转运体=内膜;
    //   PG/交联PG/LPS 三个周质节点放回周质带(IM x870 与 OM x890 之间,旧版 x940 画到细胞外=错)。
    "wall.F6P":[742,790], "wall.GlcN6P":[742,850], "wall.UDPGNAc":[742,915],
    "wall.MurNAc":[810,880], "wall.LipidII":[810,928],
    "wall.LipidA":[742,955], "wall.KDO":[688,990], "wall.KDOLipA":[768,990],
    "per.PG":[884,940], "wall.PGx":[884,905], "per.LPS":[884,985],
    // 基因组层（拟核带·左格核苷酸网格:R5P←PPP·PRPP 总入口·thyA=5-FU 靶;右格 SPI-1/2 岛详图见 _renderGenome）
    "nuc.R5P":[228,1052], "nuc.PRPP":[296,1052], "nuc.PUR":[364,1052],
    "nuc.PYR":[228,1112], "nuc.dNTP":[296,1112], "nuc.DNA":[364,1112],
    // 🩸 胞内生存带（沙门专属·crimson tint x186-872 y1156-1448）—— salmochelin / B12 / ⬡pdu
    "scv.Fe3":[215,1205], "scv.Sal4Fe":[305,1205], "scv.Sal4FeP":[385,1240], "scv.Sal4C":[385,1300],
    "scv.Fe2":[300,1345], "scv.FeEnt":[212,1300], "scv.Sal1":[212,1395], "scv.DHBS":[305,1418],
    "scv.Co2":[450,1228], "scv.Co2C":[505,1265], "scv.Cobyr":[452,1325], "scv.CobII":[520,1325],
    "scv.Cbl1":[450,1398], "scv.Cbl1P":[510,1368], "scv.Cbl1C":[570,1335], "scv.AdoCbl":[602,1295],
    "scv.Cbl2":[640,1330],   // W9 B12 补丁:cob(II)alamin(PPDD 辅酶周转释放 → CBL2RED 再活化回 Cbl1)
    "scv.PPD":[690,1200], "scv.PPDp":[690,1258], "scv.PPDc":[690,1318], "scv.PPAL":[750,1368],
    "scv.PropCoA":[815,1318], "scv.MC2":[815,1252], "scv.Succ2":[852,1212],
  };
  // 代谢物缩写标签（含分区中间体）
  const IC_NLAB = { Glc:"glucose",G6P:"G6P",F6P:"F6P",FBP:"FBP",G3P:"G3P",PG3:"3PG",PEP:"PEP",Pyr:"Pyr",
    "6PG":"6PG",Ru5P:"Ru5P",R5P:"R5P",E4P:"E4P",KDPG:"KDPG",Lac:"lactate",For:"formate",AcCoA:"acetyl-CoA",EtOH:"ethanol",AcP:"acetyl-P",Ac:"acetate",
    PRPP:"PRPP",PUR:"purines",PYR:"pyrimidines",DNA:"DNA/RNA",Cit:"citrate",ICit:"isocitrate",OAA:"OAA",aKG:"αKG",ScCoA:"succinyl-CoA",Succ:"Succinate",Fum:"fumarate",Mal:"malate",
    Glyox:"glyoxylate",GlcN6P:"GlcN6P",UDPGNAc:"UDP-GlcNAc",MurNAc:"UDP-MurNAc",LipidA:"lipid A",PG:"peptidoglycan",LPS:"LPS",MalCoA:"malonyl-CoA",FA:"fatty acids",
    MurBp:"MurNAc-lactyl",MurCp:"+L-Ala",MurDp:"+D-Glu",MurEp:"+mDAP",MurFp:"+D-Ala₂ (pentapeptide)",LipidI:"lipid I",LipidII:"lipid II",PGx:"cross-linked peptidoglycan",
    Glu:"Glu",Gln:"Gln",Pro:"Pro",Arg:"Arg",Asp:"Asp",Thr:"Thr",Lys:"Lys",Met:"Met",Ile:"Ile",Ala:"Ala",Leu:"Leu",Val:"Val",Ser:"Ser",Gly:"Gly",Cys:"Cys",
    Aro:"chorismate",Phe:"Phe",Tyr:"Tyr",Trp:"Trp",His:"His",Asn:"Asn",ASA:"aspartate semialdehyde",ActL:"acetolactate","4pAsp":"β-Asp-P",DAP:"mDAP",
    O2:"O₂", NH4:"NH₄⁺",
    Bio:"biotin", THF:"THF folate", DHF:"DHF", TPP:"TPP thiamine", Pan:"pantothenate·B5", CoA:"CoA",
    FMN:"FMN", RBF:"riboflavin·B2", PLP:"PLP·B6", NAD:"NAD·B3", Heme:"heme", UQ:"ubiquinone UQ", SAM:"SAM", GTP:"GTP·folate starting point",
    PA:"phosphatidate", PS:"PS phosphatidylserine", PE:"PE phosphatidylethanolamine", PL:"membrane phospholipids",
    KDOLipA:"KDO-lipid A", HSer:"homoserine", Lys2:"diaminopimelate→Lys final step", dNTP:"dNTP pool",
    // —— 2026-08-18 补全批 ——
    DXP:"DXP", MEcPP:"MEcPP", HMBPP:"HMBPP", DMPP:"DMPP·isoprenoid unit",
    ALA:"ALA·tetrapyrrole entry", PLP:"PLP·B6", QA:"quinolinate QA", PHB:"PHB·ring precursor",
    DAHP:"DAHP", SKM:"shikimate", SFP:"SFP", EPSP:"EPSP",
    GluSA:"glutamate semialdehyde", NAGPR:"N-acetylornithine", Orn:"ornithine",
    OAS:"O-acetylserine", Sulfide:"S²⁻·sulfur assimilation",
    GlcN1P:"GlcN-1P", KDO:"KDO",
    // —— 2026-08-19 补全批 E ——（⚠ 批 C 曾在此误加 Cit:"瓜氨酸"/ASArc 重复键——JS 对象字面量后者覆盖前者，
    //    把 TCA 柠檬酸节点错标成"瓜氨酸"。arg 链不放中间体节点：瓜氨酸/精氨琥珀酸缩进 argF/argG tooltip）
    ACP:"ACP acyl carrier", KetoACP:"β-ketoacyl-ACP", eneACP:"enoyl-ACP",
    ThzP:"thiazole-P", HMPp:"HMP-PP·pyrimidine ring",
    GPP:"GPP geranyl-PP", FPP:"FPP farnesyl-PP", C55:"C55-UP·wall carrier",
    tGlu:"Glu-tRNA", DGlu:"D-Glu",
    DAla:"D-Ala", DADA:"D-Ala-D-Ala",
    // —— 2026-08-24 无氧呼吸辅件批 ——
    DHNA:"DHNA·naphthoquinone ring", MQ:"menaquinone MQ", Moco:"Moco",
    // —— W3 SCV 带缩写（annex 面板,行距 34px 用紧凑标签）——
    Fe3:"Fe³⁺", Sal4Fe:"Fe-Sal4", Sal4FeP:"Fe-Sal4·p", Sal4C:"Sal4_c", Fe2:"Fe²⁺",
    Sal1:"Sal1", DHBS:"DHBS", FeEnt:"Fe-Ent",
    Co2:"Co²⁺", Co2C:"Co²⁺_c", Cobyr:"corrin A", CobII:"cob(II)inamide", Cbl1:"Cbl(I)", Cbl1P:"Cbl·p", Cbl1C:"Cbl_c", AdoCbl:"AdoCbl★", Cbl2:"Cbl(II)",
    PPD:"1,2-PD", PPDp:"12PPD·p", PPDc:"12PPD_c", PPAL:"propionaldehyde", PropCoA:"propionyl-CoA", MC2:"2-methylcitrate", Succ2:"→ succinate",
    // —— W3.5 肠道糖带 ——
    Malt:"maltodextrin", MaltP:"maltose·p", MaltC:"maltose_c", MQase:"glucose", MZase:"glucose",
    Gal:"galactose", GalP:"galactose·p", GalC:"galactose_c", GK:"Gal-1P",
    // —— W11 乙醇胺臂 ——
    Etha:"ethanolamine", EthaP:"ethanolamine·p", EthaC:"ethanolamine_c", Acald:"acetaldehyde" };

  // 胞质内直线边：{a,b,g:基因名,rid:reaction-id,m:通路} —— rid 既是 /api/map 通量键也是 KO 令牌
  const IC_EDGES = [
    // —— 共有核心·糖酵解骨架（细线；同构详见 E. coli 图）——
    { a:"gly.G6P", b:"gly.F6P", g:"pgi", rid:"PGI", m:"gly" },
    { a:"gly.F6P", b:"gly.FBP", g:"pfkA", rid:"PFK", m:"gly" },
    { a:"gly.FBP", b:"gly.G3P", g:"fbaB", rid:"FBA", m:"gly" },
    { a:"gly.G3P", b:"gly.PG3", g:"gapA", rid:"GAPD", m:"gly" },
    { a:"gly.PG3", b:"gly.PEP", g:"eno", rid:"ENO", m:"gly" },
    { a:"gly.PEP", b:"gly.Pyr", g:"pykF", rid:"PYK", m:"gly" },
    // 回补/转氨（有基因→KO 可点；bow 避开 AcCoA/Cit 枢纽）
    { a:"gly.PEP", b:"tca.OAA", g:"ppc", rid:"PPC", m:"gly", bow:-16 },   // 回补 PEP→OAA
    // PPP（氧化支产 NADPH + R5P 供核苷酸；非氧化支缩为 E4P 总线）
    { a:"gly.G6P", b:"ppp.6PG", g:"zwf", rid:"G6PDH2r", m:"ppp" },
    { a:"ppp.6PG", b:"ppp.Ru5P", g:"gnd", rid:"GND", m:"ppp" },
    { a:"ppp.Ru5P", b:"ppp.R5P", g:"rpiA", rid:"RPI", m:"ppp" },          // FLIP（BiGG 反写）
    // 芳香族代表支（aroG 承诺步在总线；莽草酸中游收缩，详见 E. coli 图）
    { a:"aa2.Aro", b:"aa2.Trp", g:"trpE", rid:"ANS", m:"aa2" },
    // TCA 环（8 步全环·通量心脏）
    { a:"tca.AcCoA", b:"tca.Cit", g:"gltA", rid:"CS", m:"tca" },
    { a:"tca.Cit", b:"tca.ICit", g:"acnA", rid:"ACONTa", m:"tca" },
    { a:"tca.ICit", b:"tca.aKG", g:"icdA", rid:"ICDHyr", m:"tca" },
    { a:"tca.aKG", b:"tca.ScCoA", g:"sucA", rid:"AKGDH", m:"tca" },
    { a:"tca.ScCoA", b:"tca.Succ", g:"sucC", rid:"SUCOAS", m:"tca" },
    { a:"tca.Succ", b:"tca.Fum", g:"sdhA", rid:"SUCDi", m:"tca" },
    { a:"tca.Fum", b:"tca.Mal", g:"fumA", rid:"FUM", m:"tca" },
    { a:"tca.Mal", b:"tca.OAA", g:"mdh", rid:"MDH", m:"tca" },
    { a:"tca.OAA", b:"tca.Cit", g:"", rid:"_icoaa", m:"tca" },             // 闭环（CS 同酶回补）
    // 乙醛酸支（乙酸/C₂ 源才启用）——环内弦：ICit→Glyox(环心)→Mal，绕过 TCA 脱羧
    { a:"tca.ICit", b:"glx.Glyox", g:"aceA", rid:"ICL", m:"glx" },
    { a:"glx.Glyox", b:"tca.Mal", g:"aceB", rid:"MALS", m:"glx" },
    // 发酵/溢流（无氧叙事：混合酸发酵=肠道厌氧表型）
    { a:"gly.Pyr", b:"ferm.Lac", g:"ldhA", rid:"LDH_D", m:"ferm" },
    { a:"gly.Pyr", b:"ferm.For", g:"pflB", rid:"PFL", m:"ferm" },
    { a:"ferm.AcCoA", b:"ferm.EtOH", g:"adhE", rid:"ALCD2x", m:"ferm" },
    { a:"ferm.AcCoA", b:"ferm.AcP", g:"pta", rid:"PTAr", m:"ferm" },
    { a:"ferm.AcP", b:"ferm.Ac", g:"ackA", rid:"ACKr", m:"ferm" },
    // 核苷酸压缩代表（PRPP 总入口 + 嘌呤/嘧啶承诺步 + thyA=5-FU 靶；中游扇收缩）
    { a:"nuc.R5P", b:"nuc.PRPP", g:"prsA", rid:"PRPPS", m:"nuc" },   // R5P←PPP(供给关联见 ppp.R5P 节点悬停)
    { a:"nuc.PRPP", b:"nuc.PUR", g:"purF", rid:"GLUPRT", m:"nuc" },
    { a:"nuc.PRPP", b:"nuc.PYR", g:"pyrB", rid:"ASPCT", m:"nuc" },
    { a:"nuc.PYR", b:"nuc.dNTP", g:"thyA", rid:"TMDS", m:"nuc", bow:14 },  // ★甲氧苄啶/5-FU 协同靶
    { a:"nuc.PUR", b:"nuc.dNTP", g:"", rid:"_icdna1", m:"nuc" },           // 嘌呤→dNTP（guaA/gmk 等收缩）
    { a:"nuc.dNTP", b:"nuc.DNA", g:"", rid:"_icdna2", m:"nuc" },
    // 氨基酸骨干代表（Glu 氮枢纽 + Asp 族·asd=ASA 唯一来源★故事基因；其余各族收缩）
    { a:"aa1.Glu", b:"aa1.Gln", g:"glnA", rid:"GLNS", m:"aa1" },
    { a:"aa1.Asp", b:"aa1.4pAsp", g:"thrA", rid:"ASPK", m:"aa1" },
    { a:"aa1.4pAsp", b:"aa1.ASA", g:"asd", rid:"ASAD", m:"aa1" },          // ★必需：Lys/Met/Thr+mDAP 唯一前体
    { a:"aa1.ASA", b:"aa1.DAP", g:"dapA", rid:"DHDPS", m:"aa1" },          // DAP 通路（细菌特有）
    { a:"aa1.DAP", b:"aa1.Lys", g:"lysA", rid:"DAPDC", m:"aa1" },          // mDAP 兼肽聚糖交联桥
    { a:"tca.OAA", b:"aa1.Asp", g:"aspC", rid:"ASPTA", m:"aa1", bow:22 },  // OAA→Asp（FLIP）
    // 壁·LPS 压缩柱（glmS/murA=磷霉素、lpxC=抗菌靶、kdsA、waaA 收尾；murB-F 中游收缩为 stub）
    { a:"wall.F6P", b:"wall.GlcN6P", g:"glmS", rid:"GF6PTA", m:"wall" },   // 氨基糖承诺步
    { a:"wall.UDPGNAc", b:"wall.MurNAc", g:"murA", rid:"UAGCVT", m:"wall" }, // 肽聚糖承诺步（磷霉素靶）
    { a:"wall.UDPGNAc", b:"wall.LipidA", g:"lpxC", rid:"UHGADA", m:"wall" }, // 脂质A 承诺步（抗菌靶）
    { a:"wall.KDO", b:"wall.KDOLipA", g:"kdsA", rid:"KDOPS", m:"wall" },   // KDO 起点（LPS 核心糖）
    { a:"wall.KDOLipA", b:"per.LPS", g:"kdtA", rid:"MOAT", m:"wall" },     // waaA·KDO-脂质A 连接→成熟 LPS
    { a:"wall.GlcN6P", b:"wall.UDPGNAc", g:"", rid:"_icw1", m:"wall" },    // glmM/glmU 收缩 stub
    { a:"wall.MurNAc", b:"wall.LipidII", g:"", rid:"_icw2", m:"wall" },    // murB-F 五肽装配收缩 stub
    // 脂肪酸/膜磷脂压缩代表（acc 羧化承诺 + fabB 延伸 + plsB 磷脂承诺；延伸环收缩）
    { a:"tca.AcCoA", b:"fa.MalCoA", g:"accA accD accB accC", rid:"ACCOAC", m:"fa", bow:20 },
    { a:"fa.MalCoA", b:"fa.FA", g:"fabB", rid:"3OAS140", m:"fa" },
    { a:"fa.FA", b:"pl.PA", g:"plsB", rid:"G3PAT120", m:"pl" },
    { a:"pl.PA", b:"pl.PL", g:"", rid:"_icpl1", m:"pl" },                  // PA→膜磷脂（cdsA/pssA/psd 收缩）
    // 辅酶·抗菌靶工具带（压缩代表：磺胺 folP★ / 磷酰胺霉素 dxr★ / 无氧电子载体 MQ menA/ubiE）
    { a:"cof.GTP", b:"cof.DHF", g:"folP", rid:"DHPS2", m:"cof" },          // ★磺胺类(SMX)经典靶
    { a:"cof.DXP", b:"cof.MEcPP", g:"dxr", rid:"DXPRIi", m:"cof" },        // ★磷酰胺霉素靶（MEP 第2步）
    { a:"cof.DHNA", b:"cof.MQ", g:"menA", rid:"DHNAOT4", m:"cof" },        // 甲萘醌 MQ 装配（Tor/FRD 承运）
    { a:"cof.DHNA", b:"cof.MQ", g:"ubiE", rid:"AMMQLT8", m:"cof", bow:14 },// MQ 末步甲基化
    // —— 🌀 W3.5 无氧呼吸第三臂：FRD 延胡索酸还原（frdABCD·MQ 醌醇,无氧 fum→succ 回补）——
    { a:"tca.Fum", b:"tca.Succ", g:"frdA frdB", rid:"FRD2", m:"ferm", bow:-18, sal:1 },
    // PTS 摄取（折线绕开肠道糖带节点；rid _ic 前缀=不可 KO 的结构指示，同旧总线语义）
    { a:"per.Glc", b:"gly.G6P", g:"ptsG", rid:"_icpts", via:"tr.viaxii" },
    // 肠道糖 stub（水解/激酶产物汇入糖酵解——结构线,带 gut 色调）
    { a:"gut.MQase", b:"gly.G6P", g:"", rid:"_icgutg6p1", m:"gut", dir:1 },
    { a:"gut.MZase", b:"gly.G6P", g:"", rid:"_icgutg6p2", m:"gut", dir:1 },
    { a:"gut.GK", b:"gly.G6P", g:"", rid:"_icgutg6p3", m:"gut", dir:1 },
    // —— 🧬 肠道糖入口带（沙门专属 m:"gut"·加粗）——
    { a:"gut.Malt", b:"gut.MaltP", g:"lamB", rid:"MALTtexi", m:"gut", sal:1 },          // 外膜 maltodextrin 通道
    { a:"gut.MaltP", b:"gut.MaltC", g:"malE malF malG malK", rid:"MALTabcpp", m:"gut", sal:1 },
    { a:"gut.MaltC", b:"gut.MQase", g:"", rid:"AMALT1", m:"gut", sal:1 },               // malQ 淀粉麦芽糖酶
    { a:"gut.MaltC", b:"gut.MZase", g:"", rid:"MLTG1", m:"gut", sal:1, bow:12 },        // malZ 葡糖苷酶
    { a:"gut.Gal", b:"gut.GalP", g:"", rid:"GALtex", m:"gut", sal:1 },                  // 孔蛋白扩散
    { a:"gut.GalP", b:"gut.GalC", g:"galP", rid:"GALt2pp", m:"gut", sal:1 },            // H⁺ 同向通透酶
    { a:"gut.GalC", b:"gut.GK", g:"", rid:"GALKr", m:"gut", sal:1 },                    // galK（Leloir 首步）
    // —— 🧬 W11 乙醇胺臂（eut·肠道磷脂水解产物,B12 依赖利用）——
    // 第四次同型假阴性更正(ttr→pdu→dms→eut):refs/README W8 曾记「eut 全模型家族缺」——
    // 实际 ETHAtex(ompF/ompC/phoE/ompN 扩散)+ETHAt2pp(eutH·STM2460)+ETHAAL(eutB·eutC
    // STM2457×2458)+EX_etha_e 都在(STM_v1_0/iNTS/Seif 三族同有),下游借 ACALD(eutE)/
    // PTAr(eutD)/ALCD2x(eutG)。真缺的是简化:底盘 ETHAAL 无辅酶计量(B12 补丁已补周转)
    // +无微室壳蛋白(eutJKLMN)+无 EutA 独立再活化酶(抽象进 CBL2RED 同池)。
    // 实测(W11, B12 补丁):etha 唯一 C 源 有氧 µ=0.32;无氧死(需电子受体——Price-Carter
    // 教科书故事),+NO₃⁻ 0.206 / +S₄O₆²⁻ 0.060 救活,TMAO/DMSO 不救;eutB/eutH KO 致死。
    { a:"gut.Etha", b:"gut.EthaP", g:"", rid:"ETHAtex", m:"gut", sal:1 },               // 孔蛋白扩散(ompF/ompC/phoE/ompN)
    { a:"gut.EthaP", b:"gut.EthaC", g:"eutH", rid:"ETHAt2pp", m:"gut", sal:1 },         // H⁺ 同向摄取(eutH)
    { a:"gut.EthaC", b:"ferm.Acald", g:"eutB eutC", rid:"ETHAAL", m:"gut", sal:1 },     // B12(AdoCbl)依赖氨裂解
    { a:"ferm.Acald", b:"ferm.AcCoA", g:"eutE adhE", rid:"ACALD", m:"ferm" },           // 乙醛→乙酰CoA(eutE 在 GPR;画向=BiGG 正向,FLIP 已摘)
    // —— 🩸 胞内生存带（沙门专属 m:"scv"·加粗；KO 可点）——
    // 铁争夺 salmochelin(iro)：宿主巨噬细胞挤铁(NRAMP1)→S4 载铁→TonB 摄取→ABC 入胞→iroD 放 Fe²⁺
    { a:"scv.Fe3", b:"scv.Sal4Fe", g:"", rid:"SALCHS4FEexs", m:"scv", sal:1 },
    { a:"scv.Sal4Fe", b:"scv.Sal4FeP", g:"iroN tonB", rid:"SALCHS4FEtonex", m:"scv", sal:1 },
    { a:"scv.Sal4FeP", b:"scv.Sal4C", g:"iroC", rid:"SALCHS4abcpp", m:"scv", sal:1 },
    { a:"scv.Sal4C", b:"scv.Fe2", g:"iroD", rid:"SALCHS4FER1", m:"scv", sal:1, bow:12 },
    { a:"scv.FeEnt", b:"scv.Fe2", g:"fes", rid:"FEENTERR2", m:"scv", sal:1, bow:-10 },  // 对照支：肠杆菌素 fes
    { a:"scv.Sal1", b:"scv.DHBS", g:"iroD", rid:"SALCHS1H", m:"scv", sal:1 },           // S1 降解支
    // 钴胺素 B12(btu/cbi/cob)：摄取→活化 与 钴→咕啉→晚期装配 两路汇于 AdoCbl(pdu 辅酶)
    { a:"scv.Co2", b:"scv.Co2C", g:"cbiM cbiN", rid:"COBALT2tpp_copy2", m:"scv", sal:1 },
    { a:"scv.Cobyr", b:"scv.CobII", g:"cbiA", rid:"COBNAD", m:"scv", sal:1 },
    { a:"scv.Cbl1", b:"scv.Cbl1P", g:"btuB tonB", rid:"CBL1tonex", m:"scv", sal:1 },
    { a:"scv.Cbl1P", b:"scv.Cbl1C", g:"btuC btuD btuF", rid:"CBL1abcpp", m:"scv", sal:1 },
    { a:"scv.Cbl1C", b:"scv.AdoCbl", g:"btuR", rid:"CBLAT", m:"scv", sal:1, bow:-12 },
    { a:"scv.CobII", b:"scv.AdoCbl", g:"cobS cobC", rid:"ADOCBLPS", m:"scv", sal:1, bow:12 },
    // W9 B12 补丁:PPDD 辅酶周转(1%/百次催化自杀失活)释放 cob(II)alamin;CBL2RED 再活化回 cob(I)。
    // 回收边同 rid="PPDD" → 随主边同灯;CBL2RED 可点 KO(关掉=辅酶单程票,SCV 下失 12-PD 臂)。
    { a:"scv.AdoCbl", b:"scv.Cbl2", g:"", rid:"PPDD", m:"scv", sal:1, bow:-14 },
    { a:"scv.Cbl2", b:"scv.Cbl1", g:"s0001", rid:"CBL2RED", m:"scv", sal:1, bow:10 },
    // 1,2-丙二醇(pdu)：菌群厌氧发酵产物→pduF→B12 依赖脱水→丙醛→丙酰CoA→2-甲基柠檬酸→琥珀酸
    { a:"scv.PPD", b:"scv.PPDp", g:"ompC ompF", rid:"12PPDStex", m:"scv", sal:1 },
    { a:"scv.PPDp", b:"scv.PPDc", g:"pduF", rid:"12PPDStpp", m:"scv", sal:1 },
    { a:"scv.PPDc", b:"scv.PPAL", g:"pduC pduD pduE", rid:"PPDD", m:"scv", sal:1 },
    { a:"scv.PPAL", b:"scv.PropCoA", g:"pduP", rid:"MMSAD2", m:"scv", sal:1 },
    { a:"scv.PropCoA", b:"scv.MC2", g:"prpC", rid:"MCITS", m:"scv", sal:1 },
  ];
  // 跨区总线 + 穿膜通道：g=基因则 rid=通量/KO 令牌，否则 _ic=结构连接（无粒子）。
  const IC_BUSES = [
    // —— 胞质内枢纽（共享代谢物）——
    { a:"ppp.E4P",  b:"aa2.Aro",  g:"", rid:"_icbe4p" },           // E4P → 芳香族
    { a:"gly.PEP",  b:"aa2.DAHP", g:"aroG", rid:"_icaro" },        // PEP+E4P → DAHP（aroG 承诺步）
    { a:"gly.F6P",  b:"wall.F6P", g:"", rid:"_icb3", dir:1 },      // F6P → 氨基糖
    { a:"gly.Pyr",  b:"tca.AcCoA",g:"aceEF-lpd", rid:"PDH" },      // 丙酮酸→乙酰CoA（PDH）
    { a:"tca.AcCoA",b:"ferm.AcCoA",g:"", rid:"_icb7", dir:1 },     // AcCoA → 发酵
    { a:"tca.aKG",  b:"aa1.Glu",  g:"gdhA",rid:"GLUDy" },          // αKG → Glu（氮同化总闸·FLIP）
    { a:"gly.G3P",  b:"cof.DXP",  g:"", rid:"_iccof2", dir:1 },    // G3P+Pyr → DXP（dxs 收缩 stub）
    { a:"cof.DHF",  b:"cof.THF",  g:"", rid:"_iccof1", dir:1 },    // folP→folC→THF 收尾 stub
    // —— 穿膜通道（标注载体）——
    { a:"ext.Glc",  b:"per.Glc",  g:"",    rid:"_icporin" },       // 孔蛋白 OmpF（OM 被动扩散）
    { a:"ferm.Ac",  b:"ext.Ac",   g:"",    rid:"_iceff_ac" },      // 乙酸通道（方向随 EX_ac_e 翻）
    { a:"ferm.Lac", b:"ext.Lac",  g:"",    rid:"_iceff_lac" },
    { a:"ferm.EtOH",b:"ext.EtOH", g:"",    rid:"_iceff_etoh" },
    { a:"ferm.For", b:"ext.For",  g:"",    rid:"_iceff_for" },
    { a:"aa1.DAP",  b:"wall.LipidII", g:"", rid:"_icdap" },        // mDAP → 肽聚糖五肽/交联桥
    { a:"wall.LipidII", b:"per.PG",  g:"",  rid:"_icmurj" },       // MurJ 翻转跨 IM
    { a:"per.PG",   b:"wall.PGx",  g:"mrcA",rid:"MPTG2" },         // PBP 转糖苷/转肽交联（β-内酰胺靶）
    { a:"wall.LipidA",b:"per.LPS", g:"",   rid:"_icmsba" },        // MsbA 翻转跨 IM
    { a:"scv.MC2", b:"scv.Succ2", g:"", rid:"_icscvprp", dir:1 },  // prpBCD 循环→琥珀酸（簇缩略）
  ];

  // 内膜 IM 嵌入的呼吸复合体（电子传递链 + ATP 合酶）—— 取代旧"悬浮电源轨"，画在 IM 上。
  // 2026-08-20 重排（O₂ 调控主题批）：rid 换成 pFBA 真实承运者——air 下 NADH16pp(实测 19.7)/CYTBO3_4pp(23.3)
  // 载流而 NADH5/CYTBDpp 恒 0（pFBA 把 PMF 全走 bo3+ATPase）。Cyo bo3=有氧主导氧化酶、Cyd bd=微氧
  // 高亲和备用（结构性保留，葡萄糖充足有氧下灰线是诚实显示）；ATPase 无氧反转(-1.6)是最大 O₂ 信号。
  const IC_RAILS = [
    { x:340, y:118, col:"#c0392b", lab:"NuoⅠ",    rid:"NADH16pp",   g:"nuoA-N",  sub:"NADH→QH₂·pumps 4H⁺" },
    { x:505, y:118, col:"#c0392b", lab:"Cyo",     rid:"CYTBO3_4pp", g:"cyoB", sub:"QH₂+O₂→H₂O·pumps H⁺" },
    { x:625, y:118, col:"#7a3b9c", lab:"Cyd",     rid:"CYTBDpp",    g:"cydA", sub:"QH₂+O₂→H₂O·microaerobic backup" },
    { x:755, y:118, col:"#b8860b", lab:"ATPase",  rid:"ATPS4rpp",   g:"atpA", sub:"H⁺↔ATP·reversible" },
  ];
  // 无氧交替电子受体（row2，主链下方）：Nar 硝酸盐还原（周质放 2H⁺·氧化还原环非构象泵·周质面反应；
  // 同酶醌型变体 MQ 型=NO3R2pp）；
  // Tor TMAO 还原（醌醇并联:1pp=mql8/2pp=DMQ,当前解 DMQ 支占优 9.94 vs 0.06;周质反应不泵 H⁺）；
  // Ttr 四硫酸盐还原（W8 新增臂：**ttrBCA 就在 STM_v1_0**——W3.5 曾误记"ttr 不在模型"，实测
  // TETDHpp1/2/3=STM1383-85 三条醌醇并联支 + EX_tet_e 都在；炎症肠道 ROS 氧化硫代硫酸产 S₄O₆²⁻
  // （Winter 2010），沙门特有受体（E. coli K12 无 ttr）→ 徽标用 teal=原砖红与 KO 红同色域,CVD 批换色。
  // 实测无氧+TtS µ 0.052→0.208；M9_SCV 场景默认携带 S₄O₆²⁻（12-PD 利用的天然耦联受体）。
  // W10: Dms DMSO 还原 = 第四臂。W9 曾记「DMSOR1/2 STM 缺、Seif/iNTS 有」——又是按 dms 基因标签
  // 搜索的假阴性（GPR 全用 STM 编号;STM0964-66=dmsABC 有正式名,另有三套未命名旁系同工）。
  // DMSOR1pp/2pp+DMSOtex+EX_dmso_e/dms_e 都在,三模型族同有。真承运 DMSOR2pp（DMQ 醌醇型,
  // DMQ 型支 9.94;1pp 型 mql8 支仅 0.06——1pp/2pp 同酶系醌型变体,FVA 等价(体检 BIO-1,
  // 不存在「真承运」rid）,周质反应不泵 H⁺,实测无氧 µ 0.052→0.161（=TMAO 档）。
  // 默认无受体供应=灰线（诚实）；点 NO₃⁻/TMAO/S₄O₆²⁻/DMSO 徽标 → map_state(ea=) 开 10mM 供应重解，
  // STM 实测：µ 从 0.052 恢复 0.359（Nar(Z)·ATPase -1.6→+24）/0.161（Tor·ATPase +4.7）/0.208（Ttr）/0.161（Dms）。
  // 醌型支通量一律以多支和判读（F7-13 起边本体 sty 同式;盒灯/馈线/粒子早已同式）
  const IC_EA = [
    { x:398, y:185, col:"#3a7ca5", lab:"Nar(Z)", rid:"NO3R2pp",  g:"narG", ea:"no3",  ion:"NO₃⁻→NO₂⁻", sub:"NO₃⁻→NO₂⁻·releases 2H⁺ to the periplasm" },   // 图示代表(pFBA 任一顶点;NO3R1pp/2pp 同酶系醌型变体,FVA 等价——体检 BIO-1
    { x:530, y:185, col:"#0e7c66", lab:"Ttr", rid:"TETDHpp1", g:"ttrBCA", ea:"tet", ion:"S₄O₆²⁻", sub:"S₄O₆²⁻→2S₂O₃²⁻·quinol type" },   // W8:TETDHpp1 图示代表(1/2/3=mql8/2dmmql8/q8h2 三醌型并联,FVA 等价);teal=原砖红与 KO 红同色域(CVD 门定值)
    { x:662, y:185, col:"#5a8f3a", lab:"Tor", rid:"TMAOR2pp", g:"torA", ea:"tmao", ion:"TMAO→TMA",   sub:"TMAO→TMA·periplasmic, no H⁺ pumping" },   // 同上:TMAOR1pp/2pp 同酶系醌型变体(FVA 等价),DMQ 型支(TMAOR2pp)通量占优
    { x:794, y:185, col:"#8a6d3b", lab:"Dms", rid:"DMSOR2pp", g:"dmsABC", ea:"dmso", ion:"DMSO→DMS", sub:"DMSO→DMS·DMQ quinol·no H⁺ pumping" },   // W10:DMSOR 系 DMQ 型支 9.94;1pp 型 0.06(同酶系醌型变体,FVA 等价)
  ];
  // F7-13(体检): EA 臂的同酶系醌型变体族(代表 rid → 全部支)。pFBA 退化备选可落任一支
  // (SCV/tet 下 TETDHpp3=10 而 pp1=0、乙酸+no3 时 NO3R1pp 载流)——盒灯/馈线/粒子早已按族
  // 求和判读,本批起边本体(loadCircuit→sty)与粒子 override 同式;KO 判定保持逐 rid。
  const EA_FAMILY = {
    NO3R2pp: ["NO3R1pp", "NO3R2pp"],
    TETDHpp1: ["TETDHpp1", "TETDHpp2", "TETDHpp3"],
    TMAOR2pp: ["TMAOR1pp", "TMAOR2pp"],
    DMSOR2pp: ["DMSOR1pp", "DMSOR2pp"],
  };

  // 离子泵 · 稳态转运体（右上 IM 直壁带 y240-540：避开被膜圆角，y230-1030 是直壁）。
  // 摄取/外排用真实交换通量 EX_* 驱动穿膜弧沿轨粒子 + 胞内游走消散动画。多为条件必需（Pi 必需 / Kdp 低 K⁺ 必需 / 铁载体=毒力）。
  // 2026-08-20 泵带疏散批：35px→50px 间距、带上移 y240-540（全部落在氨基酸区 y525+ 之上——
  // 腾空的直壁下半段 y535+ 右缘有 aa1.HSer/Lys2/Orn 链节点 x880-900，泵下移会撞，故向上疏散）。
  // 排序=活性优先：K⁺/Mg²⁺/Pi(M9 常载)在前，air 下零通量的 Fe³⁺(无氧才摄取)/Na⁺(稳态备用)殿后。
  const IC_ION = [
    { y:240, gene:"kdpA", rg:"kdpABC / trkH", rid:"EX_k_e",   col:"#3a7ca5", ion:"K⁺",     note:"K⁺ uptake: high-affinity Kdp ABC pump (required at low K⁺) / low-affinity TrkH; knockout is experimentally lethal under every condition (EX_k_e is the only K⁺ entry · either kdp or trk alone can carry the transport)" },
    { y:290, gene:"corA", rg:"corA / mgtA",   rid:"EX_mg2_e", col:"#3a7ca5", ion:"Mg²⁺",   note:"Mg²⁺ influx: CorA channel + MgtA P-type ATPase; knockout is experimentally lethal under every condition (the only Mg²⁺ entry)" },
    { y:340, gene:"pstA", rg:"pstSCAB",       rid:"EX_pi_e",  col:"#3a7ca5", ion:"Pi",     note:"phosphate ABC transport (essential: ATP/nucleotides/PG all need Pi); knockout is experimentally lethal under every condition" },
    { y:390, gene:"corA", rg:"ygiE / corA",   rid:"COBALT2tpp_copy1", col:"#5a8f3a", ion:"Zn²⁺", note:"Zn²⁺/Co²⁺ uptake (corA/ygiE · general cobalt/magnesium) — STM splits it into two copies; B12-specific supply runs through cbiMN, see the intracellular survival band (COBALT2tpp_copy2); knockout is experimentally viable (other metal-uptake channels exist · not the only entry)" },
    { y:440, gene:"fepA", rg:"fepA · tonB",   rid:"EX_fe3_e", col:"#c0392b", ion:"Fe³⁺",   note:"Fe³⁺-enterobactin siderophore uptake (outer-membrane TonB-dependent) · iron-limited survival/virulence; not used on M9 aerobically or anaerobically (iron enters via Fe²⁺ channels); trace flux in the SCV stress scenario — the only Fe³⁺ supply under host iron limitation; knockout in experiments: viable under routine conditions, lethal in the SCV scenario" },
    { y:490, gene:"nhaA", rg:"nhaA / nhaB",   rid:"EX_na1_e", col:"#8a6d3b", ion:"Na⁺/H⁺", note:"Na⁺/H⁺ antiporter · pH and Na⁺ homeostasis (M9 has no Na⁺ load · retained for structural completeness); knockout is experimentally viable (not the only Na⁺/H⁺ transport route)" },
    { y:540, gene:"yrbG", rg:"yrbG / chaA",   rid:"CAt6pp",  col:"#7a3b9c", ion:"Ca²⁺",   note:"Ca²⁺/Na⁺ cation antiporter (homeostasis · trace); knockout is experimentally lethal under every condition (the only Ca²⁺ entry)" },
  ];
  // 离子内流坐标（右上：IM x866 桶 → 穿膜弧 x922→x874 向左入胞质；游走粒子从 x848 喷出）
  const ION_BARREL_X = 866, ION_SPAWN_X = 848;   // 游走粒子从穿膜弧胞质尖端喷出(W3.5 IM x870)

  // DESC 里缺的酶名释义（IC 专用，合并进 tooltip）
  const IC_DESC = {
    gnd:["6-phosphogluconate dehydrogenase","6PG → Ru5P","PPP oxidative branch; yields NADPH"],
    rpe:["pentose-phosphate epimerase","Ru5P ⇌ R5P","PPP non-oxidative branch"],
    "rpiA/B":["ribose-phosphate isomerase (isozymes)","Ru5P ⇌ R5P","PPP; the rpiA/rpiB isozymes back each other up; builds nucleotide/aromatic precursors"],
    tktA:["transketolase","C5+C5 ⇌ C3+C7","PPP non-oxidative carbon rearrangement; back to F6P/G3P"],
    talA:["transaldolase","C5+C3 ⇌ C6+C3","PPP non-oxidative; back to F6P"],
    ppsA:["PEP synthetase","Pyr → PEP","gluconeogenesis (consumes ATP)"],
    ppc:["PEP carboxylase","PEP → OAA","anaplerosis: replenishes TCA oxaloacetate"],
    maeA:["malic enzyme","Mal → Pyr + CO₂","anaplerosis / NADPH production"],
    accABCD:["acetyl-CoA carboxylase complex","AcCoA + CO₂ + ATP → malonyl-CoA","committed step of fatty-acid synthesis (accA/B/C/D four subunits: biotin carboxylation + transfer)"],
    // —— 复合边标签逐 token 回退键（S1b 遗留补齐·三边此前悬停只有占位）——与 DESC 无同键（已核 sal_core.js DESC 表）
    accA:["acetyl-CoA carboxylase complex (accA/accD/accB/accC)","AcCoA + HCO₃⁻ + ATP → malonyl-CoA + ADP","GPR=and (loss of any subunit inactivates the complex · biotin carboxylase + transferase domains) — committed step of fatty-acid synthesis; glucose 0.73 / SCV 0.35 (STM measured)"],
    ompC:["outer-membrane porin OmpC (ompF/phoE/ompN isozymes)","1,2-propanediol outer-membrane diffusion e ⇌ p","GPR=or (any one of the four porins can carry the transport) — measured 3.38 for the first 1,2-PD uptake hop in the SCV scenario; routine M9 has no substrate = 0 (grey means zero flux only, not a missing reaction)"],
    "aceEF-lpd":["pyruvate dehydrogenase complex PDH (aceE/aceF/lpdA)","Pyr + CoA + NAD⁺ → AcCoA + CO₂ + NADH","GPR=and (E1/E2/E3 — loss of any subunit inactivates the complex) — the gateway from glycolysis into TCA; glucose 4.40 / SCV 10.36 (STM measured)"],
    pyrF:["orotidine-5'-phosphate decarboxylase","→ UMP","pyrimidine synthesis"],
    proA:["glutamate kinase","Glu → Glu-γ-P","proline synthesis"],
    thrC:["threonine synthase","phosphohomoserine → Thr","last step of threonine synthesis"],
    ptsG:["PTS glucose permease IICB^Glc","extracellular Glc → intracellular G6P","group transfer: phosphorylated while crossing the inner membrane (PEP donates the phosphate)"],
    murA:["UDP-GlcNAc enolpyruvyl transferase","UDP-GlcNAc → UDP-MurNAc","committed step of peptidoglycan synthesis (fosfomycin target)"],
    lpxC:["lipid A deacetylase","UDP-GlcNAc → lipid A","committed step of LPS/lipid A (antibacterial target)"],
    "nuoA-N":["NADH dehydrogenase I (Complex I)","NADH + Q + 4H⁺(cytosol) → NAD⁺ + QH₂ + 4H⁺(periplasm)","oxidizes NADH and pumps 4H⁺ to build the proton-motive force (nuoA-N, 14 subunits · real flux 19.7 under air · STM_v1_0 pFBA)"],
    // atpA 不设 IC_DESC 条目:悬停走 sal_core.DESC.atpA(已并入 STM 实测通量口径),旧「+70/-6」过期数字的死条目已删(查表 DESC 优先,本表条目本就不可达)
    asd:["aspartate semialdehyde dehydrogenase","β-aspartyl phosphate → aspartate semialdehyde(ASA)","★ essential: ASA is the sole precursor of Lys/Met/Thr/Ile + cell-wall mDAP — no bypass exists"],
    lysA:["diaminopimelate decarboxylase","mDAP → Lys","last step of the DAP pathway; mDAP doubles as the peptidoglycan cross-bridge (shared with the cell wall)"],
    murB:["UDP-MurNAc dehydrogenase","UDP-MurNAc enol form → UDP-MurNAc","essential step of cytosolic peptidoglycan assembly"],
    murC:["UDP-MurNAc-L-alanine ligase","+ L-Ala","amino acids added onto peptidoglycan one by one (D-cycloserine hits it indirectly via ddl/alr)"],
    murD:["UDP-MurNAc-L-Ala-D-Glu ligase","+ D-Glu","peptidoglycan assembly (murI supplies D-Glu)"],
    murF:["UDP-MurNAc-pentapeptide synthetase","+ D-Ala-D-Ala","last step of the peptidoglycan pentapeptide · essential"],
    mraY:["phospho-MurNAc-pentapeptide transferase","MurNAc-pentapeptide → lipid I (anchored on C55-PP)","essential step anchoring peptidoglycan in the membrane"],
    murG:["GlcNAc transferase","lipid I → lipid II","last cytosolic step of peptidoglycan · essential"],
    mrcA:["PBP1b transglycosylase/transpeptidase","lipid II → cross-linked peptidoglycan","periplasmic cross-linking · target of the β-lactams (penicillins/cephalosporins)"],
    // —— 补全批次（2026-08-15）：辅酶/维生素 + LPS 后段 + FA/磷脂 + aa/nuc 必需中间步 ——
    kdsB:["CMP-KDO synthase","KDO → CMP-KDO","essential step of LPS core-sugar loading (kdsA makes KDO upstream)"],
    waaA:["KDO-lipid A ligase (glycosyltransferase)","KDO-lipid A + core oligosaccharide → mature LPS","essential for LPS outer-membrane assembly (lptA-F shuttles LPS to the OM outer leaflet)"],
    fabG:["β-ketoacyl-ACP reductase","β-ketoacyl-ACP → β-hydroxyacyl-ACP","reduction step of the fatty-acid elongation loop · essential (fabH/fabI/fabZ/acpP are folded into the same loop)"],
    bioB:["biotin synthase","dethiobiotin → biotin","★ essential: the carboxyl carrier of fatty-acid synthesis; an iron-sulfur enzyme (bioA/bioF/bioC upstream)"],
    folC:["dihydrofolate synthase (folylpolyglutamate synthase)","DHF → THF / folylpolyglutamate","★ essential: one-carbon carrier; sulfonamides (folP)/trimethoprim (folA) attack exactly this pathway"],
    folE:["GTP cyclohydrolase I","GTP → dihydroneopterin triphosphate","start of the folate pathway (the first segment of B9); opens by ring-cleaving GTP"],
    folP:["dihydropteroate synthase","PABA + purine → dihydropteroate","classic target of the sulfonamides — competitive inhibition by a PABA (p-aminobenzoic acid) analogue; SMX"],
    panB:["ketopantoate hydroxymethyltransferase","valine → ketopantoate","first step of the pantothenate (B5) branch — the CoA backbone starts piling up here"],
    coaD:["phosphopantetheine transferase","4'-phosphopantothenate + cysteine → dephospho-CoA","late segment of CoA synthesis; coaE does the final phosphorylation to CoA"],
    ribA:["GTP cyclohydrolase II / riboflavin synthase","GTP → dioxytetrahydropterin + riboflavin","start of and rate-limiter for riboflavin (B2); a bifunctional enzyme (ribC/ribF hand on to FMN/FAD)"],
    nadC:["nicotinate-nucleotide adenylyltransferase","NaMN → NaAD","the common step where NAD converges from the niacin and tryptophan routes (nadD finishes the amidation)"],
    hemB:["porphobilinogen synthase","2×δ-aminolevulinate → porphobilinogen","porphyrin ring polymerization — shared by heme/chlorophyll/B12; a classic lead-poisoning target (inhibits ALA dehydration)"],
    ispB:["octaprenyl-diphosphate synthase","FPP + 5×IPP → octaprenyl-PP","ubiquinone UQ side-chain elongase (the tail of the respiratory-chain electron carrier); also supplies the cell-wall C55 carrier"],
    thiE:["TPP synthase","HMP-PP + Thz-P → TPP","★ essential: cofactor of the pyruvate/αKG dehydrogenases (thiC/thiG/thiH assemble the two rings upstream)"],
    coaA:["pantothenate kinase","pantothenate → 4'-phosphopantothenate","★ essential: entry of CoA synthesis (panB/panC/panD make pantothenate, coaD/coaE finish) — a lipid-lowering drug target"],
    ribF:["riboflavin kinase","riboflavin → FMN","★ essential: FMN/FAD are the prosthetic groups of the respiratory chain/dehydrogenases (ribA/ribC make riboflavin upstream)"],
    nadD:["NaMN adenylyltransferase","NaMN → NaAD","★ essential: final segment of the main NAD route (nadC feeds in · nadE amidates to NAD); the central reducing-power carrier"],
    hemA:["glutamyl-tRNA reductase","Glu-tRNA → glutamate-1-semialdehyde","★ essential: start of heme/tetrapyrroles — prosthetic groups of respiratory-chain Cyd and catalase (hemB/hemH downstream)"],
    dxs:["1-deoxy-D-xylulose-5-phosphate synthase","Pyr + G3P → DXP","★ essential: entry of the isoprenoid MEP pathway → ubiquinone UQ (respiratory-chain electron carrier) + the cell-wall C55 carrier"],
    metK:["SAM synthetase","Met + ATP → SAM","★ essential: the universal methyl donor of every cellular methylation reaction (the one-carbon hub)"],
    plsB:["glycerol-3-phosphate acyltransferase","G3P + acyl-ACP → lyso-phosphatidate","committed step of membrane phospholipid synthesis · essential (cdsA makes CDP-diacylglycerol)"],
    pssA:["CDP-diacylglycerol-serine transferase","CDP-DAG + Ser → PS","★ essential: phosphatidylserine — the main PS→PE route"],
    psd:["phosphatidylserine decarboxylase","PS → PE","★ essential: PE is the most abundant phospholipid of the E. coli inner membrane (~75%)"],
    thrB:["homoserine kinase","homoserine → phosphohomoserine","★ essential: intermediate step of Thr/Met synthesis (thrC finishes to Thr)"],
    dapB:["dihydrodipicolinate reductase","DHDP → tetrahydrodipicolinate","★ essential: mid-section of the DAP pathway (the adjacent dapD/dapE/dapF steps)"],
    ilvD:["dihydroxy-acid dehydratase","dihydroxy acid → keto-acid precursor","★ essential: Val/Leu synthesis (ilvE finishes by transamination); a herbicide-target family"],
    guaA:["GMP synthetase","XMP → GMP","★ essential: G for DNA/RNA/signalling molecules (ppGpp)"],
    pyrC:["dihydroorotase","carbamoylaspartate → dihydroorotate","★ essential: the pyrimidine ring-closure step"],
    pyrG:["CTP synthetase","UTP → CTP","★ essential: RNA and the membrane-phospholipid head groups (CDP-DAG) both depend on CTP"],
    thyA:["thymidylate synthase","dUMP → dTMP","★ essential: the T of DNA can only come from this step (a synergy target of 5-fluorouracil/trimethoprim)"],
    tmk:["thymidylate kinase","dTMP → dTDP","★ essential: the phosphorylation cascade of DNA precursors"],
    // —— 补全批次（2026-08-18）：A 档药物靶点区 + 辅酶上游 + 氨基酸中游 + 壁合成中游 ——
    dxr:["DXP reductoisomerase","DXP → MEP","★ essential · direct target of fosmidomycin — step 2 of the MEP pathway, absent in humans → selective antibacterial action"],
    ispD:["MEP cytidylyltransferase","MEP → CDP-ME","★ essential: MEP mid-section (isoprenoids → UQ/cell-wall C55)"],
    ispE:["CDP-ME kinase","CDP-ME → CDP-ME2P","★ essential: MEP mid-section phosphorylation"],
    ispF:["MEcPP cyclase (dehydratase step)","MEcPP → MEcPP cyclization","★ essential: MEP mid-section · [Zn]-dependent"],
    ispG:["MEcPP reductase","MEcPP → HMBPP","★ essential: a [4Fe-4S] iron-sulfur enzyme · late MEP"],
    ispH:["HMBPP reductase","HMBPP → IPP/DMAPP","★ essential: last step of MEP · yields the isoprene units (ispB takes over)"],
    aroB:["3-dehydroquinate synthase","DAHP → shikimate","★ essential: step 2 of the shikimate trunk (the whole aroA-D trunk is essential)"],
    aroC:["chorismate synthase","EPSP → chorismate","★ essential: chorismate = the grand branch point of Phe/Tyr/Trp/PABA"],
    aroD:["shikimate dehydrogenase","shikimate → SFP","★ essential: mid-section of the shikimate trunk (NADPH-dependent)"],
    aroA:["EPSP synthase","SFP + PEP → EPSP","★ essential: the glyphosate target family — competitive inhibition of EPSPS"],
    ftsI:["PBP3 transpeptidase (penicillin-binding protein 3)","lipid II pentapeptide cross-linking","★ essential: septal peptidoglycan synthesis · the molecular target of penicillin/ampicillin (β-lactams)"],
    mrdA:["PBP2 transpeptidase (penicillin-binding protein 2)","side-wall cross-linking","★ essential: cross-links the wall during elongation · maintains the rod shape · an ampicillin target"],
    panC:["pantothenate synthetase","β-alanine+pantoate → pantothenate","★ essential: pantothenate (B5) = the CoA backbone"],
    dfp:["phosphopantothenoylcysteine decarboxylase","phosphopantetheine → dephospho-CoA","★ essential · bifunctional enzyme: two mid-route steps of CoA synthesis"],
    coaE:["dephospho-CoA kinase","dephospho-CoA → CoA","★ essential: the final phosphorylation of CoA synthesis"],
    ribD:["riboflavin deaminase/reductase","DHPBI → lumazine","★ essential: early remodeling of the B2 ring (bifunctional)"],
    ribB:["3,4-dihydroxybutanone phosphate synthase","starts the riboflavin oxazole ring","★ essential: source of the B2 oxazole ring"],
    ribE:["riboflavin synthase","2×lumazine → riboflavin","★ essential: the final B2 condensation"],
    ribC:["riboflavin kinase/FAD synthetase","riboflavin→FMN / FMN→FAD","★ essential: FMN/FAD bifunctional (respiratory-chain prosthetic groups)"],
    nadB:["aspartate oxidase","Asp → quinolinate(QA)","★ essential: first step of de novo NAD synthesis ([FAD])"],
    nadA:["quinolinate synthetase","QA → quinolinate ring","★ essential: [4Fe-4S] · closes the NAD pyridine ring"],
    nadK:["NAD kinase","NAD → NADP","★ essential: the NADPH pool (biosynthetic reducing power)"],
    ubiA:["p-hydroxybenzoate prenyltransferase","PHB + octaprenyl-PP → start of the UQ ring","★ essential: assembles the ubiquinone UQ ring"],
    ubiD:["octaprenyl decarboxylase","UQ ring decarboxylation maturation","★ essential: the last modification of the UQ ring"],
    pdxA:["4-phosphohydroxythreonine dehydrogenase","4P-HTP → PLP branch","★ essential: PLP (B6) synthesis branch 1"],
    pdxJ:["PLP synthase","PLP ring closure","★ essential: PLP = the cofactor of every transaminase (the glyA/ilvE/cysK families all depend on it)"],
    folB:["dihydroneopterin aldolase","neopterin → hydroxymethylpterin","★ essential: early folate branch (after folE)"],
    folK:["hydroxymethylpterin pyrophosphokinase","loads H2MPT-PP","★ essential: folate mid-section · the substrate of folP"],
    pabA:["PABA synthase II (glutamine amidotransferase)","chorismate → PABA","★ essential: PABA = the folate precursor — the exact substrate site the sulfonamides (SMX) compete for"],
    bioC:["malonyl-CoA methyltransferase","malonyl-CoA → starts the methyl ester","★ essential: biotin starts out by borrowing a carbon from the fatty-acid synthase"],
    bioH:["esterase bioH","hydrolyzes the methyl ester to release the chain","★ essential: early release step of the bio chain"],
    bioF:["KAPA synthase (PLP-dependent)","starts 7-KAPA","★ essential: start of the biotin thiophene ring"],
    bioA:["SAM-dependent transaminase","KAPA → DAPA","★ essential: transamination of the biotin seven-carbon chain"],
    bioD:["dethiobiotin synthase","DAPA → DTB","★ essential: the penultimate step before dethiobiotin"],
    thiC:["HMP-phosphate synthase","AIR → HMP-phosphate","★ essential: a [4Fe-4S] · SAM radical enzyme — starts the thiazole ring"],
    thiD:["HMP kinase","HMP → HMP-PP","★ essential: the thiazole phosphorylation hand-off in TPP assembly"],
    hemL:["glutamate semialdehyde aminotransferase","GSA → ALA","★ essential: the heme C5 branch"],
    hemC:["porphobilinogen deaminase","4×PBG → hydroxymethylbilane","★ essential: porphyrin polymerization · a classic lead-poisoning target (ALA dehydratase inhibition)"],
    hemD:["uroporphyrinogen III synthase","HMB → uroporphyrinogen III","★ essential: tetrapyrrole ring closure"],
    hemE:["uroporphyrinogen decarboxylase","uroporphyrinogen III → coproporphyrinogen III","★ essential: the porphyrin modification chain"],
    hemG:["protoporphyrinogen oxidase","coproporphyrinogen → protoporphyrin IX","★ essential: the last step before hemH inserts iron"],
    argB:["N-acetylglutamate kinase","NAG → NAG-phosphate","★ essential: step 2 of the arginine pool (feedback-inhibited by Arg)"],
    argC:["N-acetylglutamate semialdehyde reductase","NAGP → NAGSA","★ essential: mid-section of the arg pool (NADPH)"],
    argF:["ornithine carbamoyltransferase","Orn + carbamoyl phosphate → citrulline","★ essential: the argF/argI isozymes — the core step of the urea cycle"],
    argG:["argininosuccinate synthetase","citrulline + Asp → argininosuccinate","★ essential: step 1 of the final Arg segment"],
    argH:["argininosuccinate lyase","argininosuccinate → Arg","★ essential: last step of Arg · releases fumarate back into TCA"],
    proB:["glutamate-5-kinase","Glu → Glu-5-P","★ essential: step 1 of the Pro pool (in series with proA · feedback-inhibited by Pro)"],
    proC:["pyrroline-5-carboxylate reductase","P5C → Pro","★ essential: the last step of Pro"],
    hisA:["phosphoribosylaminoimidazole carboxylase/isomerase","ProFAR → PRFAR","★ essential: a classic (βα)₈-barrel enzyme · mid-stream His"],
    hisF:["imidazole glycerol phosphate synthase cyclase subunit","PRFAR → IGP + AICAR","★ essential: the hisF/hisH complex · the AICAR by-product flows back into purines"],
    hisB:["imidazole glycerol phosphate dehydratase","IGP → IAP","★ essential · bifunctional (also histidinol-phosphatase activity)"],
    hisC:["histidinol-phosphate transaminase","IAP → histidinol-P","★ essential: PLP-dependent"],
    hisD:["histidinol dehydrogenase","histidinol → His","★ essential: the last step of His (NAD⁺)"],
    purD:["glycinamide ribonucleotide synthetase","PRA + Gly → GAR","★ essential: step 2 of the purine ring · glycine incorporation"],
    purL:["formylglycinamide ribonucleotide amidotransferase","FGAM amidation","★ essential: source of the purine-ring N3 · the glutamine amide"],
    purM:["aminoimidazole ribonucleotide synthetase","FGAM → AIR","★ essential: imidazole ring closure"],
    purE:["aminoimidazole ribonucleotide carboxylase","AIR → CAIR","★ essential: purE/purK act together (CO₂ incorporation)"],
    purC:["succinylaminoimidazole ribonucleotide synthetase","CAIR + Asp → SAICAR","★ essential: aspartate incorporation into the purine ring"],
    purH:["IMP cyclohydrolase (bifunctional)","AICAR → FAICAR → IMP","★ essential: final segment of the main purine route · one-carbon incorporation"],
    purB:["adenylosuccinate lyase","SAMP → AMP","★ essential: the last step of the AMP branch (fumarate release)"],
    purA:["adenylosuccinate synthetase","IMP + Asp → SAMP","★ essential: entry of the AMP branch (GTP-powered)"],
    trpD:["anthranilate phosphoribosyltransferase","Anth + PRPP → PRA","★ essential: step 2 of the Trp pool"],
    trpC:["indole-3-glycerol phosphate synthase","PRA → IGP","★ essential: builds the indole ring"],
    trpA:["tryptophan synthase α subunit","IGP → indole + GAP","★ essential: the α/β subunit channel · indole is handed across"],
    trpB:["tryptophan synthase β subunit","indole + Ser → Trp","★ essential: PLP-dependent · β-site condensation"],
    cysN:["ATP sulfurylase","SO₄²⁻ + ATP → APS","★ essential: the entry of sulfate assimilation (cysN/cysD · consumes ATP)"],
    cysC:["adenylyl-sulfate kinase","APS → PAPS","★ essential: step 2 of sulfate activation"],
    cysH:["PAPS reductase","PAPS → sulfite","★ essential: mid-section of the sulfur-reduction chain"],
    cysI:["sulfite reductase","SO₃²⁻ → S²⁻","★ essential: the cysI/cysJ · [4Fe-4S] SiR complex"],
    cysK:["cysteine synthase A","OAS + S²⁻ → Cys","★ essential: PLP-dependent · the last step of sulfur assimilation"],
    cysE:["serine acetyltransferase","Ser → OAS","★ essential: entry of the Cys branch · feedback-inhibited by Cys"],
    leuC:["isopropylmalate isomerase","2IPPm → 3IPPm","★ essential: the leuC/leuD complex · mid-section of Leu"],
    metB:["cystathionine γ-synthase","homoserine + Cys → cystathionine","★ essential: the transsulfuration step of the Met pathway"],
    metF:["5,10-methylene-THF reductase","CH₂=THF → CH₃-THF","★ essential: the Met methyl-donor step (NADH)"],
    pyrE:["orotate phosphoribosyltransferase","orotate + PRPP → OMP","★ essential: mid-section of the main pyrimidine route (the step before pyrF)"],
    dapD:["succinyltransferase","THDPA → N-succinyl-DAP","★ essential: the succinylated detour of the DAP mid-section"],
    dapE:["N-succinyl-DAP desuccinylase","NSDAP → L-DAP","★ essential: DAP mid-section"],
    dapF:["DAP epimerase","L-DAP → meso-DAP","★ essential: meso-DAP = the peptidoglycan cross-bridge + a Lys precursor"],
    glmM:["phosphoglucosamine mutase","GlcN6P → GlcN1P","★ essential: the amino-sugar backbone of wall/LPS (a PGAM homologue)"],
    glmU:["bifunctional acetyltransferase/uridylyltransferase","GlcN1P → UDP-GlcNAc","★ essential: makes the grand branch-point molecule of wall/LPS"],
    lpxA:["UDP-N-acetylglucosamine acyltransferase","UDP-GlcNAc → lipid A, step 1","★ essential: the start of LPS · β-hydroxymyristoyl loading"],
    lpxD:["UDP-3-O-acyltransferase","adds the third fatty-acyl chain","★ essential: assembles the lipid A acyl chains"],
    lpxH:["UDP-2,3-diacylglucosamine hydrolase","→ lipid X / disaccharide phosphate","★ essential: trims the lipid A skeleton"],
    lpxB:["lipid A disaccharide synthase","lipid X + UDP-diacyl → lipid IVA","★ essential: condenses the disaccharide backbone"],
    lpxK:["lipid IVA kinase","lipid IVA → 4'-P","★ essential: the phosphorylation before KDO loading"],
    kdsA:["KDO-8-phosphate synthase","PEP + arabinose-5P → KDO-8P","★ essential: the start of KDO (the LPS core sugar)"],
    kdsC:["KDO-8-phosphate phosphatase","KDO-8P → KDO","★ essential: releases the finished KDO"],
    cdsA:["phosphatidate cytidylyltransferase","PA → CDP-DAG","★ essential: CDP-DAG = the shared precursor of PS/PG/cardiolipin"],
    // —— 补全批次（2026-08-19）：26 个未上图必需基因 ——
    fabH:["β-ketoacyl-ACP synthase III","acetyl-CoA + malonyl-ACP → initial condensation","★ essential: first step of the fatty-acid elongation loop — the 3-carbon starter unit"],
    fabD:["malonyl-CoA-ACP transacylase","MalCoA → malACP","★ essential: the loading step of every elongation round"],
    fabZ:["β-hydroxyacyl-ACP dehydratase","β-hydroxyacyl-ACP → enoyl-ACP","★ essential: the dehydration step of the elongation loop"],
    fabI:["enoyl-ACP reductase","enoyl-ACP → saturated acyl-ACP","★ essential · direct target of triclosan — the reduction round of every elongation loop"],
    acpP:["acyl carrier protein ACP","the universal carrier of acyl chains","★ essential: the whole elongation loop + lipid A acylation all hang off ACP’s phosphopantetheine arm"],
    plsC:["1-acyl-GP acyltransferase","lyso-PA + acyl-ACP → PA","★ essential: the finishing step of phosphatidic acid (PA)"],
    thiF:["thiamine thiazole sulfur-carrier activating enzyme","thiS-AMP + S → thiS-SH","★ essential: sulfur insertion into the thiazole ring (thiF/G/H/I/S share one reaction)"],
    thiG:["thiazole synthase","tyrosine cleavage + cyclization","★ essential: builds the thiazole-ring carbon skeleton"],
    thiH:["thiazole radical lyase","tyrosine Cα–Cβ cleavage","★ essential: a [4Fe-4S] SAM radical enzyme"],
    thiI:["sulfurtransferase","sulfide → ThiS sulfur carrier","★ essential: also serves tRNA sulfur modification (resistance crosstalk with the ermC family)"],
    thiS:["sulfur carrier protein","thiS-COOH → thiS-AMP","★ essential: a ubiquitin-like fold (the sulfur shuttle)"],
    thiL:["thiamine monophosphate kinase","ThMP → TPP","★ essential: the final phosphorylation to finished TPP"],
    ispA:["geranyl/farnesyl transferase","IPP + DMAPP → GPP → FPP","★ essential: extends the isoprene chain — the UQ side chain + the front end of the C55 wall carrier"],
    ispU:["undecaprenyl-diphosphate synthase","FPP + 8×IPP → C55-UP","★ essential: C55-UP = the membrane-anchor carrier of peptidoglycan lipid I/II (mraY’s substrate)"],
    mtn:["5'-methylthioadenosine nucleosidase (MTAN)","SAH + H₂O → adenine + S-ribosylhomocysteine (SRH)","★ essential: SAM-cycle recycling — the true by-product of methylation is SAH and this enzyme cleaves it; MTA comes separately from polyamine synthesis (a speE by-product) and is ring-opened by the same enzyme’s MTAN reaction (STM0207 shares the load)"],
    luxS:["S-ribosylhomocysteine lyase","SRH → homocysteine (HCys) + DPD (AI-2 precursor)","★ essential: recycles homocysteine to refill Met while also making the AI-2 quorum-sensing signal (bifunctional)"],
    gltX:["glutamyl-tRNA synthetase","Glu + tRNA → Glu-tRNA","★ essential: loads the substrate for heme’s hemA (Glu-tRNA is the true starting point of the tetrapyrroles)"],
    murI:["glutamate racemase","L-Glu → D-Glu","★ essential: the only source of D-form glutamate for peptidoglycan (MurD’s substrate)"],
    cysG:["siroheme synthase","SAM → siroheme","★ essential: siroheme = the sulfite-reductase prosthetic group + a branch of heme synthesis (three methylation steps)"],
    cysQ:["3'-phosphoadenosine-phosphate phosphatase","PAP → AMP","★ essential: detoxifies the PAPS cycle (clears the sulfate-assimilation by-products)"],
    argE:["N-acetylornithinase","N-acetylornithine → ornithine","★ essential: the finishing of the arginine pool (the acetyl group comes off)"],
    panD:["aspartate-1-decarboxylase","Asp → β-alanine","★ essential: β-alanine = half of the pantothenate (CoA) backbone"],
    iscS:["cysteine desulfurase","Cys → Ala + S(persulfide)","★ essential: the sulfur donor for all cellular Fe-S cluster assembly (the respiratory-chain complexes and THZPSN3 both depend on it)"],
    yrbG:["Ca²⁺/Na⁺ antiporter","Ca²⁺ ⇄ Na⁺ across the membrane","★ essential: cation homeostasis (the CaCA cation-antiporter family)"],
    // —— 2026-08-19 接错 rid 修正批（4 个此前只写在别人边标签上的必需基因归位）——
    hisI:["phosphoribosyl-ATP pyrophosphohydrolase","PRATP → PR-AMP","★ essential: step 2 of His (after the hisG commitment step)"],
    leuB:["isopropylmalate dehydrogenase","2-IPP → 3-IPP","★ essential: oxidative decarboxylation in mid-Leu (the dmlA isozyme); leuC/D hand off the isomerization"],
    purK:["purine carboxylase ATP subunit","AIR + CO₂ + ATP → CAIR","★ essential: the ATP-driven half of the same carboxylation as purE (CO₂ incorporation into the purine ring)"],
    nadE:["NAD synthetase","NaAD + NH₃ → NAD","★ essential: the finishing amidation of NAD — NAD/NADH drive every dehydrogenation/respiration step"],
    // —— 2026-08-20 O₂ 调控主题批：呼吸链真实承运者 + 交替受体 + D-Ala 支路 + 转氨网络 ——
    cyoB:["cytochrome bo3 oxidase","QH₂ + ½O₂ + 4H⁺(cytosol) → Q + H₂O + 4H⁺(periplasm)","the main terminal oxidase of aerobic respiration (pumps 4H⁺) — real flux 23.3 under air (STM_v1_0 pFBA); dominates when O₂ is plentiful"],
    cydA:["cytochrome bd oxidase","QH₂ + ½O₂ + 2H⁺(cytosol) → Q + H₂O + 2H⁺(periplasm)","not a proton pump: consumes 2H⁺ from the cytosol / releases 2H⁺ at the periplasmic face (scalar electrogenesis, amplifies ΔpH) — the high-affinity backup oxidase for microaerobic/low-O₂ conditions (switches in when O₂ < air saturation); under glucose-replete pFBA the flux is carried mainly by bo3"],
    narG:["nitrate reductase NarGHI","QH₂ + NO₃⁻ + 2H⁺(cytosol) → Q + NO₂⁻ + H₂O + 2H⁺(periplasm)","Anaerobic respiration ① (releases 2H⁺ to the periplasm · redox loop · not a conformational pump): on anaerobic + NO₃⁻ µ goes 0.052→0.359 and ATPase returns from -1.6 to +24 (FNR-activated). The model carries two nitrate-reduction systems: the membrane-bound Nar (the narGHI+narZYWV operons, both present across the NO3R1pp/NO3R2pp GPRs) and the periplasmic Nap (NO3R1bpp/NO3R2bpp); the quinone-type variants are FVA-equivalent and pFBA may pick any vertex — the current glucose solution runs the Nar arm (all 10 mM flows through NO3R2pp, Nap carries no flux). A molybdoenzyme (Moco prosthetic group assembled by moa/mobA · see the cofactor band)"],
    ttrBCA:["tetrathionate reductase TtrBCA (ttrBCA·STM1383-85)","quinol + S₄O₆²⁻(periplasm) → quinone + 2 S₂O₃²⁻ + 2H⁺(periplasm)","Anaerobic respiration ③ (Salmonella-specific — E. coli K12 has no ttr): quinol-type (three parallel quinols mql8/DMQ/UQ · pFBA picks any branch) · releases H⁺ at the periplasmic face, no pumping. In the inflamed gut the host’s ROS oxidize thiosulfate into tetrathionate, which Salmonella turns around and uses as an electron acceptor; it is the natural coupled acceptor of 1,2-propanediol utilization (the classic pdu×ttr story). The acceptor reactions TETDHpp1/2/3 (three quinol parallel branches on mql8/2dmmql8/q8h2) and EX_tet_e are all present in the model; on anaerobic + tetrathionate µ goes 0.052→0.208"],
    dmsABC:["DMSO reductase DmsABC (dmsABC·STM0964-66)","DMQH₂ + DMSO(periplasm) → DMQ + DMS(periplasm) + H₂O","Anaerobic respiration ④: DMQ (demethylmenaquinone) quinol-type · periplasmic reaction · no H⁺ pumping — in the same tier as Tor (anaerobic + DMSO µ 0.052→0.161). The GPR also carries three unnamed paralogous sets (STM1496-99/STM2528-30/STM4305-07); knocking out the dmsABC set alone reduces growth without abolishing it. DMSOR1pp/2pp are quinone-type variants of the same enzyme system (FVA-equivalent: the DMQ-type branch 9.94, the mql8-type branch 0.06); knocking out one branch leaves the other to carry the flux"],
    torA:["TMAO reductase TorA","MQH₂ + TMAO(periplasm) → MQ + TMA(periplasm) + H₂O","Anaerobic respiration ② (periplasmic-face reaction · no H⁺ pumping): on anaerobic + TMAO µ goes 0.052→0.161 and ATPase -1.6→+4.7 (TorS/TorR two-component regulation; the energy comes from NADH → quinone-pool re-oxidation). TMAOR1pp (MQ-type)/TMAOR2pp (DMQ-type) are both quinone-type variants of the Tor enzyme system (FVA-equivalent) — in the current solution the DMQ-type branch dominates (9.94 vs 0.06) + the Moco molybdenum cofactor (presented via the TorD chaperone · moa/mobA assembly, see the cofactor band)"],
    alr:["alanine racemase","L-Ala ⇌ D-Ala","★ the source of cell-wall D-Ala — a D-cycloserine target (an old tuberculosis/urinary-tract-infection drug); dadX is the isozyme"],
    ddlB:["D-Ala:D-Ala ligase","2 D-Ala + ATP → D-Ala-D-Ala","★ feeds the last segment of the wall pentapeptide — the second D-cycloserine target; a synergy target of the β-lactams (competitive inhibition starves cross-linking of its substrate)"],
    alaC:["alanine transaminase (isozymes)","Ala + αKG ⇄ Pyr + Glu","a PLP-dependent transamination network — nitrogen circulates between the amino acids and the αKG/Glu pools (the alaA/alaC isozymes back each other up)"],
    tyrB:["aromatic amino-acid transaminase","Phe/Tyr + α-ketoglutarate ⇄ phenylpyruvate/p-hydroxyphenylpyruvate + Glu","PLP-dependent; the nitrogen-recycling channel of the aromatic amino acids (aspC is the broad-spectrum isozyme)"],
    ilvE:["branched-chain amino-acid transaminase","Leu/Ile/Val + α-ketoglutarate ⇄ the corresponding keto acids + Glu","PLP-dependent — all branched-chain nitrogen enters and leaves through the Glu pool (deletion → branched-chain auxotrophy)"],
    asnB:["asparagine synthetase (Gln-hydrolysing type)","Asp + Gln + ATP → Asn + Glu","a high-affinity Asn source (the backup for asnA under ammonia stress/low NH₄⁺ · nitrogen recycling)"],
    glsA:["glutaminase","Gln + H₂O → Glu + NH₃","nitrogen recycling — when nitrogen is plentiful it hands Gln’s nitrogen back to the Glu pool (glsA/glsB isozymes; its direction is the opposite of glnA synthesis, not the reverse reaction)"],
    // —— 2026-08-24 无氧呼吸辅件批：MQ 载体 + Moco 钼辅因子 ——
    menA:["DHNA prenyltransferase","DHNA + octaprenyl-PP → demethylmenaquinol","the menaquinone (MQ) assembly step — the membrane electron carrier of anaerobic respiration (used by Tor/Dms/FRD); the octdp side chain shares the MEP/ispB lane with UQ/C55; in vivo FNR induces it anaerobically, and menF/C/E/B build the naphthoquinone ring from chorismate (folded in)"],
    ubiE:["2-desmethylmenaquinol methyltransferase","2dmmql8 + SAM → menaquinol mql8","the final methylation of MQ (also modifies the UQ ring · bifunctional) — without that last methyl only demethylmenaquinone can still participate in electron transfer"],
    moaA:["cPMP synthase (SAM radical)","GTP → cPMP (cyclic pyranopterin phosphate)","the start of the molybdenum cofactor (Moco) — the precursor of the prosthetic group of the Nar/Tor/Dms molybdoenzymes (moaC co-catalysis · [3Fe-4S]); mutations of the human homologue = molybdenum cofactor deficiency (a rare genetic disease)"],
    mobA:["Moco guanylyltransferase","Moco + GTP → Mo-GDP(mocogdp)","★ the last step of molybdoenzyme loading — TorA/Dms get their Mo-cofactor presented by the TorD/DmsD chaperones; molybdate enters via modABC (a real flux of ~0.0015 through MOBDabcpp on M9 · the Moco cluster in the cofactor band)"],
    // —— W3 SCV 厌氧生活方式带基因注释（沙门氏菌专属通路）——
    iroN:["Salmochelin receptor IroN","Fe(III)-salmochelin-S4 outer membrane TonB-dependent uptake","★ a Salmonella differentiator: the receptor for the glucosylated enterobactin of the iro island — the high-affinity iron-uptake route used when macrophage NRAMP1 seizes iron and lipocalin sequesters siderophores (fepA/cirA in the same GPR are the E. coli homologous receptors)"],
    iroC:["Salmochelin ABC transporter IroC","Fe-Sal4 periplasm→cytosol","the membrane-channel ATPase of the iro island (homologous to E. coli fepC); supplies iron in the SCV/intracellular iron-limited state"],
    iroD:["Salmochelin esterase IroD","Fe-Sal4 → Fe²⁺ + Sal4","iron release: an FAD-dependent esterase; also serves the Sal1 degradation branch (SALCHS1H). The E. coli counterpart is fes (which recognizes only enterobactin)"],
    fes:["iron-enterobactin esterase Fes","Fe-Ent → Fe²⁺ + Enterochelin","the classic enterobactin iron release (the E. coli homologous reference branch) — Salmonella runs two siderophores in parallel, salmochelin + enterobactin"],
    btuB:["B12 outer-membrane receptor BtuB","cob(I)alamin TonB-dependent uptake","the entry point of cobalamin uptake — sourcing B12 from the microbiota/host in the gut; the pdu microcompartment enzymes depend on cobalamin. Once B12 cofactor turnover is included in the model accounting the SCV branch is activated (~1.7e-3); after KO the anaerobic de novo route (cbi/cob) takes over and the cell still survives (0.230) — Salmonella can synthesize B12 de novo, unlike the auxotrophic E. coli"],
    btuC:["B12 ABC transporter BtuC","Cbl periplasm→cytosol (btuCDF complex)","works with the periplasmic binding protein BtuF; homologous to the B12 transport behind pernicious anemia"],
    btuR:["cobalamin adenosyltransferase BtuR","Cbl(I) + ATP → AdoCbl + PPPi","activates imported cobalamin into coenzyme-form AdoCbl — the required cofactor of the diol dehydratase PPDD (the eutT/pduO isozymes; the KO is covered by the isozymes)"],
    cbiM:["cobalt NiCoT transporter CbiM","Co²⁺ outside→cytosol (cbiMN)","the cobalt source for anaerobic de novo corrin-ring assembly — distinct from corA on the ion-pump row (COBALT2tpp_copy1 · general cobalt/magnesium): cbiMN serves B12 synthesis only. Honest note: corA supplies cobalt as an isozyme → the KO of this step is harmless (0.233)"],
    cbiA:["corrin amidation enzyme CbiA","cobyrate + 2 Gln + 2 ATP → cob(II)yrinate diamide","the de novo corrin chain is complete in STM_v1_0 — cbiK/L/H/F/G/D/J/E/T/C/A/P→cobU/S/C/T/B are all present (DSCLCOCH/CPC2MT/…/ADOCBLPS). With external B12 switched off, the de novo route is activated (0.0017); KO + uptake off → loses 12-PD utilization (0.208)"],
    cobS:["cobalamin synthase CobS","α-ligand + Ado-GDP-cobinamide → AdoCbl-P","the last step of late assembly (cobC co-catalyzes the dephosphorylation) — converges with the btuR uptake-activation route on AdoCbl; once cofactor turnover is included in the model accounting it is activated together with CBLAT (SCV flux 0.034)"],
    pduF:["1,2-propanediol transporter PduF","12PPD periplasm→cytosol","the pdu microcompartment entry (STM2037); 1,2-PD is produced by fermentation in the anaerobic distal-gut microbiota — a carbon source Salmonella competes for"],
    pduC:["diol dehydratase large subunit PduC","12PPD + AdoCbl → propionaldehyde + H₂O","★ B12-dependent: the pduCDEGH microcompartment enzymes. The B12 stoichiometric patch writes ‘AdoCbl exhausted → enzyme suicide inactivation’ into the stoichiometry (1% per hundred catalytic cycles, 5% ring damage irreversible) — the cofactor turnover forces an uptake/de novo supply, flux 3.38 under SCV"],
    pduP:["propionaldehyde oxidation branch PduP","propionaldehyde + CoA + NAD → propionyl-CoA + NADH","the CoA acyltransfer of the pdu compartment — propionyl-CoA is recycled into TCA (succinate) through the prpBCD cycle"],
    prpC:["2-methylcitrate synthase PrpC","propionyl-CoA + OAA → 2-methylcitrate + CoA","the detox/recycling entry of propionyl-CoA (the prpBCD cycle) — where pdu/eut metabolism finishes into TCA"],
    // —— W3.5 肠道糖带基因（沙门氏菌宿主肠道场景）——
    lamB:["maltodextrin outer-membrane channel LamB","maltodextrin outside→periplasm","★ the gut-sugar entry: maltodextrin degraded from host-mucus mucin O-glycans/starch enters the periplasm through LamB (the same protein as the λ-phage receptor) — Salmonella’s first meal of gut colonization"],
    malE:["maltose-binding protein MalE","maltodextrin periplasm→ABC (malF/G/K)","the periplasmic substrate carrier of the mal system — subject to inducer exclusion in the presence of glucose (catabolite repression); highly expressed in the low-sugar gut environment"],
    malQ:["amylomaltase MalQ (AMALT1)","maltose/maltodextrin → glucose","in the cytosol it splits maltose into glucose to feed glycolysis (the malZ isozyme)"],
    malZ:["maltodextrin glucosidase MalZ (MLTG1)","maltodextrin → glucose + maltose","the finisher enzyme for long maltodextrins — divides the work with malQ"],
    galP:["galactose permease GalP","galactose outside (H⁺-symport) → cytosol","★ the Leloir entry: the sole importer for LPS turnover/gut galactose (a separate mglB ABC galactose-glucose high-affinity system also exists)"],
    galK:["galactokinase GalK (GALKr)","galactose + ATP → Gal-1P","the first step of the Leloir pathway (a galT/galE relay → G1P → G6P joins glycolysis; cluster abbreviated)"],
    melA:["α-galactosidase MelA (GALS3)","melibiose → galactose + glucose","the entry for α-galactosides (melibiose/raffinose, the legume gut sugars) — a third gut-sugar route beyond mal/gal (not drawn on the map)"],
    frdA:["fumarate reductase FrdA (FRD2)","fumarate + MQH₂ → succinate + MQ","★ a third anaerobic-respiration route: the frdABCD membrane complex takes electrons from MQ-quinol to reduce fumarate — the succinate-replenishing branch during anaerobic mixed-acid fermentation in the gut (anaerobic flux ~0.02 · weak but real)"],
    // —— W9 B12 补丁 ——
    s0001:["spontaneous/pseudo-reaction (s0001)","2 Cob(II)alamin + FMNH₂ ⇌ 2 Cob(I)alamin + FMN + 2H⁺","a model pseudo-gene convention (same as COB2NDARED): the cobalamin reactivation chemistry is carried by the fre-type NAD(P)H:flavin reductase family, and the LT2 model lists no specific isozyme — CBL2RED’s GPR is recorded as s0001. It is activated under SCV with PPDD cofactor turnover (flux ~0.016)"],
    // —— W11 乙醇胺臂(eut)——
    "eutB eutC":["ethanolamine ammonia-lyase EutBC (ETHAAL)","ethanolamine → acetaldehyde + NH₄⁺","★ the commitment step at the eut entry: an AdoCbl radical mechanism (B12-dependent) — the chassis reaction ETHAAL was originally a cofactor-free simplified stoichiometry; the B12 stoichiometry includes cofactor turnover (1% suicide inactivation → cbl2/cbldeg, recycled in the same pool via CBL2RED). The eut microcompartment shell proteins (eutJKLMN) and the independent reactivator EutA are not in the model = an honest boundary. Gut ethanolamine comes from the hydrolysis of host phospholipids (PE), a classic carbon/nitrogen source in the luminal competition; anaerobic use requires an electron acceptor (NO₃⁻/S₄O₆²⁻ — the Price-Carter textbook coupling). ETHAAL and its transport/diffusion reactions are present in all three model families STM_v1_0, iNTS and Seif (the GPR uses STM2457/2458)"],
    eutH:["ethanolamine permease EutH (ETHAt2pp)","ethanolamine periplasm (H⁺-symport) → cytosol","the eut operon’s dedicated importer (STM2460) — the only channel for ethanolamine into the cytosol; KO cuts off the etha carbon source (model result: lethal under anaerobic etha+NO₃⁻). The model also has the four porins ompF/ompC/phoE/ompN covering outer-membrane diffusion (ETHAtex)"],
    eutE:["acylating acetaldehyde dehydrogenase EutE (ACALD branch)","acetaldehyde + CoA + NAD⁺ → acetyl-CoA + NADH","second-in-command of the eut breakdown branch: it loads the acetaldehyde released by EutBC into acetyl-CoA, after which PTAr/ACKr substrate-level phosphorylation yields ATP (eutD/ackA borrow the general isozymes). GPR=adhE or eutE — on the fermentation band ALCD2x takes the adhE ethanol branch; this ACALD edge is drawn in the BiGG forward direction"],
    // —— S1b 补双缺条目:TCA 环 + PRPP(此前 DESC/IC_DESC 双表都无键,复合回退也救不了;
    //     LT2 命名差异:icdA/prsA 对 E. coli=icd/prs——本图一律 LT2 实名,见 README 命名纪律)。
    //     通量 = STM_v1_0 pFBA M9_glucose·air 实测(2026-11-27 /sal/api/map)。 ——
    acnA:["aconitase AcnA","citrate ⇌ cis-aconitate ⇌ isocitrate","TCA step 2 (a dehydration-rehydration isomerization; an iron-sulfur enzyme · superoxide-sensitive; the acnA/acnB pair with GPR=or — knocking out one in the panel is covered by the isozyme, clicking on the map knocks out the whole reaction) — STM measured 3.44 forward under air, the same flow as CS (gltA takes the baton upstream)"],
    icdA:["isocitrate dehydrogenase IcdA (ICDHyr)","isocitrate + NADP⁺ → α-ketoglutarate + CO₂ + NADPH","the oxidative TCA branch · the main NADPH source (the E. coli counterpart is icd); after KO the glyoxylate branch (ICL/MALS) takes over — STM measured 3.44 under air"],
    sucA:["αKG dehydrogenase E1 (SucA·AKGDH)","α-ketoglutarate + CoA + NAD⁺ → succinyl-CoA + CO₂ + NADH","the last step of the oxidative TCA branch (the three subunits sucA/sucB/lpd with GPR=and — knocking out any one subunit loses the complex); STM measured 2.97 under air"],
    sucC:["succinyl-CoA synthetase β chain (SucC·SUCOAS)","succinyl-CoA + Pi + ADP ⇌ succinate + ATP + CoA","the only substrate-level phosphorylation step of the TCA cycle (sucC/sucD with GPR=and); the BiGG-written direction costs ATP, and in the cell it runs in the ATP-yielding direction — STM measured -2.75 under air (the minus sign = against the BiGG writing)"],
    sdhA:["succinate dehydrogenase SdhA (Complex II·SUCDi)","succinate + quinone → fumarate + quinol","the membrane-bound TCA step: electrons go straight to the quinone pool (respiratory-chain Complex II); STM measured 2.97 under air, consuming the succinyl-CoA segment in sequence with AKGDH"],
    prsA:["PRPP synthetase PrsA (PRPPS)","ribose-5-P + ATP → PRPP + AMP","the shared starting donor of activated sugar for purines/pyrimidines/His/Trp (the E. coli counterpart is prs); STM measured 0.47 under air (the scale of nucleic-acid synthesis demand)"],
  };

  // 代谢物语义分类（事实性：生物量前体 / 分泌产物 / 碳源）——给代谢物节点加生物学含义
  const IC_BIOMASS = new Set(["G6P","F6P","FBP","G3P","PG3","PEP","Pyr","AcCoA","OAA","Cit","aKG","Mal","R5P","E4P","PRPP","Glu","Asp","GlcN6P","UDPGNAc","FA","PUR","PYR"]);
  const IC_BYPROD = new Set(["Lac","For","EtOH","Ac","Succ","Glyox","AcP"]);
  function _icNodeClass(k) {
    const met = k.split(".")[1];
    if (IC_BYPROD.has(met)) return "byprod";
    if (IC_BIOMASS.has(met)) return "biomass";
    return null;
  }
  // 基因名/复合体名 → 反应 id（IC_* 用 rid 字段）——表本体在核心 sal_core.js（SCPX._G2RID），此处原地填充
  const _G2RID = window.SCPX._G2RID;
  const _RID2G = window.SCPX._RID2G;
  (function _buildG2RID() {
    const add = (g, rid) => { if (g && rid && !rid.startsWith("_") && !_G2RID[g]) _G2RID[g] = rid; };
    const addr = (g, rid) => { if (g && rid && !_RID2G[rid]) _RID2G[rid] = g; };   // 反表：KO 摘要 rid→酶名（_ic* 结构令牌也映，回退路径摘要不再显示裸 _ic）
    for (const e of IC_EDGES) { add(e.g, e.rid); addr(e.g, e.rid); }
    for (const e of IC_BUSES) { add(e.g, e.rid); addr(e.g, e.rid); }
    for (const e of IC_RAILS) { add(e.g, e.rid); addr(e.g, e.rid); }
    for (const e of IC_EA)    { add(e.g, e.rid); addr(e.g, e.rid); }
  })();
  // ==================================================================
  // 🔌 集成电路图渲染（view = "ic"）—— 复用 /api/map 通量 + 共享 KO + .glabel 镜头 + 粒子。
  // 模块内直线（酶标签）+ 模块间正交总线 path（getPointAtLength 粒子，wholecell.js 先例）。
  // ==================================================================
  const IC_RIDS = (function () {
    const s = new Set();
    IC_EDGES.forEach(e => { if (e.rid && !e.rid.startsWith("_ic")) s.add(e.rid); });
    IC_BUSES.forEach(e => { if (e.rid && !e.rid.startsWith("_ic")) s.add(e.rid); });
    IC_RAILS.forEach(r => s.add(r.rid));
    IC_EA.forEach(r => s.add(r.rid));
    IC_ION.forEach(o => s.add(o.rid));
    s.add("EX_ac_e");      // 乙酸交换通量（仅取值判方向：<0=摄取碳源、>0=溢流分泌，不作 KO 令牌）
    // 2026-08-24 MQ 承运探针：不画边、不可 KO——只为穹顶醌池馈线(ic_qfeed_*)的点亮/粒子读真通量
    // （无氧+TMAO 时 NADH17pp≈9.9：pFBA 真把电子切到甲萘醌池喂 Tor）。放在 IC_RIDS 收集器内
    // 而非边数组 = build_ic_essential.py 的扫描区（IC_EDGES→"const IC_RIDS" 之前）不会把它们当 KO 步。
    s.add("NADH17pp"); s.add("NO3R2pp");
    // W8: Ttr 三条醌醇并联支(TETDHpp1/2/3·mql8/2dmmql8/q8h2)是 pFBA 退化备选——通量可能落
    // 任意一条,徽标亮灯/粒子按三支之和判定;probe-only 不进 builder 扫描窗(同 NADH17pp)。
    s.add("TETDHpp2"); s.add("TETDHpp3");
    // W10: Dms 同款退化备选——DMSOR1pp(mql8 型)通量通常≈0,但 KO DMSOR2pp 时 pFBA 切到它,
    // 徽标盒亮灯按两支之和判定(粒子同样)。
    s.add("DMSOR1pp");
    // S1b (F7-13): NO3R1pp/TMAOR1pp 补进探针——乙酸+no3 时 pFBA 落 NO3R1pp 支(代表支 NO3R2pp=0),
    // 缺探针时 F.NO3R1pp=undefined→||0,EA 族求和仍读不到载流支(同 NADH17pp 先例)。
    s.add("NO3R1pp"); s.add("TMAOR1pp");
    return [...s];
  })();
  // 同池分身连接：两端代谢物同名、且都在胞质区(gly/ppp/tca/ferm/fa/aa/nuc/glx/ed/wall，非 ext/per 穿膜)。
  // 它们不是流向、是"同一个池"，渲染时淡化·无箭头；穿膜同名(Glc 过孔蛋白、Ac 外排)仍按定向运输给箭头。
  const IC_ALIAS = new Set([...IC_EDGES, ...IC_BUSES].filter(e =>
    e.rid && e.rid.startsWith("_ic") && !e.dir
    && e.a.split(".").pop() === e.b.split(".").pop()
    && !["ext", "per"].includes(e.a.split(".")[0])
    && !["ext", "per"].includes(e.b.split(".")[0])
  ).map(e => e.rid));
  let BASE_IC = {};
  let _icPtState = [], _icRAF = null;
  // ic 视图交互状态
  // （批1 起 O₂/EA 状态归核心 COND——所有视图共享；COND.o2/COND.ea 引用改为 COND.o2/COND.ea）
  let _flagPhase = 0;      // 鞭毛丝波形相位（W3.5 周生鞭毛+主鞭毛共用 rAF 推进）
  let _flagRotor = 0;      // 马达转子辐条转角
  const _o2Num = () => COND.o2 === "anoxic" ? 0 : null;   // 透传给 /api/map 的 o2 值
  const _eaNum = () => COND.o2 === "anoxic" ? COND.ea : "";  // 有氧下交替受体无意义 → 关
  let _flagRAF = null;     // ic 鞭毛旋转 + 级联脉冲动画句柄
  let _icPmf = 0;          // PMF 代理（|ATPS4rpp|）→ 鞭毛转速；loadCircuit 更新
  let _lastFlux = {};      // W9: 最近一次通量表(_cpExprTip 悬停注记读,loadCircuit 更新)

  function _icDesc(g) {   // 逐级回退：整串 → 各基因 token 首个命中——复合基因边标签（malE malF malG malK / pduC pduD pduE 等）不再整串失配降级成占位
    return DESC[g] || IC_DESC[g] || (g || "").split(" ").map(k => DESC[k] || IC_DESC[k]).find(Boolean) || null;
  }
  // W9 cp-expr:边悬停同步追加 SalCom 表达注记(读烤入字面量,不发请求;通量态读 loadCircuit 缓存的 _lastFlux)
  function _cpExprTip(rid) {
    const ce = CP_EXPR[rid];
    if (!ce) return "";
    const tpm = _scvMode() ? ce.scv : ce.gut;
    const scene = _scvMode() ? "SCV (intracellular)" : "intestinal lumen";
    const miss = (ce.miss && ce.miss.length) ? ' · <span style="color:#b8860b">⚠ no orthologous SalCom TPM:' + esc(ce.miss.join("/")) + "(SL1344↔LT2 mapping gap)</span>" : "";
    if (!(tpm > 0) && !miss) return "";
    const f = Math.abs((_lastFlux || {})[rid] || 0);
    const fluxTxt = tpm > 30 ? (f < 0.01 ? "transcribed on but flux is 0 — substrate not supplied or model boundary, not gene silencing" : "transcribed on and currently carrying flux")
                             : "weak transcription (below the TPM 30 threshold)";
    return '<br><span style="color:#8a6d3b;font-size:.78rem">SalCom expression (' + scene + ") TPM=" + (tpm >= 100 ? Math.round(tpm) : tpm.toFixed(1)) + " · " + fluxTxt + miss + "</span>";
  }
  function _icTipBase(g, rid) {
    // desc 段(含 cp-expr 注记)——W11 起 ESM 回包原地重渲染经 SCPX._tipBase 复用本函数,不再降级成通用文案
    const d = _icDesc(g);
    if (!d) return "";
    // KO 语义明示：图上点击=敲整个反应步（GPR 内基因全部失活）≠ 扰动面板的单基因敲除（同工酶可顶替）；
    // 结构令牌(_ic*)按 _G2RID 解析成反应级 rid，解析不了=基因级回退（与 E. coli 图同语义）。
    let note = "";
    if (rid) {
      const g2r = (window.SCPX && window.SCPX._G2RID) || {};
      note = rid.startsWith("_ic")
        ? (g2r[g] ? "click = knock out reaction " + esc(g2r[g]) + " (all genes in the GPR are inactivated; this is not the perturbation panel's single-gene knockout, where an isozyme can step in)"
                  : "click = knock out gene " + esc(g) + " (single-gene semantics; isozymes can compensate)")
        : "click = knock out reaction " + esc(rid) + " (all genes in the GPR are inactivated; this is not the perturbation panel's single-gene knockout, where an isozyme can step in)";
      note = "<br><span style='color:#6b6b6b'>" + note + "</span>";
    }
    const multi = /[\/-]/.test(g || "") ? "<br><span style='color:#6b6b6b'>this step is co-catalyzed by several genes; any single-gene knockout differs from this action</span>" : "";
    return "<b>" + esc(g) + "</b> · " + esc(d[0]) + '<br><span class="rx">' + esc(d[1]) + "</span><br><span style='color:#6b6b6b'>" + esc(d[2]) + "</span>" + note + multi + _cpExprTip(rid);
  }
  function _icTipHtml(g, rid) {   // html 构造与 ev 解耦：键盘 focus 的 tipRect 通道复用（批5c）
    // rid 必须同传 _esmTip:ESM 回包原地重渲染走 _esmTipHtml(g,ridOv)→SCPX._tipBase 闭包,
    // 漏传则重渲染以 rid=undefined 重算,KO 语义行与多基因行在首帧后消失(悬停约半秒即触发)。
    return _icTipBase(g, rid) + _esmTip(g, rid);
  }
  function _icTip(ev, g, rid) { tip(ev, _icTipHtml(g, rid)); }
  window.SCPX._tipBase = _icTipBase;
  function _icNodeTip(ev, key) {
    const met = key.split(".")[1];
    const md = MDESC[met] || IC_NLAB[met];
    const cls = _icNodeClass(key);
    const tag = cls === "biomass" ? '<br><span style="color:#c9a028;font-size:.8rem">● biomass precursor</span>'
      : cls === "byprod" ? '<br><span style="color:#b8860b;font-size:.8rem">● secreted product</span>' : "";
    // W8: SCV 带两组"为什么亮/为什么灰"的模型语义注记
    let note = "";
    if (key.startsWith("scv.") && ["Cbl1","Cbl1P","Cbl1C","AdoCbl","Cbl2","Cobyr","CobII","Co2","Co2C"].includes(met))
      note = '<br><span style="color:#8a6d3b;font-size:.78rem">★ B12 cofactor turnover is included in the model accounting: under SCV, PPDD consumes AdoCbl (1% suicide inactivation per turnover, 5% irreversible corrinoid damage) → the uptake (CBL1tonex/abcpp) and reactivation (CBL2RED) routes are both activated; de novo synthesis (cbi/cob) backs them up — with external B12 off it is synthesized via the anaerobic route (Price-Carter 2001), unlike the B12 auxotrophy of E. coli. See /docs chapter 07.</span>';
    else if (key.startsWith("scv.") && ["Fe3","Sal4Fe","Sal4FeP","Sal4C","Fe2","FeEnt","Sal1","DHBS"].includes(met))
      note = '<br><span style="color:#a35242;font-size:.78rem">In the SCV scenario the host limits free iron (NRAMP1 seizes it; lipocalin sequesters siderophores) → only trace Fe³⁺ is let in, the salmochelin siderophore cycle is activated and iroC becomes essential; ordinary M9 has ample free iron → this branch carries no flux (no siderophore needed).</span>';
    if (md || tag || note) tip(ev, "<b>" + esc(IC_NLAB[met] || met) + "</b>" + tag + note);
  }
  // W3.6.2 学术风:总线走圆角正交肘线(长轴先行,转角 12px 圆弧拟合)——对齐感与弧线并存
  function _elbow(p, q) {
    const R = 12;
    if (Math.abs(q[1] - p[1]) >= Math.abs(q[0] - p[0])) {
      const my = (p[1] + q[1]) / 2, dx = Math.sign(q[0] - p[0]) || 1, dy = Math.sign(my - p[1]) || 1;
      const r1 = Math.min(R, Math.abs(my - p[1])), r2 = Math.min(R, Math.abs(q[0] - p[0]));
      return "M" + p[0] + " " + p[1]
        + " V" + (my - dy * r1).toFixed(1)
        + " Q" + p[0] + " " + my.toFixed(1) + " " + (p[0] + dx * r2).toFixed(1) + " " + my.toFixed(1)
        + " H" + (q[0] - dx * r2).toFixed(1)
        + " Q" + q[0] + " " + my.toFixed(1) + " " + q[0] + " " + (my + dy * r1).toFixed(1)
        + " V" + q[1];
    }
    const mx = (p[0] + q[0]) / 2, dx = Math.sign(mx - p[0]) || 1, dy = Math.sign(q[1] - p[1]) || 1;
    const r1 = Math.min(R, Math.abs(mx - p[0])), r2 = Math.min(R, Math.abs(q[1] - p[1]));
    return "M" + p[0] + " " + p[1]
      + " H" + (mx - dx * r1).toFixed(1)
      + " Q" + mx.toFixed(1) + " " + p[1] + " " + mx.toFixed(1) + " " + (p[1] + dy * r2).toFixed(1)
      + " V" + (q[1] - dy * r2).toFixed(1)
      + " Q" + mx.toFixed(1) + " " + q[1] + " " + (mx + dx * r1).toFixed(1) + " " + q[1]
      + " H" + q[0];
  }
  // TCA 环：把环上相邻节点连成向外凸的弧（二次贝塞尔），形成环形
  const TCAC = [645, 725];
  function _quadBow(p, q) {
    const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
    let nx = mx - TCAC[0], ny = my - TCAC[1]; const L = Math.hypot(nx, ny) || 1; nx /= L; ny /= L;
    const cx = mx + nx * 15, cy = my + ny * 15;
    return "M" + p[0] + " " + p[1] + " Q" + cx.toFixed(1) + " " + cy.toFixed(1) + " " + q[0] + " " + q[1];
  }
  // ============ 🌀 ic 鞭毛装置（底部极）+ 动态调控级联 ============
  // 结构基因不在 GEM（无通量），点→档案；马达转速 ∝ PMF（ATP 合酶通量，_icPmf 在 loadCircuit 更新）。
  // 级联：FlhDC(class1) → FliA/σ28(class2) ⇄ FlgM(anti-σ ⊣) → class3(丝/马达/趋化)，脉冲循环表达。
  const FLAGX = 520;
  function _flagFilD(phase) {     // 鞭毛丝螺旋路径（垂直，每帧改相位=旋转/推进观感；A/λ=0.22 接近正常形鞭毛螺旋实测比）
    const y0 = 1512, y1 = 1620, A = 8, wl = 36;
    let d = "M" + FLAGX + " " + y0;
    for (let y = y0 + 4; y <= y1; y += 4) {
      const x = FLAGX + A * Math.sin((y - y0) / wl * Math.PI * 2 + phase);
      d += " L" + x.toFixed(1) + " " + y;
    }
    return d;
  }
  function _renderFlagella(B, lb) {
    // 周生鞭毛(文献计数 数根至 ~10 根/细胞)——底极 1 根详绘(转子+级联) + 侧毛×5(长波)
    // 基底嵌底部 IM/OM: C 环 1440(胞质) / MS 1428 / 杆→1500 / P 环 1452(周质) / L 环 1462(OM)
    B.appendChild(svgEl("ellipse", { cx: FLAGX, cy: 1440, rx: 22, ry: 7, fill: "#eef3ef", stroke: "#3a9c84", "stroke-width": 1.8, "stroke-dasharray": "5 4" }));
    B.appendChild(svgEl("ellipse", { cx: FLAGX, cy: 1428, rx: 13, ry: 5, fill: "#eef3ef", stroke: "#3a9c84", "stroke-width": 2 }));
    B.appendChild(svgEl("line", { x1: FLAGX, y1: 1428, x2: FLAGX, y2: 1500, stroke: "#6b7670", "stroke-width": 6, "stroke-linecap": "round" }));
    B.appendChild(svgEl("ellipse", { cx: FLAGX, cy: 1452, rx: 8, ry: 4, fill: "#eef3ef", stroke: "#3a9c84", "stroke-width": 1.6 }));
    B.appendChild(svgEl("ellipse", { cx: FLAGX, cy: 1462, rx: 9, ry: 4, fill: "#eef3ef", stroke: "#3a9c84", "stroke-width": 1.6 }));
    [[-15, 1428], [15, 1428]].forEach(d => B.appendChild(svgEl("circle", { cx: FLAGX + d[0], cy: d[1], r: 6, fill: "#e2e8e4", stroke: "#9aa6a0" })));
    const rotor = svgEl("g", { id: "cp-icflag-rotor", transform: "rotate(0 " + FLAGX + " 1440)" });
    rotor.appendChild(svgEl("line", { x1: FLAGX - 10, y1: 1440, x2: FLAGX + 10, y2: 1440, stroke: "#1a8a4f", "stroke-width": 2.6, "stroke-linecap": "round" }));
    rotor.appendChild(svgEl("circle", { cx: FLAGX, cy: 1440, r: 2.2, fill: "#1a8a4f" }));
    B.appendChild(rotor);
    B.appendChild(svgEl("path", { d: "M" + FLAGX + " 1500 Q" + (FLAGX + 7) + " 1507 " + FLAGX + " 1512", fill: "none", stroke: "#9aa6a0", "stroke-width": 5, "stroke-linecap": "round" }));
    B.appendChild(svgEl("path", { id: "cp-icflag-fil", d: _flagFilD(0), fill: "none", stroke: "#2a7f62", "stroke-width": 3, "stroke-linecap": "round" }));
    B.appendChild(svgEl("circle", { id: "cp-icflag-cap", cx: FLAGX, cy: 1620, r: 4, fill: "#7fdccb" }));
    const fgl = (dx, dy, g, anc) => {
      const t = svgEl("text", { x: FLAGX + dx, y: 1428 + dy, class: "glabel cp-ic-g", "font-size": 8, "text-anchor": anc || "middle" }); t.textContent = g; t.style.cursor = "pointer";
      t.addEventListener("mouseenter", (ev) => flagTip(ev, g.split(" ")[0])); t.addEventListener("mousemove", moveTip); t.addEventListener("mouseleave", hideTip);
      focusable(t, g.split(" ")[0] + " — flagellar-apparatus gene (check ESM protein essentiality)", () => _flagGene(g.split(" ")[0]), () => _flagTipHtml(g.split(" ")[0]));
      B.appendChild(t);
    };
    fgl(-48, 0, "fliF", "end"); fgl(48, 0, "fliG", "start"); fgl(0, -14, "motA motB"); fgl(16, 38, "flgE", "start");
    fgl(-44, 76, "fliC", "end"); fgl(-44, 90, "fljB", "end"); fgl(-44, 104, "fliD", "end");
    lb(FLAGX + 44, 1568, "flagellum (detailed schematic) · rotation speed ∝ PMF", "#2a7f62", "start");
    lb(FLAGX + 44, 1580, "FliC/FljB phase variation · see the flagellar view for the full cascade", "#5a635c", "start");
    // —— 周生侧鞭毛×5(全表面分布;长波丝;波形动画共享底极 rAF)——
    window._periFlag = [
      { x: 150, y: 700, dir: -1, ph: 1.2 }, { x: 150, y: 1140, dir: -1, ph: 2.6 },
      { x: 890, y: 700, dir: 1, ph: 3.4 }, { x: 890, y: 820, dir: 1, ph: 0.4 },
      { x: 890, y: 1120, dir: 1, ph: 5.1 },
    ];
    window._periEls = [];
    _periFlag.forEach((f, i) => {
      const p = svgEl("path", { id: "cp-peri-" + i, d: _periFilD(f, 0), fill: "none", stroke: "#3a9c84", "stroke-width": 2.2, "stroke-linecap": "round", opacity: 0.85 });
      B.appendChild(p); window._periEls.push(p);
      B.appendChild(svgEl("circle", { cx: f.x, cy: f.y, r: 3.5, fill: "#eef3ef", stroke: "#3a9c84", "stroke-width": 1.6 }));
    });
    // 名牌挪到右下实例旁(原左上角 (30,180) 距最近实例 520px 且被标题带接管):紧贴 (890,1120) 波形下缘
    lb(893, 1178, "peritrichous flagella (6 drawn)", "#2a7f62", "start");
    lb(893, 1189, "literature counts: several to ~10 per cell", "#5a635c", "start");
  }
  function _periFilD(f, phase) {   // 侧鞭毛长波（近切向伸出~120px,4.6 个螺旋周期,可识别为鞭毛丝）
    const L = 120, wl = 26, A = 5, dx = 116 * f.dir, sl = 0.28;
    let d = "M" + f.x + " " + f.y;
    for (let t = 3; t <= L; t += 3) {
      const x = f.x + dx * (t / L) + A * Math.sin(t / wl * Math.PI * 2 + phase) * 0.85;
      const y = f.y + t * sl - A * Math.sin(t / wl * Math.PI * 2 + phase) * 0.5;
      d += " L" + x.toFixed(1) + " " + y.toFixed(1);
    }
    return d;
  }

  function _startFlagAnim() {
    _stopFlagAnim();
    const step = () => {
      const fil = el("cp-icflag-fil");
      const pmf = _icPmf || 0;
      const spd = 0.04 + Math.min(0.5, pmf * 0.006);   // 波形/转速步长 ∝ PMF（µ≈0 几乎停）
      if (fil) {            // 丝螺旋相位推进
        _flagPhase = (_flagPhase + spd) % (Math.PI * 2);
        fil.setAttribute("d", _flagFilD(_flagPhase));
      }
      const rotor = el("cp-icflag-rotor");
      if (rotor) {          // 马达转子辐条转角 ∝ PMF（明显旋转感）
        _flagRotor = (_flagRotor + 1.5 + Math.min(9, pmf * 0.1)) % 360;
        rotor.setAttribute("transform", "rotate(" + _flagRotor.toFixed(1) + " " + FLAGX + " 1440)");
        window._periEls && _periEls.forEach((p, i) => {   // 侧鞭毛波形相位推进
          _periFlag[i].ph = (_periFlag[i].ph + spd * 0.7) % (Math.PI * 2);
          p.setAttribute("d", _periFilD(_periFlag[i], _periFlag[i].ph));
        });
      }
      _flagRAF = requestAnimationFrame(step);
    };
    _flagRAF = requestAnimationFrame(step);
  }
  function _stopFlagAnim() { if (_flagRAF) cancelAnimationFrame(_flagRAF); _flagRAF = null; }
  function renderCircuit() {
    const svg = el("cp-cellmap");
    svg.innerHTML = "";
    { const kp = el("cp-kpis"); if (kp) kp.innerHTML = '<div class="cp-kpi cp-kpi-note">…</div>'; }   // F4(nit): 换视图先置中性占位——上一视图的 KPI 卡在 ic 慢回包期间不再串写
    svg.style.aspectRatio = "1040 / 1660";            // 竖长方形（W3.5：全图重排+SCV 腔/周生鞭毛/微区室构图）
    svg.setAttribute("viewBox", "0 0 1040 1660");
    const defs = svgEl("defs", {});
    defs.innerHTML = '<marker id="cparrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#5a635c"></path></marker>' +
      '<pattern id="icpg" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="7" stroke="#a87b16" stroke-width="1" opacity="0.55"/></pattern>';
    svg.appendChild(defs);

    const B = svgEl("g", { id: "cp-icbg" }); svg.appendChild(B);
    const W = svgEl("g", { id: "cp-icwires" }); svg.appendChild(W);   // 曲线总线
    const E = svgEl("g", { id: "cp-icedges" }); svg.appendChild(E);   // 模块内边（直线 / TCA 弧）
    const N = svgEl("g", { id: "cp-icnodes" }); svg.appendChild(N);
    svg.appendChild(svgEl("g", { id: "cp-icparticles" }));
    const L = svgEl("g", { id: "cp-iclabels" }); svg.appendChild(L);   // 可交互文字统一画在最上层:SVG 无 z-index、
                                                                       // 同文档序后画盖前画——基因标签混在边/命中线中间渲染时,
                                                                       // 后画的 16px 透明命中线会压住先画的标签,物理点击与
                                                                       // 键盘焦点都落到命中线(被盖标签点击落空,F2-14/aroG 教训)。

    const lb = (x, y, s, c, anc) => { const t = svgEl("text", { x, y, fill: c, "font-size": 9, "font-weight": 400, "text-anchor": anc || "start" }); t.textContent = s; B.appendChild(t); return t; };
    // 标题带避让:标题/说明是居中排版,右端过长会伸进右上呼吸模式横幅(矩形 x655 起,
    // 净空右缘取 643)。挂载后一帧实测,越界才用 textLength 收窄到恰好贴净空——zh 文案短
    // 永不触发(零 DOM 写入,画布逐字节不变);译文在替代字体下渲染超宽时在这里兜底。
    const _fitTitleBand = (t) => (window.requestAnimationFrame || ((f) => setTimeout(f, 0)))(() => {
      try {
        const w = t.getComputedTextLength(), x0 = +t.getAttribute("x"), xLim = 643;
        if (w && x0 + w / 2 > xLim) {
          t.setAttribute("textLength", (2 * (xLim - x0)).toFixed(1));
          t.setAttribute("lengthAdjust", "spacingAndGlyphs");
        }
      } catch (_e) { /* 未渲染(面板隐藏等)→ 不度量不改动 */ }
    });

    // 标题（y22）+ 读图行（y36）：先记引用、被膜三 rect 画完后再 append——同组按文档序绘制=后画盖前画,
    // 原来先画文字后被底色 rect 盖住(F3 发现),挪到 rect 之后即修;后续无元素再覆盖 y0-40 左段。

    // —— 细胞被膜（嵌套厚重胶囊）：革兰阴性双层膜，肉眼即"细胞"（参考 docs/tmp/802_0 深色外膜杆菌）——
    // 胞外 → 外膜 OM（深色粗描边；外叶 LPS + 嵌孔蛋白）→ 周质（金色环 + 肽聚糖网纹）→ 内膜 IM → 胞质。
    // 被膜说明画在画布顶端外部（OM 胶囊 y40 之上、画布内顶端窄带），不占细胞内部空间。
    B.appendChild(svgEl("rect", { x: 0, y: 0, width: 1040, height: 1660, rx: 16, fill: "#eaf2fb" }));                            // 胞外 Extracellular（画布底色）
    B.appendChild(svgEl("rect", { x: 150, y: 40, width: 740, height: 1430, rx: 180, fill: "#efe2bd", stroke: "#34433d", "stroke-width": 3.2 })); // 外膜 OM（W3.5 重排:两侧留鞭毛/针位）
    B.appendChild(svgEl("rect", { x: 150, y: 40, width: 740, height: 1430, rx: 180, fill: "url(#icpg)", opacity: 0.6 }));                       // 周质肽聚糖网纹（IM 胶囊盖住内部，仅环带可见）
    B.appendChild(svgEl("rect", { x: 170, y: 60, width: 700, height: 1390, rx: 165, fill: "#fdfefb", stroke: "#2a7f62", "stroke-width": 2 }));   // 内膜 IM（fill=胞质色）——底缘 y1450
    const ti = svgEl("text", { x: 340, y: 22, fill: "#2c5fa8", "font-size": 11.5, "font-weight": 500, "text-anchor": "middle" });
    ti.textContent = "Salmonella metabolic overview (LT2 · STM_v1_0) · phagosome pathogen (SCV) · click an enzyme name to knock out that reaction step";
    B.appendChild(ti);
    // 诚实档水印:随裁剪截图走;次级承载(主承载=轨内 vc-refnote),非交互不进 focusable。
    // 位置=画布右下角:右上 y22 是呼吸模式横幅(cp-icrespi x655-1027·y6-36),规格所称
    // 「右上空带」与实测不符(en 横幅标题与水印相交 79 单位)——y1656 在 SCV 带底缘
    // (虚线框 y1644 收口)之下、画布右下实测零相交。
    const wm = svgEl("text", { x: 1024, y: 1656, "text-anchor": "end", "font-size": 9, fill: "#7a8580" });
    wm.textContent = "Computed · research reference"; B.appendChild(wm);
    _fitTitleBand(ti); _fitTitleBand(lb(340, 36, "Two-layer reading: bold = Salmonella-specific (gut sugars · anaerobic arms · intracellular survival) | thin = Enterobacteriaceae core (same colors)", "#6b4f45", "middle"));

    // —— 胞质背景虚影（参考 5098021 ghost 结构，极低不透明度，不抢通路）——
    // 核糖体云（淡灰点簇，提示胞质里满满的翻译机器）
    [[540,480,6],[300,700,5],[760,900,4],[420,930,4]].forEach(rc => {
      for (let i = 0; i < rc[2]; i++) { const a = i * 1.7, r = 13 + (i % 2) * 11;
        B.appendChild(svgEl("circle", { cx: rc[0] + r * Math.cos(a), cy: rc[1] + r * Math.sin(a) * 0.7, r: 5.5, fill: "#e2e8e3", opacity: 0.5, stroke: "#cfd8d2", "stroke-width": 0.6 })); }
    });
    // (W3.6.2 起拟核以有机带呈现于下方基因组层,此处不再叠加淡紫晕)

    // —— W3.6 沙门专属区带强调框（gut 肠道糖入口 / scv 胞内生存——沙门叙事一等公民，双层语义的"彩色层"）——
    B.appendChild(svgEl("rect", { x: 240, y: 84, width: 578, height: 158, rx: 12, fill: "#7a3b9c", opacity: 0.06, stroke: "#7a3b9c", "stroke-width": 1.1, "stroke-dasharray": "6 4" }));
    B.appendChild(svgEl("rect", { x: 34, y: 258, width: 356, height: 342, rx: 10, fill: "#1f6f8b", opacity: 0.07, stroke: "#1f6f8b", "stroke-width": 1.3, "stroke-dasharray": "6 4" }));
    lb(42, 252, "Gut nutrient-entry band (Salmonella host scenario · absent from the E. coli map): maltodextrin (mucus glycans) + galactose (LPS turnover) + ethanolamine (phospholipid turnover · B12-dependent)", "#1f6f8b", "start");
    B.appendChild(svgEl("rect", { x: 186, y: 1184, width: 680, height: 264, rx: 12, fill: "#a35242", opacity: 0.075, stroke: "#a35242", "stroke-width": 1.4, "stroke-dasharray": "6 4" }));
    lb(194, 1180, "intracellular survival band (activated under SCV: salmochelin iron uptake / B12 / pdu×ttr)", "#a35242", "start");   // 缩短:原 313px 尾段压基因组面板(x456+),压字即「B12/pdu×ttr」读不清
    lb(560, 1440, "B12 branch = activated once cofactor turnover is included in the model accounting · without external B12 it synthesizes its own anaerobically", "#6f572b", "start");

    // —— 穿膜转运体（跨膜桶 + 载体名，严谨标注跨膜通道）—— _barrel(x,y,h,col,lab)
    const _barrel = (x, y, h, col, lab) => {
      B.appendChild(svgEl("rect", { x: x - 6, y: y - h / 2, width: 12, height: h, rx: 5, fill: col, "fill-opacity": 0.85, stroke: "#34433d", "stroke-width": 0.8 }));
      if (lab) { const t = svgEl("text", { x: x, y: y - h / 2 - 3, fill: col, "font-size": 7.5, "font-weight": 500, "text-anchor": "middle" }); t.textContent = lab; B.appendChild(t); }
    };
    // 左侧：葡萄糖摄入 —— 孔蛋白 OmpF(OM,120) + PTS(IM,140)；ext.Glc→per.Glc→gly.G6P 在 y610 水平穿膜
    _barrel(150, 595, 24, "#2c5fa8", "OmpF");
    _barrel(172, 628, 24, "#2a7f62", "PTS");
    lb(92, 570, "glucose uptake", "#2c5fa8", "middle");
    // 左侧：分泌外排（IM 140 + OM 120 双层出胞·贴发酵条 y790-970）
    [790, 850, 910, 970].forEach(y => { _barrel(172, y, 16, "#8a6d3b"); _barrel(150, y, 16, "#2c5fa8"); });
    lb(92, 758, "secretion/efflux", "#6f572b", "middle");
    // 右侧：细胞壁 MurJ 翻转 + LPS MsbA 翻转（都是内膜翻转酶,W8 从 x900[OM] 归位到 IM x870）→ 周质
    _barrel(870, 935, 20, "#b8860b", "MurJ");
    _barrel(870, 975, 20, "#b8860b", "MsbA");
    lb(886, 1002, "LPS→Lpt→OM outer leaflet", "#8a6508", "start");   // W8: LPS 最终落位注记(周质→外膜外叶)
    // —— 离子泵 · 稳态转运体（右上 IM 直壁带 y240-540）：桶(IM900) + 离子符号(胞外) + 基因名(胞质) + 穿膜弧 ——
    // 离子粒子沿弧流动(_syncIcParticles) → 游走积累消散(_startIonField·从弧尖端喷出，漂移+衰减)
    lb(936, 216, "ion pumps·homeostasis", "#3a7ca5", "middle");
    { const lg = svgEl("text", { x: 903, y: 228, "font-size": 8, fill: "#6b7670", "text-anchor": "start" });   // 行语义图例:M9 恒灰行(Fe/Na)读作「关」不是「坏」
      lg.textContent = "line width ∝ flux · gray = no flux carried"; B.appendChild(lg); }
    B.appendChild(svgEl("g", { id: "cp-icionfield" }));   // 游走粒子层（_startIonField 填充）
    IC_ION.forEach(o => {
      _barrel(ION_BARREL_X, o.y, 18, o.col);   // IM 泵桶（跨内膜 x870）
      const sym = svgEl("text", { x: 896, y: o.y + 3, fill: o.col, "font-size": 8.5, "font-weight": 600, "text-anchor": "start" }); sym.textContent = o.ion; B.appendChild(sym);   // 胞外（OM x890 外）
      const gt = svgEl("text", { x: 848, y: o.y + 3, class: "glabel cp-ic-g", "font-size": 7.5, "text-anchor": "end" }); gt.textContent = o.gene;   // 胞质（IM x870 内）
      gt.style.cursor = "pointer";
      const _ionTip = () => "<b>" + esc(o.gene) + "</b> · " + esc(o.rg) + "<br><span class='rx'>" + esc(o.ion) + " transport</span><br><span style='color:#6b6b6b'>" + esc(o.note) + "</span><br><span style='color:#6b6b6b'>click = check ESM protein essentiality →</span>";
      gt.addEventListener("mouseenter", (ev) => tip(ev, _ionTip()));
      gt.addEventListener("mousemove", moveTip); gt.addEventListener("mouseleave", hideTip);
      focusable(gt, o.gene + " — " + o.rg + "(ion-pump gene; check ESM protein essentiality)", () => _flagGene(o.gene), _ionTip);
      B.appendChild(gt);
      // 穿膜弧线（胞外符号 926 → 弧入桶 → 胞质出口 874）——离子粒子沿轨流动(_syncIcParticles·通量门控)；
      // 游走粒子从弧尖端(x872)喷出继续游走消散。2026-08-20 泵带批：直箭头升级为穿膜弧+沿轨粒子。
      const p = svgEl("path", { d: "M922 " + o.y + " C 914 " + o.y + ", 908 " + o.y + ", 900 " + o.y + " C 892 " + o.y + ", 884 " + o.y + ", 874 " + o.y, fill: "none", stroke: o.col, "stroke-width": 2.2, "stroke-linecap": "round", class: "cp-ic-bus cp-ic-ion", id: "ic_ion_" + o.rid, "marker-end": "url(#cparrow)", opacity: 0.55 });
      B.appendChild(p);
    });
    _startIonField();   // 胞内游走+消散动画

    // —— 呼吸链 · 内膜剖面带（2026-08-20 顶部穹顶带批：从右侧 IM 直壁整体上移到穹顶空带 y85-230）——
    // 复合体嵌在一条横向"内膜剖面"双线（y112/124）上：上方=周质侧(H⁺ 泵出)，下方=胞质侧(NADH 上送/H⁺ 回流)。
    // 电子流从纵向改横向——链的顺序（供氢体→泛醌→氧化酶→末端受体 O₂）一眼可读；O₂ 节点升到右上胞外。
    B.appendChild(svgEl("line", { x1: 250, y1: 112, x2: 810, y2: 112, stroke: "#2a7f62", "stroke-width": 1.6, opacity: 0.75 }));   // 内膜剖面·上叶（周质侧）
    B.appendChild(svgEl("line", { x1: 250, y1: 124, x2: 810, y2: 124, stroke: "#2a7f62", "stroke-width": 1.6, opacity: 0.75 }));   // 内膜剖面·下叶（胞质侧）
    lb(248, 106, "periplasmic side ↑", "#565e62", "end"); lb(248, 134, "cytosolic side ↓", "#565e62", "end");
    lb(816, 122, "inner membrane IM cross-section", "#2a7f62", "start");
    lb(300, 86, "periplasmic H⁺ pool (PMF)", "#8a6508", "middle");   // 左置避 O₂→Cyo 弧（弧走 y64-100 右半）
    IC_RAILS.forEach(c => {
      B.appendChild(svgEl("rect", { x: c.x - 16, y: c.y - 13, width: 32, height: 26, rx: 6, fill: c.col, stroke: "#34433d", "stroke-width": 0.9, class: "cp-ic-railbox", id: "ic_rail_" + c.rid, "data-rid": c.rid }));
      const t = svgEl("text", { x: c.x, y: c.y + 3.5, fill: "#fff", "font-size": 8.5, "font-weight": 600, "text-anchor": "middle", class: "cp-ic-comp", id: "ic_g_" + c.rid, "data-rid": c.rid });
      t.textContent = c.lab;
      t.addEventListener("mouseenter", (ev) => _icTip(ev, c.g, c.rid));
      t.addEventListener("mousemove", moveTip); t.addEventListener("mouseleave", hideTip);
      focusable(t, c.lab + " — " + ((_icDesc(c.g) || [])[0] || "respiratory-chain complex") + "(knock out / restore this reaction step)", () => toggleIC(c.rid), () => _icTipHtml(c.g, c.rid));
      B.appendChild(t);
      const st = svgEl("text", { id: "ic_sub_" + c.rid, x: c.x, y: c.y + 40, fill: c.col, "font-size": 9, "font-weight": 400, "text-anchor": "middle" });   // 带 id=loadCircuit 随运行态熄/亮
      st.textContent = c.sub; B.appendChild(st);   // 复合体说明（y158 干净泳道——介于曲线带 y131-152 与 EA 行 y172 之间）
    });
    // H⁺ 泵出（周质侧·短箭头，粒子沿此上涌）：NuoⅠ 泵4·Cyo 泵4·ATPase 回流(合成时向下穿膜)
    B.appendChild(svgEl("path", { d: "M340 103 L340 90", stroke: "#b8860b", "stroke-width": 1.3, fill: "none", "marker-end": "url(#cparrow)", id: "ic_hp_nuo" }));
    B.appendChild(svgEl("path", { d: "M497 103 L497 90", stroke: "#b8860b", "stroke-width": 1.3, fill: "none", "marker-end": "url(#cparrow)", id: "ic_hp_cyo" }));
    B.appendChild(svgEl("path", { d: "M755 88 L755 140", stroke: "none", fill: "none", id: "ic_hp_atp" }));   // 无形轨：H⁺ 穿 ATPase 回流（粒子走它；无氧反转时粒子反向=水解泵出）
    // —— 电子传递链 e⁻ 流（剖面带 y118 横排）：NADH(胞质上送)→NuoⅠ→QH₂→Cyo ⇉ O₂(右上胞外弧入)；QH₂ 分支→Cyd（微氧备用）——
    B.appendChild(svgEl("path", { d: "M272 118 L322 118", stroke: "#c0392b", "stroke-width": 1.6, "marker-end": "url(#cparrow)", fill: "none", id: "ic_etr_nadh" }));      // NADH→NuoⅠ
    B.appendChild(svgEl("path", { d: "M358 118 L487 118", stroke: "#c0392b", "stroke-width": 1.6, "marker-end": "url(#cparrow)", fill: "none", id: "ic_etr_q1" }));        // NuoⅠ→Cyo（QH₂）
    B.appendChild(svgEl("path", { d: "M422 122 C 422 150, 560 152, 598 138 L610 131", stroke: "#7a3b9c", "stroke-width": 1.2, "stroke-dasharray": "3 3", fill: "none", id: "ic_etr_cyd", "marker-end": "url(#cparrow)", opacity: 0.65 })); // QH₂→Cyd 分支（备用·虚线·dip≤152 让开 y158 标签道）
    B.appendChild(svgEl("path", { d: "M963 100 C 830 64, 590 66, 512 96", stroke: "#7a3b9c", "stroke-width": 1.6, fill: "none", id: "ic_etr_o2cyo", "marker-end": "url(#cparrow)" })); // O₂→Cyo（主通路）
    B.appendChild(svgEl("path", { d: "M966 118 C 840 98, 710 90, 646 104", stroke: "#7a3b9c", "stroke-width": 1.1, "stroke-dasharray": "2.5 3", fill: "none", id: "ic_etr_o2cyd", "marker-end": "url(#cparrow)", opacity: 0.4 })); // O₂→Cyd（微氧·淡）
    {   // 链上静态标注带 id(F5-01):无氧发酵「呼吸链熄火」时随弧一起熄灭,loadCircuit 按真通量置 opacity
      const mk = (id, x, y, s, c, anc) => { const t = svgEl("text", { id, x, y, fill: c, "font-size": 9, "text-anchor": anc }); t.textContent = s; B.appendChild(t); };
      mk("ic_lb_nadh", 264, 122, "NADH", "#c0392b", "end");
      mk("ic_lb_q1", 422, 110, "QH₂", "#c0392b", "middle");
      mk("ic_lb_qcyd", 500, 146, "QH₂", "#7a3b9c", "middle");
    }
    // —— 呼吸模式横幅（细胞外·顶部标题带 y6-36，OM 弧(y40 起)之外完全不压细胞）——loadCircuit 按 COND.o2/COND.ea 换文案与底色。
    // 有氧=蓝底·呼吸链主导；无氧=紫底·发酵主导（+EA 时再列交替受体）。id=cp-icrespi。仍可点=切 O₂。
    B.appendChild(svgEl("rect", { id: "cp-icrespi", x: 655, y: 6, width: 372, height: 30, rx: 9, fill: "#2c5fa8", "fill-opacity": 0.12, stroke: "#2c5fa8", "stroke-width": 1.3, style: "cursor:pointer" }));
    focusable(el("cp-icrespi"), "respiration-mode banner (aerobic/anaerobic toggle; locked anaerobic in the SCV scenario)", toggleO2);   // click+键盘统一归 focusable
    const _rmain = svgEl("text", { id: "cp-icrespi-main", x: 841, y: 20, fill: "#2c5fa8", "font-size": 12, "font-weight": 800, "text-anchor": "middle" });
    _rmain.textContent = "aerobic respiration · respiratory chain dominant"; B.appendChild(_rmain);
    const _rsub = svgEl("text", { id: "cp-icrespi-sub", x: 841, y: 32, fill: "#5a6b6b", "font-size": 8, "text-anchor": "middle" });
    _rsub.textContent = "O₂→Cyo bo3·ATP synthase forward, producing ATP"; B.appendChild(_rsub);
    // —— 无氧交替电子受体行（row2 y185·剖面带下方）：Nar/Tor——FNR 无氧诱导的厌氧呼吸臂 ——
    // 醌池馈线×4（id=ic_qfeed_<ea>）从剖面带垂到各臂盒右上角，按臂点亮（loadCircuit 按各臂醌型支真通量）；
    // 点受体徽标 → COND.ea 切换 → map_state(ea=) 开 10mM 供应重解；默认灰=无受体供应（诚实）。
    lb(510, 238, "alternate electron acceptors · anaerobic arm (FNR induced · quinone pool · Moco cofactors)", "#3a7ca5", "middle");
    lb(378, 142, "quinone pool", "#47792f", "end");   // 中性名：Nar 走 mql8、Ttr 当前解走 UQ、Tor/Dms 主承运 DMQ——不挂任一醌型专名
    [[398, "nar"], [530, "ttr"], [662, "tor"]].forEach(([bx, k]) =>
      B.appendChild(svgEl("path", { id: "ic_qfeed_" + k,
        d: "M" + (bx + 43) + " 126 C " + (bx + 43) + " 150, " + (bx + 29) + " 160, " + (bx + 29) + " 172",
        stroke: "#3a7ca5", "stroke-width": 1.1, "stroke-dasharray": "3 3", fill: "none",
        "marker-end": "url(#cparrow)", opacity: 0.45 })));
    B.appendChild(svgEl("path", { id: "ic_qfeed_dmso", d: "M810 126 C 810 150, 823 160, 823 172", stroke: "#3a7ca5", "stroke-width": 1.1, "stroke-dasharray": "3 3", fill: "none", "marker-end": "url(#cparrow)", opacity: 0.45 }));   // 源点挂剖面带右端(双线止于 x810)
    IC_EA.forEach(c => {
      B.appendChild(svgEl("rect", { x: c.x - 16, y: c.y - 13, width: 32, height: 26, rx: 6, fill: c.col, stroke: "#34433d", "stroke-width": 0.9, class: "cp-ic-railbox", id: "ic_rail_" + c.rid, "data-rid": c.rid }));
      const t = svgEl("text", { x: c.x, y: c.y + 3.5, fill: "#fff", "font-size": 8.5, "font-weight": 600, "text-anchor": "middle", class: "cp-ic-comp", id: "ic_g_" + c.rid, "data-rid": c.rid });
      t.textContent = c.lab;
      t.addEventListener("mouseenter", (ev) => _icTip(ev, c.g, c.rid));
      t.addEventListener("mousemove", moveTip); t.addEventListener("mouseleave", hideTip);
      focusable(t, c.lab + " — " + ((_icDesc(c.g) || [])[0] || "anaerobic respiration enzyme") + "(knock out / restore this reaction step)", () => toggleIC(c.rid), () => _icTipHtml(c.g, c.rid));
      B.appendChild(t);
      const st = svgEl("text", { id: "ic_sub_" + c.rid, x: c.x, y: c.y + 26, fill: c.col, "font-size": 9, "font-weight": 400, "text-anchor": "middle" });   // 带 id=loadCircuit 随臂通量熄/亮
      st.textContent = c.sub; B.appendChild(st);
      // 受体徽标（盒左侧·可点切换供应）：供应中=亮粗，否则灰淡
      const bd = svgEl("text", { x: c.x - 22, y: c.y + 3.5, fill: c.col, "font-size": 9.5, "font-weight": 700, "text-anchor": "end", id: "ic_eab_" + c.ea, style: "cursor:pointer" });
      bd.textContent = c.ion;
      const _eaTip = "<b>" + c.ion + " · alternate electron acceptor</b><br><span class='rx'>click = supply/cut off 10 mM (under anoxia)</span><br><span style='color:#6b6b6b'>" + esc(c.sub) + ". Anoxic + NO₃⁻ → µ 0.052→0.359 (Nar(Z) releases 2H⁺ to the periplasm·ATPase back to +24); anoxic + TMAO → 0.161 (Tor periplasmic reaction·no H⁺ pumping·ATPase +4.7); anoxic + S₄O₆²⁻ → 0.208 (Ttr·Salmonella-specific); anoxic + DMSO → 0.161 (Dms·DMQ type).</span>";
      bd.addEventListener("mouseenter", (ev) => tip(ev, _eaTip));
      bd.addEventListener("mousemove", moveTip); bd.addEventListener("mouseleave", hideTip);
      focusable(bd, c.ion + " — alternate electron acceptor (supply/cut off under anoxia)", () => toggleEA(c.ea), _eaTip);
      B.appendChild(bd);
    });
    // Nar 泵 2H⁺ 的上行短轨（Tor 不泵 H⁺——诚实不画）；Ttr 周质面放 2H⁺（W8,同款短轨）
    B.appendChild(svgEl("path", { d: "M398 170 L398 157", stroke: "#b8860b", "stroke-width": 1.3, fill: "none", "marker-end": "url(#cparrow)", id: "ic_hp_nar" }));
    B.appendChild(svgEl("path", { d: "M530 170 L530 157", stroke: "#b8860b", "stroke-width": 1.3, fill: "none", "marker-end": "url(#cparrow)", id: "ic_hp_ttr" }));

    // 乙醛酸支路注解：补偿通路，乙酸/C₂ 源上整支点亮（实测 ICL 4.63/MALS 4.65）；葡萄糖+有氧下
    // ICL=0、MALS 微载 0.024（弦近静态，肉眼读作静默）——实测口径见 sal_core.DESC.aceA/aceB。贴 glx 区
    lb(208, 748, "mixed-acid fermentation · anaerobic gut phenotype → short-jump secretion to the left wall", "#6f572b", "start");

    // —— 模块间曲线总线（平滑 S 曲线）——
    IC_BUSES.forEach(b => {
      const p = IC_NODES[b.a], q = IC_NODES[b.b]; if (!p || !q) return;
      if (IC_ALIAS.has(b.rid)) return;   // 等价分身(同池胞质复制)不画连线——同名即同池，虚线反而添噪
      const conn = !b.g;
      const path = svgEl("path", { d: _elbow(p, q), fill: "none", "stroke-width": conn ? 1.4 : 2.4, "marker-end": conn ? "" : "url(#cparrow)",
        stroke: conn ? "#9aa6a0" : IC_MODCOLOR[b.a.split(".")[0]], "stroke-dasharray": conn ? "4 4" : "none", class: "cp-ic-bus", id: "ic_b_" + b.rid + (b.g ? "_" + b.g : ""), "data-rid": b.rid, opacity: 0.55 });
      W.appendChild(path);
      if (b.g) {
        const mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
        const t = svgEl("text", { x: mid[0], y: mid[1] - 5, class: "glabel cp-ic-blab cp-ic-g", id: "ic_g_" + b.rid + (b.g ? "_" + b.g : ""), "data-rid": b.rid, "text-anchor": "middle" });
        t.setAttribute("fill", IC_MODCOLOR[b.a.split(".")[0]]);
        t.textContent = b.g;
        t.addEventListener("mouseenter", (ev) => _icTip(ev, b.g, b.rid));
        t.addEventListener("mousemove", moveTip); t.addEventListener("mouseleave", hideTip);
        focusable(t, b.g + " — " + ((_icDesc(b.g) || [])[0] || "transport/bus reaction") + "(knock out / restore this reaction step)", () => toggleIC(b.rid), () => _icTipHtml(b.g, b.rid));
        L.appendChild(t);   // 顶层标签层（总线路径在 W,命中线在 E 都后画——标签不提到最上层会被盖住）
      }
    });

    // —— 模块内边：TCA 用向外凸的弧（成环）；fan 汇聚边用扇形贝塞尔；via 折点走折线；其余直线 ——
    // 平行边（同 a→b 的多条基因边）第 2 条起自动错开弧度：同一直线上两条酶边完全重合无法分辨，
    // 自动 bow=±18 起步（fabB/fabG、murA/glmU、ilvC/ilvD 等折叠对不用再手工配置）。
    const _parBow = (() => {
      const seen = {};
      IC_EDGES.forEach(e => { const k = e.a + "→" + e.b; seen[k] = (seen[k] || 0) + 1; });
      const idx = {};
      return (e) => {
        const k = e.a + "→" + e.b;
        idx[k] = (idx[k] == null ? -1 : idx[k]) + 1;
        return seen[k] > 1 && e.bow == null && idx[k] > 0 ? (idx[k] % 2 ? 18 : -18) * Math.ceil(idx[k] / 2) : e.bow;
      };
    })();
    const _parTally = {};   // 标签 stagger 计数（与 _parBow 的 idx 分开：只对有基因的边计数）
    IC_EDGES.forEach(e => {
      const p = IC_NODES[e.a], q = IC_NODES[e.b]; if (!p || !q) return;
      const via = e.via ? IC_NODES[e.via] : null;
      const bow = e.via ? e.bow : _parBow(e);
      const conn = !e.g, d = e.m === "tca" ? _quadBow(p, q) : (via ? "M" + p[0] + " " + p[1] + " L" + via[0] + " " + via[1] + " L" + q[0] + " " + q[1] : (bow != null ? _fanBow(p, q, bow) : null));   // via 折点优先于 bow（长线走折线不穿拟核）
      const edge = d
        ? svgEl("path", { d: d, fill: "none", "stroke-width": conn ? 1.4 : (e.sal ? 2.9 : 2.1), "marker-end": conn ? "" : "url(#cparrow)", "stroke-linecap": "round", class: "edge", id: "ic_e_" + e.rid + (e.g ? "_" + e.g : ""), "data-rid": e.rid })
        : svgEl("line", { x1: p[0], y1: p[1], x2: q[0], y2: q[1], "stroke-width": conn ? 1.4 : (e.sal ? 2.9 : 2.1), "marker-end": conn ? "" : "url(#cparrow)", "stroke-linecap": "round", class: "edge", id: "ic_e_" + e.rid + (e.g ? "_" + e.g : ""), "data-rid": e.rid });
      edge.style.stroke = conn ? (e.m ? IC_MODCOLOR[e.m] : "#c2c9c4") : IC_MODCOLOR[e.m];
      // W3.6 双层语义：共有核心边降不透明度(退后)，结构 stub 更淡但带分区色，沙门专属边(sal:1)全亮
      edge.style.opacity = e.sal ? 0.96 : (conn && e.m ? 0.5 : 0.66);
      if (e.rev) edge.setAttribute("stroke-dasharray", "5 3");
      E.appendChild(edge);
      if (e.rid === "_icoaa") {   // TCA 闭环弧标注：OAA+AcCoA→Cit 是同一个柠檬酸合酶(CS)，避免被当成死胡同
        const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
        const lt = svgEl("text", { x: mx - 4, y: my - 8, "font-size": 7.5, fill: "#565e62", "text-anchor": "end", class: "glabel" });
        lt.textContent = "↺CS"; E.appendChild(lt);
      }
      if (e.g) {
        const hit = d ? svgEl("path", { d: d, class: "hit", fill: "none" }) : svgEl("line", { x1: p[0], y1: p[1], x2: q[0], y2: q[1], class: "hit" });
        hit.addEventListener("click", () => toggleIC(e.rid));
        hit.addEventListener("mouseenter", (ev) => _icTip(ev, e.g, e.rid));
        hit.addEventListener("mousemove", moveTip); hit.addEventListener("mouseleave", hideTip);
        E.appendChild(hit);
        // 标签定位：fan 弧挂曲线中点(贝塞尔 t=0.5)再沿法线外推 9px(方向随 bow 符号)；
        // cof/pl 带的直边也走同一路径(向法线正侧推,进相邻行间隙)——密集带里直线规则会把标签压到节点上。
        // 平行边标签沿弧 stagger：同一 (a,b) 对的第 i 条标签取 t=0.32/0.5/0.68 三档，密集扇(pur 8 条/rib 链)不再叠成一点。
        const pk = e.a + "→" + e.b; _parTally[pk] = (_parTally[pk] == null ? -1 : _parTally[pk]) + 1;
        const stag = _parTally[pk], tPar = [0.5, 0.3, 0.7, 0.18, 0.82, 0.42, 0.58, 0.26][Math.min(stag, 7)];
        let mx = p[0] + (q[0] - p[0]) * 0.5, my = p[1] + (q[1] - p[1]) * 0.5;
        if (via) { const off = e.bow || 0, dyv = via[1] - p[1], dxv = via[0] - p[0];
          const t = Math.max(0.12, Math.min(0.62, 0.26 + off * 0.009));            // bow 作纵向错位系数：thiF~0.28 … thiS~0.62（不压 TCA 环）
          mx = p[0] + dxv * t; my = p[1] + dyv * t; }   // via 折线：标签沿第一段错开（5 条同泳道不叠）
        if (bow != null || e.m === "cof" || e.m === "pl" || e.m === "scv") {
          const pt = bow != null ? _fanBowPt(p, q, bow, tPar) : [mx, my];
          let nx = -(q[1] - p[1]), ny = q[0] - p[0]; const L = Math.hypot(nx, ny) || 1; nx /= L; ny /= L;
          const s = bow != null ? (bow >= 0 ? 1 : -1) : 1;
          mx = pt[0] + nx * (9 + (stag > 2 ? 5 : 0)) * s; my = pt[1] + ny * (9 + (stag > 2 ? 5 : 0)) * s;
        }
        const vert = Math.abs(p[0] - q[0]) < 2;
        // TCA 环：酶名放环外侧（背离环心），避免在环中段扎堆重叠；其余：竖直边右侧、横/斜边上方
        let lx, ly, anc;
        if (e.m === "tca") {
          let ox = mx - TCAC[0], oy = my - TCAC[1]; const L = Math.hypot(ox, oy) || 1; ox /= L; oy /= L;
          lx = mx + ox * 17; ly = my + oy * 17 + 3; anc = "middle";
        } else if (vert) { lx = p[0] + 15; ly = my + 4; anc = "start"; }
        else if (e.m === "cof" || e.m === "pl" || e.m === "scv") { lx = mx; ly = my + 3; anc = "middle"; }   // cof/pl 带：直接用法线外推后的中点(上面算好)
        else { lx = p[0] + (q[0] - p[0]) * 0.62; ly = p[1] + (q[1] - p[1]) * 0.62 - 7;
          if (bow != null && e.m === "nuc") ly += (my - ly) * 0.62;   // 嘌呤扇(10+条平行边)标签 y 向扇点错开——0.62 线上的 y 全等，stagger 表 8 槽饱和后 3 条叠成一点(2026-08-19 purK 补入即现)
          anc = "middle"; }  // 偏向产物端，扇形发散不扎堆
        const t = svgEl("text", { x: lx, y: ly, class: "glabel cp-ic-g" + (_isEss(e.g) ? " ess" : ""), id: "ic_g_" + e.rid + (e.g ? "_" + e.g : ""), "data-rid": e.rid, "text-anchor": anc, "font-size": e.sal ? 9 : null, "font-weight": e.sal ? 600 : null });
        t.textContent = e.g;
        t.addEventListener("mouseenter", (ev) => _icTip(ev, e.g, e.rid));
        t.addEventListener("mousemove", moveTip); t.addEventListener("mouseleave", hideTip);
        focusable(t, e.g + " — " + ((_icDesc(e.g) || [])[0] || "metabolic enzyme") + "(knock out / restore this reaction step)", () => toggleIC(e.rid), () => _icTipHtml(e.g, e.rid));
        L.appendChild(t);   // 顶层标签层:命中线同循环先入 E,后绘边命中线会压住先绘标签(SVG 无 z-index)
      }
    });

    // 代谢物节点（节点/标签更大）
    for (const key in IC_NODES) {
      const c = IC_NODES[key], met = key.split(".")[1];
      // 隐形折点(仅布局用):id 以小写 i 结尾的 *i 中间点不画圆/不挂悬停——只是边折线拐点
      if (/^[a-z]+[A-Za-z0-9]*i$/.test(met) && !IC_NLAB[met]) continue;
      // O₂ 节点：可点切换有氧↔无氧（实时重解 pFBA）。2026-08-20 O₂ 主题批放大 2×：
      // 大脉冲环 + 大徽标 + 呼吸模式横幅（cp-icrespi），全图最醒目的调控开关。
      if (key === "ext.O2") {
        N.appendChild(svgEl("circle", { cx: c[0], cy: c[1], r: 20, fill: "none", stroke: "#7a3b9c", "stroke-width": 1.6, "stroke-dasharray": "4 3", class: "cp-ic-o2ring", id: "ic_o2ring" }));
        N.appendChild(svgEl("circle", { cx: c[0], cy: c[1], r: 12, class: "node", id: "ic_o2node", fill: "#2c5fa8", stroke: "#fff", "stroke-width": 1.6 }));
        const nl = svgEl("text", { x: c[0], y: c[1] - 26, class: "nlabel cp-ic-nlab", "font-size": 13, "font-weight": 700 }); nl.textContent = "O₂ oxygen"; N.appendChild(nl);
        const bd = svgEl("text", { x: c[0], y: c[1] + 36, fill: "#7a3b9c", "font-size": 12.5, "font-weight": 800, "text-anchor": "middle", id: "cp-ico2" }); bd.textContent = COND.o2 === "anoxic" ? "anaerobic" : "aerobic"; N.appendChild(bd);
        const hint = svgEl("text", { x: c[0], y: c[1] + 48, fill: "#5a6b6b", "font-size": 8, "text-anchor": "middle" }); hint.textContent = "click to switch respiration mode"; N.appendChild(hint);
        const h = svgEl("circle", { cx: c[0], cy: c[1], r: 26, fill: "transparent", style: "cursor:pointer" });
        const _o2Tip = "<b>O₂ · oxygen regulation (master switch of the whole map)</b><br><span class='rx'>click the node to toggle aerobic ↔ anaerobic (pFBA recomputed)</span><br><span style='color:#6b6b6b'>Aerobic: the Cyo bo3 oxidase carries flux and ATP synthase runs forward producing ATP (live values in the banner and KPI strip).<br>Anaerobic: the respiratory chain flux falls to zero, ATP synthase <b style='color:#c0392b'>reverses and consumes ATP</b> to preserve the proton-motive force, TCA collapses, fermentation surges (PFL/formate/acetate/ethanol), essentiality re-ranks.<br>Under anoxia, click the <b>NO₃⁻/TMAO/DMSO</b> badge on the respiratory-chain row → alternate-electron-acceptor respiration (FNR regulation); there is also <b>S₄O₆²⁻ (Ttr·tetrathionate, Salmonella-specific)</b>.<br><b>Maltose/galactose + anoxia still grows by fermentation</b> (0.457/0.163 — gut sugars are the real carbon sources of the host scenario); acetate + anoxia cannot grow, but with <b>NO₃⁻</b> supplied, acetate/succinate recover to ~0.17/~0.34 (Nar respiration closes the redox gap of C₂/C₄ sources).<b>The SCV scenario is strictly anaerobic</b> (phagosomal O₂ is exhausted by the host respiratory burst; the O₂ switch is locked) and automatically carries the S₄O₆²⁻ receptor + host iron limitation (trace Fe³⁺).</span>";
        h.addEventListener("mouseenter", (ev) => tip(ev, _o2Tip));
        focusable(h, "O₂ oxygen · respiration mode switch (aerobic/anaerobic; locked in the SCV scenario)", toggleO2, _o2Tip);
        h.addEventListener("mousemove", moveTip); h.addEventListener("mouseleave", hideTip);
        N.appendChild(h);
        continue;
      }
      const cls = _icNodeClass(key);
      const _salN = key.startsWith("scv.") || key.startsWith("gut.");   // 沙门专属带节点放大
      if (cls === "biomass") N.appendChild(svgEl("circle", { cx: c[0], cy: c[1], r: 7, fill: "none", stroke: "#c9a028", "stroke-width": 1.4, class: "halo" }));
      else if (cls === "byprod") N.appendChild(svgEl("circle", { cx: c[0], cy: c[1], r: 7, fill: "none", stroke: "#b8860b", "stroke-width": 1.3, "stroke-dasharray": "2.5 2", class: "halo" }));
      N.appendChild(svgEl("circle", { cx: c[0], cy: c[1], r: _salN ? 4.8 : 3.8, class: "node", fill: IC_MODCOLOR[key.split(".")[0]] || "#c9d2cc" }));
      if (IC_NLAB[met]) {
        const t = svgEl("text", { x: c[0] - 6, y: c[1] - 8, class: "nlabel cp-ic-nlab" });
        if (_salN) { t.setAttribute("fill", IC_MODCOLOR[key.split(".")[0]]); t.setAttribute("font-weight", 600); t.setAttribute("font-size", 9); }   // W3.6: 沙门专属节点标签带色
        if (c[0] > 855) { t.setAttribute("x", c[0] - 9); t.setAttribute("text-anchor", "end"); }   // W8: 贴内膜右缘节点(周质带)标签内收,别戳穿外膜
        t.textContent = IC_NLAB[met]; N.appendChild(t);
      }
      const h = svgEl("circle", { cx: c[0], cy: c[1], r: 12, fill: "transparent", style: "cursor:help" });
      h.addEventListener("mouseenter", (ev) => _icNodeTip(ev, key)); h.addEventListener("mousemove", moveTip); h.addEventListener("mouseleave", hideTip);
      N.appendChild(h);
    }

    // —— 基因组层（拟核带）：核苷酸网格(左) + SPI-1/2 致病岛基因轨道(右) ——
    _renderGenome(B, lb);

    // —— 🌀 鞭毛装置（底部极，结构基因点→档案；非代谢）+ 动态调控级联 ——
    _renderEnvelopeIdentity(B, lb);   // W3.5:O-抗原毛刷/SPI-1 针×3/菌毛×4(沙门包膜身份)
    _renderFlagella(B, lb);
    _renderMetabolosome(W);           // W3.5:pdu 微区室多面体(胞内细胞器,容 pdu 链)
    _renderScvFrame(B, lb);           // W3.5:SCV 宿主吞噬体膜框+SPI-2 针穿膜(胞内叙事)
    _startFlagAnim();

    _declashLabels(svg);
    // 批2 起 ic 总图内不再放「→分层图」跳转标签（遮挡内容）：去分层图走工具栏视图切换，
    // 分层图内的 🌐 chip / 衔接 chip 反向跳回 ic 仍保留。
   // 渲染后防碰撞：可点标签贪心微调（消 O₂/离子泵/壁链/扇形标签最后残余重叠）

    const _introHtml = "<b>Salmonella metabolic overview (LT2) · a portrait of the pathogen inside the host phagosome</b> — a compartment-anatomy frame + pathway modules + a pathogenicity-island genome-coordinate panel (schematic zoning, not histology); a two-layer composition <b>telling it apart from the E. coli map at a glance</b>: <b style='color:#a35242'>colored and thickened = Salmonella-specific</b> (gut sugar entries · the four anaerobic respiration arms Nar/Tor/Ttr/Dms + the Frd fumarate branch · the intracellular survival band salmochelin/B12/pdu), <b style='color:#6b7670'>thin lines = the Enterobacteriaceae-shared core (same pathway colors)</b> (glycolysis/TCA skeleton + key drug targets, isomorphic to E. coli — the full 200+ step version is on the E. coli cell map; the Salmonella map keeps only representative edges)." +
      "Envelope identity (surface apparatus E. coli lacks): peritrichous flagella (6 drawn · literature counts several to ~10 per cell) · SPI-1 needles ×3 · SPI-2 trans-envelope needle · O-antigen Abequose (rfbJ/rfbV) brush · fimbriae ×4.<b>Genome panel (two pages)</b>: the default «Expression» page = a CGView-style chromosome circle (62.0–62.7c = SPI-1 · 30.4–30.9c = SPI-2) + a <b>pSLT virulence-plasmid mini-ring</b> (93.9 kb · 102 CDS · rep/pef/rck/spv/tra function-arc segments; spv brightness is drawn as reported in the literature, not measured) + median-TPM summary bars (SalCom S5 measured); the «Genome tracks» page at the upper right holds Artemis-style linear to-scale dual tracks (real LT2 GFF3 coordinates · arrow boxes = transcription direction · color = functional class) + the category legend + the off-island effector loci row (measured centisome positions).<b>Expression state switches with the scenario</b> — extracellular·lumen = SPI-1 expression (invasion phase), intracellular·SCV = SPI-2 expression (survival phase); the <b>median TPM bars</b> and gene boxes scale in real time, and a pulsing gene cassette indicates ongoing expression; click a gene for its ESM card. The nucleoid is literally the cytosolic DNA region." +
      "<b>Key interactions</b>: ① <b>click the O₂ node at the top right</b> to toggle aerobic ↔ anaerobic (recomputed via pFBA): the respiratory chain flux falls to zero, ATP synthase reverses, fermentation surges, µ 0.478→0.052; the anaerobic arm offers <b>four acceptors NO₃⁻/TMAO/S₄O₆²⁻/DMSO</b> (Ttr = Salmonella-specific); <b>choosing the SCV intracellular (stress) medium</b> = anaerobic + tetrathionate receptor + host iron limitation (trace Fe³⁺ / limited Mg²⁺) → <b>salmochelin+pdu+ttr+B12 all four uptake/recycling pathways are activated, iroC becomes essential, µ = 0.233</b> — 12-PD coupled to ttr respiration (the classic inflamed-gut story);<b>the B12 branch is activated because cofactor turnover is included in the model accounting</b> (1% PPDD cofactor inactivation per turnover → the uptake and reactivation routes are activated; de novo synthesis backs them up, taking over only when external B12 is off — see /docs chapter 07);" +
      "② <b>asd</b> · essential (the only source of ASA → Lys/Met/Thr and of wall mDAP); ③ <b>amber enzyme names</b> = lethal when knocked out under the current condition (GEM ground truth · changes with carbon source/O₂/SCV), hover for ESM protein essentiality;" +
      "④ <b>SPI-1/SPI-2 needles and flagellar genes</b> → ESM card on click (virulence genes are not in the GEM); ⑤ <b>click an enzyme name to knock out that reaction step</b> and watch fluxes re-route (the perturbation panel knocks out a single gene); ⑥ E. coli-isomorphic details trimmed here (mid amino-acid families / purine fan / full cofactor chains) remain queryable gene by gene in the perturbation panel and ESM cards.";
    el("cp-minfo").innerHTML = _introHtml;
    IC_INTRO = _introHtml;   // 存介绍长文:复原/换条件回到无敲除态时回写(防旧 KO 摘要残留,见 loadCircuit)
  }

  let _lcSeq = 0;   // F3(体检): 竞态守卫——快速连点 KO/换条件时,旧回包按序号丢弃
  // P4a 快照注记: 快照地板只含单 token KO bundle——组合敲除不求解不冒充(图保留 WT 通量+红 KO 标),
  // 如实注记;快照不含当前条件/敲除时同样注记且不空转重试(换条件/复原即自然重载)。
  function _snapT(key) { return (window.CMCORE && CMCORE.t) ? CMCORE.t(key) : key; }
  function _snapMultiKO() { return KO.size > 1 && window.CMCORE && CMCORE.snapState && CMCORE.snapState() === "snapshot"; }
  let IC_INTRO = "";   // renderCircuit 写入的介绍长文:复原/换条件(KO 清空)后回写,防旧敲除摘要残留
  async function loadCircuit() {
    if (window.SCPX.curView() !== "ic") return;   // W7: 已切走的视图不回写(setview 竞态——ic 慢回包会盖掉 spi 的 KPI 注记)
    const seq = ++_lcSeq;
    const medium = el("cp-medium").value;
    const o2k = medium + "|" + COND.o2 + "|" + _eaNum();           // O₂ + 交替受体状态进缓存键
    const o2v = _o2Num(), eav = _eaNum();
    let base = null, d = null, failMsg = "";
    try {
      if (!BASE_IC[o2k]) BASE_IC[o2k] = await fetchMapGenes("", IC_RIDS, medium, o2v, eav);
      if (seq !== _lcSeq || window.SCPX.curView() !== "ic") return;   // await 期间可能已切视图/已发新请求
      if (!BASE_IC[o2k]) BASE_IC[o2k] = await fetchMapGenes("", IC_RIDS, medium, o2v, eav);   // 双触发兜底重试一次
      base = BASE_IC[o2k];
      d = base;
      if (KO.size && !_snapMultiKO()) d = await fetchMapGenes([...KO].join(","), IC_RIDS, medium, o2v, eav);
      if (seq !== _lcSeq || window.SCPX.curView() !== "ic") return;
    } catch (e) {
      if (seq !== _lcSeq) return;
      const rawMsg = String((e && e.message) || e);
      if (rawMsg.indexOf("snapshot_unavailable") === 0) {   // P4a: 快照不含此条件/敲除 → 注记,不空转重试
        const mi = el("cp-minfo");
        if (mi) mi.innerHTML = '<span style="color:#b8860b">⚠ ' + esc(_snapT("sal.snapUnavail")) + "</span>";
        return;
      }
      failMsg = rawMsg;
    }
    if (failMsg || !base || !base.fluxes || (KO.size && (!d || !d.fluxes))) {
      // 求解忙(锁 60s 超时)或接口失败: 绝不抛错、绝不回退 WT 通量冒充 KO 结果
      // (2026-11-25 体检 F2: 旧代码 `if (!d) d = base` 曾让 KO 失败显示成
      // 「生长几乎不变(旁路/同工酶补偿)」——比崩溃更误导)。图保持当前状态
      // (静态解剖或上一帧通量),提示 + 5 秒自动重试。
      const mi = el("cp-minfo");
      if (mi && !mi.dataset.busyNote) {
        mi.dataset.busyNote = "1";
        const _koFail = KO.size && failMsg;
        mi.innerHTML = _koFail
          ? '<span style="color:var(--error)">✕ knockout solve failed (' + esc(failMsg) + ') — keeping the current display; retrying automatically in 5 s.</span>'
          : '<span style="color:#b8860b">the metabolic solve is busy; flux particles are missing — retrying in 5 s.</span>';
      }
      setTimeout(() => { const m = el("cp-minfo"); if (m) delete m.dataset.busyNote;
        if (window.SCPX.curView() === "ic") loadCircuit(); }, 5000);
      return;
    }
    const F = d.fluxes || {}, BF = base.fluxes || {};
    _lastFlux = F;                                               // W9: 供 _cpExprTip 悬停读通量态
    // F7-13: EA 臂渲染取值(FA/BFA)=代表 rid 处写同酶系族之和,其余 rid 原值——单支读数在
    // pFBA 落备选支时会「徽标亮而边暗」/乙酸+no3 整臂熄灭。副本写入,不碰 F/BF 本体
    // (BASE_IC 缓存对象被二次求和污染会滚雪球)。BF 同式:sty 的 up/dn 增减幅比较才同口径。
    const FA = Object.assign({}, F), BFA = Object.assign({}, BF);
    const _famSign = (M, fam) => {   // 画向=族内 |通量| 最大支的符号(代表支恰为 0 时按旧式默认正向会画错向)
      let bv = 0, bs = 1;
      for (const r of fam) { const v = Math.abs(M[r] || 0); if (v > bv) { bv = v; bs = Math.sign(M[r]) || 1; } }
      return bs;
    };
    for (const rep in EA_FAMILY) {
      const fam = EA_FAMILY[rep];
      const s1 = fam.reduce((a, r) => a + Math.abs(F[r] || 0), 0);
      const s0 = fam.reduce((a, r) => a + Math.abs(BF[r] || 0), 0);
      if (s1 > 0.01) FA[rep] = _famSign(F, fam) * s1;
      if (s0 > 0.01) BFA[rep] = _famSign(BF, fam) * s0;
    }
    const _cpScv = _scvMode();                                   // W9: 场景快照(sty 的 cp-expr 分支用;下方 1189 行的 scv 是同一判定)
    { const m = el("cp-minfo"); if (m && m.dataset.busyNote) { delete m.dataset.busyNote; m.innerHTML = ""; } }   // 成功后清掉忙提示
    { const m = el("cp-minfo");   // 复原/换条件后 KO 已清 → 回写介绍长文,否则上一轮「已敲(N)」摘要残留、与 WT 图/KPI 自相矛盾
      if (m && !KO.size && !_lastAct() && IC_INTRO) m.innerHTML = IC_INTRO; }
    _icPmf = Math.abs(F.ATPS4rpp || 0);                          // PMF 代理 → 鞭毛转速 + 粒子
    const sty = (elNode, rid) => {
      if (!elNode) return;
      if (!elNode.dataset.bcls) elNode.dataset.bcls = elNode.getAttribute("class") || "edge";  // 记住 base class（edge / cp-ic-bus / cp-ic-rail）
      elNode.setAttribute("class", elNode.dataset.bcls);                                      // 复位状态类
      if (!rid || rid.startsWith("_ic")) {
        if (IC_ALIAS.has(rid)) { elNode.style.stroke = "#c2c9c4"; elNode.style.strokeWidth = "1"; elNode.style.opacity = "0.45"; elNode.removeAttribute("marker-end"); elNode.removeAttribute("marker-start"); }   // 同池分身：淡化·无箭头（不是流向，是同一个池）
        else { elNode.style.stroke = elNode.dataset.base || "#9aa6a0"; elNode.style.strokeWidth = "1.5"; elNode.style.opacity = elNode.dataset.base ? 0.5 : ""; elNode.setAttribute("marker-end", "url(#cparrow)"); elNode.removeAttribute("marker-start"); }   // 结构连接（闭环/收缩 stub/穿膜/外排）：带分区色的淡线 + 浅箭头标方向
        return;
      }
      if (KO.has(rid)) { elNode.classList.add("ko"); elNode.style.stroke = "var(--error)"; elNode.style.strokeWidth = "2.4px"; elNode.style.opacity = ""; elNode.removeAttribute("stroke-dasharray"); elNode.removeAttribute("marker-start"); elNode.setAttribute("marker-end", ""); return; }
      const f = FA[rid]; if (f == null) return;
      const af = Math.abs(f);
      // 辅酶/磷脂带（cof/pl，dataset.sens）生理通量极小（10⁻⁴量级）但真实在跑：低阈值 + ×300 视觉标度，
      // 否则四舍五入后 <0.01 全被画成"关"（其余通路沿用 0.01 阈值）。
      const cof = elNode.dataset.sens === "cof";
      const sens = cof ? 0.000001 : 0.01, scale = cof ? 300 : 1;   // 2026-08-18: 5e-5→1e-6 让生物素链(1.8e-6)也显示为细线
      if (af < sens) {
        elNode.classList.add("off");
        // W3.6: 沙门专属边没通量时仍保持带色（细+虚线）——"通路在模型·底物不供"但不退场成无名灰
        if (elNode.dataset.sal) { elNode.style.stroke = elNode.dataset.base || "#a35242"; elNode.style.strokeWidth = "1.6px"; elNode.style.opacity = "0.55"; elNode.setAttribute("stroke-dasharray", "5 4"); }
        else { elNode.style.stroke = ""; elNode.style.strokeWidth = ""; elNode.style.opacity = ""; elNode.removeAttribute("stroke-dasharray"); }
        // W9 cp-expr:"表达-但-零通量"——SalCom 场景 TPM 过阈而 LP 通量为 0 → 叠加脉冲虚线(CSS .edge.cp-expr)。
        // 必须挂在 sty 内(每次 reload 都会复位 class);KO 分支提前 return,KO 视觉优先不受影响。
        const _ce = CP_EXPR[rid];
        if (_ce && (_cpScv ? _ce.scv : _ce.gut) > 30) {
          elNode.classList.add("cp-expr");
          elNode.removeAttribute("stroke-dasharray");   // sal 分支的 attribute 会让 CSS 的 2 3 失效,摘掉
        }
        elNode.removeAttribute("marker-start"); elNode.setAttribute("marker-end", ""); return;
      }
      const w0 = Math.abs(BFA[rid] || 0);
      const up = af > w0 * 1.4 + sens, dn = af < w0 * 0.6 - sens;
      elNode.classList.add("cp-flow");
      elNode.style.opacity = elNode.dataset.sal ? 0.96 : "";     // W3.6: 复位 off 态的淡化/虚线（非 sal 维持渲染期 .66）
      elNode.removeAttribute("stroke-dasharray");
      elNode.style.stroke = up ? "#0d7a5f" : dn ? "#8a6d1a" : (elNode.dataset.base || "#2a7f62");
      elNode.style.strokeWidth = (1.5 + Math.min(5.5, (af * scale) / 3.4) + (elNode.dataset.sal ? 0.9 : 0)) + "px";   // W3.6: 沙门专属边加粗
      const rev = (FLIP_RXNS.has(rid) ? -f : f) < 0;   // ASPTA/GLUDy/SUCOAS 等 BiGG 反写：翻号
      elNode.setAttribute("marker-end", rev ? "" : "url(#cparrow)");
      elNode.setAttribute("marker-start", rev ? "url(#cparrow)" : "");
      elNode.style.animationDuration = Math.max(0.4, Math.min(3, 7 / Math.max(af * scale, 0.05))) + "s";
      elNode.style.animationDirection = rev ? "reverse" : "normal";
    };
    const _styleRid = (rid, base, sens, sal) => {   // 一个 rid 可能对应多条边（共用反应）：给同 rid 的所有元素统一上色
      document.querySelectorAll('#cp-cellmap [data-rid="' + rid + '"]').forEach(n => {
        if (n.tagName === "text") return;      // 标签(.glabel/.cp-ic-comp)用 fill/CSS 管，不做通量 stroke（避免给白字描边）
        if (base) n.dataset.base = base;
        if (sens) n.dataset.sens = "cof";
        if (sal) n.dataset.sal = "1";          // W3.6: 沙门专属边（加粗)
        sty(n, rid);
      });
    };
    IC_EDGES.forEach(e => _styleRid(e.rid, IC_MODCOLOR[e.m] || "#2a7f62", e.m === "cof" || e.m === "pl" || e.m === "scv", e.sal));
    IC_BUSES.forEach(b => _styleRid(b.rid, IC_MODCOLOR[b.a.split(".")[0]] || "#2a7f62", (b.a.split(".")[0]) === "cof" || (b.a.split(".")[0]) === "pl"));
    IC_RAILS.forEach(r => _styleRid(r.rid, null, false));
    IC_EA.forEach(r => _styleRid(r.rid, null, false));
    {   // W8: Ttr 徽标盒亮灯 = 三条醌醇支之和(FA 代表位已=族和,单支是 pFBA 退化备选,通量可能落在 2/3 支)
      const tetF = Math.abs(FA.TETDHpp1 || 0);
      const on = tetF > 0.01 && !KO.has("TETDHpp1");
      const box = el("ic_rail_TETDHpp1");
      if (box) { box.classList.remove("off", "cp-flow"); box.classList.add(on ? "cp-flow" : "off"); }
    }
    {   // W10: Dms 徽标盒亮灯 = 两支醌醇型之和(1pp=mql8 是退化备选,KO 2pp 时 pFBA 切过去)
      const dmsF = Math.abs(FA.DMSOR2pp || 0);
      const on = dmsF > 0.01 && !KO.has("DMSOR2pp") && !KO.has("DMSOR1pp");
      const box = el("ic_rail_DMSOR2pp");
      if (box) { box.classList.remove("off", "cp-flow"); box.classList.add(on ? "cp-flow" : "off"); }
    }
    _styleIons(F);                                               // 离子泵桶 + 内流路径按 EX 通量上色

    // 乙酸通道（_iceff_ac）方向随 EX_ac_e 符号翻转：乙酸为碳源（EX<0 摄取）→ 箭头反向指入胞 + 碳源蓝；
    // 溢流（EX>0）→ 出胞琥珀色；无流 → 结构灰（sty 里已置）。其余发酵产物通道只做分泌，不翻。
    const acE = el("ic_b__iceff_ac");
    if (acE) {
      const fex = F["EX_ac_e"];
      if (fex != null && fex < -0.01) {
        acE.setAttribute("marker-start", "url(#cparrow)"); acE.setAttribute("marker-end", "");
        acE.style.stroke = "#2c5fa8"; acE.style.strokeWidth = "2px"; acE.style.opacity = "";
      } else if (fex != null && fex > 0.01) {
        acE.setAttribute("marker-end", "url(#cparrow)"); acE.setAttribute("marker-start", "");
        acE.style.stroke = "#b8860b"; acE.style.strokeWidth = "2px"; acE.style.opacity = "";
      }
    }

    // O₂ 节点视觉：无氧→灰；NuoⅠ/Cyo/Cyd/ATP 合酶随通量自动变（ATP 合酶反向=红、归零=灰）。
    // 呼吸模式横幅（cp-icrespi*）按 COND.o2/COND.ea/当前 µ 换文案；交替受体徽标亮暗=供应状态。
    const o2n = el("ic_o2node"), o2bd = el("cp-ico2");
    if (o2n) o2n.setAttribute("fill", COND.o2 === "anoxic" ? "#6d7873" : "#2c5fa8");
    if (o2bd) o2bd.textContent = COND.o2 === "anoxic" ? "anaerobic" : "aerobic";
    const _rb = el("cp-icrespi"), _rm = el("cp-icrespi-main"), _rs = el("cp-icrespi-sub");
    const eaTxt = { no3: "＋NO₃⁻ nitrate respiration", tmao: "＋TMAO respiration", tet: "＋S₄O₆²⁻ tetrathionate respiration", dmso: "＋DMSO respiration" }[COND.ea] || "";
    if (_rb && _rm && _rs) {
      const air = COND.o2 === "air";
      const scvTet = _scvMode() && Math.abs(FA.TETDHpp1 || 0) > 0.01;   // W8: SCV 压力版=四硫酸盐呼吸在场(FA 代表位=三支之和)
      _rb.setAttribute("fill", air ? "#2c5fa8" : eaTxt ? "#3a7ca5" : scvTet ? "#a35242" : "#7a3b9c");
      _rb.setAttribute("stroke", air ? "#2c5fa8" : eaTxt ? "#3a7ca5" : scvTet ? "#a35242" : "#7a3b9c");
      _rm.setAttribute("fill", air ? "#2c5fa8" : eaTxt ? "#3a7ca5" : scvTet ? "#a35242" : "#7a3b9c");
      _rm.textContent = air ? "aerobic respiration · respiratory chain dominant" : (eaTxt ? "anaerobic " + eaTxt : scvTet ? "anaerobic · tetrathionate respiration (Ttr)" : "Anaerobic fermentation · respiratory-chain flux at zero");
      const atpF = F.ATPS4rpp || 0;
      const atpS = v => Math.abs(v) >= 10 ? v.toFixed(0) : v.toFixed(1);   // |v|≥10 整数、<10 一位小数(与图内其它整数档一致)
      _rs.textContent = air ? "O₂→Cyo bo3 oxidation · ATP synthase forward +" + atpS(atpF) + " producing ATP"
        : COND.ea === "no3" ? "Nar(Z) releases 2H⁺ to the periplasm · ATP synthase back to positive +" + atpS(atpF)
        : COND.ea === "tmao" ? "Tor periplasmic reaction · no H⁺ pumping · ATP synthase back to positive +" + atpS(atpF)
        : COND.ea === "tet" ? "Ttr releases H⁺ on the periplasmic face (quinol type) · ATP synthase back to positive +" + atpS(atpF)
        : COND.ea === "dmso" ? "Dms (DMQ type) periplasmic reaction · no H⁺ pumping · ATP synthase back to positive +" + atpS(atpF)
        : scvTet ? "S₄O₆²⁻ receptor (Ttr) · ATP synthase back to positive +" + atpS(atpF) + " · SCV stress variant"
        : "ATP synthase reversed " + atpS(atpF) + " consuming ATP to preserve PMF · fermentation surges";
    }
    IC_EA.forEach(c => {   // 交替受体徽标：供应中=亮粗，否则灰淡（视觉即状态）。
      // W8: M9_SCV 场景的 S₄O₆²⁻ 由培养基自带（COND.ea 仍空）→ 特判亮灯，别让 Ttr 在自己的主场灰着。
      const b = el("ic_eab_" + c.ea); if (!b) return;
      const on = _eaNum() === c.ea || (_scvMode() && c.ea === "tet");
      b.setAttribute("fill", on ? c.col : "#6d7873");
      b.setAttribute("opacity", on ? 1 : 0.5);
      b.setAttribute("font-size", on ? 11 : 9.5);
    });
    // 醌池馈线按臂点亮：亮=该臂醌型支真载流（多支和判读;DMQ 支不冒充 MQ——图上不画 DMQ 池）。
    // 有氧/无氧发酵=熄灭（诚实）；合成步恒 0 不冒充——活的是"承运"（催化池无净耗，见辅酶带 cof.MQ 注）。
    { const tetSum = Math.abs(FA.TETDHpp1 || 0);                 // FA 代表位=族和(F7-13 起,同式不再逐支手加)
      const dmsSum = Math.abs(FA.DMSOR2pp || 0);
      const lit = { nar: Math.abs(FA.NO3R2pp || 0) > 0.01 && !KO.has("NO3R2pp"),
                    ttr: tetSum > 0.01 && !KO.has("TETDHpp1"),
                    tor: Math.abs(FA.TMAOR2pp || 0) > 0.01 && !KO.has("TMAOR2pp"),
                    dmso: dmsSum > 0.01 && !KO.has("DMSOR2pp") && !KO.has("DMSOR1pp") };
      for (const k in lit) { const q = el("ic_qfeed_" + k); if (!q) continue;
        q.setAttribute("stroke", lit[k] ? "#5a8f3a" : "#3a7ca5");
        q.setAttribute("stroke-width", lit[k] ? 2.2 : 1.1);
        q.setAttribute("opacity", lit[k] ? 0.95 : 0.45);
        q.setAttribute("stroke-dasharray", lit[k] ? "none" : "3 3"); } }

    // —— 链装饰弧随状态熄灭/点亮（无氧发酵「呼吸链熄火」必须画得出来）——
    // 弧 on ? "" 恢复元素 attribute（o2cyd 本底 0.4、cyd 备用支本底 0.65 由 attribute 承担,单独显式置值）
    // H⁺ 泵出小箭头与盒副标挂同一盏灯:箭头熄 .15(与弧同档,弧熄箭头不能还亮);副标熄 .3(仍读得出是什么酶,不与运行态抢眼);
    // ATPase 副标不参与(合酶正反转都在工作,恒亮)。nar/ttr/tor/dms 判式与上面醌池馈线 lit 同式(馈线块作用域独立,此处重算)。
    { const _gl = (id, on) => { const n = el(id); if (n) n.setAttribute("opacity", on ? "" : 0.15); };
      const _gs = (id, on) => { const n = el(id); if (n) n.setAttribute("opacity", on ? "" : 0.3); };
      const nadhOn = Math.abs(F.NADH16pp || 0) > 0.01 && !KO.has("NADH16pp");
      const cyoOn  = Math.abs(F.CYTBO3_4pp || 0) > 0.01 && !KO.has("CYTBO3_4pp");
      const cydOn  = Math.abs(F.CYTBDpp || 0) > 0.01 && !KO.has("CYTBDpp");
      const narOn  = Math.abs(FA.NO3R2pp || 0) > 0.01 && !KO.has("NO3R2pp");
      const ttrOn  = Math.abs(FA.TETDHpp1 || 0) > 0.01 && !KO.has("TETDHpp1");
      const torOn  = Math.abs(FA.TMAOR2pp || 0) > 0.01 && !KO.has("TMAOR2pp");
      const dmsOn  = Math.abs(FA.DMSOR2pp || 0) > 0.01 && !KO.has("DMSOR2pp") && !KO.has("DMSOR1pp");
      _gl("ic_etr_nadh", nadhOn);  _gl("ic_lb_nadh", nadhOn);
      _gl("ic_etr_q1", cyoOn);     _gl("ic_lb_q1", cyoOn);
      _gl("ic_etr_o2cyo", cyoOn);
      _gl("ic_hp_nuo", nadhOn);    _gl("ic_hp_cyo", cyoOn);
      _gl("ic_hp_nar", narOn);     _gl("ic_hp_ttr", ttrOn);
      _gs("ic_sub_NADH16pp", nadhOn);  _gs("ic_sub_CYTBO3_4pp", cyoOn);  _gs("ic_sub_CYTBDpp", cydOn);
      _gs("ic_sub_NO3R2pp", narOn);    _gs("ic_sub_TETDHpp1", ttrOn);
      _gs("ic_sub_TMAOR2pp", torOn);   _gs("ic_sub_DMSOR2pp", dmsOn);
      { const o2d = el("ic_etr_o2cyd"); if (o2d) o2d.setAttribute("opacity", cydOn ? 0.4 : 0.15); }
      { const cydArc = el("ic_etr_cyd"), qcydLb = el("ic_lb_qcyd");   // 备用支:亮=载流,灰 .3=结构在场(虚线)
        if (cydArc) cydArc.setAttribute("opacity", cydOn ? 0.9 : 0.3);
        if (qcydLb) qcydLb.setAttribute("opacity", cydOn ? "" : 0.35); }
    }

    updateGrowth(d, base);
    if (_snapMultiKO()) { const mi = el("cp-minfo"); if (mi) mi.innerHTML += '<br><span style="color:#b8860b">⚠ ' + esc(_snapT("sal.snapKoMulti")) + "</span>"; }   // P4a: 组合敲除快照不求解,如实注记
    renderKpis(d, base, IC_KPIS);
    const items = IC_EDGES.filter(e => e.g).map(e => ({ g: e.g, k: e.rid, name: (_icDesc(e.g) || [])[0] }))
      .concat(IC_BUSES.filter(b => b.g).map(b => ({ g: b.g, k: b.rid, name: (_icDesc(b.g) || [])[0] })))
      .concat(IC_RAILS.filter(r => r.g).map(r => ({ g: r.g, k: r.rid, name: (_icDesc(r.g) || [])[0] })))
      .concat(IC_EA.filter(r => r.g).map(r => ({ g: r.g, k: r.rid, name: (_icDesc(r.g) || [])[0] })));
    el("cp-mapstats").innerHTML = renderFluxStats(items, d, base);
    _syncIcParticles(d);
    _refreshEssLabels();
    // —— 致病岛表达态:SalCom S5 实测 TPM(SL1344) 驱动(肠腔读 ESP/厌氧,🧫SCV 胞内读 InSPI2/巨噬)——
    // 动态组件:相位标题 / TPM 中位条 / 表达岛基因盒组脉冲 / 场景切换按钮(与碳源选择器联动)。
    const scv = _scvMode();
    const sceneTpm = e => (!e ? 0 : (scv ? Math.max(e.inspi2 || 0, e.mac || 0) : Math.max(e.ESP || 0, e.anae || 0)));
    const medOf = key => {
      const E = (SPI_EXPR.expr || {})[key] || {};
      const vals = Object.keys(E).map(name => sceneTpm(E[name])).sort((x, y) => x - y);
      return vals.length ? vals[Math.floor(vals.length / 2)] : 0;
    };
    [["SPI-1", "#b03a2e", "needles = 3 on the left wall"], ["SPI-2", "#7a3b9c", "needle = the trans-envelope needle on the SCV face"]].forEach(([key, col, ndl]) => {
      const med = medOf(key), on = med > 30;
      SPI_STATE[key] = { med, on };
      // 表达态摘要面(默认面)的 TPM 中位条/读数——与轨道面的 cp-spi-bar-* 同源同刷新,
      // null 守卫写:面板翻到轨道面时这两枚元素仍在 DOM,照常刷新(见 _setGenomeFace 不变量)。
      const mb = el("cp-spi-med-" + key);
      if (mb) {
        mb.setAttribute("width", (188 * Math.min(1, Math.log1p(med) / Math.log1p(1500))).toFixed(1));   // 上限 188:条尾与右端锚定的数值文本留 ≥10px
        mb.setAttribute("opacity", on ? 0.92 : 0.3);
      }
      const mv = el("cp-spi-medv-" + key);
      if (mv) mv.textContent = (on ? "● " : "○ ") + (med >= 100 ? Math.round(med) : med.toFixed(1));
      const bar = el("cp-spi-bar-" + key);
      if (bar) {
        bar.setAttribute("width", (100 * Math.min(1, Math.log1p(med) / Math.log1p(1500))).toFixed(1));
        bar.setAttribute("opacity", on ? 0.92 : 0.3);
      }
      const vt = el("cp-spi-val-" + key);
      if (vt) vt.textContent = (on ? "● " : "○ ") + (med >= 100 ? Math.round(med) : med.toFixed(1));
      const G = el("cp-spi-g-" + key);
      if (G) {
        G.classList.toggle("cp-spi-live", on);
        if (on) G.removeAttribute("opacity"); else G.setAttribute("opacity", 0.4);
      }
    });
    const pt = el("cp-spi-phase");
    if (pt) {
      pt.textContent = scv ? "current scenario: intracellular SCV · survival phase (SPI-2 being expressed)" : "current scenario: extracellular lumen · invasion phase (SPI-1 being expressed)";
      pt.setAttribute("fill", scv ? "#7a3b9c" : "#b03a2e");
    }
    [["gut", !scv, "#b03a2e"], ["scv", scv, "#7a3b9c"]].forEach(([k, on, col]) => {   // 活动态:明暗之外再给描边染色(与相位标题同源),不只靠 opacity
      const n = el("cp-scene-" + k); if (!n) return;
      n.setAttribute("opacity", on ? 1 : 0.45);
      const r = n.querySelector("rect"); if (r) { r.setAttribute("stroke", on ? col : "#b9c6cf"); r.setAttribute("stroke-width", on ? 1.4 : 0.8); }
    });
    ["cp-spi1-ndl0", "cp-spi1-ndl1", "cp-spi1-ndl2"].forEach(id => { const n = el(id); if (n) n.style.opacity = scv ? 0.22 : ""; });
    const g2n = el("cp-spi2-ndl"); if (g2n) g2n.style.opacity = scv ? "" : 0.3;
    // pSLT 质粒 spv 操纵子:无实测 TPM(质粒不在 SalCom 染色体表),按文献态渲染——
    // 巨噬细胞/SCV 胞内 spv 诱导(存活期),肠腔静默。只动明暗,不冒充实测值。
    const spvArc = el("cp-pslt-spv"); if (spvArc) spvArc.setAttribute("stroke-opacity", scv ? 0.95 : 0.55);
  }

  function _styleIons(F) {        // 离子泵：内流路径宽度/不透明度 ∝ |EX 通量|；记录 _ionFlux 供游走粒子生成率
    IC_ION.forEach(o => {
      const p = el("ic_ion_" + o.rid); if (!p) return;
      const f = F[o.rid]; const af = f == null ? 0 : Math.abs(f);
      _ionFlux[o.rid] = af;
      if (af < 0.001) { p.classList.add("off"); p.style.stroke = ""; p.style.strokeWidth = ""; p.removeAttribute("marker-end"); p.setAttribute("opacity", 0.25); return; }
      p.classList.remove("off");
      p.style.stroke = o.col;
      p.style.strokeWidth = (1.4 + Math.min(4, af * 1.2)).toFixed(1) + "px";
      p.setAttribute("opacity", 0.55 + Math.min(0.4, af * 0.2));
      p.setAttribute("marker-end", "url(#cparrow)");
    });
  }

  // 离子进入胞质后的游走 + 积累 + 消散动画：从内流箭头尖端(ION_SPAWN_X, y)喷出，随机漂移、渐隐。
  // 生成率 ∝ |EX 通量|（_ionFlux 由 _styleIons 写入）。与 _icPtLoop 解耦，rAF 在 setview 离开 ic 时停。
  const _ionFlux = {};
  let _ionParts = [], _ionRAF = null;
  function _startIonField() {
    _stopIonField();
    let frame = 0;
    const step = () => {
      const host = el("cp-icionfield");
      if (!host) { _ionRAF = null; return; }
      frame++;
      // 按各泵活性生成（Pi/K 频繁，Fe/Na 近 0 不生成）
      IC_ION.forEach(o => {
        const af = _ionFlux[o.rid] || 0;
        if (af < 0.001 || _ionParts.length > 80) return;
        const rate = Math.max(6, Math.round(28 / (af * 6 + 0.4)));   // 活性越大间隔越短
        if (frame % rate !== 0) return;
        const c = svgEl("circle", { r: 1.5, fill: o.col, opacity: 0 });
        host.appendChild(c);
        _ionParts.push({ el: c, x: ION_SPAWN_X, y: o.y + (Math.random() - 0.5) * 4,
          vx: -0.3 - Math.random() * 0.35, vy: (Math.random() - 0.5) * 0.5, life: 0, max: 80 + Math.random() * 50, ph: Math.random() * 6.28, col: o.col });
      });
      // 游走 + 渐入 + 积累后渐隐
      for (let i = _ionParts.length - 1; i >= 0; i--) {
        const q = _ionParts[i]; q.life++; q.ph += 0.22;
        q.x += q.vx + 0.32 * Math.sin(q.ph);
        q.y += q.vy + 0.32 * Math.cos(q.ph * 1.3);
        q.vx *= 0.992; q.vy *= 0.985;
        const fadeIn = q.life < 8 ? q.life / 8 : 1;
        const fadeOut = q.life > q.max * 0.55 ? Math.max(0, 1 - (q.life - q.max * 0.55) / (q.max * 0.45)) : 1;
        q.el.setAttribute("cx", q.x.toFixed(1)); q.el.setAttribute("cy", q.y.toFixed(1));
        q.el.setAttribute("opacity", (0.82 * fadeIn * fadeOut).toFixed(2));
        if (q.life > q.max || q.x < 680 || q.x > 905) { q.el.remove(); _ionParts.splice(i, 1); }
      }
      _ionRAF = requestAnimationFrame(step);
    };
    _ionRAF = requestAnimationFrame(step);
  }
  function _stopIonField() {
    if (_ionRAF) cancelAnimationFrame(_ionRAF); _ionRAF = null;
    _ionParts.forEach(q => q.el && q.el.remove()); _ionParts = [];
  }

  // toggleO2/toggleEA = 核心全局条件开关（任何视图下点都重载当前视图；ic 横幅/徽标在 loadCircuit 内刷新）
  function toggleIC(rid, opts) {  // IC 视图：点酶名/总线/元件 → 敲掉该反应步（共享 KO 集）
    // 结构令牌(_ic*)原样直接 return（W3:诚实灰线不参与扰动）。带基因的总线/通道（g+_ic*）点击原为
    // 假敲除或无响应：改用该基因的反应级 rid 进 KO（与紫标 _isEss 同一映射）；无反应级映射回退基因
    // 符号（基因级语义，同工酶可补偿）。无 g 的结构/缺口线仍不可 KO。DOM 状态按原令牌切换。
    // opts.defer=URL 恢复批量回填：只改内存/DOM 不触发求解，调用方末尾统一 loadCircuit（省 N-1 次 LP）。
    let koTok = rid, ridTok = rid.startsWith("_ic") ? null : rid;   // ridTok=反应级令牌（摘要措辞用）
    if (rid.startsWith("_ic")) {
      const src = [...IC_EDGES, ...IC_BUSES, ...IC_RAILS, ...IC_EA].find(x => x.rid === rid);
      if (!src || !src.g) return;   // 无基因的结构/缺口线：诚实灰线不参与扰动（W3 原语义）
      koTok = _G2RID[src.g] || src.g;
      if (_G2RID[src.g]) ridTok = koTok;
    }
    const on = !KO.has(koTok);
    on ? KO.add(koTok) : KO.delete(koTok);
    const findg = [...IC_EDGES, ...IC_BUSES, ...IC_RAILS.map(r => ({ g: r.g, rid: r.rid })), ...IC_EA.map(r => ({ g: r.g, rid: r.rid }))].find(x => x.rid === rid);
    const g = findg && findg.g ? findg.g : koTok;
    document.querySelectorAll('#cp-cellmap [data-rid="' + rid + '"]').forEach(gl => gl.classList.toggle("ko", KO.has(koTok)));
    setLastAct(g, on, ridTok);
    syncHash();   // KO 集进深链
    if (!(opts && opts.defer)) loadCircuit();
  }

  function _clearIcParticles() {
    // 只清代谢粒子系统。鞭毛旋转(_flagRAF)与离子游走(_ionRAF)的生命周期独立——
    // 它们由 renderCircuit 启动、由 setview 离开 ic 时停；不能放这里（loadCircuit 每次都调本函数，会误杀）。
    if (_icRAF) cancelAnimationFrame(_icRAF); _icRAF = null;
    _icPtState = []; const g = el("cp-icparticles"); if (g) g.innerHTML = "";
  }
  function _syncIcParticles(d) {
    const g = el("cp-icparticles"); if (!g) return;
    _clearIcParticles();
    const F = d.fluxes || {};
    // 退化醌型支按多支和判读（与 loadCircuit 盒灯同式;F5-02 馈线粒子共用;F7-13 起四臂同式）
    const _famSum = (rep) => (EA_FAMILY[rep] || [rep]).reduce((a, r) => a + Math.abs(F[r] || 0), 0);
    const tetSum = _famSum("TETDHpp1"), dmsSum = _famSum("DMSOR2pp"),
          narSum = _famSum("NO3R2pp"), torSum = _famSum("TMAOR2pp");
    const add = (rid, getEl, cof, afOv) => {
      if (!rid || rid.startsWith("_ic")) return;
      if (KO.has(rid)) return;
      const f = F[rid]; if (f == null) return;
      const af0 = afOv != null ? afOv : Math.abs(f);
      const af = cof ? af0 * 300 : af0;                  // cof/pl 带真实通量 10⁻⁴量级：×300 标度进粒子系统（与 sty 同标度）
      if (af0 < (cof ? 0.000001 : 0.01)) return;
      const node = getEl(); if (!node) return;
      const n = Math.max(1, Math.min(4, Math.round(af / 3) + 1));
      const fe = FLIP_RXNS.has(rid) ? -f : f;            // ASPTA/GLUDy 等 BiGG 反写：取有效符号
      const speed = (0.004 + af * 0.0014) * (fe < 0 ? -1 : 1);
      const col = fe < 0 ? "#c0392b" : "#1a8a4f";
      const len = node.getTotalLength ? node.getTotalLength() : 0;   // <line>/<path> 都支持
      if (!len) return;
      for (let i = 0; i < n; i++) {
        const c = svgEl("circle", { r: 2.1, fill: col, opacity: 0.92 });
        g.appendChild(c);
        _icPtState.push({ c, t: i / n, speed, node, len });
      }
    };
    IC_EDGES.forEach(e => add(e.rid, () => el("ic_e_" + e.rid + (e.g ? "_" + e.g : "")), e.m === "cof" || e.m === "pl" || e.m === "scv"));
    IC_BUSES.forEach(b => add(b.rid, () => el("ic_b_" + b.rid + (b.g ? "_" + b.g : "")), (b.a.split(".")[0]) === "cof" || (b.a.split(".")[0]) === "pl"));
    IC_RAILS.forEach(r => add(r.rid, () => el("ic_rail_" + r.rid)));
    IC_EA.forEach(r => add(r.rid, () => el("ic_rail_" + r.rid), null,
      EA_FAMILY[r.rid] ? _famSum(r.rid) : undefined));   // F7-13: 四臂粒子 override=族之和(pFBA 备选支载流时也亮)
    // —— 呼吸链化学粒子（e⁻ / H⁺ / O₂）：真实通量门控，弧线穿酶——
    // e⁻(红) NADH→NuoⅠ→QH₂→Cyo←O₂ / H⁺(琥珀) 泵出膜+ATPase 回流 / O₂(紫) 胞外弧入氧化酶。
    // 无氧:主链熄火(通量 0 不生成)——Nar/Tor 供氧时 e⁻ 改走醌池→Nar/Tor 臂,µ 驱动 ATPase 粒子。
    const _chem = (pid, col, n, sp, rev, hollow) => {
      const node = el(pid); if (!node || !node.getTotalLength) return;
      const len = node.getTotalLength(); if (!len) return;
      for (let i = 0; i < n; i++) {
        // hollow=醌池承运(MQ)：空心圈——MQ 绿与 e⁻ 红在红绿色盲下弱差，靠形状区分（圈不挂动画 class，cx/cy 逐帧更新与实心粒子同路）
        const c = svgEl("circle", hollow ? { r: 2.4, fill: "none", stroke: col, "stroke-width": 1.3, opacity: 0.9 }
                                         : { r: pid.startsWith("ic_hp") || pid === "ic_etr_o2cyo" || pid === "ic_etr_o2cyd" ? 1.7 : 2.2, fill: col, opacity: 0.9 });
        g.appendChild(c);
        _icPtState.push({ c, t: i / n, speed: sp * (rev ? -1 : 1), node, len });
      }
    };
    const air = COND.o2 === "air", no3 = _eaNum() === "no3";
    if (!KO.has("NADH16pp") && Math.abs(F.NADH16pp || 0) > 0.01) {   // e⁻ 供氢臂活跃才有电子流
      _chem("ic_etr_nadh", "#c0392b", 2, 0.010);
      _chem("ic_etr_q1", "#c0392b", 3, 0.008);
    }
    if (Math.abs(F.CYTBO3_4pp || 0) > 0.01 && !KO.has("CYTBO3_4pp")) {
      _chem("ic_etr_o2cyo", "#7a3b9c", 3, 0.006);                    // O₂→Cyo 弧入
      _chem("ic_hp_cyo", "#b8860b", 2, 0.012);                       // Cyo 泵 4H⁺
    }
    if (Math.abs(F.CYTBDpp || 0) > 0.01 && !KO.has("CYTBDpp")) {
      _chem("ic_etr_o2cyd", "#7a3b9c", 1, 0.004);
      _chem("ic_etr_cyd", "#7a3b9c", 1, 0.004);
    }
    if (Math.abs(F.NADH16pp || 0) > 0.01 && !KO.has("NADH16pp")) _chem("ic_hp_nuo", "#b8860b", 2, 0.012);   // NuoⅠ 泵 4H⁺
    const atpF = F.ATPS4rpp || 0;                                    // ATPase:正=H⁺ 回流入胞质(合成 ATP)；负=反转泵出
    if (Math.abs(atpF) > 0.5 && !KO.has("ATPS4rpp")) _chem("ic_hp_atp", "#b8860b", 3, 0.011 * Math.min(2.2, Math.abs(atpF) / 30), atpF < 0);
    if (no3 && narSum > 0.01 && !KO.has("NO3R2pp")) {   // F7-13: 门控=族之和(乙酸+no3 时 pFBA 落 NO3R1pp 支也能亮)
      _chem("ic_etr_nadh", "#c0392b", 1, 0.010);                     // 无氧+NO₃⁻:e⁻ 仍从 NADH 出发
      _chem("ic_hp_nar", "#b8860b", 2, 0.012);                       // Nar 周质放 2H⁺
    }
    // tmao/dmso 态不挂 nadh 粒子：当前解 NADH16pp/NADH17pp 双 0,挂了=断言一个不存在的电子源(诚实)。
    if (tetSum > 0.01 && !KO.has("TETDHpp1")) {   // W8: Ttr 四硫酸盐呼吸——三支之和门控(pFBA 退化备选)
      _chem("ic_etr_nadh", "#c0392b", 1, 0.009);
      _chem("ic_hp_ttr", "#b8860b", 2, 0.010);                       // 周质面放 2H⁺(非泵)
    }
    // —— 醌池馈线粒子:按臂醌型支门控(四臂一律族之和判读,F7-13)——
    // Dms 臂不挂链粒子:当前解不经 NADH16/17 供电子(NADH16pp/17pp 双 0),周质反应也不泵 H⁺(诚实,同 Tor)。
    if (!KO.has("NO3R2pp") && narSum > 0.01) _chem("ic_qfeed_nar", "#5a8f3a", 2, 0.007, false, true);
    if (!KO.has("TETDHpp1") && tetSum > 0.01) _chem("ic_qfeed_ttr", "#5a8f3a", 2, 0.007, false, true);
    if (!KO.has("TMAOR2pp") && torSum > 0.01) _chem("ic_qfeed_tor", "#5a8f3a", 2, 0.007, false, true);
    if (!KO.has("DMSOR2pp") && !KO.has("DMSOR1pp") && dmsSum > 0.01) _chem("ic_qfeed_dmso", "#5a8f3a", 2, 0.007, false, true);
    // 离子泵沿轨粒子：泵色小点沿穿膜弧流动，速率/数量 ∝ |通量|；EX<0(摄取)正向、>0(分泌)反向;
    // Pi(-0.42)最活跃 3 粒、K⁺(-0.085)2 粒、Mg²⁺/Ca²⁺(~1e-3)细流 1 粒;摄取型非 EX 行(COBALT2tpp_copy1)经 _ION_DIR 翻号。
    const _ION_DIR = { COBALT2tpp_copy1: -1 };   // 非 EX 摄取行:正向(cobalt2_p→cobalt2_c)=入胞,符号取反
    IC_ION.forEach(o => {
      const f = F[o.rid], af = f == null ? 0 : Math.abs(f);
      if (af < 0.0008) return;
      const fe = f * (_ION_DIR[o.rid] || 1);     // EX 行语义: <0 摄取=正向入胞;摄取型非 EX 行翻号
      _chem("ic_ion_" + o.rid, o.col, af > 0.3 ? 3 : af > 0.05 ? 2 : 1, (0.004 + Math.min(0.012, af * 0.014)) * (af > 0.3 ? 1.6 : 1), fe > 0);
    });
    if (!_icRAF && _icPtState.length) _icRAF = requestAnimationFrame(_icPtLoop);
  }
  function _icPtLoop() {
    for (const p of _icPtState) {
      p.t += p.speed; if (p.t > 1) p.t -= 1; if (p.t < 0) p.t += 1;
      const pt = p.node.getPointAtLength(p.t * p.len);   // 统一：line 与 path 都走 getPointAtLength
      p.c.setAttribute("cx", pt.x.toFixed(1)); p.c.setAttribute("cy", pt.y.toFixed(1));
    }
    _icRAF = _icPtState.length ? requestAnimationFrame(_icPtLoop) : null;
  }
  // ============ 🧫 W3.5 沙门氏菌身份层 + SCV 腔 ============
  // 包膜身份(全时): O-抗原毛刷(Abequose·rfbJ 合成/rfbV 转移——LT2 血清群 B 的 O4 因子糖;rfbE/tyvelose 是 D 群 O9,LT2 基因组无) + SPI-1 针状复合体×3(基座跨被膜·外针 ~80nm)
  //   + 菌毛×4(13 套 chaperone-usher 操子,E. coli K12 仅 4 套)。SPI-1 针线走 cp-flow 虚线流=分泌态。
  function _renderEnvelopeIdentity(B, lb) {
    // O-抗原毛刷(OM 外侧短鬃)——离子带/SPI-1 基座带让位(毛刷 4-14px 错位穿越会切碎符号与基座环)
    const bristle = (x, y, dx) => { B.appendChild(svgEl("line", { x1: x, y1: y, x2: x + dx, y2: y + (dx / Math.abs(dx)) * -3, stroke: "#b8860b", "stroke-width": 1, opacity: 0.5 })); };
    const _bristleSkip = (y, side) => side === "R" ? (y >= 225 && y <= 560)          // 右:离子带 y240-540(符号盒±5)
      : (y >= 560 && y <= 660) || (y >= 1085 && y <= 1295);                          // 左:SPI-1 说明块+3 基座环
    for (let y = 180; y < 1400; y += 34) {
      if (!_bristleSkip(y, "L")) bristle(150, y, -7);
      if (!_bristleSkip(y, "R")) bristle(890, y, 7);
    }
    lb(898, 172, "O-antigen O4·Abequose (rfbJ/rfbV)", "#6f572b", "start");
    // 菌毛×4(右侧短直)
    [[890, 560], [890, 610], [890, 900], [890, 950]].forEach(p => {
      B.appendChild(svgEl("line", { x1: p[0], y1: p[1], x2: p[0] + 30, y2: p[1] + 14, stroke: "#6b7670", "stroke-width": 1.4 }));
      B.appendChild(svgEl("circle", { cx: p[0] + 30, cy: p[1] + 14, r: 1.8, fill: "#6b7670" }));
    });
    lb(924, 585, "fimbriae fim/lpf", "#6b7670", "start");
    lb(924, 596, "(13 operons)", "#5a635c", "start");
    // SPI-1 针状复合体×3(左侧,嵌包膜;针=cp-flow 虚线流=效应蛋白分泌)
    [[150, 640], [150, 1100], [150, 1280]].forEach((p, i) => {
      B.appendChild(svgEl("ellipse", { cx: p[0] + 2, cy: p[1], rx: 7, ry: 14, fill: "#eef3ef", stroke: "#7a3b9c", "stroke-width": 1.8 }));   // InvG 基座环(跨包膜)
      B.appendChild(svgEl("line", { x1: p[0] - 4, y1: p[1], x2: p[0] - 46, y2: p[1] + 6, stroke: "#7a3b9c", "stroke-width": 2.6, "stroke-linecap": "round", class: "cp-flow", id: "cp-spi1-ndl" + i }));
      B.appendChild(svgEl("circle", { cx: p[0] - 48, cy: p[1] + 6.5, r: 3.2, fill: "#f3e6f2", stroke: "#7a3b9c", "stroke-width": 1.2 }));  // SipD 尖帽
      const gl = (dx, dy, g) => {
        const t = svgEl("text", { x: p[0] + dx, y: p[1] + dy, class: "glabel cp-ic-g", "font-size": 8, "text-anchor": "end" }); t.textContent = g; t.style.cursor = "pointer";
        t.addEventListener("mouseenter", (ev) => spiTip(ev, g.split(" ")[0]));
        t.addEventListener("mousemove", moveTip); t.addEventListener("mouseleave", hideTip);
        focusable(t, g.split(" ")[0] + " — SPI-1 injection-apparatus gene (check ESM protein essentiality)", () => jumpEsm(g.split(" ")[0]), () => _spiTipHtml(g.split(" ")[0]));
        B.appendChild(t);
      };
      if (i === 0) gl(14, -18, "invG prgHK");   // 基座环=InvG/PrgH/PrgK(PrgI 归针,见下);其余两根不重复贴名
      if (i === 0) gl(-56, -6, "sipD");
      if (i === 0) {   // prgI=针主蛋白——7.5px 小字贴第 1 根针中段;放针线下方(y+12):贴上方会被 _declashLabels
        const t = svgEl("text", { x: p[0] - 21, y: p[1] + 12, class: "glabel cp-ic-g", "font-size": 7.5, "text-anchor": "middle" });   // 挤到 [0,+11] 骑上针线,y633 原位与 invG prgHK 盒相撞(先它入排序)
        t.textContent = "prgI"; t.style.cursor = "pointer";
        t.addEventListener("mouseenter", (ev) => spiTip(ev, "prgI"));
        t.addEventListener("mousemove", moveTip); t.addEventListener("mouseleave", hideTip);
        focusable(t, "prgI — main SPI-1 needle protein (check ESM protein essentiality)", () => jumpEsm("prgI"), () => _spiTipHtml("prgI"));
        B.appendChild(t);
        // 说明块搬离 OmpF/PTS 桶压字区,两行化(岛坐标=LT2 GFF3 实坐标)
        lb(30, 668, "SPI-1 needles ×3 · island @62.0–62.7c", "#7a3b9c", "start");
        lb(30, 680, "basal body spans the envelope + external needle ~80 nm → SipA/SptP into the host", "#5a635c", "start");
      }
    });
  }
  // pdu 微区室(metabolosome): 蛋白壳多面体细胞器——1,2-丙二醇代谢区室化(Bobik 1999/Yang 2022)。
  // 壳内即 pdu 链节点(PPDc→PPAL→PropCoA→MC2);SCV 模式下壳点亮(通量 5.0),M9 灰。
  function _renderMetabolosome(W) {
    const cx = 750, cy = 1305, r = 112;   // W8: r120→112+cx-5,六边形右/底顶点不再戳穿内膜(x870/y1406)
    const pts = [];
    for (let k = 0; k < 6; k++) {
      const a = Math.PI / 6 + k * Math.PI / 3;
      pts.push((cx + r * Math.cos(a)).toFixed(1) + " " + (cy + r * Math.sin(a) * 0.82).toFixed(1));
    }
    W.appendChild(svgEl("polygon", { points: pts.join(", "), fill: "#a35242", opacity: 0.06, stroke: "#a35242", "stroke-width": 1.5, "stroke-dasharray": "8 4", id: "cp-pdu-mcp" }));
    const t = svgEl("text", { x: cx - 165, y: cy + r * 0.82 + 12, fill: "#a35242", "font-size": 9, "font-weight": 500 });
    t.textContent = "pdu microcompartment (protein shell · B12-dependent · compartmentalized to keep aldehyde from leaking)"; W.appendChild(t);
  }
  // ============ 🧬 基因组坐标面板 + 拟核 (W3.6.6, 带表达态动态组件) ============
  // 岛 DNA 恒在(基因组图静态=正常),但表达随场景二相切换——本面板的动态组件:
  //  · 相位标题(cp-spi-phase): 🌶肠腔·入侵期(SPI-1↑) ⇄ 🧫SCV胞内·存活期(SPI-2↑)
  //  · 场景切换按钮(cp-scene-gut/scv): 与碳源选择器联动,一键切二相
  //  · TPM 中位条(cp-spi-bar-*): 宽度=岛内基因 TPM 中位(log 标度),随场景伸缩
  //  · 表达岛基因盒组(cp-spi-g-*)加 cp-spi-live 脉冲;静默岛整组淡出
  //  · 数据:SPI_TRACKS(LT2 GFF3 实坐标) + SPI_EXPR(SalCom S5 实测 TPM)
  //  · 双面切换(cp-genome-tab-expr/tracks): 表达态摘要(默认面) ⇄ 基因组轨道详图(按需面),
  //    同锚点翻面 DOM 恒在只切 visibility(_setGenomeFace);翻面态不进深链 hash、不进快照
  //    (静态导出恒默认面,与 floors 一致);render 重建面板即复位默认面
  const SPI_CATCOL = { reg: "#6a1b9a", app: "#1d7fa8", ndl: "#d97a29", tls: "#7fb2d4", cha: "#9cb85c", eff: "#5e4306", island: "#5a635c" };   // v3 CVD 重排(scripts/check_cvd_colors.py 把门;残差 cha-ndl deutan 7.7 显式豁免)
  const SPI_CATLAB = { reg: "Regulation", app: "apparatus/secretion pump", ndl: "needle body", tls: "translocon", cha: "chaperones", eff: "effectors", island: "on-island (unclassified)" };   // 与 build_spi_tracks.py CAT_LABEL 同句
  const SPI_LABEL = { hilA: 1, invG: 1, prgI: 1, sipD: 1, sptP: 1, invF: 1, avrA: 1, ssrB: 1, ssaG: 1, ssaN: 1, sseB: 1, sseD: 1, sicA: 1 };
  const SPI_NUDX = { sseD: 9, sicA: -6, invF: 15 };
  const SPI_STATE = {};
  // 面板翻面状态(表达态摘要=默认 / 基因组轨道=按需)。不变量:SPI_STATE(med/on)的计算与
  // 全部 DOM 写在 loadCircuit 内独立完成(el() null 守卫)——翻面/隐藏绝不进刷新路径,
  // 两组 <g> 恒在 DOM 里,只切 visibility,任何一面都不充当刷新前置条件。
  let _genomeFace = "expr";
  function _setGenomeFace(f) {
    _genomeFace = f === "tracks" ? "tracks" : "expr";
    const fe = el("cp-genome-face-expr"), ft = el("cp-genome-face-tracks");
    if (fe) fe.style.display = _genomeFace === "expr" ? "" : "none";
    if (ft) ft.style.display = _genomeFace === "tracks" ? "" : "none";
    [["expr", _genomeFace === "expr"], ["tracks", _genomeFace === "tracks"]].forEach(([k, on]) => {   // 活动页实心,非活动页降透明(镜像场景钮写法)
      const n = el("cp-genome-tab-" + k); if (n) n.setAttribute("opacity", on ? 1 : 0.55);
    });
  }
  window.SALPANEL = Object.assign(window.SALPANEL || {}, { genomeFaceTo: _setGenomeFace });   // 合并赋值勿整体覆盖(sal_lab.jumpPai 先翻面再滚动/闪框)

  // 基因箭头盒(Artemis/SnapGene 惯例:箭头指向转录方向)
  function _geneArrow(x, y, w, h, strand) {
    const tip = Math.max(3, Math.min(7, w * 0.4));
    if (strand === "+") {
      if (w <= tip + 1) return "M" + x + " " + y + " L" + (x + w) + " " + (y + h / 2) + " L" + x + " " + (y + h) + " Z";
      return "M" + x + " " + y + " H" + (x + w - tip) + " L" + (x + w) + " " + (y + h / 2) + " L" + (x + w - tip) + " " + (y + h) + " H" + x + " Z";
    }
    if (w <= tip + 1) return "M" + (x + w) + " " + y + " L" + x + " " + (y + h / 2) + " L" + (x + w) + " " + (y + h) + " Z";
    return "M" + (x + w) + " " + y + " H" + (x + tip) + " L" + x + " " + (y + h / 2) + " L" + (x + tip) + " " + (y + h) + " H" + (x + w) + " Z";
  }
  function _csPt(cx, cy, r, cs) { const a = cs * 3.6 * Math.PI / 180; return [cx + r * Math.sin(a), cy - r * Math.cos(a)]; }

  function _spiTrack(B, lb, x0, w, headY, key, headCol) {
    const t = SPI_TRACKS.tracks[key];
    if (!t) return;   // sal_gen_tracks.js 缺失/轨道缺数据时优雅跳过(与 plasmid 分支的守卫对齐)
    const lo = t.span[0], hi = t.span[1];
    const px = bp => x0 + (bp - lo) / (hi - lo) * w;
    const axisY = headY + 25;
    lb(x0, headY, key + " · " + t.centisome[0].toFixed(1) + "–" + t.centisome[1].toFixed(1) + "c · " + t.kb + "kb", headCol, "start");
    // 动态 TPM 中位条(宽度随场景伸缩;loadCircuit 刷新)
    B.appendChild(svgEl("rect", { x: x0 + w - 108, y: headY - 8, width: 0, height: 9, rx: 2, fill: headCol, opacity: 0.9, id: "cp-spi-bar-" + key }));
    const bv = svgEl("text", { x: x0 + w - 2, y: headY - 1, "font-size": 8, "font-weight": 700, fill: headCol, "text-anchor": "end", id: "cp-spi-val-" + key });
    B.appendChild(bv);
    B.appendChild(svgEl("line", { x1: x0, y1: axisY, x2: x0 + w, y2: axisY, stroke: "#7b1fa2", "stroke-width": 1 }));
    const G = svgEl("g", { id: "cp-spi-g-" + key });
    t.flanks.forEach(f => {
      const fx = px(f[1]), fw = Math.max(2, px(f[2]) - fx);
      G.appendChild(svgEl("path", { d: _geneArrow(fx, axisY - 4, fw, 8, f[3]), fill: "#c9d2cc" }));
      const left = f[2] < lo;
      const flx = left ? fx - 2 : fx + fw + 2;
      if (flx < x0 + 4 || flx > x0 + w - 4) return;    // 侧翼标签锚点落在面板外 → 不标(面板双面后轨道起点左移,flank 标签会戳出面板边框)
      const fl = svgEl("text", { x: flx, y: axisY + 3, "font-size": 6.5, fill: "#5a635c", "text-anchor": left ? "end" : "start" });
      fl.textContent = f[0]; G.appendChild(fl);
    });
    let topN = 0;
    t.genes.forEach(g => {
      const name = g[0], st = g[1], en = g[2], strand = g[3], cat = g[4], catlab = g[5];
      const gx = px(st), gw = Math.max(1.5, px(en) - gx);
      const up = strand === "+";
      const y = up ? axisY - 10 : axisY + 2;
      const r = svgEl("path", { d: _geneArrow(gx, y, gw, 8, strand), fill: SPI_CATCOL[cat] || SPI_CATCOL.island, "fill-opacity": 0.88, stroke: "#34433d", "stroke-width": 0.3, style: "cursor:pointer" });
      const kb = ((st - lo) / 1000).toFixed(1);
      const E = (SPI_EXPR.expr || {})[key] || {};
      const e = E[name];
      const tpmLine = e ? ("<br><span class='rx'>Measured TPM: ESP " + e.ESP + " · anaerobic " + e.anae + " · InSPI2 " + e.inspi2 + " · macrophage " + e.mac + "</span>")
                        : "<br><span style='color:#6b6b6b'>no SalCom TPM (SL1344 annotation gap; brightness drawn as reported in the literature, not measured)</span>";
      const _tipH = () => "<b>" + esc(name) + "</b> · " + esc(catlab) + "<br><span class='rx'>" + key + " +" + kb + " kb · " + (up ? "+" : "−") + " strand · " + st + "–" + en + " bp</span>" + tpmLine + "<br><span style='color:#6b6b6b'>click = open the ESM card (virulence genes are not in the STM_v1_0 GEM)</span>";
      r.addEventListener("mouseenter", (ev) => tip(ev, _tipH()));
      focusable(r, name + " — " + catlab + " (" + key + " island gene; open the ESM card)", () => jumpEsm(name), _tipH);
      r.addEventListener("mousemove", moveTip); r.addEventListener("mouseleave", hideTip);
      r.dataset.island = key; r.dataset.gene = name;
      G.appendChild(r);
      if (SPI_LABEL[name]) {
        const lt = svgEl("text", { x: (gx + gw / 2 + (SPI_NUDX[name] || 0)).toFixed(1), y: (up ? axisY - 12 - (topN++ % 2) * 8 : axisY + 14).toFixed(1), "font-size": 7.5, "font-weight": 600, fill: SPI_CATCOL[cat] || "#5a6b6b", "text-anchor": "middle" });
        lt.textContent = name; lt.dataset.island = key; G.appendChild(lt);
      }
    });
    B.appendChild(G);
    // 轴上 10kb 刻度痕 + 右下比例尺(学术图惯例)
    for (let kb = 10; kb < t.kb; kb += 10) {
      const tx = px(lo + kb * 1000);
      B.appendChild(svgEl("line", { x1: tx.toFixed(1), y1: axisY - 3, x2: tx.toFixed(1), y2: axisY + 3, stroke: "#c5b8dd", "stroke-width": 0.8 }));
    }
    const barW = 10 / (hi - lo) * w, bx = x0 + w - barW, by = axisY + 24;
    B.appendChild(svgEl("line", { x1: bx.toFixed(1), y1: by, x2: (bx + barW).toFixed(1), y2: by, stroke: "#5a6b6b", "stroke-width": 1 }));
    B.appendChild(svgEl("line", { x1: bx.toFixed(1), y1: by - 3, x2: bx.toFixed(1), y2: by + 3, stroke: "#5a6b6b", "stroke-width": 1 }));
    B.appendChild(svgEl("line", { x1: (bx + barW).toFixed(1), y1: by - 3, x2: (bx + barW).toFixed(1), y2: by + 3, stroke: "#5a6b6b", "stroke-width": 1 }));
    const sb = svgEl("text", { x: (bx + barW / 2).toFixed(1), y: (by + 9).toFixed(1), "font-size": 6.5, fill: "#5a6b6b", "text-anchor": "middle" });
    sb.textContent = "10 kb"; B.appendChild(sb);
  }
  // —— pSLT 毒性质粒环(CGView 式,角度∝bp)——
  // 数据 = SPI_TRACKS.plasmid(build_spi_tracks.py 解析 NC_003277.2,102 CDS + 功能区)。
  // 面板下方即 scv.PPD/Succ2 节点,线性轨道无处安放 → 质粒以环图呈现(质粒本就是环;
  // 学术惯例 CGView/Addgene 质粒图)。基因刻度真实角度,功能区弧段上色,细节走悬停。
  // 诚实边界:质粒基因不在 STM_v1_0 GEM,亦不在 SalCom 染色体 TPM 表(3070 基因全染色体)——
  // 定位展示;spv 操纵子的场景明暗按文献态(巨噬细胞内诱导)渲染,不冒充实测。
  const PL_CATCOL = { rep: "#3a5fa8", res: "#8a6508", pef: "#47792f", sta: "#5a635c", spv: "#b03a2e", tra: "#1f6f8b", other: "#6d7873" };
  const PL_GNOTE = {
    spvR: "LysR-family activator — the intracellular acid environment induces the spv operon (the master switch of macrophage survival)",
    spvB: "ADP-ribosylates actin and inhibits polymerization — a core virulence factor of intracellular survival",
    spvC: "phosphothreonine lyase — neutralizes host MAPK-pathway phosphorylation sites",
    // spvD 两条同区同名:真效应子=PSLT037,PSLT035 是 RefSeq 误注的转座酶样假基因(builder 同注)。
    // 功能注按 locus_tag 挂(查表见 _renderPslt 的 PL_GNOTE[loc]||PL_GNOTE[name]),按基因名挂会让假基因错领效应子注。
    PSLT037: "suppresses host inflammatory signaling (cysteine-hydrolase-type effector; Grabe 2016) — the true spvD",
    PSLT035: "a transposase-like CDS misannotated as spvD in RefSeq (pseudogene) — see PSLT037 for the functional annotation",
    spvA: "spv operon member (mechanism not fully resolved)",
    pefA: "major pef fimbrial subunit — adhesion linked to Peyer's-patch colonization in the small intestine",
    rcK: "complement-resistant outer-membrane protein — serum survival",
    traT: "surface exclusion/serum resistance — complement resistance carried in the conjugation region",
    repA: "replication initiation protein (IncFII family)",
    ccdB: "toxin of a toxin-antitoxin pair — plasmid-free progeny die, keeping the plasmid stably maintained",
    parA: "plasmid-partitioning ATPase — splits plasmids evenly between daughter cells at division",
    psiB: "SOS suppression — the plasmid dampens the host SOS response",
    finO: "FinOP conjugation inhibition — one reason LT2 pSLT transfers naturally at very low frequency",
  };
  function _renderPslt(G, cx = 486, cy = 1126, r = 19) {
    const P = SPI_TRACKS.plasmid; if (!P) return;
    const L = P.length;   // 环心/半径由调用方给(表达态摘要面把环挪到面板左列中排)
    const aPt = (rr, deg) => [cx + rr * Math.sin(deg * Math.PI / 180), cy - rr * Math.cos(deg * Math.PI / 180)];
    const aDeg = bp => bp / L * 360;
    // 基环 + 功能区弧段
    G.appendChild(svgEl("circle", { cx, cy, r, fill: "none", stroke: "#c5b8dd", "stroke-width": 1 }));
    P.regions.forEach(([key, lab, lo, hi]) => {
      const d1 = aDeg(lo), d2 = aDeg(hi), large = (d2 - d1) > 180 ? 1 : 0;
      const p1 = aPt(r, d1), p2 = aPt(r, d2);
      const arc = svgEl("path", { d: "M" + p1[0].toFixed(2) + " " + p1[1].toFixed(2) + " A" + r + " " + r + " 0 " + large + " 1 " + p2[0].toFixed(2) + " " + p2[1].toFixed(2), fill: "none", stroke: PL_CATCOL[key] || PL_CATCOL.other, "stroke-width": 4.5, "stroke-opacity": 0.9, "stroke-linecap": "butt" });
      if (key === "spv") { arc.id = "cp-pslt-spv"; arc.setAttribute("stroke-opacity", 0.55); }   // 场景明暗钩子见 loadCircuit
      arc.style.cursor = "help";
      arc.addEventListener("mouseenter", (ev) => tip(ev, "<b>" + esc(lab) + "</b> · " + (P.cat_label[key] || key) + "<br><span class='rx'>pSLT " + lo.toLocaleString() + "–" + hi.toLocaleString() + " bp · " + ((hi - lo) / 1000).toFixed(1) + " kb</span>" + (key === "spv" ? "<br><span style='color:#6b6b6b'>induced inside macrophages (drawn as reported in the literature — plasmids are not in the SalCom chromosomal TPM table; not measured)</span>" : "")));
      arc.addEventListener("mousemove", moveTip); arc.addEventListener("mouseleave", hideTip);
      G.appendChild(arc);
    });
    // 区域就地标注(大区三个:pef 外·spv/tra 环内;小区 rep/res/sta 走悬停)
    // 环内标签手工定位避让:SPI-2 左翼标签 orf242 伸到 x≈506,故 spv 标注走环内正下、tra 内收。
    const rl = (x, y, txt, key, anc) => {
      const t = svgEl("text", { x: x.toFixed(1), y: y.toFixed(1), "font-size": 5.5, "font-weight": 600, fill: PL_CATCOL[key], "text-anchor": anc });
      t.textContent = txt; G.appendChild(t);
    };
    {
      const p = aPt(r + 7, 43); rl(p[0], p[1], "fimbriae pef", "pef", "start");
      rl(cx, cy + 10, "virulence spv", "spv", "middle");
      const q = aPt(r - 6, 295); rl(Math.max(q[0], cx - 4), q[1], "conjugation tra", "tra", "end");
    }
    // 基因刻度(102 CDS·真实角度)+ 加宽楔形悬停/点击
    P.genes.forEach(g => {
      const name = g[0], loc = g[1], st = g[2], en = g[3], strand = g[4], cat = g[5], prod = g[6];
      const dm = aDeg((st + en) / 2), half = Math.max(aDeg(en - st) / 2, 2.2);
      const col = PL_CATCOL[cat] || PL_CATCOL.other;
      const t1 = aPt(r - 6, dm), t2 = aPt(r - 1.5, dm);
      G.appendChild(svgEl("line", { x1: t1[0].toFixed(2), y1: t1[1].toFixed(2), x2: t2[0].toFixed(2), y2: t2[1].toFixed(2), stroke: col, "stroke-width": 0.8 }));
      const w1 = aPt(9, dm - half), w2 = aPt(26, dm - half), w3 = aPt(26, dm + half), w4 = aPt(9, dm + half);
      const large = (2 * half) > 180 ? 1 : 0;
      const w = svgEl("path", { d: "M" + w1[0].toFixed(2) + " " + w1[1].toFixed(2) + " L" + w2[0].toFixed(2) + " " + w2[1].toFixed(2) + " A26 26 0 " + large + " 1 " + w3[0].toFixed(2) + " " + w3[1].toFixed(2) + " L" + w4[0].toFixed(2) + " " + w4[1].toFixed(2) + " A9 9 0 " + large + " 0 " + w1[0].toFixed(2) + " " + w1[1].toFixed(2) + " Z", fill: "#fff", "fill-opacity": 0, "pointer-events": "all", style: "cursor:pointer" });
      const note = PL_GNOTE[loc] || PL_GNOTE[name] ? "<br><span style='color:#6b6b6b'>" + esc(PL_GNOTE[loc] || PL_GNOTE[name]) + "</span>" : "";   // locus 优先:spvD 同名两条(spvD=PSLT035 假基因/PSLT037 真效应子)不能共享一条功能注
      w.addEventListener("mouseenter", (ev) => tip(ev, "<b>" + esc(name) + "</b> · " + esc(loc) + " · " + (P.cat_label[cat] || cat) + "<br><span class='rx'>pSLT " + st.toLocaleString() + "–" + en.toLocaleString() + " bp · " + (strand === "+" ? "+" : "−") + " strand</span>" + (prod ? "<br>" + esc(prod) : "") + note + "<br><span style='color:#6b6b6b'>plasmid genes: covered by neither the STM_v1_0 GEM nor the chromosomal proteome probe — shown for localization</span>"));
      w.addEventListener("click", () => jumpEsm(name));
      w.addEventListener("mousemove", moveTip); w.addEventListener("mouseleave", hideTip);
      G.appendChild(w);
    });
    // 底注(环名/分区在 caption 悬停里;环心留给区域标注,避免环内文字过密)
    const cap = svgEl("text", { x: cx, y: cy + r + 10, "font-size": 6, fill: "#5a635c", "text-anchor": "middle", style: "cursor:help" });
    cap.textContent = "virulence plasmid pSLT · 93.9 kb"; G.appendChild(cap);
    cap.addEventListener("mouseenter", (ev) => tip(ev, "<b>pSLT virulence plasmid</b> (NC_003277.2) · 93,933 bp · 102 CDS<br><span class='rx'>F-family plasmid: rep replication / par-ccd-psi stable maintenance / pef fimbriae / rck-srg serum resistance / spv virulence / tra-trb conjugation (finOP inhibition; natural transfer is extremely rare)</span><br><span style='color:#6b6b6b'>the mini-ring is a localization schematic (arc angle proportional to bp length); 102 gene ticks, hover for genes. spv is the master virulence switch of the intracellular survival phase — spv brightness is drawn as reported in the literature (not measured).</span><br><span style='color:#6b6b6b'>Plasmid genes are not in the STM_v1_0 GEM (the plasmid is not in the metabolic model), and the proteome probe does not cover PSLT loci either.</span>"));
    cap.addEventListener("mousemove", moveTip); cap.addEventListener("mouseleave", hideTip);
  }
  function _renderGenome(B, lb) {
    // —— 拟核(左·亚细胞结构本义:胞质内 DNA 区,不承载基因组坐标信息)——
    B.appendChild(svgEl("path", { d: "M 252 1004 C 322 990 390 996 422 1012 C 444 1032 440 1082 434 1114 C 446 1152 406 1172 338 1174 C 270 1176 214 1160 208 1120 C 200 1080 206 1026 252 1004 Z", fill: "#f6f1fb", "fill-opacity": 0.72, stroke: "#7b1fa2", "stroke-width": 1.2, "stroke-dasharray": "6 4" }));
    lb(214, 1022, "Nucleoid", "#6a1b9a", "start");
    // —— 致病岛基因组坐标面板(右·独立于亚细胞空间;含表达态动态组件)——
    // G = 面板锚点组(W7): jumpPai() 滚动定位 + 闪框高亮都取这个 bbox
    const G = svgEl("g", { id: "cp-genome-panel" }); B.appendChild(G);
    G.appendChild(svgEl("rect", { x: 456, y: 1000, width: 406, height: 180, rx: 10, fill: "#fbf9fd", "fill-opacity": 0.85, stroke: "#b9a8d6", "stroke-width": 1 }));   // W8: 416→406,右缘 862 不戳内膜(x870)
    // —— 面板 chrome:两枚 mini-tab 翻面(同锚点双面,rect 406×180 不扩地盘)——
    // DOM 恒在只切 visibility;活动页实心、非活动页描边降透明(镜像场景钮写法)。
    const mkTab = (id, tx, tw, lab2, face) => {
      const g = svgEl("g", { id: id, style: "cursor:pointer" });
      g.appendChild(svgEl("rect", { x: tx, y: 1004, width: tw, height: 14, rx: 7, fill: face === "expr" ? "#eef4f8" : "none", stroke: face === "expr" ? "#b9c6cf" : "#d8d2e4", "stroke-width": 0.8 }));
      const t = svgEl("text", { x: tx + tw / 2, y: 1014, "font-size": 7.5, "font-weight": 600, fill: face === "expr" ? "#34433d" : "#6b7670", "text-anchor": "middle" });
      t.textContent = lab2; g.appendChild(t);
      const _run = () => _setGenomeFace(face);
      const _tipH = () => "<b>Genome panel (two pages)</b><br><span class='rx'>" + lab2 + "</span><br><span style='color:#6b6b6b'>" + (face === "expr" ? "scenario phase · chromosome locator · pSLT plasmid ring · median-TPM summary" : "to-scale dual tracks · category legend · off-island effector loci") + "</span>";
      g.addEventListener("mouseenter", (ev) => tip(ev, _tipH()));
      g.addEventListener("mousemove", moveTip); g.addEventListener("mouseleave", hideTip);
      focusable(g, "switch genome panel page:" + lab2, _run, _tipH);
      G.appendChild(g);
    };
    mkTab("cp-genome-tab-expr", 738, 50, "Expression", "expr");
    mkTab("cp-genome-tab-tracks", 792, 60, "Genome tracks", "tracks");   // 右缘 852≤面板 862(缩钮不缩 W8 内膜间隙,评审修正:不加宽 bg 的 406)
    // —— face A(默认面):表达态摘要——
    const FA = svgEl("g", { id: "cp-genome-face-expr" }); G.appendChild(FA);
    const ph = svgEl("text", { x: 466, y: 1036, "font-size": 10, "font-weight": 700, fill: "#b03a2e", id: "cp-spi-phase" });
    ph.textContent = "current scenario: extracellular lumen · invasion phase (SPI-1 being expressed)"; FA.appendChild(ph);
    // 场景切换按钮(与碳源选择器联动;按钮面用正式措辞,包外/包内口语降入 tooltip)
    const sceneBtn = (x, w2, lab2, medium, key, tipTxt) => {
      const g = svgEl("g", { style: "cursor:pointer", id: "cp-scene-" + key });
      g.appendChild(svgEl("rect", { x: x, y: 1044, width: w2, height: 20, rx: 10, fill: "#eef4f8", stroke: "#b9c6cf", "stroke-width": 0.8 }));
      const t = svgEl("text", { x: x + w2 / 2, y: 1058, "font-size": 9, "font-weight": 600, fill: "#34433d", "text-anchor": "middle" });
      t.textContent = lab2; g.appendChild(t);
      const _run = () => { const sel = el("cp-medium"); if (sel && sel.value !== medium) { sel.value = medium; sel.dispatchEvent(new Event("change")); } };
      const _tipH = () => "<b>Switch infection scenario</b><br><span class='rx'>" + lab2 + "</span><br><span style='color:#6b6b6b'>" + tipTxt + "</span>";
      g.addEventListener("mouseenter", (ev) => tip(ev, _tipH()));
      g.addEventListener("mousemove", moveTip); g.addEventListener("mouseleave", hideTip);
      focusable(g, "switch infection scenario:" + lab2, _run, _tipH);
      FA.appendChild(g);
    };
    sceneBtn(466, 93, "Extracellular · lumen", "M9_glucose", "gut", "outside the cell (intestinal lumen, extracellular): switches the medium to M9_glucose — SPI-1 on (invasion needle assembled), SPI-2 silent; linked to the carbon-source selector");
    sceneBtn(563, 93, "Intracellular · SCV", "M9_SCV", "scv", "inside the cell (phagosome lumen): switches the medium to M9_SCV — acidic pH induces SPI-2 via SsrA/B (survival needle), SPI-1 silent; linked to the carbon-source selector");   // 宽 93: en 钮面「Extracellular · lumen」88.6px 也要装得下;563+93=656,下方留 pSLT 环顶 1074 起的 10px 净空
    // CGView 式染色体定位圆图(centisome 弧段;左列 r30,与 pSLT 质粒环并排)
    const cx = 500, cy = 1100, r = 30;
    FA.appendChild(svgEl("circle", { cx: cx, cy: cy, r: r, fill: "none", stroke: "#c5b8dd", "stroke-width": 3 }));
    [["SPI-1", 62.0, 62.7, "#b03a2e"], ["SPI-2", 30.4, 30.9, "#7a3b9c"]].forEach(([nm, c1, c2, col]) => {
      const p1 = _csPt(cx, cy, r, c1), p2 = _csPt(cx, cy, r, c2);
      FA.appendChild(svgEl("path", { d: "M" + p1[0].toFixed(1) + " " + p1[1].toFixed(1) + " A" + r + " " + r + " 0 0 1 " + p2[0].toFixed(1) + " " + p2[1].toFixed(1), fill: "none", stroke: col, "stroke-width": 6, "stroke-opacity": 0.85 }));
      const po = _csPt(cx, cy, r * 0.55, (c1 + c2) / 2);
      const lt = svgEl("text", { x: po[0].toFixed(1), y: (po[1] + 2).toFixed(1), "font-size": 5.5, "font-weight": 700, fill: col, "text-anchor": ((po[0] - cx) >= 0) ? "start" : "end" });
      lt.textContent = nm; FA.appendChild(lt);
    });
    [[0, "0"], [50, "50"]].forEach(([cs, lab]) => {
      const p = _csPt(cx, cy, r, cs);
      FA.appendChild(svgEl("line", { x1: cx + (p[0] - cx) * 0.85, y1: cy + (p[1] - cy) * 0.85, x2: p[0], y2: p[1], stroke: "#5a635c", "stroke-width": 0.8 }));
      const pin = _csPt(cx, cy, r * 0.58, cs);
      const t = svgEl("text", { x: pin[0], y: pin[1] + 2, "font-size": 5, fill: "#5a635c", "text-anchor": "middle" }); t.textContent = lab + "c"; FA.appendChild(t);
    });
    const tc = svgEl("text", { x: cx, y: cy + r + 10, "font-size": 6.5, fill: "#5a635c", "text-anchor": "middle", style: "cursor:help" }); tc.textContent = "chromosome 4.86 Mb"; FA.appendChild(tc);
    tc.addEventListener("mouseenter", (ev) => tip(ev, "<b>Chromosome NC_003197.2</b> · 4,857,450 bp<br><span class='rx'>arcs = SPI-1 62.0–62.7c (red) · SPI-2 30.4–30.9c (violet) — to-scale tracks on the «Genome tracks» page (switch at the panel upper-right)</span><br><span style='color:#6b6b6b'>LT2 genome (GCF_000006945.2 RefSeq real coordinates)</span>"));
    tc.addEventListener("mousemove", moveTip); tc.addEventListener("mouseleave", hideTip);
    // —— pSLT 毒性质粒环(CGView 惯例;详见 _renderPslt)——
    _renderPslt(FA, 584, 1100, 19);
    // —— TPM 中位摘要(表达态摘要面右列;宽度/读数由 loadCircuit 刷新,log 标度与轨道面同源)——
    const medRow = (key, y, col) => {
      const lt = svgEl("text", { x: 648, y: y, "font-size": 7.5, "font-weight": 600, fill: col });
      lt.textContent = key + " median expression"; FA.appendChild(lt);
      FA.appendChild(svgEl("rect", { x: 648, y: y + 4, width: 0, height: 9, rx: 2, fill: col, id: "cp-spi-med-" + key }));
      FA.appendChild(svgEl("text", { x: 848, y: y + 12, "font-size": 8, "font-weight": 700, fill: col, "text-anchor": "end", id: "cp-spi-medv-" + key }));
    };
    medRow("SPI-1", 1091, "#b03a2e");
    medRow("SPI-2", 1121, "#7a3b9c");
    const mcap = svgEl("text", { x: 648, y: 1150, "font-size": 6.8, fill: "#6b7670" });
    mcap.textContent = "median TPM · measured (SalCom S5, log scale) · a bright bar indicates ongoing expression"; FA.appendChild(mcap);
    // 指路行(常驻非定时):轨道面收进按需页后补发现性(悬停另给轨道面数据口径)
    const ptr = svgEl("text", { x: 466, y: 1172, "font-size": 6.8, fill: "#6b7670", style: "cursor:help" });
    ptr.textContent = "to-scale genome tracks and the category legend → «Genome tracks» page (upper right)";
    ptr.addEventListener("mouseenter", (ev) => tip(ev, "<b>Genome tracks page</b><br><span class='rx'>to-scale genome tracks and the category legend → «Genome tracks» page (upper right)</span><br><span style='color:#6b6b6b'>The tracks page uses real LT2 GFF3 coordinates × SalCom TPM; click a gene for expression and essentiality</span>"));
    ptr.addEventListener("mousemove", moveTip); ptr.addEventListener("mouseleave", hideTip);
    FA.appendChild(ptr);
    // —— face B(按需面):基因组轨道——默认 display:none,_setGenomeFace 只切 visibility
    const FB = svgEl("g", { id: "cp-genome-face-tracks", style: "display:none" }); G.appendChild(FB);
    const lbG = (x, y, s, c, anc) => { const t = svgEl("text", { x, y, fill: c, "font-size": 9, "font-weight": 400, "text-anchor": anc || "start" }); t.textContent = s; FB.appendChild(t); return t; };   // 组内标签助手:lb 落背景层不随面隐藏,漏改=翻面后轨道头残影
    // —— 线性等比轨道(Artemis 惯例;翻面腾出左列,466+380=846<852)——
    _spiTrack(FB, lbG, 466, 380, 1034, "SPI-1", "#b03a2e");
    _spiTrack(FB, lbG, 466, 380, 1108, "SPI-2", "#7a3b9c");
    {   // F4-11(体检): 岛外效应子座位行——builder 只实发出 5 个有坐标的(buidler 注释里的 7 个
        // 含 pipB2/sopD2 两个坐标未解析者,不照抄);本行兑现 cp-minfo 的「按实测 centisome 注明」。
      const EE = SPI_TRACKS.external_effectors || {};
      const row = Object.keys(EE).sort((a, b) => EE[a] - EE[b])
        .map(k => k + " " + EE[k].toFixed(1) + "c").join(" · ");
      const t = svgEl("text", { x: 466, y: 1184, "font-size": 6.2, fill: "#5a6b6b", style: "cursor:help" });
      t.textContent = "off-island effector loci: " + row;
      t.addEventListener("mouseenter", (ev) => tip(ev, "<b>Off-island effectors = the actual chromosomal loci of T3SS effector genes (outside the SPI islands)</b><br><span class='rx'>parenthetical = centisome position (genome 0–100c)</span><br><span style='color:#6b6b6b'>sseI/sseJ/sifA are SPI-2-encoded effectors whose loci lie outside the islands — effectors and their secretion apparatus are not adjacent in the genome</span>"));
      t.addEventListener("mousemove", moveTip); t.addEventListener("mouseleave", hideTip);
      FB.appendChild(t);
    }
    // 分类图例(轨道面底行·两行)
    { const row = (items, y) => { let x = 466; items.forEach(c => {
        FB.appendChild(svgEl("rect", { x: x, y: y, width: 6, height: 6, fill: SPI_CATCOL[c] }));
        const t = svgEl("text", { x: x + 8, y: y + 6, "font-size": 6.2, fill: "#5a6b6b" }); t.textContent = SPI_CATLAB[c]; FB.appendChild(t);
        x += 8 + SPI_CATLAB[c].length * 6.3 + 6;
      }); };
      row(["reg", "app", "ndl", "tls"], 1150); row(["cha", "eff", "island"], 1166); }
    _setGenomeFace("expr");   // render 重建面板 → 复位默认面(状态变量与 DOM 同步)
  }
  // SCV 框(全时): 宿主吞噬体膜虚线框住全菌 + SPI-2 针穿膜(厌氧/SCV 模式下脉冲更亮) + 腔标注
  function _renderScvFrame(B, lb) {
    B.appendChild(svgEl("rect", { x: 22, y: 70, width: 996, height: 1574, rx: 26, fill: "none", stroke: "#7a3b9c", "stroke-width": 1.8, "stroke-dasharray": "10 6", opacity: 0.75, id: "cp-scv-membrane" }));
    lb(30, 64, "host phagosome membrane (SCV) · acid pH≈4.5 · Mg²⁺ limitation · this box is a permanent anatomical note that does not appear or disappear with scene changes", "#7a3b9c", "start");
    lb(30, 1636, "SCV lumen substrates (stress variant): Fe³⁺ (trace · host limits free iron) / B12 / 1,2-PD (microbiota fermentation) / S₄O₆²⁻ (product of inflammation-driven ROS oxidation) — choose the SCV intracellular medium to show this band", "#7a3b9c", "start");
    // SPI-2 针: 从菌内右下穿 OM+SCV 膜到腔内(效应 SseJ/SifA 输出)
    const g2 = svgEl("g", { id: "cp-spi2-ndl" });   // W3.6.5: 整针可按表达态调暗
    g2.appendChild(svgEl("ellipse", { cx: 800, cy: 1400, rx: 10, ry: 18, fill: "#eef3ef", stroke: "#7a3b9c", "stroke-width": 1.8 }));   // Ssa 基座
    g2.appendChild(svgEl("path", { d: "M800 1418 L800 1500 Q800 1560 852 1572", fill: "none", stroke: "#7a3b9c", "stroke-width": 3, "stroke-linecap": "round", class: "cp-flow", id: "cp-spi2-needle" }));
    g2.appendChild(svgEl("circle", { cx: 856, cy: 1573, r: 3.5, fill: "#f3e6f2", stroke: "#7a3b9c", "stroke-width": 1.3 }));
    B.appendChild(g2);
    const gl = (x, y, g, anc) => {
      const t = svgEl("text", { x, y, class: "glabel cp-ic-g", "font-size": 8, "text-anchor": anc || "start" }); t.textContent = g; t.style.cursor = "pointer";
      t.addEventListener("mouseenter", (ev) => spiTip(ev, g.split(" ")[0]));
      t.addEventListener("mousemove", moveTip); t.addEventListener("mouseleave", hideTip);
      focusable(t, g.split(" ")[0] + " — SPI-2 injection-apparatus gene (check ESM protein essentiality)", () => jumpEsm(g.split(" ")[0]), () => _spiTipHtml(g.split(" ")[0]));
      B.appendChild(t);
    };
    gl(812, 1392, "ssaG ssaC", "start");
    gl(700, 1508, "sseB", "end");
    gl(866, 1560, "sseC sseD", "start");
    gl(866, 1586, "→ SseJ/SifA into the host cytosol", "start");
    lb(640, 1620, "SPI-2 is expressed only intracellularly (in the _SCL overlay: see the SPI view for the full apparatus)", "#5a635c", "start");
  }

  // ---- 注册进视图表（核心 setview/reset/reloadView 经此分发；行为与拆分前逐分支等价）----
  const ICVIEW = {
    render: renderCircuit,        // load 由核心 setview 两段式统一调
    load: loadCircuit,
    reload: loadCircuit,
    stop: function () { _clearIcParticles(); _stopFlagAnim(); _stopIonField(); },   // 离开 ic：停粒子/鞭毛/离子场
    resume: function () {   // mode 切走/页面隐藏暂停后续画：鞭毛/离子场直接重启，通量粒子从 _lastFlux 缓存重播（不重解 LP）
      if (!el("cp-icflag-fil")) return;   // 图还没建（render 未跑过）：没有可续画的循环，空 rAF 空转要防
      _startFlagAnim(); _startIonField();
      if (!_icRAF && _lastFlux && Object.keys(_lastFlux).length) _syncIcParticles({ fluxes: _lastFlux });
    },
    reset: function () { _clearIcParticles(); loadCircuit(); },
    onMedium: function () { BASE_IC = {}; }
  };
  // ic 的 6 项 KPI（与拆分前全局六项等价：GAPD/CS/ATPS4rpp rid 键 + 乙酸培养基改"乙酸同化"）
  const IC_KPIS = [
    { l: "µ growth", g: true, more: "Specific growth rate 1/h (pFBA objective)" },
    { l: "Glycolysis GAPD", pick: ["GAPD", "gapA"], more: "GAPD flux = total downstream sugar-carbon flux", gene: "gapA" },
    { l: "TCA CS", pick: ["CS", "gltA"], more: "Citrate synthase = TCA entry flux", gene: "gltA" },
    { l: "ATP synthase", pick: ["ATPS4rpp", "atpA"], more: "ATPS4rpp = oxidative phosphorylation ATP yield", gene: "atpA" },
    { l: med => med === "M9_acetate" ? "Acetate assimilation" : "Acetate overflow", pick: ["ACKr", "PTAr", "ackA", "pta"],
      more: med => med === "M9_acetate" ? "ackA/pta reversed = acetate uptake → acetyl-CoA (carbon-source inflow)" : "ackA/pta = excess carbon secreted as acetate (at high growth rate)", gene: ["ackA", "pta"] },
    { l: "PPP zwf", pick: ["G6PDH2r", "zwf"], more: "G6PDH2r = pentose-phosphate pathway · NADPH source", gene: "zwf" }
  ];
  window.SCPVIEWS.ic = ICVIEW;
  // SCPX 导出面补挂（regulator/abx/slash 为 E. coli 侧专属,不移植——/sal 无对应端点）
  window.SCPX.IC_RIDS = IC_RIDS; window.SCPX.toggleIC = toggleIC;
  window.SCPX.IC_NODES = IC_NODES;   // 视图互跳：zone 包围盒闪框要算 ic 节点坐标
})();
