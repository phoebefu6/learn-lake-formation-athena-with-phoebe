# Facts - Lake Formation permissions, admins, registration, hybrid mode, CloudTrail

Source reader pass, 2026-11-30. Every fact below was read at source on docs.aws.amazon.com on 2026-11-30 unless marked "reported".
Quotes are verbatim and under 25 words. Hyphens only, no em dashes.

---

## 1. The permission model

**F1. Both IAM and Lake Formation must allow a request.**
- Quote: "for the request to succeed, it must pass permission checks by both IAM and Lake Formation."
- URL: https://docs.aws.amazon.com/lake-formation/latest/dg/lf-permissions-overview.html
- read at source 2026-11-30

**F2. The two layers guard different things: LF guards catalog resources and data; IAM guards the LF and Glue APIs.**
- Quote: "IAM permissions control access to the Lake Formation and AWS Glue APIs and resources."
- URL: https://docs.aws.amazon.com/lake-formation/latest/dg/lf-permissions-overview.html
- read at source 2026-11-30

**F3. Worked example of the double gate: CREATE_TABLE in LF still fails without the IAM glue:CreateTable action.**
- Quote: "your operation fails if you don't have the IAM permission on the glue:CreateTable API."
- URL: https://docs.aws.amazon.com/lake-formation/latest/dg/lf-permissions-overview.html
- read at source 2026-11-30

**F4. LF permissions are DBMS-style GRANT/REVOKE, and they are Region-scoped.**
- Quote: "The Lake Formation permissions model is implemented as DBMS-style GRANT/REVOKE commands" / "Lake Formation permissions apply only in the Region in which they were granted."
- URL: https://docs.aws.amazon.com/lake-formation/latest/dg/lf-permissions-overview.html
- read at source 2026-11-30

**F5. Principals you can grant to: IAM users and roles, SAML users/groups, Quick (QuickSight) users/groups, AWS accounts, organizations, OUs, IAM Identity Center users/groups.**
- Quote: "Amazon Resource Name (ARN) for an AWS Identity and Access Management (IAM) user or role"
- URL: https://docs.aws.amazon.com/lake-formation/latest/dg/lf-permissions-reference.html
- read at source 2026-11-30
- Note: IAM groups are not in the list; the only "groups" are the virtual IAMAllowedPrincipals and ALLIAMPrincipals.

**F6. Table permissions are ALL (Super), ALTER, DELETE, DESCRIBE, DROP, INSERT, SELECT; databases get ALL, ALTER, CREATE_TABLE, DESCRIBE, DROP; S3 locations get only DATA_LOCATION_ACCESS.**
- Quote: "Amazon S3 location - Permission: DATA_LOCATION_ACCESS" (per-resource summary list)
- URL: https://docs.aws.amazon.com/lake-formation/latest/dg/lf-permissions-reference.html#lf-resource-permissions-summary
- read at source 2026-11-30

**F7. SELECT lets a principal view the table and query its S3 data.**
- Quote: "can view a table in the Data Catalog, and can query the underlying data in Amazon S3 at the location specified by the table."
- URL: https://docs.aws.amazon.com/lake-formation/latest/dg/lf-permissions-reference.html#perm-select
- read at source 2026-11-30

**F8. DESCRIBE shows metadata only - you see the table in Athena but cannot query it.**
- Quote: "Databases and tables appear in the query editors of integrated services, but no queries can be made against them"
- URL: https://docs.aws.amazon.com/lake-formation/latest/dg/lf-permissions-reference.html#perm-describe
- read at source 2026-11-30

**F9. INSERT and DELETE are each documented as also allowing read of the underlying data (surprising; check before teaching "INSERT is write-only").**
- Quote: "A principal with this permission can insert, update, and read underlying data at the Amazon S3 location specified by the table."
- URL: https://docs.aws.amazon.com/lake-formation/latest/dg/lf-permissions-reference.html#perm-insert (same sentence under #perm-delete)
- read at source 2026-11-30

**F10. ALTER changes metadata only, never the data files.**
- Quote: "You cannot alter columns in the underlying data that a metadata table points to."
- URL: https://docs.aws.amazon.com/lake-formation/latest/dg/lf-permissions-reference.html#perm-alter
- read at source 2026-11-30

**F11. DROP on a database drops every table in it.**
- Quote: "Dropping a database drops all tables in the database."
- URL: https://docs.aws.amazon.com/lake-formation/latest/dg/lf-permissions-reference.html#perm-drop
- read at source 2026-11-30

**F12. DATA_LOCATION_ACCESS is NOT needed to query data - it only controls creating catalog objects that point at a location (common confusion).**
- Quote: "DATA_LOCATION_ACCESS is not needed to query or update underlying data. This permission applies only to creating Data Catalog resources."
- URL: https://docs.aws.amazon.com/lake-formation/latest/dg/lf-permissions-reference.html#perm-location
- read at source 2026-11-30

**F13. Super lets a principal do every supported LF operation on the database or table; revoking Super leaves other separately granted permissions in place.**
- Quote: "This permission allows a principal to perform every supported Lake Formation operation on the database or table."
- URL: https://docs.aws.amazon.com/lake-formation/latest/dg/lf-permissions-reference.html#perm-super
- read at source 2026-11-30

**F14. Grantable = the grant option: the grantee can pass the permission on.**
- Quote: "When you grant a Lake Formation permission to a principal, you can optionally grant the ability to pass that permission to another principal."
- URL: https://docs.aws.amazon.com/lake-formation/latest/dg/lf-permissions-overview.html
- read at source 2026-11-30

**F15. Column-level SELECT uses an inclusion list or an exclusion list; with neither, all columns are open.**
- Quote: "An inclusion list specifies the columns that can be accessed. An exclusion list specifies the columns that can't be accessed."
- URL: https://docs.aws.amazon.com/lake-formation/latest/dg/lf-permissions-reference.html#perm-select
- read at source 2026-11-30

**F16. Column filtering restrictions: no grant option with column filters, and partition keys cannot be column-restricted.**
- Quote: "you can't include the grant option if column filtering is applied." / "You cannot restrict access control on columns that are partition keys."
- URL: https://docs.aws.amazon.com/lake-formation/latest/dg/lf-permissions-reference.html#perm-select
- read at source 2026-11-30

**F17. Partial SELECT cannot coexist with ALTER, DROP, DELETE or INSERT on the same table for the same principal.**
- Quote: "A principal with the SELECT permission on a subset of columns in a table cannot be granted the ALTER, DROP, DELETE, or INSERT permission"
- URL: https://docs.aws.amazon.com/lake-formation/latest/dg/lf-permissions-reference.html#perm-select
- read at source 2026-11-30

**F18. The query engine, not Lake Formation, does the column filtering (distributed enforcement, fail-closed).**
- Quote: "It is the responsibility of the integrated analytics service to apply the column filtering when processing a query."
- URL: https://docs.aws.amazon.com/lake-formation/latest/dg/lf-permissions-reference.html#perm-select
- read at source 2026-11-30
- Supporting: "Integrated services follow a fail-close model, which means that they must fail the query if they are unable to enforce required Lake Formation permissions." - https://docs.aws.amazon.com/lake-formation/latest/dg/how-vending-works.html

**F19. Effective permission is the UNION of all grants (named-resource plus LF-Tag), not the intersection.**
- Quote: "Lake Formation evaluates permissions as a union of all the policies for that user."
- URL: https://docs.aws.amazon.com/lake-formation/latest/dg/metadata-permissions.html
- read at source 2026-11-30

---

## 2. Data lake administrator

**F20. Admins are initially the only principals who can grant LF permissions; up to 30 per account.**
- Quote: "Data lake administrators are initially the only AWS Identity and Access Management (IAM) users or roles that can grant Lake Formation permissions"
- URL: https://docs.aws.amazon.com/lake-formation/latest/dg/initial-lf-config.html#create-data-lake-admin
- read at source 2026-11-30
- Supporting: "By default, Lake Formation allows you to create upto 30 data lake administrators." (same page)

**F21. Admin implicit powers: DESCRIBE on all catalog resources, data location permission everywhere, grant/revoke on anything to anyone including self, create databases.**
- Quote: "Can grant or revoke access to any resources in the Data Catalog to any principal (including self)."
- URL: https://docs.aws.amazon.com/lake-formation/latest/dg/implicit-permissions.html
- read at source 2026-11-30

**F22. MYTH CHECK - "admins can read all data": the docs list implicit DESCRIBE, not SELECT. An admin cannot query data until they grant themselves SELECT (they are allowed to).**
- Quote: "Have Describe access to all resources in the Data Catalog except for resources shared from another account directly to a different principal."
- URL: https://docs.aws.amazon.com/lake-formation/latest/dg/implicit-permissions.html
- read at source 2026-11-30
- Note: SELECT is absent from the admin's implicit list on this page. The page states the self-grant route explicitly for drop/alter (F23); the self-grant for SELECT follows from F21 ("including self"). Treat "admin = can read everything" as wrong; "admin = can give themselves anything" as right.

**F23. Admins cannot by default drop databases or alter/drop tables created by others, but can grant themselves that.**
- Quote: "data lake administrators do not have implicit permissions to drop databases or alter/drop tables created by others. However, they can grant themselves permissions"
- URL: https://docs.aws.amazon.com/lake-formation/latest/dg/implicit-permissions.html
- read at source 2026-11-30

**F24. Admins can register S3 locations only if IAM also allows it.**
- Quote: "Data lake administrators can register Amazon S3 locations only if they have IAM permissions to do so."
- URL: https://docs.aws.amazon.com/lake-formation/latest/dg/implicit-permissions.html
- read at source 2026-11-30

**F25. AWS recommends NOT making an IAM AdministratorAccess user the data lake admin; AWSLakeFormationDataAdmin denies creating more admins.**
- Quote: "We recommend that you do not select an IAM administrative user (user with the AdministratorAccess AWS managed policy) to be the data lake administrator."
- URL: https://docs.aws.amazon.com/lake-formation/latest/dg/initial-lf-config.html#create-data-lake-admin
- read at source 2026-11-30
- Supporting: "If you grant a user the AWSLakeFormationDataAdmin policy, that user will not be able to create additional Lake Formation administrator users." (same page)

**F26. Read-only admins: view access to resources, no changes; IAM users or roles; max 30.**
- Quote: "A list of AWS Lake Formation principals with only view access to the resources, without the ability to make changes."
- URL: https://docs.aws.amazon.com/lake-formation/latest/APIReference/API_DataLakeSettings.html
- read at source 2026-11-30

---

## 3. Registering an Amazon S3 location

**F27. Registering a location registers the path and everything under it, and switches data access for integrated engines from the user's own S3 permissions to Lake Formation.**
- Quote: "When the user requests data from an integrated engine like Amazon Athena, Lake Formation provides data access rather than using the users permissions."
- URL: https://docs.aws.amazon.com/lake-formation/latest/dg/initial-lf-config.html#register-s3-location
- read at source 2026-11-30

**F28. Registration names an IAM role; LF assumes it to vend temporary credentials. Choice: the service-linked role or your own role.**
- Quote: "Lake Formation assumes that role when supplying temporary credentials to integrated AWS services"
- URL: https://docs.aws.amazon.com/lake-formation/latest/dg/initial-lf-config.html#register-s3-location
- read at source 2026-11-30

**F29. The service-linked role is AWSServiceRoleForLakeFormationDataAccess; LF adds each registered path to its inline policy.**
- Quote: "Lake Formation uses the service-linked role named AWSServiceRoleForLakeFormationDataAccess."
- URL: https://docs.aws.amazon.com/lake-formation/latest/dg/service-linked-roles.html
- read at source 2026-11-30

**F30. A custom (user-defined) role is required for: another account's bucket, aws/s3 managed-key encryption, Amazon EMR access; also needed for CloudWatch metrics.**
- Quote: "You must use a user-defined role in the following circumstances:"
- URL: https://docs.aws.amazon.com/lake-formation/latest/dg/registration-role.html
- read at source 2026-11-30
- Note: switching from the SLR to a custom role later means deregister and reregister.

**F31. Custom role must trust lakeformation.amazonaws.com, and the admin registering it needs iam:PassRole on it.**
- Quote: "The data lake administrator who registers the location must have the iam:PassRole permission on the role."
- URL: https://docs.aws.amazon.com/lake-formation/latest/dg/registration-role.html
- read at source 2026-11-30

**F32. Readers also need the IAM action lakeformation:GetDataAccess, with Resource "*" only.**
- Quote: "principals also need the lakeformation:GetDataAccess IAM permission. With this permission, Lake Formation grants the request for temporary credentials"
- URL: https://docs.aws.amazon.com/lake-formation/latest/dg/access-control-underlying-data.html
- read at source 2026-11-30
- Supporting: "you must set the Resource parameter to '*' (all. Specifying any other resource for this permission is not supported." (same page)

**F33. For Athena, the querying USER needs GetDataAccess; other services need it on their execution role.**
- Quote: "Amazon Athena requires the user to have the lakeformation:GetDataAccess permission."
- URL: https://docs.aws.amazon.com/lake-formation/latest/dg/access-control-underlying-data.html
- read at source 2026-11-30

**F34. Athena query flow: check LF permissions, get vended credentials plus allowed-column list, read S3, discard credentials.**
- Quote: "Lake Formation issues credentials to Athena to use when reading data from Amazon S3 or catalog, along with the list of allowed columns."
- URL: https://docs.aws.amazon.com/athena/latest/ug/lf-athena-access.html
- read at source 2026-11-30

**F35. MYTH CHECK - "registering locks down the bucket": it does not block direct S3 API or console access that IAM or bucket policies still allow.**
- Quote: "The Lake Formation permissions model doesn't prevent access to Amazon S3 locations through the Amazon S3 API or console"
- URL: https://docs.aws.amazon.com/lake-formation/latest/dg/access-control-underlying-data.html
- read at source 2026-11-30

**F36. LF does not govern Athena writes, Athena query-result locations, or query history.**
- Quote: "Lake Formation permissions do not apply when writing objects, nor do they apply when querying data or metadata that are not registered"
- URL: https://docs.aws.amazon.com/athena/latest/ug/security-athena-lake-formation.html
- read at source 2026-11-30
- Supporting: "Athena query results locations in Amazon S3 cannot be registered with Lake Formation" (same page)

**F37. Avoid registering Requester Pays buckets - the registration role is always seen as the requester.**
- Quote: "Avoid registering an Amazon S3 bucket that has Requester pays enabled."
- URL: https://docs.aws.amazon.com/lake-formation/latest/dg/access-control-underlying-data.html
- read at source 2026-11-30

---

## 4. Hybrid access mode vs Lake Formation-only; IAMAllowedPrincipals

**F38. Out of the box, LF is effectively OFF: Super to IAMAllowedPrincipals on existing resources, and "Use only IAM access control" on for new ones.**
- Quote: "These settings effectively cause access to Data Catalog resources and Amazon S3 locations to be controlled solely by AWS Identity and Access Management (IAM) policies."
- URL: https://docs.aws.amazon.com/lake-formation/latest/dg/change-settings.html
- read at source 2026-11-30

**F39. IAMAllowedPrincipals is a virtual group = everyone IAM already lets in; while its permission sits on a resource, your fine-grained grants do nothing.**
- Quote: "User A will continue to perform all other actions, until the IAMAllowedPrincipal permission is revoked."
- URL: https://docs.aws.amazon.com/lake-formation/latest/dg/metadata-permissions.html
- read at source 2026-11-30

**F40. To make LF grants bite you must revoke IAMAllowedPrincipals or opt principals into hybrid mode.**
- Quote: "you need to first revoke the IAMAllowedPrincipals permission on the resources, or opt in the principals and the resources to hybrid access mode"
- URL: https://docs.aws.amazon.com/lake-formation/latest/dg/lf-permissions-reference.html
- read at source 2026-11-30

**F41. "Use only IAM access control" in the API = CreateDatabase/TableDefaultPermissions granting ALL to IAM_ALLOWED_PRINCIPALS; an empty value means LF control.**
- Quote: "A null value indicates access control by Lake Formation permissions."
- URL: https://docs.aws.amazon.com/lake-formation/latest/APIReference/API_DataLakeSettings.html
- read at source 2026-11-30

**F42. The "new tables in new databases" setting only pre-ticks a checkbox in Create database; the checkbox does the grant.**
- Quote: "It does nothing more than that."
- URL: https://docs.aws.amazon.com/lake-formation/latest/dg/lf-permissions-reference.html#perm-super
- read at source 2026-11-30

**F43. Hybrid mode = two pathways to the same objects: opted-in principals use LF (plus IAM), everyone else keeps IAM-only.**
- Quote: "opted in principals will require both Lake Formation permissions and IAM permissions to access the data, while non-opted-in principals will continue to access data using only IAM permissions."
- URL: https://docs.aws.amazon.com/lake-formation/latest/dg/hybrid-access-mode.html
- read at source 2026-11-30

**F44. AWS recommends hybrid mode for migrating; "LF-only" (clearing defaults) moves everyone at once.**
- Quote: "we recommend you to use hybrid access mode for Data Catalog." / "Disable the default settings to move all existing users of a table to Lake Formation in a single step."
- URL: https://docs.aws.amazon.com/lake-formation/latest/dg/initial-lf-config.html#setup-change-cat-settings
- read at source 2026-11-30
- Contested trade-off as AWS states it: LF-only is one step but "might cause the automation and downstream extract, transform, and load (ETL) jobs to fail" (same page, warning). Hybrid avoids interruption but keeps an IAM-only pathway open for non-opted-in principals.

**F45. Hybrid limits: only a data lake admin can opt in principals; AWS does not recommend converting an already LF-registered location to hybrid.**
- Quote: "Currently, only a data lake administrator role can opt in principals to resources."
- URL: https://docs.aws.amazon.com/lake-formation/latest/dg/notes-hybrid.html
- read at source 2026-11-30
- Supporting: "We do not recommend converting a Amazon S3 data location that is already registered with Lake Formation to hybrid access mode though it can be done." (same page)

**F46. Even in hybrid mode, creating tables/databases at the location needs data location permission regardless of opt-in.**
- Quote: "The location is considered as registered with Lake Formation regardless of the hybrid access mode flag and opt in status."
- URL: https://docs.aws.amazon.com/lake-formation/latest/dg/notes-hybrid.html
- read at source 2026-11-30

---

## 5. CloudTrail logging

**F47. CloudTrail captures all Lake Formation API calls (console, CLI, SDK), e.g. PutDataLakeSettings, GrantPermissions, RevokePermissions.**
- Quote: "CloudTrail captures all Lake Formation API calls as events."
- URL: https://docs.aws.amazon.com/lake-formation/latest/dg/logging-using-cloudtrail.html
- read at source 2026-11-30

**F48. GrantPermissions events show grantor (userIdentity), grantee (requestParameters.principal), resource and permissions - and failed grants are logged with errorCode.**
- Quote: "The entry includes the user who granted the permission (datalake_admin), the principal that the permission was granted to (datalake_user1)"
- URL: https://docs.aws.amazon.com/lake-formation/latest/dg/logging-using-cloudtrail.html
- read at source 2026-11-30

**F49. GetDataAccess is not called by users directly; it is logged whenever temporary credentials are requested for a registered location.**
- Quote: "Principals do not directly call this API. Rather, GetDataAccess is logged whenever a principal or integrated AWS service requests temporary credentials"
- URL: https://docs.aws.amazon.com/lake-formation/latest/dg/logging-using-cloudtrail.html
- read at source 2026-11-30
- Fields shown in the AWS example: eventSource lakeformation.amazonaws.com, eventName GetDataAccess, and additionalEventData with requesterService (e.g. "GLUE_JOB"), lakeFormationPrincipal (the end principal ARN), lakeFormationRoleSessionName. The example is truncated ("...") so other fields are not shown on this page.

**F50. Cross-service trace: each s3:GetObject maps to a GetDataAccess call, joinable on the IAM role identifier (from Feb 2026, opt-in via SET_SOURCE_IDENTITY).**
- Quote: "Each s3:GetObject call in CloudTrail corresponds to a lakeformation:GetDataAccess call."
- URL: https://docs.aws.amazon.com/lake-formation/latest/dg/logging-using-cloudtrail.html#source-identity-cloudtrail
- read at source 2026-11-30
- Detail: before Feb 2026 S3 data events showed only the registration role as principal. To get the caller's AROA id in sourceIdentity, set data lake parameter SET_SOURCE_IDENTITY=TRUE and add sts:SetSourceIdentity to the registration role trust policy. S3 data events cost extra ("Enabling Amazon S3 data events in CloudTrail incurs additional charges.").

**F51. Redshift federated catalogs do not emit GetDataAccess; watch GetTable/BatchGetTable instead.**
- Quote: "Amazon Redshift federated catalogs in the AWS Glue Data Catalog do not generate GetDataAccess events"
- URL: https://docs.aws.amazon.com/lake-formation/latest/dg/logging-using-cloudtrail.html
- read at source 2026-11-30

**Gap (not found at source):** No page read here documents an Athena QueryExecutionId field inside the GetDataAccess event. Do not teach "join Athena and LF CloudTrail on queryId" unless a later source read confirms it. The documented join is the IAM role identifier (F50).

---

## Myths and contested points (summary)

- "Data lake admins can read all data" - not per docs: implicit DESCRIBE, not SELECT; they can self-grant (F21-F23).
- "Registering a bucket locks it down" - no; direct S3 access via IAM/bucket policy still works (F35).
- "DATA_LOCATION_ACCESS is what lets you query" - no; it is only for creating catalog objects (F12).
- "Turning on Lake Formation enforces it" - no; defaults keep IAM-only via IAMAllowedPrincipals until revoked or opted in (F38-F40).
- "INSERT/DELETE are write-only" - the reference says both also allow reading underlying data (F9).
- "Make your IAM admin the LF admin" - AWS recommends against (F25).
- LF-only vs hybrid: AWS recommends hybrid for migration; LF-only is one step but can break automation/ETL (F44, F45).

---

## Citation appendix

| URL | Page title |
|---|---|
| https://docs.aws.amazon.com/lake-formation/latest/dg/lf-permissions-overview.html | Overview of Lake Formation permissions |
| https://docs.aws.amazon.com/lake-formation/latest/dg/lf-permissions-reference.html | Lake Formation permissions reference |
| https://docs.aws.amazon.com/lake-formation/latest/dg/metadata-permissions.html | Metadata permissions |
| https://docs.aws.amazon.com/lake-formation/latest/dg/implicit-permissions.html | Implicit Lake Formation permissions |
| https://docs.aws.amazon.com/lake-formation/latest/dg/initial-lf-config.html | Set up AWS Lake Formation |
| https://docs.aws.amazon.com/lake-formation/latest/APIReference/API_DataLakeSettings.html | DataLakeSettings (API Reference) |
| https://docs.aws.amazon.com/lake-formation/latest/dg/access-control-underlying-data.html | Underlying data access control |
| https://docs.aws.amazon.com/lake-formation/latest/dg/registration-role.html | Requirements for roles used to register locations |
| https://docs.aws.amazon.com/lake-formation/latest/dg/service-linked-roles.html | Using service-linked roles for Lake Formation |
| https://docs.aws.amazon.com/lake-formation/latest/dg/how-vending-works.html | How Lake Formation application integration works |
| https://docs.aws.amazon.com/lake-formation/latest/dg/how-it-works.html | AWS Lake Formation: How it works (background, not quoted) |
| https://docs.aws.amazon.com/lake-formation/latest/dg/change-settings.html | Changing the default settings for your data lake |
| https://docs.aws.amazon.com/lake-formation/latest/dg/hybrid-access-mode.html | Hybrid access mode |
| https://docs.aws.amazon.com/lake-formation/latest/dg/notes-hybrid.html | Hybrid access mode considerations and limitations |
| https://docs.aws.amazon.com/lake-formation/latest/dg/logging-using-cloudtrail.html | Logging AWS Lake Formation API calls using AWS CloudTrail |
| https://docs.aws.amazon.com/athena/latest/ug/security-athena-lake-formation.html | Use Athena to query data registered with AWS Lake Formation |
| https://docs.aws.amazon.com/athena/latest/ug/lf-athena-access.html | How Athena accesses data registered with Lake Formation |
