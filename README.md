# CloudWise

CloudWise is a cloud service-model and cost advisor web application built with **Next.js (App Router)**, **JavaScript**, and **Tailwind CSS**, using the **ABES Cloud** INR (`₹`) rate card.

## Architecture

- `lib/config.js` — Single centralized configuration for system sizing parameters (`TARGET_UTILISATION`, `MIN_INSTANCES`, `SCALE_UP_DELAY_HOURS`, `HOURS_PER_MONTH`) and the complete ABES Cloud rate card.
- `lib/calculator.js` — Pure 30-day cost comparison and elasticity calculation engine (`calculateInstancesForHour`, `calculateWorkloadCosts`).
- `lib/recommender.js` — Rule-based Service Model (`IaaS`, `PaaS`, `SaaS`) and Deployment Model (`Public`, `Private`, `Hybrid`, `Community`) recommender plus exported rule catalog.
- `lib/presets.js` — Built-in 24-hour workload presets (`College ERP`, `Food Delivery`, `Startup SaaS`).
- `lib/format.js` — Pure INR formatting and rate-card helper functions.
- `app/api/estimate/route.js` — Validated `POST /api/estimate` endpoint returning full cost breakdown, recommendation, and elasticity metrics.
- `app/health/route.js` — `GET /health` endpoint returning HTTP 200 JSON with `roll_no`, `problem`, and short `commit`.
- `.env.example` — Environment template listing `DATABASE_URL=` with no real secrets.
- `components/` — Responsive dark/light layout shell (`Navbar.js`, `ThemeToggle.js`, `Footer.js`, `SystemParamsStrip.js`, `RateCardSection.js`, `WorkloadAdvisor.js`).
- `app/page.js`, `app/how-we-decide/page.js`, `app/compare/page.js` — Primary routes (`/`, `/how-we-decide`, `/compare`).

## Local Development

```bash
cp .env.example .env.local
npm install
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) and verify health at [http://localhost:3000/health](http://localhost:3000/health).
