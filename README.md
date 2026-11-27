# FarmConnect — by AgriQion

> **PROPRIETARY & CONFIDENTIAL — ALL RIGHTS RESERVED**
>
> This repository and all of its contents are the exclusive intellectual property of **AgriQion**.
> **No license is granted** to copy, clone for use, modify, redistribute, publish, sell, deploy, reverse-engineer, scrape, or train AI/ML models on any part of this codebase without prior written authorization from AgriQion. See [LICENSE](./LICENSE) and [NOTICE](./NOTICE) for full terms.

---

## Overview

**FarmConnect** is an agriculture commerce and digital farming platform built by **AgriQion** that connects farmers, buyers, agri-shops, equipment rental providers, and veterinary services in a single full-stack Progressive Web App (PWA).

---

## Key Features

- **Buy & Sell Marketplace**: List and browse agricultural produce, manage orders, wishlists, reviews, and seller profiles.
- **Equipment Rentals & Agri Shops**: Discover nearby farm machinery rentals, agricultural supply shops, and veterinary services with distance-based filtering.
- **Live Mandi & Market Prices**: Track agricultural commodity prices integrated with Agmarknet (`data.gov.in`) and market data APIs.
- **Hyperlocal Weather**: Real-time weather forecasts tailored for farm planning.
- **AI Assistant & AI Lens**: Crop advisory and visual diagnostics powered by Google Gemini.
- **Farm Management Tools**: Farm planner, expense tracker, agricultural calculators, and analytics dashboard.
- **Community, Courses & Events**: Farmer community posts, educational courses, daily agri-news, farm tips, and local events.
- **Real-Time Messaging**: Direct buyer-seller chat powered by Socket.io.
- **Offline-First & PWA Support**: Offline data packs, background sync engine, and installable PWA manifest.
- **Security Hardening**: JWT authentication, bcrypt password hashing, Helmet CSP headers, tiered rate limiting, CSRF protection, HPP protection, and MongoDB/input sanitization.

---

## Tech Stack

- **Frontend**: React 19, Vite 7, React Router 7, Tailwind CSS 4, Lucide Icons, Firebase
- **Backend**: Node.js, Express, MongoDB (Mongoose), Socket.io, Cloudinary (image uploads)
- **Security**: Helmet, `express-rate-limit`, `express-validator`, `express-mongo-sanitize`, `csurf`, `hpp`, DOMPurify

---

## Project Structure

```text
farm-connect/
├── public/                 # Static assets & PWA manifest
├── src/
│   ├── components/         # Reusable UI widgets & navigation
│   ├── context/            # Auth & notification contexts
│   ├── layouts/            # Application layout shell
│   ├── lib/                # API config, AI gateway, encryption, offline sync
│   ├── middleware/         # Request tracking, auth logging & sanitization
│   ├── models/             # Mongoose schemas (User, Listing, Order, Post, Message, etc.)
│   ├── pages/              # Marketplace, AI, weather, mandi prices, community, etc.
│   └── workers/            # Web worker for data processing
├── server.js               # Express + Socket.io backend server
├── .env.example            # Environment variable template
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
3. **Run development servers**
   - Frontend (Vite):
     ```bash
     npm run dev
     ```
   - Backend (Express + Socket.io):
     ```bash
     npm run server
     ```
   - Both concurrently:
     ```bash
     npm run dev:full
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
