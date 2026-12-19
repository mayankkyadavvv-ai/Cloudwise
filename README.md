# CloudWise

Cloud service-model, elasticity simulator, and cost advisor built with Next.js (App Router), JavaScript, Tailwind CSS, Recharts, and Postgres using the **ABES Cloud** rate card (INR ₹).

## Project Structure

- `lib/config.js` — System parameters and ABES Cloud rate card
- `lib/calculator.js` — 30-day monthly cost & 24-hour elasticity simulator calculations
- `lib/recommender.js` — Service model (`IaaS`, `PaaS`, `SaaS`) and deployment model (`Public`, `Private`, `Hybrid`, `Community`) rules
- `lib/db.js` & `db/schema.sql` — Stateless Postgres (`pg`) connection and `scenarios` table
- `app/api/estimate/route.js` — `POST /api/estimate`
- `app/api/scenarios/route.js` & `app/api/scenarios/[id]/route.js` — `POST /api/scenarios`, `GET /api/scenarios`, `GET /api/scenarios/[id]`
- `app/health/route.js` — `GET /health`
- `app/page.js`, `app/scenario/[id]/page.js`, `app/compare/page.js`, `app/how-we-decide/page.js` — UI pages

## Run Locally

```bash
cp .env.example .env.local
# Add your Neon or Supabase Postgres connection string to DATABASE_URL in .env.local
npm install
npm test
npm run dev
```
