#!/usr/bin/env python3
"""Python reference for the access bench. Re-implements, independently of assets/lfa-live.js, the rules the
bench applies, and prints the same canon JSON. compare-ladder.py checks the two agree BY VALUE.

Internal build script. Not linked from any audience-facing page.
Usage: python3 materials/lfa_reference.py > py.json

Rules re-implemented (from the Lake Formation and Athena documentation, read 2026-11-30):
  - LF-Tags inherit database -> table -> column; a lower level overrides the same key.
  - A tag expression matches when every key matches (AND) and the value is one of those listed (OR).
  - Grants add up: a cell is readable when ANY grant covers its column and its row (union).
  - Admins hold DESCRIBE, not SELECT. A query naming a table with no SELECT is denied (not charged).
  - Athena reads the referenced columns over the partitions the WHERE keeps; a row filter skips no file (modelled).
  - Billing: bytes rounded up to the MB, 10 MB minimum, price per TB (binary units, stated on the widget).
  - Over the workgroup's per-query limit: cancelled, charged for the limit (modelled).
"""
import json, math, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
raw = open(os.path.join(HERE, "..", "assets", "lfa-sample.js")).read()
S = json.loads(re.search(r"window\.LFA_SAMPLE = (\{.*\});", raw, re.S).group(1))
C = S["config"]
MB, GB, TB = 2 ** 20, 2 ** 30, 2 ** 40
PERSONAS = [p["id"] for p in C["personas"]]
TABLES = ["orders", "customers", "payments"]

def jsround(x):
    return math.floor(x + 0.5)

O, CU, PA = S["orders"], S["customers"], S["payments"]
ROWS = {
    "orders": [dict(order_id=O["oid"][i], customer_id=O["cid"][i], order_status=S["status"][O["st"][i]], purchase_date=O["pd"][i],
                    delivered_date=None if O["dd"][i] < 0 else O["pd"][i] + O["dd"][i], estimated_date=O["pd"][i] + O["ed"][i],
                    item_value=O["val"][i], freight_value=O["fr"][i], customer_region=S["regions"][O["rg"][i]],
                    purchase_month=S["months"][O["m"][i]]) for i in range(len(O["oid"]))],
    "customers": [dict(customer_id=CU["cid"][i], customer_city=S["cities"][CU["city"][i]], customer_zip_prefix=CU["zip"][i],
                       customer_state=S["states"][CU["uf"][i]], customer_region=S["regions"][CU["rg"][i]]) for i in range(len(CU["cid"]))],
    "payments": [dict(order_id=PA["oid"][i], payment_type=S["ptypes"][PA["pt"][i]], installments=PA["inst"][i],
                      payment_value=PA["val"][i]) for i in range(len(PA["oid"]))],
}
RUNG_IDS = ["iam", "table", "tags", "filters", "wg", "byhand"]

def col_tags(table, col, brk):
    t = dict(C["tags"]["database"])
    t.update(C["tags"]["tables"].get(table, {}))
    t.update(C["tags"]["columns"].get(table + "." + col, {}))
    b = C["break_tag"]
    if brk and b["column"] == table + "." + col:
        t[b["key"]] = b["value"]
    return t

def matches(expr, tags):
    return all(k in tags and tags[k] in vals for k, vals in expr.items())

def filtered_rung(r):
    return r in ("filters", "wg")

def grants(rung, persona, table, brk):
    cols = C["tables"][table]["cols"]
    if rung == "iam":
        return [(list(cols), None)]
    if rung == "table":
        return [(list(cols), None)] if table in C["named_grants"][persona] else []
    exprs = C["tag_grants"][persona]
    if filtered_rung(rung) and persona in C["tag_grants_with_filters"]:
        exprs = C["tag_grants_with_filters"][persona]
    out = []
    for e in exprs:
        m = [c for c in cols if matches(e, col_tags(table, c, False if rung == "byhand" else brk))]
        if m:
            out.append((m, None))
    if filtered_rung(rung):
        for f in C["cell_filters"]:
            if f["principal"] == persona and f["table"] == table:
                out.append(([c for c in cols if c not in f["exclude"]], (f["row"]["col"], f["row"]["eq"])))
    return out

def access(rung, persona, table, brk, esc):
    g = grants(rung, persona, table, brk)
    if esc and persona == "support" and rung != "iam":
        g = g + [(list(C["tables"][table]["cols"]), None)]
    return g

def visible(gs, row, col):
    return any(col in cols and (rf is None or row[rf[0]] == rf[1]) for cols, rf in gs)

def vis_cols(gs):
    out = []
    for cols, _ in gs:
        for c in cols:
            if c not in out:
                out.append(c)
    return out

def pii_cells(rung, persona, brk, esc):
    by, total = {}, 0
    for t, c in C["pii_columns"]:
        gs = access(rung, persona, t, brk, esc)
        n = sum(1 for r in ROWS[t] if visible(gs, r, c))
        by[t + "." + c] = n
        total += n
    return total, by

PLAN = {
    "q1": ({"customers": None}, False), "q2": ({"customers": ["customer_zip_prefix"]}, False),
    "q3": ({"orders": ["purchase_month", "item_value"]}, False),
    "q4": ({"orders": ["customer_id", "delivered_date", "estimated_date"], "customers": ["customer_id", "customer_state"]}, False),
    "q5": ({"payments": ["payment_type", "payment_value"]}, False), "q6": ({"orders": None}, False),
    "q7": ({"orders": ["order_id", "order_status", "customer_id", "purchase_month"], "customers": ["customer_id", "customer_city"]}, True),
    "q8": ({"orders": None}, True),
}

def workgroup(rung, persona):
    if rung == "wg":
        for w in C["workgroups"]:
            if persona in w["members"]:
                return w
    return C["workgroups"][0]

def bill(b):
    mb = max(10, math.ceil(b / MB))
    return mb, mb * MB / TB * C["price_usd_per_tb"]

def query(rung, persona, qid, brk):
    tabs, month = PLAN[qid]
    res = dict(status="ok", rows=0, pii=0, bytes=0, mb=0, usd=0)
    vis, missing = {}, []
    for t, named in tabs.items():
        gs = access(rung, persona, t, brk, False)
        vc = vis_cols(gs)
        if not vc:
            res["status"] = "denied"
            return res
        need = vc if named is None else named
        missing += [c for c in need if c not in vc]
        vis[t] = (gs, need)
    if missing:
        res["status"] = "denied"
        return res
    total = 0.0
    for t, (gs, need) in vis.items():
        read = list(need)
        for cols, rf in gs:
            if rf is not None and rf[0] not in read:
                read.append(rf[0])
        if month and t == "orders":
            scanned = sum(1 for r in ROWS[t] if r["purchase_month"] == C["query_month"])
        else:
            scanned = len(ROWS[t])
        per = 0.0
        for c in read:
            per += C["bytes_per_value"][c]
        total += per * scanned * C["rows_per_sample_row"]
    b = jsround(total)
    w = workgroup(rung, persona)
    if w["limit_gb"] is not None and b > w["limit_gb"] * GB:
        mb, usd = bill(w["limit_gb"] * GB)
        res.update(status="cancelled", bytes=w["limit_gb"] * GB, mb=mb, usd=usd)
        return res
    mb, usd = bill(b)
    res.update(bytes=b, mb=mb, usd=usd)

    def in_month(t, r):
        return not (month and t == "orders" and r["purchase_month"] != C["query_month"])

    def strict(t, cols):
        gs = vis[t][0]
        return [r for r in ROWS[t] if in_month(t, r) and all(visible(gs, r, c) for c in cols)]

    if qid in ("q1", "q6", "q8"):
        t = next(iter(tabs)); gs, cols = vis[t]
        rows = [r for r in ROWS[t] if in_month(t, r) and any(visible(gs, r, c) for c in cols)]
        res["rows"] = len(rows)
        res["pii"] = sum(1 for r in rows for c in cols if t == "customers" and c in ("customer_city", "customer_zip_prefix") and visible(gs, r, c))
    elif qid == "q2":
        zr = strict("customers", ["customer_zip_prefix"])
        res["rows"] = len({r["customer_zip_prefix"] for r in zr}); res["pii"] = len(zr)
    elif qid == "q3":
        res["rows"] = len({r["purchase_month"] for r in strict("orders", ["purchase_month", "item_value"])})
    elif qid == "q4":
        cmap = {r["customer_id"]: r["customer_state"] for r in strict("customers", ["customer_id", "customer_state"])}
        late = [r for r in strict("orders", ["customer_id", "delivered_date", "estimated_date"])
                if r["delivered_date"] is not None and r["delivered_date"] > r["estimated_date"] and r["customer_id"] in cmap]
        res["rows"] = len({cmap[r["customer_id"]] for r in late})
    elif qid == "q5":
        res["rows"] = len({r["payment_type"] for r in strict("payments", ["payment_type", "payment_value"])})
    elif qid == "q7":
        cm = {r["customer_id"] for r in strict("customers", ["customer_id", "customer_city"])}
        jr = [r for r in strict("orders", ["order_id", "order_status", "customer_id", "purchase_month"]) if r["customer_id"] in cm]
        res["rows"] = len(jr); res["pii"] = len(jr)
    return res

def catalog():
    cat = []
    for t in TABLES:
        cat.append(dict(domain=C["tags"]["tables"][t]["domain"]))
    for x in C["extra_tables"]:
        cat.append(dict(domain=x["domain"]))
    return cat

def grant_count(rung):
    z = dict(lf=0, named=0, assignments=0, tagGrants=0, filters=0)
    if rung == "iam":
        return z
    if rung == "table":
        n = sum(len(C["named_grants"][p]) for p in PERSONAS)
        return dict(z, lf=n, named=n)
    if rung == "byhand":
        n = sum(1 for p in PERSONAS for e in C["tag_grants"][p] for t in catalog() if t["domain"] in e["domain"])
        return dict(z, lf=n, named=n)
    assign = len(C["tags"]["database"]) + len(catalog()) + len(C["tags"]["columns"]) + sum(x["pii"] for x in C["extra_tables"])
    g = 0
    for p in PERSONAS:
        ex = C["tag_grants"][p]
        if filtered_rung(rung) and p in C["tag_grants_with_filters"]:
            ex = C["tag_grants_with_filters"][p]
        g += len(ex)
    f = len(C["cell_filters"]) if filtered_rung(rung) else 0
    return dict(z, lf=g + f, assignments=assign, tagGrants=g, filters=f)

def run(rung, brk, esc):
    out = dict(totals=dict(pii=0, cancelled=0, denied=0, usd=0), grants=grant_count(rung), personas={})
    for p in PERSONAS:
        total, by = pii_cells(rung, p, brk, esc)
        qs = {q["id"]: query(rung, p, q["id"], brk) for q in C["queries"]}
        canc = den = 0; usd = 0.0
        for qid, n in C["monthly_runs"][p].items():
            r = qs[qid]
            if r["status"] == "cancelled": canc += n
            if r["status"] == "denied": den += n
            usd += n * r["usd"]
        usd = jsround(usd * 100) / 100
        out["personas"][p] = dict(pii=total, pii_by=by, cancelled=canc, denied=den, usd=usd,
                                  queries={k: dict(status=v["status"], rows=v["rows"], pii=v["pii"], bytes=v["bytes"], mb=v["mb"],
                                                   usd=jsround(v["usd"] * 1e6) / 1e6) for k, v in qs.items()})
        t = out["totals"]
        t["pii"] += total; t["cancelled"] += canc; t["denied"] += den; t["usd"] += usd
    out["totals"]["usd"] = jsround(out["totals"]["usd"] * 100) / 100
    return out

canon = dict(meta=dict(orders=len(ROWS["orders"]), customers=len(ROWS["customers"]), payments=len(ROWS["payments"]),
                       south_customers=sum(1 for r in ROWS["customers"] if r["customer_region"] == "S")), runs={})
for rid in RUNG_IDS:
    canon["runs"][rid] = dict(plain=run(rid, False, False), brk=run(rid, True, False), esc=run(rid, False, True))
print(json.dumps(canon, indent=1))
