# CloudWise

Cloud service-model and cost advisor built with Next.js (App Router), JavaScript, and Tailwind CSS using the **ABES Cloud** rate card (INR ₹).

## Project Structure

- `lib/config.js` — System parameters and ABES Cloud rate card
- `lib/calculator.js` — 30-day monthly cost and elasticity calculations
- `lib/recommender.js` — Service model (`IaaS`, `PaaS`, `SaaS`) and deployment model (`Public`, `Private`, `Hybrid`, `Community`) rules
- `lib/presets.js` — Sample workloads (`College ERP`, `Food Delivery`, `Startup SaaS`)
- `app/api/estimate/route.js` — `POST /api/estimate` endpoint
- `app/health/route.js` — `GET /health` endpoint
- `app/page.js`, `app/how-we-decide/page.js`, `app/compare/page.js` — UI pages

## Run Locally

```bash
cp .env.example .env.local
npm install
npm test
npm run dev
```
