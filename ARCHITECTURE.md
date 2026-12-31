# StayFinder High-Scale Architecture (10k -> 1M+ Concurrent Users)

## 1. Request & Edge Layer
- **CDN & Edge Caching** (Cloudflare / Vercel Edge): Public `GET /api/listings` and `GET /api/recommendations` return `Cache-Control: public, s-maxage=15, stale-while-revalidate=60` so 90%+ of read traffic is served at the edge without touching origin servers.
- **Load Balancing & Health Probe**: Origin instances expose `GET /api/health` (`SELECT 1` on PostgreSQL + Redis status) for zero-downtime rolling deploys and auto-scaling.

## 2. Stateless API & Cache-Aside Layer (`apps/web`)
- **Redis Cache-Aside + Bounded Memory Fallback** (`src/server/cache.ts`): Hot search queries and recommendation payloads are cached in Redis using O(1) versioned keys (`sf:v{version}:{namespace}:{hash}`) and automatically invalidated via `bumpListingsCacheVersion()` when new listings are created.
- **Distributed Rate Limiting** (`src/server/rate-limit.ts`): Fixed-window Redis counters protect `/api/auth/otp/request` and `/api/listings` from abuse, with graceful in-memory fallback.
- **Async Background Queues** (`BullMQ` + `Redis`): Search indexing, notifications, and media post-processing run asynchronously off the request thread.

## 3. Database & Storage Layer (`packages/db`)
- **Connection Pooling** (`packages/db/src/index.ts`): Configured `postgres.js` with `PG_POOL_MAX` (default `20`) and `prepare: false` for **PgBouncer / Supabase Transaction Pooler** compatibility across serverless/clustered containers.
- **Read Replicas & Spatial Indexing**: Route read-heavy search queries to PostgreSQL/PostGIS read replicas with `GIST` spatial indexes on coordinates and `B-tree` indexes on `(status, city, rent)`.
- **Object Storage + CDN**: User-uploaded room photos go directly via presigned URLs (`/api/uploads/presign`) to **Cloudflare R2 / AWS S3** behind a global CDN.

## 4. Mobile & Web Client Performance
- **Web (`apps/web`)**: `Three.js` (`HeroCanvas.tsx`) caps DPR at `1.5`, pauses on hidden tabs, and respects `prefers-reduced-motion`; `GSAP` (`GsapStagger`) and `Framer Motion` (`BlurText`) use GPU-composited transforms.
- **Mobile (`apps/mobile`)**: `React Query` caches responses (`staleTime: 60s`, exponential retry backoff) and `FlatList` uses windowed virtualization (`initialNumToRender=6`, `windowSize=5`, `removeClippedSubviews`) with 60fps `react-native-reanimated` UI-thread animations.
