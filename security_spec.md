# Security Specification — Lentera Edu Lotim (Firestore Rules)

## 1. Data Invariants
1. Default-deny catch-all at root blocks every unmatched path.
2. Only verified Google accounts matching bootstrapped admin email (`pengawasdikbud.lotim@gmail.com`) or listed in `/admins/{uid}` satisfy `isAdmin()`.
3. Public readers can view published `/articles`, `/gallery`, `/regulations`, and answered `/clinicQuestions` (`status == 'Terjawab'`).
4. Non-admin verified users may ONLY submit pending items to `/submissions` (`status == 'pending'`) and pending questions to `/clinicQuestions` (`status == 'Menunggu Tanggapan'`), bound to `request.auth.uid`.
5. No user can self-assign admin privileges, forge timestamps (`request.time`), inject shadow fields, exceed string/list size limits, or list other users' private submissions.
6. Immutable ownership (`authorUid` / `submitterUid`) and creation time (`createdAt`) cannot change during updates.

## 2. Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. Unauthenticated write to `/articles/art-hack`.
2. Non-admin verified user creating `/articles/art-spoof`.
3. Spoofed token `{ email: "pengawasdikbud.lotim@gmail.com", email_verified: false }` trying to write `/articles/art-spoof`.
4. Non-admin user creating `/admins/{uid}` to escalate privileges.
5. Authenticated user creating `/submissions/sub-1` with `status: "approved"`.
6. Authenticated user creating `/submissions/sub-1` with `submitterUid: "other-user"`.
7. Shadow field attack: Admin creating `/articles/art-shadow` with extra undocumented field `isSuperVerified: true`.
8. Resource poisoning: Document ID longer than 128 characters or containing special characters (`art$bad!`).
9. Timestamp spoofing: Creating an article with client-supplied `createdAt` instead of `request.time`.
10. Non-admin user listing `/submissions` without restricting to their own `submitterUid`.
11. Non-admin user modifying `status` or adding `answer` to `/clinicQuestions/{id}`.
12. Value poisoning: Updating an article with `title` as a number or exceeding 220 characters.
