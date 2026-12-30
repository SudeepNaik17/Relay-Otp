# Security Policy

Relay-Otp handles authentication tokens, API keys, and SMS one-time passcodes. We appreciate responsible disclosure of any vulnerabilities found in this repository.

## Supported Versions

Relay-Otp is currently maintained at version **v1.0.0** on the `main` branch.

| Version / Branch | Supported |
| --- | :---: |
| `1.x` (`v1.0.0` / `main`) | Yes |
| `< 1.0.0` | No |

## Reporting a Vulnerability

**Do not open a public GitHub issue for security vulnerabilities.**

Please report vulnerabilities privately using either:

1. **GitHub Security Advisories (preferred):** Open a private advisory at `https://github.com/SudeepNaik17/Relay-Otp/security/advisories/new`.
2. **Email:** `<security@example.com>` *(replace with your real monitored security contact email before launch)*.

When reporting, please include:

- A clear description of the vulnerability and affected file(s) or endpoint(s).
- Steps to reproduce or a minimal proof of concept.
- Potential impact and any suggested remediation.

We aim to acknowledge reports within **72 hours** and share a remediation status update once triaged.

## Out of Scope

The following threats are outside Relay-Otp's control and threat model:

- **SIM-swap attacks** or unauthorized carrier port-outs targeting either the relay SIM or recipient phone.
- **SS7 / carrier-level SMS interception** or downstream mobile network filtering/delays.
- **Compromised host OS or rooted Android device** running the relay APK or backend server.
- **Third-party outage/sleep behavior** (e.g. MongoDB Atlas, Redis host, Google OAuth, or Render free-tier sleep).
- **Pre-existing physical access** to an unlocked paired phone or pasted secret keys exposed by the operator.
- **Missing configuration errors** caused by operators omitting required environment variables or committing `.env` files.

## Hardening Checklist for Deployments

Before running Relay-Otp with real users, verify the following based on the current codebase:

- [ ] **Set three distinct, high-entropy peppers:** Configure `API_KEY_PEPPER`, `DEVICE_KEY_PEPPER`, and `OTP_PEPPER` (do not rely on the empty-string `''` fallback or cross-fallback in `apiKey.middleware.js`).
- [ ] **Use a strong `JWT_SECRET`** (at least 32 random bytes) and rotate it if ever leaked.
- [ ] **Enforce `NODE_ENV=production`** so `token` cookies set `secure: true` and `sameSite: 'none'`.
- [ ] **Restrict `ALLOWED_ORIGINS`** to exact HTTPS frontend origin(s) — never include unused localhost origins in production.
- [ ] **Use TLS everywhere:** Connect Redis via `rediss://`, serve the API over `https://`, and connect Android devices only over `wss://`.
- [ ] **Protect `/api/v1/otp/send` with rate limiting:** Place a reverse-proxy/WAF rule (Cloudflare/nginx) or `express-rate-limit` in front of `/send`, `/verify`, and `/api/user/google` to prevent SMS pumping and repeated Redis overwrite resets.
- [ ] **Scrub access logs:** Because `/ws/sms-device?key=...` passes the device key in the query string, disable or redact query-string logging in your proxy/load balancer.
- [ ] **Dedicated relay SIM & phone:** Run the relay on a dedicated, non-personal Android device with screen lock enabled, full disk encryption, and minimal installed apps.
- [ ] **Verify the APK binary:** Avoid deploying an unverified debug APK (`frontend/public/downloads/relay-otp.apk`) for sensitive production systems; build and sign a release APK from audited source.
- [ ] **Revoke/delete unused credentials:** Revoke or permanently delete unused `rly_live_...` keys inside `/projects/:projectId` and remove unused devices via `/devices`.
- [ ] **Fail fast on missing secrets/DB:** Verify startup logs confirm both MongoDB and Redis connected (`db.config.js` logs errors without exiting).
