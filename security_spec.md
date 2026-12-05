# Security Specification & Payload-First TDD (`Ábaco`)

## 1. Data Invariants

1. **Admin-Only Catalog Mutations**: Only verified administrators (`request.auth != null && request.auth.token.email_verified == true` and matching bootstrapped admin email or `/admins/{uid}`) can create, update, or delete documents in `public_config`, `investments`, `strategies`, and `admins`.
2. **Public Catalog Visibility Isolation**: Unauthenticated and non-admin readers can only `get` or `list` documents in `investments` and `strategies` where `resource.data.isPublic == true`, and can only `get` `/public_config/{configId}` where `resource.data.isPublic == true` (no `list` allowed on `public_config` for non-admins).
3. **Client PII & Ownership Isolation (`/users/{userId}`)**: User profiles store PII (`email`, `birthDate`, `fullName`) and personal wealth metrics (`initialNetWorth`, `previousNetWorth`, `currentNetWorth`). Only the verified account owner (`request.auth.uid == userId`) or a verified admin (`isAdmin()`) may `get` or `list` that document. Only the verified owner can create their profile, and `uid`/`email` must strictly match `request.auth.uid` and `request.auth.token.email`.
4. **Immutable Initial Wealth Baseline**: On `/users/{userId}` creation, `initialNetWorth` and `previousNetWorth` must equal `currentNetWorth`. On subsequent owner updates, `initialNetWorth`, `uid`, `email`, and `createdAt` are strictly immutable so wealth growth analytics cannot be forged retroactively by deleting the starting baseline.
5. **Strict Schema & No Ghost Fields**: Every write must match exact allowed keys (`hasAll` + `hasOnly` on create; `affectedKeys().hasOnly(...)` on update) and strict type/range checks (`monthlyIncome >= 0`, `annualRate >= 0 && annualRate <= 2`, `birthDate` matching `^[0-9]{4}-[0-9]{2}-[0-9]{2}$`, bounded string `.size()`).
6. **Path ID Hardening**: All document IDs (`configId`, `investmentId`, `strategyId`, `adminId`, `userId`) must match `^[a-zA-Z0-9_-]+$` and `size() <= 128`.
7. **Temporal Integrity**: `createdAt` must equal `request.time` on creation and remain immutable (`incoming().createdAt == existing().createdAt`) on update; `updatedAt` must always equal `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Unauthenticated Investment Create**: Anonymous client attempts `POST /investments/hack-cdt` -> **PERMISSION_DENIED**.
2. **Unauthenticated Salary Tampering**: Anonymous client attempts `PATCH /public_config/overview` with `monthlyIncome: 999999999` -> **PERMISSION_DENIED**.
3. **Non-Admin Authenticated Write**: Regular signed-in Google user (not admin) attempts `POST /investments/cdt-2` -> **PERMISSION_DENIED**.
4. **Unverified Email Spoof Attack**: User with `email: "aresbronte93@gmail.com"` and `email_verified: false` attempts write -> **PERMISSION_DENIED**.
5. **Self-Privilege Escalation**: Non-admin user attempts `PUT /admins/{ownUid}` with `{ role: "admin" }` -> **PERMISSION_DENIED**.
6. **Cross-User PII Read / Scraping**: Signed-in user A attempts `get /users/user-b` or unfiltered `list /users` -> **PERMISSION_DENIED**.
7. **Cross-User Profile Hijack**: Signed-in user A attempts `create` or `update` at `/users/user-b` or sets `uid: "user-b"` -> **PERMISSION_DENIED**.
8. **Retroactive `initialNetWorth` Forgery**: Signed-in user updates `/users/{ownUid}` attempting to lower `initialNetWorth` to fake wealth growth -> **PERMISSION_DENIED**.
9. **Ghost / Shadow Field Injection**: User or admin sends valid payload plus `{ isAdmin: true }` -> **PERMISSION_DENIED** (rejected by `hasOnly`).
10. **Invalid Birth Date Format**: Client attempts `PUT /users/{ownUid}` with `birthDate: "1990/13/99"` or oversized string -> **PERMISSION_DENIED** (rejected by regex `^[0-9]{4}-[0-9]{2}-[0-9]{2}$`).
11. **Mutating Immutable `createdAt` or Forged `updatedAt`**: Client or admin sends custom timestamp instead of `request.time` -> **PERMISSION_DENIED**.
12. **Draft/Private Investment Scraping**: Unauthenticated visitor queries `investments` without `where('isPublic', '==', true)` -> **PERMISSION_DENIED**.
