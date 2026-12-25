# ElementCraft Firestore Security Specification

## 1. Data Invariants

1. **Owner-Only Profile Isolation**: Every document at `/users/{userId}` can only be read, created, updated, or deleted by the authenticated user whose `request.auth.uid == userId` and `request.auth.token.email_verified == true`.
2. **No Shadow Fields or PII Exposure**: `/users/{userId}` enforces strict `hasAll` / `hasOnly` key allowlists and stores no email/phone/address fields.
3. **Immutable Identity & Creation Timestamp**: `uid` and `createdAt` can never change after document creation. `createdAt == request.time` on create; `updatedAt == request.time` on create and update.
4. **Master Gate on Subcollection**: Every operation on `/users/{userId}/savedMixtures/{mixtureId}` verifies that the parent `/users/{userId}` document exists, `mixture.ownerId == userId`, and `request.auth.uid == userId`.
5. **Bounded Arrays & Strings**: `discoveredCompounds.size() <= 120`, `favoriteElements.size() <= 118`, `displayName.size() <= 120`, `name.size() <= 80`, `atoms.size() <= 20`.
6. **Path Variable Hardening**: All single-document operations (`get`, `create`, `update`, `delete`) validate path IDs with `isValidId()` (`^[a-zA-Z0-9_\-]+$`, `size <= 128`).
7. **Zero Blanket List Queries**: Collection listing on `/users` is denied entirely (`allow list: if false`). Listing `/users/{userId}/savedMixtures` requires `isOwner(userId)` AND `resource.data.ownerId == request.auth.uid`.

## 2. The "Dirty Dozen" Adversarial Payloads

| # | Attack Vector | Target Path | Expected Result |
|---|---------------|-------------|-----------------|
| 1 | Cross-user profile read | `GET /users/otherUid` | `PERMISSION_DENIED` |
| 2 | Unverified email write | `CREATE /users/myUid` (`email_verified: false`) | `PERMISSION_DENIED` |
| 3 | Shadow / ghost field injection | `CREATE /users/myUid` (`isAdmin: true`) | `PERMISSION_DENIED` |
| 4 | UID spoofing on create | `CREATE /users/myUid` (`uid: "victimUid"`) | `PERMISSION_DENIED` |
| 5 | Client-forged timestamp | `CREATE /users/myUid` (`createdAt: "2020-01-01"`) | `PERMISSION_DENIED` |
| 6 | Immutable `createdAt` mutation | `UPDATE /users/myUid` (changing `createdAt`) | `PERMISSION_DENIED` |
| 7 | Array overflow (Denial of Wallet) | `UPDATE /users/myUid` (`discoveredCompounds` with 500 items) | `PERMISSION_DENIED` |
| 8 | Invalid enum value (`theme: "neon"`) | `UPDATE /users/myUid` (`theme: "neon"`) | `PERMISSION_DENIED` |
| 9 | Path ID poisoning (150-char invalid ID) | `CREATE /users/myUid/savedMixtures/<badId>` | `PERMISSION_DENIED` |
| 10 | Orphaned subcollection write (missing parent) | `CREATE /users/noParentUid/savedMixtures/mix1` | `PERMISSION_DENIED` |
| 11 | Cross-user subcollection list scraping | `LIST /users/otherUid/savedMixtures` | `PERMISSION_DENIED` |
| 12 | Oversized value poisoning (`name` > 80 chars) | `CREATE /users/myUid/savedMixtures/mix1` | `PERMISSION_DENIED` |
