/* vcell-page.js — 虚拟细胞入口页脚本(静态快照版,构建期由 scripts/build_site_export.py 生成)。 */
(function () {
  "use strict";

  var ZH = (document.documentElement.getAttribute("lang") || "").toLowerCase().indexOf("zh") === 0;
  var SNAP_MANIFEST = "../../snap/manifest.json";

  function $(id) { return document.getElementById(id); }

  /* 2026-11-27T08:22:26+00:00 → 2026-11-27 08:22 UTC(语言无关,UTC 锚定)。 */
  function fmtWhen(iso) {
    var m = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/.exec(String(iso));
    return m ? m[1] + " " + m[2] + " UTC" : String(iso);
  }

  function init() {
    var dot = $("vc-dot"), stateEl = $("vc-state"), updatedEl = $("vc-updated");
    var genEl = $("vc-gen");
    var ecoli = $("vc-ecoli"), sal = $("vc-sal");
    if (ecoli) ecoli.href = "ec/";
    if (sal) sal.href = "sal/";
    var live = document.querySelectorAll("[data-vc-live]");
    for (var i = 0; i < live.length; i++) live[i].hidden = true;
    if (!dot || !stateEl) return;

    function fail() {
      stateEl.textContent = ZH ? "静态快照 · 清单不可用" : "Static snapshot · manifest unavailable";
      dot.className = "vc-dot is-down";
    }

    fetch(SNAP_MANIFEST, { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (m) {
        if (m && m.generated_at && updatedEl) {
          updatedEl.textContent = fmtWhen(m.generated_at);
          if (genEl) genEl.hidden = false;
        } else {
          fail();
        }
      })
      .catch(fail);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
