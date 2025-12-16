# Setup Instructions

## Quick Start

### Option 1: Using Docker (Recommended)

```bash
# Start Redis
docker-compose up -d

# Verify Redis is running
docker-compose ps

# Start Next.js dev server
npm run dev
```

### Option 2: Install Redis Locally (Ubuntu)

```bash
# Install Redis
sudo apt-get update
sudo apt-get install -y redis-server

# Start Redis
sudo systemctl start redis-server

# Enable Redis on boot
sudo systemctl enable redis-server

# Verify Redis is running
redis-cli ping
# Should return: PONG
```

### Option 3: Redis Cloud (Free Tier)

1. Go to https://redis.com/try-free/
2. Create account and database (30MB free)
3. Copy credentials to `.env.local`:
   ```
   REDIS_HOST=redis-xxxxx.cloud.redislabs.com
   REDIS_PORT=12345
   REDIS_PASSWORD=your_password
   ```

## Environment Setup

Copy `.env.local` and update with your credentials:

```bash
cp .env.example .env.local
# Edit .env.local with your API keys
```

## Running Tests

```bash
# Unit tests
npm test

# Watch mode
npm run test:watch

# Coverage
npm run test:coverage
```

## Development

```bash
# Start dev server (http://localhost:3000)
npm run dev

# Build for production
npm run build

# Start production server
npm start
```

## API Endpoints

All endpoints are available at `http://localhost:3000/api/`

- POST /api/cart - Add item
- GET /api/cart/:userId - Get cart
- PUT /api/cart/update - Update quantity
- DELETE /api/cart/:userId/:productId - Remove item
- DELETE /api/cart/:userId/clear - Clear cart
- GET /api/health - Health check

## Testing API with curl

```bash
# Health check
curl http://localhost:3000/api/health

# Add item to cart
curl -X POST http://localhost:3000/api/cart \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "user123",
    "productId": "prod001",
    "name": "Test Product",
    "quantity": 2,
    "price": 1999
  }'

# Get cart
curl http://localhost:3000/api/cart/user123
```
