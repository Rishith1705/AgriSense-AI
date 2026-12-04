# 🌾 AgriSense AI
### AI-Driven Agriculture Market & Risk Intelligence Platform

**Smarter Markets. Safer Harvests. Better Decisions.**

AgriSense AI is an intelligent agriculture market and risk intelligence platform designed to help farmers, agricultural aggregators, traders, and supply-chain operators make data-driven decisions.

The platform combines Artificial Intelligence, public agricultural market data, weather intelligence, and logistics analytics to monitor commodity prices, identify market trends, assess crop-related risks, and support better agricultural supply-chain decisions.

---

## 📌 Table of Contents

- [Overview](#-overview)
- [Problem Statement](#-problem-statement)
- [Objectives](#-objectives)
- [Key Features](#-key-features)
- [Technology Stack](#-technology-stack)
- [System Architecture](#-system-architecture)
- [Application Modules](#-application-modules)
- [Project Structure](#-project-structure)
- [Data Sources](#-data-sources)
- [Installation and Setup](#-installation-and-setup)
- [Environment Variables](#-environment-variables)
- [Running the Application](#-running-the-application)
- [API Endpoints](#-api-endpoints)
- [Deployment](#-deployment)
- [Future Enhancements](#-future-enhancements)
- [Disclaimer](#-disclaimer)

---

## 🚀 Overview

Agriculture is highly dependent on market prices, weather conditions, transportation facilities, and supply-chain efficiency.

Farmers often face challenges in identifying profitable markets, understanding price fluctuations, predicting weather-related risks, and selecting cost-effective transportation routes.

AgriSense AI addresses these challenges through an integrated AI-powered intelligence platform.

It collects and analyzes agricultural market information, monitors weather conditions, estimates logistics costs, and generates actionable insights through intelligent analytical models.

The platform primarily focuses on Indian agriculture, supporting major commodities, agricultural markets, mandis, states, and districts.

---

## ⚠️ Problem Statement

Agricultural stakeholders frequently encounter the following challenges:

1. **Price Volatility:** Agricultural commodity prices fluctuate frequently across different markets.
2. **Limited Market Intelligence:** Farmers may lack access to reliable market comparisons and historical price trends.
3. **Weather Uncertainty:** Unfavorable weather conditions can affect crop quality, production, and harvesting decisions.
4. **Logistics Challenges:** Transportation costs and route inefficiencies reduce farmers' potential profits.
5. **Information Fragmentation:** Market, weather, and logistics information is available across different platforms.
6. **Decision-Making Difficulties:** Farmers and aggregators need accessible analytical tools to evaluate market opportunities and risks.

AgriSense AI integrates these information sources into a unified decision-support platform.

---

## 🎯 Objectives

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

## ✨ Key Features

### 1. 📊 Agricultural Market Dashboard
- Real-time or latest available commodity price information.
- Agricultural market statistics.
- Commodity price trends.
- Market comparison charts.
- Recent market updates.
- Overall risk indicators.

### 2. 📈 Market Price Intelligence
- Search agricultural commodities.
- Filter by state, district, and mandi.
- View minimum, maximum, and modal prices.
- Analyze historical price trends.
- Compare commodity prices across mandis.
- Identify potential market opportunities.

### 3. 🤖 AI Market Intelligence
- AI-powered market summaries.
- Price volatility analysis.
- Identification of upward and downward trends.
- Market comparison insights.
- Potential selling-market suggestions.
- Natural-language explanations of analytical results.

### 4. 🌦️ Crop Risk Intelligence
- Weather condition monitoring.
- Temperature analysis.
- Rainfall monitoring.
- Humidity analysis.
- Extreme weather alerts.
- Crop-specific risk assessment.
- Preventive recommendations.

### 5. 🚚 Logistics Intelligence
- Source and destination market selection.
- Transportation distance estimation.
- Estimated transportation cost calculation.
- Alternative market comparison.
- Net selling value estimation.
- Interactive route visualization.

### 6. ⚠️ Risk Analytics
- Market price volatility assessment.
- Weather-related risk analysis.
- Logistics cost evaluation.
- Combined risk score.
- Risk classification.
- Analytical recommendations.

### 7. 📄 Reports and Analytics
- Market analysis reports.
- Commodity price comparisons.
- Risk assessment reports.
- CSV data export.
- PDF report generation.
- Historical analysis.

---

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| Frontend | Next.js, React |
| Programming Language | TypeScript |
| Styling | Tailwind CSS |
| UI Components | shadcn/ui |
| Charts | Recharts |
| Icons | Lucide React |
| Backend | Next.js API Routes |
| Database | Supabase PostgreSQL |
| Authentication | Supabase Auth |
| AI Integration | Google Gemini API |
| Agricultural Data | data.gov.in, Agmarknet |
| Weather API | Open-Meteo |
| Maps | React Leaflet, OpenStreetMap |
| Version Control | Git, GitHub |
| Deployment | Vercel |

---

## 🏗️ System Architecture

AgriSense AI follows a modular architecture integrating frontend interfaces, backend APIs, external data providers, analytical services, and database services.

```text
             USER
               |
               v
       NEXT.JS FRONTEND
               |
               v
       BACKEND API ROUTES
               |
       +-------+--------+
       |       |        |
       v       v        v
    MARKET   WEATHER   LOGISTICS
    DATA     SERVICE   SERVICE
       |       |        |
       +-------+--------+
               |
               v
       DATA PROCESSING
               |
               v
       AI INTELLIGENCE
               |
               v
       RISK ANALYTICS
               |
               v
       SUPABASE DATABASE
               |
               v
       DASHBOARD & REPORTS
```

### Architecture Components

**Frontend Layer:** Provides dashboards, charts, filters, market comparisons, and user interactions.

**Backend Layer:** Handles API requests, data processing, validation, and integration with external services.

**Data Integration Layer:** Retrieves agricultural market information, weather data, and geographical information.

**AI Intelligence Layer:** Analyzes market trends, price volatility, and risk factors to generate insights.

**Database Layer:** Stores application information, user preferences, market records, and historical analysis when configured.

---

## 📂 Application Modules

| Module | Description |
|---|---|
| Dashboard | Displays agricultural market statistics and analytics |
| Market Intelligence | Analyzes commodity prices across mandis |
| AI Insights | Generates intelligent market analysis |
| Crop Risk | Monitors weather conditions and crop-related risks |
| Logistics | Estimates transportation costs and market routes |
| Risk Analytics | Evaluates combined agricultural risks |
| Reports | Generates downloadable analytical reports |
| Settings | Manages application preferences and configurations |

---

## 📁 Project Structure

```text
agrisense-ai/
│
├── app/
│   ├── api/
│   │   ├── market/
│   │   ├── weather/
│   │   ├── logistics/
│   │   └── ai/
│   │
│   ├── dashboard/
│   ├── market-intelligence/
│   ├── ai-insights/
│   ├── crop-risk/
│   ├── logistics/
│   ├── risk-analytics/
│   ├── reports/
│   ├── settings/
│   ├── login/
│   │
│   ├── layout.tsx
│   ├── page.tsx
│   └── globals.css
│
├── components/
│   ├── dashboard/
│   ├── charts/
│   ├── maps/
│   ├── layout/
│   └── ui/
│
├── services/
├── lib/
├── hooks/
├── types/
├── public/
│
├── supabase/
│   └── migrations/
│
├── scripts/
│
├── .env.example
├── .gitignore
├── package.json
├── tsconfig.json
├── next.config.ts
└── README.md
```

---

## 🌐 Data Sources

AgriSense AI is designed to integrate publicly available agricultural and environmental datasets.

| Data Source | Purpose | Website |
|---|---|---|
| data.gov.in | Indian agricultural datasets | https://data.gov.in |
| Agmarknet | Agricultural market price information | https://agmarknet.gov.in |
| Open-Meteo | Weather forecasts and historical weather data | https://open-meteo.com |
| OpenStreetMap | Geographical and mapping information | https://www.openstreetmap.org |
| Supabase | Application database and authentication | https://supabase.com |

**Data Transparency:** The application should distinguish between actual API data and demonstration data. Availability of specific datasets and API access may vary.

---

## ⚙️ Installation and Setup

### Prerequisites

Install the following tools:

- Node.js (LTS version)
- npm
- Git
- Visual Studio Code

Optional services:

- Supabase account
- Google Gemini API key
- data.gov.in API key

### Step 1: Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/agrisense-ai.git
```

### Step 2: Navigate to the Project

```bash
cd agrisense-ai
```

### Step 3: Install Dependencies

```bash
npm install
```

### Step 4: Configure Environment Variables

Create a `.env.local` file in the project root.

Refer to `.env.example` for the required configuration.

### Step 5: Start the Development Server

```bash
npm run dev
```

### Step 6: Open the Application

Visit:

http://localhost:3000

---

## 🔐 Environment Variables

Create a `.env.local` file.

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# AI Configuration
GEMINI_API_KEY=

# Agricultural Data
DATA_GOV_IN_API_KEY=
```

Configure only the variables used by your implementation.

**Security:** Never commit `.env.local` or expose private service keys in frontend code. Use `.env.example` as a template without actual secrets.

---

## ▶️ Running the Application

### Development

```bash
npm run dev
```

### Production Build

```bash
npm run build
```

### Production Server

```bash
npm run start
```

### Linting

```bash
npm run lint
```

---

## 🔌 API Endpoints

The following are planned API route interfaces. Actual request and response formats should follow the implemented application.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/market` | Retrieve market information |
| GET | `/api/weather` | Retrieve weather information |
| POST | `/api/ai/market-insights` | Generate AI market insights |
| POST | `/api/ai/risk-analysis` | Generate risk analysis |
| POST | `/api/logistics` | Estimate logistics costs |
| GET | `/api/commodities` | Retrieve commodity information |
| GET | `/api/reports` | Retrieve report information |

---

## ☁️ Deployment

AgriSense AI is designed for deployment using Vercel.

### Step 1: Push the Project to GitHub

Create a new repository on GitHub.

Then run:

```bash
git init
git add .
git commit -m "Initial AgriSense AI project"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/agrisense-ai.git
git push -u origin main
```

### Step 2: Deploy Using Vercel

1. Visit https://vercel.com
2. Sign in using GitHub.
3. Select **Add New Project**.
4. Import your AgriSense AI repository.
5. Configure environment variables.
6. Click **Deploy**.
7. Wait for the production build to complete.

### Step 3: Access the Live Application

After successful deployment, Vercel provides a public URL.

Example:

```text
https://agrisense-ai.vercel.app
```

The URL above is illustrative; your actual URL will be assigned by Vercel.

### Automatic Deployment

Once GitHub is connected to Vercel, subsequent pushes to the configured production branch can trigger automatic deployments.

---

## 🔮 Future Enhancements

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

## ⚠️ Disclaimer

AgriSense AI is an agricultural decision-support and research platform.

Market recommendations, risk scores, weather insights, and logistics estimates are informational outputs based on available data and analytical models.

Predictions are not guaranteed outcomes. Users should verify market information and consider local agricultural conditions before making financial or operational decisions.

---

## 👨‍💻 Development

**Project Name:** AgriSense AI

**Domain:** Artificial Intelligence | Agriculture | Market Intelligence | Supply Chain Management

**Application Type:** Full-Stack Web Application

**Deployment Platform:** Vercel

---

### 🌱 AgriSense AI

**Smarter Markets. Safer Harvests. Better Decisions.**
