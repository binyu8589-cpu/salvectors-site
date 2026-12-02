/* cellmap_core.js — 细胞图共享纯工具单源（window.CMCORE）。正典 = salvagent/static/ 本文件，
 * salmonella/static/ 下同名文件为逐字节复制（静态资源复制、各页只引本树 URL——包隔离红线与 vendor/ 同款）。
 * 改任一侧必须同步复制另一侧，否则 tests/test_cellmap_core.py 的字节相等断言变红；
 * compute.js / sal_core.js 不再各自持有这批定义，只在 IIFE 顶部解构 window.CMCORE（CPX/SCPX 导出面不变）。
 * 收录标准 = 零闭包依赖（只用 document/window/自身参数/本文件工具）。P2 起另收录 API 基址
 * 漏斗（apiURL/apiFetch/单一健康探测 probeBackend → window.VC_BACKEND）与 i18n 骨架
 * （t/applyI18n/i18nBoot，表在 i18n.js、配置在 vcell_config.js——均两树逐字节复制），
 * 见 tests/test_api_funnel.py 与 tests/test_cellmap_primitives_js.py。P4a 起漏斗内加
 * 快照通道（opts.snapshot 描述符 + _SNAP_DUMPS 路由→dump 单一事实源表 + ko bundle 懒加载
 * + 快照模式 UI snapshotUI/onBackendMode）——VC_SNAPSHOT_ROOT 默认空串时全部分支不生效，
 * 行为与未引入时逐字节一致；细则见 tests/test_snapshot_resolver_js.py。S3 起另收录吸顶
 * 仪表轨的停驻折叠状态机（dockRail：只产 .vc-rail 的 is-stuck/is-docked 两 class，折叠
 * 样式全在 site_skin.css §6，脚本尾部自举，零闭包依赖）。
 * 带各文件模块状态的单元
 * （hashParse 用各端 CP_EA_SET、focusable 用各文件 hideTip、tip/moveTip 用 cp-tip 句柄）不进来，
 * 由同一测试的 twin-lock 清单看住。加载顺序：必须先于 compute.js / sal_core.js 求值
 * （解构 undefined 不报错、调用时才炸），两份 lab.html 与 audit_b1.html 的 script 顺序也被测试锁定。 */
window.CMCORE = (function () {
  "use strict";
  const el = (id) => document.getElementById(id);
  const NS = "http://www.w3.org/2000/svg";
  function svgEl(t, a) { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); return e; }
  function esc(s) { return (s == null ? "" : String(s)).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }
  // ── API 基址漏斗(P2): 全部 API 读取的唯一通道,两树同文。基址来自页面最先加载的
  // vcell_config.js(window.VC_API_BASE,默认 ""=同源——未注入时本层行为与基址化前
  // 逐字节一致);静态导出站/隧道实时层拓扑只改写那个配置文件,业务代码不感知。
  // 纪律(CLAUDE.md Web 架构节): 新端点一律经本漏斗;裸 fetch 由 tests/test_api_funnel.py 守门。
  function apiURL(path) { return (window.VC_API_BASE || "") + path; }
  // apiFetch = 漏斗唯一出口(P4a 扩快照通道)。opts.snapshot = {species?,view,cond,ko?,dump?}:
  // live/offline 态整体忽略(行为与基址化前逐字节一致);快照模式(VC_SNAPSHOT_ROOT 已配置、
  // 探测离线、manifest 核验通过)按描述符/路由路径把读定向到预计算文件——
  //   map WT   → <root>/<sp>/map/<view>/<cond>.json   (cond 键 '|' 于文件名规则转 '_')
  //   map+ko   → <root>/<sp>/ko/<view>/<cond>.json    (经 ko/index.json 判存在,懒加载+缓存+去重)
  //   无参 dump → <root>/<sp>/api/<name>.json          (经 _SNAP_DUMPS 路由→dump 单一事实源表;
  //             en 树且 manifest species[sp].dumps_en 收录 → <name>_en.json,S1/Y6 数据面双语)
  //   其余端点 → 合成 {ok:false,error:snapshot_*}(零网络请求)
  // 健康探测(o.probe)与快照地板内部读(o.snapRel: 相对 root 的文件路径)直连网络。
  // 返回恒为真 Response:快照命中=200+路由同形信封;不可服务=404+{ok:false,error:...}。
  function apiFetch(path, opts) {
    const o = opts || {};
    return _decide(path, o).then((r) => {
      if (r.synth) return _snapSynth(r.synth);
      if (r.bundle) return _snapBundleResp(r.bundle);
      return fetch(r.url, r.snap ? _snapInit(o) : o);   // 全漏斗唯一网络出口(live / offline / 快照文件读)
    });
  }
  // 快照文件读不带凭据头: 静态文件零鉴权,去掉自定义头(X-Auth-Token 等)=简单请求,
  // 跨源快照根只需静态服务器回一条 ACAO 即可读,无需预飞(OPTIONS)支持。
  function _snapInit(o) {
    const c = Object.assign({}, o);
    delete c.headers;
    delete c.snapshot;
    delete c.probe;
    return c;
  }
  // 路由判决: {url} 落网络 | {synth} 合成回包 | {bundle} KO bundle 懒加载 | {pend} 等健康判决。
  // 判决未定(快照根已配置、boot 探测在途)时挂起——「探测结论选数据源」,发请求的调用方零改动。
  function _decide(path, o) {
    const r = _route(path, o);
    if (!r.pend) return Promise.resolve(r);
    return _probeWait().then(() => _route(path, o));
  }
  async function api(path, opts) {
    // 统一契约(2026-11-25 体检 F1): HTTP 非 200 或业务 ok:false 一律 throw 中文错误——
    // 调用方的 `.data` 直取因此只在成功路径执行,服务端忙/参数错误不再变成
    // "Cannot read properties of undefined"。成功时原样返回信封({ok,data})。
    // P4a: opts 透传 apiFetch(快照描述符经此进入漏斗;headers 为调用方自带时以调用方为准)。
    const r = await apiFetch(path, Object.assign({ headers: { "X-Auth-Token": (window.AUTH_TOKEN || "") } }, opts || {}));
    if (r.status === 401) throw new Error("Authentication required: please sign in again");
    let j = null;
    try { j = await r.json(); } catch (_e) { throw new Error("Malformed service response (HTTP " + r.status + ")"); }
    if (j && j.ok === false) throw new Error(j.error || "The service returned invalid data; please try again later");
    return j;
  }
  // ── 单一健康探测(P2/规划 §2.3): 两 lab 页对后端活性的唯一探测——并发去重(同刻多组件
  // 共享同一 in-flight)+页面级缓存(有结论后非 force 调用不再发请求),1.5s AbortController
  // 超时。离线(=快照模式)由本函数低频重探(默认 90s;opts.reprobeMs 调 / opts.reprobe=false 关,
  // 重探沿用首次的 opts 故可链式关闭),在线态不重探。结果写 window.VC_BACKEND 供模式胶囊/
  // 快照回退(P3/P4)读取;返回 = 健康 JSON(在线)或 null(失败/超时/离线缓存),不 reject。
  // P4a 补三件(P2 复核): ①代守卫——只有当前 in-flight 探测清并发槽(旧代码先回包的探测会把
  // 后发探测的槽清掉,第三个调用方会重复发探测);②配置 VC_SNAPSHOT_ROOT 时,探测失败在同一
  // promise 链内核验快照地板(manifest 在=mode 'snapshot',缺=mode 'offline' 与今日离线一致),
  // 挂起的漏斗调用等本 promise 回来即可拿到最终模式;③低频重探计时器在 pagehide/页面隐藏时
  // 暂停、恢复可见立即补探——后台标签页不再空转打探测,「演示前才开机」场景回前台即解锁。
  // onBackendMode(fn): 每次结论落定(或已落定)时回调 (mode,payload),模式胶囊/快照 UI 钩这里。
  window.VC_BACKEND = { online: null, checked_at: 0, mode: "unknown", payload: null };
  let _probeP = null, _probeTimer = null, _probeGen = 0, _probeLast = null, _probePaused = false;
  const _modeHooks = [];
  function onBackendMode(fn) {
    _modeHooks.push(fn);
    const B = window.VC_BACKEND;
    if (B.mode !== "unknown") { try { fn(B.mode, B.payload); } catch (_e) {} }
  }
  function _probeSettle(gen) {
    if (gen === _probeGen) _probeP = null;                       // ①代守卫: 过期探测不清槽
    const B = window.VC_BACKEND;
    for (let i = 0; i < _modeHooks.length; i++) { try { _modeHooks[i](B.mode, B.payload); } catch (_e) {} }
  }
  function _probeReprobe(path, opts) {
    const B = window.VC_BACKEND;
    if (B.online !== false || opts.reprobe === false || _probeTimer) return;
    _probeLast = [path, Object.assign({}, opts, { force: true })];
    _probeTimer = setTimeout(() => { _probeTimer = null; probeBackend(path, _probeLast[1]); },
      opts.reprobeMs || 90000);   // 规划 §3.3 L3:覆盖「进站时后端死、中途上线」
  }
  function _probePause() { if (_probeTimer) { clearTimeout(_probeTimer); _probeTimer = null; _probePaused = true; } }
  function _probeWake() {
    if (!_probePaused) return;
    _probePaused = false;
    const B = window.VC_BACKEND;
    if (B.online === false && _probeLast) probeBackend(_probeLast[0], _probeLast[1]);   // 回前台立即补探
  }
  try { document.addEventListener("pagehide", _probePause); } catch (_e) {}
  try { document.addEventListener("visibilitychange", () => { if (document.hidden) _probePause(); else _probeWake(); }); } catch (_e) {}
  function probeBackend(path, opts) {
    opts = opts || {};
    const B = window.VC_BACKEND;
    if (!opts.force) {
      if (_probeP) return _probeP;                               // 并发去重
      if (B.online !== null) return Promise.resolve(B.payload);  // 页面级缓存(在线态/离线待低频重探)
    }
    const gen = ++_probeGen;
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), opts.timeout || 1500);
    _probeP = apiFetch(path || "/api/health", { signal: ctl.signal, probe: true })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null)
      .then((payload) => {
        clearTimeout(timer);
        B.payload = payload;
        B.online = !!payload;
        B.checked_at = Date.now();
        if (payload) { B.mode = "live"; _probeSettle(gen); return payload; }
        if (!(window.VC_SNAPSHOT_ROOT || "")) { B.mode = "snapshot"; _probeSettle(gen); _probeReprobe(path || "/api/health", opts); return null; }
        // ②快照根已配置 → 同链核验地板:manifest 在=快照模式;缺=offline(与今日离线一致)
        return _snapManifest(opts).then((ok) => {
          B.mode = ok ? "snapshot" : "offline";
          _probeSettle(gen);
          _probeReprobe(path || "/api/health", opts);
          return null;
        });
      });
    return _probeP;
  }
  // ── 快照地板(P4a/规划 §2.2·§3.3 L3): 状态机 = live(在线/未配置根,行为与今日一致)
  // → snapshot(根已配置+探测离线+manifest 核验通过) / offline(根配置了但 manifest 缺)。
  // pending = 根已配置而探测判决在途——漏斗数据读挂起等判决(「探测结论选数据源」)。
  // 判决在途含「探测已判离线、同链 manifest 核验还在飞」这一段:探测先同步写 B.online=false,
  // B.mode 要等 manifest 回包才落定——这段若报 offline,首个 WT 图读会误走 live 网络并在
  // 静态站 404(实测=图面闪 ~5 s 失败句后由 5 s 重试经快照补绘)。mode 仍 unknown = 判决
  // 未落,照 pending 挂起;mode 已落 offline(manifest 缺)才真离线。
  const _SNAP = { manifest: null, manifestP: null, bundles: new Map(), koIndex: {}, koIndexP: {} };
  function _snapState() {
    const B = window.VC_BACKEND;
    if (!(window.VC_SNAPSHOT_ROOT || "")) return "live";   // 未配置快照根:一切与未引入本层时逐字节一致
    if (B.online === true) return "live";
    if (B.online === false) {
      if (B.mode === "snapshot" && _SNAP.manifest) return "snapshot";
      if (B.mode === "unknown") return "pending";   // 探测判离线、manifest 核验在途:等判决,不误走 live
      return "offline";
    }
    return "pending";
  }
  function _snapJoin(rel) {
    const root = window.VC_SNAPSHOT_ROOT || "";
    return (/\/$/.test(root) ? root : root + "/") + rel;   // root 须直含 manifest.json(见 vcell_config.js)
  }
  function _snapManifest(opts) {
    if (_SNAP.manifest) return Promise.resolve(true);
    if (_SNAP.manifestP) return _SNAP.manifestP;
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), (opts && opts.manifestTimeout) || 3000);
    const p = apiFetch("manifest.json", { snapRel: 1, signal: ctl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("manifest HTTP " + r.status))))
      .then((m) => { _SNAP.manifest = m; return true; })
      .catch(() => false)
      .then((ok) => { clearTimeout(timer); _SNAP.manifestP = null; return ok; });
    _SNAP.manifestP = p;
    return p;
  }
  function _probeWait() {
    // 判决未定而页面又还没发过探测(罕见兜底): 漏斗代发一发,但 reprobe 策略不越权代定——
    // 有 _probeLast(页面探测过)就沿用其 opts(含其 reprobeMs),没有就一发定音不排下轮。
    return _probeP || probeBackend(_probeLast ? _probeLast[0] : undefined,
      _probeLast ? Object.assign({}, _probeLast[1]) : { reprobe: false });
  }
  function _route(path, o) {
    if (o.snapRel) return { url: _snapJoin(path), snap: 1 };       // 快照地板内部通道(manifest/索引/bundle/map/dump)
    if (o.probe) return { url: apiURL(path) };            // 模式探测器必须到网(快照态也靠它发现后端复活)
    const st = _snapState();
    if (st === "snapshot") return _snapRoute(path, o);
    if (st === "pending") return { pend: 1 };
    return { url: apiURL(path) };                          // live / offline(快照地板缺失) → 与今日一致
  }
  function _snapRoute(path, o) {
    if ((o.method || "GET").toUpperCase() !== "GET") return { synth: "snapshot_mode" };   // 快照=只读地板
    const sn = o.snapshot || {};
    const sp = sn.species || (path.indexOf("/sal/") === 0 ? "sal" : "ec");
    if (sn.view != null && sn.cond != null) return _snapRouteMap(sp, sn);                 // (a)/(b) map
    const name = sn.dump || (path.indexOf("?") < 0 ? _SNAP_DUMPS[path] : null);           // (c) 无参 dump
    if (name) {
      const spc = _SNAP.manifest && _SNAP.manifest.species && _SNAP.manifest.species[sp];
      if (!spc || !(spc.dumps || []).includes(name)) return { synth: "snapshot_unavailable" };   // 子集构建未含 → 零请求
      // S1/Y6 数据面双语: en 树且 manifest.species[sp].dumps_en 收录该 dump → 取
      // <name>_en.json(导出期派生的整值译本)。manifest 门控 = 零 404 探测/零双取;
      // zh 树、未收录 dump 或旧地板(无 dumps_en)逐字节同今日路径。
      const en = (window.VC_LANG || "zh") === "en" && (spc.dumps_en || []).includes(name);
      return { url: _snapJoin(sp + "/api/" + name + (en ? "_en" : "") + ".json"), snap: 1 };
    }
    return { synth: "snapshot_mode" };                                                     // (d) 未收录端点
  }
  function _snapRouteMap(sp, sn) {
    const spc = _SNAP.manifest && _SNAP.manifest.species && _SNAP.manifest.species[sp];
    if (!spc) return { synth: "snapshot_unavailable" };
    const ck = typeof sn.cond === "string" ? sn.cond
      : [sn.cond.medium, sn.cond.o2, sn.cond.ea].filter(Boolean).join("|");               // cond 键:'|' 分隔,与前端 COND/构建器同款
    if (!(spc.conditions || []).includes(ck) || !(spc.views || {})[sn.view])
      return { synth: "snapshot_unavailable" };                                           // 条件/视图不在地板内 → 如实报缺,零请求
    const fc = ck.split("|").join("_");                                                   // 文件名规则: '|' → '_'(与导出脚本同一条)
    if (!sn.ko) return { url: _snapJoin(sp + "/map/" + sn.view + "/" + fc + ".json"), snap: 1 };   // (a) WT 图
    return { bundle: { sp: sp, view: sn.view, ck: ck, fc: fc, ko: String(sn.ko) } };      // (b) 单 token KO bundle
  }
  // bundle 懒加载: 每 (物种,视图,条件) 只取一次(Map 存 promise=内存缓存+在途去重;失败也缓存,
  // 静态文件不会中途出现,不重试轰索引)。bundle 存在与否先查 ko/index.json——不存在的 bundle
  // 连文件请求都不发,token 不在 bundle 内同样合成回包。
  function _snapBundle(sp, view, ck, fc) {
    const key = sp + "|" + view + "|" + ck;
    if (_SNAP.bundles.has(key)) return _SNAP.bundles.get(key);
    const p = _snapKoIndex(sp).then((idx) => {
      const ent = idx && idx.views && idx.views[view] && idx.views[view][ck];
      if (!ent) return null;
      return apiFetch(ent.path, { snapRel: 1 }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    });
    p.then(() => { p._settled = true; }, () => { p._settled = true; });
    _SNAP.bundles.set(key, p);
    return p;
  }
  function snapBundleLoading(sp, view, ck) {
    const p = _SNAP.bundles.get(sp + "|" + view + "|" + ck);
    return !p || p._settled !== true;   // 未缓存(本次调用即将发起取数)或在途 → 供触发侧先给一拍加载提示
  }
  function _snapKoIndex(sp) {
    if (_SNAP.koIndex[sp]) return Promise.resolve(_SNAP.koIndex[sp]);
    if (_SNAP.koIndexP[sp]) return _SNAP.koIndexP[sp];
    const p = apiFetch(sp + "/ko/index.json", { snapRel: 1 })
      .then((r) => (r.ok ? r.json() : null)).catch(() => null)
      .then((j) => { _SNAP.koIndex[sp] = j; _SNAP.koIndexP[sp] = null; return j; });
    _SNAP.koIndexP[sp] = p;
    return p;
  }
  function _snapBundleResp(b) {
    return _snapBundle(b.sp, b.view, b.ck, b.fc).then((body) => {
      if (body && Object.prototype.hasOwnProperty.call(body, b.ko))
        return new Response(JSON.stringify(body[b.ko]), { status: 200, headers: { "Content-Type": "application/json" } });
      return _snapSynth("snapshot_unavailable");
    });
  }
  function _snapSynth(code) {
    const msg = code === "snapshot_mode"
      ? "snapshot_mode|the static snapshot does not include this computation — connect to the live service"
      : "snapshot_unavailable|the snapshot does not include this condition/knockout";
    return Promise.resolve(new Response(JSON.stringify({ ok: false, error: msg }),
      { status: 404, headers: { "Content-Type": "application/json" } }));
  }
  // 路由→无参 dump 名映射 = 前端消费与导出脚本共用的事实源(tests/test_snapshot_resolver_js.py
  // 断言与 scripts/build_public_snapshot.py 的 EC_DUMPS/SAL_DUMPS 完全一致,改任一侧须同批)。
  // 键=页面发起的字面路由路径(无 query);带 query 的调用(/sal/api/cond?gene=… 等)不在表内
  // → 快照模式合成 snapshot_mode,绝不用全量 scan 冒充单基因查询(诚实分层纪律)。
  const _SNAP_DUMPS = {
    "/api/rxn/meta": "rxn_meta",
    "/api/wholecell/layout": "wholecell_layout",
    "/api/prioritize": "prioritize",
    "/api/transfer": "transfer",
    "/api/validate": "validate",
    "/api/drugtargets": "drugtargets",
    "/api/regulator/tfs": "regulator_tfs",
    "/sal/api/growth": "growth",
    "/sal/api/validate": "validate",
    "/sal/api/cond": "cond",
    "/sal/api/rxn/meta": "rxn_meta",
    "/sal/api/esm/stats": "esm_stats",
    "/sal/api/salfit": "salfit",
    "/sal/api/regulator/tfs": "regulator_tfs",
    "/sal/api/drugtargets": "drugtargets",
    "/sal/api/prioritize": "prioritize",
    "/sal/api/tnseq": "tnseq",
    "/sal/api/infection": "infection",
    "/sal/api/salcom": "salcom",
    "/sal/api/genes": "genes",
    // 治疗载体四读端点:默认态落快照 dumps(与 build_public_snapshot SAL_DUMPS 同批)。
    // 页面实际调用带 query(滑块参数)→ 快照态由调用方传 opts.snapshot={dump:名} 定向;
    // 表键供无参直取与单一事实源对账。变体态(slider/which/chan)零预计算 → 合成快照缺。
    "/sal/api/tumor": "tumor",
    "/sal/api/tumor/landscape": "tumor_landscape",
    "/sal/api/spatial": "spatial",
    "/sal/api/realvessel": "realvessel"
  };
  function snapDumps() { return JSON.parse(JSON.stringify(_SNAP_DUMPS)); }
  // ── 快照模式 UI(P4a/规划 §3.3 L3): 横幅(页面 HTML 自带 zh 文案+data-i18n,默认 hidden)+
  // 实时专属控件禁用(title 提示;button 类置 disabled,span 类置 pointer-events+透明度)。
  // 重探解锁 live 后自动全部还原(横幅撤、控件复),覆盖「进站时后端死、中途上线」。
  function _snapOff(n, title) {
    if (n.dataset.vcSnap) return;
    n.dataset.vcSnap = "1";
    n.dataset.vcSnapTitle = n.getAttribute("title") || "";
    const tag = (n.tagName || "").toLowerCase();
    if (tag === "button" || tag === "input" || tag === "select" || tag === "textarea") {
      n.dataset.vcSnapHad = n.disabled ? "1" : "0";
      n.disabled = true;
    } else {
      n.dataset.vcSnapPe = n.style.pointerEvents || "";
      n.dataset.vcSnapOp = n.style.opacity || "";
      n.style.pointerEvents = "none";
      n.style.opacity = "0.5";
      n.setAttribute("aria-disabled", "true");
    }
    if (title) n.setAttribute("title", title);
  }
  function _snapOn(n) {
    if (!n.dataset.vcSnap) return;
    const tag = (n.tagName || "").toLowerCase();
    if (tag === "button" || tag === "input" || tag === "select" || tag === "textarea") n.disabled = n.dataset.vcSnapHad === "1";
    else {
      n.style.pointerEvents = n.dataset.vcSnapPe;
      n.style.opacity = n.dataset.vcSnapOp;
      n.removeAttribute("aria-disabled");
    }
    if (n.dataset.vcSnapTitle) n.setAttribute("title", n.dataset.vcSnapTitle); else n.removeAttribute("title");
    delete n.dataset.vcSnap;
  }
  // P4a 复核: 门 = mode==="snapshot" 且 VC_SNAPSHOT_ROOT 已配置——根未配置时探测失败虽把
  // HEAD 字段 B.mode 置 "snapshot"(字段面与快照部署齐平,probeBackend),但那只是「后端不在」
  // 而非「有预计算地板」:页面钩子转交的 UI 不亮横幅/不禁控件(否则无地板的部署谎报
  // 「静态快照模式」,而数据读仍走网络失败)。守在基元层 = 现有与未来钩子传什么字符串都安全。
  function snapshotUI(mode, selectors, titleKey) {
    const bn = el("vc-snap-banner");
    const on = mode === "snapshot" && !!(window.VC_SNAPSHOT_ROOT || "");
    if (bn) { bn.hidden = !on; if (on) applyI18n(bn); }
    // S1/WP3 证据芯片: data-vc-snap-only 元件与横幅同门——有预计算地板才亮(源内默认
    // hidden=实时态诚实),探测落定实时/无地板时重新收回。同批走 applyI18n。
    document.querySelectorAll("[data-vc-snap-only]").forEach((n) => { n.hidden = !on; if (on) applyI18n(n); });
    const title = on && titleKey ? t(titleKey) : "";
    (selectors || []).forEach((sel) => {
      let nodes = [];
      try { nodes = document.querySelectorAll(sel); } catch (_e) { return; }
      nodes.forEach((n) => { if (on) _snapOff(n, title); else _snapOn(n); });
    });
  }
  // ── i18n 骨架(P-E0/规划 §2.6): 单源 zh/en 表 window.VC_I18N(i18n.js,两树逐字节复制)+
  // 微型 t()。中文=源内默认:VC_LANG 缺省 "zh" 时 applyI18n 一次遍历都不做、t() 回 zh 原文
  // ——本地工具零变化。回落顺序 = 请求语言 → zh → 键名(键名可见 = 漏配,不静默吞)。
  // en 树由导出脚本按表产出(P4);切语言经 URL ?lang=(vcell_config.js 解析)。
  function t(key) {
    const e = (window.VC_I18N || {})[key];
    if (!e) return key;
    const lang = window.VC_LANG || "zh";
    if (lang !== "zh" && e[lang] != null) return e[lang];
    return e.zh != null ? e.zh : key;
  }
  function applyI18n(root) {
    if ((window.VC_LANG || "zh") === "zh") return 0;   // zh 默认:零 DOM 改动
    let n = 0;
    const nodes = (root || document).querySelectorAll("[data-i18n]");
    for (let i = 0; i < nodes.length; i++) {
      const nd = nodes[i], k = nd.getAttribute("data-i18n"), s = t(k);
      if (s !== k) { nd.textContent = s; n++; }
    }
    return n;
  }
  // 页面 boot 钩子(两 lab.html DOMContentLoaded 调): 替换 data-i18n 文案 +
  // 语言切换 stub(#vc-lang-switch)两态:
  //   · 站点镜像(导出态): 锚带 data-vc-mirror=对面语言同页 URL → href = mirror + 深
  //     链 hash,全语言生效(zh→en / en→zh 对指);
  //   · 实时旧径(本地态,无 mirror 属性): 非 zh 时显示并把链接指回 ?lang=zh(保深链);
  //     zh 恒隐藏。
  function i18nBoot() {
    try { document.documentElement.lang = window.VC_LANG || "zh"; } catch (_e) {}   // P2 复核: <html lang> 跟随配置(读屏/拼写检查)
    const n = applyI18n(document);
    const sw = el("vc-lang-switch");
    if (sw) {
      const a = sw.querySelector("a");
      if (a && a.dataset.vcMirror) {             // 站点镜像: 深链 hash 随链接带走
        a.href = a.dataset.vcMirror + location.hash;
        sw.hidden = false;
      } else if ((window.VC_LANG || "zh") !== "zh") {
        if (a && !a.dataset.vcLang) { a.dataset.vcLang = "1"; a.href = location.pathname + "?lang=zh" + location.hash; }
        sw.hidden = false;
      }
    }
    return n;
  }
  function num(v, d) { return (typeof v === "number" && isFinite(v)) ? v.toFixed(d == null ? 3 : d) : (v == null ? "—" : String(v)); }

  // ── 吸顶仪表轨「停驻折叠」(S3/docked-compact): 下滚且轨道已吸住 → 折成单行把视口还给图;
  // 上滚 / 悬停 / 键盘聚焦 / 折叠态点空白钉住 → 展开。纯 class 切换(.vc-rail 的
  // is-stuck/is-docked),折叠布局与可见性全在 site_skin.css §6——本层只产状态,不复制
  // DOM、不同步控件状态。「吸住」判据 = 轨道 rect.top ≤ 滚动口可见顶 + computed top
  // (本地 0 / 沙门挂站壳 68;EC 本地/挂站的滚动口是 #computeRoot,自身不从视口顶开始——
  // 该公式对四种壳态通用),每拍现测,KPI innerHTML 重写改变轨高不误判。滚动口逐拍现查
  // (EC = #computeRoot,沙门/挂站 = document),监听挂 window 捕获相(元素 scroll 不冒泡,
  // 捕获可达)。rAF 节流;position 非 sticky(≤700px 媒体查询转静态)或轨道不可见(#cp-map
  // 被 switchMode 隐藏 → offsetParent null)时清态零动作。幂等(rail.dataset.vcDock)。
  // 轨道最近的竖向滚动容器;null = 文档滚动口(SAL 本地/挂站壳)。返回 null 而非
  // documentElement——文档口的「可见顶」恒为 0(documentElement 的 rect.top 随滚动走,
  // 直接参与吸住判据会恒假),读数另走 window.pageYOffset。
  function _dockScroller(rail) {
    let n = rail.parentElement;
    while (n && n !== document.body) {
      const oy = getComputedStyle(n).overflowY;
      if ((oy === "auto" || oy === "scroll" || oy === "overlay") && n.scrollHeight > n.clientHeight + 1) return n;
      n = n.parentElement;
    }
    return null;
  }
  function _dockOne(rail) {
    if (rail.dataset.vcDock) return;
    rail.dataset.vcDock = "1";
    let stuck = false, wasDocked = false, pinned = false, hover = false, focus = false;
    let down = 0, up = 0, lastY = null, lastSc = null, raf = 0;
    const DOCK_AFTER = 6, UNDOCK_AFTER = 4;   // 累计下/上滚阈值(px):滞回防抖,微抖不翻状态
    function measure() {
      raf = 0;
      const cs = getComputedStyle(rail);
      if (cs.position !== "sticky" || rail.offsetParent === null) {   // 静态轨/隐藏视图:清态零动作
        stuck = false; wasDocked = false; pinned = false; hover = false; focus = false;
        down = 0; up = 0; lastY = null; lastSc = null;
        rail.classList.remove("is-stuck", "is-docked");
        return;
      }
      const sc = _dockScroller(rail);
      const y = sc ? sc.scrollTop : (window.pageYOffset || document.documentElement.scrollTop || 0);
      if (lastSc !== sc || lastY === null) { lastSc = sc; lastY = y; }   // 滚动口切换/首拍:只对齐不判向
      else {
        const dy = y - lastY; lastY = y;
        if (dy > 0) { down += dy; up = 0; } else if (dy < 0) { up -= dy; down = 0; }
      }
      if (down > DOCK_AFTER) pinned = false;         // 钉住只活到下一次向下滚动
      // 吸住判据: 轨道顶 ≤ 滚动口可见顶(EC=元素口自身 offset,SAL/挂站=文档口 0) + sticky top
      stuck = rail.getBoundingClientRect().top <= (sc ? sc.getBoundingClientRect().top : 0) + (parseFloat(cs.top) || 0) + 1;
      const docked = stuck && down > DOCK_AFTER && up <= UNDOCK_AFTER && !pinned && !hover && !focus;
      rail.classList.toggle("is-stuck", stuck);
      rail.classList.toggle("is-docked", docked);
      // 关键防自激: 折叠/展开改变吸住轨道自身高度,scroll anchoring 会补偿性滚动
      // (EC 本地实测 ±133px)——那是状态翻转的果,不是用户方向,读进去就是
      // 「折叠→反向增量→展开→…」死循环。凡 docked 翻转,下一拍只对齐不判向。
      if (docked !== wasDocked) { lastY = null; wasDocked = docked; }
    }
    function schedule() { if (!raf) raf = requestAnimationFrame(measure); }
    window.addEventListener("scroll", schedule, { capture: true, passive: true });
    window.addEventListener("resize", schedule);
    rail.addEventListener("mouseenter", () => { hover = true; schedule(); });
    rail.addEventListener("mouseleave", () => { hover = false; schedule(); });
    rail.addEventListener("focusin", () => { focus = true; schedule(); });
    rail.addEventListener("focusout", (e) => { if (!rail.contains(e.relatedTarget)) { focus = false; schedule(); } });
    // 钉住:折叠态点空白/生长读数展开并保持,交互控件照常穿透(命中即不钉)。
    rail.addEventListener("click", (e) => {
      if (!rail.classList.contains("is-docked")) return;
      if (e.target.closest && e.target.closest("select,button,input,label,a,summary")) return;
      pinned = true;
      rail.classList.remove("is-docked");
    });
    schedule();   // 深链可能直落页中:首拍先对齐 stuck 态再等真实滚动
  }
  function dockRail() {
    const rails = document.querySelectorAll(".vc-rail");
    for (let i = 0; i < rails.length; i++) _dockOne(rails[i]);
  }

  // KPI 抽取：从 fluxes（ic 视图=反应ID键 / 分层图=基因名键）拿 6 个稳态指标。
  // f(...) 取第一个非零命中——ic/tiles 键名不同，逐一兜底。
  const _fabs = v => (v == null ? 0 : Math.abs(v));
  function _kpiPick(F, ...ks) { for (const k of ks) { const v = F[k]; if (v != null && Math.abs(v) > 1e-9) return _fabs(v); } return 0; }

  // 深链编码半边：mode+视图/培养基/O₂/EA/car/已敲反应 → "#mode?..." 查询串（批5c）。
  // 配对的解码 hashParse 与各端合法受体集 CP_EA_SET 留在两核心文件——两端受体集不同
  // （E. coli: no3|tmao；salmonella 另有 tet|dmso），本文件只收零闭包依赖的编码方向。
  function hashEncode(st) {
    const p = new URLSearchParams();
    if (st.v) p.set("v", st.v);
    if (st.med) p.set("med", st.med);
    if (st.o2) p.set("o2", st.o2);
    if (st.ea) p.set("ea", st.ea);
    if (st.car) p.set("car", st.car);   // sal 侧载药场景 pro|eu（E. coli 恒空）
    if (st.ko && st.ko.length) p.set("ko", st.ko.join(","));
    const q = p.toString().replace(/%2C/g, ",");   // 逗号合法于 query,不转义提高链接可读性
    return "#" + (st.mode || "") + (q ? "?" + q : "");
  }

  // 碰撞感知定位（鼠标/键盘双通道共用）：默认落在锚点右下，右侧放不下→翻到左侧、下方放不下→翻到上方，
  // 并 clamp 进视口。入参=候选左上角（锚点+gap）;翻转时回退 = 候选 - 2·gap - 尺寸（即锚点另一侧）。
  function _placeTip(x, y) {
    const t = el("cp-tip");
    const w = t.offsetWidth || 280, h = t.offsetHeight || 0, gap = 12, edge = 8;
    if (x + w > innerWidth - edge) x = x - 2 * gap - w;   // 右侧溢出 → 弹到锚点左侧
    if (x < edge) x = edge;
    if (y + h > innerHeight - edge) y = y - 2 * gap - h;  // 下方溢出 → 弹到锚点上方
    if (y < edge) y = edge;
    t.style.left = x + "px";
    t.style.top = y + "px";
  }
  function tipRect(rect, html) {   // 键盘 focus 通道：以元素包围盒锚定（与 mousemove 的 moveTip 共用定位）
    const t = el("cp-tip");
    t.innerHTML = html; t.style.display = "block";
    const r = rect || { right: 40, top: 40 };
    _placeTip(r.right + 12, r.top);
  }

  // SVG defs：cparrow 箭头 marker（各视图 SVG 各挂一份，画箭头线的 marker-end 引用它）
  function _mkDefs() {
    const d = svgEl("defs", {});
    d.innerHTML = '<marker id="cparrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#8a958f"></path></marker>';
    return d;
  }

  // 正交直角走线（PCB 铜走线观感）：H → V → H（两处直角弯）。via 可强制过某点。
  function _orthoPath(p, q, via) {
    if (via) return "M" + p[0] + " " + p[1] + " L" + via[0] + " " + via[1] + " L" + q[0] + " " + q[1];
    const mx = (p[0] + q[0]) / 2;
    return "M" + p[0] + " " + p[1] + " H" + mx.toFixed(1) + " V" + q[1].toFixed(1) + " H" + q[0].toFixed(1);
  }
  // 模块间曲线总线（平滑 S 曲线，参考 tmp/ 有机代谢图走线，不全用直线）
  function _curveBus(p, q) {
    const dx = q[0] - p[0], dy = q[1] - p[1];
    if (Math.abs(dx) >= Math.abs(dy))
      return "M" + p[0] + " " + p[1] + " C" + (p[0] + dx * 0.5) + " " + p[1] + ", " + (q[0] - dx * 0.5) + " " + q[1] + ", " + q[0] + " " + q[1];
    return "M" + p[0] + " " + p[1] + " C" + p[0] + " " + (p[1] + dy * 0.5) + ", " + q[0] + " " + (q[1] - dy * 0.5) + ", " + q[0] + " " + q[1];
  }
  // 扇形汇聚弧（三次贝塞尔）：多对一汇入同一个池节点时，每条按自身 bow 偏移量弯出
  // 各自的弧度（正=向一侧鼓，负=向另一侧），视觉像喷泉汇入水池，标签挂曲线中点。
  // bow 单位≈像素：控制点垂直于连线两侧各偏 bow。
  function _fanBow(p, q, bow) {
    const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
    let nx = -(q[1] - p[1]), ny = q[0] - p[0]; const L = Math.hypot(nx, ny) || 1; nx /= L; ny /= L;
    const c1x = p[0] + (mx - p[0]) * 0.6 + nx * bow, c1y = p[1] + (my - p[1]) * 0.6 + ny * bow;
    const c2x = q[0] + (mx - q[0]) * 0.6 + nx * bow, c2y = q[1] + (my - q[1]) * 0.6 + ny * bow;
    return "M" + p[0] + " " + p[1] + " C" + c1x.toFixed(1) + " " + c1y.toFixed(1) + ", " + c2x.toFixed(1) + " " + c2y.toFixed(1) + ", " + q[0] + " " + q[1];
  }
  // 曲线上 t 处的点（与 _fanBow 同控制点，标签/粒子定位用）
  function _fanBowPt(p, q, bow, t) {
    const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
    let nx = -(q[1] - p[1]), ny = q[0] - p[0]; const L = Math.hypot(nx, ny) || 1; nx /= L; ny /= L;
    const c1 = [p[0] + (mx - p[0]) * 0.6 + nx * bow, p[1] + (my - p[1]) * 0.6 + ny * bow];
    const c2 = [q[0] + (mx - q[0]) * 0.6 + nx * bow, q[1] + (my - q[1]) * 0.6 + ny * bow];
    const u = 1 - t;
    return [u*u*u*p[0] + 3*u*u*t*c1[0] + 3*u*t*t*c2[0] + t*t*t*q[0],
            u*u*u*p[1] + 3*u*u*t*c1[1] + 3*u*t*t*c2[1] + t*t*t*q[1]];
  }

  return { el, NS, svgEl, esc, num, api, apiURL, apiFetch, probeBackend, onBackendMode, snapState,
           snapBundleLoading, snapDumps, snapshotUI, t, applyI18n, i18nBoot, dockRail,
           _fabs, _kpiPick, hashEncode, _placeTip,
           tipRect, _mkDefs, _orthoPath, _curveBus, _fanBow, _fanBowPt };
  function snapState() { return _snapState(); }
})();

// 停驻折叠自举: 脚本在两 lab 壳 body 尾部加载,DOM 已解析——就绪即绑,否则落
// DOMContentLoaded。无 .vc-rail 的消费页(audit_b1 等)零匹配零监听,天然 inert;
// try 包裹——纯工具层永不阻断页面其余脚本。
try {
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", () => window.CMCORE.dockRail());
  else window.CMCORE.dockRail();
} catch (_e) {}
