/* sal_core.js — /sal/lab 细胞图核心 + 共享层（W3,2026-08-31）。
 * 自 E. coli compute.js 重写（新文件,非裁剪——compute.js 六成是 chat/slash/drug/tumor/design
 * 等无 sal 对应的机器,新文件才可逐行审）。仅保留细胞图基建：
 *   window.SCPVIEWS  视图注册表（plain assignment;协议 {render,load,reload,reset,stop,toggle,onMedium}）
 *   window.SCPX      视图文件取用的共享件（sal_map/sal_spi/sal_flag 经此解构）
 *   window.SCP       页面 onclick 入口（setview/reset/toggleO2/toggleEA/koList）
 * 与 E. coli 的差异：无 chat/slash/regulator/abx/drugtargets/tumor/design/dfba/evolve、
 * 无 wholecell lens（/sal 无 placement JSON）→ _lensTip 换成 _esmTip（懒加载 /sal/api/esm，
 * W2 探针 + DEG 共识真值）；鞭毛/SPI 结构基因点击 → jumpEsm（跳 ESM 卡,STM_v1_0 无毒力基因,
 * GEM KO 无意义）。API 一律 /sal/api/* 前缀。
 * 公共工具单源 = cellmap_core.js（两树逐字节复制，改单侧即红——tests/test_cellmap_core.py）。 */
(function () {
  "use strict";

  // 公共工具单源=cellmap_core.js——本文件不再持有这批定义，SCPX 导出面（同名引用）不变
  const { el, NS, svgEl, esc, num, api, apiURL, apiFetch, probeBackend, t, applyI18n, i18nBoot,
          _fabs, _kpiPick, hashEncode, _placeTip,
          tipRect, _mkDefs, _orthoPath, _curveBus, _fanBow, _fanBowPt } = window.CMCORE;

  // ★ 通量符号翻转表：BiGG 书写方向 = 降解/逆生化、而图按"生化合成正向"画箭头的反应。
  // 几何画向继承自 E. coli ic_map（FLIP 由"画向 vs BiGG 书写方向"决定,不随物种变）→ 集合原样继承；
  // STM 逐 rid 的 pFBA 符号差异由渲染处 (FLIP?-1:1)*f 的 marker 自动翻转兜底
  // （salmonella/verify_map_transfer.py (E) 节为定量复核；SCV 新带 17 边实测符号全正,无需新增）。
  // W11 摘出 ACALD：E. coli 图没画它（集合里的遗留项）；sal 图新边画的是 BiGG 正向
  // (ferm.Acald→ferm.AcCoA,乙醇胺分解向)——保留会把正向通量显示成反向。
  const FLIP_RXNS = new Set(["ASPTA","GLUDy","SUCOAS","ALATA_L","ASAD","ILETA","RPI","ACKr","AGPR","AIRC3","IMPC","IPPMIa","ORPT","PGAMT",
    "PGK","PGM","PGMT","LDH_D","ALCD2x",
    "ACOTA","VALTA","KARA1","DHORTS",
    "OHPBAT"]);

  // 基因/代谢物 tooltip 中文表（E. coli DESC 的超集保留——sal_map 的 IC_DESC 会按基因覆盖/补全）
  const DESC = {
    pgi:["phosphoglucose isomerase","G6P ⇌ F6P","glycolysis step 2; if knocked out, carbon can reroute through the pentose-phosphate pathway"], pfkA:["phosphofructokinase","F6P → FBP","glycolysis's key rate-limiting, irreversible commitment step"], fbaA:["fructose-bisphosphate aldolase","FBP → G3P + DHAP","splits the 6-carbon sugar into two 3-carbon sugars"], tpiA:["triosephosphate isomerase","DHAP ⇌ G3P","lets both 3-carbon sugars enter downstream energy production"], gapA:["glyceraldehyde-3-phosphate dehydrogenase","G3P → 1,3-BPG","glycolysis's key and almost sole ATP/NADH-yielding step"], pgk:["phosphoglycerate kinase","1,3-BPG → 3PG","glycolysis's first ATP"], eno:["enolase","2PG → PEP","glycolysis's second-to-last step"], pykF:["pyruvate kinase","PEP → pyruvate","yields ATP; a pps bypass can route around it"], zwf:["glucose-6-phosphate dehydrogenase","G6P → 6PG","entry of the pentose-phosphate pathway; produces NADPH"], gltA:["citrate synthase","acetyl-CoA + OAA → citrate","first step of the TCA cycle"], icd:["isocitrate dehydrogenase","isocitrate → α-ketoglutarate","TCA; produces NADPH"], fumA:["fumarase","fumarate → malate","TCA"], mdh:["malate dehydrogenase","malate → OAA","TCA; regenerates oxaloacetate"], ppc:["phosphoenolpyruvate carboxylase","PEP → OAA","anaplerotic reaction; replenishes TCA intermediates"], glmS:["glutamine-F6P aminotransferase","F6P → glucosamine-6-P","diverts sugar into the amino-sugar precursors of the cell wall and LPS"], murA:["UDP-GlcNAc enolpyruvyl transferase","→ peptidoglycan precursor","step 1 of cell-wall synthesis (the fosfomycin target)"], murE:["UDP-MurNAc-tripeptide synthetase","peptidoglycan stem elongation","cell-wall synthesis"], lpxC:["lipid A deacetylase","→ lipid A","committed step of outer-membrane LPS synthesis; an antimicrobial drug target"], kdsA:["KDO-8-phosphate synthase","→ KDO","the LPS core oligosaccharide"], fabD:["malonyl-CoA-ACP transacylase","malonyl-CoA → malonyl-ACP","fatty-acid synthesis, feeding membrane phospholipids"], fabB:["β-ketoacyl-ACP synthase I","fatty-acid chain elongation","membrane fatty-acid synthesis"], prs:["PRPP synthetase","ribose-5-P → PRPP","the shared starting point of nucleotide synthesis"], purF:["glutamine PRPP amidotransferase","PRPP → purine precursor","committed step of purine synthesis"], pyrB:["aspartate transcarbamylase","aspartate → pyrimidine precursor","committed step of pyrimidine synthesis"],
    edd:["6-phosphogluconate dehydratase","6PG → KDPG","ED pathway: an alternative sugar-degradation entry (bacteria-specific)"], eda:["KDPG aldolase","KDPG → G3P + pyruvate","ED pathway: yields a 3-carbon sugar plus pyruvate directly"],
    aceA:["isocitrate lyase","isocitrate → glyoxylate + succinate","glyoxylate shunt: lets the cell grow on acetate/fatty acids (bypassing TCA decarboxylation) · STM measured: the whole branch is activated on acetate/C₂ sources, ICL 4.63 / MALS 4.65; on glucose + air ICL = 0 and MALS = 0.024, a near-zero trickle"], aceB:["malate synthase","glyoxylate + acetyl-CoA → malate","second step of the glyoxylate shunt; replenishes TCA · STM measured: the whole branch is activated on acetate/C₂ sources, ICL 4.63 / MALS 4.65; on glucose + air ICL = 0 and MALS = 0.024, a near-zero trickle"],
    pta:["phosphotransacetylase","acetyl-CoA ⇌ acetyl phosphate","reversible: under glucose it runs with the overflow toward acetate secretion; on acetate as carbon source it runs backwards to assimilate"], ackA:["acetate kinase","acetyl phosphate ⇌ acetate","reversible; during overflow AcP→Ac yields ATP"], ldhA:["lactate dehydrogenase","pyruvate + NADH → lactate","ferments lactate anaerobically and regenerates NAD⁺"], pflB:["pyruvate formate-lyase","pyruvate → formate + acetyl-CoA","cleaves pyruvate under anoxia (inactivated by O₂)"], adhE:["acetaldehyde/ethanol dehydrogenase","acetyl-CoA → ethanol","ferments ethanol and regenerates NAD⁺"],
    atpA:["F1F0 ATP synthase α subunit","ADP + Pi + H⁺ → ATP","makes ATP from the proton-motive force (inner membrane; the cell's main energy source) · STM measured: forward +37 on air; reversed to -1.6 under anoxia, hydrolyzing ATP to pump H⁺ and preserve PMF"], gdhA:["glutamate dehydrogenase","α-ketoglutarate + NH₃ → glutamate","nitrogen-assimilation hub"], aspC:["aspartate transaminase","OAA → aspartate","precursor of the aspartate-family amino acids"],
    glnA:["glutamine synthetase","Glu + NH₃ → Gln","the center of nitrogen assimilation"], asnA:["asparagine synthetase","Asp + NH₃ → Asn","asparagine synthesis (asnB isozyme)"], thrA:["aspartate kinase I (bifunctional)","Asp → aspartyl phosphate → Thr","committed step of threonine synthesis"], ilvA:["threonine dehydratase","Thr → Ile","entry point of isoleucine synthesis"], dapA:["dihydrodipicolinate synthase","aspartate semialdehyde → DHDP","committed step of lysine synthesis (bacteria-specific DAP pathway · antimicrobial target)"], metA:["homoserine succinyltransferase","Asp → homoserine → Met","committed step of methionine synthesis"],
    aroG:["DAHP synthase","PEP + E4P → DAHP","committed step of the shikimate/aromatic-amino-acid route (antimicrobial/herbicide target)"], pheA:["chorismate mutase","chorismate → Phe","phenylalanine synthesis"], tyrA:["prephenate dehydrogenase","chorismate → Tyr","tyrosine synthesis"], trpE:["anthranilate synthase","chorismate → Trp","committed step of tryptophan synthesis"] };
  const MDESC = { Glc:"glucose · carbon source, starting point of glycolysis", G6P:"G6P glucose-6-phosphate · branch point of glycolysis vs the pentose-phosphate pathway", F6P:"F6P fructose-6-phosphate", FBP:"FBP fructose-1,6-bisphosphate", G3P:"G3P glyceraldehyde-3-phosphate · 3-carbon sugar", PEP:"PEP phosphoenolpyruvate · high-energy intermediate", Pyr:"pyruvate · end of glycolysis, feeds TCA/fermentation", AcCoA:"acetyl-CoA · enters the TCA cycle and feeds fatty-acid synthesis", OAA:"OAA oxaloacetate · TCA node", Cit:"citrate", ICit:"isocitrate", aKG:"αKG α-ketoglutarate · glutamate precursor", ScCoA:"succinyl-CoA", Mal:"malate", R5P:"ribose-5-phosphate · sugar backbone of nucleic acids", PRPP:"PRPP · shared starting point of purine and pyrimidine synthesis", GlcN6P:"glucosamine-6-P · amino-sugar precursor of the cell wall and LPS", UDPNAG:"UDP-GlcNAc · key branch point: peptidoglycan wall vs outer-membrane LPS", Wall:"peptidoglycan · bulk of the cell wall (β-lactam target)", LPS:"LPS lipopolysaccharide · outer-membrane outer leaflet, endotoxin", FA:"fatty acids · hydrophobic tails of membrane phospholipids", PUR:"purines · A/G → DNA/RNA/ATP", PYR:"pyrimidines · C/T/U → DNA/RNA", DNA:"DNA / RNA · genetic material",
    KDPG:"KDPG · ED pathway intermediate", Glyox:"glyoxylate · glyoxylate-shunt intermediate (C₂ unit)", Succ:"succinate · TCA/glyoxylate-shunt product",
    Ac:"acetate · overflow metabolism secreted into the medium (at high growth rate)", Lac:"lactate · mixed-acid fermentation product", EtOH:"ethanol · fermentation product", For:"formate · PFL cleavage product (→ H₂+CO₂)",
    Acald:"acetaldehyde · cleavage product of ethanolamine (eut) / fermentation hub intermediate", Etha:"ethanolamine · hydrolysis product of intestinal phospholipids; a B12-dependent luminal carbon/nitrogen source for Salmonella",
    NADH:"NADH · reducing power; oxidized by the respiratory chain to drive the proton-motive force", ATP:"ATP · energy currency",
    Glu:"glutamate · nitrogen-metabolism hub, nitrogen donor for most amino acids", Asp:"aspartate · precursor of the aspartate family and of aromatic amino acids" };

  // 代谢物语义分类 + 碳源键（7 培养基；maltose/galactose/etha 无 ic 节点后缀的共享核心名 → etha 光晕挂 gut.Etha）
  const CSRC = { M9_glucose: "Glc", M9_acetate: "Ac", M9_succinate: "Succ", M9_glycerol: "G3P", M9_maltose: "Mal", M9_galactose: "Gal", M9_etha: "Etha" };
  const CSRC_NAME = { M9_glucose: "glucose", M9_acetate: "acetate", M9_succinate: "Succinate", M9_glycerol: "Glycerol (→G3P)", M9_maltose: "Maltose", M9_galactose: "galactose", M9_etha: "Ethanolamine (B12-dependent)" };
  const BIOMASS = new Set(["G6P", "F6P", "FBP", "G3P", "DHAP", "3PG", "TPG", "PEP", "Pyr", "AcCoA", "OAA", "Cit", "aKG", "ScCoA", "Mal", "R5P", "Ru5P", "E4P", "S7P", "PRPP", "PRA", "IMP", "Glu", "Asp", "GlcN6P", "UDPNAG", "FA", "PUR", "PYR", "DNA"]);
  const BYPROD = new Set(["Ac", "Lac", "EtOH", "For", "Succ", "Glyox", "ActP"]);
  function nodeClass(k, medium) {
    if (CSRC[medium] === k) return "csrc";
    if (BYPROD.has(k)) return "byprod";
    if (BIOMASS.has(k)) return "biomass";
    return null;
  }

  const DEFAULT_KPIS = [
    { l: "µ growth", g: true, more: "Specific growth rate 1/h (pFBA objective)" },
    { l: "Glycolysis flux (gapA)", pick: ["gapA", "GAPD"], more: "gapA/GAPD flux = total downstream sugar-carbon flux" },
    { l: "TCA gltA", pick: ["gltA", "CS"], more: "Citrate synthase = TCA entry flux" },
    { l: "ATP synthase", pick: ["atpA", "ATPS4rpp"], more: "ATPS4rpp = oxidative phosphorylation ATP yield" },
    { l: med => med === "M9_acetate" ? "Acetate assimilation" : "Acetate overflow", pick: ["ackA", "pta", "ACKr", "PTAr"],
      more: "ackA/pta acetate metabolism (direction flips with the carbon source)" },
    { l: "PPP zwf", pick: ["zwf", "G6PDH2r"], more: "G6PDH2r = pentose-phosphate pathway · NADPH source" }
  ];

  // ---- 「敲除该反应步→致死」的 GEM 真值（build_sal_ic_essential.py 预计算,48 条件·W11）----
  // 与 /sal/api/map 点击 KO 走同一条 map_state 求解路径 → 预计算值=点击值。键 = medium|o2[|ea]。
  // ★沙门故事线（实测 2026-08-31 / W8 2026-09-09 / W10 2026-09-11 / W11 2026-09-14）：
  //   maltose/galactose+无氧仍可发酵生长（肠道糖!）；
  //   acetate/succinate+无氧死（C2/C4 氧化还原鸿沟）、+NO₃⁻ 救活、+TMAO 不行、+S₄O₆²⁻(tet) succinate 亦救活；
  //   GLU5K(proB) 在 STM 非致死（旁路=AGPR→NACODA(argE)→P5CR；两模型都无「鸟氨酸→P5C」
  //   反应——差异是 STM_v1_0 带 NACODA 而 iML1515 缺,模型反应集差异非菌株生物学;
  //   iML1515 缺 NACODA → E. coli proB 假必需,必需标慎读。2026-11-25 体检 BIO-2）。
  //   M9_SCV=压力版（tet 受体+宿主铁禁运+痕量 Fe³⁺+限 Mg²⁺）：EX_fe3_e 与 SALCHS4abcpp(iroC)
  //   变必需——铁载体循环成为唯一铁路（毒力文献一致）;W9 B12 补丁后 µ=0.233,B12 摄取/回收支
  //   点亮但 KO 非致死（糖仍在,失 12-PD 臂仅 ~-10%;de novo 补位见 IC_DESC/refs README）。
  //   W10 第四无氧臂 Dms(DMSO 呼吸):曾误记「DMSOR1/2 STM 缺」=按 dms 基因标签搜索的假阴性,
  //   DMSOR1pp/2pp(dmsABC·STM0964-66)+EX_dmso_e 一直在;µ 0.052→0.161(=TMAO 档),DMQ 型。
  //   W11 乙醇胺臂 eut(第四次假阴性更正):「eut 全模型家族缺」同系按基因名搜索的假阴性,
  //   ETHAtex/ETHAt2pp(eutH)/ETHAAL(eutBC) 一直在;M9_etha(肠道磷脂水解·B12 依赖):
  //   有氧 µ=0.32、无氧死,+NO₃⁻ 0.206/+S₄O₆²⁻ 0.060 救活,TMAO/DMSO 不救;
  //   etha 下 CBLAT/CBL2RED(B12 周转)与 ICL(C2 源乙醛酸支)变必需——B12 补丁的表型兑现。
  // 数据 = salmonella/static/sal_gen_lethal.js(build_sal_ic_essential.py 直写,勿在此手改);
  // 这里只做 Set 包装(null=该条件下细胞不可生长,敲除无意义)。
  const LETHAL_RIDS = {};
  (window.SAL_GEN && window.SAL_GEN.LETHAL_RIDS
    ? Object.entries(window.SAL_GEN.LETHAL_RIDS)
    : (console.error("sal_gen_lethal.js missing — run salmonella/build_sal_ic_essential.py to generate /sal/static/sal_gen_lethal.js"), []))
    .forEach(([k, v]) => { LETHAL_RIDS[k] = v == null ? null : new Set(v); });

  const _G2RID = {};   // 基因名/复合体名 → 反应 id（sal_map/sal_flag/sal_spi 原地填充）
  const _RID2G = {};   // 反应 id → 基因名（KO 摘要把 rid 翻回人话酶名）

  function _condKey() {
    let med = "M9_glucose";
    const sel = el("cp-medium");
    if (sel && sel.value) med = sel.value;
    return med + "|" + COND.o2 + (COND.o2 === "anoxic" && COND.ea ? "|" + COND.ea : "");
  }
  function _condName() {
    const k = _condKey().split("|");
    const ea = k[2] === "no3" ? "+NO₃⁻" : k[2] === "tmao" ? "+TMAO" : k[2] === "tet" ? "+S₄O₆²⁻" : k[2] === "dmso" ? "+DMSO" : "";   // W11: tet/dmso 徽标名此前漏标
    return (CSRC_NAME[k[0]] || k[0]) + "·" + (k[1] === "anoxic" ? "anaerobic" : "aerobic") + ea;
  }
  function _isEss(g) {
    const rid = _G2RID[g];
    const s = LETHAL_RIDS[_condKey()];
    return !!(rid && s && s.has && s.has(rid));
  }
  function _refreshEssLabels() {
    // KO 标记与 KO 集单源重刷:此前只有点击路径(toggleIC)给元素加 .ko,而每次重解/切视图回来
    // 都会重建或复位 class(loadCircuit 的 sty 复位边、重建标签)——红边配黑标读作「未敲」。
    // KO 集存令牌(反应级 rid 或基因级回退):data-rid 同名命中 rid 令牌;标签文本命中基因令牌;
    // _G2RID 兜底「结构令牌点击→映射 rid 入集」的标签。每次重刷后 KO 视觉恒与 KO 集一致。
    document.querySelectorAll("#cp-cellmap [data-rid]").forEach(t => {
      t.classList.toggle("ko", KO.has(t.getAttribute("data-rid") || ""));
    });
    document.querySelectorAll("#cp-cellmap .glabel").forEach(t => {
      const g = t.textContent, rid = t.getAttribute("data-rid") || "";
      if (KO.has(rid) || KO.has(g) || (_G2RID[g] && KO.has(_G2RID[g]))) { t.classList.add("ko"); return; }
      t.classList.toggle("ess", _isEss(g));
    });
  }

  // ---- _esmTip（E. coli _lensTip 的 /sal 替身）：GEM 真值主行 + 懒加载 W2 ESM 卡 ----
  // 无 placement JSON（LT2 无 UniProt 定位/AF/STRING 预计算）——ESM p / DEG 共识屏数 / GEM rich-SGD
  // 真值按需查 /sal/api/esm（4439 嵌入覆盖含 SPI/鞭毛毒力基因——对 GEM 盲基因尤其有价值）。
  const _esmCache = new Map();        // gene → data | false(无数据) | "pending"
  let _openTipGene = null;
  function _esmTip(g, ridOv) {
    _openTipGene = g;
    const parts = [];
    const cond = LETHAL_RIDS[_condKey()];
    const rid = ridOv || _G2RID[g];
    const ess = !!(rid && cond && cond.has && cond.has(rid));
    parts.push(cond === null ? '<span style="color:#c0392b">⚠ ' + esc(_condName()) + ': the cell cannot grow (knockout is meaningless)</span>'
              : ess ? '<span style="color:#d97706">essential (' + esc(_condName()) + 'knockout is lethal under this condition)</span>'
              : 'non-essential (' + esc(_condName()) + 'knockout is viable under this condition)');
    const E = _esmCache.get(g);
    if (E === undefined) {
      _esmCache.set(g, "pending");
      api("/sal/api/esm?gene=" + encodeURIComponent(g)).then(j => {
        const d = (j && j.ok !== false && j.data) ? j.data : false;
        _esmCache.set(g, d);
        if (_openTipGene === g && d) {   // tooltip 还停在这个基因上 → 原地补渲染
          const tipEl = el("cp-tip");
          if (tipEl && tipEl.style.display === "block") tipEl.innerHTML = _esmTipHtml(g, ridOv);
        }
      }).catch(() => _esmCache.set(g, false));
    }
    if (E && E.available !== false && E.essential_prob != null) {
      parts.push("ESM p=" + num(E.essential_prob, 2) + (E.call ? " (" + esc(E.call) + ")" : ""));
      if ((ess && E.call === "non-essential") || (!ess && E.call === "essential"))
        parts.push('<span style="color:#8a6d1a">the two evidences disagree · the GEM stoichiometry prevails</span>');   // asd 型:GEM 必需 × ESM 探针 non-essential
      if (E.model_note) parts.push('<span style="color:#8a6d3b">Model boundary: ' + esc(E.model_note) + "</span>");   // F7-04: msbB 型假必需诚实注记(数据层 model_notes.py)
      if (E.n_screens != null && E.n_screens > 0) parts.push("DEG consensus " + E.n_screens + " screens");
      if (E.gem_rich != null) parts.push("GEM rich-medium single deletion (SGD)" + (E.gem_rich ? "Lethal" : "viable"));
    } else if (E === "pending") {
      parts.push('<span style="color:#8a958f">Querying the ESM probe…</span>');
    }
    return '<br><span style="color:#5a6b6b;font-size:.78rem">' + parts.join(' · ') + '</span>';
  }
  function _esmTipHtml(g, ridOv) {
    // W11: 视图可挂 _tipBase(g,rid) 提供自己的 desc 段(ic 视图=DESC||IC_DESC+cp-expr 注记)——
    // 否则 ESM 回包原地重渲染时整条 tooltip 会被通用 tipHtml 降级(sal 特有 IC_DESC/cp-expr 全丢,存量 bug)。
    const hook = window.SCPX && window.SCPX._tipBase;
    return ((hook && hook(g, ridOv)) || tipHtml(g)) + _esmTip(g, ridOv);
  }
  function tipHtml(g) {
    const d = DESC[g];
    return d ? ("<b>" + esc(g) + "</b> · " + esc(d[0]) + '<br><span class="rx">' + esc(d[1]) + "</span><br><span style='color:#6b6b6b'>" + esc(d[2]) + "</span>")
             : ("<b>" + esc(g) + "</b><br><span style='color:#6b6b6b'>click = knock out this reaction step and watch circuit fluxes re-route</span>");
  }

  const KO = new Set(); let lastAct = null; let mapInit = false; let curView = "ic";
  let _hashFlushed = false;   // 视图首渲+首刷已发出(initMap 自渲 或 applyHashState 的 deferred 路径 flushed)——幂等早退的前置条件,见 applyHashState
  function _koNames() { return [...KO].map(t => t + (_RID2G[t] ? "(" + _RID2G[t] + ")" : "")).join("、"); }   // KO 存 rid → 摘要 rid 为主、酶名括注（无映射原样：探针/结构匣/基因级回退）

  // ---- 全局生理条件：O₂ × 交替电子受体（所有 sal 视图共享；碳源在 #cp-medium）----
  const COND = { o2: "air", ea: "" };
  function _updateCondPills() {
    const o2p = el("cp-o2pill");
    if (o2p) { o2p.classList.toggle("anoxic", COND.o2 === "anoxic");
      o2p.querySelector(".cp-pill-v") && (o2p.querySelector(".cp-pill-v").textContent = COND.o2 === "anoxic" ? "anaerobic" : "aerobic"); }
    [["cp-ea-no3", "no3"], ["cp-ea-tmao", "tmao"], ["cp-ea-tet", "tet"], ["cp-ea-dmso", "dmso"]].forEach(([id, k]) => {
      const p = el(id); if (p) p.classList.toggle("on", COND.ea === k);
    });
  }
  function setCond(o2, ea) {
    COND.o2 = o2; COND.ea = ea;
    _updateCondPills();
    const V = window.SCPVIEWS && SCPVIEWS[curView];
    if (V && V.load) V.load();
    _refreshEssLabels();
    syncHash();                              // 条件进深链（toggleO2/toggleEA/条件 pill 全走这里）
  }
  function toggleO2() {
    if (_scvMode()) {   // W8: SCV 胞内=无氧刚性（培养基锁 EX_o2_e=0,宿主吞噬体腔没有自由氧）——
      // 不加护栏会出现"横幅显示有氧而 LP 实际仍无氧"的状态错位(老 bug)。
      const mi = el("cp-minfo");
      if (mi) mi.innerHTML = '<span style="color:#b8860b">⚠ The intracellular SCV state is rigidly anaerobic — the host phagosome has no free oxygen (the medium locks EX_o2_e=0), so the O₂ switch is unavailable in this scenario; switching the carbon source back to a lumen medium restores it.</span>';
      return;
    }
    setCond(COND.o2 === "air" ? "anoxic" : "air", "");
  }
  function toggleEA(ea) { if (COND.o2 !== "anoxic") return; setCond("anoxic", COND.ea === ea ? "" : ea); }

  // —— 深链状态编解码（批5c·纯函数,无 DOM 依赖——fast 单测直跑锁定格式）——
  // hash = "#<mode>?v=&med=&o2=&ea=&ko="。旧式无 ? 深链(#map)=仅 mode,行为不变。
  // 无效 ko token 静默丢弃+console.warn（用户定案 A）;非法 o2/ea 值同样丢弃、不报错——
  // 链接失效（rid 随 build 漂移）不该变成页面报错。
  const CP_EA_SET = new Set(["no3", "tmao", "tet", "dmso"]);   // 本端合法交替受体（E. coli 侧无 tet/dmso）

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
      if (!allow.has(t)) { console.warn("[deep link] invalid reaction id ignored: " + t); return; }
      out.ko.push(t);
    });
    return out;
  }
  // 深链回写：mode+视图/培养基/O₂/EA/已敲反应 → location.hash（replaceState,不污染历史栈）。
  // 挂点 = setview/setCond/reset/medium change/toggleIC/两页 switchMode。
  // mode 取当前高亮 mode-tab（DOM 为真值,核心不反向依赖页面脚本）;仅细胞图模式携带 query。
  // 尾部顺手把活动签滚进可视区：≤860px 标签行是横向 scrollport(端帽已摘,皮肤侧),switchMode
  // 与 boot 深链恢复都汇经这里——活动签停在视口外(如 #tumor 直进)时自动滚到位。
  // ★ 只动标签行自身的横向 scrollport,绝不碰文档滚动:scrollIntoView 会沿祖先链逐层滚,
  //   手机竖排页面上连 document 一起拽——每次 KO 点击/条件切换都把页面纵向拽回标签行
  //   (390×844 实测 scrollY 1200→93)。改用 getBoundingClientRect 相对几何直写 scrollLeft
  //   (不用 offsetLeft:标签行的 offsetParent 未必是 lane 自身),越界 8px 贴边,界内零动作。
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
      // SCV 场景以 med=M9_SCV+无氧 为唯一真值（场景不入 URL 防双重编码;ea 段抹掉——SCV 培养基自带 S₄O₆²⁻）
      const scv = _scvMode();
      st.o2 = scv ? "anoxic" : COND.o2;
      st.ea = (!scv && COND.o2 === "anoxic") ? COND.ea : "";
      // 载药场景(vec 视图专属;2026-12 前为 spi,旧链在 applyHashState 迁移):非默认 EU 才编码,缺省=pro
      const SM = window.SCPVIEWS && SCPVIEWS[curView];
      if (curView === "vec" && SM && SM.mode && SM.mode() === "eu") st.car = "eu";
      st.ko = [...KO];
    }
    const h = hashEncode(st);
    if (location.hash !== h) history.replaceState(null, "", location.pathname + location.search + h);
    _tabIntoView();
    applySnapBanner();                           // 横幅文案随模式/视图(见下;switchMode/boot 恢复全汇经)
  }
  // 快照横幅按模式/视图分发：横幅是页面级单件,默认文案写的是「代谢总览」视角——切到肿瘤/
  // 计算面板 tab 或 ic 外的解剖视图(spi/vec/flag)后,首句与详情仍在教代谢图的账。键单源
  // i18n.js;两 lab.html 横幅块内 hidden 载体对账(tests/test_api_funnel.py 死键门)。
  // 挂点 = syncHash 尾(两页 switchMode/setview/setCond/toggleIC/reset/medium/boot 深链恢复
  // 全汇经),判决(探测落定)晚于首切时 snapshotUI 显示横幅会 applyI18n(bn)——data-i18n 属性
  // 已被本函数同步改写,en 树回涂同值。zh 默认 applyI18n 零 DOM 改动 → textContent 必须经
  // t() 直写(与 _applyHint 同款;两页核心各持一份,cellmap_core 单源不含页面级 DOM 约定)。
  const _SNAP_BN = {
    map:    { lead: "sal.snapLead", more: "sal.snapMapBanner" },
    static: { lead: "sal.snapStaticLead", more: "sal.snapStaticBanner" },
    tumor:  { lead: "sal.snapTumorLead", more: "sal.snapTumorBanner" },
    panels: { lead: "sal.snapPanelsLead", more: "sal.snapBanner" },
  };
  function applySnapBanner() {
    const bn = el("vc-snap-banner");
    if (!bn) return;
    const tab = document.querySelector(".mode-tab.on");
    const mode = tab ? ((tab.dataset.m || tab.dataset.mode) || "map") : "map";
    const k = mode === "map" ? (curView === "ic" ? _SNAP_BN.map : _SNAP_BN.static)
                             : (_SNAP_BN[mode] || _SNAP_BN.map);   // 未知模式退回 map 档
    const lead = bn.querySelector(".vc-snaplead"), more = bn.querySelector(".vc-snapmore span");
    if (lead) { lead.setAttribute("data-i18n", k.lead); lead.textContent = t(k.lead); }
    if (more) { more.setAttribute("data-i18n", k.more); more.textContent = t(k.more); }
  }
  // boot 恢复（批5c）：switchMode(mode) 之后按 view→medium→COND→KO 顺序回放 URL 状态。
  // lab.html 在 switchMode 前置位 SCPX._bootPending（initMap 的 setview("ic") 见位即让位——
  // 否则它多发一次 ic 求解,回包晚于目标视图的 load 时会跨视图竞写 cp-kpis/cp-minfo）。
  // 视图先定：此后 medium/COND 联动触发的所有 load 都属同一视图,seq 守卫保证只留最后一包。
  // KO 逐个 toggleIC(defer) 回填——沿用同一映射/DOM 类切换纪律，末尾一次 reloadView 刷通量（省 N-1 次求解）。
  function applyHashState(st) {
    const sel = el("cp-medium");
    if (st.car && st.v === "spi") st.v = "vec";   // 旧深链迁移:载药场景已迁「治疗载体」视图(必须先迁再定视图,否则芯片/curView 留在 spi 而内容是 vec)
    const V = window.SCPVIEWS && SCPVIEWS[st.v];
    // 幂等化（hashchange 监听可随时重入,2026-12 与 E. coli 同批）:与当前态全同 → 只做归一化回写,零请求零重绘。
    // ★ 首载例外:_hashFlushed=false = 视图的首次 render+load 还没发生过(initMap 因 _bootPending 让位,
    //   首渲+首刷押在本函数的 deferred 路径上)。此时「与当前态全同」不代表「已载入」——默认态深链
    //   (#map?v=ic / #map?v=ic&med=M9_glucose&o2=air,即裸页落定后地址栏的那串)若在此早退,
    //   setview/load 永不发生 → 空图+生长徽标停在占位。所以首载 flushed 前禁用幂等早退,函数尾
    //   必走 setview(defer)+reloadView 把 deferred load 刷掉并置位;此后同态重入恢复零请求幂等。
    //   (不能用页面回填的 _bootPending 当此闸:hashchange 恢复路径每次都会重置它,会把幂等早退
    //   一并打死;_hashFlushed 是本文件自持的「首载已发」事实。)
    const _med0 = sel ? sel.value : "";
    const _scvNow = !!(sel && sel.value === "M9_SCV");
    const _o2 = _scvNow ? "anoxic" : (st.o2 || COND.o2), _ea = _scvNow ? "" : (_o2 === "anoxic" ? (st.ea || "") : "");
    const _carNow = (curView === "vec" && window.SCPVIEWS.vec && window.SCPVIEWS.vec.mode) ? window.SCPVIEWS.vec.mode() : "";
    const _same = st.v === curView && (!st.med || st.med === _med0) && _o2 === COND.o2 && _ea === COND.ea
      && (st.car || "") === _carNow && st.ko.length === KO.size && st.ko.every(k => KO.has(k));
    if (_same && _hashFlushed) { syncHash(); return; }
    setview(V ? st.v : "ic", true, true);        // 不清 KO、暂缓 load（KO 回填后统一刷）
    let _medChanged = false;
    if (st.med && sel && sel.querySelector('option[value="' + st.med + '"]')) {
      if (sel.value !== st.med) { sel.value = st.med; sel.dispatchEvent(new Event("change")); _medChanged = true; }   // 复用既有 listener 联动（SCV 自动无氧+清 ea 都在里面;自带 reload+syncHash）
    }
    if (st.car && st.v === "vec" && window.SCPVIEWS && SCPVIEWS.vec && SCPVIEWS.vec.setMode) SCPVIEWS.vec.setMode(st.car);   // 仅恢复视图=vec 时回放(否则 curView=ic 却画 vec 图);载药场景回放（render 已在 setview 跑过,setMode 只在变化时重绘）
    if (st.o2 || st.ea || st.med) {   // URL 带条件段 → 显式归位（缺 ea 段=关;缺 o2 段=保持联动结果）
      const scv = !!(sel && sel.value === "M9_SCV");   // SCV×ea 不变式: 手造/陈旧链接带 ea=no3 进 SCV 也抹掉(培养基自带 S₄O₆²⁻)
      const o2 = scv ? "anoxic" : (st.o2 || COND.o2), ea = scv ? "" : (st.ea || "");
      if (o2 !== COND.o2 || ea !== COND.ea) setCond(o2, ea);
    }
    const _want = new Set(st.ko); let _koChanged = false;   // KO 集语义回填:重入时已激活的不翻回、缺的补上(盲 toggle 会把已有 KO 反向清掉)
    [...KO].forEach(rid => { if (!_want.has(rid) && window.SCPX.toggleIC) { window.SCPX.toggleIC(rid, { defer: true }); _koChanged = true; } });
    st.ko.forEach(rid => { if (!KO.has(rid) && window.SCPX.toggleIC) { window.SCPX.toggleIC(rid, { defer: true }); _koChanged = true; } });
    if (!_medChanged) reloadView();   // 培养基/条件路径已在各自 listener 里刷过;KO 回填/换视图后这里统一刷通量(首载让位时也是本行把 deferred 的首次 load 真正发出去)
    syncHash();                                  // 归一化回写（非法段已在 parse 丢弃）
    if (window.SCPX) SCPX._bootPending = false;   // boot 让位一次性消费(hashchange 恢复路径不再误持让位标记)
    _hashFlushed = true;   // 首渲+首刷已发出——此后 hashchange 同态重入恢复幂等早退(上方 _same 短路生效)
  }

  function nodeHalo(group, k, c, medium) {
    const cls = nodeClass(k, medium);
    if (!cls) return;
    if (cls === "csrc") {
      group.appendChild(svgEl("circle", { cx: c[0], cy: c[1], r: 9, fill: "#dbeafe", stroke: "#2c5fa8", "stroke-width": 1.4, class: "halo" }));
      group.appendChild(svgEl("circle", { cx: c[0], cy: c[1], r: 12.5, fill: "none", stroke: "#2c5fa8", "stroke-width": 1, "stroke-dasharray": "1.5 3", opacity: .45 }));
    } else if (cls === "biomass") {
      group.appendChild(svgEl("circle", { cx: c[0], cy: c[1], r: 7, fill: "none", stroke: "#c9a028", "stroke-width": 1.5, class: "halo" }));
    } else {
      group.appendChild(svgEl("circle", { cx: c[0], cy: c[1], r: 7, fill: "none", stroke: "#b8860b", "stroke-width": 1.3, "stroke-dasharray": "2.5 2", class: "halo" }));
    }
  }

  function renderKpis(d, base, defs, cofV) {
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
      const txt = cof ? (val >= 0.01 ? val.toFixed(4) : val.toExponential(1))
                    : (val >= 10 ? val.toFixed(1) : val.toFixed(2));
      return '<div class="cp-kpi" title="' + esc(more) + '"><div class="cp-kpi-v" style="color:' + col + '">' + txt + '<span class="cp-kpi-u">' + arrow + '</span></div><div class="cp-kpi-l">' + esc(label) + '</div></div>';
    };
    box.innerHTML = defs.map(tile).join("") +
      (csrcName ? '<div class="cp-kpi cp-kpi-csrc"><div class="cp-kpi-v" style="color:#2c5fa8;font-size:.92rem">' + esc(csrcName) + '</div><div class="cp-kpi-l">Current carbon source</div></div>' : "");
  }

  function showTip(ev, g) {
    tip(ev, tipHtml(g) + _esmTip(g));
  }
  function tip(ev, html) { const t = el("cp-tip"); t.innerHTML = html; t.style.display = "block"; moveTip(ev); }

  function moveTip(ev) { _placeTip(ev.clientX + 12, ev.clientY + 12); }

  function hideTip() { _openTipGene = null; el("cp-tip").style.display = "none"; }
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

  // ---- 图面加载提示（取数 choke point：ic 首包落地前画布没有通量）----
  // 快照态首帧空窗还要叠加探测判决等待（漏斗挂起等判决,可达数秒）——渲染后取数前在
  // #cp-cellmap 顶层放一行提示,WT 基线回包(紧接着的通量上色即首绘)即摘;失败换诚实句,
  // 由 loadCircuit 的 5 秒自动重试循环接管(重试重发取数,提示随新回合回到载入文案)。
  // 措辞随快照判决:snapshot=预计算、live=求解;判决在途(pending)用中性句,两种模式都诚实。
  let _hintView = null;   // 已完成 WT 首绘的视图——换视图再给一次首绘提示
  function _mapHintText() {
    const st = (window.CMCORE && CMCORE.snapState) ? CMCORE.snapState() : "live";
    return st === "snapshot" ? "Loading precomputed results…"
         : st === "live" ? "Solving metabolic fluxes…"
         : "Loading flux data…";   // pending/未知:判决未定,中性措辞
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
    const w = (vb && vb.width) || 1040, h = (vb && vb.height) || 1660;
    // 锚点 = 视口可见窗的画布坐标中心：≤860px 画布按 1:1 平移(min-width 1040),画布几何
    // 中心在滚动视口之外——提示要落在读者眼前,不是画布中点。窗算不出(面板隐藏/无 wrap)
    // 时退回画布中心。字号按 css-px 定标(16px ÷ 缩放反算回单位;隐藏时按 0.75 缩放兜底)。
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
    n.textContent = "Failed to load flux data — retrying shortly.";
    n.classList.add("is-fail");
  }

  async function fetchMapGenes(ko, genes, medium, o2, ea) {
    // P4a 快照通道: 配置了 VC_SNAPSHOT_ROOT 时给漏斗带快照描述符(live 态漏斗整体忽略)——
    // cond 键与 _condKey 同款(medium|o2|ea,'|' 于文件名规则转 '_'),sal 视图=ic(bundle 按
    // ic 视图 token 集构建,manifest 新鲜度门防漂移)。bundle 懒加载在途时给信息框一拍加载提示。
    const snap = (window.VC_SNAPSHOT_ROOT || "") ? { species: "sal", view: curView,
      cond: medium + "|" + (o2 != null ? "anoxic" : "air") + (ea ? "|" + ea : ""), ko: ko || "" } : null;
    if (snap && ko && window.CMCORE.snapBundleLoading && CMCORE.snapBundleLoading("sal", curView, snap.cond)) {
      const mi = el("cp-minfo");
      if (mi && !mi.dataset.busyNote) mi.innerHTML = '<span class="cp-spin">Loading precomputed knockout results…</span>';
    }
    const _hint = !ko && _hintView !== curView;   // 只挂 WT 首绘回合（KO 回合有既有 busy 注记）
    if (_hint) _mapHintShow();
    try {
      const r = await api("/sal/api/map?ko=" + encodeURIComponent(ko) + "&genes=" + encodeURIComponent(genes.join(",")) + "&medium=" + medium + (o2 != null ? "&o2=" + o2 : "") + (ea ? "&ea=" + ea : ""), snap ? { snapshot: snap } : undefined);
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
    el("cp-glab").textContent = d.dead ? "Lethal" : "growth " + num(d.growth) + " (" + pc + "% of wild type · this condition's baseline)";
    const mi = el("cp-minfo");
    if (lastAct) {
      const d0 = DESC[lastAct.g] || [lastAct.g, "", ""];
      // KO 语义明示：rid 路径(图上点击)=敲反应步——同工酶/复合体一起失活；无 rid(基因令牌)=敲单个基因，同工酶可补偿
      const hit = lastAct.rid
        ? "Knock out reaction step <b>" + esc(lastAct.rid) + "</b> (" + esc(lastAct.g) + (d0[0] && d0[0] !== lastAct.g ? "·" + esc(d0[0]) : "") + " catalyzes)"
        : "Knock out gene <b>" + esc(lastAct.g) + "</b>" + (d0[0] && d0[0] !== lastAct.g ? " (" + esc(d0[0]) + ")" : "");
      mi.innerHTML = lastAct.on
        ? (hit + " → " + (d.dead ?'<b style="color:var(--error)">lethal</b>' : pc >= 97 ? "<b>Growth is essentially unchanged</b> (bypass/isozyme compensation)" : "Growth drops to <b>" + pc + "%</b>"))
        : ("Restored <b>" + esc(lastAct.rid || lastAct.g) + "</b>");
      if (KO.size) mi.innerHTML += " | knocked-out reactions (" + KO.size + ")：" + esc(_koNames());
    }
  }

  function renderFluxStats(items, d, base, cof) {
    const hasBase = base && base.fluxes;
    const zth = cof ? 1e-7 : 0.05, dth = cof ? 1e-6 : 0.3;
    const fx = v => cof ? Number(v.toPrecision(3)).toExponential(1) : num(v);
    const bg = (hasBase && base.growth) || 0;
    const pc = bg > 0 ? Math.round(Math.max(0, Math.min(1, d.growth / bg)) * 100) : null;
    const verdict = d.dead ?'<b style="color:var(--error)">lethal</b>'
      : (pc == null ? 'growth ' + num(d.growth)
        : (KO.size ? (pc >= 97 ? '<b>Growth is essentially unchanged</b> (bypass/isozyme compensation)' : 'growth ' + num(d.growth) + ' (' + pc + '% of wild type)')
                   : 'growth ' + num(d.growth) + ' (WT baseline)'));
    let up = 0, dn = 0, broken = 0; const movers = [];
    for (const it of items) {
      const kf = Math.abs((d.fluxes || {})[it.k] || 0);
      const bf = hasBase ? Math.abs(base.fluxes[it.k] || 0) : 0;
      if (bf < zth && kf < zth) continue;
      if (hasBase && KO.size) {
        const delta = kf - bf;
        if (kf < zth) broken++; else if (delta > dth) up++; else if (delta < -dth) dn++;
      }
      movers.push({ g: it.g, name: it.name || "", bf, kf, delta: hasBase ? kf - bf : 0 });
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
        if (x.kf < zth) { t = ' <b style="color:var(--error)">interrupted</b>'; col = "#c0392b"; }
        else if (x.delta > dth) { t = ' <span style="color:#0d7a5f">↑</span>'; col = "#0d7a5f"; }
        else if (x.delta < -dth) { t = ' <span style="color:#8a6d1a">↓</span>'; col = "#8a6d1a"; }
      }
      const bar = (hasBase && KO.size)
        ? '<div class="cp-fbar" title="grey = wild type · colored = after knockout"><i style="width:' + bw(x.bf) + '%;background:#c2c9c4"></i><i style="width:' + bw(x.kf) + '%;background:' + col + '"></i></div>'
        : "";
      return '<div class="v" style="font-size:.88rem">▸ <b>' + esc(x.g) + '</b>' + enz(x) + "　" + fluxTxt + t + bar + '</div>';
    }).join("");
    let h = '<div class="cp-card" style="margin-top:8px"><div class="gh">' + (KO.size ? ('Perturbation summary · knocked-out reactions ' + esc(_koNames())) : 'WT baseline flux summary') + ' <small>STM_v1_0 live pFBA</small></div>';
    h += '<div style="font-size:1rem;font-weight:600;margin:4px 0">' + verdict + '</div>';
    if (KO.size && hasBase) h += '<div class="cp-muted" style="margin-bottom:4px">Flux rerouting: <b style="color:#0d7a5f">↑ ' + up + '</b> · <b style="color:#8a6d1a">↓ ' + dn + '</b> · <b style="color:var(--error)">✕ ' + broken + ' interrupted</b> <small>bars: grey = wild type | colored = after knockout (green = up, amber = down, red = interrupted)</small></div>';
    h += '<div class="k">' + (KO.size ? 'top rerouted' : 'most active steps') + '</div>' + (rows || '<div class="cp-muted">No notable flux.</div>');
    h += '<div class="cp-muted">' + (KO.size ? 'numbers are absolute fluxes; arrows show the change relative to wild type.' : 'Per-step fluxes at WT steady state (on the map, thickness/color = flow magnitude and direction).') + '</div></div>';
    return h;
  }

  function reset() {
    KO.clear(); lastAct = null;
    document.querySelectorAll("#cp-cellmap .glabel.ko").forEach(g => g.classList.remove("ko"));
    const V = window.SCPVIEWS && SCPVIEWS[curView];
    if (V) { if (V.reset) V.reset(); else if (V.load) V.load(); }
    syncHash();   // 已敲反应清空 → 深链同步抹掉 ko 段
  }

  // 胞内模式：选 M9_SCV 时自动切无氧（SCV 腔本就厌氧，medium 自带 EX_o2_e 关闭+宿主底物+NO₃⁻；
  // builder 的条件键 = "M9_SCV|anoxic"）。_scvMode() 供视图做点亮门控。
  function _scvMode() { const s = el("cp-medium"); return !!(s && s.value === "M9_SCV"); }
  async function initMap() {
    if (mapInit) return; mapInit = true;
    // 深链恢复路径（lab.html 已置 SCPX._bootPending）已按 URL 选好视图——这里再 setview("ic")
    // 会多发一次 ic 求解,回包晚于目标视图的 load 时跨视图竞写 DOM。标记只在此消费,不必清（mapInit 单次）。
    if (!(window.SCPX && SCPX._bootPending)) { setview("ic"); _hashFlushed = true; }   // 自渲路径即已 flush;恢复路径由 applyHashState 落终置位
    let _prevMedium = el("cp-medium").value;
    el("cp-medium").addEventListener("change", () => {
      const now = el("cp-medium").value;
      // SCV 培养基自带 S₄O₆²⁻ 受体（batch 5c 行为变更）：进/出 SCV 一律清掉显式开的交替受体
      // COND.ea——否则无氧开 NO₃⁻ 再切 SCV,残留 ea 进求解、横幅走受体分支（状态错位）。
      // 其余培养基之间切换保留 ea。SCV 无氧刚性不变（EX_o2_e=0 锁在培养基里,toggleO2 有护栏）。
      if (now === "M9_SCV") { if (COND.o2 !== "anoxic" || COND.ea) setCond("anoxic", ""); }
      else if (_prevMedium === "M9_SCV") {
        if (COND.o2 === "anoxic") setCond("air", "");                       // 离开 SCV → 回有氧（顺带清 ea）
        else if (COND.ea) setCond(COND.o2, "");
      }
      _prevMedium = now;
      lastAct = null; Object.values(window.SCPVIEWS || {}).forEach(v => v.onMedium && v.onMedium()); reloadView();
      syncHash();   // 培养基进深链
    });
  }

  function reloadView() {
    const V = window.SCPVIEWS && SCPVIEWS[curView];
    if (V && V.reload) V.reload();
  }

  // ---- rAF 生命周期：mode 切走/页面隐藏 → 暂停当前视图的动画循环（页面可见时 display:none
  // 不停 rAF，粒子/鞭毛/离子场会 60fps 空转）；回到 map 模式或页面恢复可见 → 续走。
  // 各链全部逐帧增量（无 dt 累计）——暂停期相位冻结、恢复即续走、不补帧。只停/续，不重拉数据
  // （不烧 cobra LP）；各视图的 resume 由视图文件自注册，核心不做视图分发硬编码。
  function animStop() { const V = window.SCPVIEWS && SCPVIEWS[curView]; if (V && V.stop) V.stop(); }
  function animResume() { const V = window.SCPVIEWS && SCPVIEWS[curView]; if (V && V.resume) V.resume(); }

  // 鞭毛装置基因角色（E. coli 版 + 沙门相变异三件套 FliC/FljB/FljA）
  const FDESC = {
    fliC: "flagellin FliC · phase-1 filament body", fljB: "flagellin FljB · phase-2 filament body (hin-inversion phase variation)", fljA: "FljA repressor (⊣ fliC in phase 2)",
    fliD: "filament cap", fliS: "filament chaperone",
    flgE: "hook · universal joint", flgK: "hook-filament junction", flgL: "hook-filament junction",
    flgB: "rod (proximal)", flgG: "rod (distal)", flgH: "L ring (outer membrane)", flgI: "P ring (peptidoglycan)", fliF: "MS ring · foundation (inner membrane)",
    fliG: "C ring/switch (rotor)", fliM: "C ring/switch", fliN: "C ring/switch",
    motA: "stator (PMF→torque)", motB: "stator (anchoring)",
    fliI: "type III export ATPase", fliH: "type III export", flhA: "type III export", flhB: "type III export",
    fliP: "type III export", fliQ: "type III export", fliR: "type III export",
    tar: "chemoreceptor (attractants)", tsr: "chemoreceptor (serine)", trg: "chemoreceptor (ribose/galactose·Trg)",
    cheA: "chemotaxis kinase", cheW: "adaptor protein", cheY: "response regulator → motor", cheZ: "CheY dephosphorylation", cheR: "receptor methylation", cheB: "receptor demethylation",
    flhD: "master switch class 1", flhC: "master switch class 1", fliA: "σ28", flgM: "anti-sigma factor (inhibits σ28)",
    hin: "site-specific recombinase · H-segment inversion (fliC ON/fljB OFF ⇄ fljB ON + fljA⊣fliC)"
  };
  // SPI-1/SPI-2 注射装置基因角色（sal_spi.js 药物递送视图的 tooltip；毒力基因全不在 STM_v1_0 GEM——点击跳 ESM 卡）
  const SPI_DESC = {
    hilD: "SPI-1 master transcriptional activator (starts by de-repression)", hilC: "SPI-1 activator (HilD-family feedback loop)", rtsA: "SPI-1 activator (AraC family)",
    hilA: "SPI-1 central activator (class 2 · integrates OmpR/EnvZ)", invF: "SPI-1 class 3 regulation (effector-gene transcription)", invR: "InvF anti-repressor",
    prgH: "inner-membrane basal ring (PrgH/K/L)", prgK: "inner-membrane basal ring", prgI: "needle subunit (Needle·~80 nm)", prgJ: "inner rod (needle-base junction; LT2 annotation has no prgL — older literature used prgL loosely for needle-body components)",
    invG: "outer-membrane secretin ring (InvG · secretion-channel exit)", invC: "type III export ATPase (push force)", sicA: "translocon chaperone (co-expressed with InvF)",
    sipB: "translocon pore (inserts into the host membrane)", sipC: "translocon pore (dual-role effector)", sipD: "needle-tip translocation switch",
    sopE: "effector · GEF (activates Rac/Cdc42 · membrane-ruffling uptake)", sopE2: "effector · GEF (SopE family · broader host range)", sipA: "effector · actin stabilization/polymerization (binds F-actin at subcritical concentration, antagonizes cofilin depolymerization, bundles with SipC → membrane ruffles)", sptP: "effector · GAP (switches Rac off · inflammation subsides)",
    ssrA: "SPI-2 two-component sensor (activated by SCV acid pH)", ssrB: "SPI-2 response regulator (class 3 master transcription switch)", spiR: "SPI-2 class 2 regulation (ssaG promoter)",
    ssaC: "SPI-2 outer-membrane secretin", ssaG: "SPI-2 needle", sseB: "SPI-2 translocon tip", sseC: "SPI-2 translocon pore", sseD: "SPI-2 translocon pore chaperone", ssaN: "SPI-2 type III export ATPase",
    sseJ: "effector · phospholipase (remodels the SCV membrane)", sifA: "effector · SIF filaments (maintained by SIM · loss collapses the SCV)", spiC: "effector · SseJ secretion chaperone", sspH1: "effector · microtubule tethering (with SLR1/2 motifs)",
    phoP: "PhoP two-component response (Mg²⁺/acid pH · master switch of intracellular survival)", phoQ: "sensor kinase of PhoP", mgtA: "high-affinity Mg²⁺ uptake (PhoP-activated · response to SCV Mg²⁺ limitation)", mgtC: "virulence-related · survival under Mg²⁺ limitation",
    iroN: "salmochelin receptor (iron uptake · SCV lifestyle; drawn in the SCV band of the main map)", fieP: "FieF homolog · iron efflux (protects against intracellular iron overload)"
  };

  function setview(v, keepKO, deferLoad) {
    const prev = window.SCPVIEWS && SCPVIEWS[curView];
    curView = v;
    // 视图切换只清「上一步动作」叙述;KO 集是用户态,随子图切换保留(与深链 #…&ko= 同语义)——
    // 清空只走 复原(reset)。sal 的 KO 只落在 ic 视图(loadCircuit 每次按 KO 集重涂/重解),
    // 切去解剖视图(spi/vec/flag)不丢态,切回 ic 即恢复。
    lastAct = null;
    if (prev && prev.stop) prev.stop();
    hideTip();   // 整棵替换 SVG 不触发 mouseleave——旧 tooltip 会无限期停留（F2）
    document.querySelectorAll(".cp-viewchip").forEach(c => c.classList.toggle("on", c.dataset.v === v));
    // 解剖类视图（鞭毛/注射装置/治疗载体）无代谢通量 → 隐藏条件 pills 与图例
    const isAnatomy = (v === "flag" || v === "spi" || v === "vec");
    [["cp-condrow"], ["cp-maplegend"]].forEach(([id]) => { const n = el(id); if (n) n.style.display = isAnatomy ? "none" : ""; });
    if (isAnatomy) {   // F1: 解剖视图不载代谢——前视图(ic)带来的生长徽标(KO 后缩小变色/致死红)是残留读数;
                       // 复位为中性占位(切回 ic 由 updateGrowth 立即覆写,无闪损)
      const gl = el("cp-glab"), bl = el("cp-cellblob");
      if (gl) { const L = (window.CMCORE && CMCORE.t) ? CMCORE.t("sal.growth.na") : ""; gl.textContent = (L && L.indexOf("sal.growth.") !== 0) ? L : "growth —"; }
      if (bl) { bl.setAttribute("fill", "#63c47f"); bl.setAttribute("transform", "translate(21 17) scale(1) translate(-21 -17)"); }
    }
    // F2: 载药方案 A/B 片的仪表轨镜像只在 vec 视图在场(SVG 片滚到视口外后,吸顶仪表轨仍可切换)
    const vr = el("cp-vecrail"); if (vr) vr.hidden = (v !== "vec");
    // 读图指南随视图重写（原为 ic 专属静态文案，切到解剖视图后教的是另一视图的操作）
    _applyHint(v);
    const svg = el("cp-cellmap");
    svg.style.aspectRatio = "";
    svg.setAttribute("aria-label", "Cell metabolic map · current view " + v);   // 键盘/读图锚（不给 role=img——会吞掉子元素的可聚焦性）
    const V = window.SCPVIEWS && SCPVIEWS[v];
    if (V && V.render) V.render(v);
    if (!deferLoad && V && V.load) V.load();   // 两段式：render 建 DOM，load 拉数据刷样式;deferLoad=恢复路径 KO 回填后统一 reloadView
    if (!deferLoad) syncHash();                // 视图进深链
  }

  // 读图指南 + 页脚方法段随视图切换(原文案为 ic 专属静态 HTML,切到解剖视图后教的是另一视图的操作)。
  // 文案单源 = i18n.js 的 {sal}.hint.{view}.{lead,body}(t() 取值,zh/en 同批);页面 .cp-hint 内 ic 两条为
  // data-i18n 载体,其余视图的载体 hidden(对账门用)。页脚 data-vc-scope 段落:ic / tumor(模式) / spi / vec。
  const _HINT_VIEW = { ic: "ic", flag: "flag", spi: "spi", vec: "vec" };
  function _applyHint(v) {
    const k = _HINT_VIEW[v] || "ic";
    // 快照态给诚实引导(基因档案/ESM 卡是实时端点,快照刻意不含逐基因查询):lead 换 snapLead 变体(body 两态同文)
    const snap = !!(k === "flag" && window.CMCORE && CMCORE.snapState && CMCORE.snapState() === "snapshot");
    const box = document.querySelector(".cp-hint");
    const lead = box && box.querySelector(".cp-hint-lead"), body = box && box.querySelector(".cp-hint-body");
    let L = window.CMCORE && CMCORE.t("sal.hint." + k + (snap ? ".snapLead" : ".lead")), Bd = window.CMCORE && CMCORE.t("sal.hint." + k + ".body");
    // 键缺失时 t() 原样返回键名——旧写法在此静默保留上一视图的文案(串台指南,用户实测踩到)。
    // 现改为退回 ic 文案(ic 键与页面 data-i18n 载体有对账门,恒在);连 ic 都缺才整块隐藏。
    if (!L || L.indexOf("sal.hint.") === 0 || !Bd || Bd.indexOf("sal.hint.") === 0) {
      console.warn("[reading guide] missing i18n key (falling back to the ic copy): " + "sal.hint." + k);
      L = window.CMCORE && CMCORE.t("sal.hint.ic.lead");
      Bd = window.CMCORE && CMCORE.t("sal.hint.ic.body");
      if (!L || L.indexOf("sal.hint.") === 0 || !Bd || Bd.indexOf("sal.hint.") === 0) {
        if (box) box.hidden = true;   // 全缺:宁可没有指南,不给错误指南
        applyFooterScope();
        return;
      }
    }
    if (box) box.hidden = false;
    if (lead) lead.textContent = L;
    if (body) body.textContent = Bd;
    applyFooterScope();
  }
  // 页脚「方法与数据来源」按作用域显隐:肿瘤模式 → tumor 段;细胞图 spi 视图 → 注射装置段;vec 视图 → 治疗载体段;其余 → ic 段。
  // switchMode 另行调用(模式切换不经 setview)。
  function applyFooterScope() {
    const mode = (window.SALPANEL && SALPANEL._mode) || "map";
    // 作用域段只在对应视图/模式显示:肿瘤模式 → tumor;计算面板(panels)模式无专属段 → 全隐只留通用层(F5:原 fall-through 会残留上个视图的段落);
    // spi 视图 → spi;vec 视图 → 治疗载体段;ic 视图 → ic(基因组面板);flag 视图无专属段 → 全隐(通用层恒显)
    const scope = mode === "tumor" ? "tumor" : (mode !== "map" ? "" : (curView === "spi" ? "spi" : (curView === "vec" ? "vec" : (curView === "ic" ? "ic" : ""))));
    document.querySelectorAll("[data-vc-scope]").forEach(n => { n.hidden = n.dataset.vcScope !== scope; });
  }

  function _flagTipHtml(g) {   // html 构造与 ev 解耦：键盘 focus 的 tipRect 通道复用（批5c）
    const d = FDESC[g];
    return d ? ("<b>" + esc(g) + "</b> · flagellar apparatus · " + esc(d) + "<br><span style='color:#6b6b6b'>click = check ESM protein essentiality →</span>")
             : ("<b>" + esc(g) + "</b><br><span style='color:#6b6b6b'>click = check ESM protein essentiality →</span>");
  }
  function flagTip(ev, g) { tip(ev, _flagTipHtml(g)); }
  function _spiTipHtml(g) {
    const d = SPI_DESC[g];
    return d ? ("<b>" + esc(g) + "</b> · T3SS injection apparatus · " + esc(d) + "<br><span style='color:#6b6b6b'>click = check ESM protein essentiality → (virulence genes are not in the GEM — ESM is the only essentiality signal)</span>")
             : ("<b>" + esc(g) + "</b><br><span style='color:#6b6b6b'>click = check ESM protein essentiality →</span>");
  }
  function spiTip(ev, g) { tip(ev, _spiTipHtml(g)); }
  // 结构/毒力基因点击 → 跳 🧪 计算面板的 ⑤ ESM 卡（W2 部署探针；GEM 盲基因的诚实替代）
  function jumpEsm(g) {
    if (window.SALPANEL && window.SALPANEL.switchMode) window.SALPANEL.switchMode("panels");
    setTimeout(() => {
      const i = el("esmGene");
      if (i) i.value = g;
      const b = el("esmBtn");
      if (!b) return;
      if (b.disabled) {   // 快照态:逐基因探针是实时端点,按钮被禁——死按钮+填好的输入框不给解释 = 「点了没反应」;
                          // 把快照诚实句写进状态行(横幅同句,探针查询点名列在其中),live 解锁后此分支不再走
        const s = el("esmStatus");
        if (s && window.CMCORE && CMCORE.t) {
          const L = CMCORE.t("sal.snapBanner");
          if (L.indexOf("sal.snap") !== 0) s.textContent = L;
        }
        return;
      }
      b.click();
    }, 90);
  }
  function _flagGene(g) { jumpEsm(g); }   // sal_map 的鞭毛基座/级联沿用此名（E. coli 同名函数跳档案,/sal 跳 ESM）

  function _declashLabels(svg, W, H, extraCls) {
    const CLS = "cp-ic-g|cp-ic-blab|cp-ic-nlab" + (extraCls ? "|" + extraCls : "");
    const BX = W || 1040, BY = H || 1660;   // W3.5:默认画布 = 1660(SCV 腔+周生鞭毛构图)
    const tags = [], solids = [];
    svg.querySelectorAll(".node, .cp-ic-railbox, .cp-tile-pool").forEach(n => {
      try { const b = n.getBBox(); if (b.width) solids.push({ x: b.x - 1, y: b.y - 1, w: b.width + 2, h: b.height + 2 }); } catch (e) {}
    });
    svg.querySelectorAll("text").forEach(t => {
      if (!new RegExp("(" + CLS + ")").test(t.getAttribute("class") || "")) return;
      let b; try { b = t.getBBox(); } catch (e) { return; }
      if (!b.width) return;
      tags.push({ t, x: b.x, y: b.y, w: b.width, h: b.height, anc: t.getAttribute("text-anchor") || "start" });
    });
    svg.querySelectorAll("text").forEach(t => {
      if (new RegExp("(" + CLS + ")").test(t.getAttribute("class") || "")) return;
      let b; try { b = t.getBBox(); } catch (e) { return; }
      if (b.width) solids.push({ x: b.x, y: b.y, w: b.width, h: b.height });
    });
    const isect = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
    tags.sort((a, b) => a.y - b.y);
    const placed = [];
    const CANDS = [[0, 0], [10, 0], [-10, 0], [0, -11], [0, 11], [18, 0], [-18, 0], [0, -20], [0, 20], [26, 0], [-26, 0], [0, -30], [0, 30], [36, 0], [-36, 0], [0, 40], [0, -40], [48, 0], [-48, 0], [0, 52]];
    tags.forEach(tag => {
      for (const [dx, dy] of CANDS) {
        const box = { x: tag.x + dx, y: tag.y + dy, w: tag.w, h: tag.h };
        if (box.x < 4 || box.y < 4 || box.x + box.w > BX - 4 || box.y + box.h > BY - 4) continue;
        if (solids.some(s => isect(box, s)) || placed.some(q => isect(box, q))) continue;
        if (dx || dy) { tag.t.setAttribute("x", +tag.t.getAttribute("x") + dx); tag.t.setAttribute("y", +tag.t.getAttribute("y") + dy); }
        placed.push(box);
        return;
      }
      placed.push({ x: tag.x, y: tag.y, w: tag.w, h: tag.h });
    });
  }

  // ---- 标签行滚动渐隐（≤860px 皮肤把 .mode-tabs 变成横向 scrollport）----
  // 皮肤侧的渐隐类按实测溢出态挂/摘：滚到底的那侧不渐隐(可达内容永不虚化),无溢出
  // (桌面/宽平板)两类全摘零样式。scroll 用 passive 监听;宽度变化(转屏/i18n 文案互换)
  // 由 resize + ResizeObserver 兜底重测。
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

  // ---- 视图注册表 + 共享导出面 ----
  window.SCPVIEWS = {};
  window.SCPX = {
    el, svgEl, esc, num, api, apiFetch, FLIP_RXNS, DESC, MDESC,
    CSRC, CSRC_NAME, nodeClass, _fabs, _kpiPick, LETHAL_RIDS, _G2RID, _RID2G,
    _condKey, _condName, _isEss, _refreshEssLabels, _esmTip, _scvMode,
    KO, nodeHalo, renderKpis, showTip, tip, moveTip, tipRect, hideTip, focusable,
    fetchMapGenes, updateGrowth, renderFluxStats, reset, reloadView, setview, animStop, animResume,
    COND, setCond, toggleO2, toggleEA, DEFAULT_KPIS,
    curView: () => curView, setLastAct: (g, on, rid) => { lastAct = { g, on, rid: rid || null }; },   // rid=反应级令牌（图上点击）；缺省=基因级（扰动面板/基因回退）
    _lastAct: () => lastAct,   // 读端:sal_map loadCircuit 判「无敲除态」以回写介绍长文
    _mkDefs, FDESC, SPI_DESC, flagTip, _flagTipHtml, spiTip, _spiTipHtml, _flagGene, jumpEsm, applyFooterScope, applyHint: _applyHint,
    _orthoPath, _curveBus, _fanBow, _fanBowPt, _declashLabels,
    hashEncode, hashParse, syncHash, applyHashState, applySnapBanner
  };
  window.SCP = { setview, reset, toggleO2, toggleEA, initMap, animStop, animResume, koList: () => [...KO].map(t => _RID2G[t] || t) };
  _watchTabsLane();   // 本脚在 body 尾加载,标签行已在 DOM——直接实测挂渐隐类
})();
