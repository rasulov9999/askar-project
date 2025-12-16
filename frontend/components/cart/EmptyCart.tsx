'use client';

import { useLanguage } from '@/frontend/providers/LanguageProvider';
import { ShoppingBag } from 'lucide-react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { PurchaseHistory } from './PurchaseHistory';

const MOCK_USER_ID = 'user-123';

export function EmptyCart() {
  const { t, language } = useLanguage();

  return (
    <div className="space-y-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col items-center justify-center py-16 px-4"
      >
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.2, type: 'spring' }}
          className="w-24 h-24 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center mb-6"
        >
          <ShoppingBag className="w-12 h-12 text-gray-400 dark:text-gray-500" />
        </motion.div>

        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
          {t.cart.empty}
        </h2>

        <p className="text-gray-600 dark:text-gray-400 text-center mb-8 max-w-md">
          {t.cart.emptyDescription}
        </p>

        <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
          <Link
            href="/"
            className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg shadow-sm transition-colors inline-block"
          >
            {language === 'ru' ? 'Начать покупки' : 'Start Shopping'}
          </Link>
        </motion.div>
      </motion.div>

      {/* Purchase History */}
      <div className="max-w-4xl mx-auto px-4">
        <PurchaseHistory userId={MOCK_USER_ID} />
      </div>
    </div>
  );
}
