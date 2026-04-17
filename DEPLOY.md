# 🚀 StockMate Pro — Deployment Guide

## Architecture

```
┌──────────────┐     ┌──────────────────────┐     ┌────────────┐
│  Vercel CDN  │────▶│  Supabase (Postgres)  │◀───│ Cloudinary │
│  React SPA   │     │  Auth + Realtime      │     │  Images    │
└──────────────┘     └──────────────────────┘     └────────────┘
```

---

## 1. Supabase Setup

### 1.1 Create Project
1. Go to [supabase.com](https://supabase.com) → **New Project**
2. Name: `stockmate-pro`
3. Region: **Southeast Asia (Singapore)**
4. Generate a strong DB password → **save it**

### 1.2 Run Migrations (SQL Editor)
Run these in order via **SQL Editor**:

| # | File | Purpose |
|---|------|---------|
| 1 | `001_*` → `014_*` | Core schema (users, customers, products, orders) |
| 2 | `015_inventory_management.sql` | Stock imports, movements, suppliers |
| 3 | `016_smart_alerts.sql` | Notifications, alert configs, check functions |
| 4 | `017_analytics_settings.sql` | Analytics RPCs, app_settings table |
| 5 | `018_rls_policies.sql` | Row Level Security on all tables |
| 6 | `019_seed_production.sql` | Default categories, tags, configs |

### 1.3 Create Admin User
1. Dashboard → **Authentication** → **Users** → **Add User**
2. Email: `admin@stockmate.vn`
3. Password: `StockMate@Admin2026!` (change immediately after first login)
4. Copy the **User UID**
5. In SQL Editor, run:
```sql
INSERT INTO users (id, full_name, email, role) VALUES
  ('PASTE_UUID_HERE', 'Admin StockMate', 'admin@stockmate.vn', 'ADMIN');
```

### 1.4 Enable Realtime
Dashboard → **Database** → **Replication** → Toggle ON for `notifications` table.

### 1.5 Get API Keys
Dashboard → **Settings** → **API**:
- Copy **Project URL** → `VITE_SUPABASE_URL`
- Copy **anon public** key → `VITE_SUPABASE_ANON_KEY`

---

## 2. Cloudinary Setup

1. [cloudinary.com](https://cloudinary.com) → Create free account
2. Dashboard → copy **Cloud Name** → `VITE_CLOUDINARY_CLOUD_NAME`
3. Settings → **Upload Presets** → Create:
   - Name: `stockmate_products`
   - Mode: **Unsigned**
   - Format: `webp` (auto)
   - Max resolution: `800 × 800`

---

## 3. Frontend Deploy (Vercel)

### Option A: Vercel (Recommended)
```bash
# 1. Push to GitHub
git add -A && git commit -m "StockMate Pro v1.0" && git push

# 2. Deploy
npx vercel --prod
```

Or via dashboard:
1. [vercel.com](https://vercel.com) → **Import Project** → Select repo
2. Framework: **Vite**
3. **Environment Variables** → Add:
   ```
   VITE_SUPABASE_URL=https://xxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJxxx...
   VITE_CLOUDINARY_CLOUD_NAME=your_cloud
   VITE_APP_NAME=StockMate Pro
   ```
4. Deploy → `https://stockmate-xxx.vercel.app`
5. Optional: **Settings** → **Domains** → Add custom domain

### Option B: Docker + VPS
```bash
# Build
docker build -t stockmate-pro .

# Run
docker run -d -p 80:80 \
  --name stockmate \
  stockmate-pro
```

### Option C: Railway
1. [railway.app](https://railway.app) → **New Project** → Deploy from GitHub
2. Add env variables
3. Auto-deploys on push

---

## 4. Post-Deploy Checklist

| # | Task | Status |
|---|------|--------|
| 1 | ✅ Database migrations executed | ☐ |
| 2 | ✅ Admin user created & can login | ☐ |
| 3 | ✅ Change default admin password | ☐ |
| 4 | ✅ Cloudinary upload works (product images) | ☐ |
| 5 | ✅ Supabase Realtime working (notification bell) | ☐ |
| 6 | ✅ All pages load without errors | ☐ |
| 7 | ✅ Mobile responsive (Chrome DevTools) | ☐ |
| 8 | ✅ Custom domain + HTTPS configured | ☐ |

---

## 5. Maintenance

### Database Backups
Supabase automatically backs up daily (Pro plan). For free tier:
```sql
-- Export via pg_dump
pg_dump -h db.xxx.supabase.co -U postgres -d postgres > backup.sql
```

### Alert Cron (Supabase Pro)
```sql
-- Enable pg_cron extension
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Run alert checks every 2 hours
SELECT cron.schedule('alert-checks', '0 */2 * * *', 'SELECT run_all_alert_checks()');

-- Run birthday check daily at 7 AM (UTC+7 = midnight UTC)
SELECT cron.schedule('birthday-check', '0 0 * * *', 'SELECT check_birthday_alerts()');
```

### Monitoring
- **Supabase Dashboard** → Usage metrics, slow queries
- **Vercel Analytics** → Web Vitals, traffic
- **Cloudinary Dashboard** → Storage usage, bandwidth

---

## File Structure Reference
```
crm-kho/
├── vercel.json          # Vercel deploy config
├── Dockerfile           # Docker multi-stage build
├── nginx.conf           # Nginx SPA config
├── railway.toml         # Railway deploy config
├── .env.example         # Environment template
├── supabase/migrations/
│   ├── 018_rls_policies.sql
│   └── 019_seed_production.sql
└── src/                 # React + TypeScript app
```
