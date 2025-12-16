'use client';

import { useQuery } from '@tanstack/react-query';
import { useLanguage } from '@/frontend/providers/LanguageProvider';
import { Sparkles, TrendingUp, Loader2, Plus } from 'lucide-react';
import { motion } from 'framer-motion';

interface ProductRecommendation {
  name: string;
  reason: string;
  category: string;
  estimatedPrice: string;
}

interface RecommendationsData {
  recommendations: ProductRecommendation[];
  contextAnalysis: string;
  timestamp: string;
}

async function fetchRecommendations(
  userId: string
): Promise<RecommendationsData> {
  const response = await fetch(`/api/cart/${userId}/recommendations`);
  const data = await response.json();

  if (!data.success) {
    throw new Error(data.message);
  }

  return data.data;
}

interface AIRecommendationsProps {
  userId: string;
  hasItems: boolean;
}

export function AIRecommendations({
  userId,
  hasItems,
}: AIRecommendationsProps) {
  const { t, language } = useLanguage();
  const {
    data,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['recommendations', userId],
    queryFn: () => fetchRecommendations(userId),
    enabled: hasItems,
    staleTime: 300000,
    retry: 1,
  });

  if (!hasItems) {
    return null;
  }

  if (isLoading) {
    return (
      <div className="mt-8 p-6 bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-900/30 dark:to-blue-900/30 rounded-xl border border-purple-200 dark:border-purple-800">
        <div className="flex items-center justify-center gap-3">
          <Loader2 className="w-5 h-5 animate-spin text-purple-600 dark:text-purple-400" />
          <p className="text-purple-700 dark:text-purple-300">
            {t.recommendations.loading}
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mt-8 p-6 bg-yellow-50 dark:bg-yellow-900/20 rounded-xl border border-yellow-200 dark:border-yellow-800">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />
            <p className="text-yellow-800 dark:text-yellow-300">
              {t.recommendations.error}
            </p>
          </div>
          <button
            onClick={() => refetch()}
            className="text-yellow-700 dark:text-yellow-400 hover:text-yellow-900 dark:hover:text-yellow-200 text-sm font-medium transition-colors"
          >
            {t.common.retry}
          </button>
        </div>
      </div>
    );
  }

  if (!data || data.recommendations.length === 0) {
    return null;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="mt-8 p-6 bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-900/30 dark:to-blue-900/30 rounded-xl border border-purple-200 dark:border-purple-800"
    >
      {/* Header */}
      <div className="flex items-center gap-2 mb-4">
        <Sparkles className="w-6 h-6 text-purple-600 dark:text-purple-400" />
        <h3 className="text-lg font-bold text-gray-900 dark:text-white">
          {t.recommendations.title}
        </h3>
        <span className="ml-2 px-2 py-1 bg-purple-600 text-white text-xs font-semibold rounded-full">
          AI
        </span>
      </div>

      {/* Context Analysis */}
      {data.contextAnalysis && (
        <div className="mb-4 p-3 bg-white/60 dark:bg-gray-800/60 rounded-lg">
          <div className="flex items-start gap-2">
            <TrendingUp className="w-4 h-4 text-purple-600 dark:text-purple-400 mt-0.5" />
            <p className="text-sm text-gray-700 dark:text-gray-300">{data.contextAnalysis}</p>
          </div>
        </div>
      )}

      {/* Recommendations Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {data.recommendations.map((rec, index) => (
          <motion.div
            key={index}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: index * 0.1 }}
            whileHover={{ scale: 1.02 }}
            className="p-4 bg-white dark:bg-gray-800 rounded-lg shadow-sm hover:shadow-md transition-all"
          >
            <div className="mb-2">
              <span className="text-xs font-semibold text-purple-600 dark:text-purple-400 uppercase">
                {rec.category}
              </span>
              <h4 className="text-base font-semibold text-gray-900 dark:text-white mt-1">
                {rec.name}
              </h4>
            </div>

            <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">{rec.reason}</p>

            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-gray-900 dark:text-white">
                {rec.estimatedPrice}
              </span>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="flex items-center gap-1 text-xs px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-medium transition-colors"
              >
                <Plus className="w-3 h-3" />
                {t.recommendations.addToCart}
              </motion.button>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Powered by Claude */}
      <div className="mt-4 text-center text-xs text-gray-500 dark:text-gray-400">
        Powered by Claude AI • {new Date(data.timestamp).toLocaleTimeString()}
      </div>
    </motion.div>
  );
}
