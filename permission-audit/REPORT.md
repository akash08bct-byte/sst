# SST Farm Management System | Permission audit

23 December 2026 · Decision **FAIL — withhold approval for the requested hierarchy**

The most consequential observed failure was department isolation. Feed and Medicine users received each other's operational records. Both branch managers were unable to manage their own supervisors. Several hierarchy rules have no corresponding database assignment or server policy. This verdict concerns the evaluated software and test configuration. It does not establish that anyone accessed a live record.

## Evidence and results

[Full permission matrix](matrix.md) · [CSV](permission-matrix.csv) · [Runtime totals by role](summary.md) · [Endpoint inventory](routes.md) · [Exact test grants](roles.md)

| Evidence | Checks | Passed | Failed | Not run |
|---|---:|---:|---:|---:|
| Android-style bearer API |272|249|23|0|
| Chrome with cookie sessions |76|66|10|0|
| Static policy checks |15|4|11|0|
| Unexecuted review groups |15|0|0|15|
| Total |378|319|44|15|

There were **348 runtime assertions, 315 passed and 33 failed**. The 15 static checks are counted separately. The 15 unexecuted groups are broad areas, not the number of all untested role and endpoint combinations. The failures include repeated observations of the same underlying problem. No pass percentage should be used as a security score.

The API suite exercised 49 of 170 mapped operations including setup calls. The remaining 121 received source review in the inventory, some also appearing in UI or existing regression traffic. This is not exhaustive dynamic coverage. The standard API lifecycle regression also passed independently and is excluded from these counts. Its connector checks use fixtures only.

## Method and boundaries

- No changes to application code, production accounts, current application database, configuration, permissions or running service. All new files are in the sibling permission-audit folder. The tests used the installed compiled application, existing migrations, a random loopback port and fresh in-memory PGlite instances with generated credentials. No live Tally, public host or real user was contacted.
- 13 temporary identities per suite, two branches, four supervisors, four farms, feed and medicine items, four batches, orders, movements, requests, branch expenses, two approved vouchers and test file references. An additional 206 visits exercised pagination. The API and browser fixtures were independent. Admin enrollment used a test authenticator. The API used X-Client android and bearer sessions. Headless Chrome used browser cookies and real React screens after API sign-in. No native Android app was present.
- Only SST Admin and Supervisor grants mirror backend/seed.ts. Supervisor is development-only there. Other policies were modeled with temporary role rows. PRO received all four department responsibilities, Regional received Dharapuram only, each Branch Manager received branch scope plus user view/edit, Accounts received Dharapuram only, and Feed, Medicine and Transport were modeled as organization-wide within their departments. One shared Supervisor role and one shared Branch Manager role served their respective accounts. These grants are test assumptions, not statements about deployed settings.
- Positive list probes establish route access. Where record isolation mattered, separate assertions checked rows, IDs, totals and filters. The browser sidebar and card checks compare with configured view grants. They do not establish server authorization. A permission denial can pass a prohibited-action test while failing a required-action test. Two early expanded browser runs timed out. The complete run used a pause between groups and is the only Chrome run counted.
- Standard conformance tests and source review were performed. No live penetration testing, active escalation or tampering attempts. Unverified areas and confirmation items are explicitly separated. Risk rankings are engineering judgments based on impact and evidence. The review criteria follow [OWASP authorization guidance](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html) on least privilege, default denial, independent server checks and permission testing.

## Runtime findings and fixes

### High · Feed and Medicine data overlap

**12 API and 6 UI failures.** Each department received one unrelated item, two batches, two orders, four requests and two movements. Each dashboard counted four batches instead of two. Each browser displayed eight Approve and eight Reject buttons instead of four each. Cross-department reads were demonstrated. Cross-department approval execution was not exercised.

- Affected GET collections under /api/v1 include items, lots, orders, requests, ledger and dashboard. Review the corresponding item, inventory and material workflow writes under the same policy.
- backend/src/api.ts allowed, scope, records and dashboard aggregation apply module and geographic scopes. shared/catalog.ts uses shared resources. backend/src/workflow.ts processes request stock. The queries do not express the assigned department dimension. frontend/src/main.tsx renders the resulting rows, cards and action buttons. frontend/src/onboarding/steps.ts uses those same module grants.
- Add explicit department memberships and independent department permissions. Resolve kind through items for lots, orders and requests and through lots for stock movements. Apply the same rule to lists, detail, dropdowns, counts, exports and workflow changes. Recheck both allowed and forbidden operations for each department and combined PRO assignments.

### High · Both branch managers blocked

**4 API and 4 UI failures.** GET users and POST users/{id}/edit returned 403 for each manager's own supervisors despite explicit test grants. Other-branch management was also blocked. In Chrome both dashboards showed Permission denied and both supervisor lists were empty. A universal denial cannot satisfy delegated administration.

- backend/src/api.ts lines 28–55 reserve users for the wildcard. frontend/src/main.tsx around lines 85–110 derives navigation from permission strings, requests every visible collection together and loses the combined dashboard load when one request fails. The users editing field list in shared/catalog.ts contains only phone.
- Add a server capability limited to managing supervisor targets within the manager's assigned branch. Restrict returned fields and allowed changes. Keep account privilege, branch, role and permission administration separate. Load dashboard sections independently, with a scoped error for a denied section. Confirm whether supervisors may be onboarded or deactivated by branch managers before granting those actions.

### Low · Empty response status for four out-of-scope detail reads

All four supervisors received HTTP 200 with an empty array for another branch's farm detail. No foreign row was returned. Each failed the required 403/404 detail contract. Empty filtered lists were correctly treated as successful collection reads. Use a consistent 404 or 403 for unauthorized detail GETs in backend/src/api.ts records and the GET dispatcher. Update consumers and tests together.

### Low · Three unsupported methods returned 422

PUT, PATCH and DELETE on the farm detail path were rejected with 422. These are method-contract failures, not successful writes. backend/src/api.ts checks the method before the session. Define a consistent authentication and method policy, returning 401 for missing credentials on protected operations, 403 or 404 for forbidden resources and 405 with Allow for unsupported methods.

## Design review and remediation priorities

| Severity | Finding and evidence | Recommendation |
|---|---|---|
| High | Full access is determined by a wildcard string. backend/src/api.ts and finance.ts do not reserve it for a unique protected SST Admin role. The fixture had exactly one wildcard role. No additional administrator or privilege escalation was demonstrated. | Make unrestricted authority a protected database identity with explicit administration rules. Validate grants against a registry and audit changes. Do not trust display names. |
| High | backend/prisma/migrations/001_init/migration.sql defines users.role, users.branch and farms.supervisor. There is no manager-to-many-branches relation, department membership or reporting relationship. A regional manager cannot represent a multi-branch subset. | Introduce explicit manager-branch and user-department assignments with lifecycle and history. Keep management authority separate from reporting visibility. Add a scoped aggregate branch performance view. |
| High | The farm supervisor reference targets users. Generic relation checks in backend/src/api.ts validate an available linked row without enforcing both supervisor eligibility and the same branch. Assigned farm reads rely on the supervisor link. | Check assignment consistency in one transaction and enforce database invariants. Review existing assignments before rollout. Test branch transfer, revocation and reassignment as one workflow. |
| High | Material approvals in backend/src/workflow.ts check state and amounts. The standard supervisor grant denied all four self-approval requests. An independent maker rule is missing in the material workflow itself. | Require a different authorized checker on the server even for combined roles. Retest mixed-grant cases. Keep the existing finance maker-checker checks. |
| Medium | Roles can be created with permission text, yet shared/catalog.ts exposes only name for role edits, phone for user edits and no assignment fields for farm edits. A complete admin assignment workflow is missing. | Provide dedicated admin assignment and permission-change workflows with historical audit records. Re-evaluate active sessions and clear stale UI data after changes. |
| Medium | backend/src/books.ts scopes voucher rows and totals but reads shared company details, ledger masters, periods, centres and type mappings. finance.view also permits voucher file reads within scope. frontend/src/Finance.tsx renders reports from loaded data and generates Excel and PDF locally. | Confirm master visibility, file access and report privileges independently. If export is separately restricted, authorize and log data preparation on the server. Browser print and copying of already visible data cannot be fully prevented. |
| Medium | Generic reads and writes share geographic policies but depend on different linked-record checks. The migrations contain no PostgreSQL row-level policies. The tests used embedded PostgreSQL and did not validate standalone service grants. | Keep authorization inside the service for every path. Apply scope to parent dependencies and projections, test the production database role in staging and consider row-level policies for sensitive tables. |
| Low | backend/src/contract.ts describes GET /me under the public auth grouping even though authentication is required. GET /dashboard, POST /finance/connector and the documentation route are outside the generated inventory. | Correct security declarations and document the distinct connector credential. Keep public schema access an explicit decision. |

No critical incident was confirmed. High findings warrant correction before relying on the hierarchy.

## Role conclusions

- **SST Admin.** Read all 22 generic registers, 13 identities, all farms and both finance fixtures. Created a role and setting and changed PRO and regional contact details. This does not establish full permission maintenance or exclusivity.
- **PRO Manager.** The configured four departments were accessible. Full farms, staff, role, history and settings registers were denied. Tested branch creation, settings changes and supervisor and regional contact changes were denied. Subsets of department assignments cannot be represented separately in the current model.
- **Regional Commercial Manager.** The assigned branch, contact edit, count and branch search behaved correctly. Other-branch edits, supervisor changes, farm management and finance access were denied. A branch count alone is insufficient for performance monitoring.
- **Dharapuram and Madathukulam managers.** Each saw its own branch. Neither could perform required supervisor management. No cross-branch management or financial access was observed.
- **Four supervisors.** Each saw the assigned farm only, entered and finalized an activity, requested both kinds, confirmed a delivery and was denied direct stock updates, branch edits and own approval. Two users' visit pagination stayed scoped to 100 plus 3 entries each. Requests are scoped by farm, so personal history following farm reassignment requires a policy decision. The status failures are detailed above.
- **Accounts.** Authorized branch voucher, report, source, file and draft operations worked. Other-branch financial filters, file access, export and draft creation were denied. A Chrome Day Book XLSX download completed for Accounts and PRO. The download test checked file creation, not independent workbook content reconciliation.
- **Transport.** Vehicle, driver and trip reads plus vehicle creation worked. Finance, inventory and staff register access was denied. The complete dispatch lifecycle and required minimal request projection remain to be confirmed.
- **Feed and Medicine.** Own records were available and assigned workflow examples ran. Department separation failed in both directions.

## Authentication, query and UI details

backend/src/auth.ts joins the current user and role for protected requests, checks session expiry and active user status. Absent and invalid credentials, expired access, inactive accounts and logout produced 401 in sampled cases. Direct changes to temporary role and branch assignments were reflected on the next authenticated request. These were fixture changes, not demonstration of a working admin reassignment screen. The generic view path uses parameterized predicates before sorting and paging. Generic writes use create/edit field lists and version checks. Finance file and export decisions use the scoped voucher query in backend/src/finance.ts. Approval uses a second actor for vouchers. Connector registration and queue routes have separate controls. The connector itself was disabled.

The React app switches pages with component state. It has no separate protected URLs per module. Backend checks therefore remain the enforcement boundary. RowActions.tsx renders only the actions passed by main.tsx. Finance.tsx separately gates report, approval and Tally buttons. There was no notification or dedicated profile settings screen to exercise. Production policy, real database grants, every method-role combination and the native Android client remain unverified.

## Decisions required before changing the application

1. Confirm whether department staff cover all branches or named branches, which PRO roles may administer Tally credentials and which purchase or transport summaries PRO may see.
2. Define the regional branch performance measures, and whether a regional manager may see individual farm names or only totals.
3. Define the exact Branch Manager supervisor actions, including registration, contact changes, reassignment, suspension and credential recovery.
4. Decide whether historical requests and activities follow the original author, current farm assignment or both. Specify allowed delivery and stock consumption actions after transfer.
5. Confirm which staff may review daily activity submissions. Final submission currently changes status only. No approval recipient is inferred.
6. Define distinct finance master, report, invoice attachment, export and reconciliation permissions. Decide which transport and inventory staff can read limited farm and branch references.

**Next decision:** approve a remediation plan and the business rules above before implementation. No fixes were applied.
