# Swaply (CampusCart) — Phase 16 Audit & Test Report

**Date:** 2026-11-29  
**Repository:** `https://github.com/neev3654/swaply-marketplace.git` (`main`)

---

## 1. Requirements Coverage Report

| Area | Requirement | Status | Relevant Files / Endpoints | Verification |
| :--- | :--- | :--- | :--- | :--- |
| **Auth & Users** | Register, login, JWT auth, profile update, password change + session invalidation | **Implemented** | `server/src/routes/auth.routes.js`, `server/src/models/User.js`, `mobile/app/(auth)/*`, `mobile/src/contexts/AuthContext.tsx` | Automated (`auth.test.js`, `phase14.test.js`) |
| **Listings CRUD** | Create/edit/soft-delete `SALE` (integer paise), `FREE`, `EXCHANGE`, visibility & status lifecycle | **Implemented** | `server/src/routes/listing.routes.js`, `server/src/models/Listing.js`, `mobile/app/(app)/(tabs)/sell.tsx`, `mobile/app/(app)/listings/mine.tsx`, `mobile/app/(app)/listings/edit/[id].tsx` | Automated (`listing.test.js`) |
| **Image Uploads** | Multer memory upload, magic-byte validation, Cloudinary upload & failure rollback, Expo ImagePicker + ImageManipulator | **Implemented** | `server/src/middleware/upload.middleware.js`, `server/src/services/media.service.js`, `mobile/src/components/marketplace/ImageUploader.tsx`, `mobile/src/utils/imageProcessor.ts` | Automated (`upload.test.js`); camera/gallery **Unverified on device** |
| **Discovery & Search** | Search, filters (category, condition, type, min/max price), 5 sort modes + relevance, paginated `FlatList` | **Implemented** | `server/src/services/listing.service.js`, `mobile/app/(app)/(tabs)/index.tsx`, `mobile/app/(app)/(tabs)/explore.tsx`, `mobile/src/components/marketplace/FilterSortModal.tsx` | Automated (`discovery.test.js`) |
| **Details & Seller Profiles** | Swipeable gallery, similar items, public seller profile with `contactPreferences` privacy | **Implemented** | `server/src/routes/user.routes.js`, `mobile/app/(app)/listings/[id].tsx`, `mobile/app/(app)/sellers/[id].tsx` | Automated (`phase10.test.js`) |
| **Favorites** | Persistent MongoDB favorites, unavailable/deleted privacy handling, synchronized `FavoritesContext` | **Implemented** | `server/src/routes/favorite.routes.js`, `mobile/src/contexts/FavoritesContext.tsx`, `mobile/app/(app)/(tabs)/saved.tsx` | Automated (`favorites.test.js`) |
| **Enquiries & Offers** | `GENERAL`, `OFFER`, `FREE_REQUEST`, `EXCHANGE_PROPOSAL`, atomic reservation, buyer cancel release, `SOLD` auto-rejection | **Implemented** | `server/src/routes/enquiry.routes.js`, `mobile/src/components/marketplace/EnquiryModal.tsx`, `mobile/app/(app)/enquiries/*` | Automated (`enquiries.test.js`, `e2e_workflow.test.js`) |
| **Dashboard & Notifications** | Real-time count stats, in-app notifications, read/unread state, avatar upload, edit profile & change password | **Implemented** | `server/src/routes/dashboard.routes.js`, `server/src/routes/notification.routes.js`, `mobile/app/(app)/dashboard/index.tsx`, `mobile/app/(app)/notifications/index.tsx`, `mobile/app/(app)/profile/*` | Automated (`phase14.test.js`) |
| **Optional UX (Enhancement G)** | Recently Viewed, Recent Searches, Local Listing Drafts, Haptics | **Implemented** | `mobile/src/utils/localStore.ts`, `mobile/src/utils/haptics.ts` | TypeScript + ESLint; device haptics **Unverified on device** |

---

## 2. Automated Tests Performed & Actual Results

### Backend (`cd server && npm run lint && npm test`)
- **ESLint (`eslint .`)**: **0 errors, 0 warnings**
- **Node Test Runner (`node --test`)**: **62/62 tests passing across 19 suites**:
  - `api.test.js`: Health, helmet security headers, 404 normalization, malformed JSON (`400`), oversized payload (`413`), Zod field errors, Mongoose error normalization.
  - `auth.test.js`: Registration, email normalization, duplicate rejection, bcrypt hashing, login rate limiting, profile updates, password change session invalidation (`tokenVersion` + `passwordChangedAt`).
  - `listing.test.js`: `SALE`/`FREE`/`EXCHANGE` rules, mass-assignment rejection, ownership (`403`), visibility toggling, status transitions, soft deletion, discovery pagination.
  - `upload.test.js`: Magic-byte verification, max 5 images enforcement, partial Cloudinary batch rollback, DB failure rollback, edit image preservation/removal.
  - `discovery.test.js`: Title/description search, regex escaping (`C++`), combined filters, invalid price ranges (`400`), all 5 sort options including `relevance`, non-duplicate pagination.
  - `phase10.test.js`: Seller `contactPreferences` privacy, aggregate stats, similar listings ranking & exclusion.
  - `favorites.test.js`: Auth enforcement, idempotent save/remove, account isolation, `INACTIVE`/`DELETED` privacy protection.
  - `enquiries.test.js`: `GENERAL` non-reservation, simultaneous `OFFER` accept concurrency race (`200` + `409`), buyer cancel releasing reservation, `SOLD` auto-rejection, deletion snapshot history.
  - `phase14.test.js`: Dashboard count stats, notification ownership (`403`), unread count, mark-all-read, multipart avatar upload.
  - `e2e_workflow.test.js`: Full two-account (`User A` & `User B`) end-to-end flow across `SALE` (with image), `FREE`, and `EXCHANGE` listings, search, favorites, offers, notifications, `SOLD` sync, and dashboard stats.
  - `utils.test.js`: Env validation, pagination helpers, ObjectId validation, `asyncHandler`.
- *Note on test isolation*: Backend API tests use in-memory Mongoose model stubs and mocked Cloudinary streams so test execution never touches production MongoDB Atlas or Cloudinary storage.

### Frontend (`cd mobile && npm run typecheck && npm run lint`)
- **TypeScript (`tsc --noEmit`)**: **0 errors**
- **ESLint (`eslint .`)**: **0 errors, 0 warnings**

### Dependency Vulnerability Audit (`npm audit --omit=dev`)
- **Backend (`server/`)**: **0 vulnerabilities**
- **Mobile (`mobile/`)**: **3 moderate vulnerabilities** in `minimatch` (`@expo/fingerprint` → `expo` CLI tooling). Resolving via `--force` would downgrade `expo` to SDK 52 (breaking change). Not a runtime mobile exposure.

---

## 3. Issues Found & Fixed During Phase 16 Audit

1. **Uppercase Status Badge Styling**: Backend returns uppercase enums (`AVAILABLE`, `RESERVED`, `SOLD`, `PENDING`, `ACCEPTED`, `REJECTED`, `CANCELLED`, `SALE`, `FREE`, `EXCHANGE`), whereas `STATUS_THEME_MAP` in `mobile/src/utils/theme.ts` only mapped Title Case keys. Added `UPPERCASE_STATUS_ALIASES` so every `StatusBadge` renders its proper semantic color and human-readable label.
2. **Notification Recipient ID Extraction**: In `server/src/services/enquiry.service.js`, `populateEnquiryDoc()` populated `existing.buyer` / `existing.seller` before `recordNotification()`. Updated `respondToEnquiry` and `cancelEnquiry` to extract raw ObjectIds (`_id`) prior to recording notifications.
3. **Unused Dev Files Removed**: Deleted unused `mobile/src/components/ui/PlaceholderFeatureCard.tsx` and `mobile/src/data/mockMarketplace.ts`, and removed the stale export from `mobile/src/components/index.ts`.

---

## 4. Security & Performance Audit Summary

- **Security**:
  - Passwords hashed with `bcryptjs` (salt rounds: 12); password hashes, `tokenVersion`, and `passwordChangedAt` excluded from `toJSON` and serializers.
  - JWTs signed with `HS256`, `issuer`, `audience`, and `tokenVersion` revocation on password change; stored in `expo-secure-store` on mobile.
  - Auth endpoints protected by `express-rate-limit`; `helmet` headers enabled; JSON payload limit enforced (`1mb`).
  - All Zod validators use `.strict()` to block mass assignment; `escapeRegex()` prevents ReDoS/injection in search queries; magic-byte inspection (`FF D8 FF`, `89 50 4E 47`, `RIFF....WEBP`) prevents spoofed file uploads.
  - Contact privacy (`showEmail`, `showPhone`) enforced server-side in `serializePublicUser`.
- **Performance**:
  - `FlatList` virtualization with `React.memo(ProductCard)` and `PAGE_LIMIT = 12` on Explore.
  - `350ms` search debouncing + `requestSeqRef` sequence guard to discard stale search responses.
  - Client-side image resizing (`max 1440px`, JPEG `0.78` quality) before multipart upload.
  - MongoDB compound indexes on `Listing`, `Favorite`, `Enquiry`, and `Notification` (including partial unique index on `PENDING` enquiries and sparse unique `eventKey` on notifications).
  - `FavoritesContext` uses an in-memory `Set` for $O(1)$ heart lookups and `pendingIdsRef` locking against rapid duplicate taps.

---

## 5. Remaining / Unverified Items (Physical Android Device Checklist)

Because no physical Android device is attached to this environment, the following end-to-end device checks remain **unverified** and must be tested manually on your Android phone with Expo Go:

- [ ] **Auth & Session**: Register/login, close and reopen Expo Go to confirm `SecureStore` session restoration, and test password change.
- [ ] **Camera & Gallery Uploads**: Deny camera/gallery permissions once to verify Settings prompt, grant permissions, capture a photo, pick multiple photos, reorder/set cover, and confirm live Cloudinary URLs load.
- [ ] **Create, Edit & Manage Listings**: Publish `For Sale`, `Free`, and `Exchange` items, test **Resume Draft**, test **Edit** + hardware Back unsaved-changes dialog, and test **Deactivate / Reserve / Mark Sold / Delete**.
- [ ] **Discovery & Haptics**: Scroll Explore grid, test debounced search + Recent Searches chips, apply Min/Max Price filters, and verify subtle haptics on favorite toggles.
- [ ] **Two-Account Live Flow**: Use two accounts to submit an Offer, Accept (confirming `RESERVED` state), receive in-app notifications, tap notification deep-links, and test Seller Profile email/phone linking.

---

## 6. Production Readiness Assessment

**Verdict: Ready for Staging / Demo & Final Physical-Device Sign-off.**  
All backend automated checks (**62/62** tests, `0` lint errors, `0` server vulnerabilities) and mobile static checks (`0` TypeScript errors, `0` ESLint errors) pass. Once you complete the physical Android checklist above against your live MongoDB Atlas + Cloudinary environment, the application is ready for submission and portfolio showcase.
