/* SALCOM_MODEL - browser-side port of the Salmonella SalCom v2 infection-expression
 * compendium accessor (salmonella/salcom.py) so the STATIC site can render program
 * cards and per-gene profiles for ANY program/gene. The snapshot floor ships the
 * query-keyed route responses only at their default surface (the "salcom" catalog
 * dump); this file recomputes the gene()/program() payloads from the salcom_matrix
 * floor, so the rest of the query space is honest instead of dead-end.
 *
 * Source of truth (ported line-for-line): salmonella/salcom.py
 *   gene()  -> SALCOM_MODEL.gene(data, g, S)
 *   program()-> SALCOM_MODEL.program(data, key, S)
 * Bit-exactness contract (enforced by tests/test_salcom_model_parity.py): for the same
 * matrix floor, every published field equals the Python route payload exactly - same
 * keys, same insertion order (JSON serialisation order), same rounding, same
 * tie-breaks. Porting disciplines that carry a last digit or an ordering:
 *   1. DEPENDENCY: window.TUMOR_MODEL.pyRound (Python round(x, n) emulation, BigInt
 *      exact path) - lab.html must load tumor_model.js BEFORE this file (it already
 *      does; the tumour batch fixed that script order). Resolved lazily per call.
 *   2. Percentiles (salcom._percentiles): per condition, (tpm, gene) tuples sorted
 *      ascending - ties broken by gene name in code-point order (all names are ASCII,
 *      so JS string compare matches) - pct = (i+1)/n unrounded; gene() rounds to
 *      3 dp via pyRound. Python tuple compare treats +0/-0 as equal, and so does the
 *      JS comparator (=== equates the two zeros before the name tie-break).
 *   3. Medians (statistics.median): values taken in PROGRAM gene order, sorted
 *      ascending; odd n picks the middle value, even n = (a + b) / 2 of the two
 *      middle values (same expression order as CPython); empty joined list -> [0.0].
 *   4. best_cond = Python max() over the profile dict: FIRST cond key in insertion
 *      order wins ties (strict > replacement).
 *   5. top = stable sort by DESCENDING tpm at the signature condition (missing -> 0)
 *      truncated to 8; ties keep PROGRAM gene order (ES2019 stable Array#sort).
 *   6. PROGRAM_COND is keyed by the RAW program argument, exactly like the Python
 *      dict lookup - salcom.py normalises the key only for the PROGRAMS lookup, so
 *      e.g. " SPI1 " finds the program but loses its signature condition (quirk
 *      preserved on purpose; pinned by the parity test).
 * Pure model: no DOM, no fetch. No Chinese text in this file (the site-export
 * cjk_en gate scans en-tree JS): the note strings arrive via S, the strings object
 * the frontend builds from its i18n layer. S fields (exact zh values live in
 * salmonella/salcom.py and are pinned by the parity test):
 *   S.geneNote        - found-gene note (string)
 *   S.notFoundNote    - unknown-gene note (string)
 *   S.unknownProgram  - unknown-program note: "{key}" template OR function(key)
 *   S.programNote     - program note without a signature condition (string)
 *   S.programNoteSig  - with one: "{cond}" template OR function(condLabel, sig);
 *                       condLabel = zh label of the sig cond with fallback to the
 *                       sig key itself (mirrors conds.get(sig, {}).get("zh", sig))
 *   S.programZh       - {programKey: zh} REQUIRED for a found program (Python always
 *                       emits the zh name); build it from the "salcom" catalog dump
 *                       (programs[].key -> programs[].zh); missing key throws
 *   S.condZh          - {condKey: zh} optional; build from the catalog dump
 *                       (conds[].key -> conds[].zh); missing key falls back to the
 *                       key itself, exactly like the Python .get chain
 *
 * Input: data = snap/sal/api/salcom_matrix.json .data (scripts/build_public_snapshot.py
 * SALCOM_MODEL_DUMPS, see scripts/README_public_snapshot.md "SalCom floor"):
 *   { genes:[name x N], tags:[..], how:[..], conds:[17 keys],
 *     tpm:[[17 floats] x N row-aligned with genes], programs:{key:[full gene list]} }
 */
window.SALCOM_MODEL = (function () {
  "use strict";

  // mirrors salmonella/salcom.py PROGRAM_COND (signature condition per program)
  var PROGRAM_COND = { spi1: "esp", spi2: "inspi2", scv_mg: "mac", iron: "lowfe",
                       pdu: "anae", anae: "anae", oxnox: "h2o2", flag: "mep" };

  var _round = null;
  function _roundFn() {
    if (_round) return _round;
    var t = (typeof window !== "undefined" && window.TUMOR_MODEL) || null;
    if (!t || typeof t.pyRound !== "function")
      throw new Error("salcom_model: window.TUMOR_MODEL.pyRound missing - lab.html must " +
                      "load tumor_model.js BEFORE salcom_model.js (Python round emulation)");
    _round = t.pyRound;
    return _round;
  }

  // Python tuple compare on (float, str): +0/-0 equal, no NaN in the data
  function _tupleCmp(a, b) {
    if (a[0] !== b[0]) return a[0] - b[0];
    return a[1] < b[1] ? -1 : (a[1] > b[1] ? 1 : 0);
  }

  function _numAsc(a, b) { return a !== b ? a - b : 0; }

  // statistics.median: sorted copy; odd -> middle, even -> (lo + hi) / 2
  function _median(data) {
    var d = data.slice().sort(_numAsc), n = d.length;
    if (n % 2 === 1) return d[(n - 1) / 2];
    return (d[n / 2 - 1] + d[n / 2]) / 2;
  }

  var _cache = (typeof WeakMap === "function") ? new WeakMap() : null;

  // shape-validate once per data object; build the gene index and the percentile
  // tables (salcom._percentiles) lazily, cached per data object (loaded once)
  function _prep(data) {
    if (_cache && _cache.has(data)) return _cache.get(data);
    if (!data || !Array.isArray(data.genes) || !Array.isArray(data.conds) ||
        !Array.isArray(data.tpm) || !data.programs)
      throw new Error("salcom_model: data missing - load the salcom_matrix dump payload " +
                      "(snap/sal/api/salcom_matrix.json .data)");
    var names = data.genes, conds = data.conds;
    if (data.tpm.length !== names.length)
      throw new Error("salcom_model: salcom_matrix misaligned - tpm rows (" +
                      data.tpm.length + ") != genes (" + names.length + ")");
    var idx = {};
    for (var i = 0; i < names.length; i++) idx[names[i]] = i;
    var ranks = {};
    for (var c = 0; c < conds.length; c++) {
      var k = conds[c], vals = [];
      for (var g = 0; g < names.length; g++) {
        var row = data.tpm[g];
        vals.push([row[c] === undefined ? 0.0 : row[c], names[g]]);
      }
      vals.sort(_tupleCmp);
      var n = Math.max(vals.length, 1), m = {};
      for (var v = 0; v < vals.length; v++) m[vals[v][1]] = (v + 1) / n;
      ranks[k] = m;
    }
    var info = { names: names, conds: conds, idx: idx, ranks: ranks,
                 tags: data.tags || [], how: data.how || [], programs: data.programs };
    if (_cache) _cache.set(data, info);
    return info;
  }

  function _tpmAt(info, data, name, ci) {          // Python tpm.get(k, 0.0)
    var row = data.tpm[info.idx[name]];
    return row[ci] === undefined ? 0.0 : row[ci];
  }

  function _condLabel(S, sig) {                    // conds.get(sig, {}).get("zh", sig)
    return (S.condZh && S.condZh[sig] !== undefined) ? S.condZh[sig] : sig;
  }

  function _tpl(v, tok, arg) {
    if (typeof v === "function") return v(arg);
    if (typeof v === "string") return v.split(tok).join(arg);
    throw new Error("salcom_model: S note field must be a template string or a function");
  }

  function _needStrings(S) {
    if (!S || typeof S !== "object")
      throw new Error("salcom_model: S strings object missing - the frontend supplies the " +
                      "note strings from its i18n layer (this file is deliberately CJK-free)");
  }

  // ---- /sal/api/salcom?gene=<g> -> SALCOM_MODEL.gene(data, g, S) ----
  function gene(data, g, S) {
    _needStrings(S);
    if (typeof S.geneNote !== "string" || typeof S.notFoundNote !== "string")
      throw new Error("salcom_model: S.geneNote / S.notFoundNote missing");
    var info = _prep(data);
    var name = String(g);
    var key = name.trim();                         // lookup strips, echo is verbatim
    var gi = info.idx[key];
    if (gi === undefined)
      return { available: true, found: false, gene: name, note: S.notFoundNote };
    var prof = {}, best = info.conds[0], bv = _tpmAt(info, data, key, 0);
    for (var c = 0; c < info.conds.length; c++) {
      var k = info.conds[c];
      var v = _tpmAt(info, data, key, c);
      var rk = info.ranks[k][key];
      prof[k] = { tpm: v, pct: _roundFn()(rk === undefined ? 0.0 : rk, 3) };
      if (v > bv) { bv = v; best = k; }            // Python max(): first key wins ties
    }
    return { available: true, found: true, gene: name, tag: info.tags[gi],
             how: info.how[gi], profile: prof, best_cond: best, max_tpm: bv,
             note: S.geneNote };
  }

  // ---- /sal/api/salcom?program=<key> -> SALCOM_MODEL.program(data, key, S) ----
  function program(data, key, S) {
    _needStrings(S);
    if (typeof S.programNote !== "string" || !S.programNoteSig ||
        !S.unknownProgram || !S.programZh)
      throw new Error("salcom_model: S.programNote / S.programNoteSig / S.unknownProgram / " +
                      "S.programZh missing - build them from the i18n layer and the salcom " +
                      "catalog dump");
    var info = _prep(data);
    var raw = String(key);
    var lookup = raw.trim().toLowerCase();         // PROGRAMS lookup only, like salcom.py
    var members = info.programs[lookup];
    if (!members)
      return { available: true, found: false, note: _tpl(S.unknownProgram, "{key}", raw) };
    var zh = S.programZh[lookup];
    if (typeof zh !== "string")
      throw new Error("salcom_model: S.programZh[" + lookup + "] missing - build it from " +
                      "the salcom catalog dump (programs[].key -> programs[].zh)");
    var joined = [], missing = [];
    for (var i = 0; i < members.length; i++) {
      if (info.idx[members[i]] !== undefined) joined.push(members[i]);
      else missing.push(members[i]);
    }
    var med = {};
    for (var c = 0; c < info.conds.length; c++) {
      var vals = [];
      for (var j = 0; j < joined.length; j++) vals.push(_tpmAt(info, data, joined[j], c));
      if (!vals.length) vals = [0.0];              // Python `or [0.0]`
      med[info.conds[c]] = _roundFn()(_median(vals), 1);
    }
    // PROGRAM_COND.get(key, "") on the RAW argument (normalisation is lookup-only)
    var sig = Object.prototype.hasOwnProperty.call(PROGRAM_COND, raw)
      ? PROGRAM_COND[raw] : "";
    var sigCi = info.conds.indexOf(sig);
    var order = joined.slice().sort(function (a, b) {   // stable: ties keep program order
      return _tpmAt(info, data, b, sigCi) - _tpmAt(info, data, a, sigCi);
    });
    var top = [];
    for (var t = 0; t < order.length && t < 8; t++) {
      var g2 = order[t], tpm = {};
      for (var c2 = 0; c2 < info.conds.length; c2++)
        tpm[info.conds[c2]] = _tpmAt(info, data, g2, c2);
      top.push({ gene: g2, tpm: tpm });
    }
    var note = sig ? _tpl(S.programNoteSig, "{cond}", _condLabel(S, sig))
                   : S.programNote;
    return { available: true, found: true, program: raw, zh: zh,
             sig_cond: sig, n_genes: members.length, n_joined: joined.length,
             missing: missing, medians: med, top: top, note: note };
  }

  return { gene: gene, program: program };
})();
