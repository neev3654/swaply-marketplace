# Swaply — Student Marketplace

A full-stack React Native mobile marketplace where students can buy, sell, exchange, and give away second-hand items like textbooks, electronics, furniture, stationery, and more.

## Tech Stack

### Frontend
- React Native with Expo (SDK 58)
- Expo Router (file-based routing with `(auth)` and `(app)` protected groups)
- TypeScript
- Context API & React Hooks (`AuthContext`, `useAuth`)
- Expo SecureStore (JWT session persistence)
- Axios (Bearer token & `401` interceptors)

### Backend
- Node.js with Express.js (v5)
- MongoDB Atlas with Mongoose
- Zod (request validation)
- JWT Authentication (`jsonwebtoken`) & Password Hashing (`bcryptjs`)
- Helmet, CORS & Express Rate Limit (security headers, origin control, auth throttling)
- Cloudinary (image uploads, planned)
- REST API (`/api/v1`)

## Project Structure

```
swaply-marketplace/
├── mobile/                  # React Native Expo app
│   ├── app/                 # Expo Router routes ((auth), (app)/(tabs), detail stacks)
│   └── src/                 # Reusable UI/marketplace components, constants, contexts, services, types, utils
├── server/                  # Express.js REST API
│   ├── src/
│   │   ├── config/          # Environment validation & MongoDB connection
│   │   ├── constants/       # HTTP status codes & marketplace enums
│   │   ├── controllers/     # Route controllers
│   │   ├── middleware/      # Validation, 404, centralized error handler
│   │   ├── models/          # Mongoose schemas
│   │   ├── routes/          # Versioned /api/v1 routes
│   │   ├── services/        # Business logic services
│   │   ├── utils/           # ApiError, response, asyncHandler, pagination, ObjectId
│   │   ├── validators/      # Zod request validation schemas
│   │   ├── app.js           # Express application setup
│   │   └── server.js        # DB bootstrap, HTTP server & graceful shutdown
│   └── tests/               # Node test runner & Supertest API tests
├── README.md
├── PROJECT_PROGRESS.md
└── .gitignore
```

## Getting Started

### Prerequisites
- Node.js 20+ and npm 10+
- MongoDB Atlas cluster with a database user and Network Access IP allowlist configured
- Cloudinary account
- Expo Go app (on your Android device)

### Backend Setup

1. Install dependencies and create your local environment file:

```bash
cd server
npm install
cp .env.example .env
```

2. Configure `server/.env`:
   - `PORT`: Backend server port (default `5000`)
   - `NODE_ENV`: `development` or `production`
   - `CORS_ORIGIN`: `*` for local development, or comma-separated allowed origins in production
   - `JSON_BODY_LIMIT`: Request payload limit (default `1mb`)
   - `MONGODB_URI`: Your MongoDB Atlas connection string (`mongodb+srv://...`)
   - `JWT_SECRET`: A strong random secret (at least 32 characters; generate one locally with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`)
   - `JWT_EXPIRES_IN`: Token lifetime (default `7d`)
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`: From your Cloudinary Dashboard

3. Start and verify the backend:

```bash
# Development server (auto-reload with nodemon)
npm run dev

# Production server
npm start

# Run automated tests
npm test

# Run ESLint checks
npm run lint
```

### API Conventions

- **Base URL**: `/api/v1`
- **Health & Readiness**: `GET /api/v1/health` returns `200 OK` only when MongoDB is connected (`503 Service Unavailable` when disconnected).
- **Authentication Endpoints**:
  - `POST /api/v1/auth/register` — Register a student account and receive a signed JWT
  - `POST /api/v1/auth/login` — Authenticate and receive a signed JWT (rate-limited)
  - `GET /api/v1/auth/me` — Fetch the authenticated user's profile (`Authorization: Bearer <token>`)
  - `PATCH /api/v1/auth/me` — Update permitted profile fields and contact preferences
  - `PATCH /api/v1/auth/password` — Verify current password, update password, and invalidate older JWT sessions
- **Listing Endpoints**:
  - `POST /api/v1/listings` — Create a new listing (`SALE`, `FREE`, or `EXCHANGE`; prices stored as integer paise)
  - `GET /api/v1/listings` — Paginated marketplace discovery (excludes sold, inactive, and soft-deleted listings)
  - `GET /api/v1/listings/mine` — Paginated list of the authenticated user's non-deleted listings
  - `GET /api/v1/listings/:id` — Fetch a listing (inactive listings visible only to their owner)
  - `PATCH /api/v1/listings/:id` — Update an owner's non-sold listing
  - `DELETE /api/v1/listings/:id` — Soft-delete/archive an owner's listing
  - `PATCH /api/v1/listings/:id/status` — Transition listing status (`AVAILABLE` ↔ `RESERVED` → `SOLD`)
  - `PATCH /api/v1/listings/:id/visibility` — Activate or deactivate a listing (`isActive`)
  - `GET /api/v1/listings/:id/similar` — Recommend similar active listings
- **Seller Profile Endpoints**:
  - `GET /api/v1/users/:id` — Public seller profile, permitted contact info, and aggregate stats
  - `GET /api/v1/users/:id/listings` — Paginated active listings owned by the seller
- **Favorites Endpoints**:
  - `GET /api/v1/favorites` — Paginated saved listings for the authenticated user (with privacy-safe unavailable state)
  - `POST /api/v1/favorites/:listingId` — Idempotently save an active listing
  - `DELETE /api/v1/favorites/:listingId` — Idempotently remove a saved listing
- **Enquiry & Reservation Endpoints**:
  - `POST /api/v1/enquiries` — Submit `GENERAL`, `OFFER`, `FREE_REQUEST`, or `EXCHANGE_PROPOSAL` on an `AVAILABLE` listing
  - `GET /api/v1/enquiries/sent` & `GET /api/v1/enquiries/received` — Paginated enquiry histories with `status` & `enquiryType` filters
  - `GET /api/v1/enquiries/:id` — Private enquiry details (buyer or seller only)
  - `PATCH /api/v1/enquiries/:id/respond` — Seller `ACCEPT` / `REJECT` (`ACCEPT` on transactional types atomically reserves the listing; `GENERAL` does not reserve)
  - `PATCH /api/v1/enquiries/:id/cancel` — Buyer cancels `PENDING` or `ACCEPTED` transactional enquiry (releasing `RESERVED` listing back to `AVAILABLE`)
- **Dashboard & Notification Endpoints**:
  - `GET /api/v1/dashboard/stats` — Authenticated user's listing, enquiry, offer, and saved-item counts
  - `GET /api/v1/notifications`, `GET /api/v1/notifications/unread-count`, `PATCH /api/v1/notifications/:id/read`, `PATCH /api/v1/notifications/read-all` — Paginated in-app notifications and read-state management
- **Consistent JSON Envelope**:
  - Success: `{ "success": true, "message": "...", "data": ..., "meta": ... }`
  - Error: `{ "success": false, "message": "...", "errors": [{ "field": "...", "message": "..." }] }`
- **Security**: `helmet` headers, auth rate limiting, explicit request payload limits, Zod strict validation, and sanitized production errors (no stack traces in production).

### Frontend Setup

```bash
cd mobile
npm install
cp .env.example .env
# Set EXPO_PUBLIC_API_URL to your backend URL
npx expo start

# Type-check and lint
npm run typecheck
npm run lint
```

### Physical Device Testing

1. Connect your phone and laptop to the same Wi-Fi network.
2. Set `EXPO_PUBLIC_API_URL` in `mobile/.env` to your laptop's local IP (e.g., `http://192.168.1.100:5000`).
3. Ensure your backend server is running (`cd server && npm run dev`) and connected to MongoDB Atlas.
4. Run `npx expo start` in `mobile/` and scan the QR code with Expo Go.

## License

This project is part of a university submission and professional portfolio.
