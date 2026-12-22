# StayScape — Full-Stack Airbnb Clone

**Student:** AABISH (SapphireIQ Internship) | **Domain:** Full Stack
- **Live Website:** https://stayscape-frontend-psi.vercel.app
- **Frontend Deployment:** Vercel
- **Backend API:** https://airbnb-clone-lilac-seven.vercel.app
- **GitHub Repository:** https://github.com/Aabish211/airbnb-clone

## 1. Overview
StayScape is a full-stack accommodation booking platform where travelers can search, filter, inspect on an interactive map, book stays with real-time conflict protection, complete a simulated demo checkout, and publish photo-backed reviews. Property hosts can manage listings, upload photos, approve booking requests, and monitor revenue from a dedicated Host Studio.

## 2. Tech stack
- **Frontend (`client/`):** React `18.3.1`, Vite `7.3.8`, Tailwind CSS `3.4.19`, React Router DOM `7.18.8`, Axios `1.22.0`, Lucide React `0.469.0`, React DatePicker `7.6.0`, Leaflet `1.9.4` + React Leaflet `4.2.1` (CARTO Voyager raster tiles)
- **Backend (`server/`):** Node.js (`>=20.19.0`), Express `4.22.3`, Mongoose `9.13.6` (`mongodb` `7.9.1`), JSON Web Tokens (`jsonwebtoken` `9.0.3`), `bcryptjs` `2.4.3`, Multer `2.5.0`, Cloudinary `2.12.0` (configurable), Helmet `8.3.1`, CORS `2.8.6`, Express Rate Limit `7.5.1`
- **Database & Testing:** MongoDB (MongoDB Atlas / local `mongod`, with `mongodb-memory-server` `12.1.0` for isolated tests and optional dev mode), Node.js test runner (`node --test`) + Supertest `7.3.2`, ESLint `9.39.5`

## 3. Features
- [x] JWT authentication & role-based access control (`guest`, `host`, `admin`) with `bcryptjs` password hashing and persistent sessions
- [x] Full listing CRUD for hosts (`Host Studio`) with sequential image upload (`<= 4 MB` per image, Cloudinary mandatory on Vercel; local `/uploads` fallback in local dev)
- [x] Destination search, category filter bar, price range, guest count, amenities, sorting, pagination, and popular destinations aggregation
- [x] Interactive Leaflet map with CARTO Voyager basemap tiles, price-pill markers, popups, and approximate neighborhood circle
- [x] Conflict-free booking engine with UTC date normalization, overlapping reservation checks, and atomic per-listing concurrency lock
- [x] Simulated Demo Checkout (`Credit/Debit Card (Simulation)` and `UPI (Simulation)`) with transaction IDs, failure/retry simulation, and duplicate-payment prevention
- [x] Completed-stay review & rating system with 1–5 star ratings, sanitized text, multi-image galleries, edit/delete ownership guards, and automatic average rating recalculation
- [x] Guest Dashboard for upcoming trips, cancellations, completed stays, review management, and profile updates
- [x] Development-only booking completion simulator (`PATCH /api/bookings/:id/dev-complete`, disabled in production)

## 4. Screenshots

### Home & Mobile Discovery
| Desktop Home | Mobile Explore View |
| :---: | :---: |
| ![Home](screenshots/home.png) | ![Mobile Explore](screenshots/home-mobile.png) |

### Explore Map & Property Detail
| Explore Listings & CARTO Map | Property Detail & Booking Widget |
| :---: | :---: |
| ![Explore](screenshots/explore.png) | ![Listing Detail](screenshots/listing.png) |

### Guest Trips Receipt & Host Studio
| Guest Trips & Paid Transaction (`MOCK-TXN`) | Host Studio Dashboard |
| :---: | :---: |
| ![Guest Trips Payment Receipt](screenshots/checkout.png) | ![Host Studio Dashboard](screenshots/dashboard.png) |

## 5. Getting started

### Prerequisites
- Node.js `>= 20.19.0` and npm (enforced by `server/package.json` for Mongoose 9 / MongoDB 7 and `client/package.json` `>= 20.0.0` for React Router DOM 7)
- MongoDB Atlas connection URI (or local MongoDB; for zero-install local evaluation you can set `USE_MEMORY_DB=true` in `server/.env`)

### 1. Clone and install dependencies
```bash
git clone https://github.com/Aabish211/airbnb-clone.git
cd airbnb-clone

cd server
npm ci

cd ../client
npm ci
```

### 2. Configure MongoDB Atlas (Persistent Database)
1. Sign in to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) and create a free **M0** cluster.
2. Under **Database Access**, create a database user with **Read and write to any database** permissions and save the username and password.
3. Under **Network Access**, add your current IP address (or `0.0.0.0/0` for Vercel serverless / cloud deployment).
4. Click **Connect → Drivers** and copy your SRV connection string, specifying the `/stayscape` database name:
   ```text
   mongodb+srv://<username>:<password>@<cluster-url>/stayscape?retryWrites=true&w=majority&appName=StayScape
   ```
5. If your password contains special characters (`@`, `:`, `/`, `?`, `#`), URL-encode them (e.g., `@` → `%40`).

### 3. Configure environment variables
Copy the example files and fill in your values:
```bash
# In server/
cp .env.example .env

# In client/
cp .env.example .env
```
In `server/.env`, set:
- `MONGO_URI` to your MongoDB Atlas SRV string.
- `USE_MEMORY_DB=false` so accounts, listings, bookings, payments, and reviews persist across server restarts.
- `JWT_SECRET` to a random string of at least 32 characters.

### 4. Seed sample properties & demo accounts (Run once for Atlas)
```bash
cd server
npm run seed
```
*(Demo accounts created by the seed script: `guest@stayscape.dev` / `Password123!` and `host@stayscape.dev` / `Password123!`. When `USE_MEMORY_DB=true` in local dev, `server/src/server.js` seeds automatically on startup, but registered data resets on restart.)*

### 5. Run server and client independently
```bash
# Terminal 1 — Backend API (http://localhost:5000)
cd server
npm run dev

# Terminal 2 — React Frontend (http://localhost:5173)
cd client
npm run dev
```

*(Note: Local development runs a persistent Express server and supports `USE_MEMORY_DB=true`; production deployments on Vercel require MongoDB Atlas and Cloudinary.)*

## 6. Environment variables

### Server (`server/.env.example`)
| Name | What it is |
| --- | --- |
| `PORT` | Express server port (default `5000`) |
| `NODE_ENV` | Runtime environment (`development` or `production`) |
| `MONGO_URI` | MongoDB Atlas or local MongoDB connection string |
| `USE_MEMORY_DB` | Set to `true` only for local dev without a MongoDB daemon (ignored in production) |
| `JWT_SECRET` | Secret key used to sign and verify JWT tokens (required in production) |
| `JWT_EXPIRES_IN` | Token expiration duration (e.g. `7d`) |
| `CLIENT_URL` | Allowed frontend origin(s) for CORS, comma-separated (required in production; wildcard `*` and localhost-only origins are blocked) |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name for image uploads (**mandatory on Vercel**; optional in local dev) |
| `CLOUDINARY_API_KEY` | Cloudinary API key (**mandatory on Vercel**; optional in local dev) |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret (**mandatory on Vercel**; optional in local dev) |

### Client (`client/.env.example`)
| Name | What it is |
| --- | --- |
| `VITE_API_URL` | Base URL of the Express API ending in `/api` (required for production builds; defaults to `/api` Vite proxy in local dev) |
| `VITE_CARTO_API_KEY` | Optional public browser CARTO Basemaps API key for Leaflet Voyager raster tiles (fallback warning shown if omitted) |

## 7. Deployment (Dual-Vercel Architecture)

StayScape deploys as **two separate Vercel projects** from the same GitHub repository (`server/` for the Express serverless API and `client/` for the React + Vite frontend), backed by **MongoDB Atlas** and **Cloudinary**.

### Live Deployment URLs
- **Frontend URL:** https://stayscape-frontend-psi.vercel.app
- **Backend API URL:** https://airbnb-clone-lilac-seven.vercel.app
- **Backend Health Check URL:** https://airbnb-clone-lilac-seven.vercel.app/api/health

### 1. Backend on Vercel (`server/vercel.json` & `server/api/index.js`)
- **Root Directory:** `server`
- **Framework Preset:** Other / Node.js (`"type": "module"`, Node.js `>= 20.19.0`)
- **Install / Build:** Default `npm ci` (no custom build step required)
- **Serverless Entry Point:** [`server/api/index.js`](server/api/index.js) validates production/Vercel env vars, reuses a cached `globalThis` Mongoose connection across warm invocations, and delegates to the cached Express `createApp()` instance without calling `app.listen()`.
- **Routing (`server/vercel.json`):** Rewrites `/(.*)` to `/api/index.js`, preserving every `/api/*` endpoint path (`/api/health`, `/api/auth/*`, `/api/listings/*`, `/api/bookings/*`, `/api/payments/*`, `/api/reviews/*`, `/api/uploads/*`).
- **Required Backend Environment Variable Names:**
  - `NODE_ENV` (`production`)
  - `MONGO_URI` (MongoDB Atlas SRV connection string; Network Access must allow Vercel egress such as `0.0.0.0/0`)
  - `JWT_SECRET` (random secret of at least 16 characters; 32+ recommended)
  - `JWT_EXPIRES_IN` (optional, defaults to `7d`)
  - `CLIENT_URL` (exact `https://` origin of the deployed Vercel frontend, no trailing slash; comma-separated if supporting multiple origins — wildcard `*` and localhost-only values are rejected in production)
  - `CLOUDINARY_CLOUD_NAME` (**mandatory on Vercel**)
  - `CLOUDINARY_API_KEY` (**mandatory on Vercel**)
  - `CLOUDINARY_API_SECRET` (**mandatory on Vercel**)
- **Image Upload Limits & Behavior on Vercel:** Local disk fallback (`/uploads`) is disabled when `VERCEL=1` because serverless deployment bundles are read-only; if Cloudinary credentials are missing, `POST /api/uploads/images` fails safely with HTTP `503`. To stay within Vercel's `4.5 MB` serverless request-body limit, the backend enforces `4 MB` per image and `4.4 MB` (`4,400,000` bytes) total per request (across both `Content-Length` and chunked multipart streams), while the frontend uploads selected photos sequentially (one image per HTTP request, retaining partial successes if a later image fails).

### 2. Frontend on Vercel (`client/vercel.json`)
- **Root Directory:** `client`
- **Framework Preset:** Vite (Node.js `>= 20.0.0`)
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Frontend Environment Variables:**
  - `VITE_API_URL` (**required**): Deployed Vercel backend URL **ending in `/api`** (e.g., `https://<backend-project>.vercel.app/api`). Production builds fail intentionally if `VITE_API_URL` is missing.
  - `VITE_CARTO_API_KEY` (**optional**): Public browser CARTO basemap key for Leaflet Voyager tiles (restrict by HTTP referrer/domain in CARTO when configured; if omitted, maps remain functional and display a non-blocking basemap warning banner).
- **SPA Routing & Security Headers:** `client/vercel.json` excludes `/api` paths from the React Router SPA fallback rewrite and applies `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `X-Frame-Options: DENY`.

### 3. Post-Deployment Health Check & Smoke Tests
1. **Update `CLIENT_URL` on Backend:** Once the frontend Vercel URL is assigned, set `CLIENT_URL` on the backend Vercel project to that exact `https://` origin and redeploy the backend.
2. **Backend Health Check:** Request `GET https://<backend-project>.vercel.app/api/health` and confirm HTTP `200` with `"status": "healthy"` and `"database": "connected"`.
3. **Live Smoke Tests:**
   - Open `/explore` and verify listings load from Atlas without browser CORS errors.
   - Register/log in as a demo or newly registered user and verify `/bookings` / dashboard session persistence.
   - Create/test a booking + simulated checkout flow.
   - Upload an image (`<= 4 MB`) in Host Studio or a review and confirm a `https://res.cloudinary.com/...` image URL is returned and renders.

### Alternative Backend Hosting: Render (`render.yaml`)
Render configuration remains included in [`render.yaml`](render.yaml) as an alternative long-lived Node host (`rootDir: server`, `buildCommand: npm ci`, `startCommand: npm start`, `healthCheckPath: /api/health`, `PORT=10000`, `JWT_EXPIRES_IN=7d`). When deploying to Render instead of Vercel, configure `MONGO_URI` and `CLIENT_URL` (`JWT_SECRET` uses `generateValue: true`), and optionally configure `CLOUDINARY_*` (otherwise Render falls back to ephemeral local `server/uploads/` disk storage). Note: free Render tiers sleep when idle (~30–60s cold start).

## 8. API reference
Full Postman collection: [`server/postman_collection.json`](server/postman_collection.json)

| Method | Route | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | No | Service and database health check |
| `POST` | `/api/auth/register` | No | Register a guest or host account |
| `POST` | `/api/auth/login` | No | Authenticate user and return JWT |
| `POST` | `/api/auth/logout` | No | Stateless logout confirmation |
| `GET` | `/api/auth/me` | Yes | Return authenticated user profile |
| `POST` | `/api/auth/become-host` | Yes | Upgrade a guest account to host |
| `GET` | `/api/users/profile` | Yes | Fetch current user's profile |
| `PUT` | `/api/users/profile` | Yes | Update current user's profile |
| `GET` | `/api/users` | Admin | List all users |
| `GET` | `/api/listings/meta` | No | Property types, amenities, and popular destinations |
| `GET` | `/api/listings` | No | Search, filter, sort, and paginate listings |
| `GET` | `/api/listings/:id` | No | Get detailed property listing |
| `GET` | `/api/listings/my-listings` | Host/Admin | List host's properties with booking/revenue stats |
| `POST` | `/api/listings` | Host/Admin | Create a new property listing |
| `PUT` | `/api/listings/:id` | Owner/Admin | Update an existing property listing |
| `DELETE` | `/api/listings/:id` | Owner/Admin | Delete listing (blocked if active future bookings exist) |
| `GET` | `/api/bookings/availability/:listingId` | No | Check date availability, price, and booked intervals |
| `POST` | `/api/bookings` | Yes | Create booking with overlap and concurrency lock |
| `GET` | `/api/bookings/my-bookings` | Yes | Get authenticated guest's bookings |
| `GET` | `/api/bookings/host-bookings` | Host/Admin | Get bookings received for host's listings |
| `GET` | `/api/bookings/:id` | Owner/Host | Get single booking details |
| `PATCH` | `/api/bookings/:id/cancel` | Owner/Host | Cancel an eligible booking |
| `PATCH` | `/api/bookings/:id/status` | Host/Admin | Confirm or decline a booking request |
| `PATCH` | `/api/bookings/:id/dev-complete` | Owner/Host (Dev Only) | Shift confirmed booking checkout to past for review testing (403 in production) |
| `POST` | `/api/payments/mock` | Yes | Process simulated card/UPI checkout payment |
| `GET` | `/api/payments/booking/:bookingId` | Owner/Host | List payment attempts for a booking |
| `GET` | `/api/payments/my-payments` | Yes | List authenticated user's mock payments |
| `GET` | `/api/reviews/listing/:listingId` | No | List reviews for a property |
| `GET` | `/api/reviews/eligibility/:listingId` | Yes | Check whether user has an unreviewed completed stay |
| `GET` | `/api/reviews/my-reviews` | Yes | List reviews written by the authenticated user |
| `POST` | `/api/reviews` | Yes | Submit a 1–5 star review with optional image URLs |
| `PUT` | `/api/reviews/:id` | Owner/Admin | Edit rating, comment, or attached images |
| `DELETE` | `/api/reviews/:id` | Owner/Admin | Delete a review and recalculate listing rating |
| `POST` | `/api/uploads/images` | Yes | Upload images sequentially (`<= 4 MB` each; Cloudinary mandatory on Vercel, local fallback in local dev) |

## 9. Tests
```bash
# Run backend API integration tests (uses isolated in-memory MongoDB)
cd server
npm test

# Run ESLint across server and client
cd server && npm run lint
cd client && npm run lint

# Verify client production build (set VITE_API_URL when running in CI/without client/.env)
cd client
npm run build
```

## 10. Known limitations
- **Simulated Payments Only:** Checkout (`POST /api/payments/mock` and `/checkout/:bookingId`) is strictly a demo/simulation and does not integrate Stripe, Razorpay, or real banking APIs.
- **Basemap API Key:** Leaflet CARTO Voyager tiles require a valid `VITE_CARTO_API_KEY` in `client/.env` to render without CARTO watermarks.
- **Image Storage Fallback & Upload Limits:** Image uploads enforce `4 MB` per file (`4.4 MB` per-request streaming cap) for Vercel compatibility. On Vercel (`VERCEL=1`), Cloudinary is mandatory and local `/uploads` disk fallback is disabled; outside Vercel, omitted Cloudinary credentials fall back to local disk under `server/uploads/`.
- **Per-Instance Rate Limiting:** Built-in API rate limiters (`express-rate-limit`) exclude `/api/health` and apply stricter thresholds on `login` (`15`), `register` (`10`), `uploads` (`60`), and `payments/mock` (`20`), but use the default in-memory `MemoryStore`, which tracks counters per Node process and is not shared across separate Vercel serverless instances or preserved across cold starts; a shared external store (e.g., Redis/Upstash) is required for strict distributed enforcement in production.
