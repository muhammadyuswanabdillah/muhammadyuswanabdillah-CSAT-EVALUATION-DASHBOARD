# Security Specification — Real-Time Multi-User CSAT Collaboration

## 1. Data Invariants
1. **Verified Identity Required**: Every read and write requires `request.auth != null` and `request.auth.token.email_verified == true`.
2. **PII Isolation**: Personal user profiles (`/users/{userId}`) containing `email` are readable and writable strictly by `request.auth.uid == userId`. Shared `/workspaces/{workspaceId}/members/{memberId}` documents contain zero email/phone PII.
3. **Master Gate Membership**: Access to `/workspaces/{workspaceId}`, `/tickets/{ticketId}`, `/chunks/{chunkId}`, and `/members/{memberId}` requires active membership in `/workspaces/{workspaceId}/members/$(request.auth.uid)`.
4. **Join Code Verification**: A non-owner user can create their own `/members/{uid}` document only if `role == 'pic'` and `joinCodeUsed` equals the server-side `workspaces/{workspaceId}.joinCode`.
5. **Immutable Ownership & Identity**: `ownerId`, `workspaceId`, and `createdAt`/`joinedAt` cannot be modified after creation. `updatedByUid` on writes must match `request.auth.uid`.
6. **Temporal Integrity**: `createdAt`, `joinedAt`, `updatedAt`, and `lastSeenAt` must equal `request.time` (serverTimestamp).
7. **Volumetric & Schema Guard**: Strict `hasAll` / `hasOnly` on create, `affectedKeys().hasOnly(...)` action branches on update, strict type and `.size()` bounds matching `firebase-blueprint.json`, bounded lists (`history.size() <= 30`, `slaHolidays.size() <= 100`, `clientContacts.size() <= 500`, `rows.size() <= 150`), and `isValidId()` regex validation on all path IDs.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return `PERMISSION_DENIED`)
1. **Unauthenticated Read**: Read `/workspaces/tim-csat-l1` with `request.auth == null`.
2. **Unverified Email Write**: Write `/users/uid1` with `request.auth.token.email_verified == false`.
3. **Cross-User PII Scrape**: Read `/users/victimUid` while authenticated as `attackerUid`.
4. **Self-Assigned Leader Privilege Escalation**: Create `/workspaces/tim-csat-l1/members/attackerUid` with `role: "leader"` when `workspace.ownerId != attackerUid`.
5. **Wrong Join Code Intrusion**: Create `/workspaces/tim-csat-l1/members/attackerUid` with `role: "pic"` and `joinCodeUsed: "WRONG123"`.
6. **Shadow Field Injection on Ticket**: Create `/workspaces/tim-csat-l1/tickets/DMS_1` with an extra field `isAdminApproved: true`.
7. **UID Spoofing on Ticket Update**: Update `/workspaces/tim-csat-l1/tickets/DMS_1` setting `updatedByUid: "someoneElseUid"`.
8. **Backdated Timestamp Spoofing**: Create or update a ticket with a client-supplied `updatedAt` timestamp instead of `request.time`.
9. **Path Variable Poisoning**: Attempt `get` or `create` at `/workspaces/../../etc/passwd` or ID > 128 chars.
10. **PIC Attempting Workspace Join Code / Owner Hijack**: A `'pic'` member tries to update `/workspaces/tim-csat-l1` modifying `ownerId` or `joinCode`.
11. **Non-Member Ticket Write**: Verified user without a doc in `/workspaces/tim-csat-l1/members/{uid}` attempts to create `/tickets/DMS_1`.
12. **Unbounded Array / Payload Exhaustion**: Write a ticket with `history.size() == 31` or `note.size() > 4000`, or dataset chunk with `rows.size() > 150`.
