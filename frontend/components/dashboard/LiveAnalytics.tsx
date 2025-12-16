/**
 * LiveAnalytics Component
 * Real-time analytics dashboard with WebSocket updates
 */

'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Activity,
  Users,
  DollarSign,
  TrendingUp,
  RefreshCw,
  Zap,
} from 'lucide-react';
import { io, Socket } from 'socket.io-client';

interface CartEvent {
  type: 'add' | 'update' | 'remove' | 'clear' | 'view';
  userId: string;
  productId?: string;
  quantity?: number;
  value?: number;
  timestamp: string;
}

interface AnalyticsStats {
  totalEvents: number;
  activeUsers: number;
  cartValue: number;
  topProducts: Array<{ productId: string; count: number }>;
  recentEvents: CartEvent[];
}

export function LiveAnalytics() {
  const [stats, setStats] = useState<AnalyticsStats | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [latestEvent, setLatestEvent] = useState<CartEvent | null>(null);
  const [usePolling, setUsePolling] = useState(false);

  // Fetch stats via HTTP API
  const fetchStats = async () => {
    try {
      const response = await fetch('/api/analytics/stats');
      const result = await response.json();
      if (result.success) {
        setStats(result.data);
      }
    } catch (error) {
      console.error('[LiveAnalytics] Failed to fetch stats:', error);
    }
  };

  useEffect(() => {
    // Try WebSocket first, fallback to polling
    const wsUrl = typeof window !== 'undefined'
      ? window.location.origin
      : 'http://localhost:3000';

    const newSocket = io(wsUrl, {
      transports: ['websocket', 'polling'],
      timeout: 5000,
      reconnectionAttempts: 2,
    });

    let connectionTimeout: NodeJS.Timeout;

    newSocket.on('connect', () => {
      console.log('[LiveAnalytics] Connected to WebSocket');
      setIsConnected(true);
      clearTimeout(connectionTimeout);
    });

    newSocket.on('disconnect', () => {
      console.log('[LiveAnalytics] Disconnected from WebSocket');
      setIsConnected(false);
    });

    newSocket.on('connect_error', () => {
      console.log('[LiveAnalytics] WebSocket connection failed, using HTTP polling');
      setUsePolling(true);
      fetchStats();
    });

    newSocket.on('analytics:stats', (newStats: AnalyticsStats) => {
      setStats(newStats);
    });

    newSocket.on('analytics:event', (event: CartEvent) => {
      setLatestEvent(event);
      setTimeout(() => setLatestEvent(null), 3000);
    });

    setSocket(newSocket);

    // Fallback: if no stats after 3 seconds, use HTTP
    connectionTimeout = setTimeout(() => {
      if (!stats) {
        console.log('[LiveAnalytics] No WebSocket data, falling back to HTTP');
        setUsePolling(true);
        fetchStats();
      }
    }, 3000);

    return () => {
      clearTimeout(connectionTimeout);
      newSocket.close();
    };
  }, []);

  // Polling interval when WebSocket is not available
  useEffect(() => {
    if (!usePolling) return;

    const interval = setInterval(fetchStats, 5000);
    return () => clearInterval(interval);
  }, [usePolling]);

  const handleRefresh = () => {
    if (usePolling) {
      fetchStats();
    } else if (socket) {
      socket.emit('analytics:refresh');
    }
  };

  const formatCurrency = (value: number) => {
    return `$${(value / 100).toFixed(2)}`;
  };

  const getEventColor = (type: string) => {
    switch (type) {
      case 'add':
        return 'bg-green-500';
      case 'update':
        return 'bg-blue-500';
      case 'remove':
        return 'bg-red-500';
      case 'clear':
        return 'bg-orange-500';
      case 'view':
        return 'bg-purple-500';
      default:
        return 'bg-gray-500';
    }
  };

  if (!stats) {
    return (
      <div className="p-8 bg-white rounded-lg shadow-lg">
        <div className="flex items-center justify-center gap-3">
          <RefreshCw className="w-5 h-5 animate-spin text-blue-600" />
          <p className="text-gray-600">Loading analytics...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Activity className="w-8 h-8 text-blue-600" />
          <div>
            <h2 className="text-2xl font-bold text-gray-900">
              Live Analytics Dashboard
            </h2>
            <p className="text-sm text-gray-600">Real-time cart activity</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div
            className={`flex items-center gap-2 px-3 py-1 rounded-full ${
              isConnected ? 'bg-green-100 text-green-700' : usePolling ? 'bg-blue-100 text-blue-700' : 'bg-red-100 text-red-700'
            }`}
          >
            <div
              className={`w-2 h-2 rounded-full ${
                isConnected ? 'bg-green-500 animate-pulse' : usePolling ? 'bg-blue-500 animate-pulse' : 'bg-red-500'
              }`}
            />
            <span className="text-sm font-medium">
              {isConnected ? 'Live' : usePolling ? 'Polling' : 'Offline'}
            </span>
          </div>

          <button
            onClick={handleRefresh}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            title="Refresh stats"
          >
            <RefreshCw className="w-5 h-5 text-gray-600" />
          </button>
        </div>
      </div>

      {/* Latest Event Toast */}
      <AnimatePresence>
        {latestEvent && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="p-4 bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-200 rounded-lg"
          >
            <div className="flex items-center gap-3">
              <Zap className="w-5 h-5 text-blue-600" />
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-900">
                  New Event: <span className="uppercase">{latestEvent.type}</span>
                </p>
                <p className="text-xs text-gray-600">
                  User: {latestEvent.userId} • {latestEvent.productId || 'All items'}
                </p>
              </div>
              <div className={`w-3 h-3 rounded-full ${getEventColor(latestEvent.type)}`} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Total Events */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-6 bg-white rounded-lg shadow-md border border-gray-200"
        >
          <div className="flex items-center justify-between mb-4">
            <Activity className="w-8 h-8 text-blue-600" />
            <span className="text-3xl font-bold text-gray-900">{stats.totalEvents}</span>
          </div>
          <h3 className="text-sm font-medium text-gray-600">Total Events</h3>
        </motion.div>

        {/* Active Users */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="p-6 bg-white rounded-lg shadow-md border border-gray-200"
        >
          <div className="flex items-center justify-between mb-4">
            <Users className="w-8 h-8 text-green-600" />
            <span className="text-3xl font-bold text-gray-900">{stats.activeUsers}</span>
          </div>
          <h3 className="text-sm font-medium text-gray-600">Active Users (5m)</h3>
        </motion.div>

        {/* Cart Value */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="p-6 bg-white rounded-lg shadow-md border border-gray-200"
        >
          <div className="flex items-center justify-between mb-4">
            <DollarSign className="w-8 h-8 text-purple-600" />
            <span className="text-3xl font-bold text-gray-900">
              {formatCurrency(stats.cartValue)}
            </span>
          </div>
          <h3 className="text-sm font-medium text-gray-600">Total Cart Value</h3>
        </motion.div>
      </div>

      {/* Top Products */}
      {stats.topProducts.length > 0 && (
        <div className="p-6 bg-white rounded-lg shadow-md border border-gray-200">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="w-6 h-6 text-blue-600" />
            <h3 className="text-lg font-bold text-gray-900">Top Products</h3>
          </div>

          <div className="space-y-3">
            {stats.topProducts.map((product, index) => (
              <div key={product.productId} className="flex items-center gap-3">
                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold text-sm">
                  {index + 1}
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-900">{product.productId}</p>
                </div>
                <div className="text-sm font-bold text-gray-700">{product.count} adds</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent Events */}
      {stats.recentEvents.length > 0 && (
        <div className="p-6 bg-white rounded-lg shadow-md border border-gray-200">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Recent Events</h3>

          <div className="space-y-2">
            {stats.recentEvents.slice(0, 5).map((event, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
                className="flex items-center gap-3 p-3 bg-gray-50 rounded-md"
              >
                <div className={`w-2 h-2 rounded-full ${getEventColor(event.type)}`} />
                <span className="text-xs font-mono text-gray-600 uppercase">{event.type}</span>
                <span className="text-sm text-gray-700">{event.userId}</span>
                {event.productId && (
                  <span className="text-sm text-gray-600">• {event.productId}</span>
                )}
                <span className="ml-auto text-xs text-gray-500">
                  {new Date(event.timestamp).toLocaleTimeString()}
                </span>
              </motion.div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
