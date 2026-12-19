# CloudWise

## 1. Project Overview

- **Project Name:** CloudWise
- **Student Name:** Mayank Yadav
- **Roll No:** `2500320100705`
- **Problem Statement:** Problem 2
- **Summary:** Cloud service-model advisor, 24-hour elasticity simulator, and ABES Cloud INR cost estimator.

---

## 2. System Parameters

All system constants, scaling rules, and the **ABES Cloud** INR (`₹`) rate card live in a single centralized config file: [`lib/config.js`](./lib/config.js).

### Sizing & Scaling Constants

| Parameter | Value | Meaning |
| --- | --- | --- |
| `TARGET_UTILISATION` | `0.70` | 70% target ceiling (reserves 30% burst headroom) |
| `MIN_INSTANCES` | `1` | Minimum active instances/servers per hour |
| `SCALE_UP_DELAY_HOURS` | `1` | New instances serve traffic from the next hour |
| `HOURS_PER_MONTH` | `720` | Standardized 30-day monthly billing cycle (`30 × 24`) |

### ABES Cloud Rate Card (INR ₹)

| Model / Resource | Specs / Rule | Capacity | Rate |
| --- | --- | --- | --- |
| **IaaS Small** | 2 vCPU, 4 GB RAM | `100 req/s` | `₹4/hr` |
| **IaaS Medium** | 4 vCPU, 8 GB RAM | `200 req/s` | `₹8/hr` |
| **IaaS Large** | 8 vCPU, 16 GB RAM | `400 req/s` | `₹16/hr` |
| **Reserved IaaS** | `40%` discount on any VM size | Same as VM tier | Billed for all `720 hrs/month` |
| **PaaS App Instance** | Scales `1` instance at a time | `150 req/s` | `₹6/hr` |
| **SaaS Subscription** | Turnkey multi-tenant subscription | Unlimited | `₹150/user/month` |
| **On-premise Server** | Equivalent to VM Large (`8 vCPU, 16 GB`) | `400 req/s` | `₹2,40,000` upfront (`36 mo`) + `₹3,000/mo` upkeep |
| **Storage** | Persistent block/object storage | Per GB | `₹2/GB-month` |
| **Data Transfer Out** | Outbound internet egress | Per GB | `₹5/GB` |

---

## 3. Technical Architecture

![CloudWise System & Cloud Architecture](./docs/architecture.png)

```text
[ Browser (Next.js App Router UI + Recharts + jsPDF) ]
                         │
                         ▼  HTTPS JSON
[ Next.js Serverless API Routes (/api/estimate, /api/scenarios, /health) ]
   ├── lib/config.js (Single Source of Truth)
   ├── lib/calculator.js (Costs, Elasticity, Mixed Plan, 36m Break-even)
   └── lib/recommender.js (Rule Engine: S1–S4, D1–D4)
                         │
                         ▼  pg + Supavisor Transaction Pooler (SSL)
[ Managed PostgreSQL Database (public.scenarios) ]
```

| Layer | Technology | Service Model | Why This Model Was Chosen |
| --- | --- | --- | --- |
| **Frontend** | Next.js App Router, Tailwind CSS, Recharts, jsPDF | **PaaS** (Vercel Hobby) | Zero server/OS management, instant Git-push deploys, edge CDN caching, and automatic TLS without managing Nginx or Linux VMs (IaaS). |
| **Backend API** | Next.js Route Handlers (`Node.js` runtime, stateless) | **PaaS** (Vercel Serverless Functions) | Scales automatically per request with zero idle VM billing and strict stateless execution (no in-memory session or scenario storage). |
| **Database** | PostgreSQL (`scenarios` table with UUID & JSONB) | **PaaS / DBaaS** (Supabase Free Postgres) | Eliminates manual Postgres VM setup, backups, and OS patching required in IaaS while providing pooled ACID SQL persistence via `DATABASE_URL`. |
| **Storage** | Not required (`jsPDF` runs client-side; payloads fit in JSONB) | **None / Client-side** | Problem 2 has no file/media uploads, so avoiding external object storage eliminates extra keys, cold hops, and cost. |
| **Source Control** | GitHub Public Repository | **SaaS** (GitHub Free) | Turnkey version control, commit audit trail inside 48 hours, and automatic Vercel CI/CD deployments. |

---

## 4. Proof of Zero Cost

CloudWise runs completely within free-tier quotas across every cloud provider:

- **Vercel Hobby Plan:** `₹0 / $0` (serverless Next.js hosting & preview deployments)
- **Supabase Free Plan / Neon Free Plan:** `₹0 / $0` (managed PostgreSQL database)
- **GitHub Free Plan:** `₹0 / $0` (source repository & Git commit tracking)

**Zero-Cost Confirmation:** No credit card or debit card was entered on any platform, and no paid plan, add-on, or paid trial was started.

---

## 5. Scaling to 800 Users

When **800 concurrent students** open CloudWise simultaneously (for example during a lab assessment or live demo):

1. **What Happens Under 800 Concurrent Users:**
   - Read/compute requests (`POST /api/estimate` and static pages) execute purely in stateless serverless functions and browser JS without touching Postgres.
   - Concurrent `POST /api/scenarios` or `/compare` loads create parallel serverless database queries.
2. **What Fails First:**
   - **Direct Postgres Connection Limits (`max_connections`):** Opening a dedicated direct TCP connection per serverless function instance quickly exhausts a free-tier Postgres connection cap (`~60` direct connections), throwing `too many clients already` errors.
   - **Unindexed Queries & Heavy Cold Loads:** Scanning growing JSONB rows without an index or creating new pools per request increases tail latency.
3. **How Serverless Elasticity + Connection Pooling Handles It:**
   - **Stateless Serverless Elasticity:** Next.js functions scale out horizontally across concurrent bursts with zero shared in-memory state.
   - **Supavisor / PgBouncer Transaction Pooling (`port 6543`):** `DATABASE_URL` connects through Supabase's transaction pooler, multiplexing hundreds of short-lived serverless queries onto a tiny, safe pool of backend Postgres connections (`max: 5` per worker via `globalThis.__cloudwisePgPool` in [`lib/db.js`](./lib/db.js)).
   - **Indexed Lookups:** `scenarios_created_at_idx` (`created_at DESC`) and primary key UUID lookups keep `/api/scenarios` and `/scenario/[id]` fast as scenarios grow.

---

## 6. Setup and API

### Local Setup

1. Clone the repository and install dependencies:
   ```bash
   git clone https://github.com/mayankkyadavvv-ai/Cloudwise.git
   cd Cloudwise
   npm install
   ```
2. Configure environment variables from [`.env.example`](./.env.example):
   ```bash
   cp .env.example .env.local
   ```
   Variables in `.env.example`:
   - `DATABASE_URL=` — PostgreSQL connection string (Supabase Transaction/Session Pooler or Neon URI).
3. Initialize the schema (or let [`lib/db.js`](./lib/db.js) auto-create it on first request) using [`db/schema.sql`](./db/schema.sql):
   ```sql
   CREATE TABLE IF NOT EXISTS public.scenarios (
     id UUID PRIMARY KEY,
     name TEXT NOT NULL,
     workload JSONB NOT NULL,
     result JSONB NOT NULL,
     created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
   );
   ```
4. Run unit tests and start the dev server:
   ```bash
   npm test
   npm run dev
   ```

### API Reference

#### 1. `GET /health`
Returns service health and short deployment commit SHA.
- **Response (`200 OK`):**
  ```json
  {
    "roll_no": "2500320100705",
    "problem": 2,
    "commit": "local-dev"
  }
  ```

#### 2. `POST /api/estimate`
Calculates 30-day costs across all 5 models, 24-hour elasticity simulation, mixed IaaS optimization, 36-month break-even analysis, and architecture recommendation.
- **Request Body:**
  ```json
  {
    "users": 1200,
    "trafficCurve": [10, 8, 6, 5, 5, 8, 15, 35, 95, 160, 185, 190, 150, 170, 180, 165, 120, 75, 45, 30, 22, 18, 14, 12],
    "storageGB": 250,
    "dataOutGB": 100,
    "needsOsControl": true,
    "dataOnCampus": true,
    "vmSize": "auto"
  }
  ```
- **Responses:**
  - `200 OK`: `{ input, costComparison, elasticity, recommendation }`
  - `400 Bad Request`: `{ error: "Validation failed", details: [...] }`

#### 3. `/api/scenarios` & `/api/scenarios/[id]`
- **`POST /api/scenarios`**: Saves a named workload (`{ name, workload }`), recomputes `result` server-side, stores in Postgres `scenarios`, and returns `201 Created`:
  ```json
  {
    "id": "96ce9b0a-5334-4ac9-bdd6-aa26f9143f64",
    "name": "College ERP",
    "created_at": "2026-12-19T19:37:00.000Z",
    "url": "/scenario/96ce9b0a-5334-4ac9-bdd6-aa26f9143f64"
  }
  ```
- **`GET /api/scenarios`**: Lists saved scenarios ordered newest-first (`200 OK`: `{ scenarios: [...] }`).
- **`GET /api/scenarios/[id]`**: Fetches one saved scenario by UUID (`200 OK`: `{ scenario }`, or `404 Not Found` if missing).
- Returns `503 Service Unavailable` if `DATABASE_URL` is not configured.

---

## 7. Important Links

- **Live Demo:** https://cloudwise-ebon.vercel.app
- **Health Endpoint:** https://cloudwise-ebon.vercel.app/health
- **GitHub Repository:** https://github.com/mayankkyadavvv-ai/Cloudwise
- **Demo Video:** `<DEMO_VIDEO_URL_PLACEHOLDER>`

---

## 8. Declaration

I, **Mayank Yadav** (Roll No: `2500320100705`), declare that CloudWise is an individual project submission created for Problem 2, and all formulas, configuration parameters, and system behaviors have been reviewed and understood by me. AI tools used during development: **Gemini** & **Antigravity**.
