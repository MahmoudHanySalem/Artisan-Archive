# Graduation Project — CLAUDE.md

> I (Claude) maintain this file and update it freely across sessions to keep context accurate.
> Last updated: 2026-04-25

---

## Project Summary

**Name:** The Artisanal Archive (full — used in logo, landing hero, legal). Short name **Artisan** used inside the app, browser tab, mobile header, and emails.
**Platform:** Hybrid e-commerce + freelance + social + courses platform for handmade products in Egypt.
**University:** Alexandria University, Faculty of Science.
**Context:** Graduation project. Claude is building the entire platform.
**Market:** Egyptian market, EGP currency, Arabic (primary) + English, RTL support required.

---

## Three-Release Architecture

| Release | Name | Status | Scope |
|---|---|---|---|
| R1 | MVP | Active — build fully | E-commerce, Commissions, Chat, Wallet, Payments, Refunds, AI Chatbot, Artist Profiles, Notifications |
| R2 | Social | Stubbed | Social feed, posts, likes, comments, follows |
| R3 | Courses | Stubbed | Course creation, enrollment, progress, certificates |

**Stub rule:** R2 and R3 database tables are created in initial migrations but left empty. All R2/R3 API routes are registered but return `501 Not Implemented` with `{ "success": false, "message": "This feature is planned for a future release." }`.

---

## Tech Stack

### Backend
- **Framework:** Laravel 13, PHP 8.3+
- **Admin Panel:** Filament v3 (at `/admin`)
- **Auth:** Laravel Sanctum (SPA token auth) + Google OAuth via Socialite
- **Real-time:** Laravel Reverb (self-hosted WebSockets)
- **Payments:** Stripe (test mode) + PayPal (sandbox) + Cash on Delivery
- **AI Chatbot:** Google Gemini API via Laravel HTTP client
- **Database:** MySQL with utf8mb4 collation (Arabic text support)
- **File Uploads:** spatie/laravel-medialibrary or manual disk storage; validation: jpg/png/webp, max 5MB
- **Roles:** spatie/laravel-permission — roles: buyer, artist, admin

### Frontend
- **Framework:** Next.js 16.2.2, React 19, TypeScript
- **Styling:** Tailwind CSS v4 (CSS-based config — no `tailwind.config.js`)
- **State:** Zustand (global/auth/cart) + TanStack Query v5 (server state/caching)
- **i18n:** next-intl — Arabic and English, messages in `messages/ar.json` and `messages/en.json`
- **RTL:** Root layout sets `dir` and `lang` on `<html>` based on locale. Use Tailwind logical properties: `ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`
- **Forms:** React Hook Form + Zod + @hookform/resolvers
- **HTTP:** Axios instance in `lib/axios.ts` with Sanctum token interceptors
- **WebSocket client:** Laravel Echo + pusher-js (connects to Reverb)
- **UI Components:** shadcn/ui (Radix UI + Tailwind)
- **Icons:** lucide-react

---

## Critical Development Notes

### Next.js 16.2.2 Breaking Changes
- `frontend/AGENTS.md` warns this version has breaking changes from earlier Next.js.
- **Always read `node_modules/next/dist/docs/` before writing any Next.js code.**
- Do NOT rely on training data patterns for Next.js — verify against local docs.

### Tailwind CSS v4
- No `tailwind.config.js`. Configuration is CSS-based via `@import "tailwindcss"`.
- Theme customization uses CSS custom properties in global CSS.

### React 19
- New `use()` hook, async transitions, new form actions API.
- Verify patterns before using pre-v19 approaches.

### MySQL / Arabic
- All tables: `utf8mb4` charset, `utf8mb4_unicode_ci` collation.
- Bilingual fields (e.g. category names) stored as JSON: `{ "ar": "...", "en": "..." }`.

---

## API Conventions

**Base path:** `/api/v1/`

**Response envelope (all endpoints):**
```json
{
  "success": true,
  "data": {},
  "message": "...",
  "errors": {},
  "meta": { "pagination": {} }
}
```

HTTP status codes: 200 OK, 201 Created, 422 Validation, 401 Unauthenticated, 403 Forbidden, 404 Not Found, 501 Not Implemented (R2/R3 stubs).

---

## Key Architectural Decisions

1. **Admin panel is Filament v3** — not custom-built in React. Faster and production-quality.
2. **Payments are test-mode only** — Stripe sandbox + PayPal sandbox. No live money.
3. **Deployment is local** — demo runs on a local machine, not deployed to server.
4. **WebSockets via Reverb** — self-hosted, runs alongside Laravel. For chat and real-time notifications.
5. **Escrow model** — payment funds go to `wallet.pending_balance` until buyer confirms delivery, then release to `available_balance` minus platform commission.
6. **Platform commission** is configurable via `platform_settings` table key `commission_rate` (default: 10%).
7. **Refund window** is configurable via `platform_settings` key `refund_window_days` (default: 7).
8. **Session-only chatbot history** — Gemini conversation history is frontend state only, not persisted to DB.

---

## User Roles

| Role | Capabilities |
|---|---|
| `buyer` | Browse, purchase, commission, chat, review, request refunds |
| `artist` | All buyer capabilities + list products, manage commissions, access wallet/earnings dashboard |
| `admin` | Full access via Filament: manage users, products, orders, refunds, withdrawals, settings |

---

## Deployment (Local Demo)

- Run Laravel dev server: `php artisan serve` (port 8000)
- Run Reverb: `php artisan reverb:start`
- Run queue worker: `php artisan queue:work`
- Run Next.js dev server: `npm run dev` (port 3000)
- MySQL must be running locally

---

## Implementation Order (Phases)

See full plan at: `C:\Users\ADMIN\.claude\plans\glistening-herding-honey.md`

High-level order:
1. Foundation setup (packages, DB config, API structure)
2. Auth (Sanctum, Google OAuth, roles)
3. All DB migrations (R1 active + R2/R3 stubs in one pass)
4. E-commerce (products, cart, orders)
5. Reviews & ratings
6. Commissions / freelance
7. Real-time chat (Reverb)
8. Wallet & payments (Stripe, PayPal, COD)
9. Refund system
10. AI chatbot (Gemini)
11. Notifications (in-app + email + real-time)
12. Artist profiles
13. Admin panel (Filament)
14. Stub R2/R3 routes (501)
15. Localization & RTL

---

## Directory Structure Targets

### Backend (`/backend`)
```
app/Http/Controllers/Api/V1/   — all API controllers
app/Services/                  — WalletService, PaymentService, GeminiService
app/Events/                    — MessageSent, NotificationEvent
app/Filament/Resources/        — Filament admin resources
database/migrations/           — all tables (R1 + R2/R3 stubs)
routes/api.php                 — all /api/v1/ routes
routes/channels.php            — WebSocket channel auth
```

### Frontend (`/frontend`)
```
app/(auth)/                    — login, register, google-callback
app/(main)/                    — buyer-facing pages
app/artist/                    — artist profile + dashboard
components/ui/                 — shadcn components
components/shared/             — Navbar, ProductCard, StarRating, etc.
lib/                           — axios.ts, echo.ts, query-client.ts
hooks/                         — useAuth, useCart, useNotifications
stores/                        — authStore, cartStore (Zustand)
types/                         — api.ts, models.ts
messages/                      — ar.json, en.json
```
