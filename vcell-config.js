/* Virtual Cell entry pages — single place to point the site at the running
   service. Set `base` to the service's public address (HTTPS required for the
   in-page embed), then commit and push; GitHub Pages rebuilds.
   虚拟细胞入口页配置:将 base 改为服务公网地址后提交推送;页内嵌入预览要求 HTTPS。 */
window.VCELL = {
  base: "https://TUNNEL_URL_PLACEHOLDER",
  updated: "2026-11-27",
  note: ""
};
