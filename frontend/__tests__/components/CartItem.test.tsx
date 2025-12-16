/**
 * Unit Tests for CartItem Component
 * Tests rendering and user interactions
 */

import { render, screen, fireEvent } from '@testing-library/react';
import { CartItem } from '../../components/cart/CartItem';
import { CartItem as CartItemType } from '@/shared/types/cart.types';

// Mock framer-motion
jest.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
      <div {...props}>{children}</div>
    ),
  },
  AnimatePresence: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

describe('CartItem Component', () => {
  const mockItem: CartItemType = {
    productId: 'product-1',
    name: 'Test Product',
    quantity: 2,
    price: 1999,
    image: 'https://example.com/image.jpg',
    addedAt: '2024-01-01T00:00:00Z',
  };

  const mockOnQuantityChange = jest.fn();
  const mockOnRemove = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render item name and price', () => {
    render(
      <CartItem
        item={mockItem}
        onQuantityChange={mockOnQuantityChange}
        onRemove={mockOnRemove}
      />
    );

    expect(screen.getByText('Test Product')).toBeInTheDocument();
    expect(screen.getByText('$19.99 each')).toBeInTheDocument();
  });

  it('should render item quantity', () => {
    render(
      <CartItem
        item={mockItem}
        onQuantityChange={mockOnQuantityChange}
        onRemove={mockOnRemove}
      />
    );

    expect(screen.getByText('2')).toBeInTheDocument();
  });

  it('should render item total price', () => {
    render(
      <CartItem
        item={mockItem}
        onQuantityChange={mockOnQuantityChange}
        onRemove={mockOnRemove}
      />
    );

    // Total: 1999 * 2 = 3998 cents = $39.98
    expect(screen.getByText('$39.98')).toBeInTheDocument();
  });

  it('should render product image when provided', () => {
    render(
      <CartItem
        item={mockItem}
        onQuantityChange={mockOnQuantityChange}
        onRemove={mockOnRemove}
      />
    );

    const image = screen.getByAltText('Test Product');
    expect(image).toBeInTheDocument();
    expect(image).toHaveAttribute('src', 'https://example.com/image.jpg');
  });

  it('should not render image when not provided', () => {
    const itemWithoutImage = { ...mockItem, image: undefined };
    render(
      <CartItem
        item={itemWithoutImage}
        onQuantityChange={mockOnQuantityChange}
        onRemove={mockOnRemove}
      />
    );

    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('should call onQuantityChange when increment button is clicked', () => {
    render(
      <CartItem
        item={mockItem}
        onQuantityChange={mockOnQuantityChange}
        onRemove={mockOnRemove}
      />
    );

    const incrementButton = screen.getByLabelText('Increase quantity');
    fireEvent.click(incrementButton);

    expect(mockOnQuantityChange).toHaveBeenCalledWith('product-1', 3);
  });

  it('should call onQuantityChange when decrement button is clicked', () => {
    render(
      <CartItem
        item={mockItem}
        onQuantityChange={mockOnQuantityChange}
        onRemove={mockOnRemove}
      />
    );

    const decrementButton = screen.getByLabelText('Decrease quantity');
    fireEvent.click(decrementButton);

    expect(mockOnQuantityChange).toHaveBeenCalledWith('product-1', 1);
  });

  it('should call onRemove when quantity is 1 and decrement is clicked', () => {
    const itemWithQuantity1 = { ...mockItem, quantity: 1 };
    render(
      <CartItem
        item={itemWithQuantity1}
        onQuantityChange={mockOnQuantityChange}
        onRemove={mockOnRemove}
      />
    );

    const decrementButton = screen.getByLabelText('Decrease quantity');
    fireEvent.click(decrementButton);

    expect(mockOnRemove).toHaveBeenCalledWith('product-1');
    expect(mockOnQuantityChange).not.toHaveBeenCalled();
  });

  it('should call onRemove when remove button is clicked', () => {
    render(
      <CartItem
        item={mockItem}
        onQuantityChange={mockOnQuantityChange}
        onRemove={mockOnRemove}
      />
    );

    const removeButton = screen.getByLabelText('Remove item');
    fireEvent.click(removeButton);

    expect(mockOnRemove).toHaveBeenCalledWith('product-1');
  });

  it('should disable buttons when isUpdating is true', () => {
    render(
      <CartItem
        item={mockItem}
        onQuantityChange={mockOnQuantityChange}
        onRemove={mockOnRemove}
        isUpdating={true}
      />
    );

    const incrementButton = screen.getByLabelText('Increase quantity');
    const decrementButton = screen.getByLabelText('Decrease quantity');
    const removeButton = screen.getByLabelText('Remove item');

    expect(incrementButton).toBeDisabled();
    expect(decrementButton).toBeDisabled();
    expect(removeButton).toBeDisabled();
  });

  it('should disable increment when quantity is at max (999)', () => {
    const maxQuantityItem = { ...mockItem, quantity: 999 };
    render(
      <CartItem
        item={maxQuantityItem}
        onQuantityChange={mockOnQuantityChange}
        onRemove={mockOnRemove}
      />
    );

    const incrementButton = screen.getByLabelText('Increase quantity');
    expect(incrementButton).toBeDisabled();
  });

  it('should not increment quantity beyond 999', () => {
    const maxQuantityItem = { ...mockItem, quantity: 999 };
    render(
      <CartItem
        item={maxQuantityItem}
        onQuantityChange={mockOnQuantityChange}
        onRemove={mockOnRemove}
      />
    );

    const incrementButton = screen.getByLabelText('Increase quantity');
    fireEvent.click(incrementButton);

    expect(mockOnQuantityChange).not.toHaveBeenCalled();
  });

  it('should render item attributes when provided', () => {
    const itemWithAttributes = {
      ...mockItem,
      attributes: {
        size: 'Large',
        color: 'Blue',
      },
    };
    render(
      <CartItem
        item={itemWithAttributes}
        onQuantityChange={mockOnQuantityChange}
        onRemove={mockOnRemove}
      />
    );

    expect(screen.getByText('size: Large')).toBeInTheDocument();
    expect(screen.getByText('color: Blue')).toBeInTheDocument();
  });
});
