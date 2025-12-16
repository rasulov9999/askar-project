/**
 * StorageStats Component
 * Displays hybrid storage statistics and migration controls
 */

'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Database,
  HardDrive,
  RefreshCw,
  Zap,
  Clock,
  Archive,
  TrendingUp,
} from 'lucide-react';

interface StorageStats {
  redis: {
    activeCount: number;
    totalSize: number;
    avgResponseTime: number;
  };
  archive: {
    archivedCount: number;
    totalSize: number;
    oldestCart: string | null;
  };
  migration: {
    lastRun: string | null;
    totalMigrated: number;
  };
}

export function StorageStats() {
  const [stats, setStats] = useState<StorageStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isMigrating, setIsMigrating] = useState(false);

  const fetchStats = async () => {
    try {
      const response = await fetch('/api/admin/storage/stats');
      const result = await response.json();

      if (result.success) {
        setStats(result.data);
      }
    } catch (error) {
      console.error('Failed to fetch storage stats:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const triggerMigration = async () => {
    setIsMigrating(true);

    try {
      const response = await fetch('/api/admin/storage/migrate', {
        method: 'POST',
      });

      const result = await response.json();

      if (result.success) {
        alert(`Migration successful! Migrated ${result.data.migratedCount} cart(s)`);
        fetchStats(); // Refresh stats
      } else {
        alert('Migration failed: ' + result.message);
      }
    } catch (error) {
      console.error('Failed to trigger migration:', error);
      alert('Migration failed');
    } finally {
      setIsMigrating(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${(bytes / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`;
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return 'Never';
    return new Date(dateStr).toLocaleString();
  };

  if (isLoading || !stats) {
    return (
      <div className="p-8 bg-white rounded-lg shadow-lg">
        <div className="flex items-center justify-center gap-3">
          <RefreshCw className="w-5 h-5 animate-spin text-blue-600" />
          <p className="text-gray-600">Loading storage statistics...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Database className="w-8 h-8 text-blue-600" />
          <div>
            <h2 className="text-2xl font-bold text-gray-900">
              Hybrid Storage Dashboard
            </h2>
            <p className="text-sm text-gray-600">
              Redis (hot) + File Archive (cold)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchStats}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            title="Refresh stats"
          >
            <RefreshCw className="w-5 h-5 text-gray-600" />
          </button>

          <button
            onClick={triggerMigration}
            disabled={isMigrating}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors disabled:opacity-50"
          >
            {isMigrating ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Archive className="w-4 h-4" />
            )}
            Migrate Now
          </button>
        </div>
      </div>

      {/* Storage Comparison */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Redis (Hot Storage) */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-6 bg-gradient-to-br from-red-50 to-orange-50 rounded-lg border-2 border-red-200"
        >
          <div className="flex items-center gap-3 mb-4">
            <Zap className="w-8 h-8 text-red-600" />
            <div>
              <h3 className="text-lg font-bold text-gray-900">Redis (Hot)</h3>
              <p className="text-sm text-gray-600">Active carts &lt; 24h</p>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Active Carts:</span>
              <span className="text-2xl font-bold text-gray-900">
                {stats.redis.activeCount}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Storage Used:</span>
              <span className="text-lg font-semibold text-gray-900">
                {formatBytes(stats.redis.totalSize)}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Avg Response:</span>
              <span className="text-lg font-semibold text-green-600">
                {stats.redis.avgResponseTime}ms
              </span>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-red-200">
            <div className="flex items-center gap-2 text-sm text-gray-700">
              <TrendingUp className="w-4 h-4 text-green-600" />
              <span>Ultra-fast access (&lt;10ms)</span>
            </div>
          </div>
        </motion.div>

        {/* File Archive (Cold Storage) */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="p-6 bg-gradient-to-br from-blue-50 to-cyan-50 rounded-lg border-2 border-blue-200"
        >
          <div className="flex items-center gap-3 mb-4">
            <HardDrive className="w-8 h-8 text-blue-600" />
            <div>
              <h3 className="text-lg font-bold text-gray-900">Archive (Cold)</h3>
              <p className="text-sm text-gray-600">Inactive carts &gt; 24h</p>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Archived Carts:</span>
              <span className="text-2xl font-bold text-gray-900">
                {stats.archive.archivedCount}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Storage Used:</span>
              <span className="text-lg font-semibold text-gray-900">
                {formatBytes(stats.archive.totalSize)}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Oldest Cart:</span>
              <span className="text-xs font-mono text-gray-700">
                {stats.archive.oldestCart
                  ? new Date(stats.archive.oldestCart).toLocaleDateString()
                  : 'N/A'}
              </span>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-blue-200">
            <div className="flex items-center gap-2 text-sm text-gray-700">
              <Database className="w-4 h-4 text-blue-600" />
              <span>Permanent storage</span>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Migration Info */}
      <div className="p-6 bg-white rounded-lg shadow-md border border-gray-200">
        <div className="flex items-center gap-2 mb-4">
          <Clock className="w-6 h-6 text-purple-600" />
          <h3 className="text-lg font-bold text-gray-900">Migration Status</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <p className="text-sm text-gray-600 mb-1">Last Migration Run:</p>
            <p className="text-base font-semibold text-gray-900">
              {formatDate(stats.migration.lastRun)}
            </p>
          </div>

          <div>
            <p className="text-sm text-gray-600 mb-1">Total Migrated (All Time):</p>
            <p className="text-base font-semibold text-gray-900">
              {stats.migration.totalMigrated} carts
            </p>
          </div>
        </div>

        <div className="mt-4 p-3 bg-purple-50 rounded-md border border-purple-200">
          <p className="text-sm text-gray-700">
            <strong>Auto-migration:</strong> Runs every hour to move inactive carts
            (older than 24 hours) from Redis to file storage, freeing up memory for
            active carts.
          </p>
        </div>
      </div>

      {/* Strategy Explanation */}
      <div className="p-6 bg-gradient-to-r from-green-50 to-teal-50 rounded-lg border border-green-200">
        <h3 className="text-lg font-bold text-gray-900 mb-3">
          Hybrid Storage Strategy
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <h4 className="text-sm font-semibold text-green-700 mb-2">
              📊 Benefits:
            </h4>
            <ul className="text-sm text-gray-700 space-y-1">
              <li>• Active carts: Lightning fast (&lt;10ms)</li>
              <li>• Inactive carts: Permanent storage</li>
              <li>• Optimized memory usage</li>
              <li>• No data loss</li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-green-700 mb-2">
              ⚙️ How it works:
            </h4>
            <ul className="text-sm text-gray-700 space-y-1">
              <li>• New carts → Redis (hot storage)</li>
              <li>• After 24h inactivity → File archive</li>
              <li>• On access → Auto-restore to Redis</li>
              <li>• Cron job runs every hour</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
