# Swaply — Project Progress

## Completed Features

### Project Initialization & Environment Setup
- [x] Root project structure with `mobile/` and `server/` directories
- [x] Git repository initialized with proper `.gitignore`
- [x] Expo React Native app (SDK 58, TypeScript, Expo Router)
- [x] Express.js backend with health check endpoint
- [x] Frontend-backend connectivity with Axios
- [x] Connection test screen
- [x] Environment configuration with `.env.example` files
- [x] Modular folder structure for frontend and backend

### Backend Foundation & MongoDB Integration
- [x] Centralized environment validation (`src/config/env.js`) for dev, test, and production modes
- [x] Dedicated MongoDB Atlas connection module with Mongoose (`src/config/db.js`)
- [x] Server startup gated on successful DB connection and graceful shutdown (`SIGINT`, `SIGTERM`)
- [x] Readiness-aware health endpoint (`GET /api/v1/health` returns `200` when connected, `503` when disconnected)
- [x] Standardized JSON response helpers (`sendSuccess`, `sendError`) and `ApiError` class
- [x] Centralized error-handling middleware (handles 404s, malformed JSON, payload limits, Zod errors, Mongoose `ValidationError` / `CastError` / duplicate keys, and hides stack traces in production)
- [x] Reusable backend utilities (`asyncHandler`, pagination helpers, strict `ObjectId` validation)
- [x] Zod request validation middleware (`validate`, `validateObjectId`) compatible with Express 5
- [x] Security hardening with `helmet`, configurable CORS allowlist, and `1mb` JSON payload limits
- [x] Backend ESLint configuration and automated test suite (`node --test` + `supertest`)

### Authentication & User Management Backend
- [x] Mongoose `User` model (`name`, normalized unique `email`, `bcryptjs` hashed `password`, `college`, optional `phone`, `profilePicture`, `bio`, `contactPreferences`, `tokenVersion`, `passwordChangedAt`, timestamps)
- [x] Privacy-aware user serializers (`serializePrivateUser`, `serializePublicUser`) gating public email/phone behind `contactPreferences`
- [x] User registration (`POST /api/v1/auth/register`) with Zod validation, password policy, duplicate protection, and JWT issuance
- [x] User login (`POST /api/v1/auth/login`) with generic invalid-credential errors and brute-force rate limiting
- [x] Reusable JWT authentication middleware (`authenticate`) validating Bearer tokens, expiration, account status, `tokenVersion`, and `passwordChangedAt`
- [x] Authenticated profile & password endpoints (`GET /api/v1/auth/me`, `PATCH /api/v1/auth/me`, `PATCH /api/v1/auth/password`) with mass-assignment protection and prior-session invalidation on password change
- [x] Authentication unit and API test suite (`tests/auth.test.js`)

### Mobile Authentication & Session Management
- [x] Login and Register screens with client/server validation, password visibility toggles, and Android keyboard handling
- [x] Typed `authService` (`register`, `login`, `getMe`, `updateProfile`, `changePassword`, `checkHealth`) and error normalizer (`parseApiError`)
- [x] `AuthContext` & `useAuth` hook managing session restoration, login, registration, logout, and profile refresh
- [x] Persistent JWT storage via `expo-secure-store` (passwords never stored locally)
- [x] Session validation on startup distinguishing expired/invalid tokens (`401`) from temporary network failures (`SessionRecoveryView`)
- [x] Centralized Axios Bearer token injection and deduplicated `401` handling without retry loops
- [x] Expo Router protected route groups (`(auth)` and `(app)`) with anti-flicker loading gate and temporary authenticated home screen
- [x] Mobile ESLint (`eslint-config-expo`) and TypeScript (`tsc --noEmit`) verification

### UI/UX Design System & Application Navigation
- [x] Centralized light-mode design tokens (`Colors`, `Typography`, `Spacing`, `BorderRadius`, `IconSizes`, `Layout`, `Shadows`) and theme utilities (`TextStyles`, `getStatusTheme`, `formatListingPrice`)
- [x] Reusable UI component library (`AppButton`, `AppInput`, `PasswordInput`, `SearchBar`, `ScreenHeader`, `ScreenContainer`, `BannerMessage`, `LoadingState`, `EmptyState`, `ErrorState`, `ConfirmDialog`, `StatusBadge`, `SkeletonBox`, `ProductCardSkeleton`, `SectionHeader`, `BrandLogo`, `PlaceholderFeatureCard`)
- [x] Reusable marketplace components (`CategoryCard`, `ProductCard` with grid/list layouts) backed by isolated development sample data (`src/data/mockMarketplace.ts`)
- [x] Protected 5-tab bottom navigation (`Home`, `Explore`, `Sell`, `Saved`, `Profile`) with Android safe-area inset handling
- [x] Stack placeholder routes for `listings/[id]`, `listings/edit/[id]`, `sellers/[id]`, `dashboard`, `enquiries`, and `notifications`
- [x] Refactored Login and Register screens onto the centralized design system

### Product Listings Backend (Phase 06)
- [x] Mongoose `Listing` model with seller reference, integer-paise pricing (`SALE`, `FREE`, `EXCHANGE`), image metadata schema, soft deletion, status history, and database indexes
- [x] Listing-type-aware Zod validation and merged-state update validation
- [x] Complete REST APIs under `/api/v1/listings` (CRUD, `/mine`, status lifecycle transitions, visibility toggle)
- [x] Strict ownership enforcement, private/inactive visibility protection, and sanitized seller serialization
- [x] Automated listing test suite covering all listing types, transitions, pagination, and authorization (`40/40` backend tests passing)

## Pending Features

### User Profile Management (Frontend - Phase 14)
- [x] Profile viewing with avatar, bio, and live activity summary
- [x] Edit Profile with Cloudinary avatar upload and contact privacy toggles (`showEmail`, `showPhone`, `preferredMethod`)
- [x] Change Password with session token refresh and prior-session invalidation

### Product Listings (Media & Frontend)
- [x] Multiple image uploads (Multer memory storage + magic-byte validation + Cloudinary — Phase 07)
- [x] Reusable mobile `ImageUploader` with Expo ImagePicker, ImageManipulator compression/resize, primary selection, and reordering
- [x] Create, Edit, and My Listings screens with dynamic `SALE` / `FREE` / `EXCHANGE` fields, preview modal, lifecycle actions, and unsaved-changes guard (Phase 08)

### Marketplace Discovery (Phase 09)
- [x] Browse live MongoDB listings on Home and Explore screens
- [x] Debounced search by title and description with stale-response protection
- [x] Filter by category, price range, condition, and listing type (`FilterSortModal`)
- [x] Sort (`newest`, `oldest`, `price_asc`, `price_desc`, `relevance`)
- [x] Server-side pagination and infinite scrolling with `FlatList`
- [x] Product details with swipeable gallery, owner/buyer actions, and similar listings (Phase 10)
- [x] Public seller profiles with privacy-controlled contact options and active listings (Phase 10)

### Enquiries & Offers (Phase 12 Backend)
- [x] `Enquiry` and `Notification` Mongoose models with partial unique index (`PENDING` per buyer/listing/type) and `eventKey` idempotency
- [x] Structured enquiry endpoints (`POST /enquiries`, `GET /sent`, `GET /received`, `GET /:id`, `PATCH /:id/respond`, `PATCH /:id/cancel`)
- [x] Atomic reservation on accepting `OFFER` / `FREE_REQUEST` / `EXCHANGE_PROPOSAL`, reservation release on buyer cancel, and `SOLD` auto-rejection
- [x] Received & Sent Enquiries, Enquiry Details, and EnquiryModal integrated with Product Details (Phase 13)

### Favorites (Phase 11)
- [x] Save/remove listings persisted in MongoDB with unique `(user, listing)` index and minimal snapshot
- [x] Synchronized `FavoritesContext` with optimistic updates, rollback, duplicate-request guard, and logout cleanup
- [x] Saved tab screen handling `AVAILABLE`, `RESERVED`, `SOLD`, `INACTIVE`, and `DELETED` items without leaking private info

### Dashboard & Notifications (Phase 14)
- [x] Real-time seller dashboard statistics (`GET /api/v1/dashboard/stats`) and pending enquiries/listings overview
- [x] In-app notifications (`GET /notifications`, `/unread-count`, `PATCH /:id/read`, `PATCH /read-all`) with foreground refresh and deep navigation

### Optional UX Enhancements (Phase 15 - Enhancement G)
- [x] Recently Viewed products carousel on Home
- [x] Recent Searches history chips on Explore
- [x] Auto-saved Local Listing Drafts on Sell tab
- [x] Subtle Haptic Feedback on favorites, listing publish, and enquiry submission
