/**
 * PurchaseHistory Component
 * Displays user's order history
 */

'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { History, Package, ChevronDown, ChevronUp, RefreshCw, CheckCircle } from 'lucide-react';
import { useLanguage } from '@/frontend/providers/LanguageProvider';
import { Order, PurchaseHistory as PurchaseHistoryType } from '@/shared/types/cart.types';

interface PurchaseHistoryProps {
  userId: string;
}

export function PurchaseHistory({ userId }: PurchaseHistoryProps) {
  const { language } = useLanguage();
  const [history, setHistory] = useState<PurchaseHistoryType | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [expandedOrders, setExpandedOrders] = useState<Set<string>>(new Set());

  const fetchHistory = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(`/api/orders/${userId}`);
      const result = await response.json();
      if (result.success) {
        setHistory(result.data);
      }
    } catch (error) {
      console.error('Failed to fetch purchase history:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [userId]);

  const toggleOrder = (orderId: string) => {
    setExpandedOrders(prev => {
      const next = new Set(prev);
      if (next.has(orderId)) {
        next.delete(orderId);
      } else {
        next.add(orderId);
      }
      return next;
    });
  };

  const formatPrice = (cents: number) => {
    return `$${(cents / 100).toFixed(2)}`;
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return language === 'ru'
      ? date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })
      : date.toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' });
  };

  const getStatusColor = (status: Order['status']) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400';
      case 'processing':
        return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400';
      case 'pending':
        return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400';
      case 'cancelled':
        return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
      default:
        return 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400';
    }
  };

  const getStatusText = (status: Order['status']) => {
    if (language === 'ru') {
      switch (status) {
        case 'completed': return 'Выполнен';
        case 'processing': return 'В обработке';
        case 'pending': return 'Ожидает';
        case 'cancelled': return 'Отменён';
        default: return status;
      }
    }
    return status.charAt(0).toUpperCase() + status.slice(1);
  };

  if (isLoading) {
    return (
      <div className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-center gap-3 py-8">
          <RefreshCw className="w-5 h-5 animate-spin text-blue-600 dark:text-blue-400" />
          <span className="text-gray-600 dark:text-gray-400">
            {language === 'ru' ? 'Загрузка истории...' : 'Loading history...'}
          </span>
        </div>
      </div>
    );
  }

  if (!history || history.orders.length === 0) {
    return (
      <div className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700">
        <div className="text-center py-8">
          <History className="w-12 h-12 mx-auto mb-3 text-gray-400" />
          <p className="text-gray-600 dark:text-gray-400">
            {language === 'ru' ? 'История покупок пуста' : 'No purchase history yet'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <History className="w-6 h-6 text-blue-600 dark:text-blue-400" />
          <div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">
              {language === 'ru' ? 'История покупок' : 'Purchase History'}
            </h2>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {history.totalOrders} {language === 'ru' ? 'заказов' : 'orders'} • {formatPrice(history.totalSpent)} {language === 'ru' ? 'всего' : 'total'}
            </p>
          </div>
        </div>
        <button
          onClick={fetchHistory}
          className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
          title={language === 'ru' ? 'Обновить' : 'Refresh'}
        >
          <RefreshCw className="w-4 h-4 text-gray-600 dark:text-gray-400" />
        </button>
      </div>

      {/* Orders List */}
      <div className="space-y-4">
        <AnimatePresence mode="popLayout">
          {history.orders.map((order) => (
            <motion.div
              key={order.orderId}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden"
            >
              {/* Order Header */}
              <button
                onClick={() => toggleOrder(order.orderId)}
                className="w-full p-4 flex items-center justify-between bg-gray-50 dark:bg-gray-700/50 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <Package className="w-5 h-5 text-gray-500 dark:text-gray-400" />
                  <div className="text-left">
                    <p className="font-medium text-gray-900 dark:text-white">
                      {order.orderId}
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {formatDate(order.createdAt)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(order.status)}`}>
                    <CheckCircle className="w-3 h-3 inline mr-1" />
                    {getStatusText(order.status)}
                  </span>
                  <span className="font-bold text-gray-900 dark:text-white">
                    {formatPrice(order.total)}
                  </span>
                  {expandedOrders.has(order.orderId) ? (
                    <ChevronUp className="w-5 h-5 text-gray-400" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-gray-400" />
                  )}
                </div>
              </button>

              {/* Order Items */}
              <AnimatePresence>
                {expandedOrders.has(order.orderId) && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <div className="p-4 space-y-3 border-t border-gray-200 dark:border-gray-700">
                      {order.items.map((item, index) => (
                        <div
                          key={`${order.orderId}-${item.productId}-${index}`}
                          className="flex items-center gap-4"
                        >
                          {item.image && (
                            <img
                              src={item.image}
                              alt={item.name}
                              className="w-12 h-12 object-cover rounded-lg"
                            />
                          )}
                          <div className="flex-1">
                            <p className="font-medium text-gray-900 dark:text-white">
                              {item.name}
                            </p>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                              {language === 'ru' ? 'Кол-во:' : 'Qty:'} {item.quantity} × {formatPrice(item.price)}
                            </p>
                          </div>
                          <span className="font-medium text-gray-900 dark:text-white">
                            {formatPrice(item.price * item.quantity)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
