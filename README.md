# UpWatch

UpWatch is a multi-user website uptime monitor. Users can register, add and manage websites, see recent checks and 24-hour availability metrics, and review outage and recovery incidents.

The server checks active websites every 60 seconds. It declares an outage after two consecutive failed checks and creates or resolves an incident only when the declared status changes.

## Features

- Account registration, login, logout, and profile updates.
- Website creation, URL/name editing, activation toggles, and deletion.
- Per-user website, history, stats, and incident isolation.
- Monitoring history with HTTP status and response-time data.
- Outage and recovery notifications generated from incident transitions.
- Responsive React interface, charts, and toast notifications.
- CSRF protections, authentication throttling, and SSRF checks for monitored URLs.

## Technology

- **Client:** React 19, Vite 6, Tailwind CSS, Lucide React, Recharts, React Router, Axios.
- **Server:** Node.js, Express 4, Mongoose, JWT, bcryptjs.
- **Database:** MongoDB (MongoDB Atlas is supported).
- **Tests:** Jest, Supertest, and `mongodb-memory-server`.

## Repository layout

```text
client/
  src/
    components/       Shared navigation, cards, and UI components
    context/          Authentication and toast contexts
    layout/           Application layout
    pages/            Dashboard, auth, website, incident, and profile screens
    utils/            Client formatting helpers
    App.jsx
    api.js
    index.css
    main.jsx
  .env.example
  package.json
  vite.config.js
server/
  config/             Database, cookies, and proxy trust configuration
  controllers/        Auth, website, and monitoring request handlers
  middleware/         Auth, CSRF, SSRF, validation, and rate limiting
  models/             User, Website, MonitorHistory, and Incident schemas
  routes/             Auth, website, and monitor API routes
  tests/              Jest and Supertest suites
  utils/              CSRF, URL checks, site checks, and monitor scheduler
  .env.example
  package.json
  server.js
README.md
```

## Prerequisites and installation

Install Node.js with npm and have a MongoDB database available. The project does not pin a minimum Node.js version.

Install the client and server dependencies from their respective directories:

```powershell
cd server
npm install
Copy-Item .env.example .env
```

Edit `server/.env` with your MongoDB connection string and newly generated secret values. Do not commit `.env` or use the sample placeholders as production secrets.

```powershell
cd ..\client
npm install
```

### MongoDB Atlas

1. Create an Atlas cluster and database user.
2. Configure Atlas Network Access to allow the address of the machine running UpWatch.
3. Copy the application connection string from Atlas and put it in `MONGO_URI` in `server/.env`, replacing the username, password, cluster host, and database placeholders. Keep the URI private.
4. Set distinct, long random values for `JWT_SECRET` and `CSRF_SECRET`.

The Jest database-dependent suites use `mongodb-memory-server`; they do not use `MONGO_URI` and do not write to Atlas. A MongoDB binary may need to be downloaded the first time these tests run. The database startup/connection hooks allow up to three minutes for that first download and startup; individual tests retain their own timeouts.

## Environment variables

| Variable | Used by | Default / purpose |
|---|---|---|
| `PORT` | Server | `5000`; HTTP listen port. |
| `MONGO_URI` | Server | Required MongoDB connection URI. |
| `JWT_SECRET` | Server | Required signing secret for the authentication JWT. |
| `CSRF_SECRET` | Server | Listed in the server sample environment for a separate secret; session CSRF tokens are generated using Node's cryptographic random bytes. |
| `COOKIE_MODE` | Server | `same_site` by default; `cross_site` configures `SameSite=None; Secure` cookies. |
| `CORS_ORIGIN` | Server | One allowed origin for credentialed CORS; defaults to `http://localhost:5173`. |
| `TRUST_PROXY` | Server | Defaults to `false`. Accepts `false` or a non-negative integer hop count, e.g. `1`. |
| `VITE_API_URL` | Client | Empty by default; set to the API origin only for a separately hosted client. |

`TRUST_PROXY` controls how Express resolves `req.ip`, which is used by the login and registration rate limiter. Set a hop count only when the reverse-proxy chain is controlled and its number of hops is known and consistent. Do not set it to `true`: that value is rejected. When directly exposed to clients, leave it unset or set it to `false`; otherwise forwarded headers could be trusted from an untrusted source.

`server/.env.example` contains placeholders only. Choose real secrets locally or in the deployment's secret manager; do not put credentials in this README.

## Local development

Start the Express API after configuring MongoDB:

```powershell
cd server
npm start
```

In another terminal, start Vite:

```powershell
cd client
npm run dev
```

Open the Vite URL shown in the terminal (normally `http://localhost:5173`). Vite proxies `/api` requests to `http://localhost:5000`, so the development client and API use the same site for cookie-based authentication.

## Production and hosting

For the built-in single-origin setup, build the client and start one server process:

```powershell
cd client
npm run build
cd ..\server
npm start
```

When `client/dist/index.html` exists, Express serves the built client and API from the same origin. Configure production environment variables outside source control, set `NODE_ENV=production` in the hosting environment, and provide HTTPS so secure authentication cookies can be sent. This repository does not define a provider-specific deployment pipeline or guarantee availability of any particular hosting platform.

Run one server instance: the 60-second monitor scheduler and rate-limit store are in memory and local to a process. Multiple instances would run independent schedulers and would not share rate-limit state.

For a separately hosted frontend, configure `VITE_API_URL`, `CORS_ORIGIN`, and `COOKIE_MODE=cross_site` consistently. Cross-site cookies require HTTPS (`Secure`) and a precisely configured allowed origin. The application allows one configured CORS origin.

## Authentication and request protections

- Login and registration issue a seven-day JWT in an HttpOnly cookie. Passwords are hashed with bcrypt.
- Mutating authenticated requests require a CSRF cookie value echoed in the `X-CSRF-Token` header. The CSRF comparison is timing-safe; safe GET requests do not require the header.
- Website and monitoring routes are authenticated. Controller queries scope website and monitoring data to the authenticated user's ID; requests for another user's website return not found.
- Website URLs are restricted to HTTP/HTTPS and ports 80/443. Localhost, private, reserved, loopback, link-local, and metadata addresses are blocked. DNS results are validated and the monitor pins connections to the validated IP; redirects are not followed.
- Login and registration are limited to 10 attempts per IP per 15 minutes. The limiter uses Express `req.ip`, whose proxy interpretation is controlled by `TRUST_PROXY`. The default in-memory limiter resets on restart and is not shared across instances.
# UpWatch

UpWatch is a multi-user website uptime monitor. Users can register, add and manage websites, see recent checks and 24-hour availability metrics, and review outage and recovery incidents.

The server checks active websites every 60 seconds. It declares an outage after two consecutive failed checks and creates or resolves an incident only when the declared status changes.

## Features

- Account registration, login, logout, and profile updates.
- Website creation, URL/name editing, activation toggles, and deletion.
- Per-user website, history, stats, and incident isolation.
- Monitoring history with HTTP status and response-time data.
- Outage and recovery notifications generated from incident transitions.
- Responsive React interface, charts, and toast notifications.
- CSRF protections, authentication throttling, and SSRF checks for monitored URLs.

## Technology

- **Client:** React 19, Vite 6, Tailwind CSS, Lucide React, Recharts, React Router, Axios.
- **Server:** Node.js, Express 4, Mongoose, JWT, bcryptjs.
- **Database:** MongoDB (MongoDB Atlas is supported).
- **Tests:** Jest, Supertest, and `mongodb-memory-server`.

## Repository layout

```text
client/
  src/
    components/       Shared navigation, cards, and UI components
    context/          Authentication and toast contexts
    layout/           Application layout
    pages/            Dashboard, auth, website, incident, and profile screens
    utils/            Client formatting helpers
    App.jsx
    api.js
    index.css
    main.jsx
  .env.example
  package.json
  vite.config.js
server/
  config/             Database, cookies, and proxy trust configuration
  controllers/        Auth, website, and monitoring request handlers
  middleware/         Auth, CSRF, SSRF, validation, and rate limiting
  models/             User, Website, MonitorHistory, and Incident schemas
  routes/             Auth, website, and monitor API routes
  tests/              Jest and Supertest suites
  utils/              CSRF, URL checks, site checks, and monitor scheduler
  .env.example
  package.json
  server.js
README.md
```

## Prerequisites and installation

Install Node.js with npm and have a MongoDB database available. The project does not pin a minimum Node.js version.

Install the client and server dependencies from their respective directories:

```powershell
cd server
npm install
Copy-Item .env.example .env
```

Edit `server/.env` with your MongoDB connection string and newly generated secret values. Do not commit `.env` or use the sample placeholders as production secrets.

```powershell
cd ..\client
npm install
```

### MongoDB Atlas

1. Create an Atlas cluster and database user.
2. Configure Atlas Network Access to allow the address of the machine running UpWatch.
3. Copy the application connection string from Atlas and put it in `MONGO_URI` in `server/.env`, replacing the username, password, cluster host, and database placeholders. Keep the URI private.
4. Set distinct, long random values for `JWT_SECRET` and `CSRF_SECRET`.

The Jest database-dependent suites use `mongodb-memory-server`; they do not use `MONGO_URI` and do not write to Atlas. A MongoDB binary may need to be downloaded the first time these tests run. The database startup/connection hooks allow up to three minutes for that first download and startup; individual tests retain their own timeouts.

## Environment variables

| Variable | Used by | Default / purpose |
|---|---|---|
| `PORT` | Server | `5000`; HTTP listen port. |
| `MONGO_URI` | Server | Required MongoDB connection URI. |
| `JWT_SECRET` | Server | Required signing secret for the authentication JWT. |
| `CSRF_SECRET` | Server | Listed in the server sample environment for a separate secret; session CSRF tokens are generated using Node's cryptographic random bytes. |
| `COOKIE_MODE` | Server | `same_site` by default; `cross_site` configures `SameSite=None; Secure` cookies. |
| `CORS_ORIGIN` | Server | One allowed origin for credentialed CORS; defaults to `http://localhost:5173`. |
| `TRUST_PROXY` | Server | Defaults to `false`. Accepts `false` or a non-negative integer hop count, e.g. `1`. |
| `VITE_API_URL` | Client | Empty by default; set to the API origin only for a separately hosted client. |

`TRUST_PROXY` controls how Express resolves `req.ip`, which is used by the login and registration rate limiter. Set a hop count only when the reverse-proxy chain is controlled and its number of hops is known and consistent. Do not set it to `true`: that value is rejected. When directly exposed to clients, leave it unset or set it to `false`; otherwise forwarded headers could be trusted from an untrusted source.

`server/.env.example` contains placeholders only. Choose real secrets locally or in the deployment's secret manager; do not put credentials in this README.

## Local development

Start the Express API after configuring MongoDB:

```powershell
cd server
npm start
```

In another terminal, start Vite:

```powershell
cd client
npm run dev
```

Open the Vite URL shown in the terminal (normally `http://localhost:5173`). Vite proxies `/api` requests to `http://localhost:5000`, so the development client and API use the same site for cookie-based authentication.

## Production and hosting

For the built-in single-origin setup, build the client and start one server process:

```powershell
cd client
npm run build
cd ..\server
npm start
```

When `client/dist/index.html` exists, Express serves the built client and API from the same origin. Configure production environment variables outside source control, set `NODE_ENV=production` in the hosting environment, and provide HTTPS so secure authentication cookies can be sent. This repository does not define a provider-specific deployment pipeline or guarantee availability of any particular hosting platform.

Run one server instance: the 60-second monitor scheduler and rate-limit store are in memory and local to a process. Multiple instances would run independent schedulers and would not share rate-limit state.

For a separately hosted frontend, configure `VITE_API_URL`, `CORS_ORIGIN`, and `COOKIE_MODE=cross_site` consistently. Cross-site cookies require HTTPS (`Secure`) and a precisely configured allowed origin. The application allows one configured CORS origin.

## Authentication and request protections

- Login and registration issue a seven-day JWT in an HttpOnly cookie. Passwords are hashed with bcrypt.
- Mutating authenticated requests require a CSRF cookie value echoed in the `X-CSRF-Token` header. The CSRF comparison is timing-safe; safe GET requests do not require the header.
- Website and monitoring routes are authenticated. Controller queries scope website and monitoring data to the authenticated user's ID; requests for another user's website return not found.
- Website URLs are restricted to HTTP/HTTPS and ports 80/443. Localhost, private, reserved, loopback, link-local, and metadata addresses are blocked. DNS results are validated and the monitor pins connections to the validated IP; redirects are not followed.
- Login and registration are limited to 10 attempts per IP per 15 minutes. The limiter uses Express `req.ip`, whose proxy interpretation is controlled by `TRUST_PROXY`. The default in-memory limiter resets on restart and is not shared across instances.

## Data models and monitoring

- **User:** unique username and email, plus a bcrypt-hashed password.
- **Website:** owner, name, URL, active flag, last declared status, and consecutive failure count.
- **MonitorHistory:** per-check status, HTTP status code, response time, error, owner, and check time. MongoDB TTL indexing retains records for approximately 30 days.
- **Incident:** outage start, status, and optional resolution time, scoped to a website and owner.

The scheduler runs every 60 seconds, has a maximum of five concurrent checks, and prevents overlapping ticks in one process. A check times out after 10 seconds and caps response data at 1 MB. HTTP 2xx and 3xx responses count as up; 4xx/5xx and network errors count as failed. The first consecutive failure does not change an up site's declared status; the second opens an incident. A successful check after a declared outage resolves the open incident. Repeated checks without a status transition do not create duplicate incidents.

The dashboard's uptime percentage and average response time are calculated from the last 24 hours of history. An average is calculated from successful checks with a response time.

## API reference

All API paths are mounted under `/api`. Endpoints marked authenticated require the JWT cookie. Mutating authenticated endpoints also require the CSRF header unless stated otherwise.

| Method | Path | Access / behavior |
|---|---|---|
| `GET` | `/health` | Public health response. |
| `POST` | `/api/auth/register` | Public; rate-limited registration. |
| `POST` | `/api/auth/login` | Public; rate-limited login. |
| `POST` | `/api/auth/logout` | Authenticated; CSRF required; clears session cookies. |
| `GET` | `/api/auth/me` | Authenticated; returns current user. |
| `PATCH` | `/api/auth/me` | Authenticated; CSRF required; updates username and/or password. |
| `GET` | `/api/websites` | Authenticated; lists the current user's websites. |
| `POST` | `/api/websites` | Authenticated; CSRF required; creates a URL-validated website. |
| `GET` | `/api/websites/:id` | Authenticated; returns an owned website and recent history. |
| `PATCH` | `/api/websites/:id` | Authenticated; CSRF required; updates name, URL, or active state. A changed URL is validated. |
| `DELETE` | `/api/websites/:id` | Authenticated; CSRF required; deletes the owned website and its history/incidents. |
| `GET` | `/api/monitor/stats` | Authenticated; per-user, 24-hour statistics. |
| `GET` | `/api/monitor/notifications` | Authenticated; recent per-user outage/recovery events; optional `limit` (default 20, max 100). |
| `GET` | `/api/monitor/history/:websiteId` | Authenticated owner-only history; optional `since` ISO date, default last 24 hours. |

## Tests and build

Run from the repository root:

```powershell
npm --prefix server test
npm --prefix client run build
```

The backend tests use isolated in-memory MongoDB servers, with an explicit three-minute timeout for database startup/connection hooks; they do not connect to Atlas. Some monitoring/URL integration tests make external requests to `example.com` and therefore require network access. The client build writes production assets to `client/dist`.

## Manual browser verification checklist

- Register an account, log out, and log back in; confirm protected pages require authentication.
- Add a public website and verify it appears in the dashboard and detail view.
- Try a blocked local/private URL and confirm it is rejected.
- Edit the website name or URL, pause/resume monitoring, and delete it.
- Check that another account cannot see the first account's websites or history.
- Verify dashboard stats, check history, and profile updates.
- Exercise an outage followed by recovery, then confirm one incident and the recovery notification appear on status transitions.
- Confirm mutations without the CSRF header fail, and test the deployed cookie behavior over HTTPS.

Browser verification requires a running server, a reachable MongoDB instance, and enough time for monitor checks. It is not performed by the automated build commands.

## Known limitations and troubleshooting

- **Tests time out before Mongo starts:** the first `mongodb-memory-server` run can download its MongoDB binary. Allow network access for that download and rerun the test command; only database setup hooks have a three-minute limit, not all tests.
- **MongoDB connection fails at startup:** check that `MONGO_URI` is set and valid, the Atlas database user can access the database, and the current client IP is allowed in Atlas Network Access.
- **Login rate limits persist unexpectedly:** the limiter is per process and resets on restart; tests use isolated app instances. `X-Forwarded-For` is not trusted by default. Only configure a verified proxy hop count when actually behind a trusted proxy.
- **Monitored target fails validation:** only HTTP/HTTPS on ports 80/443 is accepted; private and reserved destinations and redirects are blocked by design.
- **Monitoring is delayed or duplicated across hosts:** monitoring runs on the server's 60-second in-process scheduler. Keep one server instance for this implementation.
- **No history or uptime value yet:** history begins after checks run; the dashboard computes statistics over a rolling 24-hour window.
- **No email or external notification delivery:** notifications are in-app incident/recovery events only.

## Application Screenshots

### Dashboard
Monitor all registered websites, view current availability, uptime statistics, response times, and status distribution.

![UpWatch Dashboard](docs/screenshots/dashboard.webp)

### Incident History
Review outage incidents, when they started, whether they are resolved, and their duration.

![UpWatch Incident History](docs/screenshots/incidents.webp)

### Website Details
Inspect an individual website's uptime, average response time, latest HTTP status, and monitoring charts.

![UpWatch Website Details](docs/screenshots/website-details.webp)

### Recent Monitoring Checks
Review individual checks, including timestamps, UP/DOWN status, HTTP status codes, response times, and errors.

![UpWatch Recent Checks](docs/screenshots/recent-checks.webp)

## Data models and monitoring

- **User:** unique username and email, plus a bcrypt-hashed password.
- **Website:** owner, name, URL, active flag, last declared status, and consecutive failure count.
- **MonitorHistory:** per-check status, HTTP status code, response time, error, owner, and check time. MongoDB TTL indexing retains records for approximately 30 days.
- **Incident:** outage start, status, and optional resolution time, scoped to a website and owner.

The scheduler runs every 60 seconds, has a maximum of five concurrent checks, and prevents overlapping ticks in one process. A check times out after 10 seconds and caps response data at 1 MB. HTTP 2xx and 3xx responses count as up; 4xx/5xx and network errors count as failed. The first consecutive failure does not change an up site's declared status; the second opens an incident. A successful check after a declared outage resolves the open incident. Repeated checks without a status transition do not create duplicate incidents.

The dashboard's uptime percentage and average response time are calculated from the last 24 hours of history. An average is calculated from successful checks with a response time.

## API reference

All API paths are mounted under `/api`. Endpoints marked authenticated require the JWT cookie. Mutating authenticated endpoints also require the CSRF header unless stated otherwise.

| Method | Path | Access / behavior |
|---|---|---|
| `GET` | `/health` | Public health response. |
| `POST` | `/api/auth/register` | Public; rate-limited registration. |
| `POST` | `/api/auth/login` | Public; rate-limited login. |
| `POST` | `/api/auth/logout` | Authenticated; CSRF required; clears session cookies. |
| `GET` | `/api/auth/me` | Authenticated; returns current user. |
| `PATCH` | `/api/auth/me` | Authenticated; CSRF required; updates username and/or password. |
| `GET` | `/api/websites` | Authenticated; lists the current user's websites. |
| `POST` | `/api/websites` | Authenticated; CSRF required; creates a URL-validated website. |
| `GET` | `/api/websites/:id` | Authenticated; returns an owned website and recent history. |
| `PATCH` | `/api/websites/:id` | Authenticated; CSRF required; updates name, URL, or active state. A changed URL is validated. |
| `DELETE` | `/api/websites/:id` | Authenticated; CSRF required; deletes the owned website and its history/incidents. |
| `GET` | `/api/monitor/stats` | Authenticated; per-user, 24-hour statistics. |
| `GET` | `/api/monitor/notifications` | Authenticated; recent per-user outage/recovery events; optional `limit` (default 20, max 100). |
| `GET` | `/api/monitor/history/:websiteId` | Authenticated owner-only history; optional `since` ISO date, default last 24 hours. |

## Tests and build

Run from the repository root:

```powershell
npm --prefix server test
npm --prefix client run build
```

The backend tests use isolated in-memory MongoDB servers, with an explicit three-minute timeout for database startup/connection hooks; they do not connect to Atlas. Some monitoring/URL integration tests make external requests to `example.com` and therefore require network access. The client build writes production assets to `client/dist`.

## Manual browser verification checklist

- Register an account, log out, and log back in; confirm protected pages require authentication.
- Add a public website and verify it appears in the dashboard and detail view.
- Try a blocked local/private URL and confirm it is rejected.
- Edit the website name or URL, pause/resume monitoring, and delete it.
- Check that another account cannot see the first account's websites or history.
- Verify dashboard stats, check history, and profile updates.
- Exercise an outage followed by recovery, then confirm one incident and the recovery notification appear on status transitions.
- Confirm mutations without the CSRF header fail, and test the deployed cookie behavior over HTTPS.

Browser verification requires a running server, a reachable MongoDB instance, and enough time for monitor checks. It is not performed by the automated build commands.

## Known limitations and troubleshooting

- **Tests time out before Mongo starts:** the first `mongodb-memory-server` run can download its MongoDB binary. Allow network access for that download and rerun the test command; only database setup hooks have a three-minute limit, not all tests.
- **MongoDB connection fails at startup:** check that `MONGO_URI` is set and valid, the Atlas database user can access the database, and the current client IP is allowed in Atlas Network Access.
- **Login rate limits persist unexpectedly:** the limiter is per process and resets on restart; tests use isolated app instances. `X-Forwarded-For` is not trusted by default. Only configure a verified proxy hop count when actually behind a trusted proxy.
- **Monitored target fails validation:** only HTTP/HTTPS on ports 80/443 is accepted; private and reserved destinations and redirects are blocked by design.
- **Monitoring is delayed or duplicated across hosts:** monitoring runs on the server's 60-second in-process scheduler. Keep one server instance for this implementation.
- **No history or uptime value yet:** history begins after checks run; the dashboard computes statistics over a rolling 24-hour window.
- **No email or external notification delivery:** notifications are in-app incident/recovery events only.
