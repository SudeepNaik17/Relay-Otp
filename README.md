# Relay-Otp

An open-source, self-hosted SMS OTP gateway that dispatches 6-digit verification codes through a paired Android phone SIM over WebSockets instead of a third-party SMS aggregator.

<p>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-0F766E?style=flat-square" alt="License: MIT" /></a>
  <img src="https://img.shields.io/badge/CI-not%20configured-71717A?style=flat-square" alt="CI status: not configured" />
  <img src="https://img.shields.io/badge/version-v1.0.0-0F766E?style=flat-square" alt="Version: v1.0.0" />
  <a href="https://relay-otp.vercel.app"><img src="https://img.shields.io/badge/console-relay--otp.vercel.app-18181B?style=flat-square" alt="Hosted console" /></a>
  <a href="https://relay-otp.onrender.com/health"><img src="https://img.shields.io/badge/API-relay--otp.onrender.com-18181B?style=flat-square" alt="Hosted API health" /></a>
</p>

> **Note:** Automated CI workflows are not set up yet; the CI badge above is a placeholder until added.

- **Hosted console:** https://relay-otp.vercel.app
- **Hosted docs:** https://relay-otp.vercel.app/docs
- **Hosted API:** https://relay-otp.onrender.com (`GET /health` returns `{ "ok": true }`)
- **Relay WebSocket:** `wss://relay-otp.onrender.com/ws/sms-device`
- **Android Relay APK download:** https://relay-otp.vercel.app/downloads/relay-otp.apk *(pre-built debug binary served from `frontend/public/downloads/relay-otp.apk`; Android source code is not in this repository)*

---

## Architecture

This diagram reflects the actual runtime flow in `backend/server.js`, `backend/src/app.js`, `backend/src/controllers/*`, and `backend/src/ws/smsRelay.ws.js`.

```mermaid
flowchart LR
  subgraph ClientSide["Developer & End-User"]
    Browser["Browser Console<br/>(React + Vite)"]
    App["Your Backend / App"]
    Phone["Android Phone<br/>(Relay-Otp APK)"]
    Recipient["Recipient Phone<br/>(SMS)"]
  end

  subgraph Backend["Express 5 + ws (backend/server.js)"]
    AuthAPI["/api/user<br/>Google ID Token → JWT Cookie"]
    MgmtAPI["/api/projects & /api/devices<br/>(requireAuth cookie)"]
    OtpAPI["/api/v1/otp<br/>(x-api-key HMAC check)"]
    WS["/ws/sms-device<br/>In-memory Map(deviceId → ws)"]
  end

  subgraph Data["Persistence"]
    Mongo[("MongoDB<br/>Users, Projects, ApiKeys,<br/>SmsDevices")]
    Redis[("Redis<br/>otp:{projectId}:{phone}<br/>HMAC hash + TTL")]
  end

  Browser -->|"POST /api/user/google<br/>GET /api/user/me"| AuthAPI
  Browser -->|"credentials: include"| MgmtAPI
  App -->|"x-api-key: rly_live_..."| OtpAPI
  AuthAPI --> Mongo
  MgmtAPI --> Mongo
  OtpAPI -->|"verify keyHash & device"| Mongo
  OtpAPI -->|"set/get/del hashed OTP"| Redis
  OtpAPI -->|"SEND_SMS JSON"| WS
  WS <-->|"30s ping/pong & SMS_STATUS"| Phone
  Phone -->|"Native SMS via SIM"| Recipient
```

---

## Repository Structure

```text
Relay-Otp/
├── backend/
│   ├── server.js                      # HTTP + WebSocket server startup
│   └── src/
│       ├── app.js                     # Express 5 app, CORS, cookie-parser, routes
│       ├── config/
│       │   ├── db.config.js           # Mongoose connect helper
│       │   ├── google.config.js       # OAuth2Client singleton
│       │   └── redis.config.js        # ioredis singleton (TLS if rediss://)
│       ├── controllers/
│       │   ├── auth.controller.js     # googleAuth, getCurrentUser, logout
│       │   ├── otp.controller.js      # sendOtp, verifyOtp, getOtpStatus, getRelayStatus
│       │   ├── project.controller.js  # Project & API key CRUD
│       │   └── smsDevice.controller.js# Device pairing, listing, toggle, delete
│       ├── middlewares/
│       │   ├── apiKey.middleware.js   # x-api-key / Bearer rly_live_ guard
│       │   └── auth.middleware.js     # httpOnly JWT cookie guard
│       ├── models/                    # User, Project, ApiKey, SmsDevice, SupportTicket*
│       ├── routes/                    # auth, project, smsDevice, otp
│       ├── services/email.service.js  # Unused Nodemailer helper (see Limitations)
│       └── ws/smsRelay.ws.js          # WebSocket upgrade auth, heartbeat, SMS_STATUS
├── frontend/
│   ├── public/downloads/relay-otp.apk # Served at /downloads/relay-otp.apk
│   ├── vercel.json                    # SPA rewrite rule for React Router
│   ├── vite.config.js                 # Dev proxy (/api, /ws → localhost:3000) + COOP header
│   └── src/
│       ├── api/client.js              # apiFetch (cookies) & otpFetch/otpRawRequest (x-api-key)
│       ├── context/                   # AuthContext, DashboardContext, ToastContext
│       ├── components/                # Layout, Sidebar, QR modal, OneTimeSecretModal, etc.
│       └── pages/                     # Landing, Login, Register, Docs, Overview, Projects,
│                                      # ProjectDetail, Devices, ApiKeys, OtpTester
├── LICENSE                            # MIT License
├── CONTRIBUTING.md
└── SECURITY.md
```

*\*`supportTicket.model.js` is defined but has no routes or controller wired up.*

---

## Prerequisites

- **Node.js** (ES modules `"type": "module"` used in both `backend/` and `frontend/`; Node 20+ recommended) and **npm**
- **MongoDB** database connection URI (`MONGODB_URI`)
- **Redis** instance connection URI (`REDIS_URL`, supports `redis://` and TLS `rediss://`)
- **Google OAuth 2.0 Web Client ID** (Google Cloud Console) with your frontend origin in *Authorized JavaScript origins*

---

## Quickstart (Local Development)

All commands below match the actual scripts in `backend/package.json` and `frontend/package.json`.

### 1. Clone the repository

```bash
git clone https://github.com/SudeepNaik17/Relay-Otp.git
cd Relay-Otp
```

### 2. Install and configure the backend

```bash
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env` with your MongoDB, Redis, Google Client ID, JWT secret, and HMAC peppers, then run:

```bash
# Development (nodemon server.js)
npm run dev

# Production (node server.js)
npm start
```

The server listens on `PORT` from `backend/.env` (falls back to `3001` in `server.js`, set to `3000` in `.env.example`). Verify with:

```bash
curl http://localhost:3000/health
# {"ok":true}
```

### 3. Install and configure the frontend

In a separate terminal:

```bash
cd frontend
npm install
cp .env.example .env
```

Set `VITE_GOOGLE_CLIENT_ID` in `frontend/.env` to match `GOOGLE_CLIENT_ID` in `backend/.env`.

> **Local dev proxy note:** `frontend/vite.config.js` proxies `/api` and `/ws` to `http://localhost:3000`. If you leave `VITE_API_BASE_URL` blank locally, requests stay same-origin through Vite and cookies work without cross-origin configuration. If you set `VITE_API_BASE_URL=http://localhost:3000`, ensure `ALLOWED_ORIGINS` in `backend/.env` includes `http://localhost:5173`.

```bash
# Development server (http://localhost:5173)
npm run dev

# Production build & preview
npm run build
npm run preview
```

> **Physical Android phone on local Wi-Fi:** A phone cannot reach `localhost`. Set `VITE_WS_BASE_URL` to your machine's LAN IP (e.g. `ws://192.168.1.10:3000`) or use a `wss://` tunnel, or edit the WebSocket URL inside the QR pairing modal before scanning.

---

## Configuration / Environment Variables

Documented by **variable name only** from `backend/.env.example`, `frontend/.env.example`, and code references. Never commit real `.env` files.

### Backend (`backend/.env`)

| Variable | Required | Default in Code | Used In | Purpose |
| --- | :---: | --- | --- | --- |
| `PORT` | No | `3001` | `backend/server.js` | HTTP/WebSocket listen port (`3000` in `.env.example`) |
| `NODE_ENV` | Recommended | — | `auth.controller.js` | When `'production'`, sets auth cookie `secure: true` and `sameSite: 'none'` |
| `MONGODB_URI` | Yes | — | `config/db.config.js` | MongoDB connection string |
| `REDIS_URL` | Yes | — | `config/redis.config.js` | Redis URI (`rediss://` enables `tls: {}`) |
| `JWT_SECRET` | Yes | — | `auth.controller.js`, `auth.middleware.js` | Signing/verifying 7-day console session JWTs |
| `GOOGLE_CLIENT_ID` | Yes | — | `config/google.config.js`, `auth.controller.js` | Google OAuth 2.0 audience for ID token verification |
| `API_KEY_PEPPER` | Recommended | Falls back to `DEVICE_KEY_PEPPER` or `''` | `apiKey.middleware.js`, `project.controller.js` | HMAC-SHA256 pepper for `rly_live_...` API keys |
| `DEVICE_KEY_PEPPER` | Recommended | `''` | `smsDevice.controller.js`, `smsRelay.ws.js` | HMAC-SHA256 pepper for `rly_dev_...` device keys |
| `OTP_PEPPER` | Recommended | `''` | `otp.controller.js` | HMAC-SHA256 pepper for `phone:otp` digests in Redis |
| `ALLOWED_ORIGINS` | No | `http://localhost:5173` | `backend/src/app.js` | Comma-separated CORS origins allowed with `credentials: true` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` | Unused | `587` (port) | `services/email.service.js` | Referenced by an unimported email helper; `nodemailer` is not installed |

### Frontend (`frontend/.env`)

| Variable | Required | Default in Code | Used In | Purpose |
| --- | :---: | --- | --- | --- |
| `VITE_API_BASE_URL` | No | `''` (same-origin proxy; displays `http://localhost:3000`) | `src/api/client.js` | Backend HTTP origin (e.g. `https://relay-otp.onrender.com`) |
| `VITE_WS_BASE_URL` | No | Derived from `VITE_API_BASE_URL` or `http://localhost:3000` | `src/api/client.js` | WebSocket origin encoded into device pairing QR codes |
| `VITE_GOOGLE_CLIENT_ID` | Yes | `''` | `src/api/client.js`, `GoogleAuthButton.jsx` | Public Google OAuth Web Client ID |

---

## API Overview

### Gateway Endpoints (`/api/v1/otp`)

Authenticate with `x-api-key: rly_live_...` (or `Authorization: Bearer rly_live_...`).

| Method | Endpoint | Requires Online Device | Behavior |
| --- | --- | :---: | --- |
| `GET` | `/api/v1/otp/relay-status` | No | Returns `{ online, onlineCount, devices: [{ deviceId, label, lastSeenAt, isActive }] }` |
| `POST` | `/api/v1/otp/send` | Yes (`503`) | Body: `{ phone, ttlSeconds = 300, template }`. Generates 6-digit code, returns `202` with `{ requestId, expiresInSeconds, deviceId }` |
| `POST` | `/api/v1/otp/verify` | No | Body: `{ phone, otp }`. Deletes Redis key on match (`200 { valid: true, requestId }`); returns `400` on wrong/expired code, `429` at 5 attempts |
| `GET` | `/api/v1/otp/status?phone=...` | No | Returns `{ requestId, status, attempts, expiresInSeconds }`, or `404 { status: "EXPIRED_OR_MISSING" }` |

Example using Node.js `fetch`:

```js
const res = await fetch('https://relay-otp.onrender.com/api/v1/otp/send', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'x-api-key': process.env.RELAY_API_KEY,
  },
  body: JSON.stringify({
    phone: '+91XXXXXXXXXX',
    ttlSeconds: 300,
    template: 'Your code is {{otp}}. Valid for {{minutes}} min.',
  }),
});

console.log(res.status, await res.json());
```

### Console Endpoints (JWT Cookie Auth)

- **Auth (`/api/user`):** `POST /google`, `GET /me`, `POST /logout`
- **Projects (`/api/projects`):** `GET /`, `POST /`, `PATCH /:projectId`, `DELETE /:projectId` (cascades scoped `ApiKey` deletion)
- **API Keys (`/api/projects/:projectId/keys`):** `GET /`, `POST /` (returns `409` if no online device), `DELETE /:keyId` (revoke), `DELETE /:keyId/permanent` (hard delete)
- **Devices (`/api/devices`):** `GET /`, `POST /pair`, `PATCH /:deviceId/active`, `DELETE /:deviceId` (closes open WebSocket)

---

## Security & Threat Model

This section documents what the code **actually** does today, including known gaps.

### Implemented Controls

- **OTP generation & storage (`otp.controller.js`):** Codes are generated with `crypto.randomInt(100000, 1000000)` and stored in Redis as `HMAC-SHA256(OTP_PEPPER, "${phone}:${otp}")` with `EX ttl` clamped between `30` and `900` seconds. Plaintext OTPs are never written to Redis or MongoDB.
- **Timing-safe comparisons:** Both `verifyOtp` (`otp.controller.js`) and `requireApiKey` (`apiKey.middleware.js`) compare hex digests using `crypto.timingSafeEqual`.
- **Single-use & attempt cap:** Successful verification deletes `otp:${projectId}:${phone}` from Redis immediately. Failed attempts increment `attempts`; once `attempts >= 5`, verification returns `429`.
- **Hashed keys & one-time display:** `rly_live_...` API keys and `rly_dev_...` device keys use 24 random bytes (`crypto.randomBytes(24).toString('hex')`). Only a 16-character prefix and HMAC-SHA256 hash are persisted.
- **Console authentication (`auth.controller.js`, `auth.middleware.js`):** Google ID tokens are verified server-side via `google-auth-library` with `email_verified` enforced. Session JWTs expire in 7 days and are issued in `httpOnly` cookies (`secure: true`, `sameSite: 'none'` in production).
- **WebSocket guardrails (`smsRelay.ws.js`):** Upgrade requires an active `deviceKeyHash` match in MongoDB; `maxPayload` is capped at 64 KB; ping/pong heartbeats run every 30s; newer sockets close prior ones (`4001`); deleted devices close active sockets (`4002`).
- **Response hygiene:** `GET /api/v1/otp/relay-status` strips hashes/tokens; the frontend API Runner keeps `x-api-key` in memory only and redacts keys in generated `cURL` snippets.

### Known Gaps & Risks in Current Code

Be aware of these before running Relay-Otp in production:

1. **Plaintext OTP in transit to device:** The rendered SMS body (including the plaintext 6-digit code) is sent over the WebSocket to the Android device as JSON (`SEND_SMS`). Security depends on TLS (`wss://`) and a trusted, uncompromised phone.
2. **Silent empty-string pepper fallbacks:** `API_KEY_PEPPER`, `DEVICE_KEY_PEPPER`, and `OTP_PEPPER` default to `''` if unset (`apiKey.middleware.js`, `project.controller.js`, `smsDevice.controller.js`, `smsRelay.ws.js`, `otp.controller.js`). `API_KEY_PEPPER` also silently falls back to `DEVICE_KEY_PEPPER`. Always set three distinct, high-entropy peppers.
3. **Device key in WebSocket query string:** `/ws/sms-device?key=<DEVICE_KEY>` passes the secret in the URL query string, which may be recorded by reverse proxies, CDN logs, or load balancers.
4. **No HTTP rate limiting on `/send` or `/api/user/google`:** Calling `POST /api/v1/otp/send` repeatedly overwrites the Redis record (resetting `attempts` to `0`) and can cause SMS pumping / carrier quota exhaustion.
5. **Non-atomic Redis attempt counter:** `verifyOtp` uses `get` → increment in JS → `set`, allowing concurrent requests to race past the 5-attempt cap.
6. **Disabling a device does not close its open socket:** `toggleDeviceActive` sets `isOnline: false` in MongoDB without calling `disconnectDeviceSocket(deviceId)` (unlike `deleteDevice`).
7. **Single-instance WebSocket map:** `socketsByDeviceId` is an in-memory `Map`. Multi-instance horizontal deployments will fail to locate sockets attached to other Node processes.
8. **Missing HTTP hardening & validation:** No `helmet` security headers, no phone-number format regex/validation beyond `.trim()`, and no CSRF token beyond CORS origin checks on `sameSite: 'none'` cookies.
9. **Opaque Android binary:** `frontend/public/downloads/relay-otp.apk` (~34 MB) is a pre-built debug APK without accompanying Android source code or published checksums in this repository. Inspect/rebuild your own Android relay client before using it for sensitive production traffic.
10. **Unawaited/swallowed DB startup error:** `connectDB()` in `db.config.js` catches and logs connection errors without rethrowing, so `server.js` may start listening even if MongoDB failed to connect.

See [SECURITY.md](./SECURITY.md) for reporting instructions and a deployment hardening checklist.

---

## Limitations / Non-Goals

- **Not a bulk marketing SMS platform** — intended for low-to-moderate volume transactional login codes over personal/dedicated SIMs.
- **No delivery guarantee or SLA** — carrier spam filters, SIM balance/packs, Doze/MIUI background killing, and Render free-tier sleep can delay or drop SMS.
- **No automated tests, linter, or CI yet** — neither `backend/` nor `frontend/` includes test or lint scripts today.
- **Single-channel live delivery** — `backend/src/services/email.service.js` is not imported anywhere and `nodemailer` is not installed in `backend/package.json`.
- **Android APK source is outside this repo** — this repository contains only the backend API, WebSocket relay, and React web console.
- **No horizontal scaling out of the box** — requires sticky routing or a Redis pub/sub adapter to replace the in-memory `socketsByDeviceId` map.
- **No support ticket API** — `backend/src/models/supportTicket.model.js` exists without routes or UI.

---

## Contributing & Support

Contributions are welcome. Read [CONTRIBUTING.md](./CONTRIBUTING.md) for local setup, PR workflow, and repository conventions before opening a pull request.

For questions or support, open a [GitHub Issue](https://github.com/SudeepNaik17/Relay-Otp/issues) or email [sudeepnaik801@gmail.com](mailto:sudeepnaik801@gmail.com). For security vulnerabilities, see [SECURITY.md](./SECURITY.md).

---

## License

Licensed under the [MIT License](./LICENSE). *(Note: `backend/package.json` currently still lists `"license": "ISC"`.)*
