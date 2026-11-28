# AGENTS.md — FarmConnect by AgriQion

> **Proprietary & Confidential — Intellectual Property of AgriQion (All Rights Reserved).**
> Every agent working in this repository must respect AgriQion's IP notices (`LICENSE`, `NOTICE`, `SECURITY.md`) and security standards.

---

## 1. Vision, Goal & Final Product

### Vision
**AgriQion** is building **FarmConnect** to be the single digital operating system for Indian agriculture — bridging farmers, produce buyers, equipment rental owners, agri-input shops, veterinarians, and live agronomic intelligence in one fast, mobile-first, offline-resilient Progressive Web App (PWA).

### Final Product Definition
The finished **FarmConnect** product delivers an end-to-end agricultural ecosystem with **zero fake/mocked data in production**:

1. **Direct Agri-Commerce Marketplace**
   - Farmers publish verified produce listings with multi-image uploads (Cloudinary), location/distance, negotiable pricing, and stock quantities.
   - Buyers browse, filter, wishlist, message sellers in real time (Socket.io), place and track orders (`/orders`), and rate/review sellers (`/profile/:userId`).
2. **Real-Time Market & Weather Intelligence**
   - **Smart Market Finder (`/market-prices`)**: Live mandi prices from **Agmarknet (`data.gov.in`)** with GPS detection and manual district/crop search. Never fabricate prices when upstream data is unavailable.
   - **Farm Weather & Soil Telemetry (`/weather`)**: Live OpenWeatherMap current conditions + 5-day forecast, regional soil/water profiling via Gemini (`/api/agri-intelligence`), dynamic farming advisories, and offline IndexedDB caching.
3. **AI Agronomy Suite**
   - **AI Assistant (`/ai-assistant`)**: Text & voice agricultural advisor powered by Google Gemini (`/api/ai/generate`).
   - **AI Lens (`/ai-lens`)**: Crop disease and pest image diagnosis powered by `/api/ai/analyze-image`.
4. **Farm Operations & Financial Management**
   - **Farm Plan (`/farm-plan`)**, **Profit & Expense Tracker (`/expenses`)**, **Analytics (`/analytics`)**, and **Agri Calculator (`/calculator`)** (plant population, seed rate, fertilizer, irrigation, yield, and land unit conversion).
5. **Rural Services & Community**
   - **Equipment Rentals (`/rentals`)**, **Agri Shops (`/shops`)**, **Veterinary Consultation (`/vet`)**, **Farmer Community (`/community`)**, **Courses (`/courses`)**, and **Events (`/events`)**.
6. **Offline-First & Low-Network Resilience**
   - Installable PWA with IndexedDB caching (`src/lib/offline-data-manager.js`) and offline data packs (`/offline-data`) for low-connectivity rural zones.

---

## 2. Repository & Architecture Overview

- **Active App Root**: `farm-connect/`
- **Frontend**: React 19, Vite 7, React Router 7, Tailwind CSS 4, Lucide Icons, Socket.io Client, Firebase (`src/`)
- **Backend**: Single-service Node.js + Express + Socket.io server (`server.js`, default port `3000`) with MongoDB / Mongoose models (`src/models/`)
- **Key Shared Utilities**:
  - `src/lib/api-config.js`: Centralized `smartFetch(service, params, method)` and `apiFetch(path, options)`. **Always use these** for backend calls — they handle `credentials: 'include'`, automatic `X-CSRF-Token` fetching for mutating requests, `X-Demo-Mode`, and the `VITE_API_URL || 'http://localhost:3000'` base URL.
  - `src/context/auth-context.jsx`: Cookie-based JWT auth (`farmcon_token` httpOnly cookie) + demo-mode support.
  - `src/middleware/security.js`: Request tracking, auth logging, XSS/input sanitization, and production error handling.

---

## 3. What Agents CAN Do

Agents working on this repository are encouraged to:
- **Build & complete features**: Connect remaining frontend pages to real MongoDB models and Express REST endpoints (`server.js` + `src/models/`).
- **Replace mock/static data with real persistence**: Migrate static arrays (`rentals`, `shops`, `vet`, `courses`, `events`, `expenses`, `farm-plan`) to backend APIs or real external data sources.
- **Fix bugs & wire UI**: Eliminate dead buttons, broken routes, missing form handlers, stale React closures, and API/schema mismatches.
- **Improve UX & mobile/PWA quality**: Enhance responsiveness, accessibility, loading/error states, and offline caching.
- **Add validation & tests**: Add `express-validator` schemas on new routes and automated frontend/backend tests.
- **Run verification before finishing**:
  ```bash
  node --check server.js
  npm run build
  ```

---

## 4. Rules & Guardrails (What Agents MUST NOT Do)

1. **No Fabricated Live Data**: Never generate fake/random mandi prices, fake weather readings, or fake AI diagnoses as if they were real data. If an API key is missing or upstream fails, show an honest, actionable unavailable state.
2. **Never Weaken Security**: Do not disable or bypass `helmet`, `csurf` CSRF protection, `express-rate-limit`, `express-mongo-sanitize`, `hpp`, `sanitizeInputs`, `authenticateToken`, or `requireRole`. Every mutating frontend call (`POST`, `PUT`, `PATCH`, `DELETE`) must send `X-CSRF-Token` (use `apiFetch` / `smartFetch`).
3. **Never Commit Secrets**: Never commit `.env`, API keys, JWT secrets, or credentials. Document new env vars in `.env.example` only.
4. **Preserve AgriQion IP & Verification**: Do not remove or downgrade `LICENSE` (Proprietary — All Rights Reserved), `NOTICE`, `SECURITY.md`, `"license": "UNLICENSED"` in `package.json`, or the verification code (`AKWKBF`) in `README.md`.
5. **Windows Path Compatibility**: This workspace path contains `&` (`startup- the website of sell & buy`). Keep `package.json` scripts invoking `node ./node_modules/...` directly rather than `.bin/*.cmd` shims.
6. **Git Branch Discipline**:
   - Remote `farmconnect` (`https://github.com/MSN-2007/farmconnect.git`): **`main` is the active branch; `master` is a backup branch — do not overwrite or force-push `master` unless explicitly asked.**
   - Remote `origin` (`https://github.com/MSN-2007/farm_connect.git`): active branch is `master`.

---

## 5. Development Commands

Run inside `farm-connect/`:
- `npm run dev` — Start Vite frontend dev server (supports `-- --port 3030`)
- `npm run server` — Start Express + Socket.io backend (`server.js`, port `3000`)
- `npm run dev:full` — Run frontend and backend concurrently
- `npm run build` — Production Vite build (must pass with zero errors)
- `npm run lint` — Run ESLint
- `node --check server.js` — Verify backend syntax

---

## 6. Remaining Product Roadmap (Priority Order)

Use this checklist when picking up the next task toward the final product:

1. **Live Mandi Data Configuration**: Configure `DATA_GOV_IN_API_KEY` and `AGMARKNET_RESOURCE_ID` in `.env` and verify `/api/market` responses across major crops and districts.
2. **End-to-End Commerce Flows**:
   - Add "Place Order" modal on `/buy-sell` calling `POST /api/orders` (connected to `/orders`).
   - Add "Chat with Seller" action on `/buy-sell` calling `POST /api/conversations` and navigating to `/messages`.
   - Build the "Buy Requests" tab on `/buy-sell` backed by MongoDB.
3. **Community Engagement**: Add comments model/endpoints (`POST /api/posts/:id/comments`) and wire up inline comments on `/community`.
4. **Backend Persistence for Rural Services**:
   - Move `rentals.jsx`, `shops.jsx`, `vet.jsx` (appointments + prescriptions), `courses.jsx`, `events.jsx`, `expenses.jsx`, and `farm-plan.jsx` from static/localStorage data to MongoDB models + Express routes.
   - Replace fake/simulated report analysis in `analytics.jsx` and simulated downloads in `offline-data-packs.jsx` with real backend/AI endpoints.
5. **Production Readiness**:
   - Remove or gate `/test` (`src/pages/test.jsx`) and reconcile `developer-dashboard.jsx` with real admin APIs.
   - Replace placeholder hotline in `src/components/help-widget.jsx` with real AgriQion support details.
   - Add automated API & UI smoke tests before release.
