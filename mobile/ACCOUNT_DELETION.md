# Account deletion: implementation requirements

The production database currently blocks deleting profiles with marketplace history. This is a protective stop, not a functioning account-deletion feature. Do not expose a deletion-completed message or button until the workflow below is implemented and verified.

The current `user_profiles` foreign key cascades from `auth.users`, and request, offer, message, review, payment and complaint rows cascade from the profile. A naive `auth.admin.deleteUser` therefore removes records needed by other participants. Supabase Storage ownership also prevents deletion while objects still belong to the account. JWTs already issued may remain usable until expiration.

Before enabling deletion:

1. Define and legally review the retention and anonymization policy for active jobs, messages, disputes, invoices, payment records, verification documents, photos and backups. Do not assume all categories have the same retention rule.
2. Design a server-only, idempotent workflow that verifies the requesting user, accounts for users with both customer and provider activity, removes login access, and carries out the approved policy without destroying other users' records.
3. Inventory every foreign key and every security-definer function, including old still-granted RPCs. Preserve authorized counterparty views and reject deleted users' existing JWTs in both RLS and RPCs.
4. Remove or transfer Storage objects safely through the Storage API; cover submitted verification documents and partial-failure retries. Never use a service-role key in the client.
5. Present the actual effects and explicit final confirmation in the app. Record the state of each deletion, allow retries, and provide a truthful status rather than declaring success early.
6. Verify on an isolated Supabase staging project with at least two parties, active and completed work, other users' messages, storage objects, retries, concurrency, logout/token revocation and retention cases. Only deploy after review.
