/* YB1-X7 机理动画 —— canvas 实时绘制，四个镜头的连续叙事，无视频文件
 *
 * 镜头:① 菌体特写 ② 推近看载荷 ③ 拉远:有氧处裂解清除 ④ 推入乏氧区:增殖富集
 * 做法学 T3 Pharma 首屏:主体占满画面、景深虚化、画面内不写字。
 * ⚠ 口径:只画"药到哪里去",不画肿瘤缩小、不写疗效。颜色沿用已发表机理图:
 *   菌株=红、DTA=浅蓝、LLO=紫、氧=青、乏氧区=深蓝。改之前看 ../台账.md 口径一节。
 */
(function () {
  "use strict";
  var cv = document.getElementById("moa-canvas");
  if (!cv || !cv.getContext) return;
  var ctx = cv.getContext("2d");
  var caps = [].slice.call(document.querySelectorAll("[data-moa-cap]"));

  var RED = "#d9433f", RED_D = "#a32b28", RED_L = "#f08a86";
  var DTA = "#9fd4ef", LLO = "#8b6fc7", O2C = "#5ec8e8";
  var LOOP = 26, W = 0, H = 0, dpr = 1, bg = null;

  function rnd(i, s) { var v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function clamp01(t) { return t < 0 ? 0 : t > 1 ? 1 : t; }

  /* 组织背景:只画一次,之后靠位移做视差,省性能 */
  function buildBg() {
    bg = document.createElement("canvas");
    var s = 1.6;                      // 画大一点,平移时不露边
    bg.width = Math.round(W * s * dpr); bg.height = Math.round(H * s * dpr);
    var b = bg.getContext("2d");
    b.scale(dpr, dpr);
    var w = W * s, h = H * s;
    var g = b.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, "#f2e9e6"); g.addColorStop(.5, "#e8dcd9"); g.addColorStop(1, "#dcd0d0");
    b.fillStyle = g; b.fillRect(0, 0, w, h);
    for (var i = 0; i < 90; i++) {           // 组织细胞
      var x = rnd(i, 1) * w, y = rnd(i, 2) * h, r = 26 + rnd(i, 3) * 70;
      var rg = b.createRadialGradient(x - r * .3, y - r * .3, r * .1, x, y, r);
      rg.addColorStop(0, "rgba(255,255,255,.55)");
      rg.addColorStop(1, "rgba(198,170,170,.18)");
      b.beginPath(); b.ellipse(x, y, r, r * (.65 + rnd(i, 4) * .3), rnd(i, 5) * 3, 0, 7);
      b.fillStyle = rg; b.fill();
      b.strokeStyle = "rgba(150,110,110,.10)"; b.lineWidth = 1.4; b.stroke();
    }
    for (var j = 0; j < 7; j++) {            // 血管
      b.beginPath();
      var yy = rnd(j, 6) * h;
      b.moveTo(-40, yy);
      b.bezierCurveTo(w * .3, yy + (rnd(j, 7) - .5) * h * .5,
                      w * .7, yy + (rnd(j, 8) - .5) * h * .5, w + 40, rnd(j, 9) * h);
      b.strokeStyle = "rgba(190,120,120,.13)";
      b.lineWidth = 16 + rnd(j, 10) * 40; b.stroke();
    }
    var bb = document.createElement("canvas");
    bb.width = bg.width; bb.height = bg.height;
    var c2 = bb.getContext("2d");
    c2.filter = "blur(" + Math.round(W * 0.012) + "px)";
    c2.drawImage(bg, 0, 0);
    bg = bb;
  }

  /* data-fit="cover":画布由 CSS 撑满(首屏背景),高度听 CSS 的,不要自己设 style.height,
   * 否则和 inset:0 打架。没这个属性时还是老样子:按 16:9 算高。 */
  var COVER = cv.getAttribute("data-fit") === "cover";
  function resize() {
    var w = cv.clientWidth || 800;
    var h = COVER ? (cv.clientHeight || Math.round(w * 9 / 16)) : Math.round(w * 9 / 16);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    if (!COVER) cv.style.height = h + "px";
    W = w; H = h; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildBg();
  }

  /* 一只菌:len 决定尺度,cargo>0 时画出体内载荷 */
  function bacterium(x, y, ang, len, t, opt) {
    opt = opt || {};
    var a = opt.alpha == null ? 1 : opt.alpha;
    if (a <= .01) return;
    var w = len * 0.40;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(x, y); ctx.rotate(ang);
    if (opt.blur) ctx.filter = "blur(" + opt.blur + "px)";

    // 鞭毛:两根,相位错开
    for (var f = 0; f < 2; f++) {
      ctx.beginPath(); ctx.moveTo(-len / 2, 0);
      for (var i = 1; i <= 18; i++) {
        var p = i / 18;
        ctx.lineTo(-len / 2 - p * len * .95,
                   Math.sin(p * 8 - t * 11 + f * 2.1) * w * .70 * p + (f - .5) * w * .3);
      }
      ctx.strokeStyle = RED; ctx.globalAlpha = a * (.45 - f * .15);
      ctx.lineWidth = Math.max(.7, len * .05); ctx.lineCap = "round"; ctx.stroke();
    }
    ctx.globalAlpha = a;

    // 菌体:短轴渐变 + 内缩高光 + 暗边
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(-len / 2, -w / 2, len, w, w / 2);
    else {
      ctx.moveTo(-len / 2 + w / 2, -w / 2);
      ctx.arcTo(len / 2, -w / 2, len / 2, w / 2, w / 2);
      ctx.arcTo(len / 2, w / 2, -len / 2, w / 2, w / 2);
      ctx.arcTo(-len / 2, w / 2, -len / 2, -w / 2, w / 2);
      ctx.arcTo(-len / 2, -w / 2, len / 2, -w / 2, w / 2);
    }
    var g = ctx.createLinearGradient(0, -w / 2, 0, w / 2);
    g.addColorStop(0, RED_L); g.addColorStop(.42, RED); g.addColorStop(1, RED_D);
    ctx.fillStyle = g; ctx.fill();
    ctx.save(); ctx.clip();
    var hx = -len * .08, hy = -w * .27;               // 高光:中心亮,向外羽化
    var hg = ctx.createRadialGradient(hx, hy, 0, hx, hy, len * .34);
    hg.addColorStop(0, "rgba(255,255,255,.50)");
    hg.addColorStop(.55, "rgba(255,255,255,.18)");
    hg.addColorStop(1, "rgba(255,255,255,0)");
    ctx.save(); ctx.translate(hx, hy); ctx.scale(1, .36); ctx.translate(-hx, -hy);
    ctx.beginPath(); ctx.arc(hx, hy, len * .34, 0, 7);
    ctx.fillStyle = hg; ctx.fill(); ctx.restore();
    if (opt.cargo) {                                  // 载荷颗粒
      var n = Math.round(11 * opt.cargo);
      for (var c = 0; c < n; c++) {
        var cxp = (-.38 + rnd(c, 31) * .76) * len;
        var cyp = (-.26 + rnd(c, 32) * .52) * w;
        var cr = w * (.055 + rnd(c, 33) * .035);
        var col = c % 2 ? DTA : LLO;
        ctx.beginPath(); ctx.arc(cxp + Math.sin(t * 1.6 + c) * w * .04, cyp, cr, 0, 7);
        ctx.fillStyle = col; ctx.globalAlpha = a * opt.cargo * .80; ctx.fill();
        ctx.beginPath(); ctx.arc(cxp - cr * .3, cyp - cr * .3, cr * .38, 0, 7);
        ctx.fillStyle = "rgba(255,255,255,.45)"; ctx.fill();
        ctx.globalAlpha = a;
      }
    }
    ctx.restore();
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(-len / 2, -w / 2, len, w, w / 2);
    ctx.strokeStyle = "rgba(90,20,18,.45)"; ctx.lineWidth = Math.max(.6, len * .022); ctx.stroke();
    ctx.restore();
  }

  function oxygen(x, y, r, a) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7);
    ctx.fillStyle = O2C; ctx.globalAlpha = a; ctx.fill();
    ctx.beginPath(); ctx.arc(x - r * .3, y - r * .3, r * .4, 0, 7);
    ctx.fillStyle = "rgba(255,255,255,.75)"; ctx.fill();
    ctx.globalAlpha = 1;
  }

  /* 背景:按镜头给不同的缩放与位移 */
  function drawBg(zoom, ox, oy) {
    var bw = bg.width / dpr, bh = bg.height / dpr;
    var w = bw * zoom, h = bh * zoom;
    ctx.drawImage(bg, (W - w) / 2 + ox, (H - h) / 2 + oy, w, h);
  }

  function vignette() {
    var g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .32, W / 2, H / 2, Math.max(W, H) * .78);
    g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(30,18,22,.30)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }

  // ① 菌体特写 ② 推近看载荷
  function shotHero(u, t, cargo) {
    drawBg(lerp(1.5, 1.15, u), Math.sin(t * .18) * 26, Math.cos(t * .14) * 16);
    for (var d = 0; d < 7; d++) {                       // 远景菌体,虚化
      var dx = ((rnd(d, 41) + t * .035) % 1.3 - .15) * W;
      var dy = (.12 + rnd(d, 42) * .76) * H + Math.sin(t * .5 + d) * 8;
      bacterium(dx, dy, rnd(d, 43) * 6.28 + Math.sin(t * .3 + d) * .2,
                Math.min(W, H) * (.10 + rnd(d, 44) * .06), t + d,
                { alpha: .30, blur: 3.5 });
    }
    var L = Math.min(W, H) * lerp(1.00, 1.34, ease(u));
    var bx = W * .58 + Math.sin(t * .42) * W * .018;
    var by = H * .52 + Math.cos(t * .33) * H * .035;
    bacterium(bx, by, -0.20 + Math.sin(t * .35) * .05, L, t, { cargo: cargo });
    vignette();
  }

  // ③ 拉远:左侧有氧区裂解清除,右侧乏氧区留存
  function shotClear(u, t) {
    drawBg(lerp(1.15, 1.0, ease(u)), -u * 30, 0);
    var cx = W * 1.02, cy = H * .5, R = Math.min(W, H) * lerp(.35, .95, ease(u));
    ctx.save();                                          // 乏氧区从右边推进来
    ctx.beginPath();
    for (var a2 = 0; a2 <= 6.3; a2 += Math.PI / 48) {
      var kk = 1 + .07 * Math.sin(3 * a2 + 1.1) + .045 * Math.sin(5 * a2 + t * .25);
      var px2 = cx + Math.cos(a2) * R * 1.25 * kk, py2 = cy + Math.sin(a2) * R * 1.5 * kk;
      a2 === 0 ? ctx.moveTo(px2, py2) : ctx.lineTo(px2, py2);
    }
    ctx.closePath();
    var tg = ctx.createRadialGradient(cx, cy, R * .2, cx, cy, R * 1.4);
    tg.addColorStop(0, "#06192f"); tg.addColorStop(.55, "#123a63"); tg.addColorStop(1, "rgba(18,58,99,0)");
    ctx.fillStyle = tg; ctx.fill(); ctx.restore();

    for (var o = 0; o < 46; o++) {                       // 氧:只在左半边
      var ox = (rnd(o, 51) * W * .95 + t * 9) % (W * .95);
      var oy = (rnd(o, 52) * H + Math.sin(t * .7 + o) * 7 + H) % H;
      if (Math.hypot(ox - cx, (oy - cy) * .8) < R * 1.2) continue;
      oxygen(ox, oy, 3.2, .85);
    }
    for (var i = 0; i < 12; i++) {                       // 有氧处:裂解
      var ph = (t * .42 + rnd(i, 53)) % 1;
      var px = rnd(i, 54) * W * .80 + Math.cos(rnd(i, 55) * 6.28) * ph * 30;
      var py = rnd(i, 56) * H + Math.sin(rnd(i, 55) * 6.28) * ph * 30;
      if (Math.hypot(px - cx, (py - cy) * .8) < R * 1.1) continue;
      var sz = Math.min(W, H) * (.085 + rnd(i, 57) * .05);
      if (ph < .55) {
        bacterium(px, py, rnd(i, 58) * 6.28, sz, t + i,
                  { alpha: clamp01(ph / .08) * (1 - clamp01((ph - .42) / .13)),
                    blur: rnd(i, 59) > .6 ? 2 : 0, cargo: .5 });
      } else if (ph < .80) {
        var k = (ph - .55) / .25;
        for (var f = 0; f < 9; f++) {
          var fa = f / 9 * 6.28 + rnd(i, 60) * 6;
          var fr = ease(k) * sz * 1.5;
          ctx.beginPath();
          ctx.arc(px + Math.cos(fa) * fr, py + Math.sin(fa) * fr, Math.max(.8, sz * .12 * (1 - k)), 0, 7);
          ctx.fillStyle = f % 3 ? RED : DTA;
          ctx.globalAlpha = (1 - k) * .8; ctx.fill(); ctx.globalAlpha = 1;
        }
      }
    }
    for (var m = 0; m < 5; m++) {                        // 几只正游向乏氧区
      var mp = (t * .16 + rnd(m, 61)) % 1;
      bacterium(lerp(-W * .1, cx - R * .5, mp), (.18 + rnd(m, 62) * .64) * H + Math.sin(t + m) * 10,
                Math.sin(t * .4 + m) * .18, Math.min(W, H) * .10, t + m,
                { alpha: clamp01(mp / .12) * clamp01((1 - mp) / .12), cargo: .6 });
    }
    vignette();
  }

  // ④ 推入乏氧区:增殖富集
  function shotCore(u, t) {
    ctx.fillStyle = "#06192f"; ctx.fillRect(0, 0, W, H);
    ctx.save();
    var g = ctx.createRadialGradient(W * .45, H * .45, 0, W * .5, H * .5, Math.max(W, H) * .75);
    g.addColorStop(0, "#14406d"); g.addColorStop(1, "#04101f");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
    for (var c = 0; c < 16; c++) {                       // 乏氧区里的肿瘤细胞轮廓
      var x = rnd(c, 71) * W, y = rnd(c, 72) * H, r = Math.min(W, H) * (.10 + rnd(c, 73) * .16);
      ctx.beginPath(); ctx.ellipse(x, y + Math.sin(t * .2 + c) * 4, r, r * .8, rnd(c, 74) * 3, 0, 7);
      ctx.fillStyle = "rgba(255,255,255,.035)"; ctx.fill();
      ctx.strokeStyle = "rgba(94,200,232,.10)"; ctx.lineWidth = 1.4; ctx.stroke();
    }
    var n = Math.round(lerp(7, 26, ease(clamp01(u * 1.25))));
    for (var i = 0; i < n; i++) {
      var ang = rnd(i, 81) * 6.28, rad = Math.sqrt(rnd(i, 82)) * Math.min(W, H) * .62;
      var bx = W * .5 + Math.cos(ang) * rad * 1.25 + Math.sin(t * .6 + i) * 6;
      var by = H * .5 + Math.sin(ang) * rad + Math.cos(t * .5 + i * 1.3) * 6;
      var z = rnd(i, 83);
      bacterium(bx, by, rnd(i, 84) * 6.28 + Math.sin(t * .4 + i) * .3,
                Math.min(W, H) * lerp(.07, .17, z), t + i,
                { alpha: clamp01((u * 26 - i) / 2) * lerp(.55, 1, z),
                  blur: z < .25 ? 2.5 : 0, cargo: .8 });
    }
    vignette();
  }


  /* ---- 声音:Web Audio 合成的底 + 浏览器自带的语音朗读 -------------------
   * 两条线:
   * ① 过程配音 —— 镜头一换就念那一镜的文案。念的就是 figcaption 里那四句,
   *    不另写一套,所以改文案配音跟着变,中英文各走各的 <html lang>。
   * ② 底 —— 科技感的铺底(纯正弦 + 稀疏的数据点),音量压得很低,念白时再压一半。
   *    12-04 原来那层宽带噪声(组织质感)用户反馈"太吵",整层去掉了。
   * 浏览器一律禁止带声音的自动播放,所以默认静音、点了才建 AudioContext。
   * 口径:只做底噪和念白,不加心跳、警报一类有临床暗示的音效。
   */
  var A = null, sndOn = false, visible = false, curShot = 0;
  var BED = .012, DUCK = .004;            // 铺底音量 / 念白时压到多少
  // 12-04 用户三次说"太吵":.22 → .055 → .028 → .012。念白是主角,
  // 底只是不让画面发干。再嫌大就把 BED 设成 0,整层底就没了,念白照常。

  var TONE = [
    { cut: 560,  gap: [2.6, 1.6], oct: 1,  pad: .85 },   // ① 特写:近
    { cut: 1000, gap: [1.9, 1.2], oct: 1,  pad: 1.0 },   // ② 载荷:亮一点
    { cut: 2400, gap: [1.0, 0.7], oct: 2,  pad: .75 },   // ③ 清除:密、脆
    { cut: 640,  gap: [2.2, 1.8], oct: .5, pad: 1.0 }    // ④ 乏氧区:沉
  ];
  var PENT = [392.0, 440.0, 523.3, 587.3, 784.0];        // 五声音阶,不会出半音

  function buildAudio() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    var ac = new AC();
    var out = ac.createGain(); out.gain.value = 0; out.connect(ac.destination);

    var lp = ac.createBiquadFilter();
    lp.type = "lowpass"; lp.frequency.value = TONE[0].cut; lp.Q.value = .7;
    lp.connect(out);

    var pad = ac.createGain(); pad.gain.value = .5; pad.connect(lp);
    var freqs = [110, 164.8, 220], vols = [.40, .20, .10];   // 根音 + 五度 + 八度
    for (var i = 0; i < 3; i++) {
      var o = ac.createOscillator();
      o.type = "sine"; o.frequency.value = freqs[i];
      o.detune.value = (i - 1) * 5;
      var g = ac.createGain(); g.gain.value = vols[i];
      o.connect(g); g.connect(pad); o.start();
    }
    var lfo = ac.createOscillator(); lfo.frequency.value = .048;   // 很慢的呼吸
    var lg = ac.createGain(); lg.gain.value = .18;
    lfo.connect(lg); lg.connect(pad.gain); lfo.start();

    return { ac: ac, out: out, lp: lp, pad: pad };
  }

  function shotTone(k) {
    if (!A) return;
    var n = A.ac.currentTime, T = TONE[k];
    A.lp.frequency.setTargetAtTime(T.cut, n, .35);
    A.pad.gain.setTargetAtTime(T.pad * .5, n, .35);
  }

  /* 数据点:短促的正弦,带一个八度泛音,听着像扫描/读数 */
  function blip(when, freq, vol) {
    var g = A.ac.createGain();
    g.gain.setValueAtTime(.0001, when);
    g.gain.linearRampToValueAtTime(vol, when + .008);
    g.gain.exponentialRampToValueAtTime(.0001, when + .42);
    g.connect(A.out);
    var o = A.ac.createOscillator(); o.type = "sine"; o.frequency.value = freq;
    var o2 = A.ac.createOscillator(); o2.type = "sine"; o2.frequency.value = freq * 2;
    var g2 = A.ac.createGain(); g2.gain.value = .30;
    o.connect(g); o2.connect(g2); g2.connect(g);
    o.start(when); o2.start(when); o.stop(when + .45); o2.stop(when + .45);
  }

  var evT = 0;
  function events(k, t) {
    if (t + .5 < evT) evT = 0;                       // 循环回到开头
    if (t < evT) return;
    var T = TONE[k], n = A.ac.currentTime + .02;
    blip(n, PENT[Math.floor(Math.random() * PENT.length)] * T.oct, .006);
    evT = t + T.gap[0] + Math.random() * T.gap[1];
  }

  function bedGain(v, sec) {
    if (!A) return;
    var n = A.ac.currentTime;
    A.out.gain.cancelScheduledValues(n);
    A.out.gain.setValueAtTime(A.out.gain.value, n);
    A.out.gain.linearRampToValueAtTime(v, n + sec);
  }
  function sndFade(on) { bedGain(on ? BED : 0, on ? 1.0 : .4); }
  function duck(on) { if (sndOn && visible) bedGain(on ? DUCK : BED, on ? .25 : .8); }

  /* ---- 念白 ---- */
  var SS = window.speechSynthesis;

  /* 挑发音人。要紧的是最后那层兜底:macOS 的语音列表里塞着一堆恶搞音色
   * (Zarvox、Bubbles、Bad News、Grandma……),直接取第一个匹配语言的会中招。 */
  // ⚠ Eddy / Flo / Reed / Rocko / Sandy / Shelley 不在这张表里:它们是 Apple 新一代的
  //   正经语音,中英文都说得好,只是语气偏生活化。12-04 我一度把它们也拉黑了,
  //   结果是只装了这几个音的机器上一句都念不出来。真正的恶搞音色是下面这些。
  var JOKE = /^(Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Deranged|Fred|Good News|Grandma|Grandpa|Hysterical|Jester|Junior|Kathy|Organ|Pipe Organ|Princess|Ralph|Superstar|Trinoids|Whisper|Wobble|Zarvox)\b/;

  function pickVoice(lang) {
    var vs = (SS.getVoices && SS.getVoices()) || [], base = lang.split("-")[0];
    var pref = base === "zh"
      ? ["Tingting", "婷婷", "Meijia", "Mei-Jia", "Siri", "Xiaoxiao", "Yunxi", "Yunyang",
         "Huihui", "Yaoyao", "Google 普通话", "Google Mandarin"]
      : ["Samantha", "Ava", "Allison", "Siri", "Google US English", "Aria", "Zira", "Karen", "Daniel"];
    var hit = [];
    for (var i = 0; i < vs.length; i++)
      if (vs[i].lang.replace("_", "-").indexOf(base) === 0) hit.push(vs[i]);
    if (!hit.length) return null;
    for (var p = 0; p < pref.length; p++)
      for (var j = 0; j < hit.length; j++)
        if (hit[j].name.indexOf(pref[p]) >= 0) return hit[j];
    for (var k = 0; k < hit.length; k++)
      if (hit[k]["default"] && !JOKE.test(hit[k].name)) return hit[k];
    for (var m = 0; m < hit.length; m++)
      if (!JOKE.test(hit[m].name)) return hit[m];
    return null;                      // 全是恶搞音色,宁可不念
  }

  function speak(i) {
    if (!SS || !caps[i]) return false;
    var txt = caps[i].textContent.replace(/\s+/g, " ").trim();
    if (!txt) return false;
    var lang = document.documentElement.lang || "zh-CN";
    var v = pickVoice(lang);
    if (!v) return false;                          // 没有能用的发音人就不念
    try { SS.cancel(); } catch (e) {}              // 不排队,永远只念当前这一句
    var rate = lang.indexOf("zh") === 0 ? .92 : .95;
    var done = function () {
      duck(false);
      uEnd = clamp01((clockEl - shotT0) / baseDur(shotIdx));
      nextAt = clockEl + GAP;
    };
    // 药名拆出来单独加速念:合成器把 "YB1-X7" 一个字母一个字母往外蹦,
    // 按正常语速听着拖沓(12-04 用户:"YB1-X7 可以读的稍微快点")。
    var parts = txt.split(/(YB1-X7)/).filter(function (x) { return x !== ""; });
    for (var k = 0; k < parts.length; k++) {
      var u = new SpeechSynthesisUtterance(parts[k]);
      u.lang = lang; u.voice = v; u.pitch = 1; u.volume = 1;
      u.rate = parts[k] === "YB1-X7" ? Math.min(rate * 1.45, 2) : rate;
      if (k === 0) u.onstart = function () { duck(true); };
      if (k === parts.length - 1) { u.onend = done; u.onerror = done; }
      SS.speak(u);                                 // 连着塞进去,中间几乎没有缝
    }
    nextAt = clockEl + 20;                         // 兜底:onend 丢了也不会卡住
    return true;
  }

  function hush() { if (SS) try { SS.cancel(); } catch (e) {} duck(false); nextAt = Infinity; }

  var SHOTS = [
    { end: 6,  cap: 0 },   // 特写
    { end: 12, cap: 1 },   // 载荷
    { end: 19, cap: 2 },   // 清除
    { end: 26, cap: 3 }    // 富集
  ];
  var FADE = 0.9;

  function render(t, s, u, inShot) {
    ctx.clearRect(0, 0, W, H);
    if (sndOn && A) events(s, t);

    function draw(k, uu) {
      if (k === 0) shotHero(uu, t, clamp01((uu - .55) / .4));
      else if (k === 1) shotHero(uu, t, 1);
      else if (k === 2) shotClear(uu, t);
      else shotCore(uu, t);
    }
    draw(s, u);
    if (everDrew && inShot < FADE) {               // 与上一镜交叠,循环接缝同理
      var p = inShot / FADE;
      ctx.save(); ctx.globalAlpha = 1 - p;
      draw((s + SHOTS.length - 1) % SHOTS.length, 1);
      ctx.restore();
    }
    everDrew = true;
    lastShot = s; curShot = s;
    if (caps.length) for (var c = 0; c < caps.length; c++) caps[c].classList.toggle("on", c === SHOTS[s].cap);
  }

  var GAP = .45;                       // 一句念完到切下一镜的间隔
  var raf = null, running = false, t0 = null, lastShot = -1;
  var clockEl = 0, shotIdx = 0, shotT0 = 0, nextAt = Infinity, everDrew = false;
  var uEnd = -1;                       // 念完那一刻镜头走到哪了(-1 = 还在念)

  function baseDur(k) { return SHOTS[k].end - (k ? SHOTS[k - 1].end : 0); }
  function fixedStart(k) { return k ? SHOTS[k - 1].end : 0; }
  function seqMode() { return sndOn && A && SS; }

  function enterShot(k, el) {
    shotIdx = k; shotT0 = el; nextAt = Infinity; uEnd = -1;
    shotTone(k);
    if (!speak(SHOTS[k].cap)) nextAt = el + baseDur(k);   // 念不了就按原时长走
  }

  function frame(now) {
    if (t0 === null) t0 = now;
    var el = (now - t0) / 1000;
    clockEl = el;
    var s, u, inShot;
    if (seqMode()) {
      if (el >= nextAt) enterShot((shotIdx + 1) % SHOTS.length, el);
      s = shotIdx; inShot = el - shotT0;
      u = clamp01(inShot / baseDur(s));            // 念得慢就停在终点等
      if (uEnd >= 0) {                             // 念得快:剩下的推拉在 GAP 里收尾
        var kk = 1 - clamp01((nextAt - el) / GAP);
        u = uEnd + (1 - uEnd) * ease(kk);
      }
    } else {
      var tt = el % LOOP, st = 0;
      s = SHOTS.length - 1;
      for (var i = 0; i < SHOTS.length; i++) { if (tt < SHOTS[i].end) { s = i; break; } st = SHOTS[i].end; }
      st = fixedStart(s);
      inShot = tt - st; u = inShot / baseDur(s);
    }
    render(el, s, u, inShot);
    raf = requestAnimationFrame(frame);
  }
  function start() {
    visible = true;
    if (!running) { running = true; raf = requestAnimationFrame(frame); }
    if (sndOn && A) { A.ac.resume(); sndFade(true); enterShot(curShot, clockEl); }
  }
  function stop() {
    visible = false;
    if (running) { running = false; cancelAnimationFrame(raf); }
    if (sndOn && A) { hush(); sndFade(false); }
  }

  resize();
  var rt;
  function reflow() {
    clearTimeout(rt);
    rt = setTimeout(function () { resize(); if (!running) still(); }, 180);
  }
  window.addEventListener("resize", reflow);
  // 首屏那块画布的高是跟着文字走的(字体加载完、折行变了都会变),
  // 光听 window.resize 会留下一张被拉长的画面,所以盯着元素本身。
  if (COVER && window.ResizeObserver) {
    new ResizeObserver(function () {
      if (cv.clientWidth !== W || cv.clientHeight !== H) reflow();
    }).observe(cv);
  }

  function still() { everDrew = false; render(8, 1, 1, 99); }

  var btn = document.getElementById("moa-snd");
  function wireSound() {
    if (!btn) return;
    if (!(window.AudioContext || window.webkitAudioContext)) return;   // 不支持就不露出按钮
    btn.hidden = false;
    btn.addEventListener("click", function () {
      if (!A) { A = buildAudio(); if (!A) { btn.hidden = true; return; } }
      sndOn = !sndOn;
      btn.classList.toggle("on", sndOn);
      btn.setAttribute("aria-pressed", sndOn ? "true" : "false");
      var lab = btn.querySelector("[data-snd-label]");
      if (lab) lab.textContent = btn.getAttribute(sndOn ? "data-on" : "data-off");
      if (sndOn) {
        A.ac.resume();
        if (SS && SS.getVoices) SS.getVoices();      // 先把语音列表催出来
        sndFade(visible);
        // 从当前这一镜接上,并当场念 —— 必须起在用户手势里,Safari 才放行
        enterShot(curShot, clockEl);
      } else {
        hush(); sndFade(false);
        // 交回固定时间轴,对齐到当前镜头的同一位置,画面不跳
        var into = Math.min(clockEl - shotT0, baseDur(curShot));
        t0 = performance.now() - 1000 * (fixedStart(curShot) + into);
      }
    });
  }

  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) {
    still();
    if (caps.length) for (var q = 0; q < caps.length; q++) caps[q].classList.add("on");
    return;
  }
  wireSound();
  if (window.IntersectionObserver) {
    new IntersectionObserver(function (es) { es[0].isIntersecting ? start() : stop(); },
                             { threshold: .15 }).observe(cv);
  } else start();
})();
