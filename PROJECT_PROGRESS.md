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

## Pending Features

### Authentication & User Profiles
- [ ] User registration and login
- [ ] JWT-based persistent authentication
- [ ] Logout
- [ ] Profile management (name, email, college, phone, picture, bio)
- [ ] Contact preferences

### Product Listings
- [ ] Create, read, update, delete listings
- [ ] Multiple image uploads
- [ ] Categories, conditions, listing types
- [ ] Listing statuses (Available, Reserved, Sold)
- [ ] Activate/deactivate listings

### Marketplace Discovery
- [ ] Browse listings
- [ ] Search by title and description
- [ ] Filter by category, price, condition, type
- [ ] Sort (newest, price, relevance)
- [ ] Server-side pagination
- [ ] Product details and similar listings
- [ ] Seller profiles

### Enquiries & Offers
- [ ] Submit structured enquiries
- [ ] Optional offer price and exchange proposals
- [ ] Accept/reject enquiries
- [ ] Enquiry history and status tracking

### Favorites
- [ ] Save/remove listings
- [ ] Favorites list with status handling

### Dashboard
- [ ] Listing counts and statistics
- [ ] Received enquiries and pending offers
- [ ] Listing and enquiry management
