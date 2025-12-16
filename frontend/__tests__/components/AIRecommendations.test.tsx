/**
 * Unit Tests for AIRecommendations Component
 * Tests AI-powered recommendations display
 */

import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AIRecommendations } from '../../components/cart/AIRecommendations';

// Mock framer-motion
jest.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
      <div {...props}>{children}</div>
    ),
  },
  AnimatePresence: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

// Mock fetch
global.fetch = jest.fn();

describe('AIRecommendations Component', () => {
  let queryClient: QueryClient;

  const mockRecommendationsData = {
    success: true,
    data: {
      recommendations: [
        {
          name: 'Ergonomic Keyboard',
          reason: 'Complements your mouse',
          category: 'Input Devices',
          estimatedPrice: '$80-$150',
        },
        {
          name: 'Monitor Stand',
          reason: 'Improves workspace',
          category: 'Accessories',
          estimatedPrice: '$40-$80',
        },
        {
          name: 'Desk Mat',
          reason: 'Clean surface for mouse',
          category: 'Accessories',
          estimatedPrice: '$20-$40',
        },
      ],
      contextAnalysis: 'Customer is building a productivity setup',
      timestamp: new Date().toISOString(),
    },
  };

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
          gcTime: 0,
        },
      },
    });
    jest.clearAllMocks();
  });

  afterEach(() => {
    queryClient.clear();
  });

  it('should render nothing when hasItems is false', () => {
    const { container } = render(
      <AIRecommendations userId="user-123" hasItems={false} />,
      { wrapper }
    );

    expect(container.firstChild).toBeNull();
  });

  it('should show loading state while fetching', async () => {
    (global.fetch as jest.Mock).mockImplementation(
      () => new Promise(() => {}) // Never resolves
    );

    render(<AIRecommendations userId="user-123" hasItems={true} />, {
      wrapper,
    });

    expect(
      screen.getByText(/AI is analyzing your cart/)
    ).toBeInTheDocument();
  });

  it('should display recommendations when data is loaded', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      json: () => Promise.resolve(mockRecommendationsData),
    });

    render(<AIRecommendations userId="user-123" hasItems={true} />, {
      wrapper,
    });

    await waitFor(() => {
      expect(screen.getByText('Ergonomic Keyboard')).toBeInTheDocument();
    });

    expect(screen.getByText('Monitor Stand')).toBeInTheDocument();
    expect(screen.getByText('Desk Mat')).toBeInTheDocument();
  });

  it('should display context analysis', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      json: () => Promise.resolve(mockRecommendationsData),
    });

    render(<AIRecommendations userId="user-123" hasItems={true} />, {
      wrapper,
    });

    await waitFor(() => {
      expect(
        screen.getByText('Customer is building a productivity setup')
      ).toBeInTheDocument();
    });
  });

  it('should display categories and prices', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      json: () => Promise.resolve(mockRecommendationsData),
    });

    render(<AIRecommendations userId="user-123" hasItems={true} />, {
      wrapper,
    });

    await waitFor(() => {
      expect(screen.getByText('Input Devices')).toBeInTheDocument();
    });

    expect(screen.getAllByText('Accessories')).toHaveLength(2);
    expect(screen.getByText('$80-$150')).toBeInTheDocument();
  });

  it('should show error state with retry button', async () => {
    (global.fetch as jest.Mock).mockRejectedValue(new Error('Network error'));

    render(<AIRecommendations userId="user-123" hasItems={true} />, {
      wrapper,
    });

    await waitFor(() => {
      expect(
        screen.getByText('AI recommendations temporarily unavailable')
      ).toBeInTheDocument();
    }, { timeout: 5000 });

    expect(screen.getByText('Try again')).toBeInTheDocument();
  });

  it('should have clickable retry button in error state', async () => {
    (global.fetch as jest.Mock).mockRejectedValue(new Error('Network error'));

    render(<AIRecommendations userId="user-123" hasItems={true} />, {
      wrapper,
    });

    await waitFor(() => {
      expect(screen.getByText('Try again')).toBeInTheDocument();
    }, { timeout: 5000 });

    const retryButton = screen.getByText('Try again');
    fireEvent.click(retryButton);

    // Verify button was clicked (refetch is called)
    expect(global.fetch).toHaveBeenCalled();
  });

  it('should render Add buttons for each recommendation', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      json: () => Promise.resolve(mockRecommendationsData),
    });

    render(<AIRecommendations userId="user-123" hasItems={true} />, {
      wrapper,
    });

    await waitFor(() => {
      expect(screen.getAllByText('Add')).toHaveLength(3);
    });
  });

  it('should render nothing when no recommendations', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      json: () =>
        Promise.resolve({
          success: true,
          data: {
            recommendations: [],
            contextAnalysis: '',
            timestamp: new Date().toISOString(),
          },
        }),
    });

    const { container } = render(
      <AIRecommendations userId="user-123" hasItems={true} />,
      { wrapper }
    );

    await waitFor(() => {
      expect(container.querySelector('[class*="loading"]')).toBeNull();
    });

    // Should render nothing when empty recommendations
    await waitFor(() => {
      expect(screen.queryByText('AI-Powered Recommendations')).not.toBeInTheDocument();
    });
  });

  it('should display BETA badge', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      json: () => Promise.resolve(mockRecommendationsData),
    });

    render(<AIRecommendations userId="user-123" hasItems={true} />, {
      wrapper,
    });

    await waitFor(() => {
      expect(screen.getByText('BETA')).toBeInTheDocument();
    });
  });

  it('should show powered by Claude text', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      json: () => Promise.resolve(mockRecommendationsData),
    });

    render(<AIRecommendations userId="user-123" hasItems={true} />, {
      wrapper,
    });

    await waitFor(() => {
      expect(screen.getByText(/Powered by Claude AI/)).toBeInTheDocument();
    });
  });
});
