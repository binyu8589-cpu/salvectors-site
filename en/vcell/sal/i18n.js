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
  "sal.snapBanner": { zh: "静态快照模式：当前展示预计算的条件与单基因/单步反应敲除结果；敲除模拟、合成致死、逐条件检查、探针查询、调控与表达剖面等运行按钮（灰色虚线）需连接实时服务。", en: "Static snapshot mode: showing precomputed conditions and single-gene or single-reaction-step knockouts; the run buttons — knockout simulation, synthetic lethality, per-condition checks, probe query, regulation and expression profiles (dashed grey) — need the live service." },
  "sal.snapKoMulti": { zh: "静态快照仅含单基因/单步反应敲除结果——多基因组合敲除需连接实时服务，当前图仍显示野生型通量。", en: "The static snapshot only contains single-gene or single-reaction-step knockouts; combined knockouts need the live service. The map keeps showing wild-type fluxes." },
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
