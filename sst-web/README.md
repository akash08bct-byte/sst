# SST Farm Management System

See [Accounts and Tally Prime](ACCOUNTS.md) for the double-entry Accounts workspace, approval roles, XML exports, connector configuration and release gates. The older Expenses and Tally review screens below remain separate operational records.

Development release. Keep isolated from public traffic and use fictional records only.

## Local setup

Migration 004 assigns daily activity numbers in creation order and preserves previous labels in activity_legacy_refs. Grant the production API role USAGE on sequence activity_ref_seq. Numbers can skip after failed inserts.

### Guided onboarding

The first authenticated web dashboard load for each account after installing migration 003 opens the welcome dialog. This includes existing accounts. Start or skip the tour. Use Help in the header to replay all steps, practise on the current page or resume a paused full tour. Page practice leaves the saved full tour unchanged. Escape pauses, Left and Right navigate outside fields, and Tab moves between the highlighted control and the tutorial buttons. Use Next when a selector has no available records. Practice values are discarded.

The menu, visible role permissions, available records and step configuration in frontend/src/onboarding/steps.ts determine the itinerary. Keep the data attributes on the corresponding real controls when changing the UI. Practice uses the existing React forms with isolated state and intercepts submissions. POST /api/v1/tutorial stores only account progress. The production runtime database user needs SELECT, INSERT and UPDATE on tutorial_progress. Run npm run test:tour to build and test using installed Chrome, a temporary loopback server and an isolated in-memory database. Set BROWSER_CHANNEL=msedge to use Edge.

Node 22 and npm. On this Windows workspace, from sst-web, run in each PowerShell terminal

```powershell
$env:Path = "$(Resolve-Path ../node-v22.16.0-win-x64);$env:Path"
```

For a fresh checkout run npm ci and npm run generate. Copy .env.example to .env once. Generate KEY with node -p "require('crypto').randomBytes(32).toString('hex')" and set a unique temporary ADMIN_PASSWORD (14–72 bytes). Run npm run seed once. This workspace already has a seeded .data database and private .env. Keep KEY safe across restarts. Embedded development uses PGlite, supports one server process and loads the initial SQL on first boot only.

Run npm run dev and npm run ui in separate terminals. Open http://localhost:5173. Use npm.cmd on Windows. npm test runs the HTTP lifecycle on a disposable in-memory database. npm run build compiles both projects.

## Administrator guide

Sign in as admin using ADMIN_PASSWORD. Provide a different new password. Continue, save the displayed enrollment secret in an authenticator, enter the current six digits and continue. Remove the bootstrap password from the environment after enrollment. For normal login leave new password blank.

Create branches and roles. Supervisor is seeded with assigned scope. Permissions are space-separated resource.action values such as farms.view requests.view requests.create requests.deliver. Use assigned for a supervisor, branch for branch records, all for organization-wide access. Only trusted administrators should have * and all. Treat role creation as privileged. Create a user with an initial password and assign a branch. Password reset tokens are issued via Users → Reset for private handoff after verifying identity. Redeem via the recover endpoint.

Create a category and register a farm with its supervisor. Numbering starts at 001. To use prefixes create a settings record named numbering with value branch before registering farms. Avoid changing numbering after first use. Daily activities start as drafts. Submit to finalize.

Create a supplier, item and stock batch. Use ISO dates for medicines. Select Inward for opening stock or Receive on a purchase order with a matching lot. Request one item per record. Approve a quantity with a reason for any reduction. Prepare then dispatch and deliver in increments. Consume or return delivered quantities. Stock is deducted at dispatch. Transport trips are tracked separately. Record an invoice under Expenses, approve, then record payments. Reverse only unpaid expenses.

Tally review is internal staging only. Configure a mapping whose name matches the expense category. Export creates one review record per expense. Never mark reconciled without external verification. Client company configuration, supplier ledgers, voucher samples, taxes, rounding, import format and sandbox testing are required before implementing posting.

## Android API

See /api/v1/openapi.json. Use HTTPS, X-Client android, X-SST 1, JSON bodies and a fresh UUID Idempotency-Key for each business write. Reuse that key only when retrying the identical operation. POST /api/v1/auth/login with username, password and optional newPassword and code. If returned data contains secret and setup, repeat with setup and code after enrollment. Otherwise store data.refresh in protected device storage and keep data.access in memory. Send Authorization Bearer followed by the access token. After ten minutes POST auth/refresh with refresh once, replacing both tokens atomically. POST auth/logout with all true to end all sessions. GET collections use zero-based page and 100 rows. POST actions include integer version. Reload on conflict. Quantities and amounts are decimal strings.

## Ubuntu staging runbook

1. Use an updated Ubuntu host with key-based SSH. Verify a second login before disabling password and root SSH. Allow the actual SSH port and TCP 80 and 443 through UFW before enabling it. Install nginx, PostgreSQL 16, restic, certbot, python3-certbot-nginx and Node 22. Bind PostgreSQL to loopback only.
2. Create a system user sst and deploy the checkout to /opt/sst. Run npm ci, npm run generate and npm run build as a build user. Create database sst owned by a separate migration role. With its DATABASE_URL run npx prisma migrate deploy --schema backend/prisma/schema.prisma. Grant the runtime login CONNECT, schema USAGE, SELECT and INSERT on application tables, UPDATE on mutable operational tables and secrets, DELETE on "Session". Exclude migration metadata and prohibit history and ledger changes. Test grants before use.
3. Configure /etc/sst.env with mode 600, EMBEDDED=0, production origin, KEY and runtime DATABASE_URL. Set NODE_ENV=production. Run node dist/backend/seed.js once with these settings and a temporary ADMIN_PASSWORD. Install deployment/sst.service under /etc/systemd/system and run systemctl daemon-reload then systemctl enable --now sst.
4. Point the domain A record to the server. Replace farms.example.org in deployment/nginx.conf and enable the site. Run nginx -t and reload. Run certbot --nginx --redirect -d YOUR_DOMAIN before permitting users. Test certificate renewal. Monitor journalctl -u sst, disk, memory and HTTP errors. Apply security updates. Benchmark the expected concurrent workload on staging before selecting VPS capacity.
5. As postgres configure /etc/sst-backup.env readable only by root and postgres with RESTIC_REPOSITORY pointing to independent SFTP storage and RESTIC_PASSWORD_FILE pointing to a private file. Preserve the encryption password and app KEY independently offline. Initialize restic once with those variables exported. Schedule 15 2 * * * /bin/bash /opt/sst/deployment/backup.sh in postgres crontab. Alert if /var/lib/postgresql/sst-backup.ok exceeds 26 hours. Run restore-test.sh as postgres on an isolated recovery host monthly. For recovery stop writes, restore to a fresh database using the drill commands without cleanup, reapply grants, restore KEY, verify totals and logins and switch DATABASE_URL. Preserve the previous database.
6. Before updates back up, rehearse migrations and keep the previous build. Switch releases and restart sst after migration. Roll back to the previous build only with compatible schema, otherwise restore the pre-update database and reconcile intervening writes.

## Acceptance gaps

This is a partial implementation. The production PostgreSQL path, deployment, backup recovery, browser behavior, load and security have not been certified. The current SQL migration defines the business tables directly. Prisma uses parameterized raw queries and a coarse transaction lock. Review scalability, MFA enrollment and recovery, role boundaries, cross-resource references, validation, audit coverage, and session controls before rollout.

Remaining scope includes organization hierarchy and transfers, full editing and profiles, typed configurable forms, attachments, inventory transfers and discrepancy handling, linked transport and accounting, notifications, full localization, detailed reports and file exports, Tally import adapter, complete OpenAPI schemas, and expanded tests. Confirm farm types, numbering, approval hierarchy, accounting rules and integration scope with the client.
