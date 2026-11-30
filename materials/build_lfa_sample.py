#!/usr/bin/env python3
"""Build assets/lfa-sample.js: the access bench's rows AND its constructed configuration.

Internal build script. Not linked from any audience-facing page.

Usage:  python3 materials/build_lfa_sample.py <dir-with-olist-csvs>
Fetch:  python3 -c "import kagglehub; print(kagglehub.dataset_download('olistbr/brazilian-ecommerce'))"

Source: Brazilian E-Commerce Public Dataset by Olist (Kaggle), CC BY-NC-SA 4.0.
Tables used: olist_orders_dataset.csv, olist_order_items_dataset.csv, olist_customers_dataset.csv,
olist_order_payments_dataset.csv.

What is REAL (from the public rows): a seeded draw of N_ORDERS orders and, for each, its customer
(city, zip code prefix, state: the PII stand-ins) and its payment rows. Order status, purchase,
delivery and estimated dates (quantised to the day), item value and freight value (sums over the
order's item lines, in cents). Ids are replaced by running numbers. The region column is the
official IBGE grouping of Brazilian states into five regions (N, NE, CO, SE, S).

What is CONSTRUCTED (labelled on the widget, all in `config` below): Ironbark Freight's personas,
LF-Tags, grants, data cell filters, workgroups and per-query limits, the 37 extra catalog tables
used only to count grants, the monthly query mix, and the Parquet size model (bytes per value,
production rows per sample row). Everything the bench prints is computed from rows + config, in the
browser (assets/lfa-live.js) and again in materials/lfa_reference.py.
"""
import json, os, random, sys
from datetime import date
import pandas as pd

SEED = 20261130
N_ORDERS = 3000
BASE = date(2016, 9, 1)
STATUS = ["delivered", "shipped", "canceled", "unavailable", "invoiced", "processing", "created", "approved"]
REGION_OF = {"AC": "N", "AM": "N", "AP": "N", "PA": "N", "RO": "N", "RR": "N", "TO": "N",
             "AL": "NE", "BA": "NE", "CE": "NE", "MA": "NE", "PB": "NE", "PE": "NE", "PI": "NE", "RN": "NE", "SE": "NE",
             "DF": "CO", "GO": "CO", "MS": "CO", "MT": "CO",
             "ES": "SE", "MG": "SE", "RJ": "SE", "SP": "SE",
             "PR": "S", "RS": "S", "SC": "S"}
REGIONS = ["N", "NE", "CO", "SE", "S"]
PTYPES = ["credit_card", "boleto", "voucher", "debit_card", "not_defined"]

src = sys.argv[1]
o = pd.read_csv(os.path.join(src, "olist_orders_dataset.csv"))
it = pd.read_csv(os.path.join(src, "olist_order_items_dataset.csv"))
cu = pd.read_csv(os.path.join(src, "olist_customers_dataset.csv"), dtype={"customer_zip_code_prefix": str})
pa = pd.read_csv(os.path.join(src, "olist_order_payments_dataset.csv"))
full_n = len(o)
agg = it.groupby("order_id").agg(val=("price", "sum"), fr=("freight_value", "sum"))
o = o.merge(agg, how="left", left_on="order_id", right_index=True).merge(cu, how="left", on="customer_id")
o["val"] = (o["val"].fillna(0) * 100).round().astype(int)
o["fr"] = (o["fr"].fillna(0) * 100).round().astype(int)
o = o.sort_values("order_id").reset_index(drop=True)
rng = random.Random(SEED)
pick = sorted(rng.sample(range(len(o)), N_ORDERS))
s = o.loc[pick].reset_index(drop=True)

def day(x):
    if pd.isna(x): return None
    return (pd.Timestamp(x).date() - BASE).days

def midx(d):
    dd = date.fromordinal(BASE.toordinal() + d)
    return (dd.year - 2016) * 12 + dd.month - 9

cities = sorted(s.customer_city.unique().tolist())
states = sorted(s.customer_state.unique().tolist())
orders = dict(oid=[], cid=[], st=[], pd=[], dd=[], ed=[], val=[], fr=[], rg=[], m=[])
customers = dict(cid=[], city=[], zip=[], uf=[], rg=[])
oid_of = {}
for n, r in s.iterrows():
    pdv = day(r.order_purchase_timestamp); ddv = day(r.order_delivered_customer_date); edv = day(r.order_estimated_delivery_date)
    rg = REGIONS.index(REGION_OF[r.customer_state])
    orders["oid"].append(n + 1); orders["cid"].append(n + 1); orders["st"].append(STATUS.index(r.order_status))
    orders["pd"].append(pdv); orders["dd"].append(-1 if ddv is None else ddv - pdv); orders["ed"].append(edv - pdv)
    orders["val"].append(int(r.val)); orders["fr"].append(int(r.fr)); orders["rg"].append(rg); orders["m"].append(midx(pdv))
    customers["cid"].append(n + 1); customers["city"].append(cities.index(r.customer_city))
    customers["zip"].append(int(r.customer_zip_code_prefix)); customers["uf"].append(states.index(r.customer_state)); customers["rg"].append(rg)
    oid_of[r.order_id] = n + 1
p = pa[pa.order_id.isin(oid_of)].sort_values(["order_id", "payment_sequential"])
payments = dict(oid=[], pt=[], inst=[], val=[])
for _, r in p.iterrows():
    payments["oid"].append(oid_of[r.order_id]); payments["pt"].append(PTYPES.index(r.payment_type))
    payments["inst"].append(int(r.payment_installments)); payments["val"].append(int(round(r.payment_value * 100)))
n_months = max(orders["m"]) + 1
months = ["%04d-%02d" % (2016 + (8 + m) // 12, (8 + m) % 12 + 1) for m in range(n_months)]

# ------------------------------------------------------------------ constructed configuration
GB = 2 ** 30
config = dict(
    note="Constructed Ironbark Freight example. Personas, tags, grants, filters, workgroups, the extra catalog tables, the query mix and the size model are invented for teaching.",
    database="ironbark_gold",
    tables=dict(
        orders=dict(cols=["order_id", "customer_id", "order_status", "purchase_date", "delivered_date", "estimated_date",
                          "item_value", "freight_value", "customer_region", "purchase_month"], partition="purchase_month"),
        customers=dict(cols=["customer_id", "customer_city", "customer_zip_prefix", "customer_state", "customer_region"], partition=None),
        payments=dict(cols=["order_id", "payment_type", "installments", "payment_value"], partition=None)),
    # Parquet size model (modelled): compressed bytes per value; the partition column lives in the S3 path (0 bytes)
    bytes_per_value={"order_id": 17.0, "customer_id": 17.0, "order_status": 0.4, "purchase_date": 2.2, "delivered_date": 2.4,
                     "estimated_date": 1.8, "item_value": 3.6, "freight_value": 3.2, "customer_region": 0.2, "purchase_month": 0.0,
                     "customer_city": 5.5, "customer_zip_prefix": 2.6, "customer_state": 0.3,
                     "payment_type": 0.4, "installments": 0.6, "payment_value": 3.6},
    rows_per_sample_row=100000,
    price_usd_per_tb=5.0,
    units="MB = 2^20 bytes, GB = 2^30, TB = 2^40; bytes rounded up to the MB, 10 MB minimum per query",
    pii_columns=[["customers", "customer_city"], ["customers", "customer_zip_prefix"]],
    tags=dict(
        database={"tier": "gold", "sensitivity": "internal"},
        tables={"orders": {"domain": "orders"}, "customers": {"domain": "customers"}, "payments": {"domain": "finance"}},
        columns={"customers.customer_city": {"sensitivity": "pii"}, "customers.customer_zip_prefix": {"sensitivity": "pii"},
                 "customers.customer_state": {"sensitivity": "public"}, "customers.customer_region": {"sensitivity": "public"}}),
    break_tag=dict(column="customers.customer_zip_prefix", key="sensitivity", value="public"),
    personas=[
        dict(id="admin", label="Data lake admin", principal="arn:aws:iam::111122223333:role/ironbark-lake-admin"),
        dict(id="finance", label="Finance analyst", principal="arn:aws:iam::111122223333:role/ironbark-finance-analyst"),
        dict(id="ops", label="Operations analyst", principal="arn:aws:iam::111122223333:role/ironbark-ops-analyst"),
        dict(id="support", label="Customer-support app", principal="arn:aws:iam::111122223333:role/ironbark-support-app"),
        dict(id="auditor", label="External auditor", principal="arn:aws:iam::111122223333:role/ironbark-external-auditor")],
    named_grants={"admin": [], "finance": ["orders", "payments"], "ops": ["orders", "customers"],
                  "support": ["orders", "customers"], "auditor": ["payments"]},
    tag_grants={"admin": [], "finance": [{"domain": ["orders", "finance"], "sensitivity": ["public", "internal"]}],
                "ops": [{"domain": ["orders", "customers"], "sensitivity": ["public", "internal"]}],
                "support": [{"domain": ["orders", "customers"], "sensitivity": ["public", "internal", "pii"]}],
                "auditor": [{"domain": ["finance"], "sensitivity": ["public", "internal"]}]},
    tag_grants_with_filters={"support": [{"domain": ["customers"], "sensitivity": ["public"]}]},
    cell_filters=[
        dict(name="support_south_customers", principal="support", table="customers", row=dict(col="customer_region", eq="S"),
             exclude=["customer_zip_prefix"]),
        dict(name="support_south_orders", principal="support", table="orders", row=dict(col="customer_region", eq="S"), exclude=[])],
    workgroups=[
        dict(id="primary", limit_gb=None, members=[]),
        dict(id="wg-analysts", limit_gb=12, members=["finance", "ops"]),
        dict(id="wg-support-app", limit_gb=8, members=["support"]),
        dict(id="wg-audit", limit_gb=5, members=["auditor"]),
        dict(id="wg-lake-admin", limit_gb=5, members=["admin"])],
    query_month="2018-08",
    queries=[
        dict(id="q1", label="Customer list", sql="SELECT * FROM customers"),
        dict(id="q2", label="Customers per zip prefix", sql="SELECT customer_zip_prefix, COUNT(*) FROM customers GROUP BY 1"),
        dict(id="q3", label="Revenue by month", sql="SELECT purchase_month, SUM(item_value) FROM orders GROUP BY 1"),
        dict(id="q4", label="Late deliveries by state",
             sql="SELECT c.customer_state, COUNT(*) FROM orders o JOIN customers c ON o.customer_id = c.customer_id WHERE o.delivered_date > o.estimated_date GROUP BY 1"),
        dict(id="q5", label="Payment mix", sql="SELECT payment_type, SUM(payment_value) FROM payments GROUP BY 1"),
        dict(id="q6", label="Everything in orders", sql="SELECT * FROM orders"),
        dict(id="q7", label="Support lookup, one month",
             sql="SELECT o.order_id, o.order_status, c.customer_city FROM orders o JOIN customers c ON o.customer_id = c.customer_id WHERE o.purchase_month = '2018-08'"),
        dict(id="q8", label="One month of orders", sql="SELECT * FROM orders WHERE purchase_month = '2018-08'")],
    monthly_runs={"admin": {"q1": 2, "q6": 2},
                  "finance": {"q3": 60, "q5": 60, "q6": 20, "q8": 40},
                  "ops": {"q1": 10, "q4": 90, "q6": 30, "q8": 60},
                  "support": {"q6": 30, "q7": 3000},
                  "auditor": {"q1": 5, "q5": 10, "q6": 5}},
)
# 37 extra catalog tables (constructed) so the grant count can be shown at a realistic size: 40 in all
crng = random.Random(SEED + 1)
DOMS = ["orders", "customers", "finance"]
extra = []
for i in range(37):
    d = DOMS[i % 3]
    ncols = crng.randint(6, 18)
    npii = (crng.randint(1, 3) if d == "customers" else (1 if crng.random() < 0.25 else 0))
    extra.append(dict(name="%s_%02d" % (d, i + 1), domain=d, cols=ncols, pii=npii))
config["extra_tables"] = extra

out = dict(meta=dict(source="Brazilian E-Commerce Public Dataset by Olist (Kaggle)", licence="CC BY-NC-SA 4.0",
                     full_orders=full_n, sampled_orders=N_ORDERS, payment_rows=len(payments["oid"]), seed=SEED),
           base="2016-09-01", status=STATUS, regions=REGIONS, states=states, cities=cities, ptypes=PTYPES, months=months,
           orders=orders, customers=customers, payments=payments, config=config)
dst = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "lfa-sample.js")
with open(dst, "w") as f:
    f.write("/* Access bench rows + constructed config. Real rows: Brazilian E-Commerce Public Dataset by Olist, CC BY-NC-SA 4.0.\n"
            "   Personas, tags, grants, filters, workgroups and the size model are constructed. Generated by materials/build_lfa_sample.py (json.dumps). */\n")
    f.write("window.LFA_SAMPLE = " + json.dumps(out, separators=(",", ":")) + ";\n")
print("orders", N_ORDERS, "payments", len(payments["oid"]), "cities", len(cities), "months", n_months, "bytes", os.path.getsize(dst))
print("region counts", {REGIONS[k]: orders["rg"].count(k) for k in range(5)})
print("query month orders", sum(1 for m in orders["m"] if months[m] == config["query_month"]))
