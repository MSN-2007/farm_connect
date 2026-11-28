# FarmConnect — by AgriQion

> **Release Stage: ALPHA (`v1.0.0-alpha.1`)** — Preparing for first stable `v1.0.0` release after final verification of Kisan AI Assistant & AI Lens.

> **PROPRIETARY & CONFIDENTIAL — ALL RIGHTS RESERVED**
>
> This repository and all of its contents are the exclusive intellectual property of **AgriQion**.
> **No license is granted** to copy, clone for use, modify, redistribute, publish, sell, deploy, reverse-engineer, scrape, or train AI/ML models on any part of this codebase without prior written authorization from AgriQion. See [LICENSE](./LICENSE) and [NOTICE](./NOTICE) for full terms.

---

## Overview

**FarmConnect** is an agriculture commerce, agronomic intelligence, and digital farming platform built by **AgriQion** that connects farmers, produce buyers, real nearby agri-shops, equipment rental providers, and veterinary services in a single full-stack Progressive Web App (PWA).

---

## Key Features

- **Buy & Sell Marketplace (`/buy-sell`, `/orders`, `/wishlist`, `/profile`)**:
  - Publish verified produce listings with multi-image uploads (Cloudinary), filter by category/state/price, wishlist items, place orders end-to-end (`POST /api/orders`), and start real-time seller chats (`POST /api/conversations` -> `/messages`).
- **Live Agriculture Shops (`/shops`)**:
  - Real nearby seeds, fertilizers, pesticides, and equipment stores powered by **OpenStreetMap (Overpass + Nominatim, no API key required)** merged with the **AgriQion MongoDB Shop Directory** (`/api/shops`). Supports GPS detection, city/district search, `10/25/50 km` radius filtering, Google Maps directions, and registering new local shops.
- **Live Farm Weather & Soil Telemetry (`/weather`)**:
  - Powered by **Open-Meteo** (no API key required) with real temperature, sunrise/sunset, wind compass, **Solar Radiation & UV**, **US AQI & PM2.5**, **Topsoil Moisture & Temperature**, **Evapotranspiration (`ET₀`)**, dynamic **24h / 7d / 14d** interactive SVG charts (Temp, Rain, Wind, Humidity), smart farming advisories, 14-day table, and offline caching.
- **Smart Market Finder (`/market-prices`)**:
  - Real mandi commodity prices via **Agmarknet (`data.gov.in`)** with GPS detection and manual district/crop search (zero fabricated prices).
- **Kisan AI Pro Chatbot & AI Lens (`/ai-assistant`, `/ai-lens`)**:
  - **AI Assistant**: Multi-turn text & voice agricultural advisor powered by **Google Gemini** (`gemini-2.5-flash` with automatic fallback to `gemini-2.0-flash` / `gemini-2.0-flash-lite`) plus offline knowledge fallback.
  - **AI Lens**: Multimodal crop disease & pest photo scanner (`JPG`, `PNG`, `WebP`) with structured treatment/prevention plans and persistent scan history.
- **Farm Operations & Calculators (`/farm-plan`, `/expenses`, `/analytics`, `/calculator`)**:
  - Farm planner, persistent Profit & Expense tracker (expenses + revenue), farm analytics, and 5 precision calculators (**Plant Population**, **Seed Rate**, **Fertilizer**, **Irrigation**, and **Yield Estimate**).
- **Community, Rentals, Courses, Events & Vet (`/community`, `/rentals`, `/courses`, `/events`, `/vet`)**:
  - Farmer discussions with likes, shares, and inline comments (`POST /api/posts/:id/comments`), equipment rental listings, courses, events, and veterinary services.
- **Real-Time Messaging & PWA (`/messages`, `/offline-data`)**:
  - Socket.io real-time messaging authenticated via httpOnly cookies, production-only Service Worker (`sw.js`), and offline caching.
- **Security Hardening**:
  - JWT httpOnly cookie auth, bcrypt password hashing, Helmet CSP, tiered & AI rate limiting, CSRF protection (`csurf`), HPP, and MongoDB/XSS input sanitization.

---

## Tech Stack

- **Frontend**: React 19, Vite 7, React Router 7, Tailwind CSS 4, Lucide Icons, Socket.io Client, Firebase
- **Backend**: Node.js, Express, MongoDB (Mongoose), Socket.io, Cloudinary
- **Live Data & AI**: Google Gemini (`2.5-flash` / `2.0-flash`), Open-Meteo (Weather, Soil, Solar, AQI), OpenStreetMap (Overpass + Nominatim), Agmarknet (`data.gov.in`)
- **Security**: Helmet, `express-rate-limit`, `express-validator`, `express-mongo-sanitize`, `csurf`, `hpp`, DOMPurify

---

## Project Structure

```text
farm-connect/
├── public/                 # Static assets, PWA manifest & production sw.js
├── src/
│   ├── components/         # Sidebar, Topbar, ErrorBoundary, Widgets
│   ├── context/            # Auth & notification contexts
│   ├── layouts/            # Application layout shell
│   ├── lib/                # api-config (apiFetch/smartFetch), ai-gateway, offline sync
│   ├── middleware/         # Request tracking, auth logging & sanitization
│   ├── models/             # Mongoose schemas (User, Listing, Order, Post, Message, Shop, Metric, Review, Wishlist)
│   ├── pages/              # Marketplace, Weather, Shops, Market Prices, AI, Community, Orders, Messages, etc.
│   └── workers/            # Web worker for data processing
├── server.js               # Express + Socket.io backend server (port 3000)
├── .env.example            # Environment variable template
├── AGENTS.md               # AI agent instructions, vision, guardrails & roadmap
├── LICENSE                 # Proprietary IP License (All Rights Reserved)
├── NOTICE                  # Intellectual Property & Copyright Notice
└── SECURITY.md             # Security & Responsible Disclosure Policy
```

---

## Authorized Local Development

> Access and execution are restricted strictly to authorized **AgriQion** team members and contributors under written agreement.

1. **Install dependencies**
   ```bash
   npm install
   ```
2. **Configure environment variables**
   Copy `.env.example` to `.env` and populate the required secrets (never commit `.env`):
   ```bash
   cp .env.example .env
   ```
   - `AI_GEMINI_KEY`: Required for live Kisan AI Assistant & AI Lens.
   - `DATA_GOV_IN_API_KEY` & `AGMARKNET_RESOURCE_ID`: Required for live Agmarknet mandi prices.
   - Weather (`/weather`) and Agriculture Shops (`/shops`) work live out of the box with no API key required.
3. **Run development servers**
   - Frontend + Backend concurrently (recommended):
     ```bash
     npm run dev:full
     ```
   - Frontend only (Vite):
     ```bash
     npm run dev
     ```
   - Backend only (Express + Socket.io on port `3000`):
     ```bash
     npm run server
     ```

---

## Intellectual Property & License

Copyright (c) 2026 **AgriQion**. All Rights Reserved.

- **Proprietary License**: All source code, architecture, UI/UX designs, algorithms, branding, documentation, and assets in this repository are the sole and exclusive property of **AgriQion**. See [LICENSE](./LICENSE).
- **IP & Anti-Copying Notice**: Unauthorized copying, forking for distribution, cloning for commercial or personal deployment, derivative works, reverse engineering, or AI/ML training ingestion is strictly prohibited and subject to legal enforcement. See [NOTICE](./NOTICE).
- **Security**: See [SECURITY.md](./SECURITY.md) for responsible disclosure terms.

---

<!-- Verification code -->
AKWKBF
