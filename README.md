# My Family Companion

The MFC website combines family-health storytelling, book checkout, and the Health Advocate experience. The frontend is React, TypeScript, Vite, and React Router. Payment initialization and verification run in server-side handlers under `api/payments`.

## Local setup

```sh
npm install
cp -n .env.example .env.local
npm run dev -- --port 5174
```

Set `APP_BASE_URL` to the exact local origin Vite prints (for example, `http://127.0.0.1:5174`). Use Paystack **test** keys for local checkout. Put secret values only in `.env.local` or the hosting provider’s server-side environment settings; never use a `VITE_` prefix for a secret.

## Environment variables

| Variable | Used by | Purpose |
| --- | --- | --- |
| `VITE_API_BASE_URL` | Browser | MFC API root. Set to `https://api.mfcvision.com/api`; the client appends the documented `/v1` routes. |
| `VITE_PAYMENT_API_BASE_URL` | Browser | Optional payment API base; when blank, checkout uses this app's same-origin `/api/payments/initialize` and `/api/payments/verify` routes. |
| `VITE_PAYSTACK_PUBLIC_KEY` | Browser | Public key for existing inline Paystack overlays. |
| `VITE_AMAZON_LINK` | Browser | Optional external book purchase link. |
| `PAYSTACK_SECRET_KEY` | Server only | Initializes and verifies Paystack checkout. |
| `APP_BASE_URL` | Server only | Origin Paystack returns to after checkout. |
| `MFC_API_BASE_URL` | Server only | MFC order API base used by book fulfillment. |
| `MFC_FULFILLMENT_TOKEN` | Server only | Bearer credential for server-to-server order fulfillment. |
| `MFC_PROMOTER_REGISTRATION_URL` | Server only | Backend endpoint to activate a Health Advocate after payment. |

Checkout sends initialization and verification requests to `VITE_PAYMENT_API_BASE_URL` when configured, or to this app's same-origin payment routes by default. The local Vite middleware exposes `/api/payments/initialize` and `/api/payments/verify`. Production deployment must run payment handlers server-side; the Paystack secret must never be sent to the browser.

The advocate flow uses the documented MFC API in this order: `/auth/register` → `/promoters/enroll` → email verification → `/auth/login` → `/promoters/me` and `/promoters/dashboard` → `/promoters/enrollment-payment` when the registration fee is unpaid. Email verification reminders use `/auth/email/verification-notification`; password recovery uses `/auth/forgot-password` and `/auth/reset-password`. The reset-password endpoint may return an empty success body, which the client accepts. The fee status is refreshed from the API after Paystack returns.

The collection documents `/api/v1/paystack/webhook` as a server-to-server callback. The browser must never call it; Paystack should send events directly to the MFC backend that owns the endpoint. The collection does not document the response body for `/promoters/enrollment-payment`, so its checkout URL response still needs confirmation against a real non-production response before relying on that shape. The legacy same-origin `/api/payments/*` handlers remain for the existing book checkout flow.

Vercel responses include browser security headers. Payment handlers reject oversized or malformed inputs and apply upstream timeouts. The current MFC collection does not document a public referral-code validation or promoter sponsor-attribution endpoint; a syntactically valid `ref` is therefore not proof that MFC issued or credits that code. Do not rely on referral pricing or promoter signup credit as fraud-resistant until MFC provides a validation/attribution contract. Payment fulfillment also depends on the MFC order endpoint honoring the supplied idempotency key.

For the current Vercel production project, `VITE_API_BASE_URL` and `MFC_API_BASE_URL` point to the MFC API root, and `APP_BASE_URL` uses the production site origin. Paystack checkout must remain unconfigured until `MFC_FULFILLMENT_TOKEN` and `MFC_PROMOTER_REGISTRATION_URL` are supplied and verified; otherwise payment could succeed without completing the order or advocate activation. Add secrets only as server-side Vercel environment variables, then deploy again for changes to take effect.

## Integration checklist

| Area | Collection endpoints | Status |
| --- | --- | --- |
| Auth | Register, login, forgot password, reset password, email verification notification | Wired in the access pages; empty reset success responses are supported. |
| Promoters | Enroll, initialize enrollment payment, get profile | Wired with bearer authentication. Enrollment payment response shape needs a non-production confirmation because the collection gives no response body. |
| Dashboard | Get promoter dashboard | Wired and rendered from the live response fields. |
| Paystack book checkout | Server-side initialize and verify | Secret stays server-side; amount, currency, verification, and idempotent fulfillment are covered by mocked integration tests. |
| Paystack webhook | `/api/v1/paystack/webhook` | MFC backend endpoint; configure Paystack to send events there. The browser does not call it and this Vite app does not proxy webhook events. |

## Main routes

| Route | Purpose |
| --- | --- |
| `/landing` | MFC story, book purchase, and advocate entry points. |
| `/checkout?product=book` | Direct book checkout (₦30,000). Add a valid `ref` to show the advocate price (₦25,000). |
| `/checkout?product=promoter` | Routes to MFC Health Advocate registration. The ₦5,000 fee is paid after email verification and sign-in. |
| `/advocate/join` | Creates a platform account and promoter enrollment, then asks the user to verify their email. |
| `/advocate/login` | MFC account sign-in. |
| `/advocate/forgot-password` and `/auth/reset-password` | Password recovery. The reset route expects `token` and `email` query parameters. |
| `/dashboard` | Canonical authenticated promoter dashboard; sections use `/dashboard/overview`, `/dashboard/book`, `/dashboard/network`, `/dashboard/leaderboard`, `/dashboard/resources`, and `/dashboard/payouts`. |

## Current integration boundaries

- Paystack payment initialization and verification are server-side and use minor units (kobo) for NGN amounts.
- Promoter payment completion is confirmed by the MFC backend webhook and reflected by the promoter profile fee status. The frontend does not send or fabricate webhook events.
- Book payment is blocked until fulfillment configuration is present. A successful payment must not be treated as an order delivered until the fulfillment API confirms it.
- Book referral discounts currently cannot be checked against an authoritative MFC referral endpoint. Promoter enrollment accepts no sponsor field in the published request schema, so signup attribution cannot be confirmed by this frontend.
- The published collection provides no leaderboard, promoter directory, transaction ledger, or payout request endpoints. The interface identifies those areas as unavailable instead of displaying sample figures.

## Quality checks

```sh
npm run test
npm run check
```

`npm run test` runs the Node built-in integration checks for API URL construction and server-side Paystack handlers with mocked provider responses. `npm run check` runs tests, ESLint, and the production build. The build runs TypeScript project checks before Vite bundles the application. The same command runs for pull requests and pushes in GitHub Actions.
