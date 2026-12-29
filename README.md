<div align="center">

# Relay-Otp

**Open-source, SIM-backed SMS OTP gateway for developers.**

Send and verify short-lived SMS login codes directly through your own paired Android SIM over TLS WebSockets — with Redis TTL storage, HMAC-SHA256 hashing, and zero per-SMS aggregator markup.

<p>
  <a href="https://relay-otp.vercel.app"><img src="https://img.shields.io/badge/Live%20Console-relay--otp.vercel.app-0F766E?style=flat-square" alt="Live Console" /></a>
  <a href="https://relay-otp.vercel.app/docs"><img src="https://img.shields.io/badge/Docs-Read%20Reference-18181B?style=flat-square" alt="Documentation" /></a>
  <a href="https://relay-otp.onrender.com/health"><img src="https://img.shields.io/badge/API-relay--otp.onrender.com-18181B?style=flat-square" alt="API Endpoint" /></a>
  <a href="https://relay-otp.vercel.app/downloads/relay-otp.apk"><img src="https://img.shields.io/badge/Android%20APK-Download-0F766E?style=flat-square&logo=android&logoColor=white" alt="Download Android Relay APK" /></a>
</p>

<p>
  <img src="https://img.shields.io/badge/React-19-20232A?style=flat-square&logo=react&logoColor=61DAFB" alt="React 19" />
  <img src="https://img.shields.io/badge/Vite-6-20232A?style=flat-square&logo=vite&logoColor=646CFF" alt="Vite 6" />
  <img src="https://img.shields.io/badge/Tailwind%20CSS-v4-20232A?style=flat-square&logo=tailwindcss&logoColor=38BDF8" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/Express-5-20232A?style=flat-square&logo=express&logoColor=white" alt="Express 5" />
  <img src="https://img.shields.io/badge/MongoDB-Mongoose-20232A?style=flat-square&logo=mongodb&logoColor=47A248" alt="MongoDB" />
  <img src="https://img.shields.io/badge/Redis-ioredis-20232A?style=flat-square&logo=redis&logoColor=DC382D" alt="Redis" />
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-0F766E?style=flat-square" alt="MIT License" /></a>
</p>

[Live Website](https://relay-otp.vercel.app) · [Documentation](https://relay-otp.vercel.app/docs) · [Download Relay APK](https://relay-otp.vercel.app/downloads/relay-otp.apk) · [Report Bug](https://github.com/SudeepNaik17/Relay-Otp/issues)

</div>

---

## Overview

Traditional SMS OTP providers charge per message, enforce complex sender approvals, and introduce third-party vendor lock-in. **Relay-Otp** replaces that middleman with an open-source self-relay architecture:

1. Your backend calls `POST /api/v1/otp/send` with a project-scoped `x-api-key`.
2. Express generates a 6-digit code, stores **only** its HMAC-SHA256 hash in Redis with a configurable TTL (`30–900s`), and dispatches a `SEND_SMS` frame.
3. Your paired Android phone receives the frame over a persistent TLS WebSocket (`/ws/sms-device`) and sends the SMS through your own SIM plan.
4. Verification uses constant-time comparison (`crypto.timingSafeEqual`), enforces a 5-attempt cap (`429`), and deletes valid codes immediately from Redis.

---

## Live Services

| Service | URL |
| --- | --- |
| **Web Console & Landing** | [https://relay-otp.vercel.app](https://relay-otp.vercel.app) |
| **API Documentation** | [https://relay-otp.vercel.app/docs](https://relay-otp.vercel.app/docs) |
| **Android Relay APK** | [https://relay-otp.vercel.app/downloads/relay-otp.apk](https://relay-otp.vercel.app/downloads/relay-otp.apk) |
| **Backend REST API** | [https://relay-otp.onrender.com](https://relay-otp.onrender.com) |
| **Health Check** | [https://relay-otp.onrender.com/health](https://relay-otp.onrender.com/health) |
| **Relay WebSocket** | `wss://relay-otp.onrender.com/ws/sms-device` |

> **Note:** The hosted backend runs on Render's free tier, so the first request after ~15 minutes of inactivity may take a few seconds to wake up.

---

## Architecture

```mermaid
flowchart LR
  A["Your App / Backend"] -->|"POST /api/v1/otp/send<br/>(x-api-key)"| B["Relay-Otp API<br/>(Express 5)"]
  B -->|"HMAC-SHA256 hash + TTL"| C[("Redis")]
  B -->|"Projects, Keys, Devices"| D[("MongoDB")]
  B -->|"WebSocket SEND_SMS<br/>(/ws/sms-device)"| E["Android Relay APK"]
  E -->|"Native SMS (Your SIM)"| F["Recipient Phone"]
```

---

## Features

- **Google OAuth Console Auth** — Google-only sign-in backed by `google-auth-library` and `httpOnly` JWT session cookies (`7d`).
- **Strict Separation of Resources** — Independent workflows for **Devices** (`/devices`), **Projects** (`/projects` & `/projects/:projectId`), and a read-only **API Keys** overview (`/api-keys`).
- **QR Code Device Pairing** — Instant scannable QR code (`qrcode.react`) encoding `{ v: 1, wsUrl, key }`, PNG export, **Advanced / manual key** fallback, and automatic transition to a **Connected** state once the phone authenticates over WebSocket.
- **Online Device Gate** — Project API key generation (`rly_live_...`) is safely gated (`409 Conflict`) until at least one Android relay device is online.
- **Full CRUD Management** — Create, rename, and delete projects (cascades scoped keys); generate, revoke, and permanently delete API keys; pair, toggle active state, and remove devices (immediately closing the live socket).
- **Carrier-Safe Templates** — Default message template `Your code is {{otp}}. Valid for {{minutes}} min.` with `{{otp}}` (primary), `{{code}}` (legacy alias), and `{{minutes}}` placeholders plus automatic fallback appending.
- **Interactive API Runner** — Live workbench at `/otp-tester` with method/URL bar, masked `x-api-key`, live SMS preview, HTTP status badge, latency (`ms`) readout, raw response headers, redacted `cURL` export, and a **Check Relay Status** button.
- **Multi-Language Documentation** — Clean editorial `/docs` with active scroll-spy TOC, dark code blocks, and a synced language dropdown (`cURL`, `Node.js`, `Python`, `Java`, `Go`).

---

## Quickstart (Hosted)

1. **Sign in** at [relay-otp.vercel.app](https://relay-otp.vercel.app) with Google.
2. **Create a Project** under **Projects** (`POST /api/projects`).
3. **Download & install** [relay-otp.apk](https://relay-otp.vercel.app/downloads/relay-otp.apk) on your Android phone, grant **SMS** and **Network** permissions, and disable battery restrictions.
4. **Pair the device** under **Devices → Pair device**, then connect using **Scan QR**, **Upload QR** (PNG), or **Manual** (`wss://relay-otp.onrender.com/ws/sms-device` + `rly_dev_...` key).
5. **Generate an API Key** inside **`/projects/:projectId`** (unlocked once your phone shows **Online**) and copy the one-time `rly_live_...` secret.
6. **Send & verify** your first code in the **API Runner** (`/otp-tester`) or directly from your backend.

---

## API Reference

### OTP Gateway (`/api/v1/otp`)

All gateway routes authenticate with your project key via the `x-api-key` header.

| Method | Endpoint | Online Required | Description |
| --- | --- | :---: | --- |
| `GET` | `/api/v1/otp/relay-status` | No | Check relay connectivity (`online`, `onlineCount`, device summaries) |
| `POST` | `/api/v1/otp/send` | Yes (`503`) | Generate and dispatch a 6-digit code (`202 Accepted`) |
| `POST` | `/api/v1/otp/verify` | No | Verify a code with timing-safe comparison (max 5 attempts) |
| `GET` | `/api/v1/otp/status?phone=...` | No | Read active code status, attempts, and remaining TTL |

#### Send Code (`POST /api/v1/otp/send`)

```js
const res = await fetch('https://relay-otp.onrender.com/api/v1/otp/send', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'x-api-key': process.env.RELAY_API_KEY,
  },
  body: JSON.stringify({
    phone: '+919876543210',
    ttlSeconds: 300,
    template: 'Your code is {{otp}}. Valid for {{minutes}} min.',
  }),
});

const data = await res.json();
console.log(res.status, data);
```

```json
{
  "requestId": "otp_9f42c7e1a803b112",
  "expiresInSeconds": 300,
  "deviceId": "676f12ab34cd56ef78901234"
}
```

#### Verify Code (`POST /api/v1/otp/verify`)

```js
const res = await fetch('https://relay-otp.onrender.com/api/v1/otp/verify', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'x-api-key': process.env.RELAY_API_KEY,
  },
  body: JSON.stringify({
    phone: '+919876543210',
    otp: '482910',
  }),
});

const data = await res.json();
console.log(data);
```

```json
{
  "valid": true,
  "requestId": "otp_9f42c7e1a803b112"
}
```

#### Check Relay Status (`GET /api/v1/otp/relay-status`)

```js
const res = await fetch('https://relay-otp.onrender.com/api/v1/otp/relay-status', {
  headers: {
    'x-api-key': process.env.RELAY_API_KEY,
  },
});

const data = await res.json();
console.log(data);
```

```json
{
  "online": true,
  "onlineCount": 1,
  "devices": [
    {
      "deviceId": "676f12ab34cd56ef78901234",
      "label": "redmik50i",
      "lastSeenAt": "2026-12-29T17:45:00.000Z",
      "isActive": true
    }
  ]
}
```

### Console Routes (Cookie Auth)

| Group | Routes |
| --- | --- |
| **Auth** (`/api/user`) | `POST /google`, `GET /me`, `POST /logout` |
| **Projects** (`/api/projects`) | `GET /`, `POST /`, `PATCH /:projectId`, `DELETE /:projectId` |
| **API Keys** (`/api/projects/:projectId/keys`) | `GET /`, `POST /`, `DELETE /:keyId` (revoke), `DELETE /:keyId/permanent` (delete) |
| **Devices** (`/api/devices`) | `GET /`, `POST /pair`, `PATCH /:deviceId/active`, `DELETE /:deviceId` |

### Error Codes

| Status | Meaning | Common Cause |
| :---: | --- | --- |
| `400` | Bad Request | Missing/invalid input, expired code, or incorrect code |
| `401` | Unauthorized | Missing, invalid, or revoked `rly_live_...` key or session cookie |
| `403` | Forbidden | Project is inactive or missing |
| `404` | Not Found | Expired/missing code on `/status`, or project/device not found |
| `409` | Conflict | No online Android relay when creating a project API key |
| `429` | Too Many Requests | Exceeded 5 failed verify attempts for the current code |
| `503` | Service Unavailable | No open Android relay WebSocket socket available on `/send` |

---

## WebSocket Relay Protocol

Android relay devices authenticate during the HTTP upgrade request:

```text
wss://relay-otp.onrender.com/ws/sms-device?key=<DEVICE_KEY>
```

**Server → Device (`SEND_SMS`):**

```json
{
  "type": "SEND_SMS",
  "requestId": "otp_9f42c7e1a803b112",
  "phone": "+919876543210",
  "message": "Your code is 482910. Valid for 5 min.",
  "deviceId": "676f12ab34cd56ef78901234"
}
```

**Device → Server (`SMS_STATUS`):**

```json
{
  "type": "SMS_STATUS",
  "requestId": "otp_9f42c7e1a803b112",
  "status": "SENT"
}
```

- Heartbeat pings run every **30 seconds**; max frame size is **64 KB**.
- Reconnecting with the same device key closes the previous socket with code `4001`.
- Removing a device via `DELETE /api/devices/:deviceId` closes its socket with code `4002`.

---

## Local Development

### Prerequisites

- **Node.js** 18+
- **MongoDB** URI (Atlas or local)
- **Redis** URL (`redis://` or TLS `rediss://`)
- **Google OAuth 2.0 Web Client ID** (Google Cloud Console)

### 1. Clone the repository

```bash
git clone https://github.com/SudeepNaik17/Relay-Otp.git
cd Relay-Otp
```

### 2. Configure & start the backend

```bash
cd backend
npm install
```

Create `backend/.env`:

```env
PORT=3000
NODE_ENV=development
MONGODB_URI=mongodb+srv://...
REDIS_URL=rediss://...
JWT_SECRET=your-long-random-secret
GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
API_KEY_PEPPER=your-api-key-pepper
DEVICE_KEY_PEPPER=your-device-key-pepper
OTP_PEPPER=your-otp-pepper
ALLOWED_ORIGINS=http://localhost:5173
```

Start the API + WebSocket server:

```bash
npm run dev
```

### 3. Configure & start the frontend

```bash
cd ../frontend
npm install
```

Create `frontend/.env` (see `frontend/.env.example`):

```env
VITE_API_BASE_URL=http://localhost:3000
VITE_WS_BASE_URL=ws://localhost:3000
VITE_GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
```

> **Testing on a physical phone locally?** Set `VITE_WS_BASE_URL` to your PC's LAN IP (e.g., `ws://192.168.1.10:3000`) or use an HTTPS/WSS tunnel (Cloudflare Tunnel / ngrok), since `localhost` on Android points to the phone itself.

Start Vite:

```bash
npm run dev
```

Open `http://localhost:5173`. Add `http://localhost:5173` under **Authorized JavaScript origins** in Google Cloud Console.

---

## Repository Structure

```text
Relay-Otp/
├── backend/
│   ├── server.js                    # HTTP + WebSocket server bootstrap
│   └── src/
│       ├── app.js                   # Express 5 app, CORS, cookies, routes
│       ├── config/                  # MongoDB, Redis, Google OAuth clients
│       ├── controllers/             # Auth, Projects, API Keys, Devices, OTP
│       ├── middlewares/             # JWT cookie auth & x-api-key guards
│       ├── models/                  # Mongoose schemas
│       ├── routes/                  # /api/user, /api/projects, /api/devices, /api/v1/otp
│       └── ws/smsRelay.ws.js        # /ws/sms-device WebSocket relay & heartbeat
└── frontend/
    ├── vercel.json                  # SPA rewrite rules for React Router
    ├── public/downloads/            # Serves /downloads/relay-otp.apk
    └── src/
        ├── api/client.js            # Cookie-auth + x-api-key fetch helpers
        ├── components/              # Sidebar, Header, QR Modal, Secret Modal, CodeBlock
        ├── context/                 # Auth, Dashboard, Toast providers
        └── pages/                   # Landing, Login, Register, Docs, Overview,
                                     # Projects, ProjectDetail, Devices, ApiKeys, OtpTester
```

---

## Security Model

- **Zero plaintext secrets** — `rly_live_...` API keys, `rly_dev_...` device keys, and OTPs are stored solely as peppered **HMAC-SHA256** digests.
- **Timing-safe verification** — All API key and OTP hash comparisons use `crypto.timingSafeEqual`.
- **One-time display** — Raw API keys and device pairing keys are returned only on creation and never retrievable again.
- **Cookie-based console auth** — `httpOnly` JWT cookies (`secure: true`, `sameSite: 'none'` in production behind `trust proxy`).
- **Brute-force protection** — Redis-backed 5-attempt verification cap (`429`) and automatic TTL expiry (`30–900s`).
- **Redacted outputs** — Relay status responses never expose hashes or tokens; API Runner `cURL` exports mask `x-api-key` automatically.

---

## Self-Hosting & Deployment

- **Backend (Render / VPS / Railway):** Deploy `backend/` as a persistent Web Service (do **not** use serverless functions — `/ws/sms-device` requires long-lived WebSocket connections). Set `NODE_ENV=production` and `ALLOWED_ORIGINS` to your frontend domain(s).
- **Frontend (Vercel / Netlify):** Deploy `frontend/` with the included `vercel.json` SPA rewrite and set `VITE_API_BASE_URL`, `VITE_WS_BASE_URL`, and `VITE_GOOGLE_CLIENT_ID`.

---

## Contributing

Relay-Otp is an **open-source project** — contributions, bug reports, and feature ideas are welcome!

1. Fork the repository
2. Create a feature branch (`git checkout -b feat/your-feature`)
3. Commit your changes (`git commit -m "Add your feature"`)
4. Push to your fork and open a **Pull Request**

Please open an [issue](https://github.com/SudeepNaik17/Relay-Otp/issues) first for major changes or architectural discussions.

---

## License

This project is open source under the [MIT License](./LICENSE).

---

<div align="center">
  Built with Express 5, MongoDB, Redis, React, Vite, and Tailwind CSS.
</div>
