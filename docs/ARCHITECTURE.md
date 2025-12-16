# System Architecture
**Project:** E-commerce Cart Service v2.0
**Version:** 1.0
**Last Updated:** 2025-12-15

---

## 🎯 Overview

This is a high-performance shopping cart microservice built with:
- **Multi-Agent Development:** 4 parallel agents (Backend, Frontend, Supervisor, Test-Runner)
- **TDD Methodology:** 100% test-first development (RED→GREEN→REFACTOR)
- **Modern Stack:** Next.js 15, TypeScript, Redis, PostgreSQL, Claude API
- **AI/ML Features:** Intelligent recommendations, real-time analytics, hybrid storage

---

## 🏗️ System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                        CLIENT LAYER                         │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Next.js 15 App Router (React + TypeScript)         │   │
│  │  - Cart UI Components (Tailwind CSS)                │   │
│  │  - React Query (Data Fetching & Caching)            │   │
│  │  - Framer Motion (Animations)                       │   │
│  │  - Optimistic Updates                               │   │
│  └──────────────────────────────────────────────────────┘   │
└───────────────────────┬─────────────────────────────────────┘
                        │
                   HTTP/JSON API
                        │
┌───────────────────────▼─────────────────────────────────────┐
│                     API LAYER (Next.js)                     │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  API Routes (/api/cart/*)                           │   │
│  │  - Request Validation (Zod)                         │   │
│  │  - Error Handling Middleware                        │   │
│  │  - Rate Limiting (100/min)                          │   │
│  └──────────────────────────────────────────────────────┘   │
└───────────────────────┬─────────────────────────────────────┘
                        │
                 Service Layer
                        │
┌───────────────────────▼─────────────────────────────────────┐
│                   BUSINESS LOGIC LAYER                      │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Cart Service                                        │   │
│  │  - Add/Update/Remove Items                          │   │
│  │  - Calculate Totals                                 │   │
│  │  - Validate Cart Limits                             │   │
│  └──────────────────────────────────────────────────────┘   │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  AI Recommendations Service (Claude API)            │   │
│  │  - Analyze cart context                             │   │
│  │  - Generate smart recommendations                   │   │
│  └──────────────────────────────────────────────────────┘   │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Analytics Service                                   │   │
│  │  - Track cart events                                │   │
│  │  - Calculate metrics                                │   │
│  │  - Real-time aggregation                            │   │
│  └──────────────────────────────────────────────────────┘   │
└───────────────────────┬─────────────────────────────────────┘
                        │
                 Data Access
                        │
┌───────────────────────▼─────────────────────────────────────┐
│                   DATA STORAGE LAYER                        │
│  ┌─────────────────────┐      ┌──────────────────────┐     │
│  │  Redis (Primary)    │      │  PostgreSQL          │     │
│  │  - Active carts     │      │  - Abandoned carts   │     │
│  │  - TTL: 24 hours    │      │  - Retention: 30d    │     │
│  │  - <10ms latency    │      │  - Cold storage      │     │
│  │  - Redis Streams    │      │  - Analytics         │     │
│  └─────────────────────┘      └──────────────────────┘     │
└─────────────────────────────────────────────────────────────┘
```

---

## 🔄 Multi-Agent Development Flow

```
┌──────────────────────────────────────────────────────────┐
│                   SUPERVISOR (Main Branch)               │
│  - Manages docs/API_CONTRACT.md                         │
│  - Coordinates agent communication                      │
│  - Resolves conflicts                                   │
│  - Merges branches                                      │
└────────────┬─────────────────────────────┬───────────────┘
             │                             │
    Reads API Contract          Reads API Contract
             │                             │
┌────────────▼──────────┐     ┌───────────▼───────────────┐
│  BACKEND ARCHITECT    │     │  FRONTEND DEVELOPER       │
│  (feat/backend)       │     │  (feat/frontend)          │
│                       │     │                           │
│  TDD Cycle:           │     │  TDD Cycle:               │
│  1. Write tests (RED) │     │  1. Write tests (RED)     │
│  2. Implement (GREEN) │     │  2. Implement (GREEN)     │
│  3. Refactor (BLUE)   │     │  3. Refactor (BLUE)       │
│                       │     │                           │
│  Builds:              │     │  Builds:                  │
│  - API endpoints      │     │  - UI components          │
│  - Business logic     │     │  - React hooks            │
│  - Redis integration  │     │  - Pages                  │
└───────────┬───────────┘     └───────────┬───────────────┘
            │                             │
            └──────────┬──────────────────┘
                       │
          Communicate via SYNC_LOG.md
                       │
┌──────────────────────▼──────────────────────────────────┐
│             TEST RUNNER (Automated)                     │
│  - Runs tests after every change                       │
│  - Reports failures in SYNC_LOG.md                     │
│  - Tracks coverage (target: >80%)                      │
└─────────────────────────────────────────────────────────┘
```

---

## 📊 Data Flow

### 1. Add to Cart Flow
```
User clicks "Add to Cart"
    ↓
Frontend: Optimistic update (instant UI feedback)
    ↓
API Call: POST /api/cart
    ↓
Validation: Zod schema validation
    ↓
Business Logic: Cart Service
    - Check cart limits (max 50 items)
    - Check quantity limits (max 999)
    - Calculate new total
    ↓
Storage: Redis (ioredis)
    - HSET cart:{userId}
    - EXPIRE 24 hours
    ↓
Analytics: Track event
    - Redis Streams
    - Real-time metrics
    ↓
Response: Updated cart JSON
    ↓
Frontend: Sync with server state
    ↓
AI Service: Generate recommendations (async)
```

### 2. Get Cart Flow
```
User visits cart page
    ↓
API Call: GET /api/cart/:userId
    ↓
Storage Lookup: Hybrid Strategy
    - Try Redis (hot storage) - <10ms
    - If miss, try PostgreSQL (cold storage) - ~50ms
    - If found in cold, promote to hot
    ↓
Response: Cart data or null
    ↓
Frontend: Render cart UI
```

---

## 🗄️ Data Models

### Redis Schema
```
Key Pattern: cart:{userId}
Type: Hash
TTL: 24 hours (active), 1 hour (empty)

Fields:
- items: JSON string of CartItem[]
- total: number (in cents)
- itemCount: number
- createdAt: ISO timestamp
- updatedAt: ISO timestamp

Example:
cart:user123 -> {
  "items": "[{\"productId\":\"p1\",\"name\":\"...\",\"quantity\":2}]",
  "total": "4999",
  "itemCount": "2",
  "createdAt": "2025-12-15T10:00:00Z",
  "updatedAt": "2025-12-15T10:30:00Z"
}
```

### PostgreSQL Schema
```sql
CREATE TABLE carts (
  id SERIAL PRIMARY KEY,
  user_id VARCHAR(255) UNIQUE NOT NULL,
  data JSONB NOT NULL,
  abandoned_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_carts_user_id ON carts(user_id);
CREATE INDEX idx_carts_abandoned_at ON carts(abandoned_at);
```

---

## 🔐 Security Considerations

### Input Validation
- All inputs validated with Zod schemas
- SQL injection: N/A (using ORMs/query builders)
- XSS: React auto-escapes by default
- CSRF: Next.js built-in protection

### Rate Limiting
- 100 requests/minute per IP
- 1000 requests/hour per IP
- Implemented at API middleware level

### Data Protection
- No sensitive data stored (no payment info)
- User IDs are opaque strings
- HTTPS in production (enforced by Vercel)

---

## ⚡ Performance Optimizations

### Backend
1. **Redis Caching:** <10ms response time for active carts
2. **Connection Pooling:** ioredis with connection reuse
3. **Async Operations:** Non-blocking I/O throughout
4. **Lazy Loading:** PostgreSQL only for cold data

### Frontend
1. **Optimistic Updates:** Instant UI feedback
2. **React Query:** Smart caching and refetching
3. **Code Splitting:** Dynamic imports for routes
4. **Image Optimization:** Next.js automatic optimization

### Target Metrics
- API Response Time: <100ms (p95)
- Redis Operations: <10ms (p95)
- Frontend FCP: <1.5s
- Lighthouse Score: >90

---

## 🧪 Testing Strategy

### Test Pyramid
```
        /\
       /E2E\      (10% - Playwright)
      /------\
     /  API   \   (30% - Integration tests)
    /----------\
   /   UNIT     \ (60% - Jest unit tests)
  /--------------\
```

### Coverage Requirements
- **Minimum:** 80% overall
- **Statements:** >80%
- **Branches:** >75%
- **Functions:** >80%
- **Lines:** >80%

### TDD Process
Every feature MUST follow:
1. **RED:** Write failing test
2. **GREEN:** Minimal implementation
3. **REFACTOR:** Improve while keeping tests green

---

## 🚀 Deployment Architecture

### Development
```
Local Machine
  ├── Next.js Dev Server (localhost:3000)
  ├── Redis (local or Redis Cloud)
  └── PostgreSQL (optional)
```

### Production (Vercel)
```
Vercel Edge Network
  ├── Next.js (Serverless Functions)
  ├── Redis Cloud (managed)
  ├── Vercel Postgres (managed)
  └── CDN (static assets)

Auto-scaling:
- Serverless functions: Automatic
- Redis: Fixed capacity (30MB free tier)
- Postgres: Auto-scaling
```

---

## 📈 Monitoring & Observability

### Health Checks
- Endpoint: GET /api/health
- Checks: API status, Redis connectivity
- Frequency: Every 30 seconds

### Logging
- Server-side: console.log (captured by Vercel)
- Client-side: Minimal (errors only)
- Format: Structured JSON logs

### Metrics (Future)
- Request rate
- Error rate
- Response time (p50, p95, p99)
- Cart size distribution
- Conversion funnel

---

## 🔄 CI/CD Pipeline

```
Git Push
    ↓
GitHub Actions / Vercel
    ↓
┌─────────────────────┐
│  1. Install Deps    │
│  2. Type Check      │
│  3. Lint            │
│  4. Unit Tests      │
│  5. Integration     │
│  6. Build           │
│  7. E2E Tests       │
└─────────┬───────────┘
          ↓
    Deploy to Vercel
          ↓
    Run Smoke Tests
          ↓
    ✅ Production Live
```

---

## 📚 Technology Stack

### Frontend
- **Framework:** Next.js 15 (App Router)
- **Language:** TypeScript 5
- **Styling:** Tailwind CSS 3
- **State:** React Query (TanStack Query)
- **Animations:** Framer Motion
- **Icons:** Lucide React

### Backend
- **Runtime:** Node.js 20+
- **Framework:** Next.js API Routes
- **Validation:** Zod
- **Cache:** ioredis (Redis client)
- **Database:** PostgreSQL (via Prisma)
- **AI:** Anthropic Claude API

### Testing
- **Unit:** Jest + React Testing Library
- **E2E:** Playwright
- **Coverage:** Jest coverage reports

### DevOps
- **Hosting:** Vercel
- **Cache:** Redis Cloud
- **Database:** Vercel Postgres / Supabase
- **CI/CD:** Vercel Auto-deploy
- **Monitoring:** Vercel Analytics

---

## 🎯 Future Enhancements (Roadmap)

### Phase 2
- [ ] User authentication (JWT)
- [ ] Wishlist functionality
- [ ] Product recommendations ML model
- [ ] Multi-currency support

### Phase 3
- [ ] Cart sharing (social features)
- [ ] Scheduled cart reminders
- [ ] Advanced analytics dashboard
- [ ] A/B testing framework

---

**Last Updated:** 2025-12-15 by @supervisor
**Version:** 1.0
