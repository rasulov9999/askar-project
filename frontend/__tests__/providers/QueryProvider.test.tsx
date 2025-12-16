/**
 * Unit Tests for QueryProvider
 * Tests React Query context provider
 */

import { render, screen } from '@testing-library/react';
import { useQueryClient } from '@tanstack/react-query';
import { QueryProvider } from '../../providers/QueryProvider';

// Test component that uses query client
function TestComponent() {
  const queryClient = useQueryClient();
  const defaultOptions = queryClient.getDefaultOptions();

  return (
    <div>
      <span data-testid="stale-time">{defaultOptions.queries?.staleTime}</span>
      <span data-testid="retry">{String(defaultOptions.queries?.retry)}</span>
      <span data-testid="refetch-on-focus">
        {String(defaultOptions.queries?.refetchOnWindowFocus)}
      </span>
    </div>
  );
}

describe('QueryProvider', () => {
  it('should render children', () => {
    render(
      <QueryProvider>
        <div>Test Child</div>
      </QueryProvider>
    );

    expect(screen.getByText('Test Child')).toBeInTheDocument();
  });

  it('should provide query client to children', () => {
    render(
      <QueryProvider>
        <TestComponent />
      </QueryProvider>
    );

    expect(screen.getByTestId('stale-time')).toBeInTheDocument();
  });

  it('should configure staleTime to 1 minute', () => {
    render(
      <QueryProvider>
        <TestComponent />
      </QueryProvider>
    );

    expect(screen.getByTestId('stale-time')).toHaveTextContent('60000');
  });

  it('should configure retry to 1', () => {
    render(
      <QueryProvider>
        <TestComponent />
      </QueryProvider>
    );

    expect(screen.getByTestId('retry')).toHaveTextContent('1');
  });

  it('should disable refetchOnWindowFocus', () => {
    render(
      <QueryProvider>
        <TestComponent />
      </QueryProvider>
    );

    expect(screen.getByTestId('refetch-on-focus')).toHaveTextContent('false');
  });

  it('should maintain same queryClient across re-renders', () => {
    const { rerender } = render(
      <QueryProvider>
        <TestComponent />
      </QueryProvider>
    );

    const initialStaleTime = screen.getByTestId('stale-time').textContent;

    rerender(
      <QueryProvider>
        <TestComponent />
      </QueryProvider>
    );

    expect(screen.getByTestId('stale-time')).toHaveTextContent(initialStaleTime!);
  });
});
