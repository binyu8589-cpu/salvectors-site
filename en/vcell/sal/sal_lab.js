/* sal_lab.js — /sal/lab 交互层 (W1: 扰动 / 合成致死 / DEG1011 验证 / 条件必需).
 *
 * 认证与 E. coli 实验室共用: cookie vcell_token + POST /api/auth (同一进程同一口令,
 * webkit._check_auth 同时认 X-Auth-Token / ?token= / cookie)。计算请求显式带
 * X-Auth-Token; 401 → 弹口令门。
 */
"use strict";

const MEDIA = [
  ["M9_glucose", "Glucose M9"], ["M9_glycerol", "Glycerol M9"], ["M9_acetate", "Acetate M9"],
  ["M9_succinate", "Succinate M9"], ["M9_maltose", "Maltose M9"], ["M9_galactose", "Galactose M9"],
  ["M9_etha", "Ethanolamine M9"],   // 与细胞图碳源选择器同口径(API 已有数据;插半乳糖后=conditions SCAN 顺序)
  ["anaerobic", "anaerobic fermentation"], ["anaerobic_no3", "Anaerobic + nitrate respiration"], ["rich", "Rich medium"],
  ["M9_SCV", "SCV (intracellular)"],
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

async function api(path) {
  // 基址经 cellmap_core.js 漏斗(vcell_config.js 的 VC_API_BASE,默认 ""=同源零变化)。
  // 注意本文件在页面脚本序里已排到 cellmap_core.js 之后——boot() 于 parse 期即发首批
  // 请求,顺序错了这里会拿到 undefined(tests/test_api_funnel.py 锁序)。
  const r = await window.CMCORE.apiFetch(path, { headers: { "X-Auth-Token": AUTH_TOKEN } });
  if (r.status === 401) { throw new Error("Authentication required"); }
  const d = await r.json();
  if (d.ok === false && d.error) throw new Error(d.error);
  return d.data !== undefined ? d.data : d;
}

function fmt(x, d = 3) { return (x === null || x === undefined || x !== x) ? "—" : (+x).toFixed(d); }
function pct(x) { return (x === null || x === undefined) ? "—" : Math.round(x * 100) + "%"; }
function esc(s) { return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }

/* ── honesty 契约块渲染(W15-A): 预测类端点响应自带来源档标注 ─────────
 * tier 五档 = /docs 文档站同一体系(文献/数据库/计算/查表/假设),颜色区分;
 * 折叠收起保持面板紧凑。任何带 d.honesty 的响应一行接入。 */
const _TIER_COL = { "literature": "#1f4e66", "database": "#2a7f62", "computed": "#8a6508", "lookup": "#b05f22", "assumption": "#6d7873" };
function _tierChip(t) {
  return `<span style="display:inline-block;padding:0 6px;border-radius:8px;font-size:.68rem;line-height:1.5;color:#fff;background:${_TIER_COL[t] || "#6d7873"};margin-right:5px;white-space:nowrap">${esc(t)}</span>`;
}
function _honestyBox(h) {
  if (!h || !h.claims || !h.claims.length) return "";
  return `<details style="margin-top:8px"><summary style="cursor:pointer;font-size:.8rem;color:var(--text-2);user-select:none">
      Sources and confidence tiers (${h.claims.length} claims · each traceable)</summary>
    <div class="note" style="margin-top:5px">${h.claims.map((c) => _tierChip(c.tier) + esc(c.text)).join("<br>")}</div>
    ${h.ood ? '<div class="err">Contains out-of-domain (OOD) demonstration content — defer to the in-claim tier labels.</div>' : ""}
    <div class="note" style="margin-top:3px">Tier legend: ${h.legend.map(_tierChip).join(" ")}${h.engine ? ` · engine <code>${esc(h.engine)}</code>` : ""}</div></details>`;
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
      + chip("M9_lactose", "Lactose M9", 'title="LT2 has no lac operon (classic lactose non-fermenting phenotype) — no corresponding GEM reaction, zero flux = a true absence"');   // 注释级证据(LT2 GFF 无任何 lac 基因)足以把「模型盲区」升为「真缺」
    $("growthStrip").innerHTML = strip;
  } catch (e) {
    $("growthStrip").innerHTML = `<span class="chip">Failed to load growth profiles: ${esc(e.message)}</span>`;
  }
}

/* ── ① 扰动模拟 ───────────────────────────────────────────── */
async function runSim() {
  const gene = $("simGene").value.trim();
  if (!gene) return;
  const btn = $("simBtn"); btn.disabled = true;
  $("simOut").innerHTML = '<span class="note">Solving…</span>';
  try {
    const d = await api(`/sal/api/sim?kos=${encodeURIComponent(gene)}&medium=${$("simMedium").value}`);
    const unresolved = d.unresolved && d.unresolved.length
      ? `<div class="err">Unresolved: ${d.unresolved.map(esc).join(", ")}${d.unresolved.some(u => /^b\d{4}$/.test(u)) ? "(b-numbers are E. coli nomenclature — on the Salmonella side use STM numbers or gene names)" : ""}</div>` : "";
    const cls = d.growth_ratio === null ? "" : (d.growth_ratio < 0.01 ? "lethal" : (d.growth_ratio < 0.95 ? "mid" : "ok"));
    const rerow = (d.flux_rerouting || []).map(r =>
      `<tr><td>${esc(r.reaction)}</td><td>${esc(r.genes)}</td><td class="num">${fmt(r.wt_flux, 2)}</td><td class="num">${fmt(r.new_flux, 2)}</td><td class="num">${r.delta > 0 ? "+" : ""}${fmt(r.delta, 2)}</td></tr>`).join("");
    $("simOut").innerHTML = `
      ${unresolved}
      <div class="verdict ${cls}">${esc(d.verdict)}</div>
      ${(d.model_notes || []).map(n => `<div class="note" style="color:#8a6d3b">Model boundary · ${esc(n.gene)}：${esc(n.note)}</div>`).join("")}
      <div class="nums">
        <span class="n">WT growth<b>${fmt(d.wt_growth, 4)}</b></span>
        <span class="n">KO growth<b>${fmt(d.perturbed_growth, 4)}</b></span>
        <span class="n">Relative growth<b>${pct(d.growth_ratio)}</b></span>
        <span class="n">Medium<b>${MEDIA_ZH[d.medium] || esc(d.medium)}</b></span>
      </div>
      ${rerow ? `<table><tr><th>Rerouted reaction</th><th>Enzyme</th><th class="num">WT</th><th class="num">KO</th><th class="num">Δ</th></tr>${rerow}</table>`
              : '<div class="note">No notable flux rerouting (or the KO is lethal and there is no solution to rank).</div>'}`;
  } catch (e) { $("simOut").innerHTML = `<div class="err">${esc(e.message)}</div>`; }
  finally { btn.disabled = false; }
}

/* ── ② 合成致死 ───────────────────────────────────────────── */
async function runSL() {
  const a = $("slA").value.trim(), b = $("slB").value.trim();
  if (!a || !b) return;
  const btn = $("slBtn"); btn.disabled = true;
  $("slOut").innerHTML = '<span class="note">Solving…</span>';
  try {
    const d = await api(`/sal/api/sl?a=${encodeURIComponent(a)}&b=${encodeURIComponent(b)}&medium=${$("slMedium").value}`);
    const cls = d.synthetic_lethal ? "lethal" : "ok";
    $("slOut").innerHTML = `
      <div class="verdict ${cls}">${esc(d.verdict)}</div>
      <table>
        <tr><th>Perturbation</th><th class="num">Relative growth</th></tr>
        <tr><td>knock out ${esc(d.gene_a)}</td><td class="num">${pct(d.single_a_ratio)}</td></tr>
        <tr><td>knock out ${esc(d.gene_b)}</td><td class="num">${pct(d.single_b_ratio)}</td></tr>
        <tr><td><b>double knockout ${esc(d.gene_a)} × ${esc(d.gene_b)}</b></td><td class="num"><b>${pct(d.double_ratio)}</b></td></tr>
      </table>`;
  } catch (e) { $("slOut").innerHTML = `<div class="err">${esc(e.message)}</div>`; }
  finally { btn.disabled = false; }
}

/* ── ③ DEG1011 验证 ───────────────────────────────────────── */
async function runValidate() {
  const btn = $("valBtn"); btn.disabled = true;
  $("valStatus").textContent = "Scanning all genes…";
  $("valOut").innerHTML = "";
  try {
    const d = await api("/sal/api/validate");
    const c = d.confusion;
    const fpRows = (d.false_positive_sample || []).map(f =>
      `<tr><td>${esc(f.name || "—")}</td><td>${esc(f.tag)}</td><td class="num">${fmt(f.ko_growth, 2)}</td><td>${f.cross_strain_essential ? "✅ also listed as essential by other screens" : "—"}</td></tr>`).join("");
    const fnRows = (d.false_negative_sample || []).map(f =>
      `<tr><td>${esc(f.name || "—")}</td><td>${esc(f.tag)}</td><td class="num">${fmt(f.ko_growth, 2)}</td></tr>`).join("");
    const inG = d.deg.in_gem, tag = d.deg.tag_not_in_gem, blind = d.deg.gem_blind, tot = d.deg.total;
    const w = (n) => (100 * n / tot).toFixed(1) + "%";
    $("valOut").innerHTML = `
      <div class="statcards">
        <div class="stat"><b>${fmt(d.mcc, 3)}</b><span>MCC</span></div>
        <div class="stat"><b>${fmt(d.f1, 3)}</b><span>F1</span></div>
        <div class="stat"><b>${pct(d.sensitivity)}</b><span>Sensitivity (TP/${inG})</span></div>
        <div class="stat"><b>${pct(d.specificity)}</b><span>Specificity</span></div>
        <div class="stat"><b>${d.deg.total}</b><span>DEG1011 essential genes</span></div>
        <div class="stat"><b>${d.n_model_genes}</b><span>Genes in the full GEM scan</span></div>
      </div>
      <div class="legend">
        Ground-truth coverage 230 = <b>79 in the model</b> (the model-visible denominator) + 27 numbered but non-metabolic + 124 model model gaps (covered by the ESM sequence probe) ·
        rich medium (WT μ=${fmt(d.wt_growth, 3)}) · confusion TP${c.TP} / FP${c.FP} / TN${c.TN} / FN${c.FN} ·
        the model's coverage of all 230 essential genes = ${pct(d.coverage_of_deg)}
      </div>
      <div class="covbar">
        <div class="cov-in" style="width:${w(inG)}">${inG}</div>
        <div class="cov-tag" style="width:${w(tag)}">${tag}</div>
        <div class="cov-blind" style="width:${w(blind)}">${blind}</div>
      </div>
      <div class="note"><b>Key finding:</b> of the FP ${c.FP}, <b>${d.fp_cross_strain_corroborated}</b> are also listed as essential by name in the SL1344/Typhi/14028S screens
        → the DEG1011 LT2 screen set is incomplete and the MCC underestimates the model; on the FN side, tRNA synthetases such as glnS/aspS are structural model gaps of the GEM (the ESM-2 sequence-probe territory).</div>
      <details><summary>FP examples (model calls essential · not listed by this screen) — corroborated by other strain screens or a candidate correction list</summary>
        <table><tr><th>Gene</th><th>locus tag</th><th class="num">KO growth</th><th>Cross-screen corroboration</th></tr>${fpRows}</table></details>
      <details><summary>FN examples (this screen calls essential · the model calls viable) — rich-medium bypass / non-metabolic genes</summary>
        <table><tr><th>Gene</th><th>locus tag</th><th class="num">KO growth</th></tr>${fnRows}</table></details>`;
    $("valStatus").textContent = "";
  } catch (e) {
    $("valOut").innerHTML = `<div class="err">${esc(e.message)}</div>`;
    $("valStatus").textContent = "";
  } finally { btn.disabled = false; }
}

/* ── ④ 条件必需 ───────────────────────────────────────────── */
async function runCond(scan) {
  const gene = scan ? "" : $("condGene").value.trim();
  if (!scan && !gene) { $("condOut").innerHTML = '<span class="note">Enter a gene to check per condition, or click "core vs conditional" to run the whole-genome scan.</span>'; return; }
  const btn = scan ? $("condScanBtn") : $("condBtn"); btn.disabled = true;
  $("condOut").innerHTML = '<span class="note">Solving…</span>';
  try {
    if (gene) {
      const d = await api(`/sal/api/cond?gene=${encodeURIComponent(gene)}`);
      if (!d.found) { $("condOut").innerHTML = `<div class="err">${esc(d.note || "Not found")}</div>`; return; }
      const rows = Object.entries(d.by_condition).map(([k, v]) => {
        const zh = MEDIA_ZH[k] || k;
        const e = v.essential === null ? '<span class="ess-no">WT does not grow</span>'
          : (v.essential ? '<span class="ess-yes">essential</span>' : '<span class="ess-no">viable</span>');
        return `<tr><td>${zh}</td><td class="num">${fmt(v.wt, 3)}</td><td class="num">${fmt(v.ko, 3)}</td><td>${e}</td></tr>`;
      }).join("");
      const ess = (d.essential_in || []).map((k) => MEDIA_ZH[k] || k);
      $("condOut").innerHTML = `
        <div class="verdict ${ess.length ? "mid" : "ok"}">${esc(d.tag)} — ${ess.length ? (d.conditional ? "conditionally essential" : "essential under every condition") : "viable under every condition"}</div>
        ${ess.length ? `<div class="note">essential under: ${ess.map(esc).join("、")}</div>` : ""}
        <table><tr><th>Conditions</th><th class="num">WT μ</th><th class="num">KO μ</th><th>Verdict</th></tr>${rows}</table>`;
    } else {
      const d = await api("/sal/api/cond");
      const exRows = (d.examples || []).map(([g, cs]) =>
        `<tr><td>${esc(g)}</td><td>${cs.map((c) => esc(MEDIA_ZH[c] || c)).join("、")}</td></tr>`).join("");
      const cntRows = Object.entries(d.per_condition_counts).map(([k, n]) =>
        `<tr><td>${esc(MEDIA_ZH[k] || k)}</td><td class="num">${n}</td></tr>`).join("");
      $("condOut").innerHTML = `
        <div class="nums">
          <span class="n">core essential (every growth condition)<b>${d.n_core_essential}</b></span>
          <span class="n">conditionally essential<b>${d.n_conditional_essential}</b></span>
          <span class="n">conditions scanned<b>${d.growing_conditions.length}</b></span>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px">
          <div><div class="note">Essential genes per condition:</div>
            <table><tr><th>Condition</th><th class="num">Essential count</th></tr>${cntRows}</table></div>
          <div><div class="note">Conditionally essential examples (sorted by number of conditions):</div>
            <table><tr><th>Gene</th><th>Essential under</th></tr>${exRows}</table></div>
        </div>`;
    }
  } catch (e) { $("condOut").innerHTML = `<div class="err">${esc(e.message)}</div>`; }
  finally { btn.disabled = false; }
}

/* ── ⑤ 蛋白必需性 · ESM-2 (W2; W15-A 加 CI/null p + 四基线表 + honesty 契约) ── */
async function loadEsmStats() {
  const box = $("esmStats");
  try {
    const d = await api("/sal/api/esm/stats");
    if (!d.available) {
      box.innerHTML = `<span class="note">⚠ ESM embeddings not built (salmonella/refs/lt2_esm2_650m.npz missing). Rebuild: <code>${esc(d.how_to_build)}</code></span>`;
      return;
    }
    const p = d.probe, c = d.complementarity, e = d.evo2;
    const ci = p.auroc_ci_consensus, ci1 = p.auroc_ci_deg1011_only;
    const evo2Line = e ? `<div class="note">Evo2-7B comparison: consensus AUROC ${fmt(e.auroc_consensus, 3)}(covering ${e.matched}/${e.union_names} screen names, SL1344 namespace; the two probes are evaluated on different universes — directional reference only).</div>` : "";
    const sg = d.salfit_gate;
    const salfitLine = sg ? `<div class="note">SalFit multi-task residual model: in-vitro lethality OOF AUROC <b>${fmt(sg.salfit_auroc, 3)}</b> vs the strongest baseline ${esc(sg.best_baseline)} ${fmt(sg.best_baseline_auroc, 3)} → ${sg.pass ? '<b style="color:var(--ok)">cleared the gate · wired into the gene card</b>' : '<span style="color:var(--warn)">did not clear the gate · not wired into the gene card</span>'}${sg.att_best ? `; in-vivo attenuation head ${fmt(sg.att_best, 3)}(traDIS three hosts)` : ""} — the full comparison table is in the technical documentation.</div>` : "";
    let baseRows = "";
    if (d.evalkit_baselines) {
      baseRows = d.evalkit_baselines.rows.map((r) =>
        `<tr><td>${esc(r.name)}</td><td class="num">${r.n} / ${r.n_pos}</td><td class="num"><b>${fmt(r.auroc, 3)}</b></td>
         <td class="num">${r.ci.lo != null ? fmt(r.ci.lo, 2) + "–" + fmt(r.ci.hi, 2) : "—"}</td>
         <td class="num">${fmt(r.auprc, 3)}</td><td class="num">${_pFmt(r.null_p.p)}</td></tr>`).join("");
      baseRows = `<details style="margin-top:6px"><summary style="cursor:pointer;font-size:.8rem;color:var(--text-2);user-select:none">One-click four-baseline table (AUROC · stratified bootstrap 95% CI · label-permutation null p)</summary>
        <table style="margin-top:5px"><tr><th>Scorer</th><th class="num">n / positives</th><th class="num">AUROC</th><th class="num">95% CI</th><th class="num">AUPRC</th><th class="num">null p</th></tr>${baseRows}</table>
        <div class="note">${esc(d.evalkit_baselines.note)} comparison basis: per-row n = the number of genes that scorer covers (GEM covers only the 1,250 in-model genes); before comparing rows, confirm each row's coverage.</div></details>`;
    }
    box.innerHTML = `
      <div class="stat"><b>${fmt(p.auroc_consensus, 3)}</b><span>AUROC · multi-screen consensus truth${ci && ci.lo != null ? `<br>95% CI ${fmt(ci.lo, 2)}–${fmt(ci.hi, 2)} · ${_pFmt(p.null_p_consensus && p.null_p_consensus.p)}` : ""}</span></div>
      <div class="stat"><b>${fmt(p.auroc_deg1011_only, 3)}</b><span>AUROC · single-screen truth${ci1 && ci1.lo != null ? `<br>95% CI ${fmt(ci1.lo, 2)}–${fmt(ci1.hi, 2)}` : ""}</span></div>
      <div class="stat"><b>${pct(c.combined_or_recall)}</b><span>merged recall, model ∪ sequence probe</span></div>
      <div class="stat"><b>${pct(c.gem_alone_recall)}</b><span>model-only recall</span></div>
      <div class="stat"><b>${pct(c.tier2_combined_or_recall)}</b><span>merged recall · ≥2-screen consensus truth</span></div>
      <div class="stat"><b>${d.n_genes}</b><span>proteome genes (${d.truth.n_pos_tags} consensus essential)</span></div>
      <div class="stat"><b>${d.n_non_stm_dropped}</b><span>non-STM numbers (quality sentinel)</span></div>`;
    let foot = $("esmFoot");                                    // 稳定节点:重复加载不重复插入
    if (!foot) { box.insertAdjacentHTML("afterend", '<div id="esmFoot"></div>'); foot = $("esmFoot"); }
    foot.innerHTML = evo2Line + salfitLine + baseRows + _honestyBox(d.honesty);
  } catch (err) {
    box.innerHTML = `<span class="err">Failed to load the statistics card: ${esc(err.message)}</span>`;
  }
}

async function runEsm() {
  const gene = $("esmGene").value.trim();
  if (!gene) return;
  const btn = $("esmBtn"); btn.disabled = true;
  $("esmStatus").textContent = "Inferring…";
  try {
    const d = await api(`/sal/api/esm?gene=${encodeURIComponent(gene)}`);
    if (!d.available) { $("esmOut").innerHTML = `<div class="err">ESM embeddings not built</div>`; return; }
    if (!d.found) { $("esmOut").innerHTML = `<div class="err">${esc(d.note || "No LT2 proteome match")}</div>`; return; }
    const cls = d.essential_prob >= 0.5 ? "lethal" : "ok";
    const truthBits = [
      d.truth_consensus ? `consensus truth essential (${d.n_screens} screens: ${d.screens.map(esc).join(", ")})` : "not listed in the consensus truth",
      d.truth_deg1011 ? "also listed by the DEG1011 screen" : null,
    ].filter(Boolean).join(" · ");
    const badgeCls = { both_essential: "lethal", gem_only: "mid", esm_only: "mid", gem_blind_esm: "mid", both_non: "ok" }[d.badge] || "";
    const nbRows = (d.neighbors || []).map(n =>
      `<tr><td>${esc(n.name)}</td><td>${esc(n.tag)}</td><td class="num">${fmt(n.cos, 3)}</td><td class="num">${fmt(n.essential_prob, 3)}</td></tr>`).join("");
    const PROG_ZH = { esp: "ESP secretion state", inspi2: "InSPI2 acid induction", mac: "intracellular (macrophage)" };
    const sf = d.salfit || {};
    let sfHtml = "";
    if (sf.served) {
      sfHtml = `
      <details style="margin-top:6px"><summary style="cursor:pointer;font-size:.8rem;color:var(--text-2);user-select:none">
        SalFit multi-task residual model (five-fold CV past the baseline gate · shared feature embedding)</summary>
        <div class="nums" style="margin-top:5px">
          <span class="n" title="probability of in-vitro lethality under the consensus truth; large fold-ensemble variance = the model is uncertain">in-vitro lethality p<b>${fmt(sf.ess.p, 3)}</b>${sf.ess.ens_var > 0.15 ? ' <span style="color:var(--warn);font-size:.72rem">large fold disagreement</span>' : ""}${sf.ess.truth ? ' ✓truth' : ""}</span>
          <span class="n" title="probability of in-vivo attenuation across the three traDIS hosts (trained only on measured genes)">in-vivo attenuation p<b>${sf.att.measured ? fmt(sf.att.p, 3) + (sf.att.truth ? " ✓truth" : "") : "unmeasured"}</b></span>
          ${Object.entries(sf.prog).map(([k, v]) =>
            `<span class="n" title="orthogonal prediction with SalCom ablated; percentile ≥75% counts as active">${esc(PROG_ZH[k] || k)} activity p<b>${fmt(v.p, 3)}</b>${v.truth === 1 ? " ✓" : ""}</span>`).join("")}
        </div>
        <div class="note" style="margin-top:4px">probabilities are ranking semantics, not calibrated values;✓ = database ground truth supports this reading. Features = ESM embedding ‖ SalCom TPM ‖ GEM 11 medium KO fingerprints ‖ compartment/reactivity ‖ PPI degree.</div></details>`;
    } else if (sf.reason) {
      sfHtml = `<div class="note" style="margin-top:5px">SalFit disabled: ${esc(sf.reason)}。</div>`;
    }
    $("esmOut").innerHTML = `
      <div class="verdict ${cls}">${esc(d.tag)} · ${esc(d.name)} — probe ${fmt(d.essential_prob, 3)} (${esc(d.call)})</div>
      <div class="verdict ${badgeCls}" style="font-size:0.85rem">${esc(d.badge_zh)}</div>
      ${d.model_note ? `<div class="note" style="color:#8a6d3b">Model boundary: ${esc(d.model_note)}</div>` : ""}
      <div class="nums">
        <span class="n">metabolic model<b>${d.gem.in_gem ? "in the model" : "not covered by the model"}</b></span>
        ${d.gem.in_gem ? `<span class="n">Model rich-medium KO<b>${fmt(d.gem.ko_growth, 2)}${d.gem.essential ? " (essential)" : ""}</b></span>` : ""}
        <span class="n">ground truth<b>${esc(truthBits)}</b></span>
      </div>
      ${sfHtml}
      ${nbRows ? `<table><tr><th>ESM neighbors</th><th>locus tag</th><th class="num">cos</th><th class="num">probe p</th></tr>${nbRows}</table>` : ""}
      <div class="note">${esc(d.tier_note)}</div>
      ${_honestyBox(d.honesty)}`;
    $("esmStatus").textContent = "";
  } catch (e) {
    $("esmOut").innerHTML = `<div class="err">${esc(e.message)}</div>`;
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
  } catch (e) { $("regTf").innerHTML = `<option value="">Failed to load regulons</option>`; }
}

async function runRegulator() {
  const tf = $("regTf").value;
  if (!tf) return;
  $("regBtn").disabled = true;
  $("regStatus").textContent = "E-Flux flux recomputation…";
  try {
    const d = await api(`/sal/api/regulator?tf=${encodeURIComponent(tf)}&medium=${$("regMedium").value}`);
    const gr = d.growth_ratio;
    const cls = gr === null ? "mid" : (gr < 0.05 ? "lethal" : (gr < 0.95 ? "mid" : "ok"));
    const grTxt = gr === null ? "WT does not grow on this medium (cannot be judged)" : pct(gr);
    const reg = (d.regulon || []).slice(0, 14).map((r) =>
      `<span class="signchip ${r.sign > 0 ? "down" : "up"}" title="${r.sign > 0 ? "TF activates → after KO ↓0.3×" : "TF represses → after KO ↑2.5×"}">${esc(r.gene)}</span>`).join(" ");
    const blind = (d.blind || []).map((b) =>
      `<span class="signchip ${b.sign > 0 ? "down" : "up"}" style="opacity:.75">${esc(b.gene)}</span>`).join(" ");
    let prog = "";
    if (d.program) {
      const missing = (d.program.missing || []).length
        ? ` · not connected (${d.program.missing.length}): ${d.program.missing.slice(0, 6).map(esc).join(",")}` : "";
      prog = `<div class="blindbox"><b>${esc(d.program.zh)}</b> — most genes of this program are virulence genes outside the metabolic model; the SalCom measured TPM (median) is their only quantitative evidence source:
        ${_condStrip(d.program.medians, d.program.sig_cond)}${missing}</div>`;
    }
    let inf = "";
    if (d.inferred && (d.inferred.rows || []).length) {
      const chips = d.inferred.rows.map((r) =>
        `<span class="signchip" style="opacity:${r.in_gem ? 1 : 0.78}"
          title="${esc(d.inferred.on_zh)} ${r.tpm_on} TPM vs ${esc(d.inferred.off_zh)} ${r.tpm_off} TPM · log2FC ${r.log2fc}${r.in_gem ? " · in STM_v1_0" : " · outside the metabolic model"}">${esc(r.gene)} +${r.log2fc}${r.curated ? " ⊙" : ""}</span>`).join(" ");
      inf = `<div class="blindbox"><b>SalCom inferred candidate targets</b> ([computed] tier · ${esc(d.inferred.on_zh)} vs ${esc(d.inferred.off_zh)} ·
        ⊙${d.inferred.n_known} literature reproductions / ${d.inferred.n_novel} new candidates):${chips}<br>
        <span class="note">${esc(d.inferred.note)}</span></div>`;
    }
    $("regOut").innerHTML = `
      <div class="verdict ${cls}">${esc(d.tf)}${d.zh ? " · " + esc(d.zh) : ""} KO → growth ratio ${grTxt} (${esc(d.medium)})</div>
      <div class="nums">
        <span class="n">regulon<b>${d.n_regulon}</b></span>
        <span class="n">metabolic targets (E-Flux)<b>${d.n_metabolic}</b></span>
        <span class="n">targets not covered by the metabolic model<b>${d.n_blind}</b></span>
        ${d.inferred ? `<span class="n">inferred candidates<b>${d.inferred.n_novel}</b></span>` : ""}
        <span class="n">WT μ<b>${fmt(d.wt_growth, 3)}</b></span>
      </div>
      ${reg ? `<div class="legend" style="margin:4px 0">Metabolic targets (<span style="color:var(--accent)">↓ activated</span>/<span style="color:#3c7a2a">↑ de-repressed</span>):</div><div style="line-height:1.9">${reg}</div>` : ""}
      ${blind ? `<div class="blindbox">not covered by the metabolic model (virulence/membrane-protein genes, invisible to STM_v1_0; only the expression layer provides evidence): ${blind}</div>` : ""}
      ${prog}
      ${inf}
      <div class="note">${esc(d.note)}</div>`;
  } catch (e) { $("regOut").innerHTML = `<div class="err">${esc(e.message)}</div>`; }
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
      title="${esc(c.zh)}: ${v} TPM (median)${c.key === sigCond ? " · signature condition" : ""}"><i>${v >= 1 ? Math.round(v) : (v ? v.toFixed(1) : "")}</i><span>${_CN[i]}</span></div>`;
  }).join("");
  const legend = SALCOM_CONDS.map((c, i) => `<b>${_CN[i]}</b>${esc(c.zh)}`).join("　");
  return `<div class="tpm-strip" style="margin-top:8px;height:30px">${cells}</div>
    <div class="tpm-legend">${legend}<br>boxes = signature conditions · darker = higher expression (log scale) · hover for values</div>`;
}
function _strip(medians, sigCond) { return _condStrip(medians, sigCond); }
async function loadSalcomChips() {
  try {
    const d = await api("/sal/api/salcom");
    SALCOM_CONDS = d.conds || [];
    if (!d.available) {
      $("salcomChips").innerHTML = `<span class="note">salcom_tpm.json not built — run salmonella/build_salcom.py</span>`;
      return;
    }
    const snapOff = window.CMCORE && CMCORE.snapState && CMCORE.snapState() === "snapshot";   // P4a: 程序级查询需实时,快照模式构建期即禁(sweep 已过后的异步件)
    $("salcomChips").innerHTML = (d.programs || []).map((p, i) =>
      `<button class="cp-chip" data-p="${esc(p.key)}" onclick="SALPANEL.salcomProg('${esc(p.key)}')"${snapOff ? ' disabled title="the static snapshot does not include program-level expression queries — connect to the live service"' : ""}>${esc(p.zh)} <small style="color:var(--text-2)">${p.joined}/${p.n}</small></button>`).join("");
    SALPANEL.salcomProg("spi1");   // 默认亮一个程序
  } catch (e) { $("salcomChips").innerHTML = `<span class="err">Failed to load: ${esc(e.message)}</span>`; }
}
async function salcomProg(key) {
  $("salcomProg").innerHTML = '<span class="note">Computing program medians…</span>';
  document.querySelectorAll("#salcomChips .cp-chip").forEach((c) =>
    c.classList.toggle("on", c.dataset.p === key));
  try {
    const d = await api(`/sal/api/salcom?program=${encodeURIComponent(key)}`);
    if (!d.found) { $("salcomProg").innerHTML = `<div class="err">${esc(d.note)}</div>`; return; }
    const top = (d.top || []).map((t) => {
      const p4 = ["esp", "anae", "lowfe", "inspi2", "mac"].map((k) => `${k}=${t.tpm[k] ?? 0}`).join(" ");
      return `<tr><td><b>${esc(t.gene)}</b></td><td class="num">${p4}</td></tr>`;
    }).join("");
    const missing = (d.missing || []).length ? ` not connected: ${d.missing.map(esc).join(", ")}(strain divergence, honest gap)` : "";
    $("salcomProg").innerHTML = `
      <div class="nums"><span class="n">gene boxes<b>${d.n_joined}/${d.n_genes}</b></span></div>
      ${_strip(d.medians, d.sig_cond)}
      ${top ? `<table style="margin-top:14px"><tr><th>top genes of the signature conditions</th><th class="num">TPM (ESP secretion / anaerobic / iron-limited / InSPI2 acid induction / macrophage intracellular)</th></tr>${top}</table>` : ""}
      <div class="note">${esc(d.note)}${missing}</div>`;
  } catch (e) { $("salcomProg").innerHTML = `<div class="err">${esc(e.message)}</div>`; }
}
async function runSalcomGene() {
  const g = $("salcomGene").value.trim();
  if (!g) return;
  $("salcomBtn").disabled = true;
  $("salcomStatus").textContent = "…";
  try {
    const d = await api(`/sal/api/salcom?gene=${encodeURIComponent(g)}`);
    if (!d.found) { $("salcomOut").innerHTML = `<div class="err">${esc(d.note || "not connected")}</div>`; return; }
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
      ? `${prof[d.best_cond].tpm.toFixed(0)} TPM · genome-wide percentile${Math.round((prof[d.best_cond].pct || 0) * 100)}`
      : "—";
    $("salcomOut").innerHTML = `
      <div class="nums"><span class="n">Gene<b>${esc(d.gene)}</b></span><span class="n">SL1344 tag<b>${esc(d.tag)}</b></span>
        <span class="n">Peak condition<b>${esc(d.best_cond)}</b></span><span class="n">Peak value<b>${peak}</b></span></div>
      <div style="margin-top:8px">${rows}</div>
      <div class="note">TPM = SalCom v2 measurements (${esc(d.how === "a" ? "direct SL1344 annotation name" : "joined by identical protein sequence (same md5)")}); P = genome-wide percentile under the same condition.</div>`;
  } catch (e) { $("salcomOut").innerHTML = `<div class="err">${esc(e.message)}</div>`; }
  finally { $("salcomBtn").disabled = false; $("salcomStatus").textContent = ""; }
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
const TNAME = { alone: "alone", wt: "+ wild-type", engineered: "+ engineered (ADI)", slc: "+ SLC (synchronized lysis)" };
let _tumorArgdep = 1.0;

async function runTumor() {
  $("tumorBtn").disabled = true;
  $("tumorOut").innerHTML = '<span class="note">Running the co-culture simulation (4 scenarios × Monte-Carlo uncertainty)…</span>';
  try {
    const d = await api(`/sal/api/tumor?dose=${$("cp-dose").value}&kill=${$("cp-kill").value}` +
      `&tgrowth=${$("cp-tgrowth").value}&quorum=${$("cp-quorum").value}&argdep=${_tumorArgdep}`);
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
      `<text x="${((L + W - R) / 2).toFixed(1)}" y="${H - 6}" text-anchor="middle" font-size="11" fill="#4a5563">Time (arbitrary units)</text>` +
      `<text x="${L - 34}" y="${T + 4}" font-size="10" fill="#4a5563">Tumor burden</text>` +
      `<text x="${W - R + 6}" y="${T + 4}" font-size="10" fill="#3a7ca5">Bacterial load</text>`;
    // SLC 裂解事件竖标线
    (d.slc.events || []).forEach((ev) => {
      g += `<line x1="${X(ev.t).toFixed(1)}" y1="${T}" x2="${X(ev.t).toFixed(1)}" y2="${H - B}" stroke="#8e44ad" stroke-width="1" stroke-dasharray="2 3" opacity="0.7"/>` +
        `<text x="${X(ev.t).toFixed(1)}" y="${T - 5}" text-anchor="middle" font-size="9" fill="#8e44ad">lysis ${ev.t}</text>`; });
    const layer = (s, w) => (U && U[s] ? band(U[s], TCOLOR[s]) : "") + line(S[s], "tumor", Y, TCOLOR[s], w);
    const svg = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="max-width:100%;background:#fff;border:1px solid var(--border);border-radius:8px">${g}` +
      layer("alone", 2) + layer("wt", 2) + layer("engineered", 2.6) + layer("slc", 2.6) +
      line(S.engineered, "bact", YB, "#3a7ca5", 1.4, 1) + line(S.slc, "bact", YB, "#8e44ad", 1.4, 1) +
      `<g font-size="10">` + Object.keys(TCOLOR).map((s) =>
        `<rect x="${L + 8}" y="${T + 6 + Object.keys(TCOLOR).indexOf(s) * 14}" width="18" height="3" fill="${TCOLOR[s]}"/>` +
        `<text x="${L + 31}" y="${T + 10 + Object.keys(TCOLOR).indexOf(s) * 14}" fill="#4a5563">${TNAME[s]}</text>`).join("") +
      // 两条虚线菌载曲线各给图例(紫色 SLC 菌载原先无条目,读成蓝线的延续)
      `<line x1="${L + 8}" y1="${T + 64}" x2="${L + 26}" y2="${T + 64}" stroke="#3a7ca5" stroke-width="1.4" stroke-dasharray="4 3"/><text x="${L + 31}" y="${T + 67}" fill="#4a5563">engineered load (right axis)</text>` +
      `<line x1="${L + 8}" y1="${T + 78}" x2="${L + 26}" y2="${T + 78}" stroke="#8e44ad" stroke-width="1.4" stroke-dasharray="4 3"/><text x="${L + 31}" y="${T + 81}" fill="#4a5563">SLC load (right axis)</text></g></svg>`;
    const mb = d.peaks_bact;
    $("tumorOut").innerHTML = `
      <div style="font-size:.93rem;line-height:1.7"><b>Final tumor burden (relative to tumor-alone):</b>
        + wild-type <b style="color:${TCOLOR.wt}">${d.tumor_vs_alone.wt}%</b> ·
        + engineered <b style="color:${TCOLOR.engineered}">${d.tumor_vs_alone.engineered}%</b> ·
        +SLC <b style="color:${TCOLOR.slc}">${d.tumor_vs_alone.slc}%</b>
        <span class="note">| SLC lysis events ${d.slc.cycles} · payload peak ${d.slc.p_peak} ·
        bacterial-load peak, engineered ${mb.engineered} vs SLC ${mb.slc}(<b>self-limited ${d.peaks_bact.engineered > 0 ? (mb.engineered / (mb.slc || 1e-9)).toFixed(1) : "—"}×</b>)</span><br>
        <span class="note">tumor phenotype <b>${esc(d.ass1)}</b> · engine <b>${d.engine === "surface" ? "FBA response-surface interpolation" : "stepwise FBA solving"}</b> · uncertainty band = Monte-Carlo ${d.unc_n} draws (P5–P95)</span></div>
      ${svg}
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">${["glc", "arg", "lac"].map((k, i) =>
        _miniNutrient(S, k, ["glucose", "Arginine", "lactate"][i], W / 3 - 8)).join("")}</div>
      <div class="note">${esc(d.note)}</div>
      <div class="note">Basis:${d.refs.map((r) => `<a href="https://doi.org/${esc(r.doi)}" target="_blank" rel="noopener">${esc(r.k)}</a>`).join(" · ")}</div>`;
    if ($("landWrap").style.display !== "none") runLandscape();
  } catch (e) { $("tumorOut").innerHTML = `<div class="err">${esc(e.message)}</div>`; }
  finally { $("tumorBtn").disabled = false; }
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
  $("landOut").innerHTML = '<span class="note">scanning the design space (15×15 dose-kill grid × 3 scenarios; ~20 s on first run — 675 trajectories interpolated per cell; identical parameters return instantly)…</span>';   // 冷启动实测 17.7 s,旧文「约 1 s」差 18 倍会被当卡死重试
  try {
    const d = await api(`/sal/api/tumor/landscape?tgrowth=${$("cp-tgrowth").value}&quorum=${$("cp-quorum").value}&argdep=${_tumorArgdep}`);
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
        `<title>dose ${d.dose[di]} · kill ${d.kill[ki]} → final ${v}%</title></rect>`; }
    const er = d.final_pct[_landScen].flat().filter((v) => v < d.eradication_pct).length;
    $("landOut").innerHTML = `
      <div style="font-size:.9rem"><b>Therapeutic window (${esc(_landScen === "engineered" ? "engineered/ADI" : _landScen === "slc" ? "SLC synchronized lysis" : "wild-type")}):</b>
        clearance cells (<${d.eradication_pct}%) <b>${er}/${nD * nK}</b> · tumor phenotype ${esc(d.ass1)} · <span class="note">click any cell → syncs the sliders and re-runs the timeline</span></div>
      <svg width="${PX + nD * CW + 14}" height="${PY + nK * CH + 34}" style="max-width:100%;background:#fff;border:1px solid var(--border);border-radius:8px;margin-top:6px">
        ${cells}
        ${[0, .25, .5, .75, 1].map((f) => `<text x="${PX + f * (nD * CW)}" y="${PY + nK * CH + 13}" font-size="9" fill="#55606e" text-anchor="middle">${(d.dose[0] + f * (d.dose[nD - 1] - d.dose[0])).toFixed(2)}</text>`).join("")}
        ${[0, .5, 1].map((f) => `<text x="${PX - 6}" y="${PY + (1 - f) * (nK * CH) + 3}" font-size="9" fill="#55606e" text-anchor="end">${(d.kill[0] + f * (d.kill[nK - 1] - d.kill[0])).toFixed(2)}</text>`).join("")}
        <text x="${PX + nD * CW / 2}" y="${PY + nK * CH + 27}" font-size="10" fill="#4a5563" text-anchor="middle">bacterial dose</text>
        <text transform="translate(13,${PY + nK * CH / 2}) rotate(-90)" font-size="10" fill="#4a5563" text-anchor="middle">payload kill rate</text>
      </svg>
      <div class="note">Color = final tumor burden % (relative to untreated): green = strong inhibition → red = ineffective. The clearance region moves with scenario/phenotype — the engineered strain wins on ASS1⁻ dependent tumors; SLC trades a <b>self-limited load</b> for equivalent inhibition (safety), and on ASS1⁺ it relies on direct payload killing to cover arginine-deprivation failure.</div>`;
  } catch (e) { $("landOut").innerHTML = `<div class="err">${esc(e.message)}</div>`; }
}
/* ── T-c 空间定植: 三联静态学术图(小倍数环图时程 + 核占比曲线 + 机制对比) ──
   the old "play concentric-ring animation" was retired (same rationale as the W12 rod-animation retirement — animation carried no information).
   替代:① frames 4 快照小倍数(同一色标,看积累过程) ② selectivity 每步核占比
   曲线 ③ 被动滞留 vs 缺氧门控分布条(shells.retention×fnr 前端派生,回答"为什么")。 */
async function runSpatial() {
  $("spatBtn").disabled = true;
  $("spatOut").innerHTML = '<span class="note">Running spatial colonization (per-shell metabolic solving + reaction-diffusion-chemotaxis)…</span>';
  try {
    const src = $("spatSrc").value;
    const d = await api(`/sal/api/spatial?chi=${$("cp-chi").value}&clear=${$("cp-clear").value}&src=${src}`);
    const sh = d.shells, N = d.n_shells, W = 560, H = 240, L = 46, R = 18, T = 14, B = 42;
    const bx = (i) => L + (i / (N - 1)) * (W - L - R);
    const ny = (v) => (H - B) - v * (H - T - B);
    const prof = (vals, mx, col, w) => { const m = mx || Math.max(...vals) || 1; let p = "";
      vals.forEach((v, i) => { p += (i ? "L" : "M") + bx(i).toFixed(1) + " " + ny(v / m).toFixed(1) + " "; });
      return `<path d="${p}" fill="none" stroke="${col}" stroke-width="${w}"/>`; };
    const bfin = d.frames[d.frames.length - 1].B;
    const ax = _axes(W, H, L, R, T, B, [{f: 0, l: "0"}, {f: .5, l: ((N - 1) / 2).toFixed(0)}, {f: 1, l: String(N - 1)}],
      [{f: 0, l: "0"}, {f: .5, l: "0.5"}, {f: 1, l: "1"}], "Shell (0 = rim → necrotic core)", "Normalized value");
    const svg = `<svg width="${W}" height="${H}" style="max-width:100%;background:#fff;border:1px solid var(--border);border-radius:8px">${ax}${prof(sh.map((s) => s.o2), null, "#3a7ca5", 2)}${prof(sh.map((s) => s.flow), 1, "#aeb9c4", 2)}${prof(sh.map((s) => s.fnr), 1, "#c0392b", 2.4)}${prof(bfin, null, "#2a7f62", 3)}</svg>`;
    $("spatOut").innerHTML = `
      <div style="font-size:.93rem;line-height:1.7"><b>Core : rim colonization selectivity = ${d.core_rim_ratio} : 1</b> · <b style="color:var(--accent)">${Math.round(d.final_core_frac * 100)}%</b> of bacteria in the hypoxic core
        <span class="note">| passive-retention core share ${d.mechanism.passive_trap_core_frac}(blood-flow stagnation retention — physically universal, happens without tumor recognition) vs hypoxia gating ${d.mechanism.o2_gated_core_frac}(after the FNR hypoxia gate is applied — the excess is the tumor-core-specific colonization brought by T3SS/adhesion)</span><br>
        <span class="note">O₂ gradient calibration: k=<b>${d.calib.k}</b> (pinned by data, manual set ${d.calib.k_hand})· ${esc(d.calib.method)}</span></div>
      ${svg}
      <div class="note"><span style="color:#3a7ca5">━</span> O₂ <span style="color:#aeb9c4">━</span> blood flow <span style="color:#c0392b">━</span> FNR/T3SS <span style="color:#2a7f62">━</span> bacterial distribution (each normalized to its own maximum)</div>
      <div class="note">${esc(d.calib.note)}</div>`;
    $("spatAnim").innerHTML = _spatStatic(d);
  } catch (e) { $("spatOut").innerHTML = `<div class="err">${esc(e.message)}</div>`; }
  finally { $("spatBtn").disabled = false; }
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
  const PW = 104, PH = 146, R0 = 42, GAP = 12;
  let multi = "";
  frames.forEach((f, i) => {
    const x0 = 8 + i * (PW + GAP), cx = x0 + PW / 2, cy = 66;
    multi += _spatRing(cx, cy, R0, f.B, Math.max(...f.B) || 1, N);
    multi += `<circle cx="${cx}" cy="${cy}" r="${R0 + 2}" fill="none" stroke="#c9d2cc" stroke-width="0.8"/>`;
    multi += `<text x="${cx}" y="${cy - R0 - 6}" text-anchor="middle" font-size="9" font-weight="600" fill="#4a5563">${esc(f.tag)} · t=${f.t}</text>`;
    multi += `<text x="${cx}" y="${cy + R0 + 15}" text-anchor="middle" font-size="9" fill="${i === frames.length - 1 ? "#a35242" : "#6d7873"}" font-weight="${i === frames.length - 1 ? 700 : 400}">in core ${coreOf(f.B)}%</text>`;
    multi += `<text x="${cx}" y="${cy + R0 + 26}" text-anchor="middle" font-size="7.5" fill="#6d7873">total bacteria ${totOf(f.B).toFixed(2)}</text>`;
    if (i === 0) {
      multi += `<text x="${cx + R0 + 4}" y="${cy - 2}" font-size="7.5" fill="#6d7873">vessel rim</text>`;
      multi += `<text x="${cx - 2}" y="${cy + 3}" text-anchor="middle" font-size="7.5" fill="#2a7f62" font-weight="700">core</text>`;
    }
  });
  const multiW = 8 + frames.length * PW + (frames.length - 1) * GAP + 34;
  const svgMulti = `<svg width="${multiW}" height="${PH}" viewBox="0 0 ${multiW} ${PH}" style="max-width:100%;background:#fff;border:1px solid var(--border);border-radius:8px"><defs><linearGradient id="spatGreen" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="rgba(42,127,98,0.05)"/><stop offset="1" stop-color="rgba(42,127,98,0.92)"/></linearGradient></defs>${multi}<rect x="${multiW - 26}" y="30" width="10" height="72" rx="2" fill="url(#spatGreen)" stroke="#e3e7ea" stroke-width="0.6"/><text x="${multiW - 30}" y="26" font-size="7.5" fill="#6d7873" text-anchor="end">relative density</text><text x="${multiW - 30}" y="108" font-size="7.5" fill="#6d7873" text-anchor="end">0→per-frame max</text></svg>`;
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
    `<text x="${CL}" y="${CH - 8}" font-size="7.5" fill="#55606e">t = 0</text><text x="${CW - CR}" y="${CH - 8}" text-anchor="end" font-size="7.5" fill="#55606e">simulation time (h)</text>` +
    `<text x="${(CL + CW - CR) / 2}" y="${CH - 8}" text-anchor="middle" font-size="7.5" fill="#55606e">after injection → colonizing the core</text></svg>`;
  // ③ 机制对比: 被动滞留(普适) vs 缺氧门控(选择) — shells.retention×fnr 前端派生
  const passive = sh.map((s) => s.retention), gated = sh.map((s) => s.retention * s.fnr);
  const mm = Math.max(...passive, ...gated) || 1;
  const BW = 330, BH = 92, BL = 96, BTop = 16, segW = (BW - BL - 40) / N;
  const shellCol = (r) => { const u = r / (N - 1); return `rgba(42,127,98,${(0.25 + 0.65 * u).toFixed(2)})`; };  // 浅=边缘 深=核
  const bar = (vals, y) => vals.map((v, r) =>
    `<rect x="${(BL + r * segW).toFixed(1)}" y="${y}" width="${(segW + 0.4).toFixed(1)}" height="16" fill="${shellCol(r)}" opacity="${(0.25 + 0.75 * (v / mm)).toFixed(2)}" stroke="#fff" stroke-width="0.4"><title>shell ${r}${r >= N / 2 ? "(core half)" : ""} · value ${v.toFixed(2)}</title></rect>`).join("") +
    `<line x1="${(BL + (N / 2) * segW).toFixed(1)}" y1="${y - 3}" x2="${(BL + (N / 2) * segW).toFixed(1)}" y2="${y + 19}" stroke="#4a5550" stroke-width="0.8" stroke-dasharray="2.5 2"/>`;
  const svgMech = `<svg width="${BW}" height="${BH}" viewBox="0 0 ${BW} ${BH}" style="max-width:100%;background:#fff;border:1px solid var(--border);border-radius:8px">` +
    `<text x="${BL - 6}" y="${BTop + 12}" text-anchor="end" font-size="8.5" fill="#4a5563">passive retention<tspan font-size="7" fill="#6d7873">(universal)</tspan></text>` +
    bar(passive, BTop) +
    `<text x="${BL + N * segW + 6}" y="${BTop + 12}" font-size="8.5" font-weight="700" fill="#6d7873">core ${Math.round(d.mechanism.passive_trap_core_frac * 100)}%</text>` +
    `<text x="${BL - 6}" y="${BTop + 46}" text-anchor="end" font-size="8.5" fill="#4a5563">hypoxia-gated<tspan font-size="7" fill="#6d7873">(selective)</tspan></text>` +
    bar(gated, BTop + 34) +
    `<text x="${BL + N * segW + 6}" y="${BTop + 46}" font-size="8.5" font-weight="700" fill="#a35242">core ${Math.round(d.mechanism.o2_gated_core_frac * 100)}%</text>` +
    `<text x="${BL}" y="${BH - 6}" font-size="7.5" fill="#55606e">left = vessel rim</text>` +
    `<text x="${BL + N * segW}" y="${BH - 6}" text-anchor="end" font-size="7.5" fill="#55606e">right = necrotic core (dashed = core-half boundary)</text></svg>`;
  return `<div style="display:flex;gap:14px;flex-wrap:wrap;margin-top:10px;align-items:flex-start">
    <div style="flex:0 0 auto">
      <div class="note" style="margin-bottom:4px">Tumor-section time course · rim → core · green = relative bacterial density (each frame normalized independently; the dark peak ring migrates toward the core over time)</div>
      ${svgMulti}
    </div>
    <div style="flex:1;min-width:300px;display:flex;flex-direction:column;gap:8px">
      <div><div class="note" style="margin-bottom:4px">nucleus share time course (computed at every step)</div>${svgCurve}</div>
      <div><div class="note" style="margin-bottom:4px">Why bacteria gather in the tumor core — passive retention does not select tumors; hypoxia gating does</div>${svgMech}</div>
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
  try {
    if (!_VESSEL[which]) {
      $("vesselOut").innerHTML = '<span class="note">Fetching the real O₂ field (once, on first use or structure switch)…</span>';
      _VESSEL[which] = await api(`/sal/api/realvessel?which=${encodeURIComponent(which)}&o2k=0.08&fnrthr=0.5`);
    }
    _renderVessel();
  } catch (e) { $("vesselOut").innerHTML = `<div class="err">${esc(e.message)}</div>`; }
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
      // μ 底图: 顺序绿(0=近白·不长 → 1=深绿·有氧呼吸平台); FNR 阈值等值线=深蓝灰
      const u = Math.max(0, Math.min(1, mu[i][j] / muMax));
      r = 247 + u * (22 - 247); g = 250 + u * (84 - 250); b = 248 + u * (62 - 248);
      if ((j + 1 < cols && (f - thr) * (_fnrOf(d.o2_field[i][j + 1], o2k) - thr) < 0) ||
          (i + 1 < rows && (f - thr) * (_fnrOf(d.o2_field[i + 1][j], o2k) - thr) < 0)) {
        r = 30; g = 45; b = 58; }
    } else {
      // O₂ 底图: 顺序蓝(0=深蓝·缺氧 → 1=近白·灌注);FNR 激活=绿罩;阈值等值线=中性深蓝灰
      // （旧版 RdBu 饱和红绿对红绿色盲不友好且刺眼,已退役;等值线原深绿 #0e4a30 在 tritan 下贴蓝底,CVD 批换 #1e2d3a）
      if (o < 0.5) { const u = o / 0.5; r = 31 + u * 96; g = 78 + u * 100; b = 121 + u * 91; }
      else { const u = (o - 0.5) / 0.5; r = 127 + u * 115; g = 178 + u * 68; b = 212 + u * 34; }
      const alpha = f > thr ? 0.42 * f : 0;                            // 绿色 FNR 门叠加(半透明)
      r = r * (1 - alpha) + 34 * alpha; g = g * (1 - alpha) + 139 * alpha; b = b * (1 - alpha) + 87 * alpha;
      // 阈值等值线: 与右/下邻元穿越阈值 → 该元深绿(放大后成界线)
      if ((j + 1 < cols && (f - thr) * (_fnrOf(d.o2_field[i][j + 1], o2k) - thr) < 0) ||
          (i + 1 < rows && (f - thr) * (_fnrOf(d.o2_field[i + 1][j], o2k) - thr) < 0)) {
        r = 30; g = 45; b = 58; }
    }
    im.data[k] = r; im.data[k + 1] = g; im.data[k + 2] = b; im.data[k + 3] = 255;
  }
  octx.putImageData(im, 0, 0);
  let W = 520, H = Math.round((W * rows) / cols);
  if (H > 400) { H = 400; W = Math.round((H * cols) / rows); }         // 高图限幅,保持纵横比
  const muDis = !mu, muTip = muDis ? 'title="the surface table has no O₂ axis; rebuild tumor_bac_surface.npz"' : "";
  $("vesselOut").innerHTML = `
    <div style="font-size:.93rem"><b>Real tumor-vessel O₂ field · ${esc(_vesselWhich)}</b>
      <span class="note">| hypoxia (O₂&lt;0.2, ≈38 µM) <b>${Math.round((d.hypoxic_frac || 0) * 100)}%</b> · zero-flow stagnant vessel edges <b>${d.retention_edges || 0}/${d.n_edges || 0} (${Math.round((d.retention_frac || 0) * 100)}%)</b> · FNR on <b id="vFnPct">—</b> (gate midpoint K=0.08, ≈15 µM — the two thresholds use different conventions; the FNR region is a strict subset)</span></div>
    <div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap">
      <button class="cp-btn ghost cp-vchan ${_vChan === "o2" ? "on" : ""}" data-c="o2" style="padding:3px 10px">O₂ field × FNR gate</button>
      <button class="cp-btn ghost cp-vchan ${_vChan === "mu" ? "on" : ""}" data-c="mu" style="padding:3px 10px" ${muTip}>growth rate µ (per-pixel GEM solution)</button>
    </div>
    <canvas id="vCv" width="${W}" height="${H}" style="max-width:100%;border-radius:8px;border:1px solid var(--border);margin-top:8px;cursor:crosshair"></canvas>
    <div style="display:flex;align-items:center;gap:8px;margin-top:6px;font-size:.72rem;color:var(--text-2);flex-wrap:wrap">
      ${_vChan === "mu"
        ? `<span>µ low (anaerobic fermentation ${mum.mu_anoxic != null ? mum.mu_anoxic.toFixed(2) : "—"} /h)</span><span style="width:130px;height:10px;border-radius:4px;border:1px solid var(--border);background:linear-gradient(90deg,rgb(247,250,248),rgb(22,84,62))"></span><span>high (aerobic respiration ${mum.mu_max != null ? mum.mu_max.toFixed(2) : "—"} /h)</span>
           <span style="display:inline-flex;align-items:center;gap:4px"><span style="width:13px;height:2.4px;background:#1e2d3a"></span>FNR/T3SS activation-threshold contour</span>
           <span style="flex-basis:100%">µ = per-pixel solution of the STM genome-scale metabolic model: O₂ from the real field, nutrients uniform across the field (no per-pixel nutrient measurements — honest gap); the growth dynamic range of a facultative anaerobe sets the color scheme. Directional prediction, wet-lab validation needed.</span>`
        : `<span>O₂ low</span><span style="width:130px;height:10px;border-radius:4px;border:1px solid var(--border);background:linear-gradient(90deg,rgb(31,78,121),rgb(127,178,212),rgb(242,246,246))"></span><span>high (well perfused)</span>
           <span style="display:inline-flex;align-items:center;gap:4px"><span style="width:13px;height:13px;border-radius:3px;background:rgba(34,139,87,.5)"></span>FNR active (selective bacterial colonization)</span>
           <span style="display:inline-flex;align-items:center;gap:4px"><span style="width:13px;height:2.4px;background:#1e2d3a"></span>activation-threshold contour</span>
           <span style="flex-basis:100%">Units: the O₂ value = fraction of air saturation (1.0 ≈ 190 µM dissolved O₂ @37°C; 1% O₂ gas phase ≈ 0.048 air saturation ≈ 9 µM); tumor hypoxic regions 1–2% O₂ gas phase ≈ 0.05–0.095 air saturation ≈ 9–18 µM. FNR literature anchor: the second-order rate of O₂ inactivation of the [4Fe-4S] cluster k₁ ≈ 250 M⁻¹s⁻¹ (activity half-life ~15 s at air saturation), and the in-vivo FNR switch band = 0–10% air saturation — default K = 0.08 (≈15 µM) sits toward the upper end of the band (nearer the off side); the slider remains a dose parameter.</span>`}
    </div>
    <div class="note" id="vProbe">hover for local values · <a href="#" id="vPng">export the current channel as a full-resolution PNG</a></div>`;
  document.querySelectorAll(".cp-vchan").forEach((c) => c.onclick = () => { _vChan = c.dataset.c; _renderVessel(); });
  const cv = $("vCv"), ctx = cv.getContext("2d");
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
  ctx.drawImage(off, 0, 0, W, H);
  let on = 0; for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) if (_fnrOf(d.o2_field[i][j], o2k) > thr) on++;
  $("vFnPct").textContent = Math.round((100 * on) / (rows * cols)) + "%";
  cv.onmousemove = (ev) => { const rc = cv.getBoundingClientRect();
    const j = Math.floor(((ev.clientX - rc.left) / rc.width) * cols), i = Math.floor(((ev.clientY - rc.top) / rc.height) * rows);
    if (i < 0 || j < 0 || i >= rows || j >= cols) return;
    const o = d.o2_field[i][j], f = _fnrOf(o, o2k);
    const muSeg = _vChan === "mu" && mu ? ` · μ = <b>${mu[i][j].toFixed(3)}</b> /h` : "";
    $("vProbe").innerHTML = `position [${i},${j}] · O₂ = <b>${o.toFixed(2)}</b> · FNR = <b>${f.toFixed(2)}</b> ${f > thr ? "● T3SS on (colonizing)" : "○ silent (immune-clearance zone)"}${muSeg} · <a href="#" id="vPng">export the current channel as a full-resolution PNG</a>`; };
  // 导出走事件委托挂容器(vProbe)上:mousemove 重写 innerHTML 会换掉 <a>,直挂其上的 onclick 一次悬停后就随旧节点销毁(导出静默失效);
  // onclick 属性赋值幂等,重渲染不会叠加监听
  $("vProbe").onclick = (ev) => {
    const a = ev.target && ev.target.closest && ev.target.closest("#vPng");
    if (!a) return;
    ev.preventDefault();                    // PNG 带不了 header → fetch blob 再下载
    (async () => { try { const r = await window.CMCORE.apiFetch(`/sal/api/vesselimg?which=${_vesselWhich}&o2k=${o2k}&fnrthr=${thr}&chan=${_vChan}`, { headers: { "X-Auth-Token": AUTH_TOKEN } });
      const el2 = document.createElement("a"); el2.href = URL.createObjectURL(await r.blob());
      el2.download = `vessel_${_vesselWhich}_${_vChan}_o2k${o2k}_thr${thr}.png`; el2.click(); } catch (e) {} })();
  };
}

/* ══════════════════════════════════════════════════════════════
   ⑧ 药物靶点 — 必需基因 × ESM 序列佐证 × 已知药物
   （逐药演示的「抗生素」子块已按需求下线——药物靶点三条线索保留;
     /sal/api/antibiotic 端点仍在,只是不再有 UI 入口）
   ══════════════════════════════════════════════════════════════ */
async function runTargets() {
  $("tgtBtn").disabled = true;
  $("tgtStatus").textContent = "Whole-genome knockout scan + intracellular stress batch scan running (first run ~3 s)…";
  try {
    const d = await api("/sal/api/drugtargets");
    const cls = (c) => c === "essential inside and out" ? "var(--warn)" : c === "unaffected" ? "#6d7873" : "#7c3aed";
    const rows = (d.top || []).map((x) =>
      `<tr><td><b>${esc(x.gene)}</b></td><td class="num">${fmt(x.ko_growth, 2)}</td>
       <td class="num">${x.esm_prob != null ? fmt(x.esm_prob, 2) : "—"}</td>
       <td class="num">${fmt(x.scv_ratio, 2)}</td>
       <td><span style="color:${cls(x.env_class)};font-size:.78rem">${esc(x.env_class || "—")}</span></td>
       <td>${x.known_drug ? _tierChip(x.drug_tier) + esc(x.known_drug) : '<span style="color:var(--warn)">new-target candidate</span>'}</td></tr>`).join("");
    const scv = d.scv || {};
    let scvHtml = "";
    if (scv.families) {
      const famRows = Object.entries(scv.families).flatMap(([fam, lst]) => {
        const hits = lst.filter((x) => x.verdict !== "unaffected");
        return hits.length ? [`<tr><td rowspan="${hits.length}">${esc(fam)}</td>
          <td><b>${esc(hits[0].gene)}</b></td><td class="num">${fmt(hits[0].rich_ratio, 2)}</td>
          <td class="num">${fmt(hits[0].scv_ratio, 2)}</td><td>${esc(hits[0].verdict)}</td></tr>`,
          ...hits.slice(1).map((x) => `<tr><td><b>${esc(x.gene)}</b></td><td class="num">${fmt(x.rich_ratio, 2)}</td>
          <td class="num">${fmt(x.scv_ratio, 2)}</td><td>${esc(x.verdict)}</td></tr>`)]
          : [`<tr><td>${esc(fam)}</td><td colspan="4" style="color:var(--text-3)">all unaffected (${lst.length} genes measured)</td></tr>`];
      });
      scvHtml = `
      <details style="margin-top:8px"><summary style="cursor:pointer;font-size:.8rem;color:var(--text-2);user-select:none">
        Intracellular stress-state target families (${esc(scv.medium)} · WT μ=${fmt(scv.wt, 3)} · ${scv.n_scv_essential} intracellular-specific essentials)</summary>
        <table style="margin-top:5px"><tr><th>Target family</th><th>Genes</th><th class="num">rich survival</th><th class="num">SCV survival</th><th>Reading</th></tr>${famRows.join("")}</table>
        <div class="note" style="margin-top:5px">${esc(scv.note)}</div></details>`;
    }
    $("tgtOut").innerHTML = `
      <div class="nums"><span class="n">model-called essential (candidate targets)<b>${d.n_essential}</b></span></div>
      <table><tr><th>Gene</th><th class="num">KO growth</th><th class="num">ESM p</th><th class="num" title="KO/WT survival ratio under the M9_SCV intracellular stress state">SCV survival</th><th>Intracellular reading</th><th>Known drug / new target</th></tr>${rows}</table>
      ${scvHtml}
      <div class="note">${esc(d.note)}</div>
      ${_honestyBox(d.honesty)}`;
  } catch (e) { $("tgtOut").innerHTML = `<div class="err">${esc(e.message)}</div>`; }
  finally { $("tgtBtn").disabled = false; $("tgtStatus").textContent = ""; }
}

/* ══════════════════════════════════════════════════════════════
   W5 ⑨ 闭环 — 主动学习 × traDIS 互验
   ══════════════════════════════════════════════════════════════ */
async function runPrio() {
  $("prioBtn").disabled = true;
  $("loopStatus").textContent = "Ranking (metabolic model × sequence probe cross-scoring; cold-start first run ~30 s)…";
  try {
    const d = await api("/sal/api/prioritize");
    const rows = (d.top || []).map((x) =>
      `<tr><td><b>${esc(x.gene)}</b></td><td>${x.robust ? '<span style="color:var(--warn)">robust disagreement</span>' : esc(x.category)}</td><td class="num">${fmt(x.gem_min, 2)} / ${fmt(x.gem_rich, 2)}</td><td class="num">${fmt(x.esm_prob, 2)}</td><td class="num">${x.eig != null ? fmt(x.eig, 2) : "—"}</td><td>${x.tnseq ? esc(x.tnseq) : "unmeasured"}</td><td class="num">${fmt(x.score, 2)}</td></tr>`).join("");
    $("prioOut").innerHTML = `
      <div class="nums">
        <span class="n">scored metabolic genes<b>${d.n_scored}</b></span>
        <span class="n">cross-module disagreement<b>${d.n_disagreement}</b></span>
        <span class="n">robust disagreement<b>${d.n_robust}</b></span>
        <span class="n">measured by traDIS<b>${d.n_tnseq_annotated}</b></span>
      </div>
      <table><tr><th>gene</th><th>class</th><th class="num" title="GEM minimal / rich medium single-deletion growth">GEM minimal/rich</th><th class="num">ESM p</th><th class="num" title="SalFit essential-head 5-fold ensemble variance (approximate posterior uncertainty); large fold disagreement = genuine model uncertainty">EIG</th><th>traDIS</th><th class="num">score</th></tr>${rows}</table>
      <div class="note">${esc(d.note)}</div>
      ${_honestyBox(d.honesty)}`;
  } catch (e) { $("prioOut").innerHTML = `<div class="err">${esc(e.message)}</div>`; }
  finally { $("prioBtn").disabled = false; $("loopStatus").textContent = ""; }
}
async function runTnseq() {
  $("tnBtn").disabled = true;
  $("loopStatus").textContent = "Cross-validating conditional essentiality × in-vivo colonization/rich-medium screens (~5 s)…";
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
        <span class="n">14028 rich Tn-seq (re-analysis) ES<b>${rc.n_es}</b>·GD<b>${rc.n_gd}</b></span>
        <span class="n">∩GEM rich-essential agreement<b>${g.agree}</b>/${rc.n_es} (${g.es_agree_rate != null ? pct(g.es_agree_rate) : "—"})</span>
        <span class="n">14028 essentials missed by DEG1011<b>${v.es_not_deg_n}</b></span>
      </div>
      <details><summary>rich-dimension three-way disagreement (GEM × 14028 Tn-seq × DEG1011)</summary>
        <table><tr><th>Direction</th><th class="num">n</th><th>Genes</th></tr>
        <tr><td>14028 essential · GEM rich has a bypass</td><td class="num">${g.gem_miss_n}</td><td>${missG}</td></tr>
        <tr><td>GEM essential · rich-bypass class (Tn-seq NE)</td><td class="num">${g.gem_over_n}</td><td>${overG}</td></tr>
        <tr><td>14028 essential · missed by the DEG1011 screen (proof the screen is incomplete)</td><td class="num">${v.es_not_deg_n}</td><td>${nd}</td></tr></table></details>
      <div class="note">${esc(rc.note)}</div>`;
    }
    const gc = d.glmvcd || {};
    let glmHtml = "";
    if (gc.available) {
      const fate = gc.orig_es_fate || {}, sat = gc.sat_of_ourside_by_origES_fate || {};
      const num = (x) => (x != null ? x : "—");
      glmHtml = `
            <div class="nums">
        <span class="n">original table (doi:10.57745/GLMVCD) ES<b>${(gc.orig_counts || {}).ES ?? "—"}</b></span>
        <span class="n">joined by gene-name matching<b>${gc.n_joined_by_name ?? "—"}</b></span>
        <span class="n">agreement of this site's ES with the original list<b>${gc.our_es_purity_vs_origES != null ? pct(gc.our_es_purity_vs_origES) : "—"}</b></span>
      </div>
      <details><summary>original table × this site's re-analysis — quantified comparison of "ES 253 vs original 495"</summary>
        <table><tr><th>original ES (${Object.values(fate).reduce((a, b) => a + b, 0)} joined) ends up on this site</th><th class="num">n</th><th class="num">saturation on this site</th></tr>
        <tr><td>still ES (clean empty segments kept)</td><td class="num">${fate.ES || 0}</td><td class="num">${num(sat.ES)}</td></tr>
        <tr><td>downgraded GD (mid-segment insertions partially filled)</td><td class="num">${fate.GD || 0}</td><td class="num">${num(sat.GD)}</td></tr>
        <tr><td>downgraded NE (heavily filled)</td><td class="num">${fate.NE || 0}</td><td class="num">${num(sat.NE)}</td></tr></table>
        <div class="note">${esc(gc.join_note || "")}</div></details>
      <div class="note">${esc(gc.note)}</div>`;
    }
    $("tnOut").innerHTML = `
      <div class="nums">
        <span class="n">traDIS genes (measured in vivo)<b>${d.n_tradis_genes}</b></span>
        <span class="n">∩GEM cross-validated<b>${d.n_in_gem_measured}</b></span>
        <span class="n">hosts<b>${Object.values(d.hosts).map(esc).join("·")}</b></span>
      </div>
      <table><tr><th>GEM essentiality bucket</th><th class="num">n</th><th class="num">measured in vivo</th><th class="num">in-vivo attenuation rate</th><th class="num">vs non-essential</th></tr>${bk}</table>
      <details><summary>Top genes fully attenuated in every host (fitness = log2(output/input); -15 = zero recovery)</summary>
        <table><tr><th>Gene</th><th>GEM bucket</th><th class="num">min fitness</th><th>Product</th></tr>${hits}</table></details>
      <div class="note">Two-way disagreement — <b>GEM calls essential but no in-vivo attenuation is measured</b> (rich-bypass class): ${h1}; <b>no metabolic role but significant in-vivo attenuation</b> (host factors outside the metabolic model): ${h2}。</div>
      ${richHtml}
      ${glmHtml}
      <div class="note">${esc(d.note)}</div>
      ${_honestyBox(d.honesty)}`;
  } catch (e) { $("tnOut").innerHTML = `<div class="err">${esc(e.message)}</div>`; }
  finally { $("tnBtn").disabled = false; $("loopStatus").textContent = ""; }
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
  } catch (e) { /* autocomplete 是非关键增强 */ }
}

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
  const _tumoLive = !!document.getElementById("tumorPanel");   // S2 flag-off: 面板 DOM 缺席 = 下方 tumor 接线逐项跳过(本地态恒真,零变化)
  if (_tumoLive) $("tumorBtn").onclick = runTumor;
  if (_tumoLive) $("spatBtn").onclick = runSpatial;
  if (_tumoLive) $("landBtn").onclick = async () => { const el = $("landWrap");
    const show = el.style.display === "none"; el.style.display = show ? "" : "none"; if (show) runLandscape(); };
  if (_tumoLive) document.querySelectorAll(".cp-landchip").forEach((c) => c.onclick = () => {
    _landScen = c.dataset.s; document.querySelectorAll(".cp-landchip").forEach((x) => x.classList.toggle("on", x === c));
    if ($("landWrap").style.display !== "none") runLandscape(); });
  if (_tumoLive) document.querySelectorAll(".cp-ass1chip").forEach((c) => c.onclick = () => {
    _tumorArgdep = +c.dataset.a; document.querySelectorAll(".cp-ass1chip").forEach((x) => x.classList.toggle("on", x === c));
    runTumor(); });
  if (_tumoLive) $("spatSrc").onchange = runSpatial;
  if (_tumoLive) document.querySelectorAll(".cp-vesselchip").forEach((c) => c.onclick = () => runVessel(c.dataset.v));
  let _vRenderQueued = false;                                          // 全分辨率 67.5k px/次,拖动用 rAF 合帧
  if (_tumoLive) ["cp-o2k", "cp-fnrthr"].forEach((id) => {                            // FNR 门叠加纯前端: 只重渲染,零请求
    const el = $(id);
    el.addEventListener("input", () => { $(id + "-v").textContent = Number(el.value).toFixed(2);
      if (_VESSEL[_vesselWhich] && !_vRenderQueued) { _vRenderQueued = true;
        requestAnimationFrame(() => { _vRenderQueued = false; _renderVessel(); }); }
    });
  });
  // 机制链导航: 点击滚动到对应子块 + 短暂高亮
  if (_tumoLive) document.querySelectorAll("#tumorChain .cp-chip").forEach((c) => c.onclick = () => {
    const el = $(c.dataset.goto); el.scrollIntoView({ behavior: "smooth", block: "center" });
    el.style.transition = "box-shadow .3s"; el.style.boxShadow = "0 0 0 3px rgba(58,124,165,.35)";
    setTimeout(() => el.style.boxShadow = "none", 1200); });
  $("tgtBtn").onclick = runTargets;
  // W5
  $("prioBtn").onclick = runPrio;
  $("tnBtn").onclick = runTnseq;
  // 滑块数值即时回显（肿瘤四滑块 + 空间两滑块）
  if (_tumoLive) [["cp-dose", 3], ["cp-kill", 2], ["cp-tgrowth", 2], ["cp-quorum", 2], ["cp-chi", 2], ["cp-clear", 2]].forEach(([id, d]) => {
    const el = $(id);
    el.addEventListener("input", () => $(id + "-v").textContent = Number(el.value).toFixed(d));
  });
  // cookie 已带 token 仍可能过期 → 靠首次 401 弹门; 先探测一次避免白屏闪失败。
  // 探测走单一健康探测(cellmap_core.js probeBackend: 1.5s 超时/并发去重/页面级缓存,
  // 结果落 window.VC_BACKEND 供快照模式读取)——不再单独发第二个 health 请求。
  try {
    await window.CMCORE.probeBackend("/sal/api/health");
  } catch (e) { /* ignore */ }
  loadGrowthStrip(); loadGenes(); loadEsmStats();
  loadRegTfs(); loadSalcomChips();
  // S2 flag-off: tumor 模式整块剥离——O₂ 门控/靶向性/药效三渲染器随面板移除(见上方块剥离)
  // P4a 快照模式 UI(规划 §3.3 L3): 横幅 + 实时专属控件禁用(带 title 提示;重探解锁 live 自动还原)。
  // 只禁后端必答的运行钮——validate/drugtargets/prioritize/tnseq/条件批扫走无参 dump,快照可服务,不禁。
  if (window.CMCORE && CMCORE.onBackendMode) {
    CMCORE.onBackendMode((m) => {
      if (window.CMCORE.snapshotUI) CMCORE.snapshotUI(m,
        ["#simBtn", "#slBtn", "#condBtn", "#esmBtn", "#regBtn", "#salcomBtn"],
        "sal.snapBanner");
    });
  }
}

/* SALPANEL: 模式切换回跳(sal_core jumpEsm 用) + W4/W4.5 芯片回调(内联 onclick 入口) */
window.SALPANEL = Object.assign(window.SALPANEL || {}, {
  salcomProg,
  landPick: (dose, kill) => {                                          // 热图格点击 → 滑块联动 + 重跑时间线
    $("cp-dose").value = dose; $("cp-dose-v").textContent = Number(dose).toFixed(3);
    $("cp-kill").value = kill; $("cp-kill-v").textContent = Number(kill).toFixed(2);
    $("blk-tumor").scrollIntoView({ behavior: "smooth", block: "center" });
    runTumor(); },
  ensureTumor: () => {                                                 // W6 肿瘤 tab 首次进入 → 自动取真实 O₂ 场(缓存后零成本)
    if (!_VESSEL[_vesselWhich]) runVessel();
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
