/**
 * Analytics Dashboard Page
 * Real-time analytics for cart operations
 */

'use client';

import { LiveAnalytics } from '@/frontend/components/dashboard/LiveAnalytics';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default function AnalyticsPage() {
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

        {/* Analytics Dashboard */}
        <LiveAnalytics />
      </div>
    </div>
  );
}
