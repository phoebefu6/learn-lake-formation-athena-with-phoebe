# Facts - LF-Tags, data filters, and what Athena returns

Source reader output for learn-lake-formation-athena-with-phoebe. Every fact below was read at the AWS documentation page cited, on 2026-11-30. Quotes are verbatim and under 25 words. Where the docs do not say something, this file says "not stated" rather than filling the gap.

Base URLs used below:
- LF = https://docs.aws.amazon.com/lake-formation/latest/dg/
- ATH = https://docs.aws.amazon.com/athena/latest/ug/

---

## 1. LF-Tag based access control (LF-TBAC)

**F1. LF-TBAC grants on attributes, not on named resources.**
Quote: "Lake Formation allows operations on those resources when the principal has granted access to a tag value that matches the resource tag value."
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/tag-based-access-control.html - read at source 2026-11-30

**F2. AWS recommends LF-TBAC when there are many catalog objects.**
Quote: "LF-TBAC is the recommended method to use to grant Lake Formation permissions when there is a large number of Data Catalog objects"
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/tag-based-access-control.html - read at source 2026-11-30

**F3. An LF-Tag is a key-value pair, and one key can define many values.**
Quote: "Each LF-Tag is a key-value pair, such as `department=sales` or `classification=restricted`. A key can have multiple defined values"
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/tag-based-access-control.html - read at source 2026-11-30

**F4. The AWS worked example: 17 named-resource grants become 5 tag assignments plus 8 grants.**
Quote: "using five assignment operations and eight grant operations, the data lake administrator was able to specify 17 permissions."
(The example is 3 principals, 3 databases, 7 tables.)
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/tag-based-access-control.html - read at source 2026-11-30

**F5. The scaling formula AWS gives: multiply vs add.**
Quote: "With the named resource method, the number of grants required is `n(P)` x `n(R)`." and with LF-TBAC, using a single LF-Tag, the total is "`n(P)` + `n(R)`".
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/tag-based-access-control.html - read at source 2026-11-30

**F6. Contested choice - AWS frames the tag advantage as appearing at scale, not in tiny estates.**
Quote: "When there are tens of databases and hundreds of tables, the advantage of the LF-TBAC method over the named resource method becomes clear."
Note: AWS does not say tags are worse at small scale; it only says the advantage "becomes clear" at tens/hundreds. Its own small example (F4) still shows fewer operations. Its recommended rollout is to verify tags and then revoke named-resource grants (step 7 of the task table).
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/tag-based-access-control.html - read at source 2026-11-30

**F7. New tables pick up access by being tagged - no policy edit.**
Quote: "If a new table is added to the project, the Lake Formation administrator only needs to assign the tag to the new table"
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/managing-tags.html - read at source 2026-11-30

**F8. IAM tags and LF-Tags are different things.**
Quote: "IAM tags are not the same as LF-Tags. These tags are not interchangeable."
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/tag-based-access-control.html - read at source 2026-11-30

**F9. Who can create LF-Tags: data lake admins or LF-Tag creators.**
Quote: "Only a data lake administrator or a principal with LF-Tag creator permissions can create LF-Tags."
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/managing-tags.html - read at source 2026-11-30

**F10. Two permission families on tags: tag-level and key-value-level.**
Quote: "LF-Tag key-value pair permissions - `Assign`, `Describe`, and `Grant with LF-Tag expressions`."
(Tag-level permissions are `Create LF-Tag`, `Alter`, `Drop`.)
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/managing-tags.html - read at source 2026-11-30

**F11. ASSOCIATE lets you attach a tag to a resource and implies DESCRIBE.**
Quote: "A principal with this permission on a LF-Tag can assign the LF-Tag to a Data Catalog resource. Granting `ASSOCIATE` implicitly grants `DESCRIBE`."
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/lf-permissions-reference.html - read at source 2026-11-30

**F12. Assigning a tag also needs rights on the resource itself, not just ASSOCIATE.**
Quote: "Be the resource owner (creator), have the `Super` Lake Formation permission on the resource with the `GRANT` option"
(or the listed set of permissions with GRANT option).
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/TBAC-assigning-tags.html - read at source 2026-11-30

**F13. Several values in one key = OR.**
Quote: "If you choose more than one value, you are creating a LF-Tag expression with an `OR` operator."
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/granting-catalog-perms-TBAC.html - read at source 2026-11-30

**F14. Several keys in one grant = AND.**
Quote: "If you specify more than one LF-Tag, you are creating a LF-Tag expression with an `AND` operator."
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/granting-catalog-perms-TBAC.html - read at source 2026-11-30

**F15. To get OR across different keys, make two separate grants.**
Quote: "If you want the principal to be able to access resources that have `module=sales` *or* `division=commercial`, don't include both in the same grant."
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/lf-tag-considerations.html - read at source 2026-11-30

**F16. One value per key per resource.**
Quote: "Only one value for a particular key can be assigned to a particular resource."
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/lf-tag-considerations.html - read at source 2026-11-30

**F17. Tags must exist before use, and can only be added to existing resources.**
Quote: "You can't assign LF-Tags to resources when you create the resource. You can only add LF-Tags to existing resources."
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/lf-tag-considerations.html - read at source 2026-11-30

**F18. Keys and values are stored lower case and capped at 50 characters.**
Quote: "Tags keys and values are converted to all lower case when they are stored." / "LF-Tag keys and LF-Tag values can't exceed 50 characters in length."
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/lf-tag-considerations.html - read at source 2026-11-30

**F19. Max 50 LF-Tags on one resource.**
Quote: "The maximum number of LF-Tags that can be assigned to a Data Catalog resource is 50."
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/lf-tag-considerations.html - read at source 2026-11-30

**F20. Soft limits on tags and values - and the two AWS pages disagree on tag count.**
Considerations page quote: "The maximum number of LF-Tags that can be created is 10000." and "The maximum number of values that can be defined for a LF-Tag is 1000."
Service quotas page: "Number of lf tag per account" default 1,000, adjustable; "Number of tag values per lf tag" default 1,000, adjustable.
Note: 10,000 vs 1,000 LF-Tags per account is a live contradiction between the two AWS pages. Teach "1,000 values per key" (both agree); for tag count, cite the Service Quotas figure (1,000, adjustable) and flag the conflict.
URLs: https://docs.aws.amazon.com/lake-formation/latest/dg/lf-tag-considerations.html and https://docs.aws.amazon.com/general/latest/gr/lake-formation.html - read at source 2026-11-30

**F21. Expression limits: 1000 saved expressions per account, 50 per principal, 900 bytes inline.**
Quote: "You can create up to 1000 LF-Tag expressions in an account." / "You can use up to 50 LF-Tag expressions to grant permissions to a principal"
Also: inline expressions "can not exceed 900 bytes"; use saved expressions for larger ones. Service quotas page lists "Number of lf tag policy per principal per resource type" default 50.
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/lf-tag-considerations.html - read at source 2026-11-30

**F22. A tag grant that matches only some columns silently downgrades write permissions.**
Quote: "none of those permissions is granted. Instead, only `Describe` is granted. If the granted permission is `All` (`Super`), then only `Select` and `Describe` are granted."
(Applies when the matched permission is Alter, Drop, Insert or Delete and only a subset of columns match.)
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/lf-tag-considerations.html - read at source 2026-11-30

**F23. Tag grants and named grants combine as a union.**
Quote: "the permissions that the principal has on the resource is the union of the permissions granted by both methods."
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/lf-tag-considerations.html - read at source 2026-11-30

**F24. Re-granting with the grant option is locked to the same expression.**
Quote: "the LF-TBAC method, but only using the same LF-Tag expression"
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/lf-tag-considerations.html - read at source 2026-11-30

**F25. LF permissions sit underneath IAM - matching tags cannot override an IAM deny.**
Quote: "Lake Formation permissions are secondary to IAM permissions."
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/managing-tags.html - read at source 2026-11-30

---

## 2. LF-Tag inheritance (database -> table -> column)

**F26. Tables inherit from databases, columns inherit from tables.**
Quote: "Tables inherit LF-Tags from databases and columns inherit LF-Tags from tables. Inherited values can be overridden."
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/tag-based-access-control.html - read at source 2026-11-30

**F27. Override = assign a new value to the same key at the lower level.**
Quote: "you can override the inherited value by assigning a new value to the LF-Tag key."
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/TBAC-assigning-tags.html - read at source 2026-11-30

**F28. Same key, new value replaces; it does not add a second value.**
Quote: "Adding a LF-Tag with the same key as an existing LF-Tag, but with a different value updates the existing value."
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/TBAC-assigning-tags.html - read at source 2026-11-30

**F29. Removing the override restores the inherited value - at table and at column level.**
Quote: "removing that LF-Tag from the table restores the inherited value. This behavior also applies to a column that overrides key values inherited from the table."
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/TBAC-assigning-tags.html - read at source 2026-11-30

**F30. No wildcards: tag the table to tag every column; tag the database to tag every table.**
Quote: "Wildcards are not used with LF-Tags. To assign a LF-Tag to all columns of a table, you assign the LF-Tag to the table"
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/lf-tag-considerations.html - read at source 2026-11-30

**F31. An explicit column tag is how one column gets a different value from its table** (the console shows inherited keys and lets you pick a different value per column; the CLI example tags only the `total` column with `level=director`). AWS wording on the console step: "choose a value to override the inherited value."
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/TBAC-assigning-tags.html - read at source 2026-11-30

---

## 3. Data filtering: column, row and cell-level security

**F32. Three levels from one feature.**
Quote: "Lake Formation uses data filtering to achieve column-level security, row-level security, and cell-level security."
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/data-filtering.html - read at source 2026-11-30

**F33. Cell-level = rows and columns together; columns can vary by row.**
Quote: "you can restrict access to different columns depending on the row."
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/data-filtering.html - read at source 2026-11-30

**F34. Filters are read-only: only SELECT can carry a filter.**
Quote: "Filters apply only to read operations. Therefore, you can grant only the `SELECT` Lake Formation permission with filters."
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/data-filtering.html - read at source 2026-11-30

**F35. What a data cell filter holds: a column spec (include or exclude) and a row filter expression (or all rows).**
Quote: "To specify all rows, choose **Access to all rows** under **Row-level access** in the console or use `AllRowsWildcard` in API calls."
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/data-filtering.html - read at source 2026-11-30

**F36. How the filter shape decides the security level.**
Quote: "When you include or exclude specific columns and also provide a row filter expression, you are establishing cell-level security (cell filtering)."
(All-columns + row expression = row-level only; columns + all-rows = column-level only.)
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/data-filtering.html - read at source 2026-11-30

**F37. Row filter = a restricted PartiQL WHERE clause; no functions; column-vs-constant only.**
Quote: "Lake Formation does not allow any user defined or standard partiQL functions in the filter expression." / "you can't compare columns with other columns."
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/partiql-support.html - read at source 2026-11-30

**F38. Supported operators.**
Quote: "The following are the supported operators: `=, >, <, >=, <=, <>,!=, BETWEEN, IN, LIKE, NOT, IS [NOT] NULL`"
Combine with AND/OR in composite expressions. String comparisons and LIKE are case-sensitive; IS [NOT] NULL is not allowed on partition columns. String constants need single quotes.
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/partiql-support.html - read at source 2026-11-30

**F39. Expression length and data types.**
Quote: "Total length of the expression must be less than 2048 characters."
Supported types: STRING, CHAR, VARCHAR, INT, LONG, BIGINT, FLOAT, DECIMAL, DOUBLE, BOOLEAN, STRUCT. Reserved PartiQL words used as column names must be double-quoted.
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/partiql-support.html - read at source 2026-11-30

**F40. No array or map in row filters; struct is OK.**
Quote: "The `array`, and `map` data types aren't supported in row filter expressions. The `struct` data type is supported."
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/data-filtering-notes.html - read at source 2026-11-30

**F41. Unlimited filters per table, but 100 per principal per table.**
Quote: "There is no limit to the number of data filters that can be defined on a table, but there is a limit of 100 data filter for a single principal on a table."
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/data-filtering-notes.html - read at source 2026-11-30

**F42. Cell-level security does not cover views or resource links (nested-column wording conflicts, see note).**
Quote: "Cell-level security is not supported on nested columns, views, and resource links."
Note: the overview page says you "can define and apply data filters on nested columns" and nested fields up to five levels can be included/excluded. Same doc set, opposite statements on nested columns. Teach views and resource links as hard limits; flag nested columns as conflicting in AWS docs.
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/data-filtering-notes.html - read at source 2026-11-30

**F43. No column filtering on partition keys.**
Quote: "You can't apply column filtering on partition keys."
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/data-filtering-notes.html - read at source 2026-11-30

**F44. All-rows beats any predicate; groups union; cross-account intersects.**
Quote: "If you apply the all-rows filter expression on a table concurrently with other filter expressions with predicates, the all-rows expression will prevail"
Also: principal + group row permissions are a union; an external account's predicate and a principal's direct predicate are an intersection.
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/data-filtering-notes.html - read at source 2026-11-30

**F45. Column-filtered SELECT cannot coexist with write permissions.**
Quote: "A principal with the `SELECT` permission on a subset of columns in a table can't be granted the `ALTER`, `DROP`, `DELETE`, or `INSERT` permission"
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/data-filtering-notes.html - read at source 2026-11-30

**F46. Grant option with column filtering - the two AWS pages disagree.**
Data filtering notes: "To grant `SELECT` with the grant option and column filtering, you must use an include list, not an exclude list."
Permissions reference: "When granting `SELECT`, you can't include the grant option if column filtering is applied."
Note: contradiction inside AWS docs; do not teach either as settled without a lab test.
URLs: https://docs.aws.amazon.com/lake-formation/latest/dg/data-filtering-notes.html and https://docs.aws.amazon.com/lake-formation/latest/dg/lf-permissions-reference.html - read at source 2026-11-30

**F47. DESCRIBE and partial SELECT do not mix.**
Quote: "You can't grant `DESCRIBE` to a user who has partial select on a table."
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/lf-permissions-reference.html - read at source 2026-11-30

**F48. Data filters and LF-Tags do not combine.**
Quote: "You can't apply data filters when you use LF-Tags to manage permissions on Data Catalog resources."
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/athena-lf.html - read at source 2026-11-30

---

## 4. What Athena returns when columns or rows are restricted

**F49. Athena checks table and column permissions before reading; no access = access denied error.**
Quote: "If the principal *does not* have access, Athena issues an access denied error."
URL: https://docs.aws.amazon.com/athena/latest/ug/lf-athena-access.html - read at source 2026-11-30

**F50. Lake Formation hands Athena the list of allowed columns along with temporary credentials.**
Quote: "Lake Formation issues credentials to Athena to use when reading data from Amazon S3 or catalog, along with the list of allowed columns."
URL: https://docs.aws.amazon.com/athena/latest/ug/lf-athena-access.html - read at source 2026-11-30

**F51. A column-filtered principal sees and queries only the included columns; the engine does the filtering.**
Quote: "the principal can view the metadata only for the included columns and can query data only from the included columns."
And: "It is the responsibility of the integrated analytics service to apply the column filtering when processing a query."
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/lf-permissions-reference.html - read at source 2026-11-30

**F52. Athena honors include/exclude lists; glue:GetTable hides excluded columns.**
Quote: "The results of `glue:GetTable` return only the columns that the caller has permission to view. Integrated services such as Amazon Athena and Amazon Redshift honor column inclusion and exclusion lists."
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/lf-permissions-reference.html - read at source 2026-11-30

**F53. SELECT * with excluded columns: AWS does not state Athena's exact output.** The LF docs say users "can query data only from the included columns" (F51) and that a renamed excluded column "is no longer excluded from queries, such as `SELECT *`" (F54), which implies SELECT * normally omits excluded columns rather than erroring. No Athena page read today states it directly. Mark as "implied, not stated - verify in lab".
URLs: https://docs.aws.amazon.com/lake-formation/latest/dg/lf-permissions-reference.html, https://docs.aws.amazon.com/lake-formation/latest/dg/limitations.html - read at source 2026-11-30

**F54. Known issue: renaming an excluded column un-excludes it.**
Quote: "If you use column-level permissions to exclude a column and then rename the column, the column is no longer excluded from queries, such as `SELECT *`."
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/limitations.html - read at source 2026-11-30

**F55. Row filters: filtered rows are simply not in the result.** The data-filtering page describes the row expression as one "that specifies the rows to include in query results"; no error is described for filtered-out rows.
Quote: "Row filter expression - an expression that specifies the rows to include in query results."
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/data-filtering.html - read at source 2026-11-30

**F56. Column metadata can leak via Avro / custom SerDe table properties.**
Quote: "users are able to access metadata describing all columns in the table, including the columns for which they do not have permissions to the data."
URL: https://docs.aws.amazon.com/athena/latest/ug/lf-athena-limitations.html - read at source 2026-11-30

**F57. Cell filters on a table do not carry to a view; views have no column-level permissions.**
Quote: "Column-level permissions are not available for a `VIEW`." / "Cell filters defined on a table do not apply to a `VIEW` for that table."
URL: https://docs.aws.amazon.com/athena/latest/ug/lf-athena-limitations.html - read at source 2026-11-30

**F58. Side doors LF does not guard: query results in S3 and query history.**
Quote: "Unless you limit access, Athena users can access query result files and metadata when they don't have Lake Formation permissions for the data."
(Query history also exposes full query strings; AWS recommends workgroups aligned to LF permissions.)
URL: https://docs.aws.amazon.com/athena/latest/ug/lf-athena-limitations.html - read at source 2026-11-30

**F59. LF permissions do not apply to writes or to unregistered data.**
Quote: "Lake Formation permissions do not apply when writing objects, nor do they apply when querying data or metadata that are not registered"
URL: https://docs.aws.amazon.com/athena/latest/ug/security-athena-lake-formation.html - read at source 2026-11-30

**F60. DESCRIBE on the `default` database is required.**
Quote: "The Lake Formation `DESCRIBE` permission is required on the `default` database so that Lake Formation can view it."
URL: https://docs.aws.amazon.com/athena/latest/ug/lf-athena-limitations.html - read at source 2026-11-30

---

## 5. Do data cell filters work with Athena, and which engine version?

**F61. Cell-level security works in all Regions with Athena engine version 3.**
Quote: "Cell-level security is available in all regions when using Athena engine version 3 or Amazon Redshift Spectrum."
(Other services: only the Regions on the Supported Regions page. That page, read today, lists no cell-level Region table - only governed-tables Regions.)
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/data-filtering-notes.html - read at source 2026-11-30

**F62. Athena, EMR and Redshift Spectrum run row- and column-level security on nested tables.**
Quote: "Amazon Athena, Amazon EMR, and Amazon Redshift Spectrum support executing queries against Lake Formation managed nested tables with row and column-level security."
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/data-filtering.html - read at source 2026-11-30

**F63. Athena SQL only - Athena Spark does not honour LF permissions on catalog tables.**
Quote: "Athena Spark doesn't support querying Data Catalog tables with Lake Formation permissions."
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/athena-lf.html - read at source 2026-11-30

**F64. Iceberg, Hudi and Delta Lake tables support table, column, row and cell-level permissions in Athena.**
Quote (Iceberg row): "Table, column, row, and cell-level permissions are supported."
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/athena-lf.html - read at source 2026-11-30

**F65. Querying cell-filtered tables needs four extra IAM actions.**
Quote: actions "lakeformation:StartQueryPlanning", "lakeformation:GetQueryState", "lakeformation:GetWorkUnits", "lakeformation:GetWorkUnitResults".
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/row-filtering-prereqs.html - read at source 2026-11-30

**F66. SELECT INTO is not supported with row/cell filtering.**
Quote: "`SELECT INTO` statements are not supported."
URL: https://docs.aws.amazon.com/lake-formation/latest/dg/data-filtering-notes.html - read at source 2026-11-30

**Reported, not read:** the athena-lf page links to a "limitation on partition projection" anchor (`lf-athena-limitations-data-filters`) on the Athena limitations page; that section was not present on the page as read today. Omit until found.

---

## Citation appendix

| URL | Title |
| --- | --- |
| https://docs.aws.amazon.com/lake-formation/latest/dg/tag-based-access-control.html | Lake Formation tag-based access control |
| https://docs.aws.amazon.com/lake-formation/latest/dg/managing-tags.html | Managing LF-Tags for metadata access control |
| https://docs.aws.amazon.com/lake-formation/latest/dg/lf-tag-considerations.html | Lake Formation tag-based access control best practices and considerations |
| https://docs.aws.amazon.com/lake-formation/latest/dg/granting-catalog-perms-TBAC.html | Granting data lake permissions using the LF-TBAC method |
| https://docs.aws.amazon.com/lake-formation/latest/dg/TBAC-assigning-tags.html | Assigning LF-Tags to Data Catalog resources |
| https://docs.aws.amazon.com/lake-formation/latest/dg/lf-permissions-reference.html | Lake Formation permissions reference |
| https://docs.aws.amazon.com/lake-formation/latest/dg/data-filtering.html | Data filtering and cell-level security in Lake Formation |
| https://docs.aws.amazon.com/lake-formation/latest/dg/data-filtering-notes.html | Data filtering limitations |
| https://docs.aws.amazon.com/lake-formation/latest/dg/partiql-support.html | PartiQL support in row filter expressions |
| https://docs.aws.amazon.com/lake-formation/latest/dg/row-filtering-prereqs.html | Permissions required for querying tables with cell-level filtering |
| https://docs.aws.amazon.com/lake-formation/latest/dg/limitations.html | Known issues for AWS Lake Formation |
| https://docs.aws.amazon.com/lake-formation/latest/dg/athena-lf.html | Using AWS Lake Formation with Amazon Athena |
| https://docs.aws.amazon.com/lake-formation/latest/dg/service-integrations.html | AWS service integrations with Lake Formation |
| https://docs.aws.amazon.com/lake-formation/latest/dg/supported-regions.html | Supported Regions |
| https://docs.aws.amazon.com/general/latest/gr/lake-formation.html | AWS Lake Formation endpoints and quotas |
| https://docs.aws.amazon.com/athena/latest/ug/security-athena-lake-formation.html | Use Athena to query data registered with AWS Lake Formation |
| https://docs.aws.amazon.com/athena/latest/ug/lf-athena-access.html | How Athena accesses data registered with Lake Formation |
| https://docs.aws.amazon.com/athena/latest/ug/lf-athena-limitations.html | Considerations and limitations for querying data registered with Lake Formation |

Pages that returned empty bodies on fetch (not used): LF `TBAC-notes.html`, `data-filters-about.html` (content is a section of data-filtering.html, used instead), `column-filtering-intro.html`, `limits.html` (quotas read from the General Reference page instead).
