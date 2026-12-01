/* ic_map.js — 🌐 全细胞代谢总图（ic 视图）。
 * 2026-08-24 批0 从 compute.js 整体搬移（逻辑零变化）：数据（IC_NODES/EDGES/BUSES/RAILS/EA/ION/
 * DESC/…）+ 渲染（renderCircuit/loadCircuit）+ 粒子/鞭毛/离子场 + toggleO2/EA/IC + regulator/abxMap
 * + /map 斜杠文字版（mapRunSlash）。经 window.CPX 取共享件，注册进 window.CPVIEWS。
 * ⚠ build_ic_essential.py 的扫描窗锚定本文件的 IC_EDGES…IC_RIDS 收集器区段——勿打散顺序。 */
(function () {
  "use strict";
  const { el, svgEl, esc, num, api, enc, spin, errBox,
          DESC, MDESC, FLIP_RXNS,
          KO, fetchMapGenes, updateGrowth, renderKpis, renderFluxStats,
          _refreshEssLabels, _lensTip, _isEss, _flagGene, tip, moveTip, hideTip, focusable,
          _curveBus, _fanBow, _fanBowPt, _declashLabels, FDESC, flagTip, _flagTipHtml, jumpBtn,
          setLastAct, setview, toggleO2, toggleEA, syncHash, _lastAct } = window.CPX;   // O₂/EA 开关=核心全局条件(批1)
  const COND = window.CPX.COND;
  const CV = window.CPX.curView;

  // ==================================================================
  // 🔌 集成电路图数据（IC / circuit-board 全细胞代谢图）— view id = "ic"
  // 画布 viewBox 0 0 1280 720。复用 /api/map（reaction-id 通量）+ 共享 KO + .glabel 镜头着色。
  // 视觉语言：外层虚线=细胞被膜；蓝块=转运端口；圆角彩条=通路模块芯片；
  //   模块内=直线（酶名标签）；模块间=正交直角总线（共享枢纽代谢物）；底部=NADH/ATP 电源轨；通量=电流。
  // 所有 reaction-id 均经 iML1515 验证存在（见 memory: ecoli-verified-reaction-ids）。
  // ==================================================================
  // ==================================================================
  // 🔌 全细胞代谢总图（ic 视图）—— 严格亚细胞分区的杆菌代谢通路图
  // E. coli 革兰阴性【原核】菌：无核膜/线粒体/细胞器。TCA 在【胞质】；拟核=胞质内 DNA 区。
  // 被膜（外→内）：胞外 → 外膜 OM（LPS 外叶 + 孔蛋白 OmpF/C）→ 周质（肽聚糖细胞壁 sacculus）→
  //   内膜 IM（嵌呼吸链 Nuo/氧化酶 + F₁F₀ ATP 合酶 + PTS 透性酶 + 溶质转运体）→ 胞质。
  // viewBox 0 0 1040 1260 竖版杆菌：OM 胶囊 x120 y40 w800 h1180 rx190；IM 胶囊 x140 y60 w760 h1140 rx170。
  // 节点 key="通路.代谢物"，坐标=其真实亚细胞位置（胞外 ext./周质 per./胞质/拟核；IM 复合体见 IC_RAILS）。
  // 所有非 _ic 前缀 rid 经 iML1515 验证（见 memory: ecoli-verified-reaction-ids）；_ic=结构连接（无通量/KO/粒子）。
  // ==================================================================

  // 通路 / 分区配色（酶标签、边、节点默认色）—— 取代旧的模块芯片
  const IC_MODCOLOR = {
    gly:"#2a7f62", ppp:"#0e7c66", ed:"#6b7d2a", tca:"#2c5fa8", glx:"#3a7ca5",
    ferm:"#8a6d3b", fa:"#c98a4b", nuc:"#7b1fa2", aa1:"#5a8f3a", aa2:"#5a8f3a",
    wall:"#8a6508", ext:"#2c5fa8", per:"#8a6508", tr:"#5a635c", cof:"#8b5e9e", pl:"#c96b8a",
  };

  // 代谢物节点坐标（key="通路.代谢物"）—— 位置严格=真实亚细胞分区
  const IC_NODES = {
    // —— 胞外（OM 外，画布边距带）：碳源 / O₂ / 氮源 / 分泌产物出口 ——
    "ext.Glc":[60,300], "ext.NH4":[60,625], "ext.O2":[985,105],
    "ext.Lac":[60,772], "ext.For":[60,822], "ext.EtOH":[60,872], "ext.Ac":[60,905],
    // —— 周质（OM↔IM 金色环带）：穿膜中间体 / 肽聚糖 / LPS 装配 ——
    "per.Glc":[130,300], "per.PG":[908,998], "per.LPS":[908,1058],
    // —— 胞质 · 糖酵解（左纵柱）——
    "gly.G6P":[205,300], "gly.F6P":[205,355], "gly.FBP":[205,410], "gly.G3P":[205,475],
    "gly.PG3":[205,530], "gly.PEP":[205,585], "gly.Pyr":[205,650],
    // —— 胞质 · 戊糖磷酸 PPP / ED ——
    "ppp.6PG":[335,355], "ppp.Ru5P":[415,355], "ppp.R5P":[415,410], "ppp.E4P":[335,410],
    "ed.KDPG":[415,495],
    // —— 胞质 · TCA 环（环心 ~[572,615]）——
    "tca.AcCoA":[450,565], "tca.Cit":[572,520], "tca.ICit":[638,548], "tca.aKG":[666,615],
    "tca.ScCoA":[638,682], "tca.Succ":[572,710], "tca.Fum":[506,682], "tca.Mal":[478,615], "tca.OAA":[506,548],
    // —— 胞质 · 乙醛酸支路（TCA 左侧补偿）——
    "glx.ICit":[362,565], "glx.Glyox":[362,625], "glx.Mal":[362,685],
    // —— 胞质 · 发酵 / 溢流（→ 跨膜分泌）——
    "ferm.Lac":[205,775], "ferm.For":[330,775],
    "ferm.AcCoA":[262,825], "ferm.EtOH":[330,830], "ferm.AcP":[205,865], "ferm.Ac":[330,875],
    // —— 胞质 · 脂肪酸合成（→ 膜磷脂）——
    "fa.AcCoA":[205,935], "fa.MalCoA":[205,980], "fa.FA":[280,1010],
    // —— 胞质 · 核苷酸 → 拟核 DNA ——
    "nuc.R5P":[470,755], "nuc.PRPP":[535,800], "nuc.PUR":[475,855], "nuc.PYR":[595,855],
    "nuc.DNA":[535,945], "nuc.His":[615,795], "nuc.dNTP":[445,905],
    // —— 胞质 · 氨基酸 ——
    "aa1.Glu":[700,640], "aa1.Gln":[755,605], "aa1.Pro":[840,620], "aa1.Arg":[755,652],
    "aa1.Asp":[655,710], "aa1.4pAsp":[700,684], "aa1.ASA":[755,712], "aa1.DAP":[800,720],
    "aa1.Thr":[840,686], "aa1.Lys":[840,728], "aa1.HSer":[900,655], "aa1.Lys2":[900,735],
    "aa1.Met":[840,770], "aa1.Ile":[755,758], "aa1.Asn":[655,762],
    "aa2.Pyr":[655,410], "aa2.Ala":[755,400], "aa2.ActL":[655,460], "aa2.Val":[755,450], "aa2.Leu":[800,480],
    "aa2.Ser":[655,535], "aa2.Gly":[755,525], "aa2.Cys":[840,552],
    "aa2.Aro":[655,878], "aa2.Phe":[755,866], "aa2.Tyr":[840,878], "aa2.Trp":[755,908],
    // —— 胞质 · 细胞壁 / LPS 前体 ——
    "wall.F6P":[700,975], "wall.GlcN6P":[780,975], "wall.UDPGNAc":[700,1020],
    "wall.MurNAc":[780,1020], "wall.MurBp":[730,1055], "wall.MurCp":[815,1055],
    "wall.MurDp":[815,1092], "wall.MurEp":[730,1092], "wall.MurFp":[710,1132],
    "wall.LipidI":[769,1160], "wall.LipidII":[815,1132],
    "wall.LipidA":[700,1060], "wall.PGx":[908,1028], "wall.KDOLipA":[790,1090],
    // —— 胞质 · 磷脂/膜脂 pl（脂肪酸下游延伸；nucleoid 右侧空带 x555-660）——
    "pl.PA":[590,1020], "pl.PS":[650,1050], "pl.PE":[600,1095], "pl.PL":[660,1100],
    // —— 胞质 · 辅酶/维生素合成带 cof（左下胞质空区 fa 之下·IM 弧线内；全部必需·抗菌靶富集）——
    // 行1 y1048：叶酸通路 GTP→DHF→THF（folE→folP★磺胺靶→folC）+ TPP 硫胺素 + 生物素
    "cof.GTP":[165,1048], "cof.DHF":[250,1048], "cof.THF":[200,1075], "cof.TPP":[425,1048], "cof.Bio":[505,1048],
    // 行2 y1112：泛酸→CoA 全链（panB→panC→coaA→coaD）+ 核黄素→FMN（ribA→ribF）
    "cof.RBF":[225,1112], "cof.FMN":[310,1112], "cof.Pan":[400,1112], "cof.CoA":[490,1112],
    // 行3 y1176：NAD（nadC→nadD）/ 血红素（hemA→hemB）/ 泛醌 UQ（dxs→ispB）/ SAM（metK）
    "cof.NAD":[285,1176], "cof.Heme":[370,1176], "cof.UQ":[455,1166], "cof.SAM":[540,1146],
    // —— 2026-08-18 补全批：MEP 中游链 dxs→dxr→ispD/E/F/G/H→(DMPP)→ispB→UQ（把泛醌上游打通，dxr=磷酰胺霉素靶）——
    // UQ 左侧横向泳道 y1150：DXP→MEcPP→HMBPP→DMPP 逐级向 UQ 收敛（dxs 从右上 Pyr 弯入，见边表）
    "cof.DXP":[165,1150], "cof.MEcPP":[240,1150], "cof.HMBPP":[315,1150], "cof.DMPP":[390,1150],
    // —— 2026-08-18 布局本地化批：辅酶带"原料中间体"节点（终结跨区长线——原来 hem 链/pdx/nad/ubi 全拉到
    // Glu/Ala/Asp/Aro 枢纽上，5 条平行线穿拟核。这些小众前体本就住在辅酶带里，就地供料）——
    "cof.ALA":[330,1178],      // δ-氨基乙酰丙酸：hemA/hemL 的真实产物·四吡咯唯一入口（Glu 只留 hemA 一条线）——y1178 IM 弧线内（原 y1210 越到周质带）
    "cof.PLP":[150,1112],      // PLP(B6)：pdxA/pdxJ 底物 phthr 本地产出（真实底物≠Ala！）
    "cof.QA":[220,1245],       // 喹啉酸：nadB(Asp 氧化)→QA→nadA 环化（Asp 只留 aspC 一条线）——y1245 鞭毛左侧空档
    "cof.PHB":[455,1185],      // 对羟基苯甲酸：ubiA 真实底物 + PABA 支（pabA/pabC）同锚（Aro 只留末端氨基酸边）
    // 莽草酸主干泳道（分支酸 aa2.Aro 左上游 y940）：DAHP→SKM→SFP→EPSP→Aro（aroG bus 接泳道首）
    "aa2.DAHP":[430,940], "aa2.SKM":[505,940], "aa2.SFP":[580,940], "aa2.EPSP":[655,940],
    // —— 2026-08-18 补全批：氨基酸族中游池（arg 链 / trp 链 / cys 链）——
    "aa1.GluSA":[880,625], "aa1.NAGPR":[880,648], "aa1.Orn":[880,672],        // arg 链：argA→GluSA→NAGPR→Orn→(argF/G/H)→Arg
    "aa2.Anth":[840,930], "aa2.CPRA":[840,910],                                // Trp 支：分支酸→邻氨基苯甲酸→PRA→吲哚→Trp
    "aa2.OAS":[880,575], "aa2.Sulfide":[880,533],                              // Cys 支：Ser→OAS + S²⁻(硫酸同化)→Cys
    // wall 中游补全：GlcN-1P / KDO 池
    "wall.GlcN1P":[780,1000], "wall.KDO":[780,1078],
    // —— 2026-08-19 补全批 E（26 必需基因·全部就近落位，不启用顶部空带——强塞顶部反而制造 900px 跨区线，得不偿失）——
    // fa 延伸环四态：小环就在 fa.AcCoA/MalCoA/FA 带内（y975-1020）
    "fa.ACP":[345,1000], "fa.KetoACP":[345,958], "fa.eneACP":[405,985],
    "cof.ThzP":[480,1000], "cof.HMPp":[545,995],                                             // 硫胺素两环装配池（cof.TPP 正上方短扇·y1000 vs TPP y1048）
    "cof.GPP":[520,1186], "cof.FPP":[585,1186], "cof.C55":[650,1186],                        // 异戊二烯链延伸：DMPP 泳道(y1150)下方一横排 → C55-UP(壁载体)——y1186 壁带下方空档（原 y1205 撞鞭毛基座/IM 线）
    "aa1.tGlu":[700,570],                                                                    // Glu-tRNA（gltX 装载·Glu 正上方短线）
    "cof.SAH":[600,1142], "cof.SRH":[668,1168], "cof.DPD":[738,1144],                        // SAM 回收真链：SAH(ahcys)→SRH(rhcys)→DPD+HCys——SAM 甲基化副产 SAH 由 mtn/luxS 开环（旧 cof.MTA 是化学错误：SAM→MTA 这步不存在，MTA 只来自多胺 SPMS 副产）
    "wall.DGlu":[852,1132],                                                                  // D-Glu（murI 消旋·MurDp 底物）
    // —— 2026-08-20 O₂ 调控主题批：D-Ala 支路（壁五肽末段·D-环丝氨酸/β-内酰胺协同靶）——
    "wall.DAla":[640,1128],                                                                  // D-Ala（alr 消旋·aa2.Ala 右下短线入壁带）
    "wall.DADA":[712,1128],                                                                  // D-Ala-D-Ala（ddlB 连接·murF 底物）
    // —— 2026-08-24 无氧呼吸辅件批：甲萘醌 MQ 合成簇 + Moco 钼辅因子（呼吸/O₂ 主题的两处概念缺口——
    //     Tor 的 mql8 承运体、Nar/Tor 的钼辅基；合成步均为真 rid，灰线=core biomass 不掺 MQ/Moco 的诚实显示）——
    "cof.DHNA":[395,1212],      // DHNA·1,4-二羟基萘甲酸（MQ 萘醌环·menF/C/E/B 自分支酸，缩入 tooltip）
    "cof.MQ":[470,1212],        // 甲萘醌 MQ（mqn8/mql8）·无氧呼吸电子载体（与 UQ 并列·FNR 无氧诱导）——贴底膜（MQ 本就膜驻留）·标签右缘避 flgE(x512+)
    "cof.Moco":[325,1078],      // 钼辅因子 Moco·Nar/Tor 钼酶辅基（GTP-蝶呤起源与叶酸同族·锚 DHF 邻位）——thiD 标签右上空位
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
    SAH:"SAH·methylation by-product", SRH:"SRH·S-ribosylhomocysteine", DPD:"DPD·AI-2 precursor",
    // —— 2026-08-24 无氧呼吸辅件批 ——
    DHNA:"DHNA·naphthoquinone ring", MQ:"menaquinone MQ", Moco:"Moco" };

  // 胞质内直线边：{a,b,g:基因名,rid:reaction-id,m:通路} —— rid 既是 /api/map 通量键也是 KO 令牌
  const IC_EDGES = [
    // 糖酵解（G6P 由 PTS 穿膜输入，见 IC_BUSES）
    { a:"gly.G6P", b:"gly.F6P", g:"pgi", rid:"PGI", m:"gly" },
    { a:"gly.F6P", b:"gly.FBP", g:"pfkA", rid:"PFK", m:"gly" },
    { a:"gly.FBP", b:"gly.G3P", g:"fbaA", rid:"FBA", m:"gly" },
    { a:"gly.G3P", b:"gly.PG3", g:"gapA", rid:"GAPD", m:"gly" },
    { a:"gly.PG3", b:"gly.PEP", g:"eno", rid:"ENO", m:"gly" },
    { a:"gly.PEP", b:"gly.Pyr", g:"pykF", rid:"PYK", m:"gly" },
    { a:"gly.Pyr", b:"gly.PEP", g:"ppsA", rid:"PPS", m:"gly", rev:1 },     // 糖异生（反向虚线）
    // PPP（氧化支路 + 非氧化产 E4P）
    { a:"gly.G6P", b:"ppp.6PG", g:"zwf", rid:"G6PDH2r", m:"ppp" },               // G6P 主节点在 gly 区（合并 ppp.G6P 分身）
    { a:"ppp.6PG", b:"ppp.Ru5P", g:"gnd", rid:"GND", m:"ppp" },
    { a:"ppp.Ru5P", b:"ppp.R5P", g:"rpiA/B", rid:"RPI", m:"ppp" },               // RPI：Ru5P→R5P（核苷酸前体；BiGG 把 RPI 写成 R5P→Ru5P，已进 FLIP）
    { a:"ppp.Ru5P", b:"ppp.E4P", g:"", rid:"_icppp_e4p", m:"ppp" },            // 非氧化支路(转酮酶)产 E4P — 无单一反应/通量，结构连接
    // ED
    { a:"ppp.6PG", b:"ed.KDPG", g:"edd", rid:"EDD", m:"ed" },                  // 6PG 主节点在 ppp 区（合并 ed.6PG 分身；ED 葡萄糖下 off）
    // 核苷酸 → 拟核 DNA/RNA
    { a:"nuc.R5P", b:"nuc.PRPP", g:"prs", rid:"PRPPS", m:"nuc" },
    { a:"nuc.PRPP", b:"nuc.PUR", g:"purF", rid:"GLUPRT", m:"nuc" },
    { a:"nuc.PRPP", b:"nuc.PYR", g:"pyrB", rid:"ASPCT", m:"nuc" },
    { a:"nuc.PUR", b:"nuc.dNTP", g:"", rid:"_icdna1", m:"nuc" },
    { a:"nuc.PYR", b:"nuc.DNA", g:"pyrF", rid:"OMPDC", m:"nuc" },             // pyrF rid 修正：OMPDC(乳清酸核苷酸脱羧)——UPPDC1 其实是 hemE 的反应(2026-08-18 查模型修复)
    // 嘌呤/嘧啶下游必需步——fan 扇形贝塞尔直接弯入 dNTP 池,每条 bow 各异,标签挂弧顶
    { a:"nuc.PUR", b:"nuc.dNTP", g:"guaA", rid:"GMPS", m:"nuc", bow:22 },   // guaA·GMP 合成酶（G→DNA/RNA 必需）
    { a:"nuc.PUR", b:"nuc.dNTP", g:"gmk",  rid:"GK1",  m:"nuc", bow:-30 },  // gmk·GMP 激酶（GMP→GDP）
    { a:"nuc.PYR", b:"nuc.dNTP", g:"pyrC", rid:"DHORTS", m:"nuc", bow:26 }, // pyrC·二氢乳清酸酶（嘧啶环闭合·必需）
    { a:"nuc.PYR", b:"nuc.dNTP", g:"pyrG", rid:"CTPS2", m:"nuc", bow:46 },  // pyrG·CTP 合成酶（RNA 必需）
    { a:"nuc.PYR", b:"nuc.dNTP", g:"thyA", rid:"TMDS", m:"nuc", bow:-14 },  // thyA·胸苷酸合酶（dTMP→DNA·必需；5-FU 靶）
    { a:"nuc.PYR", b:"nuc.DNA", g:"tmk",  rid:"DTMPK", m:"nuc", bow:-24 },  // tmk·dTMP 激酶（dTMP→dTDP）→DNA
    { a:"nuc.dNTP", b:"nuc.DNA", g:"", rid:"_icdna2", m:"nuc" },           // dNTP 池 → DNA 聚合
    // TCA 环
    { a:"tca.AcCoA", b:"tca.Cit", g:"gltA", rid:"CS", m:"tca" },
    { a:"tca.Cit", b:"tca.ICit", g:"acnA", rid:"ACONTa", m:"tca" },
    { a:"tca.ICit", b:"tca.aKG", g:"icd", rid:"ICDHyr", m:"tca" },
    { a:"tca.aKG", b:"tca.ScCoA", g:"sucA", rid:"AKGDH", m:"tca" },
    { a:"tca.ScCoA", b:"tca.Succ", g:"sucC", rid:"SUCOAS", m:"tca" },
    { a:"tca.Succ", b:"tca.Fum", g:"sdhA", rid:"SUCDi", m:"tca" },
    { a:"tca.Fum", b:"tca.Mal", g:"fumA", rid:"FUM", m:"tca" },
    { a:"tca.Mal", b:"tca.OAA", g:"mdh", rid:"MDH", m:"tca" },
    { a:"tca.OAA", b:"tca.Cit", g:"", rid:"_icoaa", m:"tca" },               // 闭环（OAA+AcCoA 回到 Cit）
    // 乙醛酸支路
    { a:"glx.ICit", b:"glx.Glyox", g:"aceA", rid:"ICL", m:"glx" },
    { a:"glx.Glyox", b:"glx.Mal", g:"aceB", rid:"MALS", m:"glx" },
    // 细胞壁 / LPS 胞质前体（穿膜见 IC_BUSES）
    { a:"wall.F6P", b:"wall.GlcN6P", g:"glmS", rid:"GF6PTA", m:"wall" },
    { a:"wall.GlcN1P", b:"wall.UDPGNAc", g:"", rid:"_icudp", m:"wall" },   // 结构边（glmM/glmU 真反应已补·保持 UDPGNAc 接线）
    { a:"wall.UDPGNAc", b:"wall.MurNAc", g:"murA", rid:"UAGCVT", m:"wall" },   // 肽聚糖承诺步（磷霉素靶）
    // 肽聚糖胞质装配链：MurNAc → 逐个加氨酸（murB/C/D/E/F）→ Lipid I→II（mraY/murG）→ MurJ 翻转入周质
    { a:"wall.MurNAc", b:"wall.MurBp", g:"murB", rid:"UAPGR", m:"wall" },      // 必需·乳酰还原
    { a:"wall.MurBp", b:"wall.MurCp", g:"murC", rid:"UAMAS", m:"wall" },        // +L-Ala（D-环丝氨酸旁路 ddl/alr）
    { a:"wall.MurCp", b:"wall.MurDp", g:"murD", rid:"UAMAGS", m:"wall" },       // +D-Glu（murI 供 D-Glu）
    { a:"wall.MurDp", b:"wall.MurEp", g:"murE", rid:"UAAGDS", m:"wall" },       // +mDAP（来自 aa1.DAP）·必需
    { a:"wall.MurEp", b:"wall.MurFp", g:"murF", rid:"UGMDDS", m:"wall" },       // +D-Ala-D-Ala（必需）
    { a:"wall.MurFp", b:"wall.LipidI", g:"mraY", rid:"PAPPT3", m:"wall" },      // 锚到 C55-异戊二烯醇（必需）
    { a:"wall.LipidI", b:"wall.LipidII", g:"murG", rid:"UAGPT3", m:"wall" },    // +GlcNAc（必需）
    { a:"wall.UDPGNAc", b:"wall.LipidA", g:"lpxC", rid:"UHGADA", m:"wall" },   // 脂质A 承诺步（抗菌靶）
    // LPS 后段：KDO 转移(kdsA 起步)→脂质A 完成 → MsbA 翻转（见 IC_BUSES）；waaA·KDO 连接必需
    { a:"wall.LipidA", b:"wall.KDOLipA", g:"kdsB", rid:"KDOCT2", m:"wall" },  // kdsB·CMP-KDO 合成酶（kdsA 上游缩入）
    { a:"wall.KDOLipA", b:"per.LPS", g:"waaA", rid:"MOAT", m:"wall" },        // waaA·KDO-脂质A 连接 → 成熟 LPS（lptA-F 外膜锚定缩入）
    // 脂肪酸（延伸环缩为代表步：fabB 缩合 + fabG 还原，每轮延伸循环各跑一次）
    { a:"fa.AcCoA", b:"fa.MalCoA", g:"accABCD", rid:"ACCOAC", m:"fa" },
    { a:"fa.MalCoA", b:"fa.FA", g:"fabB", rid:"3OAS140", m:"fa" },
    { a:"fa.MalCoA", b:"fa.FA", g:"fabG", rid:"3OAR140", m:"fa" },            // fabG·β-酮脂酰ACP还原酶（fabH/fabI/fabZ/acpP 缩入延伸环）
    // 发酵 / 溢流
    { a:"gly.Pyr", b:"ferm.Lac", g:"ldhA", rid:"LDH_D", m:"ferm" },              // Pyr 主节点在 gly 区（合并 ferm.Pyr 分身）
    { a:"gly.Pyr", b:"ferm.For", g:"pflB", rid:"PFL", m:"ferm" },
    { a:"ferm.AcCoA", b:"ferm.EtOH", g:"adhE", rid:"ALCD2x", m:"ferm" },
    { a:"ferm.AcCoA", b:"ferm.AcP", g:"pta", rid:"PTAr", m:"ferm" },
    { a:"ferm.AcP", b:"ferm.Ac", g:"ackA", rid:"ACKr", m:"ferm" },
    // 氨基酸 · 谷氨酸/天冬氨酸族（ASA=天冬氨半醛分支点 → Lys/Thr/Met/Ile/Asn）
    { a:"aa1.Glu", b:"aa1.Gln", g:"glnA", rid:"GLNS", m:"aa1" },
    { a:"aa1.Glu", b:"aa1.Pro", g:"proA", rid:"G5SD", m:"aa1" },              // proA rid 修正：G5SD(谷氨酸半醛脱氢酶)——GLU5K 其实是 proB 的反应(2026-08-18 查模型修复)
    { a:"aa1.Glu", b:"aa1.GluSA", g:"argA", rid:"ACGS", m:"aa1" },        // argA·N-乙酰谷氨酸合酶（Arg 池入口·GluSA 中间池）
    // 天冬氨酸族：Asp →(thrA 激酶)→ β-Asp-P →(asd,★必需)→ ASA（分支点）→ Thr/Met + DAP→Lys
    { a:"aa1.Asp", b:"aa1.4pAsp", g:"thrA", rid:"ASPK", m:"aa1" },      // 天冬氨酸激酶（Thr/Met 同工酶）
    { a:"aa1.4pAsp", b:"aa1.ASA", g:"asd", rid:"ASAD", m:"aa1" },        // ★必需：天冬氨半醛脱氢酶·ASA 唯一来源
    { a:"aa1.ASA", b:"aa1.Thr", g:"thrC", rid:"THRS", m:"aa1" },
    { a:"aa1.ASA", b:"aa1.DAP", g:"dapA", rid:"DHDPS", m:"aa1" },        // DAP 通路入口（细菌特有）
    { a:"aa1.DAP", b:"aa1.Lys", g:"lysA", rid:"DAPDC", m:"aa1" },        // mDAP→Lys（mDAP 也作 PG 交联桥，见 wall）
    { a:"aa1.ASA", b:"aa1.Met", g:"metA", rid:"HSST", m:"aa1" },
    { a:"aa1.Thr", b:"aa1.Ile", g:"ilvA", rid:"THRD_L", m:"aa1" },  // ilvA·苏氨酸脱水酶 Thr→2OB（承诺步；ILETA 实为 ilvE 转氨步——2026-08-28 GPR 核对改绑）
    { a:"aa1.Asp", b:"aa1.Asn", g:"asnA", rid:"ASNS2", m:"aa1" },
    // Thr 合成中间步：ASA→高丝氨酸→Thr（thrB 激酶 · 必需；proB/argB 为 Glu 族下游中间步并入 proA/argA 流）
    { a:"aa1.ASA", b:"aa1.HSer", g:"thrB", rid:"HSK", m:"aa1" },            // thrB·高丝氨酸激酶（必需；HSer 再经 thrC 成 Thr）
    // DAP 通路中段（dapB/dapD/dapE/dapF 缩为 dapB 代表步）
    { a:"aa1.DAP", b:"aa1.Lys2", g:"dapB", rid:"DHDPRy", m:"aa1" },         // dapB·二氢吡啶二羧酸还原酶（必需；lysA 收尾）
    // 氨基酸 · 丙酮酸族（ActL=乙酰乳酸分支 → Val/Leu）/ 丝氨酸族 / 芳香族（分支酸 Aro → Phe/Tyr/Trp）
    { a:"aa2.Pyr", b:"aa2.Ala", g:"alaA", rid:"ALATA_L", m:"aa2" },
    { a:"aa2.Pyr", b:"aa2.ActL", g:"ilvB", rid:"ACLS", m:"aa2" },
    { a:"aa2.ActL", b:"aa2.Val", g:"ilvC", rid:"KARA2", m:"aa2" },   // ilvC·酮酸还原异构酶（真实步 KARA2；2026-08-19 由伪 rid _icval 改接）
    { a:"aa2.ActL", b:"aa2.Leu", g:"leuA", rid:"IPPS", m:"aa2" },    // leuA·异丙基苹果酸合酶（真实承诺步 IPPS；2026-08-19 由 IPMD 改接）
    { a:"aa2.ActL", b:"aa2.Leu", g:"leuB", rid:"IPMD", m:"aa2", bow:14 },  // leuB/dmlA·异丙基苹果酸脱氢酶（原 leuA 边的真实 rid 归还给本尊）
    // 支链下游：二羟酸→缬氨酸前体（ilvD 脱水酶 · 必需，缩入 Val 支）
    { a:"aa2.ActL", b:"aa2.Val", g:"ilvD", rid:"DHAD1", m:"aa2" },          // ilvD·二羟酸脱水酶（ilvE 转氨缩入）
    { a:"aa2.Ser", b:"aa2.Gly", g:"glyA", rid:"GHMT2r", m:"aa2" },          // glyA·丝氨酸羟甲基转移酶（Ser→Gly·一碳单位）——真反应 GHMT2r（原误用 cysE 的 SERAT）
    { a:"aa2.Ser", b:"aa2.OAS", g:"cysE", rid:"SERAT", m:"aa2" },           // cysE·丝氨酸乙酰转移酶（Ser→OAS·Cys 支入口）— 真反应
    { a:"aa2.Aro", b:"aa2.Phe", g:"pheA", rid:"PPNDH", m:"aa2" },
    { a:"aa2.Aro", b:"aa2.Tyr", g:"tyrA", rid:"PPND", m:"aa2" },
    { a:"aa2.Aro", b:"aa2.Trp", g:"trpE", rid:"ANS", m:"aa2" },    // ANS·邻氨基苯甲酸合酶=承诺步（trpE+trpD 复合体；ANPRT 实为 trpD——2026-08-28 GPR 核对改绑）
    // —— 辅酶/维生素合成（全部必需 · 富含抗菌/抗代谢物靶：磺胺=folP、甲氧苄啶=fplA、三氯生=fabI）——
    // 叶酸 fol 全链：GTP→(folE 裂解)→(folK)→(folP★磺胺靶)→DHF→(folC 谷氨酸化)→THF
    { a:"cof.GTP", b:"cof.DHF", g:"folE", rid:"GTPCI", m:"cof", bow:-12 },   // folE·GTP 环水解酶（叶酸起点）
    { a:"cof.DHF", b:"cof.THF", g:"folP", rid:"DHPS2", m:"cof" },            // folP★二氢蝶酸合酶——磺胺类(SMX)竞争抑制 PABA 位点
    { a:"cof.THF", b:"cof.DHF", g:"folC", rid:"DHFS", m:"cof", bow:14 },     // folC·二氢叶酸合成酶（谷氨酸化收尾）
    // 生物素 bio：FA 羧化载体（bioF/bioA 缩入 bioB 铁硫插硫步）
    { a:"cof.Bio", b:"fa.MalCoA", g:"bioB", rid:"BTS5", m:"cof" },           // bioB·生物素合成酶（铁硫插硫）
    // 硫胺素 thi：TPP = PDH/αKG 脱氢酶辅酶（thiC 噻唑环起步）
    { a:"cof.TPP", b:"cof.DHF", g:"thiE", rid:"TMPPP", m:"cof" },            // thiE·TPP 合成酶（噻唑+嘧啶两环缩合）
    // 泛酸(B5)→CoA 全链：panB→panC→(coaA 磷酸化)→(coaD 缩合)→CoA
    { a:"cof.RBF", b:"cof.Pan", g:"panB", rid:"MOHMT", m:"cof", bow:-10 },   // panB·缬氨酸→泛酸支路（泛酸 = CoA 骨架）
    { a:"cof.Pan", b:"cof.CoA", g:"coaA", rid:"PNTK", m:"cof" },             // coaA·泛酸激酶（降血脂靶点）
    { a:"cof.CoA", b:"fa.MalCoA", g:"coaD", rid:"PTPATi", m:"cof", bow:16 }, // coaD·磷酸泛酰转移酶（CoA 收尾前步）
    // 核黄素(B2)→FMN：呼吸链复合体Ⅰ辅酶
    { a:"cof.RBF", b:"cof.FMN", g:"ribF", rid:"RBFK", m:"cof" },             // ribF·核黄素激酶（ribA 从 GTP 起步）
    { a:"cof.RBF", b:"cof.FMN", g:"ribA", rid:"GTPCII2", m:"cof", bow:-18 }, // ribA·GTP 环水解酶Ⅱ（核黄素起点·限速）
    // NAD(B3)：中心还原力载体
    { a:"cof.RBF", b:"cof.NAD", g:"nadC", rid:"NNDPR", m:"cof", bow:20 },    // nadC·烟酸单核苷酸腺苷酰转移酶
    { a:"cof.NAD", b:"cof.Heme", g:"nadD", rid:"NNATr", m:"cof", bow:-8 },   // nadD·NaMN 腺苷酰转移酶（真实步 NNATr: NaMN→NaAD；NMNAT 是抢救支）——2026-08-19 由 NADS1 改接
    { a:"cof.NAD", b:"cof.Heme", g:"nadE", rid:"NADS1", m:"cof", bow:-20 },  // nadE·NAD 合成酶（NaAD 酰胺化收尾；原 nadD 边的真实 rid 归还给本尊）
    // 血红素 hem：呼吸链 Cyd/过氧化氢酶辅基——入口 hemA(Glu→ALA)/hemB 见下方 ALA 锚段（2026-08-18 本地化）
    // 类异戊二烯→泛醌 UQ：呼吸链电子载体 + 细胞壁 C55 载体
    { a:"cof.DXP", b:"gly.Pyr", g:"dxs", rid:"DXPS", m:"cof" },               // dxs·MEP 通路入口（Pyr+G3P→DXP·2026-08-18 改接泳道首）
    { a:"cof.UQ", b:"cof.Heme", g:"ispB", rid:"OCTDPS", m:"cof", bow:18 },   // ispB·八异戊二烯焦磷酸合酶（UQ 侧链）
    // SAM：甲基化反应总供体（一碳代谢枢纽）
    { a:"cof.SAM", b:"cof.UQ", g:"metK", rid:"METAT", m:"cof" },             // metK·SAM 合成酶
    { a:"cof.SAM", b:"cof.SAH", g:"", rid:"_iccof_sah", dir:1 },             // 甲基化步聚合（ubiE/thiI/cysG/CFAS 等 14+ 反应共用 amet→ahcys）——结构注记边，不可 KO
    { a:"fa.FA", b:"pl.PA", g:"plsB", rid:"G3PAT120", m:"pl" },          // plsB·甘油-3-磷酸酰基转移酶（膜磷脂承诺步）
    { a:"pl.PA", b:"pl.PS", g:"pssA", rid:"PSSA120", m:"pl" },           // pssA·CDP-甘油二酯丝氨酸转移酶
    { a:"pl.PS", b:"pl.PE", g:"psd", rid:"PSD120", m:"pl" },             // psd·磷脂酰丝氨酸脱羧酶（PE=内膜最丰磷脂）
    // —— 2026-08-18 补全批 A：MEP 中游链 dxs→dxr→ispD/E/F/G/H→DMPP（把 UQ 上游打通；dxr=磷酰胺霉素 Fosmidomycin 靶）——
    { a:"cof.DXP", b:"cof.MEcPP", g:"dxr", rid:"DXPRIi", m:"cof" },             // dxr·DXP 还原异构酶（★磷酰胺霉素靶·MEP 第 2 步）
    { a:"cof.MEcPP", b:"cof.HMBPP", g:"ispD", rid:"MEPCT", m:"cof" },           // ispD·MEP 胞苷酰转移酶
    { a:"cof.MEcPP", b:"cof.HMBPP", g:"ispE", rid:"CDPMEK", m:"cof", bow:10 },  // ispE·CDP-ME 激酶（与 ispD 同段并行）
    { a:"cof.HMBPP", b:"cof.DMPP", g:"ispG", rid:"MECDPDH5", m:"cof" },         // ispG·MEcPP 还原酶（[4Fe-4S] 铁硫酶）
    { a:"cof.HMBPP", b:"cof.DMPP", g:"ispF", rid:"MECDPS", m:"cof", bow:-10 },  // ispF·MEcPP 脱水酶（与 ispG 串接段）
    { a:"cof.DMPP", b:"cof.UQ", g:"ispH", rid:"DMPPS", m:"cof" },               // ispH·HMBPP 还原酶→IPP/DMAPP（异戊二烯单位汇出）
    // —— 2026-08-18 补全批 A：莽草酸主干 DAHP→SKM→SFP→EPSP→分支酸（aroA=EPSPS·草甘膦靶点家族）——
    { a:"aa2.DAHP", b:"aa2.SKM", g:"aroB", rid:"DHQS", m:"aa2" },               // aroB·DAHP 脱水酶
    { a:"aa2.SKM", b:"aa2.SFP", g:"aroD", rid:"DHQTi", m:"aa2" },               // aroD·莽草酸脱氢酶
    { a:"aa2.SFP", b:"aa2.EPSP", g:"aroA", rid:"PSCVT", m:"aa2" },              // aroA·EPSP 合酶（草甘膦靶点家族）
    { a:"aa2.EPSP", b:"aa2.Aro", g:"aroC", rid:"CHORS", m:"aa2" },              // aroC·分支酸合酶（分支酸=Phe/Tyr/Trp 总分叉）
    // —— 2026-08-18 补全批 B：辅酶带上游补链 ——
    { a:"cof.ALA", b:"cof.Heme", g:"hemB", rid:"PPBNGS", m:"cof", bow:-14 },  // hemB·胆色素原合酶（ALA→PBG·铅中毒经典靶）——弧向下
    // 泛酸(B5)上游补齐：panC（泛酸合成）/ dfp（中段双功能）/ coaE（CoA 收尾磷酸化）
    { a:"cof.Pan", b:"cof.CoA", g:"panC", rid:"PANTS", m:"cof", bow:10 },       // panC·泛酸合成酶（β-丙氨酸+泛解酸→泛酸）
    { a:"cof.Pan", b:"cof.CoA", g:"dfp", rid:"PPCDC", m:"cof", bow:-10 },       // dfp·磷酸泛酰半胱氨酸脱羧酶（双功能·CoA 中段）
    { a:"cof.Pan", b:"cof.CoA", g:"coaE", rid:"DPCOAK", m:"cof" },              // coaE·脱磷酰-CoA 激酶（CoA 收尾磷酸化）
    // 核黄素(B2)环内步：ribD/ribB/ribE→核黄素（ribA 起点→ribF 接力已有）
    { a:"cof.RBF", b:"cof.FMN", g:"ribD", rid:"DHPPDA2", m:"cof", bow:-28 },    // ribD·二羟基丁基哌啶脱氨酶（B2 环早期步）
    { a:"cof.RBF", b:"cof.FMN", g:"ribB", rid:"DB4PS", m:"cof", bow:-38 },      // ribB·3,4-二羟基丁酮磷酸合酶（B2 噁唑环）
    { a:"cof.RBF", b:"cof.FMN", g:"ribE", rid:"RBFSa", m:"cof", bow:24 },       // ribE·核黄素合酶（两分子鲁米嗪→核黄素）
    { a:"cof.RBF", b:"cof.FMN", g:"ribC", rid:"RBFSb", m:"cof", bow:34 },       // ribC·核黄素激酶/FAD 合成酶（→FAD）
    // NAD 上游：nadB(Asp 氧化→QA)/nadA(QA 环化) 锚 cof.QA 就地供料 + nadK（NAD→NADP）
    { a:"cof.QA", b:"cof.NAD", g:"nadB", rid:"ASPO6", m:"cof" },                // nadB·L-天冬氨酸氧化酶（→喹啉酸 QA）
    { a:"cof.QA", b:"cof.NAD", g:"nadA", rid:"QULNS", m:"cof", bow:12 },        // nadA·喹啉酸合成酶（[4Fe-4S]·环化成吡啶）
    { a:"cof.NAD", b:"cof.Heme", g:"nadK", rid:"NADK", m:"cof", bow:20 },       // nadK·NAD 激酶（NAD→NADP·还原力池）
    // 泛醌 UQ 环：ubiA(底物=对羟基苯甲酸 PHB!)/ubiD 锚 cof.PHB 就地供料（Aro 只留末端氨基酸边）
    { a:"cof.PHB", b:"cof.UQ", g:"ubiA", rid:"HBZOPT", m:"cof" },               // ubiA·对羟基苯甲酸异戊二烯转移酶（UQ 苯环起步）
    { a:"cof.PHB", b:"cof.UQ", g:"ubiD", rid:"OPHBDC", m:"cof", bow:14 },       // ubiD·八聚异戊二烯脱羧酶（UQ 环成熟）
    // PLP(B6)：底物是 phthr(本地产)+DXP（不是 Ala！）。pdxA/pdxJ 锚 cof.PLP——DXP 泳道旁短边
    { a:"cof.PLP", b:"cof.DXP", g:"pdxA", rid:"PDX5PS", m:"cof" },              // pdxA·4-磷酸脱氢酶（PLP 支路起步）
    { a:"cof.PLP", b:"cof.DXP", g:"pdxJ", rid:"PDX5PS", m:"cof", bow:-14 },     // pdxJ·PLP 合酶（B6 环闭合·转氨酶辅酶）
    // 叶酸前体：folB（新蝶呤）+ folK（HPK）+ pabA（PABA——磺胺的底物！）
    { a:"cof.GTP", b:"cof.DHF", g:"folB", rid:"DHNPA2r", m:"cof", bow:-24 },    // folB·二氢新蝶呤醛缩酶（叶酸支路早期）
    { a:"cof.GTP", b:"cof.DHF", g:"folK", rid:"HPPK2", m:"cof", bow:-34 },      // folK·6-羟甲基蝶呤焦磷酸化酶
    { a:"cof.PHB", b:"cof.DHF", g:"pabA", rid:"ADCS", m:"cof" },                // pabA/pabB·PABA 合酶（分支酸→PABA·磺胺竞争底物）——PHB 支同锚
    // 生物素链：bioC(起步·接 fa.MalCoA 供料线)→bioH→bioF→bioA→bioD→(bioB 已有)。
    // 后四步锚 cof.Bio↔cof.CoA 邻近短扇（原 5 条长线全拉 fa.MalCoA·跨 y620 扇形改为本地泳道内）
    { a:"cof.Bio", b:"fa.MalCoA", g:"bioC", rid:"MALCOAMT", m:"cof", bow:-12 }, // bioC·丙二酰CoA甲基转移酶（bio 起步·MalCoA 供料线）
    { a:"cof.Bio", b:"cof.TPP", g:"bioH", rid:"PMEACPE", m:"cof", bow:22 },     // bioH·酯酶（去甲基放链）
    { a:"cof.Bio", b:"cof.TPP", g:"bioF", rid:"AOXSr2", m:"cof", bow:32 },      // bioF·PLP 依赖合酶（7-KAP 起步）
    { a:"cof.Bio", b:"cof.TPP", g:"bioA", rid:"AMAOTr", m:"cof", bow:42 },      // bioA·SAM 依赖转氨酶（DAPA）
    { a:"cof.Bio", b:"cof.TPP", g:"bioD", rid:"DBTS", m:"cof", bow:52 },        // bioD·脲基水解酶（DTB→bioB 插硫）
    // 硫胺素链上游：thiC（噻唑环 HMP 起步）/ thiD（HMP 磷酸化）
    { a:"cof.TPP", b:"cof.DHF", g:"thiC", rid:"AMPMS2", m:"cof", bow:-22 },     // thiC·HMP 磷酸合酶（[4Fe-4S]·SAM 自由基）
    { a:"cof.TPP", b:"cof.DHF", g:"thiD", rid:"PMPK", m:"cof", bow:-32 },       // thiD·HMP 激酶（磷酸化接力）
    // 血红素链中游：hemL(GSA→ALA)→hemC→hemD→hemE→hemG 全锚 cof.ALA（四吡咯入口·就地供料，
    // Glu 只留 hemA 一条线——原来 5 条平行线穿拟核）
    { a:"cof.ALA", b:"cof.Heme", g:"hemL", rid:"G1SAT", m:"cof" },              // hemL·谷氨酸-1-半醛转氨酶（GSA→ALA）
    { a:"cof.ALA", b:"cof.Heme", g:"hemC", rid:"HMBS", m:"cof", bow:14 },       // hemC·胆色素原脱氨酶（卟啉聚合·铅中毒经典靶）
    { a:"cof.ALA", b:"cof.Heme", g:"hemD", rid:"UPP3S", m:"cof", bow:34 },      // hemD·尿卟啉原Ⅲ合酶（环闭合成四吡咯）——bow 24→34 与 hemC 标签错开(2026-08-19)
    { a:"cof.ALA", b:"cof.Heme", g:"hemE", rid:"UPPDC1", m:"cof", bow:34 },     // hemE·尿卟啉原脱羧酶（粪卟啉原）
    { a:"cof.ALA", b:"cof.Heme", g:"hemG", rid:"PPPGO3", m:"cof", bow:44 },     // hemG·原卟啉原氧化酶（→原卟啉Ⅸ·hemH 插铁）
    // 血红素入口：Glu→(hemA·tRNA 还原)→ALA——四吡咯唯一碳氮入口（原 hemA 直连 Heme 保留此义）
    { a:"aa1.Glu", b:"cof.ALA", g:"hemA", rid:"GLUTRR", m:"cof" },              // hemA·谷氨酰-tRNA 还原酶（四吡咯起点）
    // —— 2026-08-18 补全批 C：氨基酸族中游 ——
    // 精氨酸链：argA(已画·改接 GluSA)→argB→argC→Orn→argF/argG/argH→Arg
    { a:"aa1.GluSA", b:"aa1.NAGPR", g:"argB", rid:"ACGK", m:"aa1" },            // argB·N-乙酰谷氨酸激酶（arg 池第 2 步）
    { a:"aa1.NAGPR", b:"aa1.Orn", g:"argC", rid:"AGPR", m:"aa1" },              // argC·N-乙酰谷氨酸半醛还原酶
    { a:"aa1.Orn", b:"aa1.Arg", g:"argF", rid:"OCBT", m:"aa1" },                // argF/argI·鸟氨酸氨甲酰转移酶（→瓜氨酸）
    { a:"aa1.Orn", b:"aa1.Arg", g:"argG", rid:"ARGSS", m:"aa1", bow:14 },       // argG·精氨基琥珀酸合酶（瓜氨酸+Asp）
    { a:"aa1.Orn", b:"aa1.Arg", g:"argH", rid:"ARGSL", m:"aa1", bow:-14 },      // argH·精氨基琥珀酸裂解酶（→Arg·释放延胡索酸）
    // 脯氨酸链补齐：proB（Glu→GluSA·与 argA/proA 同池）+ proC（P5C→Pro 末步）
    { a:"aa1.Glu", b:"aa1.GluSA", g:"proB", rid:"GLU5K", m:"aa1" },             // proB·谷氨酸-5-激酶（Pro 池第 1 步·受 Pro 反馈抑制）
    { a:"aa1.Glu", b:"aa1.Pro", g:"proC", rid:"P5CR", m:"aa1" },                // proC·吡咯啉-5-羧酸还原酶（Pro 末步）
    // 组氨酸链中游：hisA→hisF/H→hisB→hisC→hisD（hisG 入口已画）
    { a:"nuc.His", b:"nuc.PRPP", g:"hisA", rid:"PRMICI", m:"nuc", bow:16 },     // hisA·ProFAR 异构酶（(βα)₈ 桶经典酶）
    { a:"nuc.His", b:"nuc.PRPP", g:"hisF", rid:"IG3PS", m:"nuc", bow:26 },      // hisF/hisH·咪唑甘油磷酸合酶（AICAR 副产回嘌呤）
    { a:"nuc.His", b:"nuc.PRPP", g:"hisB", rid:"IGPDH", m:"nuc", bow:-16 },     // hisB·咪唑甘油磷酸脱水酶（双功能）
    { a:"nuc.His", b:"nuc.PRPP", g:"hisC", rid:"HSTPT", m:"nuc", bow:-26 },     // hisC·组氨醇磷酸转氨酶（PLP 依赖）
    { a:"nuc.His", b:"nuc.PRPP", g:"hisD", rid:"HISTD", m:"nuc", bow:36 },      // hisD·组氨醇脱氢酶（His 末步）
    // 组氨酸入口两步（2026-08-19 由 IC_BUSES 迁入——真实代谢步不当总线画：进 IC_EDGES 才有琥珀必需标 + 通量箭头）
    { a:"nuc.PRPP", b:"nuc.His", g:"hisG", rid:"ATPPRT", m:"nuc" },           // hisG·ATP 磷酸核糖转移酶（His 真正承诺步 PRPP+ATP→PRATP；原误挂 PRATPP）
    { a:"nuc.PRPP", b:"nuc.His", g:"hisI", rid:"PRATPP", m:"nuc", bow:14 },   // hisI·磷酸核糖-ATP 焦磷酸水解酶（第 2 步；原 hisG 边上的 rid 归还给本尊）
    // 嘌呤环装配链：purD→purL→purM→purE→purC→purH→IMP（purF 入口/guaA/gmk 已画）
    { a:"nuc.PRPP", b:"nuc.PUR", g:"purD", rid:"PRAGSr", m:"nuc", bow:-20 },    // purD·甘氨酰胺核苷酸合酶（GAR·第 2 步）
    { a:"nuc.PRPP", b:"nuc.PUR", g:"purL", rid:"PRFGS", m:"nuc", bow:-30 },     // purL·甲酰甘氨酰胺核苷酸酰胺转移酶（FGAM）
    { a:"nuc.PRPP", b:"nuc.PUR", g:"purM", rid:"PRAIS", m:"nuc", bow:40 },      // purM·氨基咪唑核苷酸合酶（AIR·咪唑环闭合）
    { a:"nuc.PRPP", b:"nuc.PUR", g:"purE", rid:"AIRC3", m:"nuc", bow:30 },      // purE·氨基咪唑核苷酸羧化酶变异亚基（CAIR；2026-08-19 起本尊专属）
    { a:"nuc.PRPP", b:"nuc.PUR", g:"purK", rid:"AIRC2", m:"nuc", bow:34 },      // purK·羧化酶 ATP 亚基（CO₂ 掺入·与 purE 同一反应两半；2026-08-19 补）
    { a:"nuc.PRPP", b:"nuc.PUR", g:"purC", rid:"PRASCSi", m:"nuc", bow:20 },    // purC·琥珀酰氨基咪唑核苷酸合酶（SAICAR）
    { a:"nuc.PRPP", b:"nuc.PUR", g:"purH", rid:"IMPC", m:"nuc", bow:50 },       // purH·IMP 环化水解酶（AICAR→FAICAR→IMP）
    { a:"nuc.PRPP", b:"nuc.PUR", g:"purB", rid:"ADSL1r", m:"nuc", bow:-40 },    // purB·腺苷酸琥珀酸裂解酶（AMP 支）
    { a:"nuc.PRPP", b:"nuc.PUR", g:"purA", rid:"ADSS", m:"nuc", bow:-50 },      // purA·腺苷酸琥珀酸合酶（AMP 支入口）
    // 色氨酸链：分支酸→trpE(已画)→Anth→trpD→CPRA→trpC→(trpA/B)→Trp
    { a:"aa2.Anth", b:"aa2.Trp", g:"trpD", rid:"ANS", m:"aa2" },                // trpD·邻氨基苯甲酸磷酸核糖转移酶（PRA）
    { a:"aa2.CPRA", b:"aa2.Trp", g:"trpC", rid:"IGPS", m:"aa2" },               // trpC·吲哚甘油磷酸合酶（PRA→IGP·吲哚环）
    { a:"aa2.Trp", b:"aa2.Aro", g:"trpA", rid:"TRPS3", m:"aa2", bow:-16 },      // trpA·色氨酸合酶 α（IGP→吲哚）
    { a:"aa2.Trp", b:"aa2.Aro", g:"trpB", rid:"TRPS2", m:"aa2", bow:-26 },      // trpB·色氨酸合酶 β（吲哚+Ser→Trp·PLP 依赖）
    // 半胱氨酸链（硫酸同化：cysN→cysC→cysH→cysI→S²⁻；cysE Ser→OAS；cysK OAS+S²⁻→Cys）
    { a:"aa2.Sulfide", b:"aa2.Cys", g:"cysN", rid:"SADT2", m:"aa2" },           // cysN/cysD·ATP 硫酸化酶（硫酸活化·消耗 ATP）
    { a:"aa2.Sulfide", b:"aa2.Cys", g:"cysC", rid:"ADSK", m:"aa2", bow:12 },    // cysC·腺苷酰硫酸激酶（APS→PAPS）
    { a:"aa2.Sulfide", b:"aa2.Cys", g:"cysH", rid:"PAPSR", m:"aa2", bow:22 },   // cysH·磷酸腺苷硫酸还原酶（PAPS→亚硫酸）
    { a:"aa2.Sulfide", b:"aa2.Cys", g:"cysI", rid:"SULR", m:"aa2", bow:32 },    // cysI/cysJ·亚硫酸还原酶（[4Fe-4S]·SiR·S²⁻）
    { a:"aa2.OAS", b:"aa2.Cys", g:"cysK", rid:"CYSS", m:"aa2" },                // cysK·半胱氨酸合酶 A（OAS+S²⁻→Cys·PLP）
    // 亮氨酸中游 + 蛋氨酸转硫 + 嘧啶中游 + DAP 中游
    { a:"aa2.Leu", b:"aa2.ActL", g:"leuC", rid:"IPPMIa", m:"aa2" },             // leuC/leuD·异丙基苹果酸异构酶（Leu 中段）
    { a:"aa1.HSer", b:"aa1.Met", g:"metB", rid:"SHSL1", m:"aa1" },              // metB·胱硫氨酸 γ 合酶（HSer+Cys→胱硫醚）
    { a:"aa1.HSer", b:"aa1.Met", g:"metF", rid:"MTHFR2", m:"aa1", bow:12 },     // metF·5,10-亚甲基 THF 还原酶（甲基-THF→Met 甲基）
    { a:"nuc.PYR", b:"nuc.DNA", g:"pyrE", rid:"ORPT", m:"nuc", bow:56 },        // pyrE·乳清酸磷酸核糖转移酶（嘧啶主路中段）
    { a:"aa1.DAP", b:"aa1.Lys2", g:"dapD", rid:"THDPS", m:"aa1", bow:14 },      // dapD·琥珀酰转移酶（DAP 中段琥珀酰支路）
    { a:"aa1.DAP", b:"aa1.Lys2", g:"dapE", rid:"SDPDS", m:"aa1", bow:24 },      // dapE·N-琥珀酰-DAP 脱琥珀酰酶
    { a:"aa1.DAP", b:"aa1.Lys2", g:"dapF", rid:"DAPE", m:"aa1", bow:34 },       // dapF·DAP 差向异构酶（meso-DAP→lysA）
    // —— 2026-08-18 补全批 D：壁合成中游（纯化学合成步·非外运；lptA-G/MsbA 泵按用户要求不画）——
    // 氨基糖主干补齐：GlcN6P→(glmM)→GlcN-1P→(glmU)→UDP-GlcNAc
    { a:"wall.GlcN6P", b:"wall.GlcN1P", g:"glmM", rid:"PGAMT", m:"wall" },      // glmM·磷酸葡糖胺变位酶（GlcN6P→GlcN1P）
    { a:"wall.GlcN1P", b:"wall.UDPGNAc", g:"glmU", rid:"UAGDP", m:"wall" },     // glmU·双功能乙酰化+尿苷酰转移酶（→UDP-GlcNAc）
    // LPS 脂质A 化学链（UDPGNAc→lpxA→lpxC(已画)→lpxD→lpxH→lpxB→lpxK→…waaA）
    { a:"wall.UDPGNAc", b:"wall.LipidA", g:"lpxA", rid:"UAGAAT", m:"wall" },    // lpxA·UDP-N-乙酰葡糖胺乙酰转移酶（脂质A 第 1 步）
    { a:"wall.LipidA", b:"wall.KDOLipA", g:"lpxD", rid:"U23GAAT", m:"wall" },   // lpxD·UDP-3-O-酰基转移酶（第 3 条脂肪酸链）
    { a:"wall.LipidA", b:"wall.KDOLipA", g:"lpxH", rid:"USHD", m:"wall", bow:12 }, // lpxH·UDP-2,3-二酰基葡糖胺水解酶（脂质 X）
    { a:"wall.LipidA", b:"wall.KDOLipA", g:"lpxB", rid:"LPADSS", m:"wall", bow:22 }, // lpxB·脂质A 二糖合酶（脂质IVA 骨架）
    { a:"wall.KDOLipA", b:"per.LPS", g:"lpxK", rid:"TDSK", m:"wall" },          // lpxK·脂质IVA 激酶（4'-磷酸化·KDO₂ 装载前）
    // KDO 合成：F6P 分碳→(kdsA)→KDO→(kdsB 已画 CMP-KDO)
    { a:"wall.KDO", b:"wall.KDOLipA", g:"kdsA", rid:"KDOPS", m:"wall" },        // kdsA·KDO-8-磷酸合酶（PEP+阿拉伯糖5P→KDO）
    { a:"wall.KDO", b:"wall.KDOLipA", g:"kdsC", rid:"KDOPP", m:"wall", bow:12 }, // kdsC·KDO-8-磷酸磷酸酶（KDO 成品）
    // 磷脂 CDP-DAG 支（cdsA）+ PBP 交联靶（ftsI/mrdA——氨苄青霉素分子靶·药物面板联动）
    { a:"pl.PA", b:"pl.PS", g:"cdsA", rid:"DASYN160", m:"pl", bow:14 },         // cdsA·磷脂酸胞苷酰转移酶（CDP-DAG·pssA 底物）
    { a:"per.PG", b:"wall.PGx", g:"ftsI", rid:"MCTP1App", m:"wall", bow:16 },   // ftsI·PBP3 转肽酶（青霉素/氨苄靶·隔膜壁合成）
    { a:"per.PG", b:"wall.PGx", g:"mrdA", rid:"MCTP2App", m:"wall", bow:-16 },  // mrdA·PBP2 转肽酶（杆形维持·氨苄靶）
    // —— 2026-08-19 补全批 E：26 个未上图必需基因（LPS 外运泵 lptA-G/msbA 与伪基因 s0001 按约定不画）——
    // E1 · 脂肪酸延伸环细节（fa 带内小环 x360-425/y975-1020，四态轮转——fabH/fabD/fabZ/fabI/acpP/plsC 就近落位；
    //     通量多在 1e-6 量级(延伸环酶促级联) → m:"cof" 走低阈值+×300 标度细线）
    { a:"fa.AcCoA", b:"fa.KetoACP", g:"fabH", rid:"OGMEACPS", m:"cof" },          // fabH·β-酮脂酰ACP 合酶Ⅲ（起步缩合·AcCoA 供料）
    { a:"fa.MalCoA", b:"fa.KetoACP", g:"fabD", rid:"MCOATA", m:"cof" },           // fabD·丙二酰CoA-ACP 转酰基酶（装料）
    { a:"fa.KetoACP", b:"fa.eneACP", g:"fabZ", rid:"OPMEACPD", m:"cof" },           // fabZ·β-羟脂酰ACP 脱水酶（fabG 还原步已在底带 fa 边·三态轮转）
    { a:"fa.eneACP", b:"fa.ACP", g:"fabI", rid:"EGMEACPR", m:"cof" },             // fabI·烯脂酰ACP 还原酶——★三氯生(Triclosan)直接靶（环回 ACP）
    { a:"fa.ACP", b:"fa.KetoACP", g:"acpP", rid:"AACPS4", m:"cof", bow:14 },      // acpP·酰基载体蛋白（全环共载体·脂酰装载）
    { a:"fa.eneACP", b:"pl.PA", g:"plsC", rid:"AGPAT161", m:"pl" },               // plsC·1-酰基甘油-3-磷酸酰基转移酶（PA 收尾）
    // E2 · 硫胺素噻唑环装配（thiF/G/H/I/S 共用一个 THZPSN3 反应 + thiL 磷酸化 + thiG 酪胺裂解）
    //     ThzP/HMPp 就在 cof.TPP(425,1048) 上方短扇——5 条 fan 弧错开落 TPP
    { a:"cof.ThzP", b:"cof.TPP", g:"thiF", rid:"THZPSN3", m:"cof", bow:2 },       // thiF·硫载体活化（thiS-AMP·硫掺入）
    { a:"cof.ThzP", b:"cof.TPP", g:"thiG", rid:"TYRL", m:"cof", bow:12 },         // thiG·噻唑环合酶（TYRL 酪胺裂解供甘氨酸残基）
    { a:"cof.ThzP", b:"cof.TPP", g:"thiH", rid:"THZPSN3", m:"cof", bow:22 },      // thiH·[4Fe-4S] 自由基酶（Cα-Cβ 裂解）
    { a:"cof.ThzP", b:"cof.TPP", g:"thiI", rid:"THZPSN3", m:"cof", bow:32 },      // thiI·硫转移酶（兼 tRNA 硫修饰）
    { a:"cof.ThzP", b:"cof.TPP", g:"thiS", rid:"THZPSN3", m:"cof", bow:42 },      // thiS·硫载体蛋白（ubiquitin 同源）
    { a:"cof.HMPp", b:"cof.TPP", g:"thiL", rid:"TMPK", m:"cof" },                 // thiL·硫胺素单磷酸激酶（TPP 末步）
    // E3 · 异戊二烯链延伸后段：GPP→FPP→C55-UP（ispA/ispU；ispU 造细胞壁 C55 载体）
    //     就在 DMPP 泳道(390,1150)下方一横排——与底带连续
    { a:"cof.DMPP", b:"cof.GPP", g:"ispA", rid:"GRTT", m:"cof" },                 // ispA·香叶基转移酶（IPP+DMAPP→GPP）
    { a:"cof.GPP", b:"cof.FPP", g:"ispA", rid:"DMATT", m:"cof", bow:10 },         // ispA·双功能第二次转移（GPP→FPP·同酶两步）
    { a:"cof.FPP", b:"cof.C55", g:"ispU", rid:"UDCPDPS", m:"cof" },               // ispU·十一异戊二烯焦磷酸合酶（C55-UP=壁载体）
    // E4 · SAM 回收真链（mtn/luxS）：甲基化消耗 SAM 产 SAH → mtn 开环出 SRH → luxS 裂解出 DPD(AI-2 前体)+HCys。
    //     旧版画 SAM→MTA 是化学错误——SAM→MTA 这步不存在；MTA(5mta) 只来自多胺合成（SPMS 副产），由同一 mtn 的 MTAN 反应开环，不画支。
    { a:"cof.SAH", b:"cof.SRH", g:"mtn", rid:"AHCYSNS", m:"cof" },                // mtn·AHCYSNS: ahcys+H₂O→ade+SRH（b0159 同一酶兼 MTAN）
    { a:"cof.SRH", b:"cof.DPD", g:"luxS", rid:"RHCCE", m:"cof", bow:12 },         // luxS·RHCCE: SRH→DPD+HCys（AI-2 群体感应信号兼）
    // E5 · 杂项单体：gltX(tRNA 装载·锚 Glu 短线)/murI(D-Glu)/cysG(siroheme)/cysQ(PAPS 循环)/argE(Orn 收尾)/panD(β-丙氨酸)
    { a:"aa1.Glu", b:"aa1.tGlu", g:"gltX", rid:"GLUTRS", m:"cof" },               // gltX·谷氨酰-tRNA 合成酶（hemA 的底物装载·Glu→Glu-tRNA）
    { a:"wall.DGlu", b:"wall.MurDp", g:"murI", rid:"GLUR", m:"wall" },            // murI·谷氨酸消旋酶（L→D·肽聚糖 D-Glu 唯一来源）
    { a:"cof.ALA", b:"cof.Heme", g:"cysG", rid:"SHCHF", m:"cof", bow:54 },        // cysG·siroheme 合酶（SAM→siroheme→血红素支）
    { a:"aa2.OAS", b:"aa2.Cys", g:"cysQ", rid:"BPNT", m:"aa2", bow:42 },          // cysQ·3'-磷酸腺苷酸磷酸酶（PAPS 循环解毒）
    { a:"aa2.Cys", b:"aa2.Sulfide", g:"iscS", rid:"ICYSDS", m:"aa2", bow:52 },     // iscS·半胱氨酸脱硫酶（S 动员→Fe-S 簇/Thz 硫——全细胞铁硫供给）
    { a:"aa1.Orn", b:"aa1.GluSA", g:"argE", rid:"ACODA", m:"aa1", bow:-10 },      // argE·N-乙酰鸟氨酸酶（→鸟氨酸·arg 池收尾）
    { a:"cof.Pan", b:"cof.CoA", g:"panD", rid:"ASP1DC", m:"cof", bow:20 },        // panD·天冬氨酸-1-脱羧酶（β-丙氨酸→泛酸）
    // E6 · 离子泵扩容：zupT(Zn²⁺)/yrbG(Ca²⁺)（画进 IC_ION 表·见上）
    // —— 2026-08-20 批 F：转氨网络（活性碳氮流转·air 下 ASPTA -2.6 / GLUDy -7.5 是真实通量）——
    // 氮枢纽强化：αKG⇄Glu 是全细胞氮总闸（gdhA 已有）；转氨酶把 Glu 的 -NH₂ 转给各酮酸成氨基酸。
    // PLP 依赖族全部画成 aa 间的活性边（宽度=真实通量），区别于合成承诺步。
    { a:"aa1.Gln", b:"aa1.Glu", g:"glsA", rid:"GLUN", m:"aa1", bow:18 },          // 氮回收：Gln→Glu 谷氨酰胺酶（glsA/glsB 同工；GLNS 不可逆——原绑它会把合成通量画成回收向·2026-08-28 修正）
    { a:"aa2.Ala", b:"aa1.Glu", g:"alaC", rid:"ALATA_L", m:"aa1", bow:0 },        // alaC·丙氨酸转氨酶同工（Ala⇄Glu·氮双向；GPR=alaA/alaC，avtA 不载此反应）
    { a:"aa2.Phe", b:"aa1.Glu", g:"tyrB", rid:"PHETA1", m:"aa1", bow:14 },        // tyrB·芳香族转氨酶（Phe⇄Glu）
    { a:"aa2.Tyr", b:"aa1.Glu", g:"aspC", rid:"TYRTA", m:"aa1", bow:26 },         // aspC·酪氨酸转氨酶（Tyr⇄Glu·广谱）
    { a:"aa2.Leu", b:"aa1.Glu", g:"ilvE", rid:"LEUTAi", m:"aa1", bow:38 },        // ilvE·支链转氨酶（Leu/Ile/Val⇄Glu）
    { a:"aa2.Val", b:"aa1.Glu", g:"ilvE", rid:"VALTA", m:"aa1", bow:50 },         // ilvE·缬氨酸转氨（同酶·Val 汇出；DOM id 含 rid 不会撞 LEUTAi 边）
    { a:"aa1.Asn", b:"aa1.Asp", g:"asnB", rid:"ASNS1", m:"aa1", bow:16 },         // asnB·天冬酰胺酶（Asn→Asp·氮回收支）
    // —— 2026-08-20 批 F：D-Ala 支路（壁五肽末段·D-环丝氨酸/β-内酰胺协同靶点）——
    { a:"aa2.Ala", b:"wall.DAla", g:"alr", rid:"ALAR", m:"wall" },                // alr·丙氨酸消旋酶（L→D·D-环丝氨酸靶）
    { a:"wall.DAla", b:"wall.DADA", g:"ddlB", rid:"ALAALAr", m:"wall" },          // ddlB·D-Ala:D-Ala 连接酶（β-内酰胺协同靶）
    { a:"wall.DADA", b:"wall.MurFp", g:"", rid:"_icdada", dir:1 },                // D-Ala₂ → murF 装五肽（结构供料线）
    // —— 2026-08-24 无氧呼吸辅件批：甲萘醌 MQ 合成（Tor/Dms/FRD 的电子载体·真 rid）——
    // FBA 里醌池是催化循环（core biomass 不掺 mql8）→ pFBA 通量 0·灰线=备用路线（KO 可活；体内 FNR 无氧诱导维持膜 MQ 库）
    { a:"cof.DHNA", b:"cof.MQ", g:"menA", rid:"DHNAOT4", m:"cof" },            // menA·DHNA 异戊二烯转移（octdp 侧链来自 MEP/ispB 泳道 → 2dmmql8）
    { a:"cof.DHNA", b:"cof.MQ", g:"ubiE", rid:"AMMQLT8", m:"cof", bow:16 },    // ubiE·SAM 甲基化收尾（补上 2dmmql8→mql8 缺的最后一个甲基）
    // —— 2026-08-24 无氧呼吸辅件批：Moco 钼辅因子装配（Nar/Tor 钼酶辅基·真 rid）——
    // 同理灰线：core biomass 只掺 mobd 矿质（modABC 摄取 6e-6 真通量）不掺 moco → 装配步通量 0
    { a:"cof.DHF", b:"cof.Moco", g:"moaA", rid:"CPMPS", m:"cof", bow:-12 },    // moaA/moaC·GTP→cPMP（[3Fe-4S] SAM 自由基·与叶酸同为 GTP-蝶呤起源）——bow 负·标签北侧避 thiD
    { a:"cof.DHF", b:"cof.Moco", g:"mobA", rid:"MOGDS", m:"cof", bow:14 },     // mobA·Moco+GTP→Mo-GDP 装载（TorD/DmsD 伴侣递呈给 Tor/Dms）——bow 正·南侧避 ribD
  ];
  // 跨区总线 + 穿膜通道：g=基因则 rid=通量/KO 令牌，否则 _ic=结构连接（无粒子）。
  // ★穿膜通道严格标注载体：孔蛋白(OM) / PTS(IM 群体转移) / 外排 / MurJ·MsbA 翻转酶(IM)。
  const IC_BUSES = [
    // —— 胞质内枢纽（共享代谢物）——
    { a:"ppp.R5P",  b:"nuc.R5P",  g:"", rid:"_icb12", dir:1 },     // R5P → 核苷酸（定向碳源线，非同池分身）
    { a:"ppp.E4P",  b:"aa2.Aro",  g:"",    rid:"_icbe4p" },     // E4P → 芳香族（与 PEP 汇合）
    { a:"gly.F6P",  b:"wall.F6P", g:"", rid:"_icb3", dir:1 },   // F6P → 氨基糖（定向碳源线）
    { a:"gly.F6P",  b:"wall.KDO", g:"", rid:"_icb3kdo", dir:1 }, // F6P → KDO（阿拉伯糖5P 支路碳源线·kdsA 底物）
    { a:"gly.PG3",  b:"aa2.Ser",  g:"serA",rid:"_icser" },      // 3PG → Ser
    { a:"gly.PEP",  b:"aa2.DAHP", g:"aroG",rid:"_icaro" },      // PEP+E4P → DAHP（aroG 承诺步；2026-08-18 改接莽草酸泳道首）
    { a:"gly.PEP",  b:"tca.OAA",  g:"ppc", rid:"PPC" },         // 回补 PEP→OAA
    { a:"gly.Pyr",  b:"tca.AcCoA",g:"aceEF-lpd", rid:"PDH" },         // 丙酮酸→乙酰CoA（PDH）
    { a:"tca.AcCoA",b:"ferm.AcCoA",g:"", rid:"_icb7", dir:1 },  // AcCoA → 发酵（定向碳源线）
    { a:"tca.AcCoA",b:"fa.AcCoA", g:"", rid:"_icb8", dir:1 },   // AcCoA → 脂肪酸（定向）
    { a:"tca.aKG",  b:"aa1.Glu",  g:"gdhA",rid:"GLUDy" },       // αKG → Glu（氮同化）
    { a:"tca.OAA",  b:"aa1.Asp",  g:"aspC",rid:"ASPTA" },       // OAA → Asp
    { a:"gly.Pyr",  b:"aa2.Pyr",  g:"", rid:"_icb_aa_pyr", dir:1 }, // Pyr → aa2（Ala/支链，定向）
    { a:"tca.ICit", b:"glx.ICit", g:"", rid:"_icb13", dir:1 },  // ICit → 乙醛酸支路（定向；葡萄糖下 off）
    { a:"glx.Mal",  b:"tca.Mal",  g:"", rid:"_icb14", dir:1 },  // 支路 Mal 回 TCA（定向）
    { a:"tca.Mal",  b:"gly.Pyr",  g:"maeA",rid:"ME1" },         // 苹果酸酶（回补→Pyr）
    { a:"cof.C55",  b:"wall.LipidI", g:"", rid:"_icc55", dir:1 }, // C55-UP 壁载体 → 脂质I 锚载（mraY 装配锚·结构线）
    // —— 穿膜通道（严谨：标注载体，跨 OM/IM 边）——
    { a:"ext.Glc",  b:"per.Glc",  g:"",    rid:"_icporin" },    // 胞外→周质：孔蛋白 OmpF（OM 被动扩散）
    { a:"per.Glc",  b:"gly.G6P",  g:"ptsG",rid:"_icpts" },      // 周质→胞质：PTS 群体转移边过 IM 边磷酸化→G6P
    { a:"ferm.Ac",  b:"ext.Ac",   g:"",    rid:"_iceff_ac" },   // 乙酸通道（跨 IM+OM：溢流出胞 / 乙酸碳源时反向摄取，loadCircuit 按 EX_ac_e 符号翻箭头）
    { a:"ferm.Lac", b:"ext.Lac",  g:"",    rid:"_iceff_lac" },  // 乳酸外排
    { a:"ferm.EtOH",b:"ext.EtOH", g:"",    rid:"_iceff_etoh" }, // 乙醇外排
    { a:"ferm.For", b:"ext.For",  g:"",    rid:"_iceff_for" },  // 甲酸外排
    { a:"aa1.DAP",  b:"wall.MurEp", g:"", rid:"_icdap" },      // mDAP → 肽聚糖侧链 + 交联桥（DAP 通路另一去处）
    { a:"wall.LipidII", b:"per.PG",  g:"",  rid:"_icmurj" },     // 肽聚糖 LipidII 经 MurJ 翻转跨 IM → 周质聚合
    { a:"per.PG",   b:"wall.PGx",  g:"mrcA",rid:"MPTG2" },       // PBP 转糖苷/转肽 → 交联肽聚糖（β-内酰胺类靶）
    { a:"wall.LipidA",b:"per.LPS", g:"",   rid:"_icmsba" },     // 脂质A MsbA 翻转跨 IM → 周质
    { a:"ext.NH4",  b:"aa1.Glu",  g:"glnA",rid:"_icnh4" },      // NH₄⁺ 氮同化（结构指示）
    // —— 辅酶输出 → 消费通路（结构总线：辅酶是"工具"不是碳流，灰虚线示意服务对象）——
    { a:"cof.TPP",  b:"gly.Pyr",  g:"", rid:"_iccof_tpp", dir:1 },  // TPP 供 PDH（Pyr→AcCoA）
    { a:"cof.CoA",  b:"tca.AcCoA",g:"", rid:"_iccof_coa", dir:1 },  // CoA 供乙酰/琥珀酰转移
    { a:"cof.FMN",  b:"tca.AcCoA",g:"", rid:"_iccof_fmn", dir:1 },  // FMN/FAD 供 Nuo 复合体Ⅰ
    { a:"cof.UQ",   b:"tca.Succ", g:"", rid:"_iccof_uq",  dir:1 },  // UQ 供呼吸链电子传递
    { a:"cof.Heme", b:"tca.Succ", g:"", rid:"_iccof_hem", dir:1 },  // 血红素供 Cyd 氧化酶
    { a:"cof.SAM",  b:"nuc.DNA",  g:"", rid:"_iccof_sam", dir:1 },  // SAM 供甲基化（DNA/蛋白/脂）
  ];

  // 内膜 IM 嵌入的呼吸复合体（电子传递链 + ATP 合酶）—— 取代旧"悬浮电源轨"，画在 IM 上。
  // 2026-08-20 重排（O₂ 调控主题批）：rid 换成 pFBA 真实承运者——air 下 NADH16pp(38)/CYTBO3_4pp(44)
  // 载流而 NADH5/CYTBDpp 恒 0（pFBA 把 PMF 全走 bo3+ATPase）。Cyo bo3=有氧主导氧化酶、Cyd bd=微氧
  // 高亲和备用（结构性保留，葡萄糖充足有氧下灰线是诚实显示）；ATPase 无氧反转(-6)是最大 O₂ 信号。
  const IC_RAILS = [
    { x:340, y:118, col:"#c0392b", lab:"NuoⅠ",    rid:"NADH16pp",   g:"nuoA-N",  sub:"NADH→QH₂·pumps 4H⁺" },
    { x:505, y:118, col:"#c0392b", lab:"Cyo",     rid:"CYTBO3_4pp", g:"cyoB", sub:"QH₂+O₂→H₂O·pumps H⁺" },
    { x:625, y:118, col:"#7a3b9c", lab:"Cyd",     rid:"CYTBDpp",    g:"cydA", sub:"QH₂+O₂→H₂O·microaerobic backup" },
    { x:755, y:118, col:"#b8860b", lab:"ATPase",  rid:"ATPS4rpp",   g:"atpA", sub:"H⁺→ATP·reversed under anoxia, consumes ATP" },
  ];
  // 无氧交替电子受体（row2，主链下方）：Nar 硝酸盐还原（泛醌醇型 NO3R1pp·泵 2H⁺·周质面反应；同酶 MQ 型=NO3R2pp）；
  // Tor TMAO 还原（**MQ 醌醇 mql8**·周质反应·**不泵 H⁺**——能量来自 NADH 经 MQ 再氧化，ATPase 仅 +0.8 微正）。
  // 默认无受体供应=灰线（诚实）；点 NO₃⁻/TMAO 徽标 → map_state(ea=) 开 10mM 供应重解，
  // µ 从 0.16 恢复 0.54（Nar·ATPase 回正 +31）/0.27（Tor·不泵 H⁺）。
  const IC_EA = [
    { x:430, y:185, col:"#3a7ca5", lab:"Nar", rid:"NO3R1pp",  g:"narG", ea:"no3",  ion:"NO₃⁻→NO₂⁻", sub:"NO₃⁻→NO₂⁻·pumps 2H⁺" },
    { x:590, y:185, col:"#5a8f3a", lab:"Tor", rid:"TMAOR1pp", g:"torA", ea:"tmao", ion:"TMAO→TMA",   sub:"TMAO→TMA·periplasmic, no H⁺ pumping" },
  ];

  // 离子泵 · 稳态转运体（右上 IM 直壁带 y240-540：避开被膜圆角，y230-1030 是直壁）。
  // 摄取/外排用真实交换通量 EX_* 驱动穿膜弧沿轨粒子 + 胞内游走消散动画。多为条件必需（Pi 必需 / Kdp 低 K⁺ 必需 / 铁载体=毒力）。
  // 2026-08-20 泵带疏散批：35px→50px 间距、带上移 y240-540（全部落在氨基酸区 y525+ 之上——
  // 腾空的直壁下半段 y535+ 右缘有 aa1.HSer/Lys2/Orn 链节点 x880-900，泵下移会撞，故向上疏散）。
  // 排序=活性优先：K⁺/Mg²⁺/Pi(M9 常载)在前，air 下零通量的 Fe³⁺(无氧才摄取)/Na⁺(稳态备用)殿后。
  const IC_ION = [
    { y:240, gene:"kdpA", rg:"kdpABC / trkH", rid:"EX_k_e",   col:"#3a7ca5", ion:"K⁺",     note:"K⁺ uptake: high-affinity Kdp ABC pump (required at low K⁺) / low-affinity TrkH" },
    { y:290, gene:"corA", rg:"corA / mgtA",   rid:"EX_mg2_e", col:"#3a7ca5", ion:"Mg²⁺",   note:"Mg²⁺ influx: CorA channel + MgtA P-type ATPase" },
    { y:340, gene:"pstA", rg:"pstSCAB",       rid:"EX_pi_e",  col:"#3a7ca5", ion:"Pi",     note:"phosphate ABC transport (essential: ATP/nucleotides/PG all need Pi)" },
    { y:390, gene:"zupT", rg:"zupT / zntA",   rid:"COBALT2tpp", col:"#5a8f3a", ion:"Zn²⁺", note:"Zn²⁺/Co²⁺ uptake (zupT = ZIP family) — cofactor supply; KO lethality stems from the model's structural wiring: iML1515 records zupT as the only gene of the Fe²⁺/Mn²⁺/Cu²⁺/Zn²⁺ etc. multi-metal entry step and biomass counts trace metals (Zn²⁺/Co²⁺), so knocking out this one “zinc transporter” cuts several metal entry routes — interpret as biological essentiality with care (real cells have several more metal transporters)" },
    { y:440, gene:"fepA", rg:"fepA · tonB",   rid:"EX_fe3_e", col:"#c0392b", ion:"Fe³⁺",   note:"Fe³⁺-enterobactin siderophore uptake (outer-membrane TonB-dependent) · iron-limited survival/virulence; not used aerobically on M9, trace flux anaerobically" },
    { y:490, gene:"nhaA", rg:"nhaA / nhaB",   rid:"EX_na1_e", col:"#8a6d3b", ion:"Na⁺/H⁺", note:"Na⁺/H⁺ antiporter · pH and Na⁺ homeostasis (M9 has no Na⁺ load · retained for structural completeness)" },
    { y:540, gene:"yrbG", rg:"yrbG / chaA",   rid:"CAt6pp",  col:"#7a3b9c", ion:"Ca²⁺",   note:"Ca²⁺/Na⁺ cation antiporter (homeostasis · trace)" },
  ];
  // 离子内流坐标（右上：IM900 桶 → 短箭头 x908→x880 向左入胞质；游走粒子从 x878 喷出）
  const ION_BARREL_X = 900, ION_SPAWN_X = 872;   // 游走粒子从穿膜弧胞质尖端喷出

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
    pyrF:["orotidine-5'-phosphate decarboxylase","→ UMP","pyrimidine synthesis"],
    proA:["glutamate kinase","Glu → Glu-γ-P","proline synthesis"],
    thrC:["threonine synthase","phosphohomoserine → Thr","last step of threonine synthesis"],
    ptsG:["PTS glucose permease IICB^Glc","extracellular Glc → intracellular G6P","group transfer: phosphorylated while crossing the inner membrane (PEP donates the phosphate)"],
    murA:["UDP-GlcNAc enolpyruvyl transferase","UDP-GlcNAc → UDP-MurNAc","committed step of peptidoglycan synthesis (fosfomycin target)"],
    lpxC:["lipid A deacetylase","UDP-GlcNAc → lipid A","committed step of LPS/lipid A (antibacterial target)"],
    cydA:["cytochrome bd ubiquinol oxidase","QH₂ + ½O₂ + 2H⁺(cytosol) → Q + H₂O + 2H⁺(periplasm)","the high-affinity backup oxidase that dominates under microaerobic/low-O₂ conditions (pumps 2H⁺ · generates no extra H⁺/e⁻, amplifies ΔpH by consuming cytosolic H⁺)"],
    "nuoA-N":["NADH dehydrogenase I (Complex I)","NADH + Q + 4H⁺(cytosol) → NAD⁺ + QH₂ + 4H⁺(periplasm)","oxidizes NADH and pumps 4H⁺ to build the proton-motive force (nuoA-N, 14 subunits · real flux 38 under air · iML1515 pFBA)"],
    atpA:["F₁F₀ ATP synthase (Complex V)","ADP + Pi + 4H⁺(periplasm) ⇌ ATP + 3H⁺(cytosol)","aerobic forward direction: 4H⁺ per ATP synthesized (+70 under air); reversed to -6 under anoxia, hydrolyzing ATP to pump H⁺ and maintain PMF"],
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
    proB:["glutamate-5-kinase","Glu → Glu-5-P","★ essential: step 1 of the Pro pool (in series with proA · feedback-inhibited by Pro); note: the purple mark reflects a model reaction-set difference — this model lacks the NACODA bypass (Salmonella has it; viable when both are knocked out), so read the essentiality call with caution"],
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
    mtn:["5'-methylthioadenosine nucleosidase (MTAN)","SAH + H₂O → adenine + S-ribosylhomocysteine (SRH)","the true by-product of SAM methylation is SAH and this enzyme cleaves it; MTA comes separately from polyamine synthesis (a speD/E by-product) and is ring-opened by the same enzyme’s MTAN reaction (iML1515 has no dedicated MTA-recycling gene)"],
    luxS:["S-ribosylhomocysteine lyase","SRH → homocysteine (HCys) + DPD (AI-2 precursor)","★ essential: recycles homocysteine (metE re-methylates it back to Met) while also making the AI-2 quorum-sensing signal (bifunctional)"],
    gltX:["glutamyl-tRNA synthetase","Glu + tRNA → Glu-tRNA","★ essential: loads the substrate for heme’s hemA (Glu-tRNA is the true starting point of the tetrapyrroles)"],
    murI:["glutamate racemase","L-Glu → D-Glu","★ essential: the only source of D-form glutamate for peptidoglycan (MurD’s substrate)"],
    cysG:["siroheme synthase","SAM → siroheme","★ essential: siroheme = the sulfite-reductase prosthetic group + a branch of heme synthesis (three methylation steps)"],
    cysQ:["3'-phosphoadenosine-phosphate phosphatase","PAP → AMP","★ essential: detoxifies the PAPS cycle (clears the sulfate-assimilation by-products)"],
    argE:["N-acetylornithinase","N-acetylornithine → ornithine","★ essential: the finishing of the arginine pool (the acetyl group comes off)"],
    panD:["aspartate-1-decarboxylase","Asp → β-alanine","★ essential: β-alanine = half of the pantothenate (CoA) backbone"],
    iscS:["cysteine desulfurase","Cys → Ala + S(persulfide)","★ essential: the sulfur donor for all cellular Fe-S cluster assembly (the respiratory-chain complexes and THZPSN3 both depend on it)"],
    // zupT 的 DESC 条目已删（休眠死条目）：zupT 只出现在 IC_ION 表（tooltip 走 o.note），本表从不渲染它，
    // 旧内容「Co 通道 KO 致死」又缺模型接线注记——诚实口径移入 IC_ION 的 zupT note。
    yrbG:["Ca²⁺/Na⁺ antiporter","Ca²⁺ ⇄ Na⁺ across the membrane","★ essential: cation homeostasis (the CaCA cation-antiporter family)"],
    // —— 2026-08-19 接错 rid 修正批（4 个此前只写在别人边标签上的必需基因归位）——
    hisI:["phosphoribosyl-ATP pyrophosphohydrolase","PRATP → PR-AMP","★ essential: step 2 of His (after the hisG commitment step)"],
    leuB:["isopropylmalate dehydrogenase","2-IPP → 3-IPP","★ essential: oxidative decarboxylation in mid-Leu (the dmlA isozyme); leuC/D hand off the isomerization"],
    purK:["purine carboxylase ATP subunit","AIR + CO₂ + ATP → CAIR","★ essential: the ATP-driven half of the same carboxylation as purE (CO₂ incorporation into the purine ring)"],
    nadE:["NAD synthetase","NaAD + NH₃ → NAD","★ essential: the finishing amidation of NAD — NAD/NADH drive every dehydrogenation/respiration step"],
    // —— 2026-08-20 O₂ 调控主题批：呼吸链真实承运者 + 交替受体 + D-Ala 支路 + 转氨网络 ——
    cyoB:["cytochrome bo3 oxidase","QH₂ + ½O₂ + 4H⁺(cytosol) → Q + H₂O + 4H⁺(periplasm)","the main terminal oxidase of aerobic respiration (pumps 4H⁺) — real flux 44 under air (iML1515 pFBA); dominates when O₂ is plentiful"],
    cydA:["cytochrome bd oxidase","ubiquinol + O₂ → H₂O","the high-affinity backup oxidase that dominates under microaerobic/low-O₂ conditions (switches in when O₂ < air saturation); under glucose-replete pFBA the flux is carried mainly by bo3"],
    narG:["nitrate reductase NarGHI","QH₂ + NO₃⁻ + 2H⁺(cytosol) → Q + NO₂⁻ + H₂O + 2H⁺(periplasm)","Anaerobic respiration ① (pumps 2H⁺): on anaerobic + NO₃⁻ flux is 10, µ goes 0.16→0.54 and ATPase back to +31 (FNR-activated; nap/narZ isozymes); the map draws the ubiquinol-type NO3R1pp (the MQ-type of the same enzyme = NO3R2pp) · a molybdoenzyme (Moco prosthetic group assembled by moa/mobA · see the cofactor band)"],
    torA:["TMAO reductase TorA","MQH₂ + TMAO(periplasm) → MQ + TMA(periplasm) + H₂O","Anaerobic respiration ② (periplasmic reaction · no H⁺ pumping): with anoxia + TMAO, flux 10, µ→0.27, ATPase only +0.8 (TorS/TorR two-component regulation; energy from NADH→MQ reoxidation); electrons are transferred via the MQ quinol + Moco molybdenum cofactor (TorD chaperone delivery · moa/mobA assembly, see the cofactor band)"],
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
    mobA:["Moco guanylyltransferase","Moco + GTP → Mo-GDP(mocogdp)","★ the last step of molybdoenzyme loading — TorA/Dms get their Mo-cofactor presented by the TorD/DmsD chaperones; molybdate enters via modABC (a real flux of 6e-6 on M9 · the Moco cluster in the cofactor band)"],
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
  // 基因名/复合体名 → 反应 id（IC_* 用 rid 字段）——表本体在核心 compute.js（CPX._G2RID），此处原地填充
  const _G2RID = window.CPX._G2RID;
  const _RID2G = window.CPX._RID2G;
  (function _buildG2RID() {
    const add = (g, rid) => { if (g && rid && !rid.startsWith("_") && !_G2RID[g]) _G2RID[g] = rid; };
    const addr = (g, rid) => { if (g && rid && !_RID2G[rid]) _RID2G[rid] = g; };   // 反表：KO 摘要 rid→酶名（_ic* 结构令牌也映，回退路径摘要不再显示裸 _ic）
    for (const e of IC_EDGES) { add(e.g, e.rid); addr(e.g, e.rid); }
    for (const e of IC_BUSES) { add(e.g, e.rid); addr(e.g, e.rid); }
    for (const e of IC_RAILS) { add(e.g, e.rid); addr(e.g, e.rid); }
    for (const e of IC_EA)    { add(e.g, e.rid); addr(e.g, e.rid); }
    // 离子泵行入表：点泵基因=敲除该摄取反应步（与图上其他边同语义），致死泵经 _isEss 染琥珀必需色
    // （两图语义有意分叉：沙门侧不入表——点击=查 ESM 卡、不染必需色，见 sal_map.js）
    for (const o of IC_ION)   { add(o.gene, o.rid); addr(o.gene, o.rid); }
  })();
  async function regulator() {
    const ms = el("cp-mapstats"); if (ms) ms.innerHTML = "";
    const tf = el("cp-tf").value; const mi = el("cp-minfo");
    mi.innerHTML = '<span class="cp-spin">Running the regulation cascade (v6-IAD predicted regulon → E-Flux → metabolism)…</span>';
    try {
      const d = (await api("/api/regulator?tf=" + encodeURIComponent(tf) + "&medium=" + el("cp-medium").value)).data;
      if (!d.found) { mi.innerHTML = "<b>" + esc(tf) + "</b>：" + esc(d.note || "Cannot predict (OOD)"); return; }
      const gr = d.growth_ratio || 0, pc = Math.round(Math.max(0, Math.min(1, gr)) * 100);
      const blob = el("cp-cellblob"); blob.setAttribute("transform", "translate(21 17) scale(" + (0.4 + 0.6 * Math.max(0, Math.min(1, gr))).toFixed(2) + ") translate(-21 -17)");
      blob.setAttribute("fill", gr < 0.05 ? "#c0392b" : pc < 80 ? "#c9a028" : "#2a7f62");
      el("cp-glab").textContent = "Regulation " + tf + " KO → growth ratio " + num(gr) + " (" + pc + "% of wild type)";
      mi.innerHTML = "<b>Regulation cascade: " + esc(tf) + " KO</b> (regulon " + d.n_regulon + " genes) → E-Flux → growth ratio <b>" + num(gr) + "</b><br><span class='cp-muted'>" + esc((d.regulon || []).map(x => esc(x.gene) + " " + (typeof x.d === "number" ? (x.d > 0 ? "+" : "") + x.d : x.d)).join("、")) + "</span>";
      // 在全细胞代谢总图（ic 视图）上重着色受影响反应：上调绿 / 下调琥珀（CVD 门定值，与 KPI/图例同源）
      if (CV() !== "ic") setview("ic");
      await loadCircuit();   // 先等 ic 元素画好（setview 里的 loadCircuit 也是异步），再覆盖着色
      const restyle = (rid) => {
        const f = d.map_fluxes[rid]; if (f === undefined) return;
        document.querySelectorAll('#cp-cellmap [data-rid="' + rid + '"]').forEach(n => {
          if (n.tagName === "text") return;
          n.classList.add("cp-flow");
          n.style.stroke = f > 0.6 ? "#0d7a5f" : f < -0.6 ? "#8a6d1a" : (n.dataset.base || "#2a7f62");
          n.style.strokeWidth = (1.5 + Math.min(5, Math.abs(f) / 3.4)) + "px";
        });
      };
      IC_EDGES.forEach(e => restyle(e.rid));
      IC_BUSES.forEach(b => restyle(b.rid));
    } catch (e) { mi.innerHTML = "Regulation error: " + esc(String(e)); }
  }
  // 💊 抗生素扰动：选药 → /api/antibiotic 敲分子靶基因 → ic 图上靶反应标药伤红 + 生长比/重排。
  // 与点酶名敲除同一条 simulate 路径（药物=多靶 KO 的语义糖）；非代谢靶(环丙沙星 gyrA/利福平 rpoB)→GEM 无此基因,
  // unresolved 诚实报告 OOD——代谢模型看不到 DNA/转录层。
  async function abxMap() {
    const name = el("cp-abx") ? el("cp-abx").value : "Fosfomycin";
    const mi = el("cp-minfo");
    mi.innerHTML = '<span class="cp-spin">drug application — remove the molecular targets and recompute the fluxes…</span>';
    try {
      const d = (await api("/api/antibiotic?name=" + encodeURIComponent(name))).data;
      const gr = d.growth_ratio == null ? 0 : d.growth_ratio, pc = Math.round(Math.max(0, Math.min(1, gr)) * 100);
      const dead = gr < 0.05, ood = (d.unresolved || []).length > 0;
      // 生长 blob
      const blob = el("cp-cellblob");
      blob.setAttribute("transform", "translate(21 17) scale(" + (0.4 + 0.6 * Math.max(0, Math.min(1, gr))).toFixed(2) + ") translate(-21 -17)");
      blob.setAttribute("fill", dead ? "#c0392b" : pc < 80 ? "#c9a028" : "#2a7f62");
      el("cp-glab").textContent = name.split(" ")[0] + " → growth ratio " + num(gr) + (dead ? "(cell death)" : " (" + pc + "% of wild type)");
      let h = '<div class="cp-card"><b>' + esc(name) + '</b> → molecular target <b>' + esc((d.targets || []).join(" / ")) + '</b>' +
              '<div class="cp-muted">Mechanism: ' + esc(d.moa) + '</div>' +
              '<div style="font-size:1.15rem;font-weight:700;color:' + (dead ? "var(--error)" : "var(--warning)") + '">' +
              (dead ? 'cell death (growth ratio <5%)' : 'growth ratio ' + num(gr)) + '</div>';
      if (ood) h += '<div class="cp-muted" style="color:var(--warning)">⚠ ' + esc(d.unresolved.join(", ")) + ' is outside the GEM (a DNA/transcription-layer target) — the metabolic model cannot see this layer; honest OOD report.</div>';
      if (d.flux_rerouting && d.flux_rerouting.length) h += '<div class="cp-muted">Dying rerouting: ' + d.flux_rerouting.map(x => esc(x.genes) + " " + num(x.wt_flux) + "→" + num(x.new_flux)).join("、") + '</div>';
      h += '</div>';
      mi.innerHTML = h;
      // ic 图上把靶基因的边标药伤红（.ko 同款视觉，但不进 KO 集——点复原即清）
      if (CV() !== "ic") setview("ic");
      await loadCircuit();
      const hitRids = new Set();
      IC_EDGES.forEach(e => { if (e.g && (d.targets || []).includes(e.g)) hitRids.add(e.rid); });
      IC_BUSES.forEach(b => { if (b.g && (d.targets || []).includes(b.g)) hitRids.add(b.rid); });
      hitRids.forEach(rid => {
        document.querySelectorAll('#cp-cellmap [data-rid="' + rid + '"]').forEach(n => {
          n.classList.add("ko");
          if (n.tagName === "path" || n.tagName === "line") { n.style.stroke = "var(--error)"; n.style.strokeWidth = "2.6px";
            n.setAttribute("stroke-dasharray", "4 4"); n.removeAttribute("marker-end"); n.removeAttribute("marker-start"); }
        });
      });
      const ms = el("cp-mapstats"); if (ms) ms.innerHTML = h;   // 摘要卡同步到统计区
    } catch (e) { mi.innerHTML = "drug application failed: " + esc(String(e)); }
  }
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
    // 2026-08-24 MQ 承运探针：不画边、不可 KO——只为穹顶 MQH₂ 馈线的点亮/粒子读真通量
    // （无氧+TMAO 时 NADH17pp≈9.9：pFBA 真把电子切到甲萘醌池喂 Tor）。放在 IC_RIDS 收集器内
    // 而非边数组 = build_ic_essential.py 的扫描区（IC_EDGES→"const IC_RIDS" 之前）不会把它们当 KO 步。
    s.add("NADH17pp"); s.add("NO3R2pp");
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
  let flgMOn = false;      // 鞭毛 FlgM anti-σ 开关：true=扣押 FliA，class3 抑制
  const _o2Num = () => COND.o2 === "anoxic" ? 0 : null;   // 透传给 /api/map 的 o2 值
  const _eaNum = () => COND.o2 === "anoxic" ? COND.ea : "";  // 有氧下交替受体无意义 → 关
  let _flagRAF = null;     // ic 鞭毛旋转 + 级联脉冲动画句柄
  let _icPmf = 0;          // PMF 代理（|ATPS4rpp|）→ 鞭毛转速；loadCircuit 更新
  let _lastIcF = null;     // 最近一次回包通量（B7）：暂停恢复时从缓存重播通量粒子，不重解 LP

  function _icDesc(g) {   // 逐级回退：整串 → 各基因 token 首个命中——复合基因边标签（malE malF malG malK / pduC pduD pduE 等）不再整串失配降级成占位
    return DESC[g] || IC_DESC[g] || (g || "").split(" ").map(k => DESC[k] || IC_DESC[k]).find(Boolean) || null;
  }
  function _icTipHtml(g, rid) {   // html 构造与 ev 解耦：键盘 focus 的 tipRect 通道复用（批5c）
    const d = _icDesc(g);
    // KO 语义明示：图上点击=敲整个反应步（GPR 内基因全部失活）≠ 扰动面板的单基因敲除（同工酶可顶替）。
    // 结构令牌(_ic*)按 _G2RID 解析成反应级 rid；解析不了=基因级回退，措辞相应切换。
    let note = "";
    if (rid) {
      const g2r = (window.CPX && window.CPX._G2RID) || {};
      note = rid.startsWith("_ic")
        ? (g2r[g] ? "click = knock out reaction " + esc(g2r[g]) + " (all genes in the GPR are inactivated; this is not the perturbation panel's single-gene knockout, where an isozyme can step in)"
                  : "click = knock out gene " + esc(g) + " (single-gene semantics; isozymes can compensate)")
        : "click = knock out reaction " + esc(rid) + " (all genes in the GPR are inactivated; this is not the perturbation panel's single-gene knockout, where an isozyme can step in)";
      note = "<br><span style='color:#6b6b6b'>" + note + "</span>";
    }
    const multi = /[\/-]/.test(g || "") ? "<br><span style='color:#6b6b6b'>this step is co-catalyzed by several genes; any single-gene knockout differs from this action</span>" : "";
    return (d ? ("<b>" + esc(g) + "</b> · " + esc(d[0]) + '<br><span class="rx">' + esc(d[1]) + "</span><br><span style='color:#6b6b6b'>" + esc(d[2]) + "</span>")
              : ("<b>" + esc(g) + "</b><br><span style='color:#6b6b6b'>click = knock out this reaction step → watch circuit fluxes re-route</span>")) + note + multi + _lensTip(g);
  }
  function _icTip(ev, g, rid) { tip(ev, _icTipHtml(g, rid)); }
  function _icNodeTip(ev, key) {
    const met = key.split(".")[1];
    const md = MDESC[met] || IC_NLAB[met];
    const cls = _icNodeClass(key);
    const tag = cls === "biomass" ? '<br><span style="color:#c9a028;font-size:.8rem">● biomass precursor</span>'
      : cls === "byprod" ? '<br><span style="color:#b8860b;font-size:.8rem">● secreted product</span>' : "";
    if (md || tag) tip(ev, "<b>" + esc(IC_NLAB[met] || met) + "</b>" + tag);
  }
  // TCA 环：把环上相邻节点连成向外凸的弧（二次贝塞尔），形成环形
  const TCAC = [572, 615];
  function _quadBow(p, q) {
    const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
    let nx = mx - TCAC[0], ny = my - TCAC[1]; const L = Math.hypot(nx, ny) || 1; nx /= L; ny /= L;
    const cx = mx + nx * 15, cy = my + ny * 15;
    return "M" + p[0] + " " + p[1] + " Q" + cx.toFixed(1) + " " + cy.toFixed(1) + " " + q[0] + " " + q[1];
  }
  // ============ 🌀 ic 鞭毛装置（底部·单根示意）+ 动态调控级联 ============
  // 结构基因不在 GEM（无通量），点→档案；马达转速 ∝ PMF（ATP 合酶通量，_icPmf 在 loadCircuit 更新）。
  // 级联：FlhDC(class1) → FliA/σ28(class2) ⇄ FlgM(anti-σ ⊣) → class3(丝/马达/趋化)，脉冲循环表达。
  const FLAGX = 520;
  function _flagFilD(phase) {     // 鞭毛丝螺旋路径（垂直，每帧改相位=旋转/推进观感）
    const y0 = 1326, y1 = 1394, A = 11, wl = 24;
    let d = "M" + FLAGX + " " + y0;
    for (let y = y0 + 4; y <= y1; y += 4) {
      const x = FLAGX + A * Math.sin((y - y0) / wl * Math.PI * 2 + phase);
      d += " L" + x.toFixed(1) + " " + y;
    }
    return d;
  }
  function _renderFlagella(B, lb) {
    // 基底嵌底部 IM/OM/周质：环序自上（胞质）向下（胞外）= C(1246 胞质)→MS(1258 IM)→P(1268 周质)→L(1280 OM 线)——
    // 与 flag 视图（L@OM/P@PG/MS@IM/C@胞质）同序；旧版 C1270/P1282/L1292 把 C 环压进周质、P/L 环推出胞外（结构画反，已纠正）。
    // 被膜几何：IM 底缘 1260、OM 底缘 1280 → 周质带 1260-1280。
    B.appendChild(svgEl("ellipse", { cx: FLAGX, cy: 1246, rx: 22, ry: 7, fill: "#eef3ef", stroke: "#3a9c84", "stroke-width": 1.8, "stroke-dasharray": "5 4" })); // C 环/开关（胞质）
    B.appendChild(svgEl("ellipse", { cx: FLAGX, cy: 1258, rx: 13, ry: 5, fill: "#eef3ef", stroke: "#3a9c84", "stroke-width": 2 }));                          // MS 环（IM 上）
    B.appendChild(svgEl("line", { x1: FLAGX, y1: 1258, x2: FLAGX, y2: 1312, stroke: "#6b7670", "stroke-width": 6, "stroke-linecap": "round" }));            // 杆
    B.appendChild(svgEl("ellipse", { cx: FLAGX, cy: 1268, rx: 8, ry: 4, fill: "#eef3ef", stroke: "#3a9c84", "stroke-width": 1.6 }));                          // P 环（周质·肽聚糖）
    B.appendChild(svgEl("ellipse", { cx: FLAGX, cy: 1280, rx: 9, ry: 4, fill: "#eef3ef", stroke: "#3a9c84", "stroke-width": 1.6 }));                          // L 环（OM 线上）
    [[-15, 1258], [15, 1258]].forEach(d => B.appendChild(svgEl("circle", { cx: FLAGX + d[0], cy: d[1], r: 6, fill: "#e2e8e4", stroke: "#9aa6a0" })));          // MotAB 定子
    // 旋转转子指示（C 环端视图：一条过圆心的辐条，_startFlagAnim 每帧转角 ∝ PMF —— 肉眼即"马达在转"）
    const rotor = svgEl("g", { id: "cp-icflag-rotor", transform: "rotate(0 " + FLAGX + " 1246)" });
    rotor.appendChild(svgEl("line", { x1: FLAGX - 10, y1: 1246, x2: FLAGX + 10, y2: 1246, stroke: "#1a8a4f", "stroke-width": 2.6, "stroke-linecap": "round" }));
    rotor.appendChild(svgEl("circle", { cx: FLAGX, cy: 1246, r: 2.2, fill: "#1a8a4f" }));
    B.appendChild(rotor);
    B.appendChild(svgEl("path", { d: "M" + FLAGX + " 1312 Q" + (FLAGX + 7) + " 1319 " + FLAGX + " 1324", fill: "none", stroke: "#9aa6a0", "stroke-width": 5, "stroke-linecap": "round" })); // 钩
    B.appendChild(svgEl("path", { id: "cp-icflag-fil", d: _flagFilD(0), fill: "none", stroke: "#2a7f62", "stroke-width": 3, "stroke-linecap": "round" }));
    B.appendChild(svgEl("circle", { id: "cp-icflag-cap", cx: FLAGX, cy: 1394, r: 4, fill: "#7fdccb" }));
    const fgl = (dx, dy, g, anc) => {
      const t = svgEl("text", { x: FLAGX + dx, y: 1258 + dy, class: "glabel cp-ic-g", "font-size": 8, "text-anchor": anc || "middle" }); t.textContent = g; t.style.cursor = "pointer";
      t.addEventListener("mouseenter", (ev) => flagTip(ev, g.split(" ")[0])); t.addEventListener("mousemove", moveTip); t.addEventListener("mouseleave", hideTip);
      focusable(t, g.split(" ")[0] + " — flagellar-apparatus gene (open dossier)", () => _flagGene(g.split(" ")[0]), () => _flagTipHtml(g.split(" ")[0]));
      B.appendChild(t);
    };
    fgl(-46, 0, "fliF", "end"); fgl(50, 0, "fliG", "start"); fgl(0, -26, "motA motB"); fgl(-30, 40, "flgE", "end");   // motAB/flgE 让开新 C 环(1239-1253)/L 环(1276-1284)
    fgl(46, 70, "fliC", "start"); fgl(46, 84, "fliD", "start");
    // 鞭毛标题放胞外底左（end 锚止于 x502，避开钩 x513-527）：C 环上移后原 y1241 位与环顶相擦；
    // 「示意·单根」= 周生鞭毛只画一根的诚实标注（E. coli 鞭毛周生，非极生——旧文案「底部极」是错误解剖断言）
    lb(FLAGX - 18, 1320, "flagellum (schematic · single) · rotation speed ∝ PMF", "#2a7f62", "end");
    // —— 动态调控级联（底部右侧）——
    const cx = 770;
    lb(cx + 30, 1300, "flagellar dynamic regulation cascade (click a gene → dossier)", "#2a7f62", "middle");
    const cnode = (id, x, y, g, tag) => {
      B.appendChild(svgEl("rect", { id: "cp-icflag-" + id, x: x - 50, y: y - 13, width: 100, height: 26, rx: 6, fill: "#eef3ef", stroke: "#2a7f62", "stroke-width": 1.2, opacity: 0.5 }));
      const t = svgEl("text", { x: x, y: y - 1, class: "glabel cp-ic-g", "font-size": 8, "text-anchor": "middle" }); t.textContent = g; t.style.cursor = "pointer";
      t.addEventListener("mouseenter", (ev) => flagTip(ev, g.split(" ")[0])); t.addEventListener("mousemove", moveTip); t.addEventListener("mouseleave", hideTip);
      focusable(t, g.split(" ")[0] + " — flagellar regulation (open dossier)", () => _flagGene(g.split(" ")[0]), () => _flagTipHtml(g.split(" ")[0]));
      B.appendChild(t);
      const s = svgEl("text", { x: x, y: y + 9, fill: "#6b6b6b", "font-size": 7, "text-anchor": "middle" }); s.textContent = tag; B.appendChild(s);
    };
    B.appendChild(svgEl("path", { id: "cp-icflag-e12", d: "M 770 1343 L 770 1363", fill: "none", stroke: "#2a7f62", "stroke-width": 1.8, "marker-end": "url(#cparrow)", opacity: 0.5 }));
    B.appendChild(svgEl("path", { id: "cp-icflag-e23", d: "M 822 1376 L 884 1376", fill: "none", stroke: "#2a7f62", "stroke-width": 1.8, "marker-end": "url(#cparrow)", opacity: 0.5 }));
    cnode("c1", cx, 1328, "flhDC", "class 1·master switch");
    cnode("c2", cx, 1376, "fliA", "class2·σ28");
    cnode("c3", cx + 114, 1376, "flgK fliD", "class 3·filament/motor/chemotaxis");
    // FlgM anti-σ（可点切换：扣押 FliA → class3 抑制）
    const fm = svgEl("rect", { id: "cp-icflag-flgm", x: cx + 30, y: 1338, width: 58, height: 18, rx: 5, fill: "#fbeaea", stroke: "#c0392b", "stroke-width": 1.2, style: "cursor:pointer" });
    const _fmRun = () => { flgMOn = !flgMOn; _applyFlagState(); };
    const _fmTip = "<b>flgM</b> · anti-σ28<br><span class='rx'>click to toggle</span>: sequesters FliA → class 3 (filament/motor/chemotaxis) is not expressed";
    fm.addEventListener("mouseenter", (ev) => tip(ev, _fmTip)); fm.addEventListener("mousemove", moveTip); fm.addEventListener("mouseleave", hideTip);
    focusable(fm, "flgM anti-sigma switch (sequester FliA / release)", _fmRun, _fmTip);
    B.appendChild(fm);
    const fmt = svgEl("text", { x: cx + 59, y: 1350, fill: "#c0392b", "font-size": 8, "font-weight": 600, "text-anchor": "middle" }); fmt.textContent = "flgM ⊣"; fmt.style.pointerEvents = "none"; B.appendChild(fmt);
    lb(cx - 86, 1400, "The cascade is expressed in order class 1→2→3; class 3 brightness follows the FlgM switch", "#6b6b6b", "middle");
    _applyFlagState();
  }
  let _flagPhase = 0, _flagPulse = 0, _flagRotor = 0;
  function _applyFlagState() {      // FlgM 开关 → class3 暗/亮
    const c3 = el("cp-icflag-c3"); if (c3) c3.setAttribute("opacity", flgMOn ? 0.22 : 0.5);
    const e23 = el("cp-icflag-e23"); if (e23) e23.setAttribute("opacity", flgMOn ? 0.12 : 0.5);
    const fil = el("cp-icflag-fil"); if (fil) fil.setAttribute("opacity", flgMOn ? 0.3 : 1);   // 没丝
    const fm = el("cp-icflag-flgm"); if (fm) fm.setAttribute("fill", flgMOn ? "#f5c9c9" : "#fbeaea");
  }
  function _startFlagAnim() {
    _stopFlagAnim();
    const step = () => {
      const fil = el("cp-icflag-fil");
      const pmf = _icPmf || 0;
      if (fil) {            // 丝螺旋相位推进 ∝ PMF（µ≈0 几乎停）
        const spd = 0.04 + Math.min(0.5, pmf * 0.006);
        _flagPhase = (_flagPhase + spd) % (Math.PI * 2);
        fil.setAttribute("d", _flagFilD(_flagPhase));
      }
      const rotor = el("cp-icflag-rotor");
      if (rotor) {          // 马达转子辐条转角 ∝ PMF（明显旋转感）——旋转中心=新 C 环位（与 renderCircuit 同步改）
        _flagRotor = (_flagRotor + 1.5 + Math.min(9, pmf * 0.1)) % 360;
        rotor.setAttribute("transform", "rotate(" + _flagRotor.toFixed(1) + " " + FLAGX + " 1246)");
      }
      // 级联脉冲：class1→2→3 依次点亮（4 拍循环）
      _flagPulse = (_flagPulse + 0.012) % 3;
      const cls = Math.floor(_flagPulse);
      [["c1", 0], ["c2", 1], ["c3", 2]].forEach(([id, i]) => {
        const n = el("cp-icflag-" + id);
        if (n) { const active = i === cls && !(id === "c3" && flgMOn); n.setAttribute("opacity", active ? 0.95 : 0.45); n.setAttribute("stroke", active ? "#1a8a4f" : "#2a7f62"); }
      });
      const e12 = el("cp-icflag-e12"), e23 = el("cp-icflag-e23");
      if (e12) e12.setAttribute("opacity", cls === 0 ? 0.9 : 0.35);
      if (e23) e23.setAttribute("opacity", (cls === 1 && !flgMOn) ? 0.9 : 0.2);
      _flagRAF = requestAnimationFrame(step);
    };
    _flagRAF = requestAnimationFrame(step);
  }
  function _stopFlagAnim() { if (_flagRAF) cancelAnimationFrame(_flagRAF); _flagRAF = null; }
  function renderCircuit() {
    const svg = el("cp-cellmap");
    svg.innerHTML = "";
    svg.style.aspectRatio = "1040 / 1420";            // 竖长方形（2026-08-24 再 +60：底部辅酶带与鞭毛基座之间留呼吸空间）
    svg.setAttribute("viewBox", "0 0 1040 1420");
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
    // 标题带避让:标题/被膜说明是居中排版,右端过长会伸进右上呼吸模式横幅(矩形 x655 起,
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

    // —— 细胞被膜（嵌套厚重胶囊）：革兰阴性双层膜，肉眼即"细胞"（参考 docs/tmp/802_0 深色外膜杆菌）——
    // 胞外 → 外膜 OM（深色粗描边；外叶 LPS + 嵌孔蛋白）→ 周质（金色环 + 肽聚糖网纹）→ 内膜 IM → 胞质。
    // 被膜说明画在画布顶端外部（OM 胶囊 y40 之上、画布内顶端窄带），不占细胞内部空间。
    B.appendChild(svgEl("rect", { x: 0, y: 0, width: 1040, height: 1420, rx: 16, fill: "#eaf2fb" }));                            // 胞外 Extracellular（画布底色）
    B.appendChild(svgEl("rect", { x: 120, y: 40, width: 800, height: 1240, rx: 190, fill: "#efe2bd", stroke: "#34433d", "stroke-width": 3.2 })); // 外膜 OM（深色粗描边；fill=周质色，露环带）——2026-08-24 下扩 60
    B.appendChild(svgEl("rect", { x: 120, y: 40, width: 800, height: 1240, rx: 190, fill: "url(#icpg)", opacity: 0.6 }));                       // 周质肽聚糖网纹（IM 胶囊盖住内部，仅环带可见）
    B.appendChild(svgEl("rect", { x: 140, y: 60, width: 760, height: 1200, rx: 170, fill: "#fdfefb", stroke: "#2a7f62", "stroke-width": 2 }));   // 内膜 IM（fill=胞质色）——底缘 y1260

    // 标题（y22）+ 被膜说明（y36）整体左移让位给右上呼吸模式横幅（x668-1008·y44-80）。
    // 必须画在被膜三 rect 之后：SVG 无 z-index、同组按文档序后画盖前画——先前放在 rect 前导致标题/说明被底色盖住不可见。
    const ti = svgEl("text", { x: 340, y: 22, fill: "#2c5fa8", "font-size": 11.5, "font-weight": 500, "text-anchor": "middle" });
    ti.textContent = "E. coli metabolic overview · pathways shown as colour-block modules · click an enzyme name to knock out that reaction step";
    B.appendChild(ti);
    // 被膜说明（画布外说明带，细胞 OM 之前）——原 y84/102 两行内嵌说明外移至此
    _fitTitleBand(ti); _fitTitleBand(lb(340, 36, "OM (LPS·porins) → periplasm (peptidoglycan) → IM (respiratory chain·ATP synthase·PTS) → cytosol (TCA·biosynthesis) — Gram-negative envelope", "#5a6b6b", "middle"));

    // —— 胞质背景虚影（参考 5098021 ghost 结构，极低不透明度，不抢通路）——
    // 核糖体云（淡灰点簇，提示胞质里满满的翻译机器）
    [[330,770,6],[620,740,5],[300,940,4],[710,560,4]].forEach(rc => {
      for (let i = 0; i < rc[2]; i++) { const a = i * 1.7, r = 13 + (i % 2) * 11;
        B.appendChild(svgEl("circle", { cx: rc[0] + r * Math.cos(a), cy: rc[1] + r * Math.sin(a) * 0.7, r: 5.5, fill: "#e2e8e3", opacity: 0.5, stroke: "#cfd8d2", "stroke-width": 0.6 })); }
    });
    // 拟核淡紫晕（胞质下部 DNA 区背景虚影）
    B.appendChild(svgEl("path", { d: "M 430 895 C 420 855 480 842 545 847 C 618 850 660 872 656 918 C 652 966 598 988 530 985 C 458 982 432 962 430 895 Z", fill: "#efe6f7", opacity: 0.4 }));

    // —— 穿膜转运体（跨膜桶 + 载体名，严谨标注跨膜通道）—— _barrel(x,y,h,col,lab)
    const _barrel = (x, y, h, col, lab) => {
      B.appendChild(svgEl("rect", { x: x - 6, y: y - h / 2, width: 12, height: h, rx: 5, fill: col, "fill-opacity": 0.85, stroke: "#34433d", "stroke-width": 0.8 }));
      if (lab) { const t = svgEl("text", { x: x, y: y - h / 2 - 3, fill: col, "font-size": 7.5, "font-weight": 500, "text-anchor": "middle" }); t.textContent = lab; B.appendChild(t); }
    };
    // 左侧：葡萄糖摄入 —— 孔蛋白 OmpF(OM,120) + PTS(IM,140)；ext.Glc→per.Glc→gly.G6P 在 y300 水平穿膜
    _barrel(120, 300, 24, "#2c5fa8", "OmpF");
    _barrel(140, 300, 24, "#2a7f62", "PTS");
    lb(92, 332, "glucose uptake", "#2c5fa8", "middle");
    // 左侧：分泌外排（IM 140 + OM 120 双层出胞）—— ferm 产物在 y775-905
    [775, 822, 872, 905].forEach(y => { _barrel(140, y, 16, "#8a6d3b"); _barrel(120, y, 16, "#2c5fa8"); });
    lb(92, 745, "secretion/efflux", "#6f572b", "middle");
    // 右侧：细胞壁 MurJ 翻转 + LPS MsbA 翻转（IM 900）→ 周质/OM
    _barrel(900, 998, 20, "#b8860b", "MurJ");
    _barrel(900, 1058, 20, "#b8860b", "MsbA");
    // —— 离子泵 · 稳态转运体（右上 IM 直壁带 y240-540）：桶(IM900) + 离子符号(胞外) + 基因名(胞质) + 穿膜弧 ——
    // 离子粒子沿弧流动(_syncIcParticles) → 游走积累消散(_startIonField·从弧尖端喷出，漂移+衰减)
    lb(936, 216, "ion pumps·homeostasis", "#3a7ca5", "middle");
    B.appendChild(svgEl("g", { id: "cp-icionfield" }));   // 游走粒子层（_startIonField 填充）
    IC_ION.forEach(o => {
      _barrel(ION_BARREL_X, o.y, 18, o.col);   // IM 泵桶（x894-906 跨内膜）
      const sym = svgEl("text", { x: 926, y: o.y + 3, fill: o.col, "font-size": 8.5, "font-weight": 600, "text-anchor": "start" }); sym.textContent = o.ion; B.appendChild(sym);   // 胞外（OM920 外）
      const gt = svgEl("text", { x: 872, y: o.y + 3, class: "glabel cp-ic-g" + (_isEss(o.gene) ? " ess" : ""), "font-size": 7.5, "text-anchor": "end", "data-rid": o.rid }); gt.textContent = o.gene;   // 胞质（IM900 内）· data-rid=KO 标记与反应级令牌
      gt.style.cursor = "pointer";
      const _ionTip = () => "<b>" + esc(o.gene) + "</b> · " + esc(o.rg) + "<br><span class='rx'>" + esc(o.ion) + " transport</span><br><span style='color:#6b6b6b'>" + esc(o.note) + "</span><br><span style='color:#6b6b6b'>click = knock out / restore this uptake reaction step</span>" + _lensTip(o.gene);
      gt.addEventListener("mouseenter", (ev) => tip(ev, _ionTip()));
      gt.addEventListener("mousemove", moveTip); gt.addEventListener("mouseleave", hideTip);
      focusable(gt, o.gene + " — " + o.rg + "(knock out / restore this ion-uptake step)", () => toggleIC(o.rid), _ionTip);
      B.appendChild(gt);
      // 穿膜弧线（胞外符号 926 → 弧入桶 → 胞质出口 874）——离子粒子沿轨流动(_syncIcParticles·通量门控)；
      // 游走粒子从弧尖端(x872)喷出继续游走消散。2026-08-20 泵带批：直箭头升级为穿膜弧+沿轨粒子。
      const p = svgEl("path", { d: "M922 " + o.y + " C 914 " + o.y + ", 908 " + o.y + ", 900 " + o.y + " C 892 " + o.y + ", 884 " + o.y + ", 874 " + o.y, fill: "none", stroke: o.col, "stroke-width": 2.2, "stroke-linecap": "round", class: "cp-ic-bus cp-ic-ion", id: "ic_ion_" + o.rid, "data-rid": o.rid, "marker-end": "url(#cparrow)", opacity: 0.55 });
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
      lb(c.x, c.y + 40, c.sub, c.col, "middle");   // 复合体说明（y158 干净泳道——介于曲线带 y131-152 与 EA 行 y172 之间）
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
    lb(264, 122, "NADH", "#c0392b", "end"); lb(422, 110, "QH₂", "#c0392b", "middle"); lb(500, 146, "QH₂", "#7a3b9c", "middle");
    // —— 呼吸模式横幅（细胞外·顶部标题带 y6-36，OM 弧(y40 起)之外完全不压细胞）——loadCircuit 按 COND.o2/COND.ea 换文案与底色。
    // 有氧=蓝底·呼吸链主导；无氧=紫底·发酵主导（+EA 时再列交替受体）。id=cp-icrespi。仍可点=切 O₂。
    B.appendChild(svgEl("rect", { id: "cp-icrespi", x: 655, y: 6, width: 372, height: 30, rx: 9, fill: "#2c5fa8", "fill-opacity": 0.12, stroke: "#2c5fa8", "stroke-width": 1.3, style: "cursor:pointer" }));
    focusable(el("cp-icrespi"), "respiration-mode banner (aerobic/anaerobic toggle)", toggleO2);   // click+键盘统一归 focusable
    const _rmain = svgEl("text", { id: "cp-icrespi-main", x: 841, y: 20, fill: "#2c5fa8", "font-size": 12, "font-weight": 800, "text-anchor": "middle" });
    _rmain.textContent = "aerobic respiration · respiratory chain dominant"; B.appendChild(_rmain);
    const _rsub = svgEl("text", { id: "cp-icrespi-sub", x: 841, y: 32, fill: "#5a6b6b", "font-size": 8, "text-anchor": "middle" });
    _rsub.textContent = "O₂→Cyo bo3·ATP synthase forward, producing ATP"; B.appendChild(_rsub);
    // —— 无氧交替电子受体行（row2 y185·剖面带下方）：Nar/Tor——FNR 无氧诱导的厌氧呼吸臂 ——
    // 醌池虚线馈线从剖面带垂下（x383/x709 走盒间空档，不穿 y158 标签道中段）；点受体徽标 → COND.ea 切换
    // → map_state(ea=) 开 10mM 供应重解；默认灰=无受体供应（诚实）。
    lb(510, 238, "alternate electron acceptors · anaerobic arm (FNR induced · MQ quinone pool · Moco cofactors)", "#3a7ca5", "middle");
    [383].forEach(x => B.appendChild(svgEl("path", { d: "M" + x + " 126 C " + x + " 150, " + (x - 14) + " 160, " + (x - 18) + " 172", stroke: "#3a7ca5", "stroke-width": 1.1, "stroke-dasharray": "3 3", fill: "none", "marker-end": "url(#cparrow)", opacity: 0.45 })));
    // x709 馈线=甲萘醌醇(MQH₂)池·带 id：loadCircuit 按真通量(NADH17pp/TMAOR1pp)点亮 + _chem 电子粒子——
    // MQ 的"反应"在承运不在合成（膜 MQ 库是催化剂·合成步恒 0），无氧+TMAO 时这条线活过来。
    B.appendChild(svgEl("path", { id: "ic_qfeed_mq", d: "M709 126 C 709 150, 695 160, 691 172", stroke: "#3a7ca5", "stroke-width": 1.1, "stroke-dasharray": "3 3", fill: "none", "marker-end": "url(#cparrow)", opacity: 0.45 }));
    const _mqh2 = svgEl("text", { x: 688, y: 140, fill: "#5a8f3a", "font-size": 9, "text-anchor": "middle", id: "cp-icmqh2" });   // x688/y140 避 ATPase 副标(x705+·y158)
    _mqh2.textContent = "MQH₂"; B.appendChild(_mqh2);
    IC_EA.forEach(c => {
      B.appendChild(svgEl("rect", { x: c.x - 16, y: c.y - 13, width: 32, height: 26, rx: 6, fill: c.col, stroke: "#34433d", "stroke-width": 0.9, class: "cp-ic-railbox", id: "ic_rail_" + c.rid, "data-rid": c.rid }));
      const t = svgEl("text", { x: c.x, y: c.y + 3.5, fill: "#fff", "font-size": 8.5, "font-weight": 600, "text-anchor": "middle", class: "cp-ic-comp", id: "ic_g_" + c.rid, "data-rid": c.rid });
      t.textContent = c.lab;
      t.addEventListener("mouseenter", (ev) => _icTip(ev, c.g, c.rid));
      t.addEventListener("mousemove", moveTip); t.addEventListener("mouseleave", hideTip);
      focusable(t, c.lab + " — " + ((_icDesc(c.g) || [])[0] || "anaerobic respiration enzyme") + "(knock out / restore this reaction step)", () => toggleIC(c.rid), () => _icTipHtml(c.g, c.rid));
      B.appendChild(t);
      lb(c.x, c.y + 26, c.sub, c.col, "middle");
      // 受体徽标（盒左侧·可点切换供应）：供应中=亮粗，否则灰淡
      const bd = svgEl("text", { x: c.x - 22, y: c.y + 3.5, fill: c.col, "font-size": 9.5, "font-weight": 700, "text-anchor": "end", id: "ic_eab_" + c.ea, style: "cursor:pointer" });
      bd.textContent = c.ion;
      const _eaTip = "<b>" + c.ion + " · alternate electron acceptor</b><br><span class='rx'>click = supply/cut off 10 mM (under anoxia)</span><br><span style='color:#6b6b6b'>" + esc(c.sub) + ". Anoxic + NO₃⁻ → µ 0.16→0.54 (Nar pumps 2H⁺·ATPase back to +31); anoxic + TMAO → 0.27 (Tor periplasmic reaction·no H⁺ pumping·ATPase only +0.8).</span>";
      bd.addEventListener("mouseenter", (ev) => tip(ev, _eaTip));
      bd.addEventListener("mousemove", moveTip); bd.addEventListener("mouseleave", hideTip);
      focusable(bd, c.ion + " — alternate electron acceptor (supply/cut off under anoxia)", () => toggleEA(c.ea), _eaTip);
      B.appendChild(bd);
    });
    // Nar 泵 2H⁺ 的上行短轨（Tor 不泵 H⁺——诚实不画）
    B.appendChild(svgEl("path", { d: "M430 170 L430 157", stroke: "#b8860b", "stroke-width": 1.3, fill: "none", "marker-end": "url(#cparrow)", id: "ic_hp_nar" }));

    // 乙醛酸支路注解：补偿通路，仅在乙酸/C₂ 源上启用（葡萄糖下 ICL/MALS 通量为 0，故静态）——贴 glx 区
    lb(362, 728, "glyoxylate shunt · only enabled with the acetate carbon source", "#3a7ca5", "middle");

    // —— 模块间曲线总线（平滑 S 曲线）——
    IC_BUSES.forEach(b => {
      const p = IC_NODES[b.a], q = IC_NODES[b.b]; if (!p || !q) return;
      if (IC_ALIAS.has(b.rid)) return;   // 等价分身(同池胞质复制)不画连线——同名即同池，虚线反而添噪
      const conn = !b.g;
      const path = svgEl("path", { d: _curveBus(p, q), fill: "none", "stroke-width": conn ? 1.4 : 2.4, "marker-end": conn ? "" : "url(#cparrow)",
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
        ? svgEl("path", { d: d, fill: "none", "stroke-width": conn ? 1.4 : 2.2, "marker-end": conn ? "" : "url(#cparrow)", "stroke-linecap": "round", class: "edge", id: "ic_e_" + e.rid + (e.g ? "_" + e.g : ""), "data-rid": e.rid })
        : svgEl("line", { x1: p[0], y1: p[1], x2: q[0], y2: q[1], "stroke-width": conn ? 1.4 : 2.2, "marker-end": conn ? "" : "url(#cparrow)", "stroke-linecap": "round", class: "edge", id: "ic_e_" + e.rid + (e.g ? "_" + e.g : ""), "data-rid": e.rid });
      edge.style.stroke = conn ? "#c2c9c4" : IC_MODCOLOR[e.m];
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
        if (bow != null || e.m === "cof" || e.m === "pl") {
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
        else if (e.m === "cof" || e.m === "pl") { lx = mx; ly = my + 3; anc = "middle"; }   // cof/pl 带：直接用法线外推后的中点(上面算好)
        else { lx = p[0] + (q[0] - p[0]) * 0.62; ly = p[1] + (q[1] - p[1]) * 0.62 - 7;
          if (bow != null && e.m === "nuc") ly += (my - ly) * 0.62;   // 嘌呤扇(10+条平行边)标签 y 向扇点错开——0.62 线上的 y 全等，stagger 表 8 槽饱和后 3 条叠成一点(2026-08-19 purK 补入即现)
          anc = "middle"; }  // 偏向产物端，扇形发散不扎堆
        const t = svgEl("text", { x: lx, y: ly, class: "glabel cp-ic-g" + (_isEss(e.g) ? " ess" : ""), id: "ic_g_" + e.rid + (e.g ? "_" + e.g : ""), "data-rid": e.rid, "text-anchor": anc });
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
      // 大脉冲环 + 大徽标 + 呼吸模式横幅（IC_RESPI 覆盖 IM 呼吸带），全图最醒目的调控开关。
      if (key === "ext.O2") {
        N.appendChild(svgEl("circle", { cx: c[0], cy: c[1], r: 20, fill: "none", stroke: "#7a3b9c", "stroke-width": 1.6, "stroke-dasharray": "4 3", class: "cp-ic-o2ring", id: "ic_o2ring" }));
        N.appendChild(svgEl("circle", { cx: c[0], cy: c[1], r: 12, class: "node", id: "ic_o2node", fill: "#2c5fa8", stroke: "#fff", "stroke-width": 1.6 }));
        const nl = svgEl("text", { x: c[0], y: c[1] - 26, class: "nlabel cp-ic-nlab", "font-size": 13, "font-weight": 700 }); nl.textContent = "O₂ oxygen"; N.appendChild(nl);
        // 徽标/提示文字自身也接 click+悬停（旧版只有节点周围 r=26 隐形圆可点——徽标中心距节点
        // 33px 落在命中圆外，按图面提示点徽标毫无反应=死 UI）；两行文字合成一组挂一次
        // focusable（单个 tab 停靠点，事件冒泡），语义靠颜色+文字已足够，不加 emoji。
        const o2w = svgEl("g", { id: "cp-ico2wrap" });
        const bd = svgEl("text", { x: c[0], y: c[1] + 36, fill: "#7a3b9c", "font-size": 12.5, "font-weight": 800, "text-anchor": "middle", id: "cp-ico2", style: "cursor:pointer" }); bd.textContent = COND.o2 === "anoxic" ? "anaerobic" : "aerobic"; o2w.appendChild(bd);
        const hint = svgEl("text", { x: c[0], y: c[1] + 48, fill: "#5a6b6b", "font-size": 8, "text-anchor": "middle", style: "cursor:pointer" }); hint.textContent = "click to switch respiration mode"; o2w.appendChild(hint);
        const h = svgEl("circle", { cx: c[0], cy: c[1], r: 26, fill: "transparent", style: "cursor:pointer" });
        const _o2Tip = "<b>O₂ · oxygen regulation (master switch of the whole map)</b><br><span class='rx'>click the node to toggle aerobic ↔ anaerobic (pFBA recomputed)</span><br><span style='color:#6b6b6b'>Aerobic: Cyo bo3 oxidase at flux 44, ATP synthase forward at 70 producing ATP, µ = 0.88.<br>Anaerobic: the respiratory chain flux falls to zero, ATP synthase <b style='color:#c0392b'>reverses to -6, consuming ATP</b> to maintain the proton-motive force, TCA collapses (CS 6.9→0.2), fermentation surges (PFL/ethanol/acetate), µ = 0.16, essentiality re-ranks (gapA/eno become essential).<br>Under anoxia, click the <b>NO₃⁻/TMAO</b> badge on the top respiratory-chain row → alternate-electron-acceptor respiration, µ recovers to 0.54/0.27 (FNR regulation). Acetate/succinate + anoxia = no growth — but supplying <b>NO₃⁻</b> rescues them (0.16/0.33; TMAO cannot balance the redox of C₂/C₄ sources, so they stay non-growing).</span>";
        h.addEventListener("mouseenter", (ev) => tip(ev, _o2Tip));
        focusable(h, "O₂ oxygen · respiration mode switch (aerobic/anaerobic)", toggleO2, _o2Tip);
        h.addEventListener("mousemove", moveTip); h.addEventListener("mouseleave", hideTip);
        N.appendChild(h);
        focusable(o2w, "O₂ status badge · click to toggle aerobic/anaerobic", toggleO2, _o2Tip);   // 徽标/提示可点可达（同节点命中圆）
        o2w.addEventListener("mouseenter", (ev) => tip(ev, _o2Tip));
        o2w.addEventListener("mousemove", moveTip); o2w.addEventListener("mouseleave", hideTip);
        N.appendChild(o2w);   // 后画=文字浮于命中圆上，点击/悬停落文字也归本组
        continue;
      }
      const cls = _icNodeClass(key);
      if (cls === "biomass") N.appendChild(svgEl("circle", { cx: c[0], cy: c[1], r: 7, fill: "none", stroke: "#c9a028", "stroke-width": 1.4, class: "halo" }));
      else if (cls === "byprod") N.appendChild(svgEl("circle", { cx: c[0], cy: c[1], r: 7, fill: "none", stroke: "#b8860b", "stroke-width": 1.3, "stroke-dasharray": "2.5 2", class: "halo" }));
      N.appendChild(svgEl("circle", { cx: c[0], cy: c[1], r: 3.8, class: "node", fill: IC_MODCOLOR[key.split(".")[0]] || "#c9d2cc" }));
      if (IC_NLAB[met]) { const t = svgEl("text", { x: c[0] - 6, y: c[1] - 8, class: "nlabel cp-ic-nlab" }); t.textContent = IC_NLAB[met]; N.appendChild(t); }
      const h = svgEl("circle", { cx: c[0], cy: c[1], r: 12, fill: "transparent", style: "cursor:help" });
      h.addEventListener("mouseenter", (ev) => _icNodeTip(ev, key)); h.addEventListener("mousemove", moveTip); h.addEventListener("mouseleave", hideTip);
      N.appendChild(h);
    }

    // —— 拟核 Nucleoid：胞质下部 DNA 区（原核无线粒体/核膜；核苷酸合成 → DNA/RNA 聚集于此）——
    const nucBlob = "M 452 945 C 446 905 492 892 540 896 C 600 900 628 918 622 950 " +
      "C 616 986 578 996 528 994 C 470 992 452 978 452 945 Z";
    B.appendChild(svgEl("path", { d: nucBlob, fill: "#f3eefb", stroke: "#7b1fa2", "stroke-width": 1.3, "stroke-dasharray": "5 4", opacity: 0.9 }));
    lb(537, 910, "Nucleoid", "#6a1b9a", "middle");
    // DNA 双链示意（团块内）
    let d1 = "", d2 = "";
    for (let i = 0; i <= 8; i++) {
      const x = 470 + i * 18, y1 = 975 + 7 * Math.sin(i * 1.1), y2 = 975 - 7 * Math.sin(i * 1.1);
      d1 += (i ? " L" : "M") + x + " " + y1.toFixed(1); d2 += (i ? " L" : "M") + x + " " + y2.toFixed(1);
    }
    B.appendChild(svgEl("path", { d: d1, fill: "none", stroke: "#7b1fa2", "stroke-width": 1.4, opacity: 0.65 }));
    B.appendChild(svgEl("path", { d: d2, fill: "none", stroke: "#9c6fc7", "stroke-width": 1.4, opacity: 0.65 }));

    // —— 鞭毛装置（底部·单根示意，结构基因点→档案；非代谢）+ 动态调控级联 ——
    _renderFlagella(B, lb);
    _startFlagAnim();

    _declashLabels(svg);
    // 批2 起 ic 总图内不再放「→分层图」跳转标签（遮挡内容）：去分层图走工具栏视图切换，
    // 分层图内的 🌐 chip / 衔接 chip 反向跳回 ic 仍保留。
   // 渲染后防碰撞：可点标签贪心微调（消 O₂/离子泵/壁链/扇形标签最后残余重叠）

    const _introHtml = "<b>E. coli metabolic overview</b>: a compartment-anatomy frame + flux-bearing pathway modules (schematic zoning, not histology). A Gram-negative rod — outer membrane (porins/LPS) · periplasm (peptidoglycan) · inner membrane (respiratory chain/ATP synthase/PTS) <b>wrapped around the entire cell</b>." +
      "Metabolites placed strictly by subcellular location: extracellular carbon source/O₂ → porins + PTS across the membranes into the cytosol → glycolysis/TCA (cytosol) → amino acids/nucleotides/fatty acids;" +
      "fermentation products are secreted across the membrane; peptidoglycan (UDP-GlcNAc → murA-F → D-Ala₂ → lipid I/II → MurJ flip) and LPS are assembled onto the envelope by flippases; nucleoid DNA sits inside the cytosol." +
      "<b>Key interactions</b>: ① <b>click the O₂ node at the top right</b> to toggle aerobic ↔ anaerobic (recomputed via pFBA): the Nuo I/Cyo respiratory chain on top falls to zero flux, ATP synthase <b>reverses and consumes ATP</b>, TCA collapses, fermentation surges; under anoxia, click the <b>NO₃⁻/TMAO</b> badge on the respiratory-chain row → anaerobic respiration, µ recovers (FNR regulation);" +
      "② <b>asd</b> · essential (the only source of ASA → Lys/Met/Thr and of wall mDAP); ③ the cell-wall assembly chain (murA-F + the D-Ala branch alr/ddlB · rich in antibiotic targets);" +
      "④ the amino-acid region <b>transamination network</b> (Glu = nitrogen hub; aspC/tyrB/ilvE hand nitrogen to each amino acid — edge width = real flux);" +
      "⑤ bottom-left <b>ion pumps</b> (K⁺/Mg²⁺/Pi/Fe³⁺/Na⁺); ⑥ amber enzyme names are lethal when knocked out (GEM ground truth, changes with carbon source/O₂ condition), hover for essentiality; ⑦ bottom: flagellum + dynamic regulation (rotation ∝ PMF). <b>Click an enzyme name to knock out that reaction step</b> and watch fluxes re-route (the perturbation panel knocks out a single gene; isozymes can compensate).";
    el("cp-minfo").innerHTML = _introHtml;
    IC_INTRO = _introHtml;   // 存介绍长文:复原/换条件回到无敲除态时回写(防旧 KO 摘要残留,见 loadCircuit)
  }

  let IC_INTRO = "";   // renderCircuit 写入的介绍长文:复原/换条件(KO 清空)后回写,防旧敲除摘要残留

  let _lcSeq = 0;   // F3(体检): 竞态守卫——快速连点 KO/换条件时,旧回包按序号丢弃
  // P4a 快照注记: 快照地板只含单 token KO bundle——组合敲除不求解不冒充(图保留 WT 通量+红 KO 标),
  // 如实注记;快照不含当前条件/敲除时同样注记且不空转重试(换条件/复原即自然重载)。
  function _snapT(key) { return (window.CMCORE && CMCORE.t) ? CMCORE.t(key) : key; }
  function _snapMultiKO() { return KO.size > 1 && window.CMCORE && CMCORE.snapState && CMCORE.snapState() === "snapshot"; }
  async function loadCircuit() {
    const seq = ++_lcSeq;
    const medium = el("cp-medium").value;
    const o2k = medium + "|" + COND.o2 + "|" + _eaNum();           // O₂ + 交替受体状态进缓存键
    const o2v = _o2Num(), eav = _eaNum();
    let base = null, d = null, failMsg = "";
    try {
      if (!BASE_IC[o2k]) BASE_IC[o2k] = await fetchMapGenes("", IC_RIDS, medium, o2v, eav);
      if (seq !== _lcSeq) return;                      // await 期间用户又发了新请求 → 本轮回包作废
      base = BASE_IC[o2k];
      d = (KO.size && !_snapMultiKO()) ? await fetchMapGenes([...KO].join(","), IC_RIDS, medium, o2v, eav) : base;
      if (seq !== _lcSeq) return;
    } catch (e) {
      // 求解忙/接口失败(F1 契约: api() throw): 保留当前显示,红字提示 + 5 秒自动重试——
      // 绝不静默回退 WT 通量冒充 KO 结果(F2),也不让 TypeError 杀死粒子/边样式。
      if (seq !== _lcSeq) return;
      const rawMsg = String((e && e.message) || e);
      if (rawMsg.indexOf("snapshot_unavailable") === 0) {   // P4a: 快照不含此条件/敲除 → 注记,不空转重试
        const mi = el("cp-minfo");
        if (mi) mi.innerHTML = '<span style="color:#b8860b">⚠ ' + esc(_snapT("ec.snapUnavail")) + "</span>";
        return;
      }
      const mi = el("cp-minfo");
      if (mi && !mi.dataset.busyNote) {
        mi.dataset.busyNote = "1";
        mi.innerHTML = '<span style="color:var(--error)">✕ solve failed (' + esc(String((e && e.message) || e)) +
          ') — keeping the current display; retrying automatically in 5 s.</span>';
      }
      setTimeout(() => { const m = el("cp-minfo"); if (m) delete m.dataset.busyNote; loadCircuit(); }, 5000);
      return;
    }
    if (!base || !base.fluxes || !d || !d.fluxes) {
      const mi = el("cp-minfo");
      if (mi && !mi.dataset.busyNote) {
        mi.dataset.busyNote = "1";
        mi.innerHTML = '<span style="color:#b8860b">the metabolic solve is busy; flux particles are missing — retrying in 5 s.</span>';
      }
      setTimeout(() => { const m = el("cp-minfo"); if (m) delete m.dataset.busyNote; loadCircuit(); }, 5000);
      return;
    }
    const F = d.fluxes || {}, BF = base.fluxes || {};
    _icPmf = Math.abs(F.ATPS4rpp || 0);                          // PMF 代理 → 鞭毛转速 + 粒子
    _lastIcF = F;                                                // 暂停恢复（animResume）从这份缓存重播通量粒子，不重解 LP
    const sty = (elNode, rid) => {
      if (!elNode) return;
      if (!elNode.dataset.bcls) elNode.dataset.bcls = elNode.getAttribute("class") || "edge";  // 记住 base class（edge / cp-ic-bus / cp-ic-rail）
      elNode.setAttribute("class", elNode.dataset.bcls);                                      // 复位状态类
      if (!rid || rid.startsWith("_ic")) {
        if (IC_ALIAS.has(rid)) { elNode.style.stroke = "#c2c9c4"; elNode.style.strokeWidth = "1"; elNode.style.opacity = "0.45"; elNode.removeAttribute("marker-end"); elNode.removeAttribute("marker-start"); }   // 同池分身：淡化·无箭头（不是流向，是同一个池）
        else { elNode.style.stroke = "#9aa6a0"; elNode.style.strokeWidth = "1.5"; elNode.style.opacity = ""; elNode.setAttribute("marker-end", "url(#cparrow)"); elNode.removeAttribute("marker-start"); }   // 结构连接（闭环/穿膜/外排）：可见灰 + 浅箭头标方向
        return;
      }
      if (KO.has(rid)) { elNode.classList.add("ko"); elNode.style.stroke = "var(--error)"; elNode.style.strokeWidth = "2.4px"; elNode.removeAttribute("marker-start"); elNode.setAttribute("marker-end", ""); return; }
      const f = F[rid]; if (f == null) return;
      const af = Math.abs(f);
      // 辅酶/磷脂带（cof/pl，dataset.sens）生理通量极小（10⁻⁴量级）但真实在跑：低阈值 + ×300 视觉标度，
      // 否则四舍五入后 <0.01 全被画成"关"（其余通路沿用 0.01 阈值）。
      const cof = elNode.dataset.sens === "cof";
      const sens = cof ? 0.000001 : 0.01, scale = cof ? 300 : 1;   // 2026-08-18: 5e-5→1e-6 让生物素链(1.8e-6)也显示为细线
      if (af < sens) { elNode.classList.add("off"); elNode.style.stroke = ""; elNode.style.strokeWidth = ""; elNode.removeAttribute("marker-start"); elNode.setAttribute("marker-end", ""); return; }
      const w0 = Math.abs(BF[rid] || 0);
      const up = af > w0 * 1.4 + sens, dn = af < w0 * 0.6 - sens;
      elNode.classList.add("cp-flow");
      elNode.style.stroke = up ? "#0d7a5f" : dn ? "#8a6d1a" : (elNode.dataset.base || "#2a7f62");
      elNode.style.strokeWidth = (1.5 + Math.min(5.5, (af * scale) / 3.4)) + "px";
      const rev = (FLIP_RXNS.has(rid) ? -f : f) < 0;   // ASPTA/GLUDy/SUCOAS 等 BiGG 反写：翻号
      elNode.setAttribute("marker-end", rev ? "" : "url(#cparrow)");
      elNode.setAttribute("marker-start", rev ? "url(#cparrow)" : "");
      elNode.style.animationDuration = Math.max(0.4, Math.min(3, 7 / Math.max(af * scale, 0.05))) + "s";
      elNode.style.animationDirection = rev ? "reverse" : "normal";
    };
    const _styleRid = (rid, base, sens) => {   // 一个 rid 可能对应多条边（THZPSN3×4/ALATA_L×2/GLNS×2/PDX5PS×2 共用反应）：给同 rid 的所有元素统一上色
      document.querySelectorAll('#cp-cellmap [data-rid="' + rid + '"]').forEach(n => {
        if (n.tagName === "text") return;      // 标签(.glabel/.cp-ic-comp)用 fill/CSS 管，不做通量 stroke（避免给白字描边）
        if (base) n.dataset.base = base;
        if (sens) n.dataset.sens = "cof";
        sty(n, rid);
      });
    };
    IC_EDGES.forEach(e => _styleRid(e.rid, IC_MODCOLOR[e.m] || "#2a7f62", e.m === "cof" || e.m === "pl"));
    IC_BUSES.forEach(b => _styleRid(b.rid, IC_MODCOLOR[b.a.split(".")[0]] || "#2a7f62", (b.a.split(".")[0]) === "cof" || (b.a.split(".")[0]) === "pl"));
    IC_RAILS.forEach(r => _styleRid(r.rid, null, false));
    IC_EA.forEach(r => _styleRid(r.rid, null, false));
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
    const eaTxt = { no3: "＋NO₃⁻ nitrate respiration", tmao: "＋TMAO respiration" }[COND.ea] || "";
    // 副行按受体分流（旧版 no3/tmao 共用「Nar/Tor 泵 H⁺」一句：tmao 态 Nar 未供料、Tor 周质反应不泵 H⁺，
    // 能量实来自 NADH 经 MQ 再氧化（ATPase 微正）——与同屏 Tor 盒「不泵 H⁺」自相矛盾；no3 版只提 Nar。
    const _eaSub = COND.ea === "no3" ? "Nar pumps 2H⁺ · ATP synthase back to positive "
      : COND.ea === "tmao" ? "Tor carries flux via the MQ pool · no H⁺ pumping · ATP synthase slightly positive " : "";
    if (_rb && _rm && _rs) {
      const air = COND.o2 === "air";
      _rb.setAttribute("fill", air ? "#2c5fa8" : eaTxt ? "#3a7ca5" : "#7a3b9c");
      _rb.setAttribute("stroke", air ? "#2c5fa8" : eaTxt ? "#3a7ca5" : "#7a3b9c");
      _rm.setAttribute("fill", air ? "#2c5fa8" : eaTxt ? "#3a7ca5" : "#7a3b9c");
      _rm.textContent = air ? "aerobic respiration · respiratory chain dominant" : (eaTxt ? "anaerobic " + eaTxt : "Anaerobic fermentation · respiratory-chain flux at zero");
      const atpF = F.ATPS4rpp || 0;
      _rs.textContent = air ? "O₂→Cyo bo3 oxidation · ATP synthase forward +" + atpF.toFixed(0) + " producing ATP"
        : _eaSub ? _eaSub + atpF.toFixed(0)
        : "ATP synthase reversed " + atpF.toFixed(0) + " consuming ATP to preserve PMF · fermentation surges";
    }
    IC_EA.forEach(c => {   // 交替受体徽标：供应中=亮粗，否则灰淡（视觉即状态）
      const b = el("ic_eab_" + c.ea); if (!b) return;
      const on = _eaNum() === c.ea;
      b.setAttribute("fill", on ? c.col : "#6d7873");
      b.setAttribute("opacity", on ? 1 : 0.5);
      b.setAttribute("font-size", on ? 11 : 9.5);
    });
    // MQ 甲萘醌池承运灯：电子真走 MQ 池（NADH17pp→mql8→Tor / NO3R2pp）→ 馈线点亮+MQH₂ 加粗。
    // 有氧/无氧发酵=熄灭（诚实）；合成步恒 0 不冒充——活的是"承运"（催化池无净耗，见辅酶带 cof.MQ 注）。
    { const mqOn = Math.abs(F.NADH17pp || 0) > 0.01 || Math.abs(F.NO3R2pp || 0) > 0.01 || Math.abs(F.TMAOR1pp || 0) > 0.01;
      const qf = el("ic_qfeed_mq"), mh = el("cp-icmqh2");
      if (qf) { qf.setAttribute("stroke", mqOn ? "#5a8f3a" : "#3a7ca5"); qf.setAttribute("stroke-width", mqOn ? 2.2 : 1.1);
                qf.setAttribute("opacity", mqOn ? 0.95 : 0.45); qf.setAttribute("stroke-dasharray", mqOn ? "none" : "3 3"); }
      if (mh) { mh.setAttribute("fill", mqOn ? "#2a7f62" : "#5a8f3a"); mh.setAttribute("font-weight", mqOn ? 800 : 400); mh.setAttribute("font-size", mqOn ? 10.5 : 9); }
    }

    updateGrowth(d, base);
    if (_snapMultiKO()) { const mi = el("cp-minfo"); if (mi) mi.innerHTML += '<br><span style="color:#b8860b">⚠ ' + esc(_snapT("ec.snapKoMulti")) + "</span>"; }   // P4a: 组合敲除快照不求解,如实注记
    renderKpis(d, base, IC_KPIS);
    const items = IC_EDGES.filter(e => e.g).map(e => ({ g: e.g, k: e.rid, name: (_icDesc(e.g) || [])[0] }))
      .concat(IC_BUSES.filter(b => b.g).map(b => ({ g: b.g, k: b.rid, name: (_icDesc(b.g) || [])[0] })))
      .concat(IC_RAILS.filter(r => r.g).map(r => ({ g: r.g, k: r.rid, name: (_icDesc(r.g) || [])[0] })))
      .concat(IC_EA.filter(r => r.g).map(r => ({ g: r.g, k: r.rid, name: (_icDesc(r.g) || [])[0] })));
    el("cp-mapstats").innerHTML = renderFluxStats(items, d, base);
    _syncIcParticles(d);
    _refreshEssLabels();
    { const m = el("cp-minfo");   // 复原/换条件后 KO 已清 → 回写介绍长文,否则上一轮「已敲(N)」摘要残留、与 WT 图/KPI 自相矛盾
      if (m && !KO.size && !_lastAct() && IC_INTRO) m.innerHTML = IC_INTRO; }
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
    // 结构总线/穿膜通道（g+_ic* 令牌）点击原为假敲除：_ic 令牌后端解析不了，摘要却输出「生长几乎不变」的
    // 确定性结论。改用该基因的反应级 rid 进 KO（ptsG→GLCptspp，与紫标 _isEss 同一映射）；无反应级映射
    // 回退基因符号（基因级语义，同工酶可补偿）。DOM 状态仍按原令牌切换——图元上的 data-rid 是结构令牌。
    // opts.defer=URL 恢复批量回填：只改内存/DOM 不触发求解，调用方末尾统一 loadCircuit（省 N-1 次 LP）。
    let koTok = rid, ridTok = rid.startsWith("_ic") ? null : rid;   // ridTok=反应级令牌（摘要措辞用）
    if (rid.startsWith("_ic")) {
      const src = [...IC_EDGES, ...IC_BUSES, ...IC_RAILS, ...IC_EA].find(x => x.rid === rid);
      if (src && src.g && _G2RID[src.g]) { koTok = _G2RID[src.g]; ridTok = koTok; }
      else if (src && src.g) koTok = src.g;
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
    const add = (rid, getEl, cof) => {
      if (!rid || rid.startsWith("_ic")) return;
      if (KO.has(rid)) return;
      const f = F[rid]; if (f == null) return;
      const af0 = Math.abs(f);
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
    IC_EDGES.forEach(e => add(e.rid, () => el("ic_e_" + e.rid + (e.g ? "_" + e.g : "")), e.m === "cof" || e.m === "pl"));
    IC_BUSES.forEach(b => add(b.rid, () => el("ic_b_" + b.rid + (b.g ? "_" + b.g : "")), (b.a.split(".")[0]) === "cof" || (b.a.split(".")[0]) === "pl"));
    IC_RAILS.forEach(r => add(r.rid, () => el("ic_rail_" + r.rid)));
    IC_EA.forEach(r => add(r.rid, () => el("ic_rail_" + r.rid)));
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
    const air = COND.o2 === "air", no3 = _eaNum() === "no3", tmao = _eaNum() === "tmao";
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
    if (no3 && Math.abs(F.NO3R1pp || 0) > 0.01 && !KO.has("NO3R1pp")) {
      _chem("ic_etr_nadh", "#c0392b", 1, 0.010);                     // 无氧+NO₃⁻:e⁻ 仍从 NADH 出发
      _chem("ic_hp_nar", "#b8860b", 2, 0.012);                       // Nar 泵 2H⁺
    }
    if (tmao && Math.abs(F.TMAOR1pp || 0) > 0.01 && !KO.has("TMAOR1pp")) _chem("ic_etr_nadh", "#c0392b", 1, 0.008);  // Tor:周质反应·不泵 H⁺(无 H⁺ 粒子=诚实)
    if (Math.abs(F.TMAOR1pp || 0) > 0.01 && !KO.has("TMAOR1pp")) _chem("ic_qfeed_mq", "#5a8f3a", 2, 0.007, false, true);   // MQ 池承运电子：NADH17pp→mql8→Tor（真通量门控；空心圈=醌池粒子形制）
    // 离子泵沿轨粒子：泵色小点沿穿膜弧流动，速率/数量 ∝ |EX 通量|；EX<0(摄取)正向、>0(分泌)反向。
    // Pi(-0.85)最活跃 3 粒、K⁺(-0.17)2 粒、Mg²⁺/Ca²⁺(~1e-3)细流 1 粒；Fe³⁺/Na⁺(air 0)不生成=诚实熄灭。
    IC_ION.forEach(o => {
      const f = F[o.rid], af = f == null ? 0 : Math.abs(f);
      if (af < 0.0008) return;
      _chem("ic_ion_" + o.rid, o.col, af > 0.3 ? 3 : af > 0.05 ? 2 : 1, (0.004 + Math.min(0.012, af * 0.014)) * (af > 0.3 ? 1.6 : 1), f > 0);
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
  // /map 文字版：取 base + KO 两次通量，算 Δ，列 top 重排（不画图，给数字 + 解读）。
  // 反应集 = 全细胞代谢总图（ic 视图）的边（IC_EDGES + IC_BUSES），与图上点酶名敲除一致。
  async function mapRunSlash(a) {
    const medium = "M9_glucose";
    try {
      const br = await api("/api/map?ko=&genes=" + enc(IC_RIDS.join(",")) + "&medium=" + medium);
      const base = (br && br.ok !== false && br.data) ? br.data : null;  // 基线拿不到也能降级（只显示绝对通量）
      const dr = await api("/api/map?ko=" + enc(a.raw) + "&genes=" + enc(IC_RIDS.join(",")) + "&medium=" + medium);
      const d = dr && dr.data;
      if (!d) return { ok: false, error: (dr && dr.error) || "No result" };
      return { ok: true, label: "Perturbation · knocking out " + a.raw + "(flux summary)", html: renderMapText(d, base, a.raw) + jumpBtn("map", a.raw) };
    } catch (e) { return { ok: false, error: "Request failed: " + String(e) }; }
  }
  function renderMapText(d, base, ko) {
    const hasBase = base && base.fluxes;
    const bg = (hasBase && base.growth) || 0;
    const pc = bg > 0 ? Math.round(Math.max(0, Math.min(1, d.growth / bg)) * 100) : null;
    const movers = [];
    for (const e of [...IC_EDGES, ...IC_BUSES]) {
      if (!e.g) continue;
      const kf = Math.abs(d.fluxes[e.rid] || 0);
      const bf = hasBase ? Math.abs(base.fluxes[e.rid] || 0) : 0;
      if (bf < 0.05 && kf < 0.05) continue;            // 两边都没通量，跳过
      movers.push({ g: e.g, bf, kf, delta: kf - bf });
    }
    movers.sort((x, y) => hasBase ? Math.abs(y.delta) - Math.abs(x.delta) : y.kf - x.kf);
    const enz = g => { const dd = _icDesc(g); return dd ? dd[0] : ""; };
    const rows = movers.slice(0, 6).map(x => {
      let tag;
      if (!hasBase) tag = x.kf < 0.05 ? ' <b style="color:var(--error)">✕</b>' : "";
      else if (x.kf < 0.05) tag = ' <b style="color:var(--error)">interrupted</b>';
      else if (x.delta > 0.3) tag = ' <span style="color:#0d7a5f">↑</span>';
      else if (x.delta < -0.3) tag = ' <span style="color:#8a6d1a">↓</span>';
      else tag = "";
      const fluxTxt = hasBase ? (num(x.bf) + " → " + num(x.kf)) : num(x.kf);
      return '<div class="v" style="font-size:.88rem">▸ <b>' + esc(x.g) + '</b> · ' + esc(enz(x.g)) + "　" + fluxTxt + tag + '</div>';
    }).join("");
    const verdict = d.dead ?'<b style="color:var(--error)">lethal</b>'
      : pc == null ? 'growth ' + num(d.growth)
      : pc >= 97 ? '<b>Growth is essentially unchanged</b> (bypass/isozyme compensation)'
      : 'growth ' + num(d.growth) + ' (' + pc + '% of wild type)';
    let h = '<div class="cp-card"><div class="gh">Perturbation · knocking out ' + esc(ko) + ' <small>M9 glucose · flux summary</small></div>';
    h += '<div style="font-size:1rem;font-weight:600;margin:6px 0">' + verdict + '</div>';
    h += '<div class="k">' + (hasBase ? 'top rerouted fluxes' : 'main fluxes') + '</div>' + (rows || '<div class="cp-muted">No notable flux.</div>');
    h += '<div class="cp-muted">↑ iML1515 pFBA recomputation;' + (hasBase ? 'numbers are absolute fluxes; arrows show the change relative to wild type.' : 'numbers are absolute fluxes (wild-type baseline unavailable).') + '</div></div>';
    return h;
  }

  // ---- 注册进视图表（核心 setview/reset/reloadView 经此分发；行为与拆分前逐分支等价）----
  const ICVIEW = {
    render: renderCircuit,        // load 由核心 setview 两段式统一调
    load: loadCircuit,
    reload: loadCircuit,
    stop: function () { _clearIcParticles(); _stopFlagAnim(); _stopIonField(); },   // 离开 ic：停粒子/鞭毛/离子场
    resume: function () {   // mode 切走/页面隐藏暂停后续画：鞭毛/离子场直接重启，通量粒子从上次回包重播（不重解 LP）
      if (!el("cp-icflag-fil")) return;   // 图还没建（render 未跑过）：没有可续画的循环，空 rAF 空转要防
      _startFlagAnim(); _startIonField();
      if (!_icRAF && _lastIcF && Object.keys(_lastIcF).length) _syncIcParticles({ fluxes: _lastIcF });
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
    // 乙酸 tile 直绑 EX_ac_e 单键（EX 在 IC_RIDS 内）：旧 pick ["ACKr","PTAr",…] 走 _kpiPick 首个非零，
    // 葡萄糖态无分泌时落空续取 ACKr≈0.51 的循环通量冒充「溢流」；EX_ac_e=0 时如实显示 0.00。
    { l: med => med === "M9_acetate" ? "Acetate assimilation" : "Acetate overflow", pick: ["EX_ac_e"],
      more: med => med === "M9_acetate" ? "negative EX_ac_e = acetate uptake → acetyl-CoA (reverse acetate uptake · carbon inflow)" : "EX_ac_e = net acetate secretion flux (0 = no overflow); with no secretion, ackA/pta runs the ACK/PTA futile cycle — cycle flux is not secretion, see the enzyme card", gene: ["ackA", "pta"] },
    { l: "PPP zwf", pick: ["G6PDH2r", "zwf"], more: "G6PDH2r = pentose-phosphate pathway · NADPH source", gene: "zwf" }
  ];
  window.CPVIEWS.ic = ICVIEW;
  // 核心导出面的补挂（原 compute.js return 中的四个入口，实现随 ic 搬移）
  window.CP.regulator = regulator; window.CP.abxMap = abxMap;   // toggleO2/toggleEA 归核心（全局条件）
  window.CPX.IC_RIDS = IC_RIDS; window.CPX.toggleIC = toggleIC; window.CPX.mapRunSlash = mapRunSlash;
  window.CPX.IC_NODES = IC_NODES;   // 分层图互跳：zone 包围盒闪框要算 ic 节点坐标
})();
