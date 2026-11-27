/* Virtual Cell entry pages: reads window.VCELL (set by /vcell-config.js),
   probes the service status, wires the two entry cards and the optional
   in-page embed. Plain JS, no frameworks; one copy shared by the zh/en pages
   (labels follow the page's lang attribute). */
(function () {
  "use strict";

  var cfg = window.VCELL || {};
  var BASE = String(cfg.base || "").trim().replace(/\/+$/, "");
  var VALID = /^https?:\/\/\S+$/i.test(BASE) && BASE.indexOf("TUNNEL_URL_PLACEHOLDER") === -1;
  var EMBEDDABLE = VALID && /^https:\/\//i.test(BASE);
  /* An https:// page fetching an http:// address is mixed content: the browser
     blocks the request before any network answer, so the probe learns nothing
     about reachability. Report that distinctly instead of claiming offline. */
  var MIXED = location.protocol === "https:" && /^http:\/\//i.test(BASE);

  /* Public, unauthenticated, read-only endpoint; answers quickly even while
     compute is busy, so it is the right reachability probe. */
  var PROBE_PATH = "/api/health";
  var LAB_PATH = "/lab";
  var SAL_PATH = "/sal/lab";
  var TIMEOUT_MS = 6000;
  var INTERVAL_MS = 30000;

  var ZH = (document.documentElement.getAttribute("lang") || "").toLowerCase().indexOf("zh") === 0;
  var T = ZH ? {
    checking: "检测中…",
    online: "在线",
    offline: "离线",
    unset: "未配置",
    unsetHint: "尚未配置服务地址:编辑站点根目录的 vcell-config.js,将 base 改为服务地址后提交,本页即可检测状态并跳转。",
    mixed: "无法检测",
    mixedHint: "服务地址为 http://,浏览器在 HTTPS 页面上会拦截状态检测;请改用 https:// 地址,或直接点击下方卡片进入。",
    previewShow: "在本页嵌入预览",
    previewHide: "收起预览",
    previewBlocked: "在本页嵌入预览要求服务地址以 https:// 开头;当前地址不支持嵌入(浏览器会拦截混合内容),请从上方卡片进入。",
    frameTitle: "虚拟细胞实验室预览"
  } : {
    checking: "Checking…",
    online: "Online",
    offline: "Offline",
    unset: "Not configured",
    unsetHint: "No service address configured yet: edit vcell-config.js at the site root, set base to the service address and commit; this page will then show status and link through.",
    mixed: "Check blocked",
    mixedHint: "The service address uses http://, and browsers block this status check on an HTTPS page. Switch the address to https://, or simply use the cards below.",
    previewShow: "Embed preview here",
    previewHide: "Hide preview",
    previewBlocked: "Embedding the preview requires a service address that starts with https://. The current address cannot be embedded (browsers block mixed content); please use the cards above.",
    frameTitle: "Virtual cell lab preview"
  };

  function $(id) { return document.getElementById(id); }

  function init() {
    var dot = $("vc-dot"), stateEl = $("vc-state"), latencyEl = $("vc-latency");
    if (!dot || !stateEl) return;
    var retryBtn = $("vc-retry"), unsetHint = $("vc-unset");
    var updatedEl = $("vc-updated"), noteEl = $("vc-note");
    var previewBtn = $("vc-preview-btn"), previewNote = $("vc-preview-note");
    var previewHost = $("vc-preview-host");
    var probing = false;
    var previewShown = false;

    function setStatus(kind, ms) {
      dot.className = "vc-dot" + (kind === "online" ? " is-ok" : kind === "offline" ? " is-down" : kind === "mixed" ? " is-mixed" : "");
      if (kind === "checking") {
        stateEl.textContent = T.checking;
        if (latencyEl) latencyEl.textContent = "";
        if (retryBtn) retryBtn.disabled = true;
      } else {
        if (retryBtn) retryBtn.disabled = false;
        if (kind === "online") {
          stateEl.textContent = T.online;
          if (latencyEl) latencyEl.textContent = ms + " ms";
        } else {
          stateEl.textContent = kind === "offline" ? T.offline : kind === "mixed" ? T.mixed : T.unset;
          if (latencyEl) latencyEl.textContent = "";
        }
      }
      if (unsetHint) {
        unsetHint.hidden = kind !== "unset" && kind !== "mixed";
        if (kind === "mixed") unsetHint.textContent = T.mixedHint;
      }
    }

    /* Measures reachability and round-trip time from THIS browser/network.
       mode:"no-cors" keeps the probe to a plain reachability check: a
       fulfilled (opaque) response means the address answered over the
       network; a rejected one (including the 6 s abort) means offline. */
    function probe() {
      if (!VALID) { setStatus("unset"); return; }
      if (MIXED) { setStatus("mixed"); return; }
      if (probing) return;
      probing = true;
      setStatus("checking");
      var ctrl = new AbortController();
      var timer = setTimeout(function () { ctrl.abort(); }, TIMEOUT_MS);
      var t0 = performance.now();
      fetch(BASE + PROBE_PATH, { mode: "no-cors", cache: "no-store", signal: ctrl.signal })
        .then(function () {
          clearTimeout(timer);
          probing = false;
          setStatus("online", Math.max(1, Math.round(performance.now() - t0)));
        })
        .catch(function () {
          clearTimeout(timer);
          probing = false;
          setStatus("offline");
        });
    }

    function wireCard(el, path) {
      if (!el) return;
      if (!VALID) {
        el.classList.add("is-disabled");
        el.removeAttribute("href");
        el.setAttribute("aria-disabled", "true");
        return;
      }
      el.href = BASE + path;
    }

    function togglePreview() {
      if (previewShown) {
        previewHost.innerHTML = "";
        previewHost.hidden = true;
        previewBtn.textContent = T.previewShow;
        previewShown = false;
        return;
      }
      if (!EMBEDDABLE) {
        previewNote.textContent = T.previewBlocked;
        previewNote.hidden = false;
        return;
      }
      previewNote.hidden = true;
      var f = document.createElement("iframe");
      f.className = "vc-frame";
      f.src = BASE + LAB_PATH;
      f.title = T.frameTitle;
      f.setAttribute("referrerpolicy", "no-referrer");
      f.setAttribute("loading", "lazy");
      previewHost.appendChild(f);
      previewHost.hidden = false;
      previewBtn.textContent = T.previewHide;
      previewShown = true;
    }

    if (updatedEl && cfg.updated) updatedEl.textContent = String(cfg.updated);
    if (noteEl && cfg.note) { noteEl.textContent = String(cfg.note); noteEl.hidden = false; }
    if (retryBtn) retryBtn.addEventListener("click", probe);
    wireCard($("vc-ecoli"), LAB_PATH);
    wireCard($("vc-sal"), SAL_PATH);
    if (previewBtn) previewBtn.addEventListener("click", togglePreview);

    probe();
    setInterval(function () { if (!document.hidden) probe(); }, INTERVAL_MS);
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) probe();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
