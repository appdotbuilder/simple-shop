
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { productsTable, productVariantsTable, cartItemsTable } from '../db/schema';
import { type AddToCartInput } from '../schema';
import { addToCart } from '../handlers/add_to_cart';
import { eq, and } from 'drizzle-orm';

describe('addToCart', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let testProductId: number;
  let testVariantId: number;

  beforeEach(async () => {
    // Create test product
    const product = await db.insert(productsTable)
      .values({
        name: 'Test Shirt',
        description: 'A test shirt',
        category: 'shirts',
        price: '29.99',
        image_url: null
      })
      .returning()
      .execute();

    testProductId = product[0].id;

    // Create test variant
    const variant = await db.insert(productVariantsTable)
      .values({
        product_id: testProductId,
        size: 'M',
        color: 'blue',
        stock_quantity: 10,
        sku: 'TEST-SHIRT-M-BLUE'
      })
      .returning()
      .execute();

    testVariantId = variant[0].id;
  });

  it('should add new item to cart', async () => {
    const input: AddToCartInput = {
      session_id: 'test-session-123',
      product_id: testProductId,
      variant_id: testVariantId,
      quantity: 2
    };

    const result = await addToCart(input);

    expect(result.session_id).toEqual('test-session-123');
    expect(result.product_id).toEqual(testProductId);
    expect(result.variant_id).toEqual(testVariantId);
    expect(result.quantity).toEqual(2);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should save cart item to database', async () => {
    const input: AddToCartInput = {
      session_id: 'test-session-456',
      product_id: testProductId,
      variant_id: testVariantId,
      quantity: 1
    };

    const result = await addToCart(input);

    const cartItems = await db.select()
      .from(cartItemsTable)
      .where(eq(cartItemsTable.id, result.id))
      .execute();

    expect(cartItems).toHaveLength(1);
    expect(cartItems[0].session_id).toEqual('test-session-456');
    expect(cartItems[0].quantity).toEqual(1);
  });

  it('should update quantity when item already exists in cart', async () => {
    const input: AddToCartInput = {
      session_id: 'test-session-789',
      product_id: testProductId,
      variant_id: testVariantId,
      quantity: 3
    };

    // Add item first time
    await addToCart(input);

    // Add same item again
    const result = await addToCart({
      ...input,
      quantity: 2
    });

    expect(result.quantity).toEqual(5); // 3 + 2

    // Verify only one cart item exists for this session/variant
    const cartItems = await db.select()
      .from(cartItemsTable)
      .where(
        and(
          eq(cartItemsTable.session_id, 'test-session-789'),
          eq(cartItemsTable.variant_id, testVariantId)
        )
      )
      .execute();

    expect(cartItems).toHaveLength(1);
    expect(cartItems[0].quantity).toEqual(5);
  });

  it('should throw error when variant does not exist', async () => {
    const input: AddToCartInput = {
      session_id: 'test-session-999',
      product_id: testProductId,
      variant_id: 99999, // Non-existent variant
      quantity: 1
    };

    expect(addToCart(input)).rejects.toThrow(/variant not found/i);
  });

  it('should throw error when insufficient stock', async () => {
    const input: AddToCartInput = {
      session_id: 'test-session-stock',
      product_id: testProductId,
      variant_id: testVariantId,
      quantity: 15 // More than available stock (10)
    };

    expect(addToCart(input)).rejects.toThrow(/insufficient stock/i);
  });

  it('should throw error when updating cart would exceed stock', async () => {
    const input: AddToCartInput = {
      session_id: 'test-session-exceed',
      product_id: testProductId,
      variant_id: testVariantId,
      quantity: 8
    };

    // Add 8 items first
    await addToCart(input);

    // Try to add 5 more (would total 13, exceeding stock of 10)
    expect(addToCart({
      ...input,
      quantity: 5
    })).rejects.toThrow(/insufficient stock/i);
  });
});
