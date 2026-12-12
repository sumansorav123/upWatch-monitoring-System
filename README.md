# upWatch-monitoring-System

A multi-user website uptime monitoring system built with the MERN stack, featuring 60-second monitoring, incident detection and notifications.

UpWatch lets each registered user add their own websites and monitor them every 60 seconds. Downtime is declared only after **two consecutive failed checks**, outages/recoveries open incidents and dashboard notifications **only on actual status change**, and history is retained for **30 days** (MongoDB TTL). Security includes HttpOnly-cookie JWT auth with CSRF protection on state-changing requests, strict per-user data isolation, and layered SSRF protection (scheme/port allowlists, private-IP blocklist, DNS-rebinding-proof IP pinning, redirects not followed).

## Tech stack

- **Frontend:** React + Vite (`client/`)
- **Backend:** Node.js + Express (`server/`)
- **Database:** MongoDB Atlas via Mongoose

## Quick start

### Backend

```powershell
cd server
copy .env.example .env   # then set MONGO_URI, JWT_SECRET, CSRF_SECRET
npm install
npm start                # http://localhost:5000
```

### Frontend (dev)

```powershell
cd client
npm install
npm run dev              # http://localhost:5173 — proxies /api to the backend (same-site cookies)
```

### Production (single origin)

```powershell
cd client
npm run build            # produces client/dist
cd ..\server
$env:NODE_ENV='production'
npm start                # Express serves the SPA + API on http://localhost:5000
```

Run **exactly one** server instance: the 60-second scheduler lives in-process, so two instances would double-check every site and race incident creation.

### Tests

```powershell
cd server
npm test                 # Jest + Supertest against in-memory MongoDB (no Atlas needed)
cd ..\client
npm run build            # production build check
```

## How it works

- **Auth:** register/login sets a JWT in an HttpOnly cookie plus a CSRF token; POST/PATCH/DELETE require the `X-CSRF-Token` header. Safe GETs need the cookie only.
- **Monitoring:** a 60-second scheduler checks active websites with bounded concurrency (max 5 in flight, no overlapping ticks). Each check is pinned to a validated public IP (no DNS-rebinding window), times out after 10 s, and caps responses at 1 MB.
- **HTTP semantics:** 2xx and 3xx = up (redirects are never followed — a 3xx just proves the origin answered). 4xx and 5xx = failed check, counted toward the two-failure rule, with the HTTP status code stored and shown in the detail table. DNS/connection/timeout failures store a null code plus the error message.
- **Status changes:** 1 failure → still up (counter increments). 2 consecutive failures → down + incident opened. First success after down → recovered + incident resolved. No change → no incident, no notification.
- **Auth throttling:** login/register are capped at 10 attempts per 15 minutes per IP (in-memory; resets on restart, correct for the single-instance deployment).
- **Stats:** uptime % and average response time are computed from `MonitorHistory` over the last 24 h.
- **Deployment cookies:** prefer same-site (Express serves the built frontend): dev uses the Vite `/api` proxy; production same-site uses `Secure` + `SameSite=Strict` with no CORS needed. Cross-site mode (`COOKIE_MODE=cross_site`) uses `SameSite=None; Secure` with a credentialed CORS allowlist.

## Environment

| Variable | Where | Purpose |
|---|---|---|
| `PORT` | server | backend port (default 5000) |
| `MONGO_URI` | server | MongoDB Atlas connection string |
| `JWT_SECRET` / `CSRF_SECRET` | server | signing secrets |
| `COOKIE_MODE` | server | `same_site` (default) or `cross_site` |
| `CORS_ORIGIN` | server | frontend origin for cross-site mode |
| `VITE_API_URL` | client | backend URL for cross-site mode; empty for same-site/proxy |

## Deferred / not in MVP

Email notifications, password reset, and rate limiting are intentionally deferred (per the 40-hour plan). `npm audit` currently reports react-router findings in the client (see audit output); the planned fix is a tested react-router-dom v7 upgrade — not applied blindly.
