/**
 * Shared types for Cart Service
 * Used by both Backend and Frontend
 */

export interface CartItem {
  productId: string;
  name: string;
  quantity: number;       // 1-999
  price: number;          // in cents (>= 0)
  image?: string;         // URL to product image
  attributes?: {
    size?: string;
    color?: string;
    [key: string]: any;
  };
  addedAt: string;        // ISO 8601 timestamp
}

export interface Cart {
  userId: string;
  items: CartItem[];
  total: number;          // total price in cents
  itemCount: number;      // total number of items
  createdAt: string;      // ISO 8601
  updatedAt: string;      // ISO 8601
}

export interface AddToCartRequest {
  userId: string;
  productId: string;
  name: string;
  quantity: number;
  price: number;
  image?: string;
  attributes?: Record<string, any>;
}

export interface UpdateQuantityRequest {
  userId: string;
  productId: string;
  quantity: number;       // 0 = remove item
}

export interface OrderItem {
  productId: string;
  name: string;
  quantity: number;
  price: number;
  image?: string;
}

export interface Order {
  orderId: string;
  userId: string;
  items: OrderItem[];
  total: number;
  status: 'pending' | 'processing' | 'completed' | 'cancelled';
  createdAt: string;
}

export interface PurchaseHistory {
  userId: string;
  orders: Order[];
  totalOrders: number;
  totalSpent: number;
}
