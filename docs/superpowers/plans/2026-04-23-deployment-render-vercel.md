# Deployment Plan: Render + Vercel

> **For agentic workers:** This is a deployment guide, not code. Follow step-by-step manually.

**Goal:** Deploy AstraNet to production with Vercel (frontend) and Render (backend + database)

**Architecture:**
- Frontend → Vercel (free static hosting)
- Backend API → Render Web Service (free tier)
- PostgreSQL → Render Managed Database (free tier)
- Redis → Render Managed Database (free tier) or UplinkQL

---

## Architecture

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   Vercel    │────▶│   Render   │────▶│ PostgreSQL  │
│  (Frontend)│     │  (Backend) │     │  (Database) │
└─────────────┘     └─────────────┘     └─────────────┘
                            │
                            ▼
                      ┌─────────────┐
                      │    Redis    │
                      │  (Queue)   │
                      └─────────────┘
```

---

## Plan for Deployment

### Task 1: Prepare Backend for Production

**Files:**
- Modify: `backend/src/config/index.ts`
- Modify: `backend/package.json`
- Create: `backend/Dockerfile` (for Render)

- [ ] **Step 1: Update config for production URLs**

In `backend/src/config/index.ts`, update CORS to use environment variable:
```typescript
cors: {
  origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
},
```

- [ ] **Step 2: Update package.json scripts**

```json
"scripts": {
  "dev": "tsx watch src/index.ts",
  "build": "tsc",
  "start": "node dist/index.js",
  "db:generate": "prisma generate",
  "db:push": "prisma db push"
}
```

- [ ] **Step 3: Create Dockerfile for Render**

Create `backend/Dockerfile`:
```dockerfile
FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY prisma ./prisma/
RUN npx prisma generate

COPY dist ./dist/

EXPOSE 3000

CMD ["node", "dist/index.js"]
```

---

### Task 2: Prepare Frontend for Production

**Files:**
- Modify: `frontend/vite.config.ts`
- Modify: `frontend/src/services/api.ts`

- [ ] **Step 1: Update API base URL for production**

In `frontend/src/services/api.ts`, use environment variable:
```typescript
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000/api',
});
```

- [ ] **Step 2: Create .env.production**

Create `frontend/.env.production`:
```
VITE_API_URL=https://your-backend.onrender.com/api
```

- [ ] **Step 3: Update vite.config.ts for Vercel** (already compatible)

Vercel automatically handles Vite deployments.

---

### Task 3: Deploy Backend to Render

- [ ] **Step 1: Push code to GitHub**

```bash
git add .
git commit -m "deploy: prepare for production"
git push origin dev
```

- [ ] **Step 2: Create Render Web Service**

1. Go to [render.com dashboard](https://dashboard.render.com)
2. Click "New +" → "Web Service"
3. Connect your GitHub repository
4. Configure:
   - Instance Type: **Free** (or $7/month for always-on)
   - Build Command: `npm run build`
   - Start Command: `npm run start`
   - Environment: `Node`

- [ ] **Step 3: Add Environment Variables in Render**

```
DATABASE_URL=postgresql://... (from Render DB)
REDIS_URL=redis://... (from Render Redis)
JWT_SECRET=your-secure-random-string
CORS_ORIGIN=https://your-project.vercel.app
```

- [ ] **Step 4: Create PostgreSQL Database**

1. Go to Render → "New +" → "PostgreSQL"
2. Configure:
   - Instance Type: **Free**
3. Copy connection string to `DATABASE_URL`

- [ ] **Step 5: Create Redis (optional)**

1. Go to Render → "New +" → "Redis"
2. Configure: **Free** (or use $5/month for persistence)
3. Copy connection URL

---

### Task 4: Deploy Frontend to Vercel

- [ ] **Step 1: Connect GitHub to Vercel**

1. Go to [vercel.com](https://vercel.com)
2. Click "Add New..." → "Project"
3. Import your GitHub repository

- [ ] **Step 2: Configure Vercel**

1. Framework Preset: **Vite** (or React)
2. Build Command: `npm run build`
3. Output Directory: `dist`

- [ ] **Step 3: Add Environment Variables**

```
VITE_API_URL=https://your-backend.onrender.com/api
```

---

### Task 5: Test Production Deployment

- [ ] **Step 1: Test backend health**

```bash
curl https://your-backend.onrender.com/api/health
```

- [ ] **Step 2: Test frontend**

Open: `https://your-project.vercel.app`

- [ ] **Step 3: Test user registration**

Register a new user and verify login works.

---

## Service Links (Example)

After deployment, you'll have:
- Frontend: `https://astranet-frontend.vercel.app`
- Backend: `https://astranet-backend.onrender.com`
- Database: `astranet-db.render.cloud`

---

## Cost Summary

| Service | Free Tier | Notes |
|--------|----------|-------|
| Vercel | ✅ Yes | Static hosting |
| Render Web Service | ⚠️ Sleeps after 15 min | $7/month for always-on |
| Render PostgreSQL | ✅ Yes | 1 database, 90 day limit |
| Render Redis | ⚠️ $5/month | Or use UplinkQL free |

Total: **$5/month minimum** (or $12/month for fully running)

---

**Plan complete.** Save this as reference and follow Tasks step-by-step.

**Need help with a specific step?**