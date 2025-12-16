# API Contract - E-commerce Cart Service
**Version:** 1.0
**Last Updated:** 2025-12-15
**Status:** APPROVED
**Owner:** Supervisor

This is the **source of truth** for all API endpoints.
Backend and Frontend MUST follow this contract strictly.

---

## 📋 Table of Contents
1. [Base Configuration](#base-configuration)
2. [Response Format](#response-format)
3. [Endpoints](#endpoints)
4. [Error Codes](#error-codes)
5. [Rate Limiting](#rate-limiting)
6. [Change History](#change-history)

---

## Base Configuration

### Base URLs
- **Development:** `http://localhost:3000/api`
- **Production:** `https://cart-service.vercel.app/api`

### Content Type
- **Request:** `application/json`
- **Response:** `application/json`

### Authentication
- Currently: None (userId-based)
- Future: JWT Bearer token

---

## Response Format

All API responses follow this standard format:

### Success Response
```typescript
{
  success: true,
  data: T,  // Actual response data
  message?: string,  // Optional success message
  meta: {
    timestamp: string,  // ISO 8601
    requestId: string   // UUID for tracking
  }
}
```

### Error Response
```typescript
{
  success: false,
  error: string,      // Error code (see Error Codes section)
  message: string,    // Human-readable message
  details?: any,      // Additional error details (e.g., validation errors)
  meta: {
    timestamp: string,
    requestId: string
  }
}
```

---

## Endpoints

### 1. POST /api/cart
**Description:** Add item to cart or increase quantity if item already exists.

**Request Body:**
```typescript
{
  userId: string;        // Required, min length: 1
  productId: string;     // Required, min length: 1
  name: string;          // Required, min length: 1
  quantity: number;      // Required, range: 1-999
  price: number;         // Required, >= 0 (in cents)
  image?: string;        // Optional, valid URL
  attributes?: {         // Optional
    size?: string;
    color?: string;
    [key: string]: any;
  };
}
```

**Validation Rules (Zod):**
```typescript
const AddToCartSchema = z.object({
  userId: z.string().min(1, "User ID is required"),
  productId: z.string().min(1, "Product ID is required"),
  name: z.string().min(1, "Product name is required"),
  quantity: z.number().int().min(1).max(999, "Quantity must be between 1 and 999"),
  price: z.number().min(0, "Price must be non-negative"),
  image: z.string().url().optional(),
  attributes: z.record(z.any()).optional(),
});
```

**Response 201 (Created):**
```typescript
{
  success: true,
  data: {
    userId: string,
    items: CartItem[],
    total: number,
    itemCount: number,
    updatedAt: string
  },
  message: "Item added to cart successfully",
  meta: {
    timestamp: "2025-12-15T10:30:00.000Z",
    requestId: "550e8400-e29b-41d4-a716-446655440000"
  }
}
```

**Response 400 (Validation Error):**
```typescript
{
  success: false,
  error: "VALIDATION_ERROR",
  message: "Invalid request data",
  details: [
    {
      field: "quantity",
      message: "Quantity must be between 1 and 999"
    }
  ],
  meta: {
    timestamp: "2025-12-15T10:30:00.000Z",
    requestId: "550e8400-e29b-41d4-a716-446655440000"
  }
}
```

**Response 409 (Conflict - Cart Limit):**
```typescript
{
  success: false,
  error: "CART_LIMIT_EXCEEDED",
  message: "Cart can contain maximum 50 unique items",
  meta: { ... }
}
```

**Response 500 (Internal Error):**
```typescript
{
  success: false,
  error: "INTERNAL_ERROR",
  message: "Failed to add item to cart",
  meta: { ... }
}
```

---

### 2. GET /api/cart/:userId
**Description:** Retrieve user's shopping cart.

**URL Parameters:**
- `userId`: string (required)

**Response 200 (Cart Exists):**
```typescript
{
  success: true,
  data: {
    userId: string,
    items: CartItem[],
    total: number,        // Total price in cents
    itemCount: number,    // Total number of items
    createdAt: string,    // ISO 8601
    updatedAt: string     // ISO 8601
  },
  meta: { ... }
}
```

**Response 200 (Cart Empty/Not Exists):**
```typescript
{
  success: true,
  data: null,  // IMPORTANT: null, not empty object!
  meta: { ... }
}
```

**Response 400 (Invalid UserId):**
```typescript
{
  success: false,
  error: "INVALID_USER_ID",
  message: "User ID is required and must be a non-empty string",
  meta: { ... }
}
```

**Response 500 (Redis Error):**
```typescript
{
  success: false,
  error: "REDIS_ERROR",
  message: "Failed to retrieve cart from storage",
  meta: { ... }
}
```

---

### 3. PUT /api/cart/update
**Description:** Update item quantity in cart. Set quantity to 0 to remove item.

**Request Body:**
```typescript
{
  userId: string;        // Required
  productId: string;     // Required
  quantity: number;      // Required, range: 0-999 (0 = remove)
}
```

**Validation Rules:**
```typescript
const UpdateQuantitySchema = z.object({
  userId: z.string().min(1),
  productId: z.string().min(1),
  quantity: z.number().int().min(0).max(999),
});
```

**Response 200 (Success):**
```typescript
{
  success: true,
  data: Cart,  // Updated cart object
  message: "Quantity updated successfully",
  meta: { ... }
}
```

**Response 404 (Item Not Found):**
```typescript
{
  success: false,
  error: "ITEM_NOT_FOUND",
  message: "Item not found in cart",
  meta: { ... }
}
```

---

### 4. DELETE /api/cart/:userId/:productId
**Description:** Remove specific item from cart.

**URL Parameters:**
- `userId`: string (required)
- `productId`: string (required)

**Response 200 (Success):**
```typescript
{
  success: true,
  data: Cart,  // Updated cart object (may be null if cart becomes empty)
  message: "Item removed from cart successfully",
  meta: { ... }
}
```

**Response 404 (Item Not Found):**
```typescript
{
  success: false,
  error: "ITEM_NOT_FOUND",
  message: "Item not found in cart",
  meta: { ... }
}
```

---

### 5. DELETE /api/cart/:userId/clear
**Description:** Clear entire cart (remove all items).

**URL Parameters:**
- `userId`: string (required)

**Response 200 (Success):**
```typescript
{
  success: true,
  data: null,
  message: "Cart cleared successfully",
  meta: { ... }
}
```

**Response 404 (Cart Not Found):**
```typescript
{
  success: false,
  error: "CART_NOT_FOUND",
  message: "Cart not found for user",
  meta: { ... }
}
```

---

### 6. GET /api/health
**Description:** Health check endpoint for monitoring.

**Response 200 (Healthy):**
```typescript
{
  status: "healthy",
  services: {
    api: {
      status: "up",
      uptime: number  // seconds
    },
    redis: {
      status: "up",
      connected: true,
      latency: number  // milliseconds
    }
  },
  timestamp: string
}
```

**Response 503 (Unhealthy):**
```typescript
{
  status: "unhealthy",
  services: {
    api: {
      status: "up",
      uptime: number
    },
    redis: {
      status: "down",
      connected: false,
      error: string
    }
  },
  timestamp: string
}
```

---

## TypeScript Types

### CartItem
```typescript
interface CartItem {
  productId: string;
  name: string;
  quantity: number;       // 1-999
  price: number;          // in cents (>= 0)
  image?: string;         // URL
  attributes?: {
    [key: string]: any;
  };
  addedAt: string;        // ISO 8601
}
```

### Cart
```typescript
interface Cart {
  userId: string;
  items: CartItem[];
  total: number;          // total price in cents
  itemCount: number;      // sum of all item quantities
  createdAt: string;      // ISO 8601
  updatedAt: string;      // ISO 8601
}
```

---

## Error Codes

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `VALIDATION_ERROR` | 400 | Invalid request data |
| `INVALID_USER_ID` | 400 | Missing or invalid userId |
| `CART_NOT_FOUND` | 404 | Cart doesn't exist for user |
| `ITEM_NOT_FOUND` | 404 | Item not in cart |
| `CART_LIMIT_EXCEEDED` | 409 | Max 50 unique items exceeded |
| `QUANTITY_EXCEEDED` | 400 | Quantity > 999 |
| `REDIS_ERROR` | 500 | Redis connection/operation failed |
| `INTERNAL_ERROR` | 500 | Unexpected server error |
| `RATE_LIMIT_EXCEEDED` | 429 | Too many requests |

---

## Rate Limiting

**Limits:**
- 100 requests per minute per IP address
- 1000 requests per hour per IP address

**Response 429 (Rate Limit Exceeded):**
```typescript
{
  success: false,
  error: "RATE_LIMIT_EXCEEDED",
  message: "Too many requests. Please try again later.",
  retryAfter: number,  // seconds until reset
  meta: {
    timestamp: string,
    requestId: string
  }
}
```

**Headers:**
- `X-RateLimit-Limit`: Maximum requests per window
- `X-RateLimit-Remaining`: Requests remaining
- `X-RateLimit-Reset`: Timestamp when limit resets

---

## Business Rules

### Cart Limits
- Maximum **50 unique items** per cart
- Maximum **999 quantity** per item
- Maximum **$10,000** (1,000,000 cents) total cart value
- Minimum **1 quantity** per item

### Data Persistence
- Active carts: **24 hours** TTL in Redis
- Empty carts: **1 hour** TTL in Redis
- Abandoned carts (23+ hours old): Migrate to PostgreSQL (30 days retention)

### Price Handling
- All prices in **cents** (to avoid floating point issues)
- Frontend should divide by 100 for display
- Backend stores and calculates in cents

---

## Change History

### v1.0 - 2025-12-15 (Initial Release)
- Created by: @supervisor
- All 6 endpoints defined
- Response formats standardized
- Error codes documented
- Rate limiting specified

---

## Notes for Developers

### Backend (@backend-architect):
1. ✅ Use Zod schemas for validation
2. ✅ Return proper HTTP status codes
3. ✅ Include `requestId` in all responses (use `crypto.randomUUID()`)
4. ✅ Log all errors with context
5. ✅ Handle Redis connection failures gracefully

### Frontend (@frontend-developer):
1. ✅ Always check `success` field in responses
2. ✅ Handle all error codes appropriately
3. ✅ Display user-friendly error messages
4. ✅ Convert prices from cents to dollars for display
5. ✅ Implement optimistic updates for better UX

---

**Questions or Changes?**
Post in `docs/SYNC_LOG.md` with tag @supervisor
