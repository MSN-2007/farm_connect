# AGENTS.md — FarmConnect by AgriQion

> **Current Release Stage: ALPHA (`v1.0.0-alpha.1`)** — Next milestone is pushing the **first stable `v1.0.0`** release once Kisan AI Assistant and Kisan AI Lens pass final testing.
>
> **Proprietary & Confidential — Intellectual Property of AgriQion (All Rights Reserved).**
> Every agent working in this repository must respect AgriQion's IP notices (`LICENSE`, `NOTICE`, `SECURITY.md`) and security standards.

---

## 1. Vision, Goal & Final Product

### Vision
**AgriQion** is building **FarmConnect** to be the single digital operating system for Indian agriculture — bridging farmers, produce buyers, real local agri-shops, equipment rental owners, veterinarians, and live agronomic intelligence in one fast, mobile-first, offline-resilient Progressive Web App (PWA).

### Final Product Definition
The finished **FarmConnect** product delivers an end-to-end agricultural ecosystem with **zero fake/mocked data in production**:

1. **Direct Agri-Commerce Marketplace (`/buy-sell`, `/orders`, `/messages`, `/wishlist`, `/profile`)**
   - Farmers publish verified produce listings with multi-image uploads (Cloudinary), location/distance, negotiable pricing, and stock quantities.
   - Buyers browse, filter, wishlist, chat with sellers in real time (`POST /api/conversations` + Socket.io), place & track orders (`POST /api/orders`), and rate/review sellers (`/profile/:userId`).
2. **Real-Time Weather, Soil & Market Intelligence (`/weather`, `/market-prices`, `/shops`)**
   - **Farm Weather & Soil Telemetry (`/weather`)**: Live **Open-Meteo** data (no API key required) — real temperature, sunrise/sunset, wind vector, solar radiation & UV, US AQI & PM2.5, topsoil moisture & temperature, evapotranspiration (`ET₀`), interactive **24h / 7d / 14d** SVG charts, dynamic farming advisories, and offline `localStorage` caching.
   - **Live Agriculture Shops (`/shops`)**: Real nearby seeds, fertilizers, pesticides, and equipment stores from **OpenStreetMap (Overpass + Nominatim)** merged with the **AgriQion MongoDB Shop Directory** (`GET/POST /api/shops`, `src/models/Shop.js`), with GPS + city search, `10/25/50 km` radius, and Google Maps directions.
   - **Smart Market Finder (`/market-prices`)**: Live mandi prices from **Agmarknet (`data.gov.in`)** with GPS detection and manual district/crop search. Never fabricate prices when upstream data is unavailable.
3. **AI Agronomy Suite (`/ai-assistant`, `/ai-lens`)**
   - **Kisan AI Pro (`/ai-assistant`)**: Multi-turn text & voice agricultural advisor powered by **Google Gemini** (`gemini-2.5-flash` -> `gemini-2.0-flash` -> `gemini-2.0-flash-lite` fallback via `/api/ai/generate`), with offline knowledge fallback.
   - **Kisan AI Lens (`/ai-lens`)**: Multimodal plant disease & pest photo diagnosis (`/api/ai/analyze-image`, supports `JPG/PNG/WebP`) with structured treatment/prevention cards and persistent scan history.
4. **Farm Operations & Calculators (`/farm-plan`, `/expenses`, `/analytics`, `/calculator`)**
   - Farm planner, persistent Profit & Expense tracker (expenses + revenue), farm analytics, and 5 precision farming calculators (**Plant Population**, **Seed Rate**, **Fertilizer**, **Irrigation**, **Yield Estimate** — Unit Converter intentionally removed).
5. **Rural Services & Community (`/community`, `/rentals`, `/courses`, `/events`, `/vet`)**
   - Community feed with likes, shares, and inline comments (`POST /api/posts/:id/comments`), equipment rentals, courses, events, and veterinary consultation.
6. **Offline-First & Low-Network Resilience**
   - Production-only Service Worker (`public/sw.js`, auto-unregistered in dev so Vite HMR is never broken), React Router `RouteErrorFallback`, and IndexedDB/`localStorage` caching.

---

## 2. Repository & Architecture Overview

- **Active App Root**: `farm-connect/`
- **Frontend**: React 19, Vite 7, React Router 7, Tailwind CSS 4, Lucide Icons, Socket.io Client, Firebase (`src/`)
- **Backend**: Single-service Node.js + Express + Socket.io server (`server.js`, default port `3000`) with MongoDB / Mongoose models (`src/models/`)
- **Key Shared Utilities**:
  - `src/lib/api-config.js`: Centralized `smartFetch(service, params, method)` and `apiFetch(path, options)`. **Always use these** for backend calls — they handle `credentials: 'include'`, automatic `X-CSRF-Token` fetching for mutating requests, `X-Demo-Mode`, and `VITE_API_URL || 'http://localhost:3000'`.
  - `src/lib/ai-gateway.js`: Frontend gateway for `/api/ai/generate` (passes multi-turn `history`).
  - `src/context/auth-context.jsx`: Cookie-based JWT auth (`farmcon_token` httpOnly cookie) + valid 24-hex ObjectId demo-mode support.
  - `src/middleware/security.js`: Request tracking, auth logging, XSS/input sanitization, and production error handling.

---

## 3. Workflow Routing (`gstack`) & What Agents CAN Do

Use **`gstack`** (`C:\Users\sumiy\.agents\skills\gstack\SKILL.md`) to route every request to the role that owns it before acting:
- **Planning / Architecture**: `planning` or `review-plan`
- **Production Bug Review**: `code-review`
- **Testing / QA**: `qa`
- **Visual Design / Design Review**: `design-html` / `design-review`
- **Browser Automation / Scraping**: `browse` / `scrape`
- **Shipping / Release / Push**: `ship`
- **DX / Onboarding / Retro**: `devex-review` / `retro`

If a task spans multiple roles, take the shortest sequence (e.g., `qa` -> `code-review` -> `ship`) and stop at each role's stated stop point.

Agents working on this repository are encouraged to:
- **Build & complete features**: Connect remaining frontend pages to real MongoDB models and Express REST endpoints (`server.js` + `src/models/`).
- **Replace mock/static data with real persistence**: Migrate remaining static arrays (`rentals`, `vet`, `courses`, `events`, `expenses`, `farm-plan`) to backend APIs or real external data sources.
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

1. **No Fabricated Live Data**: Never generate fake/random mandi prices, fake weather readings, fake shops, or fake AI diagnoses as if they were real data. If an API key is missing or upstream fails, show an honest, actionable unavailable state.
2. **Never Weaken Security**: Do not disable or bypass `helmet`, `csurf` CSRF protection, `express-rate-limit` (including `aiLimiter`), `express-mongo-sanitize`, `hpp`, `sanitizeInputs`, `authenticateToken`, or `requireRole`. Every mutating frontend call (`POST`, `PUT`, `PATCH`, `DELETE`) must send `X-CSRF-Token` (use `apiFetch` / `smartFetch`).
3. **Never Commit Secrets**: Never commit `.env`, API keys, JWT secrets, or credentials. Document new env vars in `.env.example` only.
4. **Preserve AgriQion IP & Verification**: Do not remove or downgrade `LICENSE` (Proprietary — All Rights Reserved), `NOTICE`, `SECURITY.md`, `"license": "UNLICENSED"` in `package.json`, or the verification code (`AKWKBF`) in `README.md`.
5. **Windows Path Compatibility**: This workspace path contains `&` (`startup- the website of sell & buy`). Keep `package.json` scripts invoking `node ./node_modules/...` directly rather than `.bin/*.cmd` shims.
6. **Service Worker Hygiene**: Never register `public/sw.js` in development (`import.meta.env.DEV`); keep it production-only so Vite dynamic module imports and HMR never break.
7. **Git Branch Discipline**:
   - Remote `farmconnect` (`https://github.com/MSN-2007/farmconnect.git`): **`main` is the active branch; `master` is a backup branch — do not overwrite or force-push `master` unless explicitly asked.**
   - Remote `origin` (`https://github.com/MSN-2007/farm_connect.git`): active branch is `master`.

---

## 5. Development Commands

Run inside `farm-connect/`:
- `npm run dev:full` — Run frontend (Vite) and backend (`server.js` on port `3000`) concurrently
- `npm run dev` — Start Vite frontend dev server (supports `-- --port 3030`)
- `npm run server` — Start Express + Socket.io backend (`server.js`, port `3000`)
- `npm run build` — Production Vite build (must pass with zero errors)
- `npm run lint` — Run ESLint
- `node --check server.js` — Verify backend syntax

---

## 6. Product Roadmap (Alpha -> v1.0.0 Stable & Beyond)

### Gate for `v1.0.0` Stable Release
- [x] Live Open-Meteo Weather & Soil Telemetry with dynamic interactive SVG charts (`/weather`)
- [x] Live OpenStreetMap + MongoDB Agriculture Shops (`/shops`)
- [x] End-to-End Buy & Sell -> Place Order (`/orders`) & Seller Chat (`/messages`)
- [x] Community inline comments (`POST /api/posts/:id/comments`)
- [x] Calculator cleanup (5 precision farming tools; Unit Converter removed)
- [x] Kisan AI Pro Chatbot & AI Lens wired to Gemini (`2.5-flash` / `2.0-flash` fallback)
- [ ] Final alpha QA pass on `/ai-assistant`, `/ai-lens`, `/weather`, and `/shops`, then bump `package.json` from `1.0.0-alpha.1` -> `1.0.0` and push to `main`

### Post-v1.0.0 Backlog
1. **Live Mandi Data Keys**: Configure `DATA_GOV_IN_API_KEY` and `AGMARKNET_RESOURCE_ID` in `.env` and verify `/api/market` across major districts/crops.
2. **Buy Requests Tab**: Back the "Buy Requests" tab on `/buy-sell` with MongoDB.
3. **MongoDB Persistence for Remaining Services**: Migrate `rentals.jsx`, `vet.jsx` (appointments + prescriptions), `courses.jsx`, `events.jsx`, `expenses.jsx`, and `farm-plan.jsx` from static/`localStorage` to MongoDB models + Express routes.
4. **Real Report Analysis & Offline Packs**: Replace simulated report analysis in `analytics.jsx` and simulated downloads in `offline-data-packs.jsx` with real backend/AI endpoints.
5. **Automated Tests**: Add API and UI smoke tests in CI.
