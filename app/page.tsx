'use client';

import { useCart } from '@/frontend/hooks/useCart';
import { useLanguage } from '@/frontend/providers/LanguageProvider';
import { Plus, Check, X, Sparkles, BarChart3, Database } from 'lucide-react';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

const MOCK_USER_ID = 'user-123';

interface Product {
  productId: string;
  name: string;
  nameRu: string;
  price: number;
  image: string;
  description: string;
  descriptionRu: string;
  category: string;
}

const PRODUCTS: Product[] = [
  {
    productId: 'prod-001',
    name: 'Wireless Headphones',
    nameRu: 'Беспроводные наушники',
    price: 7999,
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=400&fit=crop',
    description: 'Premium noise-cancelling wireless headphones',
    descriptionRu: 'Премиум наушники с шумоподавлением',
    category: 'audio',
  },
  {
    productId: 'prod-002',
    name: 'Smart Watch',
    nameRu: 'Умные часы',
    price: 29999,
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400&h=400&fit=crop',
    description: 'Fitness tracker with heart rate monitor',
    descriptionRu: 'Фитнес-трекер с пульсометром',
    category: 'wearables',
  },
  {
    productId: 'prod-003',
    name: 'Laptop Backpack',
    nameRu: 'Рюкзак для ноутбука',
    price: 4999,
    image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=400&h=400&fit=crop',
    description: 'Water-resistant laptop backpack with USB charging',
    descriptionRu: 'Водонепроницаемый рюкзак с USB-зарядкой',
    category: 'accessories',
  },
  {
    productId: 'prod-004',
    name: 'Mechanical Keyboard',
    nameRu: 'Механическая клавиатура',
    price: 12999,
    image: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=400&h=400&fit=crop',
    description: 'RGB mechanical gaming keyboard with Cherry MX switches',
    descriptionRu: 'RGB игровая клавиатура с переключателями Cherry MX',
    category: 'peripherals',
  },
  {
    productId: 'prod-005',
    name: 'Wireless Mouse',
    nameRu: 'Беспроводная мышь',
    price: 3999,
    image: 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=400&h=400&fit=crop',
    description: 'Ergonomic wireless mouse with precision tracking',
    descriptionRu: 'Эргономичная мышь с точным отслеживанием',
    category: 'peripherals',
  },
  {
    productId: 'prod-006',
    name: 'USB-C Hub',
    nameRu: 'USB-C хаб',
    price: 5999,
    image: 'https://images.unsplash.com/photo-1625948515291-69613efd103f?w=400&h=400&fit=crop',
    description: '7-in-1 USB-C hub with HDMI, ethernet, and USB 3.0',
    descriptionRu: '7-в-1 хаб с HDMI, ethernet и USB 3.0',
    category: 'accessories',
  },
  {
    productId: 'prod-007',
    name: 'Bluetooth Speaker',
    nameRu: 'Bluetooth колонка',
    price: 8999,
    image: 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=400&h=400&fit=crop',
    description: 'Portable waterproof speaker with 360 sound',
    descriptionRu: 'Портативная водонепроницаемая колонка с 360 звуком',
    category: 'audio',
  },
  {
    productId: 'prod-008',
    name: '4K Webcam',
    nameRu: '4K веб-камера',
    price: 14999,
    image: 'https://images.unsplash.com/photo-1587826080692-f439cd0b70da?w=400&h=400&fit=crop',
    description: 'Ultra HD webcam with auto-focus and noise reduction',
    descriptionRu: 'Ultra HD камера с автофокусом и шумоподавлением',
    category: 'peripherals',
  },
  {
    productId: 'prod-009',
    name: 'Gaming Headset',
    nameRu: 'Игровая гарнитура',
    price: 9999,
    image: 'https://images.unsplash.com/photo-1599669454699-248893623440?w=400&h=400&fit=crop',
    description: '7.1 surround sound gaming headset with RGB',
    descriptionRu: '7.1 объёмный звук с RGB подсветкой',
    category: 'audio',
  },
  {
    productId: 'prod-010',
    name: 'Power Bank 20000mAh',
    nameRu: 'Power Bank 20000мАч',
    price: 4499,
    image: 'https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?w=400&h=400&fit=crop',
    description: 'Fast charging portable battery with USB-C PD',
    descriptionRu: 'Быстрая зарядка с USB-C PD',
    category: 'accessories',
  },
  {
    productId: 'prod-011',
    name: 'Monitor Stand',
    nameRu: 'Подставка для монитора',
    price: 6999,
    image: 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=400&h=400&fit=crop',
    description: 'Adjustable aluminum monitor riser with storage',
    descriptionRu: 'Регулируемая алюминиевая подставка с отделениями',
    category: 'accessories',
  },
  {
    productId: 'prod-012',
    name: 'Desk Mat XL',
    nameRu: 'Коврик для стола XL',
    price: 3499,
    image: 'https://images.unsplash.com/photo-1616628188859-7a11abb6fcc9?w=400&h=400&fit=crop',
    description: 'Premium leather desk pad with cable management',
    descriptionRu: 'Премиум кожаный коврик с кабель-менеджментом',
    category: 'accessories',
  },
];

export default function HomePage() {
  const { cart, addToCart, removeItem, isAdding, isRemoving } = useCart(MOCK_USER_ID);
  const { t, language } = useLanguage();
  const [addedProducts, setAddedProducts] = useState<Set<string>>(new Set());

  // Sync with cart items on mount
  useEffect(() => {
    if (cart?.items) {
      const inCartIds = new Set(cart.items.map(item => item.productId));
      setAddedProducts(inCartIds);
    }
  }, [cart?.items]);

  const formatPrice = (cents: number) => {
    return `$${(cents / 100).toFixed(2)}`;
  };

  const handleToggleCart = (product: Product) => {
    const isInCart = addedProducts.has(product.productId);

    if (isInCart) {
      // Remove from cart
      removeItem(product.productId, {
        onSuccess: () => {
          setAddedProducts((prev) => {
            const updated = new Set(prev);
            updated.delete(product.productId);
            return updated;
          });
        },
      });
    } else {
      // Add to cart
      addToCart(
        {
          productId: product.productId,
          name: language === 'ru' ? product.nameRu : product.name,
          quantity: 1,
          price: product.price,
          image: product.image,
        },
        {
          onSuccess: () => {
            setAddedProducts((prev) => new Set(prev).add(product.productId));
          },
        }
      );
    }
  };

  const getProductName = (product: Product) => {
    return language === 'ru' ? product.nameRu : product.name;
  };

  const getProductDescription = (product: Product) => {
    return language === 'ru' ? product.descriptionRu : product.description;
  };

  return (
    <div className="min-h-screen">
      {/* Hero */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-12 text-center"
      >
        <h1 className="text-4xl md:text-5xl font-bold text-gray-900 dark:text-white mb-4">
          {t.home.title}
        </h1>
        <p className="text-lg text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
          {t.home.subtitle}
        </p>
      </motion.div>

      {/* Products Grid */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mb-16"
      >
        {PRODUCTS.map((product, index) => {
          const isAdded = addedProducts.has(product.productId);
          const isLoading = isAdding || isRemoving;

          return (
            <motion.div
              key={product.productId}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="bg-white dark:bg-gray-800 rounded-xl shadow-md overflow-hidden hover:shadow-xl transition-all duration-300 group"
            >
              {/* Product Image */}
              <div className="h-48 overflow-hidden bg-gray-100 dark:bg-gray-700 relative">
                <img
                  src={product.image}
                  alt={getProductName(product)}
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                />
                <div className="absolute top-2 right-2">
                  <span className="px-2 py-1 text-xs font-medium bg-white/90 dark:bg-gray-800/90 text-gray-700 dark:text-gray-300 rounded-full capitalize">
                    {product.category}
                  </span>
                </div>
              </div>

              {/* Product Info */}
              <div className="p-4">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1 line-clamp-1">
                  {getProductName(product)}
                </h3>
                <p className="text-gray-600 dark:text-gray-400 text-sm mb-4 line-clamp-2">
                  {getProductDescription(product)}
                </p>

                <div className="flex items-center justify-between">
                  <span className="text-xl font-bold text-gray-900 dark:text-white">
                    {formatPrice(product.price)}
                  </span>

                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => handleToggleCart(product)}
                    disabled={isLoading}
                    className={`group/btn flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
                      isAdded
                        ? 'bg-green-500 hover:bg-red-500 text-white'
                        : 'bg-blue-600 hover:bg-blue-700 text-white'
                    }`}
                  >
                    {isAdded ? (
                      <>
                        <Check className="w-4 h-4 group-hover/btn:hidden" />
                        <X className="w-4 h-4 hidden group-hover/btn:block" />
                        <span className="group-hover/btn:hidden">{t.common.added}</span>
                        <span className="hidden group-hover/btn:block">
                          {language === 'ru' ? 'Убрать' : 'Remove'}
                        </span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-4 h-4" />
                        <span>{t.common.addToCart}</span>
                      </>
                    )}
                  </motion.button>
                </div>
              </div>
            </motion.div>
          );
        })}
      </motion.div>

      {/* Features Section */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4 }}
        className="mb-16"
      >
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white text-center mb-8">
          {language === 'ru' ? 'Продвинутые функции' : 'Advanced Features'}
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* AI Recommendations */}
          <Link href="/cart">
            <motion.div
              whileHover={{ scale: 1.02, y: -4 }}
              className="p-6 bg-gradient-to-br from-purple-50 to-blue-50 dark:from-purple-900/30 dark:to-blue-900/30 rounded-xl border-2 border-purple-200 dark:border-purple-800 hover:border-purple-400 dark:hover:border-purple-600 transition-all cursor-pointer"
            >
              <div className="flex items-center justify-center w-14 h-14 bg-purple-600 rounded-xl mx-auto mb-4">
                <Sparkles className="w-7 h-7 text-white" />
              </div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2 text-center">
                {language === 'ru' ? 'AI Рекомендации' : 'AI Recommendations'}
              </h3>
              <p className="text-gray-600 dark:text-gray-400 text-sm text-center">
                {language === 'ru'
                  ? 'Claude AI анализирует корзину и предлагает товары'
                  : 'Claude AI analyzes cart and suggests products'}
              </p>
            </motion.div>
          </Link>

          {/* Real-time Analytics */}
          <Link href="/analytics">
            <motion.div
              whileHover={{ scale: 1.02, y: -4 }}
              className="p-6 bg-gradient-to-br from-green-50 to-teal-50 dark:from-green-900/30 dark:to-teal-900/30 rounded-xl border-2 border-green-200 dark:border-green-800 hover:border-green-400 dark:hover:border-green-600 transition-all cursor-pointer"
            >
              <div className="flex items-center justify-center w-14 h-14 bg-green-600 rounded-xl mx-auto mb-4">
                <BarChart3 className="w-7 h-7 text-white" />
              </div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2 text-center">
                {language === 'ru' ? 'Live Аналитика' : 'Live Analytics'}
              </h3>
              <p className="text-gray-600 dark:text-gray-400 text-sm text-center">
                {language === 'ru'
                  ? 'Дашборд в реальном времени с WebSocket'
                  : 'Real-time dashboard with WebSocket updates'}
              </p>
            </motion.div>
          </Link>

          {/* Hybrid Storage */}
          <Link href="/admin/storage">
            <motion.div
              whileHover={{ scale: 1.02, y: -4 }}
              className="p-6 bg-gradient-to-br from-orange-50 to-red-50 dark:from-orange-900/30 dark:to-red-900/30 rounded-xl border-2 border-orange-200 dark:border-orange-800 hover:border-orange-400 dark:hover:border-orange-600 transition-all cursor-pointer"
            >
              <div className="flex items-center justify-center w-14 h-14 bg-orange-600 rounded-xl mx-auto mb-4">
                <Database className="w-7 h-7 text-white" />
              </div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2 text-center">
                {language === 'ru' ? 'Гибридное хранилище' : 'Hybrid Storage'}
              </h3>
              <p className="text-gray-600 dark:text-gray-400 text-sm text-center">
                {language === 'ru'
                  ? 'Redis (горячее) + File Archive (холодное)'
                  : 'Redis (hot) + File Archive (cold) storage'}
              </p>
            </motion.div>
          </Link>
        </div>
      </motion.div>

      {/* Footer */}
      <footer className="py-8 border-t border-gray-200 dark:border-gray-800">
        <div className="text-center text-gray-600 dark:text-gray-400 text-sm">
          <p>TechStore v2.0 - Built with Next.js 15, Redis & Claude AI</p>
        </div>
      </footer>
    </div>
  );
}
