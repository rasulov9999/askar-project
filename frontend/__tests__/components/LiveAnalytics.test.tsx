/**
 * Unit Tests for LiveAnalytics Component
 * Tests real-time analytics dashboard
 */

import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { LiveAnalytics } from '../../components/dashboard/LiveAnalytics';

// Mock framer-motion
jest.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
      <div {...props}>{children}</div>
    ),
  },
  AnimatePresence: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

// Mock socket.io-client
const mockSocket = {
  on: jest.fn(),
  emit: jest.fn(),
  close: jest.fn(),
};

jest.mock('socket.io-client', () => ({
  io: jest.fn(() => mockSocket),
}));

describe('LiveAnalytics Component', () => {
  const mockStats = {
    totalEvents: 150,
    activeUsers: 25,
    cartValue: 125000, // $1,250.00
    topProducts: [
      { productId: 'product-1', count: 50 },
      { productId: 'product-2', count: 35 },
      { productId: 'product-3', count: 20 },
    ],
    recentEvents: [
      {
        type: 'add' as const,
        userId: 'user-1',
        productId: 'product-1',
        quantity: 2,
        value: 3998,
        timestamp: new Date().toISOString(),
      },
      {
        type: 'view' as const,
        userId: 'user-2',
        timestamp: new Date().toISOString(),
      },
    ],
  };

  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should show loading state initially', () => {
    render(<LiveAnalytics />);

    expect(screen.getByText('Loading analytics...')).toBeInTheDocument();
  });

  it('should register socket event handlers', () => {
    render(<LiveAnalytics />);

    expect(mockSocket.on).toHaveBeenCalledWith('connect', expect.any(Function));
    expect(mockSocket.on).toHaveBeenCalledWith('disconnect', expect.any(Function));
    expect(mockSocket.on).toHaveBeenCalledWith('analytics:stats', expect.any(Function));
    expect(mockSocket.on).toHaveBeenCalledWith('analytics:event', expect.any(Function));
  });

  it('should display stats when received from socket', async () => {
    render(<LiveAnalytics />);

    // Simulate receiving stats
    const statsHandler = mockSocket.on.mock.calls.find(
      (call) => call[0] === 'analytics:stats'
    )?.[1];

    statsHandler(mockStats);

    await waitFor(() => {
      expect(screen.getByText('150')).toBeInTheDocument(); // totalEvents
    });

    expect(screen.getByText('25')).toBeInTheDocument(); // activeUsers
    expect(screen.getByText('$1250.00')).toBeInTheDocument(); // cartValue (no thousand separator)
  });

  it('should show connection status', async () => {
    render(<LiveAnalytics />);

    // Simulate stats to show main content
    const statsHandler = mockSocket.on.mock.calls.find(
      (call) => call[0] === 'analytics:stats'
    )?.[1];
    statsHandler(mockStats);

    // Initially should show Offline
    await waitFor(() => {
      expect(screen.getByText('Offline')).toBeInTheDocument();
    });

    // Simulate connect
    const connectHandler = mockSocket.on.mock.calls.find(
      (call) => call[0] === 'connect'
    )?.[1];
    connectHandler();

    await waitFor(() => {
      expect(screen.getByText('Live')).toBeInTheDocument();
    });
  });

  it('should display top products', async () => {
    render(<LiveAnalytics />);

    const statsHandler = mockSocket.on.mock.calls.find(
      (call) => call[0] === 'analytics:stats'
    )?.[1];
    statsHandler(mockStats);

    await waitFor(() => {
      expect(screen.getByText('Top Products')).toBeInTheDocument();
    });

    expect(screen.getByText('product-1')).toBeInTheDocument();
    expect(screen.getByText('50 adds')).toBeInTheDocument();
    expect(screen.getByText('product-2')).toBeInTheDocument();
    expect(screen.getByText('35 adds')).toBeInTheDocument();
  });

  it('should display recent events', async () => {
    render(<LiveAnalytics />);

    const statsHandler = mockSocket.on.mock.calls.find(
      (call) => call[0] === 'analytics:stats'
    )?.[1];
    statsHandler(mockStats);

    await waitFor(() => {
      expect(screen.getByText('Recent Events')).toBeInTheDocument();
    });

    expect(screen.getByText('add')).toBeInTheDocument();
    expect(screen.getByText('view')).toBeInTheDocument();
    expect(screen.getByText('user-1')).toBeInTheDocument();
    expect(screen.getByText('user-2')).toBeInTheDocument();
  });

  it('should emit refresh when refresh button is clicked', async () => {
    render(<LiveAnalytics />);

    const statsHandler = mockSocket.on.mock.calls.find(
      (call) => call[0] === 'analytics:stats'
    )?.[1];
    statsHandler(mockStats);

    await waitFor(() => {
      expect(screen.getByTitle('Refresh stats')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTitle('Refresh stats'));

    expect(mockSocket.emit).toHaveBeenCalledWith('analytics:refresh');
  });

  it('should display latest event toast', async () => {
    jest.useFakeTimers();

    render(<LiveAnalytics />);

    const statsHandler = mockSocket.on.mock.calls.find(
      (call) => call[0] === 'analytics:stats'
    )?.[1];
    statsHandler(mockStats);

    await waitFor(() => {
      expect(screen.getByText('Live Analytics Dashboard')).toBeInTheDocument();
    });

    // Simulate new event
    const eventHandler = mockSocket.on.mock.calls.find(
      (call) => call[0] === 'analytics:event'
    )?.[1];

    eventHandler({
      type: 'add',
      userId: 'user-test',
      productId: 'product-test',
      timestamp: new Date().toISOString(),
    });

    await waitFor(() => {
      expect(screen.getByText(/New Event/)).toBeInTheDocument();
    });

    // Event type should be visible - multiple 'add' texts may exist
    const addElements = screen.getAllByText(/add/i);
    expect(addElements.length).toBeGreaterThan(0);

    jest.useRealTimers();
  });

  it('should cleanup socket on unmount', () => {
    const { unmount } = render(<LiveAnalytics />);

    unmount();

    expect(mockSocket.close).toHaveBeenCalled();
  });

  it('should render dashboard heading', async () => {
    render(<LiveAnalytics />);

    const statsHandler = mockSocket.on.mock.calls.find(
      (call) => call[0] === 'analytics:stats'
    )?.[1];
    statsHandler(mockStats);

    await waitFor(() => {
      expect(screen.getByText('Live Analytics Dashboard')).toBeInTheDocument();
    });

    expect(screen.getByText('Real-time cart activity')).toBeInTheDocument();
  });

  it('should display stat labels', async () => {
    render(<LiveAnalytics />);

    const statsHandler = mockSocket.on.mock.calls.find(
      (call) => call[0] === 'analytics:stats'
    )?.[1];
    statsHandler(mockStats);

    await waitFor(() => {
      expect(screen.getByText('Total Events')).toBeInTheDocument();
    });

    expect(screen.getByText('Active Users (5m)')).toBeInTheDocument();
    expect(screen.getByText('Total Cart Value')).toBeInTheDocument();
  });

  it('should handle empty top products', async () => {
    render(<LiveAnalytics />);

    const statsHandler = mockSocket.on.mock.calls.find(
      (call) => call[0] === 'analytics:stats'
    )?.[1];
    statsHandler({ ...mockStats, topProducts: [] });

    await waitFor(() => {
      expect(screen.getByText('Live Analytics Dashboard')).toBeInTheDocument();
    });

    expect(screen.queryByText('Top Products')).not.toBeInTheDocument();
  });

  it('should handle empty recent events', async () => {
    render(<LiveAnalytics />);

    const statsHandler = mockSocket.on.mock.calls.find(
      (call) => call[0] === 'analytics:stats'
    )?.[1];
    statsHandler({ ...mockStats, recentEvents: [] });

    await waitFor(() => {
      expect(screen.getByText('Live Analytics Dashboard')).toBeInTheDocument();
    });

    expect(screen.queryByText('Recent Events')).not.toBeInTheDocument();
  });
});
