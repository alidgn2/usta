# Account deletion

The mobile Profile screen covers both roles. It shows the effects, asks for the account password and asks for a final, destructive confirmation. A separate non-persistent Supabase Auth client proves the password without changing the main session. The server obtains the only possible target ID from the authenticated session.

The database requires an active, newly created session, a password authentication within two minutes and a confirmed email. Admin accounts cannot self-delete. An enrolled MFA factor requires AAL2. The mobile confirmation client does not yet implement an MFA challenge, so those accounts cannot complete deletion here.

## Outcomes

- Accounts with no protected activity, identity documents or stored files are deleted within a single database transaction. The login, sessions, profiles and push registrations cascade together. The independent history trigger stays in place.
- Activity in either role, payments, complaints, a logo, submitted documents or stored objects route to an administrator review. The profile stays active and the user can see or withdraw the request. Repeated requests do not create duplicates.
- An error or lost response never displays a success message. Check the current status before trying again.

## Review process

Review open requests on the admin overview. Only the account reference, submission date and category flags are stored. Do not expose correspondence, passwords or document content here.

The admin overview invokes review-erasure after explicit confirmation. Only a live administrator session can approve a matching pending request. Open jobs, disputes, real payments and unrecognized storage ownership block approval. Eligible file removal goes through the Storage API. Once file processing starts, withdrawal is locked and the administrator can retry after an interruption. The final transaction moves shared history to a fresh placeholder with no Auth owner, clears job contact and photo fields and removes the original login and profiles. Historical free text remains and may include personal details. Retention rules, backups and any further redaction still require an operator policy.

The isolated database suite covers deletion, stale password proofs, MFA, protected accounts, retained files, mutual history, cancellation, access restrictions and role switching boundaries. It is not a live account deletion test.
