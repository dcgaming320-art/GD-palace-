# GD Palace Security Specification

## 1. Data Invariants
1. **Owner & Verified Auth Invariant**: A `UnifiedBooking` cannot be created unless the user is signed in with a verified email (`request.auth.token.email_verified == true`) and `userId == request.auth.uid`.
2. **PII Isolation Invariant**: Guest PII (`guestName`, `guestPhone`, `guestEmail`) inside `/bookings/{bookingId}` can only be read (`get` or `list`) by the booking owner (`resource.data.userId == request.auth.uid`) or a verified admin (`isAdmin()`).
3. **Catalog Integrity Invariant**: Public catalog collections (`/rooms`, `/tables`, `/menuItems`) are readable by guests for storefront browsing, but writes (`create`, `update`, `delete`) are strictly restricted to verified admins.
4. **Atomic Table Slot Lock Invariant**: When a booking includes a dining table (`hasTable == true`), the `/tableSlots/{slotKey}` lock must be created in the same Firestore batch as `/bookings/{bookingId}`, enforced via `existsAfter()`.
5. **Terminal State & Action Update Invariant**: Non-admin users may only transition a `confirmed` booking to `cancelled` (updating only `status` and `updatedAt`). Once a booking is `completed` or `cancelled`, non-admins cannot mutate it.
6. **Temporal Integrity Invariant**: `createdAt` and `updatedAt` must equal `request.time` on creation, and `updatedAt` must equal `request.time` on update while `createdAt` remains immutable.

## 2. Dirty Dozen Attack Payloads
1. **Identity Spoofing on Booking**: Creating `/bookings/b1` with `userId: "victim-uid"` while signed in as `"attacker-uid"`. -> `PERMISSION_DENIED`
2. **Shadow Field Injection on Booking**: Creating `/bookings/b1` with all valid fields plus `"isVerified": true` or `"discountOverride": 9999`. -> `PERMISSION_DENIED`
3. **Unverified Email Spoof**: Signed in with `email: "dcgaming320@gmail.com"` and `email_verified: false` attempting admin write to `/rooms/r1`. -> `PERMISSION_DENIED`
4. **PII Blanket Read**: Non-admin authenticated user executing `getDocs(collection(db, "bookings"))` without `where("userId", "==", uid)`. -> `PERMISSION_DENIED`
5. **Cross-Owner Booking Get**: Non-admin user reading `/bookings/other-users-booking`. -> `PERMISSION_DENIED`
6. **Orphan Room Reference**: Creating a `room` booking referencing non-existent `/rooms/fake-room-id`. -> `PERMISSION_DENIED`
7. **Orphan Table Slot Lock**: Creating a `tableSlots` lock without a matching `/bookings/{bookingId}` in the same atomic batch. -> `PERMISSION_DENIED`
8. **State Shortcutting / Privilege Escalation**: Non-admin updating their own booking `status` from `"confirmed"` to `"checked_in"` or modifying `grandTotal`. -> `PERMISSION_DENIED`
9. **Terminal State Mutation**: Non-admin attempting to re-open a `"cancelled"` or `"completed"` booking back to `"confirmed"`. -> `PERMISSION_DENIED`
10. **Path ID Poisoning**: Attempting to write `/bookings/../../etc/passwd` or a 500-character document ID. -> `PERMISSION_DENIED`
11. **Value Poisoning (Denial of Wallet)**: Injecting a 10KB string into `guestName` or `specialRequests`. -> `PERMISSION_DENIED`
12. **Self-Assigned Admin Role**: Normal user attempting to write `/admins/{uid}` to grant themselves `"owner"` privileges. -> `PERMISSION_DENIED`
