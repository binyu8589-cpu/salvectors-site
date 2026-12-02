/* i18n.js — 界面字符串单源表 window.VC_I18N {key:{zh,en}}（两树逐字节复制，与 cellmap_core.js 同纪律）。
 * P-E0 骨架（docs/SITE_INTEGRATION_PLAN.md §2.6）：只迁移两 lab 页各 ~10 条静态 chrome 标签作
 * 模式样例（P-E1 扩面）；中文值 = 页面现行文案原文，由 tests/test_api_funnel.py 与 DOM 逐字对账
 * ——改页面中文文案不同步本表（或反之）即红，防死键/漂移（同 tooltip DESC||IC_DESC 教训）。
 * 英文值：给 P4 导出英文树用；对外措辞纪律 = 无内部行话/编号/变更史引用。
 * 消费方：cellmap_core.js 的 t()/applyI18n()/i18nBoot()；zh 默认下整表零生效。
 * S1/WP2：视图片/动作键 emoji 与 ▶ 后缀剥离，键随 DOM 载体同批增删（死键门）。
 *   sal.snapUnavail 恒为末键——build_site_export.append_en_note_key 锚定其收尾串，勿移。
 */
window.VC_I18N = {
  /* ── E. coli /lab ── */
  "ec.backHome":    { zh: "← 返回首页", en: "← Home" },
  /* ── S1/WP3 应用条: 品牌链/物种切换片/模型身份行/证据芯片(死键门=键随 DOM 同批) ── */
  "ec.brand":       { zh: "虚拟细胞 · 大肠杆菌", en: "Virtual cell · E. coli" },
  "ec.toSal":       { zh: "沙门氏菌细胞图 →", en: "Salmonella cell map →" },
  "ec.metaLine":    { zh: "K-12 MG1655 · iML1515 · 1516 基因 / 2712 反应", en: "K-12 MG1655 · iML1515 · 1,516 genes / 2,712 reactions" },
  "ec.chip.ref":    { zh: "计算产物 · 研究参考", en: "Computed · research reference" },
  "ec.tab.map":     { zh: "细胞图", en: "Cell map" },
  "ec.tab.sim":     { zh: "扰动模拟", en: "Perturbation" },
  "ec.tab.drug":    { zh: "药物靶点", en: "Drug targets" },
  "ec.tab.design":  { zh: "产物设计", en: "Product design" },
  "ec.tab.gene":    { zh: "档案", en: "Gene dossier" },
  /* ── 视图切换片（S1/WP2 §4.5）：emoji 剥离，en 值与 zh_en_map.json 逐字一致 ── */
  "ec.view.ic":     { zh: "代谢总览", en: "Metabolic overview" },
  "ec.view.flag":   { zh: "鞭毛装置", en: "Flagellar apparatus" },
  "ec.view.carb":   { zh: "糖代谢", en: "Sugar metabolism" },
  "ec.view.energy": { zh: "能量·TCA", en: "Energy·TCA" },
  "ec.view.env":    { zh: "膜·壁·LPS", en: "Envelope·LPS" },
  "ec.view.nuc":    { zh: "核酸", en: "Nucleic acids" },
  "ec.view.aa":     { zh: "氨基酸合成", en: "Amino acids" },
  "ec.view.vit":    { zh: "维生素·辅酶", en: "Vitamins·cofactors" },
  /* ── 读图指南按视图分发(与 sal.hint.* 同构;setview 每次切换重写 .cp-hint 的 lead 与 body)。
     ic 两条 = 页面原 DOM 文案原文(对账门);tiles 六视图共用一套交互(点酶名敲反应 / 角标记账 / 反向箭头)。 ── */
  "ec.hint.ic.lead":  { zh: "点线上的酶名可敲除该步反应，查看通量重排与生长变化。", en: "Click an enzyme name on a line to knock out that reaction step and watch fluxes and growth re-rank." },
  "ec.hint.ic.body":  { zh: "线越粗通量越大；红色表示已敲除，灰色表示当前条件下无通量。代谢总览把细胞分层（胞外 / 外膜 / 周质 / 内膜 / 胞质 / 拟核），各通路以彩条模块表示，模块间走曲线，TCA 画成环，内膜嵌呼吸链与 ATP 合酶，右侧为离子泵。", en: "Thicker lines carry more flux; red indicates knocked out, grey indicates no flux under the current condition. The metabolic overview layers the cell (extracellular / outer membrane / periplasm / inner membrane / cytoplasm / nucleoid); pathways are shown as coloured modules linked by curves, the TCA cycle is drawn as a loop, the inner membrane carries the respiratory chain and ATP synthase, and ion pumps sit on the right." },
  "ec.hint.flag.lead": { zh: "点击基因名可查看该基因的蛋白必需性预测卡（ESM 探针）。", en: "Click a gene name to open its protein-essentiality card (ESM probe)." },
  "ec.hint.flag.body": { zh: "本视图为鞭毛装置的结构与调控解剖图，不显示代谢通量；鞭毛基因不在代谢模型中，因此不参与敲除模拟。上方碳源为全局设置，切回代谢总览后生效。", en: "This view is a structural and regulatory anatomy of the flagellar apparatus and carries no metabolic flux; flagellar genes are not in the metabolic model and take no part in knockout simulation. The carbon-source control above is a global setting that takes effect when you return to the metabolic overview." },
  "ec.hint.tiles.lead": { zh: "点击酶名可敲除该步反应，查看通量重排与生长变化；悬停酶名可看反应方程与辅因子记账。", en: "Click an enzyme name to knock out that reaction step and watch fluxes and growth re-rank; hover an enzyme for its reaction equation and cofactor bookkeeping." },
  "ec.hint.tiles.body": { zh: "分层通路图：边色表示所属分区，线宽表示通量大小，反向箭头表示通量为负（反应按相反方向进行），角标为 ATP / NADH 等辅因子的逐反应记账；灰线表示当前条件下无通量。", en: "Layered pathway map: edge colour indicates the zone, line width indicates flux magnitude, a reversed arrow indicates negative flux (the reaction runs in the opposite direction), corner badges are per-reaction bookkeeping of ATP / NADH and other cofactors; grey lines indicate no flux under the current condition." },
  /* ── 工具条动作键（S1/WP2 §4.4）：▶ 后缀剥离；reg 取 Regulation 而非 Cascade——
     「调控」裸串已被 builder 直写的 SPI 轨道类别标签占用（平面映射表一键一译） ── */
  "ec.act.dfba":    { zh: "时程", en: "Timeline" },
  "ec.act.evolve":  { zh: "进化", en: "Evolve" },
  "ec.act.reg":     { zh: "调控", en: "Regulation" },
  "ec.act.abx":     { zh: "给药", en: "Apply drug" },
  "ec.reglab":      { zh: "调控级联", en: "Regulon cascade" },
  "ec.abxlab":      { zh: "抗生素扰动", en: "Antibiotic perturbation" },
  "ec.carbon":      { zh: "碳源", en: "Carbon source" },
  "ec.reset":       { zh: "复原", en: "Reset" },
  "ec.cond":        { zh: "条件", en: "Conditions" },
  "ec.condHint":    { zh: "无氧下可开交替电子受体", en: "Alternate electron acceptors under anoxia" },
  "ec.growth.na":   { zh: "生长 —", en: "growth —" },
  "ec.fluxNums":    { zh: "数值", en: "Values" },
  "ec.legend.dash": { zh: "虚线表示反向流动（糖异生等）或已敲除", en: "Dashed lines indicate reverse flow (e.g. gluconeogenesis) or a knockout" },
  /* ── S1/WP4 读图指南折叠摘要(提示行 lead+details 拆分) ── */
  "ec.guide":       { zh: "读图指南", en: "How to read this map" },
  /* ── 快照模式横幅与注记(P4a/规划 §3.3 L3): 页面横幅 hidden 载体 + 细胞图注记共用。
     S1/D2: 首句(ec.snapLead)+details(summary ec.snapMore);(快照芯片退役,仪表轨只留 vc-refnote 素面小字)
     完整句 ec.snapBanner 载体移进 details,zh/en 逐字不变。 ── */
  "ec.snapLead":    { zh: "静态快照模式：当前展示预计算的条件与单基因/单步反应敲除结果", en: "Static snapshot mode: showing precomputed conditions and single-gene or single-reaction-step knockouts" },
  "ec.snapMore":    { zh: "详情", en: "Details" },
  "ec.snapBanner":  { zh: "静态快照模式：当前展示预计算的条件与单基因/单步反应敲除结果（点击图上酶名查看）；组合敲除、合成致死、扰动模拟求解、设计与自由问答需连接实时服务。", en: "Static snapshot mode: showing precomputed conditions and single-gene or single-reaction-step knockouts (click an enzyme name on the map); combined knockouts, synthetic lethality, live perturbation solving, design and free-form queries need the live service." },
  "ec.snapKoMulti": { zh: "静态快照仅含单基因/单步反应敲除结果——多基因组合敲除需连接实时服务，当前图仍显示野生型通量。", en: "The static snapshot only contains single-gene or single-reaction-step knockouts; combined knockouts need the live service. The map keeps showing wild-type fluxes." },
  "ec.snapUnavail": { zh: "快照未含该条件或敲除的预计算结果——切换上方条件可回到已预计算的状态。", en: "The snapshot does not include this condition or knockout; switch conditions above to return to a precomputed state." },
  /* ── 快照横幅按模式 tab 分发(与 sal.snap* 同批): lead/details 两载体由 applySnapBanner
     按当前 tab 改写 data-i18n 并经 t() 直写(zh 默认 applyI18n 零 DOM 改动);
     map 档复用 ec.snapLead(首句本就是细胞图口径)。未知模式退回 ec.snapLead/snapBanner。 ── */
  "ec.snapMapBanner": { zh: "细胞图与全部条件为预计算结果，点击图上酶名可查看单步反应敲除；时程、进化、调控、给药等实时求解按钮（灰色虚线）需连接实时服务。", en: "The map and all conditions are precomputed — click an enzyme name to see a single-reaction-step knockout; the live-solving buttons — timeline, evolution, regulation, dosing (dashed grey) — need the live service." },
  "ec.snapSimLead": { zh: "静态快照模式：敲除模拟与合成致死需实时求解", en: "Static snapshot mode: knockout simulation and synthetic lethality are solved live" },
  "ec.snapSimBanner": { zh: "扰动模拟与合成致死由实时服务求解（灰色虚线按钮）；单基因敲除的预计算结果已画在细胞图上，点酶名即可查看。", en: "Perturbation simulation and synthetic lethality are solved by the live service (dashed-grey buttons); single-gene knockout results are precomputed on the map — click an enzyme name to see them." },
  "ec.snapDrugLead": { zh: "静态快照模式：本页全部为预计算结果", en: "Static snapshot mode: everything on this tab is precomputed" },
  "ec.snapDrugBanner": { zh: "抗菌靶点筛选与准确率验证（对标真实敲除实验）为预计算结果，可直接查看，无需连接实时服务。", en: "Antibiotic target screening and the accuracy check against real knockout experiments are precomputed — browse them directly; no live service needed." },
  "ec.snapDesignLead": { zh: "静态快照模式：产物设计求解需连接实时服务", en: "Static snapshot mode: product-design solving needs the live service" },
  "ec.snapDesignBanner": { zh: "产物过量合成设计为实时求解；实验优先级与跨物种迁移分析为预计算结果，可直接查看。", en: "Product overproduction design is solved live; experiment priority and the cross-species transfer analysis are precomputed — browse them directly." },
  "ec.snapGeneLead": { zh: "静态快照模式：基因档案为预计算子集", en: "Static snapshot mode: gene dossiers cover a precomputed subset" },
  "ec.snapGeneBanner": { zh: "细胞图上可查的基因与示例基因的档案随快照提供；集外基因的全基因组档案需连接实时服务。", en: "Dossiers for genes reachable on the map and for the example genes ship with the snapshot; whole-genome dossiers beyond that subset need the live service." },
  /* ── S1/WP8 手机 1:1 平移提示(载体 = #cp-mapwrap 前的 .vc-panhint,≤700px 由皮肤显示) ── */
  "ec.panHint":     { zh: "左右滑动查看完整细胞图", en: "Swipe to pan the map" },
  "ec.methods":    { zh: "方法与数据来源", en: "Methods and data sources" },
  /* ── Salmonella /sal/lab ── */
  /* ── S1/WP3 应用条: 品牌链/物种切换片/模型身份行/证据芯片 ── */
  "sal.brand":      { zh: "虚拟细胞 · 沙门氏菌", en: "Virtual cell · Salmonella" },
  "sal.toEc":       { zh: "E. coli 细胞图 →", en: "E. coli cell map →" },
  "sal.metaLine":   { zh: "LT2 · 代谢模型 STM_v1_0（1271 基因 / 2547 反应，含 B12 补丁计量）· 必需性真值 = 5 个实验筛查共识 + ESM-2 蛋白探针", en: "LT2 · metabolic model STM_v1_0 (1,271 genes / 2,547 reactions, incl. B12 supplementation) · essentiality truth = consensus of 5 experimental screens + ESM-2 protein probes" },
  "sal.chip.ref":   { zh: "计算产物 · 研究参考", en: "Computed · research reference" },
  "sal.tab.map":    { zh: "细胞图", en: "Cell map" },
  "sal.tab.tumor":  { zh: "肿瘤互作 · YB1", en: "Tumor crosstalk · YB1" },
  "sal.tab.panels": { zh: "计算面板", en: "Compute panels" },
  /* ── 视图切换片（S1/WP2 §4.5）：emoji 剥离，en 值与 zh_en_map.json 逐字一致 ── */
  "sal.view.ic":    { zh: "代谢总览", en: "Metabolic overview" },
  "sal.view.spi":   { zh: "注射装置（SPI-1/2）", en: "Injection systems (SPI-1/2)" },
  "sal.view.vec":   { zh: "治疗载体（载药机制）", en: "Therapeutic vector (payload)" },
  "sal.view.flag":  { zh: "鞭毛装置", en: "Flagellar apparatus" },
  /* ── F2 仪表轨载药方案片(vec 视图专属,SVG 片的镜像——滚动后吸顶仪表轨仍可切换): ── */
  "sal.vec.railA":  { zh: "方案 A", en: "Plan A" },
  "sal.vec.railB":  { zh: "方案 B", en: "Plan B" },
  "sal.carbon":     { zh: "碳源", en: "Carbon source" },
  "sal.reset":      { zh: "复原", en: "Reset" },
  "sal.cond":       { zh: "条件", en: "Conditions" },
  "sal.condHint":   { zh: "无氧下可开交替电子受体", en: "Alternate electron acceptors under anoxia" },
  /* ── 快照模式横幅与注记(P4a/规划 §3.3 L3): 页面横幅 hidden 载体 + 细胞图注记共用。
     S1/D2: 首句(sal.snapLead)+details(summary sal.snapMore);快照芯片退役 ── */
  "sal.snapLead":   { zh: "静态快照模式：当前展示预计算的条件与单基因/单步反应敲除结果", en: "Static snapshot mode: showing precomputed conditions and single-gene or single-reaction-step knockouts" },
  "sal.snapMore":   { zh: "详情", en: "Details" },
  "sal.snapBanner": { zh: "静态快照模式：当前展示预计算的条件与单基因/单步反应敲除结果；敲除模拟、合成致死、逐条件检查、探针查询与调控等运行按钮（灰色虚线）需连接实时服务；表达剖面随快照在本页即时计算。", en: "Static snapshot mode: showing precomputed conditions and single-gene or single-reaction-step knockouts; the run buttons — knockout simulation, synthetic lethality, per-condition checks, probe query and regulation (dashed grey) — need the live service; expression profiles recompute instantly on this page from the snapshot." },
  "sal.snapKoMulti": { zh: "静态快照仅含单基因/单步反应敲除结果——多基因组合敲除需连接实时服务，当前图仍显示野生型通量。", en: "The static snapshot only contains single-gene or single-reaction-step knockouts; combined knockouts need the live service. The map keeps showing wild-type fluxes." },
  /* ── 快照横幅按模式/视图分发: lead/details 两载体由 applySnapBanner 按 mode(肿瘤/计算面板)
     与 view(ic=代谢总览 / spi·vec·flag=解剖视图)改写 data-i18n 并经 t() 直写(zh 默认 applyI18n
     零 DOM 改动)。map(ic) 档 lead 复用 sal.snapLead;panels 档 details 复用 sal.snapBanner
     (其完整句本就是面板口径)。未知模式退回 sal.snapLead/sal.snapBanner。 ── */
  "sal.snapMapBanner": { zh: "细胞图按预计算的条件与单步反应敲除结果绘制，点酶名即可查看；多基因组合敲除与逐基因档案需连接实时服务。", en: "The map is drawn from precomputed conditions and single-reaction-step knockouts — click an enzyme name to see them; multi-gene combinations and per-gene dossiers need the live service." },
  "sal.snapStaticLead": { zh: "静态快照模式：当前为结构解剖视图——装置组成与机制注记随图提供", en: "Static snapshot mode: this is an anatomy view — its structure and mechanism annotations ship with the page" },
  "sal.snapStaticBanner": { zh: "解剖视图展示装置组成与机制注记，不需要实时求解；逐基因探针与基因档案未随快照提供——需连接实时服务。", en: "Anatomy views show structure and mechanism annotations and need no live solving; per-gene probes and gene dossiers are not part of the snapshot — they need the live service." },
  "sal.snapTumorLead": { zh: "静态快照模式：肿瘤互作各图由浏览器内模型即时计算", en: "Static snapshot mode: the tumor-interaction figures are computed instantly by the in-browser model" },
  "sal.snapTumorBanner": { zh: "共培养时程、设计空间热图与空间定植随滑块在浏览器内即时复算（标定数据随快照提供）；真实血管场仅含 shoulder 数据集——maze 场需连接实时服务。", en: "Co-culture timelines, the design-space heatmap and spatial colonization recompute instantly in the browser as the sliders move (calibration data ships with the snapshot); the real vessel field includes only the shoulder dataset — the maze field needs the live service." },
  "sal.snapPanelsLead": { zh: "静态快照模式：必需性验证、药靶、实验优先级与 traDIS 互验为预计算结果", en: "Static snapshot mode: essentiality validation, drug targets, experiment priority and traDIS cross-checks are precomputed" },
  /* ── SalCom 表达查询 note 文案(值 = salmonella/salcom.py 路由 note 原文,parity 门与
     测试常量逐字钉死,漂移即红;{key}/{cond} = salcom_model.js 的模板占位符,勿改写)。
     载体 = sal 壳 ⑦ 节 hidden span;JS 经 t() 组装进 S 后渲染,zh 默认零生效。 ── */
  "sal.salcom.geneNote": { zh: "TPM=SalCom v2 (SL1344 4/74) 实测,按 LT2 基因名联join;百分位=同条件全基因组排名", en: "TPM measured by SalCom v2 (SL1344 4/74), joined to LT2 gene names; percentile = rank across all genes in the same condition" },
  "sal.salcom.notFoundNote": { zh: "SalCom(SL1344) 无同名同源蛋白 — 该基因在两株间分歧/未注释,不出列(诚实缺口)", en: "No identically named ortholog in SalCom (SL1344) — this gene diverged between the two strains or is unannotated and is not listed (honest gap)" },
  "sal.salcom.unknownProgram": { zh: "未知程序 {key}", en: "Unknown program {key}" },
  "sal.salcom.programNote": { zh: "基因盒中位数", en: "Median TPM across the program's gene set" },
  "sal.salcom.programNoteSig": { zh: "基因盒中位数(对数读感);签名条件={cond}", en: "Median TPM across the gene set; signature condition = {cond}" },
  /* ── S1/WP3 读图指南折叠摘要 + 方法与数据来源小节(SAL 页脚 essay 首词条) ── */
  "sal.guide":      { zh: "读图指南", en: "How to read this map" },
  "sal.methods":    { zh: "方法与数据来源", en: "Methods and data sources" },
  /* ── 读图指南按视图分发(替代静态 ic 专属文案;setview 每次切换重写 .cp-hint 的 lead 与 body)。
     ic 两条 = 页面原 DOM 文案原文(对账门);flag/spi 为解剖图——点基因名查 ESM 卡、不载通量。 ── */
  "sal.hint.ic.lead":  { zh: "点击线上的酶名可敲除该步反应，观察通量重排与生长变化。", en: "Click an enzyme name on a line to knock out that reaction step and watch fluxes re-route and growth change." },
  "sal.hint.ic.body":  { zh: "线越粗通量越大；红色表示已敲除，灰色表示当前条件下无通量（底部「胞内生存带」的带色细虚线表示通路在模型中、但当前培养基不供相应底物）。两层读图：彩色加粗边为沙门氏菌专属（肠道营养入口 · 无氧呼吸臂 Nar/Tor/Ttr/Frd/Dms · 胞内生存带）；细线为肠杆菌共有核心，沿用各通路色（与 E. coli 同构，只保留代表边，完整版见 E. coli 细胞图）。", en: "Thicker lines carry more flux; red indicates knocked out, grey indicates no flux under the current condition (the thin coloured dashes in the intracellular-survival band indicate pathways that are in the model but whose substrate the current medium does not supply). Two layers: coloured and bold edges are Salmonella-specific (gut nutrient entries · anaerobic respiration arms Nar/Tor/Ttr/Frd/Dms · intracellular-survival band); thin lines are the Enterobacteriaceae-shared core in the pathway colours used elsewhere (isomorphic to E. coli, representative edges only — the full version is on the E. coli cell map)." },
  "sal.hint.flag.lead": { zh: "点击基因名可查看该基因的蛋白必需性预测卡（ESM 探针）。", en: "Click a gene name to open its protein-essentiality card (ESM probe)." },
  "sal.hint.flag.snapLead": { zh: "点击基因名查看基因档案（静态快照不含逐基因档案——需连接实时服务）。", en: "Click a gene name to open its dossier (the static snapshot contains no per-gene dossiers — they need the live service)." },
  "sal.hint.flag.body": { zh: "本视图为鞭毛装置的结构与调控解剖图，不显示代谢通量；鞭毛基因不在代谢模型中，因此不参与敲除模拟。上方碳源为全局设置，切回代谢总览后生效。", en: "This view is a structural and regulatory anatomy of the flagellar apparatus and carries no metabolic flux; flagellar genes are not in the metabolic model and take no part in knockout simulation. The carbon-source control above is a global setting that takes effect when you return to the metabolic overview." },
  "sal.hint.spi.lead":  { zh: "点击基因名可查看该基因的蛋白必需性预测卡（ESM 探针）。", en: "Click a gene name to open its protein-essentiality card (ESM probe)." },
  "sal.hint.spi.body":  { zh: "本视图为 SPI-1 / SPI-2 三型分泌系统（T3SS）注射装置的解剖图（含调控级联），附体外入侵验证、治疗时程与感染菌载模型曲线；不显示代谢通量，毒力基因不在代谢模型中。图内「致病岛」链接跳转代谢总览的基因组坐标面板。", en: "This view is an anatomy of the SPI-1 / SPI-2 type-III secretion system (T3SS) injection apparatus (with the regulatory cascades), plus in-vitro invasion validation, the treatment time course and the infection burden model curve; it carries no metabolic flux, and virulence genes are not in the metabolic model. The 'pathogenicity island' link jumps to the genome-coordinate panel of the metabolic overview." },
  "sal.hint.vec.lead":  { zh: "图右上或仪表轨「方案 A / 方案 B」可切换载药系统；悬停量级徽标可查看剂量 / 选择性 / 瘤内活菌口径。", en: "The 'plan A / plan B' toggle at the upper right of the figure or in the meter rail above switches the delivery system; hover the magnitude badges for dose / selectivity / intratumoral-bacteria conventions." },
  "sal.hint.vec.body":  { zh: "本视图为治疗载体的载药原理示意：载药六步场景（方案 A/B）与宿主（肿瘤）细胞响应机制带（文献整理示意，默认收起，点击标题条展开）。工程载荷与宿主侧通路蛋白不在代谢模型中，机制带成员只提供悬停注记。", en: "This view is a schematic of the therapeutic vector's delivery principle: the six-step payload scenario (plan A / plan B) and the host (tumor) cell response band (literature-curated schematic, collapsed by default; click the title bar to expand). The engineered payload and host-side pathway proteins are not in the metabolic model; band members offer hover notes only." },
  /* ── S1/WP8 手机 1:1 平移提示(sal.snapUnavail 恒为末键——append_en_note_key 锚定) ── */
  "sal.panHint":    { zh: "左右滑动查看完整细胞图", en: "Swipe to pan the map" },
  "sal.growth.na":  { zh: "生长 —", en: "growth —" },
  "sal.snapUnavail": { zh: "快照未含该条件或敲除的预计算结果——切换上方条件可回到已预计算的状态。", en: "The snapshot does not include this condition or knockout; switch conditions above to return to a precomputed state." },
  "vc.enZhNote": { zh: "图内悬停与部分科学正文仍为中文（英文版一期范围）", en: "Tooltips and some scientific text on the maps remain in Chinese; interface labels are English." }
};
