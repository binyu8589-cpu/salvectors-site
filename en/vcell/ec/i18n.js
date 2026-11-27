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
  "ec.chip.snap":   { zh: "静态快照", en: "Static snapshot" },
  "ec.chip.ref":    { zh: "计算产物 · 研究参考", en: "Computed · research reference" },
  "ec.tab.map":     { zh: "细胞图", en: "Cell map" },
  "ec.tab.sim":     { zh: "扰动·文字", en: "Perturbation" },
  "ec.tab.drug":    { zh: "药物靶点", en: "Drug targets" },
  "ec.tab.design":  { zh: "产物设计", en: "Product design" },
  "ec.tab.gene":    { zh: "档案", en: "Gene dossier" },
  /* ── 视图切换片（S1/WP2 §4.5）：emoji 剥离，en 值与 zh_en_map.json 逐字一致 ── */
  "ec.view.ic":     { zh: "全细胞代谢总图", en: "Whole-cell map" },
  "ec.view.flag":   { zh: "鞭毛装置", en: "Flagellar apparatus" },
  "ec.view.carb":   { zh: "糖代谢", en: "Sugar metabolism" },
  "ec.view.energy": { zh: "能量·TCA", en: "Energy·TCA" },
  "ec.view.env":    { zh: "膜·壁·LPS", en: "Envelope·LPS" },
  "ec.view.nuc":    { zh: "核酸", en: "Nucleic acids" },
  "ec.view.aa":     { zh: "氨基酸合成", en: "Amino acids" },
  "ec.view.vit":    { zh: "维生素·辅酶", en: "Vitamins·cofactors" },
  /* ── 工具条动作键（S1/WP2 §4.4）：▶ 后缀剥离；reg 取 Regulation 而非 Cascade——
     「调控」裸串已被 builder 直写的 SPI 轨道类别标签占用（平面映射表一键一译） ── */
  "ec.act.dfba":    { zh: "时程", en: "Timeline" },
  "ec.act.evolve":  { zh: "进化", en: "Evolve" },
  "ec.act.reg":     { zh: "调控", en: "Regulation" },
  "ec.act.abx":     { zh: "下药", en: "Drug" },
  "ec.reglab":      { zh: "调控级联", en: "Regulon cascade" },
  "ec.abxlab":      { zh: "抗生素扰动", en: "Antibiotic perturbation" },
  "ec.carbon":      { zh: "碳源", en: "Carbon source" },
  "ec.reset":       { zh: "复原", en: "Reset" },
  "ec.cond":        { zh: "条件", en: "Conditions" },
  "ec.condHint":    { zh: "无氧下可开交替电子受体", en: "Alternate electron acceptors under anoxia" },
  "ec.fluxNums":    { zh: "数值", en: "Values" },
  "ec.legend.dash": { zh: "虚线 = 反向流动（糖异生等）或已敲除", en: "Dashed = reverse flow (e.g. gluconeogenesis) or knocked out" },
  /* ── S1/WP4 读图指南折叠摘要(提示行 lead+details 拆分) ── */
  "ec.guide":       { zh: "读图指南", en: "How to read this map" },
  /* ── 快照模式横幅与注记(P4a/规划 §3.3 L3): 页面横幅 hidden 载体 + 细胞图注记共用。
     S1/D2: 单行帽 = capsule(ec.chip.snap)+首句(ec.snapLead)+details(summary ec.snapMore);
     完整句 ec.snapBanner 载体移进 details,zh/en 逐字不变。 ── */
  "ec.snapLead":    { zh: "静态快照模式：当前展示预计算的条件与单基因/单步反应敲除结果", en: "Static snapshot mode: showing precomputed conditions and single-gene or single-reaction-step knockouts" },
  "ec.snapMore":    { zh: "详情", en: "Details" },
  "ec.snapBanner":  { zh: "静态快照模式：当前展示预计算的条件与单基因/单步反应敲除结果；组合敲除、合成致死、设计与自由问答需连接实时服务。", en: "Static snapshot mode: showing precomputed conditions and single-gene or single-reaction-step knockouts; combined knockouts, synthetic lethality, design and free-form queries need the live service." },
  "ec.snapKoMulti": { zh: "静态快照仅含单基因/单步反应敲除结果——多基因组合敲除需连接实时服务，当前图仍显示野生型通量。", en: "The static snapshot only contains single-gene or single-reaction-step knockouts; combined knockouts need the live service. The map keeps showing wild-type fluxes." },
  "ec.snapUnavail": { zh: "快照未含该条件或敲除的预计算结果——切换上方条件可回到已预计算的状态。", en: "The snapshot does not include this condition or knockout; switch conditions above to return to a precomputed state." },
  /* ── S1/WP8 手机 1:1 平移提示(载体 = #cp-mapwrap 前的 .vc-panhint,≤700px 由皮肤显示) ── */
  "ec.panHint":     { zh: "左右滑动查看完整细胞图", en: "Swipe to pan the map" },
  /* ── Salmonella /sal/lab ── */
  /* ── S1/WP3 应用条: 品牌链/物种切换片/模型身份行/证据芯片 ── */
  "sal.brand":      { zh: "虚拟细胞 · 沙门氏菌", en: "Virtual cell · Salmonella" },
  "sal.toEc":       { zh: "E. coli 细胞图 →", en: "E. coli cell map →" },
  "sal.metaLine":   { zh: "LT2 · 代谢模型 STM_v1_0（1271 基因 / 2547 反应，含 B12 补丁计量）· 必需性真值 = 5 个实验筛查共识 + ESM-2 蛋白探针", en: "LT2 · metabolic model STM_v1_0 (1,271 genes / 2,547 reactions, incl. B12 supplementation) · essentiality truth = consensus of 5 experimental screens + ESM-2 protein probes" },
  "sal.chip.snap":  { zh: "静态快照", en: "Static snapshot" },
  "sal.chip.ref":   { zh: "计算产物 · 研究参考", en: "Computed · research reference" },
  "sal.tab.map":    { zh: "细胞图", en: "Cell map" },
  "sal.tab.panels": { zh: "计算面板", en: "Compute panels" },
  /* ── 视图切换片（S1/WP2 §4.5）：emoji 剥离，en 值与 zh_en_map.json 逐字一致 ── */
  "sal.view.ic":    { zh: "全细胞代谢总图", en: "Whole-cell map" },
  "sal.view.spi":   { zh: "药物递送（SPI-1/2）", en: "Drug delivery (SPI-1/2)" },
  "sal.view.flag":  { zh: "鞭毛装置", en: "Flagellar apparatus" },
  "sal.carbon":     { zh: "碳源", en: "Carbon source" },
  "sal.reset":      { zh: "复原", en: "Reset" },
  "sal.cond":       { zh: "条件", en: "Conditions" },
  "sal.condHint":   { zh: "无氧下可开交替电子受体", en: "Alternate electron acceptors under anoxia" },
  /* ── 快照模式横幅与注记(P4a/规划 §3.3 L3): 页面横幅 hidden 载体 + 细胞图注记共用。
     S1/D2: 单行帽 = capsule(sal.chip.snap)+首句(sal.snapLead)+details(summary sal.snapMore) ── */
  "sal.snapLead":   { zh: "静态快照模式：当前展示预计算的条件与单基因/单步反应敲除结果", en: "Static snapshot mode: showing precomputed conditions and single-gene or single-reaction-step knockouts" },
  "sal.snapMore":   { zh: "详情", en: "Details" },
  "sal.snapBanner": { zh: "静态快照模式：当前展示预计算的条件与单基因/单步反应敲除结果；组合敲除、合成致死、设计与自由问答需连接实时服务。", en: "Static snapshot mode: showing precomputed conditions and single-gene or single-reaction-step knockouts; combined knockouts, synthetic lethality, design and free-form queries need the live service." },
  "sal.snapKoMulti": { zh: "静态快照仅含单基因/单步反应敲除结果——多基因组合敲除需连接实时服务，当前图仍显示野生型通量。", en: "The static snapshot only contains single-gene or single-reaction-step knockouts; combined knockouts need the live service. The map keeps showing wild-type fluxes." },
  /* ── S1/WP3 读图指南折叠摘要 + 方法与数据来源小节(SAL 页脚 essay 首词条) ── */
  "sal.guide":      { zh: "读图指南", en: "How to read this map" },
  "sal.methods":    { zh: "方法与数据来源", en: "Methods and data sources" },
  /* ── S1/WP8 手机 1:1 平移提示(sal.snapUnavail 恒为末键——append_en_note_key 锚定) ── */
  "sal.panHint":    { zh: "左右滑动查看完整细胞图", en: "Swipe to pan the map" },
  "sal.snapUnavail": { zh: "快照未含该条件或敲除的预计算结果——切换上方条件可回到已预计算的状态。", en: "The snapshot does not include this condition or knockout; switch conditions above to return to a precomputed state." },
  "vc.enZhNote": { zh: "图内悬停与部分科学正文仍为中文（英文版一期范围）", en: "Tooltips and some scientific text on the maps remain in Chinese; interface labels are English." }
};
