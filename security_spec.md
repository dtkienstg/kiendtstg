# Security Specification & Red Team Audit

## 1. Data Invariants
1. Public visitors can ONLY read (`get` and `list`) published showcase entries under `/public_moments/{momentId}` where `isPublic == true` and read `/public_site/siteCopy`. Public visitors have ZERO write permissions anywhere.
2. Only the verified site owner (`request.auth.token.email_verified == true && request.auth.token.email == 'kienm3525002@gstudent.ctu.edu.vn'`) can `create`, `update`, or `delete` `/public_moments/{momentId}` and `/public_site/siteCopy`.
3. Every `/users/{userId}` document and subcollection remains strictly isolated to `isOwner(userId)` (`request.auth.uid == userId && email_verified == true`).
4. `uid`, `isPublic`, and `createdAt` are immutable after creation; `createdAt` on create and `updatedAt` on create/update must equal `request.time`.
5. All string fields enforce strict `.size()` bounds matching `firebase-blueprint.json`, `marqueePhrases` enforces array size bounds (`1..16`) and element type check, and no shadow/ghost fields are allowed (`hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update).

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated `create`, `update`, or `delete` on `/public_moments/m1` or `/public_site/siteCopy`.
2. Non-owner Google user (`other@gmail.com`, even with `email_verified: true`) attempting `create`, `update`, or `delete` on `/public_moments/m1` or `/public_site/siteCopy`.
3. Email spoofing: attacker with `email == 'kienm3525002@gstudent.ctu.edu.vn'` and `email_verified: false` attempting any write.
4. Blanket query abuse: listing `/public_moments` without filtering `isPublic == true` (blocked by `allow list: if resource.data.isPublic == true;`).
5. Identity spoofing: owner creating `/public_moments/m1` with `uid != request.auth.uid`.
6. Path poisoning: document ID exceeding 128 chars or containing invalid characters (`m1/../../bad`), or `/public_site/otherDoc`.
7. Shadow field injection: owner creating a public moment or siteCopy with extra `isAdmin: true` or `ghost: 1`.
8. Immutable `uid` or `isPublic` tamper on update.
9. Immutable `createdAt` tamper or client-supplied `updatedAt != request.time`.
10. Resource poisoning: `title` > 120 chars, `story` > 2000 chars, or `marqueePhrases` > 16 items.
11. Value poisoning: `marqueePhrases: [123]` (non-string first element) or `category: "Unknown"`.
12. Cross-user PII read: any signed-in user attempting `get` on `/users/otherUid`.

## 3. Red Team Audit Summary
- Shadow Update Test: Blocked via `keys().hasOnly(...)` on create and `affectedKeys().hasOnly(...)` on every update action.
- Email Spoofing Test: Blocked via `isVerifiedUser()` (`request.auth.token.email_verified == true`).
- PII Blanket Test: Blocked; `/users/{userId}` and subcollections require `isOwner(userId)`; `/public_moments` and `/public_site` contain zero PII.
- Query Trust Test: Blocked; `/public_moments` `allow list` checks `resource.data.isPublic == true`, `/public_site` sets `allow list: if false;`.
- Value Poisoning Test: Blocked; `isValidPublicMoment(incoming())` and `isValidSiteCopyMap(incoming().copy)` wrap every write.
