# Athena facts - read at source

Source reader output for learn-lake-formation-athena-with-phoebe. Every fact was read at source on 2026-11-30.
Quotes are verbatim and under 25 words. Nothing here is from memory; where a page did not say something, the gap is stated.

---

## 1. Workgroups

**F1.1** Workgroups separate workloads, control team access, enforce configuration, and track metrics and costs.
> "You can use Athena workgroups to separate workloads, control team access, enforce configuration, and track query metrics and control costs."
URL: https://docs.aws.amazon.com/athena/latest/ug/workgroups-manage-queries-control-costs.html - read at source 2026-11-30

**F1.2** A workgroup is an IAM resource, so identity-based policies can scope who may use it.
> "Because workgroups act as IAM resources, you can use resource-level identity-based policies to control who can access a workgroup and run queries in it."
URL: https://docs.aws.amazon.com/athena/latest/ug/workgroups-manage-queries-control-costs.html - read at source 2026-11-30

**F1.3** Each workgroup keeps its own query history and saved queries.
> "Each workgroup has its own query history and a list of saved queries for the queries in that workgroup"
URL: https://docs.aws.amazon.com/athena/latest/ug/workgroups-manage-queries-control-costs.html - read at source 2026-11-30

**F1.4** Settings a workgroup can enforce: results location, expected bucket owner, encryption, object control on the results bucket.
> "These settings include query results location in Amazon S3, expected bucket owner, encryption, and control of objects written to the query results bucket."
URL: https://docs.aws.amazon.com/athena/latest/ug/workgroups-manage-queries-control-costs.html - read at source 2026-11-30

**F1.5** The workgroup configuration object also holds CloudWatch metrics publishing, the override flag, and data usage limits.
> "whether the Amazon CloudWatch Metrics are enabled for the workgroup and whether workgroup settings override query settings, and the data usage limits"
URL: https://docs.aws.amazon.com/athena/latest/APIReference/API_WorkGroupConfiguration.html - read at source 2026-11-30

**F1.6** Every account has a primary workgroup; it cannot be deleted; by default all authenticated users can use it.
> "The primary workgroup cannot be deleted. The default permissions allow all authenticated users access to this workgroup."
URL: https://docs.aws.amazon.com/athena/latest/ug/workgroups-manage-queries-control-costs.html - read at source 2026-11-30

**F1.7** Limit: up to 1000 workgroups per Region per account; disabling a workgroup stops queries in it.
> "You can create up to 1000 workgroups per AWS Region in your account."
URL: https://docs.aws.amazon.com/athena/latest/ug/workgroups-manage-queries-control-costs.html - read at source 2026-11-30

**F1.8** Workgroup ARN format for IAM policy resources.
> "arn:aws:athena:<region>:<user-account>:workgroup/<workgroup-name>"
URL: https://docs.aws.amazon.com/athena/latest/ug/example-policies-workgroup.html - read at source 2026-11-30

**F1.9** AWS example policy grants `athena:StartQueryExecution` and `athena:StopQueryExecution` with Resource set to one workgroup ARN (`.../workgroup/test_workgroup`).
> "In this policy, a user is allowed to run queries in the workgroup"
URL: https://docs.aws.amazon.com/athena/latest/ug/example-policies-workgroup.html - read at source 2026-11-30

**F1.10** A policy allowing one workgroup does not by itself deny the others (a teaching trap).
> "Note that the example policy does not limit users to only this workgroup or deny access to other workgroups."
URL: https://docs.aws.amazon.com/athena/latest/ug/example-policies-workgroup.html - read at source 2026-11-30

**F1.11** AWS recommends also granting the primary workgroup ARN (`.../workgroup/primary`) as a fallback if the designated workgroup is deleted or disabled.
> "We recommend that you add the primary workgroup resource for all users who are otherwise configured to run queries in their designated workgroups."
URL: https://docs.aws.amazon.com/athena/latest/ug/example-policies-workgroup.html - read at source 2026-11-30

---

## 2. Data usage controls

**F2.1** Two control types: one per-query limit and multiple per-workgroup limits per workgroup.
> "For each workgroup, you can set only one per-query limit and multiple per-workgroup limits."
URL: https://docs.aws.amazon.com/athena/latest/ug/workgroups-setting-control-limits-cloudwatch.html - read at source 2026-11-30

**F2.2** A query that exceeds the per-query limit is cancelled.
> "If any query that runs in the workgroup exceeds the limit, it is canceled."
URL: https://docs.aws.amazon.com/athena/latest/ug/workgroups-setting-control-limits-cloudwatch.html - read at source 2026-11-30

**F2.3** Per-query limit bounds in the console: 10 MB minimum, 7 EB maximum.
> "Specify a value between 10 MB (minimum) and 7 EB (maximum)."
URL: https://docs.aws.amazon.com/athena/latest/ug/workgroups-setting-control-limits-cloudwatch.html - read at source 2026-11-30

**F2.4** API field `BytesScannedCutoffPerQuery` has a minimum of 10,000,000 bytes (decimal 10 MB). No maximum is stated on the API page.
> "The upper data usage limit (cutoff) for the amount of bytes a single query in a workgroup is allowed to scan."
URL: https://docs.aws.amazon.com/athena/latest/APIReference/API_WorkGroupConfiguration.html - read at source 2026-11-30

**F2.5** The cancel action is fixed; it cannot be changed to alert-only.
> "The default action is to cancel the query if it exceeds the limit. This setting cannot be changed."
URL: https://docs.aws.amazon.com/athena/latest/ug/workgroups-setting-control-limits-cloudwatch.html - read at source 2026-11-30

**F2.6** A query cancelled by the limit is still charged.
> "Canceled queries are charged according to Amazon Athena pricing."
URL: https://docs.aws.amazon.com/athena/latest/ug/workgroups-setting-control-limits-cloudwatch.html - read at source 2026-11-30

**F2.7** Cancelled or failed queries may leave partial results in S3 that Athena does not delete.
> "Athena does not delete partial results from the Amazon S3 prefix where results are stored."
URL: https://docs.aws.amazon.com/athena/latest/ug/workgroups-setting-control-limits-cloudwatch.html - read at source 2026-11-30

**F2.8** Workgroup-wide limits are thresholds on hourly or daily aggregates of data scanned.
> "set multiple thresholds on hourly or daily aggregates on data scanned by queries running in the workgroup."
URL: https://docs.aws.amazon.com/athena/latest/ug/workgroups-setting-control-limits-cloudwatch.html - read at source 2026-11-30

**F2.9** Workgroup alerts are CloudWatch alarms that can notify via SNS; they do NOT cancel queries.
> "Alerts are implemented using Amazon CloudWatch alarms ... Queries are not automatically canceled when a threshold is reached."
URL: https://docs.aws.amazon.com/athena/latest/ug/workgroups-setting-control-limits-cloudwatch.html - read at source 2026-11-30

**F2.10** To actually stop spend at workgroup level you must act on the alarm: invoke Lambda or disable the workgroup.
> "Disable the workgroup to stop any further queries from running."
URL: https://docs.aws.amazon.com/athena/latest/ug/workgroups-setting-control-limits-cloudwatch.html - read at source 2026-11-30

**F2.11** Concurrent queries can each stay under the per-query limit yet together breach the workgroup limit; the result is an SNS alarm only.
> "it is possible that each query does not exceed any of the specified limits, but the total sum of data scanned exceeds the data usage limit"
URL: https://docs.aws.amazon.com/athena/latest/ug/workgroups-setting-control-limits-cloudwatch.html - read at source 2026-11-30

---

## 3. Override client-side settings (EnforceWorkGroupConfiguration)

**F3.1** Off by default.
> "When you create or edit a workgroup, you can choose the option Override client-side settings. This option is not selected by default."
URL: https://docs.aws.amazon.com/athena/latest/ug/workgroups-settings-override.html - read at source 2026-11-30

**F3.2** When on, workgroup results location, bucket owner, encryption and object control win over console, API, JDBC and ODBC settings.
> "Workgroup settings override any client-side settings that you specify for a query when you use the console, API actions, or JDBC or ODBC drivers."
URL: https://docs.aws.amazon.com/athena/latest/ug/workgroups-settings-override.html - read at source 2026-11-30

**F3.3** Conflicting client settings do not fail the query; they are silently replaced.
> "If you specify client-side settings in your queries but run them in a workgroup that overrides the settings, the queries will run, but the workgroup settings will be used."
URL: https://docs.aws.amazon.com/athena/latest/ug/workgroups-settings-override.html - read at source 2026-11-30

**F3.4** When off, client settings are used, and workgroup settings apply only where the client set nothing.
> "If the client-side settings are not set, the workgroup-wide settings apply."
URL: https://docs.aws.amazon.com/athena/latest/ug/workgroups-settings-override.html - read at source 2026-11-30

**F3.5** API flag behaviour.
> "If set to \"true\", the settings for the workgroup override client-side settings. If set to \"false\", client-side settings are used."
URL: https://docs.aws.amazon.com/athena/latest/APIReference/API_WorkGroupConfiguration.html - read at source 2026-11-30

**F3.6** Per-query bytes limit and override: the override page lists only results location, bucket owner, encryption and object control; it does not mention the bytes-scanned limit. The controls page says the per-query limit "applies to each query that runs in it" with no dependency on override stated. Do not teach that override is required for the limit to bite - the docs do not say so.
> "You can create only one per-query control limit in a workgroup and it applies to each query that runs in it."
URL: https://docs.aws.amazon.com/athena/latest/ug/workgroups-setting-control-limits-cloudwatch.html - read at source 2026-11-30

---

## 4. Query result location and encryption

**F4.1** A results location must come from the workgroup or the query; otherwise Athena errors.
> "If none of them is set, Athena issues an error that no output location is provided."
URL: https://docs.aws.amazon.com/athena/latest/APIReference/API_WorkGroupConfiguration.html - read at source 2026-11-30

**F4.2** Three encryption types; CSE-KMS strongest, SSE-S3 weakest.
> "For Encryption type, choose CSE-KMS, SSE-KMS, or SSE-S3. Of these three, CSE-KMS offers the highest level of encryption and SSE-S3 the lowest."
URL: https://docs.aws.amazon.com/athena/latest/ug/encrypting-query-results-stored-in-s3.html - read at source 2026-11-30

**F4.3** Only symmetric KMS keys are supported.
> "Athena supports only symmetric keys for reading and writing data."
URL: https://docs.aws.amazon.com/athena/latest/ug/encrypting-query-results-stored-in-s3.html - read at source 2026-11-30

**F4.4** Minimum encryption levels: Basic = SSE_S3, Intermediate = SSE_KMS, Advanced = CSE_KMS; users may pick that level or higher.
> "they can only set the encryption to the minimum level that you configure, or to a higher level if one is available."
URL: https://docs.aws.amazon.com/athena/latest/ug/workgroups-minimum-encryption.html - read at source 2026-11-30

**F4.5** Minimum encryption only works when override is OFF; with override on, the workgroup encryption wins. Free to enable; not for Spark workgroups.
> "The minimum encryption feature is functional only when the workgroup does not enable the Override client-side settings option."
URL: https://docs.aws.amazon.com/athena/latest/ug/workgroups-minimum-encryption.html - read at source 2026-11-30

**F4.6** Managed query results exist: Athena stores results without a customer S3 bucket, no additional cost.
> "With managed query results, you can run SQL queries without providing an Amazon S3 bucket for query result storage."
URL: https://docs.aws.amazon.com/athena/latest/ug/managed-results.html - read at source 2026-11-30

**F4.7** Managed results are kept 24 hours then deleted automatically; access is via GetQueryResults / GetQueryResultsStream on the workgroup.
> "Query results are available for 24 hours. Query results are stored at no cost to you during this period."
URL: https://docs.aws.amazon.com/athena/latest/ug/managed-results.html - read at source 2026-11-30

**F4.8** Managed results limits: no console download over 200 MB; no query result reuse. Encryption defaults to an AWS owned key, or a customer managed key.
> "You cannot download query result files larger than 200 MB from the console."
URL: https://docs.aws.amazon.com/athena/latest/ug/managed-results.html - read at source 2026-11-30

---

## 5. Pricing (read at source 2026-11-30)

**F5.1** SQL per-query price is $5.00 per TB scanned in US East (N. Virginia) AND $5.00 per TB in Asia Pacific (Singapore). The page renders the rate from AWS's pricing endpoint; values read from `b0.p.awsstatic.com/pricing/2.0/meteredUnitMaps/athena/USD/current/athena.json` ("Athena Queries": 5.0000000000 for both Regions). The page's own worked example confirms $5/TB:
> "Price for 3 TB scanned is 3 * $5/TB = $15."
URL: https://aws.amazon.com/athena/pricing/ - read at source 2026-11-30

**F5.2** Billing unit: bytes scanned, rounded UP to the nearest MB, 10 MB minimum per query.
> "You are charged for the number of bytes scanned per query, rounded up to the nearest megabyte, with a 10 MB minimum per query."
URL: https://aws.amazon.com/athena/pricing/ - read at source 2026-11-30

**F5.3** No charge for DDL or failed queries.
> "There are no charges for Data Definition Language (DDL) statements like CREATE, ALTER, or DROP TABLE statements for managing partitions, or failed queries."
URL: https://aws.amazon.com/athena/pricing/ - read at source 2026-11-30

**F5.4** Cancelled queries ARE charged for data scanned up to cancellation.
> "Canceled queries are billed for the total amount of data scanned when the query is canceled."
URL: https://aws.amazon.com/athena/pricing/ - read at source 2026-11-30

**F5.5** Compression, partitioning and columnar formats: "save up to 90%" (pricing page); the FAQ says "30% to 90%".
> "you can save 30% to 90% per query and get better performance by compressing, partitioning, and converting your data into columnar formats."
URL: https://aws.amazon.com/athena/faqs/ - read at source 2026-11-30

**F5.6** Worked example: 3 TB uncompressed text = $15; GZIP 3:1 = $5; Parquet 3:1 reading 1 of 4 columns = 0.25 TB = $1.25.
> "Price for 0.25 TB = 0.25 * $5/TB = $1.25"
URL: https://aws.amazon.com/athena/pricing/ - read at source 2026-11-30

**F5.7** Capacity Reservations price: $0.30 per DPU-hour in US East (N. Virginia), $0.37 in Singapore (endpoint values), billed per minute, 1 minute minimum, start at 4 DPU, no per-TB charge.
> "There are no charges for data scanned. You can start with as few as 4 DPU and add or remove capacity in increments of 4 DPU"
URL: https://aws.amazon.com/athena/pricing/ - read at source 2026-11-30

**F5.8** Spark: $0.35 per DPU-hour in US East (N. Virginia), $0.45 in Singapore (endpoint values). Federated (non-S3) queries also use the 10 MB minimum plus Lambda charges.
> "rounded up to the nearest megabyte with a 10 megabyte minimum per query, unless Provisioned Capacity is used."
URL: https://aws.amazon.com/athena/pricing/ - read at source 2026-11-30

**F5.9** Failed queries are not charged (FAQ restates it).
> "With per query pricing, you are not charged for failed queries."
URL: https://aws.amazon.com/athena/faqs/ - read at source 2026-11-30

---

## 6. Athena + Lake Formation

**F6.1** Every Athena user querying LF-registered data needs IAM `lakeformation:GetDataAccess` (included in AmazonAthenaFullAccess).
> "Anyone using Athena to query data registered with Lake Formation must have an IAM permissions policy that allows the lakeformation:GetDataAccess action."
URL: https://docs.aws.amazon.com/athena/latest/ug/lf-athena-user-permissions.html - read at source 2026-11-30

**F6.2** For Athena it is the user (not an execution role) who needs GetDataAccess; Resource must be "*".
> "Amazon Athena requires the user to have the lakeformation:GetDataAccess permission."
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/access-control-underlying-data.html - read at source 2026-11-30

**F6.3** Credential vending: LF checks permissions per query, then vends temporary credentials to Athena.
> "If the principal has access, Lake Formation vends temporary credentials to Athena, and the query runs."
URL: https://docs.aws.amazon.com/athena/latest/ug/lf-athena-access.html - read at source 2026-11-30

**F6.4** LF returns credentials plus the allowed column list; Athena discards credentials after the query.
> "Lake Formation issues credentials to Athena to use when reading data from Amazon S3 or catalog, along with the list of allowed columns."
URL: https://docs.aws.amazon.com/athena/latest/ug/lf-athena-access.html - read at source 2026-11-30

**F6.5** IAM S3 read permissions are not needed for LF-governed reads: the registration role supplies them.
> "registering an Amazon S3 location grants the required IAM s3: permissions on that location, where the permissions are specified by the role used to register the location."
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/access-control-underlying-data.html - read at source 2026-11-30

**F6.6** Athena-side wording: new users governed by LF need no IAM policies to read data.
> "you do not need to configure IAM policies so that users can read data and create metadata. You can use Lake Formation to administer permissions."
URL: https://docs.aws.amazon.com/athena/latest/ug/security-athena-lake-formation.html - read at source 2026-11-30

**F6.7** THE BYPASS: LF does not block direct S3 API/console access granted by IAM or bucket policies.
> "The Lake Formation permissions model doesn't prevent access to Amazon S3 locations through the Amazon S3 API or console if you have access to them through IAM or Amazon S3 policies."
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/access-control-underlying-data.html - read at source 2026-11-30

**F6.8** LF permissions do not apply to writes, unregistered data, or query history.
> "Lake Formation permissions do not apply when writing objects, nor do they apply when querying data or metadata that are not registered with Lake Formation."
URL: https://docs.aws.amazon.com/athena/latest/ug/security-athena-lake-formation.html - read at source 2026-11-30

**F6.9** Query results locations cannot be registered with LF, so results leak unless IAM limits them.
> "Unless you limit access, Athena users can access query result files and metadata when they don't have Lake Formation permissions for the data."
URL: https://docs.aws.amazon.com/athena/latest/ug/lf-athena-limitations.html - read at source 2026-11-30

**F6.10** Query history exposes full query strings to anyone in the workgroup; align workgroup membership with LF grants.
> "Athena query history exposes a list of saved queries and complete query strings."
URL: https://docs.aws.amazon.com/athena/latest/ug/lf-athena-user-permissions.html - read at source 2026-11-30

**F6.11** CTAS needs IAM S3 write permissions on top of LF read permissions.
> "Lake Formation permissions to Amazon S3 do not include the ability to write to Amazon S3."
URL: https://docs.aws.amazon.com/athena/latest/ug/lf-athena-user-permissions.html - read at source 2026-11-30

**F6.12** Iceberg DDL on LF-registered locations is not supported in Athena and needs direct S3 access.
> "DDL operations on Iceberg tables require the user to have direct Amazon S3 access to the Iceberg table location."
URL: https://docs.aws.amazon.com/athena/latest/ug/lf-athena-limitations.html - read at source 2026-11-30

---

## 7. CloudTrail logging

**F7.1** All Athena API calls are logged, including StartQueryExecution and GetQueryResults.
> "All Athena actions are logged by CloudTrail"
URL: https://docs.aws.amazon.com/athena/latest/ug/monitor-with-cloudtrail.html - read at source 2026-11-30

**F7.2** Query text is NOT in the log: queryString is masked in StartQueryExecution and CreateNamedQuery.
> "the queryString entry in both the StartQueryExecution and CreateNamedQuery logs has a value of ***OMITTED***. This is by design."
URL: https://docs.aws.amazon.com/athena/latest/ug/monitor-with-cloudtrail.html - read at source 2026-11-30

**F7.3** To recover the SQL, call GetQueryExecution with `responseElements.queryExecutionId` from the event.
> "To access the actual query string, you can use the Athena GetQueryExecution API and pass in the value of responseElements.queryExecutionId"
URL: https://docs.aws.amazon.com/athena/latest/ug/monitor-with-cloudtrail.html - read at source 2026-11-30

**F7.4** GetDataAccess is logged under lakeformation.amazonaws.com whenever an engine requests temporary credentials; `additionalEventData` carries `requesterService` and `lakeFormationPrincipal`.
> "GetDataAccess is logged whenever a principal or integrated AWS service requests temporary credentials to access data in a data lake location"
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/logging-using-cloudtrail.html - read at source 2026-11-30

**F7.5** Correlation: each S3 GetObject maps to a GetDataAccess call; the IAM role identifier in both entries links them.
> "Each s3:GetObject call in CloudTrail corresponds to a lakeformation:GetDataAccess call."
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/logging-using-cloudtrail.html - read at source 2026-11-30

**F7.6** Since February 2026, S3 GetObject events also carry the initiating role's AROA id (source identity), enabled via `SET_SOURCE_IDENTITY` and `sts:SetSourceIdentity`; S3 data events cost extra.
> "Starting in February 2026, CloudTrail logs for s3:GetObject calls also include the IAM unique identifier (beginning with AROA)"
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/logging-using-cloudtrail.html - read at source 2026-11-30

---

## Gaps and notes

- `lf-athena-access-permissions.html` and `lake-formation.html` returned empty bodies; their content was found on `security-athena-lake-formation.html`, `lf-athena-access.html`, `lf-athena-user-permissions.html` and `lf-athena-limitations.html` instead.
- The pricing page table is rendered by JavaScript; the Region rates (F5.1, F5.7, F5.8) were read from the JSON endpoint the page itself declares (`data-pricing-endpoint`). The $5/TB figure is also in the page's static worked example.
- No document read says whether the per-query bytes limit depends on Override client-side settings (see F3.6).

---

## Citation appendix

| URL | Title |
|---|---|
| https://docs.aws.amazon.com/athena/latest/ug/workgroups-manage-queries-control-costs.html | Use workgroups to control query access and costs |
| https://docs.aws.amazon.com/athena/latest/ug/workgroups-iam-policy.html | Use IAM policies to control workgroup access |
| https://docs.aws.amazon.com/athena/latest/ug/example-policies-workgroup.html | Example workgroup policies |
| https://docs.aws.amazon.com/athena/latest/ug/workgroups-setting-control-limits-cloudwatch.html | Configure per-query and per-workgroup data usage controls |
| https://docs.aws.amazon.com/athena/latest/ug/workgroups-settings-override.html | Override client-side settings |
| https://docs.aws.amazon.com/athena/latest/APIReference/API_WorkGroupConfiguration.html | WorkGroupConfiguration (Athena API Reference) |
| https://docs.aws.amazon.com/athena/latest/ug/encrypting-query-results-stored-in-s3.html | Encrypt Athena query results stored in Amazon S3 |
| https://docs.aws.amazon.com/athena/latest/ug/workgroups-minimum-encryption.html | Configure minimum encryption for a workgroup |
| https://docs.aws.amazon.com/athena/latest/ug/managed-results.html | Managed query results |
| https://aws.amazon.com/athena/pricing/ | Amazon Athena Pricing |
| https://b0.p.awsstatic.com/pricing/2.0/meteredUnitMaps/athena/USD/current/athena.json | Athena pricing data endpoint (used by the pricing page) |
| https://aws.amazon.com/athena/faqs/ | Amazon Athena FAQs |
| https://docs.aws.amazon.com/athena/latest/ug/security-athena-lake-formation.html | Use Athena to query data registered with AWS Lake Formation |
| https://docs.aws.amazon.com/athena/latest/ug/lf-athena-access.html | How Athena accesses data registered with Lake Formation |
| https://docs.aws.amazon.com/athena/latest/ug/lf-athena-user-permissions.html | Manage Lake Formation and Athena user permissions |
| https://docs.aws.amazon.com/athena/latest/ug/lf-athena-limitations.html | Considerations and limitations for querying data registered with Lake Formation |
| https://docs.aws.amazon.com/lake-formation/latest/dg/access-control-underlying-data.html | Underlying data access control (Lake Formation Developer Guide) |
| https://docs.aws.amazon.com/athena/latest/ug/monitor-with-cloudtrail.html | Log Amazon Athena API calls with AWS CloudTrail |
| https://docs.aws.amazon.com/lake-formation/latest/dg/logging-using-cloudtrail.html | Logging AWS Lake Formation API calls using AWS CloudTrail |
