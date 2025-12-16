/**
 * Unit Tests for StorageStats Component
 * Tests hybrid storage dashboard
 */

import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { StorageStats } from '../../components/admin/StorageStats';

// Mock framer-motion
jest.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
      <div {...props}>{children}</div>
    ),
  },
}));

// Mock fetch
global.fetch = jest.fn();

describe('StorageStats Component', () => {
  const mockStats = {
    success: true,
    data: {
      redis: {
        activeCount: 45,
        totalSize: 1024000,
        avgResponseTime: 5,
      },
      archive: {
        archivedCount: 120,
        totalSize: 5242880,
        oldestCart: '2024-01-01T00:00:00Z',
      },
      migration: {
        lastRun: '2024-01-15T10:00:00Z',
        totalMigrated: 500,
      },
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(window, 'alert').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should show loading state initially', () => {
    (global.fetch as jest.Mock).mockImplementation(() => new Promise(() => {}));

    render(<StorageStats />);

    expect(screen.getByText('Loading storage statistics...')).toBeInTheDocument();
  });

  it('should display storage stats when loaded', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      json: () => Promise.resolve(mockStats),
    });

    render(<StorageStats />);

    await waitFor(() => {
      expect(screen.getByText('Hybrid Storage Dashboard')).toBeInTheDocument();
    });

    expect(screen.getByText('45')).toBeInTheDocument(); // activeCount
    expect(screen.getByText('120')).toBeInTheDocument(); // archivedCount
    expect(screen.getByText('5ms')).toBeInTheDocument(); // avgResponseTime
  });

  it('should display Redis section', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      json: () => Promise.resolve(mockStats),
    });

    render(<StorageStats />);

    await waitFor(() => {
      expect(screen.getByText('Redis (Hot)')).toBeInTheDocument();
    });

    expect(screen.getByText(/Active carts < 24h/)).toBeInTheDocument();
  });

  it('should display Archive section', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      json: () => Promise.resolve(mockStats),
    });

    render(<StorageStats />);

    await waitFor(() => {
      expect(screen.getByText('Archive (Cold)')).toBeInTheDocument();
    });

    expect(screen.getByText(/Inactive carts > 24h/)).toBeInTheDocument();
  });

  it('should display migration status section', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      json: () => Promise.resolve(mockStats),
    });

    render(<StorageStats />);

    await waitFor(() => {
      expect(screen.getByText('Migration Status')).toBeInTheDocument();
    });

    expect(screen.getByText('500 carts')).toBeInTheDocument();
  });

  it('should call fetch on refresh button click', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      json: () => Promise.resolve(mockStats),
    });

    render(<StorageStats />);

    await waitFor(() => {
      expect(screen.getByText('Hybrid Storage Dashboard')).toBeInTheDocument();
    });

    const refreshButton = screen.getByTitle('Refresh stats');
    fireEvent.click(refreshButton);

    expect(global.fetch).toHaveBeenCalledWith('/api/admin/storage/stats');
  });

  it('should trigger migration on button click', async () => {
    (global.fetch as jest.Mock)
      .mockResolvedValueOnce({
        json: () => Promise.resolve(mockStats),
      })
      .mockResolvedValueOnce({
        json: () => Promise.resolve({ success: true, data: { migratedCount: 5 } }),
      })
      .mockResolvedValueOnce({
        json: () => Promise.resolve(mockStats),
      });

    render(<StorageStats />);

    await waitFor(() => {
      expect(screen.getByText('Migrate Now')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('Migrate Now'));

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith('/api/admin/storage/migrate', {
        method: 'POST',
      });
    });

    expect(window.alert).toHaveBeenCalledWith('Migration successful! Migrated 5 cart(s)');
  });

  it('should show alert on migration failure', async () => {
    (global.fetch as jest.Mock)
      .mockResolvedValueOnce({
        json: () => Promise.resolve(mockStats),
      })
      .mockResolvedValueOnce({
        json: () => Promise.resolve({ success: false, message: 'Migration error' }),
      });

    render(<StorageStats />);

    await waitFor(() => {
      expect(screen.getByText('Migrate Now')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('Migrate Now'));

    await waitFor(() => {
      expect(window.alert).toHaveBeenCalledWith('Migration failed: Migration error');
    });
  });

  it('should handle fetch error gracefully', async () => {
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    (global.fetch as jest.Mock).mockRejectedValue(new Error('Network error'));

    render(<StorageStats />);

    await waitFor(() => {
      expect(consoleSpy).toHaveBeenCalledWith(
        'Failed to fetch storage stats:',
        expect.any(Error)
      );
    });
  });

  it('should handle migration network error', async () => {
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    (global.fetch as jest.Mock)
      .mockResolvedValueOnce({
        json: () => Promise.resolve(mockStats),
      })
      .mockRejectedValueOnce(new Error('Network error'));

    render(<StorageStats />);

    await waitFor(() => {
      expect(screen.getByText('Migrate Now')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('Migrate Now'));

    await waitFor(() => {
      expect(window.alert).toHaveBeenCalledWith('Migration failed');
    });
  });

  it('should format bytes correctly', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      json: () => Promise.resolve(mockStats),
    });

    render(<StorageStats />);

    await waitFor(() => {
      expect(screen.getByText('1000.00 KB')).toBeInTheDocument(); // 1024000 bytes
      expect(screen.getByText('5.00 MB')).toBeInTheDocument(); // 5242880 bytes
    });
  });

  it('should handle null oldestCart', async () => {
    const statsWithNullDate = {
      ...mockStats,
      data: {
        ...mockStats.data,
        archive: {
          ...mockStats.data.archive,
          oldestCart: null,
        },
      },
    };

    (global.fetch as jest.Mock).mockResolvedValue({
      json: () => Promise.resolve(statsWithNullDate),
    });

    render(<StorageStats />);

    await waitFor(() => {
      expect(screen.getByText('N/A')).toBeInTheDocument();
    });
  });

  it('should handle null lastRun', async () => {
    const statsWithNullDate = {
      ...mockStats,
      data: {
        ...mockStats.data,
        migration: {
          ...mockStats.data.migration,
          lastRun: null,
        },
      },
    };

    (global.fetch as jest.Mock).mockResolvedValue({
      json: () => Promise.resolve(statsWithNullDate),
    });

    render(<StorageStats />);

    await waitFor(() => {
      expect(screen.getByText('Never')).toBeInTheDocument();
    });
  });

  it('should display strategy explanation section', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      json: () => Promise.resolve(mockStats),
    });

    render(<StorageStats />);

    await waitFor(() => {
      expect(screen.getByText('Hybrid Storage Strategy')).toBeInTheDocument();
    });
  });

  it('should handle zero bytes formatting', async () => {
    const statsWithZeroSize = {
      ...mockStats,
      data: {
        ...mockStats.data,
        redis: {
          ...mockStats.data.redis,
          totalSize: 0,
        },
      },
    };

    (global.fetch as jest.Mock).mockResolvedValue({
      json: () => Promise.resolve(statsWithZeroSize),
    });

    render(<StorageStats />);

    await waitFor(() => {
      expect(screen.getByText('0 B')).toBeInTheDocument();
    });
  });
});
