/**
 * Unit Tests for AI Recommendations Service
 * Tests Claude API integration and fallback logic
 */

import { Cart } from '@/shared/types/cart.types';

// Create mock at module level
const mockCreate = jest.fn();

// Mock the entire Anthropic module
jest.mock('@anthropic-ai/sdk', () => ({
  __esModule: true,
  default: function () {
    return {
      messages: {
        create: (...args: unknown[]) => mockCreate(...args),
      },
    };
  },
}));

// Import after mocking
import { generateRecommendations } from '../../src/services/ai-recommendations.service';

describe('AI Recommendations Service', () => {
  const mockCart: Cart = {
    userId: 'user-123',
    items: [
      {
        productId: 'product-1',
        name: 'Wireless Mouse',
        quantity: 1,
        price: 2999,
        addedAt: '2024-01-01T00:00:00Z',
      },
      {
        productId: 'product-2',
        name: 'USB-C Hub',
        quantity: 2,
        price: 4999,
        addedAt: '2024-01-01T00:00:00Z',
      },
    ],
    total: 12997,
    itemCount: 3,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
  };

  const mockAIResponse = {
    contextAnalysis: 'Customer is building a productivity setup with peripherals',
    recommendations: [
      {
        name: 'Ergonomic Keyboard',
        reason: 'Complements the wireless mouse for a complete setup',
        category: 'Input Devices',
        estimatedPrice: '$80-$150',
      },
      {
        name: 'Monitor Stand',
        reason: 'Improves workspace ergonomics',
        category: 'Accessories',
        estimatedPrice: '$40-$80',
      },
      {
        name: 'Desk Mat',
        reason: 'Provides a clean surface for mouse and keyboard',
        category: 'Accessories',
        estimatedPrice: '$20-$40',
      },
    ],
  };

  beforeEach(() => {
    mockCreate.mockReset();
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('generateRecommendations', () => {
    it('should generate recommendations from Claude API', async () => {
      mockCreate.mockResolvedValue({
        content: [
          {
            type: 'text',
            text: JSON.stringify(mockAIResponse),
          },
        ],
      });

      const result = await generateRecommendations(mockCart);

      expect(result.recommendations).toHaveLength(3);
      expect(result.recommendations[0].name).toBe('Ergonomic Keyboard');
      expect(result.contextAnalysis).toContain('productivity');
      expect(result.timestamp).toBeDefined();
    });

    it('should call Claude API with correct model', async () => {
      mockCreate.mockResolvedValue({
        content: [
          {
            type: 'text',
            text: JSON.stringify(mockAIResponse),
          },
        ],
      });

      await generateRecommendations(mockCart);

      expect(mockCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          model: 'claude-3-5-sonnet-20241022',
          max_tokens: 1024,
        })
      );
    });

    it('should include cart items in prompt', async () => {
      mockCreate.mockResolvedValue({
        content: [
          {
            type: 'text',
            text: JSON.stringify(mockAIResponse),
          },
        ],
      });

      await generateRecommendations(mockCart);

      const call = mockCreate.mock.calls[0][0];
      const prompt = call.messages[0].content;

      expect(prompt).toContain('Wireless Mouse');
      expect(prompt).toContain('USB-C Hub');
      expect(prompt).toContain('$29.99'); // 2999 cents = $29.99
    });

    it('should parse JSON from response with surrounding text', async () => {
      mockCreate.mockResolvedValue({
        content: [
          {
            type: 'text',
            text: `Here are my recommendations:\n${JSON.stringify(mockAIResponse)}\nHope this helps!`,
          },
        ],
      });

      const result = await generateRecommendations(mockCart);

      expect(result.recommendations).toHaveLength(3);
    });

    it('should return fallback recommendations on API error', async () => {
      mockCreate.mockRejectedValue(new Error('API rate limit exceeded'));

      const result = await generateRecommendations(mockCart);

      expect(result.recommendations).toHaveLength(3);
      expect(result.recommendations[0].name).toBe('Screen Protector');
      expect(result.recommendations[1].name).toBe('Cable Organizer');
      expect(result.recommendations[2].name).toBe('Cleaning Kit');
      expect(result.contextAnalysis).toContain('tech accessories');
    });

    it('should return fallback when response has no JSON', async () => {
      mockCreate.mockResolvedValue({
        content: [
          {
            type: 'text',
            text: 'I cannot provide recommendations at this time.',
          },
        ],
      });

      const result = await generateRecommendations(mockCart);

      // Should return fallback
      expect(result.recommendations).toHaveLength(3);
      expect(result.recommendations[0].name).toBe('Screen Protector');
    });

    it('should return fallback when response type is not text', async () => {
      mockCreate.mockResolvedValue({
        content: [
          {
            type: 'tool_use',
            text: '',
          },
        ],
      });

      const result = await generateRecommendations(mockCart);

      // Should return fallback
      expect(result.recommendations).toHaveLength(3);
    });

    it('should handle AI returning partial response', async () => {
      mockCreate.mockResolvedValue({
        content: [
          {
            type: 'text',
            text: JSON.stringify({
              contextAnalysis: 'Analysis only',
              // No recommendations
            }),
          },
        ],
      });

      const result = await generateRecommendations(mockCart);

      expect(result.recommendations).toEqual([]);
      expect(result.contextAnalysis).toBe('Analysis only');
    });

    it('should include timestamp in response', async () => {
      mockCreate.mockResolvedValue({
        content: [
          {
            type: 'text',
            text: JSON.stringify(mockAIResponse),
          },
        ],
      });

      const before = new Date().toISOString();
      const result = await generateRecommendations(mockCart);
      const after = new Date().toISOString();

      expect(result.timestamp).toBeDefined();
      expect(result.timestamp >= before).toBe(true);
      expect(result.timestamp <= after).toBe(true);
    });

    it('should handle cart with single item', async () => {
      const singleItemCart: Cart = {
        ...mockCart,
        items: [mockCart.items[0]],
        total: 2999,
        itemCount: 1,
      };

      mockCreate.mockResolvedValue({
        content: [
          {
            type: 'text',
            text: JSON.stringify(mockAIResponse),
          },
        ],
      });

      await generateRecommendations(singleItemCart);

      const call = mockCreate.mock.calls[0][0];
      const prompt = call.messages[0].content;

      expect(prompt).toContain('1 items');
      expect(prompt).toContain('$29.99');
    });

    it('should format cart total correctly in prompt', async () => {
      mockCreate.mockResolvedValue({
        content: [
          {
            type: 'text',
            text: JSON.stringify(mockAIResponse),
          },
        ],
      });

      await generateRecommendations(mockCart);

      const call = mockCreate.mock.calls[0][0];
      const prompt = call.messages[0].content;

      // Total: 12997 cents = $129.97
      expect(prompt).toContain('$129.97');
    });

    it('should include product quantity in prompt', async () => {
      mockCreate.mockResolvedValue({
        content: [
          {
            type: 'text',
            text: JSON.stringify(mockAIResponse),
          },
        ],
      });

      await generateRecommendations(mockCart);

      const call = mockCreate.mock.calls[0][0];
      const prompt = call.messages[0].content;

      expect(prompt).toContain('Quantity: 1');
      expect(prompt).toContain('Quantity: 2');
    });
  });
});
