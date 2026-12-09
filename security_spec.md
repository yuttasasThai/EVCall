# Security Specification — EV Care Firestore

## 1. Data Invariants
1. **Default-Deny Catch-All**: Any collection or path not explicitly matched is denied (`allow read, write: if false`).
2. **Path Variable Hardening**: Every single-document path ID (`repairId`, `branchCode`, `branchId`, `docId`) must satisfy `^[a-zA-Z0-9_\-]+$` with `size() >= 1 && size() <= 128` and match its internal `id`/`branchCode` field.
3. **Repair Ticket Intake Integrity**:
   - Every new repair ticket MUST start in `status == 'pending'`, with empty `technicianNote` and `estimatedCost`, a valid `vehicleType` (`ebike | etrike | emoto | eother`), valid latitude/longitude bounds (`-90..90`, `-180..180`), and strictly bounded string lengths and `statusHistory` list (`1..30`).
   - Core ticket identity and customer submission fields (`id`, `code`, `branchCode`, `branchName`, `vehicleType`, `vehicleLabel`, `customerName`, `phone`, `issue`, `location`, `createdAt`) are immutable after creation.
   - Ticket updates may only modify `['status', 'technicianNote', 'estimatedCost', 'updatedAt', 'statusHistory']`.
4. **Shop Settings & Auth Isolation**:
   - Public shop display settings (`shop_settings`) store no passcodes (`branchCode`, `branchName`, `technicianName`, `technicianPhone`, `updatedAt`).
   - Passcodes (`shop_auth`) enforce `passcode.size() >= 4 && passcode.size() <= 40` and immutable `branchCode`.
5. **Branch Link Integrity**:
   - `branches` documents require all 11 schema keys, valid `code` (`^[a-zA-Z0-9_\-]+$`), boolean `isActive`, and immutable `id`, `code`, `createdAt` after creation.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: `PERMISSION_DENIED`)
1. **Oversized Document ID**: Writing to `/repairs/${'a'.repeat(200)}` -> rejected by `isValidId(repairId)`.
2. **Invalid Characters in ID**: Writing to `/repairs/bad$id.name` -> rejected by `isValidId(repairId)`.
3. **Shadow Field Injection on Create**: Creating `/repairs/{id}` with extra field `isAdmin: true` -> rejected by `keys().hasOnly(...)`.
4. **Missing Required Field on Create**: Creating `/repairs/{id}` without `phone` -> rejected by `keys().hasAll(...)`.
5. **Status Skipping on Create**: Creating `/repairs/{id}` with `status: 'completed'` -> rejected because create requires `status == 'pending'`.
6. **Oversized Issue / Denial of Wallet**: Creating `/repairs/{id}` with `issue` length 5,000 chars -> rejected by `size() <= 500`.
7. **Invalid GPS Coordinates**: Creating `/repairs/{id}` with `location.lat: 999` -> rejected by coordinate range check.
8. **Mutating Immutable Customer Fields**: Updating `/repairs/{id}` to overwrite `phone` or `createdAt` -> rejected by `affectedKeys().hasOnly(...)` and immutability check.
9. **Empty or Invalid Status History**: Updating `/repairs/{id}` with `statusHistory: []` or > 30 items -> rejected by list size bounds.
10. **Short/Blank Passcode in `shop_auth`**: Setting `passcode: '1'` -> rejected by `passcode.size() >= 4`.
11. **Shadow Field in `shop_settings`**: Adding `passcode` inside public `shop_settings` -> rejected by `keys().hasOnly(...)`.
12. **Unmatched Collection Write**: Writing to `/admins/hacker` -> rejected by global default-deny catch-all rule.
