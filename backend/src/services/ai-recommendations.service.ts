/**
 * AI-Powered Recommendations Service
 * Uses Claude API to generate smart product recommendations based on cart context
 */

import Anthropic from '@anthropic-ai/sdk';
import { Cart } from '@/shared/types/cart.types';

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

export interface ProductRecommendation {
  name: string;
  reason: string;
  category: string;
  estimatedPrice: string;
}

export interface RecommendationsResponse {
  recommendations: ProductRecommendation[];
  contextAnalysis: string;
  timestamp: string;
}

/**
 * Generate AI-powered recommendations based on cart contents
 */
export async function generateRecommendations(
  cart: Cart
): Promise<RecommendationsResponse> {
  // Build context from cart items
  const cartContext = cart.items
    .map(
      (item) =>
        `- ${item.name} (Quantity: ${item.quantity}, Price: $${(item.price / 100).toFixed(2)})`
    )
    .join('\n');

  const totalValue = `$${(cart.total / 100).toFixed(2)}`;
  const itemCount = cart.itemCount;

  // Create prompt for Claude
  const prompt = `You are a helpful shopping assistant for an e-commerce store specializing in tech accessories.

Current Cart Contents (${itemCount} items, Total: ${totalValue}):
${cartContext}

Based on this cart, suggest 3 complementary products that would enhance the customer's purchase. For each recommendation, provide:
1. Product name
2. Brief reason why it complements their current items
3. Category
4. Estimated price range

Also provide a brief analysis of the customer's shopping intent.

Format your response as JSON with this structure:
{
  "contextAnalysis": "Brief analysis of customer's shopping pattern and intent",
  "recommendations": [
    {
      "name": "Product Name",
      "reason": "Why this complements their cart",
      "category": "Product Category",
      "estimatedPrice": "$XX-$XX"
    }
  ]
}`;

  try {
    const message = await anthropic.messages.create({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 1024,
      messages: [
        {
          role: 'user',
          content: prompt,
        },
      ],
    });

    // Extract text content from Claude's response
    const responseText =
      message.content[0].type === 'text' ? message.content[0].text : '';

    // Parse JSON from response
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('Failed to parse AI response');
    }

    const aiResponse = JSON.parse(jsonMatch[0]);

    return {
      recommendations: aiResponse.recommendations || [],
      contextAnalysis: aiResponse.contextAnalysis || '',
      timestamp: new Date().toISOString(),
    };
  } catch (error) {
    console.error('[AI Recommendations] Error:', error);

    // Smart fallback recommendations based on cart contents
    return generateSmartFallback(cart);
  }
}

/**
 * Smart fallback that generates relevant recommendations based on cart items
 */
function generateSmartFallback(cart: Cart): RecommendationsResponse {
  const itemNames = cart.items.map((item) => item.name.toLowerCase());
  const recommendations: ProductRecommendation[] = [];
  const categories: string[] = [];

  // Analyze cart items and generate relevant recommendations
  const hasHeadphones = itemNames.some((name) =>
    name.includes('headphone') || name.includes('earphone') || name.includes('audio')
  );
  const hasWatch = itemNames.some((name) =>
    name.includes('watch') || name.includes('fitness') || name.includes('wearable')
  );
  const hasKeyboard = itemNames.some((name) =>
    name.includes('keyboard') || name.includes('mechanical')
  );
  const hasMouse = itemNames.some((name) =>
    name.includes('mouse') || name.includes('trackpad')
  );
  const hasBackpack = itemNames.some((name) =>
    name.includes('backpack') || name.includes('bag') || name.includes('case')
  );
  const hasHub = itemNames.some((name) =>
    name.includes('hub') || name.includes('usb') || name.includes('dock')
  );

  // Generate context-aware recommendations
  if (hasHeadphones) {
    categories.push('audio');
    recommendations.push({
      name: 'Premium Headphone Stand',
      reason: 'Keep your headphones safe and organized on your desk',
      category: 'Audio Accessories',
      estimatedPrice: '$25-$45',
    });
    recommendations.push({
      name: 'Replacement Ear Cushions',
      reason: 'Enhance comfort and extend the life of your headphones',
      category: 'Audio Accessories',
      estimatedPrice: '$15-$30',
    });
  }

  if (hasWatch) {
    categories.push('wearables');
    recommendations.push({
      name: 'Watch Charging Dock',
      reason: 'Elegant charging station for your smartwatch',
      category: 'Wearable Accessories',
      estimatedPrice: '$20-$40',
    });
    recommendations.push({
      name: 'Extra Watch Bands',
      reason: 'Switch up your style with different band options',
      category: 'Wearable Accessories',
      estimatedPrice: '$15-$35',
    });
  }

  if (hasKeyboard || hasMouse) {
    categories.push('computing');
    recommendations.push({
      name: 'Ergonomic Wrist Rest',
      reason: 'Reduce strain during long typing or gaming sessions',
      category: 'Ergonomics',
      estimatedPrice: '$15-$30',
    });
    recommendations.push({
      name: 'Large Desk Mat',
      reason: 'Protect your desk and provide smooth surface for your peripherals',
      category: 'Desk Accessories',
      estimatedPrice: '$20-$50',
    });
  }

  if (hasBackpack) {
    categories.push('travel');
    recommendations.push({
      name: 'Portable Power Bank',
      reason: 'Keep your devices charged on the go',
      category: 'Power',
      estimatedPrice: '$30-$60',
    });
    recommendations.push({
      name: 'Cable Organizer Pouch',
      reason: 'Keep all your cables and adapters neatly organized',
      category: 'Organization',
      estimatedPrice: '$10-$20',
    });
  }

  if (hasHub) {
    categories.push('connectivity');
    recommendations.push({
      name: 'High-Speed HDMI Cable',
      reason: 'Get the most out of your hub with 4K support',
      category: 'Cables',
      estimatedPrice: '$15-$25',
    });
    recommendations.push({
      name: 'USB-C to USB-A Adapter Pack',
      reason: 'Connect all your legacy devices',
      category: 'Adapters',
      estimatedPrice: '$10-$18',
    });
  }

  // If no specific matches, add general tech recommendations
  if (recommendations.length === 0) {
    recommendations.push(
      {
        name: 'Universal Phone Stand',
        reason: 'Perfect for video calls and hands-free viewing',
        category: 'Accessories',
        estimatedPrice: '$15-$30',
      },
      {
        name: 'Screen Cleaning Kit',
        reason: 'Keep all your devices spotless',
        category: 'Maintenance',
        estimatedPrice: '$12-$20',
      },
      {
        name: 'Surge Protector Power Strip',
        reason: 'Protect your tech investments from power surges',
        category: 'Power',
        estimatedPrice: '$25-$45',
      }
    );
  }

  // Limit to 3 recommendations
  const finalRecommendations = recommendations.slice(0, 3);

  // Generate context analysis
  let contextAnalysis = 'Based on your cart, ';
  if (categories.length > 0) {
    const uniqueCategories = [...new Set(categories)];
    contextAnalysis += `we see you're interested in ${uniqueCategories.join(' and ')} products. `;
  }
  contextAnalysis += `Here are complementary items that would enhance your ${cart.items.length === 1 ? 'purchase' : 'purchases'}.`;

  return {
    recommendations: finalRecommendations,
    contextAnalysis,
    timestamp: new Date().toISOString(),
  };
}
