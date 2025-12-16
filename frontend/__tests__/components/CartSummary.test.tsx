/**
 * Unit Tests for CartSummary Component
 * Tests order summary display and checkout
 */

import { render, screen, fireEvent } from '@testing-library/react';
import { CartSummary } from '../../components/cart/CartSummary';
import { Cart } from '@/shared/types/cart.types';

describe('CartSummary Component', () => {
  const mockCart: Cart = {
    userId: 'user-123',
    items: [
      {
        productId: 'product-1',
        name: 'Test Product',
        quantity: 2,
        price: 1999,
        addedAt: '2024-01-01T00:00:00Z',
      },
    ],
    total: 3998,
    itemCount: 2,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
  };

  const mockOnCheckout = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render order summary heading', () => {
    render(<CartSummary cart={mockCart} />);

    expect(screen.getByText('Order Summary')).toBeInTheDocument();
  });

  it('should render subtotal with item count', () => {
    render(<CartSummary cart={mockCart} />);

    expect(screen.getByText('Subtotal (2 items)')).toBeInTheDocument();
    expect(screen.getByText('$39.98')).toBeInTheDocument(); // 3998 cents
  });

  it('should show shipping cost when subtotal is under $50', () => {
    render(<CartSummary cart={mockCart} />);

    // Shipping should be $5.00 (500 cents)
    expect(screen.getByText('$5.00')).toBeInTheDocument();
  });

  it('should show FREE shipping when subtotal is over $50', () => {
    const highValueCart = {
      ...mockCart,
      total: 6000, // $60.00
    };
    render(<CartSummary cart={highValueCart} />);

    expect(screen.getByText('FREE')).toBeInTheDocument();
  });

  it('should calculate and display tax', () => {
    render(<CartSummary cart={mockCart} />);

    // Tax: 3998 * 0.08 = 319.84 rounded to 320 cents = $3.20
    expect(screen.getByText('Tax (8%)')).toBeInTheDocument();
    expect(screen.getByText('$3.20')).toBeInTheDocument();
  });

  it('should calculate and display total', () => {
    render(<CartSummary cart={mockCart} />);

    // Total: 3998 (subtotal) + 500 (shipping) + 320 (tax) = 4818 cents = $48.18
    expect(screen.getByText('$48.18')).toBeInTheDocument();
  });

  it('should show free shipping notice when close to threshold', () => {
    const cartNearThreshold = {
      ...mockCart,
      total: 4000, // $40.00 - need $10 more for free shipping
    };
    render(<CartSummary cart={cartNearThreshold} />);

    expect(
      screen.getByText('Add $10.00 more for free shipping!')
    ).toBeInTheDocument();
  });

  it('should NOT show free shipping notice when over threshold', () => {
    const highValueCart = {
      ...mockCart,
      total: 6000,
    };
    render(<CartSummary cart={highValueCart} />);

    expect(
      screen.queryByText(/Add .* more for free shipping!/)
    ).not.toBeInTheDocument();
  });

  it('should render checkout button', () => {
    render(<CartSummary cart={mockCart} onCheckout={mockOnCheckout} />);

    expect(
      screen.getByRole('button', { name: 'Proceed to Checkout' })
    ).toBeInTheDocument();
  });

  it('should call onCheckout when button is clicked', () => {
    render(<CartSummary cart={mockCart} onCheckout={mockOnCheckout} />);

    const checkoutButton = screen.getByRole('button', {
      name: 'Proceed to Checkout',
    });
    fireEvent.click(checkoutButton);

    expect(mockOnCheckout).toHaveBeenCalledTimes(1);
  });

  it('should disable checkout button when isLoading is true', () => {
    render(<CartSummary cart={mockCart} isLoading={true} />);

    const checkoutButton = screen.getByRole('button');
    expect(checkoutButton).toBeDisabled();
    expect(screen.getByText('Processing...')).toBeInTheDocument();
  });

  it('should disable checkout button when cart is empty', () => {
    const emptyCart = {
      ...mockCart,
      items: [],
      total: 0,
      itemCount: 0,
    };
    render(<CartSummary cart={emptyCart} />);

    const checkoutButton = screen.getByRole('button', {
      name: 'Proceed to Checkout',
    });
    expect(checkoutButton).toBeDisabled();
  });

  it('should render secure checkout badge', () => {
    render(<CartSummary cart={mockCart} />);

    expect(screen.getByText('Secure checkout')).toBeInTheDocument();
  });

  it('should handle cart with multiple items', () => {
    const multiItemCart = {
      ...mockCart,
      items: [
        {
          productId: 'product-1',
          name: 'Product 1',
          quantity: 2,
          price: 1999,
          addedAt: '2024-01-01T00:00:00Z',
        },
        {
          productId: 'product-2',
          name: 'Product 2',
          quantity: 3,
          price: 2999,
          addedAt: '2024-01-01T00:00:00Z',
        },
      ],
      total: 12995, // (2*1999) + (3*2999)
      itemCount: 5,
    };
    render(<CartSummary cart={multiItemCart} />);

    expect(screen.getByText('Subtotal (5 items)')).toBeInTheDocument();
    expect(screen.getByText('$129.95')).toBeInTheDocument();
    expect(screen.getByText('FREE')).toBeInTheDocument(); // Free shipping over $50
  });
});
