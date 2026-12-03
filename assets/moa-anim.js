/* YB1-X7 乏氧选择性动画 —— canvas 实时绘制，无视频文件
 *
 * 画的是什么:菌株在肿瘤乏氧区增殖、在正常组织的有氧环境中裂解清除。
 * ⚠ 口径:只画"药到哪里去",不画肿瘤缩小、不画疗效。颜色沿用已发表的机理图 ——
 *   菌株=红、氧=青、乏氧区=深蓝。改之前先看 ../台账.md 的口径一节。
 */
(function () {
  "use strict";
  var cv = document.getElementById("moa-canvas");
  if (!cv || !cv.getContext) return;
  var ctx = cv.getContext("2d");
  var caps = [].slice.call(document.querySelectorAll("[data-moa-cap]"));

  var NAVY = "#004797", CORE = "#0a2a52", RED = "#d9433f", O2 = "#5ec8e8";
  var LOOP = 22;                    // 一圈 22 秒
  var W = 0, H = 0, dpr = 1;

  function resize() {
    var w = cv.clientWidth || 800;
    var h = Math.round(w * 9 / 16);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    cv.style.height = h + "px";
    W = w; H = h;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // —— 肿瘤轮廓:极坐标上几个正弦叠加,形状固定不抖 ——
  function blobPath(cx, cy, r, squash) {
    ctx.beginPath();
    for (var a = 0; a <= Math.PI * 2 + 0.01; a += Math.PI / 60) {
      var k = 1 + 0.10 * Math.sin(3 * a + 0.7) + 0.06 * Math.sin(5 * a + 2.1)
                + 0.04 * Math.sin(8 * a + 4.2);
      var x = cx + Math.cos(a) * r * k;
      var y = cy + Math.sin(a) * r * k * squash;
      a === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  // —— 菌株:胶囊形菌体 + 正弦鞭毛 ——
  function drawRod(x, y, ang, len, alpha, t) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y); ctx.rotate(ang);
    var w = len * 0.42;
    // 鞭毛
    ctx.beginPath();
    ctx.moveTo(-len / 2, 0);
    for (var i = 0; i <= 14; i++) {
      var p = i / 14;
      ctx.lineTo(-len / 2 - p * len * 0.85,
                 Math.sin(p * 7 - t * 9) * w * 0.55 * p);
    }
    ctx.strokeStyle = RED; ctx.globalAlpha = alpha * 0.55;
    ctx.lineWidth = Math.max(0.8, len * 0.075); ctx.lineCap = "round";
    ctx.stroke();
    // 菌体
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    if (ctx.roundRect) { ctx.roundRect(-len / 2, -w / 2, len, w, w / 2); }
    else {
      ctx.moveTo(-len / 2 + w / 2, -w / 2);
      ctx.arcTo(len / 2, -w / 2, len / 2, w / 2, w / 2);
      ctx.arcTo(len / 2, w / 2, -len / 2, w / 2, w / 2);
      ctx.arcTo(-len / 2, w / 2, -len / 2, -w / 2, w / 2);
      ctx.arcTo(-len / 2, -w / 2, len / 2, -w / 2, w / 2);
    }
    ctx.fillStyle = RED; ctx.fill();
    ctx.beginPath();                       // 高光
    ctx.ellipse(-len * 0.1, -w * 0.18, len * 0.22, w * 0.16, 0, 0, 7);
    ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.fill();
    ctx.restore();
  }

  // —— 固定随机:同一个 i 永远给同一组参数,循环才接得上 ——
  function rnd(i, s) { var v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); }

  var N_IN = 26, N_OUT = 16, N_O2 = 90;

  function frame(now) {
    var t = (now / 1000) % LOOP;
    var cx = W * 0.42, cy = H * 0.52, R = Math.min(W, H) * 0.40;

    ctx.clearRect(0, 0, W, H);

    // 组织底色
    var bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#eef2f8"); bg.addColorStop(1, "#e3e9f2");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    // 正常组织里的细胞纹理
    ctx.save();
    for (var c = 0; c < 26; c++) {
      var ux = rnd(c, 1) * W, uy = rnd(c, 2) * H, ur = 10 + rnd(c, 3) * 16;
      ctx.beginPath(); ctx.ellipse(ux, uy, ur, ur * 0.78, rnd(c, 4) * 3, 0, 7);
      ctx.fillStyle = "rgba(255,255,255,.55)"; ctx.fill();
      ctx.strokeStyle = "rgba(0,71,151,.07)"; ctx.lineWidth = 1; ctx.stroke();
    }
    ctx.restore();

    // 肿瘤:外圈(富氧边缘)→ 内核(乏氧)
    ctx.save();
    blobPath(cx, cy, R, 0.86);
    var g1 = ctx.createRadialGradient(cx, cy, R * 0.15, cx, cy, R * 1.1);
    g1.addColorStop(0, "#15406f"); g1.addColorStop(1, "rgba(21,64,111,.55)");
    ctx.fillStyle = g1; ctx.fill();
    blobPath(cx, cy, R * 0.60, 0.86);
    var g2 = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 0.7);
    g2.addColorStop(0, "#06192f"); g2.addColorStop(1, CORE);
    ctx.fillStyle = g2; ctx.fill();
    ctx.restore();

    // 氧分子:正常组织多,肿瘤外圈少,乏氧核心几乎没有
    for (var o = 0; o < N_O2; o++) {
      var ox = (rnd(o, 5) * W + t * (6 + rnd(o, 6) * 10)) % W;
      var oy = (rnd(o, 7) * H + Math.sin(t * 0.6 + o) * 6 + H) % H;
      var d = Math.hypot((ox - cx) / 1, (oy - cy) / 0.86) / R;
      var a = d > 1.02 ? 0.95 : d > 0.62 ? 0.28 : 0.0;
      if (a <= 0.01) continue;
      ctx.beginPath(); ctx.arc(ox, oy, 2.6, 0, 7);
      ctx.fillStyle = O2; ctx.globalAlpha = a; ctx.fill();
      ctx.globalAlpha = 1;
    }

    // 乏氧核心里的菌株:先少后多(增殖),循环末尾淡出接回开头
    var grow = t < 3 ? 0 : t < 13 ? (t - 3) / 10 : 1;
    var fade = t > LOOP - 1.6 ? (LOOP - t) / 1.6 : 1;
    var nIn = Math.round(N_IN * (0.18 + 0.82 * grow));
    for (var i = 0; i < nIn; i++) {
      var ang = rnd(i, 11) * 6.283;
      var rad = Math.sqrt(rnd(i, 12)) * R * 0.52;
      var bx = cx + Math.cos(ang) * rad + Math.sin(t * 0.8 + i) * 3;
      var by = cy + Math.sin(ang) * rad * 0.86 + Math.cos(t * 0.7 + i * 1.3) * 3;
      var born = i / N_IN * 10 + 3;        // 出现时刻
      var ap = i < 5 ? 1 : Math.min(1, Math.max(0, (t - born) / 0.8));
      drawRod(bx, by, rnd(i, 13) * 6.283 + Math.sin(t * 0.5 + i) * 0.25,
              Math.min(W, H) * 0.052, ap * fade, t + i);
    }

    // 正常组织里的菌株:进入 → 裂解清除
    for (var j = 0; j < N_OUT; j++) {
      var ph = (t / LOOP + rnd(j, 21)) % 1;   // 各自的生命周期
      var sx = rnd(j, 22) * W, sy = rnd(j, 23) * H;
      var dd = Math.hypot(sx - cx, (sy - cy) / 0.86) / R;
      if (dd < 1.15) continue;                // 只画肿瘤外面的
      var drift = ph * 26;
      var px = sx + Math.cos(rnd(j, 24) * 6.283) * drift;
      var py = sy + Math.sin(rnd(j, 24) * 6.283) * drift;
      if (ph < 0.55) {                        // 存活段
        drawRod(px, py, rnd(j, 25) * 6.283, Math.min(W, H) * 0.048,
                Math.min(1, ph / 0.1) * fade, t + j);
      } else if (ph < 0.78) {                 // 裂解:碎片扩散淡出
        var k = (ph - 0.55) / 0.23;
        for (var f = 0; f < 7; f++) {
          var fa = f / 7 * 6.283 + rnd(j, 26) * 6;
          var fr = k * Math.min(W, H) * 0.045;
          ctx.beginPath();
          ctx.arc(px + Math.cos(fa) * fr, py + Math.sin(fa) * fr,
                  Math.max(0.6, 2.4 * (1 - k)), 0, 7);
          ctx.fillStyle = RED; ctx.globalAlpha = (1 - k) * 0.75 * fade;
          ctx.fill(); ctx.globalAlpha = 1;
        }
      }
    }

    // 乏氧核心的轻微呼吸感
    ctx.save();
    blobPath(cx, cy, R * 0.60, 0.86);
    ctx.strokeStyle = "rgba(94,200,232," + (0.10 + 0.06 * Math.sin(t * 1.4)) + ")";
    ctx.lineWidth = 1.5; ctx.stroke();
    ctx.restore();

    // 分段字幕
    if (caps.length) {
      var seg = t < 4 ? 0 : t < 13 ? 1 : 2;
      for (var s = 0; s < caps.length; s++) caps[s].classList.toggle("on", s === seg);
    }
    raf = requestAnimationFrame(frame);
  }

  var raf = null, running = false;
  function start() { if (!running) { running = true; raf = requestAnimationFrame(frame); } }
  function stop() { if (running) { running = false; cancelAnimationFrame(raf); } }

  resize();
  window.addEventListener("resize", function () { resize(); if (!running) frame(0); });

  // 不在视口里就不跑,省电
  if (window.IntersectionObserver) {
    new IntersectionObserver(function (es) {
      es[0].isIntersecting ? start() : stop();
    }, { threshold: 0.1 }).observe(cv);
  } else { start(); }

  // 用户设了"减少动态效果"就只画一帧静态图
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) {
    stop(); frame(14000);
    if (caps.length) caps.forEach(function (c) { c.classList.add("on"); });
  }
})();
