# Xeno CRM — AI-Native Customer Engagement Platform

> Built for the Xeno SDE Internship Assignment · June 2026

A full-stack CRM application inspired by Xeno's own product — helping retail brands manage customers, build smart audience segments, run multi-channel campaigns, and leverage AI to drive engagement. Includes polished UI enhancements such as dark mode support, hover interactions, and an animated login experience.

---

## 🏗️ Architecture Overview

```
xeno-crm/
├── backend/               # Node.js + TypeScript + Express
│   ├── src/
│   │   ├── config/        # DB connections (MySQL + MongoDB)
│   │   ├── controllers/   # Route handlers (auth, customers, segments, campaigns, AI)
│   │   ├── middleware/     # JWT auth middleware
│   │   ├── models/        # MongoDB schemas (CampaignLog, ActivityLog)
│   │   ├── routes/        # All API route definitions
│   │   ├── services/      # AI service (Gemini API)
│   │   ├── index.ts       # Express server entry point
│   │   └── seed.ts        # Database seeder
│   ├── schema.sql         # MySQL schema
│   └── package.json
│
└── frontend/              # React + TypeScript + Tailwind CSS
    ├── src/
    │   ├── components/    # Layout (Sidebar, Header)
    │   ├── context/       # AuthContext (JWT state)
    │   ├── pages/         # Dashboard, Customers, Segments, Campaigns, AIStudio
    │   ├── services/      # Axios API client
    │   ├── types/         # TypeScript interfaces
    │   └── App.tsx        # Router + auth guard
    └── package.json
```

---

## 🗄️ Database Design

### Why Two Databases?

| Database | Used For | Why |
|----------|----------|-----|
| **MySQL** | Users, Customers, Segments, Campaigns, Orders, Loyalty | Structured relational data — strong consistency, JOIN queries, transactions |
| **MongoDB** | Campaign delivery logs, Activity feed | High-volume writes, flexible schema, TTL index for auto-expiry |

### MySQL Schema

- **users** — CRM admin/marketer accounts with role-based access
- **customers** — Core customer profiles with computed fields (churn_risk, loyalty_points)
- **segments** — Named audience groups defined by JSON rules
- **campaigns** — Campaign metadata + delivery stats (sent/delivered/opened/clicked)
- **orders** — Purchase history per customer
- **loyalty_transactions** — Points earn/redeem audit trail

### MongoDB Collections

- **CampaignLogs** — One document per customer per campaign send. Enables real-time delivery tracking without polluting MySQL.
- **ActivityLogs** — Event stream with TTL (auto-deleted after 90 days). Powers the dashboard activity feed.

---

## ⚙️ Backend Architecture

### Tech Stack
- **Runtime**: Node.js 20+
- **Language**: TypeScript (strict mode)
- **Framework**: Express.js
- **Auth**: JWT (jsonwebtoken) + bcryptjs password hashing
- **MySQL Driver**: mysql2/promise (connection pooling)
- **MongoDB ODM**: Mongoose
- **AI**: Gemini API (structured JSON prompting)
- **Security**: helmet (HTTP headers), cors (origin whitelist)
- **Logging**: morgan (dev mode)

### API Endpoints

```
POST   /api/v1/auth/register
POST   /api/v1/auth/login
GET    /api/v1/auth/me

GET    /api/v1/customers          ?page=&limit=&search=&churnRisk=&sortBy=&sortOrder=
GET    /api/v1/customers/stats
GET    /api/v1/customers/:id
POST   /api/v1/customers
PUT    /api/v1/customers/:id

GET    /api/v1/segments
GET    /api/v1/segments/:id
POST   /api/v1/segments
POST   /api/v1/segments/preview   (dry-run — returns count + sample)
DELETE /api/v1/segments/:id

GET    /api/v1/campaigns
GET    /api/v1/campaigns/stats
GET    /api/v1/campaigns/:id
POST   /api/v1/campaigns
POST   /api/v1/campaigns/:id/launch

POST   /api/v1/ai/campaign-copy
POST   /api/v1/ai/segment-name
GET    /api/v1/ai/next-best-action/:customerId
POST   /api/v1/ai/nl-to-segment
GET    /api/v1/ai/churn-insight

GET    /api/v1/activity
GET    /health
```

### Segment Rule Engine

The segment engine converts JSON rules into safe parameterised SQL:

```json
{
  "match": "all",
  "conditions": [
    { "field": "total_spent", "operator": "gte", "value": 10000 },
    { "field": "last_purchase_date", "operator": "days_ago_gt", "value": 60 }
  ]
}
```

This generates: `WHERE total_spent >= ? AND last_purchase_date < DATE_SUB(NOW(), INTERVAL ? DAY)`

All fields are whitelisted — no SQL injection possible.

### Campaign Launch Flow

1. Campaign is created in `draft` status
2. On launch: status → `running`, fetch target customers from segment rules
3. Simulate message delivery (90% success rate) → insert to MongoDB CampaignLog
4. Compute stats (sent, delivered, opened, clicked) → update MySQL
5. Status → `completed`, log to ActivityLog

---

## 🤖 AI Features (Gemini API)

All AI features call Gemini API using structured prompting to return JSON responses.

### 1. Campaign Copy Generator
**Endpoint**: `POST /ai/campaign-copy`
**Prompt strategy**: Provide channel, tone, goal, segment name → ask Gemini to return `{subject, body}` JSON. Channel-aware (SMS stays under 160 chars, email gets subject line).

### 2. Natural Language → Segment Rules
**Endpoint**: `POST /ai/nl-to-segment`
**Prompt strategy**: Describe available fields and operators, then ask Gemini to translate the query into the rule JSON schema. This powers the "plain English" segment builder.

### 3. Next Best Action
**Endpoint**: `GET /ai/next-best-action/:customerId`
**Prompt strategy**: Send customer stats (spent, visits, days since last purchase, churn risk) → Gemini returns `{action, reason, priority}` JSON.

### 4. AI Segment Naming
**Endpoint**: `POST /ai/segment-name`
**Prompt strategy**: Send the rule conditions → Gemini returns a human-readable name and description.

### 5. Churn Analysis Insight
**Endpoint**: `GET /ai/churn-insight`
**Prompt strategy**: Aggregate churn stats from MySQL → Claude writes a 2-sentence actionable insight.

---

## 🖥️ Frontend Architecture

- **React 18** with functional components and hooks
- **TypeScript** throughout — all API responses and state are typed
- **Tailwind CSS** with custom `xeno-*` color palette
- **React Router v6** with auth-guarded routes
- **Recharts** for data visualisation (bar charts, pie charts)
- **Axios** with interceptors for JWT and 401 auto-logout
- **react-hot-toast** for notifications
- **Dark mode** toggle persisted to `localStorage`
- **Animated login** background with hover-lift UI polish

### Pages

| Page | What it does |
|------|-------------|
| **Login** | JWT authentication with demo credentials pre-filled, animated hero background, and polished form interactions |
| **Dashboard** | KPI cards, top spenders bar chart, churn pie chart, recent orders, activity feed, AI churn insight, and dark-mode friendly visuals |
| **Customers** | Paginated table with search, churn risk filter, sortable columns, dark-mode-aware UI, modals, drawer panel, + AI "Next Best Action" per customer |
| **Segments** | Card grid of segments, rule builder modal with NL-to-rules AI + live audience preview |
| **Campaigns** | Campaign list with status, launch button, delivery stats modal, + AI copy generator in create modal |
| **AI Studio** | All 4 AI features on one page — the demo showcase for interviewers |

---

## 🎨 UI Enhancements

- Dark mode support across the app with theme toggle persisted in `localStorage`
- Animated login background with floating glow motion effects
- Hover-lift cards and polished transitions for interactive elements
- Responsive grid layout and modern glassmorphism-inspired surfaces

---

## 🚀 How to Run Locally

### Prerequisites
- Node.js 18+
- MySQL 8.0
- MongoDB 6.0 (or use MongoDB Atlas free tier)
- Anthropic API key

### 1. Database Setup

```sql
-- Run schema.sql in MySQL
mysql -u root -p < backend/schema.sql
```

### 2. Backend Setup

```bash
cd backend
cp .env.example .env
# Edit .env with your DB credentials and Anthropic API key

npm install
npm run seed      # Populate with 50 customers + orders + segments + campaigns
npm run dev       # Starts on http://localhost:5000
```

### 3. Frontend Setup

```bash
cd frontend
cp .env.example .env
# REACT_APP_API_URL=http://localhost:5000/api/v1

npm install
npm start         # Starts on http://localhost:3000
```

### 4. Login

```
Email:    admin@xeno.com
Password: admin123
```

---

## 🌐 Deployment

### Backend (Railway / Render)
1. Push backend to GitHub
2. Connect to Railway or Render
3. Add environment variables in dashboard
4. For MySQL: use PlanetScale (free tier) or Railway MySQL plugin
5. For MongoDB: use MongoDB Atlas M0 (free tier)
6. Build command: `npm run build` | Start: `npm start`

### Frontend (Vercel)
1. Push frontend to GitHub
2. Import to Vercel
3. Set `REACT_APP_API_URL` to your deployed backend URL
4. Deploy

---

## 🔐 Security

- Passwords hashed with bcrypt (12 rounds)
- JWT tokens expire in 7 days
- All customer-facing routes protected by `authenticate` middleware
- SQL injection prevented via parameterised queries + field whitelisting
- HTTP security headers via helmet
- CORS restricted to configured frontend origin

---

## 📊 Key Design Decisions

1. **MySQL + MongoDB hybrid** — relational data in MySQL for consistency and JOIN queries; high-volume event data in MongoDB for write performance and flexible schema
2. **Rule-based segmentation** — JSON rules stored in MySQL, evaluated at query-time. Allows dynamic segment sizing without pre-computing membership
3. **Simulated delivery** — Campaign sends are simulated (no real messaging API) but the infrastructure (delivery logs, stats tracking, MongoDB audit trail) mirrors production architecture
4. **AI as a first-class feature** — Every AI call returns structured JSON via prompt engineering, not freeform text, making results programmatically usable
5. **TypeScript strict mode** — Both backend and frontend use strict TypeScript for compile-time safety

---