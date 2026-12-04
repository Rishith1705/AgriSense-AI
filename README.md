# AgriSense AI — Agriculture Market & Risk Intelligence Platform

> **Smarter Markets. Safer Harvests. Better Decisions.**

**🌐 Live demo:** <https://agrisense-aii.vercel.app/>

AgriSense AI is a full-stack Next.js web application that helps farmers, FPOs and agri-traders decide **where and when to sell**. It combines mandi (APMC market) prices, weather-driven crop risk, transport economics and AI-written market analysis in one responsive dashboard.

It runs **out of the box in demo mode** with no credentials. Every synthetic value is clearly labelled as demonstration data and is never presented as a live market price. Add API keys to switch each integration to live data.

---

## Contents

1. [Overview](#overview)
2. [Problem statement](#problem-statement)
3. [Objectives](#objectives)
4. [Features](#features)
5. [Technology stack](#technology-stack)
6. [Project structure](#project-structure)
7. [Installation](#installation)
8. [Running locally](#running-locally)
9. [Environment variables](#environment-variables)
10. [Data sources & demo mode](#data-sources--demo-mode)
11. [Supabase setup](#supabase-setup)
12. [API reference](#api-reference)
13. [Testing & quality checks](#testing--quality-checks)
14. [Manual GitHub upload](#manual-github-upload)
15. [Manual Vercel deployment](#manual-vercel-deployment)
16. [Methodology & limitations](#methodology--limitations)
17. [Future enhancements](#future-enhancements)
18. [Disclaimer](#disclaimer)

---

## Overview

Agriculture is highly dependent on market prices, weather conditions, transportation facilities, and supply-chain efficiency.

Farmers often face challenges in identifying profitable markets, understanding price fluctuations, predicting weather-related risks, and selecting cost-effective transportation routes.

AgriSense AI addresses these challenges through an integrated AI-powered intelligence platform. It collects and analyzes agricultural market information, monitors weather conditions, estimates logistics costs, and generates actionable insights through intelligent analytical models.

The platform primarily focuses on Indian agriculture, supporting major commodities, agricultural markets, mandis, states, and districts.

---

## Problem statement

Agricultural stakeholders frequently encounter the following challenges:

1. **Price Volatility:** Agricultural commodity prices fluctuate frequently across different markets.
2. **Limited Market Intelligence:** Farmers may lack access to reliable market comparisons and historical price trends.
3. **Weather Uncertainty:** Unfavorable weather conditions can affect crop quality, production, and harvesting decisions.
4. **Logistics Challenges:** Transportation costs and route inefficiencies reduce farmers' potential profits.
5. **Information Fragmentation:** Market, weather, and logistics information is available across different platforms.
6. **Decision-Making Difficulties:** Farmers and aggregators need accessible analytical tools to evaluate market opportunities and risks.

AgriSense AI integrates these information sources into a unified decision-support platform.

---

## Objectives

- Develop an AI-powered agricultural market intelligence platform.
- Monitor commodity prices across agricultural markets.
- Analyze historical price movements and market volatility.
- Provide weather-based crop risk assessments.
- Estimate transportation costs and logistics expenses.
- Compare agricultural markets to identify potential selling opportunities.
- Generate AI-powered market insights and risk explanations.
- Provide interactive dashboards and downloadable reports.
- Support informed decision-making for farmers and aggregators.

---

## Features

| Module | What it does |
| --- | --- |
| **Dashboard** | Watchlist commodity prices with 7-day change and sparklines, market statistics, 30-day price trends (₹ or % change), live weather with IMD-style alerts, a crop weather-risk gauge and market volatility indicators. |
| **Market Intelligence** | Commodity search with cascading **state → district → mandi** filters; min / max / modal prices; sortable, filterable, paginated price table; historical price chart with min–max band (30D–1Y); mandi comparison chart and ranking; CSV export. |
| **AI Market Insights** | Trend analysis (linear regression), price volatility (std. dev. of daily change), selling-market comparison, best markets to sell, recommendations and risk explanations. Uses **Google Gemini** server-side, with a transparent **rule-based engine** as fallback. |
| **Crop Risk Intelligence** | Open-Meteo weather (7 days observed + 7 forecast) for any mandi, searched place or your GPS location; temperature and rainfall monitoring; risk scoring for 14 crops (heat, cold, excess rain, rainfall deficit, wind, disease humidity); preventive recommendations; location map. |
| **Logistics Intelligence** | Source and destination selection, distance estimation (optional OSRM road routing), vehicle-based transport cost, loading, commission, market fee and transit-loss costs, net selling value vs selling locally, break-even price, logistics risk, and a route map (Leaflet + OpenStreetMap). |
| **Risk Analytics** | Market + weather + logistics risk combined into one score with adjustable weights, a gauge, radar chart, weighted-contribution chart and factor-level breakdowns. Optionally saves assessments to Supabase. |
| **Reports** | Market prices, mandi comparison, price history and multi-commodity comparison reports with preview charts. **Download CSV** or **Export PDF** (branded, with summary tables). Demo data is labelled inside the exported files. Optional report history in Supabase. |
| **Settings** | Integration status (shows only *whether* each key is set, never its value), default commodity, region, crop and location, dashboard watchlist, logistics defaults, and an API configuration guide. |

It also includes a responsive sidebar with a mobile drawer, loading skeletons, error states with retry, empty states, server-side Zod validation on every API route, and security headers.

---

## Technology stack

| Layer | Technology |
| --- | --- |
| Framework | **Next.js 16** (App Router, Route Handlers, Turbopack), **React 19**, **TypeScript 5** |
| UI | **Tailwind CSS v4**, **shadcn/ui**-style components (`components/ui`, `components.json`), **Lucide React** icons, Inter font |
| Charts | **Recharts 3** |
| Maps | **React Leaflet 5** + **Leaflet** with **OpenStreetMap** tiles |
| Validation | **Zod 4** |
| Database | **Supabase PostgreSQL** (`@supabase/supabase-js`), with Supabase Auth-ready RLS policies |
| AI | **Google Gemini** REST API (server-side) + rule-based fallback engine |
| External data | **data.gov.in** (Agmarknet mandi prices), **Open-Meteo** (weather and geocoding), optional **OSRM** routing |
| Exports | **jsPDF** + **jspdf-autotable** (PDF), RFC 4180 CSV |
| Testing | **Vitest**, ESLint (`eslint-config-next`), `tsc`, smoke-test script |
| Hosting | **Vercel** (no separate backend server, no Docker, no Python) |

---

## Project structure

```
.
├── app/
│   ├── api/
│   │   ├── ai/insights/route.ts        POST  AI market insights (Gemini or rule-based)
│   │   ├── geocode/route.ts            GET   place search (Open-Meteo geocoding)
│   │   ├── health/route.ts             GET   liveness check
│   │   ├── logistics/route.ts          POST  distance, costs, net value, logistics risk
│   │   ├── market/history/route.ts     GET   historical prices
│   │   ├── market/prices/route.ts      GET   mandi prices (live or demo)
│   │   ├── market/summary/route.ts     GET   watchlist summary for the dashboard
│   │   ├── reports/route.ts            GET/POST saved report history (Supabase)
│   │   ├── reports/csv/route.ts        GET   CSV download
│   │   ├── risk/combined/route.ts      POST  combined risk score
│   │   ├── risk/crop/route.ts          POST  crop weather risk
│   │   ├── risk/history/route.ts       GET   saved assessments (Supabase)
│   │   ├── status/route.ts             GET   integration status (booleans only)
│   │   └── weather/route.ts            GET   weather + alerts
│   ├── dashboard/  market-intelligence/  ai-insights/  crop-risk/
│   ├── logistics/  risk-analytics/  reports/  settings/      (one page.tsx each)
│   ├── login/                          optional sign-in (Supabase Auth)
│   ├── error.tsx  loading.tsx  not-found.tsx  icon.svg
│   ├── globals.css                     Tailwind v4 + design tokens (green & white)
│   ├── layout.tsx                      root layout, metadata, app shell
│   └── page.tsx                        landing page
├── components/
│   ├── auth/          sign-in form and header account menu
│   ├── charts/        price, weather and risk charts (Recharts), chart theme
│   ├── crop-risk/     Crop Risk module view
│   ├── dashboard/     Dashboard module view
│   ├── insights/      AI Insights module view
│   ├── layout/        app shell, sidebar, mobile nav, logo, page header, status pill
│   ├── logistics/     Logistics module view
│   ├── maps/          Leaflet map (client-only) + dynamic wrapper
│   ├── market/        Market Intelligence module view
│   ├── reports/       Reports module view
│   ├── risk/          Risk Analytics module view
│   ├── settings/      Settings module view
│   ├── shared/        data table, pickers, stat cards, states, source/risk badges
│   └── ui/            shadcn-style primitives (button, card, badge, input, select, table, …)
├── hooks/             use-api (GET/POST data hooks), use-auth, use-settings, use-local-storage, …
├── lib/               analytics, risk engine, logistics maths, crops, catalog,
│                      demo-data generator, insight engine, validation (Zod), csv, pdf, env,
│                      supabase-browser (public anon client, sign-in only)
├── services/          server-only integrations: market (data.gov.in), weather (Open-Meteo),
│                      gemini, insights, risk, routing (OSRM), supabase
├── types/             shared TypeScript types
├── supabase/
│   ├── migrations/0001_initial_schema.sql
│   └── seed.sql
├── scripts/
│   ├── check-env.mjs                   shows which integrations are configured
│   └── smoke-test.mjs                  tests every page and API on a running instance
├── tests/                              Vitest unit + API route tests
├── public/robots.txt
├── .env.example  .gitignore  components.json  eslint.config.mjs
├── next.config.ts  package.json  postcss.config.mjs  tsconfig.json  vitest.config.mts
└── README.md
```

---

## Installation

**Requirements:** Node.js **20.9 or newer** (Node 22 LTS or 24 recommended) and npm.

```bash
npm install
```

---

## Running locally

```bash
# development server with hot reload → http://localhost:3000
npm run dev

# production build + server
npm run build
npm start
```

No configuration is needed for demo mode. To enable live integrations:

```bash
cp .env.example .env.local     # Windows PowerShell: Copy-Item .env.example .env.local
# edit .env.local and fill in the keys you have
npm run check-env              # shows which integrations are active (never prints values)
```

Restart `npm run dev` after changing `.env.local`.

---

## Environment variables

**All variables are optional.** Everything except the two `NEXT_PUBLIC_SUPABASE_*` sign-in values is server-only and never bundled into browser code.

| Variable | Purpose | Where to get it |
| --- | --- | --- |
| `DATA_GOV_IN_API_KEY` | Live daily mandi prices from data.gov.in (Agmarknet). Without it, labelled demo prices are used. | Register at <https://data.gov.in> → *My Account* → API key |
| `DATA_GOV_IN_RESOURCE_ID` | Optional dataset override. Default `9ef84268-d588-465a-a308-a864a43d0070` (*Current Daily Price of Various Commodities from Various Markets (Mandi)*). | data.gov.in dataset page |
| `GEMINI_API_KEY` | Enables Gemini-written AI insights. Without it, the rule-based engine is used. | <https://aistudio.google.com/app/apikey> |
| `GEMINI_MODEL` | Optional model override (default `gemini-2.5-flash`). | Google AI Studio model list |
| `SUPABASE_URL` | Supabase project URL (enables real price history and saving). | Supabase → Project Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key, **server-only**. | Supabase → Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_URL` | Enables the optional `/login` page (Supabase Auth). Public by design. | Supabase → Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase **anon / public** key for sign-in. Public by design (protected by RLS). **Never** put the service role key here. Changing it needs a rebuild. | Supabase → Project Settings → API |
| `OSRM_BASE_URL` | Optional OSRM-compatible routing server for road distances and route lines. Without it, distance = straight line × 1.3 road factor. | Self-hosted OSRM, or `https://router.project-osrm.org` for light testing only (fair-use policy) |

> **Security:** `.env`, `.env.local` and all `.env.*` files except `.env.example` are git-ignored. API keys are used only in server code (`lib/env.ts` imports `server-only`). The `/api/status` endpoint reports booleans only, and data.gov.in error messages never include the request URL, which contains the key.

---

## Data sources & demo mode

| Data | Live source | Fallback (always labelled) |
| --- | --- | --- |
| Current mandi prices | data.gov.in API (Agmarknet data), cached for 15 min | Deterministic synthetic prices, tagged **"Demo data"** with a warning banner |
| Price history | Supabase `market_prices`, which accumulates every live fetch | Synthetic history, tagged **"Demo data"** |
| Weather | Open-Meteo (no key), cached for 30 min | Synthetic weather, labelled, used only if Open-Meteo is unreachable |
| Place search | Open-Meteo geocoding | Listed mandis remain selectable |
| Road distance | OSRM, if configured | Haversine × 1.3, tagged **"Estimated distance"** |
| AI analysis | Google Gemini | Rule-based engine, tagged **"Rule-based engine"** |

**About Agmarknet:** Agmarknet does not offer a stable public API. AgriSense therefore uses the official data.gov.in API, which publishes Agmarknet's daily mandi price data. The *Current Daily Price* dataset holds only the latest reports, so **real** historical charts need Supabase. Each live fetch is upserted into `market_prices`, and history builds up day by day. Until at least 5 days are stored, the history chart says it is showing demonstration history.

Demo labelling appears in the source badges on every page, as warning banners, in the header's *Demo mode* pill, in the AI prompt (Gemini is told to say the data is illustrative), and as the first line of exported CSV and PDF files.

---

## Supabase setup

1. Create a project at <https://supabase.com/dashboard>.
2. Open **SQL Editor**, paste the contents of `supabase/migrations/0001_initial_schema.sql` and **Run**.
   (With the Supabase CLI: `supabase link --project-ref <ref>` then `supabase db push`.)
3. In **Project Settings → API**, copy the **Project URL** into `SUPABASE_URL` and the **service_role** key into `SUPABASE_SERVICE_ROLE_KEY`.
4. Restart the app. Settings should show **Supabase: Active**. Risk Analytics and Reports now offer **Save** and show saved history.
5. *(Optional sign-in)* Copy the **anon public** key into `NEXT_PUBLIC_SUPABASE_ANON_KEY` and the Project URL into `NEXT_PUBLIC_SUPABASE_URL`, then rebuild. Under **Authentication → URL Configuration**, set the **Site URL** to your deployed URL so confirmation emails link back correctly. Then `/login` offers email + password sign-up and sign-in, and the header shows the signed-in user.
   Sign-in is optional: every module still works without an account, and saved assessments and reports are not yet scoped per user.

The schema creates:

| Object | Purpose |
| --- | --- |
| `market_prices` | Daily price snapshots (unique per date/market/commodity/variety/grade), with indexes for commodity, market and state queries |
| `risk_assessments` | Saved combined risk results (scores, level, full JSON details) |
| `saved_reports` | Report metadata (type, parameters, row count) |
| `daily_commodity_prices` | View: daily average price per commodity and state |

**Row Level Security** is enabled on all tables. Anonymous clients may only *read* `market_prices` (open data). Assessments and reports are owner-only for authenticated users (`auth.uid() = user_id`), ready for optional Supabase Auth. The app server writes with the service role key, which bypasses RLS and is never exposed to the browser.

---

## API reference

All endpoints return JSON (except the CSV download) and validate input with Zod. Errors use the shape `{ "error": string, "details"?: string[] }` with status `400` (bad query/JSON), `422` (validation), `502`/`503` (upstream or configuration) or `500`.

| Method | Endpoint | Input |
| --- | --- | --- |
| GET | `/api/health` | — |
| GET | `/api/status` | — |
| GET | `/api/market/prices` | `commodity` (required), `state`, `district`, `market`, `limit` (1–1000) |
| GET | `/api/market/history` | `commodity` (required), `state`, `market`, `days` (7–365) |
| GET | `/api/market/summary` | `commodities` (comma-separated, max 8), `state` |
| GET | `/api/weather` | `lat`, `lon` |
| GET | `/api/geocode` | `q` (2–80 chars) |
| POST | `/api/ai/insights` | `{ commodity, state?, days? }` |
| POST | `/api/risk/crop` | `{ cropId, location: { name, latitude, longitude, … } }` |
| POST | `/api/risk/combined` | `{ commodity, cropId, location, state?, destination?, quantityQuintals?, vehicleId?, weights?, save? }` |
| GET | `/api/risk/history` | — (Supabase) |
| POST | `/api/logistics` | `{ source, destination, commodity, quantityQuintals, vehicleId, destinationPrice, localPrice?, ratePerKmOverride?, loadingCostPerQuintal?, commissionPct?, marketFeePct?, returnTrip? }` |
| GET | `/api/reports/csv` | `type` = `prices` \| `comparison` \| `history`, `commodity`, `state`, `market`, `days` |
| GET/POST | `/api/reports` | POST `{ title, reportType, params, rowCount }` (Supabase) |

Prices are in **INR per quintal (100 kg)**.

---

## Testing & quality checks

```bash
npm run typecheck   # TypeScript, no emit
npm run lint        # ESLint (Next.js core-web-vitals + TypeScript rules)
npm test            # Vitest: analytics, risk, logistics, demo data, parsers, API routes
npm run check       # all three above
npm run build       # production build

# with the app running (npm start or npm run dev):
npm run smoke                                  # tests all 10 pages + 12 API endpoints
node scripts/smoke-test.mjs https://your-app.vercel.app   # test a deployment
```

The tests mock all network calls. They cover the live-data path (a mocked data.gov.in response), fallback to labelled demo data when the API fails, Gemini success and failure fallback, input validation, and CSV escaping (including spreadsheet-formula injection).

---

## Manual GitHub upload

> AgriSense AI does not push anything automatically. These are the steps for you to run yourself.

1. Create an **empty** repository on GitHub (for example `agrisense-ai`), without a README, `.gitignore` or license, because the project already has them.
2. In this project folder:

   ```bash
   git init
   git add .
   git status            # confirm no .env / .env.local files are listed
   git commit -m "Initial commit: AgriSense AI"
   git branch -M main
   git remote add origin https://github.com/<your-username>/agrisense-ai.git
   git push -u origin main
   ```

3. Make sure `node_modules/`, `.next/` and `.env*` (except `.env.example`) do **not** appear on GitHub. `.gitignore` already excludes them.

**Without the git command line:** use [GitHub Desktop](https://desktop.github.com) (*File → Add local repository* → choose this folder → *create a repository* → *Publish repository*). It respects `.gitignore` automatically.
Avoid uploading through the GitHub website's drag-and-drop: it ignores `.gitignore`, so it would upload `node_modules/` or `.env.local` if they exist.

---

## Manual Vercel deployment

1. Sign in at <https://vercel.com> and click **Add New… → Project**.
2. **Import** your GitHub repository. Vercel auto-detects **Next.js**. Keep the defaults:
   - Build command: `next build` (or `npm run build`)
   - Install command: `npm install`
   - Output: Next.js default
   - Node.js version: 20.x or newer (Project Settings → General)
3. *(Optional)* Under **Environment Variables**, add any of: `DATA_GOV_IN_API_KEY`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `OSRM_BASE_URL`. Skip them all to deploy in demo mode.
4. Click **Deploy**.
5. Verify the deployment:
   - Open `https://<your-app>.vercel.app/api/health` → `{"status":"ok",…}`
   - Open `/settings` → integration status shows the keys you configured as **Active**
   - Optionally run `node scripts/smoke-test.mjs https://<your-app>.vercel.app`
6. After changing environment variables later, **redeploy** (Deployments → ⋯ → Redeploy) for them to take effect.

The app needs no separate backend, database server, Docker or Python. API routes run as Vercel Functions. `maxDuration` is set to 60 s for AI insights and 30 s for combined risk.

---

## Methodology & limitations

- **Volatility** is the standard deviation of day-to-day percentage changes in modal price. **Trend** is the least-squares slope, expressed as % of the mean per week.
- **Market risk** blends volatility, downward trend and cross-market dispersion. **Weather risk** scores six crop-specific factors against agronomic thresholds in `lib/crops.ts`. **Logistics risk** blends distance, spoilage exposure (perishability × transit time) and cost burden. The **combined score** is a weighted mean (default 40 / 35 / 25, adjustable in the UI). Levels: Low < 30 ≤ Moderate < 55 ≤ High < 75 ≤ Severe.
- **Logistics costs** use indicative freight rates per vehicle (editable), loading charges, commission, market fee and a transit-loss estimate. They are estimates, not quotes.
- **Crop thresholds** are general guidance. Follow local KVK / IMD agro-advisories.
- AgriSense is a **decision-support tool**. Always verify prices with your local mandi before trading.

---

## Future enhancements

- Advanced commodity price forecasting.
- Deep learning-based agricultural analytics.
- Crop yield prediction.
- Satellite imagery integration.
- IoT-based agricultural monitoring.
- Advanced supply-chain optimization.
- Multilingual support for Indian farmers.
- SMS and mobile notifications.
- Farmer-to-market connectivity.
- Advanced explainable AI models.

---

## Disclaimer

AgriSense AI is an agricultural decision-support and research platform.

Market recommendations, risk scores, weather insights, and logistics estimates are informational outputs based on available data and analytical models.

Predictions are not guaranteed outcomes. Users should verify market information and consider local agricultural conditions before making financial or operational decisions.

---

**Domain:** Artificial Intelligence | Agriculture | Market Intelligence | Supply Chain Management
**Application type:** Full-stack web application · **Deployment platform:** Vercel

**AgriSense AI — Smarter Markets. Safer Harvests. Better Decisions.**
