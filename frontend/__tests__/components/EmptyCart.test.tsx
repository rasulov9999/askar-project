/**
 * Unit Tests for EmptyCart Component
 * Tests empty cart display
 */

import { render, screen } from '@testing-library/react';
import { EmptyCart } from '../../components/cart/EmptyCart';

// Mock next/link
jest.mock('next/link', () => {
  return ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  );
});

describe('EmptyCart Component', () => {
  it('should render empty cart message', () => {
    render(<EmptyCart />);

    expect(screen.getByText('Your cart is empty')).toBeInTheDocument();
  });

  it('should render description text', () => {
    render(<EmptyCart />);

    expect(
      screen.getByText(/Looks like you haven't added anything to your cart yet/)
    ).toBeInTheDocument();
  });

  it('should render start shopping link', () => {
    render(<EmptyCart />);

    const link = screen.getByRole('link', { name: 'Start Shopping' });
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute('href', '/');
  });

  it('should render shopping bag icon container', () => {
    render(<EmptyCart />);

    // Check for container element with shopping bag icon
    const container = document.querySelector('.w-24.h-24.rounded-full');
    expect(container).toBeInTheDocument();
  });

  it('should have link element', () => {
    render(<EmptyCart />);

    const link = screen.getByRole('link', { name: 'Start Shopping' });
    expect(link).toBeInTheDocument();
  });
});
