/**
 * Storage Admin Page
 * Hybrid storage dashboard and management
 */

'use client';

import { StorageStats } from '@/frontend/components/admin/StorageStats';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default function StoragePage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Back Link */}
        <div className="mb-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-700 font-medium"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Store
          </Link>
        </div>

        {/* Storage Stats Dashboard */}
        <StorageStats />
      </div>
    </div>
  );
}
