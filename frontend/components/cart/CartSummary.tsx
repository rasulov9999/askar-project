'use client';

import { Cart } from '@/shared/types/cart.types';
import { useLanguage } from '@/frontend/providers/LanguageProvider';
import { ShoppingCart, Lock } from 'lucide-react';
import { motion } from 'framer-motion';

interface CartSummaryProps {
  cart: Cart;
  onCheckout?: () => void;
  isLoading?: boolean;
}

export function CartSummary({
  cart,
  onCheckout,
  isLoading = false,
}: CartSummaryProps) {
  const { t, language } = useLanguage();

  const formatPrice = (cents: number) => {
    return `$${(cents / 100).toFixed(2)}`;
  };

  const shipping = cart.total > 5000 ? 0 : 500;
  const tax = Math.round(cart.total * 0.08);
  const finalTotal = cart.total + shipping + tax;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white dark:bg-gray-800 rounded-xl shadow-md border border-gray-200 dark:border-gray-700 p-6 sticky top-20"
    >
      <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
        <ShoppingCart className="w-5 h-5" />
        {language === 'ru' ? 'Итог заказа' : 'Order Summary'}
      </h2>

      <div className="space-y-3 mb-6">
        {/* Subtotal */}
        <div className="flex justify-between text-gray-700 dark:text-gray-300">
          <span>{t.cart.subtotal} ({cart.itemCount} {cart.itemCount === 1 ? t.common.item : t.common.items})</span>
          <span className="font-semibold">{formatPrice(cart.total)}</span>
        </div>

        {/* Shipping */}
        <div className="flex justify-between text-gray-700 dark:text-gray-300">
          <span>{t.cart.shipping}</span>
          <span className={shipping === 0 ? 'text-green-600 dark:text-green-400 font-semibold' : ''}>
            {shipping === 0 ? t.common.free.toUpperCase() : formatPrice(shipping)}
          </span>
        </div>

        {/* Tax */}
        <div className="flex justify-between text-gray-700 dark:text-gray-300">
          <span>{t.cart.tax} (8%)</span>
          <span>{formatPrice(tax)}</span>
        </div>

        <div className="border-t border-gray-200 dark:border-gray-700 pt-3">
          <div className="flex justify-between text-lg font-bold text-gray-900 dark:text-white">
            <span>{t.common.total}</span>
            <span>{formatPrice(finalTotal)}</span>
          </div>
        </div>
      </div>

      {/* Free shipping notice */}
      {shipping > 0 && cart.total < 5000 && (
        <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/30 rounded-lg">
          <p className="text-sm text-blue-800 dark:text-blue-300">
            {language === 'ru'
              ? `Добавьте ещё на ${formatPrice(5000 - cart.total)} для бесплатной доставки!`
              : `Add ${formatPrice(5000 - cart.total)} more for free shipping!`}
          </p>
        </div>
      )}

      {/* Checkout Button */}
      <motion.button
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        onClick={onCheckout}
        disabled={isLoading || cart.items.length === 0}
        className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg shadow-sm disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {isLoading
          ? (language === 'ru' ? 'Обработка...' : 'Processing...')
          : t.cart.proceedToCheckout}
      </motion.button>

      {/* Security badges */}
      <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-center gap-2 text-xs text-gray-500 dark:text-gray-400">
          <Lock className="w-4 h-4" />
          <span>{language === 'ru' ? 'Безопасная оплата' : 'Secure checkout'}</span>
        </div>
      </div>
    </motion.div>
  );
}
