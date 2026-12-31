# StayFinder — Production-Grade PG & Room Rental Platform

Mobile-first web application helping bachelors, college students, and working professionals find vacant PGs, single rooms, 1RK, 1BHK, and shared flats across India.

## Architecture

```text
                ┌───────────────────────────┐
                │   Cloudflare WAF / CDN    │
                └─────────────┬─────────────┘
                              │
                ┌─────────────▼─────────────┐
                │  Next.js 15 App Router    │
                │  (RSC + Route Handlers)   │
                └──┬──────────┬──────────┬──┘
                   │          │          │
        ┌──────────▼───┐ ┌────▼─────┐ ┌──▼──────────┐
        │ Typesense    │ │ Redis 7  │ │ BullMQ      │
        │ Geo + Typo   │ │ Rate Lim │ │ Workers     │
        │ Search       │ │ & Cache  │ │ (Email/WA)  │
        └──────────┬───┘ └──────────┘ └──────┬──────┘
                   │                         │
                ┌──▼─────────────────────────▼──┐
                │   PostgreSQL 16 + PostGIS     │
                │   (Drizzle ORM + GiST Index)  │
                └───────────────────────────────┘
```

## Quick Start

1. **Copy environment variables**:
   ```powershell
   Copy-Item .env.example .env
   ```
2. **Start Docker infrastructure (Postgres/PostGIS, Redis, Typesense, MinIO)**:
   ```powershell
   pnpm run infra:up
   ```
3. **Push schema & seed 200 listings (Chennai, Bengaluru, Pune)**:
   ```powershell
   pnpm run db:push
   pnpm run db:seed
   ```
4. **Run the web app**:
   ```powershell
   pnpm --filter @stayfinder/web run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

## Key Routes

* `/` — Hero with autocomplete search, campus/tech-park quick links, vacant listings
* `/search` — URL-synced filters (`nuqs`), mobile bottom-sheet filters, List / MapLibre toggle, cursor pagination
* `/listings/[id]` — Embla photo gallery, amenities, house rules, masked phone, WhatsApp, Request Visit form, Compare/Save
* `/compare` & `/saved` — Side-by-side comparison (up to 3) and shortlist
* `/owner` — Multi-step listing wizard, S3/R2 signed image upload, vacancy toggle, leads inbox
* `/admin` — KYC owner verification, listing moderation, abuse reports queue
* `/pg-in/[city]`, `/rooms-in/[city]/[area]`, `/near/[slug]` — ISR programmatic SEO pages + `sitemap.xml`
* `/login` — Phone OTP (`123456` in dev) & Google login (Auth.js v5)

## Verification & Load Testing

```powershell
pnpm -r run typecheck
pnpm --filter @stayfinder/web run lint
pnpm --filter @stayfinder/web run test
pnpm --filter @stayfinder/web run build
k6 run infra/loadtest/search.js
```

## Scaling Roadmap (Millions of Users)

1. **Phase 1 (0–100k MAU)**: Modular monolith on Vercel/ECS + Neon/Supabase Postgres + Upstash Redis + Typesense Cloud.
2. **Phase 2 (100k–1M MAU)**: Add PgBouncer connection pooling + read replicas; move BullMQ workers (sharp image resizing, Typesense sync, WhatsApp/Resend notifications) to dedicated worker containers; enable Cloudflare full-page ISR caching on `/pg-in/*` and `/rooms-in/*`.
3. **Phase 3 (1M+ MAU)**: Extract `search-service` and `messaging-service` (in-app chat + Razorpay token booking) into independent services behind an API gateway; partition `leads` and `audit_logs` by month.
