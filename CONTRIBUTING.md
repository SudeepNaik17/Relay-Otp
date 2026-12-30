# Contributing to Relay-Otp

Thanks for your interest in contributing to Relay-Otp! Bug reports, documentation improvements, security hardening, and feature pull requests are all welcome. For general support or questions, reach out at [sudeepnaik801@gmail.com](mailto:sudeepnaik801@gmail.com).

## Local Development Setup

### Prerequisites

- **Node.js** (Node 20+ recommended; ES modules are enabled in both packages) and **npm**
- A **MongoDB** URI and **Redis** URI
- A **Google OAuth 2.0 Web Client ID** with `http://localhost:5173` added to *Authorized JavaScript origins*

### 1. Fork and clone

```bash
git clone https://github.com/<your-username>/Relay-Otp.git
cd Relay-Otp
```

### 2. Backend (`backend/`)

```bash
cd backend
npm install
cp .env.example .env
# Fill in backend/.env (never commit it)
npm run dev
```

Available scripts in `backend/package.json`:

- `npm run dev` — runs `nodemon server.js`
- `npm start` — runs `node server.js`

Verify the server responds:

```bash
curl http://localhost:3000/health
# {"ok":true}
```

### 3. Frontend (`frontend/`)

```bash
cd ../frontend
npm install
cp .env.example .env
# Set VITE_GOOGLE_CLIENT_ID to match GOOGLE_CLIENT_ID in backend/.env
npm run dev
```

Available scripts in `frontend/package.json`:

- `npm run dev` — starts Vite on `http://localhost:5173` (proxies `/api` and `/ws` to `http://localhost:3000`)
- `npm run build` — builds production assets into `frontend/dist/`
- `npm run preview` — previews the production build locally

## Testing & Linting Status

This repository does **not** currently configure automated unit/integration tests, ESLint, Prettier, or GitHub Actions CI.

Before opening a PR, please run the checks available today:

```bash
# Backend syntax checks on any modified JS files
node --check backend/src/app.js
node --check backend/src/controllers/otp.controller.js

# Frontend production build verification
cd frontend && npm run build
```

Manually verify any affected flows end-to-end (Google login, project CRUD, device pairing/removal, API key create/revoke/delete, `/api/v1/otp/relay-status`, `/send`, `/verify`, `/status`).

Adding a test runner (e.g. Node's built-in `node --test` or Vitest) or ESLint configuration is a welcome contribution.

## Branch & Pull Request Workflow

1. Create a branch from `main` using a clear prefix:
   - `feat/<short-name>` for new features
   - `fix/<short-name>` for bug fixes
   - `docs/<short-name>` for documentation changes
   - `security/<short-name>` for hardening fixes (report sensitive vulnerabilities privately via [SECURITY.md](./SECURITY.md) first)
2. Keep changes focused and minimal — avoid bundling unrelated refactors with bug fixes.
3. Never commit `.env` files, real API/device keys, real phone numbers (use `+91XXXXXXXXXX`), or `.zip` archives.
4. Open a pull request against `main` describing:
   - What changed and why
   - How you verified it (commands run / manual checks)
   - Any new environment variables added (update the relevant `.env.example`)

## Coding Conventions Found in This Repo

- **ES Modules everywhere:** Both `backend/package.json` and `frontend/package.json` use `"type": "module"` (`import` / `export` syntax). Backend relative imports include explicit `.js` extensions.
- **Backend layering (`backend/src/`):**
  - `routes/` define Express 5 routers and attach middleware (`requireAuth`, `requireApiKey`, `requireApiKeyAllowOffline`).
  - `controllers/` contain handler functions with `try/catch` returning JSON errors and explicit HTTP status codes (`400`, `401`, `403`, `404`, `409`, `429`, `500`, `503`).
  - `models/` define Mongoose schemas (`timestamps: true`, `returnDocument: 'after'` on `findOneAndUpdate`).
  - `ws/smsRelay.ws.js` manages the `/ws/sms-device` WebSocket lifecycle.
- **Frontend structure (`frontend/src/`):**
  - React 19 + React Router 7 + Tailwind CSS v4 (`@tailwindcss/vite`) + `lucide-react` icons.
  - All HTTP calls go through `src/api/client.js` (`apiFetch` with `credentials: 'include'` for console routes; `otpFetch` / `otpRawRequest` with `x-api-key` for `/api/v1/otp/*`).
  - Keep Devices (`/devices`), Projects + key management (`/projects`, `/projects/:projectId`), read-only API Keys (`/api-keys`), and the API Runner (`/otp-tester`) cleanly separated.
  - Use the carrier-safe default SMS template `Your code is {{otp}}. Valid for {{minutes}} min.` and `+91XXXXXXXXXX` placeholder numbers in docs/UI.
  - Style conventions: light editorial surface (`#FAFAFA` / `#FFFFFF`, `#E4E4E7` 1px borders, `#18181B` primary ink, `#0F766E` accent) with `#0B0D10` dark surfaces for code blocks and live API output.
- **Git hygiene:** Keep secrets out of git (`.gitignore` excludes `node_modules/`, `.env`, and `*.zip`).
