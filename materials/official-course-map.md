# Official course map - learn-lake-formation-athena-with-phoebe

Lake Formation & Governed Athena, by Phoebe Fu. Course 2 of a 7-course AWS data platform series. Internal build
document: never linked from an audience page.

**Re-verify the docs before delivery.** Lake Formation and Athena change monthly (the CloudTrail source-identity
join is from February 2026). Every fact below was read at source on 2026-11-30 unless marked reported.

Question across all six sessions: for this person or app, running this query, what comes back, what does it cost,
and what proves it?

Running case: **Ironbark Freight**, a constructed regional parcel carrier. Label it "Constructed Ironbark Freight
example" every time. Personas (constructed): data lake admin, finance analyst, operations analyst, customer-support
app (service role), external auditor. Documentation account id 111122223333 only. Region ap-southeast-1, matching
learn-medallion-lake-aws. Gold tables governed here: `ironbark_gold.orders`, `ironbark_gold.customers`,
`ironbark_gold.payments` (the bench's real rows), plus the medallion course's `gold.monthly_delivery_summary` named
in prose only.

Audience: a data leader or analyst who knows SQL and the medallion layers, never granted a Lake Formation
permission or set an Athena limit. Browser only, no AWS account. Every command and JSON block on a page is
illustrative and labelled so; nothing was run against AWS.

## Evidence files (the facts, with quotes and URLs)

| File | Covers | Fact ids |
|---|---|---|
| `materials/facts-lf-permissions.md` | permission model, admin, registering, hybrid mode, CloudTrail for LF | P-F1 .. P-F51 (written F1..F51 in the file) |
| `materials/facts-lf-tags-filters.md` | LF-TBAC, inheritance, data filters, what Athena returns | T-F1 .. T-F66 |
| `materials/facts-athena.md` | workgroups, data usage controls, override, results encryption, pricing, Athena + LF, CloudTrail | A-F1.1 .. A-F7.6 |

Tier: all three files were read at source on 2026-11-30 by source readers working for the lead; quotes are verbatim
and under 25 words. Pricing for Singapore was read from the JSON endpoint the pricing page itself loads (the table
is rendered by script); $5.00 per TB also appears in the page's own static worked example.

## Per-session coverage

### Session 1 - Who sees what, the AWS way (green)
- Two gates: a request must pass IAM and Lake Formation (P-F1, P-F2, P-F3). LF is GRANT/REVOKE, Region-scoped (P-F4).
- Permissions: SELECT, DESCRIBE, ALTER, INSERT, DELETE, DROP, Super; database CREATE_TABLE; location DATA_LOCATION_ACCESS (P-F6..P-F13).
  DESCRIBE shows the table but no query runs (P-F8). DATA_LOCATION_ACCESS is NOT needed to query (P-F12). INSERT and DELETE
  are documented as also allowing reads (P-F9).
- Column grants: include list or exclude list (P-F15); the engine applies the filter and fails closed (P-F18).
- Data lake administrator: up to 30 (P-F20); implicit DESCRIBE everywhere, may grant anything to anyone including
  self, but holds no implicit SELECT (P-F21, P-F22); AWS recommends not using an AdministratorAccess user (P-F25); read-only admins (P-F26).
- Registering an S3 location: switches integrated-engine reads to LF-vended credentials (P-F27, P-F28); service-linked
  role vs your own role (P-F29..P-F31); readers need lakeformation:GetDataAccess with Resource "*" (P-F32, P-F33).
  Registering does NOT block direct S3 access (P-F35) - set up for session 5.
- Defaults keep LF effectively off: IAMAllowedPrincipals holds Super, "Use only IAM access control" (P-F38..P-F42).
  Hybrid access mode vs LF-only (P-F43..P-F46). **Contested, teach the disagreement:** AWS recommends hybrid for
  migration; LF-only moves everyone in one step but can break automation and ETL (P-F44).
- Build-along: map Ironbark's 5 personas to what each may see; widget `data-mode="matrix"` (IAM only vs table grants).

### Session 2 - LF-Tags: grant by label, not by table (green)
- LF-TBAC grants on tag values (T-F1); recommended at large catalog size (T-F2); key with many values (T-F3).
- AWS worked example: 17 permissions via 5 assignments + 8 grants (T-F4); n(P) x n(R) vs n(P) + n(R) (T-F5).
  **Contested:** AWS itself frames the advantage as clear "when there are tens of databases and hundreds of tables" (T-F6);
  at five personas the totals are close. The tags widget prints both.
- New tables pick up access by being tagged (T-F7). IAM tags are not LF-Tags (T-F8).
- Who may create and assign tags (T-F9..T-F12). Expressions: OR within a key, AND across keys, separate grants for OR
  across keys (T-F13..T-F15). One value per key per resource (T-F16). Tags only on existing resources (T-F17).
- Limits: lower case, 50 chars (T-F18); 50 tags per resource (T-F19); tags per account: **AWS pages disagree, 10,000 vs
  1,000** (T-F20, teach the conflict, cite the Service Quotas figure as the adjustable quota); 1,000 values per key; expressions (T-F21).
- Partial tag match downgrades write permissions to DESCRIBE (T-F22). Tag + named grants = union (T-F23, P-F19).
  LF permissions are secondary to IAM (T-F25).
- Inheritance database -> table -> column, override by the same key with a new value, removing restores (T-F26..T-F31).
- Build-along: design a 3-key ontology (domain, sensitivity, tier) and tag the Gold tables; widget `data-mode="tags"`.

### Session 3 - PII by column, row and cell (yellow)
- Data filtering gives column-, row- and cell-level security (T-F32, T-F33); SELECT only (T-F34).
- A data cell filter = column include or exclude list + row filter expression or all rows (T-F35, T-F36).
- Row filter: restricted PartiQL, no functions, no column-to-column comparison; operators listed (T-F37, T-F38);
  under 2048 characters (T-F39); no array or map (T-F40). 100 filters per principal per table (T-F41).
- What filters cannot do: no views or resource links (T-F42, T-F57); no column filtering on partition keys (T-F43);
  all-rows beats a predicate (T-F44); cannot be granted through LF-Tags (T-F48); a renamed excluded column is no longer
  excluded (T-F54); Avro/custom SerDe metadata can leak (T-F56). Nested columns: AWS pages disagree (T-F42 vs T-F62).
- What Athena returns: no access = access denied (T-F49); LF hands Athena the allowed column list (T-F50, P-F34);
  only included columns are queryable (T-F51, T-F52). **Exact SELECT * output with excluded columns is not stated by
  AWS** (T-F53): the bench removes them, labelled as implied, and models an explicitly named excluded column as an error.
  Filtered-out rows are simply absent (T-F55).
- Athena engine version 3 for cell-level security (T-F61); four extra IAM actions for cell-filtered tables (T-F65);
  SELECT INTO not supported (T-F66); Athena Spark ignores LF permissions (T-F63).
- Build-along: write three data cell filters; widget `data-mode="filters"`.

### Session 4 - Athena workgroups and byte limits (orange)
- Workgroups: what they separate and enforce (A-F1.1..A-F1.5); primary workgroup (A-F1.6); 1,000 per Region (A-F1.7);
  IAM scoping to a workgroup ARN (A-F1.8, A-F1.9); allowing one workgroup does not deny others (A-F1.10); primary as a fallback (A-F1.11).
- Data usage controls: one per-query limit, several workgroup-wide limits (A-F2.1); over the per-query limit = cancelled
  (A-F2.2), fixed action (A-F2.5); 10 MB to 7 EB (A-F2.3), API minimum 10,000,000 bytes (A-F2.4); cancelled is still charged
  (A-F2.6); partial results stay in S3 (A-F2.7); workgroup-wide limits are hourly or daily, alert via CloudWatch + SNS, never
  cancel (A-F2.8..A-F2.11).
- Override client-side settings: off by default; results location, bucket owner, encryption, object control win; silent
  replacement (A-F3.1..A-F3.5). **Not stated** whether override affects the per-query limit (A-F3.6): teach as unknown.
- Results location and encryption: SSE_S3, SSE_KMS, CSE_KMS; minimum encryption only when override is off; managed
  query results (24 hours) (A-F4.1..A-F4.8).
- Pricing, read 2026-11-30: $5.00 per TB scanned, US East (N. Virginia) and Asia Pacific (Singapore); rounded up to the MB,
  10 MB minimum; DDL and failed queries free; cancelled charged for data scanned (A-F5.1..A-F5.4, A-F5.9); "save up to 90%"
  (pricing page) vs "30% to 90%" (FAQ) (A-F5.5); worked example $15 / $5 / $1.25 (A-F5.6).
- Build-along: limits for an analyst and an app workgroup; widget `data-mode="bytes"`.

### Session 5 - Read-only SQL roles apps cannot escape (orange)
- Athena + LF: the querying user needs lakeformation:GetDataAccess (A-F6.1, A-F6.2, P-F33); credential vending per query
  (A-F6.3, A-F6.4); IAM S3 read not needed for LF-governed reads (A-F6.5, A-F6.6).
- **The bypass:** LF does not block direct S3 access granted by IAM or bucket policies (A-F6.7, P-F35). Writes, unregistered
  data, results locations and query history are outside LF (A-F6.8..A-F6.10, P-F36, T-F58). CTAS needs IAM S3 write (A-F6.11).
- Role design (constructed policy JSON, labelled illustrative): athena:StartQueryExecution etc. on ONE workgroup ARN,
  lakeformation:GetDataAccess, glue read actions, explicit Deny on s3:GetObject to the lake prefixes, results bucket only.
  IAM explicit deny semantics and policy syntax are learn-aws b2's: link, do not reteach.
- Workgroup enforcement and the results bucket as a side door (A-F3.2, A-F6.9).
- Build-along: review the support app's role and find the escape (a direct S3 read); widget `data-mode="escape"`.

### Session 6 - Audit and the access bench (red)
- CloudTrail: all LF API calls (P-F47); GrantPermissions shows grantor, grantee, resource (P-F48); GetDataAccess is logged
  when credentials are vended, with requesterService and lakeFormationPrincipal (P-F49, A-F7.4); Athena calls logged, query
  text masked as ***OMITTED***, recover via GetQueryExecution (A-F7.1..A-F7.3); S3 GetObject joins to GetDataAccess on the
  role identifier, opt-in SET_SOURCE_IDENTITY since February 2026, S3 data events cost extra (P-F50, A-F7.5, A-F7.6).
  **Gap:** no page documents an Athena query id inside GetDataAccess (P-F51 note): do not teach a query-id join.
- The bench (below).

## Bench canon (node engine assets/lfa-live.js == python materials/lfa_reference.py, compare-ladder MATCH)

Sample: 3,000 real Olist orders (seed 20261130), their 3,000 customers, 3,108 payment rows; 398 customers in the South
region (PR, RS, SC). PII cells = city + zip prefix, 6,000 per persona if fully visible, 30,000 across five personas.
Size model (modelled): each sample row = 100,000 production rows; binary units; $5.00 per TB.

| Rung | PII cells, all personas | support app | denied runs/month | cancelled runs/month | monthly cost | LF grants (+ tag assignments) |
|---|---|---|---|---|---|---|
| 1 IAM only, S3 read for everyone | 30,000 | 6,000 | 0 | 0 | $113.50 | 0 |
| 2 LF grants by table | 12,000 | 6,000 | 14 | 0 | $112.80 | 7 |
| 3 LF-Tags by sensitivity | 6,000 | 6,000 | 14 | 0 | $112.69 | 4 (+71) |
| 4 Data cell filters for the support app | 398 | 398 | 14 | 0 | $113.56 | 6 (+71) |
| 5 Workgroup byte limits | 398 | 398 | 14 | 80 | $112.44 | 6 (+71) |
| Anti-lever: by hand, 40 tables | 6,000 | 6,000 | 14 | 0 | $112.69 | 94 |

- Rung 2 per persona: admin 0 (DESCRIBE only, 4 runs denied), finance 0, ops 6,000, support 6,000, auditor 0 (10 runs denied).
- Rung 4 costs MORE than rung 3 ($113.56 vs $112.69): the row filter column is read and a row filter skips no file. Teach it.
- Rung 5: cancelled per month finance 20, ops 30, support 30 (each "Everything in orders" run). Limits: wg-analysts 12 GB,
  wg-support-app 8 GB, wg-audit 5 GB, wg-lake-admin 5 GB. Cost falls only $1.12 because a cancelled query is billed for what it
  scanned: a per-query limit caps each runaway, it is not a discount. Biggest line: the support app's lookup, 3,000 runs at
  6.98 GB each (it reads the whole customers table for every lookup), about $102 a month.
- Break (zip tagged public) at rung 4: support 3,398 (398 city + 3,000 zip), ops 3,000, total 6,398. At rung 3: total 9,000.
  At rungs 1, 2 and the anti-lever: no change (no tag is read).
- Escape (support keeps s3:GetObject) at rungs 2-5: support 6,000. At rung 1: no change.
- Queries per run at rung 5 (bytes modelled): finance q3 1.01 GB, q5 1.16 GB, q8 0.88 GB, q6 cancelled at 12 GB; ops q1 4.89 GB
  3,000 rows, q4 10.76 GB 19 states, q6 cancelled; support q1 6.43 GB 3,000 rows, q7 6.98 GB 19 rows, q2 fails (zip not
  permitted), q6 cancelled at 8 GB; auditor q5 1.16 GB, 4 payment types.
- Tags widget: 40 tables, 5 personas: tags 4 grants + 71 assignments vs 94 by hand. Add one persona: +1 vs +27 by hand
  (27 orders + customers tables). Add one customers table: +2 assignments vs +2 grants (ops, support).
- selfTest: clean PASS; planted "leak" (support filter ignored) FAILS on two checks.

## Seams (absolute links, never reteach)

| Sibling | Owns | Link where |
|---|---|---|
| learn-aws a3, b2, b3, b4, b8 | IAM policy syntax, Glue catalog, Athena pay-per-byte, IAM+cost bench | s1 (b3, a3), s4 (b4), s5 (b2) |
| learn-data-access-control | RBAC/ABAC, least privilege, row/column security, masking (vendor-neutral) | s1, s3 |
| learn-medallion-lake-aws (live) | the layers and the Gold tables governed here | s1, s6 |
| learn-aws-foundation (live) | VPC endpoints, roles + trust, OIDC, CloudWatch alarms | s4 (alarms), s5 (roles) once each |
| learn-amazon-quick | Lake Formation reaches only direct Athena queries in Quick | s5 once |
| planned series siblings: cross-account sharing, GitLab + Scalr, data app, agent-ready platform | "elsewhere in the series", no links | |

## Not covered (honest list)

- Cross-account sharing, resource links, LF-Tag sharing to other accounts (planned series sibling).
- Lake Formation for Redshift, EMR, Glue ETL jobs, Athena for Apache Spark beyond the one-line warning.
- Iceberg / Hudi / Delta specifics beyond the support line (T-F64).
- Governed tables, data quality, lineage, Amazon DataZone / SageMaker Unified Studio.
- IAM Identity Center trusted identity propagation, SAML and Quick principals beyond naming them (P-F5).
- Running anything in a real AWS account. No command on any page was run against AWS.

## Contested or unresolved (teach the disagreement)

- Hybrid access mode vs LF-only (P-F44, P-F45).
- Tags vs named grants at small scale (T-F6; the tags widget).
- LF-Tag count per account: 10,000 vs 1,000 on two AWS pages (T-F20).
- Grant option with column filtering: two AWS pages disagree (T-F46).
- Nested columns and cell-level security: two pages disagree (T-F42, T-F62).
- SELECT * with excluded columns: output not stated (T-F53).
- Override client-side settings and the per-query limit: not stated (A-F3.6).
- Savings from columnar formats: "up to 90%" vs "30% to 90%" (A-F5.5).

## Citation appendix

The full URL lists with page titles are the appendices of the three facts files. Pages used most:
- https://docs.aws.amazon.com/lake-formation/latest/dg/lf-permissions-overview.html (Overview of Lake Formation permissions)
- https://docs.aws.amazon.com/lake-formation/latest/dg/lf-permissions-reference.html (Lake Formation permissions reference)
- https://docs.aws.amazon.com/lake-formation/latest/dg/implicit-permissions.html (Implicit Lake Formation permissions)
- https://docs.aws.amazon.com/lake-formation/latest/dg/access-control-underlying-data.html (Underlying data access control)
- https://docs.aws.amazon.com/lake-formation/latest/dg/hybrid-access-mode.html (Hybrid access mode)
- https://docs.aws.amazon.com/lake-formation/latest/dg/tag-based-access-control.html (Lake Formation tag-based access control)
- https://docs.aws.amazon.com/lake-formation/latest/dg/data-filtering.html (Data filtering and cell-level security)
- https://docs.aws.amazon.com/lake-formation/latest/dg/logging-using-cloudtrail.html (Logging Lake Formation API calls using CloudTrail)
- https://docs.aws.amazon.com/athena/latest/ug/workgroups-setting-control-limits-cloudwatch.html (Per-query and per-workgroup data usage controls)
- https://docs.aws.amazon.com/athena/latest/ug/workgroups-settings-override.html (Override client-side settings)
- https://docs.aws.amazon.com/athena/latest/ug/security-athena-lake-formation.html (Use Athena to query data registered with Lake Formation)
- https://docs.aws.amazon.com/athena/latest/ug/monitor-with-cloudtrail.html (Log Athena API calls with CloudTrail)
- https://aws.amazon.com/athena/pricing/ (Amazon Athena Pricing, read 2026-11-30)
- Data: Brazilian E-Commerce Public Dataset by Olist (Kaggle), CC BY-NC-SA 4.0.
