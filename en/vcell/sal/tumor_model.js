/* TUMOR_MODEL — browser-side port of the Salmonella tumour-interaction models so the
 * STATIC site can recompute the /sal/lab tumour views for ANY slider values (the
 * snapshot floor only ships default-parameter responses; this file makes the rest of
 * the parameter space honest instead of dead-end).
 *
 * Sources of truth (ported line-for-line, arithmetic order preserved):
 *   salvagent/tumor_interaction.py  → interaction() / landscape()
 *   salvagent/tumor_spatial.py      → spatial()
 * Bit-exactness contract (enforced by tests/test_tumor_model_parity.py): for the same
 * floor data, every published number equals the Python route response exactly — same
 * value, same last digit, ±0 included. That needs three porting disciplines:
 *   1. Python round(x, n) = round-half-even on the EXACT binary value (Gay dtoa in
 *      CPython). Math.round(x*10^n)/10^n differs by 1 unit in the last published digit
 *      on ties/near-ties → _roundPy below: fast path when the product x·10^n is far
 *      from the .5 boundary, exact BigInt decimal expansion otherwise.
 *   2. numpy.percentile(..., method="linear") interpolates as _lerp: a + d·t for t<0.5
 *      but b − d·(1−t) for t≥0.5, on the virtual index (n·q + (1−q)) − 1 with q=p/100.
 *      The naive a + d·t everywhere is not bit-identical.
 *   3. Multi-linear interpolation must accumulate corners in itertools.product order
 *      (last dim fastest) and build the corner weight in dim order — summation order
 *      changes the last ulp otherwise.
 * Pure model: no DOM, no fetch, no window access except the single export below.
 * No Chinese text in this file (the site-export cjk_en gate scans en-tree JS).
 *
 * Inputs = the snapshot floor dumps (scripts/build_public_snapshot.py, see
 * scripts/README_public_snapshot.md "tumour model floor"). The frontend assembles:
 *   data.surf    ← snap/sal/api/tumor_surface.json .data        (FBA response surface)
 *   data.draws   ← snap/sal/api/mc_draws.json .data             (MC variates, draw order)
 *   data.spatial ← { shoulder: snap/sal/api/spatial_src_shoulder.json .data,
 *                    maze: snap/sal/api/spatial_src_maze.json .data }
 *   data.prose   ← fixed strings copied from the existing default dumps:
 *                  {note, refs, engine} = /sal/api/tumor payload data,
 *                  {note_landscape} = /sal/api/tumor/landscape payload data,
 *                  ass1_aux = that tumor payload's ass1 (argdep ≥ 0.9 label),
 *                  ass1_prof = the argdep < 0.9 ASS1 label (its zh literal lives in
 *                  sal_lab.js / the i18n table — this file stays CJK-free for the
 *                  site-export cjk_en gate).
 * Performance (node, measured): one trajectory ≈ 1 ms, MC band (120 runs) < 200 ms,
 * landscape (675 trajectories) < 500 ms — slider interaction stays real-time.
 */
window.TUMOR_MODEL = (function () {
  "use strict";

  // ---- constants: mirrors of tumor_interaction.py / tumor_spatial.py module globals ----
  var SUPPLY = { glc: 0.62, arg: 0.45, o2: 0.5, gln: 0.5 };
  var INIT = { glc: 3.2, arg: 2.5, o2: 1.0, gln: 3.0, lac: 0.0 };
  var TMAX = 3.2;                      // tumour carrying capacity (logistic)
  var LYSIS_FRAC = 0.9;                // SLC: fraction lysed at quorum (Din 2016)
  var ALPHA_P = 0.15;                  // intracellular payload production per biomass
  var P_TAU = 2.0;                     // payload decay time constant
  var MC_N = 120;                      // published as unc_n when mc is on
  var MC_SIGMA = { supply: 0.22, tgrowth: 0.18, kill: 0.18 };   // provenance only
  var N_SHELLS = 12;                   // tumor_spatial.N
  var K_HAND = 0.42;                   // tumor_spatial.K_HAND (published as calib.k_hand)
  var D_DIFF = 0.10;                   // tumor_spatial.D (shell diffusion)
  var STEPS = 1000, DT = 0.05;         // tumor_interaction._run defaults
  var SP_STEPS = 90, SP_DT = 0.25;     // /sal/api/spatial route defaults (colonize(90, 0.25, …))

  // ---- Python round(x, nd) emulation ----
  var _P10 = [1, 10, 100, 1000, 10000, 100000, 1000000, 10000000];

  // Fast path bound: |exact(x·10^nd) − y| ≤ ½ulp(y) ≤ |y|·2⁻⁵²; the 1e-299 floor keeps
  // subnormal products out of the fast path too. Ties (margin 0) always go exact.
  function _roundPy(x, nd) {
    if (!isFinite(x)) return x;
    var P = _P10[nd];
    var y = x * P;
    if (!isFinite(y)) return _roundPyExact(x, nd);
    var r = Math.round(y);
    var d = y - r;
    var margin = 0.5 - (d < 0 ? -d : d);
    if (margin > Math.abs(y) * 2.220446049250313e-16 + 1e-299) return r / P;
    return _roundPyExact(x, nd);
  }

  // Exact path: full decimal expansion of the double (BigInt from the IEEE-754 bits),
  // round half-even at the nd-th decimal, correctly-rounded Number(decimal string)
  // (ECMAScript Number(str) is the nearest double). nd must be ≥ 0 (all call sites are).
  function _roundPyExact(x, nd) {
    var buf = new ArrayBuffer(8), f64 = new Float64Array(buf), u64 = new BigUint64Array(buf);
    f64[0] = x;
    var bits = u64[0];
    var neg = (bits >> 63n) !== 0n;
    var ef = Number((bits >> 52n) & 0x7ffn);
    var mant = bits & 0xfffffffffffffn, exp;
    if (ef === 0) exp = -1074;
    else { mant |= (1n << 52n); exp = ef - 1075; }
    if (mant === 0n) return neg ? -0 : 0;          // ±0 (JS JSON cannot emit -0; domain ≥ 0)
    var digits, pointPos;                          // exact decimal: int digits | point | rest
    if (exp >= 0) {
      digits = (mant << BigInt(exp)).toString();
      pointPos = digits.length;
    } else {
      var d = BigInt(-exp);
      var dn = -exp;
      var s = (mant * 5n ** d).toString();         // value = s / 10^d exactly
      if (s.length > dn) { pointPos = s.length - dn; digits = s; }
      else { pointPos = 1; digits = "0".repeat(dn - s.length + 1) + s; }
    }
    var keep = pointPos + nd;
    var kept = keep >= 1 ? BigInt(digits.slice(0, keep)) : 0n;
    var body;
    if (digits.length > keep) {                  // digits exist past the cut → round them
      var first = digits.charCodeAt(keep);
      var up = false;
      if (first > 53) up = true;                              // > '5'
      else if (first === 53) {                                 // '5'
        for (var i = keep + 1; i < digits.length; i++) {
          if (digits.charCodeAt(i) !== 48) { up = true; break; }   // nonzero tail
        }
        if (!up) up = ((kept & 1n) === 1n);                    // exact tie → half-even
      }
      if (up) kept += 1n;
      var s2 = kept.toString();
      if (nd === 0) body = s2;
      else if (s2.length > nd) body = s2.slice(0, s2.length - nd) + "." + s2.slice(-nd);
      else body = "0." + "0".repeat(nd - s2.length) + s2;
    } else if (pointPos >= digits.length) {      // exact integer, nothing to drop
      body = digits + "0".repeat(pointPos - digits.length);
    } else {                                     // exact decimal shorter than nd → pad frac
      body = digits.slice(0, pointPos) + "." + digits.slice(pointPos) + "0".repeat(nd - (digits.length - pointPos));
    }
    if (neg && kept !== 0n) return Number("-" + body);
    return Number(body);                                     // nearest double (correctly rounded)
  }

  // ---- response-surface interpolation (tumor_interaction._mlerp + _bac) ----
  // One corner loop serves all four grids: identical accumulation order per output as
  // four separate _mlerp calls (same weight bits, same summation order).
  function _bac4(surf, glc, lac, arg, eng) {
    var g = surf.grid, e = eng ? 1 : 0;
    var MU = surf.MU[e], GU = surf.GU[e], LU = surf.LU[e], AU = surf.AU[e];
    var xs = [glc, lac, arg];
    var i0 = [0, 0, 0], i1 = [0, 0, 0], wts = [0, 0, 0];
    for (var dim = 0; dim < 3; dim++) {
      var x = xs[dim];
      if (x <= g[0]) { i0[dim] = 0; i1[dim] = 0; wts[dim] = 0.0; }
      else if (x >= g[g.length - 1]) {
        var last = g.length - 1;
        i0[dim] = last; i1[dim] = last; wts[dim] = 0.0;
      } else {
        var hi = 1;
        while (g[hi] < x) hi++;                    // np.searchsorted(g, x) side="left"
        i0[dim] = hi - 1; i1[dim] = hi;
        wts[dim] = (x - g[hi - 1]) / (g[hi] - g[hi - 1]);
      }
    }
    var mu = 0.0, gu = 0.0, lu = 0.0, au = 0.0;
    for (var c0 = 0; c0 < 2; c0++) for (var c1 = 0; c1 < 2; c1++) for (var c2 = 0; c2 < 2; c2++) {
      var w = (c0 ? wts[0] : 1.0 - wts[0]);
      w *= (c1 ? wts[1] : 1.0 - wts[1]);
      w *= (c2 ? wts[2] : 1.0 - wts[2]);
      var ii = c0 ? i1[0] : i0[0], jj = c1 ? i1[1] : i0[1], kk = c2 ? i1[2] : i0[2];
      mu += w * MU[ii][jj][kk];
      gu += w * GU[ii][jj][kk];
      lu += w * LU[ii][jj][kk];
      au += w * AU[ii][jj][kk];
    }
    return [mu, gu, lu, au];
  }

  // ---- one co-culture trajectory (tumor_interaction._run, Euler steps=1000 dt=0.05) ----
  function _run(surf, scenario, dose, kill, tgrowth, quorum, argdep, supply) {
    var eng = scenario === "engineered" || scenario === "slc";
    var slc = scenario === "slc";
    var sup = { glc: SUPPLY.glc, arg: SUPPLY.arg, o2: SUPPLY.o2, gln: SUPPLY.gln };
    if (supply) { sup.glc = supply.glc; sup.arg = supply.arg; }   // dict.update: MC keys only
    var T = 0.2, B = scenario === "alone" ? 0.0 : dose;
    var n = { glc: INIT.glc, arg: INIT.arg, o2: INIT.o2, gln: INIT.gln, lac: INIT.lac };
    var P = 0.0, Pstore = 0.0;
    var events = [], traj = [];
    for (var i = 0; i <= STEPS; i++) {
      var uT = 5.0 * n.glc / (1.0 + n.glc);
      var argf = n.arg / (0.35 + n.arg);
      argf = (1.0 - argdep) + argdep * argf;
      var muT = (tgrowth * uT * argf) * (1 - T / TMAX) - kill * (1 - argf) - (slc ? kill * P : 0.0);
      var lacT = 1.7 * uT;
      var muB = 0.0, gU = 0.0, lU = 0.0, aU = 0.0;
      if (B > 1e-6) {
        var bac = _bac4(surf, n.glc, n.lac, n.arg, eng);
        muB = bac[0]; gU = bac[1]; lU = bac[2]; aU = bac[3];
      }
      traj.push({ t: _roundPy(i * DT, 1), tumor: _roundPy(Math.max(T, 0.0), 4),
                  bact: _roundPy(B, 4), glc: _roundPy(n.glc, 2),
                  lac: _roundPy(n.lac, 2), arg: _roundPy(n.arg, 2),
                  p: _roundPy(P, 3) });
      T = Math.max(0.0, T + muT * T * DT);
      B = Math.max(0.0, Math.min(B + muB * B * DT, 2.5));
      Pstore += ALPHA_P * B * DT;
      if (slc && B >= quorum) {
        var bPre = B;
        var lysed = bPre * LYSIS_FRAC;
        B = bPre - lysed;
        P += Pstore * LYSIS_FRAC;
        Pstore *= (1.0 - LYSIS_FRAC);
        events.push({ t: _roundPy(i * DT, 1), b: _roundPy(bPre, 3), p: _roundPy(P, 3) });
      }
      P *= Math.exp(-DT / P_TAU);
      n.glc = Math.max(0.0, n.glc + (sup.glc - uT * T - gU * B) * DT);
      n.arg = Math.max(0.0, n.arg + (sup.arg - 0.12 * uT * T * argf - aU * B) * DT);
      n.lac = Math.max(0.0, n.lac + (lacT * T - lU * B) * DT);
    }
    return { traj: traj, events: events };
  }

  // ---- deterministic MC band (tumor_interaction._mc_band) ----
  // Variates come from the mc_draws floor dump in the exact numpy draw order
  // [glcFactor, argFactor, killFactor, tgrowthFactor] per run; the percentile side is a
  // bit-exact port of numpy.percentile(method="linear") on the (120, 1001) run matrix.
  function _mcBand(surf, draws, scenario, dose, kill, tgrowth, quorum, argdep) {
    var runs = [];
    for (var r = 0; r < draws.length; r++) {
      var d = draws[r];
      runs.push(_run(surf, scenario, dose, kill * d[2], tgrowth * d[3], quorum, argdep,
                     { glc: SUPPLY.glc * d[0], arg: SUPPLY.arg * d[1] }).traj.map(function (pt) { return pt.tumor; }));
    }
    var ts = _run(surf, scenario, dose, kill, tgrowth, quorum, argdep).traj.map(function (pt) { return pt.t; });
    function col(i) {
      var c = [];
      for (var r = 0; r < runs.length; r++) c.push(runs[r][i]);
      return c.sort(function (a, b) { return a - b; });
    }
    function pct(sorted, p) {
      var q = p / 100, m = sorted.length;
      var vi = ((m * q) + (1 - q)) - 1;               // numpy _compute_virtual_index(a=b=1)
      var lo = Math.floor(vi);
      var gamma = vi - lo;
      var a = sorted[lo], b = sorted[lo + 1];
      var diff = b - a;
      return gamma >= 0.5 ? b - diff * (1 - gamma) : a + diff * gamma;   // numpy _lerp
    }
    function qband(p) {
      var out = [];
      for (var i = 0; i < runs[0].length; i++) out.push(_roundPy(pct(col(i), p), 4));
      return out;
    }
    return { t: ts, p5: qband(5), p50: qband(50), p95: qband(95) };
  }

  function _prose(data) {
    var pr = data && data.prose;
    if (!pr || !pr.note || !pr.refs || !pr.ass1_aux || !pr.ass1_prof || !pr.note_landscape)
      throw new Error("tumor_model: data.prose incomplete - need {note, refs, engine, " +
                      "ass1_aux, ass1_prof} from the tumor dump payload and {note_landscape} " +
                      "from the tumor_landscape dump payload");
    return pr;
  }

  function _surf(data) {
    var s = data && data.surf;
    if (!s || !s.grid || !s.MU || !s.GU || !s.LU || !s.AU)
      throw new Error("tumor_model: data.surf missing - load the tumor_surface dump payload");
    return s;
  }

  function _ass1(pr, argdep) {
    return argdep >= 0.9 ? pr.ass1_aux : pr.ass1_prof;   // tumor_interaction.py ass1 label
  }

  // ---- /sal/api/tumor → TUMOR_MODEL.interaction(data, {dose, kill, tgrowth, quorum, argdep, mc}) ----
  function interaction(data, p) {
    var pr = _prose(data);
    var surf = _surf(data);
    var scen = {}, evs = {};
    var scenarii = ["alone", "wt", "engineered", "slc"];
    for (var si = 0; si < scenarii.length; si++) {
      var s = scenarii[si];
      var r = _run(surf, s, p.dose, p.kill, p.tgrowth, p.quorum, p.argdep);
      scen[s] = r.traj; evs[s] = r.events;
    }
    function last(s) { return scen[s][scen[s].length - 1]; }
    var base = last("alone").tumor || 1e-9;
    var useUnc = !!(p.mc && data.draws && data.draws.draws);
    var res = { scenarios: scen, final_tumor: {}, tumor_vs_alone: {}, final_bact: {},
                slc: null, peaks_bact: {}, unc: null, unc_n: useUnc ? MC_N : 0,
                ass1: _ass1(pr, p.argdep), engine: pr.engine, refs: pr.refs, note: pr.note };
    for (var si2 = 0; si2 < scenarii.length; si2++) {
      res.final_tumor[scenarii[si2]] = _roundPy(last(scenarii[si2]).tumor, 3);
    }
    var eff = ["wt", "engineered", "slc"];
    for (var ei = 0; ei < eff.length; ei++) {
      var s2 = eff[ei];
      res.tumor_vs_alone[s2] = _roundPy(100 * last(s2).tumor / base, 0);
      res.final_bact[s2] = _roundPy(last(s2).bact, 3);
      var pk = scen[s2][0].bact;
      for (var ti = 1; ti < scen[s2].length; ti++) if (scen[s2][ti].bact > pk) pk = scen[s2][ti].bact;
      res.peaks_bact[s2] = _roundPy(pk, 3);
    }
    var ppk = scen.slc[0].p;
    for (var ti2 = 1; ti2 < scen.slc.length; ti2++) if (scen.slc[ti2].p > ppk) ppk = scen.slc[ti2].p;
    res.slc = { events: evs.slc, cycles: evs.slc.length, p_peak: _roundPy(ppk, 3) };
    if (useUnc) {
      res.unc = {};
      for (var ui = 0; ui < scenarii.length; ui++) {
        var s3 = scenarii[ui];
        res.unc[s3] = _mcBand(surf, data.draws.draws, s3, p.dose, p.kill, p.tgrowth, p.quorum, p.argdep);
      }
    }
    return res;
  }

  // ---- /sal/api/tumor/landscape → TUMOR_MODEL.landscape(data, {tgrowth, quorum, argdep}) ----
  // dose×kill grids are the route's module defaults (np.linspace endpoint semantics:
  // y = arange·step + start with the last element pinned to stop).
  function _linspace(start, stop, num) {
    var step = (stop - start) / (num - 1);
    var y = [];
    for (var i = 0; i < num; i++) y.push((i * step) + start);
    if (num > 1) y[num - 1] = stop;
    return y;
  }

  function landscape(data, p) {
    var pr = _prose(data);
    var surf = _surf(data);
    var dl = _linspace(0.01, 0.15, 15), kl = _linspace(0.05, 0.40, 15);
    var base = _run(surf, "alone", 0.045, 0.17, p.tgrowth, 0.2, p.argdep).traj[STEPS].tumor || 1e-9;
    var scenarii = ["wt", "engineered", "slc"];
    var mats = { wt: [], engineered: [], slc: [] };
    for (var ki = 0; ki < kl.length; ki++) {
      var row = { wt: [], engineered: [], slc: [] };
      for (var di = 0; di < dl.length; di++) {
        for (var si = 0; si < scenarii.length; si++) {
          var s = scenarii[si];
          var tr = _run(surf, s, dl[di], kl[ki], p.tgrowth, p.quorum, p.argdep).traj;
          row[s].push(_roundPy(100 * tr[STEPS].tumor / base, 0));
        }
      }
      for (var si2 = 0; si2 < scenarii.length; si2++) mats[scenarii[si2]].push(row[scenarii[si2]]);
    }
    return { dose: dl.map(function (v) { return _roundPy(v, 4); }),
             kill: kl.map(function (v) { return _roundPy(v, 3); }),
             final_pct: mats, eradication_pct: 20, note: pr.note_landscape,
             ass1: _ass1(pr, p.argdep) };
  }

  // ---- /sal/api/spatial → TUMOR_MODEL.spatial(data, {chi, clear, src}) ----
  // Shell gradients recomputed from the dumped calib constant k (tumor_spatial.colonize
  // lines); per-shell growth mu comes from the dump at FULL precision (colonize publishes
  // mu rounded to 3 dp but integrates the unrounded values).
  function _sum(a) {
    var s = 0;
    for (var i = 0; i < a.length; i++) s += a[i];
    return s;
  }

  function spatial(data, p) {
    var src = (data.spatial || {})[p.src];
    if (!src || typeof src.k !== "number" || !src.mu || src.mu.length !== N_SHELLS)
      throw new Error("tumor_model: data.spatial[" + p.src + "] missing - load the " +
                      "spatial_src_" + p.src + " dump payload");
    var c = src;
    var o2 = [], glc = [], lac = [], flow = [], wss = [], retention = [], fnr = [], clr = [];
    for (var r = 0; r < N_SHELLS; r++) {
      var o2r = 2.0 * Math.exp(-c.k * r);
      var fl = Math.exp(-0.30 * r);
      o2.push(o2r);
      glc.push(7.0 * Math.exp(-0.18 * r));
      lac.push(1.5 + 6.5 * (r / (N_SHELLS - 1)));
      flow.push(fl);
      wss.push(_roundPy(fl, 3));
      retention.push(_roundPy(1.0 / (fl + 0.05), 2));
      fnr.push(_roundPy(1.0 / (1.0 + Math.pow(o2r / 0.08, 3)), 3));
      clr.push(p.clear * (o2r / o2[0]));
    }
    var mu = c.mu;
    var B = [];
    for (var z = 0; z < N_SHELLS; z++) B.push(0.0);
    B[0] = 0.4;                                  // vasculature-delivered rim inoculum
    var snapTag = { 0: "t0" };
    snapTag[Math.floor(SP_STEPS / 3)] = "t1";
    snapTag[Math.floor(2 * SP_STEPS / 3)] = "t2";
    snapTag[SP_STEPS] = "t3";
    var frames = [], sel = [];
    for (var i = 0; i <= SP_STEPS; i++) {
      if (snapTag[i] !== undefined)
        frames.push({ tag: snapTag[i], t: _roundPy(i * SP_DT, 1),
                      B: B.map(function (b) { return _roundPy(b, 4); }) });
      var tot = _sum(B);
      if (!tot) tot = 1e-9;
      var core = 0;
      for (var ri = N_SHELLS / 2; ri < N_SHELLS; ri++) core += B[ri];
      sel.push({ t: _roundPy(i * SP_DT, 1), core_frac: _roundPy(core / tot, 3),
                 total: _roundPy(tot, 3) });
      var nb = B.slice();
      for (var r2 = 0; r2 < N_SHELLS; r2++) {
        var grow = (mu[r2] - clr[r2]) * B[r2];
        var lap = D_DIFF * ((r2 > 0 ? B[r2 - 1] : B[r2]) - 2 * B[r2] + (r2 < N_SHELLS - 1 ? B[r2 + 1] : B[r2]));
        var adv = -p.chi * (B[r2] - (r2 > 0 ? B[r2 - 1] : 0.0));
        nb[r2] = Math.max(0.0, B[r2] + (grow + lap + adv) * SP_DT);
      }
      for (var r3 = 0; r3 < N_SHELLS; r3++) B[r3] = nb[r3];
    }
    var coreFinal = 0;
    for (var ri2 = N_SHELLS / 2; ri2 < N_SHELLS; ri2++) coreFinal += B[ri2];
    var rimFinal = B[0] + B[1];
    if (!rimFinal) rimFinal = 1e-9;
    var totFinal = _sum(B);
    if (!totFinal) totFinal = 1e-9;
    function coref(w) {
      var hi = 0;
      for (var i2 = N_SHELLS / 2; i2 < w.length; i2++) hi += w[i2];
      var t = _sum(w);
      if (!t) t = 1e-9;
      return _roundPy(hi / t, 3);
    }
    var gated = [];
    for (var gi = 0; gi < N_SHELLS; gi++) gated.push(retention[gi] * fnr[gi]);
    var shells = [];
    for (var r4 = 0; r4 < N_SHELLS; r4++) {
      shells.push({ r: r4, o2: _roundPy(o2[r4], 3), glc: _roundPy(glc[r4], 2),
                    mu: _roundPy(mu[r4], 3), clear: _roundPy(clr[r4], 3),
                    flow: wss[r4], retention: retention[r4], fnr: fnr[r4] });
    }
    return { n_shells: N_SHELLS, shells: shells, frames: frames, selectivity: sel,
             core_rim_ratio: _roundPy(coreFinal / rimFinal, 1),
             final_core_frac: _roundPy(coreFinal / totFinal, 3),
             calib: { k: c.k, k_hand: K_HAND,
                      hyp_frac: c.hyp_frac === null || c.hyp_frac === undefined
                        ? null : _roundPy(c.hyp_frac, 3),
                      k_band: c.k_band === null || c.k_band === undefined ? null : c.k_band,
                      src: p.src, method: c.method, note: c.calib_note },
             mechanism: { passive_trap_core_frac: coref(retention),
                          o2_gated_core_frac: coref(gated) },
             note: c.note };
  }

  return { interaction: interaction, landscape: landscape, spatial: spatial,
           pyRound: _roundPy };
})();
