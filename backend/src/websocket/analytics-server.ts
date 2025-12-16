/**
 * WebSocket Server for Real-time Analytics
 * Broadcasts cart events to connected clients
 */

import { Server as HttpServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { getAnalyticsStats, subscribeToEvents, CartEvent } from '../services/analytics.service';

let io: SocketIOServer | null = null;

/**
 * Initialize WebSocket server
 */
export function initializeWebSocketServer(httpServer: HttpServer): SocketIOServer {
  io = new SocketIOServer(httpServer, {
    cors: {
      origin: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3002',
      methods: ['GET', 'POST'],
    },
  });

  io.on('connection', (socket) => {
    console.log('[WebSocket] Client connected:', socket.id);

    // Send initial stats when client connects
    getAnalyticsStats().then((stats) => {
      socket.emit('analytics:stats', stats);
    });

    // Handle client requests for stats refresh
    socket.on('analytics:refresh', async () => {
      const stats = await getAnalyticsStats();
      socket.emit('analytics:stats', stats);
    });

    socket.on('disconnect', () => {
      console.log('[WebSocket] Client disconnected:', socket.id);
    });
  });

  // Subscribe to Redis Streams and broadcast events
  subscribeToEvents((event: CartEvent) => {
    io?.emit('analytics:event', event);

    // Also send updated stats
    getAnalyticsStats().then((stats) => {
      io?.emit('analytics:stats', stats);
    });
  });

  console.log('[WebSocket] Server initialized');
  return io;
}

/**
 * Get Socket.IO instance
 */
export function getSocketIO(): SocketIOServer | null {
  return io;
}

/**
 * Broadcast event to all connected clients
 */
export function broadcastEvent(event: CartEvent): void {
  if (io) {
    io.emit('analytics:event', event);
  }
}

/**
 * Broadcast stats update to all connected clients
 */
export async function broadcastStats(): Promise<void> {
  if (io) {
    const stats = await getAnalyticsStats();
    io.emit('analytics:stats', stats);
  }
}
