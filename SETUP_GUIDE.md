# Xeno CRM — Complete Setup, Deployment & Interview Guide
### From Zero to Deployed in One Document

---

## PART 1 — PROJECT OVERVIEW

### What Is This?

Xeno CRM is a full-stack, AI-native Customer Relationship Management platform built to mirror what Xeno actually does as a business. It lets retail brands manage customers, build audience segments with rules, run multi-channel campaigns, and use Claude AI to generate copy, analyse churn, and recommend actions.

---

### Architecture

```
Browser (React)
    │
    │ HTTPS / REST API
    ▼
Express.js API (Node.js + TypeScript)
    │
    ├── MySQL          ← structured data: users, customers, segments, campaigns, orders
    ├── MongoDB        ← event data: campaign delivery logs, activity feed
    └── Claude AI API  ← AI features: copy, segment naming, NL→rules, churn insight
```

### Why Two Databases?

| Database | Data Stored | Reason |
|----------|------------|--------|
| MySQL | Users, Customers, Segments, Campaigns, Orders, Loyalty Points | Relational, needs JOINs, strong consistency |
| MongoDB | Campaign delivery logs, Activity feed | High-volume writes, flexible schema, auto-expiry via TTL index |

---

### Folder Structure

```
xeno-crm/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   └── database.ts          ← MySQL pool + MongoDB connect functions
│   │   ├── controllers/
│   │   │   ├── authController.ts    ← register, login, getMe
│   │   │   ├── customerController.ts ← CRUD + stats for customers
│   │   │   ├── segmentController.ts ← rule engine + segment CRUD
│   │   │   ├── campaignController.ts ← create + launch campaigns
│   │   │   └── aiController.ts      ← all AI endpoints
│   │   ├── middleware/
│   │   │   └── auth.ts              ← JWT verification middleware
│   │   ├── models/
│   │   │   └── mongoModels.ts       ← CampaignLog + ActivityLog schemas
│   │   ├── routes/
│   │   │   └── index.ts             ← all route definitions
│   │   ├── services/
│   │   │   └── aiService.ts         ← Claude API calls
│   │   ├── index.ts                 ← Express server entry point
│   │   └── seed.ts                  ← database seeder (50 customers, etc.)
│   ├── schema.sql                   ← MySQL table definitions
│   ├── tsconfig.json
│   ├── package.json
│   ├── Procfile                     ← for Render deployment
│   └── .env.example
│
└── frontend/
    ├── public/
    │   └── index.html
    ├── src/
    │   ├── components/
    │   │   └── layout/
    │   │       └── Layout.tsx        ← sidebar + header shell
    │   ├── context/
    │   │   └── AuthContext.tsx       ← JWT state management
    │   ├── pages/
    │   │   ├── Login.tsx             ← login form
    │   │   ├── Dashboard.tsx         ← KPIs, charts, activity feed, AI insight
    │   │   ├── Customers.tsx         ← table with search, sort, filter, AI action
    │   │   ├── Segments.tsx          ← rule builder + NL AI input
    │   │   ├── Campaigns.tsx         ← create, launch, view stats
    │   │   └── AIStudio.tsx          ← all AI features in one demo page
    │   ├── services/
    │   │   └── api.ts                ← axios client with JWT interceptor
    │   ├── types/
    │   │   └── index.ts              ← TypeScript interfaces
    │   ├── App.tsx                   ← router + protected routes
    │   ├── index.tsx                 ← React entry point
    │   ├── index.css                 ← Tailwind + custom classes
    │   └── react-app-env.d.ts        ← CRA type reference
    ├── tsconfig.json
    ├── tailwind.config.js
    ├── postcss.config.js
    └── package.json
```

---

## PART 2 — PREREQUISITES

Install everything in this exact order.

---

### 2.1 — Node.js

**Download:** https://nodejs.org/en/download  
**Version:** 18 LTS (Long Term Support)  
**Installer:** Click "Windows Installer (.msi)" — the 18.x LTS version

**After installing, verify:**
```powershell
node --version
# Expected output: v18.x.x (any 18.x is fine)

npm --version
# Expected output: 9.x.x or 10.x.x
```

If you see an error like "node is not recognized", restart PowerShell after installation.

---

### 2.2 — Git

**Download:** https://git-scm.com/download/win  
**Version:** Latest (2.43+)  
**During install:** Accept all defaults. Make sure "Git from the command line" is selected.

**Verify:**
```powershell
git --version
# Expected output: git version 2.43.x.windows.x
```

---

### 2.3 — MySQL 8.0

**Download:** https://dev.mysql.com/downloads/installer/  
**Choose:** "MySQL Installer for Windows" → the full installer (~450MB)

**During installation:**
1. Choose "Developer Default"
2. Click through until "Accounts and Roles"
3. Set a root password — **write this down, you will need it**
4. Finish the installation

**Verify:**
```powershell
mysql --version
# Expected output: mysql  Ver 8.0.xx for Win64 on x86_64

# Test login (enter the password you set during install):
mysql -u root -p
# You should see: mysql>
# Type: exit
```

If `mysql` is not recognized, add it to PATH:
1. Search "Environment Variables" in Windows Start
2. Edit "Path" under System Variables
3. Add: `C:\Program Files\MySQL\MySQL Server 8.0\bin`
4. Restart PowerShell

---

### 2.4 — MongoDB Community Server

**Download:** https://www.mongodb.com/try/download/community  
**Version:** 7.0  
**During install:** Choose "Complete" → check "Install MongoDB as a Service" → Finish

**Verify:**
```powershell
mongod --version
# Expected output: db version v7.0.x

# Check that MongoDB service is running:
Get-Service -Name MongoDB
# Expected: Status = Running
```

If not running:
```powershell
Start-Service -Name MongoDB
```

---

### 2.5 — Verify Everything Is Ready

Run all four checks together:
```powershell
node --version; npm --version; git --version; mysql --version
```

All four should print version numbers without errors.

---

## PART 3 — DATABASE SETUP

### 3.1 — Create MySQL Database and Tables

Open PowerShell and run:

```powershell
# Navigate to the backend folder (adjust path to where you extracted the zip)
cd C:\Users\srish\xeno-crm\backend

# Import schema - this creates the database and all tables
# Replace 'yourpassword' with your actual MySQL root password
mysql -u root -p < schema.sql
```

**What this does:** Reads `schema.sql` and creates:
- Database `xeno_crm`
- Tables: `users`, `customers`, `segments`, `campaigns`, `orders`, `loyalty_transactions`
- Indexes for performance

**Verify it worked:**
```powershell
mysql -u root -p -e "USE xeno_crm; SHOW TABLES;"
```

**Expected output:**
```
+---------------------+
| Tables_in_xeno_crm  |
+---------------------+
| campaigns           |
| customers           |
| loyalty_transactions|
| orders              |
| segments            |
| users               |
+---------------------+
```

---

### 3.2 — MongoDB (No Setup Required)

MongoDB runs as a Windows Service automatically. No manual database creation needed — Mongoose creates the `xeno_crm` database automatically on first connection.

**Verify MongoDB is running:**
```powershell
Get-Service -Name MongoDB
# Must show: Running
```

---

## PART 4 — BACKEND SETUP

### 4.1 — Create Environment File

```powershell
cd C:\Users\srish\xeno-crm\backend

# Copy the template
Copy-Item .env.example .env

# Open it in Notepad to edit
notepad .env
```

**Fill in these values:**

```
PORT=5000
NODE_ENV=development
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_PASSWORD=<your MySQL root password>
MYSQL_DATABASE=xeno_crm
MONGODB_URI=mongodb://localhost:27017/xeno_crm
JWT_SECRET=xeno_super_secret_jwt_key_change_this_2024_abcdef123456
JWT_EXPIRES_IN=7d
GEMINI_API_KEY=sk-ant-api03-<your key from console.anthropic.com>
FRONTEND_URL=http://localhost:3000
```

**How to get an Anthropic API key:**
1. Go to https://console.anthropic.com
2. Sign up / log in
3. Go to "API Keys" → "Create Key"
4. Copy the key that starts with `sk-ant-api03-`
5. Paste it as the value of `GEMINI_API_KEY`

**What each variable does:**

| Variable | Purpose |
|----------|---------|
| `PORT` | Which port Express listens on. 5000 is the default. |
| `NODE_ENV` | `development` enables detailed error messages. Change to `production` when deploying. |
| `MYSQL_HOST` | Where MySQL is running. `localhost` for your PC. |
| `MYSQL_PORT` | MySQL default port. Don't change unless you changed it during MySQL install. |
| `MYSQL_USER` | MySQL username. `root` for local development. |
| `MYSQL_PASSWORD` | The password you set during MySQL installation. |
| `MYSQL_DATABASE` | The database name. Must match what's in schema.sql (`xeno_crm`). |
| `MONGODB_URI` | MongoDB connection string. `localhost:27017` is the default MongoDB port. |
| `JWT_SECRET` | Secret key for signing authentication tokens. Must be long and random. Never share this. |
| `JWT_EXPIRES_IN` | How long login tokens stay valid. `7d` means 7 days. |
| `GEMINI_API_KEY` | Your key to call Claude AI. All AI features depend on this. |
| `FRONTEND_URL` | The URL of the React frontend. Used for CORS (allowing cross-origin requests). |

---

### 4.2 — Install Dependencies

```powershell
cd C:\Users\srish\xeno-crm\backend
npm install
```

**Expected output:** Lines of package downloads ending with "added XXX packages"  
**This takes 1-3 minutes.**

---

### 4.3 — Seed the Database

```powershell
npm run seed
```

**What this does:**
- Deletes any existing data (safe to re-run)
- Creates admin user: `admin@xeno.com` / `admin123`
- Creates 50 realistic customers with Indian names, cities, spend history
- Creates 2-5 orders per customer
- Creates loyalty point transactions
- Creates 3 sample segments
- Creates 2 sample campaigns

**Expected output:**
```
✅ MongoDB connected
✅ MySQL connected
🌱 Starting seed...
✅ Admin user: admin@xeno.com / admin123
✅ 50 customers seeded
✅ Orders and loyalty transactions seeded
✅ 3 segments seeded
✅ 2 campaigns seeded

🎉 Seed complete! Login: admin@xeno.com / admin123
```

---

### 4.4 — Start the Backend

```powershell
npm run dev
```

**Expected output:**
```
✅ MySQL connected
✅ MongoDB connected

🚀 Xeno CRM API running at http://localhost:5000
📊 Health check: http://localhost:5000/health
📡 API base: http://localhost:5000/api/v1
```

**Verify it works — open a second PowerShell window:**
```powershell
# Test the health endpoint
Invoke-WebRequest -Uri http://localhost:5000/health | Select-Object -ExpandProperty Content
```

**Expected output:**
```json
{"status":"ok","service":"Xeno CRM API","version":"1.0.0","timestamp":"..."}
```

---

### 4.5 — Backend Error Troubleshooting

**Error: `connect ECONNREFUSED 127.0.0.1:3306`**
- MySQL is not running
- Fix: Open "Services" in Windows → Find "MySQL80" → Start it
- Or: `Start-Service -Name MySQL80`

**Error: `Access denied for user 'root'@'localhost'`**
- Wrong MySQL password in `.env`
- Fix: Open `.env`, correct `MYSQL_PASSWORD`

**Error: `connect ECONNREFUSED 127.0.0.1:27017`**
- MongoDB is not running
- Fix: `Start-Service -Name MongoDB`

**Error: `Cannot find module '@anthropic-ai/sdk'`**
- Dependencies not installed
- Fix: `npm install`

**Error: `TS2307: Cannot find module`**
- TypeScript compilation issue
- Fix: `npm install` again, then `npm run dev`

**Error: `JWT_SECRET is not defined`**
- `.env` file missing or not in the right folder
- Fix: Make sure `.env` exists in `backend/` folder, not `backend/src/`

---

## PART 5 — FRONTEND SETUP

### 5.1 — Create Environment File

**Open a NEW PowerShell window** (keep the backend running in the first one):

```powershell
cd C:\Users\srish\xeno-crm\frontend
Copy-Item .env.example .env
```

The `.env` file already has the correct value:
```
REACT_APP_API_URL=http://localhost:5000/api/v1
```

This tells the React app where the backend API is running. Do not change this for local development.

---

### 5.2 — Install Dependencies

```powershell
npm install --legacy-peer-deps
```

**Why `--legacy-peer-deps`?** React Scripts 5 has some peer dependency conflicts with newer packages. This flag tells npm to install anyway using the old (permissive) resolution algorithm. It is safe to use here.

**Expected output:** Many package lines, ending with "added 1345 packages"  
**This takes 2-5 minutes.**

---

### 5.3 — Start the Frontend

```powershell
npm start
```

**Expected output:**
```
Starting the development server...
Compiled successfully!

You can now view xeno-crm-frontend in the browser.
  Local: http://localhost:3000
```

The browser should open automatically to `http://localhost:3000`.  
If it doesn't, open it manually.

**Login with:**
- Email: `admin@xeno.com`
- Password: `admin123`

---

### 5.4 — Frontend Error Troubleshooting

**Error: `Module not found: Can't resolve './App'`**
- The `src` folder is missing `App.tsx`
- Fix: Re-download the project zip and extract fresh

**Error: `Cannot find module 'ajv/dist/compile/codegen'`**
- AJV version conflict
- Fix:
  ```powershell
  npm install ajv@8 --legacy-peer-deps
  npm start
  ```

**Error: `TypeScript version conflict`**
- Wrong TypeScript version
- Fix: The `package.json` already specifies `typescript: ^4.9.5`. Delete `node_modules` and reinstall:
  ```powershell
  Remove-Item -Recurse -Force node_modules
  Remove-Item package-lock.json
  npm install --legacy-peer-deps
  ```

**Error: `EADDRINUSE: port 3000 already in use`**
- Another process is using port 3000
- Fix:
  ```powershell
  # Find and kill the process using port 3000
  netstat -ano | findstr :3000
  # Note the PID (last number), then:
  taskkill /PID <pid_number> /F
  npm start
  ```

---

## PART 6 — CODE AUDIT (All Issues Found & Fixed)

Here is every issue that was identified and the fix applied:

---

### Issue 1 — Missing `tsconfig.json` in frontend
**Root cause:** Create React App requires a `tsconfig.json` to compile TypeScript. The file was not included in the project.  
**Impact:** TypeScript compilation fails entirely. `npm start` crashes.  
**Fix:** Created `frontend/tsconfig.json` with standard CRA TypeScript configuration.

---

### Issue 2 — Missing `react-app-env.d.ts`
**Root cause:** CRA uses this file to reference global type definitions. Without it, TypeScript doesn't know about environment variables like `process.env.REACT_APP_API_URL`.  
**Impact:** TypeScript errors about `process.env` being undefined.  
**Fix:** Created `frontend/src/react-app-env.d.ts` with `/// <reference types="react-scripts" />`

---

### Issue 3 — `react-scripts` in `devDependencies` instead of `dependencies`
**Root cause:** `react-scripts` must be in `dependencies` for Vercel deployment to find it.  
**Impact:** Vercel build fails with "react-scripts not found".  
**Fix:** Moved `react-scripts` from `devDependencies` to `dependencies` in `frontend/package.json`.

---

### Issue 4 — TypeScript 5.x incompatible with `react-scripts@5`
**Root cause:** `react-scripts@5` only supports TypeScript `^3.2.1 || ^4`. The project had TypeScript `^5.3.2` which conflicts.  
**Impact:** `npm install` fails with `ERESOLVE` peer dependency error.  
**Fix:** Changed TypeScript version to `^4.9.5` in `frontend/package.json`.

---

### Issue 5 — Route ordering bug (`/segments/preview` after `/:id`)
**Root cause:** Express matches routes top-to-bottom. `GET /segments/:id` was defined before `POST /segments/preview`. When a POST to `/segments/preview` is made, Express tries to match `:id = "preview"` first.  
**Impact:** Segment preview endpoint returns "Segment not found" instead of working.  
**Fix:** Moved `router.post('/segments/preview', ...)` to before `router.get('/segments/:id', ...)` in `routes/index.ts`.

---

### Issue 6 — `getMe` controller uses wrong Request type
**Root cause:** `getMe` was typed as `Request & { user?: { id: string } }` but the JWT middleware attaches user to `AuthRequest`. Type mismatch causes TypeScript errors.  
**Impact:** TypeScript compilation warning/error. `req.user` may not be recognized.  
**Fix:** Changed `getMe` signature to use `AuthRequest` type consistently.

---

### Issue 7 — AI service missing JSON fence stripping
**Root cause:** Claude sometimes wraps JSON responses in markdown code fences (```json ... ```). The original code tried `JSON.parse()` directly and would fail.  
**Impact:** AI features return 500 errors intermittently.  
**Fix:** Added `parseJSON` helper that strips markdown fences before parsing.

---

### Issue 8 — `@anthropic-ai/sdk` version `^0.56.0` doesn't exist
**Root cause:** The specified version was too high. The latest stable version as of the project creation is `^0.20.0`.  
**Impact:** `npm install` would fail trying to find a non-existent version.  
**Fix:** Changed to `^0.20.0` in `backend/package.json`.

---

### Issue 9 — Dashboard `campaignStats` type casting with `unknown`
**Root cause:** `campaignStats` was typed as `{ summary: Campaign }` but the actual API returns a different shape. Multiple `as unknown as Record<string, number>` casts were needed everywhere.  
**Impact:** Messy code, TypeScript unsafe casts, potential runtime errors.  
**Fix:** Created a proper `CampaignSummary` interface in `Dashboard.tsx` matching the actual API response shape.

---

### Issue 10 — `Order` type missing `customer_name` and `customer_email` fields
**Root cause:** The `recentOrders` endpoint returns orders joined with customer data, but the TypeScript `Order` type didn't include those joined fields.  
**Impact:** TypeScript errors when accessing `order.customer_name` in Dashboard.  
**Fix:** Added `customer_name` and `customer_email` to the `Order` interface in `types/index.ts`.

---

### Issue 11 — No `Procfile` for Render deployment
**Root cause:** Render needs a `Procfile` to know how to start the app.  
**Impact:** Render deployment starts the wrong process or fails to start.  
**Fix:** Added `Procfile` with `web: npm start`.

---

### Issue 12 — Broken directories from shell expansion
**Root cause:** A bash command using `{backend,frontend}` created literal folder names `{backend,frontend}` and `{components` inside the project due to Windows/shell differences.  
**Impact:** Webpack couldn't find `App.tsx` because the `src` folder had a corrupted entry.  
**Fix:** Removed the broken directories. The new zip does not have them.

---

## PART 7 — TESTING

### 7.1 — Backend API Testing (Postman or curl)

**Step 1: Test health endpoint**
```powershell
Invoke-WebRequest -Uri http://localhost:5000/health | Select-Object -ExpandProperty Content
```
Expected: `{"status":"ok",...}`

**Step 2: Test login**
```powershell
$body = '{"email":"admin@xeno.com","password":"admin123"}'
$response = Invoke-WebRequest -Uri http://localhost:5000/api/v1/auth/login -Method POST -ContentType "application/json" -Body $body
$response.Content
```
Expected: JSON with `token` and `user` fields. **Copy the token value.**

**Step 3: Test customers (authenticated)**
```powershell
# Replace YOUR_TOKEN_HERE with the token from the login response
$token = "YOUR_TOKEN_HERE"
$headers = @{ Authorization = "Bearer $token" }
Invoke-WebRequest -Uri http://localhost:5000/api/v1/customers -Headers $headers | Select-Object -ExpandProperty Content
```
Expected: JSON with `data` array of 50 customers and `pagination` object.

**Step 4: Test customer stats**
```powershell
Invoke-WebRequest -Uri http://localhost:5000/api/v1/customers/stats -Headers $headers | Select-Object -ExpandProperty Content
```
Expected: JSON with `summary`, `topSpenders`, `riskBreakdown`, `recentOrders`.

**Step 5: Test segments**
```powershell
Invoke-WebRequest -Uri http://localhost:5000/api/v1/segments -Headers $headers | Select-Object -ExpandProperty Content
```
Expected: JSON with 3 pre-seeded segments.

**Step 6: Test campaigns**
```powershell
Invoke-WebRequest -Uri http://localhost:5000/api/v1/campaigns -Headers $headers | Select-Object -ExpandProperty Content
```
Expected: JSON with 2 pre-seeded campaigns.

**Step 7: Test AI endpoint (requires Anthropic API key)**
```powershell
$aiBody = '{"query":"customers who spent more than 10000 rupees and have not purchased in 60 days"}'
Invoke-WebRequest -Uri http://localhost:5000/api/v1/ai/nl-to-segment -Method POST -ContentType "application/json" -Headers $headers -Body $aiBody | Select-Object -ExpandProperty Content
```
Expected: JSON with `rules` object containing segment conditions.

---

### 7.2 — Frontend Testing (Manual)

Work through each page in order:

**Login Page (`/login`)**
- [ ] Page loads with form visible
- [ ] Demo credentials are pre-filled
- [ ] Clicking "Sign in" logs you in and redirects to Dashboard
- [ ] Wrong password shows error toast

**Dashboard (`/`)**
- [ ] 4 KPI cards show numbers (not 0 and not NaN)
- [ ] Bar chart shows top spenders
- [ ] Pie chart shows churn risk breakdown
- [ ] Recent orders list is populated
- [ ] Activity feed shows activity
- [ ] "Generate Insight" button calls AI and shows text

**Customers (`/customers`)**
- [ ] Table loads 50 customers
- [ ] Search box filters results
- [ ] "High Risk" dropdown filter works
- [ ] Clicking column headers sorts the table
- [ ] "Add Customer" modal opens and saves
- [ ] Clicking "Suggest" on a row opens AI recommendation panel

**Segments (`/segments`)**
- [ ] 3 pre-seeded segments show as cards with customer counts
- [ ] "New Segment" opens modal
- [ ] Adding a rule condition and clicking "Preview Audience" shows count
- [ ] Typing in the NL box and clicking "Convert" generates rules
- [ ] "AI Name" button generates a name
- [ ] Saving creates the segment and it appears in the list

**Campaigns (`/campaigns`)**
- [ ] 2 pre-seeded campaigns are visible
- [ ] One shows "completed" status, one shows "draft"
- [ ] "New Campaign" modal opens
- [ ] Filling in "Campaign Goal" and clicking "Generate Copy with AI" produces copy
- [ ] Saving creates campaign in draft status
- [ ] Clicking "Launch" on a draft campaign sends it and shows stats toast
- [ ] "Stats" button opens the stats modal

**AI Studio (`/ai-studio`)**
- [ ] All 4 panels are visible
- [ ] Campaign Copy Generator produces output after clicking Generate
- [ ] NL Segment Builder converts text to JSON rules
- [ ] Next Best Action needs a customer UUID — copy one from the Customers table URL or the API
- [ ] Churn Analysis generates 2 sentences of insight

---

### 7.3 — Database Verification

**Verify MySQL data:**
```powershell
mysql -u root -p -e "USE xeno_crm; SELECT COUNT(*) as customers FROM customers; SELECT COUNT(*) as orders FROM orders; SELECT COUNT(*) as segments FROM segments;"
```
Expected: customers=50, orders ~150-250, segments=3

**Verify MongoDB data (after launching a campaign):**
```powershell
# Open MongoDB Shell
mongosh
# Then run:
use xeno_crm
db.campaignlogs.countDocuments()
db.activitylogs.find().sort({createdAt:-1}).limit(3).pretty()
exit
```

---

## PART 8 — GIT SETUP

### 8.1 — Create Two GitHub Repositories

1. Go to https://github.com and log in
2. Click the `+` button → "New repository"
3. Create **first repo**: Name = `xeno-crm-backend`, keep it Public, do NOT initialize with README
4. Create **second repo**: Name = `xeno-crm-frontend`, keep it Public, do NOT initialize with README

---

### 8.2 — Configure Git Identity (One Time)

```powershell
git config --global user.name "Your Name"
git config --global user.email "your.github.email@example.com"
```

---

### 8.3 — Push Backend

```powershell
cd C:\Users\srish\xeno-crm\backend

git init
git add .
git commit -m "feat: initial backend - Node.js + TypeScript + MySQL + MongoDB + Claude AI

- Express REST API with JWT authentication
- MySQL schema: users, customers, segments, campaigns, orders, loyalty
- MongoDB: campaign delivery logs + activity feed with TTL
- Segment rule engine with JSON-based conditions
- Campaign launch flow with simulated delivery tracking
- AI features: copy generation, NL-to-rules, churn insight, NBA
- Database seeder with 50 realistic Indian retail customers
- Full TypeScript with strict mode"

git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/xeno-crm-backend.git
git push -u origin main
```

Replace `YOUR_USERNAME` with your actual GitHub username.

---

### 8.4 — Push Frontend

```powershell
cd C:\Users\srish\xeno-crm\frontend

git init
git add .
git commit -m "feat: initial frontend - React + TypeScript + Tailwind + AI Studio

- React 18 with TypeScript and React Router v6
- JWT authentication with auto-logout on token expiry
- Dashboard: KPI cards, recharts bar/pie charts, activity feed
- Customers: paginated table with search, sort, filter, AI next-best-action
- Segments: visual rule builder + plain English AI input + live preview
- Campaigns: create with AI copy generator, launch, view delivery stats
- AI Studio: showcase page for all 5 Claude AI features
- Custom Tailwind theme with Xeno brand colors
- Responsive layout with collapsible sidebar"

git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/xeno-crm-frontend.git
git push -u origin main
```

---

## PART 9 — DEPLOYMENT

### 9.1 — MongoDB Atlas (Cloud MongoDB — Free)

1. Go to https://cloud.mongodb.com
2. Sign up for free → Create a free M0 cluster
3. Choose a provider (AWS) and region closest to you
4. Click "Create" and wait ~3 minutes
5. Under "Security" → "Database Access" → Add a user with password
6. Under "Security" → "Network Access" → Add IP Address → Allow access from anywhere (0.0.0.0/0)
7. Go to "Databases" → "Connect" → "Compass" → Copy the connection string
8. Replace `<password>` with your user password
9. Change `myFirstDatabase` to `xeno_crm`

**Save this URI** — it looks like:  
`mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/xeno_crm`

---

### 9.2 — PlanetScale (Cloud MySQL — Free)

1. Go to https://planetscale.com → Sign up
2. Create a new database → Name: `xeno-crm`
3. Click "Connect" → Choose "Node.js" → Copy the connection details
4. Click "Console" and paste your schema:
   - Open `backend/schema.sql` in Notepad
   - Copy everything EXCEPT the first two lines (`CREATE DATABASE` and `USE xeno_crm`)
   - Paste into the PlanetScale console and run

**Save the credentials** — you will need host, username, password for Render.

---

### 9.3 — Backend on Render

1. Go to https://render.com → Sign up with GitHub
2. Click "New" → "Web Service"
3. Connect your `xeno-crm-backend` GitHub repository
4. Configure:
   - **Name:** `xeno-crm-backend`
   - **Region:** Singapore (closest to India)
   - **Branch:** `main`
   - **Runtime:** Node
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm start`
   - **Plan:** Free

5. Under "Environment Variables", add ALL of these:

| Key | Value |
|-----|-------|
| `NODE_ENV` | `production` |
| `PORT` | `10000` |
| `MYSQL_HOST` | From PlanetScale connection |
| `MYSQL_PORT` | `3306` |
| `MYSQL_USER` | From PlanetScale connection |
| `MYSQL_PASSWORD` | From PlanetScale connection |
| `MYSQL_DATABASE` | `xeno_crm` |
| `MONGODB_URI` | Your Atlas connection string |
| `JWT_SECRET` | A long random string (50+ characters) |
| `JWT_EXPIRES_IN` | `7d` |
| `GEMINI_API_KEY` | Your `sk-ant-api03-...` key |
| `FRONTEND_URL` | `https://xeno-crm-frontend.vercel.app` (fill after Vercel deploy) |

6. Click "Create Web Service"
7. Wait for the first deploy (5-10 minutes)
8. **Copy your Render URL** — looks like `https://xeno-crm-backend.onrender.com`

**Run the seed on Render:**  
After deployment, go to "Shell" tab in Render dashboard:
```bash
npm run seed
```

---

### 9.4 — Frontend on Vercel

1. Go to https://vercel.com → Sign up with GitHub
2. Click "Add New" → "Project"
3. Import your `xeno-crm-frontend` repository
4. Vercel auto-detects Create React App
5. Under "Environment Variables", add:

| Key | Value |
|-----|-------|
| `REACT_APP_API_URL` | `https://xeno-crm-backend.onrender.com/api/v1` |

6. Click "Deploy"
7. Wait 2-3 minutes
8. **Copy your Vercel URL** — looks like `https://xeno-crm-frontend.vercel.app`

**Update the backend CORS:**  
Go back to Render → Environment Variables → Update `FRONTEND_URL` to your Vercel URL → Render will auto-redeploy.

---

### 9.5 — Verify Deployment

```powershell
# Test deployed backend health
Invoke-WebRequest -Uri https://xeno-crm-backend.onrender.com/health | Select-Object -ExpandProperty Content
```

Then open `https://xeno-crm-frontend.vercel.app` in your browser and log in.

---

## PART 10 — SUBMISSION READINESS REVIEW

### Features That Are Complete ✅

| Feature | Status | Notes |
|---------|--------|-------|
| User authentication (login/register) | ✅ Complete | JWT, bcrypt, 7-day tokens |
| Customer list with pagination | ✅ Complete | 15 per page, server-side |
| Customer search and filtering | ✅ Complete | By name/email/phone, churn risk |
| Customer sorting | ✅ Complete | By spend, visits, points, date |
| Add customer form | ✅ Complete | With validation |
| Customer churn risk scoring | ✅ Complete | Computed from last purchase date |
| Loyalty points system | ✅ Complete | Tracked per order |
| Segment rule builder | ✅ Complete | Visual + NL input |
| Segment preview (live count) | ✅ Complete | Runs rule against DB |
| AI segment naming | ✅ Complete | Claude generates name + description |
| NL to segment rules (AI) | ✅ Complete | Plain English → JSON rules |
| Campaign creation | ✅ Complete | With segment targeting |
| AI campaign copy generation | ✅ Complete | Channel + tone + goal aware |
| Campaign launch + delivery sim | ✅ Complete | Logs to MongoDB |
| Campaign delivery stats | ✅ Complete | Sent/delivered/opened/clicked |
| Dashboard KPIs | ✅ Complete | 4 metric cards |
| Dashboard charts | ✅ Complete | Bar + pie via recharts |
| Activity feed | ✅ Complete | MongoDB event stream |
| AI churn insight | ✅ Complete | 2-sentence analysis |
| AI next best action per customer | ✅ Complete | Per-customer recommendation |
| AI Studio page | ✅ Complete | All 5 AI features in one place |

### Features That Are Simulated (Not Real) ⚠️

| Feature | What's Simulated | Explanation |
|---------|-----------------|-------------|
| Message delivery | Fake 90% success rate | No real SMS/WhatsApp/email API. In production you'd integrate Twilio, MSG91, or SendGrid. |
| Open/click rates | Random percentages | In production these come from webhook callbacks from the messaging provider. |

### Recommended Improvements Before Submission

1. **Record a clear walkthrough video** showing all 6 pages working end-to-end.
2. **Deploy both frontend and backend** so the submission form's live URL field works.
3. **Seed the production database** after deploying (run `npm run seed` in Render shell).
4. **Test the deployed version** — local working doesn't guarantee deployed works.
5. **Add your name to the README** or a comment in the code for ownership.

---

## PART 11 — FINAL CHECKLIST

Work through this before submitting. Each item must be checked off.

### Local Development
- [ ] MySQL is installed and running
- [ ] MongoDB is installed and running as a service
- [ ] `backend/.env` file exists and all values are filled in
- [ ] `mysql -u root -p < schema.sql` ran successfully
- [ ] `npm run seed` completed with "Seed complete!" message
- [ ] `npm run dev` starts backend on port 5000 without errors
- [ ] Health check `http://localhost:5000/health` returns OK
- [ ] `frontend/.env` file exists with correct API URL
- [ ] `npm start` opens `http://localhost:3000` without compile errors
- [ ] Login with `admin@xeno.com` / `admin123` works
- [ ] Dashboard shows charts and customer count > 0
- [ ] Customers page shows 50 customers
- [ ] Segments page shows 3 pre-seeded segments
- [ ] Campaigns page shows 2 campaigns
- [ ] AI Studio page loads all 4 panels
- [ ] At least one AI feature works (requires Anthropic API key)
- [ ] Creating and launching a campaign works end to end

### Deployment
- [ ] MongoDB Atlas cluster created and connection string saved
- [ ] PlanetScale database created and schema imported
- [ ] Backend deployed on Render with all env vars set
- [ ] `npm run seed` run on Render to populate production data
- [ ] Backend health check URL works: `https://your-backend.onrender.com/health`
- [ ] Frontend deployed on Vercel with correct `REACT_APP_API_URL`
- [ ] Vercel deployment URL opens the login page
- [ ] Logged in on production URL successfully

### GitHub
- [ ] `xeno-crm-backend` repository has code pushed
- [ ] `xeno-crm-frontend` repository has code pushed
- [ ] Both repos are public
- [ ] `.env` files are NOT in either repo (covered by `.gitignore`)

### Submission Form
- [ ] Frontend live URL (Vercel) ready to paste
- [ ] Backend GitHub URL ready to paste
- [ ] Frontend GitHub URL ready to paste
- [ ] Walkthrough video recorded and uploaded
- [ ] Video transcript written (copy the script of what you say/show)
- [ ] Resume uploaded

---

## PART 12 — INTERVIEW PREP

These are the most likely technical questions and exactly how to answer them.

---

**Q: Walk me through your architecture. Why did you use two databases?**

A: "The backend is Express + TypeScript. I used MySQL as the primary database because the core data — customers, segments, campaigns — is highly relational. Segments reference customers, campaigns reference segments, orders belong to customers. I need JOIN queries and foreign key constraints for data integrity. MongoDB handles the high-volume event data: campaign delivery logs and the activity feed. Each campaign send writes one document per recipient — potentially thousands of writes in seconds. MongoDB handles that better than MySQL. I also used MongoDB's TTL index to auto-delete activity logs after 90 days so I don't accumulate stale data."

---

**Q: How does your segment rule engine work?**

A: "Segments are stored as JSON rules in MySQL — a `match` field that's either 'all' or 'any', and a `conditions` array where each condition has a `field`, `operator`, and `value`. When evaluating a segment, the `buildSegmentQuery` function in `segmentController.ts` iterates over the conditions and builds a parameterised SQL WHERE clause dynamically. For example, `{field: 'total_spent', operator: 'gte', value: 10000}` becomes `total_spent >= ?` with `10000` as the parameter. All field names are whitelisted in an allowlist array before interpolation, so there's no SQL injection risk. The beauty is the rules are just data — you can store them, modify them, and re-evaluate them at any time."

---

**Q: How did you implement JWT authentication?**

A: "On login, the backend verifies the password using bcrypt, then signs a JWT token with the user's ID, email, name, and role using `jsonwebtoken`. The token is returned to the client, which stores it in localStorage. On every subsequent request, the frontend's Axios interceptor (in `api.ts`) reads the token from localStorage and adds it as an `Authorization: Bearer <token>` header. On the backend, the `authenticate` middleware in `auth.ts` verifies the token using the same secret, extracts the payload, and attaches it to `req.user`. If the token is missing or invalid, it returns 401. The Axios interceptor also handles 401 responses by clearing localStorage and redirecting to the login page."

---

**Q: How do you use Claude AI in this project?**

A: "There are 5 AI features, all in `aiService.ts`. The key technique is structured output prompting — every prompt explicitly tells Claude to respond with JSON only and defines the exact schema. I also have a `parseJSON` helper that strips markdown code fences in case Claude wraps the JSON in backticks. For example, the campaign copy generator takes channel, tone, goal, and segment name, and asks Claude to return `{subject, body}`. The NL-to-segment converter describes all available fields and operators, takes the user's plain English query, and asks Claude to output the segment rules JSON. The next-best-action feature sends customer metrics and asks Claude for `{action, reason, priority}`. All of this makes AI outputs programmatically reliable and UI-renderable."

---

**Q: How does campaign launching work?**

A: "When you click 'Launch' on a draft campaign, the frontend calls `POST /campaigns/:id/launch`. The backend first sets the status to 'running'. Then it fetches the target customers by evaluating the segment's rules against the customers table — same rule engine as the segment builder. For each customer, it creates a delivery log document in MongoDB with the personalised message (`{{name}}` replaced with the actual name) and a status of 'delivered' or 'failed' (simulated at 90% success). After all logs are inserted, it aggregates the stats and updates the campaign row in MySQL with sent count, delivered count, opened count, and clicked count. Open and click rates are simulated — in a real system these would come from webhook callbacks from the messaging API like Twilio or MSG91. Finally, it logs the event to the MongoDB ActivityLog collection."

---

**Q: What would you do differently in production?**

A: "A few things. First, campaign sends would be asynchronous — I'd use a job queue like BullMQ rather than running synchronously in the API handler. For 100k recipients, a synchronous request would time out. Second, I'd add Redis for caching segment counts so you don't re-evaluate rules on every page load. Third, real messaging integrations via Twilio, MSG91, or SendGrid for actual delivery. Fourth, webhook endpoints to receive delivery/open/click callbacks and update MongoDB in real time. Fifth, I'd add row-level security so marketers can only see their own campaigns, not company-wide data."

---

**Q: How did you handle TypeScript in a full-stack project?**

A: "Both backend and frontend use TypeScript in strict mode. The backend uses TypeScript 5 with strict mode enabled. I defined a custom `AuthRequest` interface extending Express's `Request` to carry the authenticated user's data through middleware. The frontend uses TypeScript 4 because `react-scripts@5` doesn't support TypeScript 5. I defined all data shapes as interfaces in `types/index.ts` — `Customer`, `Segment`, `Campaign`, etc. — which makes the API responses type-safe throughout the component tree. The API service layer in `api.ts` returns typed data, so TypeScript catches any mismatch between what the API returns and what the UI expects at compile time."
