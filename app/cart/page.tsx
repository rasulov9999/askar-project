'use client';

import { useCart } from '@/frontend/hooks/useCart';
import { useLanguage } from '@/frontend/providers/LanguageProvider';
import { CartItem } from '@/frontend/components/cart/CartItem';
import { CartSummary } from '@/frontend/components/cart/CartSummary';
import { EmptyCart } from '@/frontend/components/cart/EmptyCart';
import { AIRecommendations } from '@/frontend/components/cart/AIRecommendations';
import { PurchaseHistory } from '@/frontend/components/cart/PurchaseHistory';
import { AnimatePresence, motion } from 'framer-motion';
import { Loader2, Trash2, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

const MOCK_USER_ID = 'user-123';

export default function CartPage() {
  const { t, language } = useLanguage();
  const {
    cart,
    isLoading,
    error,
    updateQuantity,
    removeItem,
    clearCart,
    isUpdating,
    isClearing,
  } = useCart(MOCK_USER_ID);

  const handleCheckout = () => {
    alert(language === 'ru' ? 'Оформление заказа скоро!' : 'Checkout functionality coming soon!');
  };

  const handleClearCart = () => {
    const message = language === 'ru'
      ? 'Вы уверены, что хотите очистить корзину?'
      : 'Are you sure you want to clear your cart?';
    if (confirm(message)) {
      clearCart();
    }
  };

  const handleQuantityChange = (productId: string, quantity: number) => {
    updateQuantity({ productId, quantity });
  };

  const handleRemoveItem = (productId: string) => {
    removeItem(productId);
  };

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-blue-600 dark:text-blue-400 mx-auto mb-4" />
          <p className="text-gray-600 dark:text-gray-400">{t.common.loading}</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center max-w-md">
          <div className="w-16 h-16 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center mx-auto mb-4">
            <span className="text-2xl">⚠️</span>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            {t.common.error}
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mb-4">
            {error.message}
          </p>
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-colors"
          >
            {t.common.retry}
          </button>
        </div>
      </div>
    );
  }

  if (!cart || cart.items.length === 0) {
    return <EmptyCart />;
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="min-h-screen"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            {t.cart.title}
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            {cart.itemCount} {cart.itemCount === 1 ? t.common.item : t.common.items}
          </p>
        </div>

        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={handleClearCart}
          disabled={isClearing}
          className="flex items-center gap-2 px-4 py-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors disabled:opacity-50"
        >
          <Trash2 className="w-4 h-4" />
          {t.common.clearCart}
        </motion.button>
      </div>

      {/* Cart Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Cart Items */}
        <div className="lg:col-span-2 space-y-4">
          <AnimatePresence mode="popLayout">
            {cart.items.map((item) => (
              <CartItem
                key={item.productId}
                item={item}
                onQuantityChange={handleQuantityChange}
                onRemove={handleRemoveItem}
                isUpdating={isUpdating}
              />
            ))}
          </AnimatePresence>
        </div>

        {/* Cart Summary */}
        <div className="lg:col-span-1">
          <CartSummary cart={cart} onCheckout={handleCheckout} />
        </div>
      </div>

      {/* AI Recommendations */}
      <AIRecommendations userId={MOCK_USER_ID} hasItems={cart.items.length > 0} />

      {/* Purchase History */}
      <div className="mt-8">
        <PurchaseHistory userId={MOCK_USER_ID} />
      </div>

      {/* Continue Shopping Link */}
      <div className="mt-8 text-center">
        <Link
          href="/"
          className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium inline-flex items-center gap-2 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          {t.common.continueShopping}
        </Link>
      </div>
    </motion.div>
  );
}
