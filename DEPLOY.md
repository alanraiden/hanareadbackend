# network-api — EC2 Deployment Guide

Shared Express + MongoDB backend for the HanaReads novel network.
One backend, up to 5 Next.js frontends, one MongoDB Atlas database.

---

## Architecture

```
hanareads.com (Vercel)  ──┐
site2.com     (Vercel)  ──┤──▶  network-api EC2 (Port 4000 → Nginx → HTTPS)
site3.com     (Vercel)  ──┘             │
                                        ▼
                               MongoDB Atlas (shared with idenwebstudio)
```

---

## 1. EC2 Setup (Ubuntu 22.04)

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node 20
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# Install PM2 globally
sudo npm install -g pm2

# Install Nginx
sudo apt install -y nginx

# Create log directory
sudo mkdir -p /var/log/network-api
sudo chown ubuntu:ubuntu /var/log/network-api
```

---

## 2. Deploy the Code

```bash
# Clone or copy project to EC2
git clone https://github.com/YOUR_REPO/network-api.git /home/ubuntu/network-api
cd /home/ubuntu/network-api

# Install dependencies
npm install --omit=dev

# Create .env from template
cp .env.example .env
nano .env   # fill in MONGODB_URI, JWT_SECRET, GOOGLE_CLIENT_ID, OWNER_EMAIL, ALLOWED_ORIGINS
```

---

## 3. Start with PM2

```bash
cd /home/ubuntu/network-api

# Start
pm2 start ecosystem.config.js

# Save so it restarts on reboot
pm2 save
pm2 startup   # run the command it prints

# Useful commands
pm2 status
pm2 logs network-api
pm2 restart network-api
```

---

## 4. Nginx + HTTPS

```bash
# Copy the nginx config
sudo cp nginx.conf /etc/nginx/sites-available/network-api
sudo ln -s /etc/nginx/sites-available/network-api /etc/nginx/sites-enabled/

# Test config
sudo nginx -t

# Reload
sudo systemctl reload nginx

# Get SSL cert (replace with your subdomain)
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d network-api.idenwebstudio.online
```

---

## 5. MongoDB Atlas

No changes needed to Atlas — this backend connects to the **same cluster** as idenwebstudio.online.

Just make sure the new EC2 instance's **public IP is whitelisted** in Atlas:
- Atlas Dashboard → Network Access → Add IP Address → paste your EC2 Elastic IP

The `sites` field added to novels is a non-breaking addition:
- Existing idenwebstudio novels have `sites: []` by default
- `sites: []` means "show on ALL sites" — so everything keeps working on idenwebstudio
- When you want genre-specific content later, set `sites: ["hanareads"]` on those novels

---

## 6. Vercel Frontend Setup

For each frontend site (hanareads, site2, site3 ...):

```
NEXT_PUBLIC_API_URL=https://network-api.idenwebstudio.online
NEXT_PUBLIC_SITE_ID=hanareads
NEXT_PUBLIC_SITE_NAME=HanaReads
NEXT_PUBLIC_GOOGLE_CLIENT_ID=your-google-client-id
```

- Deploy each frontend as a **separate Vercel project** pointing to the same GitHub repo
- Each project gets its own `NEXT_PUBLIC_SITE_ID` env var
- The backend uses that `site` query param to filter novels (when sites[] filtering is needed)

---

## 7. CORS — Adding a New Site

In your `.env` on EC2:

```
ALLOWED_ORIGINS=https://hanareads.com,https://site2.com,https://site3.com,https://site4.com
```

Then restart the backend:

```bash
pm2 restart network-api
```

No code changes needed — CORS is fully config-driven.

---

## API Route Reference

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| GET | `/health` | — | Health check |
| POST | `/api/auth/google` | — | Google Sign-In |
| POST | `/api/auth/register` | — | Email register |
| POST | `/api/auth/login` | — | Email login |
| GET | `/api/auth/me` | ✓ | Current user |
| GET | `/api/novels` | — | List novels (filters: site, genre, status, sort, search, page) |
| GET | `/api/novels/trending` | — | Weekly trending |
| GET | `/api/novels/:slug` | — | Novel detail |
| POST | `/api/novels` | admin | Create novel |
| PATCH | `/api/novels/:slug` | admin | Update novel |
| DELETE | `/api/novels/:slug` | admin | Delete novel |
| POST | `/api/novels/:slug/rate` | ✓ | Rate novel (1-5) |
| GET | `/api/chapters/:slug` | — | Chapter list (no content) |
| GET | `/api/chapters/:slug/:num` | — | Read chapter |
| POST | `/api/chapters/:slug` | admin | Add chapter |
| DELETE | `/api/chapters/:slug/:num` | admin | Delete chapter |
| GET | `/api/users/bookmarks` | ✓ | List bookmarks |
| POST | `/api/users/bookmarks/:id` | ✓ | Add bookmark |
| DELETE | `/api/users/bookmarks/:id` | ✓ | Remove bookmark |
| GET | `/api/search` | — | Search (q, site, page) |
| GET | `/api/comments` | — | Get comments (novelId, chapterNum) |
| POST | `/api/comments` | ✓ | Post comment |
| POST | `/api/comments/:id/like` | ✓ | Like/unlike comment |
| DELETE | `/api/comments/:id` | ✓/admin | Delete comment |
