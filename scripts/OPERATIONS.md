# PRISKOČI Windows operations

The scheduled task `PRISKOCI Daily Recovery and Health` runs at sign-in and every 30 minutes under the current user. It needs a running computer, an active user session, network access and a signed-in Supabase CLI. The admin overview polls every minute when visible. It warns after two hours without a check or 36 hours without a verified archive. No outbound alert channel is enabled.

The installed copy in `%LOCALAPPDATA%\PriskociOps` runs independently of the checkout. It uses Node 24, Windows PowerShell DPAPI CurrentUser, supabase.exe 3.6.0 (absolute path in cli.txt), an extracted npm package @electric-sql/pglite 0.6.4 in engine/package and a copy of supabase/migrations. Refresh the installed script and migrations after reviewed changes. Never store keys in cli.txt. The CLI retrieves a Storage credential in memory during backup only.

## Local test

Run `node "$env:LOCALAPPDATA\PriskociOps\operations.mjs" --restore-test` to test the newest archive in memory without any network writes. Running without that flag performs a regular check. The task should return 0. If a check fails, inspect the stage label locally. Do not publish raw archive contents or CLI logs.

One archive per UTC date, last seven successful dates. The archive includes public tables, Auth users, identities and factors, bucket and object metadata, file bytes and packaged migrations. Data is sensitive and bound to this Windows profile. A lost machine or Windows profile may mean lost backups. Arrange separate protected recovery before relying on this for disaster recovery.

The test rebuilds typed staging tables in an isolated PGlite instance, using text for Supabase enums. It compares every row as JSONB and verifies file hashes after readback. This is a data recovery test, not full Supabase environment provisioning. It excludes active sessions, infrastructure, external settings, secrets and operational counters. Storage is checked for changes during capture. Size and supported type limits fail closed. If recovery is needed, use a separate Supabase staging project, review migrations, restore Auth and application data in dependency order, reconcile deleted accounts and expired jobs, re-upload files via Storage, verify permissions and user flows before any production cutover. Do not replay pending push notifications or financial events.

Authenticated clients submit only fixed platform and code values. Counts are diagnostic signals, capped per minute and not authoritative audit records. Server errors use the last 24 hours of CLI logs, capped at 1000. No raw logs are sent to the panel.
