# StayScape — Full-Stack Airbnb Clone

**Student:** AABISH (SapphireIQ Internship) | **Domain:** Full Stack
**Live link:** Pending deployment — Vercel (`client/vercel.json`) and Render (`render.yaml`) configurations included; tested locally

## 1. Overview
StayScape is a full-stack accommodation booking platform where travelers can search, filter, inspect on an interactive map, book stays with real-time conflict protection, complete a simulated demo checkout, and publish photo-backed reviews. Property hosts can manage listings, upload photos, approve booking requests, and monitor revenue from a dedicated Host Studio.

## 2. Tech stack
- **Frontend (`client/`):** React `18.3.1`, Vite `7.3.8`, Tailwind CSS `3.4.19`, React Router DOM `7.18.8`, Axios `1.22.0`, Lucide React `0.469.0`, React DatePicker `7.6.0`, Leaflet `1.9.4` + React Leaflet `4.2.1` (CARTO Voyager raster tiles)
- **Backend (`server/`):** Node.js (`>=20.19.0`), Express `4.22.3`, Mongoose `9.13.6` (`mongodb` `7.9.1`), JSON Web Tokens (`jsonwebtoken` `9.0.3`), `bcryptjs` `2.4.3`, Multer `2.5.0`, Cloudinary `2.12.0` (configurable), Helmet `8.3.1`, CORS `2.8.6`, Express Rate Limit `7.5.1`
- **Database & Testing:** MongoDB (MongoDB Atlas / local `mongod`, with `mongodb-memory-server` `12.1.0` for isolated tests and optional dev mode), Node.js test runner (`node --test`) + Supertest `7.3.2`, ESLint `9.39.5`

## 3. Features
- [x] JWT authentication & role-based access control (`guest`, `host`, `admin`) with `bcryptjs` password hashing and persistent sessions
- [x] Full listing CRUD for hosts (`Host Studio`) with multi-image upload (Cloudinary when configured, local `/uploads` fallback otherwise)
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
git clone <your-github-repo-url>
cd airbnb-clone

cd server
npm ci

cd ../client
npm ci
```

### 2. Configure MongoDB Atlas (Persistent Database)
1. Sign in to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) and create a free **M0** cluster.
2. Under **Database Access**, create a database user with **Read and write to any database** permissions and save the username and password.
3. Under **Network Access**, add your current IP address (or `0.0.0.0/0` for Render deployment).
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

*(Note for Render deployment: Free Render web services sleep when idle; please allow 30–60 seconds for the first API response on a cold start.)*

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
| `CLOUDINARY_CLOUD_NAME` | Optional Cloudinary cloud name for image uploads |
| `CLOUDINARY_API_KEY` | Optional Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Optional Cloudinary API secret |

### Client (`client/.env.example`)
| Name | What it is |
| --- | --- |
| `VITE_API_URL` | Base URL of the Express API ending in `/api` (required for production builds; defaults to `/api` Vite proxy in local dev) |
| `VITE_CARTO_API_KEY` | Public browser CARTO Basemaps API key for Leaflet Voyager raster tiles |

## 7. Deployment (Render & Vercel)

### Backend on Render (`render.yaml`)
- **Root Directory:** `server`
- **Build Command:** `npm ci`
- **Start Command:** `npm start`
- **Health Check Path:** `/api/health`
- **Required Environment Variables:**
  - `NODE_ENV=production`
  - `JWT_SECRET` (random string of at least 16 characters; auto-generated when using `render.yaml` `generateValue: true`)
  - `MONGO_URI` (MongoDB Atlas SRV URI with Network Access enabled for Render)
  - `CLIENT_URL` (exact deployed Vercel origin, e.g. `https://your-app.vercel.app`)
- **Optional Cloudinary Variables:** `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`. When set, uploaded images persist in Cloudinary; if omitted, StayScape falls back to local `server/uploads/` disk storage, which is ephemeral on Render across restarts and redeploys.
- **Configured Defaults in `render.yaml`:** `PORT=10000`, `JWT_EXPIRES_IN=7d`.

### Frontend on Vercel (`client/vercel.json`)
- **Root Directory:** `client`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Required Environment Variables:**
  - `VITE_API_URL` pointing to your deployed Render API base URL ending in `/api` (e.g. `https://stayscape-airbnb-api.onrender.com/api`). Production builds (`npm run build`) require `VITE_API_URL` and fail cleanly if it is missing.
  - `VITE_CARTO_API_KEY` for Leaflet CARTO Voyager basemap tiles (restrict this public browser key by HTTP referrer/domain in CARTO).
- **SPA Routing & Security Headers:** `client/vercel.json` excludes `/api` paths from the React Router SPA fallback rewrite and configures `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `X-Frame-Options: DENY`.

### Pairing `CLIENT_URL` (Render) with the Vercel Origin
`CLIENT_URL` on Render must include the exact `https://` origin of your deployed Vercel frontend (no trailing slash, e.g. `https://stayscape.vercel.app`; comma-separate multiple origins if needed). Backend CORS checks incoming `Origin` headers against `CLIENT_URL` and rejects unmatched origins with HTTP `403`, while production startup validation rejects missing `CLIENT_URL`, wildcard `*`, and localhost-only values.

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
| `POST` | `/api/uploads/images` | Yes | Upload up to 8 images (Cloudinary or local fallback) |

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
- **Image Storage Fallback:** If Cloudinary credentials are omitted, uploaded listing and review images are stored on local disk under `server/uploads/` (ephemeral on free-tier cloud hosts unless Cloudinary is configured).
- **Deployment & Browser QA Pending:** Vercel and Render live deployments as well as formal 375px/768px responsive QA across all routes still need to be completed before final portal submission.
