/* vcell_config.js — 页面级配置单点（必须最先加载；两树逐字节复制，tests/test_cellmap_core.py 看住）。
 * 部署拓扑（静态导出站 + 可选隧道实时层）只需改写本文件，页面与业务脚本零改动：
 *   VC_API_BASE   API 基址。默认 "" = 同源（本地 Flask 服务，行为与无基址逐字节一致）；
 *                 导出/隧道形态由构建脚本写成完整基址（跨源需后端 CORS 兜底，
 *                 见 docs/SITE_INTEGRATION_PLAN.md §2.3 与 salvagent/web/__init__.py）。
 *   VC_LANG       界面语言。源内默认 "zh"（本地工具零变化）；URL ?lang=en|zh 覆盖；
 *                 英文树部署由导出脚本在本副本直接置 "en"（P-E0/P-E1）。
 *   VC_SNAPSHOT_ROOT  快照地板目录 URL（P4a）。默认 "" = 无快照模式，行为与未引入时逐字节
 *                 一致；静态导出站由导出脚本写成 <site>/snap/（目录须直含 manifest.json，
 *                 绝对路径或相对页面的路径均可，cellmap_core.js 只做字符串拼接）。
 *                 配置后：1.5s 健康探测在线 → live（不变）；离线 → manifest 核验，
 *                 在=快照模式（数据读走预计算文件）、缺=offline（与今日离线一致）。
 * 消费方：cellmap_core.js 的 apiURL/apiFetch/probeBackend（基址+快照路由）与
 *         t/applyI18n/i18nBoot（语言）。
 */
(function () {
  "use strict";
  window.VC_API_BASE = "";
  window.VC_SNAPSHOT_ROOT = "../../../snap/";
  try {
    const q = new URLSearchParams(location.search).get("lang");
    window.VC_LANG = (q === "en" || q === "zh") ? q : "en";
  } catch (_e) { window.VC_LANG = "zh"; }
})();
