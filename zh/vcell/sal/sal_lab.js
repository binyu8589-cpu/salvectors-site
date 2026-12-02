/* sal_lab.js — /sal/lab 交互层 (W1: 扰动 / 合成致死 / DEG1011 验证 / 条件必需).
 *
 * 认证与 E. coli 实验室共用: cookie vcell_token + POST /api/auth (同一进程同一口令,
 * webkit._check_auth 同时认 X-Auth-Token / ?token= / cookie)。计算请求显式带
 * X-Auth-Token; 401 → 弹口令门。
 */
"use strict";

const MEDIA = [
  ["M9_glucose", "葡萄糖 M9"], ["M9_glycerol", "甘油 M9"], ["M9_acetate", "乙酸 M9"],
  ["M9_succinate", "琥珀酸 M9"], ["M9_maltose", "麦芽糖 M9"], ["M9_galactose", "半乳糖 M9"],
  ["M9_etha", "乙醇胺 M9"],   // 与细胞图碳源选择器同口径(API 已有数据;插半乳糖后=conditions SCAN 顺序)
  ["anaerobic", "无氧发酵"], ["anaerobic_no3", "无氧+硝酸盐呼吸"], ["rich", "丰富培养基"],
  ["M9_SCV", "SCV 胞内"],
];
const MEDIA_ZH = Object.fromEntries(MEDIA);
const $ = (id) => document.getElementById(id);
let AUTH_TOKEN = getCookie("vcell_token") || "";

function getCookie(k) {
  const m = document.cookie.match(new RegExp("(?:^|; )" + k + "=([^;]*)"));
  return m ? decodeURIComponent(m[1]) : "";
}
function setCookie(k, v, days) {
  document.cookie = k + "=" + encodeURIComponent(v) + ";max-age=" + days * 86400 + ";path=/;SameSite=Strict";
}

async function api(path, opts) {
  // 基址经 cellmap_core.js 漏斗(vcell_config.js 的 VC_API_BASE,默认 ""=同源零变化)。
  // 注意本文件在页面脚本序里已排到 cellmap_core.js 之后——boot() 于 parse 期即发首批
  // 请求,顺序错了这里会拿到 undefined(tests/test_api_funnel.py 锁序)。
  // opts 透传 apiFetch:快照态读端点经 {snapshot:{dump:…}} 定向到预计算文件(P4a 漏斗
  // 契约;live 态漏斗整体忽略,行为与旧版逐字节一致)。
  const r = await window.CMCORE.apiFetch(path, Object.assign({ headers: { "X-Auth-Token": AUTH_TOKEN } }, opts || {}));
  if (r.status === 401) { throw new Error("需要认证"); }
  const d = await r.json();
  if (d.ok === false && d.error) throw new Error(d.error);
  return d.data !== undefined ? d.data : d;
}

function fmt(x, d = 3) { return (x === null || x === undefined || x !== x) ? "—" : (+x).toFixed(d); }
function pct(x) { return (x === null || x === undefined) ? "—" : Math.round(x * 100) + "%"; }
function esc(s) { return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }
/* 快照态判定(漏斗状态机落定后的稳定读;判决在途(pending)时为 false——此时发请求
 * 调用方照常附描述符,由漏斗挂起等判决,不会误发网络)。 */
function _snapOn() {
  return !!(window.CMCORE && CMCORE.snapState && CMCORE.snapState() === "snapshot");
}
/* 快照合成回包的错误串 = 「snapshot_*｜诚实句」(cellmap_core.js _snapSynth;en 树分隔符
 * 是 ASCII "|")——token 是机器口径,不进 UI:所有写 DOM 的 catch 统一经 _errMsg 剥前缀
 * ("Error: " 前缀来自 String(err),同批吞掉)。 */
function _errMsg(e) { return String(e).replace(/^Error:\s*/, "").replace(/^(?:snapshot_(?:mode|unavailable))?[｜|]/, ""); }
/* ── 快照态浏览器内肿瘤模型(tumor_model.js,parity 门对账 Python 源模块)────────
 * 地板 dump 只落默认参数态;模型移植后任意滑块参数由前端逐位复算,「动滑块=快照缺」
 * 的死端退役。dump 取一次模块级缓存;数据缺席 = 模型 throw → runner 保旧图 + 状态行。 */
const TM_ENGINE_NOTE = '<div class="note" style="margin-top:4px">结果由浏览器内的同一响应面模型即时计算。</div>';
const TM_LOAD_FAIL = "静态快照缺少肿瘤模型数据文件——未能按当前参数重算。";
const TM_MODEL_MISS = "浏览器内模型未加载——结果未能重算。";
const TM_ASS1_PROF = "PROFICIENT(不依赖)";   // tumor_interaction.py argdep<0.9 表型标签(dump 只落 ≥0.9 档,这句前端自备)
let _TM = null, _TM_P = null;
async function _snapData(dump) {
  const r = await window.CMCORE.apiFetch("/sal/api/" + dump, { snapshot: { species: "sal", dump } });
  return r.ok ? (await r.json()).data : null;
}
async function _tmLoad() {
  if (!window.TUMOR_MODEL) throw new Error(TM_MODEL_MISS);
  if (_TM) return _TM;
  if (!_TM_P) _TM_P = (async () => {
    const [surf, draws, sh, mz, td, ld] = await Promise.all([
      _snapData("tumor_surface"), _snapData("mc_draws"),
      _snapData("spatial_src_shoulder"), _snapData("spatial_src_maze"),
      _snapData("tumor"), _snapData("tumor_landscape"),               // 后两个只取 prose 字段(引擎/依据/表型档)
    ]);
    // 四份数值地板(surf/draws/两源标定)缺一即整载失败——缺了就交给模型 throw 的
    // 英文机器串(会原样进状态行)或 MC 带静默消失(「Monte-Carlo 0 次」无解释),
    // 都不如一句中文诚实降级:任何一份缺席统一走 TM_LOAD_FAIL,不做部分渲染。
    if (!td || !td.note || !td.refs || !td.ass1 || !td.engine || !ld || !ld.note
        || !surf || !surf.grid || !surf.MU || !surf.GU || !surf.LU || !surf.AU
        || !draws || !Array.isArray(draws.draws) || !draws.draws.length
        || !sh || typeof sh.k !== "number" || !Array.isArray(sh.mu) || !sh.mu.length
        || !mz || typeof mz.k !== "number" || !Array.isArray(mz.mu) || !mz.mu.length)
      throw new Error(TM_LOAD_FAIL);
    _TM = { surf, draws, spatial: { shoulder: sh, maze: mz },
            prose: { note: td.note, refs: td.refs, engine: td.engine, ass1_aux: td.ass1,
                     ass1_prof: TM_ASS1_PROF, note_landscape: ld.note } };
    return _TM;
  })();
  return _TM_P.catch((e) => { _TM_P = null; throw e; });              // 失败不缓存:下次进入重试(地板可后补)
}
/* 快照判决落定等待:pending 态 _snapOn() 为 false,分支会误走 live 路径把默认 dump 当
 * 用户参数渲染(或 maze 拿到 shoulder 地板)——探测走单一探测(并发去重),零额外请求。 */
async function _verdict() {
  try { await window.CMCORE.probeBackend("/sal/api/health"); } catch (e) { /* 判决失败照旧走 live 路径 */ }
}
/* 滑块 → 路由参数(路由 gfloat 同款兜底:NaN 回默认、越界夹紧;range 输入恒合法,此为防御)。 */
function _gfl(id, def, lo, hi) {
  const v = Number($(id).value);
  return v !== v ? def : Math.min(hi, Math.max(lo, v));
}
/* 结果区状态行: 在途/失败不空白已有图(svg 在 = 已有结果,只追加一行诚实注记),无图才整框替换。 */
function _outNote(out, msg, bad) {
  const cls = bad ? "err" : "note", tag = bad ? "div" : "span";
  const s = out.querySelector(".tm-status");
  if (!out.querySelector("svg") && !s) { out.innerHTML = `<${tag} class="${cls}">${esc(msg)}</${tag}>`; return; }
  if (s) { s.className = cls + " tm-status"; s.textContent = msg; return; }   // 上轮失败(err)后再挂进度:类名一并复位,进行中语不得沿用错误样式
  out.insertAdjacentHTML("beforeend", `<div class="${cls} tm-status" style="margin-top:6px"></div>`);
  out.querySelector(".tm-status").textContent = msg;
}
function _outBusy(out, msg) { out.setAttribute("aria-busy", "true"); _outNote(out, msg, false); }
function _outDone(out) { out.removeAttribute("aria-busy"); const s = out.querySelector(".tm-status"); if (s) s.remove(); }

/* ── honesty 契约块渲染(W15-A): 预测类端点响应自带来源档标注 ─────────
 * tier 五档 = /docs 文档站同一体系(文献/数据库/计算/查表/假设),颜色区分;
 * 折叠收起保持面板紧凑。任何带 d.honesty 的响应一行接入。 */
const _TIER_COL = { "文献": "#1f4e66", "数据库": "#2a7f62", "计算": "#8a6508", "查表": "#b05f22", "假设": "#6d7873" };
function _tierChip(t) {
  return `<span style="display:inline-block;padding:0 6px;border-radius:8px;font-size:.68rem;line-height:1.5;color:#fff;background:${_TIER_COL[t] || "#6d7873"};margin-right:5px;white-space:nowrap">${esc(t)}</span>`;
}
function _honestyBox(h) {
  if (!h || !h.claims || !h.claims.length) return "";
  return `<details style="margin-top:8px"><summary style="cursor:pointer;font-size:.8rem;color:var(--text-2);user-select:none">
      来源与置信档（${h.claims.length} 条主张 · 逐条可溯源）</summary>
    <div class="note" style="margin-top:5px">${h.claims.map((c) => _tierChip(c.tier) + esc(c.text)).join("<br>")}</div>
    ${h.ood ? '<div class="err">含外域(OOD)演示成分——以主张内标注为准。</div>' : ""}
    <div class="note" style="margin-top:3px">档位图例：${h.legend.map(_tierChip).join(" ")}${h.engine ? ` · 引擎 <code>${esc(h.engine)}</code>` : ""}</div></details>`;
}
function _pFmt(p) { return p == null ? "—" : (p <= 0.0034 ? "≤0.003" : "p=" + p.toFixed(3)); }  // 300 次置换的 p 地板=1/301

/* ── 培养基生长谱 (顶部条件条) ─────────────────────────────── */
async function loadGrowthStrip() {
  try {
    const g = await api("/sal/api/growth");
    const chip = (k, zh, extra) => {
      const v = g[k];
      return `<span class="chip${v < 1e-6 ? " zero" : (k === "rich" ? " rich" : "")}" ${extra || ""}>${zh}<b>${fmt(v, 3)}</b></span>`;
    };
    const strip = MEDIA.map(([k, zh]) => chip(k, zh)).join("")
      + chip("M9_lactose", "乳糖 M9", 'title="LT2 基因组无 lac 操纵子(经典乳糖不发酵表型)——GEM 无对应反应，通量为 0 属真实缺失"');   // 注释级证据(LT2 GFF 无任何 lac 基因)足以把「模型盲区」升为「真缺」
    $("growthStrip").innerHTML = strip;
    _busyOff("growthStrip");
  } catch (e) {
    $("growthStrip").innerHTML = `<span class="chip">生长谱加载失败: ${esc(_errMsg(e))}</span>`;
    _busyOff("growthStrip");
  }
}

/* ── ① 扰动模拟 ───────────────────────────────────────────── */
async function runSim() {
  const gene = $("simGene").value.trim();
  if (!gene) return;
  const btn = $("simBtn"); btn.disabled = true;
  $("simOut").innerHTML = '<span class="note">求解中…</span>';
  try {
    const d = await api(`/sal/api/sim?kos=${encodeURIComponent(gene)}&medium=${$("simMedium").value}`);
    const unresolved = d.unresolved && d.unresolved.length
      ? `<div class="err">未解析: ${d.unresolved.map(esc).join(", ")}${d.unresolved.some(u => /^b\d{4}$/.test(u)) ? "（b 编号属 E. coli 命名 — 沙门氏菌侧请用 STM 编号或基因名）" : ""}</div>` : "";
    const cls = d.growth_ratio === null ? "" : (d.growth_ratio < 0.01 ? "lethal" : (d.growth_ratio < 0.95 ? "mid" : "ok"));
    const rerow = (d.flux_rerouting || []).map(r =>
      `<tr><td>${esc(r.reaction)}</td><td>${esc(r.genes)}</td><td class="num">${fmt(r.wt_flux, 2)}</td><td class="num">${fmt(r.new_flux, 2)}</td><td class="num">${r.delta > 0 ? "+" : ""}${fmt(r.delta, 2)}</td></tr>`).join("");
    $("simOut").innerHTML = `
      ${unresolved}
      <div class="verdict ${cls}">${esc(d.verdict)}</div>
      ${(d.model_notes || []).map(n => `<div class="note" style="color:#8a6d3b">模型边界 · ${esc(n.gene)}：${esc(n.note)}</div>`).join("")}
      <div class="nums">
        <span class="n">WT 生长<b>${fmt(d.wt_growth, 4)}</b></span>
        <span class="n">KO 生长<b>${fmt(d.perturbed_growth, 4)}</b></span>
        <span class="n">相对生长<b>${pct(d.growth_ratio)}</b></span>
        <span class="n">培养基<b>${MEDIA_ZH[d.medium] || esc(d.medium)}</b></span>
      </div>
      ${rerow ? `<table><tr><th>重排反应</th><th>酶</th><th class="num">WT</th><th class="num">KO</th><th class="num">Δ</th></tr>${rerow}</table>`
              : '<div class="note">无明显通量重排（或 KO 即致死，无解可排）。</div>'}`;
  } catch (e) { $("simOut").innerHTML = `<div class="err">${esc(_errMsg(e))}</div>`; }
  finally { btn.disabled = false; }
}

/* ── ② 合成致死 ───────────────────────────────────────────── */
async function runSL() {
  const a = $("slA").value.trim(), b = $("slB").value.trim();
  if (!a || !b) return;
  const btn = $("slBtn"); btn.disabled = true;
  $("slOut").innerHTML = '<span class="note">求解中…</span>';
  try {
    const d = await api(`/sal/api/sl?a=${encodeURIComponent(a)}&b=${encodeURIComponent(b)}&medium=${$("slMedium").value}`);
    const cls = d.synthetic_lethal ? "lethal" : "ok";
    $("slOut").innerHTML = `
      <div class="verdict ${cls}">${esc(d.verdict)}</div>
      <table>
        <tr><th>扰动</th><th class="num">相对生长</th></tr>
        <tr><td>仅敲 ${esc(d.gene_a)}</td><td class="num">${pct(d.single_a_ratio)}</td></tr>
        <tr><td>仅敲 ${esc(d.gene_b)}</td><td class="num">${pct(d.single_b_ratio)}</td></tr>
        <tr><td><b>双敲 ${esc(d.gene_a)} × ${esc(d.gene_b)}</b></td><td class="num"><b>${pct(d.double_ratio)}</b></td></tr>
      </table>`;
  } catch (e) { $("slOut").innerHTML = `<div class="err">${esc(_errMsg(e))}</div>`; }
  finally { btn.disabled = false; }
}

/* ── ③ DEG1011 验证 ───────────────────────────────────────── */
async function runValidate() {
  const btn = $("valBtn"); btn.disabled = true;
  $("valStatus").textContent = "全基因扫描中…";
  $("valOut").innerHTML = "";
  try {
    const d = await api("/sal/api/validate");
    const c = d.confusion;
    const fpRows = (d.false_positive_sample || []).map(f =>
      `<tr><td>${esc(f.name || "—")}</td><td>${esc(f.tag)}</td><td class="num">${fmt(f.ko_growth, 2)}</td><td>${f.cross_strain_essential ? "✅ 其他屏亦列必需" : "—"}</td></tr>`).join("");
    const fnRows = (d.false_negative_sample || []).map(f =>
      `<tr><td>${esc(f.name || "—")}</td><td>${esc(f.tag)}</td><td class="num">${fmt(f.ko_growth, 2)}</td></tr>`).join("");
    const inG = d.deg.in_gem, tag = d.deg.tag_not_in_gem, blind = d.deg.gem_blind, tot = d.deg.total;
    const w = (n) => (100 * n / tot).toFixed(1) + "%";
    $("valOut").innerHTML = `
      <div class="statcards">
        <div class="stat"><b>${fmt(d.mcc, 3)}</b><span>MCC</span></div>
        <div class="stat"><b>${fmt(d.f1, 3)}</b><span>F1</span></div>
        <div class="stat"><b>${pct(d.sensitivity)}</b><span>敏感性 (TP/${inG})</span></div>
        <div class="stat"><b>${pct(d.specificity)}</b><span>特异性</span></div>
        <div class="stat"><b>${d.deg.total}</b><span>DEG1011 必需基因</span></div>
        <div class="stat"><b>${d.n_model_genes}</b><span>GEM 全扫描基因</span></div>
      </div>
      <div class="legend">
        真值覆盖 230 = <b>79 在模型内</b>（模型可见分母）+ 27 有编号非代谢 + 124 个模型未覆盖基因（由 ESM 序列探针补充）·
        rich 培养基 (WT μ=${fmt(d.wt_growth, 3)}) · 混淆 TP${c.TP} / FP${c.FP} / TN${c.TN} / FN${c.FN} ·
        模型对全部 230 个必需基因的覆盖 = ${pct(d.coverage_of_deg)}
      </div>
      <div class="covbar">
        <div class="cov-in" style="width:${w(inG)}">${inG}</div>
        <div class="cov-tag" style="width:${w(tag)}">${tag}</div>
        <div class="cov-blind" style="width:${w(blind)}">${blind}</div>
      </div>
      <div class="note"><b>关键发现：</b>FP ${c.FP} 个中 <b>${d.fp_cross_strain_corroborated} 个</b>被 SL1344/Typhi/14028S 屏按同名列为必需
        → DEG1011 LT2 筛查集不全，MCC 低估模型；FN 侧 glnS/aspS 等 tRNA 合成酶是 GEM 结构性天盲（ESM-2 序列探针的领地）。</div>
      <details><summary>FP 样例（模型判必需 · 该筛查未列）— 其他菌株筛查佐证或候选修正清单</summary>
        <table><tr><th>基因</th><th>locus tag</th><th class="num">KO 生长</th><th>跨屏佐证</th></tr>${fpRows}</table></details>
      <details><summary>FN 样例（该筛查判必需 · 模型判可活）— 富培养基绕过 / 非代谢基因</summary>
        <table><tr><th>基因</th><th>locus tag</th><th class="num">KO 生长</th></tr>${fnRows}</table></details>`;
    $("valStatus").textContent = "";
  } catch (e) {
    $("valOut").innerHTML = `<div class="err">${esc(_errMsg(e))}</div>`;
    $("valStatus").textContent = "";
  } finally { btn.disabled = false; }
}

/* ── ④ 条件必需 ───────────────────────────────────────────── */
async function runCond(scan) {
  const gene = scan ? "" : $("condGene").value.trim();
  if (!scan && !gene) { $("condOut").innerHTML = '<span class="note">输入基因逐条件检查，或点「核心 vs 条件性」运行全基因组扫描。</span>'; return; }
  const btn = scan ? $("condScanBtn") : $("condBtn"); btn.disabled = true;
  $("condOut").innerHTML = '<span class="note">求解中…</span>';
  try {
    if (gene) {
      const d = await api(`/sal/api/cond?gene=${encodeURIComponent(gene)}`);
      if (!d.found) { $("condOut").innerHTML = `<div class="err">${esc(d.note || "未找到")}</div>`; return; }
      const rows = Object.entries(d.by_condition).map(([k, v]) => {
        const zh = MEDIA_ZH[k] || k;
        const e = v.essential === null ? '<span class="ess-no">WT 不生长</span>'
          : (v.essential ? '<span class="ess-yes">必需</span>' : '<span class="ess-no">可活</span>');
        return `<tr><td>${zh}</td><td class="num">${fmt(v.wt, 3)}</td><td class="num">${fmt(v.ko, 3)}</td><td>${e}</td></tr>`;
      }).join("");
      const ess = (d.essential_in || []).map((k) => MEDIA_ZH[k] || k);
      $("condOut").innerHTML = `
        <div class="verdict ${ess.length ? "mid" : "ok"}">${esc(d.tag)} — ${ess.length ? (d.conditional ? "条件必需" : "全条件必需") : "全条件可活"}</div>
        ${ess.length ? `<div class="note">必需于：${ess.map(esc).join("、")}</div>` : ""}
        <table><tr><th>条件</th><th class="num">WT μ</th><th class="num">KO μ</th><th>判定</th></tr>${rows}</table>`;
    } else {
      const d = await api("/sal/api/cond");
      const exRows = (d.examples || []).map(([g, cs]) =>
        `<tr><td>${esc(g)}</td><td>${cs.map((c) => esc(MEDIA_ZH[c] || c)).join("、")}</td></tr>`).join("");
      const cntRows = Object.entries(d.per_condition_counts).map(([k, n]) =>
        `<tr><td>${esc(MEDIA_ZH[k] || k)}</td><td class="num">${n}</td></tr>`).join("");
      $("condOut").innerHTML = `
        <div class="nums">
          <span class="n">核心必需（所有生长条件）<b>${d.n_core_essential}</b></span>
          <span class="n">条件性必需<b>${d.n_conditional_essential}</b></span>
          <span class="n">扫描条件数<b>${d.growing_conditions.length}</b></span>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px">
          <div><div class="note">各条件必需基因数：</div>
            <table><tr><th>条件</th><th class="num">必需数</th></tr>${cntRows}</table></div>
          <div><div class="note">条件性必需样例（按覆盖条件数排序）：</div>
            <table><tr><th>基因</th><th>必需于</th></tr>${exRows}</table></div>
        </div>`;
    }
  } catch (e) { $("condOut").innerHTML = `<div class="err">${esc(_errMsg(e))}</div>`; }
  finally { btn.disabled = false; }
}

/* ── ⑤ 蛋白必需性 · ESM-2 (W2; W15-A 加 CI/null p + 四基线表 + honesty 契约) ── */
async function loadEsmStats() {
  const box = $("esmStats");
  try {
    const d = await api("/sal/api/esm/stats");
    if (!d.available) {
      box.innerHTML = `<span class="note">⚠ ESM 嵌入未构建（salmonella/refs/lt2_esm2_650m.npz 缺失）。重建：<code>${esc(d.how_to_build)}</code></span>`;
      return;
    }
    const p = d.probe, c = d.complementarity, e = d.evo2;
    const ci = p.auroc_ci_consensus, ci1 = p.auroc_ci_deg1011_only;
    const evo2Line = e ? `<div class="note">Evo2-7B 对照：consensus AUROC ${fmt(e.auroc_consensus, 3)}（覆盖 ${e.matched}/${e.union_names} 个筛查基因名，SL1344 命名空间；两探针评估宇宙不同，仅方向性参照）。</div>` : "";
    const sg = d.salfit_gate;
    const salfitLine = sg ? `<div class="note">SalFit 多任务残差模型：体外判死 OOF AUROC <b>${fmt(sg.salfit_auroc, 3)}</b> vs 最强基线 ${esc(sg.best_baseline)} ${fmt(sg.best_baseline_auroc, 3)} → ${sg.pass ? '<b style="color:var(--ok)">达到预设门槛 · 已接入基因卡</b>' : '<span style="color:var(--warn)">未达门槛 · 基因卡不接入</span>'}${sg.att_best ? `；体内衰减头 ${fmt(sg.att_best, 3)}（traDIS 三宿主）` : ""}。完整对照表随完整部署的技术文档提供。</div>` : "";
    let baseRows = "";
    if (d.evalkit_baselines) {
      baseRows = d.evalkit_baselines.rows.map((r) =>
        `<tr><td>${esc(r.name)}</td><td class="num">${r.n} / ${r.n_pos}</td><td class="num"><b>${fmt(r.auroc, 3)}</b></td>
         <td class="num">${r.ci.lo != null ? fmt(r.ci.lo, 2) + "–" + fmt(r.ci.hi, 2) : "—"}</td>
         <td class="num">${fmt(r.auprc, 3)}</td><td class="num">${_pFmt(r.null_p.p)}</td></tr>`).join("");
      baseRows = `<details style="margin-top:6px"><summary style="cursor:pointer;font-size:.8rem;color:var(--text-2);user-select:none">四基线一键表（AUROC 口径 · 分层 bootstrap 95% CI · 标签置换 null p）</summary>
        <table style="margin-top:5px"><tr><th>打分器</th><th class="num">n / 正例</th><th class="num">AUROC</th><th class="num">95% CI</th><th class="num">AUPRC</th><th class="num">null p</th></tr>${baseRows}</table>
        <div class="note">${esc(d.evalkit_baselines.note)} 比较基准说明：各行 n 为该打分器覆盖的基因数（GEM 只覆盖模型内 1250 基因），跨行比较先确认各行覆盖范围。</div></details>`;
    }
    box.innerHTML = `
      <div class="stat"><b>${fmt(p.auroc_consensus, 3)}</b><span>AUROC · 多屏共识真值${ci && ci.lo != null ? `<br>95% CI ${fmt(ci.lo, 2)}–${fmt(ci.hi, 2)} · ${_pFmt(p.null_p_consensus && p.null_p_consensus.p)}` : ""}</span></div>
      <div class="stat"><b>${fmt(p.auroc_deg1011_only, 3)}</b><span>AUROC · 单一筛查真值${ci1 && ci1.lo != null ? `<br>95% CI ${fmt(ci1.lo, 2)}–${fmt(ci1.hi, 2)}` : ""}</span></div>
      <div class="stat"><b>${pct(c.combined_or_recall)}</b><span>合并召回 模型∪序列探针</span></div>
      <div class="stat"><b>${pct(c.gem_alone_recall)}</b><span>模型单独召回</span></div>
      <div class="stat"><b>${pct(c.tier2_combined_or_recall)}</b><span>合并召回 · ≥2 屏共识真值</span></div>
      <div class="stat"><b>${d.n_genes}</b><span>蛋白组基因 (${d.truth.n_pos_tags} 共识必需)</span></div>
      <div class="stat"><b>${d.n_non_stm_dropped}</b><span>非 STM 编号(质量哨兵)</span></div>`;
    let foot = $("esmFoot");                                    // 稳定节点:重复加载不重复插入
    if (!foot) { box.insertAdjacentHTML("afterend", '<div id="esmFoot"></div>'); foot = $("esmFoot"); }
    foot.innerHTML = evo2Line + salfitLine + baseRows + _honestyBox(d.honesty);
    _busyOff("esmStats");
  } catch (err) {
    box.innerHTML = `<span class="err">统计卡加载失败: ${esc(_errMsg(err))}</span>`;
    _busyOff("esmStats");
  }
}

async function runEsm() {
  const gene = $("esmGene").value.trim();
  if (!gene) return;
  const btn = $("esmBtn"); btn.disabled = true;
  $("esmStatus").textContent = "推理中…";
  try {
    const d = await api(`/sal/api/esm?gene=${encodeURIComponent(gene)}`);
    if (!d.available) { $("esmOut").innerHTML = `<div class="err">ESM 嵌入未构建</div>`; return; }
    if (!d.found) { $("esmOut").innerHTML = `<div class="err">${esc(d.note || "未解析到 LT2 蛋白组")}</div>`; return; }
    const cls = d.essential_prob >= 0.5 ? "lethal" : "ok";
    const truthBits = [
      d.truth_consensus ? `consensus 真值必需（${d.n_screens} 屏: ${d.screens.map(esc).join(", ")}）` : "consensus 真值未列",
      d.truth_deg1011 ? "DEG1011 屏亦列" : null,
    ].filter(Boolean).join(" · ");
    const badgeCls = { both_essential: "lethal", gem_only: "mid", esm_only: "mid", gem_blind_esm: "mid", both_non: "ok" }[d.badge] || "";
    const nbRows = (d.neighbors || []).map(n =>
      `<tr><td>${esc(n.name)}</td><td>${esc(n.tag)}</td><td class="num">${fmt(n.cos, 3)}</td><td class="num">${fmt(n.essential_prob, 3)}</td></tr>`).join("");
    const PROG_ZH = { esp: "ESP 分泌态", inspi2: "InSPI2 酸诱导", mac: "巨噬胞内" };
    const sf = d.salfit || {};
    let sfHtml = "";
    if (sf.served) {
      sfHtml = `
      <details style="margin-top:6px"><summary style="cursor:pointer;font-size:.8rem;color:var(--text-2);user-select:none">
        SalFit 多任务残差模型（五折 CV 过基线门槛 · 共享特征嵌入）</summary>
        <div class="nums" style="margin-top:5px">
          <span class="n" title="consensus 真值判死概率;折集成方差大 = 模型不确定">体外判死 p<b>${fmt(sf.ess.p, 3)}</b>${sf.ess.ens_var > 0.15 ? ' <span style="color:var(--warn);font-size:.72rem">折间分歧大</span>' : ""}${sf.ess.truth ? ' ✓真值' : ""}</span>
          <span class="n" title="traDIS 三宿主体内衰减概率(仅对测过的基因训练)">体内衰减 p<b>${sf.att.measured ? fmt(sf.att.p, 3) + (sf.att.truth ? " ✓真值" : "") : "未测"}</b></span>
          ${Object.entries(sf.prog).map(([k, v]) =>
            `<span class="n" title="输入消融 SalCom 的正交预测;百分位≥75% 记活性">${esc(PROG_ZH[k] || k)} 活性 p<b>${fmt(v.p, 3)}</b>${v.truth === 1 ? " ✓" : ""}</span>`).join("")}
        </div>
        <div class="note" style="margin-top:4px">概率为排序语义非校准值;✓ = 数据库真值支持该判读。特征 = ESM 嵌入 ‖ SalCom TPM ‖ GEM 11 培养基敲除指纹 ‖ 区室/反应度 ‖ PPI 度。</div></details>`;
    } else if (sf.reason) {
      sfHtml = `<div class="note" style="margin-top:5px">SalFit 未启用：${esc(sf.reason)}。</div>`;
    }
    $("esmOut").innerHTML = `
      <div class="verdict ${cls}">${esc(d.tag)} · ${esc(d.name)} — 探针 ${fmt(d.essential_prob, 3)}（${esc(d.call)}）</div>
      <div class="verdict ${badgeCls}" style="font-size:0.85rem">${esc(d.badge_zh)}</div>
      ${d.model_note ? `<div class="note" style="color:#8a6d3b">模型边界：${esc(d.model_note)}</div>` : ""}
      <div class="nums">
        <span class="n">代谢模型<b>${d.gem.in_gem ? "在" : "模型未覆盖"}</b></span>
        ${d.gem.in_gem ? `<span class="n">模型富培 KO<b>${fmt(d.gem.ko_growth, 2)}${d.gem.essential ? " (必需)" : ""}</b></span>` : ""}
        <span class="n">真值<b>${esc(truthBits)}</b></span>
      </div>
      ${sfHtml}
      ${nbRows ? `<table><tr><th>ESM 近邻</th><th>locus tag</th><th class="num">cos</th><th class="num">探针 p</th></tr>${nbRows}</table>` : ""}
      <div class="note">${esc(d.tier_note)}</div>
      ${_honestyBox(d.honesty)}`;
    $("esmStatus").textContent = "";
  } catch (e) {
    $("esmOut").innerHTML = `<div class="err">${esc(_errMsg(e))}</div>`;
    $("esmStatus").textContent = "";
  } finally { btn.disabled = false; }
}

/* ══════════════════════════════════════════════════════════════
   W4 ⑥ 调控级联 — TF KO → regulon 表达移变 → E-Flux
   ══════════════════════════════════════════════════════════════ */
async function loadRegTfs() {
  try {
    const tfs = await api("/sal/api/regulator/tfs");
    $("regTf").innerHTML = tfs.map((t) =>
      `<option value="${esc(t.key)}">${esc(t.key)} · ${esc(t.zh || "TRN regulon " + t.n)}${t.prog_zh ? " · " + esc(t.prog_zh) : ""}</option>`).join("");
    _busyOff("regTf");
  } catch (e) { $("regTf").innerHTML = `<option value="">调控子加载失败</option>`; _busyOff("regTf"); }
}

async function runRegulator() {
  const tf = $("regTf").value;
  if (!tf) return;
  $("regBtn").disabled = true;
  $("regStatus").textContent = "E-Flux 通量重算中…";
  try {
    const d = await api(`/sal/api/regulator?tf=${encodeURIComponent(tf)}&medium=${$("regMedium").value}`);
    const gr = d.growth_ratio;
    const cls = gr === null ? "mid" : (gr < 0.05 ? "lethal" : (gr < 0.95 ? "mid" : "ok"));
    const grTxt = gr === null ? "WT 在该培养基不生长(不可判)" : pct(gr);
    const reg = (d.regulon || []).slice(0, 14).map((r) =>
      `<span class="signchip ${r.sign > 0 ? "down" : "up"}" title="${r.sign > 0 ? "TF 激活→KO 后 ↓0.3×" : "TF 抑制→KO 后 ↑2.5×"}">${esc(r.gene)}</span>`).join(" ");
    const blind = (d.blind || []).map((b) =>
      `<span class="signchip ${b.sign > 0 ? "down" : "up"}" style="opacity:.75">${esc(b.gene)}</span>`).join(" ");
    let prog = "";
    if (d.program) {
      const missing = (d.program.missing || []).length
        ? ` · 未联上(${d.program.missing.length}): ${d.program.missing.slice(0, 6).map(esc).join(",")}` : "";
      prog = `<div class="blindbox"><b>${esc(d.program.zh)}</b> — 该程序多为代谢模型外的毒力基因,SalCom 实测 TPM(中位)是它们唯一的定量证据来源：
        ${_condStrip(d.program.medians, d.program.sig_cond)}${missing}</div>`;
    }
    let inf = "";
    if (d.inferred && (d.inferred.rows || []).length) {
      const chips = d.inferred.rows.map((r) =>
        `<span class="signchip" style="opacity:${r.in_gem ? 1 : 0.78}"
          title="${esc(d.inferred.on_zh)} ${r.tpm_on} TPM vs ${esc(d.inferred.off_zh)} ${r.tpm_off} TPM · log2FC ${r.log2fc}${r.in_gem ? " · 在 STM_v1_0 内" : " · 代谢模型外"}">${esc(r.gene)} +${r.log2fc}${r.curated ? " ⊙" : ""}</span>`).join(" ");
      inf = `<div class="blindbox"><b>SalCom 推断候选靶</b>（[计算] 档 · ${esc(d.inferred.on_zh)} vs ${esc(d.inferred.off_zh)} ·
        ⊙${d.inferred.n_known} 文献复现 / ${d.inferred.n_novel} 新候选）：${chips}<br>
        <span class="note">${esc(d.inferred.note)}</span></div>`;
    }
    $("regOut").innerHTML = `
      <div class="verdict ${cls}">${esc(d.tf)}${d.zh ? " · " + esc(d.zh) : ""} KO → 生长比 ${grTxt}（${esc(d.medium)}）</div>
      <div class="nums">
        <span class="n">regulon<b>${d.n_regulon}</b></span>
        <span class="n">代谢靶(E-Flux)<b>${d.n_metabolic}</b></span>
        <span class="n">模型未覆盖靶点<b>${d.n_blind}</b></span>
        ${d.inferred ? `<span class="n">推断候选<b>${d.inferred.n_novel}</b></span>` : ""}
        <span class="n">WT μ<b>${fmt(d.wt_growth, 3)}</b></span>
      </div>
      ${reg ? `<div class="legend" style="margin:4px 0">代谢靶(<span style="color:var(--accent)">↓激活靶</span>/<span style="color:#3c7a2a">↑去抑靶</span>)：</div><div style="line-height:1.9">${reg}</div>` : ""}
      ${blind ? `<div class="blindbox">代谢模型未覆盖（毒力/膜蛋白基因，STM_v1_0 不可见；仅表达层提供证据）: ${blind}</div>` : ""}
      ${prog}
      ${inf}
      <div class="note">${esc(d.note)}</div>`;
  } catch (e) { $("regOut").innerHTML = `<div class="err">${esc(_errMsg(e))}</div>`; }
  finally { $("regBtn").disabled = false; $("regStatus").textContent = ""; }
}

/* ══════════════════════════════════════════════════════════════
   W4 ⑦ 胞内生存 — SalCom 17 条件表达 compendium
   ══════════════════════════════════════════════════════════════ */
let SALCOM_CONDS = [];
function _tpmCellColor(v, mx) {
  const a = Math.min(1, Math.log1p(v) / Math.max(1, Math.log1p(mx)));
  return `rgba(163,82,66,${(0.06 + 0.92 * a).toFixed(2)})`;
}
const _CN = "①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰";
function _condStrip(medians, sigCond) {
  if (!SALCOM_CONDS.length) SALCOM_CONDS = Object.keys(medians).map((k) => ({ key: k, zh: k }));
  const mx = Math.max(...Object.values(medians), 1);
  const cells = SALCOM_CONDS.map((c, i) => {
    const v = medians[c.key] || 0;
    return `<div class="cell" style="background:${_tpmCellColor(v, mx)}${c.key === sigCond ? ";outline:1.6px solid var(--accent)" : ""}"
      title="${esc(c.zh)}: ${v} TPM(中位)${c.key === sigCond ? " · 签名条件" : ""}"><i>${v >= 1 ? Math.round(v) : (v ? v.toFixed(1) : "")}</i><span>${_CN[i]}</span></div>`;
  }).join("");
  const legend = SALCOM_CONDS.map((c, i) => `<b>${_CN[i]}</b>${esc(c.zh)}`).join("　");
  return `<div class="tpm-strip" style="margin-top:8px;height:30px">${cells}</div>
    <div class="tpm-legend">${legend}<br>方框=签名条件 · 深=表达高(log 标度) · 悬停看数值</div>`;
}
function _strip(medians, sigCond) { return _condStrip(medians, sigCond); }
/* ── 快照态浏览器内表达查询(salcom_model.js,parity 门对账 salmonella/salcom.py)──
 * 快照地板原只落「salcom」目录面,程序卡/基因剖面这些查询键控端点是死路;矩阵地板
 * (salcom_matrix)取一次模块级缓存后,SALCOM_MODEL 对任意程序/基因在本页逐位复算
 * Python 路由回包。note 文案经 i18n 层进 S(模型文件禁中文,cjk_en 门),程序/条件
 * zh 名取自目录 dump。数据缺席/损坏 = 状态行诚实降级,不空白已有结果。 */
const SC_LOAD_NOTE = "首次载入全基因组表达矩阵（约 0.4 MB）——此后的表达查询在本页即时计算…";
const SC_RUN_NOTE = "在本页即时计算中…";
const SC_LOAD_FAIL = "静态快照缺少表达矩阵数据文件——表达查询未能本页复算。";
const SC_MODEL_MISS = "浏览器内表达模型未加载——结果未能复算。";
let _SC = null, _SC_P = null, SALCOM_CAT = null;
async function _scLoad() {
  if (!window.SALCOM_MODEL) throw new Error(SC_MODEL_MISS);
  if (_SC && SALCOM_CAT) return _SC;
  if (!_SC_P) _SC_P = (async () => {
    if (!SALCOM_CAT) SALCOM_CAT = await api("/sal/api/salcom", { snapshot: { species: "sal", dump: "salcom" } });
    const mat = await api("/sal/api/salcom_matrix", { snapshot: { species: "sal", dump: "salcom_matrix" } });
    // 目录(程序/条件 zh 名)与矩阵(数值地板)缺一即无从复算——统一诚实句,不做部分渲染
    if (!SALCOM_CAT || !SALCOM_CAT.programs || !mat || !Array.isArray(mat.genes)
        || !Array.isArray(mat.conds) || !Array.isArray(mat.tpm) || !mat.programs)
      throw new Error(SC_LOAD_FAIL);
    _SC = mat;
    return _SC;
  })();
  return _SC_P.catch((e) => { _SC_P = null; throw e; });              // 失败不缓存:下次进入重试(地板可后补)
}
function _salcomStrings() {   // S 字符串对象:模型文件零中文,note 全走 i18n 表(zh/en 同源)
  const t = (k) => window.CMCORE.t(k);
  const cat = SALCOM_CAT || {};
  return {
    geneNote: t("sal.salcom.geneNote"), notFoundNote: t("sal.salcom.notFoundNote"),
    unknownProgram: t("sal.salcom.unknownProgram"), programNote: t("sal.salcom.programNote"),
    programNoteSig: t("sal.salcom.programNoteSig"),
    programZh: Object.fromEntries((cat.programs || []).map((p) => [p.key, p.zh])),
    condZh: Object.fromEntries((cat.conds || []).map((c) => [c.key, c.zh])),
  };
}
async function _salcomLocal(kind, arg) {   // 快照态:矩阵 + S → SALCOM_MODEL(回包与路由同形)
  const mat = await _scLoad();
  return kind === "program" ? window.SALCOM_MODEL.program(mat, arg, _salcomStrings())
                            : window.SALCOM_MODEL.gene(mat, arg, _salcomStrings());
}
let _scProgSeq = 0, _scGeneSeq = 0;                                   // 竞态守卫:只应用最新一轮(旧轮迟到结果丢弃)
async function loadSalcomChips() {
  try {
    const d = await api("/sal/api/salcom");
    SALCOM_CONDS = d.conds || [];
    if (!d.available) {
      $("salcomChips").innerHTML = `<span class="note">salcom_tpm.json 未构建 — 跑 salmonella/build_salcom.py</span>`;
      return;
    }
    SALCOM_CAT = d;   // 程序/条件 zh 名目录(快照态 _salcomStrings 的组装源;live 态同形)
    $("salcomChips").innerHTML = (d.programs || []).map((p, i) =>
      `<button class="cp-chip" data-p="${esc(p.key)}" onclick="SALPANEL.salcomProg('${esc(p.key)}')">${esc(p.zh)} <small style="color:var(--text-2)">${p.joined}/${p.n}</small></button>`).join("");
    SALPANEL.salcomProg("spi1");   // 默认亮一个程序
    _busyOff("salcomChips");
  } catch (e) { $("salcomChips").innerHTML = `<span class="err">加载失败: ${esc(_errMsg(e))}</span>`; _busyOff("salcomChips"); }
}
async function salcomProg(key) {
  document.querySelectorAll("#salcomChips .cp-chip").forEach((c) =>
    c.classList.toggle("on", c.dataset.p === key));
  const out = $("salcomProg"), seq = ++_scProgSeq;
  try {
    // live 态:带查询的真求解,与旧版逐字节一致。快照态:先等判决落定,再由浏览器内
    // 模型按矩阵地板复算(数据地板取一次;首次进入慢在取 dump,重算瞬时)。
    if ((window.VC_SNAPSHOT_ROOT || "")) await _verdict();
    if (seq !== _scProgSeq) return;
    if (_snapOn()) {
      _outBusy(out, _SC ? SC_RUN_NOTE : SC_LOAD_NOTE);   // 首次才报矩阵体量,此后即时
      const d = await _salcomLocal("program", key);
      if (seq !== _scProgSeq) return;
      _renderSalcomProg(d);
      _outDone(out);
    } else {
      $("salcomProg").innerHTML = '<span class="note">计算程序中位…</span>';
      const d = await api(`/sal/api/salcom?program=${encodeURIComponent(key)}`);
      if (seq !== _scProgSeq) return;
      _renderSalcomProg(d);
    }
  } catch (e) {
    if (seq !== _scProgSeq) return;
    _outDone(out); _outNote(out, _errMsg(e), true);
  }
}
/* 渲染器模板体保持原缩进(导出 en 树按字面单元映射,缩进变了映射即脱靶) */
function _renderSalcomProg(d) {
  if (!d.found) { $("salcomProg").innerHTML = `<div class="err">${esc(d.note)}</div>`; return; }
  const top = (d.top || []).map((t) => {
      const p4 = ["esp", "anae", "lowfe", "inspi2", "mac"].map((k) => `${k}=${t.tpm[k] ?? 0}`).join(" ");
      return `<tr><td><b>${esc(t.gene)}</b></td><td class="num">${p4}</td></tr>`;
    }).join("");
  const missing = (d.missing || []).length ? ` 未联上: ${d.missing.map(esc).join(", ")}（株间分歧,诚实缺口）` : "";
  $("salcomProg").innerHTML = `
      <div class="nums"><span class="n">基因盒<b>${d.n_joined}/${d.n_genes}</b></span></div>
      ${_strip(d.medians, d.sig_cond)}
      ${top ? `<table style="margin-top:14px"><tr><th>签名条件 top 基因</th><th class="num">TPM（ESP 分泌态/厌氧/铁限制/InSPI2 酸诱导/巨噬细胞胞内）</th></tr>${top}</table>` : ""}
      <div class="note">${esc(d.note)}${missing}</div>`;
}
async function runSalcomGene() {
  const g = $("salcomGene").value.trim();
  if (!g) return;
  $("salcomBtn").disabled = true;
  $("salcomStatus").textContent = "…";
  const out = $("salcomOut"), seq = ++_scGeneSeq;
  try {
    if ((window.VC_SNAPSHOT_ROOT || "")) await _verdict();   // 见 salcomProg 同款契约
    if (seq !== _scGeneSeq) return;
    if (_snapOn()) {
      _outBusy(out, _SC ? SC_RUN_NOTE : SC_LOAD_NOTE);
      const d = await _salcomLocal("gene", g);
      if (seq !== _scGeneSeq) return;
      _renderSalcomGene(d);
      _outDone(out);
      return;
    }
    const d = await api(`/sal/api/salcom?gene=${encodeURIComponent(g)}`);
    if (seq !== _scGeneSeq) return;
    _renderSalcomGene(d);
  } catch (e) {
    if (seq !== _scGeneSeq) return;
    _outDone(out); _outNote(out, _errMsg(e), true);
  }
  finally { $("salcomBtn").disabled = false; $("salcomStatus").textContent = ""; }
}
function _renderSalcomGene(d) {
  if (!d.found) { $("salcomOut").innerHTML = `<div class="err">${esc(d.note || "未联上")}</div>`; return; }
  const prof = d.profile || {};
  const mx = Math.max(...Object.values(prof).map((p) => p.tpm), 1);
  const rows = SALCOM_CONDS.map((c) => {
      const p = prof[c.key] || { tpm: 0, pct: 0 };
      const w = Math.max(0.8, 100 * Math.log1p(p.tpm) / Math.log1p(mx));
      return `<div class="gbar-row"><span class="zl">${esc(c.zh)}</span>
        <div class="track"><div class="fill" style="width:${w.toFixed(1)}%;background:${_tpmCellColor(p.tpm, mx)}"></div></div>
        <span class="val">${p.tpm >= 1 ? Math.round(p.tpm) : p.tpm.toFixed(1)} · P${Math.round(p.pct * 100)}</span></div>`;
    }).join("");
  const peak = d.best_cond && prof[d.best_cond]
    ? `${prof[d.best_cond].tpm.toFixed(0)} TPM · 全基因组 P${Math.round((prof[d.best_cond].pct || 0) * 100)}`
    : "—";
  $("salcomOut").innerHTML = `
      <div class="nums"><span class="n">基因<b>${esc(d.gene)}</b></span><span class="n">SL1344 号<b>${esc(d.tag)}</b></span>
        <span class="n">峰条件<b>${esc(d.best_cond)}</b></span><span class="n">峰值<b>${peak}</b></span></div>
      <div style="margin-top:8px">${rows}</div>
      <div class="note">TPM=SalCom v2 实测（${esc(d.how === "a" ? "SL1344 直接注释名" : "同一条蛋白序列（md5 一致）联接")}）；P=同条件全基因组百分位。</div>`;
}

/* ══════════════════════════════════════════════════════════════
   W4/W6 🎯 肿瘤互作 mode-tab — 溶瘤 Salmonella × 肿瘤（STM 底座）
   （原计算面板 ⑧ 治疗载体，W6 升级为独立 tab；氧气依赖主线，ASS1 次要维度）
   ══════════════════════════════════════════════════════════════ */
function _axes(W, H, L, R, T, B, xticks, yticks, xtitle, ytitle) {
  const xL = L, xR = W - R, yT = T, yB = H - B, PW = xR - xL, PH = yB - yT; let s = "";
  yticks.forEach((t) => { const y = yB - t.f * PH;
    s += `<line x1="${xL}" y1="${y.toFixed(1)}" x2="${xR}" y2="${y.toFixed(1)}" stroke="#eef0f2"/>` +
         `<text x="${xL - 6}" y="${(y + 3).toFixed(1)}" text-anchor="end" font-size="10" fill="#55606e">${t.l}</text>`; });
  xticks.forEach((t) => { const x = xL + t.f * PW;
    s += `<text x="${x.toFixed(1)}" y="${(yB + 14)}" text-anchor="middle" font-size="10" fill="#55606e">${t.l}</text>`; });
  s += `<line x1="${xL}" y1="${yB}" x2="${xR}" y2="${yB}" stroke="#9aa4b2"/><line x1="${xL}" y1="${yT}" x2="${xL}" y2="${yB}" stroke="#9aa4b2"/>`;
  s += `<text x="${((xL + xR) / 2).toFixed(1)}" y="${H - 5}" text-anchor="middle" font-size="11" fill="#4a5563">${xtitle}</text>`;
  s += `<text transform="translate(13,${((yT + yB) / 2).toFixed(1)}) rotate(-90)" text-anchor="middle" font-size="11" fill="#4a5563">${ytitle}</text>`;
  return s;
}
/* ── T-a 动态共培养: 双轴时间线 + Monte-Carlo 带 + SLC 裂解事件 + 营养子带 ── */
const TCOLOR = { alone: "#aeb9c4", wt: "#c9a028", engineered: "#2a7f62", slc: "#8e44ad" };
const TNAME = { alone: "单独", wt: "+野生型", engineered: "+工程(ADI)", slc: "+SLC(同步裂解)" };
let _tumorArgdep = 1.0;

let _tumorSeq = 0, _landSeq = 0, _spatSeq = 0;                       // 竞态守卫:只应用最新一轮(旧轮的迟到结果/失败丢弃)
/* syncLand=false = 滑块拖动路径(input 逐帧触发):跳过设计空间扫描(~0.3 s/次),
 * 让交互帧只承担 ~0.35 s 的共培养复算——扫描挪到拖动结束(change),否则快照态
 * 带着展开的热图拖滑块每帧串两段重算,主线程 ~0.7 s 整块卡顿。点按/重置/情景芯片
 * 等显式动作传 Event(真值)→ 照旧顺手刷新热图;live 态只走显式点按,零变化。 */
async function runTumor(syncLand = true) {
  $("tumorBtn").disabled = true;
  const out = $("tumorOut"), seq = ++_tumorSeq;
  _outBusy(out, "共培养模拟中（4 情景 × Monte-Carlo 不确定性）…");
  try {
    // live 态:带滑块 query 的真求解,与旧版逐字节一致。快照态:先等判决落定,再由
    // 浏览器内模型按当前滑块值复算(数据地板取一次;首次进入慢在取 dump,重算 ~0.35 s)。
    const snap = (window.VC_SNAPSHOT_ROOT || "") ? { snapshot: { dump: "tumor" } } : undefined;
    if (snap) await _verdict();
    if (_snapOn()) {
      const data = await _tmLoad();
      const d = window.TUMOR_MODEL.interaction(data, {
        dose: _gfl("cp-dose", 0.045, 0, 1), kill: _gfl("cp-kill", 0.17, 0, 1),
        tgrowth: _gfl("cp-tgrowth", 0.16, 0, 3), quorum: _gfl("cp-quorum", 0.2, 0, 1),
        argdep: _tumorArgdep, mc: true });
      if (seq !== _tumorSeq) return;
      _renderTumor(out, d);
      out.insertAdjacentHTML("beforeend", TM_ENGINE_NOTE);
    } else {
      const d = await api(`/sal/api/tumor?dose=${$("cp-dose").value}&kill=${$("cp-kill").value}` +
        `&tgrowth=${$("cp-tgrowth").value}&quorum=${$("cp-quorum").value}&argdep=${_tumorArgdep}`, snap);
      if (seq !== _tumorSeq) return;
      _renderTumor(out, d);
    }
    _outDone(out);
    if (syncLand && $("landWrap").style.display !== "none") runLandscape();
  } catch (e) {
    if (seq !== _tumorSeq) return;
    _outDone(out); _outNote(out, _errMsg(e), true);
  } finally { $("tumorBtn").disabled = false; }
}
function _renderTumor(out, d) {
    const S = d.scenarios, U = d.unc;
    const W = 640, H = 300, L = 48, R = 54, T = 18, B = 42;
    const tend = S.alone[S.alone.length - 1].t;
    const ceil1 = (a) => Math.max(...a) * 1.06 || 1;
    const ys = U ? Object.values(U).flatMap((u) => u.p95) : [];
    const tmax = ceil1([].concat(Object.values(S).map((p) => p.tumor), ys));
    const bmax = ceil1([S.wt, S.engineered, S.slc].map((p) => p.bact));
    const X = (t) => L + (t / tend) * (W - L - R);
    const Y = (v) => (H - B) - (v / tmax) * (H - T - B);
    const YB = (v) => (H - B) - (v / bmax) * (H - T - B);
    const line = (arr, key, yf, col, w, dash) => { let p = "";
      arr.forEach((q, i) => { p += (i ? "L" : "M") + X(q.t).toFixed(1) + " " + yf(q[key]).toFixed(1) + " "; });
      return `<path d="${p}" fill="none" stroke="${col}" stroke-width="${w}"${dash ? ' stroke-dasharray="4 3"' : ""}/>`; };
    const band = (u, col) => { let p = "";
      u.p95.forEach((v, i) => { p += (i ? "L" : "M") + X(u.t[i]).toFixed(1) + " " + Y(v).toFixed(1) + " "; });
      for (let i = u.p5.length - 1; i >= 0; i--) p += "L" + X(u.t[i]).toFixed(1) + " " + Y(u.p5[i]).toFixed(1) + " ";
      return `<path d="${p}Z" fill="${col}" opacity="0.13" stroke="none"/>`; };
    // 坐标框: 左轴肿瘤负荷 / 右轴菌载 / 底部时间
    let g = "";
    for (let k = 0; k <= 4; k++) { const v = (tmax * k) / 4, y = Y(v);
      g += `<line x1="${L}" y1="${y.toFixed(1)}" x2="${W - R}" y2="${y.toFixed(1)}" stroke="#eef0f2"/>` +
        `<text x="${L - 6}" y="${(y + 3).toFixed(1)}" text-anchor="end" font-size="10" fill="#55606e">${v.toFixed(2)}</text>` +
        `<text x="${W - R + 6}" y="${(y + 3).toFixed(1)}" font-size="10" fill="#3a7ca5">${(bmax * k / 4).toFixed(2)}</text>`; }
    for (let k = 0; k <= 5; k++) { const t = (tend * k) / 5;
      g += `<text x="${X(t).toFixed(1)}" y="${H - B + 14}" text-anchor="middle" font-size="10" fill="#55606e">${t.toFixed(0)}</text>`; }
    g += `<line x1="${L}" y1="${H - B}" x2="${W - R}" y2="${H - B}" stroke="#9aa4b2"/>` +
      `<line x1="${L}" y1="${T}" x2="${L}" y2="${H - B}" stroke="#9aa4b2"/>` +
      `<line x1="${W - R}" y1="${T}" x2="${W - R}" y2="${H - B}" stroke="#3a7ca5" opacity="0.5"/>` +
      `<text x="${((L + W - R) / 2).toFixed(1)}" y="${H - 6}" text-anchor="middle" font-size="11" fill="#4a5563">时间（任意单位）</text>` +
      `<text x="${L - 34}" y="${T + 4}" font-size="10" fill="#4a5563">肿瘤负荷</text>` +
      `<text x="${W - R + 6}" y="${T + 4}" font-size="10" fill="#3a7ca5">菌载</text>`;
    // SLC 裂解事件竖标线
    (d.slc.events || []).forEach((ev) => {
      g += `<line x1="${X(ev.t).toFixed(1)}" y1="${T}" x2="${X(ev.t).toFixed(1)}" y2="${H - B}" stroke="#8e44ad" stroke-width="1" stroke-dasharray="2 3" opacity="0.7"/>` +
        `<text x="${X(ev.t).toFixed(1)}" y="${T - 5}" text-anchor="middle" font-size="9" fill="#8e44ad">裂解 ${ev.t}</text>`; });
    const layer = (s, w) => (U && U[s] ? band(U[s], TCOLOR[s]) : "") + line(S[s], "tumor", Y, TCOLOR[s], w);
    const svg = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="max-width:100%;background:#fff;border:1px solid var(--border);border-radius:8px">${g}` +
      layer("alone", 2) + layer("wt", 2) + layer("engineered", 2.6) + layer("slc", 2.6) +
      line(S.engineered, "bact", YB, "#3a7ca5", 1.4, 1) + line(S.slc, "bact", YB, "#8e44ad", 1.4, 1) +
      `<g font-size="10">` + Object.keys(TCOLOR).map((s) =>
        `<rect x="${L + 8}" y="${T + 6 + Object.keys(TCOLOR).indexOf(s) * 14}" width="18" height="3" fill="${TCOLOR[s]}"/>` +
        `<text x="${L + 31}" y="${T + 10 + Object.keys(TCOLOR).indexOf(s) * 14}" fill="#4a5563">${TNAME[s]}</text>`).join("") +
      // 两条虚线菌载曲线各给图例(紫色 SLC 菌载原先无条目,读成蓝线的延续)
      `<line x1="${L + 8}" y1="${T + 64}" x2="${L + 26}" y2="${T + 64}" stroke="#3a7ca5" stroke-width="1.4" stroke-dasharray="4 3"/><text x="${L + 31}" y="${T + 67}" fill="#4a5563">工程菌载(右轴)</text>` +
      `<line x1="${L + 8}" y1="${T + 78}" x2="${L + 26}" y2="${T + 78}" stroke="#8e44ad" stroke-width="1.4" stroke-dasharray="4 3"/><text x="${L + 31}" y="${T + 81}" fill="#4a5563">SLC 菌载(右轴)</text></g></svg>`;
    const mb = d.peaks_bact;
    out.innerHTML = `
      <div style="font-size:.93rem;line-height:1.7"><b>终末肿瘤负荷（相对单独）：</b>
        +野生型 <b style="color:${TCOLOR.wt}">${d.tumor_vs_alone.wt}%</b> ·
        +工程 <b style="color:${TCOLOR.engineered}">${d.tumor_vs_alone.engineered}%</b> ·
        +SLC <b style="color:${TCOLOR.slc}">${d.tumor_vs_alone.slc}%</b>
        <span class="note">｜SLC 裂解 ${d.slc.cycles} 次 · payload 峰 ${d.slc.p_peak} ·
        菌载峰值 工程 ${mb.engineered} vs SLC ${mb.slc}（<b>自限 ${d.peaks_bact.engineered > 0 ? (mb.engineered / (mb.slc || 1e-9)).toFixed(1) : "—"}×</b>）</span><br>
        <span class="note">肿瘤表型 <b>${esc(d.ass1)}</b> · 引擎 <b>${d.engine === "surface" ? "FBA 响应面插值" : "逐步 FBA 求解"}</b> · 不确定带 = Monte-Carlo ${d.unc_n} 次（P5–P95）</span></div>
      ${svg}
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">${["glc", "arg", "lac"].map((k, i) =>
        _miniNutrient(S, k, ["葡萄糖", "精氨酸", "乳酸"][i], W / 3 - 8)).join("")}</div>
      <div class="note">${esc(d.note)}</div>
      <div class="note">依据：${d.refs.map((r) => `<a href="https://doi.org/${esc(r.doi)}" target="_blank" rel="noopener">${esc(r.k)}</a>`).join(" · ")}</div>`;
}
function _miniNutrient(S, key, zh, w) {
  const H = 86, arrs = [["alone", "#aeb9c4"], ["engineered", "#2a7f62"], ["slc", "#8e44ad"]];
  const mx = Math.max(...arrs.flatMap(([s]) => S[s].map((q) => q[key]))) || 1;
  const tend = S.alone[S.alone.length - 1].t;
  const pl = ([s, c]) => { let p = "";
    S[s].forEach((q, i) => { p += (i ? "L" : "M") + (4 + (q.t / tend) * (w - 8)).toFixed(1) + " " + (H - 16 - (q[key] / mx) * (H - 26)).toFixed(1) + " "; });
    return `<path d="${p}" fill="none" stroke="${c}" stroke-width="1.5"/>`; };
  return `<svg width="${w}" height="${H}" viewBox="0 0 ${w} ${H}" style="background:#fff;border:1px solid var(--border);border-radius:6px">` +
    `<text x="6" y="12" font-size="10" fill="#4a5563">${zh}</text>` +
    `<text x="${w - 6}" y="12" font-size="9" fill="#55606e" text-anchor="end">max ${mx.toFixed(1)}</text>` +
    arrs.map(pl).join("") + `</svg>`;
}
/* ── T-b 治疗窗口热图: dose × payload 设计空间, 点击任意格 → 滑块联动 + 重跑 ── */
let _landScen = "engineered";
async function runLandscape() {
  const out = $("landOut"), seq = ++_landSeq;
  // live 冷启动实测 17.7 s(旧文「约 1 s」差 18 倍会被当卡死重试);快照态浏览器内 ~0.5 s,挂起语如实分开
  const snap = (window.VC_SNAPSHOT_ROOT || "") ? { snapshot: { dump: "tumor_landscape" } } : undefined;   // 见 runTumor 同款契约
  if (snap) await _verdict();
  _outBusy(out, _snapOn()
    ? "扫描设计空间（15×15 剂量-杀伤网格 × 3 情景，浏览器内即时计算）…"
    : "扫描设计空间（15×15 剂量-杀伤网格 × 3 情景；首次约 20 s——675 条轨迹逐格插值，相同参数即时返回）…");
  try {
    let d;
    if (_snapOn()) {
      const data = await _tmLoad();
      d = window.TUMOR_MODEL.landscape(data, {
        tgrowth: _gfl("cp-tgrowth", 0.16, 0, 3), quorum: _gfl("cp-quorum", 0.2, 0, 1),
        argdep: _tumorArgdep });                                   // dose×kill 网格 = 路由模块常量,模型内固定
      if (seq !== _landSeq) return;
      _renderLandscape(out, d);
      out.insertAdjacentHTML("beforeend", TM_ENGINE_NOTE);
    } else {
      d = await api(`/sal/api/tumor/landscape?tgrowth=${$("cp-tgrowth").value}&quorum=${$("cp-quorum").value}&argdep=${_tumorArgdep}`, snap);
      if (seq !== _landSeq) return;
      _renderLandscape(out, d);
    }
    _outDone(out);
  } catch (e) {
    if (seq !== _landSeq) return;
    _outDone(out); _outNote(out, _errMsg(e), true);
  }
}
function _renderLandscape(out, d) {
    const nD = d.dose.length, nK = d.kill.length, CW = 26, CH = 18, PX = 46, PY = 26;
    const col = (v) => { const t = Math.max(0, Math.min(100, v)) / 100;
      const mix = (a, b, u) => a.map((x, i) => Math.round(x + (b[i] - x) * u));
      const c = t < 0.6 ? mix([42, 127, 98], [238, 233, 222], t / 0.6) : mix([238, 233, 222], [192, 57, 43], (t - 0.6) / 0.4);
      return `rgb(${c})`; };
    let cells = "";
    for (let ki = nK - 1; ki >= 0; ki--) for (let di = 0; di < nD; di++) {
      const v = d.final_pct[_landScen][ki][di];
      cells += `<rect x="${PX + di * CW}" y="${PY + (nK - 1 - ki) * CH}" width="${CW - 1}" height="${CH - 1}" fill="${col(v)}"` +
        ` style="cursor:pointer" onclick="SALPANEL.landPick(${d.dose[di]},${d.kill[ki]})">` +
        `<title>剂量 ${d.dose[di]} · 杀伤 ${d.kill[ki]} → 终末 ${v}%</title></rect>`; }
    const er = d.final_pct[_landScen].flat().filter((v) => v < d.eradication_pct).length;
    out.innerHTML = `
      <div style="font-size:.9rem"><b>治疗窗口（${esc(_landScen === "engineered" ? "工程/ADI" : _landScen === "slc" ? "SLC 同步裂解" : "野生型")}）：</b>
        清除格(<${d.eradication_pct}%) <b>${er}/${nD * nK}</b> · 肿瘤表型 ${esc(d.ass1)} · <span class="note">点击任意格 → 联动滑块并重跑时间线</span></div>
      <svg width="${PX + nD * CW + 14}" height="${PY + nK * CH + 34}" style="max-width:100%;background:#fff;border:1px solid var(--border);border-radius:8px;margin-top:6px">
        ${cells}
        ${[0, .25, .5, .75, 1].map((f) => `<text x="${PX + f * (nD * CW)}" y="${PY + nK * CH + 13}" font-size="9" fill="#55606e" text-anchor="middle">${(d.dose[0] + f * (d.dose[nD - 1] - d.dose[0])).toFixed(2)}</text>`).join("")}
        ${[0, .5, 1].map((f) => `<text x="${PX - 6}" y="${PY + (1 - f) * (nK * CH) + 3}" font-size="9" fill="#55606e" text-anchor="end">${(d.kill[0] + f * (d.kill[nK - 1] - d.kill[0])).toFixed(2)}</text>`).join("")}
        <text x="${PX + nD * CW / 2}" y="${PY + nK * CH + 27}" font-size="10" fill="#4a5563" text-anchor="middle">菌剂量</text>
        <text transform="translate(13,${PY + nK * CH / 2}) rotate(-90)" font-size="10" fill="#4a5563" text-anchor="middle">payload 杀伤</text>
      </svg>
      <div class="note">颜色 = 终末肿瘤负荷 %(相对未治疗)：绿=抑制强 → 红=无效。清除区随情景/表型移动 — 工程菌赢在 ASS1⁻ 依赖型；SLC 以 <b>自限菌载</b> 换同等抑制(安全性)，ASS1⁺ 时靠 payload 直杀补足 arg 剥夺的失效。</div>`;
}
/* ── T-c 空间定植: 三联静态学术图(小倍数环图时程 + 核占比曲线 + 机制对比) ──
   旧"播放同心环动画"已退役(与 W12 退役 YB1 杆菌动画同因——动画无信息量)。
   替代:① frames 4 快照小倍数(同一色标,看积累过程) ② selectivity 每步核占比
   曲线 ③ 被动滞留 vs 缺氧门控分布条(shells.retention×fnr 前端派生,回答"为什么")。 */
async function runSpatial() {
  $("spatBtn").disabled = true;
  const out = $("spatOut"), seq = ++_spatSeq;
  _outBusy(out, "空间定植模拟中（逐壳代谢求解 + 反应-扩散-趋化）…");
  try {
    const src = $("spatSrc").value;
    const snap = (window.VC_SNAPSHOT_ROOT || "") ? { snapshot: { dump: "spatial" } } : undefined;   // 见 runTumor 同款契约
    if (snap) await _verdict();
    if (_snapOn()) {
      // 标定源两场(shoulder/maze)各有地板 dump;梯度公式在模型内按 dump 的 k/mu 重放(parity 门钉死)
      const data = await _tmLoad();
      const d = window.TUMOR_MODEL.spatial(data, {
        chi: _gfl("cp-chi", 0.42, 0, 3), clear: _gfl("cp-clear", 0.55, 0, 1), src });
      if (seq !== _spatSeq) return;
      _renderSpatial(d);
      out.insertAdjacentHTML("beforeend", TM_ENGINE_NOTE);
    } else {
      const d = await api(`/sal/api/spatial?chi=${$("cp-chi").value}&clear=${$("cp-clear").value}&src=${src}`, snap);
      if (seq !== _spatSeq) return;
      _renderSpatial(d);
    }
    _outDone(out);
  } catch (e) {
    if (seq !== _spatSeq) return;
    _outDone(out); _outNote(out, _errMsg(e), true);
  } finally { $("spatBtn").disabled = false; }
}
function _renderSpatial(d) {
    const sh = d.shells, N = d.n_shells, W = 560, H = 240, L = 46, R = 18, T = 14, B = 42;
    const bx = (i) => L + (i / (N - 1)) * (W - L - R);
    const ny = (v) => (H - B) - v * (H - T - B);
    const prof = (vals, mx, col, w) => { const m = mx || Math.max(...vals) || 1; let p = "";
      vals.forEach((v, i) => { p += (i ? "L" : "M") + bx(i).toFixed(1) + " " + ny(v / m).toFixed(1) + " "; });
      return `<path d="${p}" fill="none" stroke="${col}" stroke-width="${w}"/>`; };
    const bfin = d.frames[d.frames.length - 1].B;
    const ax = _axes(W, H, L, R, T, B, [{f: 0, l: "0"}, {f: .5, l: ((N - 1) / 2).toFixed(0)}, {f: 1, l: String(N - 1)}],
      [{f: 0, l: "0"}, {f: .5, l: "0.5"}, {f: 1, l: "1"}], "壳层（0＝边缘 → 坏死核）", "归一化值");
    const svg = `<svg width="${W}" height="${H}" style="max-width:100%;background:#fff;border:1px solid var(--border);border-radius:8px">${ax}${prof(sh.map((s) => s.o2), null, "#3a7ca5", 2)}${prof(sh.map((s) => s.flow), 1, "#aeb9c4", 2)}${prof(sh.map((s) => s.fnr), 1, "#c0392b", 2.4)}${prof(bfin, null, "#2a7f62", 3)}</svg>`;
    $("spatOut").innerHTML = `
      <div style="font-size:.93rem;line-height:1.7"><b>核 : 边缘 定植选择性 = ${d.core_rim_ratio} : 1</b> · <b style="color:var(--accent)">${Math.round(d.final_core_frac * 100)}%</b> 的菌在缺氧核
        <span class="note">｜被动滞留核占比 ${d.mechanism.passive_trap_core_frac}（血流停滞滞留——物理普适,不识瘤也发生） vs 缺氧门控 ${d.mechanism.o2_gated_core_frac}（叠加 FNR 缺氧门后——高出部分即 T3SS/黏附带来的瘤核特异定植）</span><br>
        <span class="note">O₂ 梯度标定: k=<b>${d.calib.k}</b>（数据钉定,手设 ${d.calib.k_hand}）· ${esc(d.calib.method)}</span></div>
      ${svg}
      <div class="note"><span style="color:#3a7ca5">━</span> O₂　<span style="color:#aeb9c4">━</span> 血流　<span style="color:#c0392b">━</span> FNR/T3SS　<span style="color:#2a7f62">━</span> 菌分布（各归一化到自身最大值）</div>
      <div class="note">${esc(d.calib.note)}</div>`;
    $("spatAnim").innerHTML = _spatStatic(d);
}
/* 环面板绘制器: 每层壳 = 一条 annulus 描边环(fill 会把外层壳画成实心盘), alpha ∝ 菌密度/max */
function _spatRing(cx, cy, R0, Bary, mx, N) {
  const w = R0 / N;
  let s = "";
  for (let r = 0; r < N; r++) {
    const rad = R0 - r * w + w / 2, a = Math.max(0.05, (Bary[r] / mx) * 0.92);
    s += `<circle cx="${cx.toFixed(1)}" cy="${cy}" r="${rad.toFixed(1)}" fill="none" stroke="rgba(42,127,98,${a.toFixed(3)})" stroke-width="${(w - 0.3).toFixed(2)}"/>`;
  }
  return s;
}
function _spatStatic(d) {
  const N = d.n_shells, frames = d.frames, sh = d.shells;
  const coreOf = (Bary) => Math.round(100 * (Bary.slice(N >> 1).reduce((a, b) => a + b, 0) / (Bary.reduce((a, b) => a + b, 0) || 1e-9)));
  const totOf = (Bary) => Bary.reduce((a, b) => a + b, 0);
  // ① 4 帧小倍数(各帧独立归一——免疫清除使总菌大幅衰减,共享绝对色标会把后几帧压成近白;
  //    信号在「分布迁移波」: 峰值壳层 t1 在中带 → t3 移到核,总量叙事由核内%与下方曲线承担)
  const PW = 104, PH = 146, R0 = 42, GAP = 12, LG = 28;   // LG=左注记栏:血管缘标签自备空间,不再挤在帧 1 环面板之间
  let multi = "";
  frames.forEach((f, i) => {
    const x0 = LG + i * (PW + GAP), cx = x0 + PW / 2, cy = 66;
    multi += _spatRing(cx, cy, R0, f.B, Math.max(...f.B) || 1, N);
    multi += `<circle cx="${cx}" cy="${cy}" r="${R0 + 2}" fill="none" stroke="#c9d2cc" stroke-width="0.8"/>`;
    multi += `<text x="${cx}" y="${cy - R0 - 6}" text-anchor="middle" font-size="9" font-weight="600" fill="#4a5563">${esc(f.tag)} · t=${f.t}</text>`;
    multi += `<text x="${cx}" y="${cy + R0 + 15}" text-anchor="middle" font-size="9" fill="${i === frames.length - 1 ? "#a35242" : "#6d7873"}" font-weight="${i === frames.length - 1 ? 700 : 400}">核内 ${coreOf(f.B)}%</text>`;
    multi += `<text x="${cx}" y="${cy + R0 + 26}" text-anchor="middle" font-size="7.5" fill="#6d7873">总菌 ${totOf(f.B).toFixed(2)}</text>`;
    if (i === 0) {
      // 血管缘标注放左注记栏+短线指环缘:原位(环 1 右侧)三字 7.5px 与邻帧环面板贴边
      multi += `<text x="2" y="${cy + 3}" font-size="7.5" fill="#6d7873">血管缘</text>`;
      multi += `<line x1="25.5" y1="${cy}" x2="${cx - R0 - 3}" y2="${cy}" stroke="#9aa4b2" stroke-width="0.7"/>`;
      multi += `<text x="${cx - 2}" y="${cy + 3}" text-anchor="middle" font-size="7.5" fill="#2a7f62" font-weight="700">核</text>`;
    }
  });
  const multiW = LG + frames.length * PW + (frames.length - 1) * GAP + 34;
  const svgMulti = `<svg width="${multiW}" height="${PH}" viewBox="0 0 ${multiW} ${PH}" style="max-width:100%;background:#fff;border:1px solid var(--border);border-radius:8px"><defs><linearGradient id="spatGreen" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="rgba(42,127,98,0.05)"/><stop offset="1" stop-color="rgba(42,127,98,0.92)"/></linearGradient></defs>${multi}<rect x="${multiW - 26}" y="30" width="10" height="72" rx="2" fill="url(#spatGreen)" stroke="#e3e7ea" stroke-width="0.6"/><text x="${multiW - 30}" y="26" font-size="7.5" fill="#6d7873" text-anchor="end">相对密度</text><text x="${multiW - 30}" y="108" font-size="7.5" fill="#6d7873" text-anchor="end">0→各帧max</text></svg>`;
  // ② 核内占比时程(selectivity 每步实算)
  const sel = d.selectivity || [];
  const CW = 330, CH = 118, CL = 30, CR = 8, CT = 12, CB = 26;
  const sx = (t) => CL + (t / ((sel[sel.length - 1] || {}).t || 1)) * (CW - CL - CR);
  const sy = (v) => (CH - CB) - v * (CH - CT - CB);
  let curve = "", area = `M${sx(sel[0] ? sel[0].t : 0)} ${sy(0)} `;
  sel.forEach((p, i) => { curve += (i ? "L" : "M") + sx(p.t).toFixed(1) + " " + sy(p.core_frac).toFixed(1) + " "; });
  sel.forEach((p) => { area += "L" + sx(p.t).toFixed(1) + " " + sy(p.core_frac).toFixed(1) + " "; });
  area += `L${sx(sel[sel.length - 1] ? sel[sel.length - 1].t : 0)} ${sy(0)} Z`;
  const svgCurve = `<svg width="${CW}" height="${CH}" viewBox="0 0 ${CW} ${CH}" style="max-width:100%;background:#fff;border:1px solid var(--border);border-radius:8px">` +
    [0, .5, 1].map((v) => `<line x1="${CL}" y1="${sy(v).toFixed(1)}" x2="${CW - CR}" y2="${sy(v).toFixed(1)}" stroke="#eef0f2"/>` +
      `<text x="${CL - 3}" y="${(sy(v) + 3).toFixed(1)}" text-anchor="end" font-size="7.5" fill="#55606e">${v * 100}%</text>`).join("") +
    `<path d="${area}" fill="rgba(42,127,98,0.12)"/><path d="${curve}" fill="none" stroke="#2a7f62" stroke-width="2"/>` +
    `<text x="${sx(sel[sel.length - 1].t) - 2}" y="${(sy(sel[sel.length - 1].core_frac) - 4).toFixed(1)}" text-anchor="end" font-size="8.5" font-weight="700" fill="#a35242">${Math.round(sel[sel.length - 1].core_frac * 100)}%</text>` +
    `<text x="${CL}" y="${CH - 8}" font-size="7.5" fill="#55606e">t = 0</text><text x="${CW - CR}" y="${CH - 8}" text-anchor="end" font-size="7.5" fill="#55606e">模拟时长 (h)</text>` +
    `<text x="${(CL + CW - CR) / 2}" y="${CH - 8}" text-anchor="middle" font-size="7.5" fill="#55606e">菌注入后 → 定植核心</text></svg>`;
  // ③ 机制对比: 被动滞留(普适) vs 缺氧门控(选择) — shells.retention×fnr 前端派生
  const passive = sh.map((s) => s.retention), gated = sh.map((s) => s.retention * s.fnr);
  const mm = Math.max(...passive, ...gated) || 1;
  const BW = 330, BH = 92, BL = 96, BTop = 16, segW = (BW - BL - 40) / N;
  const shellCol = (r) => { const u = r / (N - 1); return `rgba(42,127,98,${(0.25 + 0.65 * u).toFixed(2)})`; };  // 浅=边缘 深=核
  const bar = (vals, y) => vals.map((v, r) =>
    `<rect x="${(BL + r * segW).toFixed(1)}" y="${y}" width="${(segW + 0.4).toFixed(1)}" height="16" fill="${shellCol(r)}" opacity="${(0.25 + 0.75 * (v / mm)).toFixed(2)}" stroke="#fff" stroke-width="0.4"><title>壳 ${r}${r >= N / 2 ? "（核半区）" : ""} · 值 ${v.toFixed(2)}</title></rect>`).join("") +
    `<line x1="${(BL + (N / 2) * segW).toFixed(1)}" y1="${y - 3}" x2="${(BL + (N / 2) * segW).toFixed(1)}" y2="${y + 19}" stroke="#4a5550" stroke-width="0.8" stroke-dasharray="2.5 2"/>`;
  const svgMech = `<svg width="${BW}" height="${BH}" viewBox="0 0 ${BW} ${BH}" style="max-width:100%;background:#fff;border:1px solid var(--border);border-radius:8px">` +
    `<text x="${BL - 6}" y="${BTop + 12}" text-anchor="end" font-size="8.5" fill="#4a5563">被动滞留<tspan font-size="7" fill="#6d7873">(普适)</tspan></text>` +
    bar(passive, BTop) +
    `<text x="${BL + N * segW + 6}" y="${BTop + 12}" font-size="8.5" font-weight="700" fill="#6d7873">核 ${Math.round(d.mechanism.passive_trap_core_frac * 100)}%</text>` +
    `<text x="${BL - 6}" y="${BTop + 46}" text-anchor="end" font-size="8.5" fill="#4a5563">缺氧门控<tspan font-size="7" fill="#6d7873">(选择)</tspan></text>` +
    bar(gated, BTop + 34) +
    `<text x="${BL + N * segW + 6}" y="${BTop + 46}" font-size="8.5" font-weight="700" fill="#a35242">核 ${Math.round(d.mechanism.o2_gated_core_frac * 100)}%</text>` +
    `<text x="${BL}" y="${BH - 6}" font-size="7.5" fill="#55606e">左＝血管缘</text>` +
    `<text x="${BL + N * segW}" y="${BH - 6}" text-anchor="end" font-size="7.5" fill="#55606e">右＝坏死核（虚线=核半区分界）</text></svg>`;
  return `<div style="display:flex;gap:14px;flex-wrap:wrap;margin-top:10px;align-items:flex-start">
    <div style="flex:0 0 auto">
      <div class="note" style="margin-bottom:4px">肿瘤切面时程 · 外缘→核 · 绿=相对菌密度（各帧独立归一；峰值暗环随时间向核迁移）</div>
      ${svgMulti}
    </div>
    <div style="flex:1;min-width:300px;display:flex;flex-direction:column;gap:8px">
      <div><div class="note" style="margin-bottom:4px">核内占比时程（每步实算）</div>${svgCurve}</div>
      <div><div class="note" style="margin-bottom:4px">为什么聚在瘤核——被动滞留不选瘤，缺氧门控才选</div>${svgMech}</div>
    </div>
  </div>`;
}
/* ── T-d 真实血管: O₂ 场取一次, FNR 门叠加纯前端算 — 滑块零请求, hover 探针 ──
   W14: 增「生长率 μ」通道 = STM GEM 逐像素解(后端随 O₂ 场一次带回, 4 轴响应面查表)
   —— 真实成像几何 × 基因组尺度代谢的二维预测场; 通道切换/滑块重染全在前端 */
let _vesselWhich = "shoulder";
let _vChan = "o2";                                                   // "o2" | "mu"
const _VESSEL = {};
function _fnrOf(o2, o2k) { return 1 / (1 + Math.pow(o2 / o2k, 3)); }
async function runVessel(which) {
  which = which || _vesselWhich; _vesselWhich = which;
  document.querySelectorAll(".cp-vesselchip").forEach((c) => c.classList.toggle("on", c.dataset.v === which));
  if ($("spatSrc")) $("spatSrc").value = which;                        // ⑧b 梯度标定源跟随 ⑧c 视图
  if ((window.VC_SNAPSHOT_ROOT || "") && !_VESSEL[which]) await _verdict();   // 判决落定才允许 shoulder-only 守卫分支(pending 误判 false 会让 maze 拿到 shoulder 地板)
  try {
    if (!_VESSEL[which]) {
      // 快照态只预计算了 shoulder 场(dump 即路由默认参数);maze 无 dump,不冒充 shoulder 数据。
      if (_snapOn() && which !== "shoulder") {
        $("vesselOut").innerHTML = `<div class="note">静态快照仅预计算了 shoulder 血管场——maze 场需实时服务。</div>`;
        return;
      }
      $("vesselOut").innerHTML = '<span class="note">取真实 O₂ 场（首次/切换结构时一次）…</span>';
      _VESSEL[which] = await api(`/sal/api/realvessel?which=${encodeURIComponent(which)}&o2k=0.08&fnrthr=0.5`,
        (window.VC_SNAPSHOT_ROOT || "") ? { snapshot: { dump: "realvessel" } } : undefined);
    }
    _renderVessel();
  } catch (e) { $("vesselOut").innerHTML = `<div class="err">${esc(_errMsg(e))}</div>`; }
}
/* 快照态全分辨率 PNG = 随站静态副本(导出器从快照地板拷入页面旁 img/;漏斗只服务 JSON,
 * 无二进制通道)。文件名穷举而非拼接——导出媒体门按字面量核存在,四态各自可核。
 * 只预计算了默认参数(o2k=0.08 / fnrthr=0.5):滑块拨过无对应图 → null,链接位给诚实句。 */
const _VESSEL_PNGS = {
  shoulder_o2: "img/vesselimg.png",
  shoulder_mu: "img/vesselimg_mu.png",
  maze_o2: "img/vesselimg_maze.png",
  maze_mu: "img/vesselimg_maze_mu.png",
};
function _vesselPngPath() {
  if (Math.abs(+$("cp-o2k").value - 0.08) > 1e-9 || Math.abs(+$("cp-fnrthr").value - 0.5) > 1e-9) return null;
  return _VESSEL_PNGS[_vesselWhich + "_" + _vChan] || null;
}
const _V_PNG_LIVE = ' · <a href="#" id="vPng">导出当前通道全分辨率 PNG</a>';       // live 态 = 后端按原始场逐像素重渲,确为全分辨率
const _V_PNG_CANVAS = ' · <a href="#" id="vPng">导出当前通道画布分辨率 PNG</a>';   // 快照偏离参数态 = 可见画布即时导出(页面显示尺寸),如实标注不冒充全分辨率
/* 读图锚一句(两通道共用): 底图是实测/预计算场不随参数动,滑块回应只在门与等值线——
 * 「拖了滑块像素不动」的误读根源即此,显式写出。 */
const _LEGEND_BASE = '<span style="flex-basis:100%">底图为实测 O₂/μ 场，不随参数变化；参数只移动缺氧门（高亮区）与等值线。</span>';
function _vPngHtml() {
  if (!_snapOn()) return _V_PNG_LIVE;
  const p = _vesselPngPath();   // 默认参数态仍指随站全分辨率静态副本(最高清)
  return p ? ` · <a href="${p}" download>导出当前通道全分辨率 PNG</a>`
           : _V_PNG_CANVAS;     // 参数偏离:画布即时导出(原「仅默认图」死端退役)
}
function _renderVessel() {
  const d = _VESSEL[_vesselWhich]; if (!d) return;
  const o2k = +$("cp-o2k").value, thr = +$("cp-fnrthr").value, rows = d.rows, cols = d.cols;
  const off = document.createElement("canvas"); off.width = cols; off.height = rows;
  const octx = off.getContext("2d"), im = octx.createImageData(cols, rows);
  const mu = d.mu_field, mum = d.mu_meta || {};
  if (_vChan === "mu" && !mu) _vChan = "o2";                         // 表面表无 o2 轴 → 回退
  const muMax = mum.mu_max || Math.max(...[].concat(...(mu || [[1]]))) || 1;
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    const o = d.o2_field[i][j], f = _fnrOf(o, o2k), k = (i * cols + j) * 4;
    let r, g, b;
    if (_vChan === "mu") {
      // μ 底图: 顺序绿(0=近白·不长 → 1=深绿·有氧呼吸平台)
      const u = Math.max(0, Math.min(1, mu[i][j] / muMax));
      r = 247 + u * (22 - 247); g = 250 + u * (84 - 250); b = 248 + u * (62 - 248);
    } else {
      // O₂ 底图: 顺序蓝(0=深蓝·缺氧 → 1=近白·灌注)
      // （旧版 RdBu 饱和红绿对红绿色盲不友好且刺眼,已退役;等值线原深绿 #0e4a30 在 tritan 下贴蓝底,CVD 批换 #1e2d3a）
      if (o < 0.5) { const u = o / 0.5; r = 31 + u * 96; g = 78 + u * 100; b = 121 + u * 91; }
      else { const u = (o - 0.5) / 0.5; r = 127 + u * 115; g = 178 + u * 68; b = 212 + u * 34; }
    }
    // FNR 门语言两通道同款(底图为实测/预计算场,不随参数变化,滑块只动门与等值线):
    // 门开区保持全色(O₂ 通道再叠绿罩,0.42f→0.30+0.22f 加强);门关区统一降饱和+明显压暗退后。
    // 压暗系数 0.82→0.55:μ 通道门关区恰是低 μ 近白像素,0.82 时门界内外差 <20/通道——
    // 只拨阈值的滑块改动几乎看不出像素在动;0.55 后门界翻转处两侧差 ≥60/通道,
    // 阈值/开启度滑块一动,翻转带清晰可见(O₂ 通道门界对比同款加强)。
    if (f > thr) {
      if (_vChan === "o2") { const alpha = 0.30 + 0.22 * f;
        r = r * (1 - alpha) + 34 * alpha; g = g * (1 - alpha) + 139 * alpha; b = b * (1 - alpha) + 87 * alpha; }
    } else {
      const gy = 0.299 * r + 0.587 * g + 0.114 * b;
      r = (gy + (r - gy) * 0.45) * 0.55; g = (gy + (g - gy) * 0.45) * 0.55; b = (gy + (b - gy) * 0.45) * 0.55;
    }
    // 阈值等值线: 与右/下邻元穿越阈值 → 该元中性深蓝灰(放大后成界线;两通道同款)
    if ((j + 1 < cols && (f - thr) * (_fnrOf(d.o2_field[i][j + 1], o2k) - thr) < 0) ||
        (i + 1 < rows && (f - thr) * (_fnrOf(d.o2_field[i + 1][j], o2k) - thr) < 0)) {
      r = 30; g = 45; b = 58; }
    im.data[k] = r; im.data[k + 1] = g; im.data[k + 2] = b; im.data[k + 3] = 255;
  }
  octx.putImageData(im, 0, 0);
  let W = 520, H = Math.round((W * rows) / cols);
  if (H > 400) { H = 400; W = Math.round((H * cols) / rows); }         // 高图限幅,保持纵横比
  const muDis = !mu, muTip = muDis ? 'title="表面表未含 O₂ 轴,需重建 tumor_bac_surface.npz"' : "";
  $("vesselOut").innerHTML = `
    <div style="font-size:.93rem"><b>真实瘤血管 O₂ 场 · ${esc(_vesselWhich)}</b>
      <span class="note">｜缺氧(O₂&lt;0.2,≈38 µM) <b>${Math.round((d.hypoxic_frac || 0) * 100)}%</b> · 零流滞留血管边 <b>${d.retention_edges || 0}/${d.n_edges || 0}（${Math.round((d.retention_frac || 0) * 100)}%）</b> · FNR 翻开 <b id="vFnPct">—</b>(门中点 K=${o2k.toFixed(2)},≈${Math.round(o2k * 190)} µM——两阈值口径不同,FNR 区是其严格子集)</span></div>
    <div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap">
      <button class="cp-btn ghost cp-vchan ${_vChan === "o2" ? "on" : ""}" data-c="o2" style="padding:3px 10px">O₂ 场 × FNR 门</button>
      <button class="cp-btn ghost cp-vchan ${_vChan === "mu" ? "on" : ""}" data-c="mu" style="padding:3px 10px" ${muTip}>生长率 μ（GEM 逐像素解）</button>
    </div>
    <canvas id="vCv" width="${W}" height="${H}" style="max-width:100%;border-radius:8px;border:1px solid var(--border);margin-top:8px;cursor:crosshair"></canvas>
    <div style="display:flex;align-items:center;gap:8px;margin-top:6px;font-size:.72rem;color:var(--text-2);flex-wrap:wrap">
      ${_vChan === "mu"
        ? `<span>μ 低（无氧发酵 ${mum.mu_anoxic != null ? mum.mu_anoxic.toFixed(2) : "—"} /h）</span><span style="width:130px;height:10px;border-radius:4px;border:1px solid var(--border);background:linear-gradient(90deg,rgb(247,250,248),rgb(22,84,62))"></span><span>高（有氧呼吸 ${mum.mu_max != null ? mum.mu_max.toFixed(2) : "—"} /h）</span>
           <span style="display:inline-flex;align-items:center;gap:4px"><span style="width:13px;height:2.4px;background:#1e2d3a"></span>FNR/T3SS 激活阈值等值线</span>
           <span style="flex-basis:100%">μ = STM 基因组尺度代谢模型逐像素解：O₂ 取真实场，营养全场均匀（无逐像素营养测量——诚实缺口）；兼性厌氧的生长动态范围负责图式。方向性预测，需湿验证。</span>`
        : `<span>O₂ 低</span><span style="width:130px;height:10px;border-radius:4px;border:1px solid var(--border);background:linear-gradient(90deg,rgb(31,78,121),rgb(127,178,212),rgb(242,246,246))"></span><span>高（灌注良好）</span>
           <span style="display:inline-flex;align-items:center;gap:4px"><span style="width:13px;height:13px;border-radius:3px;background:rgba(34,139,87,.5)"></span>FNR 激活（菌选择性定植）</span>
           <span style="display:inline-flex;align-items:center;gap:4px"><span style="width:13px;height:2.4px;background:#1e2d3a"></span>激活阈值等值线</span>
           <span style="flex-basis:100%">单位：O₂ 值 = 空气饱和度归一（1.0 ≈ 190 µM 溶氧 @37°C；换算 1% O₂(气相) ≈ 0.048 空气饱和 ≈ 9 µM）；肿瘤低氧区 1–2% O₂(气相) ≈ 0.05–0.095 空气饱和 ≈ 9–18 µM。FNR 文献锚：O₂ 使 [4Fe-4S] 簇失活的二级速率 k₁ ≈ 250 M⁻¹s⁻¹（空气饱和下活性半衰期 ~15 s），体内 FNR 开关区间 = 0–10% 空气饱和——默认 K = 0.08（≈15 µM）取区间偏上段（靠关闭端一侧），滑块仍为剂量参数。</span>`}
      ${_LEGEND_BASE}
    </div>
    <div class="note" id="vProbe">悬停查看局部数值${_vPngHtml()}</div>`;
  document.querySelectorAll(".cp-vchan").forEach((c) => c.onclick = () => { _vChan = c.dataset.c; _renderVessel(); });
  const cv = $("vCv"), ctx = cv.getContext("2d");
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
  ctx.drawImage(off, 0, 0, W, H);
  let on = 0; for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) if (_fnrOf(d.o2_field[i][j], o2k) > thr) on++;
  const fnrPct = Math.round((100 * on) / (rows * cols)) + "%";
  $("vFnPct").textContent = fnrPct;
  const fnOn = $("cp-fnr-on"); if (fnOn) fnOn.textContent = fnrPct;   // 滑块行同步一枚(拖动即读,不等整块重绘)
  cv.onmousemove = (ev) => { const rc = cv.getBoundingClientRect();
    const j = Math.floor(((ev.clientX - rc.left) / rc.width) * cols), i = Math.floor(((ev.clientY - rc.top) / rc.height) * rows);
    if (i < 0 || j < 0 || i >= rows || j >= cols) return;
    const o = d.o2_field[i][j], f = _fnrOf(o, o2k);
    const muSeg = _vChan === "mu" && mu ? ` · μ = <b>${mu[i][j].toFixed(3)}</b> /h` : "";
    $("vProbe").innerHTML = `位置 [${i},${j}] · O₂ = <b>${o.toFixed(2)}</b> · FNR = <b>${f.toFixed(2)}</b> ${f > thr ? "● T3SS 翻开（定植）" : "○ 静默（免疫清除区）"}${muSeg}${_vPngHtml()}`; };
  // 导出走事件委托挂容器(vProbe)上:mousemove 重写 innerHTML 会换掉 <a>,直挂其上的 onclick 一次悬停后就随旧节点销毁(导出静默失效);
  // onclick 属性赋值幂等,重渲染不会叠加监听。快照默认参数态链接直指随站静态副本 → 浏览器原生处理,不过漏斗。
  $("vProbe").onclick = (ev) => {
    const a = ev.target && ev.target.closest && ev.target.closest("#vPng");
    if (!a) return;
    const probe = $("vProbe");
    if (_snapOn() && a.getAttribute("href") !== "#") return;            // 随站静态副本:原生下载,不过 JS
    ev.preventDefault();
    const fail = (m) => { probe.innerHTML = `<span class="err">导出失败：${esc(m)}</span>`; };
    const handoff = (url) => {                                          // 下载启动后回收 object URL
      const el2 = document.createElement("a"); el2.href = url;
      el2.download = `vessel_${_vesselWhich}_${_vChan}_o2k${o2k}_thr${thr}.png`; el2.click();
      setTimeout(() => URL.revokeObjectURL(url), 3000);
      probe.innerHTML = `悬停查看局部数值${_vPngHtml()}`;
    };
    probe.innerHTML = '<span class="note">正在导出 PNG…</span>';
    if (_snapOn()) {                       // 快照态画布导出:toBlob 当前帧,任意滑块组合可用
      cv.toBlob((blob) => {
        if (!blob) { fail("浏览器未返回图像"); return; }
        handoff(URL.createObjectURL(blob));
      }, "image/png");
      return;
    }
    (async () => { try {                  // live:全分辨率后端渲染(旧版空 catch 静默吞错,已补失败面)
      const r = await window.CMCORE.apiFetch(`/sal/api/vesselimg?which=${_vesselWhich}&o2k=${o2k}&fnrthr=${thr}&chan=${_vChan}`, { headers: { "X-Auth-Token": AUTH_TOKEN } });
      if (!r.ok) throw new Error("HTTP " + r.status);
      handoff(URL.createObjectURL(await r.blob()));
    } catch (e) { fail(_errMsg(e)); } })();
  };
}

/* ══════════════════════════════════════════════════════════════
   ⑧ 药物靶点 — 必需基因 × ESM 序列佐证 × 已知药物
   （逐药演示的「抗生素」子块已按需求下线——药物靶点三条线索保留;
     /sal/api/antibiotic 端点仍在,只是不再有 UI 入口）
   ══════════════════════════════════════════════════════════════ */
async function runTargets() {
  $("tgtBtn").disabled = true;
  $("tgtStatus").textContent = "全基因组敲除扫描 + 胞内压力态批量扫描中（首次约 3 s）…";
  try {
    const d = await api("/sal/api/drugtargets");
    const cls = (c) => c === "内外皆必需" ? "var(--warn)" : c === "无碍" ? "#6d7873" : "#7c3aed";
    const rows = (d.top || []).map((x) =>
      `<tr><td><b>${esc(x.gene)}</b></td><td class="num">${fmt(x.ko_growth, 2)}</td>
       <td class="num">${x.esm_prob != null ? fmt(x.esm_prob, 2) : "—"}</td>
       <td class="num">${fmt(x.scv_ratio, 2)}</td>
       <td><span style="color:${cls(x.env_class)};font-size:.78rem">${esc(x.env_class || "—")}</span></td>
       <td>${x.known_drug ? _tierChip(x.drug_tier) + esc(x.known_drug) : '<span style="color:var(--warn)">新靶候选</span>'}</td></tr>`).join("");
    const scv = d.scv || {};
    let scvHtml = "";
    if (scv.families) {
      const famRows = Object.entries(scv.families).flatMap(([fam, lst]) => {
        const hits = lst.filter((x) => x.verdict !== "无碍");
        return hits.length ? [`<tr><td rowspan="${hits.length}">${esc(fam)}</td>
          <td><b>${esc(hits[0].gene)}</b></td><td class="num">${fmt(hits[0].rich_ratio, 2)}</td>
          <td class="num">${fmt(hits[0].scv_ratio, 2)}</td><td>${esc(hits[0].verdict)}</td></tr>`,
          ...hits.slice(1).map((x) => `<tr><td><b>${esc(x.gene)}</b></td><td class="num">${fmt(x.rich_ratio, 2)}</td>
          <td class="num">${fmt(x.scv_ratio, 2)}</td><td>${esc(x.verdict)}</td></tr>`)]
          : [`<tr><td>${esc(fam)}</td><td colspan="4" style="color:var(--text-3)">全部无碍（${lst.length} 基因实测）</td></tr>`];
      });
      scvHtml = `
      <details style="margin-top:8px"><summary style="cursor:pointer;font-size:.8rem;color:var(--text-2);user-select:none">
        胞内压力态靶点族（${esc(scv.medium)} · WT μ=${fmt(scv.wt, 3)} · ${scv.n_scv_essential} 个胞内特异必需）</summary>
        <table style="margin-top:5px"><tr><th>靶族</th><th>基因</th><th class="num">rich 残存</th><th class="num">SCV 残存</th><th>判读</th></tr>${famRows.join("")}</table>
        <div class="note" style="margin-top:5px">${esc(scv.note)}</div></details>`;
    }
    $("tgtOut").innerHTML = `
      <div class="nums"><span class="n">模型判必需（候选靶点）<b>${d.n_essential}</b></span></div>
      <table><tr><th>基因</th><th class="num">KO 生长</th><th class="num">ESM p</th><th class="num" title="M9_SCV 胞内压力态下 KO/WT 残存比">SCV 残存</th><th>胞内判读</th><th>已知药/新靶</th></tr>${rows}</table>
      ${scvHtml}
      <div class="note">${esc(d.note)}</div>
      ${_honestyBox(d.honesty)}`;
  } catch (e) { $("tgtOut").innerHTML = `<div class="err">${esc(_errMsg(e))}</div>`; }
  finally { $("tgtBtn").disabled = false; $("tgtStatus").textContent = ""; }
}

/* ══════════════════════════════════════════════════════════════
   W5 ⑨ 闭环 — 主动学习 × traDIS 互验
   ══════════════════════════════════════════════════════════════ */
async function runPrio() {
  $("prioBtn").disabled = true;
  $("loopStatus").textContent = "排序中（代谢模型 × 序列探针交叉打分，冷启动首次约 30 s）…";
  try {
    const d = await api("/sal/api/prioritize");
    const rows = (d.top || []).map((x) =>
      `<tr><td><b>${esc(x.gene)}</b></td><td>${x.robust ? '<span style="color:var(--warn)">稳健分歧</span>' : esc(x.category)}</td><td class="num">${fmt(x.gem_min, 2)} / ${fmt(x.gem_rich, 2)}</td><td class="num">${fmt(x.esm_prob, 2)}</td><td class="num">${x.eig != null ? fmt(x.eig, 2) : "—"}</td><td>${x.tnseq ? esc(x.tnseq) : "未测"}</td><td class="num">${fmt(x.score, 2)}</td></tr>`).join("");
    $("prioOut").innerHTML = `
      <div class="nums">
        <span class="n">已打分代谢基因<b>${d.n_scored}</b></span>
        <span class="n">跨模块分歧<b>${d.n_disagreement}</b></span>
        <span class="n">稳健分歧<b>${d.n_robust}</b></span>
        <span class="n">traDIS 已测<b>${d.n_tnseq_annotated}</b></span>
      </div>
      <table><tr><th>基因</th><th>类别</th><th class="num" title="GEM 最小培养基/丰富培养基单敲生长">GEM 最小/丰富</th><th class="num">ESM p</th><th class="num" title="SalFit 必需头 5 折集成方差(近似后验不确定性),折间分歧大=模型真不确定">EIG</th><th>traDIS</th><th class="num">score</th></tr>${rows}</table>
      <div class="note">${esc(d.note)}</div>
      ${_honestyBox(d.honesty)}`;
  } catch (e) { $("prioOut").innerHTML = `<div class="err">${esc(_errMsg(e))}</div>`; }
  finally { $("prioBtn").disabled = false; $("loopStatus").textContent = ""; }
}
async function runTnseq() {
  $("tnBtn").disabled = true;
  $("loopStatus").textContent = "条件必需 × 体内定植/富培筛查互验中（约 5 s）…";
  try {
    const d = await api("/sal/api/tnseq");
    if (!d.available) { $("tnOut").innerHTML = `<div class="note">${esc(d.how_to_build)}</div>`; return; }
    const bk = Object.entries(d.buckets).map(([k, b]) =>
      `<tr><td>${esc(b.zh)}</td><td class="num">${b.n}</td><td class="num">${b.measured}</td>
       <td class="num"><b>${b.att_rate != null ? pct(b.att_rate) : "—"}</b></td><td class="num">${b.fold_vs_noness != null ? "×" + b.fold_vs_noness : "—"}</td></tr>`).join("");
    const hits = (d.hits_att_all || []).slice(0, 10).map((h) =>
      `<tr><td><b>${esc(h.gene)}</b></td><td>${esc(h.class)}</td><td class="num">${h.min_fitness}</td><td>${esc((h.product || "").slice(0, 46))}</td></tr>`).join("");
    const h1 = (d.d_gem_core_live || []).map((h) => esc(h.gene)).join("、") || "—";
    const h2 = (d.d_host_only || []).map((h) => esc(h.gene)).join("、") || "—";
    const rc = d.rich14028 || {};
    let richHtml = "";
    if (rc.available) {
      const g = rc.gem_x_14028 || {}, v = rc.vs_deg1011 || {};
      const missG = (g.gem_miss || []).map((h) => esc(h.gene)).join("、") || "—";
      const overG = (g.gem_over || []).map((h) => esc(h.gene)).join("、") || "—";
      const nd = (v.es_not_deg || []).map((h) => esc(h.gene)).join("、") || "—";
      richHtml = `
      <div class="nums">
        <span class="n">14028 rich Tn-seq(自重分析) ES<b>${rc.n_es}</b>·GD<b>${rc.n_gd}</b></span>
        <span class="n">∩GEM rich 必需一致<b>${g.agree}</b>/${rc.n_es}（${g.es_agree_rate != null ? pct(g.es_agree_rate) : "—"}）</span>
        <span class="n">DEG1011 没收的 14028 必需<b>${v.es_not_deg_n}</b></span>
      </div>
      <details><summary>rich 维三方分歧（GEM × 14028 Tn-seq × DEG1011）</summary>
        <table><tr><th>方向</th><th class="num">n</th><th>基因</th></tr>
        <tr><td>14028 必需 · GEM rich 有旁路</td><td class="num">${g.gem_miss_n}</td><td>${missG}</td></tr>
        <tr><td>GEM 必需 · rich 绕过类（Tn-seq NE）</td><td class="num">${g.gem_over_n}</td><td>${overG}</td></tr>
        <tr><td>14028 必需 · DEG1011 屏没收（屏不全钉证）</td><td class="num">${v.es_not_deg_n}</td><td>${nd}</td></tr></table></details>
      <div class="note">${esc(rc.note)}</div>`;
    }
    const gc = d.glmvcd || {};
    let glmHtml = "";
    if (gc.available) {
      const fate = gc.orig_es_fate || {}, sat = gc.sat_of_ourside_by_origES_fate || {};
      const num = (x) => (x != null ? x : "—");
      glmHtml = `
      <div class="nums">
        <span class="n">原文表（doi:10.57745/GLMVCD）ES<b>${(gc.orig_counts || {}).ES ?? "—"}</b></span>
        <span class="n">按基因名匹配联接<b>${gc.n_joined_by_name ?? "—"}</b></span>
        <span class="n">本站 ES 与原文清单一致率<b>${gc.our_es_purity_vs_origES != null ? pct(gc.our_es_purity_vs_origES) : "—"}</b></span>
      </div>
      <details><summary>原文表 × 本站重分析 —「ES 253 vs 原文 495」量化对照</summary>
        <table><tr><th>原文 ES（联上 ${Object.values(fate).reduce((a, b) => a + b, 0)} 个）在本站的去向</th><th class="num">n</th><th class="num">本站侧饱和度</th></tr>
        <tr><td>仍 ES（干净空段保持）</td><td class="num">${fate.ES || 0}</td><td class="num">${num(sat.ES)}</td></tr>
        <tr><td>降级 GD（中部插入部分填补）</td><td class="num">${fate.GD || 0}</td><td class="num">${num(sat.GD)}</td></tr>
        <tr><td>降级 NE（重度填补）</td><td class="num">${fate.NE || 0}</td><td class="num">${num(sat.NE)}</td></tr></table>
        <div class="note">${esc(gc.join_note || "")}</div></details>
      <div class="note">${esc(gc.note)}</div>`;
    }
    $("tnOut").innerHTML = `
      <div class="nums">
        <span class="n">traDIS 基因(体内测过)<b>${d.n_tradis_genes}</b></span>
        <span class="n">∩GEM 已互验<b>${d.n_in_gem_measured}</b></span>
        <span class="n">宿主<b>${Object.values(d.hosts).map(esc).join("·")}</b></span>
      </div>
      <table><tr><th>GEM 必需性桶</th><th class="num">n</th><th class="num">体内已测</th><th class="num">体内衰减率</th><th class="num">vs 非必需</th></tr>${bk}</table>
      <details><summary>各宿主全衰减的基因 top（fitness=log2(输出/输入)，-15=零回收）</summary>
        <table><tr><th>基因</th><th>GEM 桶</th><th class="num">min fitness</th><th>产物</th></tr>${hits}</table></details>
      <div class="note">双向分歧 — <b>GEM 判必需而体内测不出衰减</b>（rich 绕过类）：${h1}；<b>代谢上无作用但体内显著衰减</b>（代谢模型外的宿主因子）：${h2}。</div>
      ${richHtml}
      ${glmHtml}
      <div class="note">${esc(d.note)}</div>
      ${_honestyBox(d.honesty)}`;
  } catch (e) { $("tnOut").innerHTML = `<div class="err">${esc(_errMsg(e))}</div>`; }
  finally { $("tnBtn").disabled = false; $("loopStatus").textContent = ""; }
}

/* ══════════════════════════════════════════════════════════════
   ⓪ YB1 O₂ 门控 — 静态学术图（低氧 <1%:定植增殖 / 有氧 >1%:迅速清除）
   双皿对比 = 载体平台资料「低氧:生长 · 有氧:完全调控」的定性结论;
   右栏定植门曲线 = 本页 ①② 的 FNR 缺氧门 1/(1+(O₂/K)³) 的定量形状。
   滑块联动 = 曲线游标 + 氧带指针（纯前端零请求,无定时器动画——
   旧版杆菌闪烁动画观感差,已退役;皿态本身是两种培养条件的终态对比）。
   ══════════════════════════════════════════════════════════════ */
const _YB1 = { K: 1.0, sx: 30, sw: 460, sy: 172, px: 306, py: 44, pw: 188, ph: 62 };
_YB1.zx = (v) => _YB1.sx + (Math.min(v, 9) / 9) * _YB1.sw;                 // 氧带坐标
_YB1.qx = (v) => _YB1.px + (Math.min(v, 9) / 9) * _YB1.pw;                 // 曲线横轴
_YB1.qy = (g) => _YB1.py + (1 - g) * _YB1.ph;                              // 曲线纵轴
_YB1.gate = (o) => 1 / (1 + Math.pow(o / _YB1.K, 3));                      // FNR 定植门
function _yb1ColonyDots(cx, cy, r, n, seed, alpha) {                       // 确定性伪随机菌落点(每次渲染一致)
  let s = (seed >>> 0) || 1;
  const rnd = () => (s = (s * 1103515245 + 12345) >>> 0) / 4294967296;
  let out = "";
  for (let i = 0; i < n; i++) {
    const a = rnd() * 2 * Math.PI, rr = Math.sqrt(rnd()) * r, cr = 1.1 + rnd() * 2.2;
    out += `<circle cx="${(cx + Math.cos(a) * rr).toFixed(1)}" cy="${(cy + Math.sin(a) * rr).toFixed(1)}"` +
      ` r="${cr.toFixed(1)}" fill="${["#a35242", "#b2604e", "#8f4335"][i % 3]}" opacity="${(alpha * (0.55 + rnd() * 0.4)).toFixed(2)}"/>`;
  }
  return out;
}
function initYb1Gate() {
  const host = $("yb1o2svg");
  if (!host || host.dataset.done) return;
  host.dataset.done = "1";
  const Z = _YB1;
  const dish = (cx) => `<circle cx="${cx}" cy="76" r="42" fill="#fdfdfb" stroke="#b9c6cf" stroke-width="2"/><circle cx="${cx}" cy="76" r="37" fill="none" stroke="#e7ebe7" stroke-width="1"/>`;
  // 定植门曲线(0→9% 步进采样)
  let curve = "";
  for (let o = 0; o <= 9.001; o += 0.15) curve += (curve ? "L" : "M") + Z.qx(o).toFixed(1) + " " + Z.qy(Z.gate(o)).toFixed(1) + " ";
  host.innerHTML = `<svg width="520" height="212" viewBox="0 0 520 212" style="max-width:100%;background:#fff;border:1px solid var(--border);border-radius:10px">
    <text x="78" y="15" text-anchor="middle" font-size="10" font-weight="700" fill="#2c2c2c">低氧培养 · &lt;1% O₂</text>
    <text x="196" y="15" text-anchor="middle" font-size="10" font-weight="700" fill="#2c2c2c">有氧培养 · &gt;1% O₂</text>
    ${dish(78)}${dish(196)}
    ${_yb1ColonyDots(78, 76, 33, 46, 7, 1)}
    ${_yb1ColonyDots(196, 76, 33, 4, 11, 0.22)}
    <circle cx="168" cy="96" r="3" fill="none" stroke="#c9d2cc" stroke-width="1.2"/><circle cx="226" cy="60" r="2.4" fill="none" stroke="#c9d2cc" stroke-width="1.2"/>
    <text x="78" y="132" text-anchor="middle" font-size="9.5" font-weight="700" fill="#a35242">定植 · 增殖</text>
    <text x="78" y="142" text-anchor="middle" font-size="7.5" fill="#6b6b6b">Colonization</text>
    <text x="196" y="132" text-anchor="middle" font-size="9.5" font-weight="700" fill="#2a7f62">迅速清除</text>
    <text x="196" y="142" text-anchor="middle" font-size="7.5" fill="#6b6b6b">Rapid clearance</text>
    <text x="${Z.px - 16}" y="26" font-size="9.5" font-weight="700" fill="#2c2c2c">定植门 − 环境氧曲线</text>
    <text x="${Z.px - 16}" y="37" font-size="7.5" fill="#6b6b6b">gate = 1/(1+(O₂/K)³) · FNR 型 O₂ 门近似(文献机制: asd 氧控电路)</text>
    <line x1="${Z.qx(0)}" y1="${Z.qy(0)}" x2="${Z.qx(9)}" y2="${Z.qy(0)}" stroke="#9aa4b2" stroke-width="1"/>
    <line x1="${Z.qx(0)}" y1="${Z.qy(0)}" x2="${Z.qx(0)}" y2="${Z.qy(1)}" stroke="#9aa4b2" stroke-width="1"/>
    <line x1="${Z.qx(0)}" y1="${Z.qy(0.5)}" x2="${Z.qx(9)}" y2="${Z.qy(0.5)}" stroke="#eef0f2" stroke-width="1"/>
    <line x1="${Z.qx(1)}" y1="${Z.qy(1)}" x2="${Z.qx(1)}" y2="${Z.qy(0)}" stroke="#c9a028" stroke-width="1" stroke-dasharray="3 3"/>
    <text x="${Z.qx(1) + 3}" y="${Z.qy(1) + 8}" font-size="7.5" fill="#8a6d1a">K ≈ 1% O₂ ≈ 9 µM(文献区间近似)</text>
    <path d="${curve}" fill="none" stroke="#a35242" stroke-width="2"/>
    <line id="yb1-cur-line" x1="0" y1="0" x2="0" y2="0" stroke="#a35242" stroke-width="0.8" stroke-dasharray="2 2" opacity="0.6"/>
    <circle id="yb1-cur-dot" cx="0" cy="0" r="3.2" fill="#a35242" stroke="#fff" stroke-width="1"/>
    <text x="${Z.qx(0)}" y="${Z.qy(0) + 11}" font-size="7.5" fill="#4a5563">0</text>
    <text x="${Z.qx(2)}" y="${Z.qy(0) + 11}" font-size="7.5" fill="#4a5563" text-anchor="middle">2</text>
    <text x="${Z.qx(9)}" y="${Z.qy(0) + 11}" font-size="7.5" fill="#4a5563" text-anchor="end">9 (% O₂·气相)</text>
    <text x="${Z.qx(0)}" y="${Z.qy(0) + 22}" font-size="6.3" fill="#6b6b6b">µM 溶氧副锚：2% ≈ 18 µM · 9% ≈ 81 µM · 21% O₂ = 空气饱和 ≈ 190 µM</text>
    <text x="${Z.qx(0) - 4}" y="${Z.qy(1) + 3}" font-size="7.5" fill="#4a5563" text-anchor="end">1</text>
    <text x="${Z.px - 16}" y="${Z.qy(0.5) + 3}" font-size="7.5" fill="#4a5563" text-anchor="end">0.5</text>
    <rect x="${Z.zx(0)}" y="${Z.sy}" width="${Z.zx(1) - Z.zx(0)}" height="12" fill="#c0392b" opacity="0.55"/>
    <rect x="${Z.zx(1)}" y="${Z.sy}" width="${Z.zx(2) - Z.zx(1)}" height="12" fill="#c9a028" opacity="0.35"/>
    <rect x="${Z.zx(2)}" y="${Z.sy}" width="${Z.zx(9) - Z.zx(2)}" height="12" fill="#2a7f62" opacity="0.45"/>
    <rect x="${Z.zx(0)}" y="${Z.sy}" width="${Z.sw}" height="12" fill="none" stroke="#9aa4b2" stroke-width="1"/>
    <text x="${Z.zx(0)}" y="${Z.sy + 26}" font-size="8" fill="#4a5563">0</text>
    <text x="${Z.zx(1)}" y="${Z.sy + 26}" font-size="8" fill="#8a3a2e" text-anchor="middle">1%</text>
    <text x="${Z.zx(2)}" y="${Z.sy + 26}" font-size="8" fill="#4a5563" text-anchor="middle">2%</text>
    <text x="${Z.zx(9)}" y="${Z.sy + 26}" font-size="8" fill="#4a5563" text-anchor="end">9%</text>
    <text x="${Z.zx(0.5)}" y="${Z.sy - 5}" font-size="8" fill="#a35242" text-anchor="middle">肿瘤核心 &lt;1%</text>
    <text x="${Z.zx(5.5)}" y="${Z.sy - 5}" font-size="8" fill="#2a7f62" text-anchor="middle">正常器官 2–9%</text>
    <g id="yb1-needle" transform="translate(${Z.zx(0.8)},0)"><line x1="0" y1="${Z.sy - 4}" x2="0" y2="${Z.sy + 16}" stroke="#2c2c2c" stroke-width="1.8"/><path d="M-3.6 ${Z.sy - 4} L3.6 ${Z.sy - 4} L0 ${Z.sy} Z" fill="#2c2c2c"/></g>
  </svg>`;
  $("yb1-o2").addEventListener("input", _yb1GateSync);
  _yb1GateSync();
}
function _yb1GateSync() {
  const Z = _YB1, o2 = +$("yb1-o2").value, hyp = o2 < 1;
  $("yb1-o2-v").textContent = o2.toFixed(1) + "%";
  const nd = $("yb1-needle"); if (nd) nd.setAttribute("transform", `translate(${Z.zx(o2)},0)`);
  const dot = $("yb1-cur-dot"), ln = $("yb1-cur-line");
  if (dot && ln) { const cx = Z.qx(o2), cy = Z.qy(Z.gate(o2));
    dot.setAttribute("cx", cx); dot.setAttribute("cy", cy);
    ln.setAttribute("x1", cx); ln.setAttribute("x2", cx);
    ln.setAttribute("y1", cy); ln.setAttribute("y2", Z.qy(0)); }
  $("yb1-verdict").innerHTML = hyp
    ? `<b style="color:var(--accent)">O₂ ${o2.toFixed(1)}% &lt; 1% — 低氧区（肿瘤核心）：FNR 打开 → 定植、增殖</b>`
    : `<b style="color:var(--good)">O₂ ${o2.toFixed(1)}% ≥ 1% — 常氧区（正常组织）：增殖关闭并被免疫清除</b>`;
}
/* ══════════════════════════════════════════════════════════════
   W7 靶向性验证 — 静脉注射后器官分布（公司 BP p41 柱图重绘）
   两个小面板(方案 A(YB1) / 亲本 VNP20009) × 7 器官 × D2/D7/D14(序数蓝阶),
   log 标度。数值 = BP p41 柱图目测读数(±半数量级,仅量级可信)[公司资料];
   ≤10² copies/g 视为检测下限附近,画空心下限标记。
   ══════════════════════════════════════════════════════════════ */
function renderBiodist() {
  const host = $("biodistOut");
  if (!host || host.dataset.done) return;
  host.dataset.done = "1";
  const DAYS = [["D2", "#b9d4e6"], ["D7", "#5b93bd"], ["D14", "#1f4e66"]];
  const ORGANS = [["Blood", "血液"], ["Heart", "心"], ["Liver", "肝"], ["Spleen", "脾"], ["Lung", "肺"], ["Kidney", "肾"], ["Tumor", "肿瘤"]];
  const DATA = {   // copies/g,BP p41 目测
    sal: [[2, 150, 700, 1200, 2, 400, 2.5e6], [2, 150, 180, 2, 2, 2, 1.2e6], [2, 100, 2, 2, 2, 2, 9e5]],
    vnp: [[100, 600, 3000, 9000, 800, 200, 5e6], [2000, 3e4, 2.5e4, 1.3e4, 1.5e4, 1.3e4, 1.2e7], [2, 2500, 1800, 800, 500, 2000, 1.6e6]],
  };
  const pow10 = (v) => { const e = Math.floor(Math.log10(v)); const m = (v / 10 ** e).toFixed(1).replace(/\.0$/, ""); return m + "×10" + "⁰¹²³⁴⁵⁶⁷⁸⁹"[e]; };
  const W = 780, H = 300, PT = 46, PB = 262, LLOQ = 100;
  const y = (v) => PB - (Math.log10(Math.max(v, LLOQ)) - 2) / 6 * (PB - PT);
  const barPath = (bx, bt, bw2) => { const bb = PB, r = Math.min(2, (bb - bt) / 2, bw2 / 2);
    return `M${bx} ${bb} L${bx} ${bt + r} Q${bx} ${bt} ${bx + r} ${bt} L${bx + bw2 - r} ${bt} Q${bx + bw2} ${bt} ${bx + bw2} ${bt + r} L${bx + bw2} ${bb} Z`; };
  const grid = (withLabels) => { let s = "";
    for (let d = 2; d <= 8; d++) { const gy = y(10 ** d);
      s += `<line x1="52" y1="${gy}" x2="352" y2="${gy}" stroke="#eef0f2" stroke-width="1"/>` +
           `<line x1="430" y1="${gy}" x2="730" y2="${gy}" stroke="#eef0f2" stroke-width="1"/>` +
           (withLabels ? `<text x="46" y="${gy + 3}" text-anchor="end" font-size="9" fill="#55606e">10${"⁰¹²³⁴⁵⁶⁷⁸⁹"[d]}</text>` : ""); }
    return s; };
  const panel = (L, title, rows) => {
    const PW = 300, slot = PW / 7, bw2 = 9, gap = 2, clw = 3 * bw2 + 2 * gap;
    let s = `<text x="${L + PW / 2}" y="32" text-anchor="middle" font-size="10.5" font-weight="700" fill="#4a5563">${title}</text>`;
    // 肿瘤槽淡底(强调主角)
    s += `<rect x="${L + 6 * slot}" y="${PT}" width="${slot}" height="${PB - PT}" fill="#fdf5f2" opacity="0.55"/>`;
    ORGANS.forEach(([k, zh], oi) => {
      const x0 = L + oi * slot + (slot - clw) / 2;
      DAYS.forEach(([dk, col], di) => {
        const v = rows[di][oi], bx = x0 + di * (bw2 + gap);
        if (v <= LLOQ) {
          s += `<circle cx="${bx + bw2 / 2}" cy="${PB - 4}" r="2.4" fill="#fff" stroke="${col}" stroke-width="1.4"><title>${zh} · ${dk} · ≤检测下限(~10² copies/g)</title></circle>`;
        } else {
          s += `<path d="${barPath(bx, y(v), bw2)}" fill="${col}"><title>${zh} · ${dk} · ~${pow10(v)} copies/g(临床前实测)</title></path>`;
        }
      });
      s += `<text x="${L + oi * slot + slot / 2}" y="${PB + 15}" text-anchor="middle" font-size="9" ${k === "Tumor" ? 'font-weight="700" fill="#a35242"' : 'fill="#55606e"'}>${zh}</text>`;
    });
    // 选择性直接标注:只标肿瘤槽的峰值柱(其余走 tooltip),避免三标签相撞
    const tumorVals = DAYS.map((_, di) => rows[di][6]);
    const diMax = tumorVals.indexOf(Math.max(...tumorVals));
    const xMax = L + 6 * slot + (slot - clw) / 2 + diMax * (bw2 + gap) + bw2 / 2;
    s += `<text x="${xMax}" y="${y(tumorVals[diMax]) - 5}" text-anchor="middle" font-size="8" font-weight="600" fill="#4a5563">~${pow10(tumorVals[diMax])}</text>`;
    return s + `<line x1="${L}" y1="${PB}" x2="${L + PW}" y2="${PB}" stroke="#9aa4b2" stroke-width="1"/><line x1="${L}" y1="${PT}" x2="${L}" y2="${PB}" stroke="#9aa4b2" stroke-width="1"/>`;
  };
  host.innerHTML = `
    <svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="max-width:100%;background:#fff;border:1px solid var(--border);border-radius:10px">
      ${grid(true)}
      ${panel(52, "方案 A（YB1）· 静脉", DATA.sal)}
      ${panel(430, "VNP20009（亲本底盘）· 静脉", DATA.vnp)}
      ${DAYS.map(([dk, col], i) => `<rect x="${56 + i * 62}" y="8" width="14" height="9" rx="2" fill="${col}"/><text x="${74 + i * 62}" y="16" font-size="9.5" fill="#4a5563">${dk}</text>`).join("")}
    </svg>
    <div class="note"><b>读数</b>：D7 时方案 A(YB1) 肿瘤 ~10⁶ copies/g 而各正常器官降至检测下限附近（肿瘤:器官 ~10³–10⁴×）；
      亲本 VNP20009 各器官持续 10⁴–10⁵ 且 D2→D7 <b>上升</b>（器官毒性）——「低氧门」的体内证据，①② 的 FNR 门即它的计算表达。</div>
    <div class="note">数值为临床前动物实验柱图目测读数（log 轴，±半数量级，仅量级可信）；空心圈 = 该日接近/低于检测下限(~10²)；
      CT26 结肠癌模型，qPCR copies/g + D7 病理切片抗体染色一致；悬停任意柱看数值。</div>`;
}
/* ══════════════════════════════════════════════════════════════
   W9 药效验证 — TGI 六模型柱图 + PD-1 联用 IHC 机制矩阵 + IIT 佐证
   数据 = 临床前实验报告(公司 BP p28-29 TGI 六模型两轮 / p36-37 PD-1
   联用组照 / p40 五染 IHC 机制矩阵 / 宠物 IIT p163-186 / 人体 3 例
   p675-860)。TGI 数值为报告柱图读数;PD-1 组报告无定量终点 → 只画
   定性 IHC 示意(不编数);UI 一律中性措辞(BP 字样仅存于本注释)。
   ══════════════════════════════════════════════════════════════ */
function renderTgi() {
  const host = $("tgiOut");
  if (!host || host.dataset.done) return;
  host.dataset.done = "1";
  /* ── (a) TGI 六模型 × 两轮独立实验(报告无剂量标签 → 中性「实验①/②」) ── */
  const MODELS = [["EMT6", "乳腺癌"], ["Pan02", "胰腺癌"], ["A20", "淋巴癌"], ["CT26", "结肠癌"], ["H22", "肝癌"], ["LL2", "肺癌"]];
  const TGI = [[98.8, 98.9], [94.6, 100.7], [87.2, 76.8], [88.3, 88.8], [94.6, 96.7], [51.6, 72.0]];
  const EXPC = [["实验①", "#b9d4e6"], ["实验②", "#1f4e66"]];
  const W1 = 780, L1 = 40, R1 = 770, T1 = 30, B1 = 138, YMAX = 110, H1 = 168;
  const y1 = (v) => B1 - v / YMAX * (B1 - T1);
  let s1 = `<text x="${L1}" y="12" font-size="8" fill="#55606e">TGI =（1−ΔT/ΔC）×100% · 虚线 = 100%（完全抑制；&gt;100% = 瘤体较给药前缩小）</text>`;
  for (let g = 0; g <= 100; g += 25) {
    const gy = y1(g);
    s1 += `<line x1="${L1}" y1="${gy}" x2="${R1}" y2="${gy}" stroke="${g === 100 ? "#c9a028" : "#eef0f2"}" stroke-width="1"${g === 100 ? ' stroke-dasharray="4 3"' : ""}/>` +
          `<text x="${L1 - 5}" y="${gy + 3}" text-anchor="end" font-size="8.5" fill="#55606e">${g}</text>`;
  }
  const slot = (R1 - L1) / 6, bw = 17, bgap = 4;
  MODELS.forEach(([en, zh], mi) => {
    const x0 = L1 + mi * slot + (slot - (2 * bw + bgap)) / 2;
    TGI[mi].forEach((v, ei) => {
      const bx = x0 + ei * (bw + bgap);
      s1 += `<rect x="${bx}" y="${y1(v)}" width="${bw}" height="${B1 - y1(v)}" rx="1.5" fill="${EXPC[ei][1]}"><title>${zh}（${en}）· ${EXPC[ei][0]} · TGI ${v}%</title></rect>` +
            `<text x="${bx + bw / 2}" y="${y1(v) - 3.5}" text-anchor="middle" font-size="7.5" font-weight="600" fill="#4a5563">${v.toFixed(1)}</text>`;
    });
    s1 += `<text x="${L1 + mi * slot + slot / 2}" y="${B1 + 13}" text-anchor="middle" font-size="8.5" font-weight="600" fill="#4a5563">${en}</text>` +
          `<text x="${L1 + mi * slot + slot / 2}" y="${B1 + 24}" text-anchor="middle" font-size="8.5" fill="#55606e">${zh}</text>`;
  });
  EXPC.forEach(([lab, col], i) => {
    const lx = 640 + i * 72;
    s1 += `<rect x="${lx}" y="6" width="14" height="9" rx="2" fill="${col}"/><text x="${lx + 18}" y="14" font-size="9" fill="#4a5563">${lab}</text>`;
  });
  /* ── (b) PD-1 联用机制:五染 IHC 定性矩阵(5 处理组 × 5 标记,CT26 大肿瘤) ──
     强度 0-3(−/+/++/+++);模式 r=边缘环 c=瘤核聚集 f=全片弥漫 s=散在/背景。
     行 1-3 弱或边缘 → 行 4 瘤核聚集 → 行 5 最强 = 报告核心叙事。 */
  const MARKS = [["Salmonella", "沙门氏菌"], ["ly6G", "中性粒"], ["CD3", "总 T 细胞"], ["CD8", "CD8⁺ T 细胞"], ["F4/80", "巨噬"]];
  const GROUPS = [["Vehicle", "溶媒对照"], ["PD-1 单药", "抗体单药"], ["YB1 单药", "静脉 · IV"], ["联合（同时给药）", "YB1 + PD-1"], ["★ 预先 PD-1 → 联合", "预处理后给药（最优）"]];
  const IHC = [
    [[0, "s"], [1, "r"], [1, "s"], [1, "s"], [1, "r"]],
    [[0, "s"], [2, "r"], [1, "s"], [1, "s"], [2, "r"]],
    [[3, "f"], [3, "r"], [2, "s"], [1, "s"], [2, "r"]],
    [[3, "f"], [3, "r"], [2, "c"], [2, "c"], [2, "c"]],
    [[3, "f"], [3, "r"], [3, "c"], [3, "c"], [3, "c"]],
  ];
  const IHC_TXT = [
    ["无细菌信号", "中性粒：少量散在", "总 T：少量散在", "CD8：稀疏散在", "巨噬：边缘少量"],
    ["无细菌信号", "中性粒：边缘聚集", "总 T：稀疏弥漫", "CD8：稀疏弥漫", "巨噬：边缘聚集（多于对照）"],
    ["细菌：全瘤广泛分布", "中性粒：瘤缘浓聚环", "总 T：散在", "CD8：存在但散在", "巨噬：低密度，偏边缘"],
    ["细菌：分布不变（同单药）", "中性粒：瘤缘浓聚环", "总 T：开始深入瘤核", "CD8：深入瘤核聚集", "巨噬：深入瘤核聚集"],
    ["细菌：分布不变（同单药）", "中性粒：瘤缘浓聚环", "总 T：瘤核广泛（偏强）", "CD8：瘤核大量聚集（最强）", "巨噬：瘤核大量聚集（最强）"],
  ];
  const W2 = 780, X2 = 168, CW = 120, R2 = 24, RH = 54, TOP2 = 44, H2 = TOP2 + 5 * RH + 12;
  const NDOT = [0, 3, 6, 10], GOLD = 2.399963;
  const dots = (cx, cy, inten, p) => {
    const n = NDOT[inten];
    if (!n) return "";
    let s = "";
    for (let k = 0; k < n; k++) {
      const a = k * GOLD;
      let dx, dy, rr = 2;
      if (p === "r") { const t = (k / n) * 2 * Math.PI; dx = Math.cos(t) * (R2 - 6); dy = Math.sin(t) * (R2 - 6); }
      else if (p === "c") { const inner = k < n * 0.7; const rad = inner ? 1.5 + (k * 2.7) % 6.5 : 12 + (k * 1.3) % 5; dx = Math.cos(a) * rad; dy = Math.sin(a) * rad; }
      else if (p === "f") { const rad = 2 + (k * 3.7) % (R2 - 7); dx = Math.cos(a) * rad; dy = Math.sin(a) * rad; }
      else { const rad = 4 + (k * 5.1) % 12; dx = Math.cos(a) * rad; dy = Math.sin(a) * rad; rr = 1.7; }
      s += `<circle cx="${(cx + dx).toFixed(1)}" cy="${(cy + dy).toFixed(1)}" r="${rr}" fill="#8a5a2e"${p === "s" ? ' opacity="0.4"' : ""}/>`;
    }
    return s;
  };
  let s2 = `<text x="8" y="12" font-size="9.5" font-weight="700" fill="#4a5563">PD-1 联用机制 — 肿瘤切片五染 IHC 定性示意（CT26 大肿瘤 200–300 mm³）</text>`;
  MARKS.forEach(([en, zh], ci) => {
    const cx = X2 + ci * CW + CW / 2;
    // 列头统一样式:CD3 独带下划线是无出处的视觉标记(机制核心是 CD8⁺/巨噬),诱导读者找不存在的语义
    s2 += `<text x="${cx}" y="27" text-anchor="middle" font-size="8.5" font-weight="600" fill="#4a5563">${zh}</text>` +
          `<text x="${cx}" y="38" text-anchor="middle" font-size="7.5" fill="#55606e">${en}</text>`;
  });
  GROUPS.forEach(([g1, g2], gi) => {
    const ry = TOP2 + gi * RH, cy = ry + RH / 2;
    s2 += `<text x="8" y="${cy - 2}" font-size="8.5" font-weight="600" fill="#4a5563">${g1}</text>` +
          `<text x="8" y="${cy + 10}" font-size="7.5" fill="#55606e">${g2}</text>`;
    MARKS.forEach((_, ci) => {
      const cx = X2 + ci * CW + CW / 2, [inten, p] = IHC[gi][ci];
      const wash = p === "f" ? "#e7cfae" : "#efe9f4", edge = p === "f" ? "#c9a97e" : "#d8d2e2";
      s2 += `<g><title>${GROUPS[gi][0]} · ${MARKS[ci][1]}：${IHC_TXT[gi][ci]}</title>` +
            `<circle cx="${cx}" cy="${cy}" r="${R2}" fill="${wash}" stroke="${edge}" stroke-width="1"/>` +
            dots(cx, cy, inten, p) + `</g>`;
    });
  });
  s2 += `<text x="${X2}" y="${H2 - 2}" font-size="7.5" fill="#55606e">圆点数 ∝ 染色密度（− 背景级 · + 少量 · ++ 聚集 · +++ 大量聚集）；点位 = 空间模式（边缘环 ⇄ 瘤核 = 浸润深度）。悬停看逐格判读。</text>`;
  host.innerHTML = `
    <svg width="${W1}" height="${H1}" viewBox="0 0 ${W1} ${H1}" style="max-width:100%;background:#fff;border:1px solid var(--border);border-radius:10px">${s1}</svg>
    <svg width="${W2}" height="${H2}" viewBox="0 0 ${W2} ${H2}" style="max-width:100%;background:#fff;border:1px solid var(--border);border-radius:10px;margin-top:8px">${s2}</svg>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">
      <div style="flex:1;min-width:240px;border:1px solid var(--border);border-radius:8px;padding:6px 9px;font-size:.78rem;line-height:1.6">
        <b>个体化治疗（宠物，76 入组 / 49 可评估）</b><br>ORR 63.3% · CR 24.5%（12/49）· PR 38.8%（19/49）· 随访最长 CR &gt;4 年
        <div style="color:var(--text-2)">软组织肉瘤 77% · 黑色素瘤 66.7% · 乳腺癌 71.4% · 肥大细胞瘤 60%</div>
      </div>
      <div style="flex:1;min-width:240px;border:1px solid var(--border);border-radius:8px;padding:6px 9px;font-size:.78rem;line-height:1.6">
        <b>个体化治疗（人体，3 例瘤内注射）</b><br>宫颈癌 IVb 期疼痛缓解 · 腺泡状软组织肉瘤 IV 期 SD · 滑膜肉瘤 IV 期 PR（瘤溶解液检出大量复制菌）
        <div style="color:var(--text-2)">均 1–4h 一过性发热</div>
      </div>
    </div>
    <div class="note"><b>读数</b>：六模型两轮实验 TGI 全部阳性（51.6–100.7%），LL2 肺癌最弱（51.6/72.0%，如实呈现）；
      Pan02 实验② &gt;100% = 瘤体较给药前缩小。PD-1 联用（CT26 大肿瘤，静注/瘤内两版结论一致）：菌分布不受影响，
      <b>CD8⁺T 与巨噬深入瘤核聚集；预先 PD-1 激活再联合组聚集最强</b>（报告结论：预处理增强免疫细胞定位与杀伤）。</div>
    <div class="note"><b>诚实边界</b>：TGI 数值为临床前实验报告柱图读数，两列 = 两轮独立实验（原报告未给剂量编组，以报告原文为准）；
      PD-1 组原报告无定量终点，矩阵为<b>定性 IHC 示意</b>（圆点 ∝ 染色密度、点位 = 边缘/瘤核，非实测值）；
      个体化治疗（IIT）= 研究者发起试验，个案/单组、无对照，证据级别低于随机对照试验。悬停任意柱/格看逐项数值。</div>`;
}
/* ── boot ─────────────────────────────────────────────────── */
function fillMedia(sel, def) {
  sel.innerHTML = MEDIA.map(([k, zh]) => `<option value="${k}">${zh}</option>`).join("");
  sel.value = def;
}

async function loadGenes() {
  try {
    const cat = await api("/sal/api/genes");
    $("geneList").innerHTML = cat.map((g) =>
      `<option value="${esc(g.name || g.id)}">${esc(g.id)}${g.name && g.name !== g.id ? " · " + esc(g.name) : ""}</option>`).join("");
    _busyOff("geneList");
  } catch (e) { _busyOff("geneList"); console.warn("gene list unavailable:", e); /* autocomplete 是非关键增强 */ }
}
/* 恢复默认参数: 七个模型滑块回路由默认 + ASS1 表型回敏感档并重跑(FNR 门呈现参数
 * o2k/fnrthr 是渲染口径不是模型参数,不动)。live/快照两态同款。 */
function _tmReset() {
  [["cp-dose", 0.045, 3], ["cp-kill", 0.17, 2], ["cp-tgrowth", 0.16, 2], ["cp-quorum", 0.2, 2],
   ["cp-chi", 0.42, 2], ["cp-clear", 0.55, 2]].forEach(([id, v, d]) => {
    $(id).value = v; $(id + "-v").textContent = Number(v).toFixed(d);
  });
  _tumorArgdep = 1.0;
  document.querySelectorAll(".cp-ass1chip").forEach((x) => x.classList.toggle("on", x.dataset.a === "1"));
  runTumor(); runSpatial();
  if ($("landWrap").style.display !== "none") runLandscape();
}
function _busyOff(id) { const el = $(id); if (el) el.removeAttribute("aria-busy"); }

async function boot() {
  fillMedia($("simMedium"), "M9_glucose");
  fillMedia($("slMedium"), "M9_glucose");
  fillMedia($("regMedium"), "M9_glucose");
  $("simBtn").onclick = runSim;
  $("slBtn").onclick = runSL;
  $("valBtn").onclick = runValidate;
  $("condBtn").onclick = () => runCond(false);
  $("condScanBtn").onclick = () => runCond(true);
  $("esmBtn").onclick = runEsm;
  // W4
  $("regBtn").onclick = runRegulator;
  $("salcomBtn").onclick = runSalcomGene;
  $("tumorBtn").onclick = runTumor;
  $("spatBtn").onclick = runSpatial;
  $("landBtn").onclick = async () => { const el = $("landWrap");
    const show = el.style.display === "none"; el.style.display = show ? "" : "none"; if (show) runLandscape(); };
  document.querySelectorAll(".cp-landchip").forEach((c) => c.onclick = () => {
    _landScen = c.dataset.s; document.querySelectorAll(".cp-landchip").forEach((x) => x.classList.toggle("on", x === c));
    if ($("landWrap").style.display !== "none") runLandscape(); });
  document.querySelectorAll(".cp-ass1chip").forEach((c) => c.onclick = () => {
    _tumorArgdep = +c.dataset.a; document.querySelectorAll(".cp-ass1chip").forEach((x) => x.classList.toggle("on", x === c));
    runTumor(); });
  $("spatSrc").onchange = runSpatial;
  document.querySelectorAll(".cp-vesselchip").forEach((c) => c.onclick = () => runVessel(c.dataset.v));
  let _vRenderQueued = false;                                          // 全分辨率 67.5k px/次,拖动用 rAF 合帧
  ["cp-o2k", "cp-fnrthr"].forEach((id) => {                            // FNR 门叠加纯前端: 只重渲染,零请求
    const el = $(id);
    el.addEventListener("input", () => { $(id + "-v").textContent = Number(el.value).toFixed(2);
      if (_VESSEL[_vesselWhich] && !_vRenderQueued) { _vRenderQueued = true;
        requestAnimationFrame(() => { _vRenderQueued = false; _renderVessel(); }); }
    });
  });
  // 机制链导航: 点击滚动到对应子块 + 短暂高亮
  document.querySelectorAll("#tumorChain .cp-chip").forEach((c) => c.onclick = () => {
    const el = $(c.dataset.goto); el.scrollIntoView({ behavior: "smooth", block: "center" });
    el.style.transition = "box-shadow .3s"; el.style.boxShadow = "0 0 0 3px rgba(58,124,165,.35)";
    setTimeout(() => el.style.boxShadow = "none", 1200); });
  $("tgtBtn").onclick = runTargets;
  // W5
  $("prioBtn").onclick = runPrio;
  $("tnBtn").onclick = runTnseq;
  // 滑块数值即时回显（肿瘤四滑块 + 空间两滑块）
  [["cp-dose", 3], ["cp-kill", 2], ["cp-tgrowth", 2], ["cp-quorum", 2], ["cp-chi", 2], ["cp-clear", 2]].forEach(([id, d]) => {
    const el = $(id);
    el.addEventListener("input", () => $(id + "-v").textContent = Number(el.value).toFixed(d));
  });
  // 快照态参数滑块即改即算(浏览器内模型;rAF 合帧防拖动期连跑,MC 带单轮 ~0.35 s);
  // live 态保持「点 ▶ 才算」——真求解贵,零变化。
  let _tmQueued = false, _spQueued = false, _landQueued = false;
  const _tmAuto = () => { if (!_snapOn() || _tmQueued) return; _tmQueued = true;
    requestAnimationFrame(() => { _tmQueued = false; runTumor(false); }); };
  // 设计空间扫描只在拖动结束(change)扫一次:热图 676 轨迹一次 ~0.3 s,不进拖动交互帧
  const _landAuto = () => { if (!_snapOn() || _landQueued) return; _landQueued = true;
    requestAnimationFrame(() => { _landQueued = false;
      if ($("landWrap").style.display !== "none") runLandscape(); }); };
  const _spAuto = () => { if (!_snapOn() || _spQueued) return; _spQueued = true;
    requestAnimationFrame(() => { _spQueued = false; runSpatial(); }); };
  ["cp-dose", "cp-kill", "cp-tgrowth", "cp-quorum"].forEach((id) => {
    $(id).addEventListener("input", _tmAuto);
    $(id).addEventListener("change", _landAuto); });
  ["cp-chi", "cp-clear"].forEach((id) => $(id).addEventListener("input", _spAuto));
  $("tumorReset").onclick = _tmReset;
  $("spatReset").onclick = _tmReset;
  // cookie 已带 token 仍可能过期 → 靠首次 401 弹门; 先探测一次避免白屏闪失败。
  // 探测走单一健康探测(cellmap_core.js probeBackend: 1.5s 超时/并发去重/页面级缓存,
  // 结果落 window.VC_BACKEND 供快照模式读取)——不再单独发第二个 health 请求。
  try {
    await window.CMCORE.probeBackend("/sal/api/health");
  } catch (e) { /* ignore */ }
  loadGrowthStrip(); loadGenes(); loadEsmStats();
  loadRegTfs(); loadSalcomChips();
  initYb1Gate(); renderBiodist(); renderTgi();   // W7: YB1 O₂ 门控演示 + 靶向性验证图;W9: TGI/PD-1 药效验证图（静态前端件,零请求）
  // P4a 快照模式 UI(规划 §3.3 L3): 横幅 + 实时专属控件禁用(带 title 提示;重探解锁 live 自动还原)。
  // 只禁后端必答的运行钮——validate/drugtargets/prioritize/tnseq/条件批扫走无参 dump,快照可服务,不禁;
  // ③④ 的共培养/空间/热图运行钮与情景芯片 2026-12-01 起走定向 dump 同样可服务(maze 场与
  // ASS1⁺ 无预计算 → vesselchip/ass1chip 仍禁,见 runVessel/runTumor 的诚实降级)。
  if (window.CMCORE && CMCORE.onBackendMode) {
    CMCORE.onBackendMode((m) => {
      if (window.CMCORE.snapshotUI) CMCORE.snapshotUI(m,
        ["#simBtn", "#slBtn", "#condBtn", "#esmBtn", "#regBtn", "#salcomBtn",
         ".cp-vesselchip", ".cp-ass1chip"],
        "sal.snapBanner");
      // 浏览器内模型接管后,这些控件快照态照常可动(ASS1 表型芯片 / shoulder 实血管场 /
      // 表达剖面钮——表达程序芯片不在禁用清单,点击本就直通浏览器内复算);
      // snapshotUI 只按选择器整组禁,这里逐件放行——maze 实血管场无地板,仍保持禁用。
      if (m === "snapshot") {
        document.querySelectorAll(".cp-ass1chip, .cp-vesselchip[data-v='shoulder'], #salcomBtn").forEach((n) => {
          n.disabled = false; n.removeAttribute("title"); });
      }
      // 快照判决晚于首进 tab(boot 深链 #tumor):落定后补一次自动渲染(dataset 守卫防重)
      if (m === "snapshot" && SALPANEL._mode === "tumor") SALPANEL.ensureTumor();
    });
  }
}

/* SALPANEL: 模式切换回跳(sal_core jumpEsm 用) + W4/W4.5 芯片回调(内联 onclick 入口) */
window.SALPANEL = Object.assign(window.SALPANEL || {}, {
  salcomProg,
  landPick: (dose, kill) => {                                          // 热图格点击 → 滑块联动 + 重跑时间线
    // 格心值非滑块刻度值:写进 range 后读回吸步结果,读数/滑块/复算三方一致(都是确切刻度值)
    $("cp-dose").value = dose; const dv = +$("cp-dose").value;
    $("cp-dose-v").textContent = dv.toFixed(3);
    $("cp-kill").value = kill; const kv = +$("cp-kill").value;
    $("cp-kill-v").textContent = kv.toFixed(2);
    $("blk-tumor").scrollIntoView({ behavior: "smooth", block: "center" });
    runTumor(); },
  ensureTumor: () => {                                                 // W6 肿瘤 tab 首次进入 → 自动取真实 O₂ 场(缓存后零成本)
    if (!_VESSEL[_vesselWhich]) runVessel();
    // 快照态:③④ 的预计算结果(默认参数 dump)一并自动渲染——运行钮虽可点,首屏不依赖点按;
    // dataset 守卫 = 重进 tab 不重取(与 _VESSEL 缓存同款)。live 态保持「点 ▶ 才算」(真求解贵)。
    if (_snapOn()) {
      if (!$("spatOut").dataset.done) { $("spatOut").dataset.done = "1"; runSpatial(); }
      if (!$("tumorOut").dataset.done) { $("tumorOut").dataset.done = "1"; runTumor(); }
    }
  },
  jumpPai: () => {                                                     // W7: 药物递送视图 → 基因组致病岛轨道
    if (window.SALPANEL && SALPANEL.switchMode) SALPANEL.switchMode("map");
    if (window.SCP && window.SCPX && SCPX.curView() !== "ic") SCP.setview("ic");
    if (window.SALPANEL && SALPANEL.genomeFaceTo) SALPANEL.genomeFaceTo("tracks");   // 落点即轨道面(#cp-genome-panel 恒含 rect,bbox 恒非空,display:none 不影响)
    setTimeout(() => {
      const svg = $("cp-cellmap"), g = $("cp-genome-panel");
      if (!svg || !g) return;
      let bb; try { bb = g.getBBox(); } catch (e) { return; }
      if (!bb.width) return;
      const r = svg.getBoundingClientRect();
      const target = window.scrollY + r.top + ((bb.y + bb.height / 2) / 1660) * r.height - innerHeight * 0.35;
      window.scrollTo({ top: Math.max(0, target), behavior: "smooth" });
      const NS = "http://www.w3.org/2000/svg";
      const flash = document.createElementNS(NS, "rect");
      flash.setAttribute("x", bb.x - 6); flash.setAttribute("y", bb.y - 6);
      flash.setAttribute("width", bb.width + 12); flash.setAttribute("height", bb.height + 12);
      flash.setAttribute("rx", 12); flash.setAttribute("class", "cp-pai-flash");
      svg.appendChild(flash);
      setTimeout(() => flash.remove(), 2400);
    }, 260);
  },
});

boot();
