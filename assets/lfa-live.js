/* The access bench (learn-lake-formation-athena-with-phoebe). Pure engine first (runs in node and the browser),
   then the widgets. Real rows: window.LFA_SAMPLE (Olist, CC BY-NC-SA 4.0). Personas, tags, grants, filters,
   workgroups, the query mix and the Parquet size model are constructed and live in LFA_SAMPLE.config.
   Nothing here calls AWS: Lake Formation's rules are re-implemented from the documentation. */
(function () {
  "use strict";
  var S = window.LFA_SAMPLE, C = S.config;
  var MB = Math.pow(2, 20), GB = Math.pow(2, 30), TB = Math.pow(2, 40);
  var PERSONAS = C.personas.map(function (p) { return p.id; });
  var TABLES = ["orders", "customers", "payments"];
  var QM = S.months.indexOf(C.query_month);

  /* ---- the three Gold tables as row objects ---- */
  function build() {
    var o = S.orders, c = S.customers, p = S.payments, i, t = { orders: [], customers: [], payments: [] };
    for (i = 0; i < o.oid.length; i++) {
      t.orders.push({ order_id: o.oid[i], customer_id: o.cid[i], order_status: S.status[o.st[i]], purchase_date: o.pd[i],
        delivered_date: o.dd[i] < 0 ? null : o.pd[i] + o.dd[i], estimated_date: o.pd[i] + o.ed[i], item_value: o.val[i],
        freight_value: o.fr[i], customer_region: S.regions[o.rg[i]], purchase_month: S.months[o.m[i]] });
    }
    for (i = 0; i < c.cid.length; i++) {
      t.customers.push({ customer_id: c.cid[i], customer_city: S.cities[c.city[i]], customer_zip_prefix: c.zip[i],
        customer_state: S.states[c.uf[i]], customer_region: S.regions[c.rg[i]] });
    }
    for (i = 0; i < p.oid.length; i++) {
      t.payments.push({ order_id: p.oid[i], payment_type: S.ptypes[p.pt[i]], installments: p.inst[i], payment_value: p.val[i] });
    }
    return t;
  }
  var ROWS = build();

  var RUNGS = [
    { id: "iam", label: "1 · IAM only, S3 read for everyone" },
    { id: "table", label: "2 · LF grants by table" },
    { id: "tags", label: "3 · LF-Tags by sensitivity" },
    { id: "filters", label: "4 · Data cell filters for the support app" },
    { id: "wg", label: "5 · Workgroup byte limits" }
  ];
  var ANTI = { id: "byhand", label: "Anti-lever · grant by hand, table by table (40 tables)" };
  function rungIds() { return RUNGS.map(function (r) { return r.id; }).concat([ANTI.id]); }

  /* ---- LF-Tags with inheritance: database -> table -> column, a lower level overrides the same key ---- */
  function colTags(table, col, brk) {
    var out = {}, k, src = {};
    for (k in C.tags.database) { out[k] = C.tags.database[k]; src[k] = "database"; }
    var tt = C.tags.tables[table] || {};
    for (k in tt) { out[k] = tt[k]; src[k] = "table"; }
    var ct = C.tags.columns[table + "." + col] || {};
    for (k in ct) { out[k] = ct[k]; src[k] = "column"; }
    if (brk && C.break_tag.column === table + "." + col) { out[C.break_tag.key] = C.break_tag.value; src[C.break_tag.key] = "column (break)"; }
    return { tags: out, src: src };
  }
  /* AND across keys, OR across the values listed for one key */
  function exprMatches(expr, tags) {
    for (var k in expr) { if (!(k in tags) || expr[k].indexOf(tags[k]) < 0) { return false; } }
    return true;
  }

  /* ---- grants for one persona on one table: a list of {cols: [...], row: null | {col, eq}, via} ---- */
  function grantsFor(rungId, persona, table, brk) {
    var g = [], cols = C.tables[table].cols;
    if (rungId === "iam") { return [{ cols: cols.slice(), row: null, via: "IAM: s3:GetObject on the lake, IAMAllowedPrincipals holds Super" }]; }
    if (rungId === "table") {
      if (C.named_grants[persona].indexOf(table) >= 0) { g.push({ cols: cols.slice(), row: null, via: "named grant: SELECT on " + table }); }
      return g;
    }
    var exprs = C.tag_grants[persona];
    if ((rungId === "filters" || rungId === "wg") && C.tag_grants_with_filters[persona]) { exprs = C.tag_grants_with_filters[persona]; }
    if (rungId === "byhand") {
      /* by hand: the same intent written per table as a column list; no tag is read, so a mis-tag changes nothing */
      exprs.forEach(function (e) {
        var m = cols.filter(function (c) { return exprMatches(e, colTags(table, c, false).tags); });
        if (m.length) { g.push({ cols: m, row: null, via: "named grant by hand: SELECT on " + table + " (" + (m.length === cols.length ? "all columns" : "excluding " + cols.filter(function (c) { return m.indexOf(c) < 0; }).join(", ")) + ")" }); }
      });
      return g;
    }
    exprs.forEach(function (e) {
      var m = cols.filter(function (c) { return exprMatches(e, colTags(table, c, brk).tags); });
      if (m.length) { g.push({ cols: m, row: null, via: "LF-Tag grant: " + Object.keys(e).map(function (k) { return k + " in (" + e[k].join(", ") + ")"; }).join(" AND ") }); }
    });
    if (rungId === "filters" || rungId === "wg") {
      C.cell_filters.forEach(function (f) {
        if (f.principal === persona && f.table === table) {
          g.push({ cols: cols.filter(function (c) { return f.exclude.indexOf(c) < 0; }), row: f.row, via: "data cell filter " + f.name });
        }
      });
    }
    return g;
  }
  function rowOk(gr, r) { return !gr.row || r[gr.row.col] === gr.row.eq; }
  function cellVisible(gs, r, col) {
    for (var i = 0; i < gs.length; i++) { if (gs[i].cols.indexOf(col) >= 0 && rowOk(gs[i], r)) { return true; } }
    return false;
  }
  function visibleCols(gs) {
    var s = [];
    gs.forEach(function (g) { g.cols.forEach(function (c) { if (s.indexOf(c) < 0) { s.push(c); } }); });
    return s;
  }
  /* the support app keeps s3:GetObject on the lake: a direct read of the Parquet files skips Lake Formation entirely */
  function direct(rungId, persona, esc) { return !!esc && persona === "support" && rungId !== "iam"; }

  function access(rungId, persona, table, brk, esc) {
    var gs = grantsFor(rungId, persona, table, brk);
    if (direct(rungId, persona, esc)) { gs = gs.concat([{ cols: C.tables[table].cols.slice(), row: null, via: "direct s3:GetObject (Lake Formation never sees it)" }]); }
    return gs;
  }

  /* PII cells a persona can read, by column, through any path */
  function piiCells(rungId, persona, brk, esc) {
    var out = { total: 0, by: {} };
    C.pii_columns.forEach(function (tc) {
      var gs = access(rungId, persona, tc[0], brk, esc), n = 0;
      ROWS[tc[0]].forEach(function (r) { if (cellVisible(gs, r, tc[1])) { n += 1; } });
      out.by[tc[0] + "." + tc[1]] = n; out.total += n;
    });
    return out;
  }

  /* ---- the query menu, executed on the rows ---- */
  var Q = {};
  C.queries.forEach(function (q) { Q[q.id] = q; });
  /* per query: tables, explicitly named columns per table (null = SELECT *), partition pruning */
  var PLAN = {
    q1: { t: { customers: null } },
    q2: { t: { customers: ["customer_zip_prefix"] } },
    q3: { t: { orders: ["purchase_month", "item_value"] } },
    q4: { t: { orders: ["customer_id", "delivered_date", "estimated_date"], customers: ["customer_id", "customer_state"] } },
    q5: { t: { payments: ["payment_type", "payment_value"] } },
    q6: { t: { orders: null } },
    q7: { t: { orders: ["order_id", "order_status", "customer_id", "purchase_month"], customers: ["customer_id", "customer_city"] }, month: true },
    q8: { t: { orders: null }, month: true }
  };
  function wgOf(rungId, persona) {
    if (rungId !== "wg") { return C.workgroups[0]; }
    for (var i = 0; i < C.workgroups.length; i++) { if (C.workgroups[i].members.indexOf(persona) >= 0) { return C.workgroups[i]; } }
    return C.workgroups[0];
  }
  function billed(bytes) {
    var mb = Math.max(10, Math.ceil(bytes / MB));
    return { mb: mb, usd: mb * MB / TB * C.price_usd_per_tb };
  }
  function runQuery(rungId, persona, qid, brk, esc) {
    var plan = PLAN[qid], res = { q: qid, status: "ok", rows: 0, cols: [], hidden: [], pii: 0, bytes: 0, mb: 0, usd: 0, wg: wgOf(rungId, persona).id, note: "" };
    var vis = {}, tname, need, gs, missing = [];
    for (tname in plan.t) {
      gs = access(rungId, persona, tname, brk, false);       /* Athena goes through Lake Formation; a direct read is not a query */
      var vc = visibleCols(gs);
      if (!vc.length) { res.status = "denied"; res.note = "Access denied: no SELECT on " + tname + " (" + (rungId === "iam" ? "no grant" : (persona === "admin" ? "the admin holds DESCRIBE, not SELECT" : "no grant matches")) + ")"; return res; }
      need = plan.t[tname] === null ? vc : plan.t[tname];
      need.forEach(function (c) { if (vc.indexOf(c) < 0) { missing.push(tname + "." + c); } });
      vis[tname] = { gs: gs, cols: need, all: C.tables[tname].cols };
    }
    if (missing.length) { res.status = "denied"; res.note = "Query fails: column not permitted: " + missing.join(", ") + " (error text modelled)"; return res; }
    /* bytes: the columns read, plus any row-filter column, over the files the partition filter keeps */
    var bytes = 0;
    for (tname in vis) {
      var readCols = vis[tname].cols.slice();
      vis[tname].gs.forEach(function (g) { if (g.row && readCols.indexOf(g.row.col) < 0) { readCols.push(g.row.col); } });
      var scanned = 0;
      ROWS[tname].forEach(function (r) { if (!(plan.month && tname === "orders") || r.purchase_month === C.query_month) { scanned += 1; } });
      if (plan.month && tname === "customers") { scanned = ROWS.customers.length; }
      var per = 0;
      readCols.forEach(function (c) { per += C.bytes_per_value[c]; });
      bytes += per * scanned * C.rows_per_sample_row;
    }
    bytes = Math.round(bytes);
    var wg = wgOf(rungId, persona);
    if (wg.limit_gb !== null && bytes > wg.limit_gb * GB) {
      var b = billed(wg.limit_gb * GB);
      res.status = "cancelled"; res.bytes = wg.limit_gb * GB; res.mb = b.mb; res.usd = b.usd;
      res.note = "Cancelled by " + wg.id + ": would scan " + (bytes / GB).toFixed(1) + " GB against a " + wg.limit_gb + " GB per-query limit. Charged for the data scanned before the cancel (modelled as the limit).";
      return res;
    }
    var bb = billed(bytes);
    res.bytes = bytes; res.mb = bb.mb; res.usd = bb.usd;
    /* execute on the rows the persona may see */
    function vrows(t, cols) {
      var gs2 = vis[t].gs;
      return ROWS[t].filter(function (r) {
        if (plan.month && t === "orders" && r.purchase_month !== C.query_month) { return false; }
        for (var i = 0; i < cols.length; i++) { if (cellVisible(gs2, r, cols[i])) { return true; } }
        return false;
      });
    }
    function strictRows(t, cols) {
      var gs2 = vis[t].gs;
      return ROWS[t].filter(function (r) {
        if (plan.month && t === "orders" && r.purchase_month !== C.query_month) { return false; }
        for (var i = 0; i < cols.length; i++) { if (!cellVisible(gs2, r, cols[i])) { return false; } }
        return true;
      });
    }
    var t0 = Object.keys(plan.t)[0];
    if (qid === "q1" || qid === "q6" || qid === "q8") {
      var cols = vis[t0].cols, rows = vrows(t0, cols), hidden = 0, pii = 0;
      rows.forEach(function (r) {
        cols.forEach(function (c) {
          if (!cellVisible(vis[t0].gs, r, c)) { hidden += 1; }
          else if (t0 === "customers" && (c === "customer_city" || c === "customer_zip_prefix")) { pii += 1; }
        });
      });
      res.rows = rows.length; res.cols = cols.slice(); res.hidden_cells = hidden; res.pii = pii;
      res.hidden = vis[t0].all.filter(function (c) { return cols.indexOf(c) < 0; });
    } else if (qid === "q2") {
      var zr = strictRows("customers", ["customer_zip_prefix"]), zs = {};
      zr.forEach(function (r) { zs[r.customer_zip_prefix] = 1; });
      res.rows = Object.keys(zs).length; res.cols = ["customer_zip_prefix", "count"]; res.pii = zr.length; res.groups_over = zr.length;
    } else if (qid === "q3") {
      var mr = strictRows("orders", ["purchase_month", "item_value"]), ms = {}, tot = 0;
      mr.forEach(function (r) { ms[r.purchase_month] = 1; tot += r.item_value; });
      res.rows = Object.keys(ms).length; res.cols = ["purchase_month", "sum"]; res.total_cents = tot; res.groups_over = mr.length;
    } else if (qid === "q4") {
      var orr = strictRows("orders", ["customer_id", "delivered_date", "estimated_date"]).filter(function (r) { return r.delivered_date !== null && r.delivered_date > r.estimated_date; });
      var cmap = {};
      strictRows("customers", ["customer_id", "customer_state"]).forEach(function (r) { cmap[r.customer_id] = r.customer_state; });
      var st = {}, late = 0;
      orr.forEach(function (r) { if (r.customer_id in cmap) { st[cmap[r.customer_id]] = 1; late += 1; } });
      res.rows = Object.keys(st).length; res.cols = ["customer_state", "count"]; res.late = late;
    } else if (qid === "q5") {
      var pr = strictRows("payments", ["payment_type", "payment_value"]), ps = {}, pt = 0;
      pr.forEach(function (r) { ps[r.payment_type] = 1; pt += r.payment_value; });
      res.rows = Object.keys(ps).length; res.cols = ["payment_type", "sum"]; res.total_cents = pt;
    } else if (qid === "q7") {
      var cm = {};
      strictRows("customers", ["customer_id", "customer_city"]).forEach(function (r) { cm[r.customer_id] = 1; });
      var jr = strictRows("orders", ["order_id", "order_status", "customer_id", "purchase_month"]).filter(function (r) { return r.customer_id in cm; });
      res.rows = jr.length; res.cols = ["order_id", "order_status", "customer_city"]; res.pii = jr.length;
    }
    return res;
  }

  /* ---- grant counting over the 40-table catalog ---- */
  function catalog() {
    var real = TABLES.map(function (t) {
      var cols = C.tables[t].cols, pii = 0;
      cols.forEach(function (c) { if (colTags(t, c, false).tags.sensitivity === "pii") { pii += 1; } });
      return { name: t, domain: C.tags.tables[t].domain, cols: cols.length, pii: pii, real: true };
    });
    return real.concat(C.extra_tables.map(function (x) { return { name: x.name, domain: x.domain, cols: x.cols, pii: x.pii, real: false }; }));
  }
  function grantCount(rungId) {
    var cat = catalog(), named = 0, assign = 0, grants = 0, filters = 0;
    if (rungId === "iam") { return { lf: 0, named: 0, assignments: 0, tagGrants: 0, filters: 0, tables: cat.length, note: "IAM policies only; no Lake Formation grant exists" }; }
    if (rungId === "table") {
      PERSONAS.forEach(function (p) { named += C.named_grants[p].length; });
      return { lf: named, named: named, assignments: 0, tagGrants: 0, filters: 0, tables: cat.length, note: "named grants on the 3 real tables only" };
    }
    if (rungId === "byhand") {
      PERSONAS.forEach(function (p) {
        C.tag_grants[p].forEach(function (e) {
          cat.forEach(function (t) {
            var dom = e.domain.indexOf(t.domain) >= 0;
            var seesNonPii = e.sensitivity.indexOf("internal") >= 0 || e.sensitivity.indexOf("public") >= 0;
            if (dom && (seesNonPii || e.sensitivity.indexOf("pii") >= 0)) { named += 1; }
          });
        });
      });
      return { lf: named, named: named, assignments: 0, tagGrants: 0, filters: 0, tables: cat.length, note: "one named grant per persona per table it may read, with a hand-written column list" };
    }
    assign = Object.keys(C.tags.database).length;
    cat.forEach(function (t) { assign += 1; });                           /* domain on every table */
    assign += Object.keys(C.tags.columns).length;                         /* column overrides on the real tables */
    C.extra_tables.forEach(function (x) { assign += x.pii; });            /* one pii override per pii column elsewhere */
    PERSONAS.forEach(function (p) {
      var ex = C.tag_grants[p];
      if ((rungId === "filters" || rungId === "wg") && C.tag_grants_with_filters[p]) { ex = C.tag_grants_with_filters[p]; }
      grants += ex.length;
    });
    if (rungId === "filters" || rungId === "wg") { filters = C.cell_filters.length; }
    return { lf: grants + filters, named: 0, assignments: assign, tagGrants: grants, filters: filters, tables: cat.length, note: "tag-expression grants + data cell filter grants; tag assignments counted separately" };
  }

  /* ---- one full evaluation of a rung ---- */
  function run(rungId, brk, esc, plant) {
    var out = { rung: rungId, personas: {}, totals: { pii: 0, cancelled: 0, denied: 0, usd: 0 }, grants: grantCount(rungId) };
    PERSONAS.forEach(function (p) {
      var pc = piiCells(rungId, p, brk, esc);
      if (plant === "leak" && p === "support" && (rungId === "filters" || rungId === "wg")) { pc = piiCells("tags", p, brk, esc); }
      var row = { pii: pc.total, pii_by: pc.by, cancelled: 0, denied: 0, usd: 0, queries: {} };
      C.queries.forEach(function (q) { row.queries[q.id] = runQuery(rungId, p, q.id, brk, esc); });
      var mix = C.monthly_runs[p];
      Object.keys(mix).forEach(function (qid) {
        var r = row.queries[qid], n = mix[qid];
        if (r.status === "cancelled") { row.cancelled += n; }
        if (r.status === "denied") { row.denied += n; }
        row.usd += n * r.usd;
      });
      row.usd = Math.round(row.usd * 100) / 100;
      out.personas[p] = row;
      out.totals.pii += row.pii; out.totals.cancelled += row.cancelled; out.totals.denied += row.denied; out.totals.usd += row.usd;
    });
    out.totals.usd = Math.round(out.totals.usd * 100) / 100;
    return out;
  }

  /* a slim, comparable view of one run (what the python reference also prints) */
  function slim(r) {
    var o = { totals: r.totals, grants: { lf: r.grants.lf, named: r.grants.named, assignments: r.grants.assignments, tagGrants: r.grants.tagGrants, filters: r.grants.filters }, personas: {} };
    PERSONAS.forEach(function (p) {
      var x = r.personas[p], qs = {};
      Object.keys(x.queries).forEach(function (q) {
        var y = x.queries[q];
        qs[q] = { status: y.status, rows: y.rows, pii: y.pii, bytes: y.bytes, mb: y.mb, usd: Math.round(y.usd * 1e6) / 1e6 };
      });
      o.personas[p] = { pii: x.pii, pii_by: x.pii_by, cancelled: x.cancelled, denied: x.denied, usd: x.usd, queries: qs };
    });
    return o;
  }
  function canon() {
    var out = { meta: { orders: ROWS.orders.length, customers: ROWS.customers.length, payments: ROWS.payments.length,
      south_customers: ROWS.customers.filter(function (r) { return r.customer_region === "S"; }).length }, runs: {} };
    rungIds().forEach(function (id) {
      out.runs[id] = { plain: slim(run(id, false, false)), brk: slim(run(id, true, false)), esc: slim(run(id, false, true)) };
    });
    return out;
  }

  /* selfTest: the properties the pages rely on. A planted leak (the support filter ignored) must FAIL it. */
  function selfTest(plant) {
    var fails = [], N = ROWS.customers.length, NS = ROWS.customers.filter(function (x) { return x.customer_region === "S"; }).length;
    var r = {}; rungIds().forEach(function (id) { r[id] = run(id, false, false, plant); });
    function chk(ok, msg) { if (!ok) { fails.push(msg); } }
    chk(r.iam.personas.support.pii === 2 * N, "iam: support reads every PII cell");
    chk(r.table.personas.finance.pii === 0, "table: finance has no customers grant");
    chk(r.tags.personas.ops.pii === 0, "tags: ops sees no pii column");
    chk(r.filters.personas.support.pii === NS, "filters: support reads city for the South only, no zip");
    chk(r.filters.personas.support.pii_by["customers.customer_zip_prefix"] === 0, "filters: zip hidden from support");
    chk(r.byhand.totals.pii === r.tags.totals.pii, "anti-lever: same exposure as tags");
    chk(r.byhand.grants.lf > r.tags.grants.lf, "anti-lever: more grants than tags");
    var b = run("filters", true, false, plant);
    chk(b.personas.support.pii_by["customers.customer_zip_prefix"] === N, "break: support sees every zip once it is tagged public");
    var e = run("wg", false, true, plant);
    chk(e.personas.support.pii === 2 * N, "escape: a direct S3 read exposes every PII cell");
    chk(r.wg.totals.cancelled > 0 && r.filters.totals.cancelled === 0, "limits cancel only on the workgroup rung");
    chk(r.wg.totals.usd < r.filters.totals.usd, "limits lower the monthly cost");
    var seq = ["iam", "table", "tags", "filters"];
    for (var i = 1; i < seq.length; i++) { chk(r[seq[i]].totals.pii <= r[seq[i - 1]].totals.pii, "exposure never rises along the ladder: " + seq[i]); }
    var rev = 0; ROWS.orders.forEach(function (x) { rev += x.item_value; });
    chk(r.iam.personas.finance.queries.q3.total_cents === rev, "q3 revenue equals the column sum");
    chk(r.filters.personas.admin.queries.q1.status === "denied", "admin holds DESCRIBE, not SELECT");
    return { pass: fails.length === 0, fails: fails };
  }

  window.LFA_ENGINE = { RUNGS: RUNGS, ANTI: ANTI, PERSONAS: PERSONAS, TABLES: TABLES, QUERIES: C.queries, rows: ROWS, config: C,
    colTags: colTags, grantsFor: grantsFor, access: access, piiCells: piiCells, runQuery: runQuery, grantCount: grantCount,
    catalog: catalog, run: run, canon: canon, selfTest: selfTest, wgOf: wgOf, billed: billed, MB: MB, GB: GB, TB: TB };

  /* ------------------------------------------------------------------ widgets ------------------------------------------------------------------ */
  if (typeof document === "undefined" || !document) { return; }

  function el(tag, cls, txt) { var n = document.createElement(tag); if (cls) { n.className = cls; } if (txt != null) { n.textContent = txt; } return n; }
  function fmt(n) { return Math.round(n).toLocaleString("en-US"); }
  function usd(x) { return "$" + x.toFixed(2); }
  function usd4(x) { return "$" + x.toFixed(4); }
  function gb(b) { return (b / GB).toFixed(2) + " GB"; }
  function plabel(id) { for (var i = 0; i < C.personas.length; i++) { if (C.personas[i].id === id) { return C.personas[i].label; } } return id; }
  function table(head, rows, cls) {
    var w = el("div", "lfa-tablewrap"), t = el("table", "clean lfa-table" + (cls ? " " + cls : "")), tr = el("tr");
    head.forEach(function (h) { tr.appendChild(el("th", null, h)); });
    t.appendChild(tr);
    rows.forEach(function (r) {
      var x = el("tr");
      r.forEach(function (c) {
        var td = el("td");
        if (c && typeof c === "object") { td.textContent = c.t; if (c.c) { td.className = c.c; } } else { td.textContent = c; }
        x.appendChild(td);
      });
      t.appendChild(x);
    });
    w.appendChild(t); return w;
  }
  function btn(bar, txt, cls, fn) { var b = el("button", "lfa-preset" + (cls ? " " + cls : ""), txt); b.type = "button"; b.addEventListener("click", fn); bar.appendChild(b); return b; }
  var NCUST = ROWS.customers.length;
  var RAIL = "Real rows: " + fmt(S.meta.sampled_orders) + " orders, their " + fmt(NCUST) + " customers and " + fmt(S.meta.payment_rows) +
    " payment rows from the public Olist dataset (CC BY-NC-SA 4.0), standing in for Ironbark Freight's Gold tables (Constructed Ironbark Freight example). " +
    "Constructed and labelled: the personas, LF-Tags, grants, data cell filters, workgroups, monthly query mix and the bytes model. " +
    "The rules are re-implemented from the Lake Formation and Athena documentation and run in your browser; nothing calls AWS.";
  var MODEL = "Bytes and dollars are modelled: each sample row stands for " + fmt(C.rows_per_sample_row) + " production rows, Parquet bytes per value are set per column, Athena reads only the columns a query needs and only the partitions its WHERE clause keeps, and a row filter does not skip files. " +
    "Billing: " + C.units + ", at $" + C.price_usd_per_tb.toFixed(2) + " per TB (Athena SQL, US East and Asia Pacific (Singapore), read 2026-11-30). Denied queries fail before scanning and are not charged.";
  var WHY = {
    iam: "Every persona's IAM role can read the lake's S3 prefixes and IAMAllowedPrincipals still holds Super, so Lake Formation decides nothing. Everyone, including the support app and the auditor, reads every city and zip prefix.",
    table: "IAMAllowedPrincipals is revoked and S3 read is taken off the roles, so Lake Formation now decides. Grants name whole tables. The admin is denied (DESCRIBE, not SELECT). Operations and the support app can still read every PII cell, because a table grant carries every column.",
    tags: "Columns carry sensitivity tags; grants are tag expressions. Operations loses the PII columns without anyone naming them. The support app was granted pii because it answers delivery questions by city, so it still reads every city and zip, in every region.",
    filters: "The support app's tag grant shrinks to public columns, and two data cell filters grant it the South region only, with the zip excluded. Grants add up (a union), so the filter only works because the wider tag grant was taken away.",
    wg: "Same permissions. Each persona now runs in its own workgroup with a per-query scan limit. Full-table scans are cancelled before they finish; the targeted queries pass. Cancelled queries are still charged for what they scanned.",
    byhand: "The same visibility as rung 3, written as one named grant per persona per table with a hand-kept column list. Exposure is identical. The grant count is what changes, and every new table or column is another hand edit."
  };

  function renderFull(node) {
    var st = { rung: node.getAttribute("data-rung") || "iam", brk: false, esc: false };
    node.innerHTML = "";
    var head = el("div", "lfa-head"); head.appendChild(el("p", "lfa-head-t", "The access bench")); node.appendChild(head);
    node.appendChild(el("p", "lfa-rail", RAIL));
    var bar = el("div", "lfa-presets"); node.appendChild(bar);
    RUNGS.concat([ANTI]).forEach(function (R) {
      var b = btn(bar, R.label, R.id === "byhand" ? "lfa-trap" : "", function () { st.rung = R.id; draw(); }); b.setAttribute("data-rung", R.id);
    });
    var bBrk = btn(bar, "Break · tag customer_zip_prefix as public", "lfa-trap", function () { st.brk = !st.brk; draw(); });
    var bEsc = btn(bar, "Escape · support app keeps s3:GetObject", "lfa-trap", function () { st.esc = !st.esc; draw(); });
    var qbar = el("div", "lfa-qbar"); node.appendChild(qbar);
    var psel = el("select", "lfa-select"); C.personas.forEach(function (p) { var o = el("option", null, p.label); o.value = p.id; psel.appendChild(o); });
    var qsel = el("select", "lfa-select"); C.queries.forEach(function (q) { var o = el("option", null, q.label); o.value = q.id; qsel.appendChild(o); });
    psel.value = "support"; qsel.value = "q1";
    var l1 = el("label", "lfa-lab", "Persona "); l1.appendChild(psel); var l2 = el("label", "lfa-lab", "Query "); l2.appendChild(qsel);
    qbar.appendChild(l1); qbar.appendChild(l2);
    psel.addEventListener("change", draw); qsel.addEventListener("change", draw);
    var out = el("div", "lfa-out"); node.appendChild(out);

    function draw() {
      Array.prototype.forEach.call(bar.querySelectorAll(".lfa-preset"), function (b) {
        b.classList.toggle("is-on", b.getAttribute("data-rung") === st.rung || (b === bBrk && st.brk) || (b === bEsc && st.esc));
      });
      var res = run(st.rung, st.brk, st.esc), p = psel.value, q = res.personas[p].queries[qsel.value];
      out.innerHTML = "";
      var hl = el("div", "lfa-headline"), big = el("p", "lfa-big");
      big.appendChild(el("b", null, fmt(res.totals.pii))); big.appendChild(el("span", null, "PII cells readable across the five personas (of " + fmt(5 * 2 * NCUST) + " if everyone read everything)"));
      hl.appendChild(big);
      var two = el("div", "lfa-two");
      function stat(txt, bad) { two.appendChild(el("span", "lfa-stat" + (bad ? " is-bad" : ""), txt)); }
      stat("support app: " + fmt(res.personas.support.pii) + " PII cells", res.personas.support.pii > 0 && st.rung !== "filters" && st.rung !== "wg" || res.personas.support.pii_by["customers.customer_zip_prefix"] > 0);
      stat("queries cancelled a month: " + fmt(res.totals.cancelled), false);
      stat("modelled monthly cost: " + usd(res.totals.usd), false);
      stat("Lake Formation grants: " + fmt(res.grants.lf) + (res.grants.assignments ? " (+ " + fmt(res.grants.assignments) + " tag assignments)" : ""), st.rung === "byhand");
      hl.appendChild(two); out.appendChild(hl);
      out.appendChild(el("p", "lfa-why", WHY[st.rung]));
      if (st.brk) {
        var zp = res.personas.support.pii_by["customers.customer_zip_prefix"], zo = res.personas.ops.pii_by["customers.customer_zip_prefix"];
        out.appendChild(el("p", "lfa-pair", (st.rung === "iam" || st.rung === "table" || st.rung === "byhand")
          ? "Break: customer_zip_prefix is now tagged sensitivity=public. Nothing changes on this rung, because no grant here reads a tag."
          : "Break: customer_zip_prefix is now tagged sensitivity=public. The Customer-support app now reads customer_zip_prefix for " + fmt(zp) + " customers, every region, through its public tag grant; the Operations analyst reads it for " + fmt(zo) + ". One wrong tag value moved a PII column to everyone whose grant includes public."));
      }
      if (st.esc) {
        out.appendChild(el("p", "lfa-pair", st.rung === "iam"
          ? "Escape: on this rung every role already reads S3 directly, so nothing changes."
          : "Escape: the support app's role still allows s3:GetObject on the Gold prefix. It reads the Parquet files directly and gets every city and zip prefix (" + fmt(res.personas.support.pii) + " cells). Lake Formation grants never see the request."));
      }
      var g = res.grants;
      out.appendChild(el("p", "lfa-note", "Your query: " + plabel(p) + " runs " + Q[qsel.value].label.toLowerCase() + " in workgroup " + q.wg + "."));
      var code = el("pre", "lfa-sql"); code.textContent = Q[qsel.value].sql; out.appendChild(code);
      var qrows = [["Result", { t: q.status === "ok" ? "ran" : q.status, c: q.status === "ok" ? "" : "lfa-k-bad" }]];
      if (q.status === "ok") {
        qrows.push(["Rows returned", fmt(q.rows)]);
        qrows.push(["Columns returned", q.cols.join(", ")]);
        if (q.hidden && q.hidden.length) { qrows.push(["Columns removed by Lake Formation", { t: q.hidden.join(", "), c: "lfa-k-ok" }]); }
        if (q.hidden_cells) { qrows.push(["Cells hidden inside returned rows (shown empty, modelled)", fmt(q.hidden_cells)]); }
        qrows.push(["PII values returned", { t: fmt(q.pii), c: q.pii ? "lfa-k-bad" : "" }]);
      } else { qrows.push(["Why", q.note]); }
      if (q.status !== "denied") {
        var lim = wgOf(st.rung, p).limit_gb;
        qrows.push(["Bytes scanned (modelled)", gb(q.bytes) + (lim === null ? " · no per-query limit" : " · limit " + lim + " GB")]);
        qrows.push(["Billed", fmt(q.mb) + " MB = " + usd4(q.usd)]);
      }
      out.appendChild(table(["", plabel(p) + " · " + Q[qsel.value].label], qrows));
      var prow = PERSONAS.map(function (x) {
        var r = res.personas[x];
        return [plabel(x), { t: fmt(r.pii), c: r.pii ? "lfa-k-bad" : "" }, fmt(r.pii_by["customers.customer_city"]), fmt(r.pii_by["customers.customer_zip_prefix"]), fmt(r.denied), fmt(r.cancelled), usd(r.usd)];
      });
      out.appendChild(el("p", "lfa-note", "Per persona on this rung" + (st.brk ? ", zip tagged public" : "") + (st.esc ? ", support app keeps s3:GetObject" : "") + "."));
      out.appendChild(table(["Persona", "PII cells", "city", "zip prefix", "denied runs / month", "cancelled runs / month", "monthly cost"], prow));
      var d = el("details", "lfa-more"); d.appendChild(el("summary", null, "Why: every grant " + plabel(p) + " holds on each table, on this rung"));
      var grows = [];
      TABLES.forEach(function (t) {
        var gs = access(st.rung, p, t, st.brk, st.esc);
        if (!gs.length) { grows.push([t, "none", "-", "-"]); }
        gs.forEach(function (x) { grows.push([t, x.via, x.cols.join(", "), x.row ? x.row.col + " = '" + x.row.eq + "'" : "all rows"]); });
      });
      d.appendChild(table(["Table", "Grant", "Columns", "Rows"], grows));
      out.appendChild(d);
      var lad = RUNGS.concat([ANTI]).map(function (R) {
        var y = run(R.id, st.brk, st.esc);
        return [R.label, fmt(y.totals.pii), fmt(y.personas.support.pii), fmt(y.totals.denied), fmt(y.totals.cancelled), usd(y.totals.usd), fmt(y.grants.lf) + (y.grants.assignments ? " + " + fmt(y.grants.assignments) + " tags" : "")];
      });
      out.appendChild(el("p", "lfa-note", "Scorecard: every rung, same rows" + (st.brk ? ", zip tagged public" : "") + (st.esc ? ", support app keeps s3:GetObject" : "") + "."));
      out.appendChild(table(["Rung", "PII cells, all personas", "support app", "denied runs", "cancelled runs", "monthly cost", "LF grants (+ tag assignments)"], lad));
      out.appendChild(el("p", "lfa-foot", MODEL + " Grant counts cover a 40-table catalog: the 3 real tables plus 37 constructed ones that exist only to be counted. " +
        "Where some columns of a returned row are hidden by a filter, the bench shows the cell empty; AWS documents that grants combine as a union, and the display of a hidden cell is modelled."));
    }
    node.LFA = { setRung: function (id) { st.rung = id; draw(); }, setBreak: function (v) { st.brk = !!v; draw(); }, setEscape: function (v) { st.esc = !!v; draw(); },
      setQuery: function (p, q) { psel.value = p; qsel.value = q; draw(); } };
    draw();
  }

  /* Session 1: who sees what, IAM only vs Lake Formation table grants */
  function renderMatrix(node) {
    var st = { rung: "iam" };
    node.innerHTML = "";
    node.appendChild(el("p", "lfa-head-t", "Who sees what: five personas, three Gold tables"));
    node.appendChild(el("p", "lfa-rail", RAIL));
    var bar = el("div", "lfa-presets"); node.appendChild(bar);
    var b1 = btn(bar, "IAM only, S3 read for everyone", "", function () { st.rung = "iam"; draw(); });
    var b2 = btn(bar, "Lake Formation grants by table", "", function () { st.rung = "table"; draw(); });
    var out = el("div", "lfa-out"); node.appendChild(out);
    function cell(p, t) {
      var gs = access(st.rung, p, t, false, false);
      if (!gs.length) { return p === "admin" && st.rung !== "iam" ? { t: "DESCRIBE only: can list, cannot query", c: "lfa-k-ok" } : { t: "nothing", c: "lfa-k-ok" }; }
      var vc = gs[0].cols.length === C.tables[t].cols.length ? "every column, every row" : gs[0].cols.join(", ");
      return { t: vc, c: t === "customers" ? "lfa-k-bad" : "" };
    }
    function draw() {
      b1.classList.toggle("is-on", st.rung === "iam"); b2.classList.toggle("is-on", st.rung === "table");
      out.innerHTML = "";
      out.appendChild(table(["Persona", "orders", "customers (city, zip = PII)", "payments", "PII cells"], PERSONAS.map(function (p) {
        var pc = piiCells(st.rung, p, false, false).total;
        return [plabel(p), cell(p, "orders"), cell(p, "customers"), cell(p, "payments"), { t: fmt(pc), c: pc ? "lfa-k-bad" : "" }];
      }).concat([["All five personas", "", "", "", { t: fmt(run(st.rung, false, false).totals.pii), c: "lfa-k-bad" }]])));
      out.appendChild(el("p", "lfa-why", WHY[st.rung]));
    }
    draw();
  }

  /* Session 2: tag inheritance and the grant count */
  function renderTags(node) {
    var st = { brk: false, tables: 0, people: 0 };
    node.innerHTML = "";
    node.appendChild(el("p", "lfa-head-t", "LF-Tags: what every column inherits, and what tags save"));
    var bar = el("div", "lfa-presets"); node.appendChild(bar);
    var bb = btn(bar, "Break · tag customer_zip_prefix as public", "lfa-trap", function () { st.brk = !st.brk; draw(); });
    btn(bar, "Add a Gold table (domain customers, 1 PII column)", "", function () { st.tables += 1; draw(); });
    btn(bar, "Add an analyst persona (like Operations)", "", function () { st.people += 1; draw(); });
    btn(bar, "Start again", "", function () { st.tables = 0; st.people = 0; st.brk = false; draw(); });
    var out = el("div", "lfa-out"); node.appendChild(out);
    var opsTables = catalog().filter(function (t) { return t.domain === "orders" || t.domain === "customers"; }).length;
    var custReaders = PERSONAS.filter(function (p) { return C.tag_grants[p].some(function (e) { return e.domain.indexOf("customers") >= 0; }); }).length;
    function draw() {
      bb.classList.toggle("is-on", st.brk);
      out.innerHTML = "";
      var rows = [];
      TABLES.forEach(function (t) {
        C.tables[t].cols.forEach(function (c) {
          var x = colTags(t, c, st.brk), s = x.tags.sensitivity;
          var who = PERSONAS.filter(function (p) { return C.tag_grants[p].some(function (e) { return exprMatches(e, x.tags); }); }).map(plabel).join(", ");
          rows.push([t + "." + c, x.tags.domain, { t: s + " (from " + x.src.sensitivity + ")", c: (s === "pii" || x.src.sensitivity === "column (break)") ? "lfa-k-bad" : "" }, who || "nobody"]);
        });
      });
      out.appendChild(table(["Column", "domain", "sensitivity", "Granted to (rung 3 tag grants)"], rows));
      var tg = grantCount("tags"), bh = grantCount("byhand");
      var tagAssign = tg.assignments + st.tables * 2, tagGr = tg.tagGrants + st.people;
      var hand = bh.named + st.tables * (custReaders + st.people) + st.people * opsTables;
      out.appendChild(table(["Catalog: " + (40 + st.tables) + " tables, " + (5 + st.people) + " personas", "Tag-based", "By hand, per table"], [
        ["Grants", { t: fmt(tagGr), c: "lfa-k-ok" }, { t: fmt(hand), c: "lfa-k-bad" }],
        ["Tag assignments (one per tagged resource)", fmt(tagAssign), "0"],
        ["Column lists kept by hand", "0", fmt(hand)]
      ]));
      out.appendChild(el("p", "lfa-why", "A new table costs the tag model two assignments (its domain, its PII column) and no grant; by hand it costs one grant per persona who reads that domain. A new persona costs the tag model one grant; by hand it costs one grant per table in its domains (" + opsTables + " for an operations-style analyst). With five personas the totals are close, which is why AWS frames tags as winning at tens of databases and hundreds of tables. Constructed catalog: 3 real tables and 37 counted ones."));
    }
    draw();
  }

  /* Session 3: the support app before and after data cell filters */
  function renderFilters(node) {
    var st = { rung: "tags" };
    node.innerHTML = "";
    node.appendChild(el("p", "lfa-head-t", "The support app, before and after data cell filters"));
    node.appendChild(el("p", "lfa-rail", RAIL));
    var bar = el("div", "lfa-presets"); node.appendChild(bar);
    var b1 = btn(bar, "Tag grant only (pii included)", "", function () { st.rung = "tags"; draw(); });
    var b2 = btn(bar, "Public tag grant + two data cell filters", "", function () { st.rung = "filters"; draw(); });
    var out = el("div", "lfa-out"); node.appendChild(out);
    function draw() {
      b1.classList.toggle("is-on", st.rung === "tags"); b2.classList.toggle("is-on", st.rung === "filters");
      out.innerHTML = "";
      var rows = ["q1", "q2", "q7"].map(function (qid) {
        var r = runQuery(st.rung, "support", qid, false, false);
        return [Q[qid].label, { t: r.status === "ok" ? "ran" : "fails", c: r.status === "ok" ? "" : "lfa-k-ok" }, r.status === "ok" ? fmt(r.rows) : "-",
          r.status === "ok" ? (r.hidden && r.hidden.length ? "removed: " + r.hidden.join(", ") : r.cols.join(", ")) : r.note, r.status === "ok" ? { t: fmt(r.pii), c: r.pii ? "lfa-k-bad" : "" } : "0"];
      });
      out.appendChild(table(["Query (as the support app)", "Result", "Rows", "Columns", "PII values"], rows));
      var pc = piiCells(st.rung, "support", false, false);
      out.appendChild(el("p", "lfa-why", "Support app PII cells: " + fmt(pc.total) + " (city " + fmt(pc.by["customers.customer_city"]) + ", zip prefix " + fmt(pc.by["customers.customer_zip_prefix"]) + "). " + WHY[st.rung]));
    }
    draw();
  }

  /* Session 4: bytes, limits and the bill */
  function renderBytes(node) {
    var st = { p: "ops", lim: false };
    node.innerHTML = "";
    node.appendChild(el("p", "lfa-head-t", "Bytes scanned against a per-query limit"));
    var bar = el("div", "lfa-presets"); node.appendChild(bar);
    var bs = {};
    ["finance", "ops", "support", "auditor"].forEach(function (p) { bs[p] = btn(bar, plabel(p), "", function () { st.p = p; draw(); }); });
    var bl = btn(bar, "Workgroup limits: off", "lfa-trap", function () { st.lim = !st.lim; draw(); });
    var out = el("div", "lfa-out"); node.appendChild(out);
    function draw() {
      Object.keys(bs).forEach(function (p) { bs[p].classList.toggle("is-on", st.p === p); });
      bl.classList.toggle("is-on", st.lim); bl.textContent = "Workgroup limits: " + (st.lim ? "on" : "off");
      var rung = st.lim ? "wg" : "filters", res = run(rung, false, false).personas[st.p], wg = wgOf(rung, st.p);
      out.innerHTML = "";
      var rows = C.queries.map(function (q) {
        var r = res.queries[q.id], n = C.monthly_runs[st.p][q.id] || 0;
        return [q.label, r.status === "denied" ? "-" : gb(r.bytes), { t: r.status === "ok" ? "ran" : r.status, c: r.status === "cancelled" ? "lfa-k-bad" : "" }, r.status === "denied" ? "$0" : usd4(r.usd), fmt(n), usd(n * r.usd)];
      });
      out.appendChild(table(["Query", "Scanned (modelled)", "Result", "Cost per run", "Runs / month", "Monthly"], rows));
      out.appendChild(el("p", "lfa-why", plabel(st.p) + " in " + wg.id + (wg.limit_gb === null ? " (no per-query limit)" : " (per-query limit " + wg.limit_gb + " GB)") + ": " + fmt(res.cancelled) + " runs cancelled a month, modelled monthly cost " + usd(res.usd) + ". " + MODEL));
    }
    draw();
  }

  /* Session 5: the escape hatch */
  function renderEscape(node) {
    var st = { esc: true };
    node.innerHTML = "";
    node.appendChild(el("p", "lfa-head-t", "Can the support app get round Lake Formation?"));
    var bar = el("div", "lfa-presets"); node.appendChild(bar);
    var b1 = btn(bar, "Role as found: SELECT via Athena + s3:GetObject on the lake", "lfa-trap", function () { st.esc = true; draw(); });
    var b2 = btn(bar, "Role fixed: explicit deny on s3:GetObject", "", function () { st.esc = false; draw(); });
    var out = el("div", "lfa-out"); node.appendChild(out);
    function draw() {
      b1.classList.toggle("is-on", st.esc); b2.classList.toggle("is-on", !st.esc);
      out.innerHTML = "";
      var q = runQuery("wg", "support", "q1", false, false), pc = piiCells("wg", "support", false, st.esc);
      out.appendChild(table(["Path", "What the support app gets", "PII cells"], [
        ["Athena, through Lake Formation", fmt(q.rows) + " customer rows, columns " + q.cols.join(", ") + "; zip removed, cities for the South only", fmt(piiCells("wg", "support", false, false).total)],
        ["Direct S3 read of the Parquet files", st.esc ? "every row and every column of customers and orders" : "AccessDenied from S3 (explicit deny)", { t: st.esc ? fmt(2 * NCUST) : "0", c: st.esc ? "lfa-k-bad" : "" }],
        ["Total readable", "", { t: fmt(pc.total), c: st.esc ? "lfa-k-bad" : "lfa-k-ok" }]
      ]));
      out.appendChild(el("p", "lfa-why", st.esc
        ? "Lake Formation governs requests that come through integrated engines. A role that can still call s3:GetObject on the Gold prefix reads the files themselves, and no grant, tag or filter is consulted."
        : "With the direct read denied, the only way in is Athena in the support app's workgroup, which asks Lake Formation for credentials and applies the filters."));
    }
    draw();
  }

  function boot() {
    Array.prototype.forEach.call(document.querySelectorAll(".lfa-bench"), function (node) {
      var mode = node.getAttribute("data-mode") || "full";
      if (mode === "matrix") { renderMatrix(node); } else if (mode === "tags") { renderTags(node); } else if (mode === "filters") { renderFilters(node); }
      else if (mode === "bytes") { renderBytes(node); } else if (mode === "escape") { renderEscape(node); } else { renderFull(node); }
    });
  }
  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", boot); } else { boot(); }
})();
